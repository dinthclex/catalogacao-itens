/* =====================================================================================================================
 * js/objetos/od-jornalismo.js — [260ª rodada, 20/10/2026] EMPRESAS DE JORNALISMO QUE MANDAM EQUIPES AOS ACONTECIMENTOS DA CIDADE
 *
 * Pedido: "Certifique-se de que há empresas de reportagens (emissoras, não só o prédio e a torre) para enviarem equipes nos locais de
 * acontecimentos da cidade."
 *
 * Antes desta rodada as emissoras eram só a torre + transmissor (od-telecom.js) e as manchetes (BroadcastManager) — nenhuma equipe saía.
 * Agora:
 *  • EMPRESAS: cada 'emissora-tv', 'emissora-radio' e a nova 'emissora-jornalismo' (sede com redação, estúdio, garagem de unidades
 *    móveis e heliponto) é uma empresa de jornalismo com `obj.jornalismo = { nome, cor, ativo, equipes (1–4), raio (m), minimo (gravidade) }`.
 *  • ACONTECIMENTOS (window.Jornalismo.acontecimentos): lidos a cada 1 s dos motores vivos — chamados da central dos robôs policiais
 *    (veículo danificado/incêndio, abordagem, ocorrência), carros pegando fogo ou que explodiram, acidentes (dano > 60 %), perseguição
 *    policial em andamento — e os criados à mão (painel "📰 Imprensa" ou script `Jornalismo.criar(titulo, x, z, gravidade)`).
 *  • PAUTA E DESPACHO: o acontecimento sem cobertura (gravidade ≥ mínimo da emissora, dentro do raio) recebe a equipe livre da emissora
 *    mais perto (gravidade ≥ 4: até duas emissoras). A equipe sai numa UNIDADE MÓVEL (carro modelo 'unidade_movel' com o nome da
 *    emissora, mastro telescópico e parabólica — od-veiculos.js) pela rota mais curta das ruas (ODRota: Dijkstra do táxi sobre o grafo
 *    das vias, com reto/direita/retorno), estaciona perto do local, ergue o mastro, desce o REPÓRTER (microfone com a canopla da
 *    emissora) e o CINEGRAFISTA (câmera no ombro) e entra AO VIVO: a manchete "🔴 AO VIVO — <emissora>: <acontecimento>" vai para o
 *    topo das manchetes (TVs, rádios, app Notícias do celular). Depois desmonta e volta para a base, onde a unidade some.
 *    Sem ruas no mapa, a unidade "chega" depois do tempo de viagem (distância ÷ 12 m/s); longe da câmera (trânsito hibernando), ela
 *    avança sozinha em linha reta até perto do local.
 *  • 2D: anel vermelho pulsante nos acontecimentos e 📡 nas equipes ao vivo.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;
  const V3 = () => window.View3D, MV = () => window.MapView, eng = () => (window.View3D && View3D._engine) || null;
  const mapa = () => (V3() && V3()._map) || (MV() && MV()._map) || null;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };

  // ─────────────────────────── ODRota: levar um carro até um ponto pelas ruas ───────────────────────────
  /** Reaproveita o planejador do táxi (Dijkstra sobre estados "segmento + sentido", od-passageiro-taxi.js) para QUALQUER carro:
   *  o.\_rotaDest = { alvo, rota, aoChegar, fase: 'indo'|'chegou' } (propriedade não enumerável: nunca vai para o mapa salvo). */
  const ODRota = {
    marcar(o, R) { if (!Object.getOwnPropertyDescriptor(o, '_rotaDest')) Object.defineProperty(o, '_rotaDest', { value: null, writable: true, configurable: true, enumerable: false }); o._rotaDest = R; },
    chave: (Gr, s, dir) => Gr.segs.indexOf(s) + ':' + dir,
    grafo() { try { const Gr = window.ODTransito && ODTransito.grafo(); return Gr && Gr.segs && Gr.segs.length ? Gr : null; } catch (e) { return null; } },
    /** Manda o carro para (x, z). Devolve false se não houver ruas. */
    ir(o, x, z, aoChegar) {
      const Gr = this.grafo(); if (!Gr || !window.ODTaxi) return false;
      const b = ODTaxi.pontoRede(Gr, x, z); if (!b) return false;
      const R = { o, alvoXZ: { x, z }, alvo: { s: b.s, t: b.t, dir: b.dir }, rota: new Map(), sig: Gr.sig, aoChegar, fase: 'indo', t0: performance.now() };
      this.marcar(o, R); try { if (ODTransito.ia) ODTransito.ia.delete(o.id); } catch (e) { /* ignora */ }
      if (!this.replanejar(R)) { this.marcar(o, null); return false; }   /* sem caminho pelas ruas (rede desconectada): quem chamou usa o plano B */
      return true;
    },
    estado(Gr, o) {
      const ia = window.ODTransito && ODTransito.ia ? ODTransito.ia.get(o.id) : null;
      if (ia && ia.modo === 'via') return { s: ia.s, dir: ia.dir, t: ia.t };
      if (ia && ia.modo === 'cruz' && ia.prox) return { s: ia.prox.s, dir: ia.prox.dir, t: ia.prox.t };
      const r = ODTransito.iniciarCarro ? ODTransito.iniciarCarro(Gr, o) : null; return r ? { s: r.s, dir: r.dir, t: r.t } : null;
    },
    replanejar(R) {
      const Gr = this.grafo(); if (!Gr) return false;
      if (R.sig !== Gr.sig) { const b = ODTaxi.pontoRede(Gr, R.alvoXZ.x, R.alvoXZ.z); if (b) R.alvo = { s: b.s, t: b.t, dir: b.dir }; }
      const de = this.estado(Gr, R.o); if (!de) return false;
      const pl = ODTaxi.planejar(Gr, de, R.alvo, true); if (!pl || (!pl.rota.size && !(de.s === R.alvo.s))) { R.semRota = true; return false; }
      R.semRota = false;
      R.rota = pl.rota; R.sig = Gr.sig; R.outro = true; const ia = ODTransito.ia && ODTransito.ia.get(R.o.id); if (ia) ia.plano = null; return true;
    },
    manobra(o, C, ia) { const R = o._rotaDest; if (!R || !R.rota) return null; const Gr = this.grafo(); return (Gr && R.rota.get(this.chave(Gr, ia.s, ia.dir))) || null; },
    /** Limite de velocidade (chamado por od-transito.js): freia até parar no destino; parado depois de chegar. */
    limite(o, ia, dt) {
      const R = o._rotaDest; if (!R) return null;
      if (R.fase !== 'indo') { ia.v = 0; return -1; }
      if (ia.modo !== 'via') return null;
      if (ia.k !== ia.s.faixas.length - 1 && !R._faixaOk) { ia.k = ia.s.faixas.length - 1; R._faixaOk = true; }
      const a = R.alvo;
      if (ia.s === a.s) { const d = (a.t - ia.t) * ia.dir; if (d > -1.5) { if (d < 1.5 && ia.v < 0.8) this.chegou(R); return Math.sqrt(2 * 2.2 * Math.max(0, d)); } }
      const Gr = this.grafo(); if (Gr && (R.sig !== Gr.sig || (!R.rota.has(this.chave(Gr, ia.s, ia.dir)) && performance.now() - (R._tRep || 0) > 1000))) { R._tRep = performance.now(); this.replanejar(R); }
      return null;
    },
    chegou(R) { if (R.fase !== 'indo') return; R.fase = 'chegou'; try { R.aoChegar && R.aoChegar(R); } catch (e) { console.warn('[ODRota] aoChegar', e); } },
    soltar(o) { if (o && o._rotaDest) { this.marcar(o, null); try { ODTransito.ia && ODTransito.ia.delete(o.id); } catch (e) { /* ignora */ } } },
  };
  window.ODRota = ODRota;

  // ─────────────────────────── empresas (emissoras) ───────────────────────────
  const TIPOS_EMISSORA = new Set(['emissora-jornalismo', 'emissora-tv', 'emissora-radio']);
  const CORES = ['#1d4ed8', '#b91c1c', '#047857', '#7c3aed', '#c2410c', '#0e7490'];
  const PADRAO = { ativo: true, equipes: 2, raio: 5000, minimo: 2 };
  function cfgEmp(o) {
    const c = Object.assign({}, PADRAO, o.jornalismo || {});
    if (!c.nome) { let n = ''; try { n = window.GT && GT.cfgEmissora ? GT.cfgEmissora(o).nome : ''; } catch (e) { n = ''; } if (!n && window.TelecomManager && TelecomManager.cfgEmissora) { try { n = TelecomManager.cfgEmissora(o).nome; } catch (e) { /* ignora */ } } c.nome = n || o.nome || (o.tipo === 'emissora-radio' ? 'Rádio Cidade' : 'TV Metrópole'); }
    if (!c.cor) { let h = 0; String(o.id || c.nome).split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) | 0; }); c.cor = CORES[Math.abs(h) % CORES.length]; }
    c.equipes = cl(Math.round(+c.equipes || 1), 1, 4); c.raio = cl(+c.raio || 5000, 200, 100000); c.minimo = cl(Math.round(+c.minimo || 1), 1, 5);
    return c;
  }
  const empresas = (m) => (m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'emissora-jornalismo', 'emissora-tv', 'emissora-radio') : (m.objects || [])) : []).filter((o) => TIPOS_EMISSORA.has(o.tipo));

  // ─────────────────────────── acontecimentos ───────────────────────────
  const J = { acont: new Map(), equipes: [], LOG: [], manuais: [], _seq: 1, _t: 0, ativo: true };
  const ROT_POL = { veiculo_danificado: ['Veículo danificado / incêndio na via', 3], restricao: ['Polícia aborda veículo com restrição', 2], pessoa: ['Ocorrência policial', 2], manual: ['Ocorrência policial', 2], velocidade: ['Radar flagra excesso de velocidade', 1] };
  function log(txt) { const h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours() + new Date().getMinutes() / 60; J.LOG.push({ h, txt }); if (J.LOG.length > 80) J.LOG.shift(); }
  function hhmm(h) { return String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); }
  /** Acontecimento criado à mão (painel ou script). */
  function criar(titulo, x, z, gravidade, duracao) {
    const a = { id: 'man:' + (J._seq++), titulo: String(titulo || 'Acontecimento na cidade'), x: +x || 0, z: +z || 0, grav: cl(+gravidade || 3, 1, 5), fonte: 'manual', t0: performance.now(), ate: performance.now() + (duracao || 300) * 1000 };
    J.manuais.push(a); log('📣 Pauta: ' + a.titulo); if (window.Web375) Web375.nota(mapa(), a); return a;   /* [375ª J] a pauta sai no Diário e em Notícias na hora, também fora do 3D */
  }
  function coletar(m) {
    const agora = performance.now(), vivos = new Map();
    const add = (id, titulo, x, z, grav, fonte, alvoObj) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return; const ant = J.acont.get(id); vivos.set(id, ant ? Object.assign(ant, { titulo, x, z, grav, visto: agora }) : { id, titulo, x, z, grav, fonte, t0: agora, visto: agora, alvoObj }); };
    const RP = window.RobosPatrulha;
    if (RP && RP.CENTRAL) RP.CENTRAL.chamados.forEach((c) => { if (c.fechado) return; const r = ROT_POL[c.tipo] || ['Ocorrência policial', 2]; add('pol:' + c.id, r[0], c.x, c.z, r[1], 'policia'); });
    (m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro', 'onibus') : (m.objects || [])) : []).forEach((o) => {
      if ((o.tipo !== 'carro' && o.tipo !== 'onibus') || !o.veiculo || o.temporarioImprensa) return; const v = o.veiculo;
      if (v.fogoDesde && !v.queimado) add('fogo:' + o.id, (o.tipo === 'onibus' ? 'Ônibus' : 'Carro') + ' pega fogo' + (o.nome ? ' (' + o.nome + ')' : ''), o.x, o.y, 4, 'incendio', o);
      else if (v.queimado) add('expl:' + o.id, 'Veículo destruído pelo fogo' + (o.nome ? ' (' + o.nome + ')' : ''), o.x, o.y, 4, 'incendio', o);
      else if ((+v.dano || 0) > 60) add('acid:' + o.id, 'Acidente de trânsito' + (o.nome ? ' com ' + o.nome : ''), o.x, o.y, 3, 'transito', o);
    });
    const PP = window.PerseguicaoPolicial; if (PP && PP.ativo && PP.estado && PP.estado.pol) add('pers', 'Perseguição policial pelas ruas', PP.estado.pol.x, PP.estado.pol.y, 3, 'perseguicao');
    J.manuais = J.manuais.filter((a) => a.ate > agora); J.manuais.forEach((a) => add(a.id, a.titulo, a.x, a.z, a.grav, 'manual'));
    /* um acontecimento que sumiu da fonte continua 60 s (a equipe que já saiu ainda cobre o "depois") */
    J.acont.forEach((a, id) => { if (!vivos.has(id) && agora - a.visto < 60000) vivos.set(id, a); });
    vivos.forEach((a, id) => { if (J.acont.has(id)) return; log('🗞️ Acontecimento: ' + a.titulo); if (window.Web375) Web375.nota(m, a); });   /* [375ª J] "os repórteres coletam notícias e colocam ali" */
    J.acont = vivos;
  }

  // ─────────────────────────── equipes / unidades móveis ───────────────────────────
  const REGC = () => (window.ObjDet && ObjDet.REG.carro) || null;
  function protegerSalvar() {
    const D = window.DB; if (!D || !D.saveMap || D.saveMap._imp) return; const s0 = D.saveMap;
    D.saveMap = function (map) { const a = [].slice.call(arguments); if (map && Array.isArray(map.objects) && map.objects.some((o) => o && o.temporarioImprensa)) a[0] = Object.assign({}, map, { objects: map.objects.filter((o) => !(o && o.temporarioImprensa)) }); return s0.apply(this, a); };
    D.saveMap._imp = true;
  }
  function criarUnidade(emp, c, x, z, ang) {
    const V = V3(), E = eng(); if (!V || !V._map || !E || !window.Mapping) return null; protegerSalvar();
    const md = (REGC() && REGC().modelos.unidade_movel) || { L: 5.685, W: 2.08, H: 2.5 };
    const o = Mapping.addObject(V._map, x, z, 'carro', { modelo: 'unidade_movel', angulo: ang, piso: 0, elevacao: 0, temporarioImprensa: true, nome: 'Unidade móvel — ' + c.nome, veiculo: { dano: 0 }, imprensa: { nome: c.nome, cor: c.cor, emissoraId: emp.id } });
    o.largura = md.L; o.profundidade = md.W; o.altura = md.H; o._velocidade = 0;
    try { E.addObjectIncremental(o); } catch (e) { console.warn('[Jornalismo] malha:', e); }
    return o;
  }
  function removerMalha(E, o) {
    if (!E || !o) return; const b = E._buildOneObjectMesh; E._buildOneObjectMesh = function () { /* só remove */ };
    try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } finally { if (Object.prototype.hasOwnProperty.call(E, '_buildOneObjectMesh')) delete E._buildOneObjectMesh; if (E._buildOneObjectMesh !== b) E._buildOneObjectMesh = b; }
    try { E._liveBase && E._liveBase.delete(o); } catch (e) { /* ignora */ }
  }
  function removerUnidade(o) {
    if (!o) return; ODRota.soltar(o); removerMalha(eng(), o); const V = V3();
    if (V && V._map && window.Mapping) Mapping.removeObject(V._map, o.id);
    try { if (MV() && MV()._map && MV()._map !== (V && V._map)) Mapping.removeObject(MV()._map, o.id); } catch (e) { /* ignora */ }
  }
  /** Ponto na rua (beira da via) mais perto de (x, z), com o ângulo da via; sem ruas: o próprio ponto. */
  function pontoRua(x, z) {
    const Gr = ODRota.grafo(); if (!Gr || !window.ODTaxi) return { x, z, ang: 0, rua: false };
    const b = ODTaxi.pontoRede(Gr, x, z); if (!b) return { x, z, ang: 0, rua: false };
    const dir = b.dir || 1, hx = b.s.u.x * dir, hz = b.s.u.z * dir, f = Math.max(0, (b.s.faixas ? b.s.faixas.length : 1) - 0.5) * 1.6;
    return { x: b.x - hz * f, z: b.z + hx * f, ang: Math.atan2(hz, hx), rua: true, d: b.d };
  }
  function despachar(m) {
    const livres = (emp) => { const c = cfgEmp(emp); return c.ativo !== false && J.equipes.filter((q) => q.empId === emp.id).length < c.equipes; };
    const emps = empresas(m); if (!emps.length) return;
    J.acont.forEach((a) => {
      const jaCobrem = J.equipes.filter((q) => q.acId === a.id).length, quer = a.grav >= 4 ? 2 : 1; if (jaCobrem >= quer) return;
      const cand = emps.filter((e) => livres(e) && !J.equipes.some((q) => q.acId === a.id && q.empId === e.id)).map((e) => ({ e, c: cfgEmp(e), d: Math.hypot(e.x - a.x, e.y - a.z) })).filter((k) => a.grav >= k.c.minimo && k.d <= k.c.raio).sort((p, q) => p.d - q.d);
      for (let i = 0; i < Math.min(quer - jaCobrem, cand.length); i++) iniciarEquipe(cand[i].e, cand[i].c, a);
    });
  }
  function iniciarEquipe(emp, c, a) {
    const base = pontoRua(emp.x, emp.y), V = V3(); if (!V || !V._engine) return;
    const o = criarUnidade(emp, c, base.x, base.z, base.ang); if (!o) return;
    const q = { id: 'eq' + (J._seq++), empId: emp.id, nome: c.nome, cor: c.cor, acId: a.id, titulo: a.titulo, o, fase: 'indo', t: performance.now(), base: { x: base.x, z: base.z }, alvo: { x: a.x, z: a.z }, pessoas: null, mastro: 0 };
    J.equipes.push(q); log('🚐 ' + c.nome + ' manda equipe para: ' + a.titulo);
    irPara(q, a.x, a.z, () => chegouNoLocal(q));
  }
  function irPara(q, x, z, aoChegar) {
    const p = pontoRua(x, z), d = Math.hypot(q.o.x - p.x, q.o.y - p.z);
    q.dest = { x: p.x, z: p.z, ang: p.ang, aoChegar, t0: performance.now(), viagemMs: Math.max(4000, d / 12 * 1000) };
    q.porRua = ODRota.ir(q.o, x, z, () => aoChegar());
    if (!q.porRua) { q.o.veiculo = Object.assign({}, q.o.veiculo, { autonomo: false }); }
  }
  function chegouNoLocal(q) { if (q.fase !== 'indo') return; q.fase = 'montando'; q.t = performance.now(); log('📍 ' + q.nome + ' chegou: ' + q.titulo); }
  function voltar(q) { q.fase = 'voltando'; q.t = performance.now(); removerPessoas(q); irPara(q, q.base.x, q.base.z, () => { q.fase = 'fim'; }); }

  // ─────────────────────────── repórter e cinegrafista (malhas só do 3D, nunca gravadas) ───────────────────────────
  const _mat = new Map();
  function mat(T, cor, extra) { const k = cor + (extra ? JSON.stringify(extra) : ''); if (!_mat.has(k)) _mat.set(k, new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.7, metalness: 0.05 }, extra || {}))); return _mat.get(k); }
  function pessoa(T, camisa, calca, pele, cabelo) {
    const g = new T.Group(), B = (w, h, d, m, x, y, z) => { const ms = new T.Mesh(new T.BoxGeometry(w, h, d), m); ms.position.set(x, y, z); ms.castShadow = true; g.add(ms); return ms; };
    B(0.14, 0.82, 0.16, mat(T, calca), 0, 0.41, -0.1); B(0.14, 0.82, 0.16, mat(T, calca), 0, 0.41, 0.1);            /* pernas */
    B(0.24, 0.6, 0.44, mat(T, camisa), 0, 1.12, 0);                                                                 /* tronco */
    const cab = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), mat(T, pele)); cab.position.set(0, 1.56, 0); g.add(cab);
    const cb = new T.Mesh(new T.SphereGeometry(0.115, 12, 8, 0, TAU, 0, Math.PI / 2), mat(T, cabelo)); cb.position.set(-0.01, 1.58, 0); g.add(cb);
    const braco = (lado) => { const p = new T.Group(); p.position.set(0, 1.38, lado * 0.27); const a = new T.Mesh(new T.BoxGeometry(0.11, 0.6, 0.11), mat(T, camisa)); a.position.y = -0.3; p.add(a); const mao = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), mat(T, pele)); mao.position.y = -0.62; p.add(mao); g.add(p); return p; };
    g.userData.bE = braco(1); g.userData.bD = braco(-1);
    return g;
  }
  function montarPessoas(q) {
    const E = eng(); if (!E || !E.scene || q.pessoas) return; const T = E.THREE || window.THREE; if (!T) return;
    const raiz = new T.Group(); raiz.userData.jornalismo = q.id;
    const rep = pessoa(T, 0x1e3a8a, 0x111827, 0xd6a77a, 0x2b1d14), cin = pessoa(T, 0x374151, 0x1f2937, 0xa8754f, 0x111111);
    /* microfone com a canopla (cubo) da emissora */
    const mic = new T.Group(); const cabo = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.22, 8), mat(T, 0x111111)); mic.add(cabo); const glob = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), mat(T, 0x6b7280, { metalness: 0.6, roughness: 0.4 })); glob.position.y = 0.14; mic.add(glob);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const gg = cv.getContext('2d'); gg.fillStyle = q.cor; gg.fillRect(0, 0, 64, 64); gg.fillStyle = '#fff'; gg.font = 'bold 26px Arial'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(String(q.nome).replace(/^(TV|Rádio)\s*/i, '').slice(0, 2).toUpperCase(), 32, 34);
    const tx = new T.CanvasTexture(cv); const can = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.07), new T.MeshStandardMaterial({ map: tx, roughness: 0.5 })); can.position.y = 0.06; mic.add(can);
    mic.position.set(0.12, -0.55, 0); mic.rotation.z = -1.2; rep.userData.bD.add(mic); rep.userData.bD.rotation.z = 1.15;   /* braço direito levanta o microfone */
    /* câmera de ombro */
    const cam = new T.Group(); const corpo = new T.Mesh(new T.BoxGeometry(0.42, 0.2, 0.14), mat(T, 0x1f2937)); cam.add(corpo); const lente = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.18, 12), mat(T, 0x0b0b0c)); lente.rotation.z = Math.PI / 2; lente.position.x = 0.29; cam.add(lente);
    const led = new T.Mesh(new T.SphereGeometry(0.015, 6, 4), new T.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2020, emissiveIntensity: 2 })); led.position.set(0.12, 0.12, 0); cam.add(led); cam.userData.led = led;
    cam.position.set(0.12, 1.62, -0.2); cin.add(cam); cin.userData.bD.rotation.z = 2.3; cin.userData.bE.rotation.z = 1.6;
    /* posição: na calçada, do lado da unidade voltado para o local (2,2 m além da lateral); repórter e cinegrafista frente a frente ao
       longo da via — o local fica ao fundo da imagem. Altura: a mesma base da unidade (não o teto dela, que conta como "piso"). */
    const o = q.o, a = o.angulo || 0, hx = Math.cos(a), hz = Math.sin(a), nx = -hz, nz = hx, W = (+o.profundidade || 2.08) / 2 + 2.2;
    let lado = ((q.alvo.x - o.x) * nx + (q.alvo.z - o.y) * nz) >= 0 ? 1 : -1;
    try { const Gr = ODRota.grafo(), c0 = Gr && ODTaxi.pontoRede(Gr, o.x, o.y); if (c0 && c0.d > 0.4) lado = ((o.x - c0.x) * nx + (o.y - c0.z) * nz) >= 0 ? 1 : -1; } catch (e) { /* sem ruas: lado do local */ }   /* lado da calçada = o lado da faixa em que a unidade parou */
    const bx = o.x + nx * W * lado, bz = o.y + nz * W * lado;
    rep.position.set(bx + hx * 1.3, 0, bz + hz * 1.3); cin.position.set(bx - hx * 1.6, 0, bz - hz * 1.6);
    rep.rotation.y = -Math.atan2(-hz, -hx); cin.rotation.y = -Math.atan2(hz, hx);   /* +x local = frente da pessoa */
    const g = q._g || (E._group && E._group.children.find((x) => x.userData && x.userData.pick && x.userData.pick.ref === o));
    raiz.position.y = g ? g.position.y : 0;
    raiz.add(rep, cin); E.scene.add(raiz); q.pessoas = { raiz, rep, cin, cam };
  }
  function removerPessoas(q) { if (!q.pessoas) return; try { q.pessoas.raiz.parent && q.pessoas.raiz.parent.remove(q.pessoas.raiz); } catch (e) { /* ignora */ } q.pessoas = null; }
  function noMastro(q, alvo, dt) {
    q.mastro += (alvo - q.mastro) * Math.min(1, dt * 0.8);
    const E = eng(); if (!E || !E._group) return;
    let g = q._g; if (!g || g.parent !== E._group) { g = q._g = E._group.children.find((x) => x.userData && x.userData.pick && x.userData.pick.ref === q.o) || null; q._mast = null; }
    if (!g) return; if (!q._mast) g.traverse((x) => { if (!q._mast && x.userData && x.userData.parte === 'mastro-tv') q._mast = x; });
    if (q._mast) q._mast.scale.y = 0.22 + 0.78 * q.mastro;
  }

  // ─────────────────────────── laço ───────────────────────────
  function quadro(dt, view, E) {
    if (!J.ativo || !view || !view._map || !E) return;
    const agora = performance.now(), m = view._map;
    if (agora - J._t > 1000) { J._t = agora; ligarManchetes(); try { coletar(m); despachar(m); } catch (e) { console.warn('[Jornalismo]', e); } }
    const cp = view._camera;
    J.equipes.forEach((q) => {
      const o = q.o; if (!o || !(m.objects || []).includes(o)) { q.fase = 'fim'; return; }
      const D = q.dest;
      if ((q.fase === 'indo' || q.fase === 'voltando') && D) {
        const longe = cp && Math.hypot(o.x - cp.x, o.y - cp.z) > 380, parado = Math.abs(o._velocidade || 0) < 0.2, dDest = Math.hypot(o.x - D.x, o.y - D.z);
        if (!q.porRua) {   /* sem ruas: chega depois do tempo de viagem */
          if (agora - D.t0 > D.viagemMs) { o.x = D.x; o.y = D.z; o.angulo = D.ang; try { E.rebuildObjectIncremental ? E.rebuildObjectIncremental(o) : null; } catch (e) { /* ignora */ } q.dest = null; D.aoChegar(); }
        } else if (longe || (parado && agora - D.t0 > 240000) || (o._rotaDest && o._rotaDest.semRota)) {   /* trânsito hibernando longe da câmera (ou preso): avança sozinho em linha reta */
          const passo = 14 * dt, k = Math.min(1, passo / Math.max(1e-6, dDest)); o.x += (D.x - o.x) * k; o.y += (D.z - o.y) * k; o.angulo = Math.atan2(D.z - o.y, D.x - o.x) || o.angulo;
          if (dDest < 3) { o.x = D.x; o.y = D.z; o.angulo = D.ang; ODRota.soltar(o); q.dest = null; D.aoChegar(); }
        }
        if (o._rotaDest && o._rotaDest.fase === 'chegou') { ODRota.soltar(o); q.dest = null; }
      }
      if (q.fase === 'montando') { noMastro(q, 1, dt); if (agora - q.t > 4000 && !q.pessoas) montarPessoas(q); if (agora - q.t > 8000) { q.fase = 'aoVivo'; q.t = agora; if (window.Web375) Web375.cobertura(m, q, 'aoVivo'); log('🔴 AO VIVO — ' + q.nome + ': ' + q.titulo); toast('🔴 AO VIVO — ' + q.nome + ': ' + q.titulo, 3200); } }
      else if (q.fase === 'aoVivo') { noMastro(q, 1, dt); if (q.pessoas) { const s = Math.sin(agora / 400); q.pessoas.rep.userData.bE.rotation.z = 0.25 + 0.35 * Math.max(0, s); q.pessoas.rep.rotation.y += Math.sin(agora / 1300) * 0.002; if (q.pessoas.cam.userData.led) q.pessoas.cam.userData.led.visible = Math.floor(agora / 500) % 2 === 0; } const a = J.acont.get(q.acId); if (agora - q.t > (a ? 70000 : 30000)) { q.fase = 'desmontando'; q.t = agora; if (window.Web375) Web375.cobertura(m, q, 'encerrada'); log('🎬 ' + q.nome + ' encerra a transmissão.'); } }
      else if (q.fase === 'desmontando') { noMastro(q, 0, dt); if (agora - q.t > 3000) removerPessoas(q); if (agora - q.t > 6000) voltar(q); }
      else if (q.fase === 'voltando') noMastro(q, 0, dt);
    });
    J.equipes.filter((q) => q.fase === 'fim').forEach((q) => { removerPessoas(q); removerUnidade(q.o); log('🏁 ' + q.nome + ': equipe de volta à base.'); });
    J.equipes = J.equipes.filter((q) => q.fase !== 'fim');
    if (_jan && agora - (_jan._t || 0) > 1000) { _jan._t = agora; renderStatus(); }
  }
  /** Ao sair do 3D / trocar de mapa: equipes e malhas somem (as unidades são temporárias). */
  function limparTudo() { J.equipes.forEach((q) => { removerPessoas(q); try { removerUnidade(q.o); } catch (e) { /* ignora */ } }); J.equipes = []; J.acont = new Map(); }

  // ─────────────────────────── manchetes AO VIVO ───────────────────────────
  function manchetesVivas() { return J.equipes.filter((q) => q.fase === 'aoVivo' || q.fase === 'montando').map((q) => ({ titulo: (q.fase === 'aoVivo' ? '🔴 AO VIVO — ' : '📡 Entrando ao vivo — ') + q.nome + ': ' + q.titulo, tema: 'ao vivo', fonte: q.nome })); }
  function ligarManchetes() {
    const BM = window.BroadcastManager; if (!BM || !BM.manchetes || BM.manchetes._jorn) return !!(BM && BM.manchetes && BM.manchetes._jorn);
    const m0 = BM.manchetes; BM.manchetes = function (n) { const vivas = manchetesVivas(), base = m0.call(BM, 40) || []; return vivas.concat(base).slice(0, n || 5); }; BM.manchetes._jorn = true; return true;
  }

  // ─────────────────────────── 2D ───────────────────────────
  function desenhar2D(ctx, R) {
    if (!J.acont.size && !J.equipes.length) return; const t = performance.now() / 1000;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    J.acont.forEach((a) => { const s = R.worldToScreen(a.x, a.z), r = 10 + 6 * (0.5 + 0.5 * Math.sin(t * 4)); ctx.strokeStyle = 'rgba(239,68,68,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.stroke(); ctx.fillStyle = '#fecaca'; ctx.font = 'bold 12px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('🗞️ ' + a.titulo, s.x + r + 4, s.y + 4); });
    J.equipes.forEach((q) => { if (!q.o) return; const s = R.worldToScreen(q.o.x, q.o.y); ctx.font = '16px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(q.fase === 'aoVivo' ? '📡' : '🚐', s.x, s.y - 14); if (q.fase === 'aoVivo') { ctx.fillStyle = '#ef4444'; ctx.font = 'bold 10px system-ui,sans-serif'; ctx.fillText('AO VIVO', s.x, s.y - 28); } });
    ctx.restore();
    if (MV()) MV()._redrawDirty = true;   /* pulso animado */
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push(desenhar2D);

  // ─────────────────────────── sede da emissora (objeto) ───────────────────────────
  const placa = (K, txt, fundo, cor, chave) => K.textura('jorn_' + (chave || '') + txt + fundo, (g, W, H) => { g.fillStyle = fundo; g.fillRect(0, 0, W, H); g.fillStyle = cor || '#fff'; g.font = 'bold ' + Math.round(H * 0.5) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2, W * 0.94); }, 512, 96);
  function parabolica(P, K, x, y, z, r, ang) { P.sub(x, y, z, { ry: ang || 0 }, (Q) => { Q.cil(0.06, 0.08, 1.0, 0, -0.5, 0, K.metal(0x9ca3af)); Q.caixa(0.14, 0.32, 0.14, 0.05, 0.08, 0, K.metal(0x9ca3af), { rz: -0.45 });
    /* [378ª] prato côncavo com o iluminador no foco, seguro por 3 hastes na borda (era um tronco de cone maciço com uma vareta solta na frente) */
    const mt = K.metal(0x9ca3af), ax = [Math.sin(1), Math.cos(1)], C = [0.1, 0.2], F = [C[0] + ax[0] * r * 0.95, C[1] + ax[1] * r * 0.95, 0];
    Q.torno([[0, 0], [r * 0.4, r * 0.05], [r * 0.75, r * 0.17], [r, r * 0.3]], C[0], C[1], 0, K.pintado(0xf8fafc), { rz: -1.0, seg: 24 });
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, u = Math.sin(a) * r * 0.98, v = Math.cos(a) * r * 0.98; Q.tubo([[C[0] + ax[0] * r * 0.3 - ax[1] * u, C[1] + ax[1] * r * 0.3 + ax[0] * u, v], F], 0.015, mt, { seg: 5 }); }
    Q.cil(0.05, 0.08, 0.16, F[0], F[1], 0, mt, { rz: -1.0, seg: 10 }); }); }
  function sede(P, c, grande) {
    const K = c.K, o = c.obj || {}, cf = cfgEmp(Object.assign({ tipo: 'emissora-jornalismo' }, o)), W = grande ? 26 : 16, D = grande ? 16 : 11, H = grande ? 11.4 : 7.6, and = grande ? 3 : 2, hA = H / and;
    const parede = K.pintado(0xe7e5e4), vidro = K.vidro(0x7dd3fc, 0.35), cor = K.pintado(parseInt(cf.cor.slice(1), 16));
    P.caixa(W, H, D, 0, H / 2, 0, parede);
    for (let a = 0; a < and; a++) { P.caixa(W * 0.86, hA * 0.55, 0.06, -W * 0.04, a * hA + hA * 0.55, D / 2 + 0.03, vidro); P.caixa(W, 0.18, 0.2, 0, (a + 1) * hA - 0.05, D / 2 + 0.08, cor); }   /* fachada envidraçada + faixas na cor da emissora */
    P.caixa(W + 0.4, 0.5, D + 0.4, 0, H + 0.25, 0, K.pintado(0x9ca3af));
    P.add(new P.T.PlaneGeometry(W * 0.62, 1.4), placa(K, cf.nome.toUpperCase(), cf.cor, '#fff', 'fach'), -W * 0.04, H - 0.6, D / 2 + 0.08);    /* letreiro com o nome */
    P.caixa(4, 0.2, 2.4, W * 0.32, 3.2, D / 2 + 1.2, K.pintado(0x334155)); P.caixa(2.2, 2.6, 0.08, W * 0.32, 1.3, D / 2 + 0.05, K.vidro(0x93c5fd, 0.5));   /* marquise e porta */
    P.add(new P.T.PlaneGeometry(3.6, 0.5), placa(K, 'JORNALISMO', '#111827', '#f59e0b'), W * 0.32, 3.55, D / 2 + 2.42);
    /* telhado: parabólicas de satélite, torre de link e heliponto */
    parabolica(P, K, -W * 0.36, H + 1.5, -D * 0.25, 1.4, 0.6); parabolica(P, K, -W * 0.2, H + 1.4, -D * 0.3, 1.0, -0.4); if (grande) parabolica(P, K, -W * 0.05, H + 1.4, -D * 0.32, 1.2, 0.9);
    const aco = K.pintado(0xdc2626); for (let i = 0; i < 4; i++) { const y = H + 0.5 + i * 2.2; P.cil(0.06, 0.06, 2.2, -W * 0.42, y + 1.1, D * 0.32, aco, { seg: 6 }); } P.esfera(0.2, -W * 0.42, H + 9.4, D * 0.32, K.emissor(0xff2020, 2.2), { seg: 8, segV: 6 });
    if (grande) { const hx = W * 0.22, hz = 0; P.caixa(9, 0.3, 9, hx, H + 0.65, hz, K.pintado(0x4b5563)); P.add(new P.T.PlaneGeometry(7, 7), K.textura('heliponto', (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); g.strokeStyle = '#facc15'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold ' + (h * 0.5 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h / 2 + 4); }, 256, 256), hx, H + 0.81, hz, { rx: -Math.PI / 2 }); }
    /* garagem lateral com duas vagas de unidades móveis */
    const gx = -W / 2 - 4.2; P.caixa(8, 0.2, D * 0.8, gx, 3.6, 0, K.pintado(0x6b7280)); [-1, 1].forEach((k) => P.caixa(0.25, 3.6, 0.25, gx - k * 3.8, 1.8, D * 0.38, K.metal(0x9ca3af))); [-1, 1].forEach((k) => P.caixa(0.25, 3.6, 0.25, gx - k * 3.8, 1.8, -D * 0.38, K.metal(0x9ca3af)));
    P.add(new P.T.PlaneGeometry(7.6, 0.6), placa(K, 'UNIDADES MÓVEIS', cf.cor, '#fff'), gx, 3.2, D * 0.4 + 0.02);
    for (let i = 0; i < 2; i++) { const z = -D * 0.2 + i * D * 0.4; P.caixa(5.4, 2.2, 2.0, gx, 1.3, z, K.pintado(0xf8fafc), { r: 0.15 }); P.caixa(5.4, 0.35, 2.02, gx, 1.6, z, cor); P.cil(0.05, 0.05, 1.2, gx - 2.2, 3.0, z, K.metal(0xd1d5db), { seg: 6 }); }   /* unidades estacionadas (decorativas) */
  }
  const MODELOS = {
    sede: { rotulo: 'Sede de emissora: redação, estúdio, garagem de unidades móveis e heliponto (26 × 16 m, 3 andares)', w: 36, d: 18, h: 21, build(P, c) { sede(P, c, true); } },
    sucursal: { rotulo: 'Sucursal / rádio-jornal (16 × 11 m, 2 andares, garagem)', w: 26, d: 13, h: 17, build(P, c) { sede(P, c, false); } },
  };
  function painelEmp(obj) {
    const c = cfgEmp(obj), eq = J.equipes.filter((q) => q.empId === obj.id);
    return '<div class="map-panel-section jorn"><div class="map-panel-section-title">📰 Jornalismo — ' + esc(c.nome) + '</div>'
      + '<label class="map-panel-field"><span>Nome da emissora</span><input data-jk="nome" value="' + esc(c.nome) + '"></label>'
      + '<label class="map-panel-field"><span>Cor</span><input type="color" data-jk="cor" value="' + esc(c.cor) + '"></label>'
      + '<label class="map-panel-field"><span>Manda equipes</span><input type="checkbox" data-jk="ativo"' + (c.ativo !== false ? ' checked' : '') + '></label>'
      + '<label class="map-panel-field"><span>Equipes (unidades móveis)</span><input type="number" min="1" max="4" data-jk="equipes" value="' + c.equipes + '"></label>'
      + '<label class="map-panel-field"><span>Raio de cobertura (m)</span><input type="number" min="200" step="100" data-jk="raio" value="' + c.raio + '"></label>'
      + '<label class="map-panel-field"><span>Gravidade mínima (1–5)</span><input type="number" min="1" max="5" data-jk="minimo" value="' + c.minimo + '"></label>'
      + '<div style="font-size:12px;opacity:.85">' + (eq.length ? eq.map((q) => '🚐 ' + esc(FASES[q.fase] || q.fase) + ': ' + esc(q.titulo)).join('<br>') : 'Equipes na base.') + '</div>'
      + '<button type="button" class="btn btn-sm" data-jorn-ok>Gravar</button> <button type="button" class="btn btn-sm" data-jorn-painel>📰 Painel da imprensa</button></div>';
  }
  function wireEmp(panel, obj, ctx, salvar) {
    const b = panel.querySelector('.jorn [data-jorn-ok]'); if (b) b.addEventListener('click', () => { const v = Object.assign({}, obj.jornalismo || {}); panel.querySelectorAll('.jorn [data-jk]').forEach((el) => { const k = el.dataset.jk; v[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value; }); salvar({ jornalismo: v }); toast('📰 ' + (v.nome || 'Emissora') + ' atualizada.'); });
    const p = panel.querySelector('.jorn [data-jorn-painel]'); if (p) p.addEventListener('click', () => abrirPainel());
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('emissora-jornalismo', { rotulo: 'Emissora — sede de jornalismo (manda equipes aos acontecimentos)', categoria: 'telecom', especial: true, perfil: { w: 36, d: 18, h: 21, y0: 0, color: 0x1d4ed8 }, icone: '<rect x="3" y="8" width="13" height="13"/><path d="M16 12l5-3v11l-5-3"/><path d="M8 2l2 6M12 2l-2 6"/>', build: () => true });
  OD.registrar('emissora-jornalismo', { rotulo: 'Emissora — sede de jornalismo', padrao: 'sede', modelos: MODELOS, naoApoio: true, semEmpilhar: true, icone: '📰', painelExtra: painelEmp, wireExtra: wireEmp });
  try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('emissora-jornalismo', 'telecom'); } catch (e) { /* ignora */ }
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; D_['emissora-jornalismo'] = { r: 'Sede de uma emissora de TV/rádio com redação, estúdio, garagem de unidades móveis e heliponto — uma EMPRESA de jornalismo.', u: 'Coloque no mapa e dê o nome e a cor da emissora (propriedades). No Ver em 3D, quando acontece algo na cidade (acidente, carro pegando fogo, ocorrência policial, perseguição ou uma pauta criada no painel 📰 Imprensa), ela manda uma unidade móvel com repórter e cinegrafista pelas ruas até o local, entra AO VIVO (manchete nas TVs, rádios e no app Notícias) e depois volta.', m: 'Sede 26 × 16 m (3 andares, 11,4 m) + garagem 8 m; sucursal 16 × 11 m (2 andares).', faz: 'Pauta, despacho de equipes (1 a 4 unidades móveis), cobertura ao vivo.', teclas: '—' }; return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 500)); }

  // ─────────────────────────── painel 📰 Imprensa ───────────────────────────
  const FASES = { indo: 'indo ao local', montando: 'montando o link', aoVivo: '🔴 AO VIVO', desmontando: 'desmontando', voltando: 'voltando à base' };
  let _jan = null;
  function htmlStatus() {
    const m = mapa(), emps = empresas(m), V = V3();
    const lEmp = emps.length ? emps.map((e) => { const c = cfgEmp(e), eq = J.equipes.filter((q) => q.empId === e.id); return '<div style="margin:2px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:' + esc(c.cor) + '"></span> <b>' + esc(c.nome) + '</b> <span style="opacity:.75">(' + esc(e.tipo.replace('emissora-', '')) + ' · ' + eq.length + '/' + c.equipes + ' equipe(s) na rua · raio ' + (c.raio >= 1000 ? (c.raio / 1000).toFixed(1) + ' km' : c.raio + ' m') + (c.ativo === false ? ' · ⛔ sem pauta' : '') + ')</span>' + eq.map((q) => '<br>&nbsp;&nbsp;🚐 ' + esc(FASES[q.fase] || q.fase) + ' — ' + esc(q.titulo)).join('') + '</div>'; }).join('') : '<div style="color:#fca5a5">Nenhuma emissora no mapa: coloque uma "Emissora — sede de jornalismo" (ou uma Emissora de TV/rádio) — Objetos › Telecom.</div>';
    const lAc = J.acont.size ? [...J.acont.values()].map((a) => '<div>🗞️ ' + esc(a.titulo) + ' <span style="opacity:.7">(gravidade ' + a.grav + (J.equipes.some((q) => q.acId === a.id) ? ' · coberto' : ' · sem equipe') + ')</span></div>').join('') : '<div style="opacity:.7">Nada acontecendo agora.</div>';
    const lLog = J.LOG.slice(-8).reverse().map((l) => '<div style="opacity:.85">' + hhmm(l.h) + ' ' + esc(l.txt) + '</div>').join('');
    return '<div style="font-weight:600;margin-top:4px">Empresas</div>' + lEmp + '<div style="font-weight:600;margin-top:6px">Acontecimentos</div>' + lAc + '<div style="font-weight:600;margin-top:6px">Registro</div>' + (lLog || '<div style="opacity:.7">—</div>') + (V && V._engine ? '' : '<div style="opacity:.75;margin-top:4px">(as equipes saem no "Ver em 3D")</div>') + publicadas375();
  }
  /* [375ª J] as últimas reportagens que saíram no Diário do Catálogo e em Notícias */
  function publicadas375() { const W = window.Web375; if (!W) return ''; const l = W.publicadas().filter((x) => x.imprensa).slice(0, 5); return '<div style="font-weight:600;margin-top:6px">Publicadas no Diário do Catálogo</div>' + (l.map((x) => '<div style="margin:2px 0"><a href="#" data-a="ler" data-id="' + esc(x.id) + '" style="color:#7db4ff">' + esc(x.tit) + '</a> <span style="opacity:.7">' + (x.status === 'aoVivo' ? 'ao vivo' : x.autor ? esc(x.autor) : 'nota da redação') + '</span></div>').join('') || '<div style="opacity:.7">Nenhuma ainda.</div>'); }
  function renderStatus() { const el = _jan && _jan.querySelector('[data-st]'); if (el) el.innerHTML = htmlStatus(); }
  function abrirPainel() {
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'jornalismoJanela';
    j.style.cssText = 'position:fixed;right:16px;top:90px;z-index:10040;width:min(440px,94vw);max-height:80vh;overflow:auto;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:10px 12px;font:13px system-ui,sans-serif';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>📰 Imprensa — emissoras e coberturas</b><span style="flex:1"></span><button type="button" class="btn btn-sm" data-a="x">✕</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="ativo"' + (J.ativo ? ' checked' : '') + '> Emissoras mandam equipes aos acontecimentos</label>'
      + '<div style="display:flex;gap:6px;margin:6px 0;flex-wrap:wrap"><input data-tit placeholder="Pauta (ex.: Inauguração da praça)" style="flex:1;min-width:160px"><select data-grav>' + [1, 2, 3, 4, 5].map((g) => '<option value="' + g + '"' + (g === 3 ? ' selected' : '') + '>gravidade ' + g + '</option>').join('') + '</select><button type="button" class="btn btn-primary btn-sm" data-a="criar" title="Cria um acontecimento onde está a câmera (3D) ou no centro da tela (2D)">📣 Criar aqui</button></div>'
      + '<div data-st>' + htmlStatus() + '</div>'
      + '<div style="font-size:11px;opacity:.75;line-height:1.4;margin-top:6px">Fontes: chamados da central dos robôs policiais, carros pegando fogo/destruídos, acidentes (dano &gt; 60 %), perseguição policial e pautas criadas aqui. Gravidade ≥ 4: até duas emissoras cobrem. Cada emissora tem nome, cor, nº de equipes, raio e gravidade mínima nas propriedades.</div>';
    document.body.appendChild(j);
    const cab = j.querySelector('[data-cab]'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; j.style.right = 'auto'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; j.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    j.addEventListener('change', (e) => { if (e.target.dataset.k === 'ativo') { J.ativo = e.target.checked; if (!J.ativo) limparTudo(); } });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation();
      if (b.dataset.a === 'x') { j.remove(); _jan = null; return; }
      if (b.dataset.a === 'ler') { e.preventDefault(); if (window.App362 && App362.abrirDiario) App362.abrirDiario('http://www.diariodocatalogo.com.br/materia/' + encodeURIComponent(b.dataset.id)); return; }
      if (b.dataset.a === 'criar') { const V = V3(), M = MV(); let x = 0, z = 0; if (V && V._engine && V._camera) { x = V._camera.x; z = V._camera.z; } else if (M && M._renderer) { x = M._renderer.view.cx; z = M._renderer.view.cy; } const a = criar(j.querySelector('[data-tit]').value || 'Acontecimento na cidade', x, z, +j.querySelector('[data-grav]').value); toast('📣 Pauta criada: ' + a.titulo, 2200); J._t = 0; renderStatus(); }
    });
    return j;
  }

  // ─────────────────────────── instalação ───────────────────────────
  function instalar() {
    const V = V3(); if (!V || !window.EnvironmentTimeSystem || !EnvironmentTimeSystem.porQuadro) return false;
    if (!instalar._q) { instalar._q = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    ligarManchetes();
    if (!V._jornPatch) {
      V._jornPatch = true;
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-imprensa')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-imprensa');
      const mount = V.mount; V.mount = async function () {
        limparTudo();
        const r = await mount.apply(this, arguments);
        try { const bar = this._v3dTopbar || this._container, ref = (bar && (bar.querySelector('#v3d-mundo-proc') || bar.querySelector('#v3d-assar') || bar.querySelector('#v3d-hud'))) || document.getElementById('v3d-mundo-proc'); if (ref && !document.getElementById('v3d-imprensa')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-imprensa'; b.title = 'Imprensa: emissoras, acontecimentos e equipes de reportagem na rua'; b.textContent = '📰 Imprensa'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
        return r;
      };
      const um = V.unmount; if (typeof um === 'function') V.unmount = function () { try { limparTudo(); } catch (e) { /* ignora */ } return um.apply(this, arguments); };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-imprensa'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', () => { instalar(); ligarManchetes(); });

  window.Jornalismo = Object.assign(J, { quadro, criar, coletar, despachar, empresas, cfgEmp, manchetesVivas, abrirPainel, limparTudo, pontoRua, FASES, ODRota });
})();
