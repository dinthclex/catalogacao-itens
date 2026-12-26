/* js/eletrica/el-nucleo.js — [151ª rodada] SISTEMA ELÉTRICO LÓGICO E FUNCIONAL (núcleo puro: grafo, proteção, cômodos, cálculos da NBR 5410).
 *
 * Este arquivo NÃO conhece o Three.js nem o DOM (roda igual no navegador e no Node — ver os testes automatizados). Os ganchos de desenho 2D/3D,
 * o painel de disjuntores e a integração com o mapa ficam em js/eletrica/el-app.js, que monta o "modelo" a partir do mapa e chama este núcleo.
 *
 *   ElectricalNode / PanelNode / CircuitNode / SwitchNode / LampNode / OutletNode / LoadNode  — nós do GRAFO DIRECIONADO (fonte → proteção → controle → carga)
 *   ElectricalCircuit           — circuito terminal (disjuntor do quadro): fios, seção (mm²), esquema mono/bi/trifásico, fase, rotas físicas percorridas
 *   FunctionalElectricalSystem  — o grafo + propagatePower() (BFS a partir das fontes) + calculateLoadAndCurrent() + proteção (desarme) + queda de tensão
 *                                 + equilíbrio de fases + generateDiagramData() (unifilar). Eventos: 'estado', 'desarme', 'alerta'.
 *   RoomZone                    — cômodo/zona (polígono no plano XZ): isDeviceInside() = "ponto dentro de polígono"; isCustomPerimeter
 *   detectarComodos()           — contornos fechados formados pelas PAREDES (faces do grafo planar das paredes; portas/janelas são vãos DENTRO da parede
 *                                 e não quebram o perímetro, porque a parede continua sendo um segmento só)
 *   WiringManager               — modos de vínculo: 'virtual' (fio virtual, padrão: clique no terminal de saída → entrada) e 'room' (por cômodo)
 *   RedeInfra                   — rede física (eletrocalhas/perfilados/canaletas/eletrodutos): caminho do quadro até a carga pelas rotas, comprimento real L
 *                                 e taxa de OCUPAÇÃO (regra dos 40% da NBR 5410)
 *
 * SIMULAÇÃO RÁPIDA (o clique no interruptor acendendo a lâmpada):
 *   const s = new FunctionalElectricalSystem(modelo);      // modelo: quadros, circuitos, dispositivos e ligações (montado por el-app.js a partir do mapa)
 *   s.on('estado', (r) => pintarLampadas(r.alimentados));  // gancho gráfico: el-app troca o emissivo/luz da malha 3D
 *   s.atualizar();                                         // BFS: Quadro (ligado) → Disjuntor do circuito (armado) → Interruptor (FECHADO) → Lâmpada
 *   modelo.dispositivos.find(d => d.id === 'int1').ligado = true;   // usuário clicou no interruptor (chave lógica fecha)
 *   s.atualizar();                                         // nova BFS: o caminho fechado e contínuo chega à lâmpada → alimentado = true → 'estado'
 *   (se a corrente do circuito passar do disjuntor, calculateLoadAndCurrent() dispara 'desarme' e a BFS seguinte já corta o ramo — a lâmpada apaga)
 *
 * UNIDADES: metros (1 unidade do mapa = 1 m), W, V, A, mm² (seções) e mm (diâmetros de cabos e eletrodutos).
 */
