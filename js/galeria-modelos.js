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
    const c = (window.MapConfig && MapConfig._cache) || {};
    const mundo = c.chaoMundo3D || 'referencia', tipo = c.tipoChao3D || 'tabuas';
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
      if (D) { const m = D.modelos && (D.modelos[modelo] || D.modelos[D.padrao]) || {}; s += (m.build ? String(m.build) : '') + JSON.stringify(m, (kk, v) => (typeof v === 'function' ? undefined : v)) + '|' + (D._arq361 || '') + ':' + tamanhoArq(D._arq361 || ''); }
      else { const T = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(tipo); if (T && T.buildMesh3D) s += String(T.buildMesh3D); }
    } catch (e) { /* ignora */ }
    s += '|' + (MODELOS_REFEITOS[tipo] || '');
    const h = hashTxt(s); _fp.set(k, h); return h;
  }
  const chaveDe = (tipo, modelo) => tipo + '|' + (modelo || '') + '|' + cfgChao().chave + '|' + VER + '|' + impressao(tipo, modelo);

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
    if (estudio) return estudio;
    if (!estudioP) {
      if (!window.ObjDocs || !ObjDocs._criarEstudio) throw new Error('estúdio 3D indisponível');
      estudioP = ObjDocs._criarEstudio(360, 240, { chaoDoMapa: true }).then((e) => { estudio = e; estudioP = null; return e; }, (err) => { estudioP = null; throw err; });
    }
    return estudioP;
  }
  function liberarEstudio() { if (estudio && !ocupado) { try { estudio.dispose(); } catch (e) { /* ignora */ } estudio = null; } }
  const respirar = () => new Promise((r) => { if (window.requestIdleCallback) requestIdleCallback(() => r(), { timeout: 60 }); else setTimeout(r, 0); });
  function pintar(el, url) {
    el.dataset.feito = '1';
    const box = el.querySelector('.gm-img');
    if (box) box.innerHTML = url ? '<img alt="" src="' + url + '" decoding="async" style="width:100%;height:100%;object-fit:cover;display:block">' : '<span style="font-size:11px;color:var(--text-dim)">sem imagem 3D</span>';
  }
  function marcarSobDemanda(el) {
    const b = el.querySelector('.gm-img'); if (!b || b.querySelector('.gm-render')) return;
    b.innerHTML = '<span style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:0 8px"><span>objeto grande: renderiza só quando pedir (leva alguns segundos)</span><button type="button" class="gm-render" style="width:auto;padding:3px 10px;border-radius:7px;border:1px solid rgba(255,255,255,.4);background:rgba(10,14,22,.6);color:#fff;cursor:pointer;font-size:12px">▶ Renderizar</button></span>';
  }
  /** Próximo cartão: só entre os VISÍVEIS; o mais perto do centro da área visível; os pesados por último. */
  function proximo() {
    let melhor = null, nota = Infinity;
    const vh = window.innerHeight || 800, cy = vh / 2;
    visiveis.forEach((el) => {
      if (!el.isConnected || el.dataset.feito || el.style.display === 'none') { visiveis.delete(el); return; }
      { const [t0, m0] = el.dataset.chave.split('|'); if (!el.dataset.pedido && sobDemanda(t0, m0)) { marcarSobDemanda(el); return; } }   /* [224ª] */
      const r = el.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40) return;   /* saiu de vez da tela */
      const base = el.dataset.chave.split('|').slice(0, 2).join('|'), tipo = base.split('|')[0];
      const pesado = PESADOS[tipo] || (META.get(base) || 0) > 1500;
      const n = Math.abs((r.top + r.bottom) / 2 - cy) + (pesado ? 1e5 : 0);
      if (n < nota) { nota = n; melhor = el; }
    });
    return melhor;
  }
  async function processar() {
    if (ocupado) return; ocupado = true;
    const minha = sessao;
    try {
      let el;
      while (minha === sessao && (el = proximo())) {
        const [tipo, modelo] = el.dataset.chave.split('|'), k = chaveDe(tipo, modelo);
        let url = CACHE.get(k) || null;
        if (!url) {
          const t0 = performance.now();
          try { const est = await garantirEstudio(), pc = pecaDe(tipo, modelo); url = await ObjDocs._foto(est, tipo, pc ? { peca: pc, vista: 'tres_quartos' } : { modelo: modelo || undefined, vista: 'tres_quartos' }); } catch (e) { console.warn('[Galeria] render', k, e); url = null; }
          const ms = Math.round(performance.now() - t0);
          META.set(tipo + '|' + (modelo || ''), ms);
          if (url) { CACHE.set(k, url); guardar(k, url, ms); }
        }
        if (minha !== sessao) break;
        pintar(el, url); visiveis.delete(el);
        await respirar();
      }
    } finally { ocupado = false; }
  }
  async function observar(cont) {
    contRaiz = cont;
    if (obs) obs.disconnect();
    visiveis.clear();
    const todos = Array.from(cont.querySelectorAll('.gm-card')).filter((el) => !el.dataset.feito);
    /* 1º: o que já está em memória; 2º: o que está guardado no navegador (uma leitura só, em lote) */
    const faltam = [];
    todos.forEach((el) => { const [t, m] = el.dataset.chave.split('|'); const u = CACHE.get(chaveDe(t, m)); if (u) pintar(el, u); else faltam.push(el); });
    const minha = sessao;
    if (faltam.length) {
      const lidos = await lerVarios(faltam.map((el) => { const [t, m] = el.dataset.chave.split('|'); return chaveDe(t, m); }));
      if (minha !== sessao) return;
      faltam.forEach((el) => { const [t, m] = el.dataset.chave.split('|'), k = chaveDe(t, m), u = lidos.get(k); if (u) { CACHE.set(k, u); pintar(el, u); } });
    }
    const resto = todos.filter((el) => !el.dataset.feito);
    if (typeof IntersectionObserver === 'undefined') { resto.forEach((el) => visiveis.add(el)); processar(); return; }
    obs = new IntersectionObserver((ents) => {
      ents.forEach((en) => { if (en.isIntersecting && !en.target.dataset.feito) visiveis.add(en.target); else visiveis.delete(en.target); });
      processar();
    }, { root: null, rootMargin: '120px 0px' });
    resto.forEach((el) => obs.observe(el));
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
    return '<div class="gm-barra" style="display:flex;gap:8px;align-items:center;margin:8px 0 10px;flex-wrap:wrap"><input type="search" id="gm-busca" class="gm-busca-campo" placeholder="🔎 Buscar objeto ou variação…" title="Filtra as imagens pelo nome do objeto, da variação ou do tipo" value="' + esc(ultimaBusca) + '" style="flex:1;min-width:160px"><span id="gm-conta" style="font-size:12px;color:var(--text-dim)">' + lista.length + ' modelos</span>'
      + '<span style="font-size:11.5px;color:var(--text-dim)" title="As renderizações usam o mesmo chão do Ver em 3D (Configurações 3D → Chão do mundo / Tipo de chão)">cenário: ' + esc(ch.texto) + '</span>'
      + '<button type="button" class="btn secondary sm" id="gm-refazer" title="Apaga as imagens guardadas neste navegador e renderiza de novo o que estiver na tela">🔄 Renderizar de novo</button></div>'
      + '<div id="gm-grade" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">'
      + lista.map((c) => '<div class="gm-card" role="button" tabindex="0" data-chave="' + esc(c.tipo + '|' + (c.modelo || '')) + '" data-busca="' + esc((c.titulo + ' ' + c.sub + ' ' + c.tipo + ' ' + (c.modelo || '') + (window.FamiliasObjetos350 ? FamiliasObjetos350.chaveExtra(c.tipo) : '')).toLowerCase()) + '" title="' + esc(c.sub) + '" style="position:relative;text-align:left;padding:0;border:1px solid var(--border, rgba(127,127,127,0.3));border-radius:10px;overflow:hidden;background:var(--panel, rgba(127,127,127,0.06));color:inherit;cursor:pointer;display:flex;flex-direction:column;contain:content">'
        + '<div class="gm-img" style="aspect-ratio:3/2;width:100%;background:linear-gradient(#7ea7dd,#1c2c4a 55%,#16223a);display:flex;align-items:center;justify-content:center;font-size:11px;color:#cfe0ff">' + (SEM_RENDER[c.tipo] && !pecaDe(c.tipo, c.modelo) ? '<span>gerado pela ferramenta do 2D</span>' : '<span>renderizando…</span>') + '</div>'
        + '<button type="button" class="gm-apres" title="Apresentação: objeto 3D girando, informações e variações (com leitura por voz)" style="position:absolute;top:6px;right:6px;width:auto;padding:2px 7px;border-radius:7px;border:1px solid rgba(255,255,255,0.35);background:rgba(10,14,22,0.6);color:#fff;font-size:12px;cursor:pointer">🎬</button>'
        + '<div style="padding:6px 8px 8px"><div style="font-weight:600;font-size:12.5px;line-height:1.25">' + esc(c.titulo) + '</div><div style="font-size:11.5px;line-height:1.3;color:var(--text-dim);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(c.sub) + '</div>' + (c.medidas ? '<div style="font-size:11px;color:var(--text-dim);margin-top:2px">' + esc(c.medidas) + '</div>' : '') + '</div></div>').join('')
      + '</div>';
  }
  function abrirGrande(view, tipo, modelo, titulo, sub) {
    const ch = cfgChao();
    const fundo = document.createElement('div');
    fundo.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;padding:16px';
    fundo.innerHTML = '<div style="background:var(--bg, #1b1f27);color:var(--text, #e8eaed);border-radius:12px;max-width:min(980px,100%);width:100%;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,0.5)">'
      + '<div class="gm-big" style="aspect-ratio:3/2;width:100%;background:#1c2c4a;display:flex;align-items:center;justify-content:center;color:#cfe0ff;font-size:12px">renderizando…</div>'
      + '<div style="padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><b>' + esc(titulo) + '</b><div style="font-size:12px;color:var(--text-dim)">' + esc(sub) + '</div>'
      + '<div class="gm-legenda" style="font-size:11.5px;color:var(--text-dim);margin-top:2px">Renderização no estúdio 3D — perspectiva 3/4, ' + esc(ch.texto) + ' (o mesmo chão do Ver em 3D)</div></div>'
      + '<button type="button" class="btn secondary sm" id="gm-apres-g">🎬 Apresentação</button><button type="button" class="btn secondary sm" id="gm-ver">👁️ Ver em 3D</button><button type="button" class="btn secondary sm" id="gm-doc">📘 Documentação</button><button type="button" class="btn sm" id="gm-fechar">✕ Fechar</button></div></div>';
    document.body.appendChild(fundo);
    const fechar = () => fundo.remove();
    fundo.addEventListener('pointerdown', (e) => { if (e.target === fundo) fechar(); });
    fundo.querySelector('#gm-fechar').onclick = fechar;
    fundo.querySelector('#gm-ver').onclick = async () => { fechar(); view._modeloVer = pecaDe(tipo, modelo) ? null : (modelo || null); try { await view._abrirVisualizador(tipo, 'detalhado'); } catch (e) { console.warn(e); } finally { view._modeloVer = null; } };
    fundo.querySelector('#gm-doc').onclick = () => { fechar(); if (window.ObjDocs) ObjDocs.abrir(tipo); };
    fundo.querySelector('#gm-apres-g').onclick = () => { fechar(); Apresentacao.abrir(tipo, modelo); };   /* [329ª] as peças das ferramentas Porta/Janela também (antes: null = o modelo padrão) */
    if (window.ObjDocs && ObjDocs._criarEstudio && (!SEM_RENDER[tipo] || pecaDe(tipo, modelo))) {
      (async () => { let url = null; try { const est = await ObjDocs._criarEstudio(960, 640, { chaoDoMapa: true }); try { const pc = pecaDe(tipo, modelo); url = await ObjDocs._foto(est, tipo, pc ? { peca: pc, vista: 'tres_quartos' } : { modelo: modelo || undefined, vista: 'tres_quartos' }); } finally { est.dispose(); } } catch (e) { url = null; }
        const b = fundo.querySelector('.gm-big'); if (b) b.innerHTML = url ? '<img alt="" src="' + url + '" style="width:100%;height:100%;object-fit:contain;display:block">' : 'sem imagem 3D'; })();
    }
  }

  /** Injeta os botões Lista/Galeria (e o 🎬 da lista) e monta a galeria quando for o modo escolhido. */
  function decorar(view) {
    const cont = view._container; if (!cont) return;
    const bar = cont.querySelector('.modelos3d-toolbar'), lista = cont.querySelector('#m3dv-list'); if (!bar || !lista) return;
    sessao++; visiveis.clear(); if (obs) { obs.disconnect(); obs = null; }
    const modo = ler();
    const sw = document.createElement('span'); sw.className = 'gm-modo'; sw.style.cssText = 'display:inline-flex;gap:0;margin-left:auto';
    sw.innerHTML = '<button type="button" class="btn ' + (modo === 'lista' ? '' : 'secondary') + ' sm" data-modo="lista" title="Lista com os níveis de cada modelo (editar, ver em 3D, restaurar)">📋 Lista</button><button type="button" class="btn ' + (modo === 'galeria' ? '' : 'secondary') + ' sm" data-modo="galeria" title="Cada objeto e cada variação renderizados num cenário à parte">🖼️ Galeria</button>';
    bar.appendChild(sw);
    sw.querySelectorAll('button').forEach((b) => { b.onclick = () => { gravar(b.dataset.modo); view._render(); }; });
    /* [223ª] botão de apresentação em cada objeto da LISTA (ao lado da documentação) */
    lista.querySelectorAll('.m3dv-docs[data-tipo]').forEach((bd) => {
      if (bd.parentNode.querySelector('.m3dv-apres[data-tipo="' + CSS.escape(bd.dataset.tipo) + '"]')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = (bd.className || '').replace('m3dv-docs', 'm3dv-apres'); b.dataset.tipo = bd.dataset.tipo;
      b.textContent = '🎬 Apresentação'; b.title = 'Objeto 3D girando, informações e variações (com leitura por voz)';
      b.onclick = () => Apresentacao.abrir(bd.dataset.tipo, null);
      bd.insertAdjacentElement('afterend', b);
    });
    if (modo !== 'galeria') { buscaDaLista(lista, view); return; }
    /* galeria no lugar da lista */
    const tipos = Array.from(lista.querySelectorAll('.modelos3d-nivel[data-nivel="detalhado"]')).map((n) => n.dataset.tipo).filter((t, i, a) => a.indexOf(t) === i);
    const listaC = cartoes(tipos, (t) => view._label(t));
    lista.style.display = 'none';
    const g = document.createElement('div'); g.id = 'm3dv-galeria'; g.innerHTML = htmlGaleria(listaC);
    lista.parentNode.insertBefore(g, lista);
    const busca = g.querySelector('#gm-busca'), conta = g.querySelector('#gm-conta');
    const filtrarGaleria = () => { ultimaBusca = busca.value; const q = busca.value.trim().toLowerCase(); let n = 0; g.querySelectorAll('.gm-card').forEach((c) => { const ok = !q || (window.FamiliasObjetos350 ? FamiliasObjetos350.casa(q, c.dataset.busca) : c.dataset.busca.indexOf(q) >= 0); c.style.display = ok ? '' : 'none'; if (ok) n++; }); conta.textContent = n + ' modelos'; observar(g); };
    busca.addEventListener('input', filtrarGaleria);
    if (busca.value) filtrarGaleria();
    g.querySelector('#gm-refazer').onclick = async () => { await limparCache(); g.querySelectorAll('.gm-card').forEach((c) => { const [t, m] = c.dataset.chave.split('|'); if (SEM_RENDER[t] && !pecaDe(t, m)) return; delete c.dataset.feito; const b = c.querySelector('.gm-img'); if (b) b.innerHTML = '<span>renderizando…</span>'; }); observar(g); };
    g.addEventListener('click', (ev) => {
      const card = ev.target.closest('.gm-card'); if (!card) return;
      const [t, m] = card.dataset.chave.split('|');
      if (ev.target.closest('.gm-apres')) { ev.stopPropagation(); Apresentacao.abrir(t, m || null); return; }   /* [329ª] a Apresentação mostra o mesmo da miniatura */
      if (ev.target.closest('.gm-render')) { ev.stopPropagation(); card.dataset.pedido = '1'; const b = card.querySelector('.gm-img'); if (b) b.innerHTML = '<span>renderizando…</span>'; visiveis.add(card); processar(); return; }   /* [224ª] */
      const it = listaC.find((x) => x.tipo === t && (x.modelo || '') === m) || { titulo: t, sub: '' };
      abrirGrande(view, t, m || null, it.titulo, it.sub);
    });
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.classList.contains('gm-card')) ev.target.click(); });
    g.querySelectorAll('.gm-card').forEach((c) => { const [t, m] = c.dataset.chave.split('|'); if (SEM_RENDER[t] && !pecaDe(t, m)) c.dataset.feito = '1'; });
    observar(g);
  }

  /** [253ª] caixa de busca no modo Lista: filtra as linhas (.modelos3d-row) pelo nome mostrado e pelo tipo interno */
  function buscaDaLista(lista, view) {
    if (!lista || !lista.parentNode || lista.parentNode.querySelector('#gm-busca-lista')) return;
    /* [325ª] linhas Porta / Janela: os modelos das ferramentas do 2D aparecem como etiquetas (clique = imagem 3D) e entram na busca */
    lista.querySelectorAll(':scope > .modelos3d-row').forEach((r) => {
      const d = r.querySelector('[data-tipo]'), t = d && d.dataset.tipo; if ((t !== 'porta' && t !== 'janela') || r.querySelector('.gm-ferr325')) return;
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
    if (FO) linhas.forEach((r) => { const d = r.querySelector('[data-tipo]'), t = r.querySelector('.modelos3d-row-head .t'); const rn = d && FO.rotuloNumerado(d.dataset.tipo); if (rn && t && !t.querySelector('.fam350')) { const sp = document.createElement('span'); sp.className = 'fam350'; sp.textContent = rn; sp.title = 'Número deste modelo na família (os mesmos números nas Variações da apresentação)'; sp.style.cssText = 'margin-left:6px;font-size:11px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,.18);border:1px solid rgba(56,189,248,.5);white-space:nowrap'; t.appendChild(sp); } });
    const chave = (r) => { const t = r.querySelector('.modelos3d-row-head .t'), d = r.querySelector('[data-tipo]'), f = r.querySelector('.gm-ferr325'); return ((t ? t.textContent : '') + ' ' + (d ? d.dataset.tipo : '') + ' ' + (f ? f.textContent : '') + (FO && d ? FO.chaveExtra(d.dataset.tipo) : '')).toLowerCase(); };
    const chaves = linhas.map(chave);
    const filtrar = () => { ultimaBusca = inp.value; const q = inp.value.trim().toLowerCase(); let n = 0; linhas.forEach((r, i) => { const ok = !q || (FO ? FO.casa(q, chaves[i]) : chaves[i].indexOf(q) >= 0); r.style.display = ok ? '' : 'none'; if (ok) n++; }); conta.textContent = n + (n === 1 ? ' objeto' : ' objetos'); };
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
      const rn = fam.length && FamiliasObjetos350.rotuloNumerado(tipo), mods0 = (d0.modelos || []).map((x, i) => (rn && (d0.modelos || []).length > 1 && !/^Gabinete \d|^Monitor \d|^Teclado \d|^Mouse \d/.test(x.rotulo || '') ? Object.assign({}, x, { rotulo: rn + '.' + (i + 1) + ' — ' + x.rotulo }) : x));
      const d = fam.length ? Object.assign({}, d0, { nome: (rn ? rn + ' · ' : '') + d0.nome, modelos: mods0.concat(fam.filter((x) => !x.atual || !(d0.modelos || []).length)) }) : d0;
      const m = (d.modelos || []).find((x) => x.id === modelo) || (d.modelos || []).find((x) => x.padrao) || null;
      const med = m && m.w ? `${Math.round(m.w * 100)} por ${Math.round(m.d * 100)} por ${Math.round(m.h * 100)} centímetros` : '';
      const partes = [d.nome + (m ? ', ' + m.rotulo : '') + '.', med ? 'Medidas: ' + med + ' (largura, profundidade e altura).' : '', d.textos && d.textos.r, m && m.info, d.textos && d.textos.u, (d.modelos || []).length > 1 ? `Este objeto tem ${(d.modelos || []).length} variações.` : ''];
      return { d, m, falado: partes.filter(Boolean).join(' ') };
    },
    async abrir(tipo, modelo) {
      this.fechar();
      const gen = ++this._gen;
      const el = document.createElement('div'); el.className = 'apres-fundo'; this._el = el;
      el.innerHTML = `<div class="apres-caixa" role="dialog" aria-label="Apresentação do objeto">
        <div class="apres-palco"><canvas class="apres-canvas"></canvas><div class="apres-carregando">preparando o estúdio 3D…</div>
          <div class="apres-ctl"><button type="button" class="apres-bt" data-a="girar" title="Pausar/retomar o giro">⏸</button><span class="apres-dica">arraste para girar · roda para aproximar</span><button type="button" class="apres-bt" data-a="interagir" title="Câmera do personagem: andar em volta e interagir com o objeto como no Ver em 3D completo. O botão ↩ Voltar retorna para cá, com a mesma vista e variação.">🕹️ Interagir</button></div></div>
        <div class="apres-info">
          <div class="apres-topo"><h3 class="apres-nome"></h3><button type="button" class="apres-bt" data-a="fechar" title="Fechar (Esc)">✕</button></div>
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
      cb.onchange = () => { this.definirVoz(cb.checked); if (cb.checked) this.falar(this._texto(this._tipo, this._modelo).falado); };
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]'); if (e.target === el) { this.fechar(); return; } if (!a) return;
        if (a.dataset.a === 'fechar') this.fechar();
        else if (a.dataset.a === 'interagir') { if (window.InteragirObjeto) InteragirObjeto.abrir({ tipo: this._tipo, modelo: this._modelo, esconder: [this._el], pausar: () => { this._pausado = true; this.calar(); }, retomar: () => { this._pausado = false; } }); }   /* [224ª] */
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
      canvas.width = w; canvas.height = h; this._ctx2d = canvas.getContext('2d');
      this._st = { yaw: 0.7, pitch: 0.32, dist: 3, alvo: { x: 0, y: 0.4, z: 0 }, auto: true, arr: false, lx: 0, ly: 0 };
      const st = this._st;
      canvas.addEventListener('pointerdown', (e) => { st.arr = true; st.lx = e.clientX; st.ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ } });
      canvas.addEventListener('pointermove', (e) => { if (!st.arr) return; st.yaw -= (e.clientX - st.lx) * 0.008; st.pitch = Math.max(-0.2, Math.min(1.35, st.pitch + (e.clientY - st.ly) * 0.008)); st.lx = e.clientX; st.ly = e.clientY; });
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
        try { E._presentFrame(); this._ctx2d.drawImage(this._est.canvas, 0, 0, w, h); } catch (e) { /* ignora um quadro */ }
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
      vars.innerHTML = ms.length > 1 ? ms.map((x) => `<button type="button" class="apres-chip${((m && x.id === m.id) || (x.atual && !(m && !String(m.id).startsWith('tipo:')))) ? ' ativo' : ''}${x.tipoFamilia ? ' fam350' : ''}" data-m="${esc(x.id)}" title="${esc(x.w ? Math.round(x.w * 100) + ' × ' + Math.round(x.d * 100) + ' × ' + Math.round(x.h * 100) + ' cm' : '')}">${esc(x.rotulo)}</button>`).join('') : '';
      vars.querySelectorAll('.apres-chip').forEach((b) => { b.onclick = () => this.trocar(tipo, b.dataset.m); });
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
      setTimeout(async () => {
        try {
          const pc329 = pecaDe(tipo, modelo);
          await ObjDocs._foto(est, tipo, pc329 ? { peca: pc329, vista: 'tres_quartos' } : { modelo: modelo || undefined, vista: 'tres_quartos' });   /* monta a cena com o objeto e enquadra — [329ª] peça da ferramenta Porta/Janela: a MESMA cena da miniatura */
          const E = est.engine, T = E.THREE, box = new T.Box3(), tmp = new T.Box3(); let achou = false;
          E.scene.updateMatrixWorld(true);
          E._group.traverse((n) => { const pk = n.userData && n.userData.pick; if (!pk || (pk.type !== 'object' && pk.type !== 'porta' && pk.type !== 'janela')) return; tmp.setFromObject(n); if (tmp.isEmpty()) return; if (achou) box.union(tmp); else { box.copy(tmp); achou = true; } });
          if (achou && this._st) {
            const c = box.getCenter(new T.Vector3()), r = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2), fov = E.camera3.fov || 32;
            this._st.alvo = { x: c.x, y: c.y, z: c.z }; this._st.dist = r / Math.sin((fov * Math.PI / 180) / 2) * 1.12; this._st.distMin = r * 0.4; this._st.distMax = this._st.dist * 4;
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
        if (carregando) carregando.style.display = 'none';
      }, 30);
    },
    fechar() {
      this._gen++;
      if (this._raf) cancelAnimationFrame(this._raf); this._raf = 0;
      this.calar();
      if (this._esc) { document.removeEventListener('keydown', this._esc, true); this._esc = null; }
      if (this._est) { try { this._est.dispose(); } catch (e) { /* ignora */ } this._est = null; }
      if (this._el) { this._el.remove(); this._el = null; }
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
.apres-info { flex:0 0 min(380px,42%); display:flex; flex-direction:column; padding:14px 16px; overflow:auto; gap:6px; }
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
  window.GaleriaModelos = { CACHE, META, cartoes, decorar, modo: ler, definirModo: gravar, limparCache, chaveDe, cfgChao, _visiveis: visiveis };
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
