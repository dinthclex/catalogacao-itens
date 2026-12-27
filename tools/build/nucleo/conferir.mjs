// nucleo/conferir.mjs: confere o resultado. Primeiro os arquivos; depois, se pedido, no Chrome ou Edge que já existe no computador.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { parseSync } from 'vite';
import { lerPagina, remoto } from '../preparar-entrada.mjs';
import { existe } from './util.mjs';
import { servirPasta } from './servir.mjs';

/* só compila, não executa */
function sintaxe(nome, codigo, tipo) { if (tipo === 'module') return parseSync(nome, codigo, { sourceType: 'module' }).errors?.[0]?.message; try { new vm.Script(codigo, { filename: nome }); return null; } catch (e) { return e.message; } }

export function conferirArquivos(saida, paginas) {
  const falhas = []; let vistos = 0;
  for (const pg of paginas) {
    const html = fs.readFileSync(path.join(saida, pg), 'utf8');
    for (const t of lerPagina(html).tags) {
      const u = t.nome === 'script' ? t.at.src : /\b(stylesheet|manifest|icon)\b/i.test(t.at.rel || '') ? t.at.href : null;
      const tipo = t.nome === 'script' ? (/^module$/i.test(t.at.type || '') ? 'module' : !t.at.type || /javascript/i.test(t.at.type) ? 'script' : null) : null;
      if (u && !remoto(u)) {
        let rel = u.split(/[?#]/)[0]; try { rel = decodeURIComponent(rel); } catch { /* como está */ }
        const f = rel.startsWith('/') ? path.join(saida, rel) : path.join(saida, path.dirname(pg), rel); vistos++; if (!existe(f)) { falhas.push(pg + ' pede ' + u + ', que não está na saída'); continue; }
        if (tipo) { const e = sintaxe(u, fs.readFileSync(f, 'utf8'), tipo); if (e ) falhas.push(u + ': ' + e); }
      } else if (tipo && !u && t.corpo.trim()) { const e = sintaxe('embutido.js', t.corpo, tipo); if (e) falhas.push(pg + ', script embutido: ' + e); }
    }
  }
  return { vistos, falhas };
}

export function acharNavegador() {
  if (process.env.COMPOR_NAVEGADOR) return existe(process.env.COMPOR_NAVEGADOR) ? process.env.COMPOR_NAVEGADOR : null;
  const e = process.env, L = [];
  if (process.platform === 'win32') for (const b of [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean)) L.push(b + '\\Google\\Chrome\\Application\\chrome.exe', b + '\\Microsoft\\Edge\\Application\\msedge.exe', b + '\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', b + '\\Chromium\\Application\\chrome.exe');
  else if (process.platform === 'darwin') for (const n of ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium']) L.push(`/Applications/${n}.app/Contents/MacOS/${n}`, `${os.homedir()}/Applications/${n}.app/Contents/MacOS/${n}`);
  else for (const d of (e.PATH || '').split(':')) for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser']) L.push(path.join(d, n));
  return L.find(existe) || null;
}

async function abrirNavegador(exe) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'compor-')), args = ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--mute-audio', '--window-size=1280,800', 'about:blank'];
  if (process.getuid?.() === 0) args.unshift('--no-sandbox');
  const p = spawn(exe, args, { stdio: 'ignore' }); let caiu = null; p.on('error', (e) => { caiu = e; }); p.on('exit', () => { caiu = caiu || new Error('o navegador fechou sozinho'); });
  const fechar = async () => { p.kill(); for (let i = 0; i < 10; i++) { await new Promise((r) => setTimeout(r, 200)); try { fs.rmSync(perfil, { recursive: true, force: true }); return; } catch { /* o navegador ainda está soltando os arquivos */ } } };
  try {
    const porta = path.join(perfil, 'DevToolsActivePort'); for (let i = 0; !existe(porta) || !fs.readFileSync(porta, 'utf8').includes('/'); i++) { if (caiu) throw caiu; if (i > 150) throw new Error('o navegador não respondeu em 15 s'); await new Promise((r) => setTimeout(r, 100)); }
    const [n, c] = fs.readFileSync(porta, 'utf8').trim().split('\n'), ws = new WebSocket('ws://127.0.0.1:' + n + c); await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('sem conexão com o navegador')); });
    let id = 0; const espera = new Map(), ouvintes = new Set();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const x = espera.get(d.id); espera.delete(d.id); if (x) d.error ? x[1](new Error(d.error.message)) : x[0](d.result); } else ouvintes.forEach((f) => f(d)); };
    ws.onclose = () => { espera.forEach((x) => x[1](new Error('o navegador fechou'))); espera.clear(); };
    return { pede: (method, params, sessionId) => new Promise((ok, ko) => { espera.set(++id, [ok, ko]); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); }), ouvir: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, fechar: async () => { try { ws.close(); } catch { /* já fechou */ } await fechar(); } };
  } catch (e) { await fechar(); throw e; }
}

