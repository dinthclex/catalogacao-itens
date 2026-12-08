/* ============================================================================================================================================
 * js/padroes-352.js — [352ª rodada] "📌 DEFINIR PADRÕES" NAS CONFIGURAÇÕES DO APP, 2D E 3D (window.Padroes352)
 *
 * Pedido literal: "Em cada janela de configurações do app ('configurações do app', 'configurações 2D' e 'configurações 3D'), deve haver um
 * botão de 'definir padrões'. Ao clicar nesse botão, as configurações atuais são definidas como os padrões do app. Se estiver rodando em um
 * servidor local, deve gravar direto nos arquivos. E, se estiver rodando em 'file:///', então, deve aparecer uma janela com um botão para
 * fazer o download do arquivo em que os padrões daquela janela de configurações está. Nessa janela, deve ter a explicação de onde nas pastas
 * do app deve ser colocado o arquivo para substituir o já existente."
 *
 * Como funciona:
 *  • Os padrões ficam no arquivo js/padroes-app.js (window.PADROES_APP_ARQUIVO = { janelas: { app, '2d', '3d' } }). Ao abrir o app, este
 *    módulo os junta em window.PADROES_APP — o mesmo mecanismo da 305ª (js/db.js _padroesApp): uma configuração que a pessoa ainda não
 *    mudou (ou depois de "Configurações de fábrica") vale o padrão. O que ela já mudou continua dela.
 *  • QUAIS opções são "daquela janela": enquanto a janela é montada, este módulo anota cada opção que ela lê — as do blob das
 *    configurações do mapa (MapConfig, com um Proxy só durante a montagem) e as soltas (DB.getSetting). O botão grava só essas, com o
 *    valor atual; as das outras janelas ficam como estavam no arquivo.
 *  • Servidor local (http://localhost… — o próprio PC): grava js/padroes-app.js direto (ação 'salvar-padroes' do receive.php / Node).
 *    file:/// (ou outro aparelho): janela com o botão ⬇️ Baixar padroes-app.js e onde colocá-lo (pasta do app › js › padroes-app.js).
 *  • Ficam fora (são deste aparelho, não "padrões"): endereço do servidor, nome/id do aparelho, carimbos de última vez, mapa aberto.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Padroes352) return;
  const ARQ = () => window.PADROES_APP_ARQUIVO || { versao: 1, id: '', gravadoEm: '', janelas: {} };
  const FORA = /(aparelho|servidor|senha|token|ultim[oa]s?[A-Z_]|lastSync|sessao|session|currentMap|mapaAtual|mapaAberto|historico|Dispositivo|^_)/i;
  const copia = (v) => { try { return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; } catch (e) { return v; } };
  const NOMES = { app: 'Configurações do app', '2d': 'Configurações 2D', '3d': 'Configurações 3D' };

  /* 1) junta os padrões do arquivo em window.PADROES_APP (o que já estiver lá — versão exportada — vence) */
  function juntar() {
    const A = ARQ(), J = A.janelas || {}; let p = window.PADROES_APP && typeof window.PADROES_APP === 'object' ? window.PADROES_APP : null;
    const tem = Object.keys(J).some((k) => J[k] && ((J[k].settings && Object.keys(J[k].settings).length) || (J[k].mapa3dConfig && Object.keys(J[k].mapa3dConfig).length)));
    if (!tem) return;
    if (!p) p = { settings: {}, local: {}, id: '' }; p.settings = p.settings || {};
    ['app', '2d', '3d'].forEach((k) => { const j = J[k]; if (!j) return; Object.keys(j.settings || {}).forEach((c) => { if (!(c in p.settings)) p.settings[c] = copia(j.settings[c]); }); });
    const mc = Object.assign({}, (J['2d'] || {}).mapa3dConfig || {}, (J['3d'] || {}).mapa3dConfig || {});
    if (Object.keys(mc).length) p.settings.mapa3dConfig = Object.assign(mc, p.settings.mapa3dConfig || {});
    p.id = (p.id ? p.id + '+' : '') + 'arq352:' + (A.id || A.gravadoEm || '1');
    window.PADROES_APP = p;
  }
  try { juntar(); } catch (e) { console.warn('[352ª] padrões:', e); }

  /* 2) anota as opções lidas enquanto cada janela é montada */
  const LIDAS = { app: null, '2d': null, '3d': null };
  let gravando = null;   /* { ctx, mc:Set, soltas:Set } */
  function instalarDB() {
    const DB = window.DB; if (!DB || DB._p352) return !!(DB && DB._p352); DB._p352 = true;
    const g0 = DB.getSetting; DB.getSetting = function (k) { if (gravando && typeof k === 'string') gravando.soltas.add(k); return g0.apply(this, arguments); };
    return true;
  }
  function instalarMC() {
    const MC = window.MapConfig; if (!MC || MC._p352 || typeof MC.open !== 'function') return !!(MC && MC._p352); MC._p352 = true;
    const get0 = MC.get;
    MC.get = async function () { const c = await get0.apply(this, arguments); if (!gravando || gravando.ctx === 'app' || !c || typeof c !== 'object') return c; const G = gravando; return new Proxy(c, { get(t, k, r) { if (typeof k === 'string' && G === gravando) G.mc.add(k); return Reflect.get(t, k, r); } }); };
    const op0 = MC.open;
    MC.open = async function (map, opts) {
      const ctx = opts && opts.context === '2d' ? '2d' : '3d'; const G = { ctx, mc: new Set(), soltas: new Set() }; gravando = G;
      let r; try { r = await op0.apply(this, arguments); } finally { if (gravando === G) gravando = null; LIDAS[ctx] = G; }
      setTimeout(() => botaoMC(ctx), 0); return r;
    };
    return true;
  }
  function instalarSettings() {
    const SV = window.SettingsView; if (!SV || SV._p352 || typeof SV.mount !== 'function') return !!(SV && SV._p352); SV._p352 = true;
    const m0 = SV.mount;
    SV.mount = async function (container) {
      const G = { ctx: 'app', mc: new Set(), soltas: new Set() }; gravando = G;
      let r; try { r = await m0.apply(this, arguments); } finally { if (gravando === G) gravando = null; LIDAS.app = G; }
      try { botaoApp(container); } catch (e) { /* ignora */ } return r;
    };
    return true;
  }

  /* 3) o botão em cada janela */
  const BT = (ctx) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm btn-padroes352'; b.textContent = '📌 Definir padrões'; b.title = 'Define as opções ATUAIS desta janela (' + NOMES[ctx] + ') como os padrões do app: valem para quem ainda não mudou a opção e depois de "Configurações de fábrica". No servidor local grava js/padroes-app.js; no file:/// baixa o arquivo para você colocar na pasta do app.'; b.style.cssText = 'white-space:nowrap'; b.onclick = (e) => { e.stopPropagation(); definir(ctx); }; return b; };
  function botaoMC(ctx) {
    const sheets = [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected); const sh = sheets[sheets.length - 1]; if (!sh || sh.querySelector('.btn-padroes352')) return;
    const alvo = (sh.querySelector('#mc-toggle-selecionavel') || {}).parentNode || sh.querySelector('h3') && sh.querySelector('h3').parentNode; if (!alvo) return;
    alvo.insertBefore(BT(ctx), alvo.firstChild);
  }
  function botaoApp(container) {
    if (!container || container.querySelector('.btn-padroes352')) return;
    const w = document.createElement('div'); w.style.cssText = 'display:flex;justify-content:flex-end;gap:6px;margin:4px 0 8px'; w.appendChild(BT('app'));
    container.insertBefore(w, container.firstChild);
  }

  /* 4) monta o conteúdo novo e grava/baixa */
  async function valoresDe(ctx) {
    const G = LIDAS[ctx]; if (!G) throw new Error('abra a janela de novo (as opções dela ainda não foram lidas)');
    const DB = window.DB, out = { settings: {}, mapa3dConfig: {} };
    if (ctx !== 'app') { const c = window.MapConfig && MapConfig._cache || {}; G.mc.forEach((k) => { if (FORA.test(k) || !(k in c) || typeof c[k] === 'function') return; out.mapa3dConfig[k] = copia(c[k]); }); }
    for (const k of G.soltas) { if (k === 'mapa3dConfig' || FORA.test(k)) continue; let v; try { v = await DB.getSetting(k, undefined); } catch (e) { v = undefined; } if (v === undefined || typeof v === 'function') continue; let t = ''; try { t = JSON.stringify(v); } catch (e) { continue; } if (t && t.length > 200000) continue; out.settings[k] = copia(v); }
    if (!Object.keys(out.mapa3dConfig).length) delete out.mapa3dConfig;
    return out;
  }
  function textoArquivo(A) {
    return '/* js/padroes-app.js — [352ª] PADRÕES DO APP (gerado pelo botão "📌 Definir padrões" das Configurações do app, 2D e 3D).\n'
      + ' * Cada janela grava aqui só as opções dela; "Configurações de fábrica" volta para estes valores. Vazio = os padrões de sempre.\n'
      + ' * Para trocar: grave pelo botão (servidor local) ou substitua este arquivo pelo que o botão baixou (file:///). */\n'
      + 'window.PADROES_APP_ARQUIVO = ' + JSON.stringify(A, null, 1) + ';\n';
  }
  const localServidor = () => /^https?:$/.test(location.protocol) && /^(localhost|127\.|\[::1\])/.test(location.hostname);
  async function definir(ctx) {
    let v; try { v = await valoresDe(ctx); } catch (e) { toast('📌 Não deu para definir os padrões: ' + e.message, 'error'); return; }
    const A = copia(ARQ()); A.versao = 1; A.janelas = A.janelas || {}; A.janelas[ctx] = Object.assign({ gravadoEm: new Date().toISOString() }, v); A.gravadoEm = new Date().toISOString(); A.id = 'p' + Date.now().toString(36);
    const txt = textoArquivo(A), n = Object.keys(v.settings || {}).length + Object.keys(v.mapa3dConfig || {}).length;
    if (localServidor()) {
      try {
        const url = (window.ServidorApp && ServidorApp.url) || (await (window.DB && DB.getSetting('servidorUrl', ''))) || 'server/receive.php';
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'salvar-padroes', texto: txt }) });
        const j = await res.json().catch(() => null);
        if (j && j.ok) { window.PADROES_APP_ARQUIVO = A; janela(ctx, txt, n, j.caminho || 'js/padroes-app.js', true); return; }
        janela(ctx, txt, n, null, false, (j && j.erro) || ('o servidor respondeu ' + res.status));
      } catch (e) { janela(ctx, txt, n, null, false, e.message); }
      return;
    }
    window.PADROES_APP_ARQUIVO = A; janela(ctx, txt, n, null, false);
  }
  function janela(ctx, txt, n, caminho, gravou, erro) {
    const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:2147482600;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px';
    const nomePasta = 'a pasta do app (a que tem o index.html)';
    f.innerHTML = `<div style="width:min(560px,100%);max-height:calc(100vh - 24px);overflow:auto;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;padding:16px;font:14px system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.55)">
      <h3 style="margin:0 0 8px">📌 Padrões — ${NOMES[ctx]}</h3>
      <p style="margin:0 0 8px">${n} opção(ões) desta janela ${gravou ? 'foram gravadas como padrão do app.' : 'viraram o novo padrão.'}</p>
      ${gravou ? `<p style="margin:0 0 8px">✅ Gravado direto no arquivo do app: <code>${caminho}</code>. Recarregue com Ctrl+F5 nos outros aparelhos/abas para pegar os padrões novos.</p>`
        : `${erro ? `<p style="margin:0 0 8px;color:#fca5a5">Não deu para gravar pelo servidor (${String(erro).replace(/[<>&]/g, '')}). Baixe o arquivo:</p>` : ''}
      <p style="margin:0 0 6px">Aberto pelo <b>file:///</b> o navegador não pode escrever nos arquivos do app. Baixe o arquivo e coloque-o no lugar do que já existe:</p>
      <ol style="margin:0 0 8px;padding-left:20px;line-height:1.5"><li>Clique em <b>⬇️ Baixar padroes-app.js</b>.</li><li>Abra ${nomePasta} › pasta <b>js</b>.</li><li>Substitua o arquivo <b>js/padroes-app.js</b> pelo baixado (mesmo nome).</li><li>Recarregue o app com <b>Ctrl+F5</b>.</li></ol>
      <p style="margin:0 0 8px;font-size:12.5px;opacity:.8">O arquivo guarda os padrões das 3 janelas (app, 2D e 3D); as outras janelas continuam como estavam nele. "Configurações de fábrica" passa a voltar para estes valores.</p>`}
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${gravou ? '' : '<button type="button" data-p="baixar" style="padding:8px 14px;border-radius:8px;border:1px solid #2563eb;background:#2563eb;color:#fff;cursor:pointer">⬇️ Baixar padroes-app.js</button>'}<button type="button" data-p="fechar" style="padding:8px 14px;border-radius:8px;border:1px solid #4a5160;background:#2a2f39;color:#e8eaed;cursor:pointer">Fechar</button></div></div>`;
    document.body.appendChild(f);
    f.addEventListener('mousedown', (e) => { if (e.target === f) f.remove(); });
    f.querySelector('[data-p="fechar"]').onclick = () => f.remove();
    const b = f.querySelector('[data-p="baixar"]'); if (b) b.onclick = () => { const blob = new Blob([txt], { type: 'application/javascript;charset=utf-8' }); if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, 'padroes-app.js'); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'padroes-app.js'; document.body.appendChild(a); a.click(); a.remove(); } };
  }
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };

  let n = 0; const iv = setInterval(() => { let ok = true; try { ok = instalarDB() & instalarMC() & instalarSettings(); } catch (e) { ok = false; } if (ok || ++n > 200) clearInterval(iv); }, 100);
  try { instalarDB(); instalarMC(); instalarSettings(); } catch (e) { /* ainda carregando */ }
  window.Padroes352 = { juntar, definir, valoresDe, textoArquivo, LIDAS };
})();
