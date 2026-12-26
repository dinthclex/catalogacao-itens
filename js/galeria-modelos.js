/* =====================================================================================================================
 * js/galeria-modelos.js — [220ª rodada, 09/10/2026] "ACESSAR MODELOS" EM GALERIA (window.GaleriaModelos).
 *
 * Pedido verbatim (220ª): "Deve haver um outro jeito de apresentar o catálogo de objetos e suas variações [...] Fica o modo atual como lista
 * e o outro modo como a exibição das fotos [...] o objeto renderizado em um cenário a parte."
 *
 * [223ª] REFEITO — pedido: "no modo de exibição 'Galeria', ao ir descendo para ir vendo as renderizações dos objetos, em algum momento acaba
 * travando o navegador. Investigue o motivo e corrija e implemente uma otimização para estas exibições serem instantâneas [...] Mesmo que
 * role muito para baixo com o scroll, a prioridade deve ficar com os que estão na parte visível da câmera."
 *   CAUSAS ENCONTRADAS (medidas no teste automatizado):
 *     1. VAZAMENTO DE GPU: Engine3D._disposeGroupContents só liberava a geometria do nó de topo de cada objeto; a dos filhos (todo objeto
 *        detalhado é um Group de peças) ficava na GPU a cada troca de cena. Depois dos 4 arranha-céus a galeria acumulava ~35 mil
 *        geometrias — corrigido em engine3d.js.
 *     2. ARRANHA-CÉUS: cada um gera milhares de peças pelo Mapping.addObject/addWall, e cada inserção percorria o mapa inteiro (nomes ".NNN"
 *        e recalcBounds) — O(n²), 8 a 31 s por cartão com o navegador parado. Agora o gerador roda em LOTE (Mapping.emLote).
 *     3. FILA: os cartões entravam na fila ao aparecer e nunca saíam — rolando rápido, a fila ficava com centenas de cartões que já tinham
 *        saído da tela, e os visíveis esperavam todos eles.
 *   SOLUÇÃO:
 *     • só renderiza o que está VISÍVEL agora (IntersectionObserver mantém o conjunto atual; a cada cartão escolhe o mais perto do centro da
 *       área visível); o que saiu da tela sai da fila;
 *     • as imagens ficam guardadas no navegador (IndexedDB próprio, 'catalogo-galeria') — da 2ª vez a galeria é instantânea; a chave inclui o
 *       chão do cenário, então trocar o chão do 3D gera imagens novas (e a legenda diz qual chão foi usado);
 *     • UM estúdio 3D fica vivo enquanto a galeria está aberta (antes: criado/descartado a cada pausa de 4 s);
 *     • objetos sabidamente pesados (arranha-céu, ou que já levaram > 1,5 s) ficam por último entre os visíveis;
 *     • entre um cartão e outro o navegador respira (requestIdleCallback/setTimeout), a rolagem não trava.
 * [223ª] "Tanto no modo lista quanto no modo Galeria deve haver um botão para cada objeto para apresentação. Ao clicar neste botão aparece o
 *   objeto 3D girando e informações sobre ele e suas variações. Deve ser possível ativar/desativar a leitura por voz." — ver Apresentacao.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const VER = 'g223';
  const CACHE = new Map();          /* chave completa → dataURL (memória desta página) */
  /* [364ª D] teto de memória das miniaturas: a cópia na memória da página não crescia sem limite (o IndexedDB continua guardando todas);
     passou de ~48 MB de texto, sai a mais antiga (Map guarda a ordem de inserção; quem é lido de novo volta para o fim) */
  { const s0 = CACHE.set.bind(CACHE), g0 = CACHE.get.bind(CACHE), d0 = CACHE.delete.bind(CACHE), c0 = CACHE.clear.bind(CACHE); let tot = 0; const TETO = 48 * 1048576 / 2;
    CACHE.set = (k, v) => { const a = g0(k); if (a != null) { tot -= String(a).length; d0(k); } s0(k, v); tot += String(v || '').length; for (const [k2, v2] of CACHE) { if (tot <= TETO || k2 === k) break; tot -= String(v2).length; d0(k2); } return CACHE; };
    CACHE.get = (k) => { const v = g0(k); if (v != null) { d0(k); s0(k, v); } return v; };
    CACHE.delete = (k) => { const a = g0(k); if (a != null) tot -= String(a).length; return d0(k); };
    CACHE.clear = () => { tot = 0; return c0(); };
    CACHE.bytes = () => tot * 2; }
  const META = new Map();           /* 'tipo|modelo' → ms da última renderização */
  const LS = 'modelos3d.modoExibicao';
  const ler = () => { try { return localStorage.getItem(LS) || 'lista'; } catch (e) { return 'lista'; } };
  const gravar = (v) => { try { localStorage.setItem(LS, v); } catch (e) { /* ignora */ } };
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s)) : String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  /* [253ª] BUSCA NOS DOIS MODOS + teclas protegidas — pedido: "no modo 'Galeria', na caixa de busca, o Backspace não funciona" e "No modo
   *  'Lista' deve haver a caixa de busca também". O texto buscado é o mesmo nos dois modos (trocar Lista ↔ Galeria mantém a busca).
   *  As teclas digitadas numa caixa de busca do catálogo (classe gm-busca-campo) param aqui, na fase de captura da janela: nenhum atalho
   *  global do app (Delete/Backspace apagando a seleção do mapa, letras de ferramenta, câmera do 3D…) chega a vê-las, e o navegador faz a
   *  edição normal do campo. Só Escape, Enter e combinações com Ctrl/Alt (Ctrl+S…) seguem adiante. Fora dos campos de texto os atalhos continuam iguais. */
  let ultimaBusca = '';
  const ehCampoBusca = (t) => !!(t && t.classList && t.classList.contains('gm-busca-campo'));
  ['keydown', 'keypress', 'keyup'].forEach((tipoEv) => window.addEventListener(tipoEv, (e) => { if (ehCampoBusca(e.target) && e.key !== 'Escape' && e.key !== 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopImmediatePropagation(); }, true));
  const SEM_RENDER = { porta: 1, janela: 1, parede: 1 };   /* gerados pela ferramenta própria do 2D (não são objetos soltos) */
  const PESADOS = { 'arranha-ceu': 1 };
  /* [224ª] "ainda há algum congelamento longo" — prédios inteiros levam vários segundos para MONTAR (milhares de peças) e travavam a tela
     quando a fila chegava neles. Esses ficam SOB DEMANDA: o cartão mostra "▶ Renderizar" e só monta quando a pessoa pede (ou abre o
     cartão / a apresentação). Depois de feita, a imagem fica guardada como as outras. Tipos que demoraram > 2,5 s também entram aqui. */
  const SOB_DEMANDA = { 'arranha-ceu': 1, 'predio-comercial': 1, 'predio-residencial': 1, hospital: 1, 'quartel-bombeiros': 1, 'delegacia-policia': 1, 'edificio-modular': 1 };
  const sobDemanda = (tipo, modelo) => !!SOB_DEMANDA[tipo] || (META.get(tipo + '|' + (modelo || '')) || 0) > 2500;
  const NOME_CHAO = { referencia: 'só referência', solido: 'sólido', grama: 'grama', terra: 'terra', rocha: 'rocha', areia: 'areia', tabuas: 'tábuas', xadrez: 'xadrez', quadriculado30: 'quadriculado de 30 cm' };

  /* ───────────── chão usado nas renderizações (entra na chave do cache e na legenda) ───────────── */
  function cfgChao() {
    const c = Object.assign({}, (window.MapConfig && MapConfig._cache) || {}, fundoCfg() || {});   /* [367ª] fundo escolhido no Mapa de renders */
    const mundo = c.chaoMundo3D || 'referencia', tipo = c.tipoChao3D || 'tabuas';
    if (fundoAtual() === 'referencia') return { chave: mundo + '/' + tipo + '/ref', texto: 'chão só de referência' };
    return { chave: mundo + '/' + tipo, texto: /^(grama|terra|rocha|areia)$/.test(mundo) ? 'chão de ' + NOME_CHAO[mundo] : 'chão de ' + (NOME_CHAO[tipo] || tipo) + (mundo === 'solido' ? ' (sólido)' : '') };
  }
  /* [361ª] "Quando atualizar algum modelo de objeto, já sobrescreva o cache da renderização desse objeto que teve o seu modelo atualizado [...] a
     renderização que aparecia na pesquisa [...] ainda estava com a versão antiga": a chave da miniatura era só tipo|modelo|chão|versão da galeria —
     um modelo refeito numa versão nova do app continuava com a imagem antiga guardada. Agora a chave leva a IMPRESSÃO DIGITAL do modelo: o texto da
     função que monta o modelo + as medidas/opções dele + o arquivo que registrou o tipo e o tamanho desse arquivo nesta versão (lista de arquivos do
     app) + MODELOS_REFEITOS (modelos refeitos por funções auxiliares, marcados à mão a cada rodada). Mudou → imagem nova; o resto fica no cache. */
  const MODELOS_REFEITOS = { geladeira: 'v1176', 'lab-eletro-357': 'v1176', 'maquina-lavar': 'v1177', 'casa-robo-telhado': 'v1174', fruteira: 'v1176', roupeiro: 'v1176', telefone: 'v1177', 'central-telefonica': 'v1177' };
  const hashTxt = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  let _tam = null; const tamanhoArq = (rel) => { if (!_tam) { _tam = new Map(); try { (window.LISTA_ARQUIVOS_APP.arquivos || []).forEach(([p, b]) => _tam.set(p, b)); } catch (e) { /* ignora */ } } return _tam.get(rel) || 0; };
  const _fp = new Map();
  function impressao(tipo, modelo) {
    const k = tipo + '|' + (modelo || ''); if (_fp.has(k)) return _fp.get(k);
    let s = '';
    try {
      const D = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo];
      if (D) { const m = D.modelos && (D.modelos[modelo] || D.modelos[D.padrao]) || {}; if (m.h <= 0.015 && !(m.y0 > 0)) s += 'chao378|';   /* [378ª] coisas finas no chão (folhas) saíam em pedaços: foto nova */ s += (m.build ? String(m.build) : '') + JSON.stringify(m, (kk, v) => (typeof v === 'function' ? undefined : v)) + '|' + (D._arq361 || '') + ':' + tamanhoArq(D._arq361 || ''); }
      else { const T = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(tipo); if (T && T.buildMesh3D) s += String(T.buildMesh3D); }
    } catch (e) { /* ignora */ }
    s += '|' + (MODELOS_REFEITOS[tipo] || '');
    const h = hashTxt(s); _fp.set(k, h); return h;
  }
  const chaveDe = (tipo, modelo) => tipo + '|' + (modelo || '') + '|' + cfgChao().chave + '|' + VER + '|' + impressao(tipo, modelo);
  /* ───────────── [376ª] luz de vela nas miniaturas ─────────────
     "alguns renders ficaram com a luz da vela [...] deve ser uma opção nas 'configurações 2D' [...] ativar, desativar e fazer com que apareça em algum
     período. Por padrão, [...] apenas nos dias 23, 24 e 25 de dezembro. Se o render for refeito, ficará com essa luz." — as fotos com e sem a luz são
     guardadas separadas ('|vela'): no período aparece a que tem a luz (se já foi feita), fora dele a normal; nada é refeito sozinho por causa da data. */
  /* [377ª] "o efeito de ter uma luz de vela que fica dentro do objeto é um indicativo de objeto novo. Deixe ativado, por padrão, este destaque de
     objeto novo. Quando o objeto for novo, deve ter algum indicativo no seu title, também."
     [378ª] "Deve ter opções por tempo [...] Deve haver outros tipos de destaque também. Opções para aparecer algum destaque no title, no texto
     informativo no item da Galeria e na renderização (a miniatura)." — o que conta como novo, a dica, o selo, a luz da cena e os enfeites por cima
     estão em js/galeria-destaque-378.js. Cada luz tem a sua gaveta de fotos (o fim da chave: '|vela', '|luz-luar'…). */
  const DN = () => window.DestaqueNovos378, luzDe = (tipo, modelo) => (DN() ? DN().luzDe(tipo, modelo) : ''), finalDe = (tipo, modelo) => { const l = luzDe(tipo, modelo); return l ? '|' + l : ''; };
  const cfgVela = () => (DN() ? DN().cfg() : {}), novoEm = (tipo, modelo) => { const e = DN() && DN().novo(tipo, modelo); return e ? e.rodada || 1 : 0; };
  const velaPara = (tipo, modelo) => !!luzDe(tipo, modelo), velaHoje = (d) => !!(DN() && DN().emTodos(d));
  const chaveGuardar = (tipo, modelo) => chaveDe(tipo, modelo) + finalDe(tipo, modelo);
  /** fotos antigas que saíram com a luz da vela por engano (até a v1297) passam para a gaveta "|vela": fora do período a miniatura é refeita sem ela.
      Uma vez só, com o navegador livre; vale para o fundo xadrez, que é cinza: chão alaranjado ali só pode ser a vela. */
  async function separarManchadas() {
    try { if (localStorage.getItem('velaSeparada376')) return; } catch (e) { return; }
    const db = await idb(); if (!db) return; const pedir = (r) => new Promise((ok) => { r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
    const ks = await pedir(db.transaction('thumbs').objectStore('thumbs').getAllKeys()) || [], cv = document.createElement('canvas'); cv.width = 36; cv.height = 24; const g = cv.getContext('2d', { willReadFrequently: true }); let n = 0;
    for (const k of ks) {
      if (!/\|tipo\/xadrez\|/.test(k) || /\|vela$/.test(k)) continue; await respirar();
      const v = await pedir(db.transaction('thumbs').objectStore('thumbs').get(k)); if (!v || !v.url) continue; const im = new Image(); im.src = v.url; try { await im.decode(); } catch (e) { continue; }
      g.drawImage(im, 0, 0, 36, 24); const d = g.getImageData(0, 14, 36, 10).data; let q = 0; for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 2] > 45 && d[i] > d[i + 1] + 12) q++;
      const bx = [0, 1, 2, 33, 34, 35], borda = bx.filter((x) => { const i = (x + 36 * 4) * 4; return d[i] - d[i + 2] > 18; }).length;
      if (q > 60 && borda >= 2) { const st = db.transaction('thumbs', 'readwrite').objectStore('thumbs'); st.put(v, k + '|vela'); st.delete(k); CACHE.delete(k); n++; }
    }
    try { localStorage.setItem('velaSeparada376', String(n)); } catch (e) { /* ignora */ } diag('vela-separada', { fotos: n });
  }
  setTimeout(() => { separarManchadas().catch(() => {}); }, 45000);
  /** acende na cena do estúdio a luz escolhida para este modelo (devolve a função que apaga) */
  function acenderVela(E, alvo, raio, dir, tipo, modelo) { const l = luzDe(tipo, modelo); return l ? DN().acender(E, alvo, raio, dir, l) : () => {}; }

  /* ───────────── cache persistente (IndexedDB próprio, fora do banco do app) ───────────── */
  let dbP = null;
  function idb() {
    if (dbP) return dbP;
    dbP = new Promise((res) => {
      try {
        const r = indexedDB.open('catalogo-galeria', 1);
        r.onupgradeneeded = () => { try { r.result.createObjectStore('thumbs'); } catch (e) { /* ignora */ } };
        r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return dbP;
  }
  async function lerVarios(chaves) {
    const db = await idb(); if (!db) return new Map();
    return new Promise((res) => {
      const out = new Map();
      try {
        const tx = db.transaction('thumbs', 'readonly'), st = tx.objectStore('thumbs');
        chaves.forEach((k) => { const q = st.get(k); q.onsuccess = () => { if (q.result && q.result.url) { out.set(k, q.result.url); if (q.result.ms) META.set(k.split('|').slice(0, 2).join('|'), q.result.ms); } }; });
        tx.oncomplete = () => res(out); tx.onerror = () => res(out); tx.onabort = () => res(out);
      } catch (e) { res(out); }
    });
  }
  async function guardar(k, url, ms) {
    const db = await idb(); if (!db) return;
    try { const tx = db.transaction('thumbs', 'readwrite'); tx.objectStore('thumbs').put({ url, ms, t: Date.now() }, k); } catch (e) { /* cota cheia etc.: segue só em memória */ }
  }
  async function limparCache() {
    CACHE.clear(); META.clear();
    const db = await idb(); if (!db) return;
    try { db.transaction('thumbs', 'readwrite').objectStore('thumbs').clear(); } catch (e) { /* ignora */ }
  }

  /* ───────────── estúdio e fila ───────────── */
  let estudio = null, estudioP = null, ocupado = false, obs = null, sessao = 0, contRaiz = null;
  const visiveis = new Set();
  async function garantirEstudio() {
    if (estudio && estudio._fundo367 !== fundoAtual()) { try { estudio.dispose(); } catch (e) { /* ignora */ } estudio = null; }   /* [367ª] trocou o fundo das renderizações: estúdio novo */
    if (estudio) return estudio;
    if (!estudioP) {
      if (!window.ObjDocs || !ObjDocs._criarEstudio) throw new Error('estúdio 3D indisponível');
      estudioP = ObjDocs._criarEstudio(360, 240, { chaoDoMapa: true, galeria: true }).then((e) => { e._fundo367 = fundoAtual(); estudio = e; estudioP = null; return e; }, (err) => { estudioP = null; throw err; });
    }
    return estudioP;
  }
  function liberarEstudio() { if (estudio && !ocupado) { try { estudio.dispose(); } catch (e) { /* ignora */ } estudio = null; } }
  /* [364ª C] "Se precisar, adicione mais informações no arquivo de passos" — com o ⏺ gravador ligado, a galeria registra cada busca (texto,
     cartões que sobraram, tempo), cada leitura do cache e cada renderização (tipo, modelo, ms): assim uma travada aponta o objeto culpado. */
  const diag = (t, d) => { try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('galeria-' + t, d); } catch (e) { /* ignora */ } };
  const respirar = () => new Promise((r) => { if (window.requestIdleCallback) requestIdleCallback(() => r(), { timeout: 60 }); else setTimeout(r, 0); });
  function pintar(el, url, fim) {
    el.dataset.feito = '1'; if (fim == null) { const [t, m] = el.dataset.chave.split('|'); fim = finalDe(t, m); } el.__luz378 = fim;
    const box = el.querySelector('.gm-img');
    if (box) box.innerHTML = url ? '<img alt="" draggable="false" src="' + url + '" decoding="async" style="width:100%;height:100%;object-fit:cover;display:block">' : '<span style="font-size:11px;color:var(--text-dim)">sem imagem 3D</span>';
  }
  function marcarSobDemanda(el) {
    const b = el.querySelector('.gm-img'); if (!b || b.querySelector('.gm-render')) return;
    b.innerHTML = '<span style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:0 8px"><span>objeto grande: renderiza só quando pedir (leva alguns segundos)</span><button type="button" class="gm-render" style="width:auto;padding:3px 10px;border-radius:7px;border:1px solid rgba(255,255,255,.4);background:rgba(10,14,22,.6);color:#fff;cursor:pointer;font-size:12px">▶ Renderizar</button></span>';
  }
  /* ═════ [365ª, lote 10] RENDERIZAÇÃO DE TODO O CATÁLOGO, EM LOTE, COM PRIORIDADE PARA A VISTA ═════
   * Pedido (verbatim, trecho): "Deve ser possível fazer com que todos os tipos de objetos do catálogo que aparecem nessa tela sejam renderizados
   * e fiquem com o seu render feito. Em toda a lista, ao rolar a página (para cima ou para baixo), o que está na vista da câmera naquele momento
   * deve ter prioridade. O que estiver ao entorno vai sendo renderizado nos dois sentidos simultaneamente. Enquanto se está nessa tela, as
   * renderizações devem continuar até a totalidade. [...] Deve haver algum jeito de fazer isso em lote [...]"
   * COMO (ver a nota de pesquisa 241): como as miniaturas de editores (Unity AssetPreview, Blender, Godot EditorResourcePreview) — UM
   * renderizador e UMA cena montada por LOTE: até 4 objetos (uma linha da galeria) entram juntos no estúdio, na mesma posição; a cena é montada
   * uma vez e os shaders são compilados uma vez (compileAsync) e, para cada objeto, só ele fica visível, a câmera enquadra e o quadro vira JPEG.
   * O custo fixo por objeto (montar a cena, compilar, esperar o navegador) passa a ser dividido pelo lote. Se um objeto não puder ser separado
   * (peças das ferramentas Porta/Janela, objetos pesados, partes fora do grupo do objeto) ele cai no caminho de sempre, um por vez.
   * ORDEM: primeiro os cartões na vista (do centro para as bordas); depois as linhas em volta, alternando a de baixo e a de cima (os dois
   * sentidos ao mesmo tempo); depois os que a busca escondeu; os "sob demanda" (prédios inteiros) por último, só com a tela parada 2,5 s. */
  const LOTE = 4;
  let rendendo = new Set(), pendentes = [], ultimaMexida = 0, baseFilhos = null;
  ['scroll', 'wheel', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { ultimaMexida = performance.now(); }, { capture: true, passive: true }));
  const ehPendente = (el) => el.isConnected && !el.dataset.feito;
  /** colunas e linhas da grade agora (para a prioridade e para o Mapa de renders) */
  function layoutGrade() {
    const g = contRaiz && contRaiz.querySelector('#gm-grade'); if (!g) return null;
    const cards = Array.from(g.children).filter((c) => c.classList.contains('gm-card') && c.style.display !== 'none');
    const cols = Math.max(1, +g.dataset.cols || 4), gr = g.getBoundingClientRect(), c0 = cards[0] ? cards[0].getBoundingClientRect() : null;
    const rowH = c0 && cards[cols] ? (cards[cols].getBoundingClientRect().top - c0.top) || c0.height + 10 : (c0 ? c0.height + 10 : 260);
    let clipTop = 0, clipBot = window.innerHeight || 800; for (let a = g.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/(auto|scroll)/.test(cs.overflowY) && a.scrollHeight > a.clientHeight + 2) { const r = a.getBoundingClientRect(); clipTop = Math.max(clipTop, r.top); clipBot = Math.min(clipBot, r.bottom); break; } }
    /* as linhas têm alturas diferentes (textos de 1 a 3 linhas): a linha na vista sai de uma busca binária pelos topos, não de uma conta */
    const rows = Math.ceil(cards.length / cols), rect = (r) => cards[Math.min(cards.length - 1, r * cols)].getBoundingClientRect();
    const linhaEm = (y) => { let lo = 0, hi = rows - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (rect(md).top <= y) lo = md; else hi = md - 1; } return lo; };
    let r0 = 0, r1 = 0, f0 = 0, f1 = 0; if (rows) { r0 = linhaEm(clipTop); r1 = Math.max(r0, linhaEm(clipBot)); const a = rect(r0), b = rect(r1); f0 = r0 + cl01((clipTop - a.top) / Math.max(1, a.height + 10)); f1 = r1 + cl01((clipBot - b.top) / Math.max(1, b.height + 10)); }
    return { g, cards, cols, rows, gr, rowH, clipTop, clipBot, r0, r1, f0, f1 };
  }
  /** próximo lote: os da vista (do centro para fora), depois as linhas em volta alternando baixo/cima, depois os escondidos pela busca */
  function proximoLote(n) {
    const L = layoutGrade(); if (!L) return [];
    const pos = new Map(); L.cards.forEach((c, i) => pos.set(c, i));
    const rc = (L.r0 + L.r1) / 2, quietos = performance.now() - ultimaMexida > 2500; const cand = [];
    pendentes = pendentes.filter(ehPendente);
    pendentes.forEach((el) => {
      if (rendendo.has(el)) return; const [t0, m0] = el.dataset.chave.split('|'), sd = !el.dataset.pedido && sobDemanda(t0, m0);
      if (sd) { if (!el.querySelector('.gm-render')) marcarSobDemanda(el); if (!quietos) return; }
      const i = pos.get(el); let nota;
      if (el.dataset.pedido) nota = -1;
      else if (i == null) nota = 5e5 + cand.length;   /* escondido pela busca: depois de todos os da grade */
      else { const row = Math.floor(i / L.cols), col = i % L.cols; nota = row >= L.r0 && row <= L.r1 ? Math.abs(row - rc) * 10 + col * 0.01 : 1000 + (row > L.r1 ? (row - L.r1) * 2 : (L.r0 - row) * 2 + 1) * 10 + col * 0.01; }
      if (sd) nota += 1e6; const base = t0 + '|' + (m0 || ''); if (PESADOS[t0] || (META.get(base) || 0) > 1500) nota += 2e5;
      cand.push([nota, el]);
    });
    cand.sort((a, b) => a[0] - b[0]); return cand.slice(0, n).map((c) => c[1]);
  }
  /** vários objetos numa cena só; devolve as URLs na ordem (ou null se este lote não puder ser separado) */
  async function fotoLote(est, itens) {
    const E = est.engine, T = E.THREE, VS = ObjDocs.VISTAS || [], vista = VS.find((v) => v.id === 'tres_quartos') || VS[0]; if (!vista || vista.pessoa || !ObjDocs._cenaDe) return null;
    const vazio = () => ({ id: 'objdocs-estudio', nome: 'Estúdio', bounds: { minX: -4, minY: -4, maxX: 4, maxY: 4 }, objects: [], walls: [], portas: [], janelas: [], alturaPiso: 2.8, layers: [] });
    if (window.Preparo376) await Promise.race([Promise.all(itens.map((it) => { const p = Preparo376[it.tipo]; return p ? Promise.resolve(p(it.modelo)).catch(() => {}) : null; })), new Promise((r) => setTimeout(r, 8000))]);   /* [376ª] gravuras e textos carregados de arquivo */
    window.__avisosMudos = (window.__avisosMudos || 0) + 1;
    try {
      if (baseFilhos == null) { E.setScene(vazio()); baseFilhos = E._group ? E._group.children.length : 0; }
      const mapa = vazio(), ids = new Set();
      const objs = itens.map((it) => { const c = ObjDocs._cenaDe(it.tipo, it.modelo || undefined, false); const o = c.obj; o._naoEmpilhar = true; o._vitrine377 = true;   /* [377ª] foto: grupo de insetos aparece juntinho */
        if (ids.has(o.id)) o.id = o.id + '_' + Math.random().toString(36).slice(2, 6); ids.add(o.id); mapa.objects.push(o); return o; });
      E.setScene(mapa); if (!E._group) return null; E.scene.updateMatrixWorld(true);
      const grupos = objs.map((o) => { const s = new Set(); E._group.traverse((nd) => { const pk = nd.userData && nd.userData.pick; if (pk && pk.type === 'object' && (pk.ref === o || pk.id === o.id)) { let a = nd; while (a.parent && a.parent !== E._group) a = a.parent; if (a.parent === E._group) s.add(a); } }); return [...s]; });
      const meus = new Set(grupos.flat()), sobra = E._group.children.filter((c) => !meus.has(c)).length;
      if (grupos.some((g) => !g.length) || sobra > baseFilhos) return null;   /* alguma peça fora do grupo do objeto: um por vez */
      if (E.scene.fog) { E.scene.fog.near = 1e6; E.scene.fog.far = 1e7; }
      const cam = E.camera3, fov = 32, dir = new T.Vector3(vista.dir[0], vista.dir[1], vista.dir[2]).normalize(), urls = [];
      /* [367ª] "a miniatura do Lava-jato ficou mais distante e fora do centro": partículas (Points), linhas e sprites entravam no enquadramento;
         agora só as malhas visíveis contam (igual ao ObjDocs.caixaDoObjeto) */
      const caixaMalhas = (g, box) => { const bm = new T.Box3(); g.traverseVisible((m) => { if (!m.isMesh || m.isPoints || m.isLine || m.isSprite || !m.geometry) return; if (m.isInstancedMesh) { bm.setFromObject(m); if (!bm.isEmpty()) box.union(bm); return; } if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (!m.geometry.boundingBox || m.geometry.boundingBox.isEmpty()) return; bm.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); box.union(bm); }); };
      const enquadrar = (i) => { const box = new T.Box3(), tmp = new T.Box3(); grupos[i].forEach((g) => { tmp.makeEmpty(); caixaMalhas(g, tmp); if (tmp.isEmpty()) tmp.setFromObject(g); if (!tmp.isEmpty()) box.union(tmp); });
        if (box.isEmpty()) { const o = objs[i], W = o.largura || 0.5, D = o.profundidade || W, H = (o.altura || 0.5) + (o.elevacao || 0); box.min.set(-W / 2, 0, -D / 2); box.max.set(W / 2, H, D / 2); }
        const centro = box.getCenter(new T.Vector3()), raio = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2);
        cam.fov = fov; cam.aspect = est.w / est.h; cam.near = Math.max(0.01, raio * 0.02); cam.far = Math.max(200, raio * 60); cam.updateProjectionMatrix();
        cam.position.copy(centro).addScaledVector(dir, raio / Math.sin((fov * Math.PI / 180) / 2) * 1.08); if (cam.position.y < 0.05) cam.position.y = 0.05; cam.lookAt(centro); return { raio, alvo: { x: centro.x, y0: box.min.y, z: centro.z } }; };
      await new Promise((r) => setTimeout(r, 0));
      enquadrar(0); try { if (E.renderer && E.renderer.compileAsync) await Promise.race([E.renderer.compileAsync(E.scene, cam), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* desenha assim mesmo */ }
      if (!E.renderer) return null;
      try {
        for (let i = 0; i < objs.length; i++) { grupos.forEach((g, j) => g.forEach((x) => { x.visible = j === i; })); const q376 = enquadrar(i), apagar376 = acenderVela(E, q376.alvo, q376.raio, dir, itens[i].tipo, itens[i].modelo); if (E._pool) E._pool.t = 0; try { E._presentFrame(); } finally { apagar376(); } let u = null; try { u = est.canvas.toDataURL('image/jpeg', 0.88); } catch (e) { u = null; } urls.push(u); }
      } finally { grupos.forEach((g) => g.forEach((x) => { x.visible = true; })); }
      return urls;
    } finally { window.__avisosMudos = Math.max(0, (window.__avisosMudos || 1) - 1); }
  }
  const STATS = { lotes: 0, objsEmLote: 0, avulsos: 0, msLote: 0, msAvulso: 0 };
  async function renderUm(el) {
    const [tipo, modelo] = el.dataset.chave.split('|'), k = chaveGuardar(tipo, modelo); let url = CACHE.get(k) || null;
    if (!url) { const t0 = performance.now(); try { const est = await garantirEstudio(), pc = pecaDe(tipo, modelo); url = await ObjDocs._foto(est, tipo, pc ? { peca: pc, vista: 'tres_quartos', acender: (E, a, r, d) => acenderVela(E, a, r, d, tipo, modelo) } : { modelo: modelo || undefined, vista: 'tres_quartos', acender: (E, a, r, d) => acenderVela(E, a, r, d, tipo, modelo) }); } catch (e) { console.warn('[Galeria] render', k, e); url = null; }
      const ms = Math.round(performance.now() - t0); STATS.avulsos++; STATS.msAvulso += ms; META.set(tipo + '|' + (modelo || ''), ms); diag('render', { tipo, modelo: modelo || '', duracaoMs: ms, ok: !!url }); if (url) { CACHE.set(k, url); guardar(k, url, ms); } }
    return url;
  }
  /* [378ª] a foto de um modelo com a luz de agora, para a prévia das opções: usa a guardada ou faz uma, com a fila da Galeria esperando */
  let filaPrevia = Promise.resolve(), previa378 = false, tPrevia = 0;
  function fotoDe(tipo, modelo) {
    const tarefa = async () => {
      if (SEM_RENDER[tipo] && !pecaDe(tipo, modelo)) return null; const k = chaveGuardar(tipo, modelo), g = CACHE.get(k) || (await lerVarios([k])).get(k); if (g) { CACHE.set(k, g); return g; }
      previa378 = true; clearTimeout(tPrevia); try { while (rendendo.size) await new Promise((r) => setTimeout(r, 150)); return await renderUm({ dataset: { chave: tipo + '|' + (modelo || '') } }); }
      finally { previa378 = false; tPrevia = setTimeout(() => { if (!contRaiz || !contRaiz.isConnected) liberarEstudio(); }, 12000); }
    };
    return (filaPrevia = filaPrevia.then(tarefa, tarefa));
  }
  const gradeGuardada = () => { const g = contRaiz && contRaiz.querySelector('#gm-grade'); return !!(g && !g.querySelector('.gm-card') && pendentes.length); };
  async function processar() {
    if (ocupado) return; ocupado = true;
    const minha = sessao;
    try {
      while (minha === sessao && contRaiz && contRaiz.isConnected) {
        if (!contRaiz.offsetParent && contRaiz.getClientRects().length === 0) { await new Promise((r) => setTimeout(r, 800)); continue; }   /* galeria escondida: espera */
        if (pausaApres367()) { atualizarProgresso(); await new Promise((r) => setTimeout(r, 600)); continue; }   /* [367ª lote 9] Apresentação/Interagir abertos: as renderizações esperam */
        /* [377ª] depois da Apresentação os renders paravam ("0 / 0 renders · completo"): os cartões guardados por js/fluidez-369.js ainda não tinham
           voltado à página e a fila inteira era descartada como se eles não existissem mais */
        if (gradeGuardada()) { await new Promise((r) => setTimeout(r, 300)); continue; }
        const lote = proximoLote(LOTE); if (!lote.length) { if (pendentes.some(ehPendente)) { await new Promise((r) => setTimeout(r, 700)); continue; } break; }
        const daCache = lote.filter((el) => { const [t, m] = el.dataset.chave.split('|'), u = CACHE.get(chaveGuardar(t, m)); if (u) { pintar(el, u); return true; } return false; });
        const resto = lote.filter((el) => !daCache.includes(el)); if (!resto.length) continue;
        resto.forEach((el) => { rendendo.add(el); el.classList.add('gm-rendendo'); }); atualizarProgresso();
        const separaveis = resto.filter((el) => { const [t, m] = el.dataset.chave.split('|'); return !pecaDe(t, m) && !PESADOS[t] && !sobDemanda(t, m) && (META.get(t + '|' + (m || '')) || 0) <= 1500; });
        let urls = null;
        if (separaveis.length >= 2) { const t0 = performance.now(); try { const est = await garantirEstudio(); urls = await fotoLote(est, separaveis.map((el) => { const [t, m] = el.dataset.chave.split('|'); return { tipo: t, modelo: m || null }; })); } catch (e) { console.warn('[Galeria] lote', e); urls = null; }
          const ms = Math.round(performance.now() - t0); if (urls) { STATS.lotes++; STATS.objsEmLote += separaveis.length; STATS.msLote += ms; diag('lote', { n: separaveis.length, duracaoMs: ms });
            separaveis.forEach((el, i) => { const [t, m] = el.dataset.chave.split('|'), k = chaveGuardar(t, m), u = urls[i]; META.set(t + '|' + (m || ''), Math.round(ms / separaveis.length)); if (u) { CACHE.set(k, u); guardar(k, u, Math.round(ms / separaveis.length)); } if (minha === sessao || el.isConnected) pintar(el, u); }); } }
        for (const el of resto) { if (el.dataset.feito) continue; const u = await renderUm(el); if (el.isConnected) pintar(el, u); await respirar(); }
        resto.forEach((el) => { rendendo.delete(el); el.classList.remove('gm-rendendo'); }); atualizarProgresso();
        await respirar();
      }
    } finally { ocupado = false; rendendo.forEach((el) => el.classList.remove('gm-rendendo')); rendendo.clear(); atualizarProgresso(); if (minha !== sessao && contRaiz && contRaiz.isConnected) setTimeout(processar, 0); }
  }
  /** nota "renders feitos / total (%)" — conta todos os cartões com render (os da ferramenta do 2D sem 3D não entram) */
  function contagem() {
    const cs = contRaiz ? Array.from(contRaiz.querySelectorAll('.gm-card')) : []; let tot = 0, feitos = 0;
    /* [376ª] "aparece '2846 modelos' [...] '2.843 / 2.843 renders'. Verifique o porquê do número diferente": os 3 cartões "Modelo padrão" de Porta,
       Janela e Parede são desenhados pela ferramenta do 2D (não há objeto solto para fotografar) e ficavam fora só desta conta. Entram como prontos. */
    cs.forEach((c) => { tot++; if (c.dataset.feito) feitos++; });
    return { tot, feitos, rendendo: rendendo.size };
  }
  let tProg = 0;
  /* [367ª lote 9] "Verifique se as renderizações podem estar causando esse gargalo na 'Apresentação' e no 'Interagir', podendo ser pausadas" —
     MEDIDO: com a galeria aberta, as renderizações em lote continuavam atrás da Apresentação (76 → 88 renders em 5 s) e do Interagir (96 → 104):
     cada lote monta e desenha vários objetos de uma vez (tarefas longas no meio dos quadros) e cada cartão pintado suja o layout da grade de
     2.500+ cartões, que os relógios dos outros módulos remedem. Agora a fila espera enquanto a Apresentação ou o Interagir estão abertos
     (opção no Mapa de renders: "pausar na Apresentação", ligada por padrão); o lote que já estava em andamento termina. */
  /* [370ª] "no botão 'Mapa de renders', a sua janela deve ter um botão para pausar/continuar os renders" — pausa manual (guardada) e pausa
     automática enquanto se mexe no Mapa de renders (arrastar a barra de rolagem, rolar, clicar): a fila espera para o navegador ficar livre */
  const pausaManual370 = () => { try { return localStorage.getItem('galeriaPausa370') === '1'; } catch (e) { return false; } };
  const mexendoMapa370 = () => !!(MR.J && MR.J.isConnected && (MR.mexendo || performance.now() - (MR.tMex || 0) < 600));
  function pausaApres367() {
    if (previa378 || pausaManual370() || mexendoMapa370()) return true;
    try { if (localStorage.getItem('galeriaPausarApres367') === '0') return false; } catch (e) { /* ignora */ }
    const A = window.ApresentacaoModelos; if (A && A._el && A._el.isConnected) return true;
    const I = window.InteragirObjeto; if (I && I.ativo && I.ativo()) return true;
    /* [369ª lote 1] também atrás das Configurações (ou de qualquer tela cheia): no arquivo de passos de 18/12 as renderizações em lote
       continuavam atrás das Configurações (~1,3 s de trabalho a cada ~2 s) e a tela travava. */
    return !!(window.Cobertura369 && Cobertura369.ligado() && contRaiz && Cobertura369.coberto(contRaiz.querySelector('#gm-grade') || contRaiz));
  }
  function atualizarProgresso() {
    const n = contRaiz && contRaiz.querySelector('#gm-progresso'); if (!n || gradeGuardada()) return; const now = performance.now(); if (now - tProg < 120 && rendendo.size) return; tProg = now;
    const c = contagem(), pc = c.tot ? (100 * c.feitos / c.tot) : 100;
    /* [366ª] "O campo de pesquisa fica aumentando e diminuindo de tamanho" — o contador ganhava/perdia " · renderizando 4" a cada lote e o
       campo de busca (flex:1, na mesma linha) encolhia/esticava junto. Agora o contador tem largura fixa (algarismos de mesma largura) e o
       campo não se mexe mais. */
    const txt370 = '🖼 ' + c.feitos.toLocaleString('pt-BR') + ' / ' + c.tot.toLocaleString('pt-BR') + ' renders (' + pc.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' %)' + (c.rendendo ? ' · renderizando ' + c.rendendo : c.feitos >= c.tot ? ' · ✅ completo' : pausaManual370() ? ' · ⏸ pausado (Mapa de renders)' : pausaApres367() ? ' · ⏸ pausado' : '');
    if (n.textContent !== txt370) n.textContent = txt370;   /* [370ª] só escreve quando muda */
    const tit370 = 'Inclui os cartões Modelo padrão de Porta, Janela e Parede, que são desenhados pela ferramenta do 2D. Renders feitos e guardados neste navegador, de todo o catálogo desta tela. Em lote: ' + STATS.objsEmLote + ' objetos em ' + STATS.lotes + ' lotes' + (STATS.objsEmLote ? ' (' + Math.round(STATS.msLote / STATS.objsEmLote) + ' ms por objeto)' : '') + '; avulsos: ' + STATS.avulsos + (STATS.avulsos ? ' (' + Math.round(STATS.msAvulso / STATS.avulsos) + ' ms por objeto)' : '') + '.'; if (n.title !== tit370) n.title = tit370;
  }
  async function observar(cont) {
    contRaiz = cont;
    if (obs) { obs.disconnect(); obs = null; }
    visiveis.clear();
    /* [364ª C] travamento ao buscar: antes TODOS os cartões sem imagem (milhares) eram lidos do cache do navegador e observados a cada letra
       digitada; agora só os que a busca deixou à vista. [365ª] os escondidos também entram (no fim da fila) — a meta é o catálogo inteiro. */
    const t0o = performance.now();
    const todos = Array.from(cont.querySelectorAll('.gm-card')).filter((el) => !el.dataset.feito);
    const faltam = [];
    const novos377 = cfgVela().modo === 'novos', fim = (el) => { const [t, m] = el.dataset.chave.split('|'); return finalDe(t, m); }, aceso = (el) => !!fim(el);
    /* objeto novo que só tem a foto sem a luz: ela aparece já e o cartão continua na fila para ganhar a luz */
    const mostrar = (el, u, comLuz) => { pintar(el, u, comLuz ? fim(el) : ''); if (novos377 && !comLuz && aceso(el)) delete el.dataset.feito; };
    todos.forEach((el) => { const [t, m] = el.dataset.chave.split('|'), k = chaveDe(t, m), a = fim(el), uv = a && CACHE.get(k + a), u = uv || CACHE.get(k); if (u) mostrar(el, u, !!uv); if (!u || (a && !uv && novos377)) faltam.push(el); });
    const minha = sessao;
    if (faltam.length) {
      const ks376 = faltam.map((el) => { const [t, m] = el.dataset.chave.split('|'); return chaveDe(t, m); }), lidos = await lerVarios(ks376.concat(ks376.map((k, i) => (aceso(faltam[i]) ? k + fim(faltam[i]) : '')).filter(Boolean)));
      if (minha !== sessao) return;
      faltam.forEach((el) => { const [t, m] = el.dataset.chave.split('|'), k0 = chaveDe(t, m), f = fim(el), k = f && lidos.get(k0 + f) ? k0 + f : k0, u = lidos.get(k); if (u) { CACHE.set(k, u); mostrar(el, u, k !== k0); } });
    }
    pendentes = todos.filter((el) => !el.dataset.feito);
    diag('observar', { cartoes: todos.length, doCache: todos.length - pendentes.length, duracaoMs: Math.round(performance.now() - t0o) });
    atualizarProgresso(); processar();
  }
  /** colunas responsivas: 4 com a janela inteira; menos quando o contêiner fica estreito (≈ 230 px por coluna) */
  function colunas(g) {
    /* [370ª] a altura guardada dos cartões ainda não desenhados (content-visibility) passa a ser a altura real de um cartão desenhado — antes
       era 170 px fixos e o cartão real tem ~250 px: ao arrastar a barra de rolagem, cada salto desenhava cartões novos que "cresciam", a página
       inteira mudava de altura no meio do arraste (a barra pulava) e a grade era recalculada de novo */
    const altura370 = () => { const c = g.querySelector('.gm-card'); if (!c) return; const h = Math.round(c.getBoundingClientRect().height); if (h > 40 && g.__h370 !== h) { g.__h370 = h; g.style.setProperty('--gm-h370', h + 'px'); } };
    const ap = () => { const w = g.clientWidth || 0; if (!w) return; const n = Math.max(1, Math.min(4, Math.floor((w + 10) / 230))); if (+g.dataset.cols !== n) { g.dataset.cols = n; g.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))'; } if (g.__w370 !== w) { g.__w370 = w; requestAnimationFrame(altura370); } };
    ap(); if (window.ResizeObserver) new ResizeObserver(ap).observe(g); else window.addEventListener('resize', ap);
  }
  /* ═════ 🗺 Mapa de renders ═════
   * [367ª] "na janela que aparece, ela fica a todo momento reconstruindo a janela, deve apenas atualizar o estado dos quadradinhos. Por conta de
   * ficar reconstruindo a janela, não é possível rolar a janela, pois fica voltando para o início. Além do controle de tamanho (pequeno, médio e
   * grande), deve ser possível dar zoom in e zoom out [...] (podendo ver toda a extensão vertical da lista de quadrados representativos). Deve ser
   * possível selecionar o fundo de renderização, por padrão deve ficar o xadrez."
   * CAUSA da rolagem voltando: o mapa redesenhava TODOS os quadrados a cada 200 ms e "seguia a câmera" à força (só a roda do mouse pausava o
   * seguir; arrastar a barra de rolagem ou tocar não) → a rolagem voltava para a câmera. AGORA: cada quadrado guarda o seu estado e só os que
   * MUDARAM são repintados (os "renderizando" piscam sozinhos); a câmera é um retângulo por cima (um div, não repinta nada); seguir a câmera é
   * uma opção (desligada por padrão); ➖ ➕ dão zoom (10 % a 400 %) e ⤢ mostra a lista inteira na altura da janela; "Fundo das renderizações"
   * escolhe o chão das miniaturas (xadrez por padrão; ou o do Ver em 3D, grama, tábuas, quadriculado de 30 cm, só referência). */
  const MR = { J: null };
  var FUNDOS = { xadrez: ['xadrez', { chaoMundo3D: 'tipo', tipoChao3D: 'xadrez', chaoSolido3D: true }], mapa: ['o do Ver em 3D', null], grama: ['grama', { chaoMundo3D: 'grama', chaoSolido3D: true }], tabuas: ['tábuas', { chaoMundo3D: 'tipo', tipoChao3D: 'tabuas', chaoSolido3D: true }], quadriculado30: ['quadriculado de 30 cm', { chaoMundo3D: 'tipo', tipoChao3D: 'quadriculado30', chaoSolido3D: true }], referencia: ['só referência', { chaoMundo3D: 'tipo', tipoChao3D: 'quadriculado30', chaoSolido3D: false }] };
  function fundoAtual() { try { const v = localStorage.getItem('galeriaFundo367'); return FUNDOS && FUNDOS[v] ? v : 'xadrez'; } catch (e) { return 'xadrez'; } }
  /** configuração de chão das renderizações da galeria (null = a do Ver em 3D) — usada pelo estúdio (ObjDocs._criarEstudio, opc.galeria) */
  function fundoCfg() { const f = FUNDOS && FUNDOS[fundoAtual()]; return f && f[1] ? Object.assign({}, f[1]) : null; }
  function trocarFundo(v) {
    if (!FUNDOS[v] || v === fundoAtual()) return; try { localStorage.setItem('galeriaFundo367', v); } catch (e) { /* ignora */ }
    sessao++; liberarEstudio(); setTimeout(liberarEstudio, 400);
    const g = contRaiz; if (!g) return;
    g.querySelectorAll('.gm-card').forEach((c) => { const [t, m] = c.dataset.chave.split('|'); if (SEM_RENDER[t] && !pecaDe(t, m)) return; delete c.dataset.feito; const b = c.querySelector('.gm-img'); if (b) b.innerHTML = '<span>renderizando…</span>'; });
    const rot = g.querySelector('[data-cenario367]'); if (rot) rot.textContent = 'cenário: ' + cfgChao().texto;
    observar(g);
  }
  function abrirMapaRenders() {
    if (MR.J && MR.J.isConnected) { MR.J.remove(); MR.J = null; return; }
    const J = MR.J = document.createElement('div'); J.className = 'gm-mapa365';
    J.style.cssText = 'position:fixed;right:18px;top:90px;z-index:10040;width:320px;max-height:min(680px,84vh);display:flex;flex-direction:column;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:12px system-ui,sans-serif';
    const bt = 'width:auto;margin:0;padding:1px 7px;border-radius:6px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.12);color:inherit;cursor:pointer;font-size:12px';
    J.innerHTML = '<div data-cab style="display:flex;gap:6px;align-items:center;padding:6px 8px;cursor:move;border-bottom:1px solid rgba(127,127,127,.3)"><b>🗺 Mapa de renders</b><span style="flex:1"></span><button data-pausa370 title="Pausar / continuar as renderizações da galeria (fica guardado: a galeria reabre pausada até continuar)" style="' + bt + '"></button><button data-x style="' + bt + '">✕</button></div>'
      + '<div data-info style="padding:4px 8px;font-size:11.5px;opacity:.9;min-height:2.6em"></div>'
      + '<div style="padding:0 8px 4px;font-size:11px;display:flex;gap:4px;align-items:center;flex-wrap:wrap">Tamanho <select data-tam style="width:auto;margin:0;padding:1px 4px;font-size:11px"><option value="8">pequeno</option><option value="16" selected>médio</option><option value="30">grande</option></select>'
      + '<button data-z="-" title="Zoom out (ver mais quadrados)" style="' + bt + '">➖</button><span data-zt style="min-width:4ch;text-align:center;font-variant-numeric:tabular-nums">100%</span><button data-z="+" title="Zoom in (quadrados maiores)" style="' + bt + '">➕</button><button data-z="tudo" title="Ver a lista inteira na altura da janela" style="' + bt + '">⤢</button>'
      + '<label title="A rolagem acompanha a parte da galeria que está na tela" style="display:flex;gap:3px;align-items:center;margin-left:auto"><input type="checkbox" data-seguir style="margin:0"> seguir</label><label title="Enquanto a Apresentação ou o Interagir estão abertos, a fila de renderizações espera (o 3D da Apresentação fica sem concorrência)" style="display:flex;gap:3px;align-items:center"><input type="checkbox" data-pausa367 style="margin:0"> pausar na Apresentação</label></div>'
      + '<div style="padding:0 8px 4px;font-size:11px;display:flex;gap:4px;align-items:center">Fundo das renderizações <select data-fundo style="width:auto;margin:0;padding:1px 4px;font-size:11px">' + Object.keys(FUNDOS).map((k) => '<option value="' + k + '"' + (k === fundoAtual() ? ' selected' : '') + '>' + FUNDOS[k][0] + '</option>').join('') + '</select></div>'
      + '<div data-leg style="display:flex;gap:10px;flex-wrap:wrap;padding:0 8px 6px;font-size:11px;opacity:.85"><span><i style="display:inline-block;width:10px;height:10px;background:#22c55e;border-radius:2px"></i> feito</span><span><i style="display:inline-block;width:10px;height:10px;background:#f59e0b;border-radius:2px"></i> renderizando</span><span><i style="display:inline-block;width:10px;height:10px;border:1px solid rgba(148,163,184,.35);border-radius:2px"></i> ainda não</span><span><i style="display:inline-block;width:12px;height:8px;border:2px solid #38bdf8"></i> câmera</span></div>'
      + '<div data-rol style="flex:1;min-height:60px;overflow:auto;padding:0 8px 8px"><div data-pai style="position:relative;display:inline-block"><canvas data-cv style="display:block;cursor:pointer"></canvas><div data-cam style="position:absolute;left:0;top:0;border:2px solid #38bdf8;background:rgba(56,189,248,.10);pointer-events:none;box-sizing:border-box"></div></div></div>';
    document.body.appendChild(J);
    J.querySelector('[data-x]').onclick = () => { J.remove(); MR.J = null; };
    /* [370ª] pausar/continuar + fluidez da janela: enquanto o ponteiro está apertado nela (barra de rolagem, zoom) ou ela está rolando, a fila
       de renderizações espera e o desenho do mapa não é refeito; a área que rola é uma camada própria (o navegador a move sem refazer a página) */
    const bp = J.querySelector('[data-pausa370]');
    const rotPausa = () => { const p = pausaManual370(); bp.textContent = p ? '▶ Continuar' : '⏸ Pausar'; bp.style.background = p ? 'rgba(34,197,94,.25)' : 'rgba(148,163,184,.12)'; };
    rotPausa();
    bp.addEventListener('click', () => { const p = !pausaManual370(); try { localStorage.setItem('galeriaPausa370', p ? '1' : '0'); } catch (e) { /* ignora */ } rotPausa(); tProg = 0; atualizarProgresso(); if (!p) processar(); });
    J.style.contain = 'layout paint style';
    J.addEventListener('pointerdown', () => { MR.mexendo = true; MR.tMex = performance.now(); }, true);
    const solta370 = () => { if (MR.mexendo) { MR.mexendo = false; MR.tMex = performance.now(); } };
    window.addEventListener('pointerup', solta370, true); window.addEventListener('pointercancel', solta370, true);
    const cab = J.querySelector('[data-cab]'); let arr = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; J.style.right = 'auto'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; J.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; J.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; }); cab.addEventListener('pointerup', () => { arr = null; });
    { const r370 = J.querySelector('[data-rol]'); r370.style.willChange = 'scroll-position'; r370.style.background = 'var(--panel-bg,#1f2430)'; r370.style.overscrollBehavior = 'contain'; r370.addEventListener('scroll', () => { MR.tMex = performance.now(); }, { passive: true }); r370.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true }); }
    const S = MR.S = { cv: J.querySelector('[data-cv]'), cam: J.querySelector('[data-cam]'), rol: J.querySelector('[data-rol]'), info: J.querySelector('[data-info]'), zoom: 1, sig: '', est: [], cel: null };
    try { S.zoom = Math.max(0.1, Math.min(4, +localStorage.getItem('mapaRendersZoom367') || 1)); J.querySelector('[data-seguir]').checked = localStorage.getItem('mapaRendersSeguir367') === '1'; } catch (e) { /* ignora */ }
    const zt = () => { J.querySelector('[data-zt]').textContent = Math.round(S.zoom * 100) + '%'; try { localStorage.setItem('mapaRendersZoom367', String(S.zoom)); } catch (e) { /* ignora */ } };
    zt();
    J.addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]'); if (!z) return; const L = layoutGrade(); const k = z.dataset.z;
      if (k === '+') { S.zoom = S.tudo ? 1 : Math.min(4, +(S.zoom * 1.25).toFixed(3)); S.tudo = false; } else if (k === '-') { S.zoom = S.tudo ? 1 : Math.max(0.1, +(S.zoom / 1.25).toFixed(3)); S.tudo = false; }
      else S.tudo = !S.tudo;   /* ⤢ a lista inteira na altura da janela (linhas achatadas, colunas na largura) — de novo volta ao zoom */
      zt(); if (S.tudo) J.querySelector('[data-zt]').textContent = 'tudo'; S.sig = ''; desenharMapa(S);
    });
    J.querySelector('[data-tam]').addEventListener('change', () => { S.sig = ''; desenharMapa(S); });
    { const pz = J.querySelector('[data-pausa367]'); if (pz) { try { pz.checked = localStorage.getItem('galeriaPausarApres367') !== '0'; } catch (e) { pz.checked = true; } pz.addEventListener('change', (e) => { try { localStorage.setItem('galeriaPausarApres367', e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } }); } }
    J.querySelector('[data-seguir]').addEventListener('change', (e) => { try { localStorage.setItem('mapaRendersSeguir367', e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } });
    J.querySelector('[data-fundo]').addEventListener('change', (e) => { trocarFundo(e.target.value); S.sig = ''; });
    S.cv.addEventListener('click', (e) => { const L = layoutGrade(); if (!L || !S.cel) return; const r = S.cv.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / S.cel.w), l = Math.floor((e.clientY - r.top) / S.cel.h), el = L.cards[l * L.cols + Math.min(L.cols - 1, c)]; if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    let tUlt = 0;
    const loop = (t) => { if (!MR.J || MR.J !== J || !J.isConnected) return; if (t - tUlt > (mexendoMapa370() ? 1e9 : document.hidden ? 2000 : 250)) { tUlt = t; try { desenharMapa(S); } catch (er) { console.warn('[Mapa de renders]', er); } } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  /** estado de um cartão: 0 sem render (ferramenta), 1 ainda não, 2 renderizando, 3 feito */
  const estadoCartao = (el) => { const [tp, m] = el.dataset.chave.split('|'); if (SEM_RENDER[tp] && !pecaDe(tp, m)) return 0; if (rendendo.has(el)) return 2; return el.dataset.feito ? 3 : 1; };
  function pintarCel(g, x, y, cw, ch, e, t) {
    g.clearRect(x, y, cw, ch); const p = cw > 3 && ch > 3 ? 1 : 0;
    if (e === 0) { g.fillStyle = 'rgba(148,163,184,.18)'; g.fillRect(x + p, y + p, cw - 2 * p, ch - 2 * p); }
    else if (e === 2) { g.fillStyle = 'rgba(245,158,11,' + (0.65 + 0.35 * Math.sin(t * 8)) + ')'; g.fillRect(x + p, y + p, cw - 2 * p, ch - 2 * p); }
    else if (e === 3) { g.fillStyle = '#22c55e'; g.fillRect(x + p, y + p, cw - 2 * p, ch - 2 * p); }
    else if (p) { g.strokeStyle = 'rgba(148,163,184,.22)'; g.lineWidth = 1; g.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3); }
    else { g.fillStyle = 'rgba(148,163,184,.10)'; g.fillRect(x, y, cw, ch); }
  }
  function desenharMapa(S) {
    const cv = S.cv, rol = S.rol, info = S.info, L = layoutGrade(); if (!L) { info.textContent = 'Galeria fechada.'; return; }
    const tam = +((rol.parentElement.querySelector('[data-tam]') || {}).value) || 16, larg = Math.max(30, rol.clientWidth - 18), c0 = L.cards[0] && L.cards[0].getBoundingClientRect();
    const bw = Math.max(1, Math.min(tam, Math.floor(larg / L.cols))), ratio = c0 ? (L.rowH - 10) / Math.max(1, c0.width) : 1; S.base = { cw: bw, ch: Math.max(1, bw * ratio) };
    let cw = Math.max(1, Math.round(bw * S.zoom)), ch = Math.max(1, Math.round(cw * ratio)); if (ch * L.rows > 30000) ch = Math.max(1, Math.floor(30000 / L.rows));   /* a altura de cada linha guarda a proporção do cartão */
    if (S.tudo) { cw = bw; ch = Math.max(0.05, (rol.clientHeight - 12) / Math.max(1, L.rows)); }   /* ⤢: altura fracionária — cabe tudo */
    const W = cw * L.cols, H = Math.max(1, Math.ceil(ch * L.rows)), sig = W + 'x' + H + '|' + L.cols + '|' + L.cards.length, g = cv.getContext('2d'), t = performance.now() / 1000;
    if (sig !== S.sig || S.cards !== L.cards.length) {   /* mudou a grade (tamanho, zoom, busca): repinta tudo uma vez */
      S.sig = sig; S.cards = L.cards.length; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
      g.clearRect(0, 0, W, H); S.est = new Int8Array(L.cards.length).fill(-1);
    }
    S.cel = { w: cw, h: ch }; let mud = 0;
    L.cards.forEach((el, i) => { const e = estadoCartao(el); if (e === S.est[i] && e !== 2) return; S.est[i] = e; mud++; const r = Math.floor(i / L.cols), y = Math.floor(r * ch); pintarCel(g, (i % L.cols) * cw, y, cw, Math.max(1, Math.floor((r + 1) * ch) - y), e, t); });   /* só os que mudaram (e os que piscam) */
    S.ultMud = mud;
    /* a câmera (a parte da galeria que está na tela), por cima — sem repintar o mapa */
    const y0 = L.f0 * ch, y1 = Math.min(H, L.f1 * ch), cam = S.cam, hh = Math.max(3, y1 - y0);
    const st = 'width:' + W + 'px;height:' + hh + 'px;transform:translateY(' + y0 + 'px)'; if (cam._st !== st) { cam._st = st; cam.style.width = W + 'px'; cam.style.height = hh + 'px'; cam.style.transform = 'translateY(' + y0 + 'px)'; }
    const seg = rol.parentElement.querySelector('[data-seguir]');
    if (seg && seg.checked) { const alvo = (y0 + y1) / 2 - rol.clientHeight / 2; if (Math.abs(rol.scrollTop - alvo) > rol.clientHeight * 0.3) rol.scrollTop = alvo; }
    const c = contagem(), txt = L.cols + ' colunas × ' + L.rows + ' linhas · ' + c.feitos + ' / ' + c.tot + ' feitos (' + (c.tot ? (100 * c.feitos / c.tot).toFixed(1).replace('.', ',') : '100') + ' %)' + (c.rendendo ? ' · ' + c.rendendo + ' agora' : '') + ' · fundo: ' + FUNDOS[fundoAtual()][0] + ' · clique para ir até a linha';
    if (info.textContent !== txt) info.textContent = txt;
  }
  const cl01 = (v) => Math.max(0, Math.min(1, v));
  let soNovos = false;   /* [378ª] a Galeria mostrando só o que é novo */
  /** as opções do destaque mudaram: veste de novo os cartões e troca só as fotos cuja luz mudou */
  function reobservar() {
    document.querySelectorAll('#m3dv-list').forEach((l) => { if (l.__novos378) l.__novos378(); });   /* modo Lista */
    if (!contRaiz || !contRaiz.isConnected) return; const g = contRaiz.querySelector('#gm-grade'); if (g && cfgVela().cor) g.style.setProperty('--nv', cfgVela().cor);
    contRaiz.querySelectorAll('.gm-card').forEach((c) => { if (DN()) DN().vestir(c); const [t, m] = c.dataset.chave.split('|'); if ((!SEM_RENDER[t] || pecaDe(t, m)) && c.__luz378 !== finalDe(t, m)) delete c.dataset.feito; });
    if (contRaiz.__novos378) contRaiz.__novos378(); else observar(contRaiz);
  }

  /** Lista de cartões: [{ tipo, modelo|null, titulo, sub }] na mesma ordem (por nome) da lista. */
  function cartoes(tipos, rotuloTipo) {
    const out = [];
    tipos.forEach((t) => {
      const def = window.ObjDet && ObjDet.REG && ObjDet.REG[t];
      if (def && def.modelos && Object.keys(def.modelos).length) {
        Object.keys(def.modelos).forEach((k) => { const m = def.modelos[k]; out.push({ tipo: t, modelo: k, titulo: rotuloTipo(t), sub: m.rotulo || k, medidas: (m.w && m.d && m.h) ? Math.round(m.w * 100) + ' × ' + Math.round(m.d * 100) + ' × ' + Math.round(m.h * 100) + ' cm' : '' }); });
      } else out.push({ tipo: t, modelo: null, titulo: rotuloTipo(t), sub: 'Modelo padrão', medidas: '' });
      /* [325ª] "A porta que está na janela 'Ferramentas' não aparece na busca 'Ferramentas'->'Objetos'->'Acessar modelos'. Somente a 'Porta
         Modelo padrão', que não é a mesma porta." — cada modelo das ferramentas Porta e Janela (do 2D) ganha o próprio cartão, renderizado
         no estúdio (solto, fechado) e achado pela busca pelo nome */
      if (t === 'porta' || t === 'janela') pecasDaFerramenta(t).forEach((c) => out.push(c));
    });
    return out;
  }
  function pecasDaFerramenta(kind) {
    const TT = kind === 'porta' ? (window.DOOR_TYPES || {}) : (window.WINDOW_TYPES || {});
    /* [329ª] portas numeradas ("Porta N — …", ver js/galeria-pecas-pausa.js): os cartões e os botões de modelo seguem a numeração */
    const ks = Object.keys(TT); if (kind === 'porta') ks.sort((a, b) => ((TT[a] && TT[a]._num329) || 999) - ((TT[b] && TT[b]._num329) || 999));
    return ks.map((k) => ({ tipo: kind, modelo: 'ferr:' + k, titulo: (kind === 'porta' ? '🚪 Porta' : '🪟 Janela') + ' (ferramenta do 2D)', sub: (TT[k] && TT[k].label) || k, medidas: '' }));
  }
  const pecaDe = (tipo, modelo) => (modelo && String(modelo).indexOf('ferr:') === 0) ? { kind: tipo, tipo: String(modelo).slice(5) } : null;
  function htmlGaleria(lista) {
    const ch = cfgChao();
    return '<div class="gm-barra" style="display:flex;gap:8px;align-items:center;margin:8px 0 10px;flex-wrap:wrap"><input type="search" id="gm-busca" class="gm-busca-campo" placeholder="🔎 Buscar objeto ou variação…" title="Filtra as imagens pelo nome do objeto, da variação ou do tipo" value="' + esc(ultimaBusca) + '" style="flex:1;min-width:160px"><span id="gm-conta" style="font-size:12px;color:var(--text-dim)">' + lista.length.toLocaleString('pt-BR') + ' modelos</span>'
      + '<span data-cenario367 style="font-size:11.5px;color:var(--text-dim)" title="As renderizações usam o mesmo chão do Ver em 3D (Configurações 3D → Chão do mundo / Tipo de chão)">cenário: ' + esc(ch.texto) + '</span>'
      + '<button type="button" class="btn secondary sm" id="gm-refazer" title="Apaga as imagens guardadas neste navegador e renderiza de novo o que estiver na tela">🔄 Renderizar de novo</button>'
      + '<span id="gm-progresso" style="font-size:12px;color:var(--text-dim);display:inline-block;width:31ch;flex:0 0 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums" title="Renders feitos / total"></span><button type="button" class="btn secondary sm" id="gm-mapa-renders" title="Janela com a matriz da galeria: o que já foi renderizado, o que está sendo e onde a câmera está">🗺 Mapa de renders</button></div>'
      + '<style>.gm-card.gm-rendendo{outline:2px solid #f59e0b;outline-offset:-2px}#gm-grade>.gm-card{content-visibility:auto;contain-intrinsic-size:auto var(--gm-h370,170px)}#gm-progresso{contain:strict;height:1.45em;line-height:1.45em;vertical-align:middle}.gm-barra{contain:layout style}</style><div id="gm-grade" data-cols="4" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;--nv:' + esc(cfgVela().cor || '#ff9a3c') + '">'
      + lista.map(cartaoHtml).join('')
      + '</div>';
  }
  /** um cartão da Galeria (também usado na prévia das Configurações 2D › 🕯️ Objetos novos e luz de vela na Galeria) */
  function cartaoHtml(c) {
    const p = DN() ? DN().pecas(c.tipo, c.modelo, c.sub) : { dica: c.sub, selo: '', linha: '', capa: '', classe: '' };
    return '<div class="gm-card' + p.classe + '"' + (p.novo ? ' data-novo="1"' : '') + ' role="button" tabindex="0" data-chave="' + esc(c.tipo + '|' + (c.modelo || '')) + '" data-busca="' + esc((c.titulo + ' ' + c.sub + ' ' + c.tipo + ' ' + (c.modelo || '') + (window.FamiliasObjetos350 ? FamiliasObjetos350.chaveExtra(c.tipo) : '')).toLowerCase()) + '" title="' + esc(p.dica) + '" style="position:relative;text-align:left;padding:0;border:1px solid var(--border, rgba(127,127,127,0.3));border-radius:10px;overflow:hidden;background:var(--panel, rgba(127,127,127,0.06));color:inherit;cursor:pointer;display:flex;flex-direction:column;contain:content">'
      + '<div class="gm-img" style="aspect-ratio:3/2;width:100%;background:linear-gradient(#7ea7dd,#1c2c4a 55%,#16223a);display:flex;align-items:center;justify-content:center;font-size:11px;color:#cfe0ff">' + (SEM_RENDER[c.tipo] && !pecaDe(c.tipo, c.modelo) ? '<span>gerado pela ferramenta do 2D</span>' : '<span>renderizando…</span>') + '</div>'
      + '<button type="button" class="gm-apres" title="Apresentação: objeto 3D girando, informações e variações (com leitura por voz)" style="position:absolute;top:6px;right:6px;z-index:2;width:auto;padding:2px 7px;border-radius:7px;border:1px solid rgba(255,255,255,0.35);background:rgba(10,14,22,0.6);color:#fff;font-size:12px;cursor:pointer">🎬</button>'
      + '<div class="gm-txt" style="padding:6px 8px 8px"><div class="gm-nome" style="font-weight:600;font-size:12.5px;line-height:1.25">' + esc(c.titulo) + p.selo + '</div><div class="gm-sub" style="font-size:11.5px;line-height:1.3;color:var(--text-dim);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(c.sub) + '</div>' + p.linha + (c.medidas ? '<div style="font-size:11px;color:var(--text-dim);margin-top:2px">' + esc(c.medidas) + '</div>' : '') + '</div>' + p.capa + '</div>';
  }
  function abrirGrande(view, tipo, modelo, titulo, sub) {
    const ch = cfgChao();
    const fundo = document.createElement('div');
    fundo.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;padding:16px';
    fundo.innerHTML = '<div style="background:var(--bg, #1b1f27);color:var(--text, #e8eaed);border-radius:12px;max-width:min(980px,100%);width:100%;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,0.5)">'
      + '<div class="gm-big" style="aspect-ratio:3/2;width:100%;background:#1c2c4a;display:flex;align-items:center;justify-content:center;color:#cfe0ff;font-size:12px">renderizando…</div>'
      + '<div style="padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><b>' + esc(titulo) + '</b><div style="font-size:12px;color:var(--text-dim)">' + esc(sub) + '</div>'
      + '<div class="gm-legenda" style="font-size:11.5px;color:var(--text-dim);margin-top:2px">Renderização no estúdio 3D — perspectiva 3/4, ' + esc(ch.texto) + ' (o mesmo chão do Ver em 3D)</div>' + (DN() && DN().frase(tipo, modelo) ? '<div style="font-size:12px;margin-top:3px;--nv:' + esc(cfgVela().cor) + ';color:color-mix(in srgb,var(--nv) 72%,var(--text,#fff))">' + esc(DN().frase(tipo, modelo)) + '</div>' : '') + '</div>'
      + '<button type="button" class="btn secondary sm" id="gm-apres-g">🎬 Apresentação</button><button type="button" class="btn secondary sm" id="gm-ver">👁️ Ver em 3D</button><button type="button" class="btn secondary sm" id="gm-doc">📘 Documentação</button><button type="button" class="btn sm" id="gm-fechar">✕ Fechar</button></div></div>';
    document.body.appendChild(fundo);
    const fechar = () => fundo.remove();
    fundo.addEventListener('pointerdown', (e) => { if (e.target === fundo) fechar(); });
    fundo.querySelector('#gm-fechar').onclick = fechar;
    fundo.querySelector('#gm-ver').onclick = async () => { fechar(); view._modeloVer = pecaDe(tipo, modelo) ? null : (modelo || null); try { await view._abrirVisualizador(tipo, 'detalhado'); } catch (e) { console.warn(e); } finally { view._modeloVer = null; } };
    fundo.querySelector('#gm-doc').onclick = () => { fechar(); if (window.ObjDocs) ObjDocs.abrir(tipo); };
    fundo.querySelector('#gm-apres-g').onclick = () => { fechar(); Apresentacao.abrir(tipo, modelo); };   /* [329ª] as peças das ferramentas Porta/Janela também (antes: null = o modelo padrão) */
    if (window.ObjDocs && ObjDocs._criarEstudio && (!SEM_RENDER[tipo] || pecaDe(tipo, modelo))) {
      (async () => { let url = null; try { const est = await ObjDocs._criarEstudio(960, 640, { chaoDoMapa: true, galeria: true }); try { const pc = pecaDe(tipo, modelo); url = await ObjDocs._foto(est, tipo, pc ? { peca: pc, vista: 'tres_quartos' } : { modelo: modelo || undefined, vista: 'tres_quartos' }); } finally { est.dispose(); } } catch (e) { url = null; }
        const b = fundo.querySelector('.gm-big'); if (b) b.innerHTML = url ? '<img alt="" draggable="false" src="' + url + '" style="width:100%;height:100%;object-fit:contain;display:block">' : 'sem imagem 3D'; })();
    }
  }

  /** [378ª] o 🎬 Apresentação ao lado da documentação de uma linha da lista (chamado quando a linha recebe os botões) */
  function enfeitarLinha(linha) {
    linha.querySelectorAll('.m3dv-docs[data-tipo]').forEach((bd) => {
      if (bd.parentNode.querySelector('.m3dv-apres')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = (bd.className || '').replace('m3dv-docs', 'm3dv-apres'); b.dataset.tipo = bd.dataset.tipo;
      b.textContent = '🎬 Apresentação'; b.title = 'Objeto 3D girando, informações e variações (com leitura por voz)';
      b.onclick = () => Apresentacao.abrir(bd.dataset.tipo, null);
      bd.insertAdjacentElement('afterend', b);
    });
  }
  /** Injeta os botões Lista/Galeria (e o 🎬 da lista) e monta a galeria quando for o modo escolhido. */
  function decorar(view) {
    const cont = view._container; if (!cont) return;
    const bar = cont.querySelector('.modelos3d-toolbar'), lista = cont.querySelector('#m3dv-list'); if (!bar || !lista) return;
    sessao++; visiveis.clear(); if (obs) { obs.disconnect(); obs = null; }
    const modo = ler();
    /* [378ª] ✨ Novos: mostra só o que conta como novo, na Lista e na Galeria (as opções estão no ⚙️ ao lado e nas Configurações 2D) */
    const nv = document.createElement('span'); nv.className = 'gm-novos378'; nv.style.cssText = 'display:inline-flex;margin-left:auto'; if (DN()) DN().css();
    nv.innerHTML = '<button type="button" class="btn secondary sm" id="gm-novos378" aria-pressed="false" style="border-radius:8px 0 0 8px"></button><button type="button" class="btn secondary sm" id="gm-novos378c" title="Escolher o que conta como novo e como aparece" aria-label="Opções do destaque dos objetos novos" style="border-radius:0 8px 8px 0;border-left:0;padding-left:8px;padding-right:8px">⚙️</button>';
    if (DN()) bar.appendChild(nv); const bn = nv.firstElementChild; nv.lastElementChild.onclick = (e) => { if (DN()) DN().janela(e.currentTarget); };
    const pintarNovos = (n, oque) => { bn.textContent = '✨ Novos (' + n.toLocaleString('pt-BR') + ')'; bn.title = soNovos ? 'Voltar a mostrar todos os ' + oque : n ? 'Mostrar só os ' + oque + ' que contam como novos' : 'Nada conta como novo agora: o período se escolhe no ⚙️ ao lado'; bn.classList.toggle('secondary', !soNovos); bn.setAttribute('aria-pressed', soNovos ? 'true' : 'false'); };
    const sw = document.createElement('span'); sw.className = 'gm-modo'; sw.style.cssText = 'display:inline-flex;gap:0' + (DN() ? '' : ';margin-left:auto');
    sw.innerHTML = '<button type="button" class="btn ' + (modo === 'lista' ? '' : 'secondary') + ' sm" data-modo="lista" title="Lista com os níveis de cada modelo (editar, ver em 3D, restaurar)">📋 Lista</button><button type="button" class="btn ' + (modo === 'galeria' ? '' : 'secondary') + ' sm" data-modo="galeria" title="Cada objeto e cada variação renderizados num cenário à parte">🖼️ Galeria</button>';
    bar.appendChild(sw);
    sw.querySelectorAll('button').forEach((b) => { b.onclick = () => { gravar(b.dataset.modo); view._render(); }; });
    /* [223ª] botão de apresentação em cada objeto da LISTA (ao lado da documentação) */
    lista.querySelectorAll('.modelos3d-row').forEach(enfeitarLinha);   /* [378ª] as linhas já preenchidas; as outras chamam isto ao entrar na tela */
    if (modo !== 'galeria') { buscaDaLista(lista, view, bn, (n) => pintarNovos(n, 'objetos')); return; }
    /* galeria no lugar da lista */
    const tipos = (lista._tipos378 || Array.from(lista.querySelectorAll('.modelos3d-nivel[data-nivel="detalhado"]')).map((n) => n.dataset.tipo)).filter((t, i, a) => a.indexOf(t) === i);
    const listaC = cartoes(tipos, (t) => view._label(t));
    lista.style.display = 'none';
    const g = document.createElement('div'); g.id = 'm3dv-galeria'; g.innerHTML = htmlGaleria(listaC);
    lista.parentNode.insertBefore(g, lista);
    const busca = g.querySelector('#gm-busca'), conta = g.querySelector('#gm-conta');
    const filtrarGaleria = () => { ultimaBusca = busca.value; const q = busca.value.trim().toLowerCase(); let n = 0; g.querySelectorAll('.gm-card').forEach((c) => { const ok = (!soNovos || c.dataset.novo) && (!q || (window.FamiliasObjetos350 ? FamiliasObjetos350.casa(q, c.dataset.busca) : c.dataset.busca.indexOf(q) >= 0)); const dp = ok ? '' : 'none'; if (c.style.display !== dp) c.style.display = dp; if (ok) n++; }); conta.textContent = n.toLocaleString('pt-BR') + (n === 1 ? ' modelo' : ' modelos'); observar(g); };
    /* [364ª C] a busca espera a digitação parar (220 ms) e filtra em blocos, sem travar a página; a renderização em andamento é trocada pela da busca nova */
    let tBusca = 0; const filtrar0 = filtrarGaleria;
    const filtrarDepois = () => { clearTimeout(tBusca); tBusca = setTimeout(() => { const t0 = performance.now(); sessao++; filtrar0(); diag('busca', { q: busca.value, cartoes: conta.textContent, duracaoMs: Math.round(performance.now() - t0) }); }, 220); };
    busca.addEventListener('input', filtrarDepois);
    const contarNovos = () => pintarNovos(g.querySelectorAll('.gm-card[data-novo]').length, 'modelos');
    contarNovos(); bn.onclick = () => { soNovos = !soNovos; contarNovos(); sessao++; filtrar0(); }; g.__novos378 = () => { contarNovos(); filtrar0(); };
    if (busca.value || soNovos) filtrar0();
    g.querySelector('#gm-refazer').onclick = async () => { await limparCache(); g.querySelectorAll('.gm-card').forEach((c) => { const [t, m] = c.dataset.chave.split('|'); if (SEM_RENDER[t] && !pecaDe(t, m)) return; delete c.dataset.feito; const b = c.querySelector('.gm-img'); if (b) b.innerHTML = '<span>renderizando…</span>'; }); observar(g); };
    g.addEventListener('click', (ev) => {
      const card = ev.target.closest('.gm-card'); if (!card) return;
      const [t, m] = card.dataset.chave.split('|');
      if (ev.target.closest('.gm-apres')) { ev.stopPropagation(); Apresentacao.abrir(t, m || null); return; }   /* [329ª] a Apresentação mostra o mesmo da miniatura */
      if (ev.target.closest('.gm-render')) { ev.stopPropagation(); card.dataset.pedido = '1'; const b = card.querySelector('.gm-img'); if (b) b.innerHTML = '<span>renderizando…</span>'; if (!pendentes.includes(card)) pendentes.push(card); processar(); return; }   /* [224ª] */
      const it = listaC.find((x) => x.tipo === t && (x.modelo || '') === m) || { titulo: t, sub: '' };
      abrirGrande(view, t, m || null, it.titulo, it.sub);
    });
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.classList.contains('gm-card')) ev.target.click(); });
    g.querySelectorAll('.gm-card').forEach((c) => { const [t, m] = c.dataset.chave.split('|'); if (SEM_RENDER[t] && !pecaDe(t, m)) c.dataset.feito = '1'; });
    colunas(g.querySelector('#gm-grade')); g.querySelector('#gm-mapa-renders').onclick = abrirMapaRenders;   /* [365ª, lote 10] */
    observar(g);
  }

  /** [253ª] caixa de busca no modo Lista: filtra as linhas (.modelos3d-row) pelo nome mostrado e pelo tipo interno */
  function buscaDaLista(lista, view, bn, pintarNovos) {
    if (!lista || !lista.parentNode || lista.parentNode.querySelector('#gm-busca-lista')) return;
    /* [325ª] linhas Porta / Janela: os modelos das ferramentas do 2D aparecem como etiquetas (clique = imagem 3D) e entram na busca */
    lista.querySelectorAll(':scope > .modelos3d-row').forEach((r) => {
      const d = r.dataset.tipo ? r : r.querySelector('[data-tipo]'), t = d && d.dataset.tipo; if ((t !== 'porta' && t !== 'janela') || r.querySelector('.gm-ferr325')) return;
      const ps = pecasDaFerramenta(t); if (!ps.length) return;
      const box = document.createElement('div'); box.className = 'gm-ferr325'; box.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px;font-size:11.5px';
      box.innerHTML = '<span style="opacity:.75;width:100%">Modelos da ferramenta ' + (t === 'porta' ? 'Porta' : 'Janela') + ' (Ferramentas do 2D) — clique para ver em 3D:</span>' + ps.map((c) => '<button type="button" class="btn secondary sm" data-ferr="' + esc(c.modelo) + '" title="' + esc(c.sub) + '" style="font-size:11px;padding:2px 7px">' + esc(c.sub) + '</button>').join('');
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-ferr]'); if (!b) return; const c = ps.find((x) => x.modelo === b.dataset.ferr); if (c) abrirGrande(view || {}, t, c.modelo, c.titulo, c.sub); });
      r.appendChild(box);
    });
    const barra = document.createElement('div'); barra.className = 'gm-barra gm-barra-lista'; barra.style.cssText = 'display:flex;gap:8px;align-items:center;margin:8px 0 10px;flex-wrap:wrap';
    barra.innerHTML = '<input type="search" id="gm-busca-lista" class="gm-busca-campo" placeholder="🔎 Buscar objeto…" title="Filtra a lista pelo nome do objeto ou pelo tipo" style="flex:1;min-width:160px"><span id="gm-conta-lista" style="font-size:12px;color:var(--text-dim)"></span>';
    lista.parentNode.insertBefore(barra, lista);
    const inp = barra.querySelector('input'), conta = barra.querySelector('#gm-conta-lista'), linhas = Array.from(lista.querySelectorAll(':scope > .modelos3d-row'));
    /* [350ª] famílias (gabinete = pc, monitor, teclado, mouse): número fixo na linha e sinônimos na busca — ver js/familias-objetos-350.js */
    const FO = window.FamiliasObjetos350 || null;
    if (FO) linhas.forEach((r) => { const d = r.dataset.tipo ? r : r.querySelector('[data-tipo]'), t = r.querySelector('.modelos3d-row-head .t'); const rn = d && FO.rotuloNumerado(d.dataset.tipo); if (rn && t && !t.querySelector('.fam350')) { const sp = document.createElement('span'); sp.className = 'fam350'; sp.textContent = rn; sp.title = 'Número deste modelo na família (os mesmos números nas Variações da apresentação)'; sp.style.cssText = 'margin-left:6px;font-size:11px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,.18);border:1px solid rgba(56,189,248,.5);white-space:nowrap'; t.appendChild(sp); } });
    const chave = (r) => { const t = r.querySelector('.modelos3d-row-head .t'), d = r.dataset.tipo ? r : r.querySelector('[data-tipo]'), f = r.querySelector('.gm-ferr325'); return ((t ? t.textContent : '') + ' ' + (d ? d.dataset.tipo : '') + ' ' + (f ? f.textContent : '') + (FO && d ? FO.chaveExtra(d.dataset.tipo) : '')).toLowerCase(); };
    const chaves = linhas.map(chave);
    const tipoL = (r) => { const d = r.dataset.tipo ? r : r.querySelector('[data-tipo]'); return d ? d.dataset.tipo : ''; }, ehNova = (r) => { const t = tipoL(r); return !!(t && DN() && DN().temNovo(t)); };
    let novas = linhas.map(ehNova); if (bn && pintarNovos) { pintarNovos(novas.filter(Boolean).length); bn.onclick = () => { soNovos = !soNovos; pintarNovos(novas.filter(Boolean).length); filtrar(); }; lista.__novos378 = () => { novas = linhas.map(ehNova); linhas.forEach((r) => { const o = r.querySelector('.modelos3d-row-head .gm-novo377'), n1 = r.querySelector('.modelos3d-row-head .t'), h = n1 && view && view._seloNovo ? view._seloNovo(tipoL(r)) : ''; if (o) o.remove(); if (/gm-novo377/.test(h)) n1.insertAdjacentHTML('afterend', h); }); pintarNovos(novas.filter(Boolean).length); filtrar(); }; }
    const filtrar = () => { ultimaBusca = inp.value; const q = inp.value.trim().toLowerCase(); let n = 0; linhas.forEach((r, i) => { const ok = (!soNovos || novas[i]) && (!q || (FO ? FO.casa(q, chaves[i]) : chaves[i].indexOf(q) >= 0)); r.style.display = ok ? '' : 'none'; if (ok) n++; }); conta.textContent = n + (n === 1 ? ' objeto' : ' objetos'); };
    inp.value = ultimaBusca; inp.addEventListener('input', filtrar); filtrar();
  }

  /* ═════════════════════════════ APRESENTAÇÃO ═════════════════════════════ */
  const LS_VOZ = 'modelos3d.apresentacaoVoz';
  const Apresentacao = {
    _el: null, _est: null, _raf: 0, _st: null, _tipo: null, _modelo: null, _gen: 0,
    vozLigada() { try { return localStorage.getItem(LS_VOZ) === '1'; } catch (e) { return false; } },
    definirVoz(v) { try { localStorage.setItem(LS_VOZ, v ? '1' : '0'); } catch (e) { /* ignora */ } if (!v) this.calar(); },
    calar() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignora */ } },
    falar(texto) {
      this.calar(); if (!this.vozLigada() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      try {
        const u = new SpeechSynthesisUtterance(String(texto).replace(/\s+/g, ' ').slice(0, 3500));
        u.lang = 'pt-BR'; u.rate = 1.02;
        const vozes = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
        const v = vozes.find((x) => /^pt(-|_)BR/i.test(x.lang)) || vozes.find((x) => /^pt/i.test(x.lang)); if (v) u.voice = v;
        speechSynthesis.speak(u); return true;
      } catch (e) { return false; }
    },
    _texto(tipo, modelo) {
      /* [329ª] peça da ferramenta Porta/Janela (modelo 'ferr:<tipo>'): o nome, as medidas e as variações são os modelos da ferramenta */
      const pc = pecaDe(tipo, modelo) || ((tipo === 'porta' || tipo === 'janela') && !modelo ? pecaDe(tipo, 'ferr:padrao') : null);
      if (pc) {
        const TT = pc.kind === 'porta' ? (window.DOOR_TYPES || {}) : (window.WINDOW_TYPES || {}), def = TT[pc.tipo] || {}, pr = def.preset || {};
        const doc = window.ObjDocs && ObjDocs.dados ? ObjDocs.dados(tipo) : { textos: {} };
        const ms = pecasDaFerramenta(pc.kind).map((c) => { const k = c.modelo.slice(5), dd = TT[k] || {}, p2 = dd.preset || {}; return { id: c.modelo, rotulo: dd.label || k, w: p2.largura || dd.largura || null, d: 0.1, h: p2.altura || dd.altura || null }; });
        const m = ms.find((x) => x.id === 'ferr:' + pc.tipo) || ms[0] || null, nome = pc.kind === 'porta' ? '🚪 Porta (ferramenta Porta do mapa 2D)' : '🪟 Janela (ferramenta Janela do mapa 2D)';
        const med = (pr.largura && pr.altura) ? `${Math.round(pr.largura * 100)} × ${Math.round(pr.altura * 100)} cm` : '';
        const d = { nome, textos: { r: (doc.textos && doc.textos.r) || '', u: 'No mapa 2D: ferramenta ' + (pc.kind === 'porta' ? 'Porta' : 'Janela') + ' (janela Ferramentas), clicando numa parede — ou "📍 Usar no mapa" aqui, que já deixa este modelo escolhido.' }, modelos: ms, peca: pc };
        if (m) m.info = 'Modelo da ferramenta ' + (pc.kind === 'porta' ? 'Porta' : 'Janela') + (med ? ' — vão de ' + med : '') + '.';
        return { d, m, falado: [nome.replace(/^\S+\s/, '') + (m ? ', ' + m.rotulo : '') + '.', m && m.info, (ms.length > 1 ? `Há ${ms.length} modelos de ${pc.kind === 'porta' ? 'porta' : 'janela'}.` : '')].filter(Boolean).join(' ') };
      }
      const d0 = window.ObjDocs && ObjDocs.dados ? ObjDocs.dados(tipo) : { nome: tipo, textos: {}, modelos: [] };
      /* [350ª] "todos os modelos de pc nas VARIAÇÕES (pc = gabinete)": as Variações também listam os outros tipos da família, numerados */
      const fam = window.FamiliasObjetos350 ? FamiliasObjetos350.variacoesDaFamilia(tipo) : [];
      /* [351ª] "O mini PC que tem no catálogo é o 'Gabinete / CPU' (Mini PC — 11,7 × 11,2 × 5,4 cm). Se ainda não foi numerado": os modelos de um
         tipo da família ganham o número do tipo + o do modelo ("Gabinete 9.4 — Mini PC") */
      const rn = fam.length && FamiliasObjetos350.rotuloNumerado(tipo), mods0 = (d0.modelos || []).map((x, i) => (rn && (d0.modelos || []).length > 1 && !/^Gabinete \d|^Monitor \d|^Teclado \d|^Mouse \d/.test(x.rotulo || '') ? Object.assign({}, x, { rotulo: (FamiliasObjetos350.rotuloModelo ? FamiliasObjetos350.rotuloModelo(tipo, i) : rn + '.' + (i + 1)) + ' — ' + x.rotulo }) : x));
      const d = fam.length ? Object.assign({}, d0, { nome: (rn ? rn + ' · ' : '') + d0.nome, modelos: mods0.concat(fam.filter((x) => !x.atual || !(d0.modelos || []).length)) }) : d0;
      const m = (d.modelos || []).find((x) => x.id === modelo) || (d.modelos || []).find((x) => x.padrao) || null;
      const med = m && m.w ? `${Math.round(m.w * 100)} por ${Math.round(m.d * 100)} por ${Math.round(m.h * 100)} centímetros` : '';
      const partes = [d.nome + (m ? ', ' + m.rotulo : '') + '.', med ? 'Medidas: ' + med + ' (largura, profundidade e altura).' : '', d.textos && d.textos.r, m && m.info, d.textos && d.textos.u, (d.modelos || []).length > 1 ? `Este objeto tem ${(d.modelos || []).length} variações.` : ''];
      return { d, m, falado: partes.filter(Boolean).join(' ') };
    },
    async abrir(tipo, modelo) {
      this.fechar();
      this._lista377 = this._ordem376();   /* [377ª] a ordem da grade é guardada ao abrir: com a Apresentação por cima, js/fluidez-369.js tira os cartões da página e a lista (com a busca) se perdia */
      const gen = ++this._gen;
      const el = document.createElement('div'); el.className = 'apres-fundo'; this._el = el;
      el.innerHTML = `<div class="apres-caixa" role="dialog" aria-label="Apresentação do objeto">
        <div class="apres-palco"><canvas class="apres-canvas"></canvas><div class="apres-carregando">preparando o estúdio 3D…</div>
          <div class="apres-ctl"><button type="button" class="apres-bt" data-a="girar" title="Pausar/retomar o giro">⏸</button><button type="button" class="apres-bt" data-a="malha376" data-m="0" aria-pressed="false" title="Triângulos por cima do modelo: ligar/desligar">△ Triângulos</button><button type="button" class="apres-bt" data-a="malha376" data-m="1" aria-pressed="false" title="Só a malha de arame (wireframe): ligar/desligar">▦ Só malha</button><span class="apres-dica">arraste para girar · roda para aproximar</span><button type="button" class="apres-bt" data-a="interagir" title="Câmera do personagem: andar em volta e interagir com o objeto como no Ver em 3D completo. O botão ↩ Voltar retorna para cá, com a mesma vista e variação.">🕹️ Interagir</button></div></div>
        <div class="apres-info">
          <div class="apres-topo"><h3 class="apres-nome"></h3><div class="apres-cantos375"><button type="button" class="apres-bt" data-a="fechar" title="Fechar (Esc)">✕</button><button type="button" class="apres-bt" data-a="cadeado375" aria-pressed="false" title="Ativar seleção de texto desta janela">🔒</button><button type="button" class="apres-bt" data-a="ant376" title="Objeto anterior da lista da Galeria">◀</button><button type="button" class="apres-bt" data-a="seg376" title="Objeto seguinte da lista da Galeria">▶</button></div></div>
          <div class="apres-var"></div>
          <div class="apres-med"></div>
          <div class="apres-txt"></div>
          <div class="apres-vars-tit">Variações</div>
          <div class="apres-vars"></div>
          <div class="apres-rod">
            <label class="apres-voz" title="Ler as informações em voz alta (voz do sistema, português do Brasil)"><input type="checkbox" class="apres-voz-cb"> 🔊 Leitura por voz</label>
            <button type="button" class="btn secondary sm" data-a="ler" title="Ler de novo">▶ Ler</button>
            <button type="button" class="btn secondary sm" data-a="doc" title="Documentação completa">📘 Documentação</button>
          </div>
        </div></div>`;
      document.body.appendChild(el);
      const cb = el.querySelector('.apres-voz-cb'); cb.checked = this.vozLigada();
      /* [375ª B] "abaixo do botão de fechar ('x'), coloque um cadeado que controla se dá para selecionar tudo que é texto ou não, inclusive os nomes
         da 'VARIAÇÕES'. Por padrão, deve ficar não selecionável (cadeado trancado). É a mesma sistemática do cadeado da janela de 'configurações
         2D'." — a escolha fica guardada (apresTextoSelecionavel375). As variações são <div role="button">: o navegador não deixa selecionar o texto
         de um <button>. */
      const travar375 = (sel) => { const cx = el.querySelector('.apres-caixa'), b = el.querySelector('[data-a="cadeado375"]'); if (!cx || !b) return; cx.classList.toggle('apres-sel375', !!sel); b.textContent = sel ? '🔓' : '🔒'; b.title = sel ? 'Desativar seleção de texto desta janela' : 'Ativar seleção de texto desta janela'; b.setAttribute('aria-pressed', sel ? 'true' : 'false'); if (!sel) { try { getSelection().removeAllRanges(); } catch (e) { /* ignora */ } } };
      try { Promise.resolve(DB.getSetting('apresTextoSelecionavel375', false)).then((v) => travar375(v === true), () => {}); } catch (e) { /* ignora */ }
      cb.onchange = () => { this.definirVoz(cb.checked); if (cb.checked) this.falar(this._texto(this._tipo, this._modelo).falado); };
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]'); if (e.target === el) { this.fechar(); return; } if (!a) return;
        if (a.dataset.a === 'fechar') this.fechar();
        else if (a.dataset.a === 'cadeado375') { const v = a.getAttribute('aria-pressed') !== 'true'; travar375(v); try { DB.setSetting('apresTextoSelecionavel375', v); } catch (er) { /* ignora */ } }
        else if (a.dataset.a === 'interagir') { if (window.InteragirObjeto) InteragirObjeto.abrir({ tipo: this._tipo, modelo: this._modelo, esconder: [this._el], pausar: () => { this._pausado = true; this.calar(); this._ocultarFundo367(true); }, retomar: () => { this._pausado = false; this._ocultarFundo367(false); } }); }   /* [224ª] */
        else if (a.dataset.a === 'ant376' || a.dataset.a === 'seg376') this._vizinho376(a.dataset.a === 'seg376' ? 1 : -1);
        else if (a.dataset.a === 'malha376') { const q = a.dataset.m === '1' ? 'so' : 'sobre'; this._malha376 = this._malha376 === q ? '' : q; this._aplicarMalha376(); }
        else if (a.dataset.a === 'girar') { this._st.auto = !this._st.auto; a.textContent = this._st.auto ? '⏸' : '▶'; }
        else if (a.dataset.a === 'ler') { if (!cb.checked) { cb.checked = true; this.definirVoz(true); } this.falar(this._texto(this._tipo, this._modelo).falado); }
        else if (a.dataset.a === 'doc') { const t = this._tipo; this.fechar(); if (window.ObjDocs) ObjDocs.abrir(t); }
      });
      this._esc = (e) => { if (e.key === 'Escape' && !this._pausado) { e.stopPropagation(); this.fechar(); } };
      document.addEventListener('keydown', this._esc, true);
      /* estúdio ao vivo */
      const palco = el.querySelector('.apres-palco'), canvas = el.querySelector('.apres-canvas');
      const w = Math.max(320, Math.round(palco.clientWidth || 560)), h = Math.max(240, Math.round(palco.clientHeight || 420));
      try { this._est = await ObjDocs._criarEstudio(w, h, { chaoDoMapa: true }); } catch (e) { el.querySelector('.apres-carregando').textContent = 'estúdio 3D indisponível'; this._mostrarInfo(tipo, modelo); return; }
      if (gen !== this._gen) { try { this._est.dispose(); } catch (e) { /* ignora */ } this._est = null; return; }
      /* o estúdio desenha num canvas fora da tela; copiamos cada quadro para o canvas da apresentação */
      canvas.width = w; canvas.height = h; this._ctx2d = canvas.getContext('2d'); this._direto367 = false;
      this._st = { yaw: 0.7, pitch: 0.32, dist: 3, alvo: { x: 0, y: 0.4, z: 0 }, auto: true, arr: false, lx: 0, ly: 0 };
      const st = this._st;
      /* [365ª] "habilite o SHIFT + clique para poder mover para os lados, pra cima e pra baixo e não ficar preso ao centro de rotação do modelo" —
         SHIFT + arrastar (ou o botão do meio / direito) desloca o centro (alvo) no plano da tela: o objeto acompanha o mouse; duplo clique volta ao centro */
      canvas.addEventListener('pointerdown', (e) => { st.arr = true; st.pan365 = e.shiftKey || e.button === 1 || e.button === 2; st.lx = e.clientX; st.ly = e.clientY; if (st.pan365) e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ } });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('dblclick', () => { if (st.alvo0) { st.alvo = Object.assign({}, st.alvo0); } });
      canvas.addEventListener('pointermove', (e) => {
        if (!st.arr) return; const dx = e.clientX - st.lx, dy = e.clientY - st.ly; st.lx = e.clientX; st.ly = e.clientY;
        if (st.pan365 || e.shiftKey) {
          if (!st.alvo0) st.alvo0 = Object.assign({}, st.alvo);
          const k = st.dist * 1.15 / Math.max(200, canvas.clientHeight || h), sy = Math.sin(st.yaw), cy = Math.cos(st.yaw), sp = Math.sin(st.pitch), cp = Math.cos(st.pitch);
          st.alvo = { x: st.alvo.x - cy * dx * k - sp * sy * dy * k, y: st.alvo.y + cp * dy * k, z: st.alvo.z + sy * dx * k - sp * cy * dy * k };
          st.auto = false; return;
        }
        st.yaw -= dx * 0.008; st.pitch = Math.max(-0.2, Math.min(1.35, st.pitch + dy * 0.008));
      });
      const solta = () => { st.arr = false; }; canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
      canvas.addEventListener('wheel', (e) => { e.preventDefault(); st.dist = Math.max(st.distMin || 0.1, Math.min(st.distMax || 80, st.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
      this.trocar(tipo, modelo);
      let ult = performance.now();
      const loop = (t) => {
        if (gen !== this._gen || !this._est) return;
        if (this._pausado) { ult = t; this._raf = requestAnimationFrame(loop); return; }   /* [224ª] pausada enquanto o "Interagir" está aberto */
        /* [329ª] PC sem placa de vídeo: no máximo ~30 quadros por segundo, e nenhum com a câmera parada (sem giro e sem arraste) */
        if (t - (st.ultQ329 || 0) < 32) { this._raf = requestAnimationFrame(loop); return; }
        const parada = !st.auto && !st.arr && st.camSig329 === [st.yaw, st.pitch, st.dist, st.alvo.x, st.alvo.y, st.alvo.z].join(',') && this._quadros329 > 2;
        if (parada) { ult = t; this._raf = requestAnimationFrame(loop); return; }
        st.ultQ329 = t; this._quadros329 = (this._quadros329 || 0) + 1;
        const dt = Math.min(0.1, (t - ult) / 1000); ult = t;
        if (st.auto && !st.arr) st.yaw += dt * 0.45;
        st.camSig329 = [st.yaw, st.pitch, st.dist, st.alvo.x, st.alvo.y, st.alvo.z].join(',');
        const E = this._est.engine, cam = E.camera3, a = st.alvo;
        cam.position.set(a.x + st.dist * Math.cos(st.pitch) * Math.sin(st.yaw), a.y + st.dist * Math.sin(st.pitch), a.z + st.dist * Math.cos(st.pitch) * Math.cos(st.yaw));
        cam.lookAt(a.x, a.y, a.z);
        /* [367ª lote 9] o estúdio desenhava no canvas dele (cópia 1: WebGL → canvas 2D do estúdio) e o laço copiava esse canvas para o da
           Apresentação (cópia 2, a tela inteira de novo, a cada quadro). Com os tamanhos iguais, o estúdio desenha direto no canvas da Apresentação. */
        try {
          if (!this._direto367 && window.Engine3D && Engine3D.apresentacaoRapida && E._rtPixelW === w && E._rtPixelH === h && E._displayCtx) { E._displayCtx = this._ctx2d; this._direto367 = true; }
          else if (this._direto367 && (E._rtPixelW !== w || E._rtPixelH !== h)) { E._displayCtx = this._est.canvas.getContext('2d'); this._direto367 = false; }
          E._presentFrame(); if (!this._direto367) this._ctx2d.drawImage(this._est.canvas, 0, 0, w, h);
        } catch (e) { /* ignora um quadro */ }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },
    _mostrarInfo(tipo, modelo) {
      const el = this._el; if (!el) return;
      const { d, m, falado } = this._texto(tipo, modelo);
      el.querySelector('.apres-nome').textContent = d.nome;
      el.querySelector('.apres-var').textContent = m ? m.rotulo : '';
      el.querySelector('.apres-med').textContent = d.peca ? (m && m.w && m.h ? `vão de ${Math.round(m.w * 100)} × ${Math.round(m.h * 100)} cm (L × A)` : '') : (m && m.w ? `${Math.round(m.w * 100)} × ${Math.round(m.d * 100)} × ${Math.round(m.h * 100)} cm (L × P × A)` : '');
      /* [329ª] peça das ferramentas do 2D: "📍 Usar no mapa" escolhe a ferramenta Porta/Janela já com este modelo */
      { const rod = el.querySelector('.apres-rod'), ja = rod && rod.querySelector('[data-a329="usar"]'); if (ja) ja.remove(); if (rod && d.peca && window.UsarPeca329) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.a329 = 'usar'; b.textContent = '📍 Usar no mapa'; b.title = 'Fecha a apresentação e deixa a ferramenta ' + (d.peca.kind === 'porta' ? 'Porta' : 'Janela') + ' do mapa 2D escolhida, já com este modelo: é só clicar numa parede.'; b.onclick = () => { const k = d.peca.kind, t = (this._modelo && pecaDe(this._tipo, this._modelo)) ? pecaDe(this._tipo, this._modelo).tipo : d.peca.tipo; this.fechar(); window.UsarPeca329(k, t); }; rod.insertBefore(b, rod.firstChild); } }
      const tx = d.textos || {};
      el.querySelector('.apres-txt').innerHTML = [tx.r && `<p>${esc(tx.r)}</p>`, m && m.info && `<p>${esc(m.info)}</p>`, tx.u && `<p class="apres-uso"><b>Uso:</b> ${esc(tx.u)}</p>`].filter(Boolean).join('');
      const vars = el.querySelector('.apres-vars'), ms = d.modelos || [];
      el.querySelector('.apres-vars-tit').hidden = ms.length < 2; el.querySelector('.apres-vars-tit').textContent = d.peca ? (d.peca.kind === 'porta' ? 'Modelos de porta' : 'Modelos de janela') : 'Variações';
      vars.innerHTML = ms.length > 1 ? ms.map((x) => `<div role="button" tabindex="0" class="apres-chip${((m && x.id === m.id) || (x.atual && !(m && !String(m.id).startsWith('tipo:')))) ? ' ativo' : ''}${x.tipoFamilia ? ' fam350' : ''}" data-m="${esc(x.id)}" title="${esc(x.w ? Math.round(x.w * 100) + ' × ' + Math.round(x.d * 100) + ' × ' + Math.round(x.h * 100) + ' cm' : '')}">${esc(x.rotulo)}</div>`).join('') : '';
      vars.querySelectorAll('.apres-chip').forEach((b) => { b.onclick = () => { const g = window.getSelection && getSelection(); if (g && !g.isCollapsed && b.contains(g.anchorNode)) return; this.trocar(tipo, b.dataset.m); }; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.trocar(tipo, b.dataset.m); } }; });   /* [375ª B] selecionar o nome não troca a variação */
      try { const at = vars.querySelector('.apres-chip.ativo'); if (at) at.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignora */ }
      this.falar(falado);
    },
    trocar(tipo, modelo) {
      if (modelo && String(modelo).indexOf('tipo:') === 0) { tipo = String(modelo).slice(5); modelo = null; }   /* [350ª] variação = outro tipo da mesma família */
      if ((tipo === 'porta' || tipo === 'janela') && !modelo) modelo = 'ferr:padrao';   /* [329ª] porta/janela "padrão" = o 1º modelo da ferramenta (antes: um bloco maciço) */
      this._tipo = tipo; this._modelo = modelo || null; this._quadros329 = 0;
      this._mostrarInfo(tipo, modelo);
      const est = this._est; if (!est) return;
      const carregando = this._el && this._el.querySelector('.apres-carregando'); if (carregando) { carregando.style.display = 'flex'; carregando.textContent = 'montando o objeto…'; }
      /* [376ª] trocas rápidas (◀ ▶ seguidos): uma montagem por vez e só a última pedida — duas ao mesmo tempo descartavam materiais que a outra ainda compilava */
      const vez = this._vez376 = (this._vez376 || 0) + 1; this._fila376 = (this._fila376 || Promise.resolve()).then(() => new Promise((r) => setTimeout(r, 30))).then(async () => {
        if (vez !== this._vez376 || this._est !== est) return;
        try {
          const pc329 = pecaDe(tipo, modelo);
          await ObjDocs._foto(est, tipo, pc329 ? { peca: pc329, vista: 'tres_quartos' } : { modelo: modelo || undefined, vista: 'tres_quartos' });   /* monta a cena com o objeto e enquadra — [329ª] peça da ferramenta Porta/Janela: a MESMA cena da miniatura */
          const E = est.engine, T = E.THREE, box = new T.Box3(), tmp = new T.Box3(); let achou = false;
          E.scene.updateMatrixWorld(true);
          E._group.traverse((n) => { const pk = n.userData && n.userData.pick; if (!pk || (pk.type !== 'object' && pk.type !== 'porta' && pk.type !== 'janela')) return; tmp.setFromObject(n); if (tmp.isEmpty()) return; if (achou) box.union(tmp); else { box.copy(tmp); achou = true; } });
          if (achou && this._st) {
            const c = box.getCenter(new T.Vector3()), r = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2), fov = E.camera3.fov || 32;
            this._st.alvo = { x: c.x, y: c.y, z: c.z }; this._st.alvo0 = null; this._st.dist = r / Math.sin((fov * Math.PI / 180) / 2) * 1.12; this._st.distMin = r * 0.4; this._st.distMax = this._st.dist * 4;
            E.camera3.near = Math.max(0.005, r * 0.01); E.camera3.far = Math.max(200, this._st.dist * 20); E.camera3.updateProjectionMatrix();
          }
          /* [350ª] "faces, arestas, vértices e triângulos na documentação dos objetos (Acessar modelos)": contados na cena do estúdio */
          try { if (window.MalhaContagem350 && this._el) { /* [361ª] "está aparecendo '📐 NaN faces · NaN arestas · NaN vértices · NaN triângulos'": só entravam na conta os grupos com o 'pick' no PRÓPRIO
     grupo — os objetos detalhados (ObjDet) guardam o pick nas malhas de dentro (o grupo tem odObjId); a lista ficava vazia, a soma virava {} e
     cada número era undefined → NaN. Agora: grupos com odObjId, pick no grupo ou pick em alguma malha de dentro; a soma começa em zero. */
            const temPick = (n) => { let ok = false; n.traverse((x) => { if (!ok && x.userData && x.userData.pick && /^(object|porta|janela|wall)$/.test(x.userData.pick.type)) ok = true; }); return ok; };
            const nos = []; E._group.children.forEach((n) => { const pk = n.userData && n.userData.pick; if ((n.userData && n.userData.odObjId) || (pk && /^(object|porta|janela)$/.test(pk.type)) || temPick(n)) nos.push(n); });
            const soma = nos.reduce((acc, n) => { const c = MalhaContagem350.contar(n); Object.keys(c).forEach((k) => { acc[k] = (acc[k] || 0) + (+c[k] || 0); }); return acc; }, { malhas: 0, vertices: 0, arestas: 0, faces: 0, triangulos: 0 }); let el = this._el.querySelector('.apres-malha350'); if (!el) { el = document.createElement('div'); el.className = 'apres-malha350'; el.style.cssText = 'font-size:12px;opacity:.85;margin:2px 0 6px'; el.title = 'Contagem como no Blender: faces = polígonos, arestas sem as diagonais internas, vértices sem repetição; triângulos = o que a placa de vídeo desenha'; const med = this._el.querySelector('.apres-med'); if (med && med.parentNode) med.parentNode.insertBefore(el, med.nextSibling); } el.textContent = '📐 ' + MalhaContagem350.linha(soma); } } catch (e) { /* ignora */ }
        } catch (e) { console.warn('[Apresentação]', e); }
        try { this._aplicarMalha376(); } catch (e) { console.warn('[376ª] malha', e); }
        if (carregando) carregando.style.display = 'none';
      });
    },
    /* [376ª] "Coloque dois botões para se poder ir para os outros objetos do catálogo. Não as 'VARIAÇÕES', mas sim o seguinte ou anterior item da
       lista na Galeria" — os tipos na ordem da Galeria, respeitando a busca; sem a Galeria aberta, a ordem alfabética do catálogo; dá a volta no fim */
    /* [377ª] "devem servir para avançar de acordo com o que aparece na lista no modo 'Galeria' (onde ficam os renders, 4 renders por linha)": um passo
       por cartão, na ordem da grade (antes pulava de tipo em tipo e só mostrava o primeiro modelo de cada um) */
    _ordem376() {
      const cs = contRaiz && contRaiz.isConnected ? Array.from(contRaiz.querySelectorAll('.gm-card')).filter((c) => c.style.display !== 'none').map((c) => c.dataset.chave) : [];
      if (cs.length > 1) return cs; let ts = [];
      { const V = window.Modelos3DView, ex = window.Icons && Icons._objetosExcluidos, rot = (t) => { try { return V._label(t); } catch (e) { return t; } }; ts = Object.keys(window.OBJECT3D_PROFILES || {}).filter((t) => !(ex && ex.has(t))).map((t) => [t, rot(t)]).sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR')).map((x) => x[0]); }
      return cartoes(ts, (t) => t).map((c) => c.tipo + '|' + (c.modelo || ''));
    },
    _vizinho376(d) {
      const L = this._lista377 && this._lista377.length ? this._lista377 : this._ordem376(); if (!L.length) return; let i = L.indexOf(this._tipo + '|' + (this._modelo || ''));
      if (i < 0) { const def = window.ObjDet && ObjDet.REG && ObjDet.REG[this._tipo]; i = def && def.padrao ? L.indexOf(this._tipo + '|' + def.padrao) : -1; if (i < 0) i = L.findIndex((k) => k.split('|')[0] === this._tipo); }
      i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length; const [t, m] = L[i].split('|'); this._ultimo377 = L[i]; this.trocar(t, m || null);
    },
    /* [376ª] "deve ser possível ativar/desativar os triângulos sobrepondo o modelo, ou apenas a visão wireframe" — uma malha de arame com a MESMA
       geometria de cada peça (nada é duplicado na memória); no modo só malha o material da peça é trocado e volta depois */
    _aplicarMalha376() {
      const el = this._el, est = this._est, modo = this._malha376 || ''; if (el) el.querySelectorAll('[data-a="malha376"]').forEach((b) => { const on = (b.dataset.m === '1' ? 'so' : 'sobre') === modo; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('ativo376', on); });
      if (!est) return; const E = est.engine, T = E.THREE, malhas = [], velhas = []; this._quadros329 = 0;
      E._group.traverse((n) => { if (n.userData && n.userData.arame376) velhas.push(n); }); velhas.forEach((n) => { if (n.parent) n.parent.remove(n); });
      E._group.traverse((n) => { if (n.userData && n.userData.mat376) { n.material = n.userData.mat376; delete n.userData.mat376; } });
      if (!modo) return;
      const fora = new Set(); const doObjeto = (n) => { for (let a = n; a && a !== E._group; a = a.parent) { const u = a.userData; if (u && (u.odObjId || (u.pick && /^(object|porta|janela|wall)$/.test(u.pick.type)))) return true; } return false; };   /* o chão do estúdio fica de fora */
      E._group.traverse((n) => { if (n.isMesh && n.geometry && n.geometry.attributes && n.geometry.attributes.position && !n.isSkinnedMesh && doObjeto(n)) malhas.push(n); });
      const mt = this._matArame376 || (this._matArame376 = { sobre: new T.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), so: new T.MeshBasicMaterial({ color: 0x9be7ff, wireframe: true }) });
      malhas.forEach((n) => { const ms = Array.isArray(n.material) ? n.material : [n.material]; if (ms.every((m) => !m || m.visible === false || m.colorWrite === false || m.opacity === 0)) { fora.add(n); return; }
        if (modo === 'so') { n.userData.mat376 = n.material; n.material = Array.isArray(n.material) ? n.material.map(() => mt.so) : mt.so; return; }
        const w = n.isInstancedMesh ? new T.InstancedMesh(n.geometry, mt.sobre, n.count) : new T.Mesh(n.geometry, mt.sobre); if (n.isInstancedMesh) { w.instanceMatrix = n.instanceMatrix; w.count = n.count; }
        w.userData.arame376 = true; w.userData.semAssar = true; w.castShadow = w.receiveShadow = false; w.renderOrder = 50; w.raycast = () => {}; n.add(w); w.updateMatrixWorld(true); });
    },
    /* [367ª lote 9] com o Interagir aberto, a galeria (2.500+ cartões) continuava montada atrás dele e cada relógio que mede algo na página
       refazia o layout dela (Interagir com a galeria atrás: ~52 ms de JavaScript por quadro; sem ela: ~6 ms). Durante o Interagir a janela de
       modelos fica com content-visibility:hidden (o navegador pula layout e desenho dela, e a rolagem e o estado ficam guardados). */
    _ocultarFundo367(sim) {
      try { document.querySelectorAll('.map2d-acessarmodelos-confinado, #m3dv-galeria').forEach((el) => {
        if (sim) { if (el.dataset.cv367 == null) { el.dataset.cv367 = el.style.contentVisibility || ''; el.style.contentVisibility = 'hidden'; } }
        else if (el.dataset.cv367 != null) { el.style.contentVisibility = el.dataset.cv367; delete el.dataset.cv367; }
      }); } catch (e) { /* ignora */ }
    },
    fechar() {
      this._ocultarFundo367(false);
      this._gen++;
      if (this._raf) cancelAnimationFrame(this._raf); this._raf = 0;
      this.calar();
      if (this._esc) { document.removeEventListener('keydown', this._esc, true); this._esc = null; }
      if (this._est) { try { this._est.dispose(); } catch (e) { /* ignora */ } this._est = null; }
      if (this._el) { this._el.remove(); this._el = null; }
      /* [377ª] quem andou com ◀ ▶ volta para a grade no objeto em que parou */
      const k = this._ultimo377; this._ultimo377 = null; if (k) { let n = 0; const ir = () => { const c = contRaiz && contRaiz.isConnected && Array.from(contRaiz.querySelectorAll('.gm-card')).find((x) => x.dataset.chave === k); if (c) { try { c.scrollIntoView({ block: 'center' }); } catch (e) { /* ignora */ } } else if (contRaiz && contRaiz.isConnected && ++n < 12) setTimeout(ir, 250); }; setTimeout(ir, 60); }
    },
  };
  function css() {
    if (document.getElementById('apres-css')) return;
    const s = document.createElement('style'); s.id = 'apres-css';
    s.textContent = `
.apres-fundo { position:fixed; inset:0; z-index:100000; background:rgba(4,8,14,0.72); display:flex; align-items:center; justify-content:center; padding:16px; }
.apres-caixa { width:min(1100px,100%); height:min(640px,100%); display:flex; background:var(--bg,#151a22); color:var(--text,#e8eaed); border-radius:14px; overflow:hidden; box-shadow:0 18px 60px rgba(0,0,0,0.55); }
.apres-palco { position:relative; flex:1 1 60%; min-width:0; background:#1c2c4a; }
.apres-canvas { width:100%; height:100%; display:block; cursor:grab; touch-action:none; }
.apres-carregando { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#cfe0ff; font-size:13px; pointer-events:none; background:rgba(12,20,36,0.35); }
.apres-ctl { position:absolute; left:10px; bottom:10px; display:flex; align-items:center; gap:8px; color:#dbe7ff; font-size:11.5px; text-shadow:0 1px 2px #000; }
.apres-bt { width:auto; padding:3px 9px; border-radius:7px; border:1px solid rgba(255,255,255,0.3); background:rgba(10,14,22,0.55); color:#fff; cursor:pointer; font-size:13px; }
.apres-ctl .apres-bt { height:30px; box-sizing:border-box; padding:0 9px; display:inline-flex; align-items:center; justify-content:center; line-height:1; white-space:nowrap; flex:none; }
.apres-ctl [data-a="girar"] { width:36px; padding:0; }
.apres-bt.ativo376 { background:#4f8cff; border-color:#4f8cff; }
.apres-info { flex:0 0 min(380px,42%); display:flex; flex-direction:column; padding:14px 16px; overflow:auto; gap:6px; }
.apres-cantos375 { display:flex; flex-direction:column; gap:4px; flex:none; }
.apres-caixa .apres-info, .apres-caixa .apres-info * { user-select:none; -webkit-user-select:none; }
.apres-caixa.apres-sel375 .apres-info, .apres-caixa.apres-sel375 .apres-info * { user-select:text!important; -webkit-user-select:text!important; }
.apres-caixa.apres-sel375 .apres-info p, .apres-caixa.apres-sel375 .apres-nome { cursor:text; }
.apres-caixa.apres-sel375 .apres-chip { cursor:pointer; }
.apres-topo { display:flex; align-items:flex-start; gap:8px; }
.apres-nome { margin:0; flex:1; font-size:19px; line-height:1.2; }
.apres-var { font-weight:600; color:var(--accent,#7aa2f7); }
.apres-med { font-size:12.5px; color:var(--text-dim,#9aa4b2); }
.apres-txt { font-size:13px; line-height:1.5; }
.apres-txt p { margin:6px 0; }
.apres-vars-tit { margin-top:6px; font-size:12px; font-weight:600; color:var(--text-dim,#9aa4b2); text-transform:uppercase; letter-spacing:.04em; }
.apres-vars { display:flex; flex-wrap:wrap; gap:5px; }
.apres-chip { width:auto; padding:3px 9px; border-radius:999px; border:1px solid var(--border,#2a303a); background:var(--bg-elev-2,#1d232d); color:inherit; cursor:pointer; font-size:12px; }
.apres-chip.ativo { border-color:var(--accent,#7aa2f7); background:rgba(122,162,247,0.18); }
.apres-rod { margin-top:auto; padding-top:10px; display:flex; flex-wrap:wrap; gap:8px; align-items:center; border-top:1px solid var(--border,#2a303a); }
.apres-voz { display:flex; align-items:center; gap:5px; font-size:13px; cursor:pointer; }
.apres-voz input { width:auto; margin:0; }
@media (max-width: 720px) { .apres-caixa { flex-direction:column; height:100%; } .apres-palco { flex:0 0 45%; } .apres-info { flex:1 1 auto; } }
`;
    document.head.appendChild(s);
  }
  const abrir0 = Apresentacao.abrir.bind(Apresentacao);
  Apresentacao.abrir = function (t, m) { css(); return abrir0(t, m); };

  function gancho() {
    const V = window.Modelos3DView; if (!V || V._galeriaHook) return !!V;
    V._galeriaHook = true;
    const r0 = V._render;
    V._render = async function () { const r = await r0.apply(this, arguments); try { decorar(this); } catch (e) { console.warn('[Galeria]', e); } return r; };
    const u0 = V.unmount;
    V.unmount = function () { sessao++; visiveis.clear(); if (obs) { obs.disconnect(); obs = null; } setTimeout(liberarEstudio, 50); return u0 ? u0.apply(this, arguments) : undefined; };
    return true;
  }
  if (!gancho()) document.addEventListener('DOMContentLoaded', gancho);
  window.GaleriaModelos = { enfeitarLinha, separarManchadas, novoEm, velaPara, cfgVela, velaHoje, reobservar, soNovos: (v) => { if (v != null) soNovos = !!v; return soNovos; }, cartaoHtml, fotoDe, fundoCfg, fundoAtual, trocarFundo, CACHE, META, cartoes, decorar, modo: ler, definirModo: gravar, limparCache, chaveDe, cfgChao, _visiveis: visiveis, STATS, contagem, layoutGrade, abrirMapaRenders, fotoLote, _pendentes: () => pendentes };
  /* [314ª] apresentação com roteiro "por dentro" (TV/monitor de tubo, rádio, cinematógrafo): o tipo registra em window.ObjDocsEstudos[tipo] um item
     com roteiro: true — a apresentação ganha o botão "🔬 Por dentro (roteiro guiado)", que abre o aparelho funcionando e explica o circuito */
  { const a0 = Apresentacao.abrir;
    Apresentacao.abrir = async function (tipo) {
      const r = await a0.apply(this, arguments);
      try {
        const es = (window.ObjDocsEstudos && window.ObjDocsEstudos[tipo]) || [], rot = es.find((x) => x.roteiro), rod = this._el && this._el.querySelector('.apres-rod');
        if (rot && rod && !rod.querySelector('[data-a314]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.a314 = '1'; b.textContent = '🔬 Por dentro (roteiro guiado)'; b.title = rot.titulo || 'O aparelho aberto, funcionando, com o circuito explicado passo a passo'; b.onclick = (e) => { e.stopPropagation(); this.calar(); rot.abrir({ roteiro: true, voz: this.vozLigada() }); }; rod.insertBefore(b, rod.firstChild); }
      } catch (e) { /* ignora */ }
      return r;
    };
  }
  window.ApresentacaoModelos = Apresentacao;
})();