/** abre um endereço e anota erros, pedidos e variáveis globais. Os dados ficam num perfil temporário, apagado no fim. */
async function medir(nav, url, espera) {
  const { browserContextId } = await nav.pede('Target.createBrowserContext'), { targetId } = await nav.pede('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await nav.pede('Target.attachToTarget', { targetId, flatten: true });
  const r = { erros: [], faltam: [], pedidos: 0 }, urls = new Map(); let carregou; const fim = new Promise((ok) => { carregou = ok; }); let contando = true;
  const curto = (t) => String(t || '').split('\n')[0].replace(/^Uncaught (\(in promise\) )?/, '').replace(/(?:file|https?):\/\/[^\s)]*\/([^\s/)]+)/g, '$1').slice(0, 240);
  const para = nav.ouvir((d) => { if (d.sessionId !== sessionId) return; const p = d.params;
    if (d.method === 'Runtime.exceptionThrown') r.erros.push(curto(p.exceptionDetails.exception?.description || p.exceptionDetails.text));
    else if (d.method === 'Page.javascriptDialogOpening') nav.pede('Page.handleJavaScriptDialog', { accept: false }, sessionId).catch(() => {});
    else if (d.method === 'Network.requestWillBeSent') { urls.set(p.requestId, p.request.url); if (contando && !/^(data|blob):/.test(p.request.url)) r.pedidos++; } else if (d.method === 'Network.loadingFailed' && !p.canceled) r.faltam.push(urls.get(p.requestId)); else if (d.method === 'Network.responseReceived' && p.response.status >= 400) r.faltam.push(p.response.url); else if (d.method === 'Page.loadEventFired') { contando = false; carregou(); } });
  for (const m of ['Page', 'Runtime', 'Network']) await nav.pede(m + '.enable', {}, sessionId);
  await nav.pede('Page.addScriptToEvaluateOnNewDocument', { source: 'Object.defineProperty(window,"__compor_nativas",{value:new Set(Object.getOwnPropertyNames(window)),enumerable:false})' }, sessionId);
  await nav.pede('Page.navigate', { url }, sessionId); const passou = await Promise.race([fim, new Promise((ok) => setTimeout(() => ok('tempo'), 120000).unref())]); if (passou === 'tempo') r.erros.push('a página não terminou de carregar em 2 minutos');
  await new Promise((x) => setTimeout(x, espera));
  const v = await nav.pede('Runtime.evaluate', { returnByValue: true, expression: '({g:Object.getOwnPropertyNames(window).filter(k=>k!=="__compor_nativas"&&!__compor_nativas.has(k)&&!/^\\d+$/.test(k)&&window[k]!==undefined),ms:Math.round((performance.getEntriesByType("navigation")[0]||{}).domContentLoadedEventEnd||0),n:document.getElementsByTagName("*").length})' }, sessionId);
  Object.assign(r, v.result?.value || {}); para(); await nav.pede('Target.disposeBrowserContext', { browserContextId }); const base = new URL('.', url).href; r.faltam = [...new Set(r.faltam.filter((u) => u && u.startsWith(base)).map((u) => { u = u.slice(base.length).split(/[?#]/)[0]; try { return decodeURIComponent(u); } catch { return u; } }))]; return r;
}

export async function conferirNavegador(raiz, saida, pagina, { fileUrl, espera = 3000, diz = () => {} }) {
  if (typeof WebSocket === 'undefined') throw new Error('a conferência no navegador precisa do Node 22 ou mais novo');
  const exe = acharNavegador(); if (!exe) throw new Error('não achei Chrome, Edge, Brave nem Chromium (dá para indicar um em COMPOR_NAVEGADOR)');
  const temModulo = lerPagina(fs.readFileSync(path.join(raiz, pagina), 'utf8')).tags.some((t) => /^module$/i.test(t.at.type || '')), nav = await abrirNavegador(exe); let sO, sC;
  try {
    sC = await servirPasta(saida); const arq = (d) => pathToFileURL(path.join(d, pagina)).href; if (!fileUrl || temModulo) sO = await servirPasta(raiz);
    diz('passo', 'abrindo o original'); const original = await medir(nav, sO ? sO.url + pagina : arq(raiz), espera);
    diz('passo', 'abrindo o composto'); const composto = await medir(nav, fileUrl ? arq(saida) : sC.url + pagina, espera);
    let servidor = null; if (fileUrl) { diz('passo', 'abrindo o composto por servidor'); servidor = await medir(nav, sC.url + pagina, espera); }
    const falhas = [], ascii = (t) => t.replace(/[^ -~]/g, '?'), tipo = (t) => /^\w*/.exec(t)[0], quantos = (L, t) => L.filter((e) => tipo(e) === t).length, vistos = new Set(original.erros.map(ascii));
    /* o texto de um erro pode mudar com a compactação; o que não pode é aparecer erro a mais */
    const novo = (r, onde) => { const mais = r.erros.filter((e) => quantos(r.erros, tipo(e)) > quantos(original.erros, tipo(e))), ineditos = mais.filter((e) => !vistos.has(ascii(e))); (ineditos.length ? ineditos : mais).slice(0, 5).forEach((e) => falhas.push('erro novo ' + onde + ': ' + e)); r.faltam.filter((u) => existe(path.join(path.dirname(path.join(raiz, pagina)), u))).slice(0, 5).forEach((u) => falhas.push('não carregou ' + onde + ': ' + u)); };
    novo(composto, fileUrl ? 'em file:///' : 'no servidor'); if (servidor) novo(servidor, 'no servidor');
    const tem = new Set(composto.g || []), sumiram = (original.g || []).filter((k) => !tem.has(k)); if (sumiram.length) falhas.push(sumiram.length + ' variáveis globais sumiram: ' + sumiram.slice(0, 8).join(', '));
    const fica = (r) => r && ({ pedidos: r.pedidos, ms: r.ms, erros: r.erros.length, globais: (r.g || []).length });
    return { navegador: path.basename(exe).replace(/\.exe$/i, ''), original: fica(original), composto: fica(composto), servidor: fica(servidor), falhas };
  } finally { await nav.fechar(); sO?.fechar(); sC?.fechar(); }
}
