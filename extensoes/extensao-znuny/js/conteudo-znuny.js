/* =====================================================================================================================
 * extensao-znuny/js/conteudo-znuny.js — [342ª rodada, 12/11/2026] O QUE A EXTENSÃO FAZ DENTRO DO ZNUNY (script de conteúdo)
 *
 * Pedido: "Como eu não tenho acesso ao servidor, deve ser possível fazer uma extensão para o navegador de modo que dê para adicionar este
 * recurso ao site."
 *
 * Causa: o Znuny só ganha telas novas por pacote instalado no servidor; a extensão acrescenta a tela pelo lado do navegador.
 *
 * O que faz, só nas páginas que são mesmo a interface de atendente do Znuny/OTRS (…/index.pl?Action=… ou, como na UFRGS, /atendimento/?Action=…):
 *   • põe o botão "🗺️ Mapa" (canto de baixo, e um item no menu de navegação quando ele existe);
 *   • abre o visualizador leve numa janela por cima da página (iframe com a página da extensão) — ou numa aba nova;
 *   • na tela do chamado (AgentTicketZoom): lê número, título e texto do chamado, acha no inventário os dispositivos citados (nome,
 *     hostname, patrimônio, IP, MAC) e os vinculados, mostra-os num quadro na lateral e avisa o visualizador.
 * Não altera nem envia nada ao Znuny: só lê a página aberta. Os dados ficam no armazenamento da extensão (GuardaDados342).
 * JavaScript puro; sem dependências; roda no "mundo isolado" dos scripts de conteúdo.
 * ===================================================================================================================== */
