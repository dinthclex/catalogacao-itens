/* js/cabecalho-imediato-359.js — [359ª, lote A] BOTÕES DO CABEÇALHO (MAPA 2D E VER EM 3D) VISÍVEIS DE CARA, JÁ NAS POSIÇÕES FINAIS (window.CabecalhoImediato359)
 *
 * Pedido (verbatim): "Eles devem aparecer de cara, mesmo enquanto estão sendo organizados. Faça com que já fiquem em suas posições, pois já
 * estão definidas. Deve ser opcional, o cabeçalho do mapa 2D deve ter uma configuração nas 'configurações 2D'. Deve ser opcional, o cabeçalho
 * do 'Ver em 3D' deve ter uma configuração nas 'configurações 3D'. Mesma já tendo carregado toda a página do app, ao entrar no 'Ver em 3D', por
 * exemplo, e logo sair, ainda sim os botões são 'montados'. Eles já deveriam estar em suas posições. O HTMl deles já deve estar estruturado no
 * DOM do navegador. O que faz eles ir surgindo e não já aparecer todos nas suas posições definitivas?"
 *
 * Por que eles "surgem": o HTML do cabeçalho (js/view3d.js › modelo da .camera-topbar; js/mapview.js › #tbm-row0) só traz os botões básicos
 * (Sair/Voltar, Modo, ⚙️, Buscar/Ver em 3D). Os outros (🔭 Ver tudo, 🗺️ Planta, ⚡ Desempenho, 🏗️ Compilar, 🧊 Modo simples, 🧍 2D⇄3D, A|B,
 * 💾 Salvar…) vêm de ~15 módulos separados, cada um em seu arquivo, que procuram a fileira de tempos em tempos (setInterval de 0,5–0,7 s) e
 * põem o seu botão quando a acham. E a fileira é recriada a cada entrada: o Ver em 3D monta o seu contêiner inteiro ao abrir e o desmonta ao
 * sair (o mesmo com a Planta baixa ao navegar) — então, mesmo com tudo carregado, cada entrada repete a montagem. Na 357ª/358ª a fileira
 * ficava invisível até ficar completa (sem pulo, mas os botões "aparecem depois").
 * O que faz agora ("⚡ De cara", o padrão): ao fim de cada montagem, guarda uma "foto" da fileira (ordem, tamanho e aparência de cada botão,
 * localStorage cab359). Na próxima vez que a fileira aparece, os botões que ainda não chegaram são desenhados NA HORA, a partir da foto, já nos
 * lugares finais (um "molde" sem id nem classe, para nenhum módulo confundir com o botão de verdade); conforme cada botão de verdade chega,
 * ele entra exatamente no lugar do seu molde. Clicar num molde antes da hora vale: o clique é repassado ao botão quando ele chega.
 * Opções (⚙️2D › "🧱 Cabeçalho do mapa 2D" e ⚙️3D › "🧱 Cabeçalho do Ver em 3D"): ⚡ De cara (padrão) · ⏳ Esperar montar (a 357ª: invisível
 * até completa) · 🔓 Sem controle (como era antes da 357ª: cada botão aparece quando o seu módulo o põe).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CHAVE = 'cab359', QUIETO = 1500, MAX = 8000;
  const MODOS = { imediato: '⚡ De cara (padrão) — os botões aparecem na hora, já nos lugares finais', esperar: '⏳ Esperar montar — a fileira fica invisível até estar completa e aparece de uma vez', livre: '🔓 Sem controle — cada botão aparece quando o seu módulo o põe (como antes da 357ª)' };
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = (c) => { try { localStorage.setItem(CHAVE, JSON.stringify(c)); } catch (e) { /* cheio: segue sem a foto */ } };
  const tipoBar = (bar) => (bar.id === 'tbm-row0' ? '2d' : '3d');
  function modo(bar) { const m = (ler().modo || {})[typeof bar === 'string' ? bar : tipoBar(bar)]; return MODOS[m] ? m : 'imediato'; }
  function definirModo(t, m) { const c = ler(); c.modo = c.modo || {}; c.modo[t] = m; gravar(c); }
  const C = () => window.CabecalhoEstavel357;
  const chave = (e) => (C() && C()._chaveBt ? C()._chaveBt(e) : (e.id ? '#' + e.id : 'x:' + (e.textContent || '').trim().slice(0, 30)));
  const ehMolde = (e) => e.classList && e.classList.contains('ph359');
  const visivel = (e) => e.offsetWidth > 0 && getComputedStyle(e).display !== 'none';

  /* ───── a foto da fileira ───── */
  const PROPS = ['display', 'boxSizing', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'backgroundColor', 'backgroundImage', 'color', 'font', 'letterSpacing', 'textAlign', 'whiteSpace', 'alignItems', 'justifyContent', 'gap', 'flexDirection', 'flexShrink', 'opacity', 'boxShadow', 'verticalAlign', 'lineHeight', 'overflow', 'textOverflow'];
  const FOLHA = { BUTTON: 1, SELECT: 1, INPUT: 1, IMG: 1, SVG: 1, CANVAS: 1 };
  function noFoto(e, prof) {
    const cs = getComputedStyle(e), st = {}; PROPS.forEach((p) => { const v = cs[p]; if (v && v !== 'normal' && v !== 'none' && v !== '0px' && v !== 'auto') st[p] = v; });
    if (/^inline$/.test(st.display || '')) st.display = 'inline-block';
    const r = e.getBoundingClientRect(), n = { w: +r.width.toFixed(2), h: +r.height.toFixed(2), st };
    if (e.tagName === 'SELECT') n.tx = (e.selectedOptions && e.selectedOptions[0] ? e.selectedOptions[0].textContent : '').trim() + ' ▾';
    else if (prof >= 2 || FOLHA[e.tagName.toUpperCase()] || !e.children.length) n.tx = (e.textContent || '').trim().slice(0, 80);
    else n.k = [...e.children].filter(visivel).slice(0, 12).map((c) => noFoto(c, prof + 1));
    return n;
  }
  function fotografar(bar) {
    if (!(bar && bar.isConnected && bar.offsetWidth > 0) || bar.querySelector(':scope > .ph359')) return false;
    const itens = [...bar.children].filter((e) => !ehMolde(e) && visivel(e)).map((e) => ({ c: chave(e), n: noFoto(e, 0) })).filter((i) => i.c !== 'x:');
    if (itens.length < 2) return false;
    const c = ler(); c.foto = c.foto || {}; c.foto[tipoBar(bar)] = { em: Date.now(), itens }; gravar(c); return true;
  }
  function molde(item) {
    const fazer = (n) => { const d = document.createElement('span'); Object.assign(d.style, n.st); d.style.width = n.w + 'px'; d.style.height = n.h + 'px'; d.style.minWidth = n.w + 'px'; d.style.boxSizing = 'border-box';
      if (n.k) n.k.forEach((k) => d.appendChild(fazer(k))); else { d.textContent = n.tx || ''; if (!/flex|grid/.test(n.st.display || '')) d.style.display = 'inline-flex'; d.style.alignItems = d.style.alignItems || 'center'; d.style.overflow = 'hidden'; } return d; };
    const d = fazer(item.n); d.classList.add('ph359'); d.setAttribute('aria-hidden', 'true'); d.dataset.ph359 = item.c; d.style.cursor = 'progress'; d.style.flexShrink = '0';
    d.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); d._clicado = true; d.style.outline = '2px solid rgba(79,140,255,.6)'; }, true);
    return d;
  }

  /* ───── montagem "de cara" ───── */
  function ordenar(bar, ordem) {
    const idx = new Map(ordem.map((k, i) => [k, i])), grupos = []; let g = null;
    [...bar.children].forEach((e) => { const k = ehMolde(e) ? e.dataset.ph359 : chave(e); if (idx.has(k)) { g = { i: idx.get(k), els: [e] }; grupos.push(g); } else if (g) g.els.push(e); else { g = { i: -1, els: [e] }; grupos.push(g); } });
    const novo = grupos.slice().sort((a, b) => a.i - b.i).flatMap((x) => x.els), cur = [...bar.children];
    if (novo.every((e, i) => cur[i] === e)) return false;
    novo.forEach((e) => bar.appendChild(e)); return true;
  }
  function montar(bar, s, liberar) {
    const f = (ler().foto || {})[tipoBar(bar)]; if (!f || !Array.isArray(f.itens) || f.itens.length < 2) return false;   /* 1ª vez neste aparelho: sem foto, espera montar (357ª) */
    const est = C() && C().conhecidos ? C().conhecidos(bar) : null;
    const itens = f.itens.filter((i) => !est || est.includes(i.c)), ordem = f.itens.map((i) => i.c), idx = new Set(ordem);
    s.fase = 'imediato'; bar.setAttribute('data-cab357', 'ok'); bar.setAttribute('data-cab359', 'montando');
    const presentes = () => new Set([...bar.children].filter((e) => !ehMolde(e)).map(chave));
    let ocupado = false;
    const arrumar = () => {
      if (ocupado) return; ocupado = true;
      try {
        const tem = presentes();
        bar.querySelectorAll(':scope > .ph359').forEach((ph) => { if (tem.has(ph.dataset.ph359)) { const real = [...bar.children].find((e) => !ehMolde(e) && chave(e) === ph.dataset.ph359); if (real) { bar.insertBefore(real, ph); if (ph._clicado) setTimeout(() => { try { real.click(); } catch (e) { /* ignora */ } }, 0); } ph.remove(); } });
        ordenar(bar, ordem);
        /* um botão que não estava na foto (ex.: um que entra visível e logo vai para a bandeja): fica fora da fileira até o fim da montagem */
        [...bar.children].forEach((e) => { if (!ehMolde(e) && !idx.has(chave(e))) { if (!e.hasAttribute('data-nf359')) e.setAttribute('data-nf359', ''); } else if (e.hasAttribute('data-nf359')) e.removeAttribute('data-nf359'); });
        /* (todos os moldes trocados: a montagem continua segurando a ordem e os botões fora da foto até a fileira sossegar — algum módulo ainda
           pode reposicionar o seu botão ou mostrar um que logo vai para a bandeja) */
      } finally { ocupado = false; }
    };
    /* os moldes dos que faltam, já na ordem final */
    const tem = presentes(); itens.forEach((i) => { if (!tem.has(i.c)) bar.appendChild(molde(i)); });
    ordenar(bar, ordem);
    s.mo9 = new MutationObserver(() => { if (s.fase !== 'imediato' || ocupado) return; arrumar(); clearTimeout(s.tq9); s.tq9 = setTimeout(() => fim(bar, s, liberar), QUIETO); });
    s.mo9.observe(bar, { childList: true, attributes: true, attributeFilter: ['id', 'title', 'data-act'], subtree: true });
    clearTimeout(s.tq9); s.tq9 = setTimeout(() => fim(bar, s, liberar), QUIETO); clearTimeout(s.tm9); s.tm9 = setTimeout(() => fim(bar, s, liberar), MAX);
    arrumar();
    return true;
  }
  function fim(bar, s, liberar) {
    if (s.fase !== 'imediato') return; clearTimeout(s.tq9); clearTimeout(s.tm9); try { s.mo9 && s.mo9.disconnect(); } catch (e) { /* ignora */ } s.mo9 = null;
    bar.querySelectorAll(':scope > .ph359').forEach((ph) => ph.remove());   /* um botão que não veio desta vez (condicional): o molde sai */
    bar.querySelectorAll(':scope > [data-nf359]').forEach((e) => e.removeAttribute('data-nf359'));
    bar.setAttribute('data-cab359', 'ok'); s.fase = 'montando';
    if (liberar) liberar(bar); else { s.fase = 'ok'; bar.setAttribute('data-cab357', 'ok'); }
  }
  function sair(bar, s) { if (s && s.fase === 'imediato') { bar.querySelectorAll(':scope > [data-nf359]').forEach((e) => e.removeAttribute('data-nf359')); clearTimeout(s.tq9); clearTimeout(s.tm9); try { s.mo9 && s.mo9.disconnect(); } catch (e) { /* ignora */ } bar.querySelectorAll(':scope > .ph359').forEach((ph) => ph.remove()); } }

  /* ───── opção nas Configurações 2D / 3D ───── */
  function secao(t) {
    const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-cab359-' + t; const nm = 'mc-cab359-' + t, v = modo(t);
    d.innerHTML = '<h4>🧱 Cabeçalho ' + (t === '2d' ? 'do mapa 2D' : 'do Ver em 3D') + '</h4><span class="d" style="display:block;margin-bottom:6px">Como os botões do cabeçalho aparecem ao entrar ' + (t === '2d' ? 'no mapa' : 'no Ver em 3D') + '. Alguns botões vêm de módulos que os põem logo depois que a fileira aparece; "De cara" desenha os que faltam a partir da última vez, já nos lugares finais.</span>'
      + Object.keys(MODOS).map((m) => '<label class="radio-opt"><input type="radio" name="' + nm + '" value="' + m + '"' + (m === v ? ' checked' : '') + '><span><span class="t">' + MODOS[m].split(' — ')[0] + '</span><span class="d">' + MODOS[m].split(' — ')[1] + '</span></span></label>').join('');
    d.addEventListener('change', (e) => { const r = e.target.closest('input[name="' + nm + '"]'); if (r) { definirModo(t, r.value); try { Utils.toast('🧱 Cabeçalho ' + (t === '2d' ? 'do 2D' : 'do 3D') + ': ' + MODOS[r.value].split(' — ')[0] + ' (vale na próxima vez que ele aparecer).', { type: 'ok' }); } catch (er) { /* ignora */ } } });
    return d;
  }
  function opcoes() {
    const s2 = document.querySelector('.mapconfig-sheet--2d');
    if (s2 && !s2.querySelector('#mc-cab359-2d')) { const ref = s2.querySelector('#mc-layout348') || s2.querySelector('.mapconfig-section'); if (ref) ref.parentNode.insertBefore(secao('2d'), ref.nextSibling); }
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((s3) => { if (s3.closest('.docapp-root') || s3.querySelector('#mc-cab359-3d')) return; const secs = s3.querySelectorAll('.mapconfig-section'); const ref = secs[1] || secs[0]; if (ref) ref.parentNode.insertBefore(secao('3d'), ref); });
  }
  const css = document.createElement('style'); css.id = 'cabecalho-imediato-359'; css.textContent = '[data-cab359="montando"] > [data-nf359] { display: none !important; }'; (document.head || document.documentElement).appendChild(css);
  setInterval(() => { try { opcoes(); } catch (e) { /* ignora */ } }, 400);
  window.CabecalhoImediato359 = { modo, definirModo, montar, fim, sair, fotografar, MODOS, ler };
})();
