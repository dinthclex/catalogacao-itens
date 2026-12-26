/* js/eletrica/el-app.js — [151ª rodada] INTEGRAÇÃO do sistema elétrico (el-nucleo.js) com o app: dispositivos do mapa → modelo do grafo, cascata de
 * atualização, ganchos 3D (lâmpada acesa/apagada, LED do quadro, alerta de ocupação nas rotas, cômodos em edição/debug), clique no 3D (interruptor,
 * tomada, quadro → painel de disjuntores) e o bloco "⚡ Elétrica" no painel de propriedades dos dispositivos.
 * O desenho 2D, as ferramentas (fio virtual, cômodo) e o painel flutuante de disjuntores ficam em js/eletrica/el-ui.js.
 *
 * DADOS (salvos no próprio mapa — 2D e 3D usam os MESMOS):
 *   map.eletrica = { ativo, modo: 'virtual'|'room', ligacoes: [{id, de, para}], circuitos: [{id, quadroId, nome, tipo, esquema, fase, disjuntorA,
 *                    secaoBitola, rotas, ligado, desarmado, auto, roomID}], comodos: [{id, rotulo, pontos:[[x,z]], origem, isCustomPerimeter, tensao}] }
 *   obj.eletrica  = { potencia, ligado (interruptor fechado / aparelho ligado), aparelhoLigado (tomada), circuitoId, esquema, fp }  — dispositivos
 *                   { geralA, sistema, fn, ff, ligado, geralDesarmado }                                                               — quadros
 * CASCATA (sempre na mesma ordem): pontos dos cômodos → "ponto dentro de polígono" (roomID) → vínculos (fio virtual ou por cômodo) → nós do grafo →
 *   comprimento pelas rotas (L) → equilíbrio de fases → queda de tensão → cargas/correntes → desarmes → BFS final → ocupação das rotas → 2D/3D/painel.
 */
