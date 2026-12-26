/* js/bandejas-3d.js — [347ª rodada] "BANDEJAS" DE BOTÕES DO VER EM 3D: cabeçalho ↔ ➕ › Ferramentas, ordem e visibilidade, e a seção que
 * lista TODOS os botões das Ferramentas nas Configurações 3D (window.Bandejas347).
 *
 * Pedidos (verbatim):
 *  • "No 'Ver em 3D', no botão lateral direito, no botão vertical 'Ferramentas', os 7 últimos botões devem ser tornar os 7 primeiros."
 *  • "No 'Ver em 3D', o botão de cabeçalho 'Só visualizar' deve ir para o botão lateral direito, no botão vertical 'Ferramentas'. Já o botão
 *    'Modo simples' (que está no botão lateral direito, no botão vertical 'Ferramentas') deve ficar no cabeçalho do 'Ver em 3D'."
 *  • "Todos os botões que tem no botão vertical 'Ferramentas', devem aparecer em uma seção nas 'configurações 3D'."
 *
 * Causa: a grade das Ferramentas era montada na ordem em que cada módulo acrescentava o seu botão (os mais novos ficavam no fim) e o lugar de
 * cada botão (cabeçalho ou Ferramentas) era fixo no código.
 *
 * O que faz (o estado fica nas configurações — é o mesmo que o "segurar e arrastar" entre as bandejas, js/botoes-destacaveis.js, grava):
 *  • ferrOrdem347: a ordem dos botões nas Ferramentas (sem ela: os 7 últimos vêm primeiro, como pedido);
 *  • ferrOcultos347: botões escondidos;
 *  • noCabecalho347: botões das Ferramentas que ficam no cabeçalho (padrão: 🧊 Modo simples);
 *  • naFerr347: botões do cabeçalho que vão para as Ferramentas (padrão: 👁️ Só visualizar).
 *  • Configurações 3D › "🧰 Botões das Ferramentas": a lista de todos (arrastar ⠿ = ordem; caixa = à mostra; "↑ Cabeçalho" = mandar
 *    para o cabeçalho / "↓ Ferramentas" = trazer de volta).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const V3 = () => window.View3D;
  const arr = (k, pad) => (Array.isArray(cfg()[k]) ? cfg()[k] : pad);
  const NO_CAB_PAD = ['ferr:modo-simples'], NA_FERR_PAD = ['v3d-visualizar337'];
  const noCab = () => arr('noCabecalho347', NO_CAB_PAD), naFerr = () => arr('naFerr347', NA_FERR_PAD), ocultos = () => arr('ferrOcultos347', []);
  const norm = (t) => String(t || '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, '').trim().toLowerCase();
  function chave(b) {
    if (b.dataset.slot375) return b.dataset.slot375;   /* [375ª H] botão do rodapé do 3D trazido para as Ferramentas */
    if (b.dataset.alvo) return 'alvo:' + b.dataset.alvo;
    if (b.dataset.ferr344) return 'ferr:' + b.dataset.ferr344;
    if (b.id) return 'id:' + b.id;
    return 'txt:' + norm(b.textContent);
  }
  const grade = () => { const V = V3(); return V && V._container && V._container.querySelector('#v3d-objcat-tab-content-ferramentas .v3d-ferr-grid'); };
  const emOutra = (k) => { try { return window.Bandejas375 ? Bandejas375.fora(k) : false; } catch (e) { return false; } };   /* [375ª H] está numa outra bandeja (rodapé, faixa vertical…): some daqui */
  let ultimaNatural = [];
  const PREFERIDA = ['id:v3d-otim337', 'ferr:planta-controles', 'ferr:dispositivos-simples', 'ferr:mostrar-tipos', 'ferr:campos-disp', 'alvo:v3d-visualizar337', 'ferr:exportar-cena', 'alvo:v3d-hud', 'alvo:v3d-escritorio', 'txt:anotador'];
  function ordenar() {
    const g = grade(); if (!g) return;
    const filhos = [...g.children].filter((b) => b.classList.contains('v3d-ferr-btn'));
    const ks = filhos.map(chave), assin = ks.slice().sort().join('|') + '#' + JSON.stringify([cfg().ferrOrdem347, ocultos(), noCab(), ks.filter(emOutra)]);
    if (g._assin347 === assin) return;
    /* ordem natural (a da montagem) = a dos filhos que ainda não foram reordenados por aqui */
    const natural = g._assin347 ? ultimaNatural.filter((k) => ks.indexOf(k) >= 0).concat(ks.filter((k) => ultimaNatural.indexOf(k) < 0)) : ks;
    ultimaNatural = natural;
    let ordem = Array.isArray(cfg().ferrOrdem347) ? cfg().ferrOrdem347.filter((k) => natural.indexOf(k) >= 0) : null;
    /* [350ª] "a sequência de botões deve ser 'Otimizações', 'Planta', 'Dispositivos', 'Mostrar', 'Campos dos dispositivos', 'Só visualizar',
     * 'Exportar o mapa em 3D', 'Info', 'Escritório', 'Anotador' e os demais botões." — é a ordem de fábrica; uma ordem já arrumada arrastando
     * recebe esta sequência na frente uma vez só (ferrOrdem350), mantendo o resto como estava */
    if (ordem && !cfg().ferrOrdem350) { const pre = PREFERIDA.filter((k) => natural.indexOf(k) >= 0); ordem = pre.concat(ordem.filter((k) => pre.indexOf(k) < 0)); setTimeout(() => setCfg({ ferrOrdem347: ordem.slice(), ferrOrdem350: true }), 0); }
    if (ordem) natural.forEach((k) => { if (ordem.indexOf(k) < 0) ordem.push(k); });
    else { const pre = PREFERIDA.filter((k) => natural.indexOf(k) >= 0); ordem = pre.concat(natural.filter((k) => pre.indexOf(k) < 0)); }
    const porK = {}; filhos.forEach((b, i) => { porK[ks[i]] = b; });
    ordem.forEach((k) => { const b = porK[k]; if (b) g.appendChild(b); });
    const oc = ocultos(), cab = noCab();
    filhos.forEach((b, i) => { b.style.display = oc.indexOf(ks[i]) >= 0 || cab.indexOf(ks[i]) >= 0 || emOutra(ks[i]) ? 'none' : ''; });
    g._assin347 = assin; g._ordem347 = ordem;
  }
  /* botões do cabeçalho que vão para as Ferramentas */
  function aplicarNaFerr() {
    const V = V3(); if (!V || !V._container) return; const bar = V._v3dTopbar || V._container.querySelector('.camera-topbar'); if (!bar) return;
    const lista = naFerr();
    if (Array.isArray(V._FERRAMENTAS_CABECALHO)) lista.forEach((id) => { if (V._FERRAMENTAS_CABECALHO.indexOf(id) < 0) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat(id); });
    bar.querySelectorAll('button[id]').forEach((b) => {
      const quer = lista.indexOf(b.id) >= 0;
      if (quer && !b.classList.contains('v3d-btn-ferr')) { b.classList.add('v3d-btn-ferr'); b.dataset.naFerr347 = '1'; }
      else if (!quer && b.dataset.naFerr347) { b.classList.remove('v3d-btn-ferr'); delete b.dataset.naFerr347; if (Array.isArray(V._FERRAMENTAS_CABECALHO)) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.filter((x) => x !== b.id); }
    });
  }
  /* botões das Ferramentas que ficam no cabeçalho (cópias que acionam o original) */
  function acionar(k) {
    if (k.indexOf('slot:') === 0) { try { V3()._ativarSlotRodape(k.slice(5)); } catch (e) { /* ignora */ } return; }   /* [375ª H] */
    const F = window.Ferr344;
    if (k.indexOf('ferr:') === 0 && F && F._botoes) { const b = F._botoes.find((x) => x.id === k.slice(5)); if (b) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } b.aoClicar(); return; } }
    let g = grade(); if (!g || !g.children.length) { try { V3()._renderFerramentasPanel(); } catch (e) { /* ignora */ } g = grade(); }
    const b = g && [...g.children].find((x) => chave(x) === k); if (b) b.click(); else if (k.indexOf('alvo:') === 0) { const o = document.getElementById(k.slice(5)); if (o) o.click(); }
  }
  function rotuloDe(k) {
    if (k.indexOf('slot:') === 0) return window.Bandejas375 ? Bandejas375.rotuloSlot(k.slice(5)) : null;
    const F = window.Ferr344; if (k.indexOf('ferr:') === 0 && F && F._botoes) { const b = F._botoes.find((x) => x.id === k.slice(5)); if (b) return { html: b.html, titulo: b.titulo || '' }; }
    const g = grade(), b = g && [...g.children].find((x) => chave(x) === k); return b ? { html: b.innerHTML, titulo: b.title } : null;
  }
  function aplicarNoCab() {
    const V = V3(); if (!V || !V._container) return; const bar = V._v3dTopbar || V._container.querySelector('.camera-topbar'); if (!bar) return;
    const lista = noCab();
    bar.querySelectorAll('[data-cab347]').forEach((b) => { if (lista.indexOf(b.dataset.cab347) < 0) b.remove(); });
    let ref = bar.querySelector('#v3d-modelar-toggle') || bar.querySelector('#v3d-close');
    lista.forEach((k) => {
      let b = bar.querySelector('[data-cab347="' + CSS.escape(k) + '"]');
      if (!b) { const r = rotuloDe(k); if (!r) return; b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.dataset.cab347 = k; b.innerHTML = r.html; b.title = r.titulo; b.addEventListener('click', (e) => { e.stopPropagation(); acionar(k); }); }
      if (Array.isArray(ordemCab())) { if (!b.isConnected) (ref ? ref.insertAdjacentElement('afterend', b) : bar.appendChild(b)); ref = b; return; }   /* [347ª] ordem do cabeçalho escolhida arrastando: ordenarCab cuida */
      if (ref && ref.nextSibling !== b) ref.insertAdjacentElement('afterend', b); ref = b;
    });
    ordenarCab(bar);
  }
  /* [347ª] ordem dos botões do cabeçalho do 3D (gravada ao arrastar um botão segurado — js/segurar-arrastar.js) */
  /* [352ª] pedido: "A organização dos botões do cabeçalho deve ficar da seguinte maneira: 'X Sair do 3D', 'Modo Navegação/Edição'
     'configurações 3D', Buscar, 'Modo simples', 'Planta', 'Ver tudo', 'Sólido'/'Wireframe' e 'Novo Cubo'." — é a ordem de fábrica; arrastando
     (segurar 3 s) a pessoa grava a dela (cabOrdem347), que vale por cima */
  const ORDEM_CAB352 = ['id:v3d-close', 'id:v3d-modelar-toggle', 'id:v3d-config', 'id:v3d-search', 'cab:ferr:modo-simples', 'id:v3d-planta347', 'id:v3d-ver-tudo346', 'id:v3d-mode', 'id:v3d-newcube3d'];
  const ordemCab = () => (Array.isArray(cfg().cabOrdem347) ? cfg().cabOrdem347 : ORDEM_CAB352);
  const chaveCab = (b) => (b.dataset && b.dataset.cab347 ? 'cab:' + b.dataset.cab347 : b.id ? 'id:' + b.id : null);
  function ordenarCab(bar) {
    const ord = ordemCab(); if (!Array.isArray(ord) || !bar || bar._arrastando347) return;
    const filhos = [...bar.children], pos = new Map(); filhos.forEach((b, i) => pos.set(b, i));
    const sel = filhos.filter((b) => { const k = chaveCab(b); return k && ord.indexOf(k) >= 0; }); if (sel.length < 2) return;
    const quer = sel.slice().sort((a, b) => ord.indexOf(chaveCab(a)) - ord.indexOf(chaveCab(b)));
    if (quer.every((b, i) => b === sel[i])) return;
    const vagas = sel.map((b) => pos.get(b)); const novo = filhos.slice(); vagas.forEach((v, i) => { novo[v] = quer[i]; });
    novo.forEach((b) => bar.appendChild(b));
  }
  function instalar() {
    const V = V3(); if (!V || typeof V._renderFerramentasPanel !== 'function') return false; if (V._renderFerramentasPanel._b347) return true;
    const o = V._renderFerramentasPanel; V._renderFerramentasPanel = function () { { const g0 = grade(); if (g0 && g0._arrastando347 && g0.querySelector('.sa347-vaga')) return; }   /* [375ª H] trocar de aba com um botão destacado não refaz a grade de onde ele saiu */ const r = o.apply(this, arguments); try { const g = grade(); if (g) g._assin347 = null; ordenar(); } catch (e) { /* ignora */ } return r; };
    Object.keys(o).forEach((k) => { V._renderFerramentasPanel[k] = o[k]; }); V._renderFerramentasPanel._b347 = true;
    return true;
  }
  setInterval(() => { try { instalar(); aplicarNaFerr(); aplicarNoCab(); ordenar(); } catch (e) { /* ignora */ } }, 500);

  /* ── Configurações 3D › 🧰 Botões das Ferramentas ── */
  function todos() {
    let g = grade(); if (!g || !g.children.length) { try { V3()._renderFerramentasPanel(); } catch (e) { /* ignora */ } g = grade(); }
    const lista = []; if (g) [...g.children].forEach((b) => { if (b.classList.contains('v3d-ferr-btn')) lista.push({ k: chave(b), nome: (b.textContent || '').trim(), titulo: b.title }); });
    const F = window.Ferr344; if (F && F._botoes) F._botoes.forEach((b) => { const k = 'ferr:' + b.id; if (!lista.some((x) => x.k === k)) { const d = document.createElement('div'); d.innerHTML = b.html; lista.push({ k, nome: d.textContent.trim(), titulo: b.titulo || '' }); } });
    return lista;
  }
  function montarSecao() {
    const ref = document.getElementById('mc-layout-rodape'); if (!ref || document.getElementById('mc-ferr347')) return;
    const sec0 = ref.closest('.mapconfig-section'); if (!sec0 || !window.ListaOrdenavel346) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-ferr347';
    s.innerHTML = '<h4>🧰 Botões das Ferramentas (➕ › Ferramentas)</h4><span class="d" style="display:block;margin-bottom:6px">Todos os botões da aba Ferramentas do "Ver em 3D". Arraste ⠿ (ou ↑↓) para a ordem; a caixa deixa à mostra; "↑ Cabeçalho" manda o botão para o cabeçalho do 3D (e "↓ Ferramentas" traz de volta). No 3D, segurar um botão por ' + (+(cfg().segurarSeg347 || 3)) + ' s também o destaca para arrastar entre o cabeçalho e as Ferramentas.</span><div class="ferr347-lista"></div><button type="button" class="btn secondary sm" data-a="pad" data-pad375="ferr3d" style="margin-top:6px">Ordem e lugares de fábrica</button>';
    sec0.parentNode.insertBefore(s, sec0);
    const desenhar = () => {
      const host = s.querySelector('.ferr347-lista'); host.innerHTML = ''; const L = todos(), cab = noCab(), oc = ocultos();
      const g = grade(), ordem = (g && g._ordem347) || L.map((x) => x.k);
      const lo = window.ListaOrdenavel346.montar(host, { itens: L.map((x) => ({ id: x.k, nome: x.nome, desc: cab.indexOf(x.k) >= 0 ? 'no cabeçalho do 3D' : '' })), ordem, ativos: L.map((x) => x.k).filter((k) => oc.indexOf(k) < 0),
        aoMudar: (r) => { setCfg({ ferrOrdem347: r.ordem, ferrOcultos347: L.map((x) => x.k).filter((k) => r.ativos.indexOf(k) < 0) }); } });
      lo.el.querySelectorAll('li').forEach((li) => {
        const k = li.dataset.id, b = document.createElement('button'); b.type = 'button'; b.className = 'lo-b'; b.style.whiteSpace = 'nowrap';
        const noC = cab.indexOf(k) >= 0; b.textContent = noC ? '↓ Ferramentas' : '↑ Cabeçalho'; b.title = noC ? 'Trazer de volta para as Ferramentas' : 'Mostrar este botão no cabeçalho do Ver em 3D (sai da grade das Ferramentas)';
        b.addEventListener('click', (e) => { e.stopPropagation(); const n = noCab().slice(), i = n.indexOf(k); if (i >= 0) n.splice(i, 1); else n.push(k); Promise.resolve(setCfg({ noCabecalho347: n })).then(desenhar); });
        li.insertBefore(b, li.querySelector('.lo-b'));
      });
    };
    desenhar();
    s.querySelector('[data-a="pad"]').addEventListener('click', () => { Promise.resolve(setCfg({ ferrOrdem350: true, ferrOrdem347: null, ferrOcultos347: null, noCabecalho347: null, naFerr347: null, cabOrdem347: null, bandejas375: null })).then(() => { const g = grade(); if (g) g._assin347 = null; ultimaNatural = []; try { V3()._renderFerramentasPanel(); } catch (e) { /* ignora */ } desenhar(); }); });
  }
  setInterval(() => { try { montarSecao(); } catch (e) { /* ignora */ } }, 900);
  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-pad375="ferr3d"]', () => { const c = cfg(), vz = (v) => v == null || (Array.isArray(v) && !v.length); return ['ferrOrdem347', 'ferrOcultos347', 'noCabecalho347', 'naFerr347', 'cabOrdem347', 'bandejas375'].every((k) => vz(c[k])); }]);
  window.Bandejas347 = { rotuloDe, chave, chaveCab, ordenar, ordenarCab, ORDEM_CAB352, ordemCab, acionar, noCab, naFerr, todos, aplicarNoCab, aplicarNaFerr, grade };
})();
