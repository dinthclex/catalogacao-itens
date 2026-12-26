/* js/app-362.js — [362ª, lote A] AJUSTES DO APP: Diário do Catálogo numa janela, auto-foco no "Número de patrimônio" da Tabela, barras do 3D só
 * no 3D e destaque de hover/clique na Apresentação dos objetos (window.App362 e window.Diario362).
 *
 * Pedidos (verbatim):
 *  • "Onde é o '📰 Diário do Catálogo', que aparece nas notificações, onde acessá-lo?" — o Diário mora no site www.diariodocatalogo.com.br do
 *    navegador dos PCs simulados (ícone na área de trabalho), no app Notícias do celular do app, no canal 2 das TVs e no objeto Jornal. Agora
 *    também abre direto: botão "📰 Diário" na janela 🔔 Notificações, no menu ⇕ Telas do app, e um clique na própria notificação
 *    "📰 Diário do Catálogo: …" abre a janela com a edição de hoje.
 *  • "Em 'Tabela' (botão de rodapé do app), ao colocar um novo patrimônio, deve ter um auto foco no campo 'Número de patrimônio'. Isso deve ser
 *    uma configuração, nas 'configurações 2D', por padrão desabilitada." — Configurações 2D › 📋 Tabela › "Foco automático no Número de
 *    patrimônio ao cadastrar" (tabelaAutoFoco362, padrão desligado).
 *  • "Certifique-se de que as barras que aparecem com os recursos de cada objeto, no 'Ver em 3D', não fiquem ativas, quando se vai para o mapa
 *    2D. [...] a barra com os recursos 'Selecionar', 'Copiar', 'Recortar' etc deve ficar sendo exibida somente no 'Ver em 3D'." — as barras do
 *    3D (classe .so3d362 e a barra de seleção #v3d-sel329) somem quando o Ver em 3D não é a tela à vista.
 *  • "Na janela de apresentação dos objetos [...] os botões devem ter destaque de hover e clique assim como tem na janela anterior" — os botões
 *    da Apresentação (⏸, ✕, voz, variações, barra do Roteiro) ganham o mesmo realce suave dos botões da janela da Galeria.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════ estilos ═════════ */
  const st = document.createElement('style'); st.id = 'app362-css';
  st.textContent = ''
    /* hover/clique suaves (os mesmos tons dos .btn da janela da Galeria) */
    + '.apres-bt,.apres-chip,.r361-bar button,.r361-bar select,.r361-lista button,.r361-var header button{transition:background-color .16s ease,border-color .16s ease,transform .08s ease,box-shadow .16s ease}'
    + '.apres-bt:hover,.r361-bar button:hover,.r361-bar select:hover{background:rgba(79,140,255,.32)!important;border-color:rgba(147,197,253,.75)!important}'
    + '.apres-chip:hover{background:rgba(122,162,247,.16);border-color:var(--accent,#7aa2f7)}'
    + '.apres-bt:active,.apres-chip:active,.r361-bar button:active,.r361-lista button:active,.r361-var header button:active{transform:scale(.95);box-shadow:inset 0 0 0 99px rgba(255,255,255,.08)}'
    + '.apres-bt:focus-visible,.apres-chip:focus-visible,.r361-bar button:focus-visible{outline:2px solid var(--accent,#4f8cff);outline-offset:1px}'
    /* botões que eram brancos (sem estilo) no "📜 Ver / editar o roteiro" e na "🕷 Varredura" */
    + '.r361-lista button,.r361-var header button{width:auto;padding:2px 8px;margin-left:3px;border-radius:6px;border:1px solid rgba(255,255,255,.28);background:rgba(30,41,59,.9);color:#e2e8f0;cursor:pointer;font-size:12px}'
    + '.r361-lista button:hover,.r361-var header button:hover{background:#334155;border-color:#94a3b8}'
    /* fora do 3D, as barras do 3D somem */
    + 'body.fora3d362 #v3d-sel329,body.fora3d362 .so3d362{display:none!important}'
    + '#diario362{position:fixed;right:24px;top:64px;width:min(760px,94vw);height:min(640px,84vh);z-index:2147482850;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;box-shadow:0 16px 40px rgba(0,0,0,.55);resize:both;overflow:hidden;min-width:320px;min-height:240px;font:13px system-ui,sans-serif}'
    + '#diario362 header{display:flex;gap:6px;align-items:center;padding:7px 10px;border-bottom:1px solid #1e293b;cursor:move}#diario362 header b{flex:1}#diario362 iframe{flex:1;border:0;background:#fff;width:100%}'
    + '#diario362 header button{cursor:pointer;border-radius:7px;padding:3px 9px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;transition:background .15s}#diario362 header button:hover{background:#334155}'
    + '.toast.diario362-link{cursor:pointer}';
  (document.head || document.documentElement).appendChild(st);

  /* ═════════ 📰 Diário do Catálogo ═════════ */
  let J = null;
  function abrirDiario(url) {   /* [375ª J] aceita o endereço de uma matéria, e os links da página navegam dentro da janela */
    const N = window.Noticias360; if (!N || !N.paginaHTML) { try { Utils.toast('📰 O Diário do Catálogo não está nesta versão do app.', { type: 'warn' }); } catch (e) { /* ignora */ } return null; }
    if (J && J.isConnected) { J.remove(); J = null; if (typeof url !== 'string') return null; }
    let atual = typeof url === 'string' ? url : '', hist = [];
    J = document.createElement('div'); J.id = 'diario362';
    J.innerHTML = '<header><b>📰 Diário do Catálogo — ' + esc(N.HOST || 'www.diariodocatalogo.com.br') + '</b><button type="button" data-d="volta" title="Voltar">←</button><button type="button" data-d="atualizar" title="Ler de novo (as matérias novas entram na hora)">↻</button><button type="button" data-d="x" title="Fechar">✕</button></header><iframe title="Diário do Catálogo" sandbox="allow-same-origin"></iframe>'
      + '<div style="padding:5px 10px;font-size:11.5px;opacity:.75;border-top:1px solid #1e293b">Também em: PCs simulados (ícone "📰 Diário do Catálogo" na área de trabalho), celular do app (Notícias), canal 2 das TVs e o objeto Jornal.</div>';
    document.body.appendChild(J);
    const pintar = () => { try { J.querySelector('iframe').srcdoc = (window.Web375 && atual && Web375.porUrl(atual)) || N.paginaHTML(); J.querySelector('[data-d=volta]').disabled = !hist.length; } catch (e) { J.querySelector('iframe').srcdoc = '<p style="font:14px sans-serif;padding:16px">Não consegui montar a página: ' + esc(e.message) + '</p>'; } };
    pintar();
    J.querySelector('iframe').addEventListener('load', (e) => { const d = e.target.contentDocument; if (!d) return; d.addEventListener('click', (ev) => { const a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return; ev.preventDefault(); const h = a.getAttribute('href'); if (h.charAt(0) === '#') { const x = d.getElementById(h.slice(1)); if (x) x.scrollIntoView(); return; } if (window.Web375 && !Web375.abrir(h) && Web375.porUrl(h)) { hist.push(atual); atual = h; pintar(); } }); });
    J.addEventListener('pointerdown', (e) => e.stopPropagation()); J.addEventListener('keydown', (e) => e.stopPropagation());
    J.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; if (b.dataset.d === 'x') { J.remove(); J = null; } else { if (b.dataset.d === 'volta') atual = hist.pop() || ''; pintar(); } });
    const cab = J.querySelector('header'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => { J.style.left = Math.max(0, Math.min(window.innerWidth - 80, ev.clientX - ox)) + 'px'; J.style.top = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - oy)) + 'px'; J.style.right = 'auto'; };
      const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
    return J;
  }
  window.Diario362 = { abrir: abrirDiario };
  /* botão na janela 🔔 Notificações e clique nas notificações do Diário */
  setInterval(() => {
    const n = document.getElementById('notif361'); if (n && !n.querySelector('[data-diario362]')) { const x = n.querySelector('[data-a="x"]'); if (x) { const b = document.createElement('button'); b.type = 'button'; b.className = x.className; b.dataset.diario362 = '1'; b.textContent = '📰 Diário'; b.title = 'Abrir o Diário do Catálogo (as notícias do cenário)'; b.addEventListener('click', (e) => { e.stopPropagation(); abrirDiario(); }); x.insertAdjacentElement('beforebegin', b); } }
    document.querySelectorAll('.toast:not(.diario362-ok)').forEach((t) => { t.classList.add('diario362-ok'); if (/Diário do Catálogo/.test(t.textContent || '')) { t.classList.add('diario362-link'); t.title = 'Clique para abrir o Diário do Catálogo'; t.style.pointerEvents = 'auto'; t.addEventListener('click', () => abrirDiario()); } });
  }, 700);

  /* ═════════ Tabela: foco automático no Número de patrimônio ═════════ */
  function ganchoForm() {
    const A = window.App; if (!A || !A.openItemForm || A.openItemForm._f362) return !!(A && A.openItemForm && A.openItemForm._f362);
    const f0 = A.openItemForm;
    A.openItemForm = function (existingItem, opts) {
      const r = f0.apply(this, arguments);
      try {
        if (!existingItem && cfg().tabelaAutoFoco362) {
          let n = 0; const tenta = () => { const i = document.getElementById('ef-patrimonio'); if (i && i.isConnected) { try { i.focus({ preventScroll: false }); i.select && i.select(); } catch (e) { /* ignora */ } return; } if (n++ < 40) setTimeout(tenta, 50); }; setTimeout(tenta, 30);
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    A.openItemForm._f362 = true; return true;
  }
  if (!ganchoForm()) { const t = setInterval(() => { if (ganchoForm()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  function secaoTabela() {
    const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-tabela362';
    d.innerHTML = '<h4>📋 Tabela</h4><label class="radio-opt"><input type="checkbox" data-c362="tabelaAutoFoco362"' + (cfg().tabelaAutoFoco362 ? ' checked' : '') + '><span><span class="t">Foco automático no "Número de patrimônio" ao cadastrar</span><span class="d">Na tela Tabela (rodapé do app), "+ Novo item" já abre com o cursor no campo Número de patrimônio — é só digitar ou usar o leitor de código de barras. Padrão: desligado.</span></span></label>';
    d.addEventListener('change', (e) => { const k = e.target.dataset.c362; if (k) setCfg({ [k]: e.target.checked }); });
    return d;
  }
  setInterval(() => { const s2 = document.querySelector('.mapconfig-sheet--2d'); if (!s2 || s2.querySelector('#mc-tabela362')) return; const secs = s2.querySelectorAll('.mapconfig-section'); const ref = secs[secs.length - 1]; if (ref) ref.parentNode.insertBefore(secaoTabela(), ref.nextSibling); }, 600);

  /* ═════════ barras do 3D só no 3D ═════════ */
  function em3D() {
    const V = window.View3D, c = V && V._container; if (!c || !c.isConnected) return false;
    /* [372ª] getClientRects/getBoundingClientRect a cada 0,25 s forçavam o layout da página inteira (404 ms a cada 8 s no IF-mapa, com milhares de
       rótulos de medida mudando de posição por quadro); o tamanho agora vem de um ResizeObserver (IndiceCena372.visivel3D) */
    const IC = window.IndiceCena372; if (!IC && !c.getClientRects().length) return false;
    /* layout clássico: uma tela por vez — vale a tela atual do app; no Workspace o 3D pode estar numa divisão ao lado do 2D (vale estar à vista) */
    const cv = window.App && App.currentView; if (document.body.classList.contains('classic-mode-active') && cv && !/ver3d|view3d|3d/i.test(String(cv))) return false;
    if (IC) return IC.visivel3D();
    const r = c.getBoundingClientRect(); return r.width > 40 && r.height > 40;
  }
  setInterval(() => { try { const f = !em3D(); if (document.body.classList.contains('fora3d362') !== f) document.body.classList.toggle('fora3d362', f); } catch (e) { /* ignora */ } }, 250);   /* [372ª] só escreve no DOM quando muda */

  window.App362 = { em3D, abrirDiario };
})();
