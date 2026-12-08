/* js/cabecalho-estavel-357.js — [357ª] OS BOTÕES DO CABEÇALHO (MAPA 2D E VER EM 3D) JÁ APARECEM NAS POSIÇÕES FINAIS (window.CabecalhoEstavel357)
 *
 * Pedido (verbatim): "Sobre a posição dos botões no cabeçalho do mapa 2D, logo que se acessa, por exemplo, o botão de modo ('Modo
 * Navegação'/'Modo Desenho'), vai pulando da direita para a esquerda até assumir a sua posição final. Os botões de cabeçalho devem já estar
 * nas suas posições finais, logo de início." (o mesmo para o cabeçalho do 'Ver em 3D')
 *
 * Causa: o cabeçalho nasce com a ordem do modelo HTML e, nos primeiros ~0,7 s, vários módulos põem botões novos (🔄 sincronizar, Ver tudo,
 * Planta, Só visualização, Desempenho, Compilar…) e outros dois reordenam a fileira a cada 0,5 s (js/celular-348.js › cabecalho no 2D e
 * js/bandejas-3d.js › ordem do cabeçalho no 3D) — cada passo é desenhado, e o botão de modo "anda" até o lugar dele.
 * O que faz: enquanto a fileira está sendo montada, os botões ficam invisíveis (o espaço da fileira continua lá, sem pulo da página); a cada
 * mudança na fileira, a ordem final do 2D é aplicada na hora (Celular348.cabecalho); quando a fileira fica 0,65 s sem mudar (no máximo 3 s),
 * os botões aparecem de uma vez, já nos lugares finais. Vale cada vez que o cabeçalho volta a aparecer (entrar de novo no mapa ou no 3D).
 * Depois disso, botões que aparecem por causa de uma ação (ex.: barra do Piso ao selecionar um piso) aparecem na hora, como antes.
 * [358ª] "A montagem em si não é problema, se uma configuração de botões já está estabelecida, não há porque ir surgindo, já deveriam vir todos
 *   de uma vez, pois já são conhecidos." — o app guarda (localStorage cab358) os botões que a fileira teve nas duas últimas montagens; da próxima
 *   vez a fileira é liberada NA HORA em que esses botões conhecidos estão todos lá (sem esperar a pausa de 0,65 s), e não antes: nada vai
 *   surgindo depois, mesmo num mapa pesado em que os módulos demoram mais (o limite passa a 8 s quando a lista é conhecida).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const QUIETO = 650, MAX = 3000, MAX_CONHECIDO = 8000;
  /* [358ª] botões conhecidos de cada fileira: chave estável de cada botão (id, data-act, título ou texto) */
  const chaveBt = (e) => e.id ? '#' + e.id : e.dataset && (e.dataset.act || e.dataset.a) ? '@' + (e.dataset.act || e.dataset.a) : e.title ? 't:' + e.title.slice(0, 40) : 'x:' + (e.textContent || '').trim().slice(0, 30);
  const tipoBar = (bar) => (bar.id === 'tbm-row0' ? '2d' : '3d');
  const lerC = () => { try { return JSON.parse(localStorage.getItem('cab358') || '{}') || {}; } catch (e) { return {}; } };
  function chavesAtuais(bar) { return [...bar.children].filter((e) => e.offsetParent !== null || getComputedStyle(e).display !== 'none').map(chaveBt).filter((k) => k !== 'x:'); }
  function lembrar(bar) { if (!(bar.isConnected && bar.offsetWidth > 0)) return; try { window.CabecalhoImediato359 && CabecalhoImediato359.fotografar(bar); } catch (e) { /* ignora */ } try {   /* [359ª] + a foto da fileira (js/cabecalho-imediato-359.js) */ const c = lerC(), t = tipoBar(bar), agora = chavesAtuais(bar); if (agora.length < 2) return; const ant = (c[t] && c[t].ultima) || null; c[t] = { ultima: agora, estaveis: ant ? agora.filter((k) => ant.includes(k)) : null }; localStorage.setItem('cab358', JSON.stringify(c)); } catch (e) { /* ignora */ } }
  function conhecidos(bar) { const c = lerC()[tipoBar(bar)]; return c && Array.isArray(c.estaveis) && c.estaveis.length ? c.estaveis : null; }
  function completa(bar, req) { const tem = new Set([...bar.children].map(chaveBt)); return req.every((k) => tem.has(k)); }
  const css = document.createElement('style'); css.id = 'cabecalho-estavel-357';
  css.textContent = '#tbm-row0:not([data-cab357="ok"]) > *, .camera-topbar:has(> #v3d-close):not([data-cab357="ok"]) > * { visibility: hidden !important; }';
  (document.head || document.documentElement).appendChild(css);
  const est = new WeakMap();
  const barras = () => { const out = []; const r = document.getElementById('tbm-row0'); if (r) out.push(r); document.querySelectorAll('.camera-topbar').forEach((b) => { if (b.querySelector(':scope > #v3d-close')) out.push(b); }); return out; };
  function liberar(bar) { const s = est.get(bar); if (!s) return; clearTimeout(s.tq); clearTimeout(s.tm); try { s.mo.disconnect(); } catch (e) { /* ignora */ } s.fase = 'ok'; bar.setAttribute('data-cab357', 'ok'); if (!s.semLembrar) setTimeout(() => lembrar(bar), 600); }   /* (só com a fileira à vista: saindo da tela antes, não grava uma lista vazia) */
  function montar(bar) {
    const s = est.get(bar) || {}; est.set(bar, s); s.fase = 'montando'; bar.setAttribute('data-cab357', 'montando');
    /* [359ª] "Eles devem aparecer de cara, mesmo enquanto estão sendo organizados" — modo escolhido em ⚙️2D/⚙️3D (js/cabecalho-imediato-359.js):
       'imediato' desenha na hora os que faltam, já nos lugares finais; 'livre' não segura nada; 'esperar' é o de baixo (357ª/358ª). */
    const I9 = window.CabecalhoImediato359, m9 = I9 ? I9.modo(bar) : 'esperar';
    if (m9 === 'livre') { s.semLembrar = true; liberar(bar); s.semLembrar = false; return; }   /* (sem foto: a fileira ainda está pela metade) */
    if (m9 === 'imediato' && I9.montar(bar, s, liberar)) return;
    const ordem = () => { try { if (bar.id === 'tbm-row0' && window.Celular348 && Celular348.cabecalho) Celular348.cabecalho(); } catch (e) { /* ignora */ } };
    const req = conhecidos(bar); s.req = req;
    /* com a lista conhecida: libera quando todos os conhecidos chegaram (a ordem final já foi aplicada); sem ela, pela pausa de 0,65 s */
    const quieto = () => { clearTimeout(s.tq); if (req) { if (completa(bar, req)) { ordem(); liberar(bar); return; } s.tq = setTimeout(() => { const tem = new Set([...bar.children].map(chaveBt)), f = req.filter((k) => tem.has(k)).length / req.length; if (f >= 0.85) liberar(bar); }, 1500); return; }   /* um conhecido que não veio desta vez (botão condicional): parado 1,5 s com 85 % → libera */ s.tq = setTimeout(() => liberar(bar), QUIETO); };
    if (!s.mo) s.mo = new MutationObserver(() => { if (s.fase !== 'montando') return; ordem(); quieto(); });
    s.mo.observe(bar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'id', 'title', 'data-act'] });   /* [358ª] + id/título: alguns botões ganham o id depois de entrar na fileira */
    ordem(); quieto(); clearTimeout(s.tm); s.tm = setTimeout(() => liberar(bar), req ? MAX_CONHECIDO : MAX);
  }
  function vigiar() {
    barras().forEach((bar) => {
      const vis = bar.getClientRects().length > 0 && bar.offsetWidth > 0, s = est.get(bar);
      if (vis && (!s || s.fase === 'fora')) montar(bar);
      else if (vis && s && s.fase === 'montando' && s.req && completa(bar, s.req)) { try { if (bar.id === 'tbm-row0' && window.Celular348 && Celular348.cabecalho) Celular348.cabecalho(); } catch (e) { /* ignora */ } liberar(bar); }   /* [358ª] conferido a cada quadro também */
      else if (!vis && s && s.fase === 'imediato') { try { window.CabecalhoImediato359.sair(bar, s); } catch (e) { /* ignora */ } s.fase = 'fora'; bar.removeAttribute('data-cab357'); bar.removeAttribute('data-cab359'); }   /* [359ª] */
      else if (!vis && s && s.fase === 'ok') { s.fase = 'fora'; bar.removeAttribute('data-cab357'); }
      else if (!vis && !s) { est.set(bar, { fase: 'fora' }); }
    });
  }
  /* olha a cada quadro (barato: 2 elementos) — a fileira que aparece já começa escondida pelo CSS acima, então nada "pula" antes disto rodar */
  const loop = () => { try { vigiar(); } catch (e) { /* ignora */ } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  /* segurança: se o quadro não rodar (aba em segundo plano), libera pelo relógio */
  setInterval(() => { try { vigiar(); barras().forEach((b) => { const s = est.get(b); if (s && s.fase === 'montando' && !s.tm) liberar(b); }); } catch (e) { /* ignora */ } }, 1000);
  window.CabecalhoEstavel357 = { _chaveBt: chaveBt, liberar, montar, estado: (b) => (est.get(b) || {}).fase, _s: (b) => est.get(b), conhecidos, chavesAtuais, lembrar };
})();
