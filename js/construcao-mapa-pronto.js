/* =====================================================================================================================
 * js/construcao-mapa-pronto.js — [310ª rodada, 30/10/2026] FILME DA CONSTRUÇÃO DE UM MAPA PRONTO (window.ConstrucaoMapa)
 *
 * Pedido verbatim: "Tendo um mapa pronto, deve ser possível fazer uma construção dele. Pesquise sobre algoritmos do gênero. Deve identificar a
 * construção, quais peças são colocadas primeira, a sequência de colocação e a finalização, tudo com várias cenas para produzir um filme de
 * apresentação. Fazendo como o 'Filme de demonstração' no botão lateral dreito do 'Ver em 3D', no botão vertical 'Ferramentas'."
 *
 * ALGORITMO (pesquisa em assets/pesquisas/construcao-de-mapa-pronto-sequenciamento.md) — como o sequenciamento automático de obras a partir
 * do modelo (BIM 4D: relações topológicas → grafo dirigido acíclico → ordenação topológica) e o planejamento de montagem "pela gravidade":
 *  1. PEÇAS: paredes, portas, janelas e objetos viram caixas (pegada x/z, base e topo em metros, andar).
 *  2. FASES (regras de obra, pelo tipo): terreno → vias/infraestrutura → edificações prontas (prédios inteiros) → estrutura (lajes, pisos,
 *     pilares, vigas, escadas) → paredes/vedações → portas e janelas → cobertura e forros → instalações → acabamentos → mobília/equipamentos
 *     → exterior e paisagismo (veículos, pessoas, árvores fora das construções).
 *  3. CONSTRUÇÕES: as peças "de obra" (paredes, estrutura, cobertura, edificações) que se tocam são unidas (union-find com grade espacial);
 *     cada grupo é uma construção; as demais peças entram na construção que as contém (porta/janela vai com a parede) — ou ficam no exterior.
 *  4. ORDEM dentro de uma construção: andar por andar (estrutura → paredes → aberturas do andar; o andar de cima só depois do de baixo), depois
 *     cobertura, instalações, acabamentos e mobília; dentro de cada grupo, um GRAFO DE APOIO (A apoia B se o topo de A encosta na base de B e
 *     as pegadas se cruzam) ordenado topologicamente (Kahn) com prioridade pela altura e pela "frente de obra" (varredura ao longo do lado
 *     maior) — a mesa vem antes do computador que está em cima dela, a laje antes do que está nela.
 *  5. CENAS: "O projeto" (o mapa pronto, depois o terreno vazio) → "Terreno e vias" → um capítulo por construção (takes por grupo, cortados
 *     em pedaços contíguos da varredura) → "Exterior e paisagismo" → "Finalização" (órbitas do conjunto e das construções prontas).
 *  O filme NÃO mexe no mapa: as peças são escondidas só no desenho (Engine3D._olOcultos, o mesmo "olho" do Outliner) e reaparecem take a take;
 *  ao sair, tudo volta como estava. Toca no player do "Filme de demonstração" (js/filme-construcao.js: capítulos, takes, ◀ ▶ ⏯ ⟲, câmera
 *  fixa/personagem) e pode ser gravado em vídeo (WebM, tempo real) com tarjas, cartões de capítulo e legendas.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V = () => window.View3D, E = () => window.View3D && View3D._engine, FC = () => window.FilmeConstrucao;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2800 }); } catch (e) { /* ignora */ } };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ═════════ fases (regras de obra) ═════════ */
  const FASES = [
    { k: 'terreno', t: 'Terreno', plano: 'aereo' },
    { k: 'vias', t: 'Vias e infraestrutura', plano: 'aereo' },
    { k: 'bloco', t: 'Edificação', plano: 'aereo' },
    { k: 'estrutura', t: 'Estrutura', plano: 'baixo' },
    { k: 'paredes', t: 'Paredes e vedações', plano: 'orbita' },
    { k: 'aberturas', t: 'Portas e janelas', plano: 'perto' },
    { k: 'cobertura', t: 'Cobertura e forros', plano: 'aereo' },
    { k: 'instalacoes', t: 'Instalações', plano: 'perto' },
    { k: 'acabamentos', t: 'Acabamentos', plano: 'perto' },
    { k: 'mobilia', t: 'Mobília e equipamentos', plano: 'perto' },
    { k: 'exterior', t: 'Exterior e paisagismo', plano: 'aereo' },
  ];
  const IFASE = Object.fromEntries(FASES.map((f, i) => [f.k, i]));
  const RX = {
    terreno: /^(terreno|grama|gramado|solo|canteiro|lago|rio|area-verde)/,
    bloco: /^(predio-|residencial-predio|edificio|arranha|megatorre|torre-relogio|galpao|hospital|escola-|igreja-|templo|capela|teatro-|opera-|cemiterio-|quartel|delegacia|posto-combustivel|usina|subestacao|ete$|eta$|estacao-|biblioteca|museu|planetario|lan-house|lavanderia$|oficina-mecanica|lava-jato|empresa-|emissora-|central-telefonica|casa-robo|construtora|estacionamento-predio|guarita)/,
    estrutura: /^(piso|piso-patamares|laje|patamar|pilar|coluna|viga|viga-parapeito|escada|escada-incendio|escada-marinheiro|rampa|fundacao|sapata|estaca|plataforma|passarela|mezanino|tesoura-telhado|armadura|lattice)$|^(pilar-|viga-(?!calha)|laje-|coluna-)/,
    paredes: /^(parede|divisoria(?!_sanitaria)|muro|mureta|cobogo)/,
    cobertura: /^(telha|telhado|teto|forro|cupula|abobada|cobertura|marquise|calha|viga-calha|rufo|emenda-calha)/,
    instalacoes: /^(tomada|interruptor|luminaria|lampada|luz$|cabo|eletrocalha|eletroduto|busway|prumada|quadro-distribuicao|quadro-comando|disjuntor|ar-condicionado|fancoil|chiller|difusor|duto|termostato|tubo|esgoto_tubo|cano|ralo|reservatorio|caixa-dagua|bomba|hidrante|caixa-hidrante|extintor|sprinkler|detector|alarme|sirene|cftv|camera|rack|patchpanel|switch|roteador|nobreak|servidor_rack|armario-telecom|dg-|erb|antena|ct-|elevador-|maquina-tracao|limitador|placa-saida|aspersor|torneira|chuveiro|registro|motor-trifasico|gerador)/,
    acabamentos: /^(tapete|carpete|revestimento|pintura|cortina|persiana|quadro$|quadro-sinalizacao|mural|espelho|papel|rodape|azulejo|piso_lajotado|guarda-corpo|corrimao|placa-|letreiro|bandeira|vaso_|mictorio|lavatorio|pia$|bancada|dispenser|suporte_papel|barra_apoio|secador_maos|divisoria_sanitaria|vitrine)/,
    vias: /^(via-|calcada|faixa|estacionamento$|vaga|meio-fio|rua|estrada|ciclovia|lombada|rede_publica|caixa_inspecao|fossa|filtro_anaerobio|ferrovia|trilho|ponte|rampa-veicular|ponto-onibus|semaforo|lajota-concreto|poste|transformador-poste|catraca)/,
    vida: /^(carro|onibus|moto|bicicleta|caminhao|pedestre|pessoa|robo|drone|trem-|maquina-obra|cone)/,
    verde: /^(arvore|planta|arbusto|flor|jardim|vaso-cultivo)/,
  };
  function faseDe(lista, e) {
    if (lista === 'walls') return 'paredes'; if (lista === 'portas' || lista === 'janelas') return 'aberturas';
    const t = String(e.tipo || '').toLowerCase();
    for (const k of ['terreno', 'bloco', 'estrutura', 'paredes', 'cobertura', 'instalacoes', 'acabamentos', 'vias']) if (RX[k].test(t)) return k;
    if (RX.vida.test(t) || RX.verde.test(t)) return 'exterior';
    try { const d = window.ObjectTypes && ObjectTypes.get(t), c = d && d.categoria; if (c === 'estrutura') return 'estrutura'; if (/eletric|energia|redes|telecom|climatiz|seguranca/.test(c || '')) return 'instalacoes'; if (/externa|cidade/.test(c || '')) return 'exterior'; } catch (er) { /* ignora */ }
    const w = +e.largura || 0, d = +e.profundidade || 0, h = +e.altura || 0; if (w * d > 60 && h > 5) return 'bloco';
    return 'mobilia';
  }

  /* ═════════ peças → caixas ═════════ */
  function pecas(map) {
    const H = +map.alturaPiso || 2.8, out = [], paredes = new Map();
    (map.walls || []).forEach((w) => {
      const esp = (+w.espessura || 0.15) / 2, y0 = (+w.piso || 0) * H + (+w.elevacao || 0), alt = +w.height || +w.altura || H;
      const el = { lista: 'walls', e: w, id: w.id, fase: 'paredes', x0: Math.min(w.x1, w.x2) - esp, x1: Math.max(w.x1, w.x2) + esp, z0: Math.min(w.y1, w.y2) - esp, z1: Math.max(w.y1, w.y2) + esp, y0, y1: y0 + alt };
      out.push(el); paredes.set(w.id, el);
    });
    ['portas', 'janelas'].forEach((lista) => (map[lista] || []).forEach((d) => {
      const w = (map.walls || []).find((x) => x.id === d.parentWallId); let x = +d.x || 0, z = +d.y || 0, y0 = (+d.piso || 0) * H, ux = 1, uz = 0;
      if (w) { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1; ux = (w.x2 - w.x1) / L; uz = (w.y2 - w.y1) / L; const t = (+d.posAoLongoDaParede || 0) / L; x = w.x1 + (w.x2 - w.x1) * t; z = w.y1 + (w.y2 - w.y1) * t; y0 = (+w.piso || 0) * H; }
      y0 += +d.alturaPeitoril || +d.elevacaoBase || 0; const hl = (+d.largura || 0.9) / 2;
      out.push({ lista, e: d, id: d.id, fase: 'aberturas', host: d.parentWallId, x0: x - Math.abs(ux) * hl - 0.1, x1: x + Math.abs(ux) * hl + 0.1, z0: z - Math.abs(uz) * hl - 0.1, z1: z + Math.abs(uz) * hl + 0.1, y0, y1: y0 + (+d.altura || 2.1) });
    }));
    (map.objects || []).forEach((o) => {
      if (o.tipo === 'setor-render' || o.temporarioImprensa || o.temporarioPerseguicao) return;
      const w = Math.max(0.05, +o.largura || 0.5), d = Math.max(0.05, +o.profundidade || 0.5), a = +o.angulo || 0, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
      const hx = (c * w + s * d) / 2, hz = (s * w + c * d) / 2, x = +o.x || 0, z = +o.y || 0, y0 = (+o.piso || 0) * H + (+o.elevacao || 0);
      out.push({ lista: 'objects', e: o, id: o.id, fase: faseDe('objects', o), x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y0, y1: y0 + Math.max(0.02, +o.altura || 0.5) });
    });
    out.forEach((el) => { el.cx = (el.x0 + el.x1) / 2; el.cz = (el.z0 + el.z1) / 2; const lj = el.e.lajeDoAndar, pz = el.e.piso; el.nivel = lj != null && lj !== '' ? +lj : (pz != null && pz !== '' ? +pz || 0 : Math.max(0, Math.floor((el.y0 + 0.25) / H)));   /* o andar declarado manda (luminária no teto continua no andar dela) */ });
    out.forEach((el) => { if (el.host && paredes.get(el.host)) el.nivel = paredes.get(el.host).nivel; });   /* porta/janela: o andar da parede */
    return { H, out, paredes };
  }
  const cruza = (a, b, m) => a.x0 - m < b.x1 && b.x0 - m < a.x1 && a.z0 - m < b.z1 && b.z0 - m < a.z1;
  /** grade espacial: chama f(a, b) uma vez para cada par de caixas que dividem uma célula */
  function paresProximos(lista, cel, margem, f) {
    const g = new Map(), visto = new Set();
    lista.forEach((el, i) => { const i0 = Math.floor((el.x0 - margem) / cel), i1 = Math.floor((el.x1 + margem) / cel), j0 = Math.floor((el.z0 - margem) / cel), j1 = Math.floor((el.z1 + margem) / cel); if ((i1 - i0 + 1) * (j1 - j0 + 1) > 4000) { (g.get('grande') || g.set('grande', []).get('grande')).push(i); return; } for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) { const k = a + ',' + b; let l = g.get(k); if (!l) { l = []; g.set(k, l); } l.push(i); } });
    const grandes = g.get('grande') || []; g.delete('grande');
    g.forEach((l) => { for (let p = 0; p < l.length; p++) for (let q = p + 1; q < l.length; q++) { const a = l[p], b = l[q], k = a < b ? a * 1e7 + b : b * 1e7 + a; if (visto.has(k)) continue; visto.add(k); f(lista[a], lista[b]); } });
    grandes.forEach((a) => lista.forEach((el, b) => { if (b !== a) f(lista[a], el); }));
  }

  /* ═════════ análise: construções, fases, ordem ═════════ */
  function analisar(map, opc) {
    opc = opc || {}; const t0 = performance.now(), { H, out, paredes } = pecas(map);
    /* 1) construções: peças de obra que se tocam (union-find) */
    const ehAncora = (el) => el.fase === 'paredes' || el.fase === 'estrutura' || el.fase === 'cobertura' || el.fase === 'bloco';
    const anc = out.filter(ehAncora), pai = new Map(anc.map((el) => [el, el])), raiz = (x) => { while (pai.get(x) !== x) { pai.set(x, pai.get(pai.get(x))); x = pai.get(x); } return x; };
    paresProximos(anc, 6, 0.4, (a, b) => { if (cruza(a, b, 0.4)) { const ra = raiz(a), rb = raiz(b); if (ra !== rb) pai.set(ra, rb); } });
    const grupos = new Map(); anc.forEach((el) => { const r = raiz(el); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(el); });
    let cons = [...grupos.values()].filter((l) => l.some((el) => el.fase === 'paredes' || el.fase === 'bloco' || (el.lista === 'objects' && /^(piso|laje)/.test(el.e.tipo || ''))) || l.length >= 3).map((l) => ({ els: l }));
    cons.forEach((c, i) => { c.x0 = Math.min(...c.els.map((e) => e.x0)); c.x1 = Math.max(...c.els.map((e) => e.x1)); c.z0 = Math.min(...c.els.map((e) => e.z0)); c.z1 = Math.max(...c.els.map((e) => e.z1)); c.area = (c.x1 - c.x0) * (c.z1 - c.z0); c.i = i; c.els.forEach((el) => { el.cons = c; }); });
    /* 2) as outras peças entram na construção que as contém (a menor), portas/janelas com a parede */
    out.forEach((el) => {
      if (el.cons) return;
      if (el.host && paredes.get(el.host) && paredes.get(el.host).cons) { el.cons = paredes.get(el.host).cons; el.cons.els.push(el); return; }
      let melhor = null; cons.forEach((c) => { if (el.cx >= c.x0 - 0.3 && el.cx <= c.x1 + 0.3 && el.cz >= c.z0 - 0.3 && el.cz <= c.z1 + 0.3 && (!melhor || c.area < melhor.area)) melhor = c; });
      if (melhor && el.fase !== 'terreno' && el.fase !== 'vias' && !(el.fase === 'exterior' && RX.vida.test(el.e.tipo || ''))) { el.cons = melhor; melhor.els.push(el); if (el.fase === 'exterior') el.fase = 'mobilia'; }
      else if (el.fase !== 'terreno' && el.fase !== 'vias') el.fase = 'exterior';
    });
    /* 3) nomes e medidas */
    /* nome: a pasta/aba mais funda (janela Camadas) que tem ≥ 60 % das peças; senão a camada; senão "Construção N" */
    const nomePasta = (l) => { const T = window.LayerTree, cont = new Map(), prof = new Map(); if (!T || !T.ancestrais) return null; l.forEach((el) => { const L = el.e.layerId && (map.layers || []).find((x) => x.id === el.e.layerId); if (!L || !L.grupoPai) return; let an = []; try { an = T.ancestrais(map, L.grupoPai) || []; } catch (e) { an = []; } an.forEach((n, k) => { if (!n) return; cont.set(n, (cont.get(n) || 0) + 1); prof.set(n, an.length - k); }); }); let best = null; cont.forEach((v, n) => { if (v >= l.length * 0.6 && n.nome && (!best || prof.get(n) > prof.get(best))) best = n; }); return best ? best.nome : null; };
    const nomeCamada = (l) => { const m = new Map(); l.forEach((el) => { const id = el.e.layerId; if (id) m.set(id, (m.get(id) || 0) + 1); }); let best = null, n = 0; m.forEach((v, k) => { if (v > n) { n = v; best = k; } }); const L = best && (map.layers || []).find((x) => x.id === best); return L && L.nome && !/^camada\s*\d*$/i.test(L.nome.trim()) && n >= l.length * 0.6 ? L.nome : null; };
    cons.sort((a, b) => b.area - a.area);
    cons.forEach((c, i) => {
      c.x0 = Math.min(c.x0, ...c.els.map((e) => e.x0)); c.x1 = Math.max(c.x1, ...c.els.map((e) => e.x1)); c.z0 = Math.min(c.z0, ...c.els.map((e) => e.z0)); c.z1 = Math.max(c.z1, ...c.els.map((e) => e.z1));
      c.w = c.x1 - c.x0; c.d = c.z1 - c.z0; c.centro = { x: (c.x0 + c.x1) / 2, y: 0, z: (c.z0 + c.z1) / 2 }; c.raio = Math.max(6, Math.hypot(c.w, c.d) / 2 + 2);
      c.niveis = Math.max(...c.els.map((e) => e.nivel)) + 1; c.topo = Math.max(...c.els.map((e) => e.y1));
      const blocos = c.els.filter((e) => e.fase === 'bloco'), so = blocos.length === 1 && c.els.filter((e) => e.fase === 'paredes').length === 0 ? blocos[0] : null;
      c.nome = (so && (so.e.nome || rotuloTipo(so.e.tipo))) || nomePasta(c.els) || nomeCamada(c.els) || ('Construção ' + (i + 1));
      c.eixoX = c.w >= c.d;   /* frente de obra: varre ao longo do lado maior */
    });
    const ext = out.filter((el) => !el.cons);
    /* 4) grupos em ordem de obra e grafo de apoio dentro de cada grupo */
    const sweep = (el, c) => (c ? (c.eixoX ? el.cx - c.x0 : el.cz - c.z0) : el.cx);
    const ordenar = (lista, c) => ordemPorApoio(lista, (el) => sweep(el, c));
    let nApoio = 0;
    const grupo = (rot, fase, lista, c, nivel) => { if (!lista.length) return null; const r = ordenar(lista, c); nApoio += r.arestas; return { rot, fase, els: r.ordem, cons: c, nivel }; };
    const seq = [];
    const terr = ext.filter((el) => el.fase === 'terreno'), vias = ext.filter((el) => el.fase === 'vias');
    const gT = grupo('Terreno', 'terreno', terr, null); if (gT) seq.push(gT); const gV = grupo('Vias e infraestrutura', 'vias', vias, null); if (gV) seq.push(gV);
    cons.forEach((c) => {
      const de = (f, nv) => c.els.filter((el) => el.fase === f && (nv == null || el.nivel === nv));
      const bl = grupo('Edificação', 'bloco', de('bloco'), c); if (bl) seq.push(bl);
      for (let nv = 0; nv < c.niveis; nv++) ['estrutura', 'paredes', 'aberturas'].forEach((f) => { const g = grupo(nomeNivel(nv, c.niveis) + ' · ' + FASES[IFASE[f]].t, f, de(f, nv), c, nv); if (g) seq.push(g); });
      const cob = grupo('Cobertura e forros', 'cobertura', de('cobertura'), c); if (cob) seq.push(cob);
      ['instalacoes', 'acabamentos', 'mobilia'].forEach((f) => { for (let nv = 0; nv < c.niveis; nv++) { const g = grupo(FASES[IFASE[f]].t + (c.niveis > 1 ? ' · ' + nomeNivel(nv, c.niveis) : ''), f, de(f, nv), c, nv); if (g) seq.push(g); } });
    });
    const gE = grupo('Exterior e paisagismo', 'exterior', ext.filter((el) => el.fase === 'exterior'), null); if (gE) seq.push(gE);
    /* centro e raio do mapa inteiro */
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; out.forEach((el) => { x0 = Math.min(x0, el.x0); x1 = Math.max(x1, el.x1); z0 = Math.min(z0, el.z0); z1 = Math.max(z1, el.z1); });
    if (!Number.isFinite(x0)) { x0 = -10; x1 = 10; z0 = -10; z1 = 10; }
    const porFase = {}; out.forEach((el) => { porFase[el.fase] = (porFase[el.fase] || 0) + 1; });
    return { H, pecas: out, construcoes: cons, exterior: ext, seq, porFase, apoios: nApoio, centro: { x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2 }, raio: Math.max(10, Math.hypot(x1 - x0, z1 - z0) / 2 + 3), ms: Math.round(performance.now() - t0) };
  }
  const nomeNivel = (nv, n) => (n <= 1 ? 'Térreo' : nv === 0 ? 'Térreo' : nv + 'º andar');
  function rotuloTipo(t) { try { const d = window.ObjectTypes && ObjectTypes.get(t); if (d && d.rotulo) return String(d.rotulo).split(' — ')[0]; } catch (e) { /* ignora */ } return String(t || 'Edificação').replace(/[-_]/g, ' '); }
  /** grafo de apoio (A apoia B: topo de A encosta na base de B e as pegadas se cruzam) + ordenação topológica de Kahn, com prioridade
   *  pela base (de baixo para cima) e pela frente de obra; ciclos (raros, peças encostadas de lado) caem na prioridade simples */
  function ordemPorApoio(lista, chave) {
    const n = lista.length, idx = new Map(lista.map((el, i) => [el, i])), filhos = lista.map(() => []), grau = new Array(n).fill(0); let arestas = 0;
    if (n > 1 && n <= 20000) paresProximos(lista, 3, 0, (a, b) => {
      const teste = (A, B) => { if (A.fase === 'aberturas' || A.fase === 'exterior' || (A.fase === 'instalacoes' && !/^(rack|armario|quadro-distribuicao)/.test(A.e.tipo || ''))) return;   /* luminária, porta e janela não seguram nada */
        if (A.y0 < B.y0 - 0.01 && A.y1 >= B.y0 - 0.12 && A.y1 <= B.y0 + 0.08 && cruza(A, B, -0.02)) { filhos[idx.get(A)].push(idx.get(B)); grau[idx.get(B)]++; arestas++; } };
      teste(a, b); teste(b, a);
    });
    const pri = lista.map((el) => Math.round(el.y0 * 10) * 1e6 + chave(el));
    const heap = [], up = (i) => { while (i) { const p = (i - 1) >> 1; if (pri[heap[p]] <= pri[heap[i]]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = (i) => { for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < heap.length && pri[heap[l]] < pri[heap[m]]) m = l; if (r < heap.length && pri[heap[r]] < pri[heap[m]]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
    const push = (i) => { heap.push(i); up(heap.length - 1); }, pop = () => { const t = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; down(0); } return t; };
    grau.forEach((g, i) => { if (!g) push(i); }); const ordem = [], feito = new Array(n).fill(false);
    while (ordem.length < n) {
      if (!heap.length) { let mi = -1; for (let i = 0; i < n; i++) if (!feito[i] && (mi < 0 || pri[i] < pri[mi])) mi = i; grau[mi] = 0; push(mi); }   /* ciclo: solta a de menor prioridade */
      const i = pop(); if (feito[i]) continue; feito[i] = true; ordem.push(lista[i]); filhos[i].forEach((j) => { if (!feito[j] && --grau[j] === 0) push(j); });
    }
    return { ordem, arestas };
  }

  /* ═════════ roteiro (capítulos → takes) para o player do filme ═════════ */
  const RITMOS = { curto: { takes: 22, dur: 2.2, t: 'Curto (~1–2 min)' }, medio: { takes: 42, dur: 2.7, t: 'Médio (~2–3 min)' }, longo: { takes: 80, dur: 3.1, t: 'Longo (~4–6 min)' } };
  function roteiro(map, A, opc) {
    opc = Object.assign({ ritmo: 'medio', detalhar: { instalacoes: true, acabamentos: true, mobilia: true, exterior: true } }, opc || {});
    const R = RITMOS[opc.ritmo] || RITMOS.medio, ref = (el) => ({ lista: el.lista, e: el.e }), caps = [];
    const totalPecas = Math.max(1, A.seq.reduce((s, g) => s + g.els.length, 0)), consDe = (g) => g.cons || null;
    const takesDoGrupo = (g) => {
      const condensar = opc.detalhar && opc.detalhar[g.fase] === false;
      const n = g.els.length, k = condensar ? 1 : cl(Math.round(R.takes * n / totalPecas), 1, Math.min(n, g.fase === 'bloco' ? n : 9)), passo = Math.ceil(n / k), out = [], c = consDe(g);
      for (let i = 0; i < n; i += passo) {
        const parte = g.els.slice(i, i + passo), qual = k > 1 ? ' (' + (out.length + 1) + '/' + Math.ceil(n / passo) + ')' : '';
        out.push({ texto: textoTake(g, parte) + qual, revelar: parte.map(ref), plano: FASES[IFASE[g.fase]].plano, dur: g.fase === 'bloco' ? R.dur + 1.2 : R.dur + (parte.length > 12 ? 0.4 : 0), centro: c ? c.centro : A.centro, raio: c ? c.raio : A.raio, fase: g.fase });
      }
      return out;
    };
    /* abertura: o projeto pronto, depois o terreno vazio */
    const nc = A.construcoes.length, np = A.pecas.length;
    caps.push({ titulo: 'O projeto', takes: [
      { texto: (map.nome || 'O mapa') + ' — ' + nc + ' construç' + (nc === 1 ? 'ão' : 'ões') + ', ' + np + ' peças. Assim vai ficar.', mostrarTudo: true, revelar: [], plano: 'aereo', dur: 5, a0: -0.8, da: 0.7, centro: A.centro, raio: A.raio },
      { texto: 'Tudo começa no terreno vazio.', revelar: [], plano: 'aereo', dur: 3, centro: A.centro, raio: A.raio }] });
    const iniciais = A.seq.filter((g) => g.fase === 'terreno' || g.fase === 'vias');
    if (iniciais.length) caps.push({ titulo: 'Terreno e vias', takes: iniciais.flatMap(takesDoGrupo) });
    const grandes = A.construcoes.slice(0, 8), pequenas = A.construcoes.slice(8);
    grandes.forEach((c) => { const tks = A.seq.filter((g) => g.cons === c).flatMap(takesDoGrupo); if (tks.length) caps.push({ titulo: c.nome + ' — ' + c.w.toFixed(0) + ' × ' + c.d.toFixed(0) + ' m' + (c.niveis > 1 ? ', ' + c.niveis + ' andares' : ''), takes: tks }); });
    if (pequenas.length) { const tks = []; pequenas.forEach((c) => { const els = A.seq.filter((g) => g.cons === c).flatMap((g) => g.els); if (els.length) tks.push({ texto: c.nome + ': ' + els.length + ' peças, da estrutura à mobília.', revelar: els.map(ref), plano: 'orbita', dur: R.dur, centro: c.centro, raio: c.raio }); }); if (tks.length) caps.push({ titulo: 'Outras ' + pequenas.length + ' construções', takes: tks }); }
    const fim = A.seq.filter((g) => g.fase === 'exterior'); if (fim.length) caps.push({ titulo: 'Exterior e paisagismo', takes: fim.flatMap(takesDoGrupo) });
    /* [311ª] "Sobre a limitação do filme terminar com órbitas, sem o passeio do personagem, deve ser opcional." */
    if (opc.passeio !== false) { const tks = passeioDe(map, A); if (tks.length) caps.push({ titulo: 'O passeio', takes: tks }); }
    /* finalização */
    const fz = [{ texto: 'Pronto: ' + (map.nome || 'o mapa') + ' construído peça por peça.', revelar: [], plano: 'aereo', dur: 5, da: 0.9, centro: A.centro, raio: A.raio }];
    A.construcoes.slice(0, 3).forEach((c) => fz.push({ texto: c.nome + ' — ' + c.els.length + ' peças' + (c.niveis > 1 ? ', ' + c.niveis + ' andares' : '') + '.', revelar: [], plano: 'orbita', dur: 3.6, centro: c.centro, raio: c.raio, da: 0.8 }));
    fz.push({ texto: 'Fim.', revelar: [], plano: 'baixo', dur: 4, centro: A.centro, raio: A.raio, da: 0.6 });
    caps.push({ titulo: 'Finalização', takes: fz });
    const ids = new Set(); A.pecas.forEach((el) => ids.add(el.id));
    return { titulo: 'Construção — ' + (map.nome || 'mapa'), modo: 'revelar', todos: ids, capitulos: caps, centro: A.centro, raio: A.raio };
  }
  /** [311ª] passeio do personagem pela construção principal: o trecho por dentro de um tour (porta → salas → escada → volta, com o A* que
   *  desvia das paredes, js/cinema-tour.js), descido para a altura dos pés; sem cômodos/portas, uma volta por fora, a 2 m das paredes */
  function passeioDe(map, A) {
    const c0 = A.construcoes.find((c) => c.els.some((el) => el.lista === 'walls')) || A.construcoes[0]; if (!c0) return [];
    const H = A.H; let walk = null;
    try {
      const C = window.CinemaTour; if (C && C.gerar) {
        const tr = C.gerar(map, { seed: 4242, modo: { exterior: true, entre: false, interior: true, escadas: true, passarelas: false } }), P = tr.pts || [];
        const i0 = P.findIndex((p) => p.k === 'porta'); let i1 = -1; for (let i = P.length - 1; i >= 0; i--) if (P[i].k === 'porta') { i1 = i; break; }
        if (i0 >= 0 && i1 > i0 + 2) walk = P.slice(i0, i1 + 1).map((p) => { let pe = p.k === 'escada' ? p.y - 0.95 : p.y - (p.k === 'porta' ? 1.4 : 1.6); const nv = Math.round(pe / H); if (p.k !== 'escada' && Math.abs(pe - nv * H) < 0.9) pe = nv * H; return { x: p.x, z: p.z, y: Math.max(0, +pe.toFixed(2)), k: p.k }; });
      }
    } catch (e) { walk = null; }
    if (!walk) { const m = 2, x0 = c0.x0 - m, x1 = c0.x1 + m, z0 = c0.z0 - m, z1 = c0.z1 + m; walk = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([x, z]) => ({ x, z, y: 0, k: 'fora' })); }
    /* trechos de ~12 m, cada um um take (1,25 m/s) */
    const out = []; let atual = [walk[0]], L = 0;
    for (let i = 1; i < walk.length; i++) { const d = Math.hypot(walk[i].x - walk[i - 1].x, walk[i].z - walk[i - 1].z, (walk[i].y - walk[i - 1].y) * 0.6); atual.push(walk[i]); L += d; if (L >= 12 || i === walk.length - 1) { out.push({ pts: atual, L }); atual = [walk[i]]; L = 0; } }
    const n = out.length; return out.filter((t) => t.pts.length > 1).map((t, i) => {
      const ks = t.pts.map((p) => p.k), texto = ks.includes('escada') ? 'O personagem sobe (ou desce) a escada.' : ks[0] === 'fora' ? 'O personagem dá a volta em ' + c0.nome + ' (' + (i + 1) + '/' + n + ').' : i === 0 ? 'O personagem chega e entra em ' + c0.nome + '.' : i === n - 1 ? 'E sai, com tudo pronto.' : 'Passeando por dentro (' + (i + 1) + '/' + n + ').';
      return { texto, passeio: t.pts.map((p) => ({ x: p.x, z: p.z, y: p.y })), dur: Math.max(4, +(t.L / 1.25).toFixed(1)), revelar: [], centro: c0.centro, raio: c0.raio };
    });
  }
  function textoTake(g, parte) {
    const cont = new Map(); parte.forEach((el) => { const k = el.lista === 'walls' ? 'parede' : el.lista === 'portas' ? 'porta' : el.lista === 'janelas' ? 'janela' : rotuloCurto(el.e); cont.set(k, (cont.get(k) || 0) + 1); });
    const itens = [...cont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => (n > 1 ? n + ' × ' : '') + k).join(', ') + (cont.size > 3 ? '…' : '');
    return g.rot + ': ' + itens;
  }
  function rotuloCurto(e) { if (e.nome && e.nome.length < 28) return e.nome; return String(e.tipo || 'peça').replace(/[-_]/g, ' '); }

  /* ═════════ gravação em vídeo (tempo real) ═════════ */
  const G = { rec: null, cv: null, raf: 0 };
  function gravar(nome, fontes) {   /* [311ª] fontes: { ativo(), fim() } — o despejo usa o mesmo gravador */
    if (!window.MediaRecorder) { toast('Este navegador não grava vídeo (MediaRecorder).'); return false; }
    const src = document.querySelector('#v3d-canvas'); if (!src) return false;
    const cv = G.cv = document.createElement('canvas'); cv.width = Math.min(1920, src.width - (src.width % 2)); cv.height = Math.round(cv.width * src.height / src.width / 2) * 2;
    const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x)) || '';
    const rec = G.rec = new MediaRecorder(cv.captureStream(30), tipo ? { mimeType: tipo, videoBitsPerSecond: 10e6 } : undefined), partes = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
    rec.onstop = () => { const b = new Blob(partes, { type: 'video/webm' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = String(nome || 'construcao').replace(/[^\w\-]+/g, '_') + '.webm'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 6000); toast('🎞️ Vídeo da construção gravado: ' + a.download + ' (' + (b.size / 1048576).toFixed(1) + ' MB).', 5000); };
    rec.start(500); let fimEm = 0;
    const passo = () => {
      const F = FC(); if (!G.rec || G.rec.state !== 'recording') return;
      compor(cv); const ativo = fontes ? fontes.ativo() : !!(F && F.ativo), ultimo = fontes ? fontes.fim() : !!(F && F.takes && F.idx === F.takes.length - 1 && F.pausado);
      if (!ativo || ultimo) { if (!fimEm) fimEm = performance.now(); if (!ativo || performance.now() - fimEm > 1500) { pararGravacao(); return; } } else fimEm = 0;
      G.raf = requestAnimationFrame(passo);
    };
    G.raf = requestAnimationFrame(passo); return true;
  }
  function pararGravacao() { cancelAnimationFrame(G.raf); const r = G.rec; G.rec = null; if (r && r.state === 'recording') r.stop(); }
  /** a mesma imagem da tela, sem os controles: 3D + tarjas + cartão do capítulo + legenda */
  function compor(cv) {
    const src = document.querySelector('#v3d-canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height; if (!src) return;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); try { g.drawImage(src, 0, 0, W, H); } catch (e) { /* ignora */ }
    const ui = document.querySelector('.filmeObra') || document.querySelector('.obraDespejo'); if (!ui) return; const tarja = H * 0.07; g.fillStyle = '#000'; g.fillRect(0, 0, W, tarja); g.fillRect(0, H - tarja, W, tarja);
    const cartao = ui.querySelector('.filmeObra-cartao'), op = cartao ? +getComputedStyle(cartao).opacity : 0;
    if (op > 0.01) { g.save(); g.globalAlpha = op; const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6); gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; const sm = cartao.querySelector('small'), b = cartao.querySelector('b'); g.font = Math.round(H * 0.025) + 'px system-ui,sans-serif'; if (sm) g.fillText(sm.textContent.toUpperCase(), W / 2, H * 0.46); g.font = 'bold ' + Math.round(H * 0.055) + 'px system-ui,sans-serif'; g.shadowColor = '#000'; g.shadowBlur = 12; if (b) g.fillText(b.textContent, W / 2, H * 0.54); g.restore(); }
    const leg = ui.querySelector('.filmeObra-legenda') || ui.querySelector('[data-leg]'), t = leg ? leg.textContent : ''; if (t) { g.save(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 6; g.font = Math.round(H * 0.032) + 'px system-ui,sans-serif'; quebrar(g, t, W * 0.8).forEach((l, i, arr) => g.fillText(l, W / 2, H - tarja - H * 0.03 - (arr.length - 1 - i) * H * 0.04)); g.restore(); }
  }
  function quebrar(g, t, max) { const ps = t.split(' '), ls = []; let l = ''; ps.forEach((p) => { const n = l ? l + ' ' + p : p; if (g.measureText(n).width > max && l) { ls.push(l); l = p; } else l = n; }); if (l) ls.push(l); return ls; }

  /* ═════════ [311ª] DESPEJO: as peças caem de um balde gigante, região por região ═════════
   * Pedido verbatim: "O 'Construção' deve ter mais opções, deve ter um modo de que os objetos vão sendo colocados um por um, mas despejados de
   * cima para baixo com se caíssem de um balde gigante e despejados como água. Ao irem caindo, vão se empilhando de tal modo que naquela parte
   * tudo é construído e assim por diante em todo o mapa. Deste modo, é possível ver todas as peças do mapa de forma rápida."
   *  • ORDEM: o mapa é dividido numa grade de regiões (lado ≈ 1/5 do mapa, 8 a 40 m) percorrida em zigue-zague; cada peça vai para a região do
   *    seu centro (as peças de obra grandes — lajes, paredes, vias — para a 1ª região que tocam, para chegarem antes do que fica em cima delas);
   *    dentro da região vale a ordem de obra com o grafo de apoio (a mesa antes do monitor). Assim cada pedaço fica pronto antes do próximo.
   *  • QUEDA: cada peça sai da boca do balde (com um leve espalhamento, como água) e cai até o lugar dela — na horizontal chega freando, na
   *    vertical acelera (gravidade), gira um pouco no ar (objetos pequenos) e quica ao pousar. Tudo só no desenho (_olOcultos/_olTransf.despejo).
   *  • O balde acompanha a região da vez; a câmera orbita a região. ⏯, velocidade (½× a 4×), ⏹, Esc; pode gravar em vídeo. */
  const DS = { ativo: false };
  function ganchoDespejo() {
    const v = V(); if (!v || v._despejoGancho) return; v._despejoGancho = true; const u0 = v._update;
    v._update = function () { if (DS.ativo && this._keys) Object.keys(this._keys).forEach((k) => { this._keys[k] = false; }); const r = u0.apply(this, arguments); if (DS.ativo && DS.pose && this._camera) { Object.assign(this._camera, DS.pose); if (this._vel) this._vel.y = 0; this._gravityEnabled = false; } return r; };
  }
  function ordemDespejo(A) {
    const els = []; A.seq.forEach((g) => g.els.forEach((el) => els.push(el))); const seqI = new Map(els.map((el, i) => [el, i]));
    const W = A.raio * 2, x0 = A.centro.x - A.raio, z0 = A.centro.z - A.raio, cs = cl(W / 5, 8, 40), nx = Math.max(1, Math.ceil(W / cs));
    const reg = (i, j) => j * nx + (j % 2 ? nx - 1 - i : i), celula = (x, z) => [cl(Math.floor((x - x0) / cs), 0, nx - 1), cl(Math.floor((z - z0) / cs), 0, nx - 1)];
    const grande = (el) => /^(terreno|vias|bloco|estrutura|paredes|cobertura)$/.test(el.fase);
    els.forEach((el) => { if (grande(el)) { const [a, b] = celula(el.x0, el.z0), [c, d] = celula(el.x1, el.z1); let r = Infinity; for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) r = Math.min(r, reg(i, j)); el._reg = r; } else { const [i, j] = celula(el.cx, el.cz); el._reg = reg(i, j); } });
    els.sort((a, b) => a._reg - b._reg || seqI.get(a) - seqI.get(b));
    const regs = [...new Set(els.map((el) => el._reg))], idxReg = new Map(regs.map((r, i) => [r, i]));
    const centros = regs.map((r) => { const l = els.filter((el) => el._reg === r); return { x: l.reduce((s, el) => s + el.cx, 0) / l.length, z: l.reduce((s, el) => s + el.cz, 0) / l.length, topo: Math.max(...l.map((el) => el.y1)), n: l.length }; });
    els.forEach((el) => { el._ri = idxReg.get(el._reg); });
    return { els, centros, cs };
  }
  function balde(T, esc_) {
    const g = new T.Group(), metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.7, roughness: 0.35, side: T.DoubleSide }), aro = new T.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.5 });
    const corpo = new T.Mesh(new T.CylinderGeometry(1.7, 1.25, 2.1, 28, 1, true), metal); g.add(corpo);
    const fundo = new T.Mesh(new T.CircleGeometry(1.25, 28), metal); fundo.rotation.x = Math.PI / 2; fundo.position.y = -1.05; g.add(fundo);
    const borda = new T.Mesh(new T.TorusGeometry(1.7, 0.08, 8, 32), aro); borda.rotation.x = Math.PI / 2; borda.position.y = 1.05; g.add(borda);
    const alca = new T.Mesh(new T.TorusGeometry(1.75, 0.06, 6, 24, Math.PI), aro); alca.position.y = 1.05; g.add(alca);
    g.rotation.z = 2.25; g.scale.setScalar(esc_); g.traverse((n) => { n.userData.semPick = true; n.raycast = () => {}; n.castShadow = true; }); return g;
  }
  async function despejar(opc) {
    opc = Object.assign({ dur: 45, balde: true, gravar: false }, opc || {}); const v = V(), map = v && v._map, eg = E(); if (!map || !eg) { toast('Abra o "Ver em 3D" com um mapa.'); return false; }
    if (DS.ativo) pararDespejo(true); try { const F = FC(); if (F && F.ativo) await F.sair(true); } catch (e) { /* ignora */ }
    const A = analisar(map), O = ordemDespejo(A), N = O.els.length; if (!N) { toast('O mapa está vazio.'); return false; }
    ganchoDespejo(); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (window.Reproducao3D) Reproducao3D.iniciar('despejo', '🪣 Despejo da construção', () => pararDespejo(true), 'obra'); } catch (e) { /* ignora */ }
    const ini = new Float32Array(N), passo = opc.dur / N; let t = 1.2; for (let i = 0; i < N; i++) { if (i && O.els[i]._ri !== O.els[i - 1]._ri) t += 0.7; ini[i] = t; t += passo; }
    Object.assign(DS, { ativo: true, A, O, N, ini, t: 0, prox: 0, caindo: [], vel: 1, pausado: false, fim: 0, ocultos0: new Set(eg._olOcultos || []), supHover0: eg._suppressHoverHighlight, ang: Math.random() * Math.PI * 2, alvo: null, pose: null, opc, _ult: performance.now(), dados: new Map() });
    const oc = new Set(DS.ocultos0); O.els.forEach((el) => oc.add(el.id)); eg._olOcultos = oc; eg._indiceFilhos = null; if (!eg._olTransf) eg._olTransf = {};
    if (opc.balde && eg.THREE) { DS.balde = balde(eg.THREE, cl(O.cs / 10, 1.2, 4)); eg.scene.add(DS.balde); }
    uiDespejo(); DS.raf = requestAnimationFrame(passoDespejo);
    if (opc.gravar) gravar('despejo_' + (map.nome || 'mapa'), { ativo: () => DS.ativo, fim: () => DS.fim > 0 && performance.now() - DS.fim > 3500 });
    return true;
  }
  function passoDespejo() {
    if (!DS.ativo) return; DS.raf = requestAnimationFrame(passoDespejo); const eg = E(); if (!eg) { pararDespejo(true); return; }
    const ag = performance.now(), dt = Math.min(0.25, (ag - DS._ult) / 1000); DS._ult = ag; if (!DS.pausado) DS.t += dt * DS.vel;
    if (!eg._suppressHoverHighlight) { eg._suppressHoverHighlight = true; try { eg.clearHoverHighlight && eg.clearHoverHighlight(); } catch (e) { /* ignora */ } }
    const O = DS.O, A = DS.A, oc = eg._olOcultos;
    /* região da vez e o balde */
    const ri = O.els[Math.min(DS.prox, DS.N - 1)]._ri, c = O.centros[ri], hb = c.topo + 8 + O.cs * 0.35;
    if (!DS.alvo) DS.alvo = { x: c.x, y: hb, z: c.z }; const kk = 1 - Math.exp(-dt * 2.2); DS.alvo.x += (c.x - DS.alvo.x) * kk; DS.alvo.z += (c.z - DS.alvo.z) * kk; DS.alvo.y += (hb - DS.alvo.y) * kk;
    if (DS.balde) { DS.balde.position.set(DS.alvo.x - O.cs * 0.12, DS.alvo.y + 1.2, DS.alvo.z); DS.balde.visible = !DS.fim; }
    const boca = { x: DS.alvo.x, y: DS.alvo.y, z: DS.alvo.z };
    /* começa a cair quem já chegou na hora */
    while (DS.prox < DS.N && DS.ini[DS.prox] <= DS.t) { const el = O.els[DS.prox]; if (!DS.ocultos0.has(el.id)) oc.delete(el.id); const sp = 0.5 + O.cs * 0.02; DS.dados.set(el.id, { t0: DS.ini[DS.prox], Dx: boca.x + (Math.random() - 0.5) * sp - el.cx, Dy: Math.max(2, boca.y - el.y0), Dz: boca.z + (Math.random() - 0.5) * sp - el.cz, giro: el.lista === 'objects' && (el.x1 - el.x0) * (el.z1 - el.z0) < 30 ? (Math.random() - 0.5) * 2 * Math.PI : 0 }); DS.caindo.push(el.id); DS.prox++; }
    /* quem está no ar */
    const T = new Map(), fica = [];
    DS.caindo.forEach((id) => { const d = DS.dados.get(id), tq = cl(0.35 + 0.12 * Math.sqrt(d.Dy), 0.55, 1.5), k = (DS.t - d.t0) / tq; if (k >= 1.25) { DS.dados.delete(id); return; } fica.push(id);
      if (k < 1) { const kh = (1 - k) * (1 - k), kv = 1 - k * k; T.set(id, { dx: d.Dx * kh, dy: d.Dy * kv, dz: d.Dz * kh, dr: d.giro * (1 - k) }); } else T.set(id, { dx: 0, dy: Math.sin(Math.PI * (k - 1) / 0.25) * Math.min(0.35, d.Dy * 0.025), dz: 0, dr: 0 }); });
    DS.caindo = fica; if (T.size) eg._olTransf.despejo = T; else delete eg._olTransf.despejo;
    /* câmera: órbita na região da vez; no fim, abre para o mapa inteiro */
    const fimTudo = DS.prox >= DS.N && !DS.caindo.length; if (fimTudo && !DS.fim) DS.fim = performance.now();
    DS.ang += dt * 0.16 * (DS.pausado ? 0 : 1); const foco = DS.fim ? { x: A.centro.x, y: 2, z: A.centro.z } : { x: DS.alvo.x, y: Math.max(1, c.topo * 0.4), z: DS.alvo.z }, R = DS.fim ? A.raio * 1.5 : Math.max(O.cs * 1.4, 16), alt = DS.fim ? A.raio * 0.9 + 8 : O.cs * 0.75 + 9;
    const alvoPose = olharDe({ x: foco.x + Math.cos(DS.ang) * R, y: alt, z: foco.z + Math.sin(DS.ang) * R }, foco);
    if (!DS.pose) DS.pose = alvoPose; else { const kc = 1 - Math.exp(-dt * 1.8); ['x', 'y', 'z'].forEach((q) => { DS.pose[q] += (alvoPose[q] - DS.pose[q]) * kc; }); DS.pose.yaw += Math.atan2(Math.sin(alvoPose.yaw - DS.pose.yaw), Math.cos(alvoPose.yaw - DS.pose.yaw)) * kc; DS.pose.pitch += (alvoPose.pitch - DS.pose.pitch) * kc; DS.pose.roll = 0; }
    if (ag - (DS._ui || 0) > 120) { DS._ui = ag; atualizarUiDespejo(); }
    if (DS.fim && performance.now() - DS.fim > 6000 && !DS.opc.ficar) pararDespejo(false);
  }
  const olharDe = (p, a) => { const dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z, L = Math.hypot(dx, dy, dz) || 1; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx, dz), pitch: Math.asin(cl(-dy / L, -1, 1)), roll: 0 }; };
  function pararDespejo(silencioso) {
    if (!DS.ativo) return; DS.ativo = false; cancelAnimationFrame(DS.raf); const eg = E();
    if (eg) { eg._olOcultos = new Set(DS.ocultos0 || []); eg._indiceFilhos = null; if (eg._olTransf) delete eg._olTransf.despejo; eg._suppressHoverHighlight = !!DS.supHover0; }
    if (DS.balde && DS.balde.parent) { DS.balde.parent.remove(DS.balde); DS.balde.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); } DS.balde = null; DS.pose = null;
    const v = V(); if (v) { v._grounded = false; if (v._vel) v._vel.y = 0; }
    if (DS.ui) { DS.ui.remove(); DS.ui = null; } try { if (window.Reproducao3D) Reproducao3D.terminar('despejo'); } catch (e) { /* ignora */ }
    if (!silencioso) toast('🪣 Despejo concluído — ' + DS.N + ' peças. O mapa continua como estava.', 3000);
  }
  function uiDespejo() {
    cssPainel(); const cont = (document.querySelector('#v3d-canvas') || {}).parentElement || document.body; if (DS.ui) DS.ui.remove();
    const u = DS.ui = document.createElement('div'); u.className = 'obraDespejo';
    u.innerHTML = '<div class="dsLeg" data-leg></div><div class="dsProg"><i></i></div><div class="dsBts"><button data-ds="pausa" title="Pausar/continuar (Espaço)">⏸</button><select data-ds="vel" title="Velocidade">' + [0.5, 1, 2, 4].map((x) => '<option value="' + x + '"' + (x === 1 ? ' selected' : '') + '>' + String(x).replace('.', ',') + '×</option>').join('') + '</select><button data-ds="parar" title="Parar (Esc) — tudo volta a aparecer">⏹ Parar</button></div>';
    cont.appendChild(u); try { window.Reproducao3D && Reproducao3D.registrarJanela('obra', u); } catch (e) { /* ignora */ }
    u.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-ds]'); if (!b) return; if (b.dataset.ds === 'pausa') { DS.pausado = !DS.pausado; atualizarUiDespejo(); } if (b.dataset.ds === 'parar') pararDespejo(false); });
    u.addEventListener('change', (e) => { if (e.target.dataset.ds === 'vel') DS.vel = +e.target.value || 1; });
    ['pointerdown', 'mousedown', 'wheel', 'dblclick', 'keydown'].forEach((ev) => u.addEventListener(ev, (e) => e.stopPropagation()));
    atualizarUiDespejo();
  }
  function atualizarUiDespejo() {
    const u = DS.ui; if (!u) return; const O = DS.O, ri = O.els[Math.min(DS.prox, DS.N - 1)]._ri, el = O.els[Math.min(DS.prox, DS.N - 1)];
    u.querySelector('[data-leg]').textContent = DS.fim ? 'Pronto: ' + DS.N + ' peças em ' + O.centros.length + ' regiões.' : '🪣 Região ' + (ri + 1) + '/' + O.centros.length + ' — ' + DS.prox + '/' + DS.N + ' peças · agora: ' + (FASES[IFASE[el.fase]] || {}).t + (el.cons ? ' de ' + el.cons.nome : '');
    u.querySelector('.dsProg i').style.width = (100 * DS.prox / DS.N).toFixed(1) + '%'; u.querySelector('[data-ds="pausa"]').textContent = DS.pausado ? '▶' : '⏸';
  }
  window.addEventListener('keydown', (e) => { if (!DS.ativo || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pararDespejo(false); } else if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); DS.pausado = !DS.pausado; atualizarUiDespejo(); } }, true);

  /* ═════════ painel ═════════ */
  let _jan = null;
  function abrirPainel() {
    const v = V(), map = v && v._map; if (!map || !E()) { toast('Abra o "Ver em 3D" com um mapa.'); return; }
    const FCx = FC(); if (!FCx) { toast('O player do filme não carregou (js/filme-construcao.js).'); return; } if (FCx.ativo) return;
    let A; try { A = analisar(map); } catch (e) { console.error('[310ª] análise da construção', e); toast('⚠️ Não deu para analisar o mapa: ' + e.message); return; }
    if (!A.pecas.length) { toast('O mapa está vazio — não há o que construir.'); return; }
    if (_jan) _jan.remove(); cssPainel(); const j = _jan = document.createElement('div'); j.className = 'obraPainel';
    const cons = A.construcoes.map((c, i) => { const f = {}; c.els.forEach((el) => { f[el.fase] = (f[el.fase] || 0) + 1; }); return '<li><b>' + (i + 1) + '. ' + esc(c.nome) + '</b> — ' + c.w.toFixed(1) + ' × ' + c.d.toFixed(1) + ' m' + (c.niveis > 1 ? ', ' + c.niveis + ' andares' : '') + ', ' + c.els.length + ' peças<br><span>' + FASES.filter((x) => f[x.k]).map((x) => x.t + ' ' + f[x.k]).join(' → ') + '</span></li>'; }).join('');
    const ex = A.exterior.length;
    j.innerHTML = '<div class="obraCab"><b>🏗️ Construção deste mapa</b><span style="flex:1"></span><button data-a="x">✕</button></div>'
      + '<div class="obraRes">Identificadas <b>' + A.construcoes.length + '</b> construç' + (A.construcoes.length === 1 ? 'ão' : 'ões') + ' e <b>' + A.pecas.length + '</b> peças (' + A.apoios + ' relações de apoio, ' + A.ms + ' ms).' + (ex ? ' Fora das construções: ' + ex + ' peças (terreno, vias, exterior).' : '') + '</div>'
      + '<ol class="obraLista">' + cons + '</ol>'
      + '<div class="obraOrdem">Ordem de obra: terreno → vias → (por construção, andar por andar) estrutura → paredes → portas e janelas → cobertura → instalações → acabamentos → mobília → exterior → finalização. Dentro de cada etapa, o que apoia vem antes do que está em cima, seguindo a frente de obra.</div>'
      + '<div class="obraModo"><label><input type="radio" name="obraModo" value="filme" checked> 🎬 Filme em cenas</label><label title="As peças caem de um balde gigante, região por região, empilhando até o mapa ficar pronto — para ver todas as peças rápido"><input type="radio" name="obraModo" value="despejo"> 🪣 Despejo rápido (balde)</label></div>'   /* [311ª] */
      + '<div data-grupo="despejo" style="display:none"><div class="obraOrdem">As peças são despejadas uma a uma de um balde gigante, como água: caem, quicam e se empilham na ordem de obra, região por região (zigue-zague pelo mapa), até tudo ficar pronto.</div><label>Duração <select data-k="dur">' + [[20, '20 s (bem rápido)'], [45, '45 s'], [90, '1,5 min'], [180, '3 min']].map(([v, r]) => '<option value="' + v + '"' + (v === 45 ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><label><span><input type="checkbox" data-k="balde" checked> 🪣 Mostrar o balde</span></label></div>'
      + '<div data-grupo="filme">'
      + '<label>Ritmo <select data-k="ritmo">' + Object.keys(RITMOS).map((k) => '<option value="' + k + '"' + (k === 'medio' ? ' selected' : '') + '>' + RITMOS[k].t + '</option>').join('') + '</select></label>'
      + '<div class="obraDet">Detalhar take a take: <label><input type="checkbox" data-d="instalacoes" checked> instalações</label><label><input type="checkbox" data-d="acabamentos" checked> acabamentos</label><label><input type="checkbox" data-d="mobilia" checked> mobília</label><label><input type="checkbox" data-d="exterior" checked> exterior</label><small>(desmarcado = entra tudo de uma vez)</small></div>'
      + '<label>Câmera <select data-k="cam"><option value="fixa">🎥 Fixa (planos de cinema)</option><option value="personagem">👁️ Personagem olhando a obra</option></select></label>'
      + '<label title="No fim, o personagem anda pela construção principal: entra pela porta, passa pelas salas e pela escada (ou dá a volta por fora, se não houver cômodos)"><span><input type="checkbox" data-k="passeio" checked> 🚶 Passeio do personagem no fim</span></label></div>'
      + '<label><span><input type="checkbox" data-k="gravar"> ⏺ Gravar em vídeo (WebM, tempo real) enquanto toca</span></label>'
      + '<div class="obraEst" data-est></div><div class="obraBts"><button data-a="x">Cancelar</button><button class="pri" data-a="ir">🎬 Assistir à construção</button></div>';
    (document.querySelector('#v3d-canvas') || {}).parentElement ? document.querySelector('#v3d-canvas').parentElement.appendChild(j) : document.body.appendChild(j);
    const modo = () => (j.querySelector('input[name="obraModo"]:checked') || {}).value || 'filme';
    const ler = () => ({ modo: modo(), dur: +j.querySelector('[data-k="dur"]').value, balde: j.querySelector('[data-k="balde"]').checked, passeio: j.querySelector('[data-k="passeio"]').checked, ritmo: j.querySelector('[data-k="ritmo"]').value, cam: j.querySelector('[data-k="cam"]').value, gravar: j.querySelector('[data-k="gravar"]').checked, detalhar: Object.fromEntries([...j.querySelectorAll('[data-d]')].map((c) => [c.dataset.d, c.checked])) });
    const est = () => { const o = ler(); j.querySelectorAll('[data-grupo]').forEach((g) => { g.style.display = g.dataset.grupo === o.modo ? '' : 'none'; }); j.querySelector('[data-a="ir"]').textContent = o.modo === 'despejo' ? '🪣 Despejar' : '🎬 Assistir à construção'; if (o.modo === 'despejo') { const O = ordemDespejo(A); j.querySelector('[data-est]').textContent = A.pecas.length + ' peças em ' + O.centros.length + ' regiões, ~' + (o.dur + 3) + ' s.'; return; } const R = roteiro(map, A, o), nt = R.capitulos.reduce((s, c) => s + c.takes.length, 0), dur = R.capitulos.reduce((s, c) => s + c.takes.reduce((a, t) => a + (t.dur || 3), 0), 0); j.querySelector('[data-est]').textContent = R.capitulos.length + ' capítulos (cenas), ' + nt + ' takes, ~' + Math.round(dur / 60 * 10) / 10 + ' min.'; };
    j.addEventListener('change', est); est();
    ['pointerdown', 'wheel', 'keydown', 'dblclick'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    j.addEventListener('click', async (e) => { e.stopPropagation(); const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'x') { j.remove(); _jan = null; return; } const o = ler(); j.remove(); _jan = null; if (o.modo === 'despejo') await despejar({ dur: o.dur, balde: o.balde, gravar: o.gravar }); else await assistir(o, A); });
    if (window.JanelaArrastavel) JanelaArrastavel.ligar(j, j.querySelector('.obraCab'));   /* [311ª] arrastável pelo título */
  }
  async function assistir(opc, A0) {
    const v = V(), map = v && v._map, F = FC(); if (!map || !F) return false; opc = opc || {};
    const A = A0 || analisar(map), R = roteiro(map, A, opc);
    const ok = await F.tocar(R, { cam: opc.cam || 'fixa' }); if (ok && opc.gravar) gravar('construcao_' + (map.nome || 'mapa'));
    return ok;
  }
  function cssPainel() {
    if (document.getElementById('obraPainelCss')) return; const s = document.createElement('style'); s.id = 'obraPainelCss';
    s.textContent = '.obraPainel{position:absolute;right:16px;top:64px;z-index:70;width:min(480px,94%);max-height:80%;overflow:auto;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px system-ui,sans-serif;padding:10px 12px}'
      + '.obraPainel .obraCab{display:flex;align-items:center;gap:6px;margin-bottom:6px;cursor:move}.obraPainel .obraModo{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0;padding:5px 6px;border:1px solid rgba(127,127,127,.3);border-radius:8px}.obraPainel .obraModo label{margin:0;gap:4px}'
      + '.obraDespejo{position:absolute;left:50%;bottom:calc(7% + 6px);transform:translateX(-50%);z-index:62;background:rgba(15,23,42,.86);color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:6px 10px;min-width:380px;max-width:94%;font:13px system-ui,sans-serif}.obraDespejo .dsLeg{text-align:center;margin-bottom:4px}.obraDespejo .dsProg{height:4px;background:rgba(255,255,255,.18);border-radius:2px;overflow:hidden}.obraDespejo .dsProg i{display:block;height:100%;width:0;background:#f59e0b}.obraDespejo .dsBts{display:flex;gap:6px;justify-content:center;margin-top:5px}.obraDespejo button,.obraDespejo select{font:inherit;padding:2px 9px;border-radius:7px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;cursor:pointer}'
      + '.obraPainel button{font:inherit;padding:4px 9px;border-radius:6px;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.15);color:inherit;cursor:pointer}.obraPainel button.pri{background:#2563eb;border-color:#2563eb;color:#fff}'
      + '.obraPainel .obraLista{margin:6px 0 6px 18px;padding:0;max-height:180px;overflow:auto}.obraPainel .obraLista li{margin:3px 0}.obraPainel .obraLista span{font-size:11.5px;opacity:.75}.obraPainel .obraOrdem{font-size:11.5px;opacity:.8;margin:6px 0;line-height:1.4}'
      + '.obraPainel label{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:5px 0}.obraPainel .obraDet{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin:5px 0}.obraPainel .obraDet label{margin:0;gap:3px}.obraPainel .obraDet small{opacity:.65}'
      + '.obraPainel .obraEst{font-size:12px;opacity:.85;margin:6px 0}.obraPainel .obraBts{display:flex;gap:6px;justify-content:flex-end}';
    document.head.appendChild(s);
  }

  /* ═════════ botão 🏗️ no cabeçalho do 3D (aparece também na aba lateral "Ferramentas") ═════════ */
  function instalar() {
    const v = V(); if (!v || v._obraMapaBtn) return !!(v && v._obraMapaBtn); v._obraMapaBtn = true;
    if (Array.isArray(v._FERRAMENTAS_CABECALHO) && !v._FERRAMENTAS_CABECALHO.includes('v3d-filme-obra')) v._FERRAMENTAS_CABECALHO = v._FERRAMENTAS_CABECALHO.concat('v3d-filme-obra');
    const mount = v.mount;
    v.mount = async function () {
      const r = await mount.apply(this, arguments);
      try { const ref = document.getElementById('v3d-filme') || document.getElementById('v3d-outliner') || document.getElementById('v3d-hud'); if (ref && !document.getElementById('v3d-filme-obra')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-filme-obra'; b.title = 'Filme da construção deste mapa: identifica as construções, a ordem de obra (terreno, estrutura, paredes, portas e janelas, cobertura, instalações, acabamentos, mobília, exterior) e mostra tudo sendo construído em capítulos e takes, até a finalização. O mapa não é alterado.'; b.textContent = '🏗️'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
      return r;
    };
    const um = v.unmount; v.unmount = function () { try { if (_jan) { _jan.remove(); _jan = null; } pararGravacao(); } catch (e) { /* ignora */ } return um.apply(this, arguments); };
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-filme-obra'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  window.ConstrucaoMapa = { analisar, roteiro, assistir, abrirPainel, gravar, pararGravacao, faseDe, FASES, RITMOS, ordemPorApoio, /* [311ª] */ despejar, pararDespejo, ordemDespejo, passeioDe, DS };
})();
