/* =====================================================================================================================
 * js/objetos/od-campus-if.js — [240ª rodada, 13/10/2026] CAMPUS DO INSTITUTO DE FÍSICA DA UFRGS — CAMPUS DO VALE (window.CampusIF).
 *
 * Pedido (resumo): o mapa 'IF-mapa.json' tem a estrutura de UM prédio do Instituto de Física (UFRGS, Campus do Vale) em construção — pilares,
 * vigas, lajes, vigas-calha da cobertura e a passarela coberta com abóbadas. "São 6 prédios como este (sendo o que já está sendo construído
 * um deles) mais 7 prédios ao lado deles. Também têm passarelas. Termine-os": mesas, cadeiras, laboratórios no 2º andar de 3 prédios, rede
 * (sala de TI neste prédio, no meio, 2º andar, lado leste), elétrica (luminárias, interruptores, tomadas, rack com switch e patch panels),
 * escadas com corrimão (e o corrimão amarelo de conexões roscadas na passarela), robôs de limpeza, banheiros com água e esgoto funcionais,
 * eletrocalhas com os cabos passando por elas, quadro-branco e projetores. + "os 6 prédios a leste têm 5 pilares no meio; os 7 prédios a
 * oeste têm 7 pilares no meio (são mais compridos)".
 *
 * COMO FICA (gerar(map) a partir da estrutura do mapa — a do prédio original é usada como MOLDE e nada dela é apagado):
 *   • IMPLANTAÇÃO (vista de satélite do Google Maps enviada): no mapa, +x = norte, +y = oeste. A passarela coberta do molde é o EIXO: corre
 *     norte–sul (eixo x do mapa) entre as duas fileiras de prédios, em vãos de 7,5 m. A leste dela (lado −y), 6 prédios do modelo do mapa
 *     (6 vãos, 5 pilares no meio, 45 m), um a cada 22,5 m (3 vãos da passarela) — o mais ao norte é o prédio em construção; a oeste (lado +y),
 *     de frente para a passarela, 7 prédios mais compridos (8 vãos, 7 pilares no meio, 60 m: a estrutura do molde é esticada repetindo o vão
 *     do meio), começando um passo mais ao norte; no extremo oeste, 3 prédios do modelo em fila norte–sul (girados 90°). A passarela é
 *     estendida (copiando um vão do molde) até cobrir as duas fileiras.
 *   • ACABAMENTO de cada prédio (térreo e 2º andar): piso, fachadas de alvenaria com janelas, porta de entrada, corredor central entre os
 *     pilares do meio, salas de aula (quadro-branco, projetor no teto, mesas, cadeiras, mesa e PC do professor), salas de professores,
 *     secretaria, laboratórios (2º andar dos prédios 2, 3 e 4: bancadas, PCs, banquetas, pia, armário), sanitários masculino e feminino (vasos
 *     com divisórias, mictórios, bancada com cubas, ralos, dispensers), escada em U de 2 lances com patamar na torre de escada do molde e
 *     corrimão, sala técnica (quadro de distribuição, rack), robô aspirador com base em cada andar, extintores, bebedouro.
 *   • ELÉTRICA: um quadro de distribuição por andar, circuitos de iluminação (salas e corredor/sanitários) e de tomadas; cada sala tem
 *     interruptor ligado às luminárias de calha (fio virtual do sistema elétrico) e tomadas; cada PC tem tomada.
 *   • REDE: tomada de rede (espelho) por ponto, cabo Cat6 do espelho subindo à ELETROCALHA do corredor e seguindo por ela até o patch panel
 *     do rack do prédio (sala técnica, 2º andar); patch cord patch panel → switch. No prédio original (em construção) fica a SALA DE TI (meio do
 *     prédio, 2º andar, lado leste) com o rack principal (2 switches de 48 portas, 2 patch panels, servidores, nobreak); os racks dos outros
 *     prédios sobem por fibra óptica pela eletrocalha da passarela até ela. PCs com IP fixo (10.30.prédio.n).
 *   • ÁGUA E ESGOTO: reservatório na cobertura sobre os sanitários, prumada e ramais de água fria; cada peça sanitária tem o seu ramal de
 *     esgoto (no 2º andar, sob a laje e descendo pela queda) até a caixa de inspeção fora do prédio, que segue ao poço de visita da rede
 *     pública — o grafo do esgoto (BathroomSanitarySystem/UndergroundSewageSystem) fica sem pontas soltas.
 *   • PASSARELA: corrimão amarelo (alumínio com conexões roscadas) dos dois lados.
 *   • DESEMPENHO: a estrutura (pilares, vigas, lajes, abóbadas, vigas-calha) e as paredes ficam ASSADAS (Assador: um grupo por prédio e um da
 *     passarela) e cada prédio vira um SETOR DE RENDERIZAÇÃO (o interior só é montado com a câmera dentro dele).
 * Fontes: pesquisa 53 (assets/pesquisas). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, r3 = (v) => Math.round(v * 1000) / 1000;
  /* geometria do molde (prédio do mapa enviado): linhas de pilares e faces */
  const G = { W0: -9.02, E0: 8.88, XA: -1.33, XB: 1.21, XW: -8.74, XE: 8.6, Y0: -1.47, YF: -1.6, PASSO: 7.5, F1: 3.66, TETO0: 3.53, TETO1: 6.26, PAR0: 3.53, PAR1: 2.6, LAJE: 0.13, STX0: 1.21, STX1: 4.6, STY: -42.7, PITCH: 22.5, PASS_Y: 1.315, DYO: 2.63, DYX: 82.07 };   /* PITCH = 3 vãos da passarela; DYO: a fileira oeste espelha a leste em volta do eixo da passarela (y = 1,315) */
  const LABS = ['Laboratório de Óptica', 'Laboratório de Eletromagnetismo', 'Laboratório de Mecânica', 'Laboratório de Física Moderna', 'Laboratório de Termodinâmica', 'Laboratório de Eletrônica', 'Laboratório de Física Nuclear', 'Laboratório de Materiais', 'Laboratório de Astronomia', 'Laboratório de Instrumentação'];
  const ehPassarela = (x, y) => y > -1.25 || x < -9.6;
  const tam = (o) => { const a = o.angulo || 0, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), W = +o.largura || 0, D = +o.profundidade || 0; return { ex: c * W + s * D, ey: s * W + c * D }; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /** Transformação do prédio: local (molde) → mundo (rotação de 0, 90° ou 180° + deslocamento). */
  function prepPredio(B) {
    const c = Math.round(Math.cos(B.th)), sn = Math.round(Math.sin(B.th));
    B.T = (x, y) => ({ x: r3(B.dx + x * c - y * sn), y: r3(B.dy + x * sn + y * c) });
    B.Ti = (X, Y) => { const a = X - B.dx, b = Y - B.dy; return { x: a * c + b * sn, y: -a * sn + b * c }; };
    B.A = (a) => (a || 0) + B.th; return B;
  }
  const uidLocal = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));

  /** Camadas do campus (grupo "Campus IF-UFRGS" na árvore de camadas): cada peça nova vai para a camada do seu papel. */
  const CAMADAS = [['estrutura', 'Estrutura, pisos e escadas'], ['paredes', 'Paredes, portas e janelas'], ['mobiliario', 'Mobiliário, quadros e projetores'], ['eletrica', 'Elétrica (luminárias, interruptores, tomadas, quadros)'], ['rede', 'Rede e TI (racks, eletrocalhas, PCs)'], ['hidraulica', 'Água, esgoto e banheiros'], ['passarela', 'Passarela (corrimão, fibras)'], ['setores', 'Setores de renderização']];
  const PAPEL_CAMADA = { piso: 'estrutura', escada: 'estrutura', corrimao: 'estrutura', estrutura: 'estrutura', parede: 'paredes', porta: 'paredes', janela: 'paredes', mobiliario: 'mobiliario', quadro: 'mobiliario', projetor: 'mobiliario', robo: 'mobiliario', extintor: 'mobiliario', placa: 'mobiliario', ar: 'eletrica', luminaria: 'eletrica', interruptor: 'eletrica', tomada: 'eletrica', 'quadro-eletrico': 'eletrica', pc: 'rede', rede: 'rede', rack: 'rede', eletrocalha: 'rede', banheiro: 'hidraulica', agua: 'hidraulica', esgoto: 'hidraulica', passarela: 'passarela', setor: 'setores' };
  let _camadas = null;
  function prepararCamadas(map, mostrar) {
    map.layers = map.layers || []; const ids = {}, gid = 'lgrp_if';
    const novas = []; CAMADAS.forEach(([k, nome]) => { let L = map.layers.find((l) => l.camadaIf === k); if (!L) { L = { id: 'layer_if_' + k, nome: 'IF — ' + nome, visivel: true, bloqueada: false, opacidade: 255, criadoEm: new Date().toISOString(), grupoPai: gid, camadaIf: k }; novas.push(L); } ids[k] = L.id; });
    map.layers.unshift(...novas);   /* primeiras da lista: peças criadas depois sem camada (ex.: ramais de descarga refeitos pelo esgoto) caem numa camada visível */
    if (Array.isArray(map.camadasNos) && !map.camadasNos.some((n) => n.id === gid)) map.camadasNos.push({ id: gid, tipo: 'grupo', nome: 'Campus IF-UFRGS (gerado)', pai: null, visivel: true, formato: 'pasta', estilo: 'grade', alternar: 'segurar', expandido: true, criadoEm: Date.now() });
    if (map.camadasOrdem && typeof map.camadasOrdem === 'object') { const O = map.camadasOrdem; O._raiz = O._raiz || []; if (O._raiz.indexOf('n:' + gid) < 0) O._raiz.unshift('n:' + gid); O[gid] = CAMADAS.map(([k]) => 'c:' + ids[k]); }
    /* o campus pronto aparece inteiro: camadas do molde visíveis e opacas (as medidas continuam ocultas) */
    if (mostrar !== false) map.layers.forEach((l) => { if (/medida/i.test(l.nome || '')) return; l.visivel = true; l.opacidade = 255; });
    _camadas = ids; return ids;
  }
  const camadaDe = (papel) => (_camadas && _camadas[PAPEL_CAMADA[papel] || 'mobiliario']) || undefined;

  /** Confere se o mapa tem o molde (pilares do prédio nas posições do IF-mapa). */
  function temMolde(map) {
    const P = (map.objects || []).filter((o) => o.tipo === 'pilar');
    const perto = (x, y) => P.some((p) => Math.abs(p.x - x) < 0.3 && Math.abs(p.y - y) < 0.3);
    return perto(G.E0, -46.47) && perto(G.W0, -1.47) && perto(G.XA, -23.96) && perto(G.XB, -23.96);
  }

  function gerar(map, opc) {
    opc = opc || {};
    if (!map || !window.Mapping) return { ok: false, erro: 'Sem mapa.' };
    if (!temMolde(map)) return { ok: false, erro: 'O mapa não tem a estrutura do prédio do IF (molde).' };
    if ((map.objects || []).some((o) => o.campusIF)) return { ok: false, erro: 'O campus já foi gerado neste mapa (remova antes com CampusIF.remover).' };
    const M = window.Mapping, t0 = performance.now();
    const lajeOrig = (map.objects || []).filter((o) => o.tipo === 'piso' && Math.abs((o.elevacao || 0) - G.TETO0) < 0.05 && tam(o).ey > 40).map(clone);
    prepararCamadas(map, opc.mostrarCamadas);
    const molde = { obj: (map.objects || []).filter((o) => !o.campusIF), walls: (map.walls || []).slice(), portas: (map.portas || []).slice(), janelas: (map.janelas || []).slice() };
    const cont = { obj: 0, paredes: 0, portas: 0, janelas: 0, cabos: 0 };
    if (!Array.isArray(map.cabos)) map.cabos = []; if (!Array.isArray(map.pcCabos)) map.pcCabos = [];
    const el = window.Eletrica && Eletrica.dados ? Eletrica.dados(map) : (map.eletrica = map.eletrica || { ativo: true, modo: 'virtual', ligacoes: [], circuitos: [], comodos: [] });
    el.circuitos = el.circuitos || []; el.ligacoes = el.ligacoes || []; el.ativo = true;
    map.redeLan = Object.assign({}, map.redeLan || {}, { rede: '10.30.0.0', mascara: '255.255.0.0', gateway: '10.30.0.1', dhcp: '10.30.0.1', dns: '10.30.0.2', faixa: [100, 199], leases: (map.redeLan && map.redeLan.leases) || {} });
    const predios = [];
    const NLESTE = opc.leste != null ? opc.leste : 6, NOESTE = opc.oeste != null ? opc.oeste : 7, NEXT = opc.extremo != null ? opc.extremo : 3, P = G.PITCH;
    /* leste da passarela: modelo do mapa; o 1º (mais ao norte) é o próprio prédio em construção */
    for (let i = 0; i < NLESTE; i++) predios.push({ n: predios.length + 1, th: 0, dx: -P * i, dy: 0, longo: false, nb: 6, original: i === 0, labs: i >= 1 && i <= 3, lado: 'leste', nome: 'Prédio ' + (predios.length + 1) + (i === 0 ? ' (em construção)' : '') + ' — fileira leste' });
    /* oeste da passarela: compridos, girados 180° (frente para a passarela), um passo mais ao norte */
    for (let j = 0; j < NOESTE; j++) predios.push({ n: predios.length + 1, th: PI, dx: r3(P - P * j - 0.07), dy: G.DYO, longo: true, nb: 8, lado: 'oeste', nome: 'Prédio ' + (predios.length + 1) + ' — fileira oeste' });
    /* extremo oeste: 3 prédios do modelo em fila norte–sul (girados 90°) */
    for (let k = 0; k < NEXT; k++) predios.push({ n: predios.length + 1, th: PI / 2, dx: -18 - 48 * k, dy: G.DYX, longo: false, nb: 6, lado: 'extremo', nome: 'Prédio ' + (predios.length + 1) + ' — extremo oeste' });
    predios.forEach((B, i) => { B.i = i; prepPredio(B); });
    const xNorte = Math.max(3.62, ...predios.filter((B) => B.lado !== 'extremo').map((B) => B.T(-9.02, -1.47).x, 0), ...predios.filter((B) => B.lado !== 'extremo').map((B) => B.T(8.88, -1.47).x)) + 0.5;
    const xSul = Math.min(...predios.filter((B) => B.lado !== 'extremo').map((B) => Math.min(B.T(-9.02, -1.47).x, B.T(8.88, -1.47).x))) - 0.5;
    const fazer = () => {
      predios.forEach((B) => { if (!B.original) copiarEstrutura(map, molde, B, cont); });
      const ext = estenderPassarela(map, molde, xNorte, xSul, cont);
      const passarelaExtra = [];
      predios.forEach((B) => acabar(map, B, cont, el, predios));
      /* corrimão amarelo da passarela (dos dois lados), de ponta a ponta; abre na porta de cada prédio */
      const xLeste = ext.norte, xOeste = ext.sul;
      [0.06, 2.57].forEach((yy, i) => {
        /* trechos de no máximo 30 m; do lado dos prédios (norte) o corrimão abre na porta da passarela de cada prédio */
        const cortes = [];
        predios.filter((B) => B.lado === (i === 0 ? 'leste' : 'oeste')).forEach((B) => { const d = B.T(0.14, -1.6); cortes.push([d.x - 1.15, d.x + 1.15]); });
        const trechos = []; let a = xLeste;
        cortes.sort((p, q) => q[0] - p[0]).forEach(([c0, c1]) => { if (c1 < a && c0 > xOeste) { trechos.push([a, c1]); a = c0; } });
        trechos.push([a, xOeste]);
        trechos.forEach(([x1, x0]) => { for (let x = x1; x > x0 + 0.3; x -= 30) { const x2 = Math.max(x0, x - 30), L = x - x2; if (L < 0.4) continue; const o = M.addObject(map, r3((x + x2) / 2), yy, 'guarda-corpo', { piso: 0, elevacao: r3(G.TETO0 + G.LAJE), angulo: 0, largura: r3(L), profundidade: 0.1, altura: 0.86, cor: '#f2c200', guardaCorpo: { modelo: 'amarelo', formato: 'reto', desnivel: 0, espacamentoPostes: 1.31, espessura: 0.06, barras: 1, perfil: 'redondo', material: 'aluminio', entradaPiso: true, entradaPisoCm: 10, pisoAteCm: 30, chapaSolda: false, projecaoMinCm: 0 }, nome: 'Corrimão amarelo da passarela (' + (i ? 'lado oeste' : 'lado leste') + ')', campusIF: { predio: 0, papel: 'passarela' }, layerId: camadaDe('passarela') }); cont.obj++; passarelaExtra.push(o); } });
      });
      /* eletrocalha da passarela (fibras dos prédios até a sala de TI) */
      const ec = M.addObject(map, r3((xLeste + xOeste) / 2), 1.3, 'eletrocalha', { piso: 0, elevacao: 5.4, angulo: 0, largura: r3(xLeste - xOeste), profundidade: 0.3, altura: 0.1, modelo: 'perfurada', colisaoTopo: false, semY0: true, forma: 'retangulo', nome: 'Eletrocalha da passarela (fibras ópticas → Sala de TI)', campusIF: { predio: 0, papel: 'eletrocalha' }, layerId: camadaDe('passarela') }); cont.obj++; void ec;
      backbone(map, predios, cont);
    };
    if (M.emLote && !M._lote) M.emLote(fazer); else fazer();
    /* assar estrutura + paredes; setores por prédio */
    let assados = 0;
    if (window.Assador && opc.assar !== false) {
      predios.forEach((B) => {
        const ents = [];
        (map.objects || []).forEach((o) => { if (o.campusIF ? (o.campusIF.predio === B.n && o.campusIF.papel === 'estrutura') : (B.original && !ehPassarela(o.x, o.y) && Assador.assavel(o))) ents.push({ kind: 'object', e: o }); });
        (map.walls || []).forEach((w) => { if (w.campusIF ? w.campusIF.predio === B.n : (B.original && !ehPassarela((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2))) ents.push({ kind: 'wall', e: w }); });
        [['portas', 'porta'], ['janelas', 'janela']].forEach(([k, kind]) => (map[k] || []).forEach((d) => { if (d.campusIF ? d.campusIF.predio === B.n : (B.original && !ehPassarela(d.x, d.y))) ents.push({ kind, e: d }); }));   /* portas: só batente/guarnição (a folha continua animando) */
        const r = Assador.assar(map, ents, { nome: 'Estrutura e paredes — ' + B.nome, semSalvar: true }); assados += r.n;
      });
      const pas = (map.objects || []).filter((o) => (o.campusIF ? (o.campusIF.papel === 'passarela-estrutura' || o.campusIF.papel === 'passarela') : ehPassarela(o.x, o.y)) && Assador.assavel(o)).map((o) => ({ kind: 'object', e: o }));   /* inclui o corrimão amarelo (muitas peças por trecho) */
      assados += Assador.assar(map, pas, { nome: 'Passarela coberta (abóbadas)', semSalvar: true }).n;
    }
    if (opc.setores !== false) predios.forEach((B) => { const comp = B.nb * G.PASSO + 0.6, c0 = B.T(-1.57, G.Y0 - comp / 2 + 0.3); const sb = M.addObject(map, c0.x, c0.y, 'setor-render', { piso: 0, elevacao: -1.6, angulo: B.th, largura: 21.4, profundidade: r3(comp), altura: 8.2, setor: { nome: 'IF-UFRGS — ' + B.nome }, nome: 'IF-UFRGS — ' + B.nome, campusIF: { predio: B.n, papel: 'setor' }, layerId: camadaDe('setor') }); Object.assign(sb, { largura: 21.4, profundidade: r3(comp), altura: 8.2, elevacao: -1.6 });   /* inclui os ramais de esgoto enterrados até a caixa de inspeção (3 m a oeste) */ cont.obj++; });
    try { M.recalcBounds(map); } catch (e) { /* ignora */ }
    map.campusIF = { gerado: new Date().toISOString(), predios: predios.length, leste: NLESTE, oeste: NOESTE, extremo: NEXT, passarela: [xSul, xNorte], lista: predios.map((B) => ({ n: B.n, nome: B.nome, th: B.th, dx: B.dx, dy: B.dy, lado: B.lado, nb: B.nb, labs: !!B.labs })), lajeOriginal: lajeOrig };
    return { ok: true, predios: predios.length, cont, assados, ms: Math.round(performance.now() - t0) };
  }

  /** Copia a estrutura do prédio do molde para o prédio B (girada/deslocada; os compridos repetem o vão do meio). A passarela não vem junto. */
  function copiarEstrutura(map, molde, B, cont) {
    const R = -38.97, BAND = [-38.97, -31.47], ESTICA = 15;
    const add = (src, ly) => {
      const o = clone(src), p = B.T(src.x, src.y + (ly || 0)); o.id = uidLocal('obj'); o.x = p.x; o.y = p.y; o.angulo = r3(B.A(src.angulo)); delete o.assado; delete o.itemIds;
      o.campusIF = { predio: B.n, papel: 'estrutura' }; if (o.nome) o.nome = o.nome + ' — P' + B.n; map.objects.push(o); cont.obj++; return o;
    };
    molde.obj.forEach((src) => {
      if (src.tipo === 'setor-render' || ehPassarela(src.x, src.y)) return;
      if (!B.longo) { add(src, 0); return; }
      const c = src.y, t = tam(src);
      if (t.ey > 12) { const o = add(src, -ESTICA / 2); const a = src.angulo || 0; if (Math.abs(Math.sin(a)) > 0.7) o.largura = r3(o.largura + ESTICA); else o.profundidade = r3(o.profundidade + ESTICA); return; }
      if (c < R - 0.2) { add(src, -ESTICA); return; }
      add(src, 0);
      if (Math.abs(c - R) < 0.2 || (c > BAND[0] + 0.2 && c < BAND[1] - 0.2)) { add(src, -7.5); add(src, -15); }
    });
    const mapaIds = new Map();
    molde.walls.forEach((w) => { if (ehPassarela((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2)) return; const n = clone(w), a = B.T(w.x1, w.y1), b = B.T(w.x2, w.y2); n.id = uidLocal('wall'); mapaIds.set(w.id, n.id); n.x1 = a.x; n.y1 = a.y; n.x2 = b.x; n.y2 = b.y; delete n.assado; n.campusIF = { predio: B.n, papel: 'parede-molde' }; map.walls.push(n); cont.paredes++; });
    [['portas', 'porta', 'portas'], ['janelas', 'janela', 'janelas']].forEach(([k, pref]) => molde[k].forEach((d) => { if (ehPassarela(d.x, d.y)) return; const n = clone(d), p = B.T(d.x, d.y); n.id = uidLocal(pref); n.x = p.x; n.y = p.y; n.angulo = r3(B.A(d.angulo)); if (n.parentWallId) n.parentWallId = mapaIds.get(n.parentWallId) || null; n.campusIF = { predio: B.n, papel: pref + '-molde' }; n.nome = (n.nome || pref) + ' — P' + B.n; map[k].push(n); if (pref === 'porta') cont.portas++; else cont.janelas++; }));
  }

  /** Estende a passarela do molde (vãos de 7,5 m) para o norte e para o sul até cobrir as fileiras: copia um vão do molde (peças entre os pilares
   *  de −18,88 e −11,38) e a fila de pilares; devolve as pontas norte/sul da passarela. */
  function estenderPassarela(map, molde, xNorte, xSul, cont) {
    const A0 = -18.88, PAS = molde.obj.filter((o) => ehPassarela(o.x, o.y) && o.tipo !== 'setor-render');
    const vao = PAS.filter((o) => o.x > A0 + 0.15 && o.x < A0 + 7.5 - 0.15), pil = PAS.filter((o) => o.tipo === 'pilar' && Math.abs(o.x - A0) < 0.15);
    const add = (src, dxx) => { const o = clone(src); o.id = uidLocal('obj'); o.x = r3(o.x + dxx); delete o.assado; delete o.itemIds; o.campusIF = { predio: 0, papel: 'passarela-estrutura' }; if (o.nome) o.nome = o.nome + ' (extensão)'; map.objects.push(o); cont.obj++; return o; };
    const xs = PAS.filter((o) => o.tipo === 'pilar').map((o) => o.x), xMax = Math.max(...xs), xMin = Math.min(...xs);
    let norte = xMax, sul = xMin;
    for (let a = xMax; a < xNorte; a += 7.5) { vao.forEach((o) => add(o, a - A0)); pil.forEach((o) => add(o, a + 7.5 - A0)); norte = a + 7.5; }
    for (let a = xMin - 7.5; a + 7.5 > xSul; a -= 7.5) { vao.forEach((o) => add(o, a - A0)); pil.forEach((o) => add(o, a - A0)); sul = a; }
    return { norte: r3(norte), sul: r3(sul) };
  }

  /** Acabamento completo do prédio B. */
  function acabar(map, B, cont, el, predios) {
    const M = window.Mapping, X = (x) => x, nb = B.nb, ROW = (k) => r3(G.Y0 - G.PASSO * k), YB = r3(ROW(nb) + 0.27), S = B.longo ? 15 : 0, STY = G.STY - S;
    const tag = (papel, ex) => Object.assign({ campusIF: { predio: B.n, papel }, layerId: camadaDe(papel) }, ex || {});
    const obj = (tipo, x, y, ang, ex, papel) => { const p = B.T(x, y); const o = M.addObject(map, p.x, p.y, tipo, tag(papel || tipo, Object.assign({ piso: 0, semY0: true }, ex || {}, { angulo: r3(B.A(ang)) }))); cont.obj++; return o; };
    const parede = (x1, y1, x2, y2, andar, ex) => { const a = B.T(x1, y1), b = B.T(x2, y2); const w = M.addWall(map, a.x, a.y, b.x, b.y, tag('parede', Object.assign({ piso: 0, height: andar ? G.PAR1 : G.PAR0, elevacaoBase: andar ? G.F1 : 0, espessura: 0.15, material: 'tijolo', colorRGB: [236, 232, 224] }, ex || {}))); cont.paredes++; return w; };
    const vao = (w, t, fn, andar, ex) => {
      const L0 = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, x = w.x1 + (w.x2 - w.x1) * t / L0, y = w.y1 + (w.y2 - w.y1) * t / L0;
      const e = Object.assign({ parentWallId: w.id, posAoLongoDaParede: r3(t), angulo: Math.atan2(w.y2 - w.y1, w.x2 - w.x1), piso: 0, elevacaoBase: andar ? G.F1 : 0 }, ex || {});
      const d = M[fn](map, r3(x), r3(y), tag(fn === 'addDoor' ? 'porta' : 'janela', e)); if (fn === 'addDoor') cont.portas++; else cont.janelas++; return d;
    };
    const base = (k) => (k ? G.F1 : 0), teto = (k) => (k ? G.TETO1 : G.TETO0), rot = (k) => (k ? '2º andar' : 'Térreo');
    const nomeP = 'P' + B.n;
    /* ── piso do térreo (contrapiso + granilite) ── */
    obj('piso', -0.07, r3((G.YF + YB) / 2), 0, { largura: 17.4, profundidade: r3(G.YF - YB), altura: 0.06, elevacao: 0, cor: '#b8b4aa', forma: 'retangulo', nome: 'Piso do térreo (granilite) — ' + nomeP }, 'piso');
    /* ── escada: furo na laje do 2º andar (a laje grande do molde vira peças em volta do furo) ── */
    furarLaje(map, B, STY, cont);
    for (let k = 0; k < 2; k++) {
      const e0 = base(k), H = teto(k), circ = (s, nome, tipo, ex) => { const c = Object.assign({ id: 'c_if' + B.n + '_' + k + '_' + s, quadroId: null, nome: nome + ' — ' + nomeP + ' ' + rot(k), tipo, esquema: 'mono', fase: 'RST'[(B.n + k + s.length) % 3], disjuntorA: tipo === 'iluminacao' ? 10 : tipo === 'tug' ? 20 : 25, ligado: true, desarmado: false, rotas: [] }, ex || {}); el.circuitos.push(c); return c; };
      const cs = { luz: circ('ls', 'Iluminação — salas', 'iluminacao'), luzC: circ('lc', 'Iluminação — corredor, escada e sanitários', 'iluminacao'), tug: circ('tug', 'Tomadas de uso geral', 'tug'), tugPc: circ('tpc', 'Tomadas dos computadores', 'tug', { disjuntorA: 25 }), ar: circ('ar', 'Ar-condicionado (Sala de TI / laboratórios)', 'tue', { esquema: 'bi', fase: 'RS', disjuntorA: 32 }) };
      const ligar = (it, lu) => el.ligacoes.push({ id: 'lg_' + lu.id, de: it.id, para: lu.id });
      const interruptor = (x, y, a, c, nome) => obj('interruptor', x, y, a, { elevacao: r3(e0 + 1.1), nome: 'Interruptor — ' + nome, eletrica: { circuitoId: c.id, ligado: true }, colisaoTopo: false }, 'interruptor');
      const tomada = (x, y, a, c, nome, h) => obj('tomada-dupla', x, y, a, { elevacao: r3(e0 + (h == null ? 0.3 : h)), nome: (nome || 'Tomada') + ' — ' + nomeP + ' ' + rot(k), eletrica: { circuitoId: c.id, potencia: 200 }, colisaoTopo: false }, 'tomada');
      const lumGrade = (x0, x1, y0, y1, nx, ny, it) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const lu = obj('luminaria', x0 + (i + 0.5) * (x1 - x0) / nx, y0 + (j + 0.5) * (y1 - y0) / ny, PI / 2, { modelo: 'calha_2t8', elevacao: r3(H - 0.08), eletrica: { potencia: 64 }, colisaoTopo: false, nome: 'Luminária de calha 2×32 W' }, 'luminaria'); ligar(it, lu); } };
      /* ── fachadas ── */
      const fach = [];
      const fW = parede(G.XW, G.YF, G.XW, YB, k, { nome: 'Fachada oeste — ' + nomeP + ' ' + rot(k) }); fach.push(['O', fW]);
      if (k === 1 && !B.longo) { /* o molde já tem a parede leste do 1º vão no 2º andar */ }
      const fE = k === 1 ? parede(G.XE, -8.95, G.XE, YB, k, { nome: 'Fachada leste — ' + nomeP + ' ' + rot(k) }) : parede(G.XE, G.YF, G.XE, YB, k, { nome: 'Fachada leste — ' + nomeP + ' ' + rot(k) }); fach.push(['L', fE]);
      const fN = parede(G.XW, YB, G.XE, YB, k, { nome: 'Fachada norte (fundos) — ' + nomeP + ' ' + rot(k) }); fach.push(['N', fN]);
      let fS1 = null, fS2 = null;
      if (k === 0) { fS1 = parede(G.XW, G.YF, G.XE, G.YF, k, { nome: 'Fachada sul (frente) — ' + nomeP + ' Térreo' }); vao(fS1, -0.06 - G.XW, 'addDoor', 0, { tipo: 'aluminio_vidro_2f_iguais', largura: 1.8, altura: 2.6, nome: 'Entrada principal — ' + nomeP }); }
      else { fS1 = parede(G.XW, G.YF, -0.85, G.YF, k, { nome: 'Fachada sul (oeste da porta da passarela) — ' + nomeP }); fS2 = parede(1.15, G.YF, G.XE, G.YF, k, { nome: 'Fachada sul (leste da porta da passarela) — ' + nomeP }); }
      /* janelas: 1 por vão em cada fachada lateral; nos fundos 2 */
      const jan = (w, t, nome) => vao(w, t, 'addWindow', k, { tipo: 'vidro_correr', largura: 2.4, altura: k ? 1.3 : 1.5, alturaPeitoril: 1.0, nome: nome + ' — ' + nomeP + ' ' + rot(k) });
      const yE0 = k === 1 ? -8.95 : G.YF;
      for (let b = 0; b < nb; b++) { const yc = (ROW(b) + ROW(b + 1)) / 2; jan(fW, Math.abs(yc - G.YF), 'Janela oeste'); const tE = yE0 - yc; if (b !== nb - 1 && tE > 1.4) jan(fE, tE, 'Janela leste'); }
      jan(fN, 3.5, 'Janela dos fundos'); jan(fN, 13.8, 'Janela dos fundos');
      /* ── corredor e divisórias ── */
      const ultimo = nb - 1, yW = ROW(ultimo);   /* último vão: sanitários (oeste) e escada + sala técnica (leste) */
      const cW = parede(G.XA, G.YF, G.XA, YB, k, { nome: 'Parede do corredor (oeste) — ' + nomeP + ' ' + rot(k), espessura: 0.12 });
      const cE = parede(G.XB, G.YF, G.XB, yW, k, { nome: 'Parede do corredor (leste) — ' + nomeP + ' ' + rot(k), espessura: 0.12 });
      for (let b = 1; b < nb; b++) { parede(G.XW, ROW(b), G.XA, ROW(b), k, { espessura: 0.12, nome: 'Divisória oeste ' + b }); if (b < nb) parede(G.XB, ROW(b), G.XE, ROW(b), k, { espessura: 0.12, nome: 'Divisória leste ' + b }); }
      const wEsc = parede(G.STX1, yW, G.STX1, YB, k, { espessura: 0.12, nome: 'Parede escada / sala técnica — ' + rot(k) });
      parede(G.XW, -42.72 - S, G.XA, -42.72 - S, k, { espessura: 0.12, nome: 'Divisa dos sanitários — ' + rot(k) });
      /* ── corredor: luz, eletrocalha, extintor, bebedouro, robô ── */
      const xc = r3((G.XA + G.XB) / 2);
      const itC = interruptor(G.XA + 0.09, G.YF - 0.6, -PI / 2, cs.luzC, 'Corredor ' + nomeP + ' ' + rot(k));
      for (let y = G.YF - 2.5; y > YB + 1; y -= 4) { const lu = obj('luminaria', xc, y, 0, { modelo: 'plafon_led', elevacao: r3(H - 0.05), eletrica: { potencia: 18 }, colisaoTopo: false, nome: 'Plafon LED do corredor' }, 'luminaria'); ligar(itC, lu); }
      const yE = r3(H - 0.35), compC = r3(G.YF - YB);
      obj('eletrocalha', xc, r3((G.YF + YB) / 2), PI / 2, { modelo: 'perfurada', largura: compC, profundidade: 0.3, altura: 0.1, elevacao: yE, colisaoTopo: false, forma: 'retangulo', nome: 'Eletrocalha perfurada 300 × 100 do corredor (cabos de rede e elétrica) — ' + nomeP + ' ' + rot(k) }, 'eletrocalha');
      obj('extintor', G.XA + 0.12, -20, -PI / 2, { modelo: 'pqs4', elevacao: r3(e0 + 1.0), colisaoTopo: false, nome: 'Extintor PQS 4 kg' }, 'extintor');
      obj('extintor', G.XB - 0.12, ROW(ultimo) + 1.5, PI / 2, { modelo: 'co2_6', elevacao: r3(e0 + 1.0), colisaoTopo: false, nome: 'Extintor CO₂ 6 kg' }, 'extintor');
      obj('bebedouro', G.XA + 0.35, yW + 0.8, -PI / 2, { modelo: 'industrial_inox', elevacao: e0, nome: 'Bebedouro' }, 'mobiliario');
      obj('casa-robo', G.XB - 0.4, G.YF - 3.2, PI / 2, { modelo: 'doca', elevacao: e0, nome: 'Base do robô de limpeza — ' + nomeP + ' ' + rot(k) }, 'robo');
      obj('robo-limpeza', xc, G.YF - 4.2, 0, { modelo: 'aspirador', elevacao: e0, nome: 'Robô aspirador — ' + nomeP + ' ' + rot(k) }, 'robo');
      /* ── quadro de distribuição + sala técnica (último vão, leste) ── */
      const sx0 = G.STX1, sx1 = G.XE, sy0 = YB, sy1 = yW;
      vao(wEsc, 0.9, 'addDoor', k, { tipo: 'metal', largura: 0.9, altura: 2.1, nome: 'Sala técnica — ' + nomeP + ' ' + rot(k) });
      const q = obj('quadro-distribuicao', sx1 - 0.12, (sy0 + sy1) / 2, PI / 2, { elevacao: r3(e0 + 1.2), colisaoTopo: false, nome: 'QD-' + B.n + (k ? '-2' : '-T') + ' (quadro de distribuição)', eletrica: { nomeQuadro: 'QD-' + B.n + (k ? '-2' : '-T'), geralA: 63, sistema: 'tri', fn: 127, ff: 220, ligado: true } }, 'quadro-eletrico');
      const itT = interruptor(G.STX1 + 0.09, yW - 1.4, -PI / 2, cs.luzC, 'Sala técnica'); lumGrade(sx0 + 0.4, sx1 - 0.4, sy0 + 0.4, sy1 - 0.4, 1, 1, itT);
      tomada(sx1 - 0.09, sy1 - 0.8, PI / 2, cs.tug, 'Tomada da sala técnica');
      /* rack do prédio (2º andar da sala técnica) */
      let rackB = null;
      if (k === 1) rackB = rack(map, B, obj, X, sx0 + 1.0, (sy0 + sy1) / 2, 0, 24, false, cs, tomada);
      else { obj('armario', sx0 + 0.5, sy0 + 0.6, -PI / 2, { modelo: 'aco2p', elevacao: e0, nome: 'Armário do DML' }, 'mobiliario'); obj('pia', sx0 + 0.45, sy1 - 0.7, -PI / 2, { modelo: 'tanque', elevacao: e0, nome: 'Tanque do DML' }, 'mobiliario'); }
      B['rack' + k] = rackB;
      /* ── escada em U (torre de escada do molde) com patamar e corrimão ── */
      escada(map, B, k, obj, STY, YB, cs, interruptor, ligar);
      /* ── sanitários ── */
      sanitarios(map, B, k, obj, parede, vao, cW, S, YB, cs, interruptor, ligar, tomada);
      /* ── salas ── */
      const racksPend = [];
      for (let b = 0; b < ultimo; b++) {
        const y0 = ROW(b + 1), y1 = ROW(b);
        [['O', G.XW, G.XA, cW], ['L', G.XB, G.XE, cE]].forEach(([lado, xa, xb, wC]) => {
          const R0 = { x0: xa + 0.1, x1: xb - 0.1, y0: y0 + 0.08, y1: Math.min(y1, G.YF) - 0.08, lado, b, k };
          let tipo;
          if (B.original && k === 1 && lado === 'L' && b === Math.floor((ultimo - 1) / 2)) tipo = 'ti';
          else if (k === 1 && B.labs) tipo = 'lab';
          else if (k === 0 && lado === 'L' && b === 0) tipo = 'secretaria';
          else if (lado === 'O') tipo = 'aula'; else tipo = 'professores';
          const nome = tipo === 'ti' ? 'Sala de TI (CPD) — rack principal' : tipo === 'lab' ? LABS[(B.n * 3 + b * 2 + (lado === 'L' ? 1 : 0)) % LABS.length] : tipo === 'secretaria' ? 'Secretaria' : tipo === 'aula' ? 'Sala de aula ' + B.n + (k ? '2' : '1') + String(b + 1).padStart(2, '0') : 'Sala de professores ' + (b + 1);
          R0.nome = nome + ' — ' + nomeP + ' ' + rot(k);
          /* porta no corredor (perto do canto da frente da sala) */
          const tPorta = Math.abs((R0.y1 - 1.0) - G.YF);
          vao(wC, tPorta, 'addDoor', k, { largura: 0.9, altura: 2.1, nome: 'Porta — ' + R0.nome });
          const ladoX = lado === 'O' ? 1 : -1, xParCorr = lado === 'O' ? G.XA - 0.08 : G.XB + 0.08;
          const it = interruptor(xParCorr, R0.y1 - 1.7, lado === 'O' ? PI / 2 : -PI / 2, cs.luz, R0.nome);
          lumGrade(R0.x0 + 0.5, R0.x1 - 0.5, R0.y0 + 0.5, R0.y1 - 0.5, 2, 3, it);
          tomada(xParCorr, R0.y0 + 1.5, lado === 'O' ? PI / 2 : -PI / 2, cs.tug, 'Tomada — ' + nome);
          tomada(lado === 'O' ? G.XW + 0.08 : G.XE - 0.08, (R0.y0 + R0.y1) / 2, lado === 'O' ? -PI / 2 : PI / 2, cs.tug, 'Tomada — ' + nome);
          const ctx = { map, B, k, obj, R: R0, cs, tomada, e0, H, ladoX, xParCorr, racksPend };
          if (tipo === 'aula') salaAula(ctx); else if (tipo === 'lab') laboratorio(ctx); else if (tipo === 'professores') professores(ctx); else if (tipo === 'secretaria') secretaria(ctx); else if (tipo === 'ti') salaTI(ctx);
        });
      }
      B['pend' + k] = racksPend;
      el.circuitos.filter((c) => c.id.indexOf('c_if' + B.n + '_' + k + '_') === 0).forEach((c) => { c.quadroId = q.id; });
      void fS2; void fach; void ligar;
    }
    /* cabeamento horizontal dos 2 andares → rack do prédio (no prédio original, rack da Sala de TI) */
    const alvo = B.rackTI || B.rack1;
    [0, 1].forEach((k) => (B['pend' + k] || []).forEach((p) => cabear(map, B, alvo, p, k, cont)));
    /* ── água: reservatório na cobertura e prumada ── */
    const xR = -5.0, yR = r3(-42.72 - S);
    obj('reservatorio-agua', xR, yR, 0, { modelo: 'polietileno_5000', elevacao: 8.62, nome: 'Reservatório de água 5.000 L — ' + nomeP }, 'agua');
    obj('tubo-agua', G.XW + 0.35, yR + 0.14, 0, { modelo: 'prumada_pvc50', elevacao: 0, altura: 8.6, colisaoTopo: false, nome: 'Prumada de água fria DN 50 (reservatório → sanitários) — ' + nomeP }, 'agua');
    [0, 1].forEach((k) => obj('tubo-agua', -5.0, yR, PI / 2, { modelo: 'pvc32', largura: 7.0, elevacao: r3(teto(k) - 0.25), colisaoTopo: false, nome: 'Ramal de água fria DN 32 — ' + rot(k) + ' — ' + nomeP }, 'agua'));
  }

  /** Divide a laje do 2º andar em volta do furo da escada (em coordenadas do prédio; vale para o molde e para as cópias giradas). */
  function furarLaje(map, B, STY, cont) {
    const lajes = (map.objects || []).filter((o) => { if (o.tipo !== 'piso' || Math.abs((o.elevacao || 0) - G.TETO0) > 0.05 || Math.max(+o.largura || 0, +o.profundidade || 0) < 40) return false; const l = B.Ti(o.x, o.y); return Math.abs(l.x + 0.07) < 1 && l.y < -10 && l.y > -45; });
    lajes.forEach((L) => {
      const lc = B.Ti(L.x, L.y), W = +L.largura, D = +L.profundidade;   /* laje do molde: largura em x local, profundidade em y local */
      const x0 = lc.x - W / 2, x1 = lc.x + W / 2, y0 = lc.y - D / 2, y1 = lc.y + D / 2;
      const hx0 = G.STX0 + 0.05, hx1 = G.STX1 - 0.05, hy0 = Math.max(y0, B.longo ? -61.2 : -46.2), hy1 = STY - 0.05;
      const pecas = [[x0, x1, hy1, y1], [x0, x1, y0, hy0], [x0, hx0, hy0, hy1], [hx1, x1, hy0, hy1]].filter((q) => q[1] - q[0] > 0.05 && q[3] - q[2] > 0.05);
      pecas.forEach((q, i) => { const n = clone(L), c = B.T((q[0] + q[1]) / 2, (q[2] + q[3]) / 2); n.id = uidLocal('obj'); n.x = c.x; n.y = c.y; n.largura = r3(q[1] - q[0]); n.profundidade = r3(q[3] - q[2]); n.angulo = r3(B.th); n.nome = (L.nome || 'Laje') + ' (' + (i + 1) + ')'; n.campusIF = Object.assign({}, L.campusIF || { predio: B.n, papel: 'estrutura' }); delete n.assado; map.objects.push(n); cont.obj++; });
      map.objects.splice(map.objects.indexOf(L), 1);
    });
  }

  /** Escada em U de 2 lances (torre de escada do molde: x 1,21–4,6; do pilar a −42,7 até os fundos) e corrimãos. */
  function escada(map, B, k, obj, STY, YB, cs, interruptor, ligar) {
    if (k !== 0) { const it = interruptor(G.STX1 - 0.09, STY + 1.2, PI / 2, cs.luzC, 'Escada — 2º andar'); const lu = obj('luminaria', (G.STX0 + G.STX1) / 2, (STY + YB) / 2, 0, { modelo: 'plafon_led', elevacao: 6.2, eletrica: { potencia: 18 }, colisaoTopo: false }, 'luminaria'); ligar(it, lu); return; }
    const H = G.F1, h2 = r3(H / 2), nDeg = 10, run = r3(nDeg * 0.225), larg = 1.45, xL1 = r3(G.STX0 + 0.12 + larg / 2), xL2 = r3(G.STX1 - 0.12 - larg / 2);
    const yIni = r3(STY - 0.05), yPat0 = r3(yIni - run), yPat = r3((yPat0 + YB) / 2);
    /* 1º lance sobe para o norte (−y) a partir do pilar; patamar nos fundos; 2º lance volta para o sul até a laje do 2º andar */
    obj('escada', xL1, r3(yIni - run / 2), PI, { escadaModelo: 'padrao', largura: larg, profundidade: run, escadaDegraus: nDeg, alturaEscada: h2, altura: h2, elevacao: 0, nome: 'Escada — 1º lance (térreo → patamar)' }, 'escada');
    obj('piso', (G.STX0 + G.STX1) / 2, yPat, 0, { largura: r3(G.STX1 - G.STX0 - 0.1), profundidade: r3(Math.abs(yPat0 - YB) - 0.05), altura: 0.12, elevacao: r3(h2 - 0.12), forma: 'retangulo', cor: '#a7a9a8', nome: 'Patamar da escada' }, 'escada');
    obj('escada', xL2, r3(yIni - run / 2), 0, { escadaModelo: 'padrao', largura: larg, profundidade: run, escadaDegraus: nDeg, alturaEscada: r3(H - h2), altura: r3(H - h2), elevacao: h2, nome: 'Escada — 2º lance (patamar → 2º andar)' }, 'escada');
    /* corrimãos: lado externo de cada lance (amarelo de conexões roscadas, como o da passarela) */
    const gc = (x, y0, y1, el, des, nome) => obj('guarda-corpo', x, r3((y0 + y1) / 2), PI / 2, { largura: r3(Math.abs(y1 - y0)), profundidade: 0.1, altura: 0.86, elevacao: el, cor: '#f2c200', guardaCorpo: { modelo: 'amarelo', formato: 'reto', desnivel: des, espacamentoPostes: 1.31, espessura: 0.06, barras: 1, perfil: 'redondo', material: 'aluminio', entradaPiso: true, entradaPisoCm: 10, pisoAteCm: 30 }, nome }, 'corrimao');
    gc(r3(G.STX0 + 0.08), yIni, yPat0, 0, -h2, 'Corrimão — 1º lance');
    gc(r3(G.STX1 - 0.08), yPat0, yIni, h2, H - h2, 'Corrimão — 2º lance');
    gc(r3((G.STX0 + G.STX1) / 2), yIni, yPat0, 0, -h2, 'Corrimão central (entre os lances)');
    /* guarda-corpo do furo da escada no 2º andar (lado do 1º lance, que fica aberto) */
    obj('guarda-corpo', xL1, r3(STY - 0.08), 0, { largura: larg, profundidade: 0.1, altura: 1.1, elevacao: G.F1, cor: '#f2c200', guardaCorpo: { modelo: 'amarelo', formato: 'reto', desnivel: 0, espacamentoPostes: 1.31, espessura: 0.06, barras: 1, perfil: 'redondo', material: 'aluminio', entradaPiso: true, entradaPisoCm: 10, pisoAteCm: 30 }, nome: 'Guarda-corpo do furo da escada (2º andar)' }, 'corrimao');
    const it = interruptor(G.STX1 - 0.09, STY + 1.2, PI / 2, cs.luzC, 'Escada — térreo'); const lu = obj('luminaria', (G.STX0 + G.STX1) / 2, (STY + YB) / 2, 0, { modelo: 'plafon_led', elevacao: 3.45, eletrica: { potencia: 18 }, colisaoTopo: false }, 'luminaria'); ligar(it, lu);
    obj('placa-saida', G.STX1 - 0.09, STY + 0.5, PI / 2, { modelo: 'led', elevacao: 2.3, colisaoTopo: false, nome: 'SAÍDA — escada' }, 'placa');
  }

  /** Sanitários masculino e feminino (último vão, lado oeste) com peças, água e esgoto. */
  function sanitarios(map, B, k, obj, parede, vao, cW, S, YB, cs, interruptor, ligar, tomada) {
    const e0 = k ? G.F1 : 0, H = k ? G.TETO1 : G.TETO0, ym = r3(-42.72 - S), yA = r3(G.Y0 - G.PASSO * (B.nb - 1)), off = k ? 0.3 : 0;   /* 2º andar: peças 30 cm deslocadas (cada uma liga ao seu ramal) */
    const salas = [{ id: 'm', nome: 'Sanitário masculino', y0: ym + 0.06, y1: yA - 0.06, vasos: 3, mict: 2 }, { id: 'f', nome: 'Sanitário feminino', y0: YB + 0.06, y1: ym - 0.06, vasos: 3, mict: 0 }];
    const pecas = [];
    salas.forEach((s) => {
      const nome = s.nome + ' — P' + B.n + ' ' + (k ? '2º andar' : 'Térreo'), yc = (s.y0 + s.y1) / 2;
      vao(cW, Math.abs(yc + (s.id === 'm' ? 0.9 : -0.9) - G.YF), 'addDoor', k, { largura: 0.9, altura: 2.1, nome: 'Porta — ' + nome });
      obj('piso_lajotado', (G.XW + G.XA) / 2, yc, 0, { largura: r3(G.XA - G.XW - 0.2), profundidade: r3(s.y0 - s.y1 < 0 ? s.y1 - s.y0 : s.y0 - s.y1), elevacao: r3(e0 + 0.005) }, 'banheiro');
      /* vasos ao longo da fachada oeste, de frente para o leste, com divisórias */
      for (let i = 0; i < s.vasos; i++) {
        const y = r3(s.y0 + 0.55 + i * 0.95 + off * 0.5); /* [240ª] 95 cm: eixo a ≥ 40 cm das divisórias */ if (y > s.y1 - 0.4) break;
        pecas.push(obj('vaso_valvula', G.XW + 0.4, y, -PI / 2, { elevacao: e0, sanit: { banheiro: s.nome } }, 'banheiro'));
        obj('divisoria_sanitaria', G.XW + 0.85, r3(y + 0.475), 0, { largura: 1.3, elevacao: e0 }, 'banheiro');
        obj('suporte_papel_higienico', G.XW + 0.16, r3(y + 0.3), -PI / 2, { elevacao: r3(e0 + 0.6) }, 'banheiro');
      }
      for (let i = 0; i < s.mict; i++) pecas.push(obj('mictorio_louca', r3(-5.3 + i * 0.75 + off), r3(s.y1 - 0.2), PI, { elevacao: r3(e0 + 0.45) }, 'banheiro'));
      pecas.push(obj('bancada_cubas', r3(-3.2 + off), r3(s.id === 'm' ? s.y0 + 0.3 : s.y1 - 0.3), s.id === 'm' ? 0 : PI, { largura: 1.4, elevacao: r3(e0 + 0.76) }, 'banheiro'));
      obj('espelho_banheiro', r3(-3.2 + off), r3(s.id === 'm' ? s.y0 + 0.04 : s.y1 - 0.04), s.id === 'm' ? 0 : PI, { elevacao: r3(e0 + 1.1) }, 'banheiro');
      obj('dispenser_sabonete', r3(-2.25 + off), r3(s.id === 'm' ? s.y0 + 0.06 : s.y1 - 0.06), s.id === 'm' ? 0 : PI, { elevacao: r3(e0 + 1.1) }, 'banheiro');
      obj('dispenser_papel_toalha', r3(-1.75), r3(s.id === 'm' ? s.y0 + 0.07 : s.y1 - 0.07), s.id === 'm' ? 0 : PI, { elevacao: r3(e0 + 1.2) }, 'banheiro');
      pecas.push(obj('ralo_sifonado', r3(-4.8 + off), yc, 0, { elevacao: r3(e0 + 0.01) }, 'banheiro'));
      obj('lixeira_pedal', -1.75, r3(yc), 0, { elevacao: e0 }, 'banheiro');
      const it = interruptor(G.XA - 0.08, r3(yc + (s.id === 'm' ? 1.6 : -1.6)), PI / 2, cs.luzC, nome); [-6.2, -3.4].forEach((xx) => { const lu = obj('luminaria', xx, yc, 0, { modelo: 'plafon_led', elevacao: r3(H - 0.05), eletrica: { potencia: 18 }, colisaoTopo: false }, 'luminaria'); ligar(it, lu); });
    });
    B['sanit' + k] = pecas;
    /* esgoto: um ramal por peça até a caixa de inspeção fora da fachada oeste; caixa → poço de visita da rede pública */
    esgoto(map, B, k, pecas, ym);
  }
  function esgoto(map, B, k, pecas, ym) {
    const U = window.UndergroundSewageSystem, BSS = window.BathroomSanitarySystem; if (!U || !U.criarTubo) return;
    const M = window.Mapping, xCx = G.W0 - 2.2, YB = r3(G.Y0 - G.PASSO * B.nb + 0.27), yPv = r3(YB - 5.5);   /* caixa de inspeção no vão ao lado da fachada; poço de visita atrás do prédio */
    const W = (x, y, yy) => { const p = B.T(x, y); const o = { x: p.x, z: p.y }; if (yy != null) o.y = yy; return o; };
    if (k === 0) {
      const c0 = B.T(xCx, ym), p0 = B.T(xCx, yPv);
      const ci = M.addObject(map, c0.x, c0.y, 'caixa_inspecao', { piso: 0, elevacao: 0, angulo: 0, campusIF: { predio: B.n, papel: 'esgoto' }, layerId: camadaDe('esgoto'), nome: 'Caixa de inspeção — P' + B.n }); ci.esgoto = { fundo: -0.95 };
      const pv = M.addObject(map, p0.x, p0.y, 'rede_publica', { piso: 0, elevacao: 0, angulo: 0, campusIF: { predio: B.n, papel: 'esgoto' }, layerId: camadaDe('esgoto'), nome: 'Poço de visita da rede pública — P' + B.n }); pv.esgoto = { fundo: -1.6 };
      const r = U.criarTubo(map, [W(xCx, ym), W(xCx, yPv)], { dn: 150, piso: 0, yInicio: -0.98, nome: 'Coletor caixa → rede pública — P' + B.n, silencioso: true }); if (r.obj) { r.obj.campusIF = { predio: B.n, papel: 'esgoto' }; r.obj.layerId = camadaDe('esgoto'); }
    }
    const saida = (o) => { try { const q = BSS && BSS.saidaEsgoto ? BSS.saidaEsgoto(o) : null; if (q) return q; } catch (e) { /* ignora */ } return { x: o.x, z: o.y }; };
    pecas.forEach((o, i) => {
      const s = saida(o), sl = B.Ti(s.x, s.z), dn = (BSS && BSS.CAT && BSS.CAT[o.tipo] && BSS.CAT[o.tipo].esgoto) || 50;
      let pts, y0;
      if (k === 0) { y0 = -0.12; const yl = r3(ym + (i % 5 - 2) * 0.12); pts = [{ x: s.x, z: s.z }, W(sl.x, yl), W(xCx + 0.2, yl)]; }
      else { y0 = r3(G.TETO0 - 0.15); const xq = G.XW + 0.18, yl = r3(ym + 0.25 + (i % 4) * 0.12); pts = [{ x: s.x, z: s.z }, W(sl.x, yl), W(xq, yl), W(xq, yl, -0.6), W(xCx + 0.2, yl)]; }
      const r = U.criarTubo(map, pts, { dn: Math.max(dn, 40), piso: 0, yInicio: y0, nome: 'Ramal de esgoto DN ' + dn + ' — ' + (o.tipo || '') + ' — P' + B.n + (k ? ' 2º andar' : ' térreo'), silencioso: true, avisos: false });
      if (r.obj) { r.obj.campusIF = { predio: B.n, papel: 'esgoto' }; r.obj.layerId = camadaDe('esgoto'); r.obj.esgoto.de = { peca: o.id, tipo: o.tipo }; }
    });
  }

  /** Rack 19" (sala técnica ou Sala de TI) com patch panels e switches. */
  function rack(map, B, obj, X, x, y, a, us, principal, cs, tomada) {
    const R = obj('rack', x, y, a, { rackUs: us, rackProfundidade: 600, elevacao: G.F1, forma: 'retangulo', rackCableEntry: 'top', rackCableExitAlignment: 'center', nome: (principal ? 'Rack principal 42U — Sala de TI' : 'Rack 24U — sala técnica') + ' — P' + B.n }, 'rack');
    const pps = [], sws = [];
    const nPP = principal || B.labs || B.longo ? 2 : 1;   /* prédios compridos e de laboratórios passam de 48 pontos */
    for (let i = 0; i < nPP; i++) pps.push(obj('patchpanel48', x, y, a, { nome: 'Patch panel 48p Cat6 ' + (i + 1) + ' — P' + B.n, rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } }, 'rede'));
    for (let i = 0; i < nPP; i++) sws.push(obj('switch48', x, y, a, { nome: 'Switch 48p ' + (principal ? 'core ' : '') + (i + 1) + ' — P' + B.n, rede: { ligado: true, hostname: ('SW-P' + B.n + '-' + (i + 1)).slice(0, 15), portas: {}, poe: true, ip: '10.30.' + B.n + '.' + (2 + i), mascara: '255.255.0.0', gateway: '10.30.0.1' } }, 'rede'));
    let u = 2; if (window.RedeEquip && RedeEquip.instalarNoRack) { pps.forEach((p, i) => { RedeEquip.instalarNoRack(map, p, R, u); u += 2; RedeEquip.instalarNoRack(map, sws[i], R, u); u += 2; }); }
    if (principal) { for (let i = 0; i < 2; i++) { const sv = obj('servidor_rack', x, y, a, { nome: 'Servidor ' + (i ? 'de arquivos' : 'de autenticação/DNS') + ' — Sala de TI', modelo: 'u2' }, 'rede'); if (window.RedeEquip && RedeEquip.instalarNoRack) RedeEquip.instalarNoRack(map, sv, R, u); u += 3; } const nb = obj('nobreak_2u', x, y, a, { nome: 'Nobreak 2U — Sala de TI' }, 'rede'); if (window.RedeEquip && RedeEquip.instalarNoRack) RedeEquip.instalarNoRack(map, nb, R, u); }
    tomada(x + 0.7, y + (a === 0 ? -0.4 : 0.4), a, cs.tugPc, 'Tomada do rack (circuito exclusivo)', 0.4);
    void X; return { rack: R, pps, sws, porta: 1, swPorta: 1 };
  }

  /* ─────────────────────────── salas ─────────────────────────── */
  /** Estação com PC (mesa já colocada): gabinete, monitor, teclado, mouse, tomada e espelho de rede no tampo; liga os cabos do simulador. */
  let nPC = 0;
  function pcNaMesa(ctx, x, y, a, nome) {
    const { obj, B, k, e0, cs, racksPend } = ctx, ca = Math.cos(a), sa = Math.sin(a), at = (lx, lz) => [x + lx * ca - lz * sa, y + lx * sa + lz * ca];
    const ob = (tipo, lx, lz, ex) => { const p = at(lx, lz); return obj(tipo, p[0], p[1], a, ex, 'pc'); };
    nPC++; const n = nPC, tagPc = 'P' + B.n + '-' + (k ? 2 : 1) + '-' + String(n % 1000).padStart(3, '0'), ip = '10.30.' + B.n + '.' + (20 + (n % 220));
    const pc = ob('pc_gabinete', 0.55, -0.05, { elevacao: r3(e0), largura: 0.215, profundidade: 0.44, altura: 0.47, nome: 'PC ' + tagPc + ' — ' + nome, pc: { ligado: false, rede: { modo: 'estatico', ip, mascara: '255.255.0.0', gateway: '10.30.0.1', dns: '10.30.0.2', hostname: ('PC-' + tagPc).slice(0, 15) } } });
    const mon = ob('pc_monitor', 0, -0.18, { elevacao: r3(e0 + 0.75), largura: 0.55, profundidade: 0.2, altura: 0.46, nome: 'Monitor ' + tagPc, pc: { modelo: 'mon_238_fhd' } });
    const tec = ob('pc_teclado', 0, 0.12, { elevacao: r3(e0 + 0.75), largura: 0.44, profundidade: 0.14, altura: 0.03, nome: 'Teclado ' + tagPc });
    const mou = ob('pc_mouse', 0.32, 0.12, { elevacao: r3(e0 + 0.75), largura: 0.062, profundidade: 0.112, altura: 0.025, nome: 'Mouse ' + tagPc });
    const tom = ob('tomada-dupla', -0.5, -0.3, { elevacao: r3(e0 + 0.75), colisaoTopo: false, nome: 'Tomada de mesa ' + tagPc, eletrica: { circuitoId: cs.tugPc.id, potencia: 250 } });
    const esp = ob('espelho2', -0.36, -0.3, { elevacao: r3(e0 + 0.75), colisaoTopo: false, nome: 'Tomada de rede ' + tagPc, rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } });
    const map = ctx.map, pcCabo = (tipo, a1, pa, b1, pb) => map.pcCabos.push({ id: uidLocal('cabo'), tipo, a: { obj: a1.id, porta: pa }, b: { obj: b1.id, porta: pb } });
    pcCabo('ac', pc, 'ac', tom, 's1'); pcCabo('ac', mon, 'ac', tom, 's2'); pcCabo('hdmi', mon, 'hdmi1', pc, 'hdmi_gpu1'); pcCabo('usb', tec, 'usb', pc, 'usb1'); pcCabo('usb', mou, 'usb', pc, 'usb2'); pcCabo('rj45', pc, 'rj45', esp, 'p1');
    racksPend.push({ esp, rotulo: 'PT-' + tagPc });
    return pc;
  }
  /** Ponto de rede de parede (sem PC): espelho perto da porta (projetor/visitante). */
  function pontoParede(ctx, x, y, a, rotulo) { const e = ctx.obj('espelho2', x, y, a, { elevacao: r3(ctx.e0 + 0.3), colisaoTopo: false, nome: 'Tomada de rede ' + rotulo, rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } }, 'rede'); ctx.racksPend.push({ esp: e, rotulo }); return e; }
  function quadroEProjetor(ctx) {
    const { obj, R, e0, H } = ctx, xc = (R.x0 + R.x1) / 2;
    obj('quadro', xc, R.y0 + 0.04, 0, { modelo: 'branco200', elevacao: r3(e0 + 0.9), colisaoTopo: false, nome: 'Quadro-branco 2,00 m — ' + R.nome }, 'quadro');
    obj('projetor', xc, R.y0 + 3.2, PI, { elevacao: r3(H - 0.45), colisaoTopo: false, noTeto: true, projetor: { teto: true, haste: 0.3, ligado: false }, nome: 'Projetor multimídia — ' + R.nome }, 'projetor');
  }
  function salaAula(ctx) {
    const { obj, R, e0 } = ctx, xc = (R.x0 + R.x1) / 2;
    quadroEProjetor(ctx);
    const xm = R.x0 + 1.4; obj('mesa', xm, R.y0 + 1.25, 0, { modelo: 'escritorio120', elevacao: e0, nome: 'Mesa do professor' }, 'mobiliario');
    obj('cadeira', xm, R.y0 + 0.6, 0, { modelo: 'executiva_tela', elevacao: e0, nome: 'Cadeira do professor' }, 'mobiliario');
    pcNaMesa(ctx, xm, R.y0 + 1.25, PI, 'professor — ' + R.nome);
    /* alunos: 4 fileiras × 2 colunas de mesas de 1,60 m com 2 cadeiras, todos de frente para o quadro (−y) */
    for (let f = 0; f < 4; f++) for (let c = 0; c < 2; c++) {
      const x = r3(xc - 1.55 + c * 3.1 + 0.3), y = r3(R.y0 + 2.6 + f * 1.15); if (y > R.y1 - 0.6) continue;
      obj('mesa', x, y, PI, { modelo: 'escritorio160', largura: 1.4, profundidade: 0.5, elevacao: e0, nome: 'Mesa de aluno' }, 'mobiliario');
      [-0.38, 0.38].forEach((d) => obj('cadeira', r3(x + d), r3(y + 0.5), PI, { modelo: 'real_fixa_azul', elevacao: e0, nome: 'Cadeira de aluno' }, 'mobiliario'));
    }
    pontoParede(ctx, ctx.xParCorr, R.y0 + 0.6, ctx.ladoX > 0 ? PI / 2 : -PI / 2, 'Projetor — ' + R.nome);
  }
  function laboratorio(ctx) {
    const { obj, R, e0, cs } = ctx, xc = (R.x0 + R.x1) / 2;
    quadroEProjetor(ctx);
    /* 3 bancadas (2 mesas de 1,60 m) com 2 PCs e 2 banquetas cada */
    for (let f = 0; f < 3; f++) {
      const y = r3(R.y0 + 2.2 + f * 1.7); if (y > R.y1 - 0.8) continue;
      [-0.85, 0.85].forEach((d, i) => { const x = r3(xc + d); obj('mesa', x, y, PI, { modelo: 'escritorio160', elevacao: e0, nome: 'Bancada de laboratório' }, 'mobiliario'); obj('cadeira', x, r3(y + 0.65), PI, { modelo: 'real_banco', elevacao: e0, nome: 'Banqueta' }, 'mobiliario'); if (i === 0 || f < 2) pcNaMesa(ctx, x, y, 0, R.nome); });
    }
    obj('armario', R.x1 - 0.35, R.y1 - 1.6, PI / 2, { modelo: 'aco2p', elevacao: e0, nome: 'Armário de equipamentos' }, 'mobiliario');
    obj('pia', R.x0 + 0.35, R.y1 - 1.0, -PI / 2, { modelo: 'lavatorio', elevacao: e0, nome: 'Pia do laboratório' }, 'mobiliario');
    obj('ar-condicionado', xc, R.y1 - 0.15, PI, { modelo: 'split12', elevacao: r3(e0 + 2.3), colisaoTopo: false, eletrica: { circuitoId: cs.ar.id, potencia: 1100 }, nome: 'Split 12.000 BTU/h — ' + R.nome }, 'ar');
  }
  function professores(ctx) {
    const { obj, R, e0 } = ctx;
    /* 4 mesas encostadas na fachada e nas divisórias, cadeiras de frente para a mesa */
    const pos = [[R.x0 + 1.1, R.y0 + 0.65, 0], [R.x0 + 3.1, R.y0 + 0.65, 0], [R.x0 + 1.1, R.y1 - 0.65, PI], [R.x0 + 3.1, R.y1 - 0.65, PI]];
    if (ctx.ladoX < 0) pos.forEach((p) => { p[0] = R.x1 - (p[0] - R.x0); });
    pos.forEach(([x, y, a], i) => { obj('mesa', x, y, a, { modelo: 'escritorio160', elevacao: e0, nome: 'Mesa de professor' }, 'mobiliario'); obj('cadeira', x, r3(y + (a ? -0.7 : 0.7)), a ? 0 : PI, { modelo: 'executiva_tela', elevacao: e0, nome: 'Cadeira' }, 'mobiliario'); if (i < 2) pcNaMesa(ctx, x, y, a, R.nome); });
    obj('estante', ctx.ladoX > 0 ? R.x1 - 0.3 : R.x0 + 0.3, (R.y0 + R.y1) / 2, ctx.ladoX > 0 ? PI / 2 : -PI / 2, { modelo: 'livros', elevacao: e0, nome: 'Estante de livros' }, 'mobiliario');
    obj('mesa', (R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2, 0, { modelo: 'reuniao_redonda', elevacao: e0, nome: 'Mesa de reunião' }, 'mobiliario');
    [-1, 1].forEach((q) => obj('cadeira', r3((R.x0 + R.x1) / 2 + q * 0.75), (R.y0 + R.y1) / 2, q < 0 ? -PI / 2 : PI / 2, { modelo: 'interlocutor', elevacao: e0 }, 'mobiliario'));
    obj('quadro', (R.x0 + R.x1) / 2, R.y0 + 0.04, 0, { modelo: 'branco120', elevacao: r3(e0 + 1.0), colisaoTopo: false, nome: 'Quadro-branco 1,20 m' }, 'quadro');
  }
  function secretaria(ctx) {
    const { obj, R, e0 } = ctx;
    obj('balcao-recepcao', R.x0 + 1.4, (R.y0 + R.y1) / 2, PI / 2, { modelo: 'arco200', elevacao: e0, nome: 'Balcão de atendimento' }, 'mobiliario');
    [[R.x1 - 1.2, R.y0 + 1.0], [R.x1 - 1.2, R.y1 - 1.0]].forEach(([x, y]) => { obj('mesa', x, y, -PI / 2, { modelo: 'escritorio160', elevacao: e0, nome: 'Mesa da secretaria' }, 'mobiliario'); obj('cadeira', r3(x - 0.7), y, -PI / 2, { modelo: 'executiva_tela', elevacao: e0 }, 'mobiliario'); pcNaMesa(ctx, x, y, PI / 2, R.nome); });
    [0, 1, 2].forEach((i) => obj('arquivo', R.x0 + 2.8 + i * 0.5, R.y0 + 0.35, 0, { modelo: 'aco4', elevacao: e0, nome: 'Arquivo de aço' }, 'mobiliario'));
  }
  function salaTI(ctx) {
    const { obj, R, e0, B, cs, tomada } = ctx;
    const r = rack(ctx.map, B, obj, (x) => x, (R.x0 + R.x1) / 2 + 0.8, R.y0 + 0.6, 0, 42, true, cs, tomada); B.rackTI = r;
    const xm = R.x0 + 1.4; obj('mesa', xm, R.y1 - 1.0, 0, { modelo: 'em_L', elevacao: e0, nome: 'Bancada do técnico' }, 'mobiliario'); obj('cadeira', xm, R.y1 - 0.35, PI, { modelo: 'executiva_tela', elevacao: e0 }, 'mobiliario');
    pcNaMesa(ctx, xm, R.y1 - 1.0, 0, 'Sala de TI');
    obj('ar-condicionado', (R.x0 + R.x1) / 2, R.y1 - 0.15, PI, { modelo: 'split12', elevacao: r3(e0 + 2.3), colisaoTopo: false, eletrica: { circuitoId: cs.ar.id, potencia: 1100 }, nome: 'Split 12.000 BTU/h — Sala de TI' }, 'ar');
    obj('estante', R.x1 - 0.3, (R.y0 + R.y1) / 2, PI / 2, { modelo: 'aco5_caixas', elevacao: e0, nome: 'Estante de peças' }, 'mobiliario');
    obj('extintor', R.x0 + 0.12, R.y0 + 0.5, -PI / 2, { modelo: 'co2_6', elevacao: r3(e0 + 1.0), colisaoTopo: false, nome: 'Extintor CO₂ — Sala de TI' }, 'extintor');
  }

  /** Cabo Cat6 do espelho até o patch panel do rack, pela eletrocalha do corredor (e pela prumada da sala técnica no térreo). Pontos em
   *  coordenadas do prédio e levados ao mundo pela transformação dele. */
  function cabear(map, B, R, p, k, cont) {
    if (!R) return; const esp = p.esp, xc = (G.XA + G.XB) / 2, yE0 = G.TETO0 - 0.35, yE1 = G.TETO1 - 0.35, pp = R.pps[Math.min(R.pps.length - 1, Math.floor((R.porta - 1) / 48))], porta = ((R.porta - 1) % 48) + 1; R.porta++;
    const sw = R.sws[Math.min(R.sws.length - 1, Math.floor((R.swPorta - 1) / 46))], swp = ((R.swPorta - 1) % 46) + 1; R.swPorta++;
    const RB = R.dono || B, el = B.Ti(esp.x, esp.y), rl = RB.Ti(R.rack.x, R.rack.y), yT = k ? yE1 : yE0;
    const P3 = (x, y, z) => { const q = B.T(x, z); return { x: q.x, y, z: q.y, reto: true }; };
    const pts = [P3(el.x, (esp.elevacao || 0) + 0.1, el.y), P3(el.x, yT, el.y), P3(xc, yT, el.y)];
    if (k === 0) pts.push(P3(xc, yT, rl.y), P3(rl.x, yT, rl.y), P3(rl.x, G.F1 + 2.0, rl.y)); else pts.push(P3(xc, yT, rl.y), P3(rl.x, yT, rl.y));
    map.cabos.push({ id: uidLocal('cabo'), tipo: 'cat6', cor: '#2f6fdb', rotulo: p.rotulo, labelID: p.rotulo, length: 0, de: { obj: esp.id, porta: 1, lado: 'tras' }, para: { obj: pp.id, porta, lado: 'tras' }, avisos: [], conector: 'RJ45', categoria: 'cat6', blindagem: 'U/UTP', padrao568A: 'B', padrao568B: 'B', linkType: 'straight', pontosExtras: pts, campusIF: { predio: B.n } });
    map.cabos.push({ id: uidLocal('cabo'), tipo: 'cat6', cor: '#16a34a', rotulo: 'PC-' + p.rotulo, labelID: 'PC-' + p.rotulo, length: 0, de: { obj: pp.id, porta, lado: 'frente' }, para: { obj: sw.id, porta: swp, lado: 'frente' }, avisos: [], conector: 'RJ45', categoria: 'cat6', blindagem: 'U/UTP', padrao568A: 'B', padrao568B: 'B', linkType: 'straight', campusIF: { predio: B.n } });
    cont.cabos += 2;
  }
  /** Fibra óptica de cada rack de prédio até o switch core da Sala de TI: pela eletrocalha do corredor até a frente do prédio, pela eletrocalha
   *  da passarela até a frente do prédio da Sala de TI (os do extremo oeste vêm por duto enterrado até a passarela). */
  function backbone(map, predios, cont) {
    const B0 = predios[0], TI = B0.rackTI; if (!TI) return; const core = TI.sws[1] || TI.sws[0], yT = G.TETO1 - 0.35, xc = (G.XA + G.XB) / 2, yPas = 5.45;
    const tl = B0.Ti(TI.rack.x, TI.rack.y), fimTI = [[xc, yT, -1.0], [xc, yT, tl.y], [tl.x, yT, tl.y]].map(([x, y, z]) => { const q = B0.T(x, z); return { x: q.x, y, z: q.y, reto: true }; });
    const entradaTI = B0.T(xc, -1.0);
    predios.forEach((B, i) => {
      const R = B.rack1; if (!R || !R.sws[0]) return; const sw = R.sws[0], rl = B.Ti(R.rack.x, R.rack.y);
      const P3 = (x, y, z) => { const q = B.T(x, z); return { x: q.x, y, z: q.y, reto: true }; };
      let pts = [];
      if (i > 0) {
        pts = [P3(rl.x, yT, rl.y), P3(xc, yT, rl.y), P3(xc, yT, -1.0)];
        const fr = B.T(xc, -1.0);
        if (B.lado === 'extremo') pts.push({ x: fr.x, y: -0.6, z: fr.y, reto: true }, { x: fr.x, y: -0.6, z: G.PASS_Y, reto: true }, { x: fr.x, y: yPas, z: G.PASS_Y, reto: true });
        else pts.push({ x: fr.x, y: yPas, z: G.PASS_Y, reto: true });
        pts.push({ x: entradaTI.x, y: yPas, z: G.PASS_Y, reto: true }); pts = pts.concat(fimTI);
      }
      map.cabos.push({ id: uidLocal('cabo'), tipo: 'fibra_mm', cor: '#a855f7', rotulo: 'FO-P' + B.n, labelID: 'FO-P' + B.n, length: 0, de: { obj: sw.id, porta: 48, lado: 'frente' }, para: { obj: core.id, porta: 48 - i, lado: 'frente' }, avisos: [], conector: 'LC', categoria: 'fibra_mm', linkType: 'straight', pontosExtras: pts, campusIF: { predio: B.n } }); cont.cabos++;
    });
  }

  function remover(map) {
    if (!map) return 0; let n = 0;
    ['objects', 'walls', 'portas', 'janelas'].forEach((k) => { if (!map[k]) return; const a = map[k].length; map[k] = map[k].filter((e) => !e.campusIF); n += a - map[k].length; });
    if (map.cabos) map.cabos = map.cabos.filter((c) => !c.campusIF);
    const ids = new Set((map.objects || []).map((o) => o.id)); if (map.pcCabos) map.pcCabos = map.pcCabos.filter((c) => ids.has(c.a && c.a.obj) && ids.has(c.b && c.b.obj));
    if (map.eletrica) { map.eletrica.circuitos = (map.eletrica.circuitos || []).filter((c) => !/^c_if\d/.test(c.id)); map.eletrica.ligacoes = (map.eletrica.ligacoes || []).filter((l) => ids.has(l.de) && ids.has(l.para)); }
    if (map.campusIF && Array.isArray(map.campusIF.lajeOriginal)) map.campusIF.lajeOriginal.forEach((L) => { if (!map.objects.some((o) => o.id === L.id)) map.objects.push(L); });   /* a laje do molde volta inteira (sem o furo da escada) */
    map.layers = (map.layers || []).filter((l) => !l.camadaIf); if (Array.isArray(map.camadasNos)) map.camadasNos = map.camadasNos.filter((x) => x.id !== 'lgrp_if'); if (map.camadasOrdem) { delete map.camadasOrdem.lgrp_if; if (map.camadasOrdem._raiz) map.camadasOrdem._raiz = map.camadasOrdem._raiz.filter((x) => x !== 'n:lgrp_if'); }
    delete map.campusIF; return n;
  }
  window.CampusIF = { G, gerar, remover, temMolde, ehPassarela, prepPredio };
})();
