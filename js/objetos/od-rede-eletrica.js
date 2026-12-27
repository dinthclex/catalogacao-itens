/* =====================================================================================================================
 * js/objetos/od-rede-eletrica.js — [231ª rodada, 12/10/2026] GlobalPowerGridEngine — REDE ELÉTRICA DA CIDADE (geração → transmissão →
 * subestação → distribuição → consumo).
 *
 * Pedido: "Deve haver usinas [...], subestações, postes de luz, torres de alta tensão, todo o sistema elétrico, desde a geração, distribuição e
 * consumo. Postes de luz pelas calçadas e torres de alta tensão indo pela cidade até os prédios e casas." + prompt-IA itens 2, 3 e 4.
 *
 * GRAFO ELÉTRICO GLOBAL (refeito quando muda a assinatura das peças da rede, conferida a cada 2 s):
 *   nós: usinas (fontes, Usinas.potenciaMW), subestações (entrada no pórtico; as de distribuição/GIS alimentam um RAIO), torres (pontos de
 *   fixação das fases).
 *   arestas: (1) torres com a mesma "Linha" → árvore geradora mínima (Prim) pela distância; (2) pontas da linha (grau ≤ 1) → usina/subestação
 *   mais próxima (até 800 m; a 2ª ponta evita o nó já usado pela 1ª); (3) usina ↔ subestação a menos de 300 m → barramento curto.
 *   Disjuntor aberto (subestação "fora de serviço") corta a passagem.
 * BALANÇO DE CARGA — calculateGlobalGridLoad(): por ILHA (componente conexa do grafo), soma a geração ativa das usinas e a demanda dos
 *   consumidores servidos pelas subestações de distribuição da ilha:
 *     prédios (área × andares × densidade de carga W/m² × curva horária: comercial 45 W/m², pico 10–18 h; residencial 18 W/m², pico
 *     18–22 h; prédio de peças 35 W/m²; megatorre 30 W/m²; hospital 60 W/m² …), cargas declaradas (eletrica.potencia: empresas, robôs),
 *     tração dos trens (1,2 MW por composição andando), iluminação pública (150 W por poste à noite) e o consumo real dos aparelhos do
 *     simulador elétrico/PCs/parques (TimeManager.potenciaInstantanea) + 3 % de perdas.
 *   demanda > geração → APAGÃO GERAL da ilha (evento 'apagao'): subestações desenergizadas, postes apagam, quadros dos prédios ficam sem
 *   energia (o simulador elétrico apaga as lâmpadas). Volta com histerese (geração ≥ 1,02 × demanda por 3 s).
 * DISTRIBUIÇÃO: postes de concreto de 11 m injetados ao longo das ruas/avenidas e estradas (vão de 35 m, unilateral em rua e bilateral
 *   alternado em avenida), cruzeta com 3 isoladores de média tensão, braço com luminária LED, transformador a cada 6 postes, fios em
 *   catenária entre postes e RAMAIS até os prédios próximos. Um poste só acende à noite (TimeManager.estado.noite) se houver CONTINUIDADE:
 *   busca em largura pelos postes encadeados (mesmo lado da rua; ruas que se tocam se ligam) a partir do alimentador da subestação de
 *   distribuição energizada (poste a até 300 m dela), sem passar do raio de atendimento. Postes avulsos (objeto "Poste") também só acendem
 *   com energia. InstancedMesh: milhares de postes em poucas chamadas de desenho; 6 luzes reais nos postes acesos mais perto da câmera.
 * DESTAQUE — highlightCircuit(id): caminho da energia em verde neon pulsante, do objeto/quadro (ou do circuito destacado no quadro elétrico
 *   — Eletrica.highlightCircuit) → poste → subestação → torres → gerador da usina, com pulsos correndo pelo caminho. Com os ÓCULOS ESPIÃO
 *   (Modo Debug) ligados, toda a fiação energizada pulsa em verde.
 * PERSISTÊNCIA: parâmetros nas peças (usina, subestação, linha das torres), estado da rede em map.redeEletrica e o estado de carga das
 *   subestações em obj.subestacao.estado — tudo gravado com o mapa (blocos/chunks do IndexedDB quando o mapa é particionado).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 3200 }); } catch (e) { /* ignora */ } };
  const US = () => window.Usinas, TR = () => window.Transmissao;
  const ehUsina = (o) => !!(US() && US().ehUsina(o));
  const OD = () => window.ObjDet;

  /* ─────────────────────────── consumidores (demanda estimada) ─────────────────────────── */
  const sino = (h, a, b, larg) => { const m = (a + b) / 2, w = (b - a) / 2 + (larg || 2); return Math.exp(-Math.pow((h - m) / w, 2)); };
  const perfilComercial = (h) => 0.3 + 0.7 * sino(h, 9, 18, 1.5);
  const perfilResidencial = (h) => 0.35 + 0.65 * sino(h, 18.5, 22, 1.5) + 0.25 * sino(h, 6.5, 7.5, 1);
  function demandaW(o, hora) {
    const A = (+o.largura || 0) * (+o.profundidade || 0), mo = OD() ? OD().modeloDe(o) : o.modelo;
    switch (o.tipo) {
      case 'predio-comercial': { const n = (o.predio && +o.predio.andares) || 20; return A * 0.7 * n * 45 * perfilComercial(hora); }
      case 'predio-residencial': { const n = mo === 'sobrado' ? 2 : mo === 'bloco_8' ? 8 : 16; return A * 0.7 * n * 18 * perfilResidencial(hora); }
      case 'galpao-industrial': return A * 25 * perfilComercial(hora);
      case 'hospital': return A * 3 * 60;
      case 'delegacia-policia': case 'quartel-bombeiros': return A * 2 * 35 * 0.8;
      case 'posto-combustivel': return 15000;
      case 'estacao-ferroviaria': return 80000;
      case 'edificio-modular': { const md = o.modular; if (!md || md.gerado === false) return 0; const n = +md.andares || 1; return (+md.largura || 30) * (+md.profundidade || 22) * n * 35 * perfilComercial(hora); }
      case 'megatorre': { const mt = o.megatorre || {}; return (+o.largura || 60) * (+o.profundidade || 60) * 0.8 * (+mt.andares || 1000) * 30 * perfilComercial(hora); }
      default: break;
    }
    if (CONSUMO_EXTRA.has(o.tipo)) { try { return Math.max(0, +CONSUMO_EXTRA.get(o.tipo)(o, hora) || 0); } catch (e) { return 0; } }   /* [248ª] consumidores registrados em tempo de execução */
    const e = o.eletrica; if (e && +e.potencia > 0 && /^(empresa-|delegacia|usina-)/.test(o.tipo || '') === false) return 0;
    if (e && +e.potencia > 0) return +e.potencia;   /* empresas/hubs declaram o consumo (od-departamentos) */
    return 0;
  }
  const TIPOS_CONSUMO_RE = /^(predio-comercial|predio-residencial|galpao-industrial|hospital|delegacia-policia|quartel-bombeiros|posto-combustivel|estacao-ferroviaria|edificio-modular|megatorre|empresa-servicos|empresa-ferroviaria)$/;
  /* [248ª] registro de consumidores em tempo de execução (GPE.registrarConsumidor(tipo, (obj, hora) => watts)): o tipo passa a ser servido pelas
   *  subestações, entra no balanço de carga e ganha o ramal do poste (prédio de estacionamento, residencial, lavanderia — Kit 247/248). */
  const CONSUMO_EXTRA = new Map();
  const TIPOS_CONSUMO = { test: (t) => TIPOS_CONSUMO_RE.test(t) || CONSUMO_EXTRA.has(t) };

  /* ─────────────────────────── estado ─────────────────────────── */
  const GPE = {
    _sig: '', grafo: null, carga: null, energ: new Set(), apagoes: new Set(), _tCarga: 0, _tSig: 0, _okDesde: {}, postes: [], _ev: {},
    destaque: null, _g3: null, _gDest: null, _luzes: [], _sigCabos: '', _tSave: 0,
    on(ev, fn) { (this._ev[ev] = this._ev[ev] || []).push(fn); },
    emit(ev, d) { (this._ev[ev] || []).forEach((f) => { try { f(d); } catch (e) { /* ignora */ } }); try { window.dispatchEvent(new CustomEvent('redeEnergia:' + ev, { detail: d })); } catch (e) { /* ignora */ } },
    invalidar() { this._sig = ''; this._tSig = 0; this._tCarga = 0; },
    /** a rede "existe" no mapa (há usina ou subestação) — sem ela, tudo funciona como antes (energia infinita) */
    ativa(m) {   /* [242ª] resposta guardada por mapa (refeita quando o nº de objetos muda ou a cada 3 s) — era um some() nos 23 mil objetos várias vezes por quadro */
      m = m || mapa(); if (!m) return false; const objs = m.objects || [], c = this._at, t = performance.now();
      if (c && c.m === m && c.objs === objs && c.n === objs.length && c.u === objs[objs.length - 1] && t - c.t < 3000) return c.v;
      const v = objs.some((o) => o.tipo === 'subestacao' || ehUsina(o)); this._at = { m, objs, n: objs.length, u: objs[objs.length - 1], t, v }; return v;
    },
  };

  /* ─────────────────────────── grafo ─────────────────────────── */
  function assinatura(m) {
    let s = '', n = 0;
    (m.objects || []).forEach((o) => { if (o.tipo === 'torre-transmissao' || o.tipo === 'subestacao' || ehUsina(o)) { n++; s += o.id + ':' + Math.round(o.x) + ',' + Math.round(o.y) + ',' + Math.round((o.angulo || 0) * 100) + ':' + (OD() ? OD().modeloDe(o) : '') + ':' + JSON.stringify(o.transmissao || o.subestacao && { r: o.subestacao.raio, a: o.subestacao.ativa } || o.usina && { mw: o.usina.mw, l: o.usina.ligada } || '') + ';'; } });
    return n + '|' + hash(s);
  }
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function pontoNo(o) { return TR() ? TR().pontoNo(o) : { x: o.x, z: o.y, y: 10 }; }
  function construirGrafo(m) {
    const objs = m.objects || [], nos = new Map(), arestas = [], adj = new Map();
    const add = (o, tipo) => { const p = pontoNo(o); nos.set(o.id, { id: o.id, o, tipo, x: p.x, z: p.z, y: p.y }); adj.set(o.id, []); };
    objs.forEach((o) => { if (ehUsina(o)) add(o, 'usina'); else if (o.tipo === 'subestacao') add(o, 'sub'); else if (o.tipo === 'torre-transmissao') add(o, 'torre'); });
    const liga = (a, b, tipo) => { if (a === b || adj.get(a).includes(b)) return; arestas.push({ a, b, tipo }); adj.get(a).push(b); adj.get(b).push(a); };
    /* (1) linhas: MST por linha */
    const porLinha = new Map(); nos.forEach((n) => { if (n.tipo !== 'torre') return; const l = TR() ? TR().linhaDe(n.o) : 'LT-1'; if (!porLinha.has(l)) porLinha.set(l, []); porLinha.get(l).push(n); });
    porLinha.forEach((lista) => {
      if (lista.length < 2) return; const dentro = new Set([lista[0].id]), dist = new Map(lista.map((n) => [n.id, { d: Infinity, p: null }]));
      const relax = (u) => lista.forEach((v) => { if (dentro.has(v.id)) return; const d = Math.hypot(u.x - v.x, u.z - v.z), e = dist.get(v.id); if (d < e.d) { e.d = d; e.p = u.id; } });
      relax(lista[0]);
      while (dentro.size < lista.length) { let best = null; lista.forEach((v) => { if (dentro.has(v.id)) return; const e = dist.get(v.id); if (!best || e.d < best.e.d) best = { v, e }; }); if (!best) break; dentro.add(best.v.id); liga(best.e.p, best.v.id, 'vao'); relax(best.v); }
    });
    /* (2) pontas das linhas → usina/subestação mais próxima */
    const terminais = [...nos.values()].filter((n) => n.tipo !== 'torre');
    porLinha.forEach((lista) => {
      const pontas = lista.filter((n) => adj.get(n.id).filter((k) => nos.get(k).tipo === 'torre').length <= 1); const usados = new Set();
      const ordenadas = pontas.map((n) => ({ n, alvos: terminais.map((t) => ({ t, d: Math.hypot(t.x - n.x, t.z - n.z) })).filter((x) => x.d <= 800).sort((a, b) => a.d - b.d) })).sort((a, b) => (a.alvos[0] ? a.alvos[0].d : 1e9) - (b.alvos[0] ? b.alvos[0].d : 1e9));
      ordenadas.forEach(({ n, alvos }) => { const vezes = lista.length === 1 ? 2 : 1; let k = 0; for (const { t } of alvos) { if (k >= vezes) break; if (usados.has(t.id) && alvos.some((x) => !usados.has(x.t.id))) continue; liga(n.id, t.id, 'ponta'); usados.add(t.id); k++; } });
    });
    /* (3) usina ↔ subestação próximas */
    terminais.forEach((a) => terminais.forEach((b) => { if (a.id < b.id && (a.tipo === 'usina') !== (b.tipo === 'usina') && Math.hypot(a.x - b.x, a.z - b.z) < 300) liga(a.id, b.id, 'barra'); }));
    return { nos, arestas, adj };
  }

  /* ─────────────────────────── postes de distribuição (gerados pelas vias) ─────────────────────────── */
  function postesAtivos(m) { const r = m.redeEletrica || {}; return r.postesAuto === true || (r.postesAuto !== false && GPE.ativa(m)); }
  function gerarPostes(m) {
    const out = [], VAO = 35, ESTR = window.Estradas, TRc = window.Tracado;
    (m.objects || []).forEach((o) => {
      if (o.tipo === 'via-urbana') {
        const mo = OD() ? OD().modeloDe(o) : 'rua'; if (/cruz/.test(mo || '')) return;
        const L = +o.largura || 30, W = +o.profundidade || 13, a = o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a), lados = W > 20 ? [1, -1] : [1];
        lados.forEach((s, li) => { const n = Math.max(1, Math.floor((L - 4) / VAO)); for (let k = 0; k <= n; k++) { const lx = -L / 2 + 2 + (L - 4) * (n ? k / n : 0.5) + (li ? VAO / 2 : 0); if (lx > L / 2 - 1) continue; const lz = s * (W / 2 - 0.6); out.push({ x: o.x + lx * ca - lz * sa, z: o.y + lx * sa + lz * ca, y: +o.elevacao || 0, ang: a + (s > 0 ? -Math.PI / 2 : Math.PI / 2), via: o.id + ':' + s, k }); } });
      } else if (o.tipo === 'estrada' && TRc) {
        const W = ESTR ? ESTR.larguraDe(o) : 13, A = TRc.amostrar(o, 2), lados = W > 20 ? [1, -1] : [1];
        lados.forEach((s, li) => { const n = Math.max(1, Math.floor(A.L / VAO)); for (let k = 0; k <= n; k++) { const p = TRc.noS(A, Math.min(A.L, k * VAO + (li ? VAO / 2 : 0))); if (p.y < -1.5) continue; const nx = -p.tz * s * (W / 2 - 0.8), nz = p.tx * s * (W / 2 - 0.8), w = TRc.paraMundo(o, p.x + nx, p.z + nz), a = o.angulo || 0, tAng = Math.atan2(p.tx * Math.sin(a) + p.tz * Math.cos(a), p.tx * Math.cos(a) - p.tz * Math.sin(a)); out.push({ x: w.x, z: w.z, y: (+o.elevacao || 0) + p.y + (p.y > 0.5 ? 0.2 : 0), ang: tAng + (s > 0 ? -Math.PI / 2 : Math.PI / 2), via: o.id + ':' + s, k }); } });
      }
    });
    /* encadeamento: consecutivos na mesma via/lado + postes de vias diferentes a < 25 m */
    out.forEach((p, i) => { p.i = i; p.viz = []; });
    const porVia = new Map(); out.forEach((p) => { if (!porVia.has(p.via)) porVia.set(p.via, []); porVia.get(p.via).push(p); });
    porVia.forEach((l) => { l.sort((a, b) => a.k - b.k); for (let i = 1; i < l.length; i++) { l[i].viz.push(l[i - 1].i); l[i - 1].viz.push(l[i].i); } });
    const cel = new Map(), C = 30, chave = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C); out.forEach((p) => { const k = chave(p.x, p.z); if (!cel.has(k)) cel.set(k, []); cel.get(k).push(p); });
    out.forEach((p) => { const cx = Math.floor(p.x / C), cz = Math.floor(p.z / C); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) (cel.get((cx + dx) + ',' + (cz + dz)) || []).forEach((q) => { if (q.via !== p.via && q.i > p.i && Math.hypot(q.x - p.x, q.z - p.z) < 25 && !p.viz.includes(q.i)) { p.viz.push(q.i); q.viz.push(p.i); } }); });
    return out;
  }

  /* ─────────────────────────── balanço de carga ─────────────────────────── */
  function calculateGlobalGridLoad(m) {
    m = m || mapa(); if (!m) return null;
    const sig = assinatura(m); if (sig !== GPE._sig || !GPE.grafo) { GPE._sig = sig; GPE.grafo = construirGrafo(m); GPE._mudouGrafo = true; }
    const G = GPE.grafo, amb = US() ? US().ambiente() : { hora: 12, noite: false };
    /* componentes conexas pelos nós que conduzem (subestação com disjuntor aberto não conduz) */
    const conduz = (n) => n.tipo !== 'sub' || (TR() ? TR().cfgSub(n.o).ativa !== false : true);
    const ilhaDe = new Map(), ilhas = [];
    G.nos.forEach((n) => {
      if (ilhaDe.has(n.id) || !conduz(n)) return; const I = { id: ilhas.length, nos: [], ger: 0, dem: 0, cap: 0, subsDist: [] }; ilhas.push(I);
      const fila = [n.id]; ilhaDe.set(n.id, I.id);
      while (fila.length) { const u = fila.shift(), nu = G.nos.get(u); I.nos.push(u); G.adj.get(u).forEach((v) => { const nv = G.nos.get(v); if (!ilhaDe.has(v) && conduz(nv)) { ilhaDe.set(v, I.id); fila.push(v); } }); }
    });
    ilhas.forEach((I) => I.nos.forEach((id) => { const n = G.nos.get(id); if (n.tipo === 'usina') { I.ger += US().potenciaMW(n.o, amb); I.cap += US().cfgDe(n.o).mw || 0; } if (n.tipo === 'sub' && TR() && TR().modeloSub(n.o).distribui) I.subsDist.push(n); }));
    /* consumidores → subestação de distribuição mais próxima dentro do raio */
    const subsTodas = ilhas.flatMap((I) => I.subsDist.map((n) => ({ n, I })));
    const servir = (x, z) => { let best = null; subsTodas.forEach((s) => { const r = TR().cfgSub(s.n.o).raio, d = Math.hypot(s.n.o.x - x, s.n.o.y - z); if (d <= r && (!best || d < best.d)) best = { s, d }; }); return best ? best.s : null; };
    const consumidores = []; let semAtend = 0;
    (m.objects || []).forEach((o) => {
      if (!TIPOS_CONSUMO.test(o.tipo || '') && !(o.eletrica && +o.eletrica.potencia > 0 && /^(empresa-|delegacia)/.test(o.tipo || ''))) return;
      const W = demandaW(o, amb.hora) || (o.eletrica && +o.eletrica.potencia) || 0; if (W <= 0) return; const s = servir(o.x, o.y);
      consumidores.push({ o, W, ilha: s ? s.I.id : -1, sub: s ? s.n.id : null }); if (s) s.I.dem += W / 1e6; else semAtend += W / 1e6;
    });
    /* aparelhos do simulador elétrico/PCs/parques + trens + iluminação pública */
    let extra = 0; try { if (window.TimeManager && TimeManager.potenciaInstantanea) extra = (+TimeManager.potenciaInstantanea(m) || 0) / 1e6; } catch (e) { /* ignora */ }
    const sCentro = (() => { const q = (m.objects || []).filter((o) => o.eletrica && /quadro/.test(o.tipo || '')); if (!q.length) return servir(0, 0); const x = q.reduce((a, o) => a + o.x, 0) / q.length, z = q.reduce((a, o) => a + o.y, 0) / q.length; return servir(x, z); })();
    if (sCentro) sCentro.I.dem += extra; else semAtend += extra;
    if (window.ODFerrovia && ODFerrovia.vias) ODFerrovia.vias.forEach((R) => { const n = R.trens.filter((t) => t.fase === 'rodando' && t.v > 0.5).length; if (!n) return; const s = servir(R.obj.x, R.obj.y); if (s) s.I.dem += n * 1.2; else semAtend += n * 1.2; });
    const nPostes = GPE.postes.filter((p) => p.ilha != null && p.ilha >= 0).length; if (amb.noite) GPE.postes.forEach((p) => { if (p.ilha != null && ilhas[p.ilha]) ilhas[p.ilha].dem += 150 / 1e6; });
    ilhas.forEach((I) => { I.dem *= 1.03; });
    /* apagão por ilha (com histerese) */
    const agora = performance.now(), novas = new Set();
    ilhas.forEach((I) => {
      const chave = I.nos.slice().sort()[0]; I.chave = chave;
      const estava = GPE.apagoes.has(chave);
      if (I.ger <= 1e-6) { I.estado = I.dem > 0 ? 'sem geração' : 'vazia'; return; }
      if (!estava && I.dem > I.ger) { novas.add(chave); I.estado = 'apagão'; GPE._okDesde[chave] = null; return; }
      if (estava) { if (I.ger >= I.dem * 1.02) { const t0 = GPE._okDesde[chave] || (GPE._okDesde[chave] = agora); if (agora - t0 < 3000) { novas.add(chave); I.estado = 'apagão'; return; } } else { GPE._okDesde[chave] = null; novas.add(chave); I.estado = 'apagão'; return; } }
      I.estado = 'normal';
    });
    novas.forEach((k) => { if (!GPE.apagoes.has(k)) { const I = ilhas.find((x) => x.chave === k); GPE.emit('apagao', { ilha: I }); toast('⚡ APAGÃO GERAL: consumo ' + I.dem.toFixed(1) + ' MW > geração ' + I.ger.toFixed(1) + ' MW — a rede da ilha foi desligada', 'erro'); salvarEstado(m, true); } });
    GPE.apagoes.forEach((k) => { if (!novas.has(k)) { GPE.emit('restabelecida', { chave: k }); toast('✅ Energia restabelecida'); salvarEstado(m, true); } });
    GPE.apagoes = novas;
    /* nós energizados: ilhas com geração e sem apagão */
    const energ = new Set(); ilhas.forEach((I) => { if (I.ger > 1e-6 && I.estado === 'normal') I.nos.forEach((id) => energ.add(id)); });
    const mudou = energ.size !== GPE.energ.size || [...energ].some((id) => !GPE.energ.has(id)); GPE.energ = energ;
    const totalG = ilhas.reduce((a, I) => a + I.ger, 0), totalD = ilhas.reduce((a, I) => a + I.dem, 0) + semAtend;
    GPE.carga = { geracaoMW: totalG, demandaMW: totalD, margemMW: totalG - totalD, ilhas, consumidores, semAtendimentoMW: semAtend, postes: nPostes, hora: amb.hora, noite: amb.noite, em: Date.now() };
    if (mudou) { energizarPostes(m); if (window.Eletrica && m.eletrica && m.eletrica.ativo && Eletrica.atualizar) try { Eletrica.atualizar(m, { salvar: false, avisar: false }); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; }
    return GPE.carga;
  }
  GPE.calculateGlobalGridLoad = calculateGlobalGridLoad;
  function salvarEstado(m, forcar) {
    const agora = Date.now(); if (!forcar && agora - GPE._tSave < 15000) return; GPE._tSave = agora; const c = GPE.carga;
    m.redeEletrica = Object.assign({}, m.redeEletrica || {}, { estado: { apagao: GPE.apagoes.size > 0, geracaoMW: c ? +c.geracaoMW.toFixed(2) : 0, demandaMW: c ? +c.demandaMW.toFixed(2) : 0, em: agora }, tracado: GPE.grafo ? GPE.grafo.arestas.map((e) => [e.a, e.b]) : [] });
    if (c && TR()) c.ilhas.forEach((I) => I.subsDist.forEach((n) => { const W = c.consumidores.filter((k) => k.sub === n.id).reduce((a, k) => a + k.W, 0) / 1e6; n.o.subestacao = Object.assign({}, n.o.subestacao || {}, { estado: { energizada: GPE.energ.has(n.id), cargaMW: +W.toFixed(3) } }); }));
    try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(m, { simulacao: true }); } catch (e) { /* ignora */ }
  }

  /* ─────────────────────────── postes: continuidade (BFS) ─────────────────────────── */
  function energizarPostes(m) {
    const P = GPE.postes; P.forEach((p) => { p.lig = false; p.ilha = -1; p.pai = -1; p.sub = null; });
    if (!P.length || !GPE.carga) return;
    GPE.carga.ilhas.forEach((I) => I.subsDist.forEach((n) => {
      if (!GPE.energ.has(n.id)) return; const r = TR().cfgSub(n.o).raio, sx = n.o.x, sz = n.o.y;
      /* um ALIMENTADOR (cabo subterrâneo) da subestação até o poste mais próximo de cada trecho de rede (componente conexo) a até 400 m;
         dali a energia só segue pelos postes encadeados (continuidade física) sem sair do raio de atendimento */
      const comp = GPE._comp || (GPE._comp = componentes(P));
      const inicio = new Map(); P.forEach((p) => { const d = Math.hypot(p.x - sx, p.z - sz); if (d > 400) return; const c = comp[p.i], b = inicio.get(c); if (!b || d < b.d) inicio.set(c, { p, d }); });
      inicio.forEach(({ p: ini }) => {
        if (ini.lig) return; const fila = [ini]; ini.lig = true; ini.ilha = I.id; ini.sub = n.id; ini.pai = -2;
        while (fila.length) { const u = fila.shift(); u.viz.forEach((j) => { const v = P[j]; if (v.lig || Math.hypot(v.x - sx, v.z - sz) > r) return; v.lig = true; v.ilha = I.id; v.sub = n.id; v.pai = u.i; fila.push(v); }); }
      });
    }));
    GPE._postesSujos = true;
  }
  function componentes(P) { const c = new Array(P.length).fill(-1); let k = 0; P.forEach((p) => { if (c[p.i] >= 0) return; const f = [p]; c[p.i] = k; while (f.length) { const u = f.pop(); u.viz.forEach((j) => { if (c[j] < 0) { c[j] = k; f.push(P[j]); } }); } k++; }); return c; }
  /** O ponto (x, z) recebe energia? (rede inativa → sempre sim) */
  GPE.servido = function (x, z, m) {
    m = m || mapa(); if (!GPE.ativa(m)) return true; if (!GPE.carga) calculateGlobalGridLoad(m); const c = GPE.carga; if (!c) return true;
    for (const I of c.ilhas) for (const n of I.subsDist) { if (!GPE.energ.has(n.id)) continue; if (Math.hypot(n.o.x - x, n.o.y - z) <= TR().cfgSub(n.o).raio) return true; }
    return false;
  };
  /** Gancho do simulador elétrico: o quadro deste objeto está sem energia da rede? */
  GPE.semEnergia = function (o) {
    const m = mapa(); if (!o || !GPE.ativa(m)) return false;
    let x = o.x, z = o.y; if (o.edificioId) { const t = (m.objects || []).find((q) => q.id === o.edificioId); if (t) { x = t.x; z = t.y; } }
    return !GPE.servido(x, z, m);
  };

  /* ─────────────────────────── catenária ─────────────────────────── */
  function catenaria(A, B, a, n) {
    const S = Math.hypot(B.x - A.x, B.z - A.z), out = []; n = n || Math.max(6, Math.min(24, Math.ceil(S / 25)));
    const flecha = S > 0.5 ? a * Math.cosh(S / (2 * a)) - a : 0;
    for (let i = 0; i <= n; i++) { const t = i / n, y = A.y + (B.y - A.y) * t - (flecha - (a * Math.cosh((t - 0.5) * S / a) - a)); out.push([A.x + (B.x - A.x) * t, y, A.z + (B.z - A.z) * t]); }
    return out;
  }
  GPE.catenaria = catenaria;
  /** Pontos de fixação de um nó para uma aresta vinda de `dePonto`: lista de {x,y,z} (fases). */
  function fixNo(n, dir) {
    if (n.tipo === 'torre') return TR().fixacoes(n.o).fases;
    const px = -dir.z, pz = dir.x; return [-8, 0, 8].map((d) => ({ x: n.x + px * d, z: n.z + pz * d, y: n.y }));
  }
  function casarFases(FA, FB) {   /* cada fase de A com a de B mais próxima (gulosa), sem repetir */
    const usados = new Set(), pares = [];
    FA.forEach((a) => { let bi = -1, bd = 1e9; FB.forEach((b, i) => { if (usados.has(i)) return; const d = Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 0.3; if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { usados.add(bi); pares.push([a, FB[bi]]); } });
    return pares;
  }

  /* ─────────────────────────── 3D: cabos, postes, luzes, destaque ─────────────────────────── */
  function limpar3D() {
    [GPE._g3, GPE._gDest].forEach((g) => { if (g && g.parent) g.parent.remove(g); if (g) g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !(x.material.userData && x.material.userData.odCompartilhado)) { (Array.isArray(x.material) ? x.material : [x.material]).forEach((mm) => mm.dispose()); } }); });
    GPE._g3 = null; GPE._gDest = null; GPE._luzes = []; GPE._sigCabos = ''; GPE._eng = null; GPE._halo = null; GPE._cabecas = null; GPE._fios = null;
  }
  GPE.limpar3D = limpar3D;
  function montar3D(eng, m) {
    const T = eng.THREE, G = GPE.grafo; if (!G) return;
    if (GPE._g3 && GPE._g3.parent) { GPE._g3.parent.remove(GPE._g3); GPE._g3.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !(x.material.userData && x.material.userData.odCompartilhado)) (Array.isArray(x.material) ? x.material : [x.material]).forEach((mm) => mm.dispose()); }); }
    GPE._luzes.forEach((l) => { if (l.parent) l.parent.remove(l); }); GPE._luzes = [];
    const g = new T.Group(); g.name = 'redeEnergia'; g.userData.redeEnergia = true; eng.scene.add(g); GPE._g3 = g; GPE._eng = eng;
    const OD0 = OD(), K = OD0.kit(eng, false, 0), P = new OD0.Pecas(T, K);
    /* [378ª] desenho simples dos cabos: cada condutor é uma fita (ou um traço) e todos saem numa malha só por cor (js/cabos-simples-378.js) */
    const C378 = window.Cabos378 && Cabos378.simples() ? Cabos378 : null, tr378 = C378 && C378.cfg().aspecto === 'traco', itF378 = [], itP378 = [], mat378 = (cor) => (tr378 ? C378.novoTraco(T, cor) : C378.novoMaterial(T, { cor, some: 0.02 }));
    const matFase = C378 ? mat378(0x8b8f94) : new T.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.45, metalness: 0.8, emissive: 0x000000 }), matPR = C378 ? mat378(0x5b5f64) : new T.MeshStandardMaterial({ color: 0x5b5f64, roughness: 0.5, metalness: 0.7, emissive: 0x000000 });
    const condutor = (pts, r, mat, seg) => { if (C378) (mat === matFase ? itF378 : itP378).push({ p: C378.pontosDe(pts, r), r, cor: 0xffffff }); else P.tubo(pts, r, mat, { curvo: true, seg }); };
    GPE._matCabos = [matFase, matPR];
    /* linhas de transmissão: cada fase (e os para-raios entre torres) em catenária */
    GPE._caminhos = new Map();
    G.arestas.forEach((e) => {
      const A = G.nos.get(e.a), B = G.nos.get(e.b), dir = (() => { const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1; return { x: dx / L, z: dz / L }; })();
      const FA = fixNo(A, dir), FB = fixNo(B, { x: -dir.x, z: -dir.z }), aCat = A.tipo === 'torre' ? TR().modeloTorre(A.o).a : B.tipo === 'torre' ? TR().modeloTorre(B.o).a : 600;
      const pares = casarFases(FA, FB), r = (A.tipo === 'torre' && TR().modeloTorre(A.o).feixe >= 4) ? 0.16 : 0.1;
      pares.forEach(([fa, fb], k) => { const pts = catenaria(fa, fb, aCat); condutor(pts, r, matFase, 5); if (k === Math.floor(pares.length / 2)) GPE._caminhos.set(e.a + '>' + e.b, pts); });
      if (A.tipo === 'torre' && B.tipo === 'torre') { const pa = TR().fixacoes(A.o).pr, pb = TR().fixacoes(B.o).pr; casarFases(pa, pb).forEach(([x, y]) => condutor(catenaria(x, y, aCat * 1.1), 0.05, matPR, 4)); }
    });
    P.finalizar(g); if (C378) [[itF378, matFase], [itP378, matPR]].forEach(([it, mt]) => { if (it.length) g.add(C378.malha(T, it, { material: mt })); });
    g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.raycast = () => {}; } });
    /* distribuição: postes instanciados + fios (LineSegments) + ramais */
    const Ps = GPE.postes; if (Ps.length) {
      const n = Ps.length, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
      const poste = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.2, 11, 6).translate(0, 5.5, 0), new T.MeshStandardMaterial({ color: 0xa8a49b, roughness: 0.8 }), n);
      const cruz = new T.InstancedMesh(new T.BoxGeometry(2.4, 0.12, 0.12).translate(0, 10.3, 0), new T.MeshStandardMaterial({ color: 0x6b5a45, roughness: 0.8 }), n);
      const braco = new T.InstancedMesh(new T.BoxGeometry(0.08, 0.08, 1.8).translate(0, 9.2, 0.9), new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.6 }), n);
      const cabeca = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.12, 0.7).translate(0, 9.15, 1.85), new T.MeshBasicMaterial({ color: 0xffffff }), n);
      const trafos = Ps.filter((p) => p.k % 6 === 3), traf = trafos.length ? new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.42, 1.1, 10).translate(0.45, 8.2, -0.1), new T.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.6, metalness: 0.3 }), trafos.length) : null;
      Ps.forEach((p, i) => { v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, -p.ang + Math.PI / 2); m4.compose(v, q, sc); poste.setMatrixAt(i, m4); cruz.setMatrixAt(i, m4); braco.setMatrixAt(i, m4); cabeca.setMatrixAt(i, m4); });
      trafos.forEach((p, i) => { v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, -p.ang + Math.PI / 2); m4.compose(v, q, sc); traf.setMatrixAt(i, m4); });
      [poste, cruz, braco, cabeca, traf].forEach((im) => { if (!im) return; im.frustumCulled = false; im.raycast = () => {}; g.add(im); });
      GPE._cabecas = cabeca; GPE._postesSujos = true;
      /* fios entre postes (3 de média + 1 de baixa) e ramais até os prédios */
      const seg = [], push = (pts) => { for (let i = 1; i < pts.length; i++) seg.push(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2], pts[i][0], pts[i][1], pts[i][2]); };
      Ps.forEach((p) => p.viz.forEach((j) => { if (j < p.i) return; const qq = Ps[j], ax = Math.cos(p.ang + Math.PI / 2), az = Math.sin(p.ang + Math.PI / 2), bx = Math.cos(qq.ang + Math.PI / 2), bz = Math.sin(qq.ang + Math.PI / 2);
        [-1.05, 0, 1.05].forEach((d) => push(catenaria({ x: p.x + ax * d, y: p.y + 10.45, z: p.z + az * d }, { x: qq.x + bx * d, y: qq.y + 10.45, z: qq.z + bz * d }, 260, 6)));
        push(catenaria({ x: p.x, y: p.y + 8.2, z: p.z }, { x: qq.x, y: qq.y + 8.2, z: qq.z }, 200, 6)); }));
      if ((m.redeEletrica || {}).ramais !== false) (m.objects || []).forEach((o) => { if (!TIPOS_CONSUMO.test(o.tipo || '')) return; let best = null; Ps.forEach((p) => { const d = Math.hypot(p.x - o.x, p.z - o.y); if (d < 90 && (!best || d < best.d)) best = { p, d }; }); if (!best) return; const W = (+o.largura || 10) / 2, D = (+o.profundidade || 10) / 2, a = o.angulo || 0, dx = best.p.x - o.x, dz = best.p.z - o.y, lx = cl(dx * Math.cos(a) + dz * Math.sin(a), -W, W), lz = cl(-dx * Math.sin(a) + dz * Math.cos(a), -D, D), wx = o.x + lx * Math.cos(a) - lz * Math.sin(a), wz = o.y + lx * Math.sin(a) + lz * Math.cos(a); o._ramal = best.p.i; push(catenaria({ x: best.p.x, y: best.p.y + 8.0, z: best.p.z }, { x: wx, y: (+o.elevacao || 0) + 4.2, z: wz }, 120, 6)); });
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(seg, 3)); const lm = new T.LineBasicMaterial({ color: 0x2b2f33 }), ls = new T.LineSegments(lg, lm); ls.frustumCulled = false; ls.raycast = () => {}; g.add(ls); GPE._fios = ls;
      /* halo das luminárias (pontos aditivos — um por poste, preto = apagado) */
      const hp = new Float32Array(n * 3), hc = new Float32Array(n * 3); Ps.forEach((p, i) => { const a = p.ang; hp[i * 3] = p.x + Math.cos(a) * 1.85; hp[i * 3 + 1] = p.y + 9.0; hp[i * 3 + 2] = p.z + Math.sin(a) * 1.85; });
      const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('color', new T.BufferAttribute(hc, 3));
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
      const halo = new T.Points(hg, new T.PointsMaterial({ size: 3.2, map: new T.CanvasTexture(cv), vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
      halo.frustumCulled = false; halo.raycast = () => {}; g.add(halo); GPE._halo = halo;
      for (let i = 0; i < 6; i++) { const L = new T.PointLight(0xffe2a8, 0, 28, 1.2); L.visible = false; g.add(L); GPE._luzes.push(L); }
    }
  }
  function atualizarLuzes(eng, cp) {
    const P = GPE.postes, cab = GPE._cabecas, amb = US() ? US().ambiente() : { noite: false }, noite = amb.noite;
    if (cab && GPE._postesSujos) {
      GPE._postesSujos = false; const T = eng.THREE, on = new T.Color(0xfff1b8), off = new T.Color(0x3a3d40);
      P.forEach((p, i) => cab.setColorAt(i, p.lig && noite ? on : off)); if (cab.instanceColor) cab.instanceColor.needsUpdate = true; GPE._noiteAnt = noite;
      const h = GPE._halo; if (h) { const a = h.geometry.attributes.color.array; P.forEach((p, i) => { const k = p.lig && noite ? 1 : 0; a[i * 3] = k; a[i * 3 + 1] = 0.9 * k; a[i * 3 + 2] = 0.65 * k; }); h.geometry.attributes.color.needsUpdate = true; }
    }
    if (GPE._noiteAnt !== noite) { GPE._postesSujos = true; GPE._noiteAnt = noite; }
    /* 6 luzes reais nos postes acesos mais perto da câmera */
    GPE._tLuz = (GPE._tLuz || 0) + 1; if (GPE._tLuz % 15 && GPE._luzes.length && !GPE._forcarLuz) return; GPE._forcarLuz = false;
    const acesos = noite && cp ? P.filter((p) => p.lig).map((p) => ({ p, d: Math.hypot(p.x - cp.x, p.z - cp.z) })).sort((a, b) => a.d - b.d).slice(0, GPE._luzes.length) : [];
    GPE._luzes.forEach((L, i) => { const a = acesos[i]; if (!a || a.d > 160) { L.visible = false; L.intensity = 0; return; } L.visible = true; L.intensity = 9; const ang = a.p.ang; L.position.set(a.p.x + Math.cos(ang) * 1.85, a.p.y + 8.7, a.p.z + Math.sin(ang) * 1.85); });
    /* postes avulsos (objeto "Poste"): só acendem com energia da rede */
    const m = mapa(); if (!m || !GPE.ativa(m) || !eng._dynamicLights) return;
    eng._dynamicLights.forEach((L) => { const id = L.userData && L.userData.ownerObjId; if (!id) return; const o = window.Desempenho && Desempenho.obj ? Desempenho.obj(m, id) : (m.objects || []).find((x) => x.id === id); if (!o || o.tipo !== 'poste') return;   /* [379ª] pelo índice (era uma busca no mapa inteiro por lâmpada) */ const ok = GPE.servido(o.x, o.y, m); if (L.userData.intensBase == null) L.userData.intensBase = L.intensity; L.intensity = ok ? L.userData.intensBase : 0; });
  }
  /** Óculos espião: a fiação energizada pulsa em verde neon */
  function oculos(dt) {
    const SG = window.SpyGlassesDebug, on = !!(SG && SG.ativo && SG.fase >= 2), mats = GPE._matCabos || [];
    if (on) { const p = 0.5 + 0.5 * Math.sin(performance.now() / 160); mats.forEach((m) => { m.color.setHex(0x39ff14); if (!m.emissive) return; m.emissive.setHex(0x39ff14); m.emissiveIntensity = 0.4 + 0.9 * p; }); if (GPE._fios) GPE._fios.material.color.setHex(p > 0.5 ? 0x39ff14 : 0x1f8f0c); GPE._oculos = true; }
    else if (GPE._oculos) { GPE._oculos = false; if (mats[0]) { mats[0].color.setHex(0x8b8f94); if (mats[0].emissive) mats[0].emissive.setHex(0); } if (mats[1]) { mats[1].color.setHex(0x5b5f64); if (mats[1].emissive) mats[1].emissive.setHex(0); } if (GPE._fios) GPE._fios.material.color.setHex(0x2b2f33); }
    void dt;
  }

  /* ─────────────────────────── destaque do caminho (highlightCircuit) ─────────────────────────── */
  /** Caminho da energia: objeto → poste(s) → subestação → torres → usina. Devolve { pts: [[x,y,z]…], nos: [ids], usina } ou null. */
  function caminhoDe(m, o) {
    if (!o) return null; calculateGlobalGridLoad(m); const G = GPE.grafo; if (!G) return null;
    let x = o.x, z = o.y; const H = (+m.alturaPiso || 2.8); let y = (o.piso || 0) * H + (+o.elevacao || 0) + 1;
    if (o.edificioId) { const t = (m.objects || []).find((q) => q.id === o.edificioId); if (t) { x = t.x; z = t.y; } }
    const pts = [[o.x, y, o.y]], nos = [o.id];
    /* subestação que atende */
    let sub = null, bd = Infinity; (GPE.carga ? GPE.carga.ilhas : []).forEach((I) => I.subsDist.forEach((n) => { const d = Math.hypot(n.o.x - x, n.o.y - z); if (d <= TR().cfgSub(n.o).raio && d < bd) { bd = d; sub = n; } }));
    if (!sub) { G.nos.forEach((n) => { if (n.tipo === 'sub') { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; sub = n; } } }); }
    if (!sub) return null;
    /* postes: do poste do ramal (ou mais próximo) seguindo os pais até o alimentador */
    const Ps = GPE.postes; let p0 = null; if (Ps.length) { let d0 = 120; Ps.forEach((p) => { if (p.sub !== sub.id) return; const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; p0 = p; } }); }
    if (p0) { let p = p0, g = 0; while (p && g++ < 5000) { pts.push([p.x, p.y + 10.45, p.z]); if (p.pai < 0) break; p = Ps[p.pai]; } }
    pts.push([sub.x, sub.y, sub.z]); nos.push(sub.id);
    /* BFS no grafo até uma usina gerando */
    const pai = new Map([[sub.id, null]]), fila = [sub.id]; let alvo = null;
    while (fila.length) { const u = fila.shift(), nu = G.nos.get(u); if (nu.tipo === 'usina' && US().potenciaMW(nu.o) > 0) { alvo = u; break; } G.adj.get(u).forEach((v) => { if (!pai.has(v)) { pai.set(v, u); fila.push(v); } }); }
    if (!alvo) { G.nos.forEach((n) => { if (!alvo && n.tipo === 'usina' && pai.has(n.id)) alvo = n.id; }); }
    if (alvo) {
      const seq = []; let k = alvo; while (k) { seq.unshift(k); k = pai.get(k); }   /* sub → … → usina */
      for (let i = 1; i < seq.length; i++) { const a = seq[i - 1], b = seq[i], cam = GPE._caminhos && (GPE._caminhos.get(a + '>' + b) || (GPE._caminhos.get(b + '>' + a) || []).slice().reverse()); if (cam && cam.length) cam.forEach((p) => pts.push(p)); else { const nb = G.nos.get(b); pts.push([nb.x, nb.y, nb.z]); } nos.push(b); }
      const us = G.nos.get(alvo).o, Rt = US().runtimes.get(us.id); pts.push([us.x, (+us.elevacao || 0) + 3, us.y]);
      return { pts, nos, usina: us, sub: sub.o, runtime: Rt };
    }
    return { pts, nos, usina: null, sub: sub.o };
  }
  GPE.caminhoDe = (o) => caminhoDe(mapa(), o);
  GPE.highlightCircuit = function (alvo, opc) {
    const m = mapa(); if (!m) return null; opc = opc || {};
    if (!alvo) { GPE.destaque = null; if (GPE._gDest && GPE._gDest.parent) GPE._gDest.parent.remove(GPE._gDest); GPE._gDest = null; if (window.MapView) MapView._redrawDirty = true; return null; }
    let o = typeof alvo === 'object' ? alvo : (m.objects || []).find((x) => x.id === alvo);
    if (!o && window.Eletrica && Eletrica.dados) { const c = (Eletrica.dados(m).circuitos || []).find((x) => x.id === alvo); if (c) o = (m.objects || []).find((x) => x.id === c.quadroId); }
    const cam = caminhoDe(m, o); if (!cam) { toast('Sem caminho de energia até uma usina (verifique subestação, torres e raio de atendimento).', 'aviso'); return null; }
    GPE.destaque = Object.assign(cam, { t0: performance.now(), alvo: o.id }); if (GPE._gDest && GPE._gDest.parent) GPE._gDest.parent.remove(GPE._gDest); GPE._gDest = null;
    if (window.MapView) MapView._redrawDirty = true;
    if (!opc.silencioso) toast('🔦 Caminho da energia: ' + (o.nome || o.tipo) + ' → poste → subestação → ' + (cam.usina ? 'torres → ' + (cam.usina.nome || cam.usina.tipo) : 'sem usina gerando'));
    return cam;
  };
  function quadroDestaque(eng) {
    const D = GPE.destaque; if (!D || !eng) return; const T = eng.THREE;
    if (!GPE._gDest || GPE._gDest.parent !== eng.scene) {
      const g = new T.Group(); g.name = 'redeEnergia:destaque'; eng.scene.add(g); GPE._gDest = g;
      const V = D.pts.map((p) => new T.Vector3(p[0], p[1], p[2])), curva = new T.CurvePath(); for (let i = 1; i < V.length; i++) if (V[i].distanceTo(V[i - 1]) > 0.01) curva.add(new T.LineCurve3(V[i - 1], V[i]));
      if (!curva.curves.length) return; D.curva = curva; D.L = curva.getLength();
      const tubo = new T.Mesh(new T.TubeGeometry(curva, Math.min(4000, Math.max(16, curva.curves.length * 2)), 0.35, 6, false), new T.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.6, depthTest: false }));
      tubo.renderOrder = 997; tubo.raycast = () => {}; g.add(tubo); D.tubo = tubo; D.pulsos = [];
      for (let i = 0; i < 12; i++) { const s = new T.Mesh(new T.SphereGeometry(1.1, 10, 8), new T.MeshBasicMaterial({ color: 0xd9ffcf, transparent: true, opacity: 0.95, depthTest: false })); s.renderOrder = 998; s.raycast = () => {}; g.add(s); D.pulsos.push(s); }
    }
    if (!D.curva) return; const t = (performance.now() - D.t0) / 1000, p = 0.5 + 0.5 * Math.sin(t * 6); D.tubo.material.opacity = 0.35 + 0.55 * p;
    D.pulsos.forEach((s, i) => { const u = ((t * 60 / Math.max(50, D.L)) + i / D.pulsos.length) % 1; s.position.copy(D.curva.getPointAt(u)); s.scale.setScalar(Math.max(1, D.L / 900)); });
  }

  /* ─────────────────────────── quadro (por frame) ─────────────────────────── */
  function quadro(dt, view, eng) {
    const m = mapa(); if (!m || !eng) return;
    const ativa = GPE.ativa(m), comPostes = postesAtivos(m);
    if (!ativa && !comPostes) { if (GPE._g3) limpar3D(); GPE.postes = []; return; }
    if (GPE._eng && GPE._eng !== eng) limpar3D();
    GPE._tCarga -= dt; if (GPE._tCarga <= 0 || !GPE.carga) { GPE._tCarga = 1; calculateGlobalGridLoad(m); salvarEstado(m, false); alinharTorres(m, eng); }
    /* reconstrução do 3D quando o grafo ou as vias mudam */
    GPE._tSig -= dt; if (GPE._tSig <= 0) { GPE._tSig = 2; const sv = (m.objects || []).filter((o) => o.tipo === 'via-urbana' || o.tipo === 'estrada' || TIPOS_CONSUMO.test(o.tipo || '')).map((o) => o.id + Math.round(o.x) + ',' + Math.round(o.y) + ',' + Math.round((o.angulo || 0) * 100) + ':' + Math.round(+o.largura || 0) + (o.tracado ? JSON.stringify(o.tracado.pts).length : '')).join(';'); GPE._sigVias = (comPostes ? 'P' : '-') + hash(sv); }
    const sigC = GPE._sig + '|' + GPE._sigVias + '|' + ((m.redeEletrica || {}).ramais !== false);
    if (sigC !== GPE._sigCabos || !GPE._g3 || GPE._g3.parent !== eng.scene) { GPE._sigCabos = sigC; GPE.postes = comPostes ? gerarPostes(m) : []; GPE._comp = null; energizarPostes(m); montar3D(eng, m); }
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null;
    atualizarLuzes(eng, cp); oculos(dt); quadroDestaque(eng);
  }
  GPE.quadro = quadro;
  /** Torres com "alinhar": giram para a bissetriz dos vãos (refaz só a malha da torre). */
  function alinharTorres(m, eng) {
    const G = GPE.grafo; if (!G || !TR()) return; let n = 0;
    G.nos.forEach((no) => {
      if (no.tipo !== 'torre' || n > 6) return; const o = no.o; if (o.transmissao && o.transmissao.alinhar === false) return;
      const viz = G.adj.get(no.id).map((k) => G.nos.get(k)); if (!viz.length) return;
      let dx = 0, dz = 0; viz.forEach((v) => { const L = Math.hypot(v.x - no.x, v.z - no.z) || 1; const ux = (v.x - no.x) / L, uz = (v.z - no.z) / L; if (!dx && !dz) { dx = ux; dz = uz; } else { const dot = dx * ux + dz * uz; if (dot > 0) { dx += ux; dz += uz; } else { dx -= ux; dz -= uz; } } });
      const alvo = Math.atan2(dz, dx) + Math.PI / 2; let d = ((alvo - (o.angulo || 0)) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2;
      if (Math.abs(d) < 0.04) return; const novo = (o.angulo || 0) + d; n++;
      const IT = window.InfraTipos; if (IT && IT.paraTodos) IT.paraTodos(o.id, (q) => { q.angulo = novo; }); else o.angulo = novo;
      try { if (eng && eng.rebuildObjectIncremental) eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ }
    });
    if (n) { GPE._sig = ''; }
  }

  /* ─────────────────────────── 2D ─────────────────────────── */
  function desenhar2D(ctx, R) {
    const m = R && R.mapData; if (!m || (!GPE.ativa(m) && !postesAtivos(m))) return;
    if (!GPE.grafo || GPE._mapa2D !== m.id) { GPE._mapa2D = m.id; calculateGlobalGridLoad(m); }
    const G = GPE.grafo, W = (x, z) => R.worldToScreen(x, z), zoom = R.view.zoom; ctx.save(); ctx.lineCap = 'round';
    if (G) G.arestas.forEach((e) => { const A = G.nos.get(e.a), B = G.nos.get(e.b), a = W(A.x, A.z), b = W(B.x, B.z), on = GPE.energ.has(e.a) && GPE.energ.has(e.b); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.setLineDash(on ? [] : [6, 5]); ctx.strokeStyle = on ? '#facc15' : '#f97316'; ctx.lineWidth = Math.max(1.5, Math.min(5, zoom * 0.3)); ctx.stroke(); });
    ctx.setLineDash([]);
    if (G) G.nos.forEach((n) => { if (n.tipo !== 'sub' || !TR().modeloSub(n.o).distribui) return; const c = W(n.o.x, n.o.y), r = TR().cfgSub(n.o).raio * zoom; if (r > 8000) return; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.strokeStyle = GPE.energ.has(n.id) ? 'rgba(250,204,21,.35)' : 'rgba(249,115,22,.35)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); });
    if (zoom > 1.2 && GPE.postes.length) { const s = Math.max(2, zoom * 0.35); GPE.postes.forEach((p) => { const c = W(p.x, p.z); ctx.fillStyle = p.lig ? '#fde047' : '#78716c'; ctx.fillRect(c.x - s / 2, c.y - s / 2, s, s); }); }
    const D = GPE.destaque; if (D && D.pts && D.pts.length > 1) { const pul = 0.55 + 0.45 * Math.sin(performance.now() / 180); ctx.beginPath(); D.pts.forEach((p, i) => { const c = W(p[0], p[2]); if (i) ctx.lineTo(c.x, c.y); else ctx.moveTo(c.x, c.y); }); ctx.strokeStyle = 'rgba(57,255,20,' + (0.3 * pul).toFixed(2) + ')'; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -performance.now() / 30; ctx.stroke(); ctx.setLineDash([]); if (window.MapView) MapView._redrawDirty = true; }
    if (GPE.apagoes.size) { ctx.fillStyle = 'rgba(127,29,29,.88)'; ctx.fillRect(10, 10, 230, 24); ctx.fillStyle = '#fecaca'; ctx.font = 'bold 12px system-ui'; ctx.fillText('⚡ APAGÃO — consumo maior que a geração', 18, 26); }
    ctx.restore();
  }
  GPE.desenhar2D = desenhar2D;

  /* ─────────────────────────── painel da rede ─────────────────────────── */
  let _jan = null;
  GPE.abrirPainel = function () {
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'redeEnergia';
    j.style.cssText = 'position:fixed;right:16px;top:70px;width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 100px);overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;z-index:9000;box-shadow:0 10px 30px rgba(0,0,0,.5);font:12px system-ui,sans-serif';
    j.innerHTML = '<div class="redeEnergia-cab" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #334155;cursor:move;position:sticky;top:0;background:#0f172a"><b style="flex:1">⚡ Rede elétrica da cidade — geração, transmissão, distribuição e consumo</b><button type="button" class="btn btn-sm" data-a="x">✕</button></div><div class="redeEnergia-corpo" style="padding:8px 10px"></div>';
    document.body.appendChild(j);
    const cab = j.querySelector('.redeEnergia-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = (e.clientX - arr.dx) + 'px'; j.style.top = (e.clientY - arr.dy) + 'px'; j.style.right = 'auto'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, m = mapa(); if (!m) return;
      if (a === 'x') { clearInterval(iv); j.remove(); _jan = null; return; }
      if (a === 'hl') { const sel = selecionado(); if (sel) GPE.highlightCircuit(sel); else toast('Selecione um objeto (prédio, quadro, luminária…) no mapa ou no 3D.', 'aviso'); }
      if (a === 'hl-off') GPE.highlightCircuit(null);
      if (a === 'hl-id') GPE.highlightCircuit(b.dataset.id);
      render();
    });
    j.addEventListener('change', (e) => { const el = e.target, m = mapa(); if (!m || !el.dataset.k) return; m.redeEletrica = Object.assign({}, m.redeEletrica || {}, { [el.dataset.k]: el.checked }); GPE._sigCabos = ''; try { InfraTipos.salvar(m, { simulacao: true }); } catch (er) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; render(); });
    const render = () => { try { j.querySelector('.redeEnergia-corpo').innerHTML = htmlPainel(); } catch (er) { console.warn('[Rede] painel', er); } };
    const iv = setInterval(() => { if (!j.isConnected) { clearInterval(iv); return; } if (!j.contains(document.activeElement)) render(); }, 1000);
    render(); return j;
  };
  function selecionado() {
    const V = window.View3D, MV = window.MapView; const s = (V && V._selectedObj) || (MV && (MV._selectedObj || (MV._selection && MV._selection[0]) || MV._selected));
    if (!s) return null; return s.id ? s.id : (typeof s === 'string' ? s : null);
  }
  function htmlPainel() {
    const m = mapa(); if (!m) return 'Abra um mapa.'; const c = calculateGlobalGridLoad(m) || {}, r = m.redeEletrica || {};
    if (!GPE.ativa(m)) return '<div style="opacity:.85">Nenhuma usina ou subestação no mapa: a cidade usa energia "infinita" (comportamento de sempre). Coloque uma usina (categoria ⚡ Energia), uma subestação de distribuição e as torres (ou use "🗼 Ligar à subestação" no painel da usina).</div>' + chk(r, 'postesAuto', 'Postes automáticos pelas calçadas mesmo sem rede', r.postesAuto === true);
    const G = GPE.grafo, us = [...G.nos.values()].filter((n) => n.tipo === 'usina'), subs = [...G.nos.values()].filter((n) => n.tipo === 'sub'), torres = [...G.nos.values()].filter((n) => n.tipo === 'torre').length;
    const kpi = (rot, v, cor) => '<div style="background:#1e293b;border-radius:8px;padding:6px 8px"><div style="opacity:.7;font-size:11px">' + rot + '</div><div style="font-size:16px;font-weight:700;color:' + (cor || '#e2e8f0') + '">' + v + '</div></div>';
    const marg = c.margemMW || 0, ap = GPE.apagoes.size > 0;
    let h = (ap ? '<div style="background:#7f1d1d;color:#fecaca;padding:6px 8px;border-radius:6px;margin-bottom:6px;font-weight:700">⚡ APAGÃO GERAL — o consumo passou da geração; os sub-grafos locais foram desligados.</div>' : '')
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' + kpi('Geração ativa', (c.geracaoMW || 0).toFixed(1) + ' MW', '#4ade80') + kpi('Demanda', (c.demandaMW || 0).toFixed(1) + ' MW', '#fbbf24') + kpi('Margem', marg.toFixed(1) + ' MW', marg >= 0 ? '#4ade80' : '#f87171') + kpi('Hora', (window.TimeManager ? TimeManager.horaTexto() : '') + (c.noite ? ' 🌙' : ' ☀️')) + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin:6px 0">calculateGlobalGridLoad(): por ilha, Σ P<sub>usinas</sub> × Σ P<sub>consumo</sub> (prédios × W/m² × curva horária + cargas declaradas + trens + iluminação pública + aparelhos do simulador) × 1,03 de perdas. ' + torres + ' torre(s), ' + GPE.postes.length + ' poste(s) (' + GPE.postes.filter((p) => p.lig).length + ' energizados)' + (c.semAtendimentoMW > 0.001 ? ' · ' + c.semAtendimentoMW.toFixed(2) + ' MW fora do raio das subestações' : '') + '.</div>';
    h += '<b>Ilhas (componentes conexos do grafo)</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px">' + (c.ilhas || []).filter((I) => I.nos.length).map((I) => '<tr style="border-top:1px solid #1e293b"><td>#' + (I.id + 1) + '</td><td>' + I.nos.length + ' nó(s)</td><td>ger ' + I.ger.toFixed(1) + ' MW</td><td>dem ' + I.dem.toFixed(2) + ' MW</td><td>' + ({ normal: '🟢 normal', 'apagão': '🔴 apagão', 'sem geração': '⚫ sem geração', vazia: '—' }[I.estado] || I.estado) + '</td></tr>').join('') + '</table>';
    h += '<b>Usinas</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px">' + us.map((n) => { const mw = US().potenciaMW(n.o), cap = US().cfgDe(n.o).mw; return '<tr style="border-top:1px solid #1e293b"><td>' + esc(n.o.nome || n.o.tipo) + '</td><td>' + esc(US().DEF[n.o.tipo].rotulo.split(' (')[0]) + '</td><td style="text-align:right">' + mw.toFixed(1) + ' / ' + cap + ' MW</td><td>' + (GPE.energ.has(n.id) ? '🟢' : '🔴') + '</td></tr>'; }).join('') + '</table>';
    h += '<b>Subestações</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px">' + subs.map((n) => { const M = TR().modeloSub(n.o), W = (c.consumidores || []).filter((k) => k.sub === n.id).reduce((a, k) => a + k.W, 0) / 1e6; return '<tr style="border-top:1px solid #1e293b"><td>' + esc(n.o.nome || 'Subestação') + '</td><td>' + M.kVin + '/' + M.kVout + ' kV</td><td style="text-align:right">' + (M.distribui ? W.toFixed(2) + ' MW · raio ' + TR().cfgSub(n.o).raio + ' m' : '—') + '</td><td>' + (TR().cfgSub(n.o).ativa === false ? '⛔ aberta' : GPE.energ.has(n.id) ? '🟢' : '🔴') + '</td></tr>'; }).join('') + '</table>';
    const cons = (c.consumidores || []).slice().sort((a, b) => b.W - a.W).slice(0, 8);
    if (cons.length) h += '<b>Maiores consumidores</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px">' + cons.map((k) => '<tr style="border-top:1px solid #1e293b"><td>' + esc(k.o.nome || k.o.tipo) + '</td><td style="text-align:right">' + (k.W / 1e6).toFixed(3) + ' MW</td><td>' + (k.sub && GPE.energ.has(k.sub) ? '🟢' : '🔴') + '</td><td><button type="button" class="btn btn-sm" data-a="hl-id" data-id="' + k.o.id + '" title="Destacar o caminho da energia">🔦</button></td></tr>').join('') + '</table>';
    h += chk(r, 'postesAuto', 'Postes automáticos pelas calçadas (iluminação pública)', postesAtivos(m)) + chk(r, 'ramais', 'Ramais dos postes até os prédios', r.ramais !== false);
    h += '<div style="display:flex;gap:4px;margin-top:6px"><button type="button" class="btn btn-primary btn-sm" data-a="hl">🔦 Destacar o caminho do objeto selecionado</button><button type="button" class="btn btn-sm" data-a="hl-off">Apagar destaque</button></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:6px">Com os 🕶️ óculos espião (Modo Debug) ligados, toda a fiação energizada pulsa em verde neon. No quadro elétrico, o 🔦 do circuito continua o caminho até a usina.</div>';
    return h;
  }
  const chk = (r, k, rot, val) => '<label style="display:flex;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" data-k="' + k + '"' + (val ? ' checked' : '') + '> ' + rot + '</label>';
  GPE.infoNo = function (id) {
    const m = mapa(); if (!m || !GPE.ativa(m)) return null; calculateGlobalGridLoad(m); const G = GPE.grafo; if (!G || !G.nos.has(id)) return null;
    const n = G.nos.get(id), viz = G.adj.get(id).length, on = GPE.energ.has(id);
    return (on ? '🟢 energizada' : '🔴 sem energia') + ' · ' + viz + ' ligação(ões) no grafo' + (GPE.apagoes.size ? ' · ⚡ apagão na rede' : '');
  };

  /* ─────────────────────────── instalação ─────────────────────────── */
  function instalar() {
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !GPE._pq) { GPE._pq = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    (window.Desenho2DExtra = window.Desenho2DExtra || []); if (!window.Desenho2DExtra.includes(desenhar2D)) window.Desenho2DExtra.push(desenhar2D);
    const El = window.Eletrica; if (El && El.highlightCircuit && !El._rede) { El._rede = true; const h0 = El.highlightCircuit.bind(El); El.highlightCircuit = function (id, opc) { const r = h0(id, opc); try { const m = (opc && opc.mapa) || mapa(); if (GPE.ativa(m)) { if (id && r && r.circuito) GPE.highlightCircuit(r.circuito.quadroId, { silencioso: true }); else if (!id) GPE.highlightCircuit(null); } } catch (e) { /* ignora */ } return r; }; }
    const MV = window.MapView; if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'rede-eletrica')) {
      MV.PTOOLS.push({ id: 'rede-eletrica', icon: '⚡', label: 'Rede elétrica', title: 'Rede elétrica: painel com a geração das usinas × o consumo da cidade, apagão, subestações, postes e o caminho da energia (🔦).' });
      if (typeof MV._setPTool === 'function' && !MV._rede) { MV._rede = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'rede-eletrica') { GPE.abrirPainel(); return; } return s0.apply(this, arguments); }; }
    }
    const V = window.View3D; if (V && typeof V.unmount === 'function' && !V._rede) { V._rede = true; const u = V.unmount; V.unmount = function () { try { limpar3D(); } catch (e) { /* ignora */ } return u.apply(this, arguments); }; }
  }
  instalar(); document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500);
  GPE.registrarConsumidor = function (tipo, fnW) { if (tipo && typeof fnW === 'function') { CONSUMO_EXTRA.set(tipo, fnW); GPE._sigVias = ''; GPE._tSig = 0; } return GPE; };   /* [248ª] */
  GPE.consumidorRegistrado = (tipo) => CONSUMO_EXTRA.has(tipo);
  /* [262ª] para o transformador de poste (od-transformador-poste.js): demanda de um consumidor e o teste de consumidor */
  GPE.demandaW = demandaW; GPE.ehConsumidor = (o) => !!o && (TIPOS_CONSUMO.test(o.tipo || '') || !!(o.eletrica && +o.eletrica.potencia > 0 && /^(empresa-|delegacia)/.test(o.tipo || '')));
  window.GlobalPowerGridEngine = GPE;
})();
