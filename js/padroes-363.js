/* ============================================================================================================================================
 * js/padroes-363.js — [363ª, lote B] "📌 DEFINIR PADRÕES" EM ARQUIVOS SEPARADOS, TAMBÉM PARA A PLANTA BAIXA, O VER EM 3D E O APP INTEIRO
 * (window.Padroes363).
 *
 * Pedido (verbatim): "Assim como nas 'configurações do app', nas 'configurações 2D' e nas 'configurações 3D' tem o botão 'Definir padrões', deve
 * ter também para o 'Planta baixa' e para o 'Ver em 3D', além de para o app inteiro (vários arquivos). Posições de botão, configurações,
 * modificações de personalização tudo deve poder ser configurável e poder ser definido como o novo padrão. Todos eles acabam gerando um arquivo
 * 'padroes-app.js', porém se fizer alterações nas 'configurações 2D' e nas 'configurações 3D' e se desejar definir os dois padrões, um acabará
 * sobrescrevendo o outro. Acredito que deve ser em arquivos separados. Sempre deve a definição do padrão do app no início do arquivo e um
 * comentário mais abaixo desse padrão dizendo: 'Apague tudo a partir daqui para baixo para voltar aos padrões do app'. [...] Ao se clicar em
 * 'Definir padrões', no topo da janela aparece o texto 'xxx opção(ões) desta janela viraram o novo padrão.'. O verbo deve ser no futuro [...]"
 *
 * Como funciona:
 *  • ARQUIVOS: js/padroes/padroes-config-app.js, padroes-config-2d.js, padroes-config-3d.js, padroes-planta-baixa.js e padroes-ver-em-3d.js.
 *    Cada um começa com o padrão de fábrica (vazio) e, depois do comentário "Apague tudo a partir daqui para baixo para voltar aos padrões
 *    do app", vem o que foi definido. Apagar dali para baixo = padrão de fábrica, mesmo sem os arquivos originais.
 *  • O botão 📌 Definir padrões (Configurações do app, 2D e 3D) abre um menu: "Desta janela", "Da Planta baixa inteira" (no 2D), "Do Ver em
 *    3D inteiro" (no 3D) e "Do app inteiro" (todos os arquivos de uma vez: no file:/// baixa um .zip com a pasta js/padroes).
 *  • PLANTA BAIXA / VER EM 3D: além das opções da janela de configurações, entram as PERSONALIZAÇÕES gravadas no aparelho (localStorage:
 *    posições e espelhos de botões, barras, janela Ferramentas, linha da descrição, nome do mapa, estilos das Camadas…) e as opções soltas
 *    (DB.setSetting). Para saber de qual tela cada uma é, este módulo anota em que tela ela foi mudada (planta, 3D ou app); as antigas, ainda
 *    sem anotação, são reconhecidas pelo nome. Ficam fora: dados (mapas, itens, cópias), caches, carimbos de tempo, servidor e aparelho.
 *  • Ao abrir o app, os 5 arquivos (e o antigo js/padroes-app.js) entram em window.PADROES_APP, o mesmo mecanismo da 305ª/352ª: opção ausente
 *    = vale o padrão; localStorage ausente = é preenchido (uma vez por conjunto de padrões).
 *  • Servidor local: grava direto (ação 'salvar-padroes363' do receive.php e do servidor Node, só para js/padroes/*.js e só pelo próprio PC).
 * JavaScript global puro; funciona em file:///. Carregado ANTES do db.js.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Padroes363) return;
  const ARQS = [
    ['config-app', 'padroes-config-app.js', 'Configurações do app'],
    ['config-2d', 'padroes-config-2d.js', 'Configurações 2D'],
    ['config-3d', 'padroes-config-3d.js', 'Configurações 3D'],
    ['planta-baixa', 'padroes-planta-baixa.js', 'Planta baixa inteira'],
    ['ver-em-3d', 'padroes-ver-em-3d.js', 'Ver em 3D inteiro'],
  ];
  const INFO = {}; ARQS.forEach(([k, f, n]) => { INFO[k] = { arq: f, nome: n }; });
  const DESC = {
    'config-app': 'Configurações do app (⚙️ do cabeçalho)', 'config-2d': 'Configurações 2D (⚙️2D da Planta baixa)', 'config-3d': 'Configurações 3D (⚙️3D do Ver em 3D)',
    'planta-baixa': 'Planta baixa inteira (botões, barras, janelas e personalização do mapa 2D)', 'ver-em-3d': 'Ver em 3D inteiro (botões, barras e personalização do 3D)',
  };
  const copia = (v) => { try { return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; } catch (e) { return v; } };
  const FORA = /(aparelho|servidor|senha|token|ultim[oa]s?[A-Z_]|lastSync|sessao|session|currentMap|mapaAtual|mapaAberto|historico|Dispositivo|^_)/i;
  const FORA_LS = /(backup|cache|previa|thumb|passos|^log|_log|historic|hist_|fila|queue|pendente|sync|token|senha|servidor|aparelho|device|sess|ultim|last|^_|padroes|padroesApp|timestamp|rascunho|draft|^mapa_|^map_|catalogo-|itens|^item|indexeddb|idb|fotos?_|blob|base64|recentes|undo|redo)/i;
  const LIM = 200000;

  /* ═════════ 1) junta os arquivos em window.PADROES_APP ═════════ */
  function juntar() {
    const A = window.PADROES_ARQ363 || {}; let p = window.PADROES_APP && typeof window.PADROES_APP === 'object' ? window.PADROES_APP : null;
    const ids = [];
    ARQS.forEach(([k]) => {
      const j = A[k]; if (!j || typeof j !== 'object') return;
      const vazio = !Object.keys(j.settings || {}).length && !Object.keys(j.mapa3dConfig || {}).length && !Object.keys(j.local || {}).length; if (vazio) return;
      if (!p) p = { settings: {}, local: {}, id: '' }; p.settings = p.settings || {}; p.local = p.local || {};
      Object.keys(j.settings || {}).forEach((c) => { if (c !== 'mapa3dConfig' && !(c in p.settings)) p.settings[c] = copia(j.settings[c]); });
      if (Object.keys(j.mapa3dConfig || {}).length) { const mc = p.settings.mapa3dConfig && typeof p.settings.mapa3dConfig === 'object' ? p.settings.mapa3dConfig : {}; Object.keys(j.mapa3dConfig).forEach((c) => { if (!(c in mc)) mc[c] = copia(j.mapa3dConfig[c]); }); p.settings.mapa3dConfig = mc; }
      Object.keys(j.local || {}).forEach((c) => { if (!(c in p.local) && typeof j.local[c] === 'string') p.local[c] = j.local[c]; });
      ids.push(k + ':' + (j.id || j.gravadoEm || '1'));
    });
    if (p && ids.length) { p.id = (p.id ? p.id + '+' : '') + 'arq363:' + ids.join(','); window.PADROES_APP = p; }
  }
  try { juntar(); } catch (e) { console.warn('[363ª] padrões:', e); }

  /* ═════════ 2) em que tela cada personalização foi mudada ═════════ */
  const CTXK = 'padroes363-ctx';
  let CTX = {}; try { CTX = JSON.parse(localStorage.getItem(CTXK) || '{}') || {}; } catch (e) { CTX = {}; }
  function telaAtual() {
    try { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected) return '3d'; } catch (e) { /* ignora */ }
    try { const M = window.MapView; if (M && M._screen === 'planta' && M._rootEl && M._rootEl.isConnected) return 'planta'; } catch (e) { /* ignora */ }
    return 'app';
  }
  let set0 = null, tmCtx = 0;
  function gravarCtx() { clearTimeout(tmCtx); tmCtx = setTimeout(() => { try { (set0 || Storage.prototype.setItem).call(localStorage, CTXK, JSON.stringify(CTX)); } catch (e) { /* cheio */ } }, 1500); }
  function anotar(k) { if (typeof k !== 'string' || k === CTXK || k === 'padroesAppAplicados') return; const t = telaAtual(); if (CTX[k] !== t) { CTX[k] = t; gravarCtx(); } }
  try {
    const sp = Storage.prototype; set0 = sp.setItem;
    sp.setItem = function (k, v) { const r = set0.apply(this, arguments); try { if (this === window.localStorage) anotar(String(k)); } catch (e) { /* ignora */ } return r; };
  } catch (e) { /* sem localStorage */ }
  function instalarDB() {
    const DB = window.DB; if (!DB || DB._p363) return !!(DB && DB._p363); DB._p363 = true;
    const s0 = DB.setSetting; DB.setSetting = function (k) { try { if (typeof k === 'string' && k !== 'mapa3dConfig') anotar('db:' + k); } catch (e) { /* ignora */ } return s0.apply(this, arguments); };
    return true;
  }
  /** tela de uma chave ainda sem anotação, pelo nome */
  function telaPorNome(k) {
    if (/(^|[^a-z])(3d|v3d|view3d|ver3d)|f8|mochila|minimapa|lod|fps|cena|camera3d|mira|hud3d|rodape3d|barra3d|telas362|sel329|ferr360/i.test(k)) return '3d';
    if (/2d|tbm|bbm|barras|camad|ferr|cab3|desc363|nome363|ptool|planta|map2d|esp362|botoes|segurar|grade|toolctx|layers/i.test(k)) return 'planta';
    return 'app';
  }
  const telaDe = (k) => CTX[k] || telaPorNome(k.replace(/^db:/, ''));

  /* ═════════ 3) valores de cada arquivo ═════════ */
  function localDe(filtro) {
    const out = {}; let n = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || FORA_LS.test(k) || k === CTXK) continue; if (!filtro(telaDe(k))) continue; const v = localStorage.getItem(k); if (v == null || v.length > LIM) continue; out[k] = v; n++; } } catch (e) { /* ignora */ }
    return out;
  }
  async function soltasDe(filtro) {
    const out = {}; const DB = window.DB; if (!DB || !DB.getAllSettings) return out;
    let all = {}; try { all = await DB.getAllSettings(); } catch (e) { all = {}; }
    Object.keys(all || {}).forEach((k) => { if (k === 'mapa3dConfig' || FORA.test(k)) return; if (!CTX['db:' + k]) return; if (!filtro(CTX['db:' + k])) return; const v = all[k]; if (v === undefined || typeof v === 'function') return; let t = ''; try { t = JSON.stringify(v); } catch (e) { return; } if (t && t.length > LIM) return; out[k] = copia(v); });
    return out;
  }
  async function daJanela(ctx) {
    const P = window.Padroes352; if (!P || !P.valoresDe) return { settings: {}, mapa3dConfig: {}, nota: 'o módulo 352 não está nesta versão' };
    try { const v = await P.valoresDe(ctx); return { settings: v.settings || {}, mapa3dConfig: v.mapa3dConfig || {} }; } catch (e) { return { settings: {}, mapa3dConfig: {}, nota: 'abra a janela de configurações ' + (ctx === '2d' ? '2D' : ctx === '3d' ? '3D' : 'do app') + ' para incluir as opções dela' }; }
  }
  async function valoresDe(chave) {
    if (chave === 'config-app') return Object.assign(await daJanela('app'), { local: {} });
    if (chave === 'config-2d') return Object.assign(await daJanela('2d'), { local: {} });
    if (chave === 'config-3d') return Object.assign(await daJanela('3d'), { local: {} });
    if (chave === 'planta-baixa') { const j = await daJanela('2d'); return { settings: Object.assign({}, j.settings, await soltasDe((t) => t === 'planta')), mapa3dConfig: j.mapa3dConfig, local: localDe((t) => t === 'planta'), nota: j.nota }; }
    if (chave === 'ver-em-3d') { const j = await daJanela('3d'); return { settings: Object.assign({}, j.settings, await soltasDe((t) => t === '3d')), mapa3dConfig: j.mapa3dConfig, local: localDe((t) => t === '3d'), nota: j.nota }; }
    throw new Error('arquivo desconhecido: ' + chave);
  }
  /** o app inteiro: tudo o que está gravado, distribuído pelos 5 arquivos */
  async function valoresTudo() {
    const DB = window.DB, R = {}; ARQS.forEach(([k]) => { R[k] = { settings: {}, mapa3dConfig: {}, local: {} }; });
    let all = {}; try { all = DB && DB.getAllSettings ? await DB.getAllSettings() : {}; } catch (e) { all = {}; }
    Object.keys(all || {}).forEach((k) => { if (k === 'mapa3dConfig' || FORA.test(k)) return; const v = all[k]; if (v === undefined || typeof v === 'function') return; let t = ''; try { t = JSON.stringify(v); } catch (e) { return; } if (t && t.length > LIM) return;
      const tl = CTX['db:' + k]; R[tl === 'planta' ? 'planta-baixa' : tl === '3d' ? 'ver-em-3d' : 'config-app'].settings[k] = copia(v); });
    const c = (window.MapConfig && MapConfig._cache) || (all && all.mapa3dConfig) || {}, L2 = window.Padroes352 && Padroes352.LIDAS && Padroes352.LIDAS['2d'];
    Object.keys(c).forEach((k) => { if (FORA.test(k) || typeof c[k] === 'function') return; let t = ''; try { t = JSON.stringify(c[k]); } catch (e) { return; } if (t && t.length > LIM) return; R[L2 && L2.mc && L2.mc.has(k) ? 'config-2d' : 'config-3d'].mapa3dConfig[k] = copia(c[k]); });
    const loc = localDe(() => true); Object.keys(loc).forEach((k) => { const tl = telaDe(k); R[tl === 'planta' ? 'planta-baixa' : tl === '3d' ? 'ver-em-3d' : 'config-app'].local[k] = loc[k]; });
    return R;
  }

  /* ═════════ 4) texto do arquivo ═════════ */
  function textoArquivo(chave, v) {
    const I = INFO[chave], d = DESC[chave];
    const obj = { versao: 1, id: 'p' + Date.now().toString(36), gravadoEm: new Date().toISOString(), settings: v.settings || {}, mapa3dConfig: v.mapa3dConfig || {}, local: v.local || {} };
    return '/* js/padroes/' + I.arq + ' — PADRÕES DO APP: ' + d + '.\n'
      + ' * Gerado pelo botão "📌 Definir padrões" (escolha "' + d.split(' (')[0] + '" ou "Do app inteiro"). Cada parte do app tem o SEU arquivo nesta\n'
      + ' * pasta (js/padroes/), para que definir os padrões de uma não apague os da outra.\n'
      + ' * Valem para quem ainda não mudou a opção e depois de "Configurações de fábrica"; o que a pessoa já mudou continua dela.\n'
      + ' * Para trocar: grave pelo botão (servidor local) ou substitua este arquivo pelo que o botão baixou (file:///). */\n'
      + 'window.PADROES_ARQ363 = window.PADROES_ARQ363 || {};\n'
      + '/* Padrão de fábrica do app (vazio = os valores de sempre): */\n'
      + "window.PADROES_ARQ363['" + chave + "'] = { versao: 1, id: '', gravadoEm: '', settings: {}, mapa3dConfig: {}, local: {} };\n\n"
      + '/* ═══════════ Apague tudo a partir daqui para baixo para voltar aos padrões do app ═══════════ */\n'
      + '/* Definido em ' + new Date().toLocaleString('pt-BR') + ': */\n'
      + "window.PADROES_ARQ363['" + chave + "'] = " + JSON.stringify(obj, null, 1) + ';\n';
  }
  const conta = (v) => Object.keys(v.settings || {}).length + Object.keys(v.mapa3dConfig || {}).length + Object.keys(v.local || {}).length;

  /* ═════════ 5) gravar (servidor local) ou baixar ═════════ */
  const localServidor = () => /^https?:$/.test(location.protocol) && /^(localhost|127\.|\[::1\])/.test(location.hostname);
  async function urlServidor() { try { return (window.ServidorApp && ServidorApp.url) || (await (window.DB && DB.getSetting('servidorUrl', ''))) || 'server/receive.php'; } catch (e) { return 'server/receive.php'; } }
  async function gravarServidor(chave, txt) {
    const res = await fetch(await urlServidor(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'salvar-padroes363', arquivo: INFO[chave].arq, texto: txt }) });
    const j = await res.json().catch(() => null); if (j && j.ok) return j.caminho || ('js/padroes/' + INFO[chave].arq);
    throw new Error((j && j.erro) || ('o servidor respondeu ' + res.status));
  }
  function baixar(nome, blob) { if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); } }
  async function zip(arqs) {
    if (!window.JSZip) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/jszip.min.js'; s.onload = ok; s.onerror = () => ko(new Error('não carregou lib/jszip.min.js')); document.head.appendChild(s); });
    const z = new JSZip(); arqs.forEach((a) => z.file('js/padroes/' + a.arq, a.txt));
    z.file('LEIA-ME-padroes.txt', 'Padrões do app gerados por "📌 Definir padrões › Do app inteiro" em ' + new Date().toLocaleString('pt-BR') + '.\r\n\r\nComo usar: descompacte este .zip DENTRO da pasta do app (a que tem o index.html), deixando substituir os arquivos da pasta js\\padroes.\r\nDepois recarregue o app com Ctrl+F5.\r\n\r\nPara voltar aos padrões de fábrica: abra o arquivo e apague tudo a partir da linha\r\n"Apague tudo a partir daqui para baixo para voltar aos padrões do app".\r\n\r\nArquivos:\r\n' + arqs.map((a) => '  js\\padroes\\' + a.arq + '  (' + a.n + ' opção(ões))').join('\r\n') + '\r\n');
    return z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  }
  async function definir(chave) {
    let lista;
    try {
      if (chave === 'tudo') { const R = await valoresTudo(); lista = ARQS.map(([k]) => ({ chave: k, arq: INFO[k].arq, v: R[k] })); }
      else lista = [{ chave, arq: INFO[chave].arq, v: await valoresDe(chave) }];
    } catch (e) { toast('📌 Não deu para definir os padrões: ' + e.message, 'error'); return null; }
    lista.forEach((a) => { a.txt = textoArquivo(a.chave, a.v); a.n = conta(a.v); });
    const R = { chave, lista, gravados: [], erro: null };
    if (localServidor()) {
      for (const a of lista) { try { R.gravados.push(await gravarServidor(a.chave, a.txt)); } catch (e) { R.erro = e.message; break; } }
    }
    if (!R.erro && R.gravados.length === lista.length) lista.forEach((a) => { (window.PADROES_ARQ363 = window.PADROES_ARQ363 || {})[a.chave] = copia(Object.assign({ versao: 1 }, a.v)); });
    janela(R); return R;
  }
  function janela(R) {
    const tudo = R.chave === 'tudo', n = R.lista.reduce((s, a) => s + a.n, 0), gravou = R.gravados.length === R.lista.length && !R.erro;
    const titulo = tudo ? 'o app inteiro' : DESC[R.chave];
    const f = document.createElement('div'); f.className = 'p363-fundo';
    f.style.cssText = 'position:fixed;inset:0;z-index:2147482600;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px';
    const nomeArq = tudo ? 'padroes-do-app.zip' : R.lista[0].arq;
    const notas = R.lista.map((a) => a.v.nota).filter(Boolean);
    f.innerHTML = '<div style="width:min(600px,100%);max-height:calc(100vh - 24px);overflow:auto;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;padding:16px;font:14px system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.55)">'
      + '<h3 style="margin:0 0 8px">📌 Padrões — ' + esc(titulo) + '</h3>'
      + '<p style="margin:0 0 8px" data-p363="frase">' + n + ' opção(ões) ' + (tudo ? 'do app' : 'desta ' + (/inteir/.test(titulo) ? 'tela' : 'janela')) + (gravou ? ' foram gravadas e virarão o novo padrão ao recarregar.' : ' virarão o novo padrão.') + '</p>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin:0 0 8px">' + R.lista.map((a) => '<tr><td style="padding:2px 6px;border-bottom:1px solid #2a2f39"><code>js/padroes/' + esc(a.arq) + '</code></td><td style="padding:2px 6px;border-bottom:1px solid #2a2f39;text-align:right">' + Object.keys(a.v.settings || {}).length + ' opção(ões) · ' + Object.keys(a.v.mapa3dConfig || {}).length + ' do 2D/3D · ' + Object.keys(a.v.local || {}).length + ' personalização(ões)</td></tr>').join('') + '</table>'
      + (notas.length ? '<p style="margin:0 0 8px;color:#fde68a;font-size:12.5px">⚠️ ' + esc(notas.join('; ')) + '.</p>' : '')
      + (gravou ? '<p style="margin:0 0 8px">✅ Gravado direto nos arquivos do app (servidor local). Recarregue com Ctrl+F5 nos outros aparelhos/abas.</p>'
        : (R.erro ? '<p style="margin:0 0 8px;color:#fca5a5">Não deu para gravar pelo servidor (' + esc(R.erro) + '). Baixe o arquivo:</p>' : '')
          + '<p style="margin:0 0 6px">Aberto pelo <b>file:///</b> o navegador não pode escrever nos arquivos do app. Baixe ' + (tudo ? 'o .zip' : 'o arquivo') + ' e coloque no lugar do que já existe:</p>'
          + '<ol style="margin:0 0 8px;padding-left:20px;line-height:1.5"><li>Clique em <b>⬇️ Baixar ' + esc(nomeArq) + '</b>.</li><li>' + (tudo ? 'Descompacte o .zip <b>dentro da pasta do app</b> (a que tem o index.html), deixando substituir os arquivos de <b>js/padroes</b>.' : 'Abra a pasta do app (a que tem o index.html) › <b>js</b> › <b>padroes</b> e substitua o arquivo <b>' + esc(nomeArq) + '</b> pelo baixado (mesmo nome).') + '</li><li>Recarregue o app com <b>Ctrl+F5</b>.</li></ol>')
      + '<p style="margin:0 0 8px;font-size:12.5px;opacity:.8">Cada parte do app tem o seu arquivo, então definir os padrões de uma não apaga os da outra. Para voltar ao padrão de fábrica sem os arquivos originais: abra o arquivo e <b>apague tudo a partir da linha "Apague tudo a partir daqui para baixo para voltar aos padrões do app"</b>.</p>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">' + (gravou ? '' : '<button type="button" data-p="baixar" style="padding:8px 14px;border-radius:8px;border:1px solid #2563eb;background:#2563eb;color:#fff;cursor:pointer">⬇️ Baixar ' + esc(nomeArq) + '</button>') + '<button type="button" data-p="fechar" style="padding:8px 14px;border-radius:8px;border:1px solid #4a5160;background:#2a2f39;color:#e8eaed;cursor:pointer">Fechar</button></div></div>';
    document.body.appendChild(f);
    f.addEventListener('mousedown', (e) => { if (e.target === f) f.remove(); });
    f.querySelector('[data-p="fechar"]').onclick = () => f.remove();
    const b = f.querySelector('[data-p="baixar"]'); if (b) b.onclick = async () => { try { if (tudo) baixar(nomeArq, await zip(R.lista)); else baixar(nomeArq, new Blob([R.lista[0].txt], { type: 'application/javascript;charset=utf-8' })); } catch (e) { toast('⬇️ ' + e.message, 'error'); } };
    return f;
  }

  /* ═════════ 6) o botão 📌 vira um menu ═════════ */
  function menu(bt) {
    document.querySelectorAll('.p363-menu').forEach((x) => x.remove());
    const sh = bt.closest('.mapconfig-sheet'), ctx = sh ? (sh.classList.contains('mapconfig-sheet--2d') ? '2d' : '3d') : 'app';
    const itens = ctx === '2d' ? [['config-2d', 'Desta janela (Configurações 2D)'], ['planta-baixa', 'Da Planta baixa inteira (configurações 2D + botões, barras, janelas e personalização)'], ['tudo', 'Do app inteiro (todos os arquivos)']]
      : ctx === '3d' ? [['config-3d', 'Desta janela (Configurações 3D)'], ['ver-em-3d', 'Do Ver em 3D inteiro (configurações 3D + botões, barras e personalização)'], ['tudo', 'Do app inteiro (todos os arquivos)']]
        : [['config-app', 'Desta janela (Configurações do app)'], ['tudo', 'Do app inteiro (todos os arquivos)']];
    const m = document.createElement('div'); m.className = 'p363-menu';
    m.innerHTML = '<div style="font-size:11.5px;opacity:.75;padding:2px 6px 6px">📌 Definir os valores atuais como padrão de…</div>' + itens.map(([k, r]) => '<button type="button" data-p363="' + k + '">' + esc(r) + (k !== 'tudo' ? '<small>js/padroes/' + INFO[k].arq + '</small>' : '<small>js/padroes/*.js (5 arquivos)</small>') + '</button>').join('');
    document.body.appendChild(m);
    const r = bt.getBoundingClientRect(); m.style.left = Math.max(6, Math.min(window.innerWidth - 330, r.left)) + 'px'; m.style.top = Math.min(window.innerHeight - m.offsetHeight - 6, r.bottom + 4) + 'px';
    m.addEventListener('click', (e) => { const x = e.target.closest('[data-p363]'); if (!x) return; e.stopPropagation(); m.remove(); definir(x.dataset.p363); });
    setTimeout(() => { const fora = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', fora, true); } }; document.addEventListener('pointerdown', fora, true); }, 0);
    return m;
  }
  document.addEventListener('click', (e) => { const bt = e.target.closest && e.target.closest('.btn-padroes352'); if (!bt) return; e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); menu(bt); }, true);
  const st = document.createElement('style');
  st.textContent = '.p363-menu{position:fixed;z-index:2147482700;width:320px;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:10px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.5);font:13px system-ui,sans-serif}'
    + '.p363-menu button{display:block;width:100%;text-align:left;background:transparent;color:inherit;border:1px solid transparent;border-radius:7px;padding:6px 8px;cursor:pointer;transition:background .12s}'
    + '.p363-menu button:hover{background:#1f2937;border-color:#4b5563}.p363-menu button:active{transform:scale(.98)}.p363-menu small{display:block;opacity:.6;font-size:11px;margin-top:2px}';
  (document.head || document.documentElement).appendChild(st);

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  let nI = 0; const iv = setInterval(() => { if (instalarDB() || ++nI > 300) clearInterval(iv); }, 100);
  window.Padroes363 = { ARQS, INFO, juntar, valoresDe, valoresTudo, textoArquivo, definir, menu, telaAtual, telaDe, CTX: () => CTX };
})();
