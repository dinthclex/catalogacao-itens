/* =====================================================================================================================
 * js/arquivos-app.js — [313ª rodada, 31/10/2026] LER OS PRÓPRIOS ARQUIVOS DO APP (window.ArquivosApp).
 *
 * Pedido (313ª, resumo): onde o app abre o seletor de arquivos/pasta só porque está em file:/// (📦 Exportar versão do app, exemplos da
 * 🎬 Demonstração em assets/exemplos…), quando ele estiver rodando num SERVIDOR deve ler direto, pela lista de arquivos que já está na
 * memória (js/lista-arquivos-app.js), sem perguntar nada.
 *
 *  • servidor (http/https): `ler(caminho)` faz fetch do próprio arquivo; `lista()` é a LISTA_ARQUIVOS_APP (carregada uma vez);
 *  • file:///: o navegador não deixa a página ler a pasta sozinha. Tenta, nesta ordem: XHR (alguns navegadores deixam), a PASTA DO APP
 *    já escolhida antes (o "identificador" da pasta fica guardado no IndexedDB `catalogo-arquivos-app`; o navegador só pergunta de novo
 *    se a permissão tiver caído) e, por último, quem chamou abre o seletor (devolve null).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const BANCO = 'catalogo-arquivos-app', LOJA = 'pastas', CHAVE = 'raizDoApp';
  const servidor = () => /^https?:$/.test(location.protocol);
  const carregarScript = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });

  let listaP = null;
  /** [[caminho, bytes], …] desta cópia do app (vazia se a lista não existir) */
  function lista() {
    if (window.LISTA_ARQUIVOS_APP && Array.isArray(window.LISTA_ARQUIVOS_APP.arquivos)) return Promise.resolve(window.LISTA_ARQUIVOS_APP.arquivos);
    if (!listaP) listaP = carregarScript('js/lista-arquivos-app.js').catch(() => null).then(() => (window.LISTA_ARQUIVOS_APP && window.LISTA_ARQUIVOS_APP.arquivos) || []);
    return listaP;
  }
  async function existe(caminho) { const l = await lista(); return !l.length || l.some(([p]) => p === caminho); }

  /* ── pasta do app guardada (file:///, só navegadores com showDirectoryPicker) ── */
  function banco() {
    return new Promise((ok, ko) => { try { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(LOJA)) r.result.createObjectStore(LOJA); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } });
  }
  async function pastaGuardada() {
    try { const db = await banco(); return await new Promise((ok) => { const t = db.transaction(LOJA, 'readonly').objectStore(LOJA).get(CHAVE); t.onsuccess = () => ok(t.result || null); t.onerror = () => ok(null); }); } catch (e) { return null; }
  }
  async function guardarPasta(h) {
    try { const db = await banco(); await new Promise((ok) => { const t = db.transaction(LOJA, 'readwrite'); t.objectStore(LOJA).put(h, CHAVE); t.oncomplete = ok; t.onerror = ok; }); return true; } catch (e) { return false; }
  }
  /** permissão de leitura da pasta guardada; `pedir` só funciona dentro de um clique */
  async function permissao(h, pedir) {
    try {
      if (!h || !h.queryPermission) return false;
      if ((await h.queryPermission({ mode: 'read' })) === 'granted') return true;
      return pedir ? (await h.requestPermission({ mode: 'read' })) === 'granted' : false;
    } catch (e) { return false; }
  }
  async function arquivoNaPasta(h, caminho) {
    let d = h; const partes = caminho.split('/').filter(Boolean), nome = partes.pop();
    for (const p of partes) d = await d.getDirectoryHandle(p);
    return d.getFileHandle(nome);
  }
  /** a pasta escolhida é a do app? (tem index.html e js/modulos-app.js) */
  async function ehRaiz(h) { try { await arquivoNaPasta(h, 'index.html'); await arquivoNaPasta(h, 'js/modulos-app.js'); return true; } catch (e) { return false; } }

  function xhr(caminho) {
    return new Promise((ok) => {
      try { const x = new XMLHttpRequest(); x.open('GET', caminho); x.responseType = 'arraybuffer'; x.onload = () => ok(x.response && x.response.byteLength ? new Uint8Array(x.response) : null); x.onerror = () => ok(null); x.send(); } catch (e) { ok(null); }
    });
  }

  /** bytes de um arquivo do app (Uint8Array) ou null se não deu para ler sem perguntar. opc.pedir = pode pedir permissão (num clique). */
  async function lerBytes(caminho, opc) {
    opc = opc || {};
    caminho = String(caminho).replace(/^\.?\//, '');
    if (servidor()) { const r = await fetch(caminho, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status + ' — ' + caminho); return new Uint8Array(await r.arrayBuffer()); }
    const b = await xhr(caminho); if (b) return b;
    const h = await pastaGuardada();
    if (h && (await permissao(h, !!opc.pedir))) { try { const f = await (await arquivoNaPasta(h, caminho)).getFile(); return new Uint8Array(await f.arrayBuffer()); } catch (e) { /* não está nessa pasta */ } }
    return null;
  }
  async function lerTexto(caminho, opc) { const b = await lerBytes(caminho, opc); return b ? new TextDecoder('utf-8').decode(b) : null; }
  async function lerJson(caminho, opc) { const t = await lerTexto(caminho, opc); return t == null ? null : JSON.parse(t); }

  window.ArquivosApp = { servidor, lista, existe, lerBytes, lerTexto, lerJson, pastaGuardada, guardarPasta, permissao, ehRaiz, arquivoNaPasta };
})();
