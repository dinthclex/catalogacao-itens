/* js/core/CommercialClockSystem.js — [173ª rodada, 06/10/2026] FAMÍLIA DE RELÓGIOS COMERCIAIS (window.CommercialClockSystem).
 *
 * Pedido: "Objeto relógio [...] Há apenas um objeto relógio. Um script que já vem nele controla os ponteiros. O 3D dele deve ser melhorado.
 * Outros relógios devem ser feitos e, em vez de tic tac apenas, deve poder ser com os ponteiros contínuos, os relógios devem ser realistas
 * (mas com poucos polígonos). Deve haver relógio do tipo display de 7 segmentos e outros modelos. Pesquise sobre o que é usado no mercado,
 * datasheets, formatos, medidas." + prompt-IA relógios.txt (CommercialClockSystem: movementType, clockModel, relógio de ponto, culling, legenda).
 *
 * MODELOS (medidas de mercado — fontes em claude/pesquisa-rodadas-171-173.md no Projeto):
 *   relogio            Analógico comercial 32 cm (12¾"): aro de plástico preto, mostrador branco Ø 24,8 cm, vidro, prof. 3,8 cm, quartzo de passo (tic-tac)
 *   relogio_silencioso Analógico silencioso 30 cm: aro de alumínio escovado, índices em bastão, varredura contínua (sem tique)
 *   relogio_madeira    Analógico 32 cm em madeira, algarismos romanos, mostrador creme, passo
 *   relogio_industrial Analógico 40 cm com grade de proteção (quadras, galpões), aro de metal, 1–12 e 13–24, passo
 *   relogio_led        Digital LED 7 segmentos HH:MM:SS, dígitos de 10 cm (4"), 39,4 × 15,6 × 3,8 cm, legível a ~75 m
 *   relogio_led_grande Digital LED 7 segmentos HH:MM, dígitos de 18 cm (7"), 76,8 × 25,1 × 5,7 cm, legível a ~90 m, dois pontos piscando
 *   relogio_ponto      Relógio de ponto (REP-C, Portaria MTP 671/2021): 24,6 × 24,6 × 10,4 cm, visor colorido 2,4", teclado, leitor biométrico,
 *                      impressora térmica com guilhotina. Clicar nele (Modo Navegação) ou o mascote passar = "bater ponto" (registro com hora).
 *   obj.relogio = { movementType: 'tic_tac' | 'continuous', som: bool (tique 3D), corLed: '#rrggbb' }
 *
 * MOVIMENTO DOS PONTEIROS (física):
 *   'tic_tac'    — quartzo de passo: o motor de passo (Lavet) recebe 1 pulso por segundo (32 768 Hz ÷ 2^15); o ponteiro dos segundos salta 6°
 *                  e para. Aqui: a cada troca de segundo INTEIRO lida do TimeManager, um Tween de 0,1 s com Back.Out (overshoot) leva o ponteiro
 *                  ao novo ângulo — o leve passar do ponto e voltar é o "balanço" do ponteiro real ao frear. Minutos e horas andam junto, em
 *                  frações de 1/60 por segundo (engrenagens 60:1 e 12:1).
 *   'continuous' — varredura: os relógios "silenciosos" de mercado dão 8 a 16 micro-passos por segundo (inércia + folga dão a sensação de
 *                  movimento contínuo, ao custo de ~2× a corrente da pilha). Aqui o ângulo é calculado TODO QUADRO a partir da hora com
 *                  milissegundos (TimeManager.horaExata()): θs = 2π·(s + ms/1000)/60 → velocidade angular constante de 6°/s (π/30 rad/s), linear,
 *                  sem tween; minutos 0,1°/s; horas 1/120 °/s.
 *   Ângulo → malha: o mostrador olha para +Z local; giro horário visto de frente = rotation.z negativa.
 *
 * SINCRONIA: nenhum relógio conta tempo sozinho. UMA leitura por quadro de TimeManager.horaExata() (a mesma hora do céu, da tarifa…) é
 *   distribuída a todos (gancho EnvironmentTimeSystem.porQuadro). Scripts antigos ainda podem impor horaPonteiro/minutoPonteiro/segundoPonteiro.
 * CULLING: relógio em outro andar, em cômodo fechado (todas as portas do cômodo fechadas e a câmera fora dele), fora do campo de visão, longe
 *   demais, oculto ou em bloco hibernado (MapaExtenso) fica CONGELADO: sem girar ponteiros, sem redesenhar CanvasTexture e sem tique 3D.
 *   Ao voltar a aparecer, salta direto para a hora certa.
 * TEXTURAS: mostradores (canvas 512 px) são desenhados uma vez por modelo e compartilhados; os visores (LED, ponto) só são redesenhados quando
 *   o texto mostrado muda (segundo, minuto ou o piscar dos dois pontos).
 */
