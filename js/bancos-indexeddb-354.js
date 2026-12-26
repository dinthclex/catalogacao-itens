/* js/bancos-indexeddb-354.js — [354ª] lote C: os bancos do app no navegador (IndexedDB), reimportar mapas excluídos, lista de mapas viva e as 3 datas
 * de cada mapa (window.Bancos354).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Ao importar um arquivo .json com vários mapas e, depois, fui excluindo um a um [...] tentei importar o mesmo arquivo, porém os mapas não
 *    apareceram na lista [...] '🗑️ 26 mapa(s) deste arquivo tinham sido excluídos e não voltaram' [...] Isto não pode ser um empecilho para
 *    importar o mesmo arquivo com os mesmos mapas excluídos anteriormente."
 *  • "No app, deve ter algum jeito de acessar todos os bancos do IndexedDB disponíveis para o app (o equivalente a apertar F12, ir em Aplicativo e,
 *    depois, em IndexedDB) [...] como uma janela de controle à parte. Nessa janela deve ter o controle para excluir os bancos um a um com aviso e
 *    janela de confirmação para cada um, inclusive excluir tudo [...] Certificar-se de já ter feito o backup [...] Até a explicação de como acessar
 *    pela janela do navegador. Isso pode ser um problema para quando o app é acessado por um celular".
 *  • "Ao excluir, na verdade só é desvinculado do app, mas continua no navegador. Deve ter algum jeito de retomar esses bancos com os mapas,
 *    observar a lista disponível, podendo escolher recuperar tudo ou só algum ou alguns."
 *  • "ao importar um novo arquivo, deve atualizar a lista, mesmo se a janela da lista de mapas já estiver aberta"; "Na janela da lista de mapas,
 *    deve ter a quantidade de mapas listados."
 *  • "assim como nos patrimônios há 3 datas ('Criado originalmente em' [...], 'Modificado em' e 'Última consulta'), certifique-se de que cada mapa
 *    tem essas 3 datas. Mesmo quando vários mapas são importados e exportados juntos em um mesmo arquivo".
 *
 * O QUE ESTAVA ACONTECENDO
 *  • Mapa excluído deixa uma "lápide" (o id dele) — é assim desde a 243ª para que um mapa apagado não volte sozinho por sincronização ou backup
 *    automático. Só que a importação feita À MÃO, de um arquivo com vários mapas, também respeitava a lápide (só voltava importando um arquivo com
 *    um mapa só). Agora, na importação feita pela pessoa, aparece a lista dos excluídos com caixas marcadas: "♻️ Trazer de volta" (padrão) ou
 *    "Deixar de fora". Importações automáticas continuam respeitando a lápide.
 *  • Os vários "catalogacao_itens_db_<número>" do F12: "⚙️ Configurações de fábrica" cria um banco NOVO (sufixo com a data) e o antigo fica no
 *    navegador, sem ser apagado — por segurança, ele guarda o que havia antes. Esta janela lista todos, mostra quantos mapas/patrimônios/fotos cada
 *    um tem, recupera mapas escolhidos (ou baixa o banco inteiro como backup .json, que entra pela importação normal) e exclui com confirmação.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Bancos354) return;
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PREFIXO = 'catalogacao_itens_db';
  const atualNome = () => PREFIXO + (function () { try { return localStorage.getItem('catalogo_db_sufixo') || ''; } catch (e) { return ''; } })();
  const dataBR = (iso) => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
  const quandoDoNome = (nome) => { const m = /_(\d{12,14})$/.exec(nome); if (!m) return ''; const d = new Date(+m[1]); return isNaN(d) ? '' : 'criado em ' + d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };

  /* ───────── IndexedDB cru ───────── */
  const req = (r) => new Promise((ok, er) => { r.onsuccess = () => ok(r.result); r.onerror = () => er(r.error); });
  function abrir(nome) {
    return new Promise((ok, er) => {
      const r = indexedDB.open(nome); let novo = false;
      r.onupgradeneeded = () => { novo = true; };   /* não existia: abriu vazio (versão 1) — descarta */
      r.onsuccess = () => { const db = r.result; if (novo) { db.close(); try { indexedDB.deleteDatabase(nome); } catch (e) { /* ignora */ } er(new Error('banco não existe')); } else ok(db); };
      r.onerror = () => er(r.error); r.onblocked = () => er(new Error('banco ocupado em outra aba'));
    });
  }
  /* [361ª] "Verifique se há alguma possibilidade de os bancos não aparecerem por alguma situação (sobrecarga ou outra coisa)": havia 3 jeitos de a
     lista não aparecer ou faltar banco — (1) indexedDB.databases() sem resposta (navegador ocupado/sobrecarregado) deixava a janela esperando
     para sempre; (2) um banco "preso" (aberto em outra aba fazendo atualização de versão: o open fica pendurado, sem onblocked) travava o laço
     inteiro, um banco por vez; (3) navegadores sem indexedDB.databases() mostravam só o banco atual. Agora: tempo-limite de 4 s na listagem e em
     cada banco (o banco aparece como "⏳ sem resposta — ocupado?" em vez de sumir), e os nomes já vistos ficam guardados (localStorage
     'bancos361') para aparecerem mesmo quando a listagem do navegador falhar. */
  /* [362ª] "Se deve ter tempo limite e qual o tempo deve ser configurável" e "uma opção para mostrar apenas os bancos do app": preferências da
     janela por aparelho (localStorage 'bancos362'): { limite: true, seg: 4, soApp: false }. Sem tempo-limite, a janela espera o navegador
     responder o quanto for preciso. */
  const CFG362 = () => { try { return Object.assign({ limite: true, seg: 4, soApp: false }, JSON.parse(localStorage.getItem('bancos362') || '{}')); } catch (e) { return { limite: true, seg: 4, soApp: false }; } };
  const setCfg362 = (o) => { try { localStorage.setItem('bancos362', JSON.stringify(Object.assign(CFG362(), o))); } catch (e) { /* ignora */ } };
  const msLimite = () => { const c = CFG362(); return c.limite ? Math.max(1, Math.min(120, +c.seg || 4)) * 1000 : 0; };
  const segTxt = () => { const ms = msLimite(); return ms ? (ms / 1000) + ' s' : 'sem limite'; };
  const comLimite = (p, ms, padrao) => { const lim = msLimite(); if (!lim) return p; return Promise.race([p, new Promise((ok) => setTimeout(() => ok(padrao), lim))]); };
  const PENDENTES = new Set();   /* [v1249] exclusões que o navegador ainda não concluiu (bloqueadas por outra aba) */
  const MSG_PEND = '🗑️ exclusão pendente — o banco ainda está aberto em outra aba/janela do app; ele some quando ela fechar (ou recarregar)';
  const vistos = () => { try { return JSON.parse(localStorage.getItem('bancos361') || '[]'); } catch (e) { return []; } };
  const lembrar = (nomes) => { try { const s = new Set(vistos()); nomes.forEach((n) => n && s.add(n)); localStorage.setItem('bancos361', JSON.stringify([...s].slice(-200))); } catch (e) { /* ignora */ } };
  /** abre com tempo-limite; se a conexão chegar depois do limite, ela é fechada (não fica pendurada) */
  function abrirLim(nome) { let venceu = false; const p = abrir(nome).then((db) => { if (venceu) { try { db.close(); } catch (e) { /* ignora */ } return null; } return db; }); return comLimite(p, 4000, null).then((db) => { if (!db) venceu = true; return db; }); }
  let VIVOS375 = new Set();
  async function listarNavegador() {
    let dbs = null, falhou = false;
    try { dbs = indexedDB.databases ? await comLimite(indexedDB.databases(), 4000, null) : null; } catch (e) { dbs = null; }
    if (!Array.isArray(dbs)) { falhou = true; dbs = []; }
    const nomes = new Set(dbs.map((d) => d && d.name).filter(Boolean)); lembrar([...nomes]); if (!falhou) VIVOS375 = nomes;
    if (falhou || !indexedDB.databases) vistos().forEach((n) => { if (!nomes.has(n)) dbs.push({ name: n, version: 0, lembrado361: true }); });
    listarNavegador.falhou = falhou; return dbs;
  }
  async function listar() {
    let dbs = [];
    try { dbs = await listarNavegador(); } catch (e) { dbs = []; }
    dbs = (dbs || []).filter((d) => d && d.name && d.name.indexOf(PREFIXO) === 0 && d.name !== PREFIXO + '__previa');
    if (!dbs.some((d) => d.name === atualNome())) dbs.unshift({ name: atualNome(), version: 0 });
    const out = [];
    for (const d of dbs) {
      const e = { nome: d.name, versao: d.version, atual: d.name === atualNome(), mapas: null, itens: null, fotos: null };
      if (PENDENTES.has(d.name)) { e.erro = MSG_PEND; out.push(e); continue; }   /* [v1249] */
      try { const db = await abrirLim(d.name); if (!db) throw new Error('⏳ sem resposta em ' + segTxt() + ' — ocupado em outra aba ou o navegador está sobrecarregado (tente de novo)'); const cont = async (st) => (db.objectStoreNames.contains(st) ? req(db.transaction(st, 'readonly').objectStore(st).count()) : 0);
        try { e.mapas = await cont('maps'); e.itens = await cont('items'); e.fotos = await cont('mapPhotos'); } finally { db.close(); }
      } catch (er) { e.erro = String(er && er.message || er); }
      if (e.atual) { try { const ms = window.DB && DB.getResumoMapas335 ? await DB.getResumoMapas335() : []; e.mapas = ms.length; } catch (er) { /* ignora */ } }
      out.push(e);
    }
    return out;
  }
  async function lerTudo(nome) {
    const db = await abrir(nome), ler = async (st) => (db.objectStoreNames.contains(st) ? req(db.transaction(st, 'readonly').objectStore(st).getAll()) : []);
    try {
      const [recs, chunks, items, types, sectors, mapPhotos, objectModels] = await Promise.all(['maps', 'mapChunks', 'items', 'types', 'sectors', 'mapPhotos', 'objectModels'].map(ler));
      const porMapa = new Map(); (chunks || []).forEach((c) => { if (!c) return; const k = c.mapId || String(c.k || '').split('|')[0]; if (!porMapa.has(k)) porMapa.set(k, []); porMapa.get(k).push(c); });
      const P = window.PSM, maps = [];
      for (const rec of recs || []) {
        let m = rec;
        if (rec && rec.__chunks && P && typeof P._remontar === 'function') {
          const regs = porMapa.get(rec.id) || [];
          for (const r of regs) { if (r && r.z && !r.itens && window.ResilientIndexedDBWatchdog) { try { r.itens = JSON.parse(await ResilientIndexedDBWatchdog.descomprimir(r.z)); } catch (e) { /* ignora */ } } }
          try { m = P._remontar(rec, regs); } catch (e) { console.warn('[354ª] remontar mapa', rec.id, e); m = rec; }
        }
        if (m) { m = Object.assign({}, m); delete m.__parcial335; delete m.__chunks; maps.push(m); }
      }
      return { versao: 1, exportadoEm: new Date().toISOString(), origemBanco354: nome, items: items || [], types: types || [], sectors: sectors || [], maps, mapPhotos: mapPhotos || [], objectModels: objectModels || [] };
    } finally { db.close(); }
  }

  /* ───────── [358ª] OS OUTROS BANCOS DO ENDEREÇO ─────────
   * Pedido (verbatim): "Ao ir ja janela do navegador > Aplicattion > IndexedDB, há outros bancos, como 'bibliotecas-acervo', [...] 'od-predios'.
   * O que são esses bancos, eles pertencem ao projeto? Pois acabam por não aparecer, na janela do banco de dados ('🗄️ Bancos do app neste
   * navegador (IndexedDB)' [...]" — a janela só mostrava os "catalogacao_itens_db…" (os de mapas). Agora há a seção "🧩 Outros bancos deste
   * endereço": TODOS os que o navegador lista, com o que cada um é (do app: dados seus, preferência ou só cache; "__previa" = cópia aberta pela
   * prévia do "Exportar app"; desconhecido = de outra página aberta no mesmo endereço — file:/// ou o mesmo localhost:porta), as lojas e a
   * quantidade de registros, "💾 Baixar (.json)" e "🗑️ Excluir" com confirmação. */
  const OUTROS = {
    'catalogacao_config_354': ['⚙️', 'Espelho das configurações do app', 'preferencia', 'Cópia das configurações (MapConfig/DB.setSetting) guardada à parte: se o banco principal for trocado (Configurações de fábrica), as preferências não se perdem.'],
    'catalogacao-itens-db': ['📏', 'Tamanho do painel rápido da Trena 3D', 'preferencia', 'Só a largura/altura que você deu ao painel da trena no Ver em 3D.'],
    'catalogo-chunks': ['🧱', 'Pedaços (chunks) dos mapas grandes', 'dados', 'Mapas grandes são guardados em blocos; só os perto da câmera ficam carregados. Faz parte dos SEUS mapas: não apague sem backup.'],
    'catalogo-eventlog': ['📜', 'Registro de eventos', 'dados', 'O histórico de eventos do app (o que foi feito e quando), separado do banco principal.'],
    'catalogo-restauracao': ['⏪', 'Pontos de restauração', 'dados', 'Até 8 pontos por mapa (cópias comprimidas) para voltar no tempo.'],
    'biblioteca-acervo': ['📚', 'Acervo da biblioteca', 'dados', 'Os títulos cadastrados na Biblioteca (um registro por título).'],
    'catalogo-audios': ['🔊', 'Arquivos de áudio dos objetos de cena', 'dados', 'Arquivos de áudio escolhidos para objetos (ficam fora do mapa por serem grandes).'],
    'catalogo-mascote': ['🐑', 'Mascote (Ovelha/Urso)', 'preferencia', 'Ativo, tipo, cor, nome, afeição, falas e a última posição em cada mapa.'],
    'buscador-historico': ['🔎', 'Histórico do Buscador', 'preferencia', 'O que foi pesquisado no 🔎 Buscar.'],
    'od-modular': ['🕶️', 'Estado do "óculos espião" (Modo Debug)', 'preferencia', 'Se o óculos espião estava ligado.'],
    'catalogo-galeria': ['🖼️', 'Imagens da Galeria de modelos', 'cache', 'Miniaturas geradas da galeria (refeitas sozinhas se apagar).'],
    'catalogo-previas-objetos': ['🧊', 'Prévias dos objetos (desenho visto de cima no 2D)', 'cache', 'Refeitas sozinhas se apagar.'],
    'catalogo-previas-tipos': ['🗂️', 'Prévias da escolha de tipo', 'cache', 'Refeitas sozinhas se apagar.'],
    'catalogo-folha-objetos': ['🗒️', 'Folha de ícones dos objetos', 'cache', 'Ícones do catálogo prontos para a próxima abertura (refeitos sozinhos).'],
    'od-bake': ['🔥', 'Manifesto das peças "assadas" do 3D', 'cache', 'Diagnóstico do cozimento de geometria por bloco (refeito sozinho).'],
    'od-predios': ['🏢', 'Plantas dos andares dos prédios gerados', 'cache', 'As plantas em texto dos andares dos prédios procedurais (refeitas pelos parâmetros; as editadas à mão ficam aqui).'],
    'compilador354': ['⚡', 'Cena compilada (visibilidade pré-calculada)', 'cache', 'Resultado do ⚡ Compilar (refeito ao compilar de novo).'],
  };
  const QUAL = { dados: ['📦 dados seus', '#f59e0b'], preferencia: ['⚙️ preferência', '#60a5fa'], cache: ['♻️ cache (pode apagar)', '#4ade80'] };
  function infoOutro(nome) {
    const prev = /__previa$/.test(nome), base = nome.replace(/__previa$/, ''), k = OUTROS[base];
    if (base.indexOf(PREFIXO) === 0 && prev) return { icone: '👁️', rot: 'Banco principal da PRÉVIA do "Exportar app"', qual: 'cache', desc: 'Quando a prévia do Exportar app abre o app, todo banco ganha "__previa" para não mexer nos seus dados; é zerado a cada prévia. Pode apagar.', app: true };
    if (k) return { icone: k[0], rot: k[1] + (prev ? ' — cópia da prévia do Exportar app' : ''), qual: prev ? 'cache' : k[2], desc: (prev ? 'Cópia aberta pela prévia do "Exportar app" (não tem os seus dados). ' : '') + k[3], app: true };
    return { icone: '❔', rot: 'Não é do app (atual)', qual: null, desc: 'O código do app não usa este nome. É de outra página aberta no mesmo endereço (no file:/// todas as páginas locais dividem o mesmo armazenamento; no servidor, o mesmo localhost:porta) ou de uma versão antiga do app. Ex.: "keyval-store" é o nome padrão da biblioteca idb-keyval, usada por muitos sites.', app: false };
  }
  async function listarOutros() {
    let dbs = []; try { dbs = await listarNavegador(); } catch (e) { dbs = []; }
    const out = [];
    for (const d of (dbs || []).filter((x) => x && x.name && !(x.name.indexOf(PREFIXO) === 0 && !/__previa$/.test(x.name)))) {
      const e = Object.assign({ nome: d.name, versao: d.version, lojas: [] }, infoOutro(d.name));
      if (PENDENTES.has(d.name)) { e.erro = MSG_PEND; out.push(e); continue; }   /* [v1249] */
      try { const db = await abrirLim(d.name); if (!db) throw new Error('⏳ sem resposta em ' + segTxt() + ' (ocupado?)'); try { for (const st of [...db.objectStoreNames]) { let n = null; try { n = await req(db.transaction(st, 'readonly').objectStore(st).count()); } catch (er) { /* ignora */ } e.lojas.push([st, n]); } } finally { db.close(); } } catch (er) { e.erro = String(er && er.message || er); }
      out.push(e);
    }
    return out.sort((a, b) => (b.app - a.app) || a.nome.localeCompare(b.nome));
  }
  const b64 = (buf) => { const u = new Uint8Array(buf.buffer ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const serial = (v) => { if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) return { __b64: b64(v), __tipo: v.constructor && v.constructor.name }; if (typeof Blob !== 'undefined' && v instanceof Blob) return { __blob: v.type || 'arquivo', __bytes: v.size }; if (Array.isArray(v)) return v.map(serial); if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k) => { o[k] = serial(v[k]); }); return o; } return v; };
  async function baixarOutro(e) {
    try {
      const db = await abrir(e.nome), dump = { banco: e.nome, versao: db.version, exportadoEm: new Date().toISOString(), lojas: {} };
      try { for (const st of [...db.objectStoreNames]) { dump.lojas[st] = await new Promise((ok, er) => { const L = [], r = db.transaction(st, 'readonly').objectStore(st).openCursor(); r.onsuccess = () => { const c = r.result; if (!c) { ok(L); return; } L.push({ k: serial(c.key), v: serial(c.value) }); c.continue(); }; r.onerror = () => er(r.error); }); } } finally { db.close(); }
      const nome = e.nome + '-backup.json'; if (window.Utils && Utils.downloadJSON) Utils.downloadJSON(dump, nome); toast('💾 ' + nome);
    } catch (er) { toast('Não consegui baixar: ' + (er.message || er), { type: 'danger' }); }
  }
  async function excluirOutro(e) {
    const aviso = e.qual === 'dados' ? '\n\n⚠️ Este banco tem DADOS SEUS (' + e.rot + '). Baixe o backup antes.' : e.app ? '' : '\n\nEste banco não é do app: pode ser de outra página aberta no mesmo endereço.';
    if (!window.confirm('Excluir o banco "' + e.nome + '" deste navegador?' + aviso + '\n\nNão tem volta.')) return;
    try { const r = await apagarBanco(e.nome); toast(r === 'bloqueado' ? '⏳ O banco está aberto em outra aba: será apagado quando ela fechar.' : '🗑️ Banco "' + e.nome + '" excluído.', { duration: 4000 }); } catch (er) { toast('Não consegui excluir: ' + (er.message || er), { type: 'danger' }); }
    desenharOutros();
  }
  async function desenharOutros() {
    if (!jan) return; const box = jan.querySelector('[data-outros358]'); if (!box) return; let L = await listarOutros();
    L = L.filter((e) => !PENDENTES.has(e.nome)); desenharExcluidos();   /* [375ª B] */
    if (CFG362().soApp) L = L.filter((e) => !!e.qual);   /* [362ª] só os bancos que o código do app usa */
    /* [v1249] bancos de módulos do app que foram fechados para poder excluir: o módulo só reabre (e recria o cache) ao recarregar a página */
    const F = window.IdbLiberar1249 ? [...IdbLiberar1249.fechados] : [];
    let av = jan.querySelector('[data-recarregar1249]');
    if (F.length) { if (!av) { av = document.createElement('div'); av.className = 'aviso'; av.setAttribute('data-recarregar1249', ''); box.before(av); }
      av.innerHTML = '♻️ ' + F.length + ' banco(s) usado(s) pelo app foram fechados para a exclusão (' + esc(F.slice(0, 6).join(', ')) + (F.length > 6 ? '…' : '') + '). Quando terminar de excluir, recarregue a página para o app recriá-los vazios. <button type="button" class="btn sm" data-f5>↻ Recarregar agora</button>';
      av.querySelector('[data-f5]').onclick = () => location.reload(); }
    if (!L.length) { box.innerHTML = '<div class="d">Nenhum outro banco neste endereço (ou o navegador não lista os bancos — Firefox antigo).</div>'; return; }
    box.innerHTML = L.map((e, i) => { const q = e.qual && QUAL[e.qual]; return '<div class="ln" data-o="' + i + '"><div class="nm">' + e.icone + ' ' + esc(e.nome) + ' <span class="d">— ' + esc(e.rot) + '</span>' + (q ? ' <span style="font-size:11px;padding:1px 6px;border-radius:9px;border:1px solid ' + q[1] + ';color:' + q[1] + '">' + q[0] + '</span>' : '') + '</div>'
      + '<div class="d">' + esc(e.desc) + '</div><div class="d" style="margin-top:2px">' + (e.erro ? '⚠️ ' + esc(e.erro) : (e.lojas.length ? e.lojas.map(([st, n]) => esc(st) + (n == null ? '' : ': ' + n)).join(' · ') : 'sem lojas')) + '</div>'
      + '<div class="bt"><button type="button" class="btn secondary sm" data-ob>💾 Baixar (.json)</button><button type="button" class="btn danger sm" data-od>🗑️ Excluir…</button></div></div>'; }).join('');
    box.querySelectorAll('[data-o]').forEach((ln) => { const e = L[+ln.dataset.o]; ln.querySelector('[data-ob]').onclick = () => baixarOutro(e); ln.querySelector('[data-od]').onclick = () => excluirOutro(e); });
  }

  /* ───────── janela ───────── */
  let jan = null;
  function css() {
    if (document.getElementById('bancos354-css')) return; const s = document.createElement('style'); s.id = 'bancos354-css';
    s.textContent = '.bancos354{position:fixed;inset:0;z-index:100050;background:rgba(0,0,0,.5);display:flex;align-items:flex-start;justify-content:center;padding:6vh 12px 12px;overflow:auto}'
      + '.bancos354 .cx{width:min(760px,100%);background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:14px 16px;font:13px system-ui,sans-serif}'
      + '.bancos354 h3{margin:0 0 6px;display:flex;align-items:center;gap:8px}.bancos354 h3 span{flex:1}.bancos354 .ln{border:1px solid var(--border,#3a3f4a);border-radius:10px;padding:8px 10px;margin:6px 0}'
      + '.bancos354 .ln.atual{border-color:var(--accent,#4f8cff)}.bancos354 .nm{font-weight:600;word-break:break-all}.bancos354 .d{font-size:11.5px;opacity:.8}.bancos354 .bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}'
      + '.bancos354 details{margin-top:8px}.bancos354 .mapas label{display:flex;gap:6px;align-items:center;padding:2px 0}.bancos354 .aviso{background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.45);border-radius:8px;padding:8px 10px;margin:8px 0}';
    document.head.appendChild(s);
  }
  async function abrirJanela() {
    css(); if (jan) jan.remove(); jan = document.createElement('div'); jan.className = 'bancos354';
    jan.innerHTML = '<div class="cx"><h3><span>🗄️ Bancos do app neste navegador (IndexedDB)</span><button type="button" class="btn secondary sm" data-x>✕ Fechar</button></h3>'
      + '<div class="d">Cada banco guarda mapas, patrimônios, fotos e configurações. O app usa só o marcado como <b>em uso</b>; os outros ficaram de antes (por exemplo, depois de "⚙️ Configurações de fábrica" o app começa num banco novo e o antigo continua aqui, intacto).</div>'
      + '<div class="d bancos362" style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:8px;padding:6px 8px;border:1px dashed var(--border,#3a3f4a);border-radius:8px">'
      + '<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-soapp362' + (CFG362().soApp ? ' checked' : '') + '> Mostrar só os bancos do app</label>'
      + '<label style="display:flex;gap:5px;align-items:center" title="Quanto esperar o navegador responder antes de marcar o banco como sem resposta"><input type="checkbox" data-lim362' + (CFG362().limite ? ' checked' : '') + '> Tempo-limite de leitura:</label>'
      + '<label style="display:flex;gap:4px;align-items:center"><input type="number" min="1" max="120" step="1" value="' + (CFG362().seg || 4) + '" data-seg362 style="width:58px"' + (CFG362().limite ? '' : ' disabled') + '> s</label>'
      + '<button type="button" class="btn secondary sm" data-reler362>↻ Ler de novo</button></div>'
      + '<h3 style="margin-top:12px"><span>🟢 Bancos ativos <small class="d" data-ct375="ativos"></small></span></h3><div class="d">O em uso e os que o app guardou de antes, com tudo o que tinham.</div><div data-lista style="margin-top:6px">Lendo os bancos…</div>'
      + '<h3 style="margin-top:14px"><span>🗑️ Bancos excluídos <small class="d" data-ct375="exc"></small></span></h3><div class="d">O que foi excluído por aqui e as exclusões que o navegador ainda não terminou.</div><div data-excluidos375 style="margin-top:6px"></div>'
      + '<div class="aviso"><b>⚠️ Excluir um banco não tem volta.</b> O que estiver nele some deste navegador e o app não consegue recuperar. Antes, use "💾 Baixar como backup (.json)" — o arquivo entra depois pela importação normal (Mapas › 📥 Importar).</div>'
      + '<details><summary>Como ver os bancos pelo navegador</summary><div class="d" style="margin-top:6px">No computador (Chrome/Edge): aperte <b>F12</b> › aba <b>Aplicativo</b> (Application) › <b>Armazenamento › IndexedDB</b>: cada "' + PREFIXO + '…" é um banco desta lista. "Excluir banco de dados" lá tem o mesmo efeito do 🗑️ daqui. No celular não existe o F12 — por isso esta janela.</div></details>'
      + '<h3 style="margin-top:14px"><span>🧩 Outros bancos deste endereço</span></h3><div class="d">O app guarda algumas coisas em bancos próprios, fora do banco dos mapas (prévias, mascote, pedaços de mapas grandes, pontos de restauração…). Aqui estão todos os que o navegador mostra no F12 › Aplicativo › IndexedDB, com o que cada um é.</div><div data-outros358 style="margin-top:6px">Lendo…</div>'
      + '<div class="bt" style="margin-top:10px"><button type="button" class="btn secondary sm" data-todosOutros>🗑️ Excluir todos os bancos antigos</button><button type="button" class="btn danger sm" data-tudo>🗑️ Excluir tudo (inclusive o em uso)</button></div></div>';
    document.body.appendChild(jan);
    jan.addEventListener('click', (e) => { if (e.target === jan || e.target.closest('[data-x]')) { jan.remove(); jan = null; } });
    jan.querySelector('[data-soapp362]').onchange = (e) => { setCfg362({ soApp: e.target.checked }); desenharOutros(); };
    jan.querySelector('[data-lim362]').onchange = (e) => { setCfg362({ limite: e.target.checked }); jan.querySelector('[data-seg362]').disabled = !e.target.checked; };
    jan.querySelector('[data-seg362]').onchange = (e) => { const v = Math.max(1, Math.min(120, Math.round(+e.target.value || 4))); e.target.value = v; setCfg362({ seg: v }); };
    jan.querySelector('[data-reler362]').onclick = () => { desenhar(); desenharOutros(); };
    jan.querySelector('[data-todosOutros]').onclick = () => excluirVarios(false);
    jan.querySelector('[data-tudo]').onclick = () => excluirVarios(true);
    await desenhar(); desenharOutros();   /* [358ª] */
  }
  const LS_EXC = 'bancosExcluidos375';
  const excluidos = () => { try { return JSON.parse(localStorage.getItem(LS_EXC) || '[]'); } catch (e) { return []; } };
  const gravarExc = (L) => { try { localStorage.setItem(LS_EXC, JSON.stringify(L.slice(-60))); } catch (e) { /* ignora */ } };
  function anotarExcluido(nome) { const L = excluidos().filter((x) => x.nome !== nome); L.push({ nome, em: new Date().toISOString() }); gravarExc(L); }
  function desenharExcluidos() {
    const box = jan && jan.querySelector('[data-excluidos375]'); if (!box) return;
    const P = PENDENTES, H = excluidos().filter((x) => !VIVOS375.has(x.nome) && !P.has(x.nome)).reverse();
    const ct = jan.querySelector('[data-ct375="exc"]'); if (ct) ct.textContent = '(' + (P.size + H.length) + ')';
    box.innerHTML = [...P].map((n) => '<div class="ln"><div class="nm">⏳ ' + esc(n) + '</div><div class="d">' + esc(MSG_PEND) + '</div></div>').join('')
      + H.map((x) => '<div class="ln" style="opacity:.75"><div class="nm">🗑️ ' + esc(x.nome) + '</div><div class="d">Excluído em ' + dataBR(x.em) + ' — não está mais neste navegador.</div></div>').join('')
      + (P.size + H.length ? (H.length ? '<div class="bt"><button type="button" class="btn secondary sm" data-limpaexc>Limpar esta lista</button></div>' : '') : '<div class="d">Nenhum banco excluído por esta janela.</div>');
    const b = box.querySelector('[data-limpaexc]'); if (b) b.onclick = () => { gravarExc([]); desenharExcluidos(); };
  }
  async function desenhar() {
    if (!jan) return; const box = jan.querySelector('[data-lista]'); const L = await listar();
    /* [375ª B] "separe em categorias: bancos ativos, bancos excluídos e outros bancos daquele endereço" — ativos = o em uso + os antigos que ainda
       guardam algo; excluídos = com exclusão pendente e os que já saíram do navegador (a lista de excluídos é só um registro: nome e data) */
    const ativos = L.filter((e) => !PENDENTES.has(e.nome)); L.length = 0; ativos.forEach((e) => L.push(e)); desenharExcluidos();
    const ct = jan.querySelector('[data-ct375="ativos"]'); if (ct) ct.textContent = '(' + ativos.length + ')';
    box.innerHTML = L.map((e, i) => '<div class="ln' + (e.atual ? ' atual' : '') + '" data-i="' + i + '"><div class="nm">' + esc(e.nome) + (e.atual ? ' <span style="color:var(--accent,#4f8cff)">● em uso</span>' : '') + '</div>'
      + '<div class="d">' + (e.erro ? '⚠️ ' + esc(e.erro) : (e.mapas == null ? '' : e.mapas + ' mapa(s)') + (e.itens == null ? '' : ' · ' + e.itens + ' patrimônio(s)') + (e.fotos == null ? '' : ' · ' + e.fotos + ' foto(s)')) + (quandoDoNome(e.nome) ? ' · ' + quandoDoNome(e.nome) : '') + '</div>'
      + (e.atual ? '<div class="bt"><button type="button" class="btn secondary sm" data-baixar>💾 Baixar como backup (.json)</button><button type="button" class="btn danger sm" data-delAtual359>🗑️ Excluir o banco em uso…</button></div>' : '<div class="bt"><button type="button" class="btn sm" data-ver>🔍 Ver os mapas e recuperar</button><button type="button" class="btn secondary sm" data-baixar>💾 Baixar como backup (.json)</button><button type="button" class="btn secondary sm" data-tudoDeste>♻️ Recuperar tudo deste banco</button><button type="button" class="btn danger sm" data-del>🗑️ Excluir este banco</button></div><div data-mapas></div>')
      + '</div>').join('');
    box.querySelectorAll('.ln').forEach((ln) => {
      const e = L[+ln.dataset.i]; const q = (s) => ln.querySelector(s);
      if (q('[data-ver]')) q('[data-ver]').onclick = () => verMapas(e, ln);
      if (q('[data-baixar]')) q('[data-baixar]').onclick = () => baixar(e);
      if (q('[data-tudoDeste]')) q('[data-tudoDeste]').onclick = () => recuperarTudo(e);
      if (q('[data-del]')) q('[data-del]').onclick = () => excluir(e);
      if (q('[data-delAtual359]')) q('[data-delAtual359]').onclick = () => excluirEmUso359(e);   /* [359ª] */
    });
  }
  async function verMapas(e, ln) {
    const box = ln.querySelector('[data-mapas]'); box.innerHTML = '<div class="d">Lendo…</div>';
    let dump; try { dump = await lerTudo(e.nome); } catch (er) { box.innerHTML = '<div class="d">⚠️ ' + esc(er.message || er) + '</div>'; return; }
    const ms = dump.maps || [];
    box.innerHTML = '<details open><summary>' + ms.length + ' mapa(s) neste banco</summary><div class="mapas">' + ms.map((m, i) => '<label><input type="checkbox" data-m="' + i + '" checked> <b>' + esc(m.nome || m.id) + '</b> <span class="d">· ' + ((m.objects || []).length) + ' objetos · criado ' + dataBR(m.criadoEm) + ' · modificado ' + dataBR(m.atualizadoEm) + '</span></label>').join('') + '</div>'
      + '<div class="bt"><button type="button" class="btn sm" data-rec>♻️ Recuperar os marcados para o banco em uso</button></div></details>';
    box.querySelector('[data-rec]').onclick = async () => {
      const esc2 = [...box.querySelectorAll('[data-m]:checked')].map((c) => ms[+c.dataset.m]); if (!esc2.length) { toast('Marque ao menos um mapa.'); return; }
      try { for (const m of esc2) { try { await DB.ressuscitarMapa(m.id); } catch (er) { /* ignora */ } } const r = await DB.importMaps(esc2, 'ambos'); toast('♻️ ' + esc2.length + ' mapa(s) recuperado(s)' + (r && r.criados != null ? ' (' + r.criados + ' novo(s), ' + (r.atualizados || 0) + ' atualizado(s))' : '') + '.', { type: 'success', duration: 4000 }); aoImportar(); }
      catch (er) { toast('Não consegui recuperar: ' + (er.message || er), { type: 'danger' }); }
    };
  }
  async function baixar(e) { try { const d = await lerTudo(e.nome); const nome = e.nome + '-backup.json'; if (window.Utils && Utils.downloadJSON) Utils.downloadJSON(d, nome); toast('💾 ' + nome + ' — mapas: ' + d.maps.length + ', patrimônios: ' + d.items.length + '.', { duration: 4500 }); } catch (er) { toast('Não consegui ler o banco: ' + (er.message || er), { type: 'danger' }); } }
  async function recuperarTudo(e) {
    let d; try { d = await lerTudo(e.nome); } catch (er) { toast('Não consegui ler o banco: ' + (er.message || er), { type: 'danger' }); return; }
    if (!confirm('Recuperar TUDO de "' + e.nome + '" para o banco em uso?\n\n' + d.maps.length + ' mapa(s), ' + d.items.length + ' patrimônio(s), ' + d.mapPhotos.length + ' foto(s).\n\nVai pela importação normal (mapas com o mesmo nome perguntam o que fazer).')) return;
    try { for (const m of d.maps) { try { await DB.ressuscitarMapa(m.id); } catch (er) { /* ignora */ } }
      const blob = new Blob([JSON.stringify(d)], { type: 'application/json' }), f = new File([blob], e.nome + '-backup.json', { type: 'application/json' });
      const SV = (typeof SettingsView !== 'undefined' && SettingsView) || window.SettingsView; if (SV && SV._importarArquivos) await SV._importarArquivos({ target: { files: [f], value: '' } }); else { await DB.importMaps(d.maps, 'ambos'); }
      aoImportar();
    } catch (er) { toast('Não consegui recuperar: ' + (er.message || er), { type: 'danger' }); }
  }
  /* [v1249] "Ao excluir os bancos do IndexedDB, em muitos deles, aparece a mensagem '⚠️ ⏳ sem resposta em 4 s (ocupado?)'": a exclusão ficava
     pendurada porque o PRÓPRIO app mantinha o banco aberto (cache, mascote, acervo…), e a releitura da lista entrava na fila atrás dela.
     Agora: antes de excluir, as conexões desta página com o banco são fechadas (js/idb-liberar-1249.js); se mesmo assim ficar bloqueada
     (outra aba do app aberta), o banco fica anotado como "exclusão pendente" e a lista mostra isso em vez de tentar abri-lo. */
  function apagarBanco(nome) {
    try { if (window.IdbLiberar1249) IdbLiberar1249.fechar(nome); } catch (e) { /* ignora */ }
    if (nome === atualNome()) { try { window.DB && DB._db && DB._db.close && DB._db.close(); } catch (e) { /* ignora */ } }
    return new Promise((ok, er) => { const r = indexedDB.deleteDatabase(nome); let resp = false;
      r.onsuccess = () => { PENDENTES.delete(nome); anotarExcluido(nome); if (!resp) { resp = true; ok(true); } else { try { desenhar(); desenharOutros(); } catch (e) { /* ignora */ } } };
      r.onerror = () => { PENDENTES.delete(nome); if (!resp) { resp = true; er(r.error); } };
      r.onblocked = () => { PENDENTES.add(nome); if (!resp) { resp = true; ok('bloqueado'); } }; });
  }
  async function excluir(e) {
    const txt = 'Excluir o banco "' + e.nome + '"?\n\nTem ' + (e.mapas || 0) + ' mapa(s), ' + (e.itens || 0) + ' patrimônio(s) e ' + (e.fotos || 0) + ' foto(s).\n\nNÃO HÁ COMO DESFAZER: o app não consegue recuperar nada dele depois. Já baixou o backup (💾)?';
    if (!confirm(txt)) return; if (!confirm('Última confirmação: excluir "' + e.nome + '" para sempre?')) return;
    try { const r = await apagarBanco(e.nome); toast(r === 'bloqueado' ? '⏳ O banco está aberto em outra aba — ele some quando ela fechar.' : '🗑️ Banco excluído.', { duration: 4000 }); } catch (er) { toast('Não consegui excluir: ' + (er.message || er), { type: 'danger' }); }
    desenhar();
  }
  /* [359ª] Pedido (verbatim): "Deve ser possível excluir o banco em uso, com uma segunda tela de confirmação, além de uma primeira, para
     certificar de que realmente se deseja excluir definitivamente aquele banco de dados."
     1ª tela: o que tem no banco + 💾 baixar o backup ali mesmo. 2ª tela (outra janela, vermelha): marcar "Entendi…" e o botão só libera
     depois de 3 s. Então: fecha a conexão do app (db.onversionchange de js/db.js fecha sozinha), apaga o banco e recarrega — o app começa
     vazio, como na 1ª vez. As configurações ficam (cópia no banco "catalogacao_config_354"); para zerá-las use "⚙️ Configurações de fábrica". */
  function tela359(titulo, corpo, rotSim, perigo, trava) {
    return new Promise((ok) => {
      css(); const d = document.createElement('div'); d.className = 'bancos354 tela359'; d.style.zIndex = '100060';
      d.innerHTML = '<div class="cx" style="width:min(520px,100%);' + (perigo ? 'border-color:#ef4444;box-shadow:0 0 0 2px rgba(239,68,68,.35),0 18px 50px rgba(0,0,0,.6)' : '') + '"><h3><span>' + titulo + '</span></h3>' + corpo
        + (trava ? '<label style="display:flex;gap:6px;align-items:flex-start;margin:10px 0"><input type="checkbox" data-ent> <span>' + trava + '</span></label>' : '')
        + '<div class="bt" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn secondary sm" data-nao>Cancelar</button><button type="button" class="btn ' + (perigo ? 'danger' : '') + ' sm" data-sim' + (trava ? ' disabled' : '') + '>' + rotSim + '</button></div></div>';
      document.body.appendChild(d);
      const sim = d.querySelector('[data-sim]'), ent = d.querySelector('[data-ent]'); let t0 = Date.now(), iv = null;
      if (trava) { const base = sim.textContent; iv = setInterval(() => { const f = Math.ceil((3000 - (Date.now() - t0)) / 1000); sim.disabled = !(ent.checked && f <= 0); sim.textContent = f > 0 ? base + ' (' + f + ')' : base; }, 200); }
      const fim = (v) => { if (iv) clearInterval(iv); d.remove(); ok(v); };
      sim.onclick = () => fim(true); d.querySelector('[data-nao]').onclick = () => fim(false);
      d.addEventListener('mousedown', (ev) => { if (ev.target === d) fim(false); });
      d.querySelectorAll('[data-bk]').forEach((b) => { b.onclick = () => b._fn && b._fn(); });
      d._sim = sim; d._ent = ent; tela359.ultima = d;
    });
  }
  async function excluirEmUso359(e) {
    const p1 = tela359('🗑️ Excluir o banco em uso?', '<div class="d" style="font-size:12.5px">Banco <b>' + esc(e.nome) + '</b> — o que você está usando agora.<br>Tem <b>' + (e.mapas || 0) + '</b> mapa(s), <b>' + (e.itens || 0) + '</b> patrimônio(s) e <b>' + (e.fotos || 0) + '</b> foto(s).</div>'
      + '<div class="aviso">Tudo isso some deste navegador e o app recarrega vazio, como na 1ª vez. As configurações (3D, 2D…) ficam. Baixe o backup antes:</div><div class="bt"><button type="button" class="btn secondary sm" data-bk>💾 Baixar o backup agora (.json)</button></div>', 'Continuar…', false);
    try { const b = tela359.ultima.querySelector('[data-bk]'); b.onclick = () => baixar(e); } catch (er) { /* ignora */ }
    if (!(await p1)) return false;
    const p2 = tela359('⚠️ Confirmação final — excluir para sempre', '<div style="font-size:13px;line-height:1.45">Você vai <b>excluir definitivamente</b> o banco <b>' + esc(e.nome) + '</b>, o que está em uso.<br><br><b>NÃO HÁ COMO DESFAZER</b>: nem o app nem o navegador conseguem recuperar nada dele depois (só um backup .json baixado antes).</div>', '🗑️ Excluir definitivamente', true, 'Entendi: os ' + (e.mapas || 0) + ' mapa(s), ' + (e.itens || 0) + ' patrimônio(s) e ' + (e.fotos || 0) + ' foto(s) deste banco serão perdidos.');
    if (!(await p2)) { toast('Nada foi excluído.'); return false; }
    window.__excluindoBanco359 = true;
    try { window.DB && DB._db && DB._db.close && DB._db.close(); } catch (er) { /* ignora */ }
    let r; try { r = await apagarBanco(e.nome); } catch (er) { window.__excluindoBanco359 = false; toast('Não consegui excluir: ' + (er.message || er), { type: 'danger' }); return false; }
    toast(r === 'bloqueado' ? '⏳ O banco está aberto em outra aba — feche-a; o app recarrega agora.' : '🗑️ Banco em uso excluído. Recarregando…', { duration: 4000 });
    if (!window.__semRecarregar359) setTimeout(() => location.reload(), 900);
    return true;
  }
  async function excluirVarios(inclusiveAtual) {
    const L = await listar(), alvo = L.filter((e) => inclusiveAtual || !e.atual); if (!alvo.length) { toast('Não há bancos antigos.'); return; }
    const soma = (k) => alvo.reduce((s, e) => s + (+e[k] || 0), 0);
    const txt = (inclusiveAtual ? 'EXCLUIR TUDO do app neste navegador' : 'Excluir os ' + alvo.length + ' banco(s) antigo(s)') + '?\n\n' + alvo.length + ' banco(s): ' + soma('mapas') + ' mapa(s), ' + soma('itens') + ' patrimônio(s), ' + soma('fotos') + ' foto(s).\n\n'
      + (inclusiveAtual ? 'O que você está usando agora também some: o app recarrega vazio, como na 1ª vez. ' : 'O banco em uso fica. ') + 'Não há como desfazer. Faça o backup antes (Configurações › Catálogo › Exportar).';
    if (!confirm(txt)) return;
    if (inclusiveAtual) { const p = prompt('Para confirmar, digite EXCLUIR'); if (String(p || '').trim().toUpperCase() !== 'EXCLUIR') { toast('Nada foi excluído.'); return; } }
    let n = 0; for (const e of alvo) { if (e.atual) { try { window.DB && DB._db && DB._db.close && DB._db.close(); } catch (er) { /* ignora */ } } try { await apagarBanco(e.nome); n++; } catch (er) { /* segue */ } }
    toast('🗑️ ' + n + ' banco(s) excluído(s).', { duration: 4000 });
    if (inclusiveAtual) setTimeout(() => location.reload(), 900); else desenhar();
  }

  /* ───────── mapas excluídos na importação feita à mão ───────── */
  function escolherExcluidos(lista, cmp) {   /* [364ª D] cmp: conferência de cada mapa com o que foi excluído (IndexedDB364D.comparar) */
    cmp = cmp || [];
    return new Promise((ok) => {
      css(); const d = document.createElement('div'); d.className = 'bancos354';
      d.innerHTML = '<div class="cx"><h3><span>♻️ Mapas que você tinha excluído</span></h3><div class="d">Este arquivo tem ' + lista.length + ' mapa(s) que foram excluídos neste aparelho. O banco não guarda mais o conteúdo deles (a exclusão apaga de verdade): o que voltar será <b>carregado por importação</b>, a partir deste arquivo. Ao lado, a conferência com o que foi excluído. Marque os que devem voltar:</div>'
        + '<div class="mapas" style="max-height:45vh;overflow:auto;margin:8px 0">' + lista.map((m, i) => '<label><input type="checkbox" data-i="' + i + '" checked> ' + esc(m.nome || m.id) + (cmp[i] ? ' <small style="opacity:.8">— ' + esc(cmp[i].txt) + '</small>' : '') + '</label>').join('') + '</div>'
        + '<div class="bt"><button type="button" class="btn sm" data-sim>♻️ Trazer os marcados de volta</button><button type="button" class="btn secondary sm" data-nao>Deixar todos de fora</button></div></div>';
      document.body.appendChild(d);
      d.querySelector('[data-sim]').onclick = () => { const s = new Set([...d.querySelectorAll('[data-i]:checked')].map((c) => lista[+c.dataset.i].id)); d.remove(); ok(s); };
      d.querySelector('[data-nao]').onclick = () => { d.remove(); ok(new Set()); };
    });
  }
  function instalarImportacao() {
    const U = window.Utils, DB = window.DB; if (!U || !U.importMapsWithConflictUI || !DB || !DB._carregarLapides) return false; if (U._lapides354) return true; U._lapides354 = true;
    const f0 = U.importMapsWithConflictUI;
    U.importMapsWithConflictUI = async function (maps, opcs) {
      try {
        await DB._carregarLapides(); const ex = (maps || []).filter((m) => m && m.id && DB._lapides && DB._lapides.has(m.id));
        if (ex.length && (maps || []).length > 1) { let cmp = []; try { if (window.IndexedDB364D) cmp = await Promise.all(ex.map((m) => IndexedDB364D.comparar(m))); } catch (e) { cmp = []; } const volta = await escolherExcluidos(ex, cmp); for (const id of volta) { try { await DB.ressuscitarMapa(id); } catch (e) { /* ignora */ } } }
      } catch (e) { console.warn('[354ª] mapas excluídos', e); }
      const r = await f0.apply(this, arguments); aoImportar(); return r;
    };
    const i0 = DB.importMaps; DB.importMaps = async function () { const r = await i0.apply(this, arguments); setTimeout(aoImportar, 0); return r; };
    return true;
  }

  /* ───────── lista de mapas viva, contagem e datas ───────── */
  let tA = 0;
  function aoImportar() {
    const ag = performance.now(); if (ag - tA < 300) return; tA = ag;
    const inp = document.getElementById('map-switch-import'); if (inp && inp.isConnected) { try { inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { /* ignora */ } }   /* a janela aberta relê a lista (sem arquivos: só o render) */
    try { if (window.OrganizeView && OrganizeView.invalidate) OrganizeView.invalidate(); } catch (e) { /* ignora */ }
    try { window.dispatchEvent(new CustomEvent('app-dados-importados354')); } catch (e) { /* ignora */ }
  }
  function lista() {
    const L = document.getElementById('map-switch-list'); if (!L || !L.isConnected) return;
    const modal = L.closest('.modal-backdrop') || L.parentElement, h3 = modal && modal.querySelector('h3');
    const n = L.querySelectorAll('.map-switch-pick[data-id]').length;
    if (h3) { let c = h3.querySelector('.cont354'); if (!c) { c = document.createElement('span'); c.className = 'cont354'; c.style.cssText = 'font-size:13px;font-weight:500;opacity:.75;margin-left:6px'; h3.appendChild(c); } const t = '(' + n + ' ' + (n === 1 ? 'mapa' : 'mapas') + ')'; if (c.textContent !== t) c.textContent = t; }
    if (modal && !modal.querySelector('.bancos354-btn')) { const del = modal.querySelector('#map-switch-del-todos'); if (del) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn block secondary bancos354-btn'; b.style.marginTop = '8px'; b.textContent = '🗄️ Bancos do app neste navegador (recuperar / excluir)'; b.title = 'Os bancos IndexedDB do app neste navegador: ver, recuperar mapas de um banco antigo, baixar como backup e excluir'; b.onclick = () => abrirJanela(); del.after(b); } }
    const P = window.PSM; L.querySelectorAll('.map-switch-pick[data-id]').forEach((b) => { if (b._datas354) return; const m = P && P.activeState && P.activeState.get(b.dataset.id); if (!m) return; b._datas354 = true; b.title = (b.title ? b.title + '\n' : '') + 'Criado originalmente em: ' + dataBR(m.criadoEm) + '\nModificado em: ' + dataBR(m.atualizadoEm) + '\nÚltima consulta: ' + dataBR(m.ultimaConsulta); });
  }
  function botaoConfig() {
    const ab = document.getElementById('st-dbm-abrir'); if (!ab || ab.parentElement.querySelector('.bancos354-cfg')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm bancos354-cfg'; b.style.marginLeft = '6px'; b.textContent = '🗄️ Bancos do app (IndexedDB)'; b.title = 'Ver, recuperar e excluir os bancos do app neste navegador (o mesmo que F12 › Aplicativo › IndexedDB)'; b.onclick = () => abrirJanela(); ab.after(b);
  }
  /* "Última consulta" do mapa: gravada ao abrir o mapa (no registro do mapa; criadoEm nunca muda; atualizadoEm é do app) */
  function instalarConsulta() {
    const DB = window.DB; if (!DB || !DB.setCurrentMap || DB._consulta354) return !!(DB && DB._consulta354); DB._consulta354 = true;
    const s0 = DB.setCurrentMap;
    DB.setCurrentMap = async function (id) {
      const r = await s0.apply(this, arguments);
      setTimeout(async () => { try { const P = window.PSM, m = P && P.activeState && P.activeState.get(id); if (!m) return; m.ultimaConsulta = new Date().toISOString(); if (!m.criadoEm) m.criadoEm = m.atualizadoEm || m.ultimaConsulta;
        if (DB.salvarRegistroMapa354) await DB.salvarRegistroMapa354(m); } catch (e) { /* ignora */ } }, 2500);
      return r;
    };
    /* só o registro do mapa (nome, datas…), sem regravar os blocos — o mesmo caminho do "resumo" da 335ª */
    DB.salvarRegistroMapa354 = async function (m) {
      const P = window.PSM; if (!P || !P.io) return;
      const { tx, reqToPromise, STORES } = P.io;
      await tx([STORES.maps], 'readwrite', (t) => reqToPromise(t.objectStore(STORES.maps).get(m.id)).then((rec) => { if (!rec) return null; rec.ultimaConsulta = m.ultimaConsulta; if (!rec.criadoEm && m.criadoEm) rec.criadoEm = m.criadoEm; return reqToPromise(t.objectStore(STORES.maps).put(rec)); }), 'última consulta do mapa');
    };
    return true;
  }
  /* ───────── configurações num banco à parte ─────────
     Pedido: "deve haver um banco específico para o mapa. Para não ter que repor as configurações feitas nas 'configurações 3D' ou outras
     configurações guardadas ao excluir o banco pelo 'F12' -> aba Aplicativo -> IndexedDB | botão Excluir banco de dados." — toda configuração
     gravada (DB.setSetting) ganha uma cópia no banco "catalogacao_config_354"; se o banco principal some (excluído pelo F12), na leitura a cópia
     volta. "⚙️ Configurações de fábrica" continua zerando tudo (ela limpa o localStorage, e sem a marca a cópia é apagada em vez de usada). */
  const CFG_DB = 'catalogacao_config_354', MARCA = 'cfg354.espelho';
  let cfgDb = null;
  function abrirCfg() { if (cfgDb) return cfgDb; cfgDb = new Promise((ok, er) => { const r = indexedDB.open(CFG_DB, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('settings')) r.result.createObjectStore('settings', { keyPath: 'key' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => er(r.error); }); return cfgDb; }
  const marcado = () => { try { return localStorage.getItem(MARCA) === '1'; } catch (e) { return false; } };
  async function espelhar(key, value) { try { const db = await abrirCfg(); await req(db.transaction('settings', 'readwrite').objectStore('settings').put({ key, value: JSON.parse(JSON.stringify(value === undefined ? null : value)), em: new Date().toISOString() })); localStorage.setItem(MARCA, '1'); } catch (e) { /* melhor esforço */ } }
  async function doEspelho(key) { try { const db = await abrirCfg(); const r = await req(db.transaction('settings', 'readonly').objectStore('settings').get(key)); return r ? r.value : undefined; } catch (e) { return undefined; } }
  const vazio = (v) => v == null || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  function instalarEspelho() {
    const DB = window.DB; if (!DB || !DB.setSetting || !DB.getSetting) return false; if (DB._espelho354) return true; DB._espelho354 = true;
    if (!marcado()) { try { indexedDB.deleteDatabase(CFG_DB); cfgDb = null; } catch (e) { /* ignora */ } }   /* sem a marca = configurações de fábrica (ou 1ª vez): a cópia antiga não vale */
    const s0 = DB.setSetting, g0 = DB.getSetting;
    DB.setSetting = async function (key, value) { const r = await s0.apply(this, arguments); espelhar(key, value); return r; };
    DB.getSetting = async function (key, padrao) {
      const v = await g0.apply(this, arguments);
      if (marcado() && (vazio(v) || (padrao !== undefined && v === padrao))) { const e = await doEspelho(key); if (!vazio(e)) { try { await s0.call(this, key, e); } catch (er) { /* ignora */ } return e; } }
      return v;
    };
    return true;
  }
  function iniciar() { const a = instalarImportacao(), b = instalarConsulta(), c = instalarEspelho(); if (!(a && b && c)) setTimeout(iniciar, 800); }
  iniciar(); setInterval(() => { try { lista(); botaoConfig(); } catch (e) { /* ignora */ } }, 500);
  window.Bancos354 = { abrirJanela, excluirEmUso359, tela359, listar, lerTudo, escolherExcluidos, aoImportar, PREFIXO, atualNome, listarOutros, infoOutro, OUTROS };
})();
