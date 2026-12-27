/* =====================================================================================================================
 * js/objetos/od-operadora.js — [230ª rodada, 12/10/2026] OPERADORA E CONSTRUTORA FERROVIÁRIA (tipo 'empresa-ferroviaria',
 * hub RAILWAY_CONSTRUCTION_COMPANY do UrbanDepartmentHubSystem; window.ODOperadora).
 *
 * Pedido: "Uma empresa deve ser responsável por operar as linhas férreas e o metrô; um painel deve ser montado com toda a malha
 * ferroviária/metroviária." + prompt-IA (construção progressiva a partir de um projeto ASCII).
 *   • OPERAÇÃO: com a operadora no mapa, ela comanda todas as ferrovias (trens metropolitanos, VLT e metrô). "Atividades habilitadas"
 *     desligado → os trens param na próxima estação e ficam lá (portas abertas). Cada linha pode ser parada/liberada no painel da malha.
 *     Sem operadora no mapa, as linhas continuam rodando sozinhas como antes.
 *   • PAINEL DA MALHA (🗺️): janela com o mapa esquemático de TODAS as linhas (traçado real, trechos em viaduto/túnel, estações com nome),
 *     os trens andando ao vivo (posição, velocidade e fase) e a lista de linhas com ⏸️/▶️ por linha e para a malha toda.
 *   • CONSTRUÇÃO: "📐 Projeto de malha (ASCII)" — desenho em caracteres (=, -, |, /, \, +, # = trilho; E = estação; cada caractere = uma
 *     célula de N metros). Iniciar a obra cria a ferrovia (traçado livre, suavizado nas esquinas) e as estações EM OBRA e monta uma FILA DE
 *     TAREFAS CRONOMETRADAS: assentar trilho (trechos de 20 m, 5 s), erguer cada estação (plataforma → pilares → paredes, 4 etapas) e
 *     passar a catenária (vãos de 50 m). A equipe sai da base (caminhão de obra + guindaste + operários humanoides), vai até a frente de obra
 *     e trabalha; ao fim de cada tarefa o trecho é "assado" (bakeFloorGeometry: a malha da via é refeita e mesclada por material, com
 *     poucas chamadas de desenho). Concluída a obra, os trens entram em operação. A fila fica gravada no objeto (continua ao reabrir).
 * [247ª] PLANTA DE PLANEJAMENTO: a operadora também pega as ferrovias de traçado livre desenhadas pelo cabeçalho do 2D como "📐 Planta de
 *   planejamento" (obj.obra.plano, js/tracado-cabecalho.js) e monta a fila: túneis (tuneladora, 8 m por avanço — js/objetos/od-tuneladora.js),
 *   trilho (20 m) e catenária (50 m). Máquinas de verdade (js/objetos/od-construtora-viaria.js › Maquinas): AUTO DE LINHA (assenta
 *   dormentes e trilhos, na ponta da via pronta), VEÍCULO DE CATENÁRIA (plataforma elevatória e bobina) e a TUNELADORA nos túneis.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.UrbanDepartmentHubSystem) return;
  const OD = window.ObjDet, UD = window.UrbanDepartmentHubSystem, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const agora = () => performance.now() / 1000;
  const NOME = 'VILATRILHOS — OPERAÇÃO E OBRAS';

  /* ─────────────────────────── estado das linhas (lido pela ferrovia a cada quadro) ─────────────────────────── */
  function operadoras(m) { m = m || mapa(); return (m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'empresa-ferroviaria') : (m.objects || [])) : []).filter((o) => o.tipo === 'empresa-ferroviaria'); }
  function estadoLinha(R) {
    if (R && R.emObra) return 'obra';
    const ops = operadoras(); if (!ops.length) return 'normal';
    const ativas = ops.filter((o) => UD.ativo(o)); if (!ativas.length) return 'parada';
    const id = R && R.obj && R.obj.id; if (ativas.some((o) => o.operadora && o.operadora.linhas && o.operadora.linhas[id] && o.operadora.linhas[id].parada)) return 'parada';
    return 'normal';
  }
  function definirLinha(opObj, ferroviaId, parada) {
    const IT = window.InfraTipos, patch = (o) => { const op = Object.assign({}, o.operadora || {}); op.linhas = Object.assign({}, op.linhas || {}); op.linhas[ferroviaId] = { parada: !!parada }; o.operadora = op; };
    if (IT && IT.paraTodos) IT.paraTodos(opObj.id, patch); else patch(opObj);
    try { IT && IT.salvar && IT.salvar(mapa()); } catch (e) { /* ignora */ }
  }

  /* ─────────────────────────── projeto ASCII → traçado ─────────────────────────── */
  const TRILHO = /[=\-|\/\\+#*E e]/;
  /** Lê o desenho ASCII: { pts: [[x, z]], estacoes: [índice do ponto mais próximo], fechado, L } (x/z em metros, centrado). */
  function parseMalha(texto, celula) {
    celula = Math.max(2, +celula || 10);
    const linhas = String(texto || '').replace(/\r/g, '').split('\n'), cel = [];
    linhas.forEach((ln, r) => { for (let c = 0; c < ln.length; c++) { const ch = ln[c]; if (ch !== ' ' && TRILHO.test(ch)) cel.push({ c, r, ch, est: ch === 'E' || ch === 'e' }); } });
    if (cel.length < 2) return null;
    const chave = (c, r) => c + ',' + r, mp = new Map(cel.map((x) => [chave(x.c, x.r), x]));
    const viz = (x) => { const out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const y = mp.get(chave(x.c + dc, x.r + dr)); if (y) out.push(y); } return out; };
    /* prefere vizinhos ortogonais quando houver (evita atalhos na diagonal das esquinas) */
    const vizF = (x) => { const v = viz(x), ort = v.filter((y) => y.c === x.c || y.r === x.r); return ort.length ? ort.concat(v.filter((y) => ort.indexOf(y) < 0 && !ort.some((o) => Math.abs(o.c - y.c) + Math.abs(o.r - y.r) === 1))) : v; };
    let ini = cel.find((x) => vizF(x).length === 1) || cel[0]; const fechado = !cel.some((x) => vizF(x).length === 1);
    const cam = [ini], vis = new Set([chave(ini.c, ini.r)]); let dir = null;
    for (;;) {
      const atual = cam[cam.length - 1], cand = vizF(atual).filter((y) => !vis.has(chave(y.c, y.r))); if (!cand.length) break;
      cand.sort((a, b) => { const da = dir ? Math.abs((a.c - atual.c) - dir[0]) + Math.abs((a.r - atual.r) - dir[1]) : 0, db = dir ? Math.abs((b.c - atual.c) - dir[0]) + Math.abs((b.r - atual.r) - dir[1]) : 0; return da - db; });
      const nx = cand[0]; dir = [nx.c - atual.c, nx.r - atual.r]; cam.push(nx); vis.add(chave(nx.c, nx.r));
    }
    if (cam.length < 2) return null;
    /* mantém só as quinas (mudança de direção) e as pontas */
    const pts = [], estIdx = [];
    cam.forEach((x, i) => {
      const a = cam[i - 1], b = cam[i + 1], quina = !a || !b || (x.c - a.c) !== (b.c - x.c) || (x.r - a.r) !== (b.r - x.r);
      if (quina) pts.push({ c: x.c, r: x.r });
      if (x.est) estIdx.push({ c: x.c, r: x.r });
    });
    const xs = pts.map((p) => p.c), zs = pts.map((p) => p.r), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const P = pts.map((p) => [(p.c - cx) * celula, (p.r - cz) * celula, 0]);
    const E = []; const vistas = new Set(); estIdx.forEach((e) => { const k = Math.round(e.c / 3) + ',' + Math.round(e.r / 3); if (vistas.has(k)) return; vistas.add(k); E.push({ x: (e.c - cx) * celula, z: (e.r - cz) * celula }); });   /* EEE seguidos = 1 estação */
    return { pts: P, estacoes: E, fechado: fechado && cam.length > 4, celula };
  }

  /* ─────────────────────────── equipe de obra (malhas) ─────────────────────────── */
  function malhaCaminhao(T) {
    const g = new T.Group(), M = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2 });
    const add = (w, h, d, x, y, z, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(2.2, 1.9, 2.3, 2.6, 1.55, 0, 0xf97316); add(0.06, 0.8, 1.9, 3.72, 1.95, 0, 0x1e293b);   /* cabine */
    add(5.2, 0.5, 2.4, -0.6, 1.0, 0, 0x374151); add(4.6, 0.9, 2.3, -0.9, 1.7, 0, 0xfacc15);   /* chassi e caçamba com trilhos */
    for (let i = 0; i < 5; i++) add(4.4, 0.08, 0.12, -0.9, 2.18 + i * 0.09, -0.8 + i * 0.4, 0x9aa0a6);
    [-1.9, 0.4, 2.6].forEach((x) => [-1, 1].forEach((s) => { const r = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.35, 14), M(0x111111)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.5, s * 1.1); g.add(r); }));
    const giro = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.25, 8), new T.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5 })); giro.position.set(2.6, 2.65, 0); g.add(giro);
    return g;
  }
  function malhaGuindaste(T) {
    const g = new T.Group(), M = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3 });
    const add = (w, h, d, x, y, z, c, pai) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; (pai || g).add(m); return m; };
    add(4.2, 0.9, 2.6, 0, 0.75, 0, 0x374151); [-1.4, 1.4].forEach((x) => [-1, 1].forEach((s) => { const r = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.4, 12), M(0x111111)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.45, s * 1.2); g.add(r); }));
    const torre = new T.Group(); torre.position.set(0, 1.2, 0); g.add(torre); add(1.6, 1.4, 1.8, 0, 0.7, 0, 0xfacc15, torre);
    const lanca = new T.Group(); lanca.position.set(0.5, 1.3, 0); torre.add(lanca); const lm = add(9, 0.45, 0.45, 4.5, 0, 0, 0xfacc15, lanca); void lm; lanca.rotation.z = 0.55;
    const cabo = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 4, 4), M(0x111111)); cabo.position.set(9, -2, 0); lanca.add(cabo);
    const carga = add(0.25, 0.25, 2.8, 9, -4.1, 0, 0x9aa0a6, lanca); void carga;
    g.userData = { torre, lanca, cabo }; return g;
  }

  /* ─────────────────────────── hub da operadora ─────────────────────────── */
  class RailwayCompany extends UD.DepartmentHub {
    constructor(obj, eng) {
      super(obj, 'RAILWAY_CONSTRUCTION_COMPANY', eng);
      const T = eng.THREE, n = cl(Math.round(+UD.cfg(obj).robos || 4), 1, 8), base = this.mundo(0, (+obj.profundidade || 30) / 2 + 6);
      this.base = base; this.equipe = { x: base.x, z: base.z, ang: 0 }; this.trab = 0; this.tTarefa = 0;
      this.caminhao = malhaCaminhao(T); this.guindaste = malhaGuindaste(T); eng.scene.add(this.caminhao); eng.scene.add(this.guindaste);
      if (window.Humanoide) for (let i = 0; i < n; i++) { const H = Humanoide.criar(T, { papel: 'operario' }); eng.scene.add(H.g); this.robotFleet.push({ id: 'O-' + String(i + 1).padStart(2, '0'), H, g: H.g, x: base.x, z: base.z, ang: 0, dispose: () => H.dispose() }); }
      this.posicionarEquipe(0, true);
      /* [247ª] máquinas ferroviárias (auto de linha e veículo de catenária) e tuneladora sob demanda */
      this.maqF = {}; this.tbm = null; this._tPlano = 0; this.t = 0;
      if (window.Maquinas) [['linha', 'autoLinha', 14], ['cat', 'catenaria', 30]].forEach(([k, nome, off]) => { const M = Maquinas.criar(eng, nome); if (M) { const p = this.mundo(-off, (+obj.profundidade || 30) / 2 + 14); this.maqF[k] = { M, x: p.x, z: p.z, y: 0, ang: this.geo.a, casa: p }; } });
      if (!(obj.departamento && obj.departamento.estado && obj.departamento.estado.em)) this.log('🏢 Operadora ferroviária em operação');
    }
    get obra() { return (this.obj.operadora && this.obj.operadora.obra) || null; }
    ferroviaDaObra() { const o = this.obra, m = mapa(); return o && m ? (m.objects || []).find((x) => x.id === o.ferroviaId) || null : null; }
    /** posição (mundo) da frente de obra */
    frente() {
      const f = this.ferroviaDaObra(), ob = this.obra; if (!f || !ob || !window.Tracado) return null;
      const t = (ob.fila || [])[ob.i || 0]; if (!t) return null;
      const A = Tracado.amostrar(f, 2);
      let s = 0;
      if (t.tipo === 'trilho') s = cl(t.ate - 10, 0, A.L);
      else if (t.tipo === 'catenaria') s = cl(t.ate - 25, 0, A.L);
      else if (t.tipo === 'tunel') s = cl(t.de != null ? t.de : t.ate - 8, 0, A.L);   /* [247ª] equipe atrás da tuneladora */
      else if (t.tipo === 'estacao') { const e = (mapa().objects || []).find((x) => x.id === t.id); if (e) { const r = Tracado.maisProximoMundo(f, e.x, e.y); s = r ? r.s : 0; } }
      const p = Tracado.noS(A, s), w = Tracado.paraMundo(f, p.x, p.z), a = f.angulo || 0;
      return { x: w.x, z: w.z, y: p.y + (+f.elevacao || 0), tx: p.tx * Math.cos(a) - p.tz * Math.sin(a), tz: p.tx * Math.sin(a) + p.tz * Math.cos(a), tarefa: t };
    }
    posicionarEquipe(dt, ja) {
      const E = this.equipe, T = this.eng.THREE; void T;
      const lado = (k, off) => ({ x: E.x + Math.cos(E.ang) * k - Math.sin(E.ang) * off, z: E.z + Math.sin(E.ang) * k + Math.cos(E.ang) * off });
      this.caminhao.position.set(E.x, E.y || 0, E.z); this.caminhao.rotation.y = -E.ang;
      const gq = lado(-12, 0); this.guindaste.position.set(gq.x, E.y || 0, gq.z); this.guindaste.rotation.y = -E.ang;
      this.robotFleet.forEach((r, i) => { const alvo = lado(-4 - i * 2.2, (i % 2 ? 1 : -1) * 2.6); if (ja) { r.x = alvo.x; r.z = alvo.z; } else { const dx = alvo.x - r.x, dz = alvo.z - r.z, d = Math.hypot(dx, dz), v = Math.min(d, 3.2 * dt); if (d > 0.05) { r.x += dx / d * v; r.z += dz / d * v; r.ang = Math.atan2(dz, dx); r.andando = d > 0.4; } else r.andando = false; } r.g.position.set(r.x, E.y || 0, r.z); r.g.rotation.y = -(r.andando ? r.ang : E.ang + (i % 2 ? -1 : 1) * Math.PI / 2); });
    }
    atualizar(dt, cp) {
      this.t += dt; if (this.ativo && (!this.obra || this.obra.concluida)) { this._tPlano -= dt; if (this._tPlano <= 0) { this._tPlano = 2; this.pegarPlano(); } }   /* [247ª] */
      const longe = !cp || Math.hypot(this.equipe.x - cp.x, this.equipe.z - cp.z) > 400, ativo = this.ativo, ob = this.obra;
      let alvo = this.base, trabalhando = false;
      const fr = ativo && ob && !ob.concluida ? this.frente() : null;
      if (fr) alvo = { x: fr.x - fr.tx * 6, z: fr.z - fr.tz * 6, y: fr.y };
      const E = this.equipe, dx = alvo.x - E.x, dz = alvo.z - E.z, d = Math.hypot(dx, dz);
      if (d > 1.5) { const v = Math.min(d, (d > 30 ? 10 : 5) * dt); E.x += dx / d * v; E.z += dz / d * v; const aA = Math.atan2(dz, dx), da = ((aA - E.ang + Math.PI * 3) % TAU) - Math.PI; E.ang += da * Math.min(1, dt * 3); E.y = (E.y || 0) + (((alvo.y || 0) > 0.5 ? alvo.y : 0) - (E.y || 0)) * Math.min(1, dt * 2); }
      else if (fr) { trabalhando = true; const aT = Math.atan2(fr.tz, fr.tx), da = ((aT - E.ang + Math.PI * 3) % TAU) - Math.PI; E.ang += da * Math.min(1, dt * 2); }
      if (trabalhando) { this.tTarefa += dt; if (this.tTarefa >= this.duracao(fr.tarefa)) { this.tTarefa = 0; this.concluirTarefa(fr.tarefa); } }
      else this.tTarefa = 0;
      if (!longe) {
        this.posicionarEquipe(dt);
        const gu = this.guindaste.userData, t = agora(); gu.torre.rotation.y = trabalhando ? Math.sin(t * 0.6) * 0.8 : 0; gu.lanca.rotation.z = 0.55 + (trabalhando ? Math.sin(t * 0.9) * 0.12 : 0);
        this.robotFleet.forEach((r) => { r.H.tocar(r.andando ? 'andar' : trabalhando ? 'trabalhar' : 'parado'); r.H.mixer.update(dt); r.g.visible = true; });
        this.caminhao.visible = this.guindaste.visible = true;
      } else { this.robotFleet.forEach((r) => { r.g.visible = false; }); this.caminhao.visible = this.guindaste.visible = false; }
      try { this.posicionarMaquinas(dt, fr, trabalhando, longe); } catch (e) { if (!this._avM) { this._avM = true; console.warn('[Operadora] máquinas', e); } }
      this.salvar();
    }
    duracao(t) { return t.tipo === 'trilho' ? 5 : t.tipo === 'estacao' ? 4 : t.tipo === 'tunel' ? 6 : 3; }
    /** [247ª] Pega a ferrovia (traçado livre) em planta de planejamento mais próxima e monta a fila: túneis → trilho (20 m) → catenária (50 m). */
    pegarPlano() {
      const m = mapa(); if (!m || !window.Tracado) return null; const g0 = this.geo;
      const cands = (m.objects || []).filter((o) => o.tipo === 'ferrovia' && OD.modeloDe(o) === 'livre' && o.obra && o.obra.plano && !o.obra.concluida && (!o.obra.empresa || o.obra.empresa === this.obj.id || !(m.objects || []).some((q) => q.id === o.obra.empresa)));
      if (!cands.length) return null;
      cands.sort((a, b) => Math.hypot(a.x - g0.x, a.y - g0.y) - Math.hypot(b.x - g0.x, b.y - g0.y));
      const f = cands[0], fila = filaFerrovia(f), IT = window.InfraTipos, tipo = (f.trem && f.trem.tipo) || 'metro', TT = window.ODFerrovia && ODFerrovia.TIPOS_TREM && ODFerrovia.TIPOS_TREM[tipo];
      const pf = (o) => { o.obra = Object.assign({}, o.obra || {}, { empresa: this.obj.id }, TT && !TT.cat ? { catenaria: Tracado.amostrar(f, 2).L } : {}); };
      if (IT && IT.paraTodos) IT.paraTodos(f.id, pf); else pf(f);
      const ob = { ferroviaId: f.id, fila, i: 0, concluida: false, plano: true, inicio: Date.now() }, po = (o) => { o.operadora = Object.assign({}, o.operadora || {}, { obra: ob }); };
      let feito = false; if (IT && IT.paraTodos) IT.paraTodos(this.obj.id, (o) => { po(o); if (o === this.obj) feito = true; }); if (!feito) po(this.obj);
      const A = Tracado.amostrar(f, 2); this.log('📐 Nova obra (planta): ' + (f.nome || 'ferrovia') + ' — ' + A.L.toFixed(0) + ' m, ' + fila.length + ' tarefas' + ((A.tuneis || []).length ? ', ' + A.tuneis.length + ' túnel(is) com tuneladora' : ''));
      toast('🚧 Operadora ferroviária: obra iniciada em "' + (f.nome || 'ferrovia') + '"'); this.tTarefa = 0;
      return f;
    }
    /** [247ª] Auto de linha na ponta da via assentada, veículo de catenária na frente da catenária e tuneladora na frente do túnel. */
    posicionarMaquinas(dt, fr, trabalhando, longe) {
      const f = this.ferroviaDaObra(), ob = this.obra, ativa = !!(f && ob && !ob.concluida && window.Tracado && OD.modeloDe(f) === 'livre');
      const A = ativa ? (this._am && this._am.f === f && this._am.t === this.t ? this._am.A : (this._am = { f, t: this.t, A: Tracado.amostrar(f, 1) }).A) : null, t = fr && fr.tarefa, a0 = f ? f.angulo || 0 : 0;
      const ponto = (s) => { const p = Tracado.noS(A, cl(s, 0, A.L)), w = Tracado.paraMundo(f, p.x, p.z); return { x: w.x, z: w.z, y: p.y + (+f.elevacao || 0), ang: Math.atan2(p.tx * Math.sin(a0) + p.tz * Math.cos(a0), p.tx * Math.cos(a0) - p.tz * Math.sin(a0)) }; };
      const fo = f && f.obra || {}, frac = t ? cl(this.tTarefa / this.duracao(t), 0, 1) : 0;
      const alvoDe = { linha: ativa ? ponto(Math.max(9.5, (+fo.progresso || 0) - 9.5 + (t && t.tipo === 'trilho' && trabalhando ? frac * 4 : 0))) : null, cat: ativa ? ponto(Math.max(7.5, Math.min(+fo.catenaria || 0, +fo.progresso || 0) - 7.5 + (t && t.tipo === 'catenaria' && trabalhando ? frac * 10 : 0))) : null };
      Object.keys(this.maqF || {}).forEach((k) => {
        const m = this.maqF[k], al = alvoDe[k] ? Object.assign({}, alvoDe[k], { y: alvoDe[k].y + TOPO_TRILHO }) : { x: m.casa.x, z: m.casa.z, y: 0, ang: this.geo.a };
        const dx = al.x - m.x, dz = al.z - m.z, d = Math.hypot(dx, dz);
        if (d > 3) { const v = Math.min(d, 10 * dt); m.x += dx / d * v; m.z += dz / d * v; m.ang += (((Math.atan2(dz, dx) - m.ang + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 3); m.y += (al.y - m.y) * Math.min(1, dt * 2); }
        else { m.x = al.x; m.z = al.z; m.y = al.y; m.ang += (((al.ang - m.ang + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 4); }
        m.M.g.visible = !longe; if (!longe) { m.M.g.position.set(m.x, m.y, m.z); m.M.g.rotation.y = -m.ang; if (window.Maquinas) Maquinas.animar(m.M, this.t, trabalhando && t && ((k === 'linha' && t.tipo === 'trilho') || (k === 'cat' && t.tipo === 'catenaria')), dt, 0); }
      });
      /* tuneladora */
      if (ativa && t && t.tipo === 'tunel') {
        const R = Tracado.raioTunel(2.6, 2.6);
        if (!this.tbm && window.Tuneladora) { this.tbm = Tuneladora.criar(this.eng, { D: 2 * R + 0.3, cc: 2.6, Lg: 30 }); if (this.tbm) this.log('🐛 Tuneladora montada na boca do túnel'); }
        if (this.tbm) { const s = (t.de || 0) + (t.ate - (t.de || 0)) * (trabalhando ? frac : 0) + this.tbm.info.Ls * 0.95, p = ponto(s);   /* cabeça um escudo à frente do último anel */ this.tbm.colocar(p.x, p.y, p.z, p.ang); if (trabalhando) this.tbm.girar(dt, 0.7); this.tbm.g.visible = !longe; }
      } else if (this.tbm) { const restam = ob && !ob.concluida && (ob.fila || []).slice(ob.i || 0).some((x) => x.tipo === 'tunel'); if (!restam) { this.tbm.dispose(); this.tbm = null; this.log('🐛 Tuneladora desmontada (túnel concluído)'); } else this.tbm.g.visible = false; }
    }
    /** [247ª] Pula a tarefa atual (testes) e roda a lógica por `seg` segundos sem desenhar. */
    concluirTarefaAtual() { if (!this.obra || this.obra.concluida) this.pegarPlano(); const ob = this.obra, t = ob && !ob.concluida ? (ob.fila || [])[ob.i || 0] : null; if (t) { this.concluirTarefa(t); this.tTarefa = 0; } return t; }
    simular(seg, dt) { dt = dt || 0.1; const n = Math.ceil(seg / dt); for (let i = 0; i < n; i++) this.atualizar(dt, null); }
    concluirTarefa(t) {
      const ob = Object.assign({}, this.obra), f = this.ferroviaDaObra(); if (!f) return;
      const m = mapa(), IT = window.InfraTipos;
      if (t.tipo === 'trilho') { IT.paraTodos(f.id, (o) => { o.obra = Object.assign({}, o.obra || {}, { progresso: t.ate }); }); this.bakeFloorGeometry(f.id); }
      else if (t.tipo === 'catenaria') { IT.paraTodos(f.id, (o) => { o.obra = Object.assign({}, o.obra || {}, { catenaria: t.ate }); }); this.bakeFloorGeometry(f.id); }
      else if (t.tipo === 'estacao') { IT.paraTodos(t.id, (o) => { o.obra = Object.assign({}, o.obra || {}, { fracao: t.fracao, concluida: t.fracao >= 1 }); }); this.bakeFloorGeometry(t.id); }
      else if (t.tipo === 'tunel') { IT.paraTodos(f.id, (o) => { o.obra = Object.assign({}, o.obra || {}, { tunel: Math.max(+(o.obra && o.obra.tunel) || 0, t.ate) }); }); this.bakeFloorGeometry(f.id); }   /* [247ª] anéis da tuneladora */
      ob.i = (ob.i || 0) + 1;
      const pct = Math.round(ob.i / Math.max(1, ob.fila.length) * 100);
      if (ob.i >= ob.fila.length) {
        ob.concluida = true; IT.paraTodos(f.id, (o) => { o.obra = Object.assign({}, o.obra || {}, { concluida: true }); }); this.bakeFloorGeometry(f.id);
        this.log('✅ Obra concluída: ' + (f.nome || 'nova linha') + ' — trens em operação'); toast('🚆 Obra concluída — a nova linha entrou em operação');
      } else if (pct % 10 === 0 && pct !== this._ultPct) { this._ultPct = pct; this.log('🏗️ Obra ' + pct + ' % (' + ({ trilho: 'assentando trilhos', estacao: 'erguendo estação', catenaria: 'passando a catenária', tunel: 'tuneladora escavando' }[t.tipo]) + ')'); }
      IT.paraTodos(this.obj.id, (o) => { o.operadora = Object.assign({}, o.operadora || {}, { obra: ob }); });
      try { IT.salvar(m, { simulacao: true }); } catch (e) { /* ignora */ }
    }
    /** "Assa" o trecho: refaz a malha do objeto (as peças da via são mescladas por material — poucas chamadas de desenho). */
    bakeFloorGeometry(id) { try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(id); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; }
    descartar() { super.descartar(); [this.caminhao, this.guindaste].forEach((g) => { if (g && g.parent) g.parent.remove(g); g && g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }); Object.values(this.maqF || {}).forEach((m) => m.M.dispose()); this.maqF = {}; if (this.tbm) { this.tbm.dispose(); this.tbm = null; } }
    estadoParaGravar() { return { equipe: { x: +this.equipe.x.toFixed(1), z: +this.equipe.z.toFixed(1) } }; }
    resumoHtml() {
      const vias = ((mapa() || {}).objects || []).filter((o) => o.tipo === 'ferrovia'), ob = this.obra;
      return 'Linhas operadas: ' + vias.length + (ob && !ob.concluida ? '<br>🏗️ Obra: ' + Math.round((ob.i || 0) / Math.max(1, (ob.fila || []).length) * 100) + ' % — tarefa ' + ((ob.i || 0) + 1) + ' de ' + (ob.fila || []).length : '') + '<br>Equipe: ' + this.robotFleet.length + ' operário(s), caminhão de obra, guindaste' + (Object.keys(this.maqF || {}).length ? ', auto de linha e veículo de catenária' : '') + (this.tbm ? ', tuneladora' : '');
    }
  }

  const TOPO_TRILHO = 0.6;
  /** [247ª] Fila de uma ferrovia em planta de planejamento: túneis (8 m por avanço, antes do trilho que os alcança), trilho de 20 m e catenária. */
  function filaFerrovia(f) {
    const A = Tracado.amostrar(f, 2), L = A.L, fila = [], tun = A.tuneis || [], feitos = new Set(), tipo = (f.trem && f.trem.tipo) || 'metro', TT = window.ODFerrovia && ODFerrovia.TIPOS_TREM && ODFerrovia.TIPOS_TREM[tipo];
    for (let s = 20; s < L + 19.99; s += 20) {
      const ate = +Math.min(L, s).toFixed(2);
      tun.forEach((tu, j) => { if (feitos.has(j) || tu.s0 >= ate) return; feitos.add(j); let de = tu.s0; for (let q = tu.s0 + 8; q < tu.s1 + 7.99; q += 8) { const a = +Math.min(tu.s1, q).toFixed(2); fila.push({ tipo: 'tunel', de: +de.toFixed(2), ate: a }); de = a; } });
      fila.push({ tipo: 'trilho', ate });
    }
    if (!TT || TT.cat) for (let s = 50; s < L + 49.99; s += 50) fila.push({ tipo: 'catenaria', ate: +Math.min(L, s).toFixed(2) });
    return fila;
  }
  /** Cria a ferrovia e as estações do projeto e a fila de tarefas da obra. */
  function iniciarObra(opObj, texto, celula, tipoTrem) {
    const P = parseMalha(texto, celula); if (!P) { toast('Projeto vazio ou sem trilhos (use =, -, |, /, \\, +, # e E para estação).'); return false; }
    const m = mapa(), M = window.Mapping, IT = window.InfraTipos; if (!m || !M) return false;
    const xs = P.pts.map((p) => p[0]), W = Math.max(...xs) - Math.min(...xs), cx = opObj.x + (+opObj.largura || 40) / 2 + 25 + W / 2, cz = opObj.y;
    const f = M.addObject(m, cx, cz, 'ferrovia', { _naoEmpilhar: true });
    Object.assign(f, { modelo: 'livre', nome: 'Linha ' + (((m.objects || []).filter((o) => o.tipo === 'ferrovia').length)), trem: { tipo: tipoTrem || 'metro' }, tracado: { pts: P.pts, fechado: P.fechado, auto: true, pilares: true }, obra: { progresso: 0, catenaria: 0, concluida: false, empresa: opObj.id } });
    const rc = window.Tracado ? Tracado.recentrar(f, P.pts) : null; if (rc) { Object.assign(f, { x: rc.x, y: rc.y, largura: rc.largura, profundidade: rc.profundidade }); f.tracado.pts = rc.pts; }
    /* estações ao lado da via (plataforma lateral a 4,6 m do eixo), na direção da tangente */
    const ests = [];
    /* [230ª] plataforma do tamanho do trem (+10 m), inteira dentro da via: perto das pontas o centro recua para dentro */
    const TT = window.ODFerrovia && ODFerrovia.TIPOS_TREM && ODFerrovia.TIPOS_TREM[tipoTrem || 'metro'], Ltr = TT ? TT.vagoes * (TT.Lc + 0.8) : 60;
    const A0 = Tracado.amostrar(f, 2), Lest = cl(Math.round(Ltr + 10), 40, Math.max(40, Math.min(130, A0.L / Math.max(1, P.estacoes.length) - 6)));
    if (TT) f.trem = Object.assign({}, f.trem, { vagoes: cl(Math.floor((Lest - 8) / (TT.Lc + 0.8)), 1, TT.vagoes) });   /* composição que cabe na plataforma */
    P.estacoes.forEach((e, i) => {
      const w = { x: cx + e.x, z: cz + e.z }, r0 = Tracado.maisProximoMundo(f, w.x, w.z); if (!r0) return;
      const sC = A0.fechado ? r0.s : cl(r0.s, Lest / 2 + 1, Math.max(Lest / 2 + 1, A0.L - Lest / 2 - 1)), q = Tracado.noS(A0, sC);
      const a = f.angulo || 0, tx = q.tx * Math.cos(a) - q.tz * Math.sin(a), tz = q.tx * Math.sin(a) + q.tz * Math.cos(a), p = Tracado.paraMundo(f, q.x, q.z);
      const st = M.addObject(m, p.x - tz * 4.6, p.z + tx * 4.6, 'estacao-ferroviaria', { _naoEmpilhar: true });
      Object.assign(st, { largura: Lest, angulo: Math.atan2(tz, tx), elevacao: Math.max(0, q.y), obra: { fracao: 0, concluida: false }, nome: 'Estação ' + (i + 1) });
      ests.push({ st, s: sC });
    });
    /* fila de tarefas cronometradas */
    const A = Tracado.amostrar(f, 2), fila = [], cat = { metro: false, regional: true, vlt: true, inox_metropolitano: true }[tipoTrem || 'metro'];
    let iEst = 0; ests.sort((a, b) => a.s - b.s);
    for (let s = 20; s < A.L + 19.99; s += 20) { const ate = Math.min(A.L, s); fila.push({ tipo: 'trilho', ate }); while (iEst < ests.length && ests[iEst].s <= ate) { [0.25, 0.5, 0.75, 1].forEach((fr) => fila.push({ tipo: 'estacao', id: ests[iEst].st.id, fracao: fr })); iEst++; } }
    if (cat) for (let s = 50; s < A.L + 49.99; s += 50) fila.push({ tipo: 'catenaria', ate: Math.min(A.L, s) });
    if (!cat) IT.paraTodos(f.id, (o) => { o.obra.catenaria = A.L; });
    opObj.operadora = Object.assign({}, opObj.operadora || {}, { obra: { ferroviaId: f.id, fila, i: 0, concluida: false, inicio: Date.now() } });
    /* replica nas outras cópias do mapa (2D/3D) */
    (IT.mapas ? IT.mapas() : []).forEach((mm) => { if (mm === m) return; [f].concat(ests.map((x) => x.st)).forEach((o) => { if (!(mm.objects || []).some((x) => x.id === o.id)) (mm.objects = mm.objects || []).push(JSON.parse(JSON.stringify(o))); }); const op2 = (mm.objects || []).find((x) => x.id === opObj.id); if (op2) op2.operadora = JSON.parse(JSON.stringify(opObj.operadora)); });
    try { if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ }
    const V = window.View3D; if (V && V._engine && V._rebuildScene) try { V._rebuildScene(); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true;
    toast('🏗️ Obra iniciada: ' + A.L.toFixed(0) + ' m de via, ' + ests.length + ' estação(ões), ' + fila.length + ' tarefas');
    return { f, ests, fila };
  }

  /* ─────────────────────────── painel da malha (janela flutuante) ─────────────────────────── */
  const CORES = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899', '#84cc16'];
  let _jan = null;
  function abrirMalha(opObj) {
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'malhaJanela';
    j.style.cssText = 'position:fixed;right:16px;top:70px;width:600px;max-width:calc(100vw - 32px);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;z-index:9000;box-shadow:0 10px 30px rgba(0,0,0,.5);font:12px system-ui,sans-serif';
    j.innerHTML = '<div class="malhaJanela-cab" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #334155;cursor:move"><b style="flex:1">🗺️ Malha ferroviária e metroviária — ' + NOME + '</b><button type="button" data-a="parar" class="btn btn-sm">⏸️ Parar tudo</button><button type="button" data-a="liberar" class="btn btn-sm">▶️ Liberar tudo</button><button type="button" data-a="x" class="btn btn-sm">✕</button></div>'
      + '<canvas width="580" height="320" style="display:block;margin:8px auto;background:#020617;border-radius:6px;max-width:calc(100% - 16px)"></canvas><div class="malhaJanela-lista" style="padding:0 10px 10px;max-height:220px;overflow:auto"></div>';
    document.body.appendChild(j);
    const cab = j.querySelector('.malhaJanela-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = (e.clientX - arr.dx) + 'px'; j.style.top = (e.clientY - arr.dy) + 'px'; j.style.right = 'auto'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, m = mapa(); if (!m) return;
      if (a === 'x') { fechar(); return; }
      const vias = (m.objects || []).filter((o) => o.tipo === 'ferrovia');
      if (a === 'parar' || a === 'liberar') vias.forEach((v) => definirLinha(opObj, v.id, a === 'parar'));
      if (a === 'linha') definirLinha(opObj, b.dataset.id, b.dataset.parar === '1');
      desenhar();
    });
    const fechar = () => { clearInterval(iv); j.remove(); if (_jan === j) _jan = null; };
    const desenhar = () => { try { desenharMalha(j, opObj); } catch (e) { /* ignora */ } };
    const iv = setInterval(() => { if (!j.isConnected) { clearInterval(iv); return; } desenhar(); }, 250);
    desenhar(); return j;
  }
  function pontosVia(v) {
    const R = window.ODFerrovia && ODFerrovia.vias.get(v.id), T = window.THREE, OD2 = window.ODFerrovia; let C = R && R.C;
    if (!C && OD2 && T) C = OD2.curvaDe(T, OD.modeloDe(v), +v.largura || 300, +v.profundidade || 120, v);
    if (!C) {   /* [230ª] sem o Three (painel aberto pelo 2D): traçado livre pelo Tracado; os modelos prontos pelo desenho 2D da ferrovia */
      const L = OD.modeloDe(v) === 'livre' && window.Tracado ? Tracado.amostrar(v, 5).pts : (OD2 && OD2.pontos2D ? OD2.pontos2D(v) : []);
      return L.map((p) => { const w = Tracado.paraMundo(v, p.x, p.z); return { x: w.x, z: w.z, y: p.y || 0 }; });
    }
    const n = Math.max(30, Math.ceil(C.L / 15)), out = [];
    for (let i = 0; i <= n; i++) { const p = C.curva.getPointAt(i / n), w = OD2.paraMundo(v, p.x, p.z); out.push({ x: w[0], z: w[1], y: p.y }); }
    return out;
  }
  function desenharMalha(j, opObj) {
    const m = mapa(); if (!m) return; const cv = j.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const vias = (m.objects || []).filter((o) => o.tipo === 'ferrovia'), ests = (m.objects || []).filter((o) => o.tipo === 'estacao-ferroviaria');
    const linhas = vias.map((v, i) => ({ v, cor: CORES[i % CORES.length], pts: pontosVia(v), R: window.ODFerrovia && ODFerrovia.vias.get(v.id) }));
    const todos = linhas.flatMap((l) => l.pts).concat(ests.map((e) => ({ x: e.x, z: e.y })));
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    if (!todos.length) { g.fillStyle = '#94a3b8'; g.font = '13px system-ui'; g.fillText('Nenhuma ferrovia no mapa. Use "📐 Projeto de malha" na operadora ou coloque uma Ferrovia.', 16, H / 2); j.querySelector('.malhaJanela-lista').innerHTML = ''; return; }
    const xs = todos.map((p) => p.x), zs = todos.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = Math.min((W - 60) / Math.max(1, x1 - x0), (H - 50) / Math.max(1, z1 - z0));
    const sx = (x) => 30 + (x - x0) * k + ((W - 60) - (x1 - x0) * k) / 2, sz = (z) => 25 + (z - z0) * k + ((H - 50) - (z1 - z0) * k) / 2;
    linhas.forEach((l) => {
      for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], b = l.pts[i]; g.beginPath(); g.moveTo(sx(a.x), sz(a.z)); g.lineTo(sx(b.x), sz(b.z)); g.strokeStyle = l.cor; g.lineWidth = (a.y || 0) > 0.8 ? 6 : 4; g.setLineDash((a.y || 0) < -1.5 ? [5, 4] : []); g.stroke(); }
      g.setLineDash([]);
      if (l.v.obra && !l.v.obra.concluida && l.pts.length) { const p = l.pts[0]; g.fillStyle = '#facc15'; g.font = 'bold 11px system-ui'; g.fillText('🏗️ em obra', sx(p.x) + 6, sz(p.z) - 6); }
    });
    ests.forEach((e) => { g.beginPath(); g.arc(sx(e.x), sz(e.y), 5, 0, TAU); g.fillStyle = '#f8fafc'; g.fill(); g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#cbd5e1'; g.font = '10px system-ui'; g.fillText(((e.estacao && e.estacao.nome) || e.nome || 'Estação').slice(0, 22), sx(e.x) + 7, sz(e.y) + 3); });
    const OD2 = window.ODFerrovia;
    linhas.forEach((l) => { const R = l.R; if (!R) return; R.trens.forEach((tr) => { const car = tr.carros[0]; if (!car) return; const w = OD2.paraMundo(l.v, car.position.x, car.position.z), X = sx(w[0]), Z = sz(w[1]); g.fillStyle = '#0f172a'; g.fillRect(X - 9, Z - 7, 18, 14); g.strokeStyle = l.cor; g.lineWidth = 2; g.strokeRect(X - 9, Z - 7, 18, 14); g.fillStyle = '#fff'; g.font = 'bold 10px system-ui'; g.fillText(String(tr.id), X - 3, Z + 4); }); });
    const est = (R) => (window.ODOperadora ? ODOperadora.estadoLinha(R || { obj: null }) : 'normal');
    j.querySelector('.malhaJanela-lista').innerHTML = '<table style="width:100%;border-collapse:collapse"><tr style="opacity:.7;text-align:left"><th></th><th>Linha</th><th>Trens</th><th>Situação</th><th></th></tr>' + linhas.map((l) => {
      const R = l.R, tt = OD2 && OD2.TIPOS_TREM[(l.v.trem && l.v.trem.tipo) || 'metro'], L = R ? R.C.L : 0, e = R ? est(R) : (l.v.obra && !l.v.obra.concluida ? 'obra' : '—');
      const parada = !!(opObj.operadora && opObj.operadora.linhas && opObj.operadora.linhas[l.v.id] && opObj.operadora.linhas[l.v.id].parada);
      const trens = R ? R.trens.map((tr) => tr.id + ': ' + (tr.fase === 'rodando' ? Math.round(tr.v * 3.6) + ' km/h' : tr.fase === 'embarque' ? 'na estação' : tr.fase)).join(' · ') || '—' : (l.v.obra && !l.v.obra.concluida ? 'obra ' + Math.round((+l.v.obra.progresso || 0)) + ' m' : 'abra o 3D');
      return '<tr style="border-top:1px solid #1e293b"><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:' + l.cor + '"></span></td><td>' + esc(l.v.nome || 'Linha') + '<br><span style="opacity:.6">' + esc(tt ? tt.rotulo.split(' (')[0] : '') + (L ? ' · ' + (L / 1000).toFixed(2) + ' km' : '') + '</span></td><td>' + trens + '</td><td>' + ({ normal: '🟢 operando', parada: '🔴 parada', obra: '🏗️ em obra' }[e] || e) + '</td><td><button type="button" class="btn btn-sm" data-a="linha" data-id="' + l.v.id + '" data-parar="' + (parada ? '0' : '1') + '">' + (parada ? '▶️' : '⏸️') + '</button></td></tr>';
    }).join('') + '</table>';
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ─────────────────────────── objeto 'empresa-ferroviaria' ─────────────────────────── */
  function sede(P, c) {
    const { K, W, D } = c, laranja = K.pintado(0xea580c), cinza = K.pintado(0x64748b), vidro = K.vidro ? K.vidro(0x9ec5d8, 0.55) : K.pintado(0x9ec5d8);
    P.caixa(W, 0.12, D, 0, 0.06, 0, K.pintado(0x6b7280));
    /* escritório (2 andares) */
    P.caixa(W * 0.38, 7, D * 0.45, -W * 0.3, 3.5, -D * 0.25, K.pintado(0xe5e7eb)); P.caixa(W * 0.38 + 0.3, 0.4, D * 0.45 + 0.3, -W * 0.3, 7.2, -D * 0.25, laranja);
    [1.8, 5.1].forEach((y) => P.caixa(W * 0.36, 1.6, 0.05, -W * 0.3, y, -D * 0.25 + D * 0.225 + 0.03, vidro));
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(W * 0.34, 0.9, 0.06, -W * 0.3, 6.4, -D * 0.25 + D * 0.225 + 0.06, ODCidade.placa(c, 'operadoraPlaca', 'VILATRILHOS', '#ea580c', '#ffffff'));
    /* galpão de manutenção com 2 vias */
    P.caixa(W * 0.55, 8, D * 0.7, W * 0.2, 4, -D * 0.1, cinza); P.caixa(W * 0.55 + 0.4, 0.5, D * 0.7 + 0.4, W * 0.2, 8.25, -D * 0.1, laranja);
    [-1, 1].forEach((s) => { P.caixa(4.5, 6, 0.05, W * 0.2 + s * W * 0.12, 3, -D * 0.1 + D * 0.35 + 0.03, K.pintado(0x1f2937)); [-0.8, 0.8].forEach((o) => P.caixa(0.08, 0.15, D * 0.5, W * 0.2 + s * W * 0.12 + o, 0.2, D * 0.25, K.metal(0x9aa0a6, 0.3))); });
    /* pátio: pilha de trilhos e dormentes */
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.caixa(10, 0.16, 0.24, -W * 0.3, 0.2 + i * 0.161, D * 0.3 + (j - 1) * 0.26, K.pintado(0x5b5048));   /* [378ª] pilha encostada (cada camada tinha uma peça só, com vãos de 18 cm) */
    for (let i = 0; i < 4; i++) P.caixa(12, 0.15, 0.08, -W * 0.3 + 1, 0.838, D * 0.3 + (i - 1.5) * 0.16, K.metal(0x9aa0a6, 0.3));
  }
  function painel(obj) {
    const ob = obj.operadora && obj.operadora.obra, emObra = ob && !ob.concluida;
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚆 Operação da malha</div><button type="button" class="btn btn-primary btn-sm" id="op-malha">🗺️ Abrir painel da malha</button>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">A operadora comanda todas as ferrovias e o metrô do mapa: com as atividades desabilitadas, os trens param nas estações. No painel da malha cada linha pode ser parada/liberada.</div></div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">📐 Projeto de malha (ASCII) — construção</div>'
      + (emObra ? '<div style="font-size:12px">🏗️ Obra em andamento: ' + Math.round((ob.i || 0) / Math.max(1, ob.fila.length) * 100) + ' % (tarefa ' + ((ob.i || 0) + 1) + ' de ' + ob.fila.length + ')</div>' : '')
      + '<textarea id="op-ascii" rows="7" style="width:100%;font-family:monospace;font-size:12px" placeholder="E======+\n       |\n       |\n+======E">E=======+\n        |\n        |\n        E</textarea>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Célula (m)</span><input id="op-cel" type="number" min="2" max="50" value="15"></label><label class="map-panel-field"><span>Trem</span><select id="op-trem"><option value="metro">Metrô</option><option value="regional">Trem metropolitano</option><option value="vlt">VLT</option><option value="inox_metropolitano">Metropolitano de inox</option></select></label></div>'
      + '<button type="button" class="btn btn-sm" id="op-obra"' + (emObra ? ' disabled' : '') + '>🏗️ Iniciar obra</button>'
      + '<div style="font-size:11px;opacity:.7;margin-top:4px">= - | / \\ + # = trilho · E = estação. A equipe (caminhão, guindaste e operários) assenta 20 m de trilho por tarefa, ergue as estações e passa a catenária.</div></div>';
  }
  function wire(panel, obj) {
    const q = (s) => panel.querySelector(s);
    q('#op-malha') && q('#op-malha').addEventListener('click', () => abrirMalha(obj));
    q('#op-obra') && q('#op-obra').addEventListener('click', () => { const r = iniciarObra(obj, q('#op-ascii').value, +q('#op-cel').value, q('#op-trem').value); if (r && !(window.View3D && View3D._engine)) toast('Abra o "Ver em 3D" para a equipe começar a obra.'); });
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('empresa-ferroviaria', { rotulo: 'Operadora e construtora ferroviária (opera trens e metrô, constrói linhas)', categoria: 'cidade', especial: true, perfil: { w: 40, d: 30, h: 8.5, y0: 0, color: 0xea580c }, icone: '<rect x="3" y="9" width="8" height="12"/><path d="M13 21V12l4-3 4 3v9"/><path d="M15 21v-4h4v4"/><path d="M5 12h4M5 15h4"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('empresa-ferroviaria', 'cidade');
  OD.registrar('empresa-ferroviaria', { rotulo: 'Operadora e construtora ferroviária', padrao: 'sede', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    sede: { rotulo: 'Sede 40 × 30 m — escritório, galpão de manutenção com 2 vias e pátio de materiais', w: 40, d: 30, h: 8.5, build: sede, colisores: (W, D) => [[-W * 0.3, -D * 0.25, W * 0.38, D * 0.45, 7], [W * 0.2, -D * 0.1, W * 0.55, D * 0.7, 8]] },
  } });
  UD.instalarPainel('empresa-ferroviaria');
  window.ODOperadora = { estadoLinha, definirLinha, parseMalha, iniciarObra, abrirMalha, RailwayCompany, filaFerrovia, classeHub: (k) => (k === 'RAILWAY_CONSTRUCTION_COMPANY' ? RailwayCompany : null), operadoras };
})();
