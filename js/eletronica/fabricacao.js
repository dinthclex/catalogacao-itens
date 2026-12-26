/* =====================================================================================================================
 * js/eletronica/fabricacao.js — [281ª rodada, 23/10/2026] FASE DE MANUFATURA: FRESADORA CNC + ESTAÇÃO DE SOLDA/TESTE/REPARO
 *
 * Pedido (prompt-IA eletrônica.txt): "o usuário deve interagir com duas máquinas virtuais no cenário 3D para fabricar, soldar e diagnosticar a
 * placa de circuito físico" — (1) fresadora/CNC portátil de bancada que corta e isola as trilhas numa placa virgem de FENOLITE (marrom-
 * amarelada) ou FIBRA DE VIDRO (verde translúcida), com a cabeça seguindo as coordenadas das trilhas do CircuitoCore, a placa sendo
 * "desbastada" em tempo real e poeira saindo da fresa; (2) estação automatizada com braços robóticos: (A) SOLDAGEM — posiciona os
 * componentes e solda (flashes e fumaça do fluxo), (B) CHECAGEM — pontas de prova tocam os pads e acusam trilha incompleta/curto/solda
 * fria/componente queimado num relatório na tela interna, (C) REPARO — refaz a solda, troca o componente com calor ou solda um jumper.
 * Requisitos técnicos atendidos:
 *  • ManufacturingPipeline (máquina de estados): VIRGEM → FRESANDO → FRESADO → SOLDANDO → TESTANDO → (REPARANDO) → PRONTO_E_FUNCIONAL.
 *  • Tween encadeado (.chain()) — implementação própria e compatível com a ideia do Tween.js (to/easing/onUpdate/onComplete/chain/start),
 *    movendo a cabeça da CNC e os braços ponto a ponto pelas coordenadas das trilhas/ilhas/componentes da PCB desenhada no modo protoboard.
 *  • TIME SCALING ("⏩ Fabricação rápida"): animationSpeedMultiplier (1×, 2×, 5×, 10×, 20×) escala o delta de tempo que vai para o grupo de
 *    tweens no laço do 3D (as durações dos tweens NÃO são alteradas, então as trajetórias e o encadeamento ficam intactos) e também o tempo
 *    de vida e a taxa de emissão das partículas (ParticleEmitter, js/objetos/fx-particulas.js).
 *  • Materiais: fenolite opaco e rústico (roughness alta), fibra de vidro brilhante e levemente translúcida com trama; cobre com
 *    metalness 1,0 e roughness 0,2.
 *  • "Configurações 3D › Elementos simulados" desligado = as máquinas param onde estão.
 * Uso: E na fresadora (ou na estação) abre o painel: escolha a protoboard cujo circuito/PCB será fabricado, o material, ▶ Iniciar e
 * ⏩ Fabricação rápida. A placa pronta sai da estação como objeto "Placa de circuito montada" (vai para a mão com E).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, MM = 0.001;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };

  // ═════════════════════════════════════ mini-Tween (encadeável, tempo controlado de fora) ═════════════════════════════════════
  const Easing = { linear: (t) => t, inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), out: (t) => 1 - (1 - t) * (1 - t) };
  class TweenGroup { constructor() { this.lista = []; this.tempo = 0; } add(t) { this.lista.push(t); } remove(t) { const i = this.lista.indexOf(t); if (i >= 0) this.lista.splice(i, 1); } update(tempo) { this.tempo = tempo; this.lista.slice().forEach((t) => t._update(tempo)); } limpar() { this.lista = []; } }
  class Tween {
    constructor(obj, grupo) { this.obj = obj; this.g = grupo; this._dur = 0; this._para = {}; this._ease = Easing.inOut; this._prox = []; this._ini = null; this._de = {}; }
    to(props, ms) { this._para = props; this._dur = Math.max(1, ms); return this; }
    easing(f) { this._ease = f; return this; }
    onStart(f) { this._onStart = f; return this; } onUpdate(f) { this._onUpdate = f; return this; } onComplete(f) { this._onComplete = f; return this; }
    chain(...ts) { this._prox = ts; return this; }
    start(tempo) { this._ini = tempo == null ? this.g.tempo : tempo; Object.keys(this._para).forEach((k) => { this._de[k] = this.obj[k]; }); this.g.add(this); if (this._onStart) this._onStart(this.obj); return this; }
    _update(tempo) {
      const t = Math.max(0, Math.min(1, (tempo - this._ini) / this._dur)), e = this._ease(t);
      Object.keys(this._para).forEach((k) => { this.obj[k] = this._de[k] + (this._para[k] - this._de[k]) * e; });
      if (this._onUpdate) this._onUpdate(this.obj, e);
      if (t >= 1) { this.g.remove(this); if (this._onComplete) this._onComplete(this.obj); const fim = this._ini + this._dur; this._prox.forEach((n) => n.start(fim)); }
    }
  }
  /** encadeia uma lista de tweens (a.chain(b), b.chain(c)…) e devolve o primeiro */
  function encadear(ts) { for (let i = 0; i < ts.length - 1; i++) ts[i].chain(ts[i + 1]); return ts[0]; }

  // ═════════════════════════════════════ modelos 3D das máquinas ═════════════════════════════════════
  const alu = (K) => K.metal(0xc4c8cc, 0.32), preto = (K) => K.plastico(0x1b1d21, 0.5), azul = (K) => K.pintado(0x1d4ed8);
  /** Fresadora CNC de bancada (tipo "3018": área útil 30 × 18 cm) — pórtico (Y), carro (X) e fuso (Z) são subgrupos animados */
  function cnc(P, c) {
    const { K } = c, W = 0.40, D = 0.34;
    P.caixa(W, 0.02, D, 0, 0.01, 0, preto(K), { r: 0.004 });   /* base */
    [-1, 1].forEach((s) => { P.caixa(0.02, 0.06, D, s * (W / 2 - 0.01), 0.04, 0, alu(K)); P.cil(0.004, 0.004, D - 0.02, s * 0.16, 0.055, 0, K.cromo(), { rx: Math.PI / 2, seg: 10 }); });   /* laterais e guias lineares do eixo Y */
    P.cil(0.004, 0.004, D - 0.02, 0, 0.045, 0, K.metal(0x8a8f96, 0.35), { rx: Math.PI / 2, seg: 10 });   /* fuso trapezoidal do Y */
    P.caixa(0.32, 0.012, 0.2, 0, 0.066, 0, alu(K));   /* mesa em T (alumínio) */
    [-1, 1].forEach((s) => { [-0.07, 0.07].forEach((z) => P.caixa(0.026, 0.018, 0.03, s * 0.153, 0.0525, z, K.plastico(0x111111, 0.5))); P.caixa(W - 0.04, 0.05, 0.01, 0, 0.045, s * (D / 2 - 0.005), alu(K)); }); P.caixa(0.03, 0.022, 0.024, 0, 0.05, 0, K.metal(0xb8912f, 0.35));   /* [378ª] patins nas guias, castanha do fuso e as cabeceiras que seguram as guias (a mesa flutuava) */
    for (let i = -3; i <= 3; i++) P.caixa(0.32, 0.002, 0.006, 0, 0.073, i * 0.028, K.metal(0x6b7280, 0.4));   /* rasgos em T */
    P.caixa(0.06, 0.05, 0.04, 0, 0.03, D / 2 + 0.005, azul(K), { r: 0.004 });   /* caixa da controladora (GRBL) */
    P.caixa(0.04, 0.012, 0.002, 0, 0.04, D / 2 + 0.026, K.tela(0x0b1020));
    P.cil(0.012, 0.012, 0.02, 0.17, 0.04, D / 2 - 0.02, K.plastico(0xd32f2f, 0.4), { rx: Math.PI / 2, seg: 16, parte: 'ligar' });   /* botão de emergência */
    /* pórtico (eixo Y — anda ao longo de z) */
    P.sub(0, 0, 0, { parte: 'cnc-portico' }, (Q) => {
      [-1, 1].forEach((s) => Q.caixa(0.02, 0.2, 0.06, s * (W / 2 - 0.03), 0.17, 0, alu(K), { r: 0.002 }));
      Q.caixa(W - 0.04, 0.04, 0.03, 0, 0.25, 0, alu(K), { r: 0.002 });   /* travessa */
      [0.235, 0.265].forEach((y) => Q.cil(0.004, 0.004, W - 0.06, 0, y, 0.02, K.cromo(), { rz: Math.PI / 2, seg: 10 }));   /* guias do X */
      Q.caixa(0.042, 0.042, 0.04, W / 2 - 0.02, 0.25, -0.03, preto(K), { r: 0.002 });   /* motor de passo NEMA 17 do X */
      /* carro (eixo X — anda ao longo de x) */
      Q.sub(0, 0, 0, { parte: 'cnc-carro' }, (R) => {
        R.caixa(0.07, 0.08, 0.02, 0, 0.24, 0.035, K.plastico(0x111111, 0.4), { r: 0.003 });
        R.caixa(0.042, 0.042, 0.04, 0, 0.3, 0.05, preto(K), { r: 0.002 });   /* motor do Z */
        /* fuso/spindle (eixo Z — sobe/desce): motor 775 + pinça ER11 + fresa V (30°, 0,1 mm) */
        R.sub(0, 0, 0.065, { parte: 'cnc-fuso' }, (F) => {
          F.cil(0.026, 0.026, 0.07, 0, 0.09, 0, K.metal(0x2b2f35, 0.3), { seg: 24 }); F.cil(0.028, 0.028, 0.012, 0, 0.13, 0, K.plastico(0x1d4ed8, 0.4), { seg: 24 });
          for (let i = 0; i < 8; i++) F.caixa(0.003, 0.05, 0.006, Math.cos(i * Math.PI / 4) * 0.026, 0.09, Math.sin(i * Math.PI / 4) * 0.026, K.metal(0x3b3f45, 0.3), { ry: -i * Math.PI / 4 });   /* aletas */
          F.cil(0.008, 0.01, 0.022, 0, 0.044, 0, K.cromo(), { seg: 16 }); F.cil(0.0095, 0.0095, 0.006, 0, 0.034, 0, K.metal(0xa8adb3, 0.25), { seg: 6 });   /* pinça + porca */
          F.cil(0.0016, 0.0016, 0.016, 0, 0.022, 0, K.metal(0xd4af37, 0.25), { seg: 10 }); F.cil(0.0016, 0.00005, 0.006, 0, 0.011, 0, K.metal(0xd4af37, 0.2), { seg: 10 });   /* fresa (haste dourada) com ponta em V em y = 0,008 */
        });
      });
    });
    P.caixa(0.042, 0.042, 0.04, 0, 0.04, -D / 2 + 0.02, preto(K), { r: 0.002 });   /* motor do Y */
  }
  /** Estação automatizada de solda, checagem e reparo — gabinete com porta de vidro, 2 braços (A: pinça + ferro; B: pontas de prova), bandeja de componentes e tela */
  function estacao(P, c) {
    const { K } = c, W = 0.62, D = 0.5, H = 0.56;
    P.caixa(W, 0.18, D, 0, 0.09, 0, K.pintado(0x334155), { r: 0.006 });   /* gabinete (eletrônica, exaustor) */
    P.caixa(W, 0.012, D, 0, 0.186, 0, K.plastico(0x0f172a, 0.6));   /* tampo antiestático */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.02, H - 0.19, 0.02, sx * (W / 2 - 0.01), 0.19 + (H - 0.19) / 2, sz * (D / 2 - 0.01), alu(K)));   /* colunas */
    P.caixa(W, 0.02, D, 0, H, 0, alu(K)); P.caixa(W - 0.04, 0.005, D - 0.04, 0, H - 0.012, 0, K.emissor(0xf8fafc, 0.6));   /* teto + luminária de LED */
    P.caixa(W - 0.02, H - 0.21, 0.004, 0, 0.19 + (H - 0.21) / 2, D / 2 - 0.004, K.vidro(0xcfe8ff, 0.18));   /* porta de vidro (frente) */
    [-1, 1].forEach((s) => P.caixa(0.004, H - 0.21, D - 0.02, s * (W / 2 - 0.004), 0.19 + (H - 0.21) / 2, 0, K.vidro(0xcfe8ff, 0.14)));
    P.caixa(0.11, 0.03, 0.08, 0, 0.21, 0.02, K.plastico(0x1f2937, 0.5));   /* berço da placa (garras) */
    P.caixa(0.14, 0.012, 0.06, 0, 0.198, 0.17, K.plastico(0x1d4ed8, 0.45));   /* bandeja de componentes (na frente, ao alcance dos dois braços) */
    for (let i = 0; i < 6; i++) P.caixa(0.018, 0.006, 0.05, -0.05 + i * 0.02, 0.206, 0.17, K.plastico([0xd9c7a0, 0x1b1b1b, 0xe07a1a, 0x1e3a8a, 0xef4444, 0x16a34a][i], 0.5));
    P.caixa(0.05, 0.03, 0.05, -0.2, 0.2, 0.16, K.metal(0x9ca3af, 0.3)); P.cil(0.012, 0.012, 0.01, -0.2, 0.22, 0.16, K.metal(0xd4af37, 0.3), { seg: 14 });   /* carretel de solda */
    P.caixa(0.03, 0.11, 0.01, 0, 0.24, -D / 2 + 0.012, alu(K));   /* [378ª] pé da tela */
    P.sub(0, 0.33, -D / 2 + 0.012, { parte: 'sold-tela' }, (Q) => { Q.caixa(0.24, 0.15, 0.012, 0, 0, 0, K.plastico(0x111111, 0.4), { r: 0.004 }); });
    /* braços (base giratória + ombro + cotovelo + punho), montados atrás */
    const braco = (nome, x, corTool) => P.sub(x, 0.192, -0.14, { parte: nome }, (Q) => {
      Q.cil(0.04, 0.045, 0.03, 0, 0.015, 0, K.pintado(0xf59e0b), { seg: 24 });
      Q.sub(0, 0.03, 0, { parte: nome + ':yaw' }, (Y) => {
        Y.cil(0.03, 0.03, 0.04, 0, 0.02, 0, K.pintado(0xf59e0b), { seg: 20 });
        Y.sub(0, 0.05, 0, { parte: nome + ':ombro' }, (O) => {
          O.cil(0.02, 0.02, 0.05, 0, 0, 0, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 16 }); O.caixa(0.03, 0.2, 0.03, 0, 0.1, 0, K.pintado(0xf59e0b), { r: 0.006 });
          O.sub(0, 0.2, 0, { parte: nome + ':cotovelo' }, (Co) => {
            Co.cil(0.016, 0.016, 0.04, 0, 0, 0, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 16 }); Co.caixa(0.024, 0.19, 0.024, 0, 0.095, 0, K.pintado(0xf59e0b), { r: 0.005 });
            Co.sub(0, 0.19, 0, { parte: nome + ':punho' }, (Pu) => {
              Pu.cil(0.012, 0.012, 0.03, 0, 0, 0, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 14 });
              if (corTool === 'ferro') { Pu.cil(0.007, 0.007, 0.05, 0, 0.03, 0, K.plastico(0x1d4ed8, 0.4), { seg: 12 }); Pu.cil(0.002, 0.0005, 0.02, 0, 0.065, 0, K.metal(0x9ca3af, 0.3), { seg: 10 }); [-1, 1].forEach((s) => Pu.caixa(0.003, 0.02, 0.006, s * 0.012, 0.03, 0, K.cromo())); }   /* ferro de solda + pinça */
              else { [-1, 1].forEach((s) => { Pu.cil(0.0025, 0.0025, 0.05, s * 0.008, 0.03, 0, K.plastico(s > 0 ? 0xd32f2f : 0x111111, 0.4), { seg: 10 }); Pu.cil(0.0006, 0.0001, 0.015, s * 0.008, 0.062, 0, K.cromo(), { seg: 8 }); }); }   /* pontas de prova */
            });
          });
        });
      });
    });
    braco('sold-bracoA', -0.17, 'ferro'); braco('sold-bracoB', 0.17, 'prova');
  }
  CC.reg('fresadora-cnc', { rotulo: 'Fresadora CNC de bancada (placas de circuito)', icone: '🛠️', cat: 'eletronica', semEmpilhar: true, modelos: {
    cnc3018: { rotulo: 'Fresadora CNC 3018 (área 30 × 18 cm, fuso 775, GRBL)', info: 'E abre o painel de fabricação: escolha a protoboard (circuito/PCB), o material e ▶ Iniciar. ⏩ Fabricação rápida acelera.', w: 0.4, d: 0.36, h: 0.36, build: cnc } } });
  CC.reg('estacao-solda', { rotulo: 'Estação automatizada de solda, teste e reparo', icone: '🤖', cat: 'eletronica', semEmpilhar: true, modelos: {
    auto: { rotulo: 'Estação de solda/teste/reparo (2 braços robóticos, tela de diagnóstico)', info: 'Recebe a placa fresada (da fresadora a até 4 m), solda os componentes, testa com as pontas de prova e repara o que der.', w: 0.62, d: 0.5, h: 0.57, build: estacao } } });

  // ═════════════════════════════════════ placa montada (objeto final) ═════════════════════════════════════
  function placaMontada(P, c) {
    const { K, T } = c, o = c.obj || {}, ci = o.circuito || {}, B = ci.pcb || { w: 50, h: 40, trilhas: [], pos: {} }, fibra = (o.material || B.material) === 'fibra';
    P.caixa(B.w * MM, 0.0016, B.h * MM, 0, 0.0008, 0, fibra ? K.plastico(0x2f6b3c, 0.25) : K.plastico(0xb07a3c, 0.85));
    const cobre = K.metal(0xd88a4a, 0.2), estanho = K.metal(0xd8dce0, 0.25), cx = B.w / 2, cy = B.h / 2, P3 = (x, y) => [(x - cx) * MM, (y - cy) * MM];
    (B.trilhas || []).forEach((t) => { for (let i = 1; i < t.pts.length; i++) { const [ax, az] = P3(...t.pts[i - 1]), [bx, bz] = P3(...t.pts[i]), L = Math.hypot(bx - ax, bz - az); P.caixa(L + 0.0006, 0.00005, 0.0006, (ax + bx) / 2, t.camada === 'bot' ? -0.00003 : 0.00163, (az + bz) / 2, cobre, { ry: -Math.atan2(bz - az, bx - ax) }); } });
    const CK = window.CircuitoCore; if (!CK) return;
    (ci.comps || []).forEach((k) => { const p = (B.pos || {})[k.id] || { x: 10, y: 10 }, ps = CK.pinosDe(Object.assign({}, k, { c: 0, r: 0 })).map(([dc, dr]) => P3(p.x + dc * 2.54, p.y + dr * 2.54));
      ps.forEach(([x, z]) => { P.cil(0.0009, 0.0009, 0.0001, x, 0.00165, z, estanho, { seg: 12 }); P.cil(0.00085, 0.0003, 0.0008, x, 0.002, z, estanho, { seg: 10 }); });
      const xs = ps.map((q) => q[0]), zs = ps.map((q) => q[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2, L = CK.LIB[k.tipo] || {};
      if (k.tipo === 'led') { const cor = (CK.LEDS[k.cor || 'vermelho'] || {}).cor; P.cil(0.0025, 0.0025, 0.0054, mx, 0.0045, mz, K.vidro(cor, 0.8), { seg: 18 }); P.esfera(0.0025, mx, 0.0072, mz, K.vidro(cor, 0.8), { seg: 18, thetaL: Math.PI / 2 }); }
      else if (L.dip) P.caixa(Math.max(...xs) - Math.min(...xs) + 0.002, 0.0033, Math.max(...zs) - Math.min(...zs) - 0.0012, mx, 0.0035, mz, K.plastico(0x1b1b1b, 0.6));
      else if (k.tipo === 'cap_eletrolitico') P.cil(0.00315, 0.00315, 0.011, mx, 0.0075, mz, K.plastico(0x1e3a8a, 0.4), { seg: 18 });
      else P.caixa(Math.max(0.003, Math.max(...xs) - Math.min(...xs) - 0.001), 0.0025, Math.max(0.0025, Math.max(...zs) - Math.min(...zs) + 0.0022), mx, 0.003, mz, K.plastico(k.tipo === 'resistor' ? 0xd9c7a0 : 0x2a2a2a, 0.5));
    });
  }
  CC.reg('pcb-montada', { rotulo: 'Placa de circuito montada (saída da linha de produção)', icone: '🟩', cat: 'eletronica', mao: true, nomeMao: 'a placa montada', modelos: {
    placa: { rotulo: 'Placa de circuito impresso montada e testada', info: 'Feita na fresadora + estação de solda. O painel mostra o relatório de teste.', w: 0.06, d: 0.05, h: 0.012, build: placaMontada } },
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🟩 Placa fabricada</div><div style="font-size:12px">' + (o.relatorio281 ? o.relatorio281.map((l) => '<div>' + String(l).replace(/</g, '&lt;') + '</div>').join('') : 'Sem relatório.') + '</div></div>' });

  // ═════════════════════════════════════ ManufacturingPipeline ═════════════════════════════════════
  const STATUS = Object.freeze({ VIRGEM: 'VIRGEM', FRESANDO: 'FRESANDO', FRESADO: 'FRESADO', SOLDANDO: 'SOLDANDO', TESTANDO: 'TESTANDO', REPARANDO: 'REPARANDO', PRONTO_E_FUNCIONAL: 'PRONTO_E_FUNCIONAL' });
  const ROT_STATUS = { VIRGEM: 'Placa virgem na mesa', FRESANDO: 'Fresando (isolação das trilhas)', FRESADO: 'Fresada — aguardando a estação', SOLDANDO: 'Soldando os componentes', TESTANDO: 'Testando (pontas de prova)', REPARANDO: 'Reparando', PRONTO_E_FUNCIONAL: 'Pronta e funcional ✔' };
  const GR = 2.54, LARG = 0.6;
  /** PCB a partir do circuito (a do modo protoboard; sem ela, posições como na protoboard e trilhas retas automáticas entre os pads de cada nó) */
  function pcbDe(ci) {
    if (ci && ci.pcb368) return JSON.parse(JSON.stringify(ci.pcb368));   /* [368ª] placa da Bancada de eletrônica (js/eletronica/fabrica-placas-368.js) */
    const CK = window.CircuitoCore, c = JSON.parse(JSON.stringify(ci || {}));
    if (!c.pcb || !c.pcb.pos) {
      const ks = c.comps || [], pos = {}; ks.forEach((k, i) => { pos[k.id] = { x: 8 + (i % 5) * 14, y: 8 + Math.floor(i / 5) * 14 }; });
      const xs = Object.values(pos).map((p) => p.x), ys = Object.values(pos).map((p) => p.y); c.pcb = { pos, trilhas: [], material: 'fenolite', w: Math.max(40, Math.max(0, ...xs) + 30), h: Math.max(30, Math.max(0, ...ys) + 20) };
    }
    const net = CK.netlist(c), pads = []; net.comps.forEach(({ k, nos }) => { const p = c.pcb.pos[k.id] || { x: 10, y: 10 }; CK.pinosDe(Object.assign({}, k, { c: 0, r: 0 })).forEach(([dc, dr], i) => pads.push({ x: p.x + dc * GR, y: p.y + dr * GR, no: nos[i], k: k.id, i })); });
    return { c, pads, net };
  }
  /** caminho da fresa: contorno de isolação de cada trilha (as duas bordas, afastadas de meia largura + 0,2 mm) e um anel em volta de cada ilha */
  function caminhoFresa(B, pads) {
    const off = LARG / 2 + 0.2, out = [];
    (B.trilhas || []).forEach((t) => { if ((t.camada || 'top') === 'top' && B.material !== 'fibra' && false) return; for (let i = 1; i < t.pts.length; i++) { const [ax, ay] = t.pts[i - 1], [bx, by] = t.pts[i], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * off, ny = (bx - ax) / L * off; out.push([[ax + nx, ay + ny], [bx + nx, by + ny]]); out.push([[bx - nx, by - ny], [ax - nx, ay - ny]]); } });
    pads.forEach((p) => { const r = 1.25, pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; pts.push([p.x + Math.cos(a) * r, p.y + Math.sin(a) * r]); } out.push(pts); });
    /* ordem: vizinho mais próximo (menos deslocamento em vazio) */
    const ord = []; let pos = [0, 0]; const rest = out.slice();
    while (rest.length) { let bi = 0, bd = 1e9, inv = false; rest.forEach((pl, i) => { const d0 = Math.hypot(pl[0][0] - pos[0], pl[0][1] - pos[1]), d1 = Math.hypot(pl[pl.length - 1][0] - pos[0], pl[pl.length - 1][1] - pos[1]); if (d0 < bd) { bd = d0; bi = i; inv = false; } if (d1 < bd) { bd = d1; bi = i; inv = true; } }); const pl = rest.splice(bi, 1)[0]; const q = inv ? pl.slice().reverse() : pl; ord.push(q); pos = q[q.length - 1]; }
    return ord;
  }
  class ManufacturingPipeline {
    constructor(cncObj) { this.cncId = cncObj.id; this.status = STATUS.VIRGEM; this.animationSpeedMultiplier = 1; this.rapida = false; this.grupo = new TweenGroup(); this.tempo = 0; this.progresso = 0; this.relatorio = []; this.pausado = false; this.cab = { x: 0, y: 0, z: 30 }; }
    /** "⏩ Fabricação Rápida": liga com o multiplicador escolhido (5× padrão) ou volta ao tempo real (1×) */
    setFabricacaoRapida(on, mult) { this.rapida = !!on; this.animationSpeedMultiplier = on ? Math.max(1, +mult || 5) : 1; }
    /** chamado a cada quadro com o dt REAL: o tempo dos tweens avança dt × multiplicador (as durações dos tweens não mudam) */
    update(dt) { if (this.pausado) return; const esc = dt * 1000 * this.animationSpeedMultiplier; this.tempo += esc; this.grupo.update(this.tempo); }
  }
  const PIPES = new Map();   /* id da fresadora → { pipe, … runtime } */

  // ═════════════════════════════════════ runtime: malhas, textura da placa e partículas ═════════════════════════════════════
  function grupoDe(eng, id) { let g = null; eng._group.children.forEach((x) => { if (!g && x.userData && x.userData.objRef && x.userData.objRef.id === id) g = x; }); return g; }
  const parteDe = (g, nome) => { let r = null; g.traverse((m) => { if (!r && m.userData && m.userData.parte === nome) r = m; }); return r; };
  function texPlaca(T, B, material) {
    const k = 8, w = Math.max(64, Math.round(B.w * k)), h = Math.max(64, Math.round(B.h * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.fillStyle = '#c87533'; g.fillRect(0, 0, w, h); for (let i = 0; i < w * h * 0.02; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,220,180,.12)' : 'rgba(90,40,10,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }   /* cobre virgem escovado */
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return { cv, g, t, k, substrato: material === 'fibra' ? '#3f7d4f' : '#b88a4e' };
  }
  function montarPlacaNaMesa(rt, T, alturaMesa) {
    const B = rt.B, fib = rt.material === 'fibra', tx = texPlaca(T, B, rt.material);
    const matTop = new T.MeshStandardMaterial({ map: tx.t, metalness: 1.0, roughness: 0.2 });   /* cobre: metalness 1, roughness 0,2 */
    const matLado = fib ? new T.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.88 }) : new T.MeshStandardMaterial({ color: 0xb07a3c, roughness: 0.92, metalness: 0 });
    const m = new T.Mesh(new T.BoxGeometry(B.w * MM, 1.6 * MM, B.h * MM), [matLado, matLado, matTop, matLado, matLado, matLado]); m.position.y = alturaMesa + 0.8 * MM; m.userData = { semPick: true, naoSalvar: true, placa281: true };
    rt.placa = m; rt.tx = tx; return m;
  }
  /** pinta o rasgo da fresa (substrato aparecendo) do ponto a ao ponto b (mm da placa) */
  function desbastar(rt, a, b) { const { g, k, substrato } = rt.tx; g.strokeStyle = substrato; g.lineCap = 'round'; g.lineWidth = 0.35 * k; g.beginPath(); g.moveTo(a[0] * k, a[1] * k); g.lineTo(b[0] * k, b[1] * k); g.stroke(); rt.tx.t.needsUpdate = true; }
  function emissor(eng) { const E = eng._fab281 || (eng._fab281 = {}); if (E.p && E.p.pontos.parent) return E.p; if (!window.ParticleEmitter) return null; E.p = new ParticleEmitter(eng.THREE, { max: 3000, gravidade: -2.2, arrasto: 1.2, tam: 0.0016, vida: 1.4, alfa: 0.9, nome: 'fab281' }); (eng.scene || eng._group).add(E.p.pontos); return E.p; }
  function fumaca(eng) { const E = eng._fab281 || (eng._fab281 = {}); if (E.f && E.f.pontos.parent) return E.f; if (!window.ParticleEmitter) return null; E.f = new ParticleEmitter(eng.THREE, { max: 1500, gravidade: 0.08, arrasto: 0.6, tam: 0.006, cresce: 3, vida: 1.6, alfa: 0.35, corA: 0xe5e7eb, corB: 0xcbd5e1, nome: 'fumaca281' }); (eng.scene || eng._group).add(E.f.pontos); return E.f; }

  // ── FRESAGEM ──
  function iniciarFresagem(view, cncObj, pbObj, material) {
    const eng = view._engine, T = eng.THREE, g = grupoDe(eng, cncObj.id); if (!g) { toast('Fresadora não está no 3D.', 'error'); return; }
    const { c, pads } = pcbDe(pbObj.circuito); const B = c.pcb; B.material = material;
    const old = PIPES.get(cncObj.id); if (old && old.placa && old.placa.parent) old.placa.parent.remove(old.placa);
    const pipe = new ManufacturingPipeline(cncObj), rt = { pipe, B, pads, material, circ: c, origem: pbObj.id, cncId: cncObj.id, nome: pbObj.nome || 'placa' };
    if (old) pipe.setFabricacaoRapida(old.pipe.rapida, old.pipe.animationSpeedMultiplier);
    PIPES.set(cncObj.id, rt);
    const mesaY = 0.072; g.add(montarPlacaNaMesa(rt, T, mesaY));
    const caminho = caminhoFresa(B, pads), total = caminho.reduce((s, pl) => s + pl.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0), 0);
    rt.caminhoTotal = total; rt.cortado = 0;
    const cab = pipe.cab, ALTO = 6, CORTE = -0.05, FEED = 6 / 1000, RAPIDO = 25 / 1000;   /* mm/ms: avanço 6 mm/s cortando; 25 mm/s em vazio */
    const ts = []; let ult = [B.w / 2, B.h / 2];
    const mov = (x, y, z, vel, cortando) => { const d = Math.hypot(x - ult[0], y - ult[1]) + Math.abs(z - (ts.length ? ts[ts.length - 1]._para.z : cab.z)); const tw = new Tween(cab, pipe.grupo).to({ x, y, z }, Math.max(30, d / vel)).easing(cortando ? Easing.linear : Easing.inOut); if (cortando) { const a = ult.slice(); tw.onUpdate((o) => { const p = [o.x, o.y]; if (rt._ant) { desbastar(rt, rt._ant, p); rt.cortado += Math.hypot(p[0] - rt._ant[0], p[1] - rt._ant[1]); } rt._ant = p; rt.cortando = true; }).onStart(() => { rt._ant = a; }); } else tw.onUpdate(() => { rt._ant = null; rt.cortando = false; }); ts.push(tw); ult = [x, y]; };
    cab.x = B.w / 2; cab.y = B.h / 2; cab.z = 30;
    caminho.forEach((pl) => { mov(pl[0][0], pl[0][1], ALTO, RAPIDO, false); mov(pl[0][0], pl[0][1], CORTE, RAPIDO / 3, false); for (let i = 1; i < pl.length; i++) mov(pl[i][0], pl[i][1], CORTE, FEED, true); mov(pl[pl.length - 1][0], pl[pl.length - 1][1], ALTO, RAPIDO, false); });
    mov(B.w / 2, -20, 30, RAPIDO, false);   /* estaciona o pórtico atrás, liberando a placa */
    ts[ts.length - 1].onComplete(() => { pipe.status = STATUS.FRESADO; rt.cortando = false; toast('🟩 Placa fresada (' + (material === 'fibra' ? 'fibra de vidro' : 'fenolite') + '). Abra o painel e envie para a estação de solda.'); atualizarPainel(); });
    pipe.status = STATUS.FRESANDO; encadear(ts).start(pipe.tempo);
    toast('🛠️ Fresando ' + Math.round(total) + ' mm de isolação — ⏩ Fabricação rápida acelera.');
  }
  function animarCNC(eng, rt, g) {
    const cab = rt.pipe.cab, B = rt.B, port = parteDe(g, 'cnc-portico'), carro = parteDe(g, 'cnc-carro'), fuso = parteDe(g, 'cnc-fuso'); if (!port || !carro || !fuso) return;
    /* coordenadas da placa (mm) → máquina: x da placa = x; y da placa = z (profundidade) */
    const px = (cab.x - B.w / 2) * MM, pz = (cab.y - B.h / 2) * MM, pyTip = 0.072 + 1.6 * MM + cab.z * MM;
    port.position.z = pz - 0.065; carro.position.x = px;
    fuso.position.y = pyTip - 0.008;   /* a ponta da fresa está em y = 0,008 no grupo do fuso */
    if (rt.cortando) { const P = emissor(eng); if (P) { const T = eng.THREE, w = g.localToWorld(new T.Vector3(px, 0.072 + 1.7 * MM, pz)); P.escalaTempo = rt.pipe.animationSpeedMultiplier; const n = Math.min(60, Math.ceil(3 * rt.pipe.animationSpeedMultiplier)); const cor = rt.material === 'fibra' ? (Math.random() < 0.5 ? new T.Color(0xc8e6c9) : new T.Color(0xf1f5f9)) : (Math.random() < 0.5 ? new T.Color(0xc08a4a) : new T.Color(0xe0b878)); P.emitir(n, w, { x: 0, y: 0.25, z: 0 }, 0.25, { cor, vida: 1.1 }); } }
  }

  // ── SOLDA, TESTE E REPARO ──
  function estacaoPerto(view, cncObj) { const m = view._map; let best = null, bd = 4; (m.objects || []).forEach((o) => { if (o.tipo !== 'estacao-solda') return; const d = Math.hypot((o.x || 0) - (cncObj.x || 0), (o.y || 0) - (cncObj.y || 0)); if (d < bd) { bd = d; best = o; } }); return best; }
  /** IK de 2 elos no plano do braço: alvo (local do braço) → yaw, ombro, cotovelo */
  /** IK de 2 elos: a FERRAMENTA aponta para baixo; o punho fica 6,5 cm acima da ponta. Ombro e cotovelo giram em x (para a frente), a base em y. */
  const L1B = 0.2, L2B = 0.19, FERR = 0.065, OMBRO_Y = 0.08;
  function ik(braco, alvo) {
    const yaw = Math.atan2(alvo.x, alvo.z), r = Math.hypot(alvo.x, alvo.z), h = alvo.y + FERR - OMBRO_Y, d = Math.min(L1B + L2B - 1e-4, Math.max(0.03, Math.hypot(r, h)));
    const a2 = Math.acos(Math.max(-1, Math.min(1, (L1B * L1B + L2B * L2B - d * d) / (2 * L1B * L2B)))), a1 = Math.atan2(r, h) - Math.acos(Math.max(-1, Math.min(1, (L1B * L1B + d * d - L2B * L2B) / (2 * L1B * d))));
    braco.yaw.rotation.y = yaw; braco.ombro.rotation.x = a1; braco.cotovelo.rotation.x = Math.PI - a2; braco.punho.rotation.x = a2 - a1;   /* a1 + (π − a2) + (a2 − a1) = π → ferramenta para baixo */
  }
  function bracos(g) { const b = (n) => ({ raiz: parteDe(g, n), yaw: parteDe(g, n + ':yaw'), ombro: parteDe(g, n + ':ombro'), cotovelo: parteDe(g, n + ':cotovelo'), punho: parteDe(g, n + ':punho') }); return { A: b('sold-bracoA'), B: b('sold-bracoB') }; }
  function telaEstacao(eng, rt, g) {
    const T = eng.THREE; if (!rt.tela) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(0.22, 0.137), new T.MeshBasicMaterial({ map: t })); const tp = parteDe(g, 'sold-tela'); if (tp) { m.position.set(0, 0, 0.0065); tp.add(m); } rt.tela = { cv, t, m }; }
    const { cv, t } = rt.tela, c = cv.getContext('2d'); c.fillStyle = '#0b1020'; c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#93c5fd'; c.font = 'bold 22px monospace'; c.fillText('ESTAÇÃO S/T/R — ' + rt.nome.slice(0, 18), 14, 34);
    c.fillStyle = rt.pipe.status === STATUS.PRONTO_E_FUNCIONAL ? '#86efac' : '#fde68a'; c.font = 'bold 20px monospace'; c.fillText(ROT_STATUS[rt.pipe.status] || rt.pipe.status, 14, 68);
    c.fillStyle = '#334155'; c.fillRect(14, 82, 484, 14); c.fillStyle = '#22c55e'; c.fillRect(14, 82, 484 * Math.max(0, Math.min(1, rt.prog || 0)), 14);
    c.font = '15px monospace'; (rt.pipe.relatorio || []).slice(-11).forEach((l, i) => { c.fillStyle = /✘|FALHA|curto|incompleta|queimado|fria/i.test(l) ? '#fca5a5' : /✔|OK|reparad/i.test(l) ? '#86efac' : '#e5e7eb'; c.fillText(l.slice(0, 54), 14, 122 + i * 18); });
    c.fillStyle = '#64748b'; c.font = '13px monospace'; c.fillText('velocidade ' + rt.pipe.animationSpeedMultiplier + '×', 380, 310); t.needsUpdate = true;
  }
  function diagnosticar(rt) {
    const CK = window.CircuitoCore, B = rt.B, P = rt.pads, falhas = [];
    /* ligações que deviam existir (mesmo nó) e não têm trilha: union-find dos pads pelas trilhas */
    const pai = P.map((_, i) => i), ach = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
    (B.trilhas || []).forEach((t) => { const ends = [t.pts[0], t.pts[t.pts.length - 1]].map(([x, y]) => P.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.5)); if (ends[0] >= 0 && ends[1] >= 0) pai[ach(ends[0])] = ach(ends[1]); });
    const porNo = {}; P.forEach((p, i) => (porNo[p.no] = porNo[p.no] || []).push(i));
    Object.keys(porNo).forEach((no) => { const ids = porNo[no]; for (let i = 1; i < ids.length; i++) if (ach(ids[0]) !== ach(ids[i])) falhas.push({ tipo: 'trilha', txt: '✘ Trilha incompleta no nó ' + no + ': ' + P[ids[0]].k + '.' + (P[ids[0]].i + 1) + ' ↔ ' + P[ids[i]].k + '.' + (P[ids[i]].i + 1), a: P[ids[0]], b: P[ids[i]] }); });
    /* curto: trilha passando perto de ilha de outro nó */
    (B.trilhas || []).forEach((t) => { for (let i = 1; i < t.pts.length; i++) { const [ax, ay] = t.pts[i - 1], [bx, by] = t.pts[i]; P.forEach((p) => { if (p.no === t.no) return; const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / L)) : 0, d = Math.hypot(p.x - (ax + u * dx), p.y - (ay + u * dy)); if (d < LARG / 2 + 0.9 + 0.05) falhas.push({ tipo: 'curto', txt: '✘ Curto: trilha do nó ' + t.no + ' encostando na ilha ' + p.k + '.' + (p.i + 1), p }); }); } });
    (rt.circ.comps || []).forEach((k) => { if (k.queimado) falhas.push({ tipo: 'queimado', txt: '✘ ' + k.id + ' queimado (medido aberto)', k }); });
    /* soldas frias sorteadas (≈ 4 % das juntas) */
    P.forEach((p) => { if (Math.random() < 0.04) falhas.push({ tipo: 'fria', txt: '✘ Solda fria em ' + p.k + '.' + (p.i + 1) + ' (resistência alta)', p }); });
    void CK; return falhas;
  }
  function iniciarEstacao(view, rt, est) {
    const eng = view._engine, T = eng.THREE, gE = grupoDe(eng, est.id); if (!gE) { toast('Estação não está no 3D.', 'error'); return; }
    const pipe = rt.pipe; rt.estId = est.id; rt.prog = 0; pipe.relatorio = ['Placa recebida: ' + rt.B.w.toFixed(0) + ' × ' + rt.B.h.toFixed(0) + ' mm, ' + (rt.material === 'fibra' ? 'FR-4' : 'fenolite')];
    /* a placa sai da fresadora e vai para o berço da estação */
    if (rt.placa && rt.placa.parent) rt.placa.parent.remove(rt.placa); rt.placa.position.set(0, 0.226, 0.02); gE.add(rt.placa);
    const br = bracos(gE); rt.br = br; const alvoA = { x: 0, y: 0.25, z: 0.2 }, alvoB = { x: 0, y: 0.25, z: 0.2 }; rt.alvoA = alvoA; rt.alvoB = alvoB;
    /* coordenadas: placa (mm) → local do braço A/B (base em x = ∓0,17, z = −0,14, y = 0,192) */
    const naPlaca = (bx, by, base) => ({ x: (bx - rt.B.w / 2) * MM - base, y: 0.2268 + 0.012 - 0.192, z: (by - rt.B.h / 2) * MM + 0.02 + 0.14 });   /* 12 mm acima da placa */
    const bandeja = (base) => ({ x: 0 - base, y: 0.21 + 0.015 - 0.192, z: 0.17 + 0.14 });
    const mats = new Map(); const corDe = (k) => k.tipo === 'resistor' ? 0xd9c7a0 : k.tipo === 'led' ? (window.CircuitoCore.LEDS[k.cor || 'vermelho'] || {}).cor : k.tipo === 'cap_eletrolitico' ? 0x1e3a8a : 0x1b1b1b;
    const ts = []; const tw = (alvo, props, ms, ease) => { const t = new Tween(alvo, pipe.grupo).to(props, ms).easing(ease || Easing.inOut); ts.push(t); return t; };
    const comps = rt.circ.comps || [], nJ = rt.pads.length || 1; let feitas = 0;
    pipe.status = STATUS.SOLDANDO; pipe.relatorio.push('Etapa A — soldagem de ' + comps.length + ' componentes (' + nJ + ' juntas)');
    comps.forEach((k) => {
      const p = rt.B.pos[k.id] || { x: 10, y: 10 }, ps = rt.pads.filter((q) => q.k === k.id), cx = ps.reduce((s, q) => s + q.x, 0) / Math.max(1, ps.length), cy = ps.reduce((s, q) => s + q.y, 0) / Math.max(1, ps.length);
      tw(alvoA, bandeja(-0.17), 700).onComplete(() => { rt.segurando = k; });
      tw(alvoA, Object.assign(naPlaca(cx, cy, -0.17), {}), 900).onComplete(() => { rt.segurando = null; colocarPeca(T, rt, k, cx, cy, corDe(k), mats); });
      ps.forEach((q) => { tw(alvoA, naPlaca(q.x, q.y, -0.17), 380); const t = tw(alvoA, Object.assign(naPlaca(q.x, q.y, -0.17), { y: naPlaca(q.x, q.y, -0.17).y - 0.011 }), 260); t.onComplete(() => { rt.flash = 1; rt.fumacaEm = q; feitas++; rt.prog = feitas / nJ * 0.6; }); tw(alvoA, naPlaca(q.x, q.y, -0.17), 200); });
      void p;
    });
    tw(alvoA, { x: 0.02, y: 0.2, z: 0.08 }, 800).onComplete(() => { pipe.status = STATUS.TESTANDO; pipe.relatorio.push('Etapa B — checagem com as pontas de prova'); atualizarPainel(); });
    /* TESTE: pontas tocam os pads (um por nó) */
    const porNo = {}; rt.pads.forEach((q) => { if (!porNo[q.no]) porNo[q.no] = q; }); const nos = Object.values(porNo);
    nos.forEach((q, i) => { tw(alvoB, naPlaca(q.x, q.y, 0.17), 420); tw(alvoB, Object.assign(naPlaca(q.x, q.y, 0.17), { y: naPlaca(q.x, q.y, 0.17).y - 0.0115 }), 220).onComplete(() => { rt.prog = 0.6 + (i + 1) / Math.max(1, nos.length) * 0.25; pipe.relatorio.push('  nó ' + q.no + ' (' + q.k + '.' + (q.i + 1) + ') medido'); }); tw(alvoB, naPlaca(q.x, q.y, 0.17), 160); });
    const ultTeste = tw(alvoB, { x: -0.02, y: 0.2, z: 0.08 }, 700);
    ultTeste.onComplete(() => {
      const falhas = diagnosticar(rt); rt.falhas = falhas;
      if (!falhas.length) { pipe.relatorio.push('✔ Nenhuma falha: continuidade e isolação OK'); concluir(view, rt); return; }
      falhas.forEach((f) => pipe.relatorio.push(f.txt)); pipe.status = STATUS.REPARANDO; pipe.relatorio.push('Etapa C — reparo automático'); atualizarPainel();
      /* REPARO: cada falha vira uma sequência nova de tweens (encadeada a partir de agora) */
      const rs = []; const rw = (alvo, props, ms) => { const t = new Tween(alvo, pipe.grupo).to(props, ms).easing(Easing.inOut); rs.push(t); return t; };
      falhas.forEach((f) => {
        if (f.tipo === 'fria' || f.tipo === 'curto') { const q = f.p; rw(alvoA, naPlaca(q.x, q.y, -0.17), 500); rw(alvoA, Object.assign(naPlaca(q.x, q.y, -0.17), { y: naPlaca(q.x, q.y, -0.17).y - 0.011 }), 300).onComplete(() => { rt.flash = 1; rt.fumacaEm = q; pipe.relatorio.push(f.tipo === 'fria' ? '✔ Solda refeita em ' + q.k + '.' + (q.i + 1) : '✔ Curto removido (trilha recortada perto de ' + q.k + ')'); }); rw(alvoA, naPlaca(q.x, q.y, -0.17), 200); }
        else if (f.tipo === 'trilha') { rw(alvoA, naPlaca(f.a.x, f.a.y, -0.17), 500).onComplete(() => { rt.flash = 1; rt.fumacaEm = f.a; }); rw(alvoA, naPlaca(f.b.x, f.b.y, -0.17), 700).onComplete(() => { rt.flash = 1; rt.fumacaEm = f.b; jumper(T, rt, f.a, f.b); pipe.relatorio.push('✔ Jumper soldado: ' + f.a.k + ' ↔ ' + f.b.k); }); }
        else if (f.tipo === 'queimado') { const ps = rt.pads.filter((q) => q.k === f.k.id), cx = ps.reduce((s, q) => s + q.x, 0) / Math.max(1, ps.length), cy = ps.reduce((s, q) => s + q.y, 0) / Math.max(1, ps.length); rw(alvoA, naPlaca(cx, cy, -0.17), 500).onComplete(() => { rt.flash = 1; rt.fumacaEm = ps[0]; tirarPeca(rt, f.k.id); }); rw(alvoA, bandeja(-0.17), 800); rw(alvoA, naPlaca(cx, cy, -0.17), 800).onComplete(() => { f.k.queimado = false; colocarPeca(T, rt, f.k, cx, cy, corDe(f.k), mats); rt.flash = 1; pipe.relatorio.push('✔ ' + f.k.id + ' trocado por um novo (dessoldado com calor)'); }); }
      });
      rw(alvoA, { x: 0.02, y: 0.2, z: 0.08 }, 700).onComplete(() => { pipe.relatorio.push('✔ Reteste: todas as falhas reparadas'); concluir(view, rt); });
      encadear(rs).start(pipe.tempo);
    });
    /* os dois braços trabalham em sequência (A solda, depois B testa): uma cadeia só, em ordem */
    encadear(ts).start(pipe.tempo); atualizarPainel();
  }
  function colocarPeca(T, rt, k, cx, cy, cor, mats) {
    let m = mats.get(cor); if (!m) { m = new T.MeshStandardMaterial({ color: cor, roughness: 0.5 }); mats.set(cor, m); }
    const g = new T.Mesh(k.tipo === 'led' ? new T.CylinderGeometry(0.0025, 0.0025, 0.007, 14) : k.tipo === 'cap_eletrolitico' ? new T.CylinderGeometry(0.003, 0.003, 0.009, 14) : new T.BoxGeometry(0.006, 0.003, 0.003), m);
    g.position.set((cx - rt.B.w / 2) * MM, 0.0016 + 0.003, (cy - rt.B.h / 2) * MM); g.userData = { semPick: true, peca281: k.id }; rt.placa.add(g);
  }
  function tirarPeca(rt, id) { rt.placa.children.filter((m) => m.userData && m.userData.peca281 === id).forEach((m) => rt.placa.remove(m)); }
  function jumper(T, rt, a, b) { const A = new T.Vector3((a.x - rt.B.w / 2) * MM, 0.0016, (a.y - rt.B.h / 2) * MM), B = new T.Vector3((b.x - rt.B.w / 2) * MM, 0.0016, (b.y - rt.B.h / 2) * MM), meio = A.clone().lerp(B, 0.5).add(new T.Vector3(0, 0.004, 0)); const cvJ = new T.QuadraticBezierCurve3(A, meio, B), m = new T.Mesh((window.Cabos378 ? Cabos378.tubo(T, cvJ, 16, 0.0004, 6) : new T.TubeGeometry(cvJ, 16, 0.0004, 6, false)), new T.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.5 })); rt.placa.add(m); rt.circ.pcb.trilhas = rt.circ.pcb.trilhas || []; rt.jumpers = (rt.jumpers || 0) + 1; }
  function concluir(view, rt) {
    const pipe = rt.pipe; pipe.status = STATUS.PRONTO_E_FUNCIONAL; rt.prog = 1; pipe.relatorio.push('✔ PRONTA E FUNCIONAL — autorizada para uso'); atualizarPainel();
    const m = view._map, est = (m.objects || []).find((o) => o.id === rt.estId); if (!est || !window.MaoItens) return;
    /* a placa vira objeto do cenário em cima da estação (bandeja de saída) */
    const circ = JSON.parse(JSON.stringify(rt.circ)); circ.pcb.material = rt.material;
    setTimeout(() => { try { MaoItens.criarObjeto(view, { tipo: 'pcb-montada', modelo: 'placa', x: (est.x || 0) + 0.12, y: (est.y || 0) + 0.3, piso: est.piso || 0, elevacao: (+est.elevacao || 0) + 0.0, angulo: est.angulo || 0, circuito: circ, material: rt.material, relatorio281: pipe.relatorio.slice(-14), nome: 'Placa montada — ' + rt.nome, largura: rt.B.w * MM, profundidade: rt.B.h * MM, altura: 0.012 }); } catch (e) { /* ignora */ } if (rt.placa && rt.placa.parent) rt.placa.parent.remove(rt.placa); toast('✅ Placa pronta e funcional — está na frente da estação (E pega).'); }, 1200);
  }

  // ═════════════════════════════════════ laço por quadro ═════════════════════════════════════
  (function gancho() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(gancho, 400); return; } if (E._fab281) return; E._fab281 = true;
    E.porQuadro.push((dt, view, eng) => { try {
      eng = eng || (view && view._engine); if (!eng || !eng._group || !PIPES.size) return; const cfg = (window.MapConfig && MapConfig._cache) || {}; if (cfg.simulados3D === false) return;
      dt = Math.min(0.1, Math.max(0, dt || 0.016)); const T = eng.THREE;
      PIPES.forEach((rt) => {
        rt.pipe.update(dt);
        const g = grupoDe(eng, rt.cncId); if (g) { if (rt.placa && !rt.estId && rt.placa.parent !== g) g.add(rt.placa); animarCNC(eng, rt, g); }
        if (rt.estId) { const gE = grupoDe(eng, rt.estId); if (gE) {
          if (rt.br && rt.br.A.yaw) { try { ik(rt.br.A, rt.alvoA); ik(rt.br.B, rt.alvoB); } catch (e) { /* ignora */ } }
          if (rt.flash > 0) { if (!rt.luz) { rt.luz = new T.PointLight(0xfff1c1, 0, 0.6); gE.add(rt.luz); } rt.luz.intensity = 2.5 * rt.flash; const q = rt.fumacaEm; if (q) rt.luz.position.set((q.x - rt.B.w / 2) * MM, 0.235, (q.y - rt.B.h / 2) * MM + 0.02); rt.flash = Math.max(0, rt.flash - dt * 6 * rt.pipe.animationSpeedMultiplier); }
          else if (rt.luz) rt.luz.intensity = 0;
          if (rt.fumacaEm) { const F = fumaca(eng); if (F) { const q = rt.fumacaEm, w = gE.localToWorld(new T.Vector3((q.x - rt.B.w / 2) * MM, 0.23, (q.y - rt.B.h / 2) * MM + 0.02)); F.escalaTempo = rt.pipe.animationSpeedMultiplier; F.emitir(Math.min(40, 6 * rt.pipe.animationSpeedMultiplier), w, { x: 0, y: 0.05, z: 0 }, 0.012, { vida: 1.6 }); } rt.fumacaEm = null; }
          if (!rt._tTela || performance.now() - rt._tTela > 300) { rt._tTela = performance.now(); telaEstacao(eng, rt, gE); }
        } }
      });
      const E2 = eng._fab281; if (E2) { if (E2.p) { try { const c = eng.renderer && eng.renderer.domElement; E2.p.ajustarTela(c ? c.clientHeight : 700, eng.camera3 ? eng.camera3.fov : 60); } catch (e) { /* ignora */ } E2.p.update(dt); } if (E2.f) { try { const c = eng.renderer && eng.renderer.domElement; E2.f.ajustarTela(c ? c.clientHeight : 700, eng.camera3 ? eng.camera3.fov : 60); } catch (e) { /* ignora */ } E2.f.update(dt); } }
    } catch (er) { /* ignora */ } }); })();

  // ═════════════════════════════════════ painel (E na máquina) ═════════════════════════════════════
  let painel = null, painelCnc = null;
  function abrirPainel(view, cncObj) {
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    painelCnc = cncObj; if (!painel) { painel = document.createElement('div'); painel.id = 'fab281'; painel.style.cssText = 'position:fixed;right:16px;top:90px;width:340px;z-index:2147482000;background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:10px;padding:10px 12px;font:13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.45)'; document.body.appendChild(painel); }
    atualizarPainel(view);
  }
  function atualizarPainel(view) {
    if (!painel || !painelCnc) return; view = view || window.View3D; const m = view && view._map; if (!m) return;
    const rt = PIPES.get(painelCnc.id), pb = (m.objects || []).filter((o) => o.tipo === 'protoboard' && o.circuito && (o.circuito.comps || []).length).concat(window.Fabrica368 ? Fabrica368.placasDoMapa(m) : []), est = estacaoPerto(view, painelCnc);
    const st = rt ? rt.pipe.status : STATUS.VIRGEM, prog = rt ? (st === STATUS.FRESANDO ? Math.min(1, rt.cortado / Math.max(1, rt.caminhoTotal)) : rt.prog || (st === STATUS.FRESADO ? 1 : 0)) : 0, mult = rt ? rt.pipe.animationSpeedMultiplier : 1;
    painel.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1">🛠️ Linha de produção de placas</b><button data-x style="background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:6px">✕</button></div>'
      + '<div style="margin:6px 0;font-size:12px;opacity:.85">Estado: <b>' + (ROT_STATUS[st] || st) + '</b></div><div style="height:8px;background:#334155;border-radius:4px;overflow:hidden"><div style="height:100%;width:' + Math.round(prog * 100) + '%;background:#22c55e"></div></div>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:8px">Circuito <select data-pb style="flex:1">' + (pb.length ? pb.map((o) => '<option value="' + o.id + '">' + (o.nome || o.id) + ' (' + o.circuito.comps.length + ' comp.' + (o.circuito.pcb && o.circuito.pcb.trilhas && o.circuito.pcb.trilhas.length ? ', PCB com ' + o.circuito.pcb.trilhas.length + ' trilhas' : ', sem PCB roteada') + ')</option>').join('') : '<option value="">(nenhuma protoboard com circuito no mapa)</option>') + '</select></label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:6px">Placa virgem <select data-mat><option value="fenolite">Fenolite (marrom-amarelada, opaca)</option><option value="fibra">Fibra de vidro FR-4 (verde translúcida)</option></select></label>'
      + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button data-ini>▶ Fresar</button><button data-env' + (est && rt && st === STATUS.FRESADO ? '' : ' disabled') + '>🤖 Enviar à estação' + (est ? '' : ' (sem estação a 4 m)') + '</button><button data-pausa>' + (rt && rt.pipe.pausado ? '▶ Continuar' : '⏸ Pausar') + '</button></div>'
      + '<div style="display:flex;gap:6px;margin-top:8px;align-items:center"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-rap' + (rt && rt.pipe.rapida ? ' checked' : '') + '> ⏩ Fabricação rápida</label><select data-mult>' + [2, 5, 10, 20].map((v) => '<option value="' + v + '"' + ((rt && rt.pipe.rapida ? mult : 5) === v ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select><span style="font-size:11px;opacity:.7">agora ' + mult + '×</span></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:6px">A velocidade multiplica o tempo dos movimentos (tweens) e das partículas no laço do 3D — as trajetórias e a ordem não mudam. "Assistir em tempo real" = desmarque a caixa.</div>'
      + (rt && rt.pipe.relatorio.length ? '<div style="margin-top:6px;max-height:140px;overflow:auto;font:11px monospace;background:#0b1020;border-radius:6px;padding:6px">' + rt.pipe.relatorio.slice(-12).map((l) => '<div style="color:' + (/✘/.test(l) ? '#fca5a5' : /✔/.test(l) ? '#86efac' : '#cbd5e1') + '">' + l.replace(/</g, '&lt;') + '</div>').join('') + '</div>' : '');
    const q = (s) => painel.querySelector(s);
    q('[data-x]').onclick = () => { painel.remove(); painel = null; };
    if (rt) q('[data-mat]').value = rt.material;
    q('[data-ini]').onclick = () => { const o = pb.find((x) => x.id === q('[data-pb]').value); if (!o) { toast('Coloque uma protoboard com circuito no mapa (e, de preferência, desenhe a PCB no modo protoboard).', 'error'); return; } iniciarFresagem(view, painelCnc, o, q('[data-mat]').value); atualizarPainel(view); };
    q('[data-env]').onclick = () => { if (!rt || !est) return; iniciarEstacao(view, rt, est); atualizarPainel(view); };
    q('[data-pausa]').onclick = () => { if (!rt) return; rt.pipe.pausado = !rt.pipe.pausado; atualizarPainel(view); };
    const ap = () => { const r2 = PIPES.get(painelCnc.id); if (r2) r2.pipe.setFabricacaoRapida(q('[data-rap]').checked, +q('[data-mult]').value); atualizarPainel(view); };
    q('[data-rap]').onchange = ap; q('[data-mult]').onchange = () => { if (q('[data-rap]').checked) ap(); };
  }
  setInterval(() => { if (painel && painelCnc) { const rt = PIPES.get(painelCnc.id); if (rt && (rt.pipe.status === STATUS.FRESANDO || rt.pipe.status === STATUS.SOLDANDO || rt.pipe.status === STATUS.TESTANDO || rt.pipe.status === STATUS.REPARANDO)) { if (!painel.contains(document.activeElement)) atualizarPainel(); } } }, 700);
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 400); return; } if (I._fab281) return; I._fab281 = true;
    I.registrar({ id: 'fabricacao-281', prioridade: 29, alvo(mi, view) { const o = mi.obj; if (!o || (o.tipo !== 'fresadora-cnc' && o.tipo !== 'estacao-solda') || mi.dist > 2.6) return null;
      return { rotulo: 'abrir o painel de fabricação', executar: () => { const v = view || window.View3D; let cnc0 = o; if (o.tipo === 'estacao-solda') { cnc0 = (v._map.objects || []).filter((x) => x.tipo === 'fresadora-cnc').sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]; if (!cnc0) { toast('Coloque uma fresadora CNC perto da estação (a até 4 m).', 'error'); return; } } abrirPainel(v, cnc0); } }; } }); })();

  window.Fabricacao281 = { STATUS, Tween, TweenGroup, Easing, encadear, ManufacturingPipeline, PIPES, iniciarFresagem, iniciarEstacao, abrirPainel, caminhoFresa, pcbDe, diagnosticar };
})();
