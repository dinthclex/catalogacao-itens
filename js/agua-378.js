/* ============================================================================================================================================
 * js/agua-378.js — [378ª rodada, lote 8] REDE DE ÁGUA E ESGOTO COM VOLUME DE VERDADE (window.Agua378)
 *
 * Pedido (verbatim): "Quando for fazer a rede de esgoto e água completos, use todos os elementos que envolvem água e esgoto, deste conexões,
 * tubos, vaso sanitário, caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
 *
 * CAUSA de não ser assim: cada peça tinha a sua água de enfeite, sem volume. A caixa d'água era uma casca fechada e vazia; a caixa do vaso
 * enchia sozinha em 3 segundos mesmo sem cano; a tubulação (js/hidraulica-364f.js) só sabia se a água "chegava", não quanto; o esgoto era um
 * desenho sem nada correndo; mictório, ralo, caixas de esgoto, filtro, mangueira e hidrante não tinham água.
 *
 * O QUE FAZ: um balanço de litros. Cada compartimento (caixa, cuba, galão, cano, caixa de inspeção, fossa…) tem capacidade e conteúdo, e a água
 * só anda se sair de um lugar e entrar em outro:
 *  • ABASTECIMENTO: das fontes (rua, caixas com água, bombas) a água percorre as peças encaixadas, enche primeiro o cano vazio (a frente da água
 *    anda), passa pelos registros abertos, não sobe acima do nível da caixa de onde veio e atende quem está pedindo (caixa com boia, torneira,
 *    chuveiro, descarga). Aparelho sem cano encaixado usa a ligação embutida: a caixa d'água do prédio ou, sem ela, a rede da rua.
 *  • PRÉDIO DE PEÇAS: a caixa da cobertura alimenta a prumada de cada andar, a prumada alimenta o ramal e o ramal as peças do banheiro; tirar um trecho da
 *    prumada seca os andares de baixo (js/objetos/od-edificio-modular.js e od-arranha-ceu.js fazem os trechos).
 *  • ESCOAMENTO: o que sai do aparelho desce pelo ramal, tubo de queda, caixas e coletor (js/core/UndergroundSewageSystem.js) com o tempo de
 *    percurso de cada trecho; caixa cheia transborda; ralo entupido devolve.
 *  • CANO SEM PRESSÃO: fechado o registro, a água fica parada dentro; com uma saída aberta mais baixa, o cano esvazia.
 * Os tipos de objeto (capacidade, forma da água por dentro, pontos de água e de esgoto, o que o E faz) estão em js/agua-378-tipos.js; o desenho
 * em js/agua-378-cena.js; a janela "💧 Água e esgoto" em js/agua-378-janela.js.
 *
 * DESEMPENHO: a conta roda 5 vezes por segundo, só com alguma água andando (parado, custa a leitura das torneiras); a lista de peças só é refeita
 * quando o mapa muda. JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Agua378) return;
  const W = (n) => window[n], cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const LS = 'agua378', PADRAO = { ativo: true, vel: 1, raiox: 'mira', raio: 14, rotulos: true, d2: true, ruaAberta: true };
  let CFG = null;
  const cfg = () => { if (!CFG) { let g = null; try { g = JSON.parse(localStorage.getItem(LS)); } catch (e) { g = null; } CFG = Object.assign({}, PADRAO, g && typeof g === 'object' && !Array.isArray(g) ? g : {}); } return CFG; };
  const gravarCfg = (p) => { Object.assign(cfg(), p); try { localStorage.setItem(LS, JSON.stringify(CFG)); } catch (e) { /* ignora */ } acordar(); };

  /** linhas de água: cor (3D e 2D) e nome */
  const LINHA = { fria: { cor: 0x2f8fe0, rot: 'água fria' }, quente: { cor: 0xe2703a, rot: 'água quente' }, gelada: { cor: 0x39c6e6, rot: 'água gelada' }, incendio: { cor: 0xd8453a, rot: 'incêndio' }, pluvial: { cor: 0x5fb3c4, rot: 'água de chuva' }, servida: { cor: 0x8fa6a8, rot: 'água servida' }, esgoto: { cor: 0x7a6b49, rot: 'esgoto' } };
  /** vazão máxima de um cano (L/s): velocidade de 3 m/s (NBR 5626) na bitola, limitada ao que se vê em casa */
  const DI = { 20: 0.017, 25: 0.0216, 32: 0.0278, 40: 0.0352, 50: 0.044, 60: 0.0534, 75: 0.0666, 100: 0.0978, 150: 0.1468, 200: 0.19, 300: 0.3, 400: 0.4, 600: 0.6, r12: 0.0158, r34: 0.0209, r1: 0.0266, r114: 0.035, r112: 0.0409, m12: 0.0125, cu22: 0.0206, flex: 0.034 };
  const diam = (dn) => DI[dn] || (+dn > 0 ? +dn / 1000 * 0.95 : 0.0216), area = (dn) => Math.PI * diam(dn) * diam(dn) / 4, vazaoCano = (dn) => Math.min(12, area(dn) * 2.4 * 1000);

  /* ═════════════ tipos ═════════════ */
  /** REG[tipo] = { comps(o, modelo, medidas) → [{ id, rot, V (L), ini (0…1), linha, formas: […], boia, saida (fração que sobra no fundo), nivel (fração do extravasor) }],
   *    passo(ap, dt, A), acoes(ap, m) → [{ rot, ex }], tanque: id do compartimento que abastece, esgoto: true (peça da rede de esgoto) } */
  const REG = new Map();
  function registrar(tipos, def) { [].concat(tipos).forEach((t) => REG.set(t, def)); R = null; return def; }
  const modelo = (o) => { const OD = W('ObjDet'); try { return (OD && OD.modeloDe && OD.REG[o.tipo] ? OD.modeloDe(o) : o.modelo) || o.modelo || ''; } catch (e) { return o.modelo || ''; } };
  const medidas = (o, k) => { const OD = W('ObjDet'), P = typeof OBJECT3D_PROFILES !== 'undefined' ? OBJECT3D_PROFILES[o.tipo] : null; try { if (OD && OD.REG && OD.REG[o.tipo] && OD.medidas) { const d = OD.medidas(o, null, k); if (d && d.W) return d; } } catch (e) { /* ignora */ } return { W: num(o.largura, P ? P.w : 0.5), D: num(o.profundidade, P ? P.d : 0.5), H: num(o.altura, P ? P.h : 0.5) }; };
  const yBase = (map, o) => { const M = W('Mapping'); try { if (M && M.yGlobalObjeto) return M.yGlobalObjeto(map, o); } catch (e) { /* ignora */ } return (o.piso || 0) * (map.alturaPiso || 2.8) + (+o.elevacao || 0); };
  /** ponto local (x, y, z) → mundo */
  function mundo(ap, p) { const c = Math.cos(ap.ry), s = Math.sin(ap.ry); return [ap.x + p[0] * c + p[2] * s, ap.y + p[1], ap.z - p[0] * s + p[2] * c]; }

  /** para que serve um ponto de encaixe: 'fria', 'quente', 'entra', 'sai', 'dreno', 'recebe', 'limpeza', 'succao', 'descarga', 'incendio' */
  const PORID = { saida: 'sai', saidaB: 'sai', entrada: 'entra', extravasor: 'dreno', ladrao: 'dreno', quente: 'quente', fria: 'fria' };
  const uDe = (pt) => pt.u || (pt.pia ? 'dreno' : PORID[pt.id] || (/^esgoto/.test(pt.id) ? 'dreno' : 'fria'));
  /** o que uma peça de tubulação faz: 'registro', 'retencao', 'tampao', 'torneira', 'ponto_agua'… ('' = só cano) */
  const papel = (pc) => (pc.kit ? pc.o.modelo || 'tubo' : (pc.f && pc.f.papel378) || '');
  /** chuva em mm por hora (do clima do cenário, ou a de teste da janela) */
  function chuva() { if (cfg().chuva > 0) return +cfg().chuva; const E = W('WeatherEnvironmentSystem'), e = E && E.estado; if (e !== 'RAIN' && e !== 'STORM') return 0; let d = 1; try { d = E.densidadeChuva ? +E.densidadeChuva() || 1 : 1; } catch (x) { d = 1; } return (e === 'STORM' ? 70 : 25) * cl(d, 0.2, 2); }

  /* ═════════════ a rede do mapa aberto ═════════════ */
  let R = null, quieto = 0, tSalva = 0;
  function mapaAtivo() { const H = W('Hidraulica364'), c = H && H.est && H.est.ctx; if (c && c.mapa) return c.mapa; const V = W('View3D'), M = W('MapView'); if (V && V._engine && V._container && V._container.isConnected && V._map) return V._map; return M && M._map || null; }
  /* o nível de cada compartimento fica no navegador, por mapa (regravar o mapa inteiro a cada gole de água pesaria), e uma cópia vai dentro do mapa quando ele é salvo ou exportado */
  const LSN = (map) => 'agua378:' + map.id; let EG = { map: null, e: null };
  function estadoDe(map) { if (EG.map === map) return EG.e; let a = null; try { a = JSON.parse(localStorage.getItem(LSN(map))); } catch (e) { a = null; } const b = map.agua378 && map.agua378.n ? map.agua378 : null; EG = { map, e: a && a.n && (!b || (+a.t || 0) >= (+b.t || 0)) ? a : b }; return EG.e; }
  const guardado = (map, id, c) => { const E = estadoDe(map), g = E && E.n && E.n[id]; return g && g[c] != null ? +g[c] : null; };
  const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const tanques = () => (R ? R.aps.filter((a) => a.def.tanque) : []);

  function montar(map) {
    const N = { map, n: (map.objects || []).length, aps: [], ap: new Map(), canos: new Map(), tubos: new Map(), ordem: [], sig: '', tot: { rua: 0, esgoto: 0, jardim: 0, chao: 0, pipa: 0, chuva: 0, bebida: 0, vapor: 0, tratado: 0 }, transborda: new Set(), tk: 0 };
    (map.objects || []).forEach((o) => {
      const def = REG.get(o.tipo); if (!def) return; const k = modelo(o); if (def.vale && !def.vale(o, k)) return;
      const d = medidas(o, k), cs = def.comps(o, k, d) || []; if (!cs.length && !def.passo) return;
      const ap = { id: o.id, o, k, d, def, comps: {}, lista: [], ped: [], dr: 0, drLinha: 'servida', est: {}, seca: {}, ent: 0, q: 0, x: +o.x || 0, z: +o.y || 0, y: yBase(map, o), ry: window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(+o.angulo || 0) };
      cs.forEach((s) => { const g = guardado(map, o.id, s.id), n = { ap, s, id: s.id, V: s.V, q: g != null ? cl(g, 0, s.V) : s.V * (s.ini == null ? 1 : s.ini), man: 0, vaz: 0 }; ap.comps[s.id] = n; ap.lista.push(n); });
      N.aps.push(ap); N.ap.set(o.id, ap);
    });
    R = N; N.ete = N.aps.find((a) => a.o.tipo === 'ete') || null; ligarEsgoto(); ligarCanos(true); N.aps.forEach((a) => { a.origem = undefined; a.origemQ = undefined; });
    return N;
  }
  /** comprimento e bitola de uma peça de tubulação → litros */
  function volumeCano(pc) {
    let L = 0; const dn = pc.portas[0] ? pc.portas[0].pt.dn : 25; (pc.f.cam || []).forEach((cm) => { for (let i = 1; i < cm.length; i++) L += Math.hypot(cm[i][0] - cm[i - 1][0], cm[i][1] - cm[i - 1][1], cm[i][2] - cm[i - 1][2]); });
    return { L: Math.max(0.02, L), V: Math.max(0.004, area(dn) * Math.max(0.02, L) * 1000), dn };
  }
  /** Peças encaixadas (o grafo é o de js/hidraulica-364f.js). novo: primeira vez neste mapa → o que tem fonte já começa cheio. */
  function ligarCanos(novo) {
    const H = W('Hidraulica364'), E = H && H.est; if (!R || !E || E.mapa !== R.map) { if (R) { R.canos.clear(); R.verH = -1; } return; }
    const ant = R.canos, m = new Map(); R.verH = E.ver378 || 0; R.sob = new Map(); R.ralos = null;
    (E.pecas || []).forEach((pc) => {
      if (R.ap.has(pc.id) || pc.pia || pc.consumo) return; const a = ant.get(pc.id), v = volumeCano(pc), lin = (/^(pluvial|incendio)$/.test(pc.o.linha364 || '') && pc.o.linha364) || (pc.f && pc.f.linha378) || (pc.kit && H.linha ? H.linha(pc.o) : pc.portas.some((p) => p.pt.dn === '100') || /esgoto/.test(pc.o.modelo || '') ? 'esgoto' : 'fria');
      m.set(pc.id, { pc, id: pc.id, V: v.V, L: v.L, dn: v.dn, q: a ? Math.min(a.q, v.V) : 0, vaz: 0, linha: lin, desce: lin === 'esgoto', tk: 0, hid: papel(pc) === 'hidrometro' });
    });
    R.canos = m; R.pecas = E.pecas; const pp = new Map(); (E.pecas || []).forEach((pc) => pp.set(pc.id, pc)); R.pcDe = pp;
    R.aps.forEach((a) => { a.pc = pp.get(a.id) || null; });
    /* cano de chuva encaixado na cisterna: a água da calha desce por ele, como num dreno (não é linha com pressão) */
    const chv = [...m.values()].filter((c) => c.linha === 'pluvial' && c.pc.portas.some((p) => p.lig && R.ap.get(p.lig.peca.id) && uDe(p.lig.pt) === 'recebe')); chv.forEach((c) => { c.desce = true; });
    while (chv.length) chv.pop().pc.portas.forEach((p) => { const q = p.lig && m.get(p.lig.peca.id); if (q && !q.desce && q.linha === 'pluvial') { q.desce = true; chv.push(q); } });
    distEsgoto(); pontosDaRua(); juntarPredio(); registrosDaLimpeza();
    if (novo || !ant.size) {   /* mapa aberto agora: volta o que estava em cada cano; sem estado gravado, a instalação já estava em uso, com os canos cheios até o primeiro registro fechado */
      const E0 = estadoDe(R.map), ids = [...m.keys()], ch = ids.length + ':' + hash(ids.join('|')); R.sigCanos = ch;
      if (E0 && E0.c && E0.cs === ch && E0.c.length === ids.length) { let i = 0; m.forEach((c) => { c.q = c.V * parseInt(E0.c[i++], 36) / 35; }); } else onda(0, true);
    } else R.sigCanos = null;
  }

  /** Prédio de peças: a prumada de cada andar encosta na do andar de baixo, o ramal sai dela e a caixa da cobertura alimenta a de cima. As junções ficam dentro
   *  do shaft, sem conexão desenhada. CAUSA de existir: ponta lisa com ponta lisa não encaixa, então a prumada e os ramais dos prédios prontos (hospital, bloco,
   *  delegacia…) eram canos soltos e secos, e as peças do banheiro bebiam direto da caixa. Vale só para ponta sem nada encaixado. */
  function juntarPredio() {
    R.emb = new Map(); R.topo = []; R.ramais = new Map(); const P = new Map(), junto = (a, b) => a.pc.portas.some((p) => p.lig && p.lig.peca === b.pc);
    R.canos.forEach((c) => { const o = c.pc.o, e = o.edificio; if (!o.edificioId || !e || c.linha !== 'fria' || !/^(prumada|ramal)-agua$/.test(e.papel || '')) return; let g = P.get(o.edificioId); if (!g) P.set(o.edificioId, g = { p: new Map(), r: [] }); if (e.papel === 'prumada-agua') { if (!g.p.has(e.andar)) g.p.set(e.andar, c); } else if (c.pc.portas.every((p) => !p.lig)) g.r.push(c); });
    const une = (a, b) => { [[a, b], [b, a]].forEach(([x, y]) => { const l = R.emb.get(x.id); if (l) l.push(y); else R.emb.set(x.id, [y]); x.pc.portas.forEach((p) => { if (!p.lig) p.emb378 = true; }); }); };
    P.forEach((g, id) => {
      g.p.forEach((c, k) => { const b = g.p.get(k - 1); if (b && !junto(c, b) && Math.hypot(b.pc.ps.x - c.pc.ps.x, b.pc.ps.z - c.pc.ps.z) < 0.3) une(c, b); });
      const T = tanques().filter((t) => t.o.edificioId === id && t.def.serve !== false && !(t.pc && t.pc.portas.some((p) => p.lig && uDe(p.pt) === 'sai'))).sort((a, b) => b.y - a.y)[0], alto = g.p.size ? g.p.get(Math.max(...g.p.keys())) : null;
      if (T && alto && alto.pc.ps.y < T.y) { R.topo.push({ T, c: alto }); alto.pc.portas.concat(T.pc ? T.pc.portas.filter((p) => uDe(p.pt) === 'sai') : []).forEach((p) => { if (!p.lig) p.emb378 = true; }); }
      g.r.forEach((r) => { const k = r.pc.o.edificio.andar, c = g.p.get(k); if (!c) return; une(r, c); const q = id + '/' + k; if (!R.ramais.has(q)) R.ramais.set(q, r); });
    });
  }
  /** ramal do andar para a peça do banheiro que não tem cano encaixado (só água fria) */
  const ramalDe = (ap) => { const o = ap.o; return R.ramais && R.ramais.size && o.edificioId && o.edificio && !(o.agua378 && o.agua378.de) && !ap.def.tanque ? R.ramais.get(o.edificioId + '/' + o.edificio.andar) || null : null; };
  const pontaEmb = (c) => ({ peca: c.pc, w: [c.pc.ps.x, c.pc.ps.y, c.pc.ps.z], n: [0, -1, 0], pt: { id: 'emb', dn: c.dn } });

  /** ponto de água que alimenta a entrada de uma caixa (ou a sucção de uma bomba) só pode ser da rua: sem isto, o ponto que enche a caixa puxava a água da própria caixa */
  function pontosDaRua() {
    R.canos.forEach((c) => { if (papel(c.pc) !== 'ponto_agua') return; c.daRua = false; const fila = [c.pc], visto = new Set([c.id]); while (fila.length && !c.daRua) { const pc = fila.pop(); pc.portas.forEach((p) => { if (!p.lig || visto.has(p.lig.peca.id)) return; const id = p.lig.peca.id, ap = R.ap.get(id), u = uDe(p.lig.pt); visto.add(id); if (ap) { if ((u === 'entra' && ap.def.tanque) || u === 'succao') c.daRua = true; } else if (R.canos.has(id)) fila.push(p.lig.peca); }); } });
  }
  /* ═════════════ esgoto: quem recebe de quem ═════════════ */
  function ligarEsgoto() {
    const U = W('UndergroundSewageSystem'), map = R.map; R.tubos.clear(); R.aps.forEach((a) => { a.jus = null; a.ramal = null; });
    const objs = map.objects || [], tubos = objs.filter((o) => o.tipo === 'esgoto_tubo'); if (!U || !tubos.length) { ordenar(); return; }
    tubos.forEach((o) => { const P = U.pontosMundo ? U.pontosMundo(o) : [], e = o.esgoto || {}, dn = +e.dn || 100; let L = 0, dy = 0; for (let i = 1; i < P.length; i++) { L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y, P[i].z - P[i - 1].z); dy += Math.max(0, P[i - 1].y - P[i].y); } const g = guardado(map, o.id, 'c');
      const inc = L ? dy / L : 0; R.tubos.set(o.id, { o, id: o.id, P, dn, L: Math.max(0.1, L), V: area(dn) * Math.max(0.1, L) * 1000, q: g != null ? g : 0, ent: 0, vaz: 0, jus: null, vel: cl(0.6 + 4 * Math.sqrt(inc), 0.6, 4.5), linha: 'esgoto' }); });
    /* o grafo da rede (declividade, alturas e caixas) já existe: cada caminho dá as ligações peça → tubo → caixa → tubo … */
    let G = null; try { G = U.grafo(map); } catch (e) { G = null; }
    const no = (id) => R.tubos.get(id) || R.ap.get(id) || null;
    ((G && G.pecas) || []).forEach((p) => { const a = R.ap.get(p.id), c = p.caminho || []; if (a && c.length) a.jus = no(c[0]); for (let i = 0; i + 1 < c.length; i++) { const x = no(c[i]), y = no(c[i + 1]); if (x && y && !x.jus) x.jus = y; } });
    /* trechos que não têm aparelho antes (ligação entre caixas) e aparelhos com ramal próprio que não estão na lista das peças sanitárias */
    const EQ = U.EQ || {}, eqs = R.aps.filter((a) => a.def.esgoto);
    R.tubos.forEach((t) => { const f = t.P[t.P.length - 1], i0 = t.P[0]; if (!f) return; const e = t.o.esgoto || {}; if (e.de && e.de.peca) { const a = R.ap.get(e.de.peca); if (a && !a.jus) a.jus = t; }
      if (!t.jus) { const q = eqs.filter((a) => Math.hypot(a.x - f.x, a.z - f.z) <= ((EQ[a.o.tipo] || {}).raio || 0.4) + 0.3 && f.y <= a.y + 0.5)[0]; if (q) t.jus = q; else if (e.para && e.para.tubo) t.jus = no(e.para.tubo); }
      eqs.forEach((a) => { if (!a.jus && a !== t.jus && Math.hypot(a.x - i0.x, a.z - i0.z) <= ((EQ[a.o.tipo] || {}).raio || 0.4) + 0.3 && a.o.tipo !== 'rede_publica') a.jus = t; }); });
    /* peça de parede (bancada, lavatório, mictório): a água desce primeiro pelo ramal embutido e dele cai no tubo */
    R.tubos.forEach((t) => { const e = t.o.esgoto || {}, a = e.ramalDe && R.ap.get(e.ramalDe), b = a && e.para && no(e.para.tubo); if (b && b !== t) { t.jus = b; a.jus = t; } });
    /* ligação dita no próprio tubo (para.tubo) vale mais que a do tubo mais próximo, quando ele começa ou passa ali */
    R.tubos.forEach((t) => { const e = t.o.esgoto || {}, b = !e.ramalDe && e.para && e.para.tubo && R.tubos.get(e.para.tubo), f = t.P[t.P.length - 1]; if (b && b !== t && b !== t.jus && f && b.P.some((q, i) => { const r = b.P[i + 1] || q, dx = r.x - q.x, dz = r.z - q.z, L2 = dx * dx + dz * dz, k = L2 ? cl(((f.x - q.x) * dx + (f.z - q.z) * dz) / L2, 0, 1) : 0; return Math.hypot(f.x - q.x - dx * k, f.z - q.z - dz * k) < 0.36; })) t.jus = b; });
    /* tanque de duas cubas: um ramal por ralo, a água se divide */
    R.aps.forEach((a) => { a.jusN = null; }); R.tubos.forEach((t) => { const e = t.o.esgoto || {}, a = e.de && e.de.peca && !e.ramalDe && R.ap.get(e.de.peca); if (!a || !a.jus || a.jus === t || (a.jus.o.esgoto || {}).ramalDe || !R.tubos.has(a.jus.id)) return; (a.jusN = a.jusN || [a.jus]).push(t); });
    ordenar();
  }
  /** montante → jusante (uma passada por passo leva a água adiante) */
  function ordenar() {
    const nos = [...R.tubos.values(), ...R.aps.filter((a) => a.def.esgoto || a.jus)], prof = new Map(); const p = (n, v) => { if (prof.has(n)) return prof.get(n); if (v.has(n)) { n.jus = null; return 0; } v.add(n); const r = n.jus ? 1 + p(n.jus, v) : 0; prof.set(n, r); return r; };
    nos.forEach((n) => p(n, new Set())); R.ordem = nos.sort((a, b) => prof.get(b) - prof.get(a));
  }
  /** canos de esgoto encaixados (sifão, ralo, joelho, junção…): distância de cada peça até a saída, para a água saber para que lado descer */
  function distEsgoto() {
    const fila = []; R.canos.forEach((c) => { c.dist = Infinity; }); if (!R.pcDe) return;
    R.canos.forEach((c) => { if (!c.desce) return; const m = papel(c.pc); if (m === 'saida_esgoto' || c.pc.portas.some((p) => p.lig && R.ap.get(p.lig.peca.id) && uDe(p.lig.pt) === 'recebe')) { c.dist = 0; fila.push(c); } });
    if (!fila.length) R.canos.forEach((c) => { if (c.desce) { const l = c.pc.portas.filter((p) => !p.lig); if (l.length) { const y = Math.min(...l.map((p) => p.w[1])); c.livreY = y; } } });
    R.canos.forEach((c) => {   /* ponta de cano encostada num tubo de esgoto ou numa caixa: desemboca ali */
      c.saiPara = null; if (c.linha !== 'esgoto' && c.linha !== 'pluvial') return; const lv = c.pc.portas.filter((p) => !p.lig); if (!lv.length) return; let b = null, bd = 0.32;
      R.tubos.forEach((t) => { const i0 = t.P[0]; if (!i0) return; lv.forEach((p) => { const d = Math.hypot(p.w[0] - i0.x, p.w[1] - i0.y, p.w[2] - i0.z); if (d < bd) { bd = d; b = t; } }); });
      if (!b) R.aps.forEach((a) => { if (!a.def.esgoto && !a.def.recebe) return; lv.forEach((p) => { const d = Math.hypot(p.w[0] - a.x, p.w[2] - a.z); if (d < 0.75 && p.w[1] < a.y + 0.6 && p.w[1] > a.y - 2.4 && d < bd + 0.45) { bd = d; b = a; } }); });
      if (b) { c.saiPara = b; if (c.dist !== 0) { c.dist = 0; fila.push(c); } }
    });
    const livres = [...R.canos.values()].filter((c) => c.desce && c.livreY != null).sort((a, b) => a.livreY - b.livreY); if (!fila.length && livres[0]) { livres[0].dist = 0; fila.push(livres[0]); }
    while (fila.length) { const c = fila.shift(); c.pc.portas.forEach((p) => { const q = p.lig && R.canos.get(p.lig.peca.id); if (q && q.dist === Infinity) { q.dist = c.dist + 1; q.prox = c; fila.push(q); } }); }
  }

  /** boiler que abastece a água quente de um aparelho sem cano encaixado */
  function boilerDe(ap) { if (ap.origemQ !== undefined) return ap.origemQ; let b = null, bd = 40; R.aps.forEach((t) => { if (!t.def.quente || !t.comps.boiler || (ap.o.edificioId && t.o.edificioId !== ap.o.edificioId)) return; const d = Math.hypot(t.x - ap.x, t.z - ap.z); if (d < bd) { bd = d; b = t; } }); ap.origemQ = b; return b; }
  /* ═════════════ de onde vem a água de um aparelho sem cano encaixado ═════════════ */
  function origemDe(ap) {
    if (ap.origem !== undefined) return ap.origem; const op = ap.o.agua378 || {}, map = R.map; let r = null;
    if (op.de === 'rua') r = null; else if (op.de && R.ap.get(op.de)) r = R.ap.get(op.de);
    else if (!ap.def.tanque || ap.def.serveDe) {
      const T = tanques().filter((t) => t !== ap && t.def.serve !== false && (!t.def.serveSe || t.def.serveSe(t)) && (t.o.agua378 || {}).serve !== false), pr = ap.o.edificioId, mesmo = pr ? T.filter((t) => t.o.edificioId === pr && t.y > ap.y + 0.3) : [];
      const cand = mesmo.length ? mesmo : T.filter((t) => t.y > ap.y + 1 && Math.hypot(t.x - ap.x, t.z - ap.z) < 30); cand.sort((a, b) => (mesmo.length ? b.y - a.y : Math.hypot(a.x - ap.x, a.z - ap.z) - Math.hypot(b.x - ap.x, b.z - ap.z))); r = cand[0] || null;
    }
    void map; ap.origem = r; return r;
  }
  const compTanque = (t) => t.comps[t.def.tanque] || t.lista[0];
  const portaDe = (ap, u) => { const pc = ap.pc; if (!pc) return null; return pc.portas.find((p) => uDe(p.pt) === u && p.lig) || null; };
  const temPorta = (ap, u) => !!portaDe(ap, u);

  /* ═════════════ leitura do estado (torneiras, registros, tampões) ═════════════ */
  const aberto = (o, ch, pad) => { const a = o.abertos; return a && Object.prototype.hasOwnProperty.call(a, ch) ? !!a[ch] : !!pad; };
  const passa = (pc) => { const m = papel(pc); if (/^registro/.test(m)) return aberto(pc.o, 'registro364', !(pc.f && pc.f.fechado378)); return !ehTampao(m) || aberto(pc.o, 'tampao380', false); };   /* [380ª V8] o tampão sai com o E e a água passa por ali */
  const ehTampao = (m) => m === 'tampao' || m === 'plug';
  /** [380ª V8] Registro de limpeza da caixa. DEFEITO relatado: "abri diversos registros e torneiras, porém não saiu água". CAUSA (parte dela): a limpeza tinha
   *  dois registros em série, o da própria caixa (menu do E na caixa, nasce fechado) e o que está no cano; abrir só o do cano não adiantava e nada dizia isso.
   *  Agora, havendo registro no cano, é ele que manda: aberto por alguém, a água passa; o comando no menu da caixa gira esse mesmo registro. */
  const abertoPorAlguem = (c) => !!(c.pc.o.abertos && c.pc.o.abertos.registro364 === true);
  const limpezaAberta = (t) => aberto(t.o, 'limpeza378', false) || !!(t.regLimpeza && t.regLimpeza.length && t.regLimpeza.every(abertoPorAlguem));
  const limpezaLigada = (t) => { const L = t.regLimpeza || []; return L.length ? L.every(abertoPorAlguem) : aberto(t.o, 'limpeza378', false); };   /* o que o comando mostra */
  function alternaLimpeza(t) { const ab = !limpezaLigada(t), L = t.regLimpeza || []; if (A380().alterna && aberto(t.o, 'limpeza378', false) !== ab) A380().alterna(t.o, 'limpeza378'); L.forEach((c) => { if (abertoPorAlguem(c) !== ab) { A380().gravarObj(c.pc.o, { abertos: Object.assign({}, c.pc.o.abertos || {}, { registro364: ab }) }); if (A380().refaz) A380().refaz(c.pc.o); } }); return ab; }
  const A380 = () => window.Agua378;
  /** registros no cano que sai da limpeza (até a primeira ponta, torneira ou outra caixa) */
  function registrosDaLimpeza() {
    R.aps.forEach((a) => { a.regLimpeza = null; if (!a.pc) return; const p0 = a.pc.portas.find((p) => p.lig && uDe(p.pt) === 'limpeza'); if (!p0) return; const L = [], fila = [p0.lig.peca], visto = new Set([a.pc.id, p0.lig.peca.id]);
      while (fila.length && visto.size < 60) { const pc = fila.shift(), c = R.canos.get(pc.id); if (!c) continue; if (/^registro/.test(papel(pc))) { L.push(c); continue; } pc.portas.forEach((p) => { if (p.lig && !visto.has(p.lig.peca.id)) { visto.add(p.lig.peca.id); fila.push(p.lig.peca); } }); } a.regLimpeza = L; });
  }

  /* ═════════════ um passo ═════════════ */
  const ENVASE = [];   /* pedidos que vão pelos canos neste passo */
  const API = {
    cfg, LINHA, aberto, num, cl, mundo,
    /** pede Q litros por segundo da linha; entrega(L) recebe o que chegou */
    pede(ap, linha, Q, entrega, dt) { if (Q > 0) ap.ped.push({ ap, linha, v: Q * dt, entrega, q: Q }); },
    /** manda L litros para o esgoto (ou para a linha dada) */
    drena(ap, L, linha) { if (L > 0) { ap.dr += L; if (linha) ap.drLinha = linha; } },
    /** passa até v litros de um compartimento para outro; devolve o que passou */
    move(a, b, v) { const m = Math.max(0, Math.min(v, a ? a.q : v, b ? b.V - b.q : v)); if (a) a.q -= m; if (b) b.q += m; return m; },
  };
  function embutido(p) {
    const ap = p.ap, B = p.linha === 'quente' ? boilerDe(ap) : null; let v = p.v;
    if (B) { const c = B.comps.boiler; v = Math.min(v, Math.max(0, c.q - c.V * 0.05)); c.q -= v; c.vaz -= v; ap.seca[p.linha] = v < p.v * 0.02; if (v > 0) p.entrega(v); return v; }
    const T = origemDe(ap);
    if (T) { const c = compTanque(T), morto = (c.s.saida || 0.02) * c.V; const reg = T.def.saidaAberta ? T.def.saidaAberta(T) : true; v = reg ? Math.min(v, Math.max(0, c.q - morto)) : 0; c.q -= v; c.vaz -= v; }
    else if (cfg().ruaAberta === false || (R.map.agua378 && R.map.agua378.rua === false)) v = 0; else R.tot.rua += v;
    ap.seca[p.linha] = v < p.v * 0.02; if (v > 0) p.entrega(v); return v;
  }
  /** ralo logo abaixo de uma ponta que pinga: a água cai nele, não no chão */
  const ralos = () => R.ralos || (R.ralos = [...R.canos.values()].filter((c) => papel(c.pc) === 'ralo'));
  function raloSob(w) {
    if (!R.sob) R.sob = new Map(); const ch = Math.round(w[0] * 40) + ',' + Math.round(w[1] * 10) + ',' + Math.round(w[2] * 40); let r = R.sob.get(ch); if (r !== undefined) return r; r = null; let bd = 0.34;
    const v = (x, y, z, q) => { const d = Math.hypot(x - w[0], z - w[2]); if (d < bd && w[1] > y - 0.05 && w[1] - y < 3.4) { bd = d; r = q; } };
    ralos().forEach((c) => v(c.pc.ps.x, c.pc.ps.y, c.pc.ps.z, c)); R.aps.forEach((a) => { if (/^(ralo_sifonado|grelha-canaleta368)$/.test(a.o.tipo)) v(a.x, a.y, a.z, a); }); R.sob.set(ch, r); return r;
  }
  const cai = (w, v) => { const r = raloSob(w); if (r) r.ent = (r.ent || 0) + v; else R.tot.chao += v; };
  /** Percorre os canos a partir das fontes. cheio: só enche (estado inicial). Devolve os litros que andaram. */
  function onda(dt, cheio) {
    if (!R.canos.size) return 0; const TK = ++R.tk, H = W('Hidraulica364'), F = []; let andou = 0;
    const PED = new Map(); ENVASE.forEach((p) => { const k = p.ramal ? p.ramal.id : p.ap.id + '|' + p.linha; (PED.get(k) || PED.set(k, []).get(k)).push(p); });
    /* fontes: caixas (porta 'sai'), pontos de água da rua ou da casa */
    R.aps.forEach((t) => { if (!t.def.tanque || !t.pc) return; const c = compTanque(t); t.pc.portas.forEach((p) => { const up = uDe(p.pt); if (up !== 'sai' && up !== 'limpeza') return; if (up === 'limpeza' && (!p.lig || !limpezaAberta(t))) return;   /* sem cano na limpeza: a própria caixa escoa (js/agua-378-tipos.js) */ if (t.def.portaAberta && !t.def.portaAberta(t, p)) return; const y0 = mundo(t, [0, (c.s.y0 || 0), 0])[1], y1 = mundo(t, [0, (c.s.y1 || 1), 0])[1], y = y0 + (y1 - y0) * (c.q / c.V), morto = up === 'limpeza' ? 0 : (p.pt.morto != null ? p.pt.morto : c.s.saida || 0.02) * c.V; const disp = Math.max(0, c.q - morto); if (disp <= 1e-6) return; if (p.lig) F.push({ p: p.lig, q: cheio ? 1e9 : Math.min(disp, vazaoCano(p.pt.dn) * dt), y, tira: (v) => { if (!cheio) { c.q -= v; c.vaz -= v; } } }); else if (!cheio && !p.emb378) { const v = Math.min(disp, vazaoCano(p.pt.dn) * 0.5 * dt); c.q -= v; cai(p.w, v); andou += v; R.livres.push({ w: p.w, n: p.n, dn: p.pt.dn, q: v / dt, linha: c.s.linha || 'fria' }); } }); });
    R.canos.forEach((c) => { const pc = c.pc; if (papel(pc) !== 'ponto_agua' || !aberto(pc.o, 'registro364', false) || !pc.portas[0]) return; const op = pc.o.agua378 || {}, T = op.de === 'rua' || (c.daRua && !op.de) ? null : op.de && R.ap.get(op.de) || (op.de ? null : tanques().filter((t) => t.def.serve !== false && t.y > pc.ps.y + 1 && Math.hypot(t.x - pc.ps.x, t.z - pc.ps.z) < 30 && (!pc.o.edificioId || t.o.edificioId === pc.o.edificioId)).sort((a, b) => b.y - a.y)[0] || null);
      const ct = T && compTanque(T), sec = !T && (cfg().ruaAberta === false || (R.map.agua378 && R.map.agua378.rua === false)); if (sec) return; const disp = ct ? Math.max(0, ct.q - (ct.s.saida || 0.02) * ct.V) : 1e9; if (disp <= 1e-6) return;
      F.push({ p: pc.portas[0], q: cheio ? 1e9 : Math.min(disp, vazaoCano(pc.portas[0].pt.dn) * dt), y: ct ? T.y + 2 : pc.ps.y + 25, self: true, tira: (v) => { if (cheio) return; if (ct) { ct.q -= v; ct.vaz -= v; } else R.tot.rua += v; } }); });
    (R.topo || []).forEach(({ T, c }) => { const ct = compTanque(T), disp = Math.max(0, ct.q - (ct.s.saida || 0.02) * ct.V); if (disp <= 1e-6 || (T.def.saidaAberta && !T.def.saidaAberta(T))) return; F.push({ p: pontaEmb(c), q: cheio ? 1e9 : Math.min(disp, vazaoCano(c.dn) * dt), y: T.y + 1, tira: (v) => { if (!cheio) { ct.q -= v; ct.vaz -= v; } } }); });
    F.sort((a, b) => b.y - a.y);
    const roda = (f) => {
      const fila = [[f.p.peca, f.self ? null : f.p, null]], dem = [];
      for (let i = 0; i < fila.length; i++) {
        const [pc, ent, pai] = fila[i], ap = R.ap.get(pc.id);
        if (ap) {   /* aparelho: atende quem pediu nesta porta */
          const u = ent ? uDe(ent.pt) : 'fria'; if (ap.def.bomba && u === 'succao') { ap.est.succao = f; ap.est.succaoPai = pai; continue; }
          (PED.get(ap.id + '|' + u) || (u === 'entra' ? PED.get(ap.id + '|fria') : null) || []).forEach((p) => { if (!p.ok) dem.push({ v: p.v, pai, entrega: p.entrega, p }); }); continue;
        }
        const c = R.canos.get(pc.id); if (!c || c.tk === TK) continue; c.tk = TK; c.pai = pai; c.ent = ent;
        if (ent && ent.w[1] > f.y + 0.05) { c.tk = 0; continue; }   /* a água não sobe acima do nível de onde veio */
        const m = papel(pc); if (m === 'retencao' && ent && ent.pt.id === 'b') continue;
        if (c.q < c.V * 0.998) { const v = Math.min(f.q, c.V - c.q); c.q += v; f.q -= v; f.tira(v); c.vaz += v; for (let a = pai; a; a = a.pai) a.vaz += v; andou += v; if (c.q < c.V * 0.998) continue; }
        if (!passa(pc)) continue;
        if (ehTampao(m)) { if (!cheio && ent) dem.push({ v: vazaoCano(ent.pt.dn) * 0.6 * dt, pai: c, entrega: (v) => { cai(ent.w, v); R.livres.push({ w: ent.w, n: ent.n.map((x) => -x), dn: ent.pt.dn, q: v / dt, linha: c.linha }); } }); continue; }   /* [380ª V8] sem o tampão, a boca do cano fica livre */
        if (m === 'torneira') { if (!cheio && aberto(pc.o, 'torneira', false)) dem.push({ v: 0.17 * dt, pai: c, entrega: (v) => { const b = H.boca ? H.boca(pc) : ent.w; cai(b, v); R.livres.push({ w: b, n: [0, -1, 0], dn: 20, q: v / dt, linha: c.linha, jato: true }); } }); continue; }
        if (R.emb && R.emb.size) { (R.emb.get(pc.id) || []).forEach((b) => fila.push([b.pc, pontaEmb(b), c])); (PED.get(pc.id) || []).forEach((p) => { if (!p.ok) dem.push({ v: p.v, pai: c, entrega: p.entrega, p }); }); }
        pc.portas.forEach((p) => { if (p === ent) return; if (p.lig) fila.push([p.lig.peca, p.lig, c]); else if (!cheio && ent && !p.pt.cap && !p.emb378) dem.push({ v: vazaoCano(p.pt.dn) * 0.6 * dt, pai: c, livre: p, entrega: (v) => { cai(p.w, v); R.livres.push({ w: p.w, n: p.n, dn: p.pt.dn, q: v / dt, linha: c.linha }); } }); });
      }
      const tot = dem.reduce((s, d) => s + d.v, 0); if (!tot || f.q <= 1e-9) { dem.forEach((d) => { if (d.p && f.q <= 1e-9) d.p.falta = true; }); return; }
      const k = Math.min(1, f.q / tot); dem.forEach((d) => { const v = d.v * k; if (v <= 0) return; f.q -= v; f.tira(v); if (d.p) d.p.ok = true; d.entrega(v); for (let a = d.pai; a; a = a.pai) a.vaz += v; andou += v; });
    };
    F.forEach(roda);
    /* bombas: puxam da caixa ligada na sucção e empurram na descarga, acima do nível de onde veio */
    R.aps.forEach((b) => { if (!b.def.bomba || !b.pc) return; const s = b.est.succao || (b.def.succaoDe ? b.def.succaoDe(b) : null); b.est.succao = null; { const cb = b.comps.corpo; if (s && cb && cb.q < cb.V && !cheio) { const v = Math.min(cb.V - cb.q, s.q, 0.6 * dt); cb.q += v; s.q -= v; s.tira(v); andou += v; } }   /* escorva: o corpo da bomba enche antes de empurrar */ if ((!b.est.ligada && !cheio) || !s || s.q <= 1e-9) { b.est.vazao = 0; return; }   /* mapa aberto agora: o recalque e a rede de incêndio já estavam cheios */ const d = b.pc.portas.find((p) => uDe(p.pt) === 'descarga' && p.lig); if (!d) return; let tirou = 0; const f = { p: d.lig, q: cheio ? 1e9 : Math.min(s.q, b.def.bomba(b) * dt), y: b.y + 200, tira: (v) => { tirou += v; s.tira(v); for (let a = b.est.succaoPai; a; a = a.pai) a.vaz += v; } }; roda(f); b.est.vazao = dt ? tirou / dt : 0; });
    ENVASE.forEach((p) => { p.ap.seca[p.linha] = !p.ok; });
    if (!cheio && dt) andou += esvazia(TK, dt);
    return andou;
  }
  /** canos que não receberam água neste passo: com uma saída aberta mais baixa, esvaziam por ela */
  function esvazia(TK, dt) {
    let andou = 0; const semAgua = []; R.canos.forEach((c) => { if (c.tk !== TK && !c.desce && c.q > 1e-6) semAgua.push(c); }); if (!semAgua.length) return 0;
    const visto = new Set(), S = { has: (c) => c.tk !== TK && !c.desce };   /* os canos vazios também contam: a água do ladrão atravessa o cano seco até a ponta */
    semAgua.forEach((c0) => { if (visto.has(c0)) return; const gr = [], pil = [c0], sai = []; visto.add(c0); c0.pai = null;
      while (pil.length) { const c = pil.pop(); gr.push(c); const m = papel(c.pc); if (m === 'torneira' && aberto(c.pc.o, 'torneira', false)) sai.push({ y: c.pc.portas[0].w[1], c, jato: true, w: c.pc.portas[0].w, n: [0, -1, 0], dn: 20 }); if (!passa(c.pc)) continue;
        if (ehTampao(m)) { const p = c.pc.portas[0]; if (p) sai.push({ y: p.w[1], c, w: p.w, n: p.n.map((x) => -x), dn: p.pt.dn }); }
        c.pc.portas.forEach((p) => { if (!p.lig) { if (ehTampao(m)) return; if (m !== 'torneira' && m !== 'ponto_agua' && !p.pt.cap && !p.emb378) sai.push({ y: p.w[1], c, w: p.w, n: p.n, dn: p.pt.dn }); return; } const q = R.canos.get(p.lig.peca.id); if (q && S.has(q) && !visto.has(q) && passa(q.pc)) { visto.add(q); q.pai = c; pil.push(q); } const ap = R.ap.get(p.lig.peca.id); if (ap && ap.def.recebe && !/^(sai|dreno)$/.test(uDe(p.lig.pt))) sai.push({ y: p.w[1], c, ap, w: p.w, n: p.n, dn: p.pt.dn });   /* pelo ladrão a água só sai: com o cano deitado, na mesma altura, ela voltava para dentro da cisterna */ }); }
      if (!sai.length) return; sai.sort((a, b) => a.y - b.y); const s = sai[0], vMax = Math.max(0.25, gr.reduce((x, c) => x + Math.max(0, c.q - c.V), 0) * 2) * dt; let v = vMax; gr.sort((a, b) => b.pc.ps.y - a.pc.ps.y);
      gr.forEach((c) => { if (v <= 0 || c.pc.ps.y < s.y - 0.06) return; const t = Math.min(v, c.q); c.q -= t; v -= t; andou += t; c.vaz += t; }); const saiu = vMax - v; if (saiu > 1e-9) { for (let c = s.c; c; c = c.pai) if (c.q < 1e-6) c.vaz += saiu; if (s.ap && s.ap.def.recebe(s.ap, saiu)) return; if (!s.ap && !s.jato && s.c.saiPara) { s.c.saiPara.ent = (s.c.saiPara.ent || 0) + saiu; return; } cai(s.w, saiu); R.livres.push({ w: s.w, n: s.n, dn: s.dn, q: saiu / dt * 0.6, linha: s.c.linha, jato: s.jato }); } });
    return andou;
  }
  /** esgoto: cada nó entrega ao de baixo o que o tempo de percurso deixa passar */
  function escoar(dt) {
    let andou = 0; R.transborda.clear();
    R.aps.forEach((a) => {
      if (a.dr <= 0) return; let v = a.dr; a.dr = 0; andou += v; a.q += v;
      /* saída encaixada em canos soltos (sifão, joelho, ralo…): vai de peça em peça */
      const p = a.pc && a.pc.portas.find((x) => uDe(x.pt) === 'dreno' && x.lig), c = p && R.canos.get(p.lig.peca.id); if (c) { c.q += v; c.vaz += v; return; }
      if (a.jusN) a.jusN.forEach((t) => { t.ent = (t.ent || 0) + v / a.jusN.length; }); else if (a.jus) a.jus.ent = (a.jus.ent || 0) + v; else if (a.def.infiltra) R.tot.jardim += v; else R.tot.esgoto += v;
    });
    /* canos de esgoto encaixados */
    ralos().forEach((c) => { if (c.ent > 0) { c.q += c.ent; c.vaz += c.ent; andou += c.ent; c.ent = 0; } });
    [...R.canos.values()].filter((c) => c.desce && c.q > 1e-7).sort((a, b) => a.dist - b.dist).forEach((c) => {
      const s = c.q * (1 - Math.exp(-dt * 1.2 / c.L)); if (s < 1e-9) { c.q = 0; return; } if (!passa(c.pc)) return; const J = c.prox && c.prox.V - c.prox.q > 0 ? c.prox : null, m = papel(c.pc);
      if (c.prox && !J) return; c.q -= s; c.vaz += s; andou += s;
      if (J) J.q += s; else if (c.saiPara) c.saiPara.ent = (c.saiPara.ent || 0) + s; else { const l = c.pc.portas.find((p) => p.lig && R.ap.get(p.lig.peca.id) && uDe(p.lig.pt) === 'recebe'), livre = m !== 'saida_esgoto' && c.pc.portas.filter((p) => !p.lig).sort((x, y) => x.w[1] - y.w[1])[0]; if (l) { const ap = R.ap.get(l.lig.peca.id); ap.ent = (ap.ent || 0) + s; } else if (livre) { cai(livre.w, s); R.livres.push({ w: livre.w, n: livre.n, dn: livre.pt.dn, q: s / dt, linha: c.linha }); } else R.tot.esgoto += s; }
    });
    R.ordem.forEach((n) => {
      const ent = n.ent || 0; n.ent = 0;
      if (n.def) {   /* caixa, fossa, filtro, poço: segura até o nível da saída e passa o que sobra */
        if (!n.def.esgoto) return; const s = n.def.esgoto(n, ent, dt); andou += ent + s; n.q += s; if (s > 0) { if (n.jus) n.jus.ent = (n.jus.ent || 0) + s; else R.tot.esgoto += s; } return;
      }
      n.q += ent; n.vaz += ent; if (n.q < 1e-7) { n.q = 0; return; } const J = n.jus, cheio = J && J.def && J.def.cheia && J.def.cheia(J); let s = cheio ? 0 : n.q * (1 - Math.exp(-dt * n.vel / n.L)); if (s < 1e-6 && n.q < 1e-4) s = n.q;
      n.q -= s; andou += s; n.vaz += s; if (J) J.ent = (J.ent || 0) + s; else if ((n.o.esgoto || {}).infiltra) R.tot.jardim += s; else R.tot.esgoto += s; if (n.q > n.V) { R.transborda.add(n); R.tot.chao += n.q - n.V; n.q = n.V; }
    });
    return andou;
  }
  /** botões "encher" e "esvaziar": 6 segundos de ponta a ponta, em qualquer velocidade. O nível vai para onde foi mandado mesmo que o ralo ou a boia
   *  estejam abertos, fica 1,5 s ali para dar tempo de ver, e a peça volta a se comportar sozinha. */
  function manual(dtR) {
    let andou = 0; R.aps.forEach((a) => a.lista.forEach((n) => {
      if (!n.man) { if (n.mf != null) { n.mf = null; n.seg = 0; } return; } if (n.mf == null || n.ms !== n.man) { n.mf = cl(n.q / n.V, 0, 1); n.ms = n.man; n.seg = 0; }
      n.mf = cl(n.mf + Math.sign(n.man) * dtR / 6, 0, 1); const t = n.mf * n.V - n.q;
      if (n.man > 0 && t > 0) { n.q += t; n.vaz += t; if (!a.def.foraConta) R.tot.pipa += t; andou += t; } else if (n.man < 0 && t < 0) { const v = -t; n.q -= v; n.vaz -= v; andou += v; if (a.def.foraConta) { /* rio, lago e estação de água: fora do balanço do prédio */ } else if (/^(lodo|gordura)$/.test(n.s.linha || '')) R.tot.pipa -= v; else if (a.def.esgoto) { if (a.jus) a.jus.ent = (a.jus.ent || 0) + v; else R.tot.esgoto += v; } else a.dr += v; }
      andou += 1e-5; if (n.mf <= 0 || n.mf >= 1) { n.seg = (n.seg || 0) + dtR; if (n.seg > 1.5) { n.man = 0; n.mf = null; n.seg = 0; } }
    })); return andou;
  }
  function passo(dt, dtR) {
    R.livres = []; R.canos.forEach((c) => { c.vaz = 0; }); R.tubos.forEach((t) => { t.vaz = 0; }); R.aps.forEach((a) => { a.ped.length = 0; a.q = 0; a.lista.forEach((n) => { n.vaz = 0; }); });
    let andou = 0; R.aps.forEach((a) => { if (a.def.passo) { const r = a.def.passo(a, dt, API); if (r) andou += r; } });
    ENVASE.length = 0; R.aps.forEach((a) => a.ped.forEach((p) => { const u = p.linha; const rm = temPorta(a, u) || (u === 'fria' && temPorta(a, 'entra')) ? null : u === 'fria' ? ramalDe(a) : null; if (rm) p.ramal = rm; if (rm || temPorta(a, u) || (u === 'fria' && temPorta(a, 'entra'))) ENVASE.push(p); else andou += embutido(p); }));
    andou += onda(dt, false); andou += escoar(dt); if (dtR) andou += manual(dtR);
    R.canos.forEach((c) => { if (c.hid && c.vaz > 0) c.pc.o.litros376 = +((+c.pc.o.litros376 || 0) + c.vaz).toFixed(4); c.vaz /= dt; }); R.tubos.forEach((t) => { t.vaz /= dt; }); R.aps.forEach((a) => { let v = a.q; a.lista.forEach((n) => { v += Math.abs(n.vaz); n.vaz /= dt; }); a.passou = (a.passou || 0) + v; a.q /= dt; });   /* passou: litros que já andaram pela peça */
    return andou;
  }

  /* ═════════════ relógio ═════════════ */
  function acordar() { quieto = 0; }
  /** assinatura barata do que faz a água começar a andar: torneiras, registros, tampões e aparelhos ligados */
  function sinal() { let s = 0; const h = (v) => { s = (s * 31 + v) | 0; }; R.aps.forEach((a) => { const ab = a.o.abertos; if (ab) for (const k in ab) h(ab[k] ? k.length * 7 + 1 : k.length); h(a.o.ligado ? 3 : 0); if (a.def.sinal) h(a.def.sinal(a) | 0); }); R.canos.forEach((c) => { const ab = c.pc.o.abertos; if (ab) for (const k in ab) h(ab[k] ? 5 : 2); }); return s; }
  let tAnt = 0, tRe = 0;
  function tique() {
    const t = performance.now(), dtR = Math.min(1, (t - tAnt) / 1000 || 0.2); tAnt = t; if (cfg().ativo === false) { if (R) { R = null; aviso(); } return; } if (document.hidden) return;
    const map = mapaAtivo(); if (!map) { R = null; return; }
    if (!R || R.map !== map || R.n !== (map.objects || []).length) { if (R && R.map === map && t - tRe < 700) return; tRe = t; if (R && R.map === map) guardar(); montar(map); quieto = 0; if (!R.aps.length && !R.tubos.size) { R.vazia = true; } aviso(); }
    if (R.vazia) return; R.t = (R.t || 0) + dtR; const H = W('Hidraulica364'); if (H && H.est && H.est.mapa === map && (H.est.ver378 || 0) !== R.verH) { ligarCanos(R.verH === -1 || R.verH == null); R.aps.forEach((a) => { a.origem = undefined; }); quieto = 0; }
    const s = sinal(); if (s !== R.sinal) { R.sinal = s; quieto = 0; }
    if (quieto > 4) return;
    /* "parada" vale 0, e 0 || 1 dava 1: a água seguia em tempo real. Parada, só os botões de encher e esvaziar mexem no nível. */
    const v0 = +cfg().vel, vel = cl(Number.isFinite(v0) ? v0 : 1, 0, 3600); let resta = dtR * vel, n = 0, and = 0; const passoMax = Math.max(0.25, resta / 12);
    if (!vel) { and = manual(dtR); R.andou = and; if (and > 1e-6) aviso(); return; }
    while (resta > 1e-6 && n < 12) { const d = Math.min(passoMax, resta); resta -= d; n++; and += passo(d, resta <= 1e-6 || n >= 12 ? dtR : 0); }   /* os botões de encher e esvaziar valem no último passo: o nível mostrado é o pedido */
    R.andou = and; if (and > 1e-6) { quieto = 0; if (t - tSalva > 30000) { tSalva = t; guardar(); } } else if (++quieto === 5) guardar();
    aviso();
  }
  const OUV = []; const aviso = () => OUV.forEach((f) => { try { f(R); } catch (e) { console.warn('[Agua378]', e); } });

  /* ═════════════ gravação (junto do mapa, sem alarde) ═════════════ */
  function guardar() {
    if (!R || !R.map || R.vazia) return; const n = {}, f = (v) => +v.toFixed(3); let k = 0;
    R.aps.forEach((a) => a.lista.forEach((c) => { const ini = c.V * (c.s.ini == null ? 1 : c.s.ini); if (Math.abs(c.q - ini) < Math.max(0.002, c.V * 0.002)) return; (n[a.id] = n[a.id] || {})[c.id] = f(c.q); k++; }));
    R.tubos.forEach((t) => { if (t.q > 0.01) { n[t.id] = Object.assign(n[t.id] || {}, { c: f(t.q) }); k++; } });
    const ids = [...R.canos.keys()], ch = ids.length ? ids.length + ':' + hash(ids.join('|')) : ''; let cs = ''; R.canos.forEach((c) => { cs += Math.round(cl(c.q / c.V, 0, 1) * 35).toString(36); });
    const semT = JSON.stringify({ n, c: cs, cs: ch }); if (semT === R.gravado) return; const antes = R.gravado; R.gravado = semT; if (!k && !cs && !antes) return;
    const novo = Object.assign({}, R.map.agua378 || {}, { v: 2, t: Date.now(), n, c: cs, cs: ch }); R.map.agua378 = novo; EG = { map: R.map, e: novo };
    try { localStorage.setItem(LSN(R.map), JSON.stringify({ t: novo.t, n, c: cs, cs: ch })); const L = Object.keys(localStorage).filter((x) => x.indexOf('agua378:') === 0); if (L.length > 12) { const m = L.map((x) => { try { return [x, +JSON.parse(localStorage.getItem(x)).t || 0]; } catch (e) { return [x, 0]; } }).sort((x, y) => x[1] - y[1]); for (let i = 0; i < L.length - 12; i++) localStorage.removeItem(m[i][0]); } } catch (e) { /* navegador sem espaço: fica só na memória do mapa */ }
  }

  /* ═════════════ para os outros módulos ═════════════ */
  const ap = (id) => (R && R.ap.get(id && id.id ? id.id : id)) || null;
  /** litros e fração de um compartimento (null se não houver simulação para o objeto) */
  function nivel(id, c) { const a = ap(id); if (!a || cfg().ativo === false) return null; const n = c ? a.comps[c] : a.lista[0]; return n ? n.q / n.V : null; }
  function definir(id, c, f) { const a = ap(id), n = a && (c ? a.comps[c] : a.lista[0]); if (!n) return false; const q0 = n.q; n.q = cl(f, 0, 1) * n.V; if (!a.def.foraConta) R.tot.pipa += n.q - q0; n.man = 0; n.mf = null; acordar(); return true; }
  function encher(id, c, dir) { const a = ap(id); if (!a) return false; (c ? [a.comps[c]] : a.lista).forEach((n) => { if (n && !n.s.fixo) n.man = dir; }); acordar(); return true; }
  /** aviso de um módulo de objeto: 'descarga' (litros), 'balde' (litros)… */
  function evento(o, nome, v) { const a = ap(o); if (!a || cfg().ativo === false) return false; (a.est.ev = a.est.ev || {})[nome] = v == null ? 1 : v; acordar(); return true; }
  /** vazão que passa agora numa peça (L/s) e litros dentro dela */
  const vazao = (id) => { const c = R && (R.canos.get(id) || R.tubos.get(id)); return c ? c.vaz : (ap(id) || {}).q || 0; };
  /** há água para o aparelho? (falso só quando a simulação viu que ele pediu e não veio) */
  const temAgua = (o, linha) => { const a = ap(o); return !a || cfg().ativo === false || !a.seca[linha || 'fria']; };

  setInterval(tique, 200);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); });
  window.addEventListener('pagehide', guardar);
  window.Agua378 = { cfg, gravarCfg, PADRAO, LINHA, REG, registrar, API, diam, area, vazaoCano, modelo, medidas, mundo, rede: () => R, ap, nivel, definir, encher, temAgua, evento, vazao, chuva, papel, uDe, passa, limpezaAberta, limpezaLigada, alternaLimpeza, compTanque, embutidos: () => (R && R.emb) || null, ralos: () => (R ? ralos() : []), arLigado: () => cfg().ar !== false, acordar, guardar, origemDe, ouvir: (f) => OUV.push(f), passo: (d, r) => { if (R) { const v = passo(d, r || 0); aviso(); return v; } return 0; }, refazer: () => { if (R) { const m = R.map; guardar(); montar(m); aviso(); } }, religar: () => { if (R) { ligarEsgoto(); ligarCanos(false); R.aps.forEach((a) => { a.origem = undefined; a.origemQ = undefined; a.est.ralo = undefined; a.est.tv = null; }); } }, _tique: tique };
})();