(function () {
  'use strict';
  const N = window.EletricaNucleo;
  if (!N) return;

  // ─────────────────────────── tipos de objeto que fazem parte do sistema ───────────────────────────
  const CLASSE = {
    disjuntor: 'quadro', 'quadro-distribuicao': 'quadro',
    interruptor: 'interruptor',
    luminaria: 'lampada', 'luminaria-mesa': 'lampada',
    tomada: 'tomada', 'tomada-20a': 'tomada',
    'ar-condicionado': 'aparelho', 'chuveiro-eletrico': 'aparelho', 'motor-trifasico': 'aparelho',
  };
  /** Valores padrão por tipo (potência em W; esquema do aparelho; tensões típicas). */
  const PADRAO = {
    luminaria: { potencia: 36 }, 'luminaria-mesa': { potencia: 9 },
    tomada: { potencia: 100, aparelhoLigado: false }, 'tomada-20a': { potencia: 1200, aparelhoLigado: false },
    'ar-condicionado': { potencia: 1400, esquema: 'bi' }, 'chuveiro-eletrico': { potencia: 5500, esquema: 'bi' }, 'motor-trifasico': { potencia: 5500, esquema: 'tri', fp: 0.85 },
    interruptor: { ligado: true },
  };
  const classeDe = (tipo) => CLASSE[tipo] || null;
  const E_classe = classeDe;
  const ehRota = (o) => !!(window.CableTraySystem && window.CableTraySystem.ehRota(o.tipo));

  const Eletrica = {
    N, CLASSE, PADRAO, classeDe,
    flags: { edicao: false, debug: false },     // isEditMode / isDebugMode (rótulos e contornos dos cômodos só aparecem com uma delas ligada)
    ferramenta: null,                            // 'fio' | 'comodo' | null (el-ui.js)
    estado: null,                                // último resultado da cascata { mapaId, res, ocupacao, caminhos, dispositivos, comodos, ... }
    _sig: '', _sigT: 0,

    // ─────────────────────────── mapa e dados ───────────────────────────
    /** Mapa em edição (2D) ou o do "Ver em 3D"; com os dois abertos no MESMO mapa, os dois passam a usar o MESMO objeto `eletrica`. */
    mapaAtivo() {
      const mv = window.MapView && MapView._map, v = window.View3D && View3D._map;
      if (mv && v && mv.id === v.id && mv !== v) { if (mv.eletrica && v.eletrica !== mv.eletrica) v.eletrica = mv.eletrica; else if (!mv.eletrica && v.eletrica) mv.eletrica = v.eletrica; }
      // mapas diferentes abertos: vale o que está À VISTA (Ver em 3D montado e visível → o dele)
      if (mv && v && mv.id !== v.id) { const c = View3D._container; if (c && document.body.contains(c) && c.offsetParent !== null) return v; }
      return mv || v || null;
    },
    mapas() { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; },
    dados(map) {
      map = map || this.mapaAtivo(); if (!map) return null;
      const d = map.eletrica = map.eletrica || {};
      if (d.ativo === undefined) d.ativo = false;
      if (!d.modo) d.modo = 'virtual';
      d.ligacoes = d.ligacoes || []; d.circuitos = d.circuitos || []; d.comodos = d.comodos || [];
      return d;
    },
    /** Campos elétricos de um objeto (com os padrões do tipo). */
    eDe(o) { return Object.assign({}, PADRAO[o.tipo] || {}, o.eletrica || {}); },
    /** Aplica `fn` ao objeto de mesmo id em TODAS as cópias abertas do mapa (2D e 3D). */
    paraTodos(id, fn) { const vistos = new Set(); this.mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === id); if (o && !vistos.has(o)) { vistos.add(o); fn(o, m); } }); },   // cada OBJETO uma vez só (2D e 3D podem compartilhar a mesma lista)
    _obj(id) { for (const m of this.mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; },
    salvar(map) {
      map = map || this.mapaAtivo(); if (!map) return;
      clearTimeout(this._tSalvar);
      this._tSalvar = setTimeout(() => {
        try {
          if (window.MapView && MapView._map === map && MapView._saveMap) MapView._saveMap('eletrica');
          else if (window.DB && DB.saveMap) DB.saveMap(map);
        } catch (e) { console.warn('[Elétrica] salvar:', e); }
      }, 250);
    },
    alturaAndar(map) { return (map && map.alturaPiso) || 2.8; },
    /** Posição 3D (mundo) do centro do objeto. */
    posDe(o, map) {
      const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]) || {}, el = o.elevacao != null ? +o.elevacao : (pf.y0 || 0), h = +o.altura || pf.h || 0.1;
      return [+o.x || 0, (o.piso || 0) * this.alturaAndar(map) + el + h / 2, +o.y || 0];
    },

    // ─────────────────────────── cômodos ───────────────────────────
    /** Cômodos detectados pelas PAREDES (atualiza os que não foram personalizados; mantém rótulos e os desenhados à mão). */
    sincronizarComodos(map) {
      const d = this.dados(map), walls = map.walls || [], sig = JSON.stringify(walls.map((w) => [w.x1, w.y1, w.x2, w.y2, w.piso || 0]));
      if (d._paredesSig === sig && !d._forcarComodos) return false;
      d._paredesSig = sig; delete d._forcarComodos;
      const pisos = [...new Set(walls.map((w) => w.piso || 0))], novos = [];
      pisos.forEach((piso) => N.detectarComodos(walls, { piso }).forEach((poly) => novos.push({ piso, poly })));
      const antigos = d.comodos.filter((c) => c.origem === 'paredes'), usados = new Set();
      const rz = (pts) => new N.RoomZone({ pontos: pts });
      novos.forEach(({ piso, poly }) => {
        const Z = rz(poly), cz = Z.centroide();
        // casa com um cômodo existente: o centro de um dentro do outro (mesmo andar)
        const ex = antigos.find((c) => !usados.has(c) && (c.piso || 0) === piso && (Z.isDeviceInside({ x: rz(c.pontos).centroide().x, y: rz(c.pontos).centroide().y }) || rz(c.pontos).isDeviceInside({ x: cz.x, y: cz.y })));
        if (ex) { usados.add(ex); if (!ex.isCustomPerimeter) ex.pontos = poly.map((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]); return; }
        const n = d.comodos.length + 1;
        const novo = { id: 'cmd_' + Math.random().toString(36).slice(2, 9), rotulo: 'Cômodo ' + n, pontos: poly.map((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]), origem: 'paredes', isCustomPerimeter: false, piso };
        d.comodos.push(novo); usados.add(novo);
      });
      // cômodos de parede que deixaram de existir (paredes apagadas) somem — a não ser que o usuário tenha personalizado o contorno
      d.comodos = d.comodos.filter((c) => c.origem !== 'paredes' || usados.has(c) || c.isCustomPerimeter);
      return true;
    },

    // ─────────────────────────── modelo do grafo a partir do mapa ───────────────────────────
    montarModelo(map) {
      const d = this.dados(map), objs = map.objects || [];
      const quadros = [], dispositivos = [];
      objs.forEach((o) => {
        const cl = classeDe(o.tipo); if (!cl || o.visibility === false) return;
        const e = this.eDe(o), pos = this.posDe(o, map);
        if (cl === 'quadro') { quadros.push({ id: o.id, nome: e.nomeQuadro || o.nome || 'Quadro', geralA: +e.geralA || 63, sistema: e.sistema || 'tri', fn: +e.fn || 127, ff: +e.ff || 220, ligado: e.ligado !== false && !(window.GlobalPowerGridEngine && GlobalPowerGridEngine.semEnergia(o)) /* [231ª] sem energia da rede da cidade (apagão, fora do raio da subestação) */, geralDesarmado: !!e.geralDesarmado, pos, piso: o.piso || 0, _obj: o }); return; }
        dispositivos.push({ id: o.id, nome: o.nome || o.tipo, tipo: o.tipo, classe: cl, potencia: cl === 'lampada' && (o.ligado === false || o.ligada === false) ? 0.5 /* [377ª] apagada pelo interruptor remoto: só o receptor consome */ : +e.potencia || 0, ligado: cl === 'interruptor' ? e.ligado !== false : e.ligado !== false, aparelhoLigado: !!e.aparelhoLigado,
          circuitoId: e.circuitoId || null, esquema: e.esquema || 'mono', fp: e.fp, pos, piso: window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0), roomID: null, _obj: o });   /* [214ª] andar efetivo (peças de prédio) */
      });
      // cômodos → roomID (o menor cômodo que contém o dispositivo, no mesmo andar)
      const comodos = d.comodos.map((c) => Object.assign(new N.RoomZone(c), { piso: c.piso || 0, _dados: c }));
      dispositivos.concat(quadros).forEach((dv) => {
        const dentro = comodos.filter((c) => c.piso === dv.piso && c.isDeviceInside(dv.pos)).sort((a, b) => a.area() - b.area());
        dv.roomID = dentro.length ? dentro[0].id : null;
      });
      // vínculos
      const porId = new Map(dispositivos.map((x) => [x.id, x]));   /* [378ª] consulta direta (antes: a lista toda para cada ligação, ~4,5 milhões de comparações na torre) */
      const wm = new N.WiringManager(d, { dispositivo: (id) => porId.get(id) || (quadros.find((q) => q.id === id) ? { id, classe: 'quadro' } : null), dispositivos: () => dispositivos, comodos: () => comodos });
      if (d.modo === 'room') wm.autoConnectAll();
      const ligacoes = wm.ligacoesAtivas().filter((l) => porId.has(l.de) && porId.has(l.para));
      return { d, quadros, dispositivos, comodos, wm, ligacoes, porId };
    },

    /** Modo "Vínculo por cômodo": cada cômodo vira um RAMO do quadro mais próximo (pelas rotas físicas) — circuito de Iluminação do cômodo (interruptores
     *  e lâmpadas sem interruptor), de Tomadas do cômodo e um dedicado por aparelho bi/trifásico. Circuitos automáticos ficam salvos (o estado do disjuntor
     *  persiste) e somem quando o ramo fica vazio. Dispositivo com circuito escolhido à mão mantém o dele. */
    circuitosAutomaticos(map, M, rede) {
      const d = M.d; if (d.modo !== 'room' || !M.quadros.length) { d.circuitos = d.circuitos.filter((c) => !c.auto); return; }
      const usados = new Set(), comandadas = new Set(M.ligacoes.map((l) => l.para));
      const quadroPerto = (dv) => {
        let best = null; M.quadros.forEach((q) => { const L = rede.caminho(q.pos, dv.pos).L; if (!best || L < best.L) best = { q, L }; });
        return best && best.q;
      };
      const comodoDe = (id) => M.comodos.find((c) => c.id === id);
      M.dispositivos.forEach((dv) => {
        if (dv.circuitoId && d.circuitos.some((c) => c.id === dv.circuitoId && !c.auto)) return;   // escolhido à mão
        if (dv.classe === 'lampada' && comandadas.has(dv.id)) return;                                  // alimentada pelo interruptor
        if (!dv.roomID && dv.classe !== 'aparelho') return;
        const q = quadroPerto(dv); if (!q) return;
        const cm = comodoDe(dv.roomID), nomeC = cm ? cm.rotulo : 'sem cômodo';
        let chave, nome, tipo, esquema = 'mono', disj = 10;
        if (dv.classe === 'interruptor' || dv.classe === 'lampada') { chave = 'ilum:' + q.id + ':' + dv.roomID; nome = 'Iluminação — ' + nomeC; tipo = 'iluminacao'; disj = 10; }
        else if (dv.classe === 'tomada') { chave = 'tug:' + q.id + ':' + dv.roomID; nome = 'Tomadas — ' + nomeC; tipo = 'tug'; disj = 20; }
        else { esquema = dv.esquema === 'tri' && q.sistema === 'tri' ? 'tri' : dv.esquema === 'bi' && q.sistema !== 'mono' ? 'bi' : 'mono'; chave = 'tue:' + q.id + ':' + dv.id; nome = (dv.nome || 'Aparelho') + ' (TUE)'; tipo = 'tue';
          const V = esquema === 'mono' ? q.fn : q.ff, I = esquema === 'tri' ? dv.potencia / (Math.sqrt(3) * V * (dv.fp || 0.85)) : dv.potencia / V; disj = N.disjuntorPara(I * 1.25); }
        let c = d.circuitos.find((x) => x.auto && x.chave === chave);
        if (!c) {
          c = { id: 'c_' + Math.random().toString(36).slice(2, 8), chave, auto: true, quadroId: q.id, nome, tipo, esquema, disjuntorA: disj, ligado: true, desarmado: false, rotas: [], roomID: dv.roomID || null };
          c.fase = esquema === 'tri' ? 'RST' : esquema === 'bi' ? (q.sistema === 'tri' ? this._faseBi(d, q.id) : 'RS') : this._faseMono(d, q, M);
          d.circuitos.push(c);
        } else if (cm && c.nome !== nome && !c.nomeManual) c.nome = nome;
        usados.add(c.id); dv.circuitoId = c.id; dv._circAuto = true;
      });
      d.circuitos = d.circuitos.filter((c) => !c.auto || usados.has(c.id));
    },
    _faseMono(d, q, M) {
      if (q.sistema === 'mono') return 'R';
      const fs = q.sistema === 'bi' ? ['R', 'S'] : ['R', 'S', 'T'], cont = { R: 0, S: 0, T: 0 };
      d.circuitos.forEach((c) => { if (c.quadroId !== q.id) return; (c.esquema === 'tri' ? 'RST' : String(c.fase || 'R')).split('').forEach((f) => { if (cont[f] != null) cont[f] += (+c.disjuntorA || 10); }); });
      return fs.slice().sort((a, b) => cont[a] - cont[b])[0];
    },
    _faseBi(d, qid) { const cont = { RS: 0, ST: 0, TR: 0 }; d.circuitos.forEach((c) => { if (c.quadroId === qid && cont[c.fase] != null) cont[c.fase]++; }); return Object.keys(cont).sort((a, b) => cont[a] - cont[b])[0]; },

    /** Rede física (eletrocalhas, perfilados, canaletas, eletrodutos — tubulação de água não leva cabos). Peças soltas (roteamento desligado) não entram. */
    redeFisica(map) {
      const CTS = window.CableTraySystem, CAT = window.CTCatalog; if (!CTS || !CAT) return new N.RedeInfra([]);
      const alt = this.alturaAndar(map), rotas = [];
      (map.objects || []).forEach((o) => {
        if (!ehRota(o)) return;
        let cfg; try { cfg = CAT.resolver(CTS.cfgDe(o)); } catch (e) { return; }
        if (cfg.tubo && !cfg.eletrico) return;
        const pts = CTS.pontosMundo(o).map((p) => [p.x, (o.piso || 0) * alt + p.y + (cfg.tubo ? 0 : (cfg.H || 0) / 2), p.z]);
        rotas.push({ id: o.id, nome: o.nome || o.tipo, familia: cfg.familia, pontos: pts, areaUtil: N.areaUtilDe(cfg), tubo: !!cfg.tubo, cfg });
      });
      return new N.RedeInfra(rotas, { tolLig: 0.35, tolAcesso: 2.5 });
    },

    // ─────────────────────────── CASCATA ───────────────────────────
    /** Recalcula tudo (ver comentário do topo). Devolve o estado e aplica nos 2D/3D/painel. */
    atualizar(map, opc = {}) {
      map = map || this.mapaAtivo(); if (!map) return null;
      const d = this.dados(map);
      this.sincronizarComodos(map);
      const M = this.montarModelo(map), rede = this.redeFisica(map);
      this.circuitosAutomaticos(map, M, rede);
      // comprimento real (quadro → carga mais distante, PELAS ROTAS) e as rotas percorridas por cada circuito
      const comprimentos = {}, rotasDe = {}, quadroDe = (id) => M.quadros.find((q) => q.id === id), idsRota = new Set(rede.rotas.map((r) => r.id)), circPorId = new Map(d.circuitos.map((c) => [c.id, c]));
      const swDaLamp = {}; M.ligacoes.forEach((l) => { swDaLamp[l.para] = swDaLamp[l.para] || l.de; });
      const circDe = (dv) => dv.circuitoId || (swDaLamp[dv.id] && (M.porId.get(swDaLamp[dv.id]) || {}).circuitoId) || null;
      d.circuitos.forEach((c) => { comprimentos[c.id] = 0; rotasDe[c.id] = new Set((c.rotas || []).filter((id) => idsRota.has(id))); });
      const caminhos = {};
      M.dispositivos.forEach((dv) => {
        const cid = circDe(dv), c = cid && circPorId.get(cid), q = c && quadroDe(c.quadroId); if (!q) return;
        const cam = rede.caminho(q.pos, dv.pos); caminhos[dv.id] = cam;
        comprimentos[c.id] = Math.max(comprimentos[c.id], cam.L);
        if (c.rotasAuto !== false) cam.rotas.forEach((id) => rotasDe[c.id].add(id));
      });
      // grafo + cascata elétrica (cargas → desarmes → BFS final → queda de tensão → fases)
      const modelo = { quadros: M.quadros, circuitos: d.circuitos, dispositivos: M.dispositivos, ligacoes: M.ligacoes };
      const sis = new N.FunctionalElectricalSystem(modelo);
      const novosDesarmes = [];
      sis.on('desarme', (e) => novosDesarmes.push(e));
      const res = d.ativo ? sis.atualizar({ comprimentos }) : null;
      // desarme do GERAL volta para o objeto do quadro (persistente)
      if (res) M.quadros.forEach((q) => { if (q.geralDesarmado) this.paraTodos(q.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { geralDesarmado: true }); }); });
      // seção recalculada pela queda de tensão entra na ocupação (pedido: "atualizando dinamicamente calculateOccupation()")
      const circObjs = new Map(); sis.circuitos.forEach((c, id) => circObjs.set(id, c));
      if (res) Object.keys(res.quedas).forEach((id) => { const qd = res.quedas[id], c = circObjs.get(id); if (c && qd.excede && qd.secaoSugerida > c.secaoEfetiva() && c._dados && c._dados.secaoAuto !== false) c._secaoQueda = qd.secaoSugerida; });
      // OCUPAÇÃO de cada rota (todos os circuitos que passam por dentro dela)
      const ocupacao = {};
      rede.rotas.forEach((r) => {
        const cs = [...circObjs.values()].filter((c) => rotasDe[c.id] && rotasDe[c.id].has(r.id)).map((c) => { if (!c._secaoQueda) return c; const k = Object.create(c); k.secaoEfetiva = () => c._secaoQueda; return k; });
        if (!cs.length) return;
        ocupacao[r.id] = Object.assign(N.ocupacao(r.areaUtil, cs), { circuitos: cs.map((c) => c.id), nome: r.nome });
      });
      const alertas = res ? res.alertas.slice() : [];
      Object.keys(ocupacao).forEach((id) => { const o = ocupacao[id]; if (o.excede) alertas.push({ nivel: 'erro', tipo: 'ocupacao', rotaId: id, texto: `Ocupação de ${o.taxa.toFixed(0)} % em "${o.nome}" — acima do limite de ${o.limite} % (NBR 5410): risco de aquecimento. Use uma infraestrutura maior ou divida os circuitos.` }); });
      M.dispositivos.forEach((dv) => { if (d.ativo && !circDe(dv) && !(dv.classe === 'lampada' && swDaLamp[dv.id])) alertas.push({ nivel: 'info', tipo: 'semCircuito', dispositivoId: dv.id, texto: `"${dv.nome}" não está ligado a nenhum circuito (use o fio virtual a partir do quadro${d.modo === 'room' ? ' ou coloque-o dentro de um cômodo' : ''}).` }); });
      this.estado = { mapaId: map.id, ativo: !!d.ativo, res, sis, M, rede, ocupacao, caminhos, comprimentos, rotasDe, alertas, t: Date.now() };
      if (novosDesarmes.length && opc.avisar !== false && window.Utils && Utils.toast) Utils.toast('⚡ ' + novosDesarmes.map((e) => e.motivo).join(' · ') + ' — DESARMOU', { type: 'error', duration: 4200 });
      if (opc.salvar !== false) this.salvar(map);
      this._sig = this.assinatura(map);
      this.aplicar();
      return this.estado;
    },
    /** Assinatura barata do que influencia a cascata (paredes, dispositivos, rotas, dados elétricos) — mudou → recalcula sozinho. */
    assinatura(map) {
      /* [241ª] lógica só no setor carregado: o pedaço da assinatura de um dispositivo fora do setor da câmera fica congelado (não muda sem
         ninguém lá — e não fazer JSON.stringify dos ~5.000 dispositivos do campus a cada 700 ms era o custo); a cascata elétrica continua
         valendo para o mapa inteiro. */
      const Dsp = window.Desempenho, n0 = (map.objects || []).length; let L = this._lst;
      if (!L || L.m !== map || L.n !== n0 || Date.now() - L.t > 3000) L = this._lst = { m: map, n: n0, t: Date.now(), lista: (map.objects || []).filter((o) => classeDe(o.tipo) || ehRota(o)) };
      const parte = (o) => [o.id, o.tipo, o.x, o.y, o.elevacao, o.piso, o.angulo, o.visibility, o.eletrica ? JSON.stringify(o.eletrica) : '', ehRota(o) ? JSON.stringify(o.calha && o.calha.pontos) + (o.calha && o.calha.medida) + (o.calha && o.calha.subtipo) : ''].join('~');
      const objs = L.lista.map((o) => { if (Dsp && o._sigEl != null && !Dsp.ativo(o)) return o._sigEl; const v = parte(o); try { Object.defineProperty(o, '_sigEl', { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* ignora */ } return v; });
      const d = map.eletrica || {};
      return JSON.stringify([objs, (map.walls || []).map((w) => [w.x1, w.y1, w.x2, w.y2, w.piso]), d.ativo, d.modo, d.ligacoes, d.circuitos, d.comodos && d.comodos.map((c) => [c.id, c.pontos, c.rotulo, c.tensao])]);
    },
    /** Chamado a cada desenho do 2D e periodicamente no 3D: recalcula se algo mudou (no máximo ~3×/s). */
    talvezAtualizar() {
      const agora = Date.now(); if (agora - this._sigT < 350) return; this._sigT = agora;
      const map = this.mapaAtivo(); if (!map || !map.eletrica) return;
      /* [348ª] "No mapa 2D, ao mover uma parede (com o clicar e arrastar com o mouse e com as setas), não está fluido, mesmo sendo apenas um
       * objeto parede." — medido no IF-mapa: a tecla custa 1–2 ms, mas a cada ~350 ms este recálculo (cômodos detectados pelas paredes +
       * circuitos) levava 100–200 ms no meio do movimento. Agora, enquanto as paredes/objetos estão mudando, espera ficar 700 ms sem mudança e
       * roda no tempo ocioso do navegador (requestIdleCallback) — uma vez, ao parar. */
      if (this._fila348) return;
      const s = this.assinatura(map);
      if (s !== this._sigVisto348) { this._sigVisto348 = s; this._sigMud348 = agora; }
      const jaTem = this.estado && this.estado.mapaId === map.id;
      if (jaTem && agora - (this._sigMud348 || 0) < 700) return;
      if (s !== this._sig || !jaTem) {
        this._fila348 = true;
        const rodar = () => { this._fila348 = false; try { this.atualizar(map, { salvar: false }); } catch (e) { console.warn('[Elétrica]', e); } };
        if (jaTem && window.requestIdleCallback) requestIdleCallback(rodar, { timeout: 1500 }); else rodar();
      }
    },
    /** Aplica o estado em todas as saídas (3D, 2D, painel). */
    aplicar() {
      try { this.aplicar3D(); } catch (e) { console.warn('[Elétrica] 3D:', e); }
      if (window.MapView) MapView._redrawDirty = true;
      try { if (this.UI && this.UI.atualizarPainel) this.UI.atualizarPainel(); } catch (e) { console.warn('[Elétrica] painel:', e); }
    },

    // ─────────────────────────── ações (usadas pelo 3D, painel e propriedades) ───────────────────────────
    /** [250ª] Fator de brilho de uma luminária comandada por dimmer(s): o menor nível entre os dimmers ligados que a comandam (1 = sem dimmer). */
    fatorDimmer(map, idLamp) {
      map = map || this.mapaAtivo(); if (!map || !window.EletricaDisp) return 1; let fator = 1;
      (this.dados(map).ligacoes || []).forEach((l) => { if (l.para !== idLamp) return; const sw = (map.objects || []).find((x) => x.id === l.de); if (sw && EletricaDisp.tem(sw) && EletricaDisp.modulos(sw).indexOf('dimmer') >= 0) { const e2 = this.eDe(sw); if (e2.ligado !== false) fator = Math.min(fator, Math.max(0.1, e2.nivel != null ? +e2.nivel : 1)); } });
      return fator;
    },
    ativar(map, on = true) { const d = this.dados(map); d.ativo = !!on; this.atualizar(map); },
    /** [378ª] Acerta de uma vez o que os avisos do painel pedem: fio mais grosso onde a queda de tensão passa do limite e circuitos trocados de fase até o quadro ficar equilibrado.
     *  `quadros` (Set de ids) limita a um prédio. Usado pelo botão "🔧 Acertar fios e fases" e pelos prédios de peças ao serem montados. CAUSA de existir: os prédios prontos nasciam com
     *  fio de 1,5 mm² em circuito de 40 m e com uma fase vazia, então o painel deles já abria com dezenas de avisos, e "Aplicar" resolvia um de cada vez. */
    afinar(map, quadros) {
      const d = this.dados(map), out = { fios: 0, fases: 0 }, por = new Map((d.circuitos || []).map((c) => [c.id, c])); if (!por.size || !d.ativo) return out;
      const vale = (c) => c && (!quadros || quadros.has(c.quadroId)), conta = () => (this.atualizar(map, { avisar: false, salvar: false }) || {}).res;
      for (let i = 0; i < 4; i++) { const r = conta(); if (!r) return out; let n = 0; Object.keys(r.quedas).forEach((id) => { const q = r.quedas[id], c = por.get(id); if (vale(c) && q.excede && q.secaoSugerida > q.S) { c.secaoBitola = q.secaoSugerida; n++; } }); out.fios += n; if (!n) break; }
      for (let i = 0; i < 40; i++) { const r = conta(); let n = 0; Object.values(r.fases).forEach((f) => { const s = f.desequilibrado && f.sugestao, c = s && por.get(s.circuitoId); if (vale(c) && c.fase !== s.para) { c.fase = s.para; n++; } }); out.fases += n; if (!n) break; }
      return out;
    },
    alternarInterruptor(id) {
      const o0 = this._obj(id); if (!o0) return null;
      const novo = !(this.eDe(o0).ligado !== false);   // decide UMA vez (as cópias recebem o mesmo valor)
      this.paraTodos(id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { ligado: novo }); });
      this.atualizar(); return novo;
    },
    alternarAparelho(id) {
      const o0 = this._obj(id); if (!o0) return null;
      const tomada = classeDe(o0.tipo) === 'tomada', e0 = this.eDe(o0), novo = tomada ? !e0.aparelhoLigado : !(e0.ligado !== false);
      this.paraTodos(id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, tomada ? { aparelhoLigado: novo } : { ligado: novo }); });
      this.atualizar(); return novo;
    },
    /** Liga/desliga o disjuntor de um circuito (ligar = REARMAR se tinha desarmado; se a sobrecarga continua, desarma de novo na cascata). */
    alternarCircuito(cid, ligar) {
      const d = this.dados(), c = d.circuitos.find((x) => x.id === cid); if (!c) return;
      const on = ligar != null ? !!ligar : !(c.ligado && !c.desarmado);
      c.ligado = on; if (on) c.desarmado = false;
      this.atualizar();
    },
    alternarGeral(qid, ligar) {
      const o0 = this._obj(qid); if (!o0) return; const e0 = this.eDe(o0), on = ligar != null ? !!ligar : !(e0.ligado !== false && !e0.geralDesarmado);
      this.paraTodos(qid, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { ligado: on, geralDesarmado: on ? false : !!e0.geralDesarmado }); });
      this.atualizar();
    },
    /** Garante um circuito do quadro para o dispositivo (fio virtual quadro → dispositivo): o escolhido no painel ou um por tipo (iluminação, tomadas, TUE). */
    circuitoPara(qid, dev, preferido) {
      const d = this.dados(), map = this.mapaAtivo(), q = (map.objects || []).find((o) => o.id === qid); if (!q) return null;
      if (preferido && d.circuitos.some((c) => c.id === preferido && c.quadroId === qid)) return preferido;
      const cl = classeDe(dev.tipo), e = this.eDe(dev), eq = this.eDe(q);
      const tipo = cl === 'tomada' ? 'tug' : cl === 'aparelho' ? 'tue' : 'iluminacao';
      if (tipo !== 'tue') { const ex = d.circuitos.find((c) => c.quadroId === qid && c.tipo === tipo && !c.auto); if (ex) return ex.id; }
      const sist = eq.sistema || 'tri', esquema = tipo === 'tue' ? (e.esquema === 'tri' && sist === 'tri' ? 'tri' : e.esquema === 'bi' && sist !== 'mono' ? 'bi' : 'mono') : 'mono';
      const V = esquema === 'mono' ? (+eq.fn || 127) : (+eq.ff || 220), I = esquema === 'tri' ? (+e.potencia || 0) / (Math.sqrt(3) * V * (e.fp || 0.85)) : (+e.potencia || 0) / V;
      const n = d.circuitos.filter((c) => c.quadroId === qid).length + 1;
      const c = { id: 'c_' + Math.random().toString(36).slice(2, 8), quadroId: qid, nome: (tipo === 'iluminacao' ? 'Iluminação ' : tipo === 'tug' ? 'Tomadas ' : (dev.nome || 'Aparelho') + ' ') + n, tipo, esquema,
        disjuntorA: tipo === 'iluminacao' ? 10 : tipo === 'tug' ? 20 : N.disjuntorPara(Math.max(1, I) * 1.25), ligado: true, desarmado: false, rotas: [] };
      c.fase = esquema === 'tri' ? 'RST' : esquema === 'bi' ? (sist === 'tri' ? this._faseBi(d, qid) : 'RS') : this._faseMono(d, { id: qid, sistema: sist }, null);
      d.circuitos.push(c); return c.id;
    },
    /** Fio virtual: saída → entrada (usado pela ferramenta do 2D). */
    ligar(deId, paraId, circuitoPreferido) {
      const map = this.mapaAtivo(), d = this.dados(map), objs = map.objects || [];
      const A = objs.find((o) => o.id === deId), B = objs.find((o) => o.id === paraId); if (!A || !B) return { ok: false, motivo: 'Dispositivo não encontrado.' };
      const devs = objs.filter((o) => classeDe(o.tipo)).map((o) => ({ id: o.id, classe: classeDe(o.tipo) }));
      const wm = new N.WiringManager(d, { dispositivo: (id) => devs.find((x) => x.id === id) });
      const r = wm.connectNodesManually(deId, paraId);
      if (r.ok && r.alimentar) { const cid = this.circuitoPara(deId, B, circuitoPreferido); this.paraTodos(paraId, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { circuitoId: cid }); }); r.circuitoId = cid; }
      if (r.ok) { if (!d.ativo) d.ativo = true; this.atualizar(map); }
      return r;
    },

    // ─────────────────────────── 3D ───────────────────────────
    _engine() { const v = window.View3D; return v && v._engine && v._engine._ready ? v._engine : null; },
    /** Malhas de cada objeto (pelo pick do Engine3D). */
    _malhasPorId(eng) { const D = window.Desempenho; if (D && D.malhasPorId) { const I = D.malhasPorId(eng); return { get: (id) => I.get(String(id)), has: (id) => I.has(String(id)), forEach: (f) => I.forEach(f) }; } /* [378ª] índice compartilhado */ const m = new Map(); (eng._pickMeshes || []).forEach((x) => { const r = x.userData && x.userData.pick && x.userData.pick.ref; if (!r || !r.id) return; (m.get(r.id) || m.set(r.id, []).get(r.id)).push(x); }); return m; },
    /** Material próprio da malha (clonado uma vez — materiais podem ser compartilhados entre objetos iguais). */
    _matProprio(m) {
      if (!m.material || Array.isArray(m.material)) return null;
      if (!m.userData.elMat) { m.material = m.material.clone(); m.userData.elMat = { cor: m.material.color ? m.material.color.getHex() : null, emis: m.material.emissive ? m.material.emissive.getHex() : null, ei: m.material.emissiveIntensity }; }
      return m.material;
    },
    aplicar3D() {
      const eng = this._engine(), st = this.estado; if (!eng || !st) return;
      const THREE = eng.THREE, map = window.View3D._map; if (!map || map.id !== st.mapaId) return;
      const malhas = this._malhasPorId(eng), ativo = st.ativo && st.res;
      const alimentados = ativo ? st.res.alimentados : null;
      (map.objects || []).forEach((o) => {
        const cl = classeDe(o.tipo); if (!cl) return;
        const ms = malhas.get(o.id) || [];
        if (cl === 'lampada') {
          if (!ativo) return;   // sistema desligado: luminárias no comportamento de sempre
          const on = alimentados.has(o.id);
          /* [250ª] dimmer: a luminária comandada por um dimmer acende no nível dele (o menor, se houver mais de um) */
          const fator = on ? this.fatorDimmer(map, o.id) : 1;
          if (o.tipo === 'luminaria-mesa' && window.LuminariaMesaLigada) { if (o.ligada !== on) { o.ligada = on; try { LuminariaMesaLigada.aplicar(eng, o); } catch (_) { /* ignora */ } } return; }
          const soLamp = ms.filter((m) => m.userData && m.userData.odLampada);   // [189ª] luminária detalhada: só a lâmpada/difusor acende e apaga (a carcaça fica na cor dela)
          (soLamp.length ? soLamp : ms).forEach((m) => {
            const mt = this._matProprio(m); if (!mt) return;
            if (m.userData.odLampada) { if (mt.emissive) { mt.emissive.setHex(on ? (m.userData.elMat.emis || 0) : 0x000000); mt.emissiveIntensity = (m.userData.elMat.ei || 1) * fator; } if (mt.color && m.userData.elMat.cor != null) { mt.color.setHex(m.userData.elMat.cor); if (!on) mt.color.multiplyScalar(0.6); } return; }
            if (mt.emissive) { mt.emissive.setHex(on ? 0xffd66b : (m.userData.elMat.emis || 0)); mt.emissiveIntensity = on ? 0.85 * fator : (m.userData.elMat.ei || 1); }
            // material sem emissivo (MeshBasic): aceso = cor de fábrica (clara); apagado = escurecida
            if (mt.color && m.userData.elMat.cor != null) { mt.color.setHex(m.userData.elMat.cor); if (!on) mt.color.multiplyScalar(mt.emissive ? 0.55 : 0.32); }
          });
          (eng._dynamicLights || []).forEach((luz) => { if (luz.userData && luz.userData.ownerObjId === o.id) { if (luz.userData._intensidadeOriginal === undefined) luz.userData._intensidadeOriginal = luz.intensity || 1; luz.intensity = on ? luz.userData._intensidadeOriginal * fator : 0; } });
        } else if (cl === 'interruptor' && ativo && !(window.EletricaDisp && EletricaDisp.tem(o))) {   // [153ª] interruptor detalhado: a tecla anima (el-dispositivos.js), não pinta a malha
          const on = this.eDe(o).ligado !== false;
          ms.forEach((m) => { const mt = this._matProprio(m); if (mt && mt.color) mt.color.setHex(on ? 0x3fae4a : 0x8a92a3); });
        }
      });
      this._overlay3D(eng, map, st);
      this._alertasRotas3D(eng, st);
    },
    /** Grupo próprio na cena (LEDs dos quadros, contornos/alças dos cômodos). Refeito a cada aplicação, com dispose do anterior. */
    _overlay3D(eng, map, st) {
      const THREE = eng.THREE;
      if (this._ov && this._ov.parent !== eng.scene) this._ov = null;
      if (this._ov) { this._ov.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach((m) => m.dispose()); }); eng.scene.remove(this._ov); }
      const g = this._ov = new THREE.Group(); g.name = 'eletrica:overlay'; eng.scene.add(g);
      this._leds = [];
      if (st.ativo && st.res) st.M.quadros.forEach((q) => {
        const o = q._obj, pk = (eng.pickables || []).find((p) => p.type === 'object' && p.ref && p.ref.id === q.id);
        const pos = pk ? pk.pos : { x: q.pos[0], y: q.pos[1], z: q.pos[2] }, hy = pk && pk.obb ? pk.obb.half.y : 0.2;
        const temDesarme = q.geralDesarmado || st.res.desarmes.some((e) => e.quadroId === q.id) || (map.eletrica.circuitos || []).some((c) => c.quadroId === q.id && c.desarmado);
        const temAviso = st.alertas.some((a) => a.quadroId === q.id || (a.circuitoId && (map.eletrica.circuitos || []).some((c) => c.id === a.circuitoId && c.quadroId === q.id)));
        const cor = temDesarme ? 0xff2a2a : temAviso ? 0xffb300 : 0x2ee66b;
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: cor }));
        led.position.set(pos.x, pos.y + hy + 0.05, pos.z); led.userData.semPick = true; led.raycast = () => {}; if (o && o.edificioId) led.userData._cpRef = o;   /* [213ª] some com o andar do prédio (CullingPredial) */
        g.add(led); this._leds.push({ led, pisca: temDesarme, cor });
        void o;
      });
      // lâmpadas ACESAS: placa luminosa sob a luminária + halo (independe do material da peça — modelos estáticos, cor do objeto etc.)
      /* [378ª] "Faça um projeto com todas as otimizações possíveis": cada lâmpada acesa criava duas malhas com material próprio (na torre do projeto,
         160 das 544 chamadas de desenho de um andar) e procurava a peça na lista inteira de clicáveis. Agora as placas do mesmo andar são UMA malha e os
         halos outra; fora de prédio, uma por área de 24 m. */
      if (st.ativo && st.res) {
        const porId = new Map(); (eng.pickables || []).forEach((p) => { if (p.type === 'object' && p.ref && !porId.has(p.ref.id)) porId.set(p.ref.id, p); });
        const lotes = new Map();
        (map.objects || []).forEach((o) => {
          if (E_classe(o.tipo) !== 'lampada' || o.ligado === false /* [377ª] apagada pelo interruptor remoto */ || o.tipo === 'luminaria-mesa' || !st.res.alimentados.has(o.id)) return;
          if (o.tipo === 'luminaria' && window.ObjDet && ObjDet.REG.luminaria) { const md = ObjDet.REG.luminaria.modelos[ObjDet.modeloDe(o)]; if (md && !md.pendura) return; }   // [189ª] arandela, refletor, luminária de chão e abajur: sem placa luminosa embaixo
          const pk = porId.get(o.id); if (!pk || !pk.obb) return;
          const noPredio = !!(o.edificioId && o.edificio), chave = noPredio ? o.edificioId + '|' + o.edificio.andar : Math.floor(pk.pos.x / 24) + ',' + Math.floor(pk.pos.z / 24);
          let l = lotes.get(chave); if (!l) lotes.set(chave, (l = { ref: noPredio ? o : null, placas: [], halos: [] }));
          const hx = pk.obb.half.x, hz = pk.obb.half.z, y = pk.pos.y - pk.obb.half.y - 0.004, rot = pk.obb.rotY || 0;
          l.placas.push([pk.pos.x, y, pk.pos.z, hx * 0.9, hz * 0.7, rot]); l.halos.push([pk.pos.x, y - 0.002, pk.pos.z, hx * 2.25, hx * 2.25, rot]);
        });
        lotes.forEach((l) => {
          const placa = new THREE.Mesh(this._quadros(THREE, l.placas), new THREE.MeshBasicMaterial({ color: 0xfff1bf, side: THREE.DoubleSide }));
          const halo = new THREE.Mesh(this._quadros(THREE, l.halos), new THREE.MeshBasicMaterial({ color: 0xffe08a, map: this._texHalo(THREE), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
          placa.name = 'eletrica:placas'; halo.name = 'eletrica:halos';
          [placa, halo].forEach((m) => { m.raycast = () => {}; m.userData.semPick = true; if (l.ref) m.userData._cpRef = l.ref; g.add(m); });   /* [213ª] */
        });
      }
      // cômodos: contorno + alças (só em Edição/Debug)
      if (this.flags.edicao || this.flags.debug) {
        const alt = this.alturaAndar(map);
        (map.eletrica && map.eletrica.comodos || []).forEach((c) => {
          const y = (c.piso || 0) * alt + 0.03, pts = c.pontos.map((p) => new THREE.Vector3(p[0], y, p[1]));
          if (pts.length < 2) return;
          const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c.isCustomPerimeter ? 0xff9f1c : 0x3dd6ff, depthTest: false }));
          ln.renderOrder = 997; ln.raycast = () => {}; g.add(ln);
          if (this.flags.edicao) pts.forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); s.position.copy(p); s.renderOrder = 998; s.raycast = () => {}; g.add(s); });
        });
      }
      g.traverse((n) => { n.userData.skip2D = true; });
      this._garantirPisca();
      if (this.UI && this.UI.rotulos3D) this.UI.rotulos3D(eng, map);
    },
    /** [378ª] vários retângulos deitados numa geometria só: L = [[x, y, z, meia largura, meia profundidade, giro]…] */
    _quadros(THREE, L) {
      const P = new Float32Array(L.length * 12), U = new Float32Array(L.length * 8), I = [], cantos = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
      L.forEach(([x, y, z, a, b, r], n) => {
        const c = Math.cos(r), q = Math.sin(r);
        cantos.forEach(([i, j], k) => { const u = i * a, v = j * b, p = (n * 4 + k) * 3; P[p] = x + u * c - v * q; P[p + 1] = y; P[p + 2] = z - u * q - v * c; U[(n * 4 + k) * 2] = (i + 1) / 2; U[(n * 4 + k) * 2 + 1] = (j + 1) / 2; });
        const o = n * 4; I.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); return g;
    },
    /** Textura radial (compartilhada) do halo das lâmpadas acesas. */
    _texHalo(THREE) {
      if (this._halo) return this._halo;
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      this._halo = new THREE.CanvasTexture(cv); this._halo.userData = { compartilhado: true }; return this._halo;
    },
    /** Rotas acima do limite de ocupação: corpo pulsando em vermelho (emissivo). Volta ao normal quando o alerta some. */
    _alertasRotas3D(eng, st) {
      const ruins = new Set(st.ativo ? Object.keys(st.ocupacao).filter((id) => st.ocupacao[id].excede) : []);
      this._rotasAlerta = [];
      (eng._group ? eng._group.children : []).forEach((g) => {
        const r = g.userData && g.userData.pick && g.userData.pick.ref; if (!r || !g.userData.ctRotaObj) return;
        const alerta = ruins.has(r.id);
        g.traverse((m) => {
          if (!m.isMesh || !m.material || Array.isArray(m.material) || !(m.material.userData && m.material.userData.ctCorpo) || !m.material.emissive) return;
          if (alerta) { if (!m.userData.elEmis) m.userData.elEmis = m.material.emissive.getHex(); this._rotasAlerta.push(m); }
          else if (m.userData.elEmis != null) { m.material.emissive.setHex(m.userData.elEmis); delete m.userData.elEmis; }
        });
      });
      this._garantirPisca();
    },
    /** Pisca LEDs de desarme e pulsa rotas com ocupação excedida (só enquanto houver o que piscar). */
    _garantirPisca() {
      const precisa = (this._leds || []).some((l) => l.pisca) || (this._rotasAlerta || []).length;
      if (precisa && !this._tPisca) {
        let fase = 0;
        this._tPisca = setInterval(() => {
          fase = (fase + 1) % 2;
          (this._leds || []).forEach((l) => { if (l.pisca && l.led.material) l.led.material.color.setHex(fase ? 0xff2a2a : 0x3a0000); });
          (this._rotasAlerta || []).forEach((m) => { if (m.material && m.material.emissive) m.material.emissive.setHex(fase ? 0xb00000 : 0x400000); });
        }, 420);
      } else if (!precisa && this._tPisca) { clearInterval(this._tPisca); this._tPisca = null; }
    },

    /** Clique no 3D (antes do Modelo do tipo): interruptor alterna, tomada/aparelho liga/desliga, quadro abre o painel de disjuntores. */
    trataClique3D(chave, entity, ctx) {
      const map = (ctx && ctx.map) || this.mapaAtivo(); if (!map || !map.eletrica || !map.eletrica.ativo) return false;
      const cl = classeDe(chave); if (!cl) return false;
      /* [313ª] pedido verbatim: "Deve ser possível acessar as propriedades dos objetos 'interruptor', além de interagir no 3D. Consilie o
         melhor método para distribuir isto entre o 'Modo Navegação' e o 'Modo Edição' do 3D." — Modo NAVEGAÇÃO = USAR: o clique (e a tecla E)
         aciona (interruptor alterna, tomada/aparelho liga/desliga, quadro abre os disjuntores). Modo EDIÇÃO = EDITAR: o clique abre o cartão de
         opções do objeto (📐 Propriedades, 🧩 Scripts, 🗑️ Excluir…), como qualquer objeto, e o cartão ganha um botão para acionar dali mesmo. */
      if (ctx && ctx.modoEdicao) return false;
      if (cl === 'quadro') { if (this.UI) this.UI.abrirPainel(entity.id); return true; }
      if (cl === 'interruptor') { const on = this.alternarInterruptor(entity.id); if (window.Utils && Utils.toast) Utils.toast((on ? '💡 Interruptor fechado' : '🌑 Interruptor aberto') + ' — propriedades: Modo Edição', { duration: 1400 }); return true; }
      if (cl === 'tomada' || cl === 'aparelho') { const on = this.alternarAparelho(entity.id); if (window.Utils && Utils.toast) Utils.toast((on ? '🔌 Aparelho ligado: ' : '⏻ Aparelho desligado: ') + (entity.nome || entity.tipo), { duration: 1200 }); return true; }
      return false;
    },

    // ─────────────────────────── painel de propriedades (bloco ⚡ Elétrica) ───────────────────────────
    painelObjetoHtml(obj) {
      const cl = classeDe(obj.tipo); if (!cl) return '';
      const map = this.mapaAtivo(), d = map ? this.dados(map) : { circuitos: [] }, e = this.eDe(obj), st = this.estado;
      const opt = (l, sel) => l.map(([v, r, t]) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}${t ? ` title="${t}"` : ''}>${r}</option>`).join('');
      let h = `<div class="map-panel-field" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px">
        <div style="font-weight:600;margin-bottom:4px" title="Sistema elétrico lógico e funcional: o quadro alimenta os circuitos (disjuntores), que alimentam interruptores, lâmpadas, tomadas e aparelhos. Liga/desliga, sobrecarga, queda de tensão e ocupação das eletrocalhas/eletrodutos são calculados na hora.">⚡ Elétrica${d.ativo ? '' : ' <span style="font-weight:400;color:var(--text-dim)">(simulação desligada neste mapa)</span>'}</div>`;
      if (cl === 'quadro') {
        const res = st && st.res, f = res && res.fases[obj.id];
        h += `<label class="map-panel-field" title="Disjuntor GERAL do quadro (A): se a corrente de alguma fase passar dele, o quadro inteiro desarma."><span>Disjuntor geral</span><select id="el-q-geral">${opt([25, 32, 40, 50, 63, 70, 80, 100, 125].map((a) => [a, a + ' A']), e.geralA || 63)}</select></label>
          <label class="map-panel-field" title="Alimentação do quadro: monofásico (F + N + T), bifásico (2F + N + T) ou trifásico (R, S, T + N + PE)."><span>Sistema</span><select id="el-q-sist">${opt([['mono', 'Monofásico'], ['bi', 'Bifásico'], ['tri', 'Trifásico (R, S, T)']], e.sistema || 'tri')}</select></label>
          <label class="map-panel-field" title="Tensões fase-neutro / fase-fase."><span>Tensão</span><select id="el-q-tens">${opt([['127/220', '127 / 220 V'], ['220/380', '220 / 380 V'], ['220/220', '220 V (F-N) / 220 V']], (e.fn || 127) + '/' + (e.ff || 220))}</select></label>
          ${f ? `<div style="font-size:12px;color:var(--text-dim)">Fases: R ${f.R.toFixed(1)} A · S ${f.S.toFixed(1)} A · T ${f.T.toFixed(1)} A${f.desequilibrado ? ' <b style="color:#ffb300">⚠ desequilíbrio ' + f.divergencia.toFixed(0) + ' %</b>' : ''}</div>` : ''}`;
      } else {
        const circs = d.circuitos.filter((c) => !c.auto || c.id === e.circuitoId).map((c) => [c.id, c.nome + ' — ' + c.disjuntorA + ' A' + (c.auto ? ' (automático)' : '')]);
        h += `<label class="map-panel-field" title="Potência (W) da carga. Lâmpadas: a da lâmpada; tomadas: a do aparelho ligado nela; aparelhos: a do próprio aparelho."><span>Potência (W)</span><input type="number" min="0" step="10" id="el-pot" value="${+e.potencia || 0}"></label>`;
        if (cl === 'interruptor') h += `<label class="map-panel-field" title="Chave lógica: fechada (ligado) deixa a energia passar para as lâmpadas que ele comanda."><span>Fechado (ligado)</span><input type="checkbox" id="el-lig" ${e.ligado !== false ? 'checked' : ''}></label>`;
        if (cl === 'tomada') h += `<label class="map-panel-field" title="Há um aparelho LIGADO nesta tomada (a potência acima entra na carga do circuito)."><span>Aparelho ligado</span><input type="checkbox" id="el-apar" ${e.aparelhoLigado ? 'checked' : ''}></label>`;
        if (cl === 'aparelho') h += `<label class="map-panel-field" title="Aparelho ligado (consome a potência acima)."><span>Ligado</span><input type="checkbox" id="el-lig" ${e.ligado !== false ? 'checked' : ''}></label>
          <label class="map-panel-field" title="Monofásico (F-N), bifásico (F-F) ou trifásico equilibrado (I = P / (√3 · V · FP))."><span>Alimentação</span><select id="el-esq">${opt([['mono', 'Monofásico'], ['bi', 'Bifásico'], ['tri', 'Trifásico']], e.esquema || 'mono')}</select></label>`;
        h += `<label class="map-panel-field" title="Circuito (disjuntor do quadro) que alimenta este dispositivo. 'Automático' = pelo fio virtual / pelo cômodo."><span>Circuito</span><select id="el-circ"><option value="">(automático / nenhum)</option>${opt(circs, e.circuitoId || '')}</select></label>`;
        if (st && st.res) { const on = st.res.alimentados.has(obj.id); if (cl !== 'interruptor') h += `<div style="font-size:12px">${on ? '🟢 energizado' : '⚫ sem energia'}</div>`; }
      }
      h += `<button type="button" class="btn secondary sm" id="el-abrir" style="width:100%;margin-top:4px" title="Abre o painel do sistema elétrico: quadros, disjuntores (liga/desliga), cargas, quedas de tensão, equilíbrio de fases, cômodos, ocupação e diagrama unifilar.">⚡ Abrir painel elétrico</button>
        ${d.ativo ? '' : `<button type="button" class="btn primary sm" id="el-ativar" style="width:100%;margin-top:4px" title="Liga a simulação elétrica neste mapa: as lâmpadas só acendem se houver energia chegando pelo quadro e pelos interruptores.">Ativar simulação elétrica neste mapa</button>`}
      </div>`;
      return h;
    },
    ligarPainelObjeto(panel, obj, ctx, salvarCampo) {
      const q = (s) => panel.querySelector(s); if (!q('#el-abrir')) return;
      const grava = (patch, reabrir) => { const atual = ((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj; const novo = Object.assign({}, atual.eletrica || {}, patch); this.paraTodos(obj.id, (o) => { o.eletrica = Object.assign({}, novo); }); if (salvarCampo) salvarCampo({ eletrica: novo }); this.atualizar(); if (reabrir && ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual); };
      q('#el-pot')?.addEventListener('change', (ev) => grava({ potencia: Math.max(0, parseFloat(ev.target.value) || 0) }));
      q('#el-lig')?.addEventListener('change', (ev) => grava({ ligado: ev.target.checked }));
      q('#el-apar')?.addEventListener('change', (ev) => grava({ aparelhoLigado: ev.target.checked }));
      q('#el-esq')?.addEventListener('change', (ev) => grava({ esquema: ev.target.value }));
      q('#el-circ')?.addEventListener('change', (ev) => grava({ circuitoId: ev.target.value || null }));
      q('#el-q-geral')?.addEventListener('change', (ev) => grava({ geralA: +ev.target.value }));
      q('#el-q-sist')?.addEventListener('change', (ev) => grava({ sistema: ev.target.value }, true));
      q('#el-q-tens')?.addEventListener('change', (ev) => { const [fn, ff] = ev.target.value.split('/').map(Number); grava({ fn, ff }); });
      q('#el-abrir')?.addEventListener('click', () => { if (this.UI) this.UI.abrirPainel(classeDe(obj.tipo) === 'quadro' ? obj.id : null); });
      q('#el-ativar')?.addEventListener('click', () => { this.ativar(this.mapaAtivo(), true); if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(obj); });
    },
  };
  window.Eletrica = Eletrica;

  // ─────────────────────────── novos tipos de objeto (tomadas e cargas) ───────────────────────────
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const NOVOS = {
    tomada: { label: 'Tomada 2P+T 10 A (NBR 14136)', svg: svg('<rect x="5" y="5" width="14" height="14" rx="2"/><circle cx="12" cy="12" r="4.2"/><circle cx="10.4" cy="12.6" r=".7"/><circle cx="13.6" cy="12.6" r=".7"/><circle cx="12" cy="10.2" r=".7"/>'), perfil: { shape: 'box', w: 0.08, d: 0.03, h: 0.12, y0: 0.3, color: 0xf2f2ee } },
    'tomada-20a': { label: 'Tomada 2P+T 20 A (TUE)', svg: svg('<rect x="5" y="5" width="14" height="14" rx="2"/><circle cx="12" cy="12" r="4.2"/><circle cx="10.4" cy="12.6" r="1"/><circle cx="13.6" cy="12.6" r="1"/><circle cx="12" cy="10.2" r=".8"/><path d="M5 19l3-3"/>'), perfil: { shape: 'box', w: 0.08, d: 0.03, h: 0.12, y0: 0.3, color: 0xd9433b } },
    'chuveiro-eletrico': { label: 'Chuveiro elétrico 5.500 W (220 V)', svg: svg('<path d="M12 3v4M7 7h10l-1 4H8z"/><path d="M9 14v2M12 14v3M15 14v2M10.5 19v1M13.5 19v1"/>'), perfil: { shape: 'box', w: 0.16, d: 0.16, h: 0.22, y0: 2.0, color: 0xf4f4f4 } },
    'motor-trifasico': { label: 'Motor / carga trifásica (5,5 kW)', svg: svg('<rect x="4" y="7" width="12" height="10" rx="2"/><path d="M16 12h4M7 7v-2M13 7v-2M4 17l-1 2h14l-1-2"/><path d="M8 12h4" stroke-width="2"/>'), perfil: { shape: 'box', w: 0.6, d: 0.4, h: 0.45, y0: 0, color: 0x3b6ea8 } },
  };
  Object.keys(NOVOS).forEach((k) => {
    const n = NOVOS[k];
    if (window.OBJECT3D_PROFILES && !OBJECT3D_PROFILES[k]) OBJECT3D_PROFILES[k] = n.perfil;
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS && !Icons.MAP_OBJECT_EXTRAS[k]) Icons.MAP_OBJECT_EXTRAS[k] = { label: n.label, svg: n.svg };
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(k, 'eletrica');
  });

  // bloco ⚡ Elétrica no painel de propriedades de todos os tipos elétricos (embrulha o que o tipo já tinha)
  Object.keys(CLASSE).forEach((tipo) => {
    const OT = window.ObjectTypes; if (!OT) return;
    const def = OT.get(tipo) || {}, p0 = def.panelHtml, w0 = def.wirePanel;
    if (def._eletrica) return;
    def._eletrica = true;
    def.panelHtml = function (obj, ctx) { let h = ''; try { h = p0 ? (p0.call(this, obj, ctx) || '') : ''; } catch (e) { h = ''; } return h + Eletrica.painelObjetoHtml(obj); };
    def.wirePanel = function (panel, obj, ctx, salvarCampo) { try { if (w0) w0.call(this, panel, obj, ctx, salvarCampo); } catch (e) { console.warn(e); } Eletrica.ligarPainelObjeto(panel, obj, ctx, salvarCampo); };
    if (!OT.get(tipo)) OT.register(tipo, def);
  });

  // clique no 3D: o sistema elétrico decide antes do Modelo do tipo (só com a simulação ativa no mapa)
  if (window.ObjectAssets && ObjectAssets.dispatchClick3D && !ObjectAssets._eletrica) {
    const orig = ObjectAssets.dispatchClick3D.bind(ObjectAssets);
    ObjectAssets.dispatchClick3D = function (chave, entity, ctx) { try { if (Eletrica.trataClique3D(chave, entity, ctx)) return true; } catch (e) { console.warn('[Elétrica] clique:', e); } return orig(chave, entity, ctx); };
    ObjectAssets._eletrica = true;
  }

  /* [313ª] Modo Edição: o cartão de opções de um dispositivo elétrico ganha "Acionar" (o mesmo que o clique no Modo Navegação) */
  (function cartaoAcionar() {
    const V = window.View3D; if (!V || V._eletricaCartao || typeof V._showObjectCard3D !== 'function') { if (!V) setTimeout(cartaoAcionar, 500); return; }
    V._eletricaCartao = true; const c0 = V._showObjectCard3D;
    V._showObjectCard3D = function (obj) {
      const r = c0.apply(this, arguments);
      try {
        const cl = obj && classeDe(obj.tipo), map = this._map; if (!cl || cl === 'lampada' || !map || !map.eletrica || !map.eletrica.ativo) return r;
        const card = this._container && this._container.querySelector('.flashcard3d-overlay'); if (!card || card.querySelector('#v3d-el-acionar')) return r;
        const rot = cl === 'interruptor' ? (Eletrica.eDe(obj).ligado !== false ? '🌑 Desligar o interruptor' : '💡 Ligar o interruptor') : cl === 'quadro' ? '⚡ Abrir os disjuntores' : (Eletrica.eDe(obj).ligado ? '⏻ Desligar' : '🔌 Ligar');
        const b = document.createElement('button'); b.className = 'btn block sm'; b.id = 'v3d-el-acionar'; b.style.marginTop = '6px'; b.textContent = rot; b.title = 'O mesmo que clicar no objeto no Modo Navegação';
        b.onclick = () => { try { card.remove(); } catch (e) { /* ignora */ } Eletrica.trataClique3D(obj.tipo, obj, { map, modoEdicao: false }); };
        const fechar = card.querySelector('#v3d-fc-close'); if (fechar) card.insertBefore(b, fechar); else card.appendChild(b);
      } catch (e) { console.warn('[Elétrica] cartão:', e); }
      return r;
    };
  })();

  // a cena 3D foi (re)montada → reaplica lâmpadas/LEDs/alertas (as malhas novas nascem com o material de fábrica)
  /* [378ª] as peças montadas depois (andar em que a pessoa chega, objetos carregados por distância) não passavam por aqui: a luminária ficava sem a placa
     acesa embaixo e o interruptor sem a cor do estado, até a próxima mudança na elétrica. Quem monta em segundo plano chama esta função no fim. */
  Eletrica.agendar3D = () => { clearTimeout(Eletrica._t3d); Eletrica._t3d = setTimeout(() => { try { if (Eletrica.estado) Eletrica.aplicar3D(); } catch (e) { /* ignora */ } }, 60); };
  if (window.Engine3D && Engine3D.prototype && !Engine3D.prototype._eletricaHook) {
    ['setScene', 'rebuildObjectIncremental', 'addObjectIncremental'].forEach((nome) => {
      const f = Engine3D.prototype[nome]; if (typeof f !== 'function') return;
      Engine3D.prototype[nome] = function (...args) {
        const r = f.apply(this, args);
        const agendar = Eletrica.agendar3D;
        if (r && typeof r.then === 'function') r.then(agendar, agendar); else agendar();
        return r;
      };
    });
    Engine3D.prototype._eletricaHook = true;
  }
  // recálculo automático no 3D (sem o 2D aberto não há desenho que chame talvezAtualizar)
  setInterval(() => { try { if (window.View3D && View3D._engine && View3D._map && View3D._map.eletrica) Eletrica.talvezAtualizar(); } catch (_) { /* ignora */ } }, 700);
})();