(function principal() {
  'use strict';
  /* no servidor do Znuny este arquivo entra no pacote de scripts ANTES de o Znuny preencher o Core.Config: espera a página terminar de montar */
  if (document.readyState === 'loading' && !(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL)) { document.addEventListener('DOMContentLoaded', principal); return; }
  if (window.top !== window || window.__cz342) return;   /* [346ª] o __cz342 só é marcado depois de saber que a página é do Znuny (ou de um endereço configurado) */
  var INV = window.InventarioRede342, G = window.GuardaDados342;
  var api = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) ? chrome : null;
  /* [343ª] o mesmo script serve à versão instalada no servidor do Znuny (pacote MapaInventario, carregado pelo Loader como
   * Core.Agent.MapaInventario.js): aí não há chrome.runtime — o visualizador é uma pasta estática do próprio Znuny (WebPath) */
  var noServidor = !api && !!(window.Core && window.Core.Config && window.Core.Config.Get && window.Core.Config.Get('Baselink'));
  if ((!api && !noServidor) || !INV || !G) return;

  /* [343ª] o Znuny do usuário abre em /atendimento/?Action=… (sem index.pl): quem decide é a ESTRUTURA da página do atendente
   * (conferida nas páginas "Painel" e "chamado" do Znuny::ITSM 6.5 que ele baixou), não o nome do arquivo no endereço */
  function ehZnuny() {
    var q = function (sel) { return document.querySelector(sel); };
    var rod = q('#Footer, .Footer, footer'), assinatura = !!rod && /znuny|otrs/i.test((rod.textContent || '') + ' ' + ((rod.querySelector('a') || {}).href || ''));
    if (q('#AppWrapper') && q('#NavigationContainer ul#Navigation') && (assinatura || q('#ToolBar'))) return true;   /* interface do atendente */
    return /index\.pl/i.test(location.pathname) && assinatura && !!q('.MainBox, #Navigation');
  }
  /* [346ª] "O reconhecimento da URL pela extensão deve ser configurável (por exemplo https://catalogoservicos.ufrgs.br/atendimento/?Action=
   * AgentDashboard ou outra)." — além do reconhecimento pela estrutura da página, os endereços configurados na janelinha do ícone (popup)
   * valem sempre: a página entra mesmo que a estrutura não seja a do Znuny (o js/fundo.js injeta o script nesses endereços, com a permissão
   * pedida ao configurar). Padrões como https://servidor/atendimento/* (o * vale qualquer coisa). */
  function casaUrl(lista) {
    if (!Array.isArray(lista)) return false; var u = location.href;
    return lista.some(function (p) { p = String(p || '').trim(); if (!p) return false; var re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')); return re.test(u); });
  }
  if (!ehZnuny() && !window.__czForcar346) {
    if (api && api.storage && api.storage.local && !principal._lido346) { principal._lido346 = true; try { api.storage.local.get('urlsZnuny346', function (r) { if (casaUrl(r && r.urlsZnuny346)) { window.__czForcar346 = true; principal(); } }); } catch (e) { /* sem armazenamento */ } }
    return;
  }
  window.__cz342 = true;

  var URL_VIS = api ? api.runtime.getURL('visualizador.html') : String(window.Core.Config.Get('WebPath') || '/').replace(/\/?$/, '/') + 'mapa-inventario/visualizador.html';
  var ORIGEM = api ? URL_VIS.replace(/\/visualizador\.html.*$/, '') : location.origin, SUFIXO = api ? '' : '&servidor=1';
  var st = { lista: [], chamado: null, quadro: null, pronto: false, focar: null, fundo: null };
  var el = function (tag, attrs, filhos) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) { if (k === 'texto') e.textContent = attrs[k]; else if (k === 'classe') e.className = attrs[k]; else if (k.slice(0, 2) === 'ao') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    (filhos || []).forEach(function (f) { if (f != null) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  };
  var ICONE = { pc: '🖥️', notebook: '💻', monitor: '🖥️', impressora: '🖨️', projetor: '📽️', rack: '🗄️', switch: '🔀', roteador: '📶', servidor: '🧮', nobreak: '🔋', telefone: '☎️', camera: '📷', outro: '📦' };

  /* ---------- o chamado aberto ---------- */
  function lerChamado() {
    var q = location.search + location.hash, acao = (/[?&;]Action=([A-Za-z]+)/.exec(q) || [])[1] || '';
    if (!/^AgentTicket(Zoom|Phone|Email|Note|Close|Compose|Forward|Move|Priority|Owner|Responsible|Pending|FreeText)/.test(acao)) return null;
    var id = (/[?&;]TicketID=(\d+)/.exec(q) || [])[1] || '', h1 = document.querySelector('.Headline h1, .MainBox h1, h1');
    var th = h1 ? (h1.getAttribute('title') || h1.textContent || '').replace(/\s+/g, ' ').trim() : '', num = (/#\s*:?\s*(\d{5,})/.exec(th) || /(\d{8,})/.exec(th) || /(\d{8,})/.exec(document.title) || [])[1] || '';   /* "Chamado#2026…" (pt-BR) ou "Ticket#…" */
    if (!num && !id) return null;
    var titulo = th.replace(new RegExp('^[^—–-]*?\\d{5,}\\s*[—–-]'), '').trim() || document.title;
    var partes = [th];
    Array.prototype.forEach.call(document.querySelectorAll('.ArticleBody, .ArticleMailContent, .ArticleChatContent, #ArticleItems .Content, .TableLike .Value, .SidebarColumn .Value'), function (n) { partes.push(n.innerText || n.textContent || ''); });
    Array.prototype.forEach.call(document.querySelectorAll('#ArticleItems iframe, .ArticleMailContent iframe, iframe.ArticleBody'), function (f) { try { if (f.contentDocument && f.contentDocument.body) partes.push(f.contentDocument.body.innerText || ''); } catch (e) { /* artigo de outra origem: fica de fora */ } });
    return { numero: num || ('id' + id), ticketId: id, titulo: titulo.slice(0, 300), url: id ? location.origin + location.pathname + '?Action=AgentTicketZoom;TicketID=' + id : location.href, texto: partes.join('\n').slice(0, 200000) };
  }

  /* ---------- janela com o visualizador ---------- */
  function abrir(focarId) {
    if (!st.fundo) {
      var cheia = el('button', { texto: '⛶ tela cheia', aoclick: function () { jan.classList.toggle('cz342-cheia'); } });
      st.quadro = el('iframe', { id: 'cz342-quadro', title: 'Mapa e inventário de rede', allow: 'fullscreen', src: URL_VIS + '?embutido=1' + SUFIXO + (focarId ? '&focar=' + encodeURIComponent(focarId) : '') });
      var jan = el('div', { id: 'cz342-janela' }, [el('div', { id: 'cz342-cab' }, [el('span', { texto: '🗺️ Mapa e inventário de rede' }), cheia, el('a', { href: api ? URL_VIS : String(window.Core.Config.Get('Baselink')) + 'Action=AgentMapaInventario', target: '_blank', rel: 'noopener', texto: '↗ abrir numa aba' }), el('button', { texto: '✕ fechar', aoclick: fechar })]), st.quadro]);
      st.fundo = el('div', { id: 'cz342-fundo', aoclick: function (e) { if (e.target === st.fundo) fechar(); } }, [jan]);
      document.body.appendChild(st.fundo);
    } else if (focarId) { if (st.pronto) manda({ cz342: 'focar', id: focarId }); else st.focar = focarId; }
    st.fundo.classList.add('cz342-aberto');
    if (st.pronto) manda({ cz342: 'chamado', chamado: st.chamado });
  }
  function fechar() { if (st.fundo) st.fundo.classList.remove('cz342-aberto'); }
  function manda(m) { try { if (st.quadro && st.quadro.contentWindow) st.quadro.contentWindow.postMessage(m, ORIGEM); } catch (e) { /* janela ainda não carregou */ } }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== ORIGEM || !st.quadro || ev.source !== st.quadro.contentWindow) return;
    var m = ev.data; if (!m || typeof m !== 'object') return;
    if (m.cz342 === 'pronto') { st.pronto = true; manda({ cz342: 'chamado', chamado: st.chamado, mostrar: !!st.chamado && !st.focar }); if (st.focar) { manda({ cz342: 'focar', id: st.focar }); st.focar = null; } }
    else if (m.cz342 === 'fechar') fechar();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.fundo && st.fundo.classList.contains('cz342-aberto')) fechar(); });

  /* ---------- botão, item de menu e quadro da lateral ---------- */
  var naTelaDoMapa = /[?&;]Action=AgentMapaInventario\b/.test(location.search);   /* na tela cheia do mapa (versão do servidor) o botão não precisa aparecer */
  var botao = el('button', { id: 'cz342-botao', style: naTelaDoMapa ? 'display:none' : '', type: 'button', title: 'Mapa dos prédios e inventário de rede (extensão)', aoclick: function () { abrir(); } }, [el('span', { texto: '🗺️ Mapa' })]);
  document.body.appendChild(botao);
  var nav = document.querySelector('ul#Navigation');
  if (nav && !document.getElementById('nav-Mapa342') && !document.getElementById('nav-Mapa') && !nav.querySelector('a[href*="Action=AgentMapaInventario"]')) nav.appendChild(el('li', { id: 'nav-Mapa342' }, [el('a', { href: '#', title: 'Mapa e inventário de rede (extensão)', texto: 'Mapa', aoclick: function (e) { e.preventDefault(); abrir(); } })]));

  function relacionados() {
    var c = st.chamado; if (!c) return { vinc: [], cit: [] };
    var vinc = INV.doChamado(st.lista, c.numero), cit = INV.citados(st.lista, c.titulo + '\n' + c.texto).filter(function (x) { return vinc.indexOf(x.d) < 0; });
    return { vinc: vinc, cit: cit };
  }
  function desenhar() {
    var r = relacionados(), n = r.vinc.length + r.cit.length, bolha = botao.querySelector('.cz342-bolha');
    if (n) { if (!bolha) bolha = botao.appendChild(el('span', { classe: 'cz342-bolha' })); bolha.textContent = String(n); bolha.title = n + ' dispositivo(s) deste chamado no mapa'; } else if (bolha) bolha.remove();
    var lateral = st.chamado && document.querySelector('.SidebarColumn'); if (!lateral) return;
    var w = document.getElementById('cz342-widget');
    if (!w) { w = el('div', { id: 'cz342-widget', classe: 'WidgetSimple cz342-widget' }, [el('div', { classe: 'Header' }, [el('h2', { texto: 'Mapa e inventário' })]), el('div', { classe: 'Content' })]); lateral.appendChild(w); }
    var corpo = w.querySelector('.Content'); corpo.textContent = '';
    var ul = el('ul', { classe: 'cz342-lista' });
    var item = function (d, nota) { var rd = d.rede || {}; ul.appendChild(el('li', { title: 'Ver no mapa', aoclick: function () { abrir(d.id); } }, [(ICONE[d.tipo] || '📦') + ' ' + d.nome, el('small', { texto: [nota, rd.ip, [d.predio, d.andar, d.sala].filter(Boolean).join(' / ')].filter(Boolean).join(' · ') })])); };
    r.vinc.forEach(function (d) { item(d, 'vinculado'); }); r.cit.forEach(function (x) { item(x.d, 'citado por ' + x.por); });
    if (n) corpo.appendChild(ul); else corpo.appendChild(el('div', { classe: 'cz342-vazio', texto: st.lista.length ? 'Nenhum dispositivo do inventário foi citado ou vinculado a este chamado.' : 'O inventário está vazio. Abra o mapa para cadastrar ou importar os dispositivos.' }));
    corpo.appendChild(el('button', { classe: 'cz342-abrir', type: 'button', texto: '🗺️ Abrir o mapa', aoclick: function () { abrir(); } }));
  }

  function carregar() { G.ler('inventario', []).then(function (l) { st.lista = (Array.isArray(l) ? l : []).map(INV.normalizar); desenhar(); }); }
  st.chamado = lerChamado(); carregar();
  G.aoMudar(function (chave) { if (chave === 'inventario') carregar(); });
  /* o Znuny carrega os artigos depois da página: relê o chamado quando a lista de artigos muda (no máximo 1 vez por segundo) */
  var alvo = document.querySelector('#ArticleItems, .MainBox'), t = 0;
  if (alvo && window.MutationObserver) new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { var c = lerChamado(); if (c && (!st.chamado || c.texto.length !== st.chamado.texto.length)) { st.chamado = c; desenhar(); if (st.pronto) manda({ cz342: 'chamado', chamado: c }); } }, 1000); }).observe(alvo, { childList: true, subtree: true });
})();