(function (raiz) {
  'use strict';

  // ═══════════════════════════════ NBR 5410 — tabelas e limites usados ═══════════════════════════════
  const NBR = {
    rhoCobre: 0.0172,                                              // Ω·mm²/m (cobre a 20 °C)
    disjuntores: [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125, 150, 175, 200, 225, 250],   // correntes nominais comerciais (A): termomagnéticos DIN até 125 A e, acima, caixa moldada ([378ª] chiller de 70 kW)
    secoes: [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240],   // seções nominais (mm²)
    // Capacidade de condução de corrente Iz (A) — Tabela 36, método de referência B1 (condutores isolados em eletroduto), cobre, PVC 70 °C, 30 °C ambiente
    iz2: { 1.5: 17.5, 2.5: 24, 4: 32, 6: 41, 10: 57, 16: 76, 25: 101, 35: 125, 50: 151, 70: 192, 95: 232, 120: 269, 150: 309, 185: 353, 240: 415 },   // 2 condutores carregados (mono/bi)
    iz3: { 1.5: 15.5, 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110, 50: 134, 70: 171, 95: 207, 120: 239, 150: 275, 185: 314, 240: 370 },   // 3 condutores carregados (trifásico)
    // Diâmetro EXTERNO típico do cabo isolado (PVC 450/750 V, classe 5 flexível — catálogos de fabricantes de cabos) — para a taxa de ocupação
    diamExt: { 1.5: 3.0, 2.5: 3.7, 4: 4.2, 6: 4.8, 10: 6.1, 16: 7.4, 25: 9.2, 35: 10.5, 50: 12.4, 70: 14.3, 95: 16.3, 120: 18.1, 150: 20.2, 185: 22.5, 240: 25.6 },
    secaoMinima: { iluminacao: 1.5, tug: 2.5, tue: 2.5 },          // 6.2.6.1.1: iluminação ≥ 1,5 mm²; força (tomadas) ≥ 2,5 mm²
    quedaMax: 4,                                                   // 6.2.7.1: circuitos terminais — ΔU ≤ 4 % (a partir do quadro terminal)
    ocupacaoMax: 40,                                               // 6.2.11.1.6: taxa máxima de ocupação de eletroduto com 3+ condutores = 40 %
    desequilibrioMax: 15,                                          // critério de projeto: divergência entre fases > 15 % → alerta
    fpPadrao: 0.85,                                                // fator de potência padrão das cargas trifásicas (motores)
  };
  const SQRT3 = Math.sqrt(3);

  /** Menor disjuntor comercial ≥ I. */
  const disjuntorPara = (I) => NBR.disjuntores.find((d) => d >= I) || NBR.disjuntores[NBR.disjuntores.length - 1];
  /** Seção mínima (mm²) para o disjuntor In: Iz(S) ≥ In (coordenação 5.3.4.1, Ib ≤ In ≤ Iz) e o mínimo do tipo de circuito. */
  function secaoParaDisjuntor(In, tipo, condCarregados) {
    const tab = condCarregados >= 3 ? NBR.iz3 : NBR.iz2, min = NBR.secaoMinima[tipo] || 1.5;
    return NBR.secoes.find((s) => s >= min && tab[s] >= In) || NBR.secoes[NBR.secoes.length - 1];
  }
  /** Área (mm²) de UM cabo isolado pela seção (diâmetro externo de catálogo). */
  const areaCabo = (S) => { const d = NBR.diamExt[S] || (1.13 * Math.sqrt(S) + 1.6); return Math.PI * d * d / 4; };

  // ═══════════════════════════════ NÓS DO GRAFO ═══════════════════════════════
  /** Nó genérico: id, tipo ('fonte' | 'protecao' | 'controle' | 'carga'), estado { ligado, alimentado }, nosConectados (ids de SAÍDA), potencia (W). */
  class ElectricalNode {
    constructor(id, tipo, opc = {}) {
      this.id = id; this.tipo = tipo; this.nome = opc.nome || id;
      this.estado = { ligado: opc.ligado !== false, alimentado: false };
      this.nosConectados = [];                // arestas de SAÍDA (fluxo de energia: origem → destino)
      this.potencia = +opc.potencia || 0;     // W
      this.roomID = opc.roomID || null;
      this.pos = opc.pos || null;             // [x, y, z] no mundo (m)
      this.circuitoId = opc.circuitoId || null;
    }
    conectar(id) { if (id !== this.id && this.nosConectados.indexOf(id) < 0) this.nosConectados.push(id); return this; }
    /** Deixa a energia PASSAR para os conectados? (fonte e proteção: se ligadas; interruptor: se FECHADO; cargas: não repassam). */
    conduz() { return this.estado.ligado; }
  }
  /** FONTE — Quadro de Distribuição: injeta energia; disjuntor geral (A), tensões fase-neutro / fase-fase, sistema de alimentação. */
  class PanelNode extends ElectricalNode {
    constructor(id, opc = {}) {
      super(id, 'fonte', opc);
      this.disjuntorGeralAmperagem = +opc.geralA || 63;
      this.sistema = opc.sistema || 'tri';                 // 'mono' (F+N+T), 'bi' (2F+N+T) ou 'tri' (R, S, T + N + PE)
      this.tensaoFN = +opc.fn || 127; this.tensaoFF = +opc.ff || 220;   // ex.: 127/220 V ou 220/380 V
      this.geralDesarmado = !!opc.geralDesarmado;
      this.circuitos = [];                                  // ids dos CircuitNode (sub-disjuntores)
    }
    fases() { return this.sistema === 'mono' ? ['R'] : this.sistema === 'bi' ? ['R', 'S'] : ['R', 'S', 'T']; }
    conduz() { return this.estado.ligado && !this.geralDesarmado; }
  }
  /** PROTEÇÃO — disjuntor de um circuito terminal (o "sub-disjuntor" do quadro). Desarmado = não conduz. */
  class CircuitNode extends ElectricalNode {
    constructor(id, circuito) { super(id, 'protecao', { nome: circuito.nome, ligado: circuito.ligado !== false }); this.circuito = circuito; }
    conduz() { return this.estado.ligado && !this.circuito.desarmado; }
  }
  /** CONTROLE — interruptor: chave lógica booleana (fechado = ligado). */
  class SwitchNode extends ElectricalNode { constructor(id, opc = {}) { super(id, 'controle', opc); } }
  /** CARGAS — não repassam energia. */
  class LampNode extends ElectricalNode { constructor(id, opc = {}) { super(id, 'carga', Object.assign({ potencia: 36 }, opc)); this.classe = 'lampada'; } conduz() { return false; } }
  class OutletNode extends ElectricalNode {
    constructor(id, opc = {}) { super(id, 'carga', opc); this.classe = 'tomada'; this.aparelhoLigado = opc.aparelhoLigado !== false; }
    conduz() { return false; }
  }
  class LoadNode extends ElectricalNode {
    constructor(id, opc = {}) { super(id, 'carga', opc); this.classe = 'aparelho'; this.esquema = opc.esquema || 'mono'; this.fp = +opc.fp || (this.esquema === 'tri' ? NBR.fpPadrao : 1); }
    conduz() { return false; }
  }

  // ═══════════════════════════════ CIRCUITO ═══════════════════════════════
  /** Circuito terminal: { id, nome, fios, secaoBitola (mm²), esquema ('mono'|'bi'|'tri'), fase ('R'|'S'|'T'|'RS'|'ST'|'TR'|'RST'), disjuntorA, tipo
   *  ('iluminacao'|'tug'|'tue'), quadroId, rotas (ids das InfrastructureRoute percorridas — manuais), rotasAuto (calculadas), fp, tensao (opcional) }. */
  class ElectricalCircuit {
    constructor(d = {}) {
      Object.assign(this, { id: d.id, nome: d.nome || d.id, quadroId: d.quadroId, tipo: d.tipo || 'tug', esquema: d.esquema || 'mono', fase: d.fase || 'R',
        disjuntorA: +d.disjuntorA || (d.tipo === 'iluminacao' ? 10 : 20), secaoBitola: d.secaoBitola != null ? +d.secaoBitola : null, rotas: (d.rotas || []).slice(),
        ligado: d.ligado !== false, desarmado: !!d.desarmado, fp: +d.fp || (d.esquema === 'tri' ? NBR.fpPadrao : 1), tensao: d.tensao || null, temRetorno: false });
    }
    /** Fios que passam pela infraestrutura (o "Fase/Neutro/Terra/Retorno" do pedido; trifásico R, S, T + N + PE). */
    get fios() {
      if (this.esquema === 'tri') return ['Fase R', 'Fase S', 'Fase T', 'Neutro', 'Terra'];
      if (this.esquema === 'bi') return ['Fase', 'Fase', 'Terra'];
      return this.temRetorno ? ['Fase', 'Neutro', 'Terra', 'Retorno'] : ['Fase', 'Neutro', 'Terra'];
    }
    get polos() { return this.esquema === 'tri' ? 3 : this.esquema === 'bi' ? 2 : 1; }
    get condutoresCarregados() { return this.esquema === 'tri' ? 3 : 2; }
    /** Seção em uso: a escolhida, ou a mínima pelo disjuntor (NBR). */
    secaoEfetiva() { const min = secaoParaDisjuntor(this.disjuntorA, this.tipo, this.condutoresCarregados); return this.secaoBitola && this.secaoBitola >= (NBR.secaoMinima[this.tipo] || 1.5) ? this.secaoBitola : min; }
    /** Área ocupada pelos cabos deste circuito numa seção transversal (mm²). */
    areaCabos(S) { return this.fios.length * areaCabo(S || this.secaoEfetiva()); }
    fasesUsadas() { return this.esquema === 'tri' ? ['R', 'S', 'T'] : String(this.fase || 'R').split('').filter((f) => /[RST]/.test(f)); }
  }

  // ═══════════════════════════════ GRAFO + MOTOR ═══════════════════════════════
  class FunctionalElectricalSystem {
    /** modelo = { quadros:[{id,nome,geralA,sistema,fn,ff,ligado,geralDesarmado}], circuitos:[dados de ElectricalCircuit], dispositivos:[{id,nome,classe:'interruptor'|'lampada'|'tomada'|'aparelho',
     *  potencia, ligado, aparelhoLigado, circuitoId, quadroId, roomID, pos, esquema, fp}], ligacoes:[{de, para}], infra: RedeInfra (opcional) } */
    constructor(modelo = {}) { this.modelo = modelo; this._ouvintes = {}; this.nos = new Map(); this.circuitos = new Map(); this.resultado = null; this.construir(); }
    on(ev, fn) { (this._ouvintes[ev] = this._ouvintes[ev] || []).push(fn); return this; }
    emit(ev, dado) { (this._ouvintes[ev] || []).forEach((fn) => { try { fn(dado); } catch (e) { /* ouvinte com erro não para o motor */ } }); }

    /** Monta o grafo: Quadro → Disjuntor do circuito → (Interruptor →) Lâmpada / Tomada / Aparelho. */
    construir() {
      const M = this.modelo; this.nos.clear(); this.circuitos.clear();
      (M.quadros || []).forEach((q) => { const n = new PanelNode(q.id, q); n._dados = q; this.nos.set(q.id, n); });
      (M.circuitos || []).forEach((cd) => {
        const c = cd instanceof ElectricalCircuit ? cd : new ElectricalCircuit(cd); if (c !== cd) c._dados = cd; this.circuitos.set(c.id, c);
        const q = this.nos.get(c.quadroId); if (!q) return;
        const cn = new CircuitNode('disj:' + c.id, c); this.nos.set(cn.id, cn); q.conectar(cn.id); q.circuitos.push(cn.id);
      });
      (M.dispositivos || []).forEach((d) => {
        const o = Object.assign({}, d);
        const no = d.classe === 'interruptor' ? new SwitchNode(d.id, o) : d.classe === 'lampada' ? new LampNode(d.id, o) : d.classe === 'tomada' ? new OutletNode(d.id, o) : new LoadNode(d.id, o);
        if (d.classe === 'interruptor') no.estado.ligado = !!d.ligado;
        this.nos.set(d.id, no);
      });
      // Arestas: ligações (fio virtual / por cômodo) e a alimentação pelo circuito
      const comEntradaDeControle = new Set();
      (M.ligacoes || []).forEach((l) => {
        const a = this.nos.get(l.de), b = this.nos.get(l.para); if (!a || !b) return;
        if (a instanceof PanelNode) return;   // quadro → dispositivo é feito pelo circuito do dispositivo (ver abaixo)
        a.conectar(b.id); if (a instanceof SwitchNode) comEntradaDeControle.add(b.id);
      });
      this.nos.forEach((n) => {
        if (!n.circuitoId || n instanceof PanelNode || n instanceof CircuitNode) return;
        const c = this.circuitos.get(n.circuitoId); if (!c) return;
        if (comEntradaDeControle.has(n.id)) return;   // lâmpada comandada: a energia chega pelo interruptor, não direto do disjuntor
        const cn = this.nos.get('disj:' + c.id); if (cn) cn.conectar(n.id);
      });
      // cada circuito sabe se tem RETORNO (interruptor comandando lâmpadas)
      const retorno = new Set(); this.nos.forEach((n) => { if (n instanceof SwitchNode && n.circuitoId && n.nosConectados.length) retorno.add(n.circuitoId); });   /* [378ª] uma passada só (antes: todos os nós para cada circuito) */
      this.circuitos.forEach((c) => { c.temRetorno = retorno.has(c.id); });
      this._comando = comEntradaDeControle;
      return this;
    }

    /** BFS a partir das FONTES: um nó fica alimentado se existe um caminho fechado e contínuo desde um quadro ligado em que todos os nós intermediários
     *  conduzem (quadro ligado e não desarmado, disjuntor armado, interruptor fechado). Também registra por qual CIRCUITO cada nó é alimentado. */
    propagatePower() {
      this.nos.forEach((n) => { n.estado.alimentado = false; n._circ = null; });
      const fila = [];
      this.nos.forEach((n) => { if (n instanceof PanelNode && n.conduz()) { n.estado.alimentado = true; fila.push(n); } });
      while (fila.length) {
        const n = fila.shift();   // só entra na fila quem CONDUZ (quadro ligado, disjuntor armado, interruptor fechado)
        n.nosConectados.forEach((id) => {
          const m = this.nos.get(id); if (!m || m.estado.alimentado) return;
          m.estado.alimentado = true; m._circ = n instanceof CircuitNode ? n.circuito.id : n._circ;
          if (m.conduz()) fila.push(m);
        });
      }
      const alimentados = new Set(); this.nos.forEach((n) => { if (n.estado.alimentado && n.tipo === 'carga') alimentados.add(n.id); });
      return alimentados;
    }

    /** Carga (W) e corrente (A) de cada circuito e de cada fase do quadro.  Monofásico: I = P / V(F-N).  Bifásico (carga entre fases): I = P / V(F-F).
     *  Trifásico equilibrado: I = P / (√3 · V(F-F) · FP).  Conta as cargas ATIVAS: lâmpadas alimentadas e tomadas/aparelhos ligados. A corrente
     *  "pedida" pelo circuito é calculada mesmo com o disjuntor armado — é ela que decide o desarme. */
    calculateLoadAndCurrent() {
      const porCirc = {}, porQuadro = {};
      this.circuitos.forEach((c) => { porCirc[c.id] = { P: 0, I: 0, Pinst: 0, cargas: [] }; });
      // carga ativa: lâmpada só se o caminho até ela está FECHADO desconsiderando o próprio disjuntor (para o desarme ver a sobrecarga)
      const comandada = this._comando || new Set();
      /* [378ª] interruptores de cada lâmpada, na ordem do grafo. CAUSA da lentidão num prédio grande: para cada lâmpada comandada eram montadas até três listas com TODOS os nós */
      const manda = new Map(); this.nos.forEach((s) => { if (s instanceof SwitchNode) s.nosConectados.forEach((id) => { if (!comandada.has(id)) return; const l = manda.get(id); if (l) l.push(s); else manda.set(id, [s]); }); });
      this.nos.forEach((n) => {
        if (n.tipo !== 'carga') return;
        let cid = n.circuitoId;
        const sws = comandada.has(n.id) ? manda.get(n.id) || [] : null; if (sws) { const sw = sws.find((s) => s.estado.ligado) || sws[0]; cid = sw ? sw.circuitoId : cid; }
        const pc = cid && porCirc[cid]; if (!pc) return;
        pc.Pinst += n.potencia;
        let ativa = false;
        if (n instanceof LampNode) ativa = !sws || sws.some((s) => s.estado.ligado);
        else if (n instanceof OutletNode) ativa = n.aparelhoLigado;
        else ativa = n.estado.ligado;
        if (ativa) { pc.P += n.potencia; pc.cargas.push(n.id); }
      });
      this.circuitos.forEach((c) => {
        const q = this.nos.get(c.quadroId), pc = porCirc[c.id]; if (!q) return;
        const V = this.tensaoDoCircuito(c, q);
        pc.V = V;
        pc.I = c.esquema === 'tri' ? pc.P / (SQRT3 * V * (c.fp || NBR.fpPadrao)) : pc.P / V;
        const pq = porQuadro[q.id] = porQuadro[q.id] || { R: 0, S: 0, T: 0, P: 0 };
        pq.P += pc.P; c.fasesUsadas().forEach((f) => { pq[f] += pc.I; });
      });
      this._carga = { porCirc, porQuadro };
      return this._carga;
    }
    tensaoDoCircuito(c, q) { return c.tensao ? +c.tensao : (c.esquema === 'mono' ? q.tensaoFN : q.tensaoFF); }

    /** PROTEÇÃO: corrente do circuito > In do disjuntor → DESARMA (circuito desenergizado, a BFS seguinte corta o ramo); corrente de alguma fase >
     *  disjuntor geral → desarma o GERAL (o quadro inteiro). Desarme é travado: só volta quando o usuário rearma (botão do painel). */
    aplicarProtecao() {
      const { porCirc, porQuadro } = this._carga || this.calculateLoadAndCurrent(), ev = [];
      this.circuitos.forEach((c) => {
        const pc = porCirc[c.id]; if (!pc || c.desarmado || !c.ligado) return;
        const q = this.nos.get(c.quadroId); if (!q || !q.conduz()) return;
        if (pc.I > c.disjuntorA + 1e-9) { c.desarmado = true; if (c._dados) c._dados.desarmado = true; ev.push({ tipo: 'circuito', circuitoId: c.id, quadroId: c.quadroId, I: pc.I, In: c.disjuntorA, motivo: `Sobrecarga: ${pc.I.toFixed(1)} A > disjuntor de ${c.disjuntorA} A` }); }
      });
      this.nos.forEach((q) => {
        if (!(q instanceof PanelNode) || q.geralDesarmado || !q.estado.ligado) return;
        const pq = porQuadro[q.id]; if (!pq) return;
        // só os circuitos que continuam armados contam no geral
        const fasesArm = { R: 0, S: 0, T: 0 };
        this.circuitos.forEach((c) => { if (c.quadroId !== q.id || c.desarmado || !c.ligado) return; c.fasesUsadas().forEach((f) => { fasesArm[f] += porCirc[c.id].I; }); });
        const maxI = Math.max(fasesArm.R, fasesArm.S, fasesArm.T);
        if (maxI > q.disjuntorGeralAmperagem + 1e-9) { q.geralDesarmado = true; if (q._dados) q._dados.geralDesarmado = true; ev.push({ tipo: 'geral', quadroId: q.id, I: maxI, In: q.disjuntorGeralAmperagem, motivo: `Disjuntor geral: ${maxI.toFixed(1)} A > ${q.disjuntorGeralAmperagem} A` }); }
      });
      ev.forEach((e) => this.emit('desarme', e));
      return ev;
    }

    /** QUEDA DE TENSÃO (NBR 5410, 6.2.7): monofásico/bifásico ΔU = 2·ρ·L·I / S;  trifásico ΔU = √3·ρ·L·I / S;  ΔU% = ΔU / V × 100.
     *  L = comprimento REAL pelo caminho das rotas de infraestrutura até a carga mais distante (RedeInfra). Acima de 4 % sugere a menor seção que
     *  atende (e, com ela, a ocupação dos eletrodutos/eletrocalhas é recalculada). */
    calcularQuedaTensao(comprimentos) {
      const out = {}, { porCirc } = this._carga || this.calculateLoadAndCurrent();
      this.circuitos.forEach((c) => {
        const pc = porCirc[c.id], L = (comprimentos && comprimentos[c.id]) || 0, S = c.secaoEfetiva(), V = pc.V || 127, I = pc.I;
        const k = c.esquema === 'tri' ? SQRT3 : 2, dU = k * NBR.rhoCobre * L * I / S, pct = V ? dU / V * 100 : 0;
        let sug = S;
        if (pct > NBR.quedaMax) sug = NBR.secoes.find((s) => s >= S && (k * NBR.rhoCobre * L * I / s) / V * 100 <= NBR.quedaMax) || NBR.secoes[NBR.secoes.length - 1];
        out[c.id] = { L, I, S, V, dU, pct, excede: pct > NBR.quedaMax, secaoSugerida: sug };
      });
      return out;
    }

    /** EQUILÍBRIO DE FASES do quadro: divergência = (máx − mín) / máx entre as correntes de R, S e T (só as fases do sistema do quadro). */
    equilibrioFases() {
      const out = {}, { porCirc } = this._carga || this.calculateLoadAndCurrent();
      this.nos.forEach((q) => {
        if (!(q instanceof PanelNode)) return;
        // correntes REAIS por fase: só os circuitos que estão conduzindo (ligados, armados, quadro energizado)
        const pq = { R: 0, S: 0, T: 0 };
        if (q.conduz()) this.circuitos.forEach((c) => { if (c.quadroId !== q.id || !c.ligado || c.desarmado) return; c.fasesUsadas().forEach((f) => { pq[f] += porCirc[c.id].I; }); });
        const fs = q.fases(), vals = fs.map((f) => pq[f] || 0), mx = Math.max(...vals), mn = Math.min(...vals);
        const div = fs.length > 1 && mx > Math.max(0.5, (q.disjuntorGeralAmperagem || 0) * 0.1) ? (mx - mn) / mx * 100 : 0;   /* [378ª] só vale quando a fase mais carregada passa de 10 % do geral: com 1 A de lâmpada numa fase o quadro avisava "desequilíbrio de 100 %" sem haver o que corrigir */
        let sugestao = null;
        if (div > NBR.desequilibrioMax) {   // sugere mover o maior circuito MONOFÁSICO da fase mais carregada para a menos carregada
          const fMax = fs[vals.indexOf(mx)], fMin = fs[vals.indexOf(mn)];
          // candidatos: monofásicos na fase mais carregada (vão para a menos carregada) e bifásicos que usam a mais carregada e não a menos
          // carregada (trocam o par: ex. RS → ST); vence o que mais aproxima as fases
          const pares = { RS: 1, ST: 1, TR: 1 }, parCom = (par, sai, entra) => { const k = par.replace(sai, entra), alt = k.split('').reverse().join(''); return pares[k] ? k : pares[alt] ? alt : null; };
          let best = null;
          this.circuitos.forEach((c) => {
            if (c.quadroId !== q.id || !c.ligado || c.desarmado) return;
            const I = porCirc[c.id].I; let para = null;
            if (c.esquema === 'mono' && c.fase === fMax) para = fMin;
            else if (c.esquema === 'bi' && c.fase.indexOf(fMax) >= 0 && c.fase.indexOf(fMin) < 0) para = parCom(c.fase, fMax, fMin);
            if (!para) return;
            const novo = Object.assign({}, pq); novo[fMax] -= I; novo[fMin] += I; const v2 = fs.map((f) => novo[f]), d2 = Math.max(...v2) - Math.min(...v2);
            if (!best || d2 < best.d2) best = { c, para, d2, I };
          });
          if (best && best.d2 < mx - mn) sugestao = { circuitoId: best.c.id, de: best.c.fase, para: best.para, texto: `Mover "${best.c.nome}" (${best.I.toFixed(1)} A) da fase ${best.c.fase} para ${best.para.length > 1 ? 'as fases' : 'a fase'} ${best.para}.` };
        }
        out[q.id] = { R: pq.R, S: pq.S, T: pq.T, fases: fs, divergencia: div, desequilibrado: div > NBR.desequilibrioMax, sugestao };
      });
      return out;
    }

    /** Escolhe a fase menos carregada do quadro para um circuito monofásico novo (equilíbrio automático na criação). */
    faseMenosCarregada(quadroId) {
      const q = this.nos.get(quadroId); if (!q) return 'R';
      const { porQuadro } = this._carga || this.calculateLoadAndCurrent(), pq = porQuadro[quadroId] || { R: 0, S: 0, T: 0 };
      const cont = { R: 0, S: 0, T: 0 }; this.circuitos.forEach((c) => { if (c.quadroId === quadroId) c.fasesUsadas().forEach((f) => { cont[f]++; }); });
      return q.fases().slice().sort((a, b) => (pq[a] - pq[b]) || (cont[a] - cont[b]))[0];
    }

    /** CASCATA completa: grafo → BFS → cargas/correntes → proteção (desarme) → nova BFS se algo desarmou → queda de tensão → equilíbrio de fases. */
    atualizar(opc = {}) {
      this.construir();
      let alimentados = this.propagatePower();
      this.calculateLoadAndCurrent();
      const desarmes = this.aplicarProtecao();
      if (desarmes.length) { alimentados = this.propagatePower(); }
      const quedas = this.calcularQuedaTensao(opc.comprimentos || {});
      const fases = this.equilibrioFases();
      const alertas = [];
      desarmes.forEach((d) => alertas.push({ nivel: 'erro', tipo: 'desarme', ...d }));
      Object.keys(quedas).forEach((id) => { const q = quedas[id], c = this.circuitos.get(id); if (q.excede && c.ligado && !c.desarmado) alertas.push({ nivel: 'aviso', tipo: 'queda', circuitoId: id, texto: `Queda de tensão de ${q.pct.toFixed(1)} % em "${c.nome}" (L = ${q.L.toFixed(1)} m, ${q.I.toFixed(1)} A, ${q.S} mm²) — acima de ${NBR.quedaMax} %: use ${q.secaoSugerida} mm².` }); });
      Object.keys(fases).forEach((id) => { const f = fases[id]; if (f.desequilibrado) alertas.push({ nivel: 'aviso', tipo: 'fases', quadroId: id, texto: `Desequilíbrio de fases de ${f.divergencia.toFixed(0)} % (R ${f.R.toFixed(1)} A · S ${f.S.toFixed(1)} A · T ${f.T.toFixed(1)} A).` + (f.sugestao ? ' Sugestão: ' + f.sugestao.texto : '') }); });
      this.circuitos.forEach((c) => { const S = c.secaoEfetiva(), min = secaoParaDisjuntor(c.disjuntorA, c.tipo, c.condutoresCarregados); if (c.secaoBitola && c.secaoBitola < min) alertas.push({ nivel: 'aviso', tipo: 'secao', circuitoId: c.id, texto: `"${c.nome}": ${c.secaoBitola} mm² é pouco para o disjuntor de ${c.disjuntorA} A — mínimo ${min} mm² (usando ${S} mm²).` }); });
      alertas.forEach((a) => this.emit('alerta', a));
      this.resultado = { alimentados, carga: this._carga, desarmes, quedas, fases, alertas };
      this.emit('estado', this.resultado);
      return this.resultado;
    }

    /** Topologia para o DIAGRAMA UNIFILAR: quadro (geral, sistema, tensões, correntes por fase) → circuitos (disjuntor, polos, fase, seção, corrente,
     *  estado) → cargas (com o interruptor que as comanda). */
    generateDiagramData() {
      const r = this.resultado || this.atualizar(), out = { quadros: [] };
      /* [378ª] cargas de cada circuito separadas uma vez só. CAUSA: para cada circuito eram percorridas todas as cargas e, para cada carga, todos os nós: numa torre de 229 circuitos o diagrama unifilar travava a tela */
      const swDe = new Map(), porC = new Map();
      this.nos.forEach((s) => { if (s instanceof SwitchNode) s.nosConectados.forEach((id) => { if (!swDe.has(id)) swDe.set(id, s); }); });
      this.nos.forEach((n) => { if (n.tipo !== 'carga') return; const sw = swDe.get(n.id), cid = sw ? sw.circuitoId : n.circuitoId; if (!cid) return; const l = porC.get(cid); if (l) l.push([n, sw]); else porC.set(cid, [[n, sw]]); });
      this.nos.forEach((q) => {
        if (!(q instanceof PanelNode)) return;
        const f = r.fases[q.id] || {}, Q = { id: q.id, nome: q.nome, geralA: q.disjuntorGeralAmperagem, geralDesarmado: q.geralDesarmado, ligado: q.estado.ligado, sistema: q.sistema, fn: q.tensaoFN, ff: q.tensaoFF, fases: { R: f.R || 0, S: f.S || 0, T: f.T || 0 }, divergencia: f.divergencia || 0, circuitos: [] };
        q.circuitos.forEach((cnId) => {
          const cn = this.nos.get(cnId), c = cn.circuito, pc = r.carga.porCirc[c.id] || {}, qd = r.quedas[c.id] || {};
          const cargas = (porC.get(c.id) || []).map(([n, sw]) => ({ id: n.id, nome: n.nome, classe: n.classe, potencia: n.potencia, alimentado: n.estado.alimentado, via: sw ? { id: sw.id, nome: sw.nome, fechado: sw.estado.ligado } : null }));
          Q.circuitos.push({ id: c.id, nome: c.nome, tipo: c.tipo, disjuntorA: c.disjuntorA, polos: c.polos, esquema: c.esquema, fase: c.esquema === 'tri' ? 'RST' : c.fase, secao: c.secaoEfetiva(), fios: c.fios, P: pc.P || 0, I: pc.I || 0, ligado: c.ligado, desarmado: c.desarmado, queda: qd.pct || 0, L: qd.L || 0, cargas });
        });
        out.quadros.push(Q);
      });
      return out;
    }
  }

  // ═══════════════════════════════ CÔMODOS (RoomZone) ═══════════════════════════════
  const V2 = (x, y) => (raiz.THREE && raiz.THREE.Vector2 ? new raiz.THREE.Vector2(x, y) : { x, y });
  /** Cômodo/zona no plano XZ: pontos = vértices (x = X do mundo, y = Z do mundo, como THREE.Vector2). */
  class RoomZone {
    constructor(d = {}) {
      this.id = d.id || ('cmd_' + Math.random().toString(36).slice(2, 9));
      this.rotulo = d.rotulo || 'Cômodo';
      this.pontos = (d.pontos || []).map((p) => (Array.isArray(p) ? V2(+p[0], +p[1]) : V2(+p.x, +p.y)));
      this.origem = d.origem || 'manual';               // 'paredes' (detectado) | 'manual' (desenhado)
      this.isCustomPerimeter = !!d.isCustomPerimeter;    // vértices mexidos à mão: as paredes não sobrescrevem mais
      this.tensao = d.tensao || null;                    // tensão do cômodo (opcional — circuitos automáticos do ramo usam esta)
    }
    /** "Ponto dentro de polígono" (regra par-ímpar / ray casting) no plano XZ. devicePosition: {x, z} | [x, y, z] | {x, y} (y = Z). */
    isDeviceInside(devicePosition) {
      const P = Array.isArray(devicePosition) ? { x: devicePosition[0], z: devicePosition[2] } : { x: devicePosition.x, z: devicePosition.z != null ? devicePosition.z : devicePosition.y };
      const pts = this.pontos; let dentro = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], b = pts[j];
        if ((a.y > P.z) !== (b.y > P.z) && P.x < (b.x - a.x) * (P.z - a.y) / (b.y - a.y + 1e-12) + a.x) dentro = !dentro;
      }
      return dentro;
    }
    area() { let s = 0; const p = this.pontos; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2; }
    centroide() { const p = this.pontos; let x = 0, y = 0; p.forEach((q) => { x += q.x; y += q.y; }); return p.length ? { x: x / p.length, y: y / p.length } : { x: 0, y: 0 }; }
    paraJSON() { return { id: this.id, rotulo: this.rotulo, pontos: this.pontos.map((p) => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000]), origem: this.origem, isCustomPerimeter: this.isCustomPerimeter, ...(this.tensao ? { tensao: this.tensao } : {}) }; }
  }

  /** CÔMODOS PELAS PAREDES: grafo planar dos eixos das paredes (cortadas nos cruzamentos e nas pontas que encostam no meio de outra), e as FACES
   *  internas (percurso "vira sempre o mais à esquerda" pelas semi-arestas). A face externa (área negativa / maior) é descartada. Portas e janelas
   *  ficam DENTRO da parede (são vãos dela), então não abrem o contorno. walls: [{x1, y1, x2, y2, piso}] (y = Z do mundo). */
  function detectarComodos(walls, opc = {}) {
    const tol = opc.tol || 0.08, piso = opc.piso || 0, minArea = opc.minArea || 0.5;
    const segs = (walls || []).filter((w) => (w.piso || 0) === piso && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > 1e-3).map((w) => [[+w.x1, +w.y1], [+w.x2, +w.y2]]);
    // vértices fundidos (tolerância) + cortes nos cruzamentos/encostos
    const vs = []; const idx = (p) => { for (let i = 0; i < vs.length; i++) if (Math.hypot(vs[i][0] - p[0], vs[i][1] - p[1]) < tol) return i; vs.push([p[0], p[1]]); return vs.length - 1; };
    const cortes = segs.map(() => []);
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const [a, b] = segs[i], [c, d] = segs[j], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
      const ptSeg = (p, q0, q1) => { const dx = q1[0] - q0[0], dy = q1[1] - q0[1], L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - q0[0]) * dx + (p[1] - q0[1]) * dy) / L2)); return { t, d: Math.hypot(p[0] - q0[0] - dx * t, p[1] - q0[1] - dy * t) }; };
      [[a, j, c, d], [b, j, c, d]].forEach(([p, k, q0, q1]) => { const r0 = ptSeg(p, q0, q1); if (r0.d < tol && r0.t > 1e-3 && r0.t < 1 - 1e-3) cortes[k].push(r0.t); });
      [[c, i, a, b], [d, i, a, b]].forEach(([p, k, q0, q1]) => { const r0 = ptSeg(p, q0, q1); if (r0.d < tol && r0.t > 1e-3 && r0.t < 1 - 1e-3) cortes[k].push(r0.t); });
      if (Math.abs(den) > 1e-9) {
        const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
        if (t > 1e-3 && t < 1 - 1e-3 && u > 1e-3 && u < 1 - 1e-3) { cortes[i].push(t); cortes[j].push(u); }
      }
    }
    const arestas = new Set(), adj = new Map();
    segs.forEach(([a, b], k) => {
      const ts = [0, 1].concat(cortes[k]).sort((x, y) => x - y), ids = ts.map((t) => idx([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
      for (let i = 0; i < ids.length - 1; i++) { const u = ids[i], v = ids[i + 1]; if (u === v) continue; const key = u < v ? u + ':' + v : v + ':' + u; if (arestas.has(key)) continue; arestas.add(key); (adj.get(u) || adj.set(u, []).get(u)).push(v); (adj.get(v) || adj.set(v, []).get(v)).push(u); }
    });
    // remove pontas soltas (paredes que não fecham nada) repetidamente
    let mudou = true;
    while (mudou) { mudou = false; adj.forEach((l, u) => { if (l.length === 1) { const v = l[0]; adj.delete(u); const lv = adj.get(v); if (lv) { lv.splice(lv.indexOf(u), 1); } mudou = true; } else if (!l.length) adj.delete(u); }); }
    const ang = (u, v) => Math.atan2(vs[v][1] - vs[u][1], vs[v][0] - vs[u][0]);
    adj.forEach((l, u) => l.sort((a, b) => ang(u, a) - ang(u, b)));
    const usadas = new Set(), faces = [];
    adj.forEach((l, u0) => l.forEach((v0) => {
      if (usadas.has(u0 + '>' + v0)) return;
      const ciclo = []; let u = u0, v = v0, guarda = 0;
      while (!usadas.has(u + '>' + v) && guarda++ < 10000) {
        usadas.add(u + '>' + v); ciclo.push(u);
        const lv = adj.get(v); if (!lv) break;
        const i = lv.indexOf(u), w = lv[(i - 1 + lv.length) % lv.length];   // próxima no sentido horário a partir da aresta de volta = face à esquerda
        u = v; v = w;
      }
      if (ciclo.length >= 3) faces.push(ciclo.map((i) => vs[i]));
    }));
    const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
    // faces internas têm o MESMO sinal de área (orientação do percurso); a externa tem o sinal oposto
    const comArea = faces.map((p) => ({ p, a: area(p) })).filter((f) => Math.abs(f.a) >= minArea);
    if (!comArea.length) return [];
    const pos = comArea.filter((f) => f.a > 0), neg = comArea.filter((f) => f.a < 0);
    const internas = (pos.length && neg.length) ? (Math.max(...neg.map((f) => -f.a)) >= Math.max(...pos.map((f) => f.a)) ? pos : neg) : (pos.length ? pos : neg).slice(0, Math.max(0, (pos.length ? pos : neg).length - 1));
    return internas.map((f) => (f.a < 0 ? f.p.slice().reverse() : f.p));
  }

  /** Atribui roomID aos dispositivos dentro do polígono do cômodo. Em modo 'room' devolve também os vínculos locais (interruptores × lâmpadas do cômodo).
   *  dispositivos: [{id, classe, pos:[x,y,z]}]. Não mexe nos outros cômodos. */
  function mapLocalElectricalBranch(roomZone, dispositivos, opc = {}) {
    const dentro = [], ligacoes = [];
    (dispositivos || []).forEach((d) => {
      if (!d.pos) return;
      if (roomZone.isDeviceInside(d.pos)) { d.roomID = roomZone.id; dentro.push(d); }
      else if (d.roomID === roomZone.id) d.roomID = null;
    });
    if (opc.modo === 'room') {
      const sws = dentro.filter((d) => d.classe === 'interruptor'), lps = dentro.filter((d) => d.classe === 'lampada');
      sws.forEach((s) => lps.forEach((l) => ligacoes.push({ de: s.id, para: l.id, auto: true, roomID: roomZone.id })));
    }
    return { dentro, ligacoes };
  }

  // ═══════════════════════════════ VÍNCULOS (WiringManager) ═══════════════════════════════
  class WiringManager {
    /** dados = { modo, ligacoes: [{de, para}] } (o JSON do mapa); ctx = { dispositivo(id), comodos(), dispositivos() } (fornecido por el-app) */
    constructor(dados, ctx = {}) { this.dados = dados; this.ctx = ctx; this.connectionMode = dados.modo === 'room' ? 'room' : 'virtual'; this._auto = []; }
    /** Alterna entre 'virtual' (fio virtual: cliques nos terminais) e 'room' (vínculo por cômodo). Ao entrar em 'room' faz a varredura na hora. */
    setMode(mode) {
      this.connectionMode = mode === 'room' ? 'room' : 'virtual'; this.dados.modo = this.connectionMode;
      if (this.connectionMode === 'room') this.autoConnectAll(); else this._auto = [];
      return this.connectionMode;
    }
    /** FIO VIRTUAL: terminal de SAÍDA (sourceId) → terminal de ENTRADA (targetId). Regras: interruptor → lâmpada; quadro → qualquer dispositivo
     *  (alimenta: o dispositivo entra num circuito do quadro — quem decide qual é el-app); nada de ligar uma coisa nela mesma nem carga → algo. */
    connectNodesManually(sourceId, targetId) {
      if (this.connectionMode === 'room') return { ok: false, motivo: 'No modo "Vínculo por cômodo" os interruptores e lâmpadas são ligados automaticamente.' };
      if (!sourceId || !targetId || sourceId === targetId) return { ok: false, motivo: 'Escolha dois dispositivos diferentes.' };
      const a = this.ctx.dispositivo ? this.ctx.dispositivo(sourceId) : null, b = this.ctx.dispositivo ? this.ctx.dispositivo(targetId) : null;
      if (!a || !b) return { ok: false, motivo: 'Dispositivo não encontrado.' };
      if (a.classe === 'quadro') return { ok: true, alimentar: true, quadroId: sourceId, alvoId: targetId };
      if (a.classe !== 'interruptor') return { ok: false, motivo: 'A saída tem que ser de um interruptor (ou de um quadro).' };
      if (b.classe !== 'lampada') return { ok: false, motivo: 'O interruptor comanda lâmpadas/luminárias.' };
      const L = this.dados.ligacoes = this.dados.ligacoes || [];
      if (L.some((l) => l.de === sourceId && l.para === targetId)) return { ok: false, motivo: 'Essa ligação já existe.' };
      const l = { id: 'lig_' + Math.random().toString(36).slice(2, 9), de: sourceId, para: targetId };
      L.push(l); return { ok: true, ligacao: l };
    }
    desconectar(ligId) { const L = this.dados.ligacoes || []; const i = L.findIndex((l) => l.id === ligId); if (i >= 0) L.splice(i, 1); return i >= 0; }
    /** VÍNCULO POR CÔMODO: todos os interruptores do cômodo comandam todas as lâmpadas do mesmo cômodo (bounding/polígono do cômodo). */
    autoConnectByRoom(roomObject) {
      const r = mapLocalElectricalBranch(roomObject, this.ctx.dispositivos ? this.ctx.dispositivos() : [], { modo: 'room' });
      this._auto = this._auto.filter((l) => l.roomID !== roomObject.id).concat(r.ligacoes);
      return r;
    }
    autoConnectAll() { this._auto = []; (this.ctx.comodos ? this.ctx.comodos() : []).forEach((c) => this.autoConnectByRoom(c)); return this._auto; }
    /** Ligações efetivas do grafo: as manuais (modo virtual) ou as automáticas (modo cômodo). */
    ligacoesAtivas() { return this.connectionMode === 'room' ? this._auto.slice() : (this.dados.ligacoes || []).slice(); }
  }

  // ═══════════════════════════════ INFRAESTRUTURA FÍSICA (caminho, comprimento, ocupação) ═══════════════════════════════
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /** Ponto mais próximo de p numa polilinha 3D: { s (posição ao longo, m), d (distância), q (ponto) }. */
  function projPoli(poli, p) {
    let best = { s: 0, d: Infinity, q: poli[0] }, acc = 0;
    for (let i = 0; i < poli.length - 1; i++) {
      const a = poli[i], b = poli[i + 1], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2], L = Math.sqrt(L2);
      const t = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / L2));
      const q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t], d = d3(p, q);
      if (d < best.d) best = { s: acc + L * t, d, q };
      acc += L;
    }
    return best;
  }
  /** Distância mínima entre duas polilinhas (amostrando os vértices de cada uma contra a outra) + os pontos. */
  function distPolis(A, B) {
    let best = { d: Infinity };
    A.forEach((p) => { const r = projPoli(B, p); if (r.d < best.d) best = { d: r.d, pa: p, pb: r.q }; });
    B.forEach((p) => { const r = projPoli(A, p); if (r.d < best.d) best = { d: r.d, pa: r.q, pb: p }; });
    return best;
  }
  /** Rede física: rotas = [{ id, nome, familia, pontos:[[x,y,z]] (mundo, m), areaUtil (mm²), tubo }]. Encontra o caminho de um ponto (quadro) até
   *  outro (carga) PELAS ROTAS (rotas que se tocam a ≤ tolLig são vizinhas; entrar/sair de uma rota exige estar a ≤ tolAcesso dela) e mede o
   *  comprimento real: trecho do quadro até a 1ª rota + percurso ao longo de cada rota + descida até a carga. */
  class RedeInfra {
    constructor(rotas, opc = {}) {
      this.rotas = (rotas || []).filter((r) => r.pontos && r.pontos.length >= 2); this.tolLig = opc.tolLig || 0.35; this.tolAcesso = opc.tolAcesso || 2.0;
      this.viz = this.rotas.map(() => []);
      for (let i = 0; i < this.rotas.length; i++) for (let j = i + 1; j < this.rotas.length; j++) {
        const r = distPolis(this.rotas[i].pontos, this.rotas[j].pontos);
        if (r.d <= this.tolLig) { this.viz[i].push({ j, p: r.pa }); this.viz[j].push({ j: i, p: r.pb }); }
      }
    }
    /** { rotas: [ids], L, direto } — Dijkstra simples sobre as rotas (custo = comprimento percorrido). Sem rota perto: L estimado (|Δx|+|Δy|+|Δz|). */
    caminho(pA, pB) {
      const n = this.rotas.length, est = { rotas: [], L: Math.abs(pA[0] - pB[0]) + Math.abs(pA[1] - pB[1]) + Math.abs(pA[2] - pB[2]), direto: true };
      if (!n) return est;
      const ini = this.rotas.map((r) => projPoli(r.pontos, pA)), fim = this.rotas.map((r) => projPoli(r.pontos, pB));
      // estado: (rota i, posição s de entrada, ponto de entrada) — custo acumulado
      const dist = new Array(n).fill(Infinity), ent = new Array(n).fill(null), prev = new Array(n).fill(-1), feito = new Array(n).fill(false);
      for (let i = 0; i < n; i++) if (ini[i].d <= this.tolAcesso) { dist[i] = ini[i].d; ent[i] = ini[i]; }
      let melhor = { custo: Infinity, i: -1 };
      for (;;) {
        let i = -1; for (let k = 0; k < n; k++) if (!feito[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k;
        if (i < 0) break; feito[i] = true;
        if (fim[i].d <= this.tolAcesso) { const c = dist[i] + Math.abs(fim[i].s - ent[i].s) + fim[i].d; if (c < melhor.custo) melhor = { custo: c, i }; }
        this.viz[i].forEach(({ j, p }) => {
          const sAqui = projPoli(this.rotas[i].pontos, p).s, entJ = projPoli(this.rotas[j].pontos, p), c = dist[i] + Math.abs(sAqui - ent[i].s);
          if (c < dist[j]) { dist[j] = c; ent[j] = entJ; prev[j] = i; }
        });
      }
      if (melhor.i < 0) return est;
      const ids = []; for (let k = melhor.i; k >= 0; k = prev[k]) ids.unshift(this.rotas[k].id);
      return { rotas: ids, L: melhor.custo, direto: false };
    }
    /** TAXA DE OCUPAÇÃO (NBR 5410): soma das áreas dos cabos de todos os circuitos que passam pela rota ÷ área útil interna. > 40 % = excede. */
    calculateOccupation(rotaId, circuitos) {
      const r = this.rotas.find((x) => x.id === rotaId); if (!r) return null;
      return ocupacao(r.areaUtil, circuitos);
    }
  }
  function ocupacao(areaUtil, circuitos) {
    let area = 0, nCabos = 0; (circuitos || []).forEach((c) => { const S = c.secaoEfetiva(); area += c.areaCabos(S); nCabos += c.fios.length; });
    const taxa = areaUtil > 0 ? area / areaUtil * 100 : 0;
    // 6.2.11.1.6: 53 % (1 condutor), 31 % (2), 40 % (3 ou mais). Pedido: regra dos 40 % — usada a partir de 3 cabos (com 1–2 cabos vale o limite da norma).
    const limite = nCabos >= 3 ? NBR.ocupacaoMax : nCabos === 2 ? 31 : 53;
    return { areaCabos: area, areaUtil, taxa, limite, nCabos, excede: taxa > limite };
  }

  // InfrastructureRoute (ct-route.js) ganha calculateOccupation(circuitos): a área útil vem da própria geometria comercial (eletroduto: π·Di²/4;
  // calha/perfilado/canaleta: largura × altura úteis).
  function areaUtilDe(cfg) {
    if (!cfg) return 0;
    if (cfg.tubo) return cfg.eletrico ? Math.PI * Math.pow((cfg.Di || cfg.D) * 1000, 2) / 4 : 0;   // tubulação de água não leva cabos
    const t = (cfg.t || 0.001) * 1000; return Math.max(0, (cfg.Wmm - 2 * t)) * Math.max(0, (cfg.Hmm - t));
  }
  if (raiz.CTRoute && raiz.CTRoute.InfrastructureRoute && !raiz.CTRoute.InfrastructureRoute.prototype.calculateOccupation) {
    raiz.CTRoute.InfrastructureRoute.prototype.calculateOccupation = function (circuitos) { return ocupacao(areaUtilDe(this.cfg), circuitos || this.circuitos || []); };
  }

  const API = {
    NBR, disjuntorPara, secaoParaDisjuntor, areaCabo, ocupacao, areaUtilDe,
    ElectricalNode, PanelNode, CircuitNode, SwitchNode, LampNode, OutletNode, LoadNode, ElectricalCircuit, FunctionalElectricalSystem,
    RoomZone, detectarComodos, mapLocalElectricalBranch, WiringManager, RedeInfra, projPoli,
  };
  raiz.EletricaNucleo = API;
  raiz.FunctionalElectricalSystem = FunctionalElectricalSystem; raiz.RoomZone = RoomZone; raiz.WiringManager = WiringManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
