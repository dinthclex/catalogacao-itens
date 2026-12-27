/* =====================================================================================================================
 * [212ª] ModularBuildingEngine — PRÉDIOS COMO AGRUPAMENTO DE PEÇAS INDIVIDUAIS (prompt 15, parte 1 — "Modular BIM").
 *
 * Pedido verbatim: "Sobre os arranha-céus e os edifícios, devem usar objetos do próprio cenário e suas ligações devem ser funcionais.
 * [...] Os edifícios, apesar de serem colocados tudo de uma vez, devem ser apenas agrupamentos, podendo excluir e manipular peças
 * individualmente. Atualmente, estão sendo tratados como um 'objeto único'." + prompt 15: "Cada andar, parede, porta, viga, pilar, duto de ar
 * e ralo de banheiro deve ser um objeto dinâmico e individual do próprio aplicativo [...] selecionar, modificar propriedades via Scriptable
 * SDK (ex: mudar o material de uma parede para vidro curvo), mover, ou excluir [...] reconstruindo o Grafo de Integridade e o Grafo
 * Elétrico/Hidráulico reativamente após a alteração."
 *
 * COMO FUNCIONA (resumo didático):
 *   • O tipo 'edificio-modular' é só o TOTEM de identificação do prédio (nome + slogan, na frente da entrada). Ele é o "controlador":
 *     ao ser colocado (ou ao converter um prédio monolítico antigo), GERA as peças com as funções normais do mapa — Mapping.addWall/
 *     addDoor/addWindow/addObject — exatamente como se a pessoa tivesse desenhado cada uma: lajes ('piso'), pilares, vigas, paredes de
 *     fachada (pele de vidro ou alvenaria com janelas), núcleo (escada de segurança com porta corta-fogo, poços dos elevadores, shaft
 *     técnico, sanitários), escadas, cabines de elevador, botoeiras, busway, prumadas de água e de dados, quadros de distribuição,
 *     luminárias, interruptores, tomadas, fancoils, dutos e difusores, vasos, mictórios, bancadas, ralos, divisórias e o reservatório.
 *   • Cada peça leva a etiqueta `edificioId` (id do totem) + `edificio: { andar, papel }`. NÃO usamos `grupoId` de propósito: arrastar UMA
 *     peça move só ela (manipulação individual); arrastar o TOTEM no 2D move o prédio inteiro (ver mapview.js, gancho `arrastar`).
 *   • Excluir/mover/alterar qualquer peça é o fluxo normal do app (Delete, painel, Scripts). Um "vigia" (Mapping.removeObject/removeWall
 *     + uma assinatura barata conferida 2×/s no 3D) refaz os GRAFOS do prédio:
 *       - INTEGRIDADE: laje do andar k fica de pé se o andar de baixo tem núcleo (paredes do núcleo = paredes de contraventamento) e pilares
 *         suficientes: capacidade = 0,55·(núcleo restante) + 0,45·(pilares restantes) ≥ 0,6, em cadeia desde o térreo. Sem apoio → aviso e,
 *         com a destruição ligada (PerformanceConfigManager.isDestructionEnabled) e o 3D aberto, COLAPSO: as peças acima caem (Tween,
 *         gravidade), viram entulho (blocos com física, ODFisica) e saem do mapa; o totem passa a mostrar o monte de entulho.
 *       - ELÉTRICO: a energia sobe pelo BUSWAY a partir do térreo; o quadro do andar k só fica energizado se os trechos 0…k existem. Cada
 *         quadro tem circuitos de verdade no sistema elétrico (el-app.js): Iluminação A/B (interruptores → luminárias, fio virtual),
 *         Tomadas (TUG 20 A) e Ar-condicionado (TUE bifásico) — apagar um trecho do busway apaga o andar de cima.
 *       - HIDRÁULICO: a água DESCE do reservatório da cobertura pela prumada (um trecho por andar); o andar k só tem água se o reservatório
 *         e os trechos k…N−1 existem e o ramal do sanitário existe → vasos/mictórios/pias "sem água" não dão descarga.
 *       - DADOS: o leito vertical de cabos sobe do térreo; sem ele, as tomadas RJ45 do andar ficam "sem link" (IP mostrado no óculos espião).
 *       - HVAC: cada difusor só sopra se o trecho de duto até o fancoil existe e o fancoil está energizado.
 *   • ELEVADORES: as cabines (peças 'elevador-cabine') andam de verdade no eixo Y (perfil trapezoidal, 1 m/s², 1,75–2,5 m/s), param no
 *     piso acabado de cada andar, abrem a porta de pavimento daquele andar e levam quem está dentro. Botoeira do andar chama a cabine
 *     mais próxima; o painel interno (clique dentro da cabine) lista os andares DESTE prédio.
 *   • PERSISTÊNCIA (prompt 15, item 4): as peças são entidades normais do mapa — exclusões e modificações individuais ficam gravadas no
 *     IndexedDB com o mapa (DB.saveMap, o mesmo "chunk" do mapa/região). A visibilidade dos andares fica em totem.modular.ocultos.
 *   • PAREDES CURVAS/VIDRO: parede.material ('vidro' | 'concreto' | 'drywall' | 'tijolo') e parede.curva (flecha do arco, m) — ver
 *     engine3d.js addWallBox, ParedesCurvas abaixo e Select().material()/curvar() em automation.js.
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 25). JavaScript global puro; sem dependências; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000;
  const E = 0.15;                   /* espessura da laje (m) — laje lisa protendida de edifício comercial ≈ 15–20 cm */
  const NUCLEO = { u0: -6.3, u1: 6.3, v0: -3.6, v1: 3.6 };
  const ESC = { u0: -6.3, u1: -3.7, lanes: [-5.6, -4.4], larg: 1.15 };       /* escada de segurança com 2 lances (tesoura) */
  const POCOS = [[-3.7, -1.3], [-1.3, 1.1]], SHAFT = [1.1, 2.7], VFRENTE = -1.2;   /* poços dos elevadores e shaft técnico (v de −3,6 a −1,2) */
  /* peças de parede/teto que não servem de chão (sem "degrau" fantasma no andar de cima nem ao lado da parede) */
  const SEM_TOPO = new Set(['difusor', 'luminaria', 'tomada', 'rede', 'interruptor', 'quadro', 'botoeira', 'fancoil', 'duto', 'ramal-agua']);
  /** Medidas do modelo (ObjDet) quando a chamada não deu — com forma 'retangulo' o objeto mantém exatamente estas medidas (sem a forma padrão do tipo). */
  function completar(tipo, e) { const d = OD.REG[tipo], md = d && d.modelos[e.modelo || d.padrao]; if (!md) return e; if (!e.modelo) e.modelo = d.modelos[e.modelo] ? e.modelo : d.padrao; if (e.largura == null) e.largura = md.w; if (e.profundidade == null) e.profundidade = md.d; if (e.altura == null) e.altura = md.h; return e; }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, tipo) => { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t); };

  // ─────────────────────────── parâmetros ───────────────────────────
  const USOS = {
    corporativo: { rotulo: 'Torre corporativa (escritórios)', fachada: 'vidro', cor: '#1e3a8a', nome: 'TORRE CORPORATIVA', escritorio: 'Escritórios (laje corporativa)' },
    hospital: { rotulo: 'Hospital', fachada: 'alvenaria', cor: '#dc2626', nome: 'HOSPITAL', escritorio: 'Enfermaria', parede: [236, 240, 243] },
    prefeitura: { rotulo: 'Prefeitura / paço municipal', fachada: 'alvenaria', cor: '#a16207', nome: 'PREFEITURA MUNICIPAL', escritorio: 'Atendimento ao cidadão', parede: [232, 222, 200] },
    residencial: { rotulo: 'Edifício residencial', fachada: 'alvenaria', cor: '#15803d', nome: 'RESIDENCIAL', escritorio: 'Apartamentos', parede: [230, 224, 214] },
    publico: { rotulo: 'Edifício público (delegacia / quartel)', fachada: 'alvenaria', cor: '#1e40af', nome: 'EDIFÍCIO PÚBLICO', escritorio: 'Salas operacionais', parede: [214, 219, 226] },
  };
  const BASE = { uso: 'corporativo', nome: '', slogan: '', andares: 8, largura: 30, profundidade: 22.5, mobiliados: 2, fachada: '', ang: 0, subsolos: 0 };
  /* [213ª] PERFIS DE GERAÇÃO: um uso pode trazer o seu próprio gerador (ex.: 'arranha-ceu' em od-arranha-ceu.js — subsolos, térreo com
     recepção, andares-tipo completos e cobertura com casa de máquinas). def = { uso: {rotulo, fachada, cor, nome, escritorio},
     norm(b, p), gerar(F) → { frente, nnuc, salas } }. Os grafos, os elevadores e o totem continuam sendo deste arquivo. */
  const GERADORES = {};
  function registrarGerador(uso, def) { GERADORES[uso] = def; if (def.uso) USOS[uso] = def.uso; }
  function norm(p) {
    const b = Object.assign({}, BASE, p || {}); if (!USOS[b.uso]) b.uso = 'corporativo';
    b.andares = Math.round(cl(+b.andares || 1, 1, 60)); b.largura = cl(+b.largura || 30, 22, 60); b.profundidade = cl(+b.profundidade || 22.5, 16, 45);
    b.mobiliados = Math.round(cl(+b.mobiliados || 0, 0, b.andares)); if (b.fachada !== 'vidro' && b.fachada !== 'alvenaria') b.fachada = USOS[b.uso].fachada;
    b.ang = +b.ang || 0; b.cx = +b.cx || 0; b.cy = +b.cy || 0; if (!b.nome) b.nome = USOS[b.uso].nome;
    b.subsolos = 0; const G = GERADORES[b.uso]; if (G && G.norm) G.norm(b, p || {});   /* [213ª] só os perfis com gerador próprio têm subsolos */
    return b;
  }
  const alt = (map) => (map && +map.alturaPiso) || 2.8;
  /** Local (u ao longo da largura, v ao longo da profundidade; +v = frente/entrada) → mundo do mapa. */
  const xf = (b) => { const c = Math.cos(b.ang), s = Math.sin(b.ang); return (u, v) => ({ x: r3(b.cx + u * c - v * s), y: r3(b.cy + u * s + v * c) }); };
  const paraLocal = (b, x, y) => { const c = Math.cos(b.ang), s = Math.sin(b.ang), dx = x - b.cx, dy = y - b.cy; return { u: dx * c + dy * s, v: -dx * s + dy * c }; };
  /** Escada: degraus de 17,5 cm (NBR 9077: espelho 16–18 cm) e piso de 28 cm → percurso de um lance. */
  const lance = (H) => { const n = Math.max(8, Math.round(H / 0.175)); return { n, run: r3(n * 0.28) }; };

  /** Retângulo − buracos → poucos retângulos (grade pelas bordas dos buracos, células juntadas por linha e depois por coluna). */
  function subtrair(R, buracos) {
    const us = new Set([R.u0, R.u1]), vs = new Set([R.v0, R.v1]);
    buracos.forEach((h) => { [h.u0, h.u1].forEach((u) => { if (u > R.u0 && u < R.u1) us.add(r3(u)); }); [h.v0, h.v1].forEach((v) => { if (v > R.v0 && v < R.v1) vs.add(r3(v)); }); });
    const U = [...us].sort((a, b) => a - b), V = [...vs].sort((a, b) => a - b), linhas = [];
    for (let j = 0; j < V.length - 1; j++) {
      const vc = (V[j] + V[j + 1]) / 2, segs = []; let ini = null;
      for (let i = 0; i < U.length - 1; i++) {
        const uc = (U[i] + U[i + 1]) / 2, buraco = buracos.some((h) => uc > h.u0 && uc < h.u1 && vc > h.v0 && vc < h.v1);
        if (!buraco && ini == null) ini = U[i]; if (buraco && ini != null) { segs.push([ini, U[i]]); ini = null; }
      }
      if (ini != null) segs.push([ini, U[U.length - 1]]);
      linhas.push({ v0: V[j], v1: V[j + 1], segs });
    }
    const out = [];
    linhas.forEach((L) => L.segs.forEach(([a, b]) => { const ult = out.find((r) => r.u0 === a && r.u1 === b && Math.abs(r.v1 - L.v0) < 1e-6); if (ult) ult.v1 = L.v1; else out.push({ u0: a, u1: b, v0: L.v0, v1: L.v1 }); }));
    return out;
  }

  // ─────────────────────────── mapas abertos (mesmo padrão do gerador de cidade ASCII) ───────────────────────────
  const mapasAbertos = (m0) => { const out = [m0]; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && m !== m0 && m.id === m0.id && out.indexOf(m) < 0) out.push(m); }); return out; };
  async function depoisDeMudar(map, motivo) {
    const mapas = mapasAbertos(map);
    mapas.forEach((m) => { try { Mapping.recalcBounds(m); } catch (e) { /* ignora */ } });
    if (window.Eletrica && Eletrica.atualizar) try { Eletrica.atualizar(map); } catch (e) { /* ignora */ }
    const V = window.View3D;
    if (V && V._engine && V._map && mapas.indexOf(V._map) >= 0 && V._afterMapMutated) { try { await V._afterMapMutated(); } catch (e) { console.warn('[Prédio modular] 3D:', e); } }
    else if (window.MapView && MapView._map && mapas.indexOf(MapView._map) >= 0 && MapView._saveMap) { try { MapView._saveMap(motivo || 'predio-modular'); MapView._redrawDirty = true; } catch (e) { /* ignora */ } }
    else if (window.DB && DB.saveMap) DB.saveMap(map);
  }
  const pecasDe = (map, id) => ({
    walls: (map.walls || []).filter((w) => w.edificioId === id), portas: (map.portas || []).filter((d) => d.edificioId === id),
    janelas: (map.janelas || []).filter((j) => j.edificioId === id), objects: (map.objects || []).filter((o) => o.edificioId === id),
  });
  const totens = (map) => (map ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'edificio-modular') : (map.objects || [])) : []).filter((o) => o.tipo === 'edificio-modular');

  // ═════════════════════════════ GERADOR ═════════════════════════════
  /** Gera (ou regera) todas as peças do prédio do totem `mk`. Devolve o nº de entidades criadas. */
  function gerar(map, mk, opc) {
    if (map && mk && window.Mapping && Mapping.emLote && !Mapping._lote) return Mapping.emLote(() => gerar(map, mk, opc));   /* [223ª] inserções em massa em lote */
    opc = opc || {}; if (!map || !mk || !window.Mapping) return 0;
    remover(map, mk, { manterTotem: true, semAtualizar: true });
    const b = norm(mk.modular); mk.modular = Object.assign({}, mk.modular, b); delete mk.modular.colapso;
    const H = alt(map), P = xf(b), N = b.andares, L = b.largura, D = b.profundidade, uso = USOS[b.uso], id = mk.id;
    const { n: nDeg, run } = lance(H);
    let cont = 0;
    const tag = (k, papel, ex) => Object.assign({ edificioId: id, edificio: { andar: k, papel }, piso: k }, ex || {});
    /* objetos: piso 0 + elevação ABSOLUTA (k·H + altura no andar) — é assim que o app empilha andares de objetos (Mapping.objectTopHeight,
       alturaDoPiso e getPisos/getAndarDaEntidade trabalham com a elevação absoluta); as PAREDES usam piso k (parede não tem elevação). */
    const obj = (k, papel, tipo, u, v, aL, ex) => { const p = P(u, v), e = Object.assign({ angulo: r3(b.ang + (aL || 0)), elevacao: E, forma: 'retangulo', semY0: true }, ex || {}); completar(tipo, e); e.elevacao = r3(k * H + (+e.elevacao || 0)); if (SEM_TOPO.has(papel)) e.colisaoTopo = false; cont++; return Mapping.addObject(map, p.x, p.y, tipo, tag(k, papel, Object.assign(e, { piso: 0 }))); };
    const corP = uso.parede || null;
    const parede = (k, papel, u1, v1, u2, v2, ex) => { const a = P(u1, v1), c = P(u2, v2); cont++; return Mapping.addWall(map, a.x, a.y, c.x, c.y, tag(k, papel, Object.assign({ height: H, espessura: 0.15 }, corP ? { colorRGB: corP } : {}, ex || {}))); };
    const vao = (k, w, t, fn, ex) => {
      const L0 = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, x = w.x1 + (w.x2 - w.x1) * t / L0, y = w.y1 + (w.y2 - w.y1) * t / L0; cont++;
      return Mapping[fn](map, r3(x), r3(y), tag(k, fn === 'addDoor' ? 'porta' : 'janela', Object.assign({ parentWallId: w.id, posAoLongoDaParede: r3(t), angulo: Math.atan2(w.y2 - w.y1, w.x2 - w.x1) }, ex || {})));
    };
    const circuitos = [], ligacoes = [];
    /* [213ª] perfil com gerador próprio (arranha-céu): ele cria as peças com as MESMAS ferramentas (tag/obj/parede/vao) e devolve onde fica o totem */
    const G = GERADORES[b.uso];
    if (G) {
      const F = { map, mk, b, H, P, N, L, D, S: b.subsolos || 0, uso, id, E, tag, obj, parede, vao, subtrair, lance, xf, rotAndar: (k) => rotAndar(k, N, b.subsolos), circuitos, ligacoes, contar: (n) => { cont += n || 1; } };
      const r = G.gerar(F) || {};
      return finalizarGeracao(map, mk, b, P, D, circuitos, ligacoes, cont, Object.assign({ npil: r.npil || 1, nnuc: r.nnuc || 11 }, r.meta || {}), r.frente, opc);
    }
    const laneDe = (k) => ESC.lanes[k % 2];
    const nU = Math.max(2, Math.round((L - 1.2) / 7.5)), nV = Math.max(2, Math.round((D - 1.2) / 7.5));
    const pilaresUV = []; for (let i = 0; i <= nU; i++) for (let j = 0; j <= nV; j++) { if (i > 0 && i < nU && j > 0 && j < nV) continue; pilaresUV.push([-L / 2 + 0.6 + i * (L - 1.2) / nU, -D / 2 + 0.6 + j * (D - 1.2) / nV]); }
    const mob = (k) => b.mobiliados > 0 && k < b.mobiliados;

    // ── LAJES (andares 0…N; N = cobertura) ──
    for (let k = 0; k <= N; k++) {
      const holes = [];
      if (k >= 1) { const ln = laneDe(k - 1); holes.push({ u0: ln - 0.6, u1: ln + 0.6, v0: -run / 2, v1: run / 2 }); }
      if (k >= 1 && k < N) POCOS.forEach(([a, c]) => holes.push({ u0: a + 0.08, u1: c - 0.08, v0: NUCLEO.v0 + 0.08, v1: VFRENTE - 0.08 }));
      if (k >= 1) holes.push({ u0: SHAFT[0] + 0.08, u1: SHAFT[1] - 0.08, v0: NUCLEO.v0 + 0.08, v1: VFRENTE - 0.08 });
      subtrair({ u0: -L / 2, u1: L / 2, v0: -D / 2, v1: D / 2 }, holes).forEach((R, i) => {
        const p = P((R.u0 + R.u1) / 2, (R.v0 + R.v1) / 2); cont++;
        Mapping.addObject(map, p.x, p.y, 'piso', tag(k, 'laje', { piso: 0, semY0: true, angulo: b.ang, elevacao: r3(k * H), largura: r3(R.u1 - R.u0), profundidade: r3(R.v1 - R.v0), altura: E, forma: 'retangulo', nome: 'Laje ' + rotAndar(k, N) + ' (' + (i + 1) + ')' }));
      });
    }
    // ── ANDARES ──
    for (let k = 0; k < N; k++) {
      // estrutura: pilares de periferia + vigas de borda (laje lisa protendida apoiada no núcleo → sem vigas internas)
      pilaresUV.forEach(([u, v]) => obj(k, 'pilar', 'pilar', u, v, 0, { modelo: 'concreto_30x30', largura: 0.5, profundidade: 0.5, altura: r3(H - E) }));
      [[0, -D / 2 + 0.6, 0, L - 1.2], [0, D / 2 - 0.6, 0, L - 1.2], [-L / 2 + 0.6, 0, Math.PI / 2, D - 1.2], [L / 2 - 0.6, 0, Math.PI / 2, D - 1.2]].forEach(([u, v, a, c]) => obj(k, 'viga', 'viga', u, v, a, { modelo: 'concreto', largura: r3(c), profundidade: 0.25, altura: 0.5, elevacao: r3(H - 0.5) }));
      // fachada
      const fach = [[-L / 2, D / 2, L / 2, D / 2], [L / 2, D / 2, L / 2, -D / 2], [L / 2, -D / 2, -L / 2, -D / 2], [-L / 2, -D / 2, -L / 2, D / 2]].map((s, i) => parede(k, 'fachada', s[0], s[1], s[2], s[3], b.fachada === 'vidro' ? { material: 'vidro', colorRGB: null, nome: 'Pele de vidro ' + 'NLSO'[i] + ' — ' + rotAndar(k, N) } : {}));
      if (b.fachada === 'alvenaria') fach.forEach((w, i) => {
        const comp = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), nb = Math.max(1, Math.round(comp / 3.75));
        for (let j = 0; j < nb; j++) { const t = (j + 0.5) * comp / nb; if (k === 0 && i === 0 && Math.abs(t - comp / 2) < 2.5) continue; vao(k, w, t, 'addWindow', { tipo: 'vidro_correr', largura: r3(Math.min(2.4, comp / nb - 0.9)), altura: 1.4, alturaPeitoril: r3(1.0 + E) }); }
      });
      if (k === 0) vao(k, fach[0], L / 2, 'addDoor', { tipo: 'metal', largura: 2.0, altura: r3(2.4 + E), nome: 'Porta de entrada' });
      // núcleo
      const nuc = (u1, v1, u2, v2, nome) => parede(k, 'nucleo', u1, v1, u2, v2, { nome: nome + ' — ' + rotAndar(k, N), colorRGB: [206, 202, 194] });
      nuc(NUCLEO.u0, NUCLEO.v0, NUCLEO.u1, NUCLEO.v0, 'Núcleo (fundo)');
      nuc(NUCLEO.u0, NUCLEO.v1, ESC.u1, NUCLEO.v1, 'Escada (frente)');
      const wEsqL = nuc(NUCLEO.u0, NUCLEO.v0, NUCLEO.u0, NUCLEO.v1, 'Escada (lateral)');
      const wEsqR = nuc(ESC.u1, NUCLEO.v0, ESC.u1, NUCLEO.v1, 'Escada / hall');
      nuc(POCOS[0][1], NUCLEO.v0, POCOS[0][1], VFRENTE, 'Poço 1 / poço 2'); nuc(SHAFT[0], NUCLEO.v0, SHAFT[0], VFRENTE, 'Poço 2 / shaft');
      const wFrente = nuc(ESC.u1, VFRENTE, SHAFT[1], VFRENTE, 'Frente dos poços e do shaft');
      const wSan = nuc(SHAFT[1], NUCLEO.v0, SHAFT[1], NUCLEO.v1, 'Sanitários (entrada)');
      nuc(NUCLEO.u1, NUCLEO.v0, NUCLEO.u1, NUCLEO.v1, 'Sanitários (fundo)'); nuc(SHAFT[1], 0, NUCLEO.u1, 0, 'Divisa dos sanitários'); nuc(SHAFT[1], NUCLEO.v1, NUCLEO.u1, NUCLEO.v1, 'Sanitário fem. (frente)');
      /* porta corta-fogo P-90 no patamar do andar: andares pares no patamar de trás (lateral oeste), ímpares no da frente (para o hall) */
      if (k % 2 === 0) vao(k, wEsqL, ((-run / 2) - NUCLEO.v0) / 2, 'addDoor', { tipo: 'metal', largura: 0.9, altura: r3(2.1 + E), nome: 'PCF P-90 (escada) — ' + rotAndar(k, N) });
      else vao(k, wEsqR, (NUCLEO.v1 - NUCLEO.v0) - (NUCLEO.v1 - run / 2) / 2, 'addDoor', { tipo: 'metal', largura: 0.9, altura: r3(2.1 + E), nome: 'PCF P-90 (escada) — ' + rotAndar(k, N) });
      /* portas de pavimento dos elevadores e do shaft (parede de frente vai de u = −3,7 a 2,7) */
      POCOS.forEach(([a, c], i) => vao(k, wFrente, (a + c) / 2 - ESC.u1, 'addDoor', { tipo: 'metal', largura: 1.0, altura: r3(2.1 + E), nome: 'Porta de pavimento — elevador ' + (i + 1) + ' — ' + rotAndar(k, N), edificioElev: i }));
      vao(k, wFrente, (SHAFT[0] + SHAFT[1]) / 2 - ESC.u1, 'addDoor', { tipo: 'metal', largura: 0.8, altura: r3(2.1 + E), nome: 'Porta do shaft técnico — ' + rotAndar(k, N) });
      vao(k, wSan, -0.6 - NUCLEO.v0, 'addDoor', { largura: 0.9, altura: r3(2.1 + E), nome: 'Sanitário masc. — ' + rotAndar(k, N) });
      vao(k, wSan, 1.8 - NUCLEO.v0, 'addDoor', { largura: 0.9, altura: r3(2.1 + E), nome: 'Sanitário fem. — ' + rotAndar(k, N) });
      // circulação vertical
      obj(k, 'escada', 'escada', laneDe(k), 0, k % 2 === 0 ? 0 : Math.PI, { escadaModelo: 'padrao', largura: ESC.larg, profundidade: run, escadaDegraus: nDeg, alturaEscada: H, altura: H, nome: 'Escada de segurança — lance ' + rotAndar(k, N) });
      obj(k, 'botoeira', 'elevador-botao-chamada', POCOS[0][1], VFRENTE + 0.09, 0, { modelo: k === 0 ? 'terreo' : 'subir_descer', elevacao: r3(E + 0.95), nome: 'Botoeira — ' + rotAndar(k, N) });
      // prumadas no shaft
      const busway = obj(k, 'busway', 'busway', 1.9, -3.3, 0, { modelo: 'vertical_1000a', elevacao: 0, altura: H, nome: 'Busway 1000 A — trecho ' + rotAndar(k, N) });
      obj(k, 'prumada-agua', 'tubo-agua', 1.4, -2.0, 0, { modelo: 'prumada_pvc50', elevacao: 0, altura: H, nome: 'Prumada de água fria DN 50 — trecho ' + rotAndar(k, N) });
      obj(k, 'prumada-dados', 'prumada-dados', 2.35, -2.4, -Math.PI / 2, { modelo: 'leito_vertical_300', elevacao: 0, altura: H, nome: 'Leito de dados — trecho ' + rotAndar(k, N) });
      void busway;
      /* quadro de distribuição do andar: na face da parede de frente, voltado para o hall */
      const qd = obj(k, 'quadro', 'quadro-distribuicao', ESC.u1 + 0.09, 0.6, -Math.PI / 2, { nome: 'QD-' + String(k).padStart(2, '0') + ' (' + rotAndar(k, N) + ')', eletrica: { nomeQuadro: 'QD-' + String(k).padStart(2, '0'), geralA: 63, sistema: 'tri', fn: 127, ff: 220, ligado: true } });
      if (!mob(k)) continue;
      // ── FIT-OUT do andar (instalações + sanitários) ──
      const cid = (s) => 'c_mb' + id.slice(-5) + '_' + k + s, cA = cid('a'), cB = cid('b'), cT = cid('t'), cAr = cid('ar'), cAe = cid('ae');
      /* [378ª] fases divididas (e trocadas de andar em andar) e um circuito para cada fancoil. CAUSA: os dois fancoils (15,9 A cada) dividiam um disjuntor de 40 A nas fases R e S, a fase T ficava sem carga e o quadro de todo andar avisava "Desequilíbrio de fases de 100 %" (NBR 5410: equipamento acima de 10 A tem circuito próprio). */
      const f3 = ['RST', 'STR', 'TRS'][k % 3];
      circuitos.push({ id: cA, quadroId: qd.id, nome: 'Iluminação A (oeste)', tipo: 'iluminacao', esquema: 'mono', fase: f3[0], disjuntorA: 10, ligado: true, desarmado: false, rotas: [] },
        { id: cB, quadroId: qd.id, nome: 'Iluminação B (leste)', tipo: 'iluminacao', esquema: 'mono', fase: f3[2], disjuntorA: 10, ligado: true, desarmado: false, rotas: [] },
        { id: cT, quadroId: qd.id, nome: 'Tomadas (TUG)', tipo: 'tug', esquema: 'mono', fase: f3[0], disjuntorA: 20, ligado: true, desarmado: false, rotas: [] },
        { id: cAr, quadroId: qd.id, nome: 'Fancoil oeste (TUE)', tipo: 'tue', esquema: 'bi', fase: f3[0] + f3[1], disjuntorA: 20, ligado: true, desarmado: false, rotas: [] },
        { id: cAe, quadroId: qd.id, nome: 'Fancoil leste (TUE)', tipo: 'tue', esquema: 'bi', fase: f3[1] + f3[2], disjuntorA: 20, ligado: true, desarmado: false, rotas: [] });
      const intA = obj(k, 'interruptor', 'interruptor', ESC.u1 + 0.09, 2.1, -Math.PI / 2, { nome: 'Interruptor iluminação oeste — ' + rotAndar(k, N), eletrica: { circuitoId: cA, ligado: true } });
      const intB = obj(k, 'interruptor', 'interruptor', ESC.u1 + 0.09, 1.6, -Math.PI / 2, { nome: 'Interruptor iluminação leste — ' + rotAndar(k, N), eletrica: { circuitoId: cB, ligado: true } });
      /* luminárias: painel LED 60 × 60 a cada ≈ 4,2 m fora do núcleo */
      const nLu = Math.max(2, Math.round((L - 4.8) / 4.2)), nLv = Math.max(2, Math.round((D - 4.8) / 4.2));
      for (let i = 0; i <= nLu; i++) for (let j = 0; j <= nLv; j++) {
        const u = -L / 2 + 2.4 + i * (L - 4.8) / nLu, v = -D / 2 + 2.4 + j * (D - 4.8) / nLv;
        if (u > NUCLEO.u0 - 1 && u < NUCLEO.u1 + 1 && v > NUCLEO.v0 - 1 && v < NUCLEO.v1 + 1) continue;
        const lu = obj(k, 'luminaria', 'luminaria', u, v, 0, { modelo: 'painel_6060', elevacao: H, largura: 0.595, profundidade: 0.595, altura: 0.034 });
        ligacoes.push({ id: 'lg_' + lu.id, de: u < 0 ? intA.id : intB.id, para: lu.id });
      }
      /* tomadas de energia + RJ45 nas faces externas do núcleo (IP: 10.<prédio>.<andar>.<n>) */
      const oct = (parseInt(id.replace(/\D/g, '').slice(-2), 10) || 20) % 200 + 20;
      [[-4, NUCLEO.v0 - 0.09, Math.PI], [4, NUCLEO.v0 - 0.09, Math.PI], [NUCLEO.u0 - 0.09, -1.5, Math.PI / 2], [NUCLEO.u1 + 0.09, -1.5, -Math.PI / 2]].forEach(([u, v, a], i) => {
        const du = Math.abs(a) === Math.PI ? 0.35 : 0, dv = Math.abs(a) === Math.PI ? 0 : 0.35;
        obj(k, 'tomada', 'tomada-dupla', u, v, a, { eletrica: { circuitoId: cT, potencia: 200 } });
        obj(k, 'rede', 'tomada-rede-dupla', u + du, v + dv, a, { rede: { ip: '10.' + oct + '.' + k + '.' + (21 + i), vlan: 100 + k } });
      });
      /* HVAC: 2 fancoils (piso-teto 36.000 BTU/h) nas laterais do núcleo, troncos de duto isolado até a fachada, difusores a cada 3,6 m */
      [-1, 1].forEach((s) => {
        obj(k, 'fancoil', 'ar-condicionado', s * (NUCLEO.u1 + 1.0), 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, { modelo: 'pisoteto36', elevacao: r3(H - 0.3), nome: 'Fancoil ' + (s < 0 ? 'oeste' : 'leste') + ' — ' + rotAndar(k, N), eletrica: { circuitoId: s < 0 ? cAr : cAe, potencia: 3500, esquema: 'bi', ligado: true }, hvac: { lado: s } });
        const u0 = NUCLEO.u1 + 1.8, u1 = L / 2 - 1.5; if (u1 - u0 < 1) return;
        const nSeg = Math.ceil((u1 - u0) / 6), ls = (u1 - u0) / nSeg;
        for (let q = 0; q < nSeg; q++) obj(k, 'duto', 'duto-hvac', s * (u0 + (q + 0.5) * ls), 0, 0, { modelo: 'isolado_50x30', largura: r3(ls), profundidade: 0.55, altura: 0.35, elevacao: r3(H - 0.5), hvac: { lado: s, seg: q } });
        for (let u = u0 + 1.8; u < u1; u += 3.6) [-1.4, 1.4].forEach((dv) => obj(k, 'difusor', 'difusor-ar', s * u, dv, 0, { modelo: 'quatro_vias_600', elevacao: r3(H), hvac: { lado: s, seg: Math.floor((u - u0) / ls) } }));
      });
      /* água: ramal do shaft até os sanitários */
      obj(k, 'ramal-agua', 'tubo-agua', 4.3, -2.3, 0, { modelo: 'pvc32', largura: 3.4, elevacao: r3(H - 0.35), nome: 'Ramal de água fria DN 32 — sanitários ' + rotAndar(k, N) });
      /* sanitários (NBR 9050: boxe 0,90 × 1,50 m; bancada a 0,76–0,80 m) */
      obj(k, 'piso-banheiro', 'piso_lajotado', 4.5, -1.8, 0, { largura: 3.45, profundidade: 3.45 });
      obj(k, 'piso-banheiro', 'piso_lajotado', 4.5, 1.8, 0, { largura: 3.45, profundidade: 3.45 });
      [5.0, 5.9].forEach((u) => obj(k, 'vaso', 'vaso_valvula', u, NUCLEO.v0 + 0.36, 0));
      obj(k, 'divisoria', 'divisoria_sanitaria', 4.55, NUCLEO.v0 + 0.85, Math.PI / 2); obj(k, 'divisoria', 'divisoria_sanitaria', 5.45, NUCLEO.v0 + 0.85, Math.PI / 2);
      [-1.6, -0.9].forEach((v) => obj(k, 'mictorio', 'mictorio_louca', NUCLEO.u1 - 0.24, v, Math.PI / 2));
      obj(k, 'bancada', 'bancada_cubas', 4.1, -0.36, Math.PI);
      obj(k, 'ralo', 'ralo_sifonado', 4.5, -1.9, 0); obj(k, 'ralo', 'ralo_sifonado', 4.5, 1.5, 0);
      [3.95, 4.9, 5.85].forEach((u) => obj(k, 'vaso', 'vaso_valvula', u, NUCLEO.v1 - 0.36, Math.PI));
      [4.42, 5.37].forEach((u) => obj(k, 'divisoria', 'divisoria_sanitaria', u, NUCLEO.v1 - 0.85, Math.PI / 2));
      obj(k, 'bancada', 'bancada_cubas', 4.6, 0.36, 0);
      /* mobiliário conforme o uso */
      const fr = D / 2 - 3.2;
      [-0.36, -0.18, 0.18, 0.36].forEach((f) => {
        const u = f * L; if (Math.abs(u) < 2) return;
        if (b.uso === 'hospital') obj(k, 'mobiliario', 'leito', u, fr, Math.PI);
        else { obj(k, 'mobiliario', 'mesa', u, fr, 0); obj(k, 'mobiliario', 'cadeira', u, fr - 0.75, 0); }
      });
    }
    // ── COBERTURA: platibanda, reservatório superior ──
    [[-L / 2, D / 2, L / 2, D / 2], [L / 2, D / 2, L / 2, -D / 2], [L / 2, -D / 2, -L / 2, -D / 2], [-L / 2, -D / 2, -L / 2, D / 2]].forEach((s) => parede(N, 'platibanda', s[0], s[1], s[2], s[3], { height: 1.1 + E, colorRGB: [190, 192, 196] }));
    if (window.ObjDet && ObjDet.REG && ObjDet.REG['letreiro-corporativo']) obj(N, 'identidade', 'letreiro-corporativo', 0, D / 2 - 0.4, 0, { modelo: 'fachada_luminoso', largura: r3(Math.min(12, L * 0.6)), altura: 1.6, elevacao: E + 1.3, nome: 'Letreiro de coroamento (nome + slogan)' });   /* [214ª] identidade corporativa */
    obj(N, 'reservatorio', 'reservatorio-agua', 2.6, -0.6, 0, { modelo: 'concreto_superior', largura: 4, profundidade: 3, altura: 2, nome: 'Reservatório superior (2 células)' });
    /* [379ª] "Sobre as coisas que você identificar nos testes, já use para aplicar correções". CAUSA: o quartel, a delegacia e o hospital do catálogo viram prédio de
       peças ao serem colocados, e nessa troca sumiam a torre de treinamento, a torre de rádio e o heliponto, que só existiam no prédio inteiro. */
    if (window.Emergencia379) Emergencia379.doPredio(mk.modular.origem, L, D, N).forEach(([papel, tipo, u, v, aL, ex, k]) => obj(k, papel, tipo, u, v, aL, Object.assign({ elevacao: k ? E : 0 }, ex)));
    // ── CABINES dos elevadores (sem casa de máquinas — MRL): ficam no térreo, sobem pelo poço ──
    POCOS.forEach(([a, c], i) => obj(0, 'cabine', 'elevador-cabine', (a + c) / 2, (NUCLEO.v0 + VFRENTE) / 2, 0, { modelo: 'passageiros_aberta', largura: 2.0, profundidade: 2.0, altura: 2.2, elevacao: E, nome: 'Elevador ' + (i + 1) + ' — ' + b.nome, elevador: { andar: 0, n: i } }));
    // ── recepção (térreo, uso corporativo): catracas ──
    if (b.uso === 'corporativo') [-1.2, 1.2].forEach((u) => obj(0, 'catraca', 'catraca', u, D / 2 - 3.5, 0));
    return finalizarGeracao(map, mk, b, P, D, circuitos, ligacoes, cont, { npil: pilaresUV.length, nnuc: 11 }, null, opc);
  }
  /** [213ª] Parte comum do fim da geração (elétrica, totem, grafos) — usada pelo gerador clássico e pelos perfis. */
  function finalizarGeracao(map, mk, b, P, D, circuitos, ligacoes, cont, meta, frente, opc) {
    // ── elétrica: circuitos e fio virtual (interruptor → luminárias) ──
    const el = window.Eletrica && Eletrica.dados ? Eletrica.dados(map) : (map.eletrica = map.eletrica || { ativo: false, modo: 'virtual', ligacoes: [], circuitos: [], comodos: [] });
    el.circuitos = (el.circuitos || []).concat(circuitos); el.ligacoes = (el.ligacoes || []).concat(ligacoes); if (circuitos.length) el.ativo = true;
    // ── totem na frente da entrada ──
    const pt = frente || P(0, D / 2 + 3.2); mk.x = pt.x; mk.y = pt.y; mk.angulo = b.ang; mk.piso = 0; mk.elevacao = 0;
    mk.modular = Object.assign({}, mk.modular, { gerado: true, ver: 1, ocultos: [], pecas: cont, alturaAndar: alt(map), luz378: 0 }, meta || {});   /* [213ª] altura do andar com que as peças foram montadas (ver Mapping.ensureNewFields) */
    if (mk.modular.ocultos && mk.modular.ocultos.length) aplicarVisibilidade(map, mk);
    reavaliar(map, { semEfeitos: true });
    if (circuitos.length && window.Eletrica && Eletrica.afinar) try { Eletrica.afinar(map, new Set(circuitos.map((c) => c.quadroId))); } catch (e) { console.warn('[Prédio de peças] fios e fases:', e); }   /* [378ª] o prédio já nasce com o fio e as fases certos (ver Eletrica.afinar) */
    if (!opc.semAtualizar) depoisDeMudar(map, 'predio-modular');
    return cont;
  }
  /** [213ª] k < 0 = subsolos (numerados como "-1", "-2"… nas botoeiras — ver pesquisa, seção 26). */
  function rotAndar(k, N) { return k === 0 ? 'Térreo' : k < 0 ? (-k) + 'º subsolo' : k >= N ? 'Cobertura' : k + 'º andar'; }

  /** Remove as peças do prédio (e, se pedido, o totem). Limpa circuitos/ligações elétricas que ficaram órfãos. */
  function remover(map, mk, opc) {
    opc = opc || {}; if (!map || !mk) return 0; const id = mk.id; let n = 0;
    ['walls', 'portas', 'janelas'].forEach((k) => { if (!map[k]) return; const a = map[k].length; map[k] = map[k].filter((e) => e.edificioId !== id); n += a - map[k].length; });
    if (map.objects) { const a = map.objects.length; map.objects = map.objects.filter((o) => o.edificioId !== id && (opc.manterTotem || o.id !== id)); n += a - map.objects.length; }
    limparEletrica(map);
    if (!opc.semAtualizar) depoisDeMudar(map, 'predio-modular');
    return n;
  }
  /** [378ª] Disjuntor da iluminação pelo que o circuito acende (o fio acompanha, ver secaoParaDisjuntor em js/eletrica/el-nucleo.js). Feito uma vez por prédio, também nos que já
   *  estavam salvos; depois disso, o valor que a pessoa escolher fica. CAUSA: era sempre 10 A. O pavimento do hospital tem 38 a 44 painéis de 36 W por lado (10,8 e 12,5 A), então o
   *  disjuntor desarmava sozinho assim que a conta elétrica rodava e o andar ficava às escuras. */
  function dimensionarLuz(map, mk, p) {
    const el = map.eletrica; if (mk.modular.luz378 || !el || !(el.circuitos || []).length) return false; mk.modular.luz378 = 1;
    const qd = new Set(), chave = new Map(), pot = {}; let mudou = false;
    p.objects.forEach((o) => { if (o.tipo === 'quadro-distribuicao') qd.add(o.id); else if (o.eletrica && o.eletrica.circuitoId) chave.set(o.id, o.eletrica.circuitoId); });
    (el.ligacoes || []).forEach((l) => { const c = chave.get(l.de); if (c) pot[c] = (pot[c] || 0) + 36; });
    el.circuitos.forEach((c) => { if (c.tipo !== 'iluminacao' || c.disjuntorA !== 10 || !qd.has(c.quadroId)) return; const I = (pot[c.id] || 0) / 127; if (I <= 9) return; c.disjuntorA = I <= 14.4 ? 16 : I <= 18 ? 20 : 25; c.desarmado = false; mudou = true; });
    return mudou;
  }
  function limparEletrica(map) {
    const ids = new Set((map.objects || []).map((o) => o.id)), el = map.eletrica;
    if (el) { el.circuitos = (el.circuitos || []).filter((c) => ids.has(c.quadroId)); el.ligacoes = (el.ligacoes || []).filter((l) => ids.has(l.de) && ids.has(l.para)); }
    /* [213ª] cabos de rede (estruturado: map.cabos) e cabos do simulador de PC (map.pcCabos: força, HDMI, USB, RJ45) das peças que saíram */
    if (Array.isArray(map.cabos)) { const a = map.cabos.length, f = map.cabos.filter((c) => ids.has(c.de && c.de.obj) && ids.has(c.para && c.para.obj)); if (f.length !== a) { map.cabos.length = 0; f.forEach((c) => map.cabos.push(c)); } }
    if (Array.isArray(map.pcCabos)) { const a = map.pcCabos.length, f = map.pcCabos.filter((c) => ids.has(c.a && c.a.obj) && ids.has(c.b && c.b.obj)); if (f.length !== a) { map.pcCabos.length = 0; f.forEach((c) => map.pcCabos.push(c)); } }
  }
  /** Desagrupar: as peças continuam no mapa, soltas (sem etiqueta de prédio); o totem sai. */
  function desagrupar(map, mk) {
    const p = pecasDe(map, mk.id); [].concat(p.walls, p.portas, p.janelas, p.objects).forEach((e) => { delete e.edificioId; delete e.edificio; });
    map.objects = (map.objects || []).filter((o) => o.id !== mk.id); depoisDeMudar(map, 'predio-modular');
  }
  /** Mostrar/ocultar andares inteiros (visibility das peças) — persiste em totem.modular.ocultos. */
  function aplicarVisibilidade(map, mk) {
    const oc = new Set((mk.modular && mk.modular.ocultos) || []), p = pecasDe(map, mk.id);
    [].concat(p.walls, p.portas, p.janelas, p.objects).forEach((e) => { const k = e.edificio ? e.edificio.andar : null; if (k == null || (e.edificio && e.edificio.papel === 'cabine')) return; if (oc.has(k)) e.visibility = false; else if (e.visibility === false && e._mbOculto !== false) delete e.visibility; });
  }
  function excluirAndar(map, mk, k) {
    ['walls', 'portas', 'janelas', 'objects'].forEach((c) => { if (map[c]) map[c] = map[c].filter((e) => !(e.edificioId === mk.id && e.edificio && e.edificio.andar === k && e.edificio.papel !== 'cabine')); });
    limparEletrica(map); reavaliar(map); depoisDeMudar(map, 'predio-modular');
  }
  /** Arrasto do totem no 2D: o prédio inteiro anda junto (mapview.js chama a cada quadro do arrasto). */
  function arrastar(map, mk, dx, dy, sync) {
    if (!mk || mk.tipo !== 'edificio-modular' || !(dx || dy)) return;
    mk.modular = Object.assign({}, mk.modular, { cx: r3((+mk.modular.cx || 0) + dx), cy: r3((+mk.modular.cy || 0) + dy) });
    const p = pecasDe(map, mk.id);
    p.walls.forEach((w) => { w.x1 += dx; w.y1 += dy; w.x2 += dx; w.y2 += dy; });
    p.portas.concat(p.janelas).forEach((e) => { if (typeof e.x === 'number') e.x += dx; if (typeof e.y === 'number') e.y += dy; });
    p.objects.forEach((o) => { o.x += dx; o.y += dy; if (sync) sync.push(o); });
  }

  // ═════════════════════════════ GRAFOS (integridade, energia, água, dados, HVAC) ═════════════════════════════
  /** Recalcula o estado de todos os prédios do mapa. opc.semEfeitos: só calcula (sem colapso/toasts). */
  function reavaliar(map, opc) {
    opc = opc || {}; if (!map) return []; const out = [];
    totens(map).forEach((mk) => {
      if (!mk.modular || !mk.modular.gerado) return;
      const b = norm(mk.modular), N = b.andares, S = b.subsolos || 0, p = pecasDe(map, mk.id), por = (papel) => { const m = {}; p.objects.forEach((o) => { if (o.edificio && o.edificio.papel === papel) (m[o.edificio.andar] = m[o.edificio.andar] || []).push(o); }); return m; };
      const n = (m, k) => (m[k] || []).length;
      const pil = por('pilar'), nuc = {}; p.walls.forEach((w) => { if (w.edificio && w.edificio.papel === 'nucleo') nuc[w.edificio.andar] = (nuc[w.edificio.andar] || 0) + 1; });
      /* [213ª] quantidade "de projeto" por andar (os subsolos e a cobertura têm núcleo/pilares diferentes do andar-tipo) */
      const npilK = (k) => (mk.modular.npilPor && mk.modular.npilPor[k]) || mk.modular.npil || 1, nnucK = (k) => (mk.modular.nnucPor && mk.modular.nnucPor[k]) || mk.modular.nnuc || 11;
      const est = { id: mk.id, nome: b.nome, S, N, andares: [], primeiroSemApoio: null };
      let dePe = true;
      for (let k = -S; k <= N; k++) {
        let cap = 1; if (k > -S) { const fp = n(pil, k - 1) / npilK(k - 1), fn = (nuc[k - 1] || 0) / nnucK(k - 1); cap = 0.55 * Math.min(1, fn) + 0.45 * Math.min(1, fp); }
        const apoio = k === -S || cap >= 0.6; if (!apoio && dePe && est.primeiroSemApoio == null) est.primeiroSemApoio = k; dePe = dePe && apoio;
        est.andares.push({ k, cap: Math.round(cap * 100), apoio: dePe });
      }
      /* cadeias verticais (índice i = k + S): energia sobe/desce a partir da entrada (cabine/QGBT), dados a partir do térreo, água e água
         gelada descem da cobertura (reservatório / chillers), esgoto desce por gravidade até o térreo (rede pública) */
      const cadeia = (m, origem, k) => { const a = Math.min(origem, k), z = Math.max(origem, k); for (let q = a; q <= z; q++) if (!n(m, q)) return false; return true; };
      const bus = por('busway'), agua = por('prumada-agua'), dados = por('prumada-dados'), esg = por('esgoto'), ag = por('agua-gelada'), ramal = por('ramal-agua');
      const res = n(por('reservatorio'), N) > 0, kE = mk.modular.entradaEnergia != null ? mk.modular.entradaEnergia : 0;
      const chillers = (por('chiller')[N] || []).filter((c) => (c.hvac || {}).ligado !== false && !(c.eletrica && c.eletrica._semBusway));
      const energia = [], link = [], temAgua = [], temEsgoto = [], temAG = [];
      for (let k = -S; k < N; k++) {
        energia.push(cadeia(bus, kE, k)); link.push(k < 0 ? true : cadeia(dados, 0, k));
        temAgua.push(res && cadeia(agua, N - 1, k)); temEsgoto.push(k < 0 ? true : cadeia(esg, 0, k)); temAG.push(k < 0 ? true : (chillers.length > 0 && cadeia(ag, N - 1, k)));
      }
      const I = (k) => k + S;
      est.energia = energia; est.link = link; est.agua = temAgua; est.esgoto = temEsgoto; est.aguaGelada = temAG;
      // efeitos nas peças: quadro sem energia, peças sem água/esgoto, tomadas de rede sem link, difusores sem ar, fan coils sem água gelada
      const qds = por('quadro'); let mudouEl = dimensionarLuz(map, mk, p);
      Object.keys(qds).forEach((k) => qds[k].forEach((q) => { const e = q.eletrica || (q.eletrica = {}); const deve = !!energia[I(Math.min(+k, N - 1))];   /* [378ª] a cobertura recebe a barra que chega ao último andar. CAUSA: a conta ia só até o último andar, e o quadro da cobertura (casa de máquinas e chillers) ficava sempre desligado */ if (!deve && e.ligado !== false) { e.ligado = false; e._semBusway = true; mudouEl = true; } else if (deve && e._semBusway) { e.ligado = true; delete e._semBusway; mudouEl = true; } }));
      ['vaso', 'mictorio', 'bancada', 'pia'].forEach((papel) => { const m = por(papel); Object.keys(m).forEach((k) => m[k].forEach((o) => {
        const sem = !(temAgua[I(+k)] && (ramal[k] || []).length > 0); if (sem) o.semAgua = true; else delete o.semAgua;
        if (temEsgoto[I(+k)] === false) o.semEsgoto = true; else delete o.semEsgoto;
      })); });
      const red = por('rede'); Object.keys(red).forEach((k) => red[k].forEach((o) => { o.rede = Object.assign({}, o.rede || {}, { link: !!link[I(+k)] }); }));
      const fag = por('fancoil-ag'); Object.keys(fag).forEach((k) => fag[k].forEach((o) => { const sem = !temAG[I(+k)]; if (!!(o.hvac && o.hvac.semAguaGelada) !== sem) o.hvac = Object.assign({}, o.hvac || {}, { semAguaGelada: sem }); }));
      const fan = por('fancoil'), dut = por('duto'), dif = por('difusor'); let difOk = 0, difTot = 0;
      Object.keys(dif).forEach((k) => dif[k].forEach((o) => {
        const h = o.hvac || {}, f = (fan[k] || []).find((x) => x.hvac && x.hvac.lado === h.lado), segs = (dut[k] || []).filter((x) => x.hvac && x.hvac.lado === h.lado).map((x) => x.hvac.seg);
        let ok = !!f && !!energia[I(+k)]; for (let q = 0; q <= (h.seg || 0) && ok; q++) ok = segs.indexOf(q) >= 0; o.hvac = Object.assign({}, h, { soprando: ok }); difTot++; if (ok) difOk++;
      }));
      Object.keys(fag).forEach((k) => fag[k].forEach((o) => { difTot++; if (temAG[I(+k)] && energia[I(+k)]) difOk++; }));
      est.hvac = { ok: difOk, total: difTot }; est.pecas = p.walls.length + p.portas.length + p.janelas.length + p.objects.length;
      mk._estado = est; out.push(est);
      if (mudouEl && !opc.semEfeitos && window.Eletrica && Eletrica.atualizar) try { Eletrica.atualizar(map); } catch (e) { /* ignora */ }
      if (!opc.semEfeitos && est.primeiroSemApoio != null && !mk._colapsando) aoPerderApoio(map, mk, est.primeiroSemApoio);
    });
    return out;
  }
  /** Assinatura barata (quantas peças de cada papel por prédio) — o vigia do 3D só refaz os grafos quando ela muda. */
  function assinatura(map) { let s = ''; totens(map).forEach((mk) => { const p = pecasDe(map, mk.id); s += mk.id + ':' + p.walls.length + '/' + p.objects.length + '/' + p.portas.length + ';'; }); return s; }
  let _tReav = null;
  function agendar(map) { clearTimeout(_tReav); _tReav = setTimeout(() => { try { reavaliar(map || (window.View3D && View3D._map) || (window.MapView && MapView._map)); } catch (e) { console.warn('[Prédio modular] grafos:', e); } }, 60); }

  // ─────────────────────────── colapso ───────────────────────────
  const destruicaoLigada = () => { const P = window.PerformanceConfigManager; return !P || P.flags.isDestructionEnabled !== false; };
  function aoPerderApoio(map, mk, k) {
    const v = window.View3D, em3D = !!(v && v._engine && v._map === map);
    if (!destruicaoLigada()) { toast('⚠️ ' + (mk.modular.nome || 'Prédio') + ': a laje do ' + rotAndar(k, mk.modular.andares) + ' perdeu o apoio (destruição desligada — nada cai).', 'aviso'); return; }
    if (!em3D) { toast('⚠️ ' + (mk.modular.nome || 'Prédio') + ': ' + rotAndar(k, mk.modular.andares) + ' sem apoio — abra o 3D para ver o colapso.', 'aviso'); mk.modular.colapsoPendente = k; return; }
    colapsar(map, mk, k);
  }
  /** As peças dos andares ≥ k caem (Tween com gravidade: y(t) = y0 − ½·g·t², achatando), viram entulho e saem do mapa. */
  function colapsar(map, mk, k) {
    if (mk._colapsando) return; mk._colapsando = true; const v = window.View3D, eng = v && v._engine, H = alt(map), b = norm(mk.modular);
    toast('🏚️ ' + b.nome + ': colapso a partir do ' + rotAndar(k, b.andares) + '!', 'erro');
    const alvo = new Set(); ['walls', 'portas', 'janelas', 'objects'].forEach((c) => (map[c] || []).forEach((e) => { if (e.edificioId === mk.id && e.edificio && e.edificio.andar >= k) alvo.add(e.id); }));
    const malhas = []; if (eng && eng._pickMeshes) eng._pickMeshes.forEach((m) => { const r = m.userData && m.userData.pick && m.userData.pick.ref; if (r && alvo.has(r.id)) malhas.push(m); });
    const fim = () => {
      ['walls', 'portas', 'janelas', 'objects'].forEach((c) => { if (map[c]) map[c] = map[c].filter((e) => !alvo.has(e.id)); });
      limparEletrica(map); mk.modular = Object.assign({}, mk.modular, { colapso: { andar: k, em: Date.now() } }); delete mk.modular.colapsoPendente; mk._colapsando = false;
      if (window.ODFisica && ODFisica.entulho && eng) try { const c = paraMundoCentro(b); ODFisica.entulho(eng, c.x, c.y, b.largura, b.profundidade, Math.min(40, (b.andares - k) * H)); } catch (e) { /* ignora */ }
      reavaliar(map, { semEfeitos: true }); depoisDeMudar(map, 'predio-colapso');
    };
    if (!malhas.length || !window.TWEEN || !TWEEN.Tween) { fim(); return; }
    const est = { t: 0 }, y0 = malhas.map((m) => m.position.y), queda = (b.andares - k) * H, dur = cl(Math.sqrt(2 * queda / 9.81) * 1000 * 1.6, 1200, 4500);
    new TWEEN.Tween(est).to({ t: 1 }, dur).easing(TWEEN.Easing.Quadratic.In).onUpdate(() => { malhas.forEach((m, i) => { m.position.y = y0[i] - est.t * Math.max(0, y0[i] - k * H * 0.4); m.scale.y = Math.max(0.05, 1 - 0.9 * est.t); m.rotation.z = Math.sin(i * 1.7) * 0.15 * est.t; }); }).onComplete(fim).start();
  }
  const paraMundoCentro = (b) => xf(b)(0, 0);

  // ═════════════════════════════ ELEVADORES (controlador próprio dos prédios modulares) ═════════════════════════════
  const _elev = new Map();   /* id da cabine → estado de movimento (não persistido) */
  const cabines = (map) => ((window.Desempenho && Desempenho.porTipo) ? Desempenho.porTipo(map, 'elevador-cabine') : ((map && map.objects) || [])).filter((o) => o.tipo === 'elevador-cabine' && o.edificioId && o.edificio && o.edificio.papel === 'cabine');   /* [242ª] só as cabines (índice por tipo) — era filter nos 23 mil objetos a cada consulta de chão */
  const stEl = (c) => { let s = _elev.get(c.id); if (!s) { s = { fila: [], fase: 'parado', v: 0, t: 0, andar: (c.elevador && c.elevador.andar) || 0 }; _elev.set(c.id, s); } return s; };
  function chamar(map, edificioId, andar, cabineId) {
    const H = alt(map), cs = cabines(map).filter((c) => c.edificioId === edificioId && (!cabineId || c.id === cabineId)); if (!cs.length) return null;
    const mk = (map.objects || []).find((o) => o.id === edificioId), bb = mk ? norm(mk.modular) : { andares: 1, subsolos: 0 }, N = bb.andares; andar = cl(Math.round(andar), -(bb.subsolos || 0), N - 1);   /* [213ª] subsolos */
    let melhor = null; cs.forEach((c) => { const s = stEl(c), d = Math.abs(((c.elevacao || E) - E) / H - andar) + (s.fase === 'parado' ? 0 : 2) + s.fila.length * 3; if (!melhor || d < melhor.d) melhor = { c, d }; });
    const s = stEl(melhor.c); if (s.fila.indexOf(andar) < 0 && !(s.fase !== 'movendo' && s.andar === andar && s.fase === 'portas')) s.fila.push(andar);
    return melhor.c;
  }
  /** [213ª] DESPACHO POR DESTINO (teclado do hall): a pessoa digita o andar de destino; o sistema escolhe a cabine (menor custo = distância
   *  até o andar de origem + paradas já programadas), põe origem → destino na fila dela e devolve a letra (A, B, C…) para mostrar no visor. */
  function despachar(map, edificioId, origem, destino) {
    const H = alt(map), cs = cabines(map).filter((c) => c.edificioId === edificioId); if (!cs.length) return null;
    const mk = (map.objects || []).find((o) => o.id === edificioId), bb = mk ? norm(mk.modular) : { andares: 1, subsolos: 0 }, mn = -(bb.subsolos || 0), mx = bb.andares - 1;
    origem = cl(Math.round(origem), mn, mx); destino = cl(Math.round(destino), mn, mx); if (origem === destino) return { erro: 'Você já está neste andar.' };
    let melhor = null; cs.forEach((c) => { const s = stEl(c), y = (c.elevacao != null ? c.elevacao : E) - E, d = Math.abs(y / H - origem) + s.fila.length * 2.5 + (s.fase === 'movendo' ? 1.5 : 0); if (!melhor || d < melhor.d) melhor = { c, d }; });
    const s = stEl(melhor.c); if (s.fila[s.fila.length - 1] !== origem && !(s.fase === 'portas' && s.andar === origem && !s.fila.length)) s.fila.push(origem); s.fila.push(destino);
    const n = (melhor.c.elevador && melhor.c.elevador.n) || 0;
    return { cabine: melhor.c, letra: String.fromCharCode(65 + n), espera: Math.round(melhor.d * H / 1.75 + 3) };
  }
  /** [213ª] Ganchos chamados a cada quadro para cada cabine (casa de máquinas: polia girando, ronco do motor, display do quadro de comando). */
  const ganchosElevador = [];
  function portaPavimento(map, c, andar, aberta) {
    (map.portas || []).forEach((d) => { if (d.edificioId === c.edificioId && d.edificio && d.edificio.andar === andar && d.edificioElev === (c.elevador ? c.elevador.n : 0)) { d.aberta = aberta; d.anguloAbertura = aberta ? 90 : 0; } });
  }
  /** Raízes (grupos de topo) e caixas de clique das malhas de um objeto — mover a raiz move a peça inteira de uma vez. */
  function raizesDe(eng, id) {
    const roots = new Set(), pks = new Set(); (eng._pickMeshes || []).forEach((m) => { const pk = m.userData && m.userData.pick, r = pk && pk.ref; if (!r || r.id !== id) return; let x = m; while (x.parent && x.parent !== eng._group && x.parent !== eng.scene) x = x.parent; roots.add(x); pks.add(pk); });
    return { roots, pks };
  }
  function quadroElevadores(dt, view, eng) {
    const map = view && view._map; if (!map) return; const H = alt(map), cam = view._camera;
    cabines(map).forEach((c) => {
      const s = stEl(c), y = c.elevacao != null ? c.elevacao : E;
      if (s.fase === 'parado' && s.fila.length) { s.destino = s.fila.shift(); if (s.destino === s.andar && Math.abs(y - (s.andar * H + E)) < 0.01) { s.fase = 'portas'; s.t = 0; portaPavimento(map, c, s.andar, true); } else { s.fase = 'movendo'; portaPavimento(map, c, s.andar, false); } }
      if (s.fase === 'movendo') {
        const alvoY = s.destino * H + E, d = alvoY - y, vmax = norm(((map.objects || []).find((o) => o.id === c.edificioId) || {}).modular).andares * H > 60 ? 2.5 : 1.75;
        const freio = (s.v * s.v) / 2, sentido = Math.sign(d);
        s.v = Math.abs(d) <= freio + 0.02 ? Math.max(0.15, s.v - 1.0 * dt) : Math.min(vmax, s.v + 1.0 * dt);
        let ny = y + sentido * Math.min(Math.abs(d), s.v * dt); if (Math.abs(alvoY - ny) < 0.005) ny = alvoY;
        const dy = ny - y; c.elevacao = r3(ny);
        if (eng) { const R = raizesDe(eng, c.id); R.roots.forEach((g) => { g.position.y += dy; }); R.pks.forEach((pk) => { if (pk.center) pk.center.y += dy; if (pk.pos && pk.pos !== pk.center) pk.pos.y += dy; }); }
        /* quem está dentro vai junto */
        if (cam && Math.abs(cam.x - c.x) < 0.95 && Math.abs(cam.z - c.y) < 0.95) { const pes = cam.y - (view.EYE_HEIGHT || 1.65); if (pes > y - 0.3 && pes < y + 1.0) cam.y += dy; }
        if (ny === alvoY) { s.fase = 'portas'; s.t = 0; s.v = 0; s.andar = s.destino; c.elevador = Object.assign({}, c.elevador || {}, { andar: s.andar }); portaPavimento(map, c, s.andar, true); avisarChegada(map, c, s.andar); if (window.InfraTipos) InfraTipos.salvar(null, { simulacao: true }); }
        s.dy = dy; s.sentido = sentido;
      } else if (s.fase === 'portas') { s.dy = 0; s.t += dt; if (s.t > 6) { portaPavimento(map, c, s.andar, false); s.fase = 'parado'; } }
      else s.dy = 0;
      if (ganchosElevador.length) ganchosElevador.forEach((fn) => { try { fn(map, c, s, dt, eng, view); } catch (e) { /* ignora */ } });
    });
  }
  function avisarChegada(map, c, andar) {
    (map.objects || []).forEach((o) => { if (o.edificioId === c.edificioId && o.edificio && o.edificio.papel === 'botoeira' && o.edificio.andar === andar && o.chamando) { o.chamando = false; try { const piso = window.Mapping && Mapping.getAndarDaEntidade ? Mapping.getAndarDaEntidade(o, map) : andar; if (window.SceneEventBus && SceneEventBus.emitGlobal) SceneEventBus.emitGlobal('elevadorChegou', { piso, idBotao: o.id }); } catch (e) { /* ignora */ } } });
  }
  /** Piso da cabine para quem anda: Mapping.alturaDoPiso enxerga o assoalho da cabine (que sobe/desce). */
  function ganchoPisoCabine() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._mbCabine) return; M._mbCabine = true;
    const orig = M.alturaDoPiso.bind(M);
    M.alturaDoPiso = function (map, x, z, opc) {
      let r = orig(map, x, z, opc); opc = opc || {}; if (opc.piso != null) return r;
      cabines(map).forEach((c) => { if (Math.abs(x - c.x) > 0.95 || Math.abs(z - c.y) > 0.95) return; const y = (c.piso || 0) * alt(map) + (c.elevacao != null ? c.elevacao : E) + 0.05; if (opc.limite == null || y <= opc.limite) r = Math.max(r, y); });
      return r;
    };
  }
  /** Painel interno da cabine (COP — clique dentro dela): andares DESTE prédio (subsolos como −1, −2…), abrir/fechar porta e alarme.
   *  [213ª] Também dá para usar o TECLADO do computador dentro da cabine: dígitos (e "-") + Enter, PageUp/PageDown, Home = térreo. */
  function painelCabine(view, c) {
    const map = view._map, mk = (map.objects || []).find((o) => o.id === c.edificioId); if (!mk) return false;
    const bb = norm(mk.modular), N = bb.andares, S = bb.subsolos || 0, s = stEl(c), cont = view._container || document.body;
    const velho = cont.querySelector('.flashcard3d-overlay'); if (velho) velho.remove();
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
    const el = document.createElement('div'); el.className = 'flashcard3d-overlay mb-cop';
    const rot = (i) => (i === 0 ? 'T' : String(i)), letra = String.fromCharCode(65 + ((c.elevador && c.elevador.n) || 0));
    const html = () => '<div style="text-align:center;font-weight:700;margin-bottom:6px">🛗 Elevador ' + letra + ' — ' + esc(bb.nome) + '</div>'
      + '<div style="text-align:center;font-family:monospace;font-size:22px;background:#0b1220;color:#fbbf24;border-radius:6px;padding:4px;margin-bottom:8px">' + (s.fase === 'movendo' ? (s.destino > s.andar ? '▲ ' : '▼ ') : '') + esc(rot(Math.round(((c.elevacao != null ? c.elevacao : E) - E) / alt(map)))) + (s.fase === 'movendo' ? ' → ' + esc(rot(s.destino)) : '') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-height:230px;overflow:auto">' + Array.from({ length: N + S }, (_, q) => N - 1 - q).map((i) => '<button type="button" class="btn sm ' + (s.fila.indexOf(i) >= 0 || s.destino === i && s.fase === 'movendo' ? 'primary' : 'secondary') + '" data-a="' + i + '" title="' + esc(rotAndar(i, N)) + '">' + rot(i) + '</button>').join('') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px"><button type="button" class="btn sm secondary" data-abrir title="Abrir a porta (segura aberta)">◀▶</button><button type="button" class="btn sm secondary" data-fechar title="Fechar a porta">▶◀</button><button type="button" class="btn sm" data-alarme style="background:#facc15;color:#111" title="Alarme / interfone">🔔</button></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:6px">Teclado: digite o andar (− para subsolo) e Enter · PageUp/PageDown · Home = térreo</div>'
      + '<button type="button" class="btn sm block" data-x style="margin-top:8px;width:100%">Fechar</button>';
    const render = () => {
      el.innerHTML = html(); el.querySelector('[data-x]').onclick = () => { clearInterval(tm); el.remove(); };
      el.querySelectorAll('[data-a]').forEach((bt) => { bt.onclick = () => { chamar(map, c.edificioId, +bt.dataset.a, c.id); render(); }; });
      el.querySelector('[data-abrir]').onclick = () => abrirPorta(map, c); el.querySelector('[data-fechar]').onclick = () => fecharPorta(c); el.querySelector('[data-alarme]').onclick = () => alarme(c);
    };
    const tm = setInterval(() => { if (!el.isConnected) { clearInterval(tm); return; } render(); }, 700);
    render(); cont.appendChild(el); return true;
  }
  function abrirPorta(map, c) { const s = stEl(c); if (s.fase === 'movendo') return; if (s.fase !== 'portas') portaPavimento(map, c, s.andar, true); s.fase = 'portas'; s.t = 0; }
  function fecharPorta(c) { const s = stEl(c); if (s.fase === 'portas') s.t = 6.01; }
  function alarme(c) {
    const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer;
    if (AM && SY && AM.tocarEm) AM.tocarEm(c.id, (ctx, d) => SY.bip(ctx, d, { freq: 1350, dur: 0.12, vezes: 10, pausa: 0.06, vol: 0.35 }), { cat: 'alarmes', vol: 2 });
    toast('🔔 Alarme acionado na cabine — interfone com a portaria (sala de segurança).', 'aviso');
  }
  /** [213ª] Cabine em que a câmera está (para o teclado do computador). */
  function cabineDaCamera(view) {
    const map = view && view._map, cam = view && view._camera; if (!map || !cam) return null; const eye = view.EYE_HEIGHT || 1.65;
    return cabines(map).find((c) => { const y = (c.elevacao != null ? c.elevacao : E); return Math.abs(cam.x - c.x) < 0.95 && Math.abs(cam.z - c.y) < 0.95 && Math.abs(cam.y - eye - y) < 0.6; }) || null;
  }
  let _buf = '', _bufT = 0, _teclado = false;
  function ouvirTeclado() {
    if (_teclado) return; _teclado = true;
    window.addEventListener('keydown', (e) => {
      const V = window.View3D; if (!V || !V._running || !V._map) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const c = cabineDaCamera(V); if (!c) { _buf = ''; return; }
      const mk = (V._map.objects || []).find((o) => o.id === c.edificioId); if (!mk) return; const bb = norm(mk.modular), s = stEl(c);
      const atual = s.fase === 'movendo' ? s.destino : s.andar;
      if (/^Digit\d$/.test(e.code) || /^Numpad\d$/.test(e.code) || e.key === '-') { if (performance.now() - _bufT > 2500) _buf = ''; _buf += e.key === '-' ? '-' : e.code.slice(-1); _bufT = performance.now(); toast('🛗 Andar: ' + _buf + ' (Enter)', 'ok'); e.stopPropagation(); return; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && _buf) { const a = parseInt(_buf, 10); _buf = ''; if (!isNaN(a)) { chamar(V._map, c.edificioId, a, c.id); toast('🛗 Indo para ' + rotAndar(cl(a, -(bb.subsolos || 0), bb.andares - 1), bb.andares), 'ok'); } e.preventDefault(); e.stopPropagation(); return; }
      if (e.code === 'PageUp' || e.code === 'PageDown' || e.code === 'Home') { const a = e.code === 'Home' ? 0 : atual + (e.code === 'PageUp' ? 1 : -1); chamar(V._map, c.edificioId, a, c.id); e.preventDefault(); e.stopPropagation(); }
    }, true);
  }
  function ganchosView() {
    const V = window.View3D; if (!V || V._mbGancho) return; V._mbGancho = true;
    const orig = V._abrirPainelElevador3D;
    if (typeof orig === 'function') V._abrirPainelElevador3D = function (entity, ctx) { if (entity && entity.edificioId && entity.edificio && entity.edificio.papel === 'cabine') { const live = (this._map.objects || []).find((o) => o.id === entity.id) || entity; if (painelCabine(this, live)) return; } return orig.call(this, entity, ctx); };
  }
  let _ouvinte = false;
  function ouvirBotoeiras() {
    const B = window.SceneEventBus; if (_ouvinte || !B || !B.onGlobalEvent) return; _ouvinte = true;
    B.onGlobalEvent('chamarElevador', (d) => { const map = window.View3D && View3D._map; if (!map || !d) return; const bt = (map.objects || []).find((o) => o.id === d.idBotao); if (bt && bt.edificioId && bt.edificio) chamar(map, bt.edificioId, bt.edificio.andar); });
  }

  // ═════════════════════════════ PAREDES CURVAS (vidro curvo) ═════════════════════════════
  /** parede.curva = flecha (m) do arco entre as pontas (+ = para a esquerda de x1→x2). Paredes curvas SEM vãos viram cordas de ≈ 0,5 m com o
   *  MESMO id (o 3D, a colisão e o 2D usam as cordas; selecionar/excluir continua sendo a parede inteira). Com porta/janela, fica reta. */
  const ParedesCurvas = {
    pontos(w, n) {
      const f = +w.curva || 0, dx = w.x2 - w.x1, dy = w.y2 - w.y1, c = Math.hypot(dx, dy) || 1; if (Math.abs(f) < 0.01) return [[w.x1, w.y1], [w.x2, w.y2]];
      const R = (c * c / 4 + f * f) / (2 * Math.abs(f)), nx = -dy / c, ny = dx / c, mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2, sg = Math.sign(f);
      const cx = mx - nx * sg * (R - Math.abs(f)), cy = my - ny * sg * (R - Math.abs(f)), a1 = Math.atan2(w.y1 - cy, w.x1 - cx); let a2 = Math.atan2(w.y2 - cy, w.x2 - cx);
      const am = Math.atan2(my + nx * sg * Math.abs(f) - cy + (ny - nx) * 0, mx + nx * sg * Math.abs(f) - cx);   /* ponto do meio do arco */
      let da = a2 - a1; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      const meio = a1 + da / 2, cheg = Math.atan2(Math.sin(am - meio), Math.cos(am - meio)); if (Math.abs(cheg) > Math.PI / 2) da = da > 0 ? da - TAU : da + TAU;
      n = n || Math.max(4, Math.ceil(Math.abs(da) * R / 0.5)); const out = [];
      for (let i = 0; i <= n; i++) { const a = a1 + da * i / n; out.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
      out[0] = [w.x1, w.y1]; out[n] = [w.x2, w.y2]; return out;
    },
    expandir(walls, map) {
      if (!walls || !walls.some((w) => Math.abs(+w.curva || 0) >= 0.01)) return walls;
      const comVao = new Set([].concat((map && map.portas) || [], (map && map.janelas) || []).map((e) => e.parentWallId));
      const out = []; walls.forEach((w) => { if (Math.abs(+w.curva || 0) < 0.01 || comVao.has(w.id)) { out.push(w); return; } const pts = this.pontos(w); for (let i = 0; i < pts.length - 1; i++) out.push(Object.assign({}, w, { x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], _corda: i })); });
      return out;
    },
  };
  window.ParedesCurvas = ParedesCurvas;
  function ganchoAnalyze() {
    const M = window.Mapping; if (!M || !M.analyzeWalls || M._mbCurvas) return; M._mbCurvas = true;
    const orig = M.analyzeWalls.bind(M); M.analyzeWalls = function (map, opc) { const r = orig(map, opc); return ParedesCurvas.expandir(r, map); };
  }

  // ═════════════════════════════ CONVERSÃO dos prédios monolíticos ═════════════════════════════
  const CONVERTIVEIS = {
    'predio-comercial': (o) => ({ uso: 'corporativo', andares: Math.min(30, (o.predio && +o.predio.andares) || 30), fachada: 'vidro', nome: (o.predio && o.predio.nome) || (o.nome && !/^Pr[eé]dio/.test(o.nome) ? o.nome : 'TORRE CORPORATIVA') }),
    /* [378ª] "O objetivo é usar todos os itens do catálogo de objetos para testá-los e verificar se estão funcionando": o "Bloco de apartamentos — 4 andares" saía
       com 16 andares e o "Pronto-socorro — 2 andares" com 3; o sobrado (lote de 10 × 20 m) virava um prédio de 22 × 20 m com fachada de vidro, porque 22 m é a
       menor largura deste gerador: ele fica como é no catálogo, com garagem e jardim (null = não converte). */
    'predio-residencial': (o) => (o.modelo === 'sobrado' ? null : { uso: 'residencial', andares: o.modelo === 'bloco_4' ? 4 : o.modelo === 'bloco_8' ? 8 : 16 }),
    hospital: (o) => ({ uso: 'hospital', andares: o.modelo === 'ubs' ? 1 : o.modelo === 'geral' ? 6 : 2 }),
    'delegacia-policia': (o) => ({ uso: 'publico', andares: o.modelo === 'batalhao' ? 4 : 2, nome: o.modelo === 'batalhao' ? 'DEPARTAMENTO DE POLÍCIA' : 'DELEGACIA DE POLÍCIA' }),
    'quartel-bombeiros': () => ({ uso: 'publico', andares: 2, nome: 'CORPO DE BOMBEIROS' }),
  };
  const PREF_AUTO = 'od.modular.auto';
  const autoConverter = { get() { try { return localStorage.getItem(PREF_AUTO) !== '0'; } catch (e) { return true; } }, set(v) { try { localStorage.setItem(PREF_AUTO, v ? '1' : '0'); } catch (e) { /* ignora */ } } };
  /** Converte o objeto monolítico NO LUGAR (mesmo id): vira o totem e as peças são geradas em volta. Guarda o original para "voltar". */
  function converter(map, o, opc) {
    const f = CONVERTIVEIS[o.tipo], pf = f && f(o); if (!pf) return 0; const m0 = OD.REG[o.tipo] && OD.REG[o.tipo].modelos[OD.modeloDe(o)];
    const W = +o.largura || (m0 && m0.w) || 30, Dd = +o.profundidade || (m0 && m0.d) || 22.5, origem = JSON.parse(JSON.stringify(o)); delete origem.id;
    const p = Object.assign({ largura: cl(W, 22, 60), profundidade: cl(Dd, 16, 45), mobiliados: 2, cx: o.x, cy: o.y, ang: o.angulo || 0 }, pf);
    Object.keys(o).forEach((k) => { if (['id', 'x', 'y', 'piso', 'layerId', 'criadoEm'].indexOf(k) < 0) delete o[k]; });
    Object.assign(o, { tipo: 'edificio-modular', modelo: 'totem', largura: 1.6, profundidade: 0.5, altura: 2.6, elevacao: 0, angulo: p.ang, nome: 'Totem — ' + (p.nome || USOS[p.uso].nome), classes: ['edificio-modular'], modular: Object.assign({ origem }, p) });
    return gerar(map, o, opc);
  }
  /** Volta ao prédio monolítico original (as peças saem). */
  function voltarMonolitico(map, mk) {
    const og = mk.modular && mk.modular.origem; if (!og) return false; remover(map, mk, { manterTotem: true, semAtualizar: true });
    const id = mk.id, x = mk.modular.cx, y = mk.modular.cy; Object.keys(mk).forEach((k) => { if (k !== 'id') delete mk[k]; }); Object.assign(mk, og, { id, x, y });
    depoisDeMudar(map, 'predio-modular'); return true;
  }
  function ganchoAddObject() {
    const M = window.Mapping; if (!M || !M.addObject || M._mbAdd) return; M._mbAdd = true;
    const orig = M.addObject.bind(M);
    M.addObject = function (map, x, y, tipo, extra) {
      const o = orig(map, x, y, tipo, extra); const ex = extra || {};
      try {
        if (o && !ex.geradoPor && !ex._monolitico && !ex.edificioId) {
          let gerou = false;
          if (CONVERTIVEIS[tipo] && autoConverter.get() && !M._mbGerando) { M._mbGerando = true; try { let np = 0; (M.emLote ? (f) => M.emLote(f) : (f) => f())(() => { np = converter(map, o, { semAtualizar: true }) || 0; }); gerou = np > 0; } finally { M._mbGerando = false; } }   /* [223ª] em lote */
          else if (tipo === 'edificio-modular' && !(ex.modular && ex.modular.gerado) && !M._mbGerando) { o.modular = Object.assign({}, BASE, ex.modular || {}, { cx: x, cy: y }); M._mbGerando = true; try { (M.emLote ? (f) => M.emLote(f) : (f) => f())(() => gerar(map, o, { semAtualizar: true })); gerou = true; } finally { M._mbGerando = false; } }
          /* colocado pelo 3D: quem chamou só desenha o totem (incremental) — a cena inteira é refeita logo depois para mostrar as peças */
          if (gerou && window.View3D && View3D._engine && View3D._map === map) setTimeout(() => depoisDeMudar(map, 'predio-modular'), 60);
        }
      } catch (e) { console.warn('[Prédio modular] geração:', e); }
      return o;
    };
    const rmO = M.removeObject.bind(M), rmW = M.removeWall.bind(M);
    M.removeObject = function (map, id) { const a = (map.objects || []).find((o) => o.id === id); const r = rmO(map, id); if (a && a.edificioId) agendar(map); return r; };
    M.removeWall = function (map, id) { const a = (map.walls || []).find((w) => w.id === id); const r = rmW(map, id); if (a && a.edificioId) agendar(map); return r; };
  }

  // ═════════════════════════════ TOTEM (o objeto 'edificio-modular') ═════════════════════════════
  function totem(P, c) {
    const { K, obj } = c, b = norm(obj.modular), uso = USOS[b.uso];
    const corM = b.corMarca || uso.cor;   /* [214ª] cor da marca */
    const chave = 'mb_totem_' + b.uso + '_' + (b.nome + '|' + (b.slogan || '') + '|' + corM).replace(/[^\w|]/g, '_').slice(0, 70);
    const tx = K.textura(chave, (g, w, h) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = corM; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 10, w, 10);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 15px system-ui,sans-serif'; g.fillText(uso.rotulo.split(' (')[0].toUpperCase(), w / 2, 18);
      const pal = String(b.nome).split(' '), linhas = []; let atual = ''; pal.forEach((p) => { if ((atual + ' ' + p).trim().length > 12) { if (atual) linhas.push(atual); atual = p; } else atual = (atual + ' ' + p).trim(); }); if (atual) linhas.push(atual);
      g.font = 'bold 26px system-ui,sans-serif'; linhas.slice(0, 4).forEach((l, i) => g.fillText(l, w / 2, 78 + i * 32));
      if (b.slogan) { g.font = 'italic 14px system-ui,sans-serif'; g.fillStyle = '#cbd5e1'; String(b.slogan).slice(0, 40).match(/.{1,20}(\s|$)/g).slice(0, 2).forEach((l, i) => g.fillText(l.trim(), w / 2, 220 + i * 18)); }
      g.font = '12px monospace'; g.fillStyle = '#94a3b8'; g.fillText(b.andares + ' pavimentos · ' + b.largura + ' × ' + b.profundidade + ' m', w / 2, h - 18);
    }, 192, 300);
    P.caixa(1.7, 0.18, 0.6, 0, 0.09, 0, K.pintado(0x4b5563));
    P.caixa(1.5, 2.3, 0.36, 0, 0.18 + 1.15, 0, K.pintado(0x1f2937), { r: 0.03 });
    P.plano(1.38, 2.16, 0, 0.18 + 1.15, 0.181, tx);
    P.plano(1.38, 2.16, 0, 0.18 + 1.15, -0.181, tx, { ry: Math.PI });
    P.caixa(1.52, 0.06, 0.38, 0, 2.5, 0, K.emissor(parseInt(corM.slice(1), 16), 0.6));
    const col = obj.modular && obj.modular.colapso;
    if (col) {   /* monte de entulho no lugar dos andares que caíram (centro do prédio fica a −(P/2 + 3,2) no eixo z local do totem) */
      const zc = -(b.profundidade / 2 + 3.2), hP = cl((b.andares - col.andar) * 0.5, 1.2, 14), conc = K.pintado(0x8f9396), esc2 = K.pintado(0x5d6166); let s = 7;
      const rn = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 4; i++) { const f = 1 - i * 0.2; P.caixa(b.largura * f * 0.9, hP * 0.22, b.profundidade * f * 0.9, (rn() - 0.5) * 2, hP * 0.11 + i * hP * 0.2 + (col.andar > 0 ? 0 : 0), zc + (rn() - 0.5) * 2, i % 2 ? esc2 : conc, { ry: (rn() - 0.5) * 0.2 }); }
      for (let i = 0; i < 40; i++) { const sz = 0.3 + rn() * 1.2; P.caixa(sz * 1.6, sz * 0.5, sz, (rn() - 0.5) * b.largura * 1.1, sz * 0.25, zc + (rn() - 0.5) * b.profundidade * 1.1, conc, { rx: rn(), ry: rn() * 3, rz: rn() }); }
    }
  }
  function painel(obj) {
    const b = norm(obj.modular), est = obj._estado, N = b.andares, S = b.subsolos || 0, oc = new Set((obj.modular && obj.modular.ocultos) || []), G = GERADORES[b.uso];
    const ks = []; for (let k = -S; k <= N; k++) ks.push(k);   /* [213ª] andares de −S (subsolos) até N (cobertura) */
    const opt = (o, v) => Object.keys(o).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(o[k].rotulo || o[k]) + '</option>').join('');
    const fld = (rot, html, dica) => '<label class="map-panel-field" title="' + esc(dica || '') + '"><span>' + rot + '</span>' + html + '</label>';
    let h = '<div class="map-panel-section"><div class="map-panel-section-title">🏢 Prédio modular (agrupamento de peças)</div>'
      + '<div style="font-size:11px;opacity:.8;margin-bottom:6px">Cada laje, pilar, viga, parede, porta, janela, escada, elevador, duto, tubo, quadro, luminária, vaso e ralo é um objeto do mapa: selecione, mova, altere ou exclua qualquer um. Arrastar ESTE totem no 2D move o prédio inteiro.</div>'
      + fld('Uso', '<select data-mb="uso">' + opt(USOS, b.uso) + '</select>') + fld('Nome', '<input data-mb="nome" value="' + esc(b.nome) + '">') + fld('Slogan', '<input data-mb="slogan" value="' + esc(b.slogan || '') + '" placeholder="(identidade corporativa)">')
      + fld('Cor da marca', '<input type="color" data-mb="corMarca" value="' + esc(b.corMarca || ((USOS[b.uso] || {}).cor) || '#1e3a8a') + '" title="Cor da identidade corporativa (monograma, filete de LED do letreiro, faixas)">') + fld('Andares', '<input type="number" min="1" max="60" data-mb="andares" value="' + N + '">', 'Pavimentos acima do térreo + térreo (1–60). Pé-direito = altura entre andares do mapa.')
      + (G && G.subsolos ? fld('Subsolos (garagem)', '<input type="number" min="0" max="' + G.subsolos + '" data-mb="subsolos" value="' + S + '">', 'Níveis de estacionamento abaixo do térreo (escadas e elevadores descem até eles).') : '')
      + fld('Andares com instalações', '<input type="number" min="0" max="' + N + '" data-mb="mobiliados" value="' + b.mobiliados + '">', 'A partir do térreo: luminárias, interruptores, tomadas, RJ45, fancoils, dutos, difusores, sanitários e mobiliário. Os demais andares ficam "core & shell" (laje corporativa entregue no contrapiso).')
      + fld('Largura × profundidade (m)', '<span style="display:flex;gap:4px"><input type="number" min="22" max="60" step="0.5" data-mb="largura" value="' + b.largura + '" style="width:50%"><input type="number" min="16" max="45" step="0.5" data-mb="profundidade" value="' + b.profundidade + '" style="width:50%"></span>')
      + fld('Fachada', '<select data-mb="fachada"><option value="vidro"' + (b.fachada === 'vidro' ? ' selected' : '') + '>Pele de vidro (paredes de vidro)</option><option value="alvenaria"' + (b.fachada === 'alvenaria' ? ' selected' : '') + '>Alvenaria com janelas</option></select>')
      + '<button type="button" class="btn sm primary" data-mb-gerar style="width:100%;margin-top:4px" title="Apaga as peças atuais deste prédio e gera de novo com estes parâmetros (alterações individuais feitas nas peças se perdem).">🏗️ Refazer as peças com estes parâmetros</button></div>';
    if (est) {
      const semApoio = est.primeiroSemApoio, semEn = est.energia.filter((x) => !x).length, semAg = est.agua.filter((x) => !x).length, semLk = est.link.filter((x) => !x).length;
      h += '<div class="map-panel-section"><div class="map-panel-section-title">🕸️ Grafos do prédio (' + est.pecas + ' peças)</div><div style="font-size:12px;line-height:1.55">'
        + (semApoio == null ? '🟢 Integridade: todas as lajes apoiadas' : '🔴 Integridade: ' + esc(rotAndar(semApoio, N)) + ' sem apoio') + '<br>'
        + (semEn ? '🟠 Energia (busway): ' + semEn + ' andar(es) sem energia' : '🟢 Energia: busway contínuo, ' + N + ' quadros energizados') + '<br>'
        + (semAg ? '🟠 Água: ' + semAg + ' andar(es) sem água (prumada/reservatório)' : '🟢 Água: reservatório → prumada → ramais') + '<br>'
        + (semLk ? '🟠 Dados: ' + semLk + ' andar(es) sem link' : '🟢 Dados: leito de cabos contínuo') + '<br>'
        + '🌬️ HVAC: ' + est.hvac.ok + '/' + est.hvac.total + ' difusores soprando' + (obj.modular && obj.modular.colapso ? '<br>🏚️ Colapsou a partir do ' + esc(rotAndar(obj.modular.colapso.andar, N)) : '') + '</div></div>';
    }
    const a2d = obj.modular && obj.modular.andar2D;
    h += '<div class="map-panel-section"><div class="map-panel-section-title">👁️ Andares</div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:3px;max-height:120px;overflow:auto">'
      + ks.map((k) => '<button type="button" class="btn sm ' + (oc.has(k) ? 'secondary' : 'primary') + '" data-mb-vis="' + k + '" title="' + esc(rotAndar(k, N)) + ': mostrar/ocultar">' + (k === 0 ? 'T' : k === N ? 'C' : k) + '</button>').join('') + '</div>'
      + '<label class="map-panel-field" title="Na planta baixa (2D) os andares ficam um sobre o outro; escolha qual aparece (os outros continuam no mapa e no 3D)."><span>Andar mostrado no 2D</span><select data-mb-2d><option value=""' + (a2d == null || a2d === '' ? ' selected' : '') + '>Todos (sobrepostos)</option>' + ks.map((k) => '<option value="' + k + '"' + (a2d !== '' && a2d != null && +a2d === k ? ' selected' : '') + '>' + esc(rotAndar(k, N)) + '</option>').join('') + '</select></label>'
      + '<div style="display:flex;gap:4px;margin-top:6px"><select data-mb-andar style="flex:1">' + ks.map((k) => '<option value="' + k + '">' + esc(rotAndar(k, N)) + '</option>').join('') + '</select><button type="button" class="btn sm danger" data-mb-excluir-andar>🗑️ Excluir andar</button></div></div>'
      + (G && G.painelExtra ? (G.painelExtra(obj) || '') : '')
      + '<div class="map-panel-section"><div style="display:flex;flex-wrap:wrap;gap:4px"><button type="button" class="btn sm secondary" data-mb-desagrupar title="As peças ficam no mapa, soltas; só o totem sai.">🔓 Desagrupar</button><button type="button" class="btn sm danger" data-mb-excluir title="Exclui todas as peças do prédio e o totem.">🧨 Excluir prédio inteiro</button>'
      + (obj.modular && obj.modular.origem ? '<button type="button" class="btn sm secondary" data-mb-voltar>↩️ Voltar ao prédio monolítico</button>' : '') + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-mb-auto style="width:auto"' + (autoConverter.get() ? ' checked' : '') + '><span>Prédios novos da categoria cidade já nascem como peças</span></label></div>';
    return h;
  }
  function mapaDoPainel(ctx) { return (ctx && ctx.map) || (window.View3D && View3D._map && View3D._engine ? View3D._map : null) || (window.MapView && MapView._map) || null; }
  function wire(panel, obj, ctx, salvarCampo) {
    const map = mapaDoPainel(ctx), live = () => (map && (map.objects || []).find((o) => o.id === obj.id)) || obj;
    if (map) reavaliar(map, { semEfeitos: true });
    panel.querySelectorAll('[data-mb]').forEach((el) => el.addEventListener('change', () => { const k = el.dataset.mb, v = el.type === 'number' ? +el.value : el.value; const o = live(); o.modular = Object.assign({}, o.modular, { [k]: v }); salvarCampo({ modular: o.modular }); if (/^(nome|slogan|corMarca)$/.test(k) && window.IdentidadeCorporativa) setTimeout(() => IdentidadeCorporativa.aplicar(map, o.id), 50); }));   /* [214ª] letreiros e robô acompanham o totem */
    const q = (s) => panel.querySelector(s);
    let conf = 0;
    q('[data-mb-gerar]')?.addEventListener('click', (ev) => { if (!conf) { conf = 1; { const l = live(); ev.target.textContent = l && l.modular && l.modular.travado378 ? '⚠️ Apaga TODAS as salas deste projeto e refaz o prédio de fábrica. Clique de novo para confirmar' : '⚠️ Clique de novo para confirmar'; } setTimeout(() => { conf = 0; ev.target.textContent = '🏗️ Refazer as peças com estes parâmetros'; }, 3500); return; } const n = gerar(map, live()); toast('🏗️ ' + n + ' peças geradas.'); });
    panel.querySelectorAll('[data-mb-vis]').forEach((bt) => bt.addEventListener('click', () => { const o = live(), k = +bt.dataset.mbVis, s = new Set((o.modular && o.modular.ocultos) || []); if (s.has(k)) s.delete(k); else s.add(k); o.modular = Object.assign({}, o.modular, { ocultos: [...s] }); aplicarVisibilidade(map, o); bt.classList.toggle('primary', !s.has(k)); bt.classList.toggle('secondary', s.has(k)); depoisDeMudar(map, 'predio-modular'); }));
    q('[data-mb-excluir-andar]')?.addEventListener('click', () => { const k = +q('[data-mb-andar]').value; excluirAndar(map, live(), k); toast('🗑️ ' + rotAndar(k, norm(live().modular).andares) + ' excluído — grafos refeitos.'); });
    q('[data-mb-desagrupar]')?.addEventListener('click', () => { desagrupar(map, live()); toast('🔓 Peças desagrupadas.'); });
    q('[data-mb-excluir]')?.addEventListener('click', () => { remover(map, live()); toast('🧨 Prédio excluído.'); });
    q('[data-mb-voltar]')?.addEventListener('click', () => { voltarMonolitico(map, live()); toast('↩️ Prédio monolítico restaurado.'); });
    q('[data-mb-auto]')?.addEventListener('change', (ev) => autoConverter.set(ev.target.checked));
    q('[data-mb-2d]')?.addEventListener('change', (ev) => { const o = live(), v = ev.target.value; o.modular = Object.assign({}, o.modular, { andar2D: v === '' ? null : +v }); salvarCampo({ modular: o.modular }); if (window.MapView) MapView._redrawDirty = true; });   /* [213ª] */
    const G = GERADORES[norm(live().modular).uso]; if (G && G.wireExtra) try { G.wireExtra(panel, live(), map, toast); } catch (e) { console.warn('[Prédio modular] painel:', e); }
  }
  /** Botão "Converter em peças" no painel dos prédios monolíticos. */
  function ganchoPaineisMonoliticos() {
    Object.keys(CONVERTIVEIS).forEach((t) => {
      const d = OD.REG[t]; if (!d || d._mb) return; d._mb = true; const pe = d.painelExtra, we = d.wireExtra;
      d.painelExtra = (o) => (pe ? (pe(o) || '') : '') + (!CONVERTIVEIS[t](o) ? '' : '<div class="map-panel-section"><button type="button" class="btn sm primary" data-mb-converter style="width:100%" title="Troca este objeto único por um agrupamento de peças individuais (lajes, pilares, paredes, portas, instalações…), editáveis uma a uma.">🧩 Converter em prédio de peças individuais</button></div>');
      d.wireExtra = (panel, o, ctx, salvar) => { if (we) we(panel, o, ctx, salvar); panel.querySelector('[data-mb-converter]')?.addEventListener('click', () => { const map = mapaDoPainel(ctx), live = (map && (map.objects || []).find((x) => x.id === o.id)) || o; const n = converter(map, live); toast('🧩 Convertido: ' + n + ' peças.'); }); };
    });
  }

  // ─────────────────────────── registro do tipo ───────────────────────────
  const ICONE = '<rect x="5" y="3" width="14" height="18"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/><path d="M3 21h18"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('edificio-modular', { rotulo: 'Prédio modular (peças individuais)', categoria: 'cidade', especial: true, perfil: { w: 1.6, d: 0.5, h: 2.6, y0: 0, color: 0x1e3a8a }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('edificio-modular', 'cidade');
  OD.registrar('edificio-modular', { rotulo: 'Prédio modular (agrupamento de peças)', padrao: 'totem', modelos: { totem: { rotulo: 'Totem de identificação do prédio (controla o agrupamento)', info: 'Ao colocar, o prédio inteiro é gerado como peças individuais', w: 1.6, d: 0.5, h: 2.6, build: totem } }, painelExtra: painel, wireExtra: wire });

  // ─────────────────────────── ganchos e loop ───────────────────────────
  let _sig = '', _t = 0;
  function quadro(dt, view, eng) {
    dt = Math.min(dt || 0.016, 0.1); ganchosView(); ouvirBotoeiras(); ouvirTeclado();
    if (view && view._map) {
      quadroElevadores(dt, view, eng);
      _t += dt; if (_t > 0.5) { _t = 0; const s = assinatura(view._map); if (s !== _sig) { const prim = !_sig; _sig = s; reavaliar(view._map, { semEfeitos: prim }); } totens(view._map).forEach((mk) => { if (mk.modular && mk.modular.colapsoPendente != null && !mk._colapsando) colapsar(view._map, mk, mk.modular.colapsoPendente); }); }
    }
  }
  function instalar() {
    ganchoAddObject(); ganchoPisoCabine(); ganchoAnalyze(); ganchoPaineisMonoliticos();
    const ETS = window.EnvironmentTimeSystem; if (ETS && ETS.porQuadro && ETS.porQuadro.indexOf(quadro) < 0) ETS.porQuadro.push(quadro);
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);

  window.ModularBuildingEngine = { USOS, BASE, E, NUCLEO, norm, gerar, remover, desagrupar, excluirAndar, aplicarVisibilidade, arrastar, reavaliar, agendar, assinatura, colapsar, converter, voltarMonolitico,
    chamar, cabines, pecasDe, totens, subtrair, lance, rotAndar, xf, paraLocal, autoConverter, CONVERTIVEIS, _elev, painelCabine, quadro,
    /* [213ª] */ GERADORES, registrarGerador, despachar, ganchosElevador, abrirPorta, fecharPorta, alarme, cabineDaCamera, stEl, limparEletrica, depoisDeMudar };
})();