(function () {
  'use strict';
  const TMg = () => window.TimeManager, IT = () => window.InfraTipos, UI = () => window.InfraUI;
  const RAD = Math.PI / 180, DOIS_PI = Math.PI * 2;

  const MODELOS = {
    comercial: { tipo: 'relogio', rotulo: 'Relógio de parede comercial 32 cm (analógico)', grupo: 'analogico', diam: 0.324, dial: 0.248, prof: 0.038, aro: 0x1c1d20, aroMetal: 0.1, fundo: '#fbfbf8', numeros: 'arabicos', movimento: 'tic_tac', seg: 0xd62828, elev: 2.1 },
    silencioso: { tipo: 'relogio_silencioso', rotulo: 'Relógio silencioso 30 cm (varredura contínua)', grupo: 'analogico', diam: 0.30, dial: 0.262, prof: 0.042, aro: 0xb8bcc2, aroMetal: 0.75, fundo: '#ffffff', numeros: 'bastoes', movimento: 'continuous', seg: 0xe08a00, elev: 2.1 },
    madeira: { tipo: 'relogio_madeira', rotulo: 'Relógio de madeira 32 cm (algarismos romanos)', grupo: 'analogico', diam: 0.324, dial: 0.25, prof: 0.038, aro: 0x6b3a22, aroMetal: 0, fundo: '#f3ead6', numeros: 'romanos', movimento: 'tic_tac', seg: 0x262626, elev: 2.1 },
    industrial: { tipo: 'relogio_industrial', rotulo: 'Relógio industrial 40 cm com grade de proteção', grupo: 'analogico', diam: 0.40, dial: 0.33, prof: 0.07, aro: 0x2f3338, aroMetal: 0.5, fundo: '#fbfbf8', numeros: 'arabicos24', movimento: 'tic_tac', seg: 0xd62828, grade: true, elev: 2.4 },
    led_hms: { tipo: 'relogio_led', rotulo: 'Relógio digital LED 7 segmentos HH:MM:SS (dígitos de 10 cm)', grupo: 'led', W: 0.394, H: 0.156, prof: 0.038, digitos: 6, cor: '#ff2a1a', elev: 2.2 },
    led_hm: { tipo: 'relogio_led_grande', rotulo: 'Relógio digital LED grande HH:MM (dígitos de 18 cm)', grupo: 'led', W: 0.768, H: 0.251, prof: 0.057, digitos: 4, cor: '#ff2a1a', elev: 2.3 },
    ponto: { tipo: 'relogio_ponto', rotulo: 'Relógio de ponto biométrico (REP-C)', grupo: 'ponto', W: 0.246, H: 0.246, prof: 0.104, elev: 1.15 },
  };
  const PORTIPO = {}; Object.keys(MODELOS).forEach((k) => { PORTIPO[MODELOS[k].tipo] = k; });
  const ehRelogio = (tipo) => !!PORTIPO[tipo];
  const modeloDe = (obj) => MODELOS[PORTIPO[obj && obj.tipo]] || MODELOS.comercial;
  /* ═════════ [314ª] SCRIPT DE FÁBRICA ═════════
     Pedido verbatim: "Os objetos relógio de parede, relógio industrial e relógio digital, os dois tipos de cada um, devem ter um script que já
     vem de fábrica, assim como o objeto porta tem um script que já vem com ela e controla o seu abrir e fechar."
     Todo relógio (parede comercial/silencioso/madeira, industrial, digital LED HH:MM:SS e HH:MM, ponto) nasce com um componente Script +
     EventTrigger "Ao Clicar Duas Vezes" (como a porta). O script é editável no painel 🎬 Script e oferece: horaMostrada(), adiantar(min),
     atrasar(min), acertar() (volta à hora do cenário), parar() / continuar(), modoTicTac() / modoContinuo() (analógicos), somLigado(sim),
     corLed('#rrggbb') (digitais) e aoClicarDuasVezes() (mostra a hora e o estado). Os ponteiros/dígitos continuam vindo da hora do cenário
     (TimeManager) + o ajuste gravado em obj.relogio.ajusteSeg (ou a hora parada em obj.relogio.parado). */
  const SCRIPT_RELOGIO = (rot, digital) => ['/**', ' * ' + rot + ' — SCRIPT DE FÁBRICA (como o da porta). Duplo clique no Modo Navegação: mostra a hora e o estado.',
    ' * Funções: horaMostrada(), adiantar(min), atrasar(min), acertar(), parar(), continuar(), ' + (digital ? 'corLed(cor), ' : 'modoTicTac(), modoContinuo(), somLigado(sim), ') + 'aoClicarDuasVezes()',
    ' * Os ponteiros/dígitos seguem a hora do cenário (TimeManager) + obj.relogio.ajusteSeg; obj.relogio.parado congela numa hora (em horas, ex.: 10.5).', ' */',
    'function Start() {}', 'function Update() {}', 'var _debounceAte = 0;',
    'function _r() { obj.relogio = obj.relogio || {}; return obj.relogio; }',
    'function _gravar() { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(obj.id, "relogio", obj.relogio, { refazer: false }); }',
    'function horaMostrada() { return CommercialClockSystem.horaTexto(obj); }',
    'function adiantar(min) { var r = _r(); r.ajusteSeg = (+r.ajusteSeg || 0) + (+min || 1) * 60; _gravar(); return horaMostrada(); }',
    'function atrasar(min) { return adiantar(-(+min || 1)); }',
    'function acertar() { var r = _r(); r.ajusteSeg = 0; r.parado = null; _gravar(); return horaMostrada(); }',
    'function parar() { var r = _r(); r.parado = CommercialClockSystem.horaDe(obj); _gravar(); }',
    'function continuar() { var r = _r(); r.parado = null; _gravar(); }',
    ...(digital ? ['function corLed(cor) { _r().corLed = cor || "#ff2a1a"; _gravar(); }']
      : ['function modoTicTac() { var r = _r(); r.movementType = "tic_tac"; _gravar(); }', 'function modoContinuo() { var r = _r(); r.movementType = "continuous"; _gravar(); }', 'function somLigado(sim) { _r().som = sim !== false; _gravar(); }']),
    'function aoClicarDuasVezes() { var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300; var r = obj.relogio || {};',
    '  Utils.toast("🕒 " + (obj.nome || "Relógio") + ": " + horaMostrada() + (r.parado != null && r.parado !== "" ? " (parado)" : "") + (+r.ajusteSeg ? " (ajuste " + Math.round(r.ajusteSeg / 60) + " min)" : "")' + (digital ? '' : ' + " · " + ((r.movementType || "") === "continuous" ? "varredura contínua" : "tic-tac")') + ', { duration: 2600 }); }',
    ''].join('\n');
  function garantirScript(o) {
    const m = o && MODELOS[PORTIPO[o.tipo]]; if (!m) return false;
    if (Array.isArray(o.components) && o.components.some((c) => c && c.type === 'Script' && typeof c.code === 'string' && c.code.indexOf('SCRIPT DE FÁBRICA') >= 0)) return false;
    if (Array.isArray(o.components) && o.components.some((c) => c && c.type === 'Script')) return false;   /* script do usuário: não mexe */
    const g = window.Utils && Utils.uid ? (p) => Utils.uid(p) : (p) => p + '_' + Math.random().toString(36).slice(2, 10), sid = g('comp'), tid = g('comp');
    o.components = (Array.isArray(o.components) ? o.components : []).concat([{ id: sid, type: 'Script', enabled: true, code: SCRIPT_RELOGIO(m.rotulo, m.grupo === 'led') },
      { id: tid, type: 'EventTrigger', enabled: true, events: [{ event: 'onDoubleClick', actions: [{ targetComponentId: sid, method: 'aoClicarDuasVezes', args: [] }] }] }]);
    return true;
  }
  (function ganchoAddObject() {
    if (!window.Mapping || !Mapping.addObject) { document.addEventListener('DOMContentLoaded', ganchoAddObject); return; }
    if (Mapping._relogioFabrica314) return; Mapping._relogioFabrica314 = true;
    const ao = Mapping.addObject.bind(Mapping);
    Mapping.addObject = function (...a) { const o = ao(...a); try { garantirScript(o); } catch (e) { /* ignora */ } return o; };
  })();
  const dados = (obj) => { const m = modeloDe(obj); return Object.assign({ movementType: m.movimento || 'tic_tac', som: m.grupo === 'analogico' && (m.movimento || 'tic_tac') === 'tic_tac', corLed: m.cor || '#ff2a1a' }, (obj && obj.relogio) || {}); };
  const CORES_LED = { '#ff2a1a': 'Vermelho', '#ffb000': 'Âmbar', '#22e05a': 'Verde', '#3aa0ff': 'Azul', '#f5f5f5': 'Branco' };

  // ───────────────────────── texturas ─────────────────────────
  const _cacheDial = {};
  /** Mostrador (canvas 512 px, desenhado uma vez por modelo): marcas de minuto, de hora, números (arábicos, romanos, bastões ou 1–24). */
  function texturaMostrador(T, chave, m) {
    if (_cacheDial[chave]) return _cacheDial[chave];
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), c = N / 2, R = N / 2 - 4;
    g.fillStyle = m.fundo; g.beginPath(); g.arc(c, c, R, 0, DOIS_PI); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, R - 2, 0, DOIS_PI); g.stroke();
    const tinta = m.numeros === 'romanos' ? '#2a2018' : '#15171a';
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * DOIS_PI - Math.PI / 2, hora = i % 5 === 0, bast = m.numeros === 'bastoes';
      if (bast && !hora) continue;
      const r0 = R * (hora ? (bast ? 0.74 : 0.86) : 0.92), r1 = R * 0.96;
      g.strokeStyle = tinta; g.lineWidth = hora ? (bast ? 13 : 7) : 2.5; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke();
    }
    const ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    if (m.numeros !== 'bastoes') {
      g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let h = 0; h < 12; h++) {
        const a = h / 12 * DOIS_PI - Math.PI / 2, rr = R * (m.numeros === 'romanos' ? 0.72 : 0.71);
        const txt = m.numeros === 'romanos' ? ROM[h] : String(h === 0 ? 12 : h);
        g.font = (m.numeros === 'romanos' ? '600 ' + (h === 0 ? 54 : 46) + 'px Georgia, "Times New Roman", serif' : 'bold 62px Arial, Helvetica, sans-serif');
        g.fillText(txt, c + Math.cos(a) * rr, c + Math.sin(a) * rr + 2);
        if (m.numeros === 'arabicos24') { g.save(); g.fillStyle = '#c62828'; g.font = 'bold 26px Arial, sans-serif'; g.fillText(String(h + 12 === 12 ? 24 : h + 12), c + Math.cos(a) * R * 0.53, c + Math.sin(a) * R * 0.53); g.restore(); }
      }
    }
    g.fillStyle = 'rgba(30,30,30,0.55)'; g.font = '600 20px Arial, sans-serif'; g.textAlign = 'center';
    g.fillText(m.movimento === 'continuous' ? 'SWEEP · QUARTZ' : 'QUARTZ', c, c + R * 0.38);
    const tex = new T.CanvasTexture(cv); tex.anisotropy = 4; if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    _cacheDial[chave] = tex; return tex;
  }

  /** Desenha HH:MM(:SS) em 7 segmentos (hexágonos) num canvas: segmentos apagados ficam "fantasma" (como o LED real desligado). */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function desenharDigito(g, x, y, w, h, n, corOn, corOff) {
    const t = Math.max(2, w * 0.18), on = SEG[n] || '', meio = y + h / 2, inc = w * 0.06;   // leve itálico, como nos displays de mercado
    const seg = (id, x0, y0, x1, y1) => {
      const hor = Math.abs(y1 - y0) < 1e-6; g.fillStyle = on.indexOf(id) >= 0 ? corOn : corOff; g.beginPath();
      const k = (yy) => (meio - yy) / h * inc;   // deslocamento do itálico
      if (hor) { g.moveTo(x0 + k(y0), y0); g.lineTo(x0 + t / 2 + k(y0), y0 - t / 2); g.lineTo(x1 - t / 2 + k(y0), y0 - t / 2); g.lineTo(x1 + k(y0), y0); g.lineTo(x1 - t / 2 + k(y0), y0 + t / 2); g.lineTo(x0 + t / 2 + k(y0), y0 + t / 2); }
      else { g.moveTo(x0 + k(y0), y0); g.lineTo(x0 + t / 2 + k(y0 + t / 2), y0 + t / 2); g.lineTo(x0 + t / 2 + k(y1 - t / 2), y1 - t / 2); g.lineTo(x0 + k(y1), y1); g.lineTo(x0 - t / 2 + k(y1 - t / 2), y1 - t / 2); g.lineTo(x0 - t / 2 + k(y0 + t / 2), y0 + t / 2); }
      g.closePath(); g.fill();
    };
    const gap = t * 0.18;
    seg('a', x + gap, y, x + w - gap, y); seg('g', x + gap, meio, x + w - gap, meio); seg('d', x + gap, y + h, x + w - gap, y + h);
    seg('f', x, y + gap, x, meio - gap); seg('b', x + w, y + gap, x + w, meio - gap); seg('e', x, meio + gap, x, y + h - gap); seg('c', x + w, meio + gap, x + w, y + h - gap);
  }
  function desenharLed(rt, texto, doisPontos) {
    const cv = rt.cv, g = rt.g2, W = cv.width, H = cv.height, cor = rt.cor;
    g.fillStyle = '#060606'; g.fillRect(0, 0, W, H);
    const off = 'rgba(' + parseInt(cor.slice(1, 3), 16) + ',' + parseInt(cor.slice(3, 5), 16) + ',' + parseInt(cor.slice(5, 7), 16) + ',0.07)';
    const nd = texto.replace(/:/g, '').length, nc = (texto.match(/:/g) || []).length;
    let dh = H * 0.68, dw = dh * 0.5, sep = dw * 0.32, colon = dw * 0.5, total = nd * dw + (nd - 1) * sep + nc * colon;
    const k = Math.min(1, W * 0.94 / total); dh *= k; dw *= k; sep *= k; colon *= k; total *= k;   /* HH:MM:SS num visor estreito: encolhe para caber */
    let x = (W - total) / 2; const y = (H - dh) / 2;
    g.shadowColor = cor; g.shadowBlur = H * 0.04;
    for (const ch of texto) {
      if (ch === ':') { g.fillStyle = doisPontos ? cor : off; const r = dw * 0.09; [0.32, 0.68].forEach((f) => { g.beginPath(); g.arc(x + colon / 2 - sep / 2, y + dh * f, r, 0, DOIS_PI); g.fill(); }); x += colon; continue; }
      desenharDigito(g, x, y, dw, dh, +ch, cor, off); x += dw + sep;
    }
    g.shadowBlur = 0;
    rt.tex.needsUpdate = true;
  }
  function desenharVisorPonto(rt, hx) {
    const cv = rt.cv, g = rt.g2, W = cv.width, H = cv.height, s = Math.floor(hx * 3600);
    const hh = String(Math.floor(s / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#0d3b66'); grad.addColorStop(1, '#0a2540'); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9fd3ff'; g.font = 'bold 18px Arial, sans-serif'; g.textAlign = 'left'; g.fillText('REP-C', 10, 24);
    let data = ''; try { data = TMg() && TMg().dataTexto ? TMg().dataTexto() : ''; } catch (e) { data = ''; } g.textAlign = 'right'; g.fillText(data, W - 10, 24);
    g.fillStyle = '#ffffff'; g.font = 'bold 64px "Courier New", monospace'; g.textAlign = 'center'; g.fillText(hh + ':' + mm, W / 2 - 18, H * 0.62);
    g.font = 'bold 30px "Courier New", monospace'; g.fillText(ss, W / 2 + 98, H * 0.62);
    g.fillStyle = rt.ticketAte > performance.now() ? '#7CFC9A' : '#cfe6ff'; g.font = '17px Arial, sans-serif';
    g.fillText(rt.ticketAte > performance.now() ? '✔ Ponto registrado — ' + (rt.ultimoNome || '') : 'Aproxime o dedo ou digite a matrícula', W / 2, H - 16);
    rt.tex.needsUpdate = true;
  }

  // ───────────────────────── construção 3D (low-poly) ─────────────────────────
  const mats = (T, wf, cw) => (cor, extra) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.55, metalness: 0.05 }, extra || {}));
  /** Ponteiro achatado e afunilado (ShapeGeometry, 5–6 vértices): pivô na origem, apontando para +Y (12 h). */
  function geoPonteiro(T, comp, larg, cauda, ponta) {
    const s = new T.Shape(); s.moveTo(-larg / 2, -cauda); s.lineTo(larg / 2, -cauda); s.lineTo(larg * (ponta ? 0.32 : 0.5), comp); if (ponta) s.lineTo(0, comp + larg * 0.8); s.lineTo(-larg * (ponta ? 0.32 : 0.5), comp); s.closePath();
    return new T.ShapeGeometry(s);
  }
  function construirAnalogico(T, g, m, obj, mk, wf) {
    const R = m.diam / 2, p = m.prof, Rd = m.dial / 2, zf = p / 2;
    // aro (torneado: 6 pontos × 32 lados) — borda arredondada de frente, rebaixo onde encaixa o vidro
    const perf = [[Rd * 0.98, -p / 2], [R * 0.97, -p / 2], [R, -p / 2 + 0.004], [R, zf - 0.008], [R - 0.006, zf], [Rd + 0.004, zf - 0.002], [Rd + 0.002, zf - 0.012]].map(([r, z]) => new T.Vector2(r, z));
    const aroG = new T.LatheGeometry(perf, 32); aroG.rotateX(Math.PI / 2);
    const aro = new T.Mesh(aroG, mk(obj.cor && /^#[0-9a-f]{6}$/i.test(obj.cor) && m.aroMetal < 0.5 ? new T.Color(obj.cor).getHex() : m.aro, { metalness: m.aroMetal, roughness: m.aroMetal > 0.5 ? 0.35 : (m.aro === 0x6b3a22 ? 0.7 : 0.45), side: T.DoubleSide }));
    aro.userData.parte = 'aro'; g.add(aro);
    const fundo = new T.Mesh(new T.CircleGeometry(R * 0.97, 24), mk(0x2a2a2a)); fundo.rotation.y = Math.PI; fundo.position.z = -p / 2; g.add(fundo);
    const zDial = zf - 0.012;
    const dial = new T.Mesh(new T.CircleGeometry(Rd, 48), wf ? mk(0) : (() => { const tx = texturaMostrador(T, PORTIPO[obj.tipo] || 'comercial', m); return new T.MeshStandardMaterial({ map: tx, roughness: 0.75, metalness: 0, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.12 }); })());
    dial.position.z = zDial; dial.userData.parte = 'mostrador'; g.add(dial);
    const corP = m.numeros === 'romanos' ? 0x2a1d12 : 0x16181b;
    const piv = (z) => { const o = new T.Object3D(); o.position.z = z; g.add(o); return o; };
    const pH = piv(zDial + 0.002), pM = piv(zDial + 0.0035), pS = piv(zDial + 0.005);
    const matP = mk(corP, { side: T.DoubleSide, roughness: 0.4 });
    pH.add(new T.Mesh(geoPonteiro(T, Rd * 0.52, Rd * 0.07, Rd * 0.12, m.numeros === 'romanos'), matP));
    pM.add(new T.Mesh(geoPonteiro(T, Rd * 0.8, Rd * 0.05, Rd * 0.14, m.numeros === 'romanos'), matP));
    const matS = mk(m.seg, { side: T.DoubleSide, roughness: 0.4 });
    pS.add(new T.Mesh(geoPonteiro(T, Rd * 0.88, Rd * 0.016, Rd * 0.22, false), matS));
    const contrapeso = new T.Mesh(new T.CircleGeometry(Rd * 0.035, 12), matS); contrapeso.position.y = -Rd * 0.17; pS.add(contrapeso);
    const capa = new T.Mesh(new T.CylinderGeometry(Rd * 0.035, Rd * 0.035, 0.004, 12), mk(m.seg)); capa.rotation.x = Math.PI / 2; capa.position.z = zDial + 0.007; g.add(capa);
    if (!wf) {
      const vidro = new T.Mesh(new T.CircleGeometry(Rd + 0.004, 32), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false }));
      vidro.position.z = zf - 0.003; vidro.userData.parte = 'vidro'; vidro.renderOrder = 2; g.add(vidro);
    }
    if (m.grade) {
      // grade de proteção: 2 anéis + 8 raios de arame à frente do vidro (quadra/galpão)
      const mg = mk(0x3a3d42, { metalness: 0.6, roughness: 0.4 }), zG = zf + 0.03;
      [R * 0.98, R * 0.55].forEach((r) => { const an = new T.Mesh(new T.TorusGeometry(r, 0.0035, 4, 32), mg); an.position.z = zG; g.add(an); });
      for (let i = 0; i < 8; i++) { const a = i / 8 * DOIS_PI, raio = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, R * 0.98, 4), mg); raio.position.set(Math.cos(a) * R * 0.49, Math.sin(a) * R * 0.49, zG); raio.rotation.z = a - Math.PI / 2; g.add(raio); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * DOIS_PI + Math.PI / 4, haste = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.035, 4), mg); haste.rotation.x = Math.PI / 2; haste.position.set(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, zf + 0.012); g.add(haste); }
    }
    return { ponteiros: { h: pH, m: pM, s: pS }, raio: R, alt: m.diam, larg: m.diam };
  }
  function construirLed(T, g, m, obj, mk, wf, d) {
    const W = m.W, H = m.H, p = m.prof;
    const caixa = new T.Mesh(new T.BoxGeometry(W, H, p), mk(0x111214, { roughness: 0.6, metalness: 0.2 })); caixa.userData.parte = 'caixa'; g.add(caixa);
    const moldura = new T.Mesh(new T.BoxGeometry(W + 0.006, H + 0.006, 0.006), mk(0x2a2c30, { metalness: 0.5, roughness: 0.35 })); moldura.position.z = p / 2 - 0.002; g.add(moldura);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * (H - 0.02) / (W - 0.02));
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const tela = new T.Mesh(new T.PlaneGeometry(W - 0.02, H - 0.02), wf ? mk(0) : new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    tela.position.z = p / 2 + 0.0015; tela.userData.parte = 'visor'; g.add(tela);
    if (!wf) { const acr = new T.Mesh(new T.PlaneGeometry(W - 0.02, H - 0.02), new T.MeshStandardMaterial({ color: 0x220000, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.3, depthWrite: false })); acr.position.z = p / 2 + 0.0025; acr.renderOrder = 2; g.add(acr); }
    return { cv, g2: cv.getContext('2d'), tex, cor: d.corLed, alt: H, larg: W, raio: Math.max(W, H) / 2 };
  }
  function construirPonto(T, g, m, obj, mk, wf) {
    const W = m.W, H = m.H, p = m.prof;
    const corpo = new T.Mesh(new T.BoxGeometry(W, H, p), mk(obj.cor && /^#[0-9a-f]{6}$/i.test(obj.cor) ? new T.Color(obj.cor).getHex() : 0xd9dce0, { roughness: 0.5 })); corpo.userData.parte = 'carcaca'; g.add(corpo);
    const frente = new T.Mesh(new T.PlaneGeometry(W - 0.02, H * 0.78), mk(0x2b2f36, { roughness: 0.35, metalness: 0.2 })); frente.position.set(0, -H * 0.08, p / 2 + 0.0008); g.add(frente);
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const visor = new T.Mesh(new T.PlaneGeometry(0.0488, 0.0366), wf ? mk(0) : new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    visor.position.set(-0.04, H * 0.13, p / 2 + 0.0015); visor.userData.parte = 'visor'; g.add(visor);
    // teclado 3 × 4
    const mt = mk(0xe5e7eb, { roughness: 0.4 });
    for (let l = 0; l < 4; l++) for (let c = 0; c < 3; c++) { const k = new T.Mesh(new T.BoxGeometry(0.013, 0.010, 0.004), mt); k.position.set(0.045 + c * 0.017, H * 0.17 - l * 0.014, p / 2 + 0.002); g.add(k); }
    // leitor biométrico (vidro escuro com aro verde aceso)
    const aro = new T.Mesh(new T.BoxGeometry(0.03, 0.036, 0.006), wf ? mk(0) : new T.MeshStandardMaterial({ color: 0x0f5132, emissive: 0x22c55e, emissiveIntensity: 0.9 })); aro.position.set(-0.04, -H * 0.17, p / 2 + 0.003); aro.userData.parte = 'biometria'; g.add(aro);
    const sensor = new T.Mesh(new T.BoxGeometry(0.022, 0.028, 0.002), mk(0x0b0c10, { roughness: 0.1, metalness: 0.4 })); sensor.position.set(-0.04, -H * 0.17, p / 2 + 0.0065); g.add(sensor);
    // impressora térmica: fenda no alto da frente + comprovante (aparece ao bater o ponto)
    const fenda = new T.Mesh(new T.BoxGeometry(0.07, 0.004, 0.01), mk(0x050505)); fenda.position.set(0.05, -H * 0.36, p / 2 + 0.003); g.add(fenda);
    const papel = new T.Mesh(new T.PlaneGeometry(0.058, 0.05), mk(0xfafafa, { side: T.DoubleSide, roughness: 0.9 })); papel.position.set(0.05, -H * 0.36 - 0.026, p / 2 + 0.009); papel.rotation.x = -0.35; papel.visible = false; papel.userData.parte = 'comprovante'; g.add(papel);
    const logo = new T.Mesh(new T.PlaneGeometry(0.06, 0.008), mk(0x8b95a5)); logo.position.set(0, H * 0.44, p / 2 + 0.0008); g.add(logo);
    return { cv, g2: cv.getContext('2d'), tex, papel, alt: H, larg: W, raio: Math.max(W, H) / 2 };
  }

  // ───────────────────────── o sistema ─────────────────────────
  const CommercialClockSystem = {
    MODELOS, PORTIPO, ehRelogio, modeloDe, dados, CORES_LED,
    /** Profundidade física (m) — usada para encostar na parede. */
    profundidade(obj) { return modeloDe(obj).prof; },
    /** Monta a malha do relógio (qualquer modelo). Grupo local: frente = +Z, centro no meio do corpo; a base do corpo fica em baseY. */
    construir(engine, obj, perfil, baseY, wf, cw) {
      const T = engine.THREE, m = modeloDe(obj), d = dados(obj), g = new T.Group(), mk = mats(T, wf, cw);
      this._migrar(obj); try { garantirScript(obj); } catch (e) { /* ignora */ }   /* [314ª] relógios antigos ganham o script de fábrica */
      g.name = 'relogio:' + obj.id;
      let rt;
      if (m.grupo === 'analogico') rt = construirAnalogico(T, g, m, obj, mk, wf);
      else if (m.grupo === 'led') rt = construirLed(T, g, m, obj, mk, wf, d);
      else rt = construirPonto(T, g, m, obj, mk, wf);
      const yC = baseY + rt.alt / 2;
      g.position.set(obj.x, yC, obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      engine._group.add(g);
      if (IT() && IT().pick) IT().pick(engine, obj, g, rt.larg, rt.alt, m.prof, yC);
      Object.assign(rt, { obj, g, m, modelo: PORTIPO[obj.tipo] || 'comercial', ultimo: null, segInt: null, vis: false, tw: null, ticketAte: 0 });
      if (!engine._ccs) engine._ccs = new Map();
      engine._ccs.set(obj.id, rt);
      return g;
    },
    /** Relógios antigos vinham com o script padrão (escrevia a hora do RelogioMundo em horaPonteiro… a cada quadro). Se o script não foi
     *  mexido, sai — o TimeManager passa a mandar (e os campos congelados no mapa são limpos). Script editado pelo usuário continua valendo. */
    _migrar(obj) {
      const C = window.Components, lista = obj && obj.components; if (!Array.isArray(lista) || !C || !C.DEFAULT_RELOGIO_SCRIPT_CODE) return;
      const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim(), pad = norm(C.DEFAULT_RELOGIO_SCRIPT_CODE);
      const i = lista.findIndex((c) => c && c.type === 'Script' && norm(c.code) === pad); if (i < 0) return;
      lista.splice(i, 1); delete obj.horaPonteiro; delete obj.minutoPonteiro; delete obj.segundoPonteiro;
    },

    // ─────────── culling ───────────
    _ctxQuadro(eng, map) {
      const T = eng.THREE, cam = eng.camera3; if (!cam) return null;
      cam.updateMatrixWorld(); const pv = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), fr = new T.Frustum().setFromProjectionMatrix(pv);
      const H = (map && map.alturaPiso) || 2.8, cp = cam.position, pisoCam = Math.floor((cp.y - 0.2) / H);
      const comodos = ((map && map.eletrica && map.eletrica.comodos) || []);
      return { T, fr, cp, H, pisoCam: Math.max(0, pisoCam), comodos, comodoCam: this._comodoDe(comodos, cp.x, cp.z, Math.max(0, pisoCam)), esfera: new T.Sphere() };
    },
    _comodoDe(cs, x, z, piso) {
      for (const c of cs) { if ((c.piso || 0) !== piso || !c.pontos || c.pontos.length < 3) continue; let d = false; const p = c.pontos; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = +p[i][0], zi = +p[i][1], xj = +p[j][0], zj = +p[j][1]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d; } if (d) return c; }
      return null;
    },
    /** Cômodo "fechado": todas as portas que tocam o contorno dele estão fechadas. */
    _fechado(map, c) {
      const ps = (map.portas || []); let alguma = false;
      for (const d of ps) {
        const p = window.Mapping ? Mapping.resolveDoorWindowPos(map, d) : { x: d.x, y: d.y };
        const pts = c.pontos; let perto = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = +pts[j][0], az = +pts[j][1], bx = +pts[i][0], bz = +pts[i][1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - az) * dz) / l)); if (Math.hypot(p.x - ax - dx * t, p.y - az - dz * t) < 0.3) { perto = true; break; } }
        if (!perto) continue; alguma = true; if (d.aberta) return false;
      }
      return alguma;
    },
    _visivel(rt, q, map) {
      if (!q) return true;
      let o = rt.g; while (o) { if (!o.visible) return false; if (!o.parent) break; o = o.parent; }
      if (o && !o.isScene) return false;
      const obj = rt.obj, p = rt.g.position;
      if ((window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(obj) : (obj.piso || 0)) !== q.pisoCam) return false;                                       // andar oculto / outro andar
      const dist = p.distanceTo(q.cp), lim = rt.m.grupo === 'led' ? 70 : 28; if (dist > lim) return false;
      q.esfera.center.copy(p); q.esfera.radius = rt.raio + 0.05; if (!q.fr.intersectsSphere(q.esfera)) return false;   // fora do campo de visão
      const ME = window.MapaExtenso; if (ME && ME.ativoEm && map && map.extenso && map.extenso.ativo) { try { if (!ME.ativoEm(p.x, p.z)) return false; } catch (e) { /* ignora */ } }
      if (q.comodos.length) { const c = this._comodoDe(q.comodos, obj.x, obj.y, obj.piso || 0); if (c && c !== q.comodoCam && this._fechado(map, c)) return false; }   // cômodo fechado
      return true;
    },

    // ─────────── atualização (uma leitura do TimeManager por quadro) ───────────
    atualizar(dt, view, eng) {
      if (!eng || !eng._ccs || !eng._ccs.size) return;
      const tm = TMg(); const hx = tm ? (tm.horaExata ? tm.horaExata() : tm.hora()) : (() => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + (d.getSeconds() + d.getMilliseconds() / 1000) / 3600; })();
      const map = view && view._map, q = this._ctxQuadro(eng, map), sons = [];
      this.stats = { total: eng._ccs.size, ativos: 0, congelados: 0 };
      for (const [id, rt] of eng._ccs) {
        if (!rt.g.parent) { if (rt.tw) try { rt.tw.stop(); } catch (e) { /* ignora */ } eng._ccs.delete(id); continue; }
        const vis = this._visivel(rt, q, map);
        if (!vis) { rt.vis = false; this.stats.congelados++; continue; }
        const voltou = !rt.vis; rt.vis = true; this.stats.ativos++;
        const o = rt.obj;
        const scr = Number.isFinite(o.horaPonteiro) || Number.isFinite(o.minutoPonteiro) || Number.isFinite(o.segundoPonteiro);
        let h = hx;
        /* [314ª] script de fábrica: ajuste (adiantar/atrasar) e relógio parado numa hora */
        { const rr = o.relogio || {}; if (Number.isFinite(+rr.parado) && rr.parado !== null && rr.parado !== '') h = +rr.parado; else if (+rr.ajusteSeg) h = (((hx * 3600 + (+rr.ajusteSeg)) % 86400) + 86400) % 86400 / 3600; }
        if (scr) { const s0 = hx * 3600; h = ((Number.isFinite(o.horaPonteiro) ? o.horaPonteiro : Math.floor(s0 / 3600) % 24) + (Number.isFinite(o.minutoPonteiro) ? o.minutoPonteiro : Math.floor(s0 / 60) % 60) / 60 + (Number.isFinite(o.segundoPonteiro) ? o.segundoPonteiro : s0 % 60) / 3600); }
        if (rt.m.grupo === 'analogico') this._analogico(rt, h, voltou, sons, q);
        else if (rt.m.grupo === 'led') this._led(rt, h);
        else this._ponto(rt, h);
      }
      // tique-taque 3D: só os 2 relógios de passo mais perto da câmera (e a menos de 7 m)
      sons.sort((a, b) => a.d - b.d).slice(0, 2).forEach((s) => this._tique(s.rt, s.par));
    },
    _analogico(rt, h, voltou, sons, q) {
      const d = dados(rt.obj), P = rt.ponteiros, total = h * 3600;
      if (d.movementType === 'continuous') {
        // varredura: ângulo linear a partir da hora com milissegundos, recalculado todo quadro (sem tween)
        if (rt.tw) { try { rt.tw.stop(); } catch (e) { /* ignora */ } rt.tw = null; }
        const s = total % 60, mi = (total / 60) % 60, ho = (total / 3600) % 12;
        P.s.rotation.z = -s / 60 * DOIS_PI; P.m.rotation.z = -mi / 60 * DOIS_PI; P.h.rotation.z = -ho / 12 * DOIS_PI;
        rt.segInt = Math.floor(total);
        return;
      }
      // passo (tic-tac): só muda quando o segundo INTEIRO muda
      const si = Math.floor(total);
      if (si === rt.segInt && !voltou) return;
      const s = si % 60, mi = (si / 60) % 60, ho = (si / 3600) % 12;
      P.m.rotation.z = -mi / 60 * DOIS_PI; P.h.rotation.z = -ho / 12 * DOIS_PI;
      const alvo = -s / 60 * DOIS_PI, TW = window.TWEEN;
      if (voltou || rt.segInt == null || !TW || Math.abs(si - rt.segInt) > 2) { if (rt.tw) try { rt.tw.stop(); } catch (e) { /* ignora */ } P.s.rotation.z = alvo; }
      else {
        // salto de 6° em 0,1 s com overshoot (Back.Out) — o balanço do ponteiro do motor de passo ao frear
        let ini = P.s.rotation.z, delta = alvo - ini; delta = ((delta + Math.PI) % DOIS_PI + DOIS_PI) % DOIS_PI - Math.PI;
        if (rt.tw) try { rt.tw.stop(); } catch (e) { /* ignora */ }
        const k = { a: ini }; rt.tw = new TW.Tween(k).to({ a: ini + delta }, 100).easing(TW.Easing.Back.Out).onUpdate(() => { P.s.rotation.z = k.a; }).start();
        if (d.som !== false && q) { const dist = rt.g.position.distanceTo(q.cp); if (dist < 7) sons.push({ rt, d: dist, par: si % 2 === 0 }); }
      }
      rt.segInt = si;
    },
    _tique(rt, par) {
      const A = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (!A || !SY || !A.tocarEm) return;
      const p = rt.g.position;
      try { A.tocarEm({ x: p.x, y: p.y, z: p.z }, (ctx, dest) => SY.clique(ctx, dest, { forca: 0.1, f0: par ? 2600 : 2200, f1: par ? 1900 : 1600, dur: 0.012 }), { cat: 'efeitos', rotulo: par ? 'tic' : 'tac', vol: 0.5, refDistance: 0.4, rolloff: 2.5 }); } catch (e) { /* som indisponível */ }
    },
    _led(rt, h) {
      const d = dados(rt.obj), si = Math.floor(h * 3600), hh = String(Math.floor(si / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(si / 60) % 60).padStart(2, '0'), ss = String(si % 60).padStart(2, '0');
      const seis = rt.m.digitos === 6, piscar = !seis ? ((h * 3600) % 1) < 0.5 : true;
      const texto = seis ? hh + ':' + mm + ':' + ss : hh + ':' + mm, chave = texto + (piscar ? '|' : '.') + d.corLed;
      if (chave === rt.ultimo) return;   // nada mudou: a textura NÃO é redesenhada
      rt.cor = /^#[0-9a-f]{6}$/i.test(d.corLed) ? d.corLed : '#ff2a1a';
      desenharLed(rt, texto, piscar); rt.ultimo = chave; this.redesenhos = (this.redesenhos || 0) + 1;
    },
    _ponto(rt, h) {
      const si = Math.floor(h * 3600), tk = rt.ticketAte > performance.now(), chave = si + (tk ? 't' : '');
      if (rt.papel) rt.papel.visible = tk;
      if (chave === rt.ultimo) return;
      desenharVisorPonto(rt, h); rt.ultimo = chave; this.redesenhos = (this.redesenhos || 0) + 1;
    },

    // ─────────── relógio de ponto ───────────
    /** Registra um "bater ponto" no relógio `relId`: { quem, origem ('usuario'|'mascote'|…), quando (ISO), hora (HH:MM:SS do cenário), dia }.
     *  Guarda em map.registrosPonto (últimos 500, salvo com o mapa), avisa (toast/console), emite 'onPonto' no TimeManager e imprime o comprovante. */
    baterPonto(relId, quem, origem) {
      const map = (IT() && IT().mapaAtivo()) || (window.View3D && View3D._map); if (!map) return null;
      const o = (map.objects || []).find((x) => x.id === relId); if (!o) return null;
      const tm = TMg(), h = tm ? (tm.horaExata ? tm.horaExata() : tm.hora()) : 0, si = Math.floor(h * 3600);
      const hora = [Math.floor(si / 3600) % 24, Math.floor(si / 60) % 60, si % 60].map((v) => String(v).padStart(2, '0')).join(':');
      const reg = { id: 'pt_' + Math.random().toString(36).slice(2, 9), relogioId: relId, relogio: o.nome || 'Relógio de ponto', quem: quem || 'Usuário', origem: origem || 'usuario', quando: new Date().toISOString(), hora, dia: tm && tm.dataTexto ? tm.dataTexto() : '' };
      const aplica = (m) => { m.registrosPonto = m.registrosPonto || []; m.registrosPonto.push(reg); if (m.registrosPonto.length > 500) m.registrosPonto.splice(0, m.registrosPonto.length - 500); };
      if (IT() && IT().mapas) IT().mapas().forEach((m) => { if (m.id === map.id) aplica(m); }); else aplica(map);
      if (IT() && IT().salvar) IT().salvar(map);
      const eng = window.View3D && View3D._engine, rt = eng && eng._ccs && eng._ccs.get(relId);
      if (rt) { rt.ticketAte = performance.now() + 3000; rt.ultimoNome = reg.quem; rt.ultimo = null; }
      try { const A = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (A && SY && rt) { const p = rt.g.position; A.tocarEm({ x: p.x, y: p.y, z: p.z }, (ctx, dest) => SY.bip(ctx, dest, { freq: 2300, dur: 0.09, vol: 0.18 }), { cat: 'alarmes', rotulo: 'bip do ponto' }); } } catch (e) { /* sem som */ }
      console.info('[Ponto] ' + reg.quem + ' bateu ponto às ' + reg.hora + ' (' + reg.relogio + ')', reg);
      if (UI()) UI().toast('🕒 Ponto registrado: ' + reg.quem + ' — ' + reg.hora, 'ok', 2600);
      try { if (tm && tm.emit) tm.emit('onPonto', reg); } catch (e) { /* ignora */ }
      return reg;
    },
    /** Janela do relógio de ponto: hora, botão "Bater ponto" e os últimos registros deste relógio. */
    abrirPonto(relId) {
      if (!UI()) return; const map = IT() && IT().mapaAtivo(); const o = map && (map.objects || []).find((x) => x.id === relId); if (!o) return;
      const P = UI().painel('ccs-ponto', '🕒 ' + (o.nome || 'Relógio de ponto'), { largura: 360 });
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const render = () => {
        const regs = ((map.registrosPonto || []).filter((r) => r.relogioId === relId)).slice(-12).reverse();
        P.corpo.innerHTML = '<div style="font-size:12px;opacity:.8;margin-bottom:6px">REP-C — a hora vem do relógio do cenário (TimeManager). Cada marcação fica guardada com o mapa.</div>'
          + '<div style="display:flex;gap:6px;margin-bottom:8px"><input id="ccs-quem" placeholder="Nome ou matrícula" value="' + esc(this._ultimoQuem || 'Usuário') + '" style="flex:1;min-width:0"><button class="btn sm" id="ccs-bater">Bater ponto</button></div>'
          + (regs.length ? '<table style="width:100%;font-size:12px;border-collapse:collapse"><tr><th style="text-align:left">Quem</th><th>Hora</th><th>Dia</th><th>Origem</th></tr>' + regs.map((r) => '<tr><td>' + esc(r.quem) + '</td><td style="text-align:center;font-family:monospace">' + esc(r.hora) + '</td><td style="text-align:center">' + esc(r.dia) + '</td><td style="text-align:center">' + (r.origem === 'mascote' ? '🐑' : '👤') + '</td></tr>').join('') + '</table>' : '<div style="font-size:12px;opacity:.7">Nenhuma marcação ainda.</div>');
        P.corpo.querySelector('#ccs-bater').onclick = () => { const q = P.corpo.querySelector('#ccs-quem').value.trim() || 'Usuário'; this._ultimoQuem = q; this.baterPonto(relId, q, 'usuario'); render(); };
      };
      render();
    },
    /** O mascote vai até o relógio de ponto mais perto do andar dele e bate o ponto (rotina e horários de entrada/almoço/saída). */
    mascoteBaterPonto() {
      const M = window.FriendlyCompanionNPC, n = M && M.npc, map = n && n.mapa(); if (!n || !map) return false;
      const rels = (map.objects || []).filter((o) => o.tipo === 'relogio_ponto'); if (!rels.length) return false;
      rels.sort((a, b) => ((Mapping.andarEfetivo(a) === n.piso ? 0 : 100) + Math.hypot(a.x - n.pos.x, a.y - n.pos.z)) - ((Mapping.andarEfetivo(b) === n.piso ? 0 : 100) + Math.hypot(b.x - n.pos.x, b.y - n.pos.z)));
      const r = rels[0], th = -(r.angulo || 0), f = { x: r.x + Math.sin(th) * 0.6, z: r.y + Math.cos(th) * 0.6 }, Tq = M.Tarefas, nome = (M.cfg && M.cfg.nome) || (n.tipo === 'ovelha' ? 'Ovelha' : 'Urso');
      n.tarefas.interromper(Tq.irParaAndar ? Tq.irParaAndar(f.x, f.z, Mapping.andarEfetivo(r), 'indo bater o ponto') : Tq.irPara(f.x, f.z, 'indo bater o ponto'));
      n.tarefas.adicionar(Tq.olharPara(r.x, r.y)).adicionar({ tipo: 'ponto', rotulo: 'batendo o ponto', limite: 4, iniciar: () => { CommercialClockSystem.baterPonto(r.id, nome + ' (mascote)', 'mascote'); }, passo() { return this.t > 1.5; } }).adicionar(Tq.falar(n.tipo === 'ovelha' ? 'Ponto batido! ⏱️🐑' : 'Ponto registrado.', 3));
      return true;
    },
  };

  // ───────────────────────── registro dos tipos (janela Objetos, 2D, painel, clique) ─────────────────────────
  const ICONES = {
    analogico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    led: '<rect x="2.5" y="7" width="19" height="10" rx="1.5"/><path d="M6 10v4M9 10h-2M14 10v4M17 10h-2M11.5 10.5v0M11.5 13.5v0"/>',
    ponto: '<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="7.5" y="5.5" width="9" height="5" rx=".8"/><circle cx="9.5" cy="16" r="2"/><path d="M14 14h3M14 17h3"/>',
  };
  function draw2D(renderer, ctx, obj, box, stroke) {
    const m = modeloDe(obj), r = Math.min(box.w, box.h) / 2;
    if (m.grupo === 'analogico' && typeof window.relogioDraw2D === 'function') return window.relogioDraw2D(renderer, ctx, obj, box, stroke);
    const tm = TMg(), s = Math.floor((tm ? tm.hora() : 0) * 3600), txt = String(Math.floor(s / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0');
    ctx.save(); ctx.fillStyle = m.grupo === 'led' ? '#0b0b0b' : '#2b2f36'; ctx.fillRect(-box.w / 2, -box.h / 2, box.w, box.h);
    ctx.fillStyle = m.grupo === 'led' ? (dados(obj).corLed || '#ff2a1a') : '#9fd3ff'; ctx.font = 'bold ' + Math.max(6, Math.round(Math.min(box.h * 0.75, box.w / 3.4))) + 'px "Courier New", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.grupo === 'ponto' ? '⏱' + txt : txt, 0, 0); ctx.restore(); void r;
  }
  function panelHtml(obj) {
    const m = modeloDe(obj), d = dados(obj), esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let h = '<div class="map-panel-section"><div class="map-panel-section-title">🕒 ' + esc(m.rotulo) + '</div>';
    if (m.grupo === 'analogico') {
      h += '<label class="map-panel-field">Ponteiro dos segundos <select id="ccs-mov"><option value="tic_tac"' + (d.movementType === 'tic_tac' ? ' selected' : '') + '>Tic-tac (salta 1 vez por segundo)</option><option value="continuous"' + (d.movementType === 'continuous' ? ' selected' : '') + '>Contínuo (varredura, silencioso)</option></select></label>';
      h += '<label class="map-panel-field"><input type="checkbox" id="ccs-som"' + (d.som !== false && d.movementType === 'tic_tac' ? ' checked' : '') + (d.movementType !== 'tic_tac' ? ' disabled' : '') + '> Som de tic-tac (3D, só de perto)</label>';
    } else if (m.grupo === 'led') {
      h += '<label class="map-panel-field">Cor dos LEDs <select id="ccs-cor">' + Object.keys(CORES_LED).map((c) => '<option value="' + c + '"' + (c === d.corLed ? ' selected' : '') + '>' + CORES_LED[c] + '</option>').join('') + '</select></label>';
    } else {
      h += '<button type="button" class="btn sm" id="ccs-abrir" style="margin:4px 0">🕒 Bater ponto / ver registros</button>';
    }
    h += '<div style="font-size:11px;opacity:.7;margin-top:2px">A hora vem do relógio do cenário (TimeManager).</div></div>';
    return h;
  }
  function wirePanel(panel, obj) {
    const grava = (patch) => { if (IT()) IT().gravar(obj.id, 'relogio', patch, { refazer: false }); const eng = window.View3D && View3D._engine, rt = eng && eng._ccs && eng._ccs.get(obj.id); if (rt) { rt.ultimo = null; rt.segInt = null; } };
    panel.querySelector('#ccs-mov')?.addEventListener('change', (e) => { grava({ movementType: e.target.value, som: e.target.value === 'tic_tac' }); const s = panel.querySelector('#ccs-som'); if (s) { s.disabled = e.target.value !== 'tic_tac'; s.checked = e.target.value === 'tic_tac'; } });
    panel.querySelector('#ccs-som')?.addEventListener('change', (e) => grava({ som: e.target.checked }));
    panel.querySelector('#ccs-cor')?.addEventListener('change', (e) => grava({ corLed: e.target.value }));
    panel.querySelector('#ccs-abrir')?.addEventListener('click', () => CommercialClockSystem.abrirPonto(obj.id));
  }
  function registrar() {
    const I = IT(); if (!I || !I.registrar || CommercialClockSystem._registrado) return; CommercialClockSystem._registrado = true;
    Object.keys(MODELOS).forEach((k) => {
      const m = MODELOS[k], analog = m.grupo === 'analogico';
      I.registrar(m.tipo, {
        rotulo: m.rotulo, categoria: m.grupo === 'ponto' ? 'escritorio' : 'mobiliario', especial: false,
        perfil: analog ? { shape: 'cylinder', r: m.diam / 2, h: m.prof, y0: 0, color: m.aro } : { w: m.W, d: Math.max(0.12, m.prof), h: m.H, y0: 0, color: m.grupo === 'led' ? 0x111214 : 0xd9dce0 },
        icone: ICONES[m.grupo],
        build: (engine, obj, baseY, wf, cw, perfil) => CommercialClockSystem.construir(engine, obj, perfil, baseY, wf, cw),
        matchesDraw2D: (obj) => obj.tipo === m.tipo, draw2D,
        panelHtml, wirePanel,
        aplicarMaterial: () => {},   /* [174ª] a cor do objeto já é usada pelo próprio construtor (aro/carcaça); sem isto o motor pintava ponteiros, teclas e o ponteiro vermelho com a cor do aro */
        clique3D: m.grupo === 'ponto' ? (entity) => { if (window.View3D && View3D._modelarObjetosHabilitado) return false; const o = entity && (entity.ref || entity); const id = (o && o.id) || (entity && entity.id); if (!id) return false; CommercialClockSystem.baterPonto(id, CommercialClockSystem._ultimoQuem || 'Usuário', 'usuario'); CommercialClockSystem.abrirPonto(id); return true; } : null,
      });
      if (I._alturas) I._alturas[m.tipo] = m.elev;   // nasce na altura de instalação de mercado (base do corpo)
      if (window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(m.tipo, k === 'comercial' || k === 'led_hms' ? 'basico' : 'especial');
      if (window.TextMapas) TextMapas.DE_PAREDE[m.tipo] = m.elev;
    });
    /* o tipo antigo 'relogio' (objecttypes/relogio.js) passa a ser o analógico comercial novo: matchesMesh3D sem exigir o cilindro do perfil */
    const def = window.ObjectTypes && ObjectTypes.get('relogio'); if (def) def.matchesMesh3D = (o) => o.tipo === 'relogio';
  }
  registrar(); document.addEventListener('DOMContentLoaded', registrar);

  // por quadro (dentro do loop do "Ver em 3D") — sem setInterval próprio
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => CommercialClockSystem.atualizar(dt, view, eng));
  // horários de entrada, almoço e saída: o mascote vai bater o ponto (se houver relógio de ponto no mapa)
  try { if (TMg() && TMg().on) TMg().on('onHourChanged', (e) => { if (e && [8, 12, 13, 18].indexOf(e.hora) >= 0) CommercialClockSystem.mascoteBaterPonto(); }); } catch (e) { /* ignora */ }

  // apelidos para a legenda do ASCII / tags: re = relogio_analogico_continuo, rd = relogio_digital_7_segmentos, …
  if (window.TextMapas) Object.assign(TextMapas.APELIDOS, {
    relogio_analogico: 'relogio', relogio_analogico_tic_tac: 'relogio', relogio_comercial: 'relogio',
    relogio_analogico_continuo: { tipo: 'relogio_silencioso', extra: { relogio: { movementType: 'continuous', som: false } } },
    relogio_continuo: { tipo: 'relogio_silencioso', extra: { relogio: { movementType: 'continuous', som: false } } }, relogio_silencioso: 'relogio_silencioso',
    relogio_digital: 'relogio_led', relogio_digital_7_segmentos: 'relogio_led', relogio_led: 'relogio_led', relogio_7_segmentos: 'relogio_led',
    relogio_digital_grande: 'relogio_led_grande', relogio_led_grande: 'relogio_led_grande', relogio_ponto: 'relogio_ponto', relogio_de_ponto: 'relogio_ponto', ponto: 'relogio_ponto', rep: 'relogio_ponto',
    relogio_madeira: 'relogio_madeira', relogio_industrial: 'relogio_industrial',
  });

  /* [314ª] apoio ao script de fábrica */
  CommercialClockSystem.garantirScript = garantirScript;
  CommercialClockSystem.SCRIPT_RELOGIO = SCRIPT_RELOGIO;
  CommercialClockSystem.horaDe = function (obj) {
    const tm = TMg(), hx = tm ? (tm.horaExata ? tm.horaExata() : tm.hora()) : (() => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; })();
    const rr = (obj && obj.relogio) || {}; if (rr.parado != null && rr.parado !== '' && Number.isFinite(+rr.parado)) return +rr.parado;
    return (((hx * 3600 + (+rr.ajusteSeg || 0)) % 86400) + 86400) % 86400 / 3600;
  };
  CommercialClockSystem.horaTexto = function (obj) { const si = Math.floor(CommercialClockSystem.horaDe(obj) * 3600); return [Math.floor(si / 3600) % 24, Math.floor(si / 60) % 60, si % 60].map((v) => String(v).padStart(2, '0')).join(':'); };
  window.CommercialClockSystem = CommercialClockSystem;
})();
