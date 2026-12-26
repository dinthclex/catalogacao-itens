/* js/cabecalho-estavel-357.js — ORDEM DOS BOTÕES DO CABEÇALHO (MAPA 2D E VER EM 3D): UMA REGRA SÓ, SEM TENTATIVAS (window.CabecalhoEstavel357)
 *
 * [368ª, v1252] Pedido (verbatim, resumido): "Você mencionou tentativas de colocar na ordem (12 tentativas seguidas). Deveria ser assim mesmo?
 * [...] otimize para que não haja tanto esforço para algo que deveria ser simples, ou seja, apenas colocar os botões em uma ordem específica.
 * [...] É feito algo, pós carregamento da página para ter que ter toda essa elaboração? Torne as coisas mais simples (sem tantas decisões),
 * mas ainda funcionais."
 *
 * O que acontecia: a 1ª linha do cabeçalho do 2D (#tbm-row0) já vem do HTML na ordem certa (js/cards/map-dynamic-cards.js: Voltar, Modo,
 * ⚙️ 2D, Posição do personagem, Ver em 3D, Nome do mapa) — nenhum desses 6 botões chega depois. Mas QUATRO módulos reordenavam essa linha,
 * cada um com a sua regra: js/celular-348.js (a cada 0,5 s: "os 6 primeiro, colados"), js/cabecalho-363.js (a cada 0,4 s: idem), o editor
 * do cabeçalho js/barras-editor-2d.js (observador: a ordem gravada ao arrastar/espelhar um botão) e a "foto" das 357ª–359ª (observador: a
 * ordem da última vez). Com um botão espelhado ou arrastado para o meio dos 6 (o arquivo de passos mostra "↺ Tamanho da janela de fábrica"
 * antes do Modo), as regras discordavam: um observador reordenava, o outro desfazia, sem o navegador respirar → página congelada. A v1251
 * só cortava o laço depois de 12 voltas.
 * Agora: UMA regra, uma função (ordenar), usada por todos esses módulos:
 *   • se a pessoa arrumou a linha (editor do cabeçalho / segurar e arrastar / espelho), vale a ordem gravada por ela (barras2d335);
 *   • senão, a de fábrica (a do HTML); um botão que não tem lugar gravado fica logo depois do vizinho que tinha antes.
 *   A função só mexe no DOM se a ordem atual for diferente da regra; aplicada duas vezes, dá o mesmo resultado (então não há "disputa").
 * Sem esconder a linha, sem moldes, sem foto, sem observador próprio. No 3D (.camera-topbar), alguns botões (🔭 Ver tudo, 🗺️ Planta, …) são
 * postos pelos seus módulos logo depois que o 3D abre: a linha espera esses botões conhecidos (no máximo 0,6 s) e aparece de uma vez, já na
 * ordem do js/bandejas-3d.js (a mesma regra de sempre: a gravada pela pessoa, senão a de fábrica).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const FABRICA_2D = ['tbm-voltar-planta', 'map-navtoggle', 'map-config', 'tbm-sinc333', 'tbm-view3d-btn', 'tbm-map-nome'];
  const lerB = () => { try { return JSON.parse(localStorage.getItem('barras2d335') || '{}') || {}; } catch (e) { return {}; } };
  /* a regra do 2D: devolve true se mexeu */
  function ordenar(row) {
    row = row || document.getElementById('tbm-row0'); if (!row || row.querySelector(':scope > .sa347-vaga')) return false;   /* durante um arraste, não mexe */
    const ch = [...row.children]; if (ch.length < 2) return false;
    const B = lerB(), usuario = ch.some((x) => x.id && B[x.id] && B[x.id].ordem != null && isFinite(+B[x.id].ordem));
    let ult = -1e9;
    const k = ch.map((x, i) => {
      let o = null;
      if (usuario) { if (x.id && B[x.id] && B[x.id].ordem != null && isFinite(+B[x.id].ordem)) o = +B[x.id].ordem; }
      else { const f = FABRICA_2D.indexOf(x.id); if (f >= 0) o = f * 10; }
      if (o != null) ult = o; return { x, o: o != null ? o : ult, s: o != null ? 0 : 1, i };
    });
    const nova = k.slice().sort((a, b) => a.o - b.o || a.s - b.s || a.i - b.i).map((t) => t.x);
    if (nova.every((x, i) => x === ch[i])) return false;
    nova.forEach((x, i) => { if (row.children[i] !== x) row.insertBefore(x, row.children[i] || null); });
    return true;
  }
  /* ── 3D: a linha aparece quando os botões conhecidos chegaram (no máximo 0,6 s) ── */
  const chaveBt = (e) => e.id ? '#' + e.id : e.dataset && (e.dataset.act || e.dataset.a || e.dataset.cab347) ? '@' + (e.dataset.act || e.dataset.a || e.dataset.cab347) : 'x';
  const lerC = () => { try { return JSON.parse(localStorage.getItem('cab368') || '{}') || {}; } catch (e) { return {}; } };
  const css = document.createElement('style'); css.id = 'cabecalho-estavel-357';
  css.textContent = '.camera-topbar.cab3d374:not([data-cab368]) > * { visibility: hidden !important; }';   /* [374ª A] era :has(> #v3d-close) — o :has() invalidava a página inteira; a barra do 3D nasce com a classe cab3d374 (view3d.js) */
  (document.head || document.documentElement).appendChild(css);
  const vistas = new WeakMap();
  function mostrar3d(bar) {
    try { if (window.Bandejas347 && Bandejas347.ordenarCab) Bandejas347.ordenarCab(bar); } catch (e) { /* ignora */ }
    bar.setAttribute('data-cab368', '');
    setTimeout(() => { try { if (bar.isConnected && bar.offsetWidth > 0) localStorage.setItem('cab368', JSON.stringify({ d3: [...bar.children].map(chaveBt).filter((x) => x !== 'x') })); } catch (e) { /* ignora */ } }, 1500);
  }
  function olhar3d() {
    document.querySelectorAll('.camera-topbar').forEach((bar) => {
      if (bar.hasAttribute('data-cab368') || !bar.querySelector(':scope > #v3d-close')) return;
      let t0 = vistas.get(bar); if (!t0) { t0 = performance.now(); vistas.set(bar, t0); }
      const req = lerC().d3 || [], tem = new Set([...bar.children].map(chaveBt));
      if (performance.now() - t0 > 600 || (req.length && req.every((k) => tem.has(k)))) mostrar3d(bar);
    });
  }
  /* (só enquanto há uma linha do 3D esperando; parado, não roda nada por quadro) */
  let rodando = false;
  function laco() { olhar3d(); if (document.querySelector('.camera-topbar:not([data-cab368])')) requestAnimationFrame(laco); else rodando = false; }
  function acordar() { if (!rodando && document.querySelector('.camera-topbar:not([data-cab368])')) { rodando = true; requestAnimationFrame(laco); } }
  setInterval(acordar, 250);
  /* API antiga (outros módulos e testes ainda podem chamar) */
  window.CabecalhoEstavel357 = { ordenar, FABRICA_2D, _chaveBt: chaveBt, liberar: (b) => { if (b && b.classList.contains('camera-topbar')) mostrar3d(b); }, montar: (b) => { if (b && b.id === 'tbm-row0') ordenar(b); else if (b) mostrar3d(b); }, estado: (b) => (b && (b.id === 'tbm-row0' || b.hasAttribute('data-cab368')) ? 'ok' : 'montando'), conhecidos: () => null, chavesAtuais: () => [], lembrar: () => {} };
})();
