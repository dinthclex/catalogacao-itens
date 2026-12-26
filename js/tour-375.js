/* ============================================================================================================================================
 * js/tour-375.js — [375ª rodada, lote M] APRESENTAÇÃO CURTA DO APP: TOUR COM DESTAQUE, ❓ POR TELA E CONFIGURAÇÕES (window.Tour375)
 *
 * Pedido (verbatim): "Sobre a apresentação do app, ao retornar para as configurações de fábrica, deve ter alguma apresentação curta configurável e
 * que não polua a splash screen (Tela de abertura) do app. Prompt para isso: 'prompt-IA apresentação do app.txt'".
 *
 * O que faz (seguindo o arquivo do prompt):
 *   1. TELA DE ABERTURA: na base, uma linha discreta com "Iniciar tour guiado ao entrar no modo" (marcado só na primeira visita) e o botão
 *      "Carregar Cenário de Exemplo" (js/cenario-exemplo-375.js). Os dois cartões ficam como estavam.
 *   2. TourSpotlight: fundo escurecido com recorte em volta do alvo (um ou mais), borda suave e cartão que se acomoda ao lado sem sair da tela.
 *      Pular, Anterior, Próximo/Concluir; Esc encerra só o tour (nenhum painel do app fecha junto); alvo escondido é pulado.
 *      A máscara não segura o mouse: dá para usar o app com o tour aberto.
 *   3. ROTEIROS: um por modo de operação (4 passos cada) e um por tela (Planta baixa, 3D, Tabela, Cartões, Buscar, Mapa, Caixa, Fotos).
 *   4. MINI-DEMONSTRAÇÃO de 5 s: um objeto temporário chega, gira e mostra onde as propriedades abrem. Ele é só um desenho por cima (no 3D, uma
 *      peça solta na cena): nunca entra no mapa, então não há o que desfazer nem o que salvar. Qualquer clique ou tecla para na hora.
 *   5. ❓: "Iniciar tour desta tela", "Tour do modo" e "Atalhos de teclado" no alto do menu.
 *   6. CONFIGURAÇÕES › Catálogo › "Ajuda, Apresentação e Tour Guiado".
 * "Primeira visita" = o app ainda sem nenhum item e sem nada desenhado (instalação nova ou logo depois das configurações de fábrica). Quem já tem
 * mapas e itens não vê o tour abrir sozinho; pode ligar nas Configurações.
 * O prompt chama o botão Caixa de catálogo de objetos; no app a Caixa guarda itens e fotos sem lugar no mapa, e o catálogo abre na Planta baixa e no
 * 3D: o texto do passo diz o que existe de verdade.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Tour375) return;
  const LS = { get: (k, p) => { try { const v = localStorage.getItem(k); return v == null ? p : v; } catch (e) { return p; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignora */ } }, tira: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  const visivel = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right < 4 || r.bottom < 4 || r.left > innerWidth - 4 || r.top > innerHeight - 4) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const acha = (sel) => { for (const s of [].concat(sel)) { const e = [...document.querySelectorAll(s)].find(visivel); if (e) return e; } return null; };
  const em3D = () => !!(document.body.classList.contains('view3d-aberto') && window.View3D && View3D._container && View3D._container.isConnected), naPlanta = () => !em3D() && !!acha('#tbm-view3d-btn');
  const modo = () => { try { return window.ClassicMode && ClassicMode.readCachedOpMode() === 'conferencia' ? 'conferencia' : 'mapeamento'; } catch (e) { return 'mapeamento'; } };
  const autoLigado = () => LS.get('tour_auto', '1') === '1', animLigado = () => LS.get('tour_animacoes', '1') === '1';

  // ─────────────────────────── roteiros ───────────────────────────
  const pe = (v) => ['.bottomnav [data-view="' + v + '"]', '[data-view="' + v + '"]'];
  /** leva à tela de entrada do Mapa (Planta baixa | Fotos) */
  async function irMapa() { if (acha('#mapa-entry-planta')) return; try { if (em3D() && App.closeView3D) await App.closeView3D(); } catch (e) { /* segue */ } const v = acha('#tbm-voltar-planta'); if (v) v.click(); else await App.navigate('mapa'); for (let i = 0; i < 30 && !acha('#mapa-entry-planta'); i++) await dorme(80); }
  const NOMES = { mapeamento: 'Mapeamento de ambientes', conferencia: 'Conferência de patrimônios', planta: 'Planta baixa', v3d: 'Ver em 3D', mapa: 'Mapa', caixa: 'Caixa', tabela: 'Tabela', flashcards: 'Cartões', capturar: 'Foto', buscar: 'Buscar' };
  const ROTEIROS = {
    mapeamento: [
      { antes: irMapa, alvo: ['#mapa-entry-planta', '#mapa-entry-foto'], t: 'Planta baixa e Fotos', d: 'Organize o ambiente desenhando a planta baixa em 2D e anexando registros fotográficos.' },
      { alvo: [pe('caixa')], t: 'Caixa', d: 'Itens e fotos ainda sem lugar no mapa. O catálogo de objetos abre na Planta baixa e no 3D.' },
      { alvo: [pe('ver3d')], t: '3D', d: 'Alterne para a visualização 3D para navegar pelo espaço (WASD), clicar nos objetos e editar suas propriedades.' },
      { alvo: [pe('buscar'), '.save-proj'], t: 'Buscar e Salvar', d: 'Localize rapidamente qualquer item mapeado ou exporte/salve seu projeto em JSON.', demo: true },
    ],
    conferencia: [
      { alvo: ['#conf-nome-banner'], t: 'Nome da conferência', d: 'Configure primeiro o nome e os dados da conferência em Configurações → Catálogo.' },
      { alvo: [pe('tabela'), pe('flashcards')], t: 'Tabela e Cartões', d: 'Visualize e confira os itens patrimoniais em formato de planilha compacta ou em cartões visuais.' },
      { alvo: [pe('mapa')], t: 'Mapa', d: 'Veja a localização exata de cada item na planta baixa do ambiente.' },
      { alvo: [pe('capturar'), pe('buscar')], t: 'Foto e Buscar', d: 'Compare as fotos registradas com o patrimônio físico e filtre itens por código, nome ou status.' },
    ],
    planta: [
      { alvo: ['#map-navtoggle'], t: 'Navegação ou Desenho', d: 'Em Navegação você só olha o mapa. Clique aqui para o modo Desenho: paredes, portas e objetos.' },
      { alvo: ['#map2d-drawer-toggle'], t: 'Mais ferramentas', d: 'Abre a gaveta lateral. Ela funciona também no modo Navegação.' },
      { alvo: ['#bbm-fit-elements', '#bbm-zoom-slider'], t: 'Enquadrar e zoom', d: 'Mostre tudo o que está desenhado de uma vez ou escolha o zoom na barra.' },
      { alvo: ['#tbm-view3d-btn'], t: 'Ver em 3D', d: 'Abre este mesmo ambiente em primeira pessoa. O que muda em um muda no outro.', demo: true },
    ],
    v3d: [
      { alvo: ['.v3d-hotbar'], t: 'Barra rápida', d: 'Mirar, parede, porta, janela, objeto, apagar e medir. As teclas 1 a 9 escolhem.' },
      { alvo: ['#v3d-objcat-toggle'], t: 'Objetos e Propriedades', d: 'Abre o catálogo de objetos, os tijolos e as propriedades do que está selecionado.' },
      { alvo: ['#inv281b'], t: 'Mochila', d: 'Guarde o objeto mirado com a tecla G e abra a mochila com a tecla I.' },
      { alvo: ['#v3d-config'], t: 'Configurações 3D', d: 'Luz, texturas, desempenho e teclas. Aponte para um objeto e aperte E para usá-lo.', demo: true },
    ],
    mapa: [
      { alvo: ['#mapa-entry-switch'], t: 'Seus mapas', d: 'Troque de mapa, crie um novo, renomeie ou exclua.' },
      { alvo: ['#mapa-entry-planta', '#mapa-entry-foto'], t: 'Planta baixa e Fotos', d: 'Desenhe o ambiente em 2D ou veja as fotos dele com as marcações.' },
      { alvo: ['#mapa-entry-organize'], t: 'Organizar', d: 'Mostra num desenho só como patrimônios, mapas e fotos se ligam.' },
    ],
    caixa: [{ alvo: ['#view'], t: 'Caixa', d: 'Tudo o que foi cadastrado e ainda não tem lugar no mapa aparece aqui.' }, { alvo: [pe('mapa')], t: 'Dar um lugar', d: 'Abra a Planta baixa e posicione o item: ele sai da Caixa sozinho.' }],
    tabela: [
      { alvo: ['#tbl-add'], t: 'Novo item', d: 'Cadastre um patrimônio à mão. Pela câmera, use o botão Foto do rodapé.' },
      { alvo: ['#tbl-search', '#tbl-sort'], t: 'Filtrar e ordenar', d: 'Filtre por patrimônio, descrição ou setor e escolha a ordem da lista.' },
      { alvo: ['#tbl-select-mode', '#tbl-setor'], t: 'Vários de uma vez', d: 'Selecione várias linhas para definir o setor de todas juntas.' },
    ],
    flashcards: [{ alvo: ['#fc-search'], t: 'Filtrar cartões', d: 'Digite parte do patrimônio, da descrição ou do setor.' }, { alvo: ['#fc-add'], t: 'Novo item', d: 'Cadastra um patrimônio com foto. Toque num cartão para abrir os dados.' }],
    capturar: [{ alvo: ['#view'], t: 'Foto', d: 'A câmera lê o código de barras e guarda a foto. Sem câmera, dá para cadastrar manualmente.' }],
    buscar: [{ alvo: ['#srch-input'], t: 'Buscar', d: 'Procure por patrimônio, descrição, setor ou objeto do mapa.' }, { alvo: ['#srch-viewmode-2d', '#srch-viewmode-3d'], t: 'Onde mostrar', d: 'Escolha se o resultado abre no mapa 2D ou no 3D.' }],
  };
  function telaAtual() { if (em3D()) return 'v3d'; if (naPlanta()) return 'planta'; const v = window.App && App.currentView; return ROTEIROS[v] ? v : 'mapa'; }

  // ─────────────────────────── TourSpotlight ───────────────────────────
  function estilo() {
    if (document.getElementById('tour375-css')) return; const s = document.createElement('style'); s.id = 'tour375-css';
    s.textContent = '.tour375{position:fixed;inset:0;z-index:2147483200;pointer-events:none;font-size:14px}.tour375 svg{position:absolute;inset:0;width:100%;height:100%}.tour375 .m{fill:rgba(0,0,0,.65);fill-rule:evenodd}.tour375 .b{fill:none;stroke:var(--accent,#7aa2f7);stroke-width:2;filter:drop-shadow(0 0 7px var(--accent,#7aa2f7))}'
      + '.tour375-c{position:absolute;box-sizing:border-box;width:min(470px,calc(100vw - 20px));pointer-events:auto;background:var(--bg-elev,var(--bg-card,#171b22));color:var(--text,#e8ecf3);border:1px solid var(--border,#2a303a);border-radius:12px;padding:12px 14px;box-shadow:0 12px 40px rgba(0,0,0,.55);transition:left .22s ease,top .22s ease}.tour375-c:focus{outline:none}.tour375-c h4{margin:0 0 4px;font-size:15px}.tour375-c p{margin:0 0 10px;font-size:13px;line-height:1.42;opacity:.92}'
      + '.tour375-c .l{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.tour375-c .n{font-size:12px;opacity:.75;margin-right:auto;font-variant-numeric:tabular-nums}.tour375-c button{width:auto;margin:0}.tour375-c .dm{display:block;margin:0 0 10px}'
      + '.tour375-abre{display:flex;gap:10px 14px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--border,#2a303a);font-size:12.5px;color:var(--text-dim,#9aa4b2)}.tour375-abre label{display:flex;gap:6px;align-items:center;cursor:pointer}.tour375-abre input{width:auto;margin:0}.tour375-abre button{width:auto;font-size:12.5px}'
      + 'body:has(.tour375-demo) #aviso-graf375,body:has(.tour375) #aviso-graf375{visibility:hidden}.tour375-tc{display:grid;grid-template-columns:auto 1fr;gap:7px 14px;font-size:13px;align-items:baseline}.tour375-tc>span:nth-child(odd){white-space:nowrap;text-align:right}.tour375-demo{position:fixed;inset:0;z-index:2147483210;pointer-events:none}@media (prefers-reduced-motion:reduce){.tour375-c{transition:none}}';
    document.head.appendChild(s);
  }
  let T = null;   /* { passos, i, nome, el, card, chave, iv } */
  function furos(p) { return p.alvo.map((a) => acha(a)).filter(Boolean).map((e) => { const r = e.getBoundingClientRect(), f = 6, x = Math.max(2, r.left - f), y = Math.max(2, r.top - f); return { x, y, w: Math.min(innerWidth - 2, r.right + f) - x, h: Math.min(innerHeight - 2, r.bottom + f) - y }; }); }
  const ret = (r, k) => { const q = Math.min(k, r.w / 2, r.h / 2); return 'M' + (r.x + q) + ' ' + r.y + 'h' + (r.w - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + q + ' ' + q + 'v' + (r.h - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + -q + ' ' + q + 'h' + -(r.w - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + -q + ' ' + -q + 'v' + -(r.h - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + q + ' ' + -q + 'z'; };
  function acomoda(F, c) {
    const W = innerWidth, H = innerHeight, w = c.offsetWidth, h = c.offsetHeight, u = { x: Math.min(...F.map((f) => f.x)), y: Math.min(...F.map((f) => f.y)) }, d = 12; u.w = Math.max(...F.map((f) => f.x + f.w)) - u.x; u.h = Math.max(...F.map((f) => f.y + f.h)) - u.y;
    const lx = Math.max(10, Math.min(W - w - 10, u.x + u.w / 2 - w / 2)), ly = Math.max(10, Math.min(H - h - 10, u.y + u.h / 2 - h / 2)), L = [[lx, u.y - h - d], [lx, u.y + u.h + d], [u.x + u.w + d, ly], [u.x - w - d, ly]];
    const cobre = ([x, y]) => F.reduce((s, f) => s + Math.max(0, Math.min(x + w, f.x + f.w) - Math.max(x, f.x)) * Math.max(0, Math.min(y + h, f.y + f.h) - Math.max(y, f.y)), 0), cabe = ([x, y]) => x >= 8 && y >= 8 && x + w <= W - 8 && y + h <= H - 8;
    const ord = u.y > H * 0.55 ? L : [L[1], L[0], L[2], L[3]], ok = ord.find((p) => cabe(p) && cobre(p) < 4) || ord.find(cabe) || [lx, H - h - 14]; return ok;
  }
  function pinta() {
    if (!T || !T.el) return; const F = furos(T.passos[T.i]); if (!F.length) return; const s = F.map((f) => [f.x, f.y, f.w, f.h].map(Math.round).join()).join('|') + innerWidth + 'x' + innerHeight + T.card.offsetHeight; if (s === T.sig) return; T.sig = s;
    T.el.querySelector('.m').setAttribute('d', 'M0 0H' + innerWidth + 'V' + innerHeight + 'H0z' + F.map((f) => ret(f, 10)).join('')); T.el.querySelector('.b').setAttribute('d', F.map((f) => ret(f, 10)).join('')); const [x, y] = acomoda(F, T.card); T.card.style.left = Math.round(x) + 'px'; T.card.style.top = Math.round(y) + 'px';
  }
  function fim(motivo) { const t = T; if (!t) return; T = null; clearInterval(t.iv); removeEventListener('keydown', tecla, true); pararDemo(); if (t.el) t.el.remove(); if (motivo !== 'troca') LS.set('tour_' + t.chave + '_done', '1'); if (t.foco && t.foco.isConnected) try { t.foco.focus({ preventScroll: true }); } catch (e) { /* ignora */ } if (t.aoFim) try { t.aoFim(motivo); } catch (e) { /* ignora */ } }
  function tecla(e) {
    if (!T || DEMO) return; const c = T.card && T.card.contains(e.target), campo = !c && e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]');
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fim('esc'); } else if (!campo && c && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); e.stopImmediatePropagation(); vai(T.i + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1); }
    else if (c && e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
  }
  /** mostra o passo i; alvo escondido → segue no mesmo sentido até o próximo que exista */
  async function vai(i, sentido) {
    const t = T; if (!t || t.ocupado) return; t.ocupado = true; const s = sentido || 1; let k = i;
    for (;;) {
      if (k < 0) { t.ocupado = false; if (s < 0) return; k = 0; } if (k >= t.passos.length) { t.ocupado = false; if (T === t) fim('fim'); return; }
      const p = t.passos[k]; if (p.antes) { try { await p.antes(); } catch (e) { console.warn('[375ª] tour', e); } if (T !== t) return; } if (furos(p).length) break; k += s;
    }
    t.i = k; t.ocupado = false; t.sig = ''; const p = t.passos[k], haAntes = t.passos.slice(0, k).some((q) => q.antes || furos(q).length), ultimo = !t.passos.slice(k + 1).some((q) => q.antes || furos(q).length), c = t.card; c.style.visibility = '';
    c.innerHTML = '<h4>' + esc(p.t) + '</h4><p>' + esc(p.d) + '</p>' + (p.demo && animLigado() ? '<button type="button" class="btn secondary sm dm" data-t="demo" title="Um objeto temporário entra, gira e mostra onde as propriedades abrem. Qualquer clique ou tecla interrompe">▶ Ver mini-demonstração (5s)</button>' : '')
      + '<div class="l"><span class="n">Passo ' + (k + 1) + ' de ' + t.passos.length + '</span><button type="button" class="btn secondary sm" data-t="pular" title="Encerra o tour (Esc)">Pular</button><button type="button" class="btn secondary sm" data-t="ant"' + (haAntes ? '' : ' disabled') + '>Anterior</button><button type="button" class="btn sm" data-t="prox">' + (ultimo ? 'Concluir' : 'Próximo') + '</button></div>';
    pinta(); try { c.querySelector('[data-t="prox"]').focus({ preventScroll: true }); } catch (e) { /* ignora */ }
  }
  function iniciar(chave, opc) {
    const passos = Array.isArray(chave) ? chave : ROTEIROS[chave]; if (!passos || !passos.length) return false; if (T) fim('troca'); estilo(); const el = document.createElement('div'); el.className = 'tour375';
    el.innerHTML = '<svg aria-hidden="true"><path class="m"/><path class="b"/></svg><div class="tour375-c" role="dialog" aria-label="Tour guiado" tabindex="-1" style="visibility:hidden"></div>'; document.body.appendChild(el);
    T = { passos, i: 0, el, card: el.querySelector('.tour375-c'), chave: Array.isArray(chave) ? 'avulso' : chave, foco: document.activeElement, aoFim: opc && opc.aoFim, iv: setInterval(pinta, 150) }; const t = T;
    t.card.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t; if (a === 'pular') fim('pular'); else if (a === 'ant') vai(t.i - 1, -1); else if (a === 'prox') vai(t.i + 1, 1); else if (a === 'demo') demonstrar(); }); ['pointerdown', 'mousedown', 'wheel', 'dblclick'].forEach((n) => t.card.addEventListener(n, (e) => e.stopPropagation(), { passive: true }));
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); addEventListener('keydown', tecla, true); vai(0, 1); return true;
  }

  // ─────────────────────────── mini-demonstração ───────────────────────────
  let DEMO = null; const E = (n, k) => { try { return window.TWEEN && TWEEN.Easing[n][k]; } catch (e) { return null; } }, SAI = E('Cubic', 'Out') || ((x) => 1 - Math.pow(1 - x, 3)), IDA = E('Quadratic', 'InOut') || ((x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)), fx = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function pararDemo() { const d = DEMO; if (!d) return; DEMO = null; cancelAnimationFrame(d.raf); d.ev.forEach((n) => removeEventListener(n, d.corta, true)); d.cv.remove(); if (d.g && d.g.parent) d.g.parent.remove(d.g); if (T && T.el) { T.el.style.display = ''; T.sig = ''; pinta(); } if (d.fim) d.fim(); }
  /** cadeira vista de cima (metros), desenhada na tela na escala dada */
  function cadeira2D(c, e) {
    const r = (x, y, w, h, q) => { c.beginPath(); if (c.roundRect) c.roundRect(x * e, y * e, w * e, h * e, q * e); else c.rect(x * e, y * e, w * e, h * e); c.fill(); c.stroke(); }; c.lineWidth = 1.6; c.strokeStyle = '#dfe6f2';
    c.save(); for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 0.33 * e); c.stroke(); } c.restore(); c.fillStyle = '#4b5a78'; r(-0.25, -0.24, 0.5, 0.48, 0.09); c.fillStyle = '#36425a'; r(-0.24, 0.22, 0.48, 0.09, 0.04); r(-0.33, -0.12, 0.07, 0.3, 0.03); r(0.26, -0.12, 0.07, 0.3, 0.03);
  }
  async function demonstrar() {
    if (DEMO || !animLigado()) return false; estilo(); if (T && T.el) T.el.style.display = 'none';
    if (!em3D() && !naPlanta() && modo() === 'mapeamento' && window.App) { await irMapa(); const b = acha('#mapa-entry-planta'); if (b) { b.click(); for (let i = 0; i < 50 && !naPlanta(); i++) await dorme(80); await dorme(250); } }
    const cv = document.createElement('canvas'); cv.className = 'tour375-demo'; const q = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * q; cv.height = H * q; cv.style.width = W + 'px'; cv.style.height = H + 'px'; document.body.appendChild(cv); const c = cv.getContext('2d'), d = { cv, ev: ['pointerdown', 'keydown', 'wheel'], raf: 0 }; DEMO = d;
    d.corta = (e) => { if (e.type !== 'wheel') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'pointerdown') addEventListener('click', (k) => { k.preventDefault(); k.stopImmediatePropagation(); }, { capture: true, once: true }); } pararDemo(); }; d.ev.forEach((n) => addEventListener(n, d.corta, { capture: true, passive: false }));
    /* no 3D: a peça de verdade, solta na cena a 2,6 m da câmera (fora do mapa) */
    if (em3D()) { try { const V = View3D, eng = V._engine, R = window.Repol375 && Repol375.originais && Repol375.originais({ id: 'demo375', tipo: 'cadeira', x: 0, y: 0, angulo: 0, piso: 0, elevacao: 0 }, null); if (R && R.raiz) { d.g = new eng.THREE.Group(); d.g.add(R.raiz); const a = V._camera; d.px = a.x - Math.sin(a.yaw) * 2.6; d.pz = a.z + Math.cos(a.yaw) * 2.6; d.py = a.y - 1.45; eng.scene.add(d.g); d.eng = eng; } } catch (e) { d.g = null; } }
    const vw = document.getElementById('view') && !em3D() ? document.getElementById('view').getBoundingClientRect() : { left: 0, top: 0, width: W, height: H }, cx = vw.left + vw.width * 0.42, cy = vw.top + Math.min(vw.height, H - vw.top) * 0.5, e0 = Math.min(170, W * 0.2), A = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7aa2f7', t0 = performance.now();
    const texto = (s, x, y, tam, al) => { c.globalAlpha = al; c.font = '600 ' + tam + 'px system-ui,sans-serif'; const w = c.measureText(s).width + 22; c.fillStyle = 'rgba(12,16,24,.92)'; c.beginPath(); if (c.roundRect) c.roundRect(x - w / 2, y - tam * 0.95, w, tam * 1.9, 8); else c.rect(x - w / 2, y - tam, w, tam * 2); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.globalAlpha = 1; };
    const quadro = () => {
      if (DEMO !== d) return; const t = (performance.now() - t0) / 1000; if (t >= 5) { pararDemo(); return; } c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); const some = 1 - fx(t, 4.7, 5), en = SAI(fx(t, 0, 0.9)), gi = IDA(fx(t, 1, 3)), cl = fx(t, 3.05, 3.45), pa = SAI(fx(t, 3.5, 4)); let ox = cx, oy = cy, R = e0 * 0.55;
      c.globalAlpha = 0.45 * some * en; c.fillStyle = '#05080e'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
      if (d.g) { d.g.position.set(d.px, d.py + (1 - en) * 1.2, d.pz); d.g.rotation.y = gi * Math.PI * 2; d.g.visible = some > 0.05; ox = W / 2; oy = H * 0.6; try { const r = document.getElementById('v3d-canvas').getBoundingClientRect(), v = new d.eng.THREE.Vector3(d.px, d.py + 0.55, d.pz).project(d.eng.camera); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1) { ox = r.left + (v.x + 1) / 2 * r.width; oy = r.top + (1 - v.y) / 2 * r.height; } } catch (e) { /* fica no centro */ } R = e0 * 0.85; }
      else { c.save(); c.globalAlpha = some * en; c.translate(W - (W - cx) * en, cy); c.scale(0.4 + 0.6 * en, 0.4 + 0.6 * en); c.rotate(gi * Math.PI * 2); cadeira2D(c, e0); c.restore(); }
      if (t > 1 && t < 3.1) { c.globalAlpha = 0.9; c.strokeStyle = A; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.arc(ox, oy, R, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = A; c.beginPath(); c.arc(ox + Math.sin(gi * 6.283) * R, oy - Math.cos(gi * 6.283) * R, 7, 0, 7); c.fill(); texto(Math.round(gi * 360) + '°', ox, oy - R - 24, 15, 1); }
      if (t > 2.7) { const u = IDA(fx(t, 2.7, 3.1)), mx = ox + (1 - u) * 160 + 10, my = oy + (1 - u) * 110 + 8; if (cl > 0 && cl < 1) { c.globalAlpha = 1 - cl; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, 8 + cl * 34, 0, 7); c.stroke(); } c.globalAlpha = some; c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.2; c.beginPath(); [[0, 0], [0, 19], [4.6, 14.6], [8, 22], [11, 20.6], [7.7, 13.4], [14, 13]].forEach((p, i) => (i ? c.lineTo(mx + p[0], my + p[1]) : c.moveTo(mx + p[0], my + p[1]))); c.closePath(); c.fill(); c.stroke(); }
      if (pa > 0) { const w = Math.min(230, W * 0.44), x = Math.min(W - w - 12, ox + R + 26) + (1 - pa) * 30, y = Math.max(70, oy - 92); c.globalAlpha = pa * some; c.fillStyle = 'rgba(20,25,34,.97)'; c.strokeStyle = A; c.lineWidth = 2; c.shadowColor = A; c.shadowBlur = 14; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, 184, 10); else c.rect(x, y, w, 184); c.fill(); c.stroke(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '600 14px system-ui,sans-serif'; c.fillText('🪑 Cadeira', x + 14, y + 22); c.font = '12px system-ui,sans-serif'; [['Nome', 'Cadeira de exemplo'], ['Largura', '0,60 m'], ['Giro', '0°'], ['Cor', 'cinza']].forEach((l, i) => { const yy = y + 54 + i * 32; c.fillStyle = '#9aa4b2'; c.fillText(l[0], x + 14, yy); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.strokeRect(x + 78, yy - 12, w - 92, 24); c.fillStyle = '#e8ecf3'; c.fillText(l[1], x + 86, yy); }); c.globalAlpha = 1; }
      texto(t < 1 ? 'O objeto entra no mapa' : t < 3 ? 'Gire até a posição certa' : 'Clique nele: as propriedades abrem ao lado', Math.max(150, Math.min(W - 150, ox)), Math.min(H - 90, oy + R + 46), 14, some); c.globalAlpha = 1; d.raf = requestAnimationFrame(quadro);
    }; quadro(); return new Promise((r) => { d.fim = () => r(true); });
  }

  // ─────────────────────────── atalhos de teclado ───────────────────────────
  function atalhos() {
    const k = (s) => s.split(' ').map((x) => (/^[+/a]$/.test(x) ? ' ' + x + ' ' : '<kbd class="tk375">' + esc(x.replace(/_/g, ' ')) + '</kbd>')).join(''), T3 = window.Teclas364, tk = (id, p) => { try { return T3.rotulo(T3.teclaDe(id)); } catch (e) { return p; } };
    const D = { d2: ['Planta baixa', [['Ctrl + Z', 'Desfazer'], ['Ctrl + Y', 'Refazer'], ['Ctrl + C', 'Copiar a seleção (com X, recorta; com V, cola)'], ['Ctrl + A', 'Selecionar tudo da camada ativa'], ['← ↑ ↓ →', 'Mover o que está selecionado'], ['Delete', 'Apagar o que está selecionado'], ['Ctrl + S', 'Salvar o projeto'], ['Esc', 'Cancelar o desenho em andamento']]],
      d3: ['Ver em 3D', [['W A S D', 'Andar'], ['Espaço', 'Pular (dois toques: liga e desliga a gravidade)'], ['Shift', 'Correr'], [tk('interagir', 'E'), 'Usar o que está na mira'], ['1 a 9', 'Escolher na barra rápida ou na lista do E'], ['I', 'Abrir a mochila'], ['G', 'Guardar o objeto mirado na mochila'], [tk('taxi', 'T'), 'Chamar o táxi'], ['F8', 'Mostrar ou esconder as informações'], ['Esc', 'Soltar o mouse']]],
      ap: ['Em todo o app', [['Ctrl + S', 'Salvar o projeto'], ['Esc', 'Fechar a janela aberta']]] }, L = em3D() ? [D.d3, D.d2] : naPlanta() ? [D.d2, D.d3] : [D.ap, D.d2, D.d3];
    estilo(); const m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'atalhos375'; m.style.zIndex = '2147483100';
    m.innerHTML = '<div class="modal-sheet" style="max-width:560px"><div class="handle"></div><div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;flex:1">⌨️ Atalhos de teclado</h3><button type="button" class="icon-btn sm" data-x title="Fechar (Esc)">✕</button></div>' + L.map((g) => '<h4 style="margin:14px 0 8px">' + esc(g[0]) + '</h4><div class="tour375-tc">' + g[1].map((a) => '<span>' + k(a[0]) + '</span><span>' + esc(a[1]) + '</span>').join('') + '</div>').join('') + '<p style="font-size:12px;opacity:.75;margin:14px 0 0">As teclas do 3D podem ser trocadas em Configurações 3D › ⌨️ Teclas de interação.</p></div>';
    document.body.appendChild(m); const fecha = () => { m.remove(); removeEventListener('keydown', esq, true); }, esq = (e) => { if (e.key === 'Escape' && m.isConnected) { e.preventDefault(); e.stopImmediatePropagation(); fecha(); } }; addEventListener('keydown', esq, true); m.querySelector('[data-x]').onclick = fecha; m.addEventListener('mousedown', (e) => { if (e.target === m) fecha(); });
  }

  // ─────────────────────────── Tela de abertura ───────────────────────────
  /** app sem nenhum item e sem nada desenhado: instalação nova ou logo depois das configurações de fábrica */
  async function semUso() { try { const I = window.DB && DB.getAllItems ? await DB.getAllItems() : []; if ((I || []).length) return false; const M = await DB.getAllMaps(); return !(M || []).some((m) => (m.walls || []).length || (m.objects || []).length || (m.portas || []).length || (m.points || []).length); } catch (e) { return false; } }
  const visita = (async () => { for (let i = 0; i < 80 && !(window.DB && DB.getAllMaps); i++) await dorme(50); const ja = LS.get('tour_visitado', null); if (ja != null) return false; const novo = await semUso(); if (LS.get('tour_auto', null) == null) LS.set('tour_auto', novo ? '1' : '0'); return novo; })();
  function abertura(modal, promessa) {
    const f = modal.querySelector('.classicmode-opmode-sheet'); if (!f || f.querySelector('.tour375-abre')) return; estilo(); const l = document.createElement('div'); l.className = 'tour375-abre'; let mexeu = false, exemplo = false;
    l.innerHTML = '<label title="Quatro passos que mostram onde fica cada coisa. Esc encerra"><input type="checkbox"> Iniciar tour guiado ao entrar no modo</label><button type="button" class="btn secondary sm" title="Entra em Mapeamento de ambientes com uma sala pronta: paredes, porta, janela, objetos e duas fotos">Carregar Cenário de Exemplo</button>'; f.appendChild(l);
    const cx = l.querySelector('input'), b = l.querySelector('button'); cx.addEventListener('change', () => { mexeu = true; }); visita.then((v) => { if (v && !mexeu) cx.checked = true; LS.set('tour_visitado', '1'); }); if (!window.CenarioExemplo375) b.style.display = 'none'; l.addEventListener('mousedown', (e) => e.stopPropagation());
    b.addEventListener('click', () => { if (exemplo) return; exemplo = true; b.disabled = true; b.textContent = 'Carregando…'; const c = modal.querySelector('.classicmode-opmode-choice[data-mode="mapeamento"]'); if (c) c.click(); });
    promessa.then(async (m) => {
      const md = m || (exemplo ? 'mapeamento' : null); if (!md) return; if (exemplo) { try { await CenarioExemplo375.abrir(); } catch (e) { console.warn('[375ª] cenário de exemplo', e); if (window.Utils) Utils.toast('Não consegui montar o cenário de exemplo.', { type: 'warn' }); } }
      const auto = autoLigado() && !mexeu && LS.get('tour_' + md + '_done', '0') !== '1' && LS.get('tour_auto', null) != null; if (cx.checked || auto) { await dorme(450); iniciar(exemplo ? 'planta' : md); }
    }).catch(() => { /* a tela de abertura nunca depende do tour */ });
  }
  (function ligar(n) { const C = window.ClassicMode; if (!C || !C._showSplashScreenModal) { if (n < 200) setTimeout(() => ligar(n + 1), 60); return; } if (C._tour375) return; C._tour375 = true; const o = C._showSplashScreenModal; C._showSplashScreenModal = function () { const r = o.apply(this, arguments); try { const m = document.getElementById('classicmode-splash-backdrop'); if (m) abertura(m, Promise.resolve(r)); } catch (e) { console.warn('[375ª] tela de abertura', e); } return r; }; const m = document.getElementById('classicmode-splash-backdrop'); if (m) abertura(m, new Promise((r) => { const iv = setInterval(() => { if (!m.isConnected) { clearInterval(iv); r(modo()); } }, 120); })); })(0);

  // ─────────────────────────── menu do ❓ ───────────────────────────
  (function ligar(n) {
    const M = window.MenuAjuda; if (!M || !M.toggle) { if (n < 200) setTimeout(() => ligar(n + 1), 100); return; } if (M._tour375) return; M._tour375 = true; const o = M.toggle;
    M.toggle = function () { const r = o.apply(this, arguments), p = this._el; if (p && !p.querySelector('#help-tour-tela')) { const tl = telaAtual(), d = document.createElement('div'); d.innerHTML = '<button type="button" class="map2d-formactx-popitem" id="help-tour-tela" title="Mostra na própria tela para que serve cada parte"><span class="t">🧭 Iniciar tour desta tela (' + esc(NOMES[tl]) + ')</span></button><button type="button" class="map2d-formactx-popitem" id="help-tour-modo" title="Os quatro passos do modo de operação em uso"><span class="t">🚩 Tour: ' + esc(NOMES[modo()]) + '</span></button><button type="button" class="map2d-formactx-popitem" id="help-atalhos"><span class="t">⌨️ Ver atalhos de teclado</span></button><hr class="map2d-formactx-popover-sep">';
        while (d.lastChild) p.insertBefore(d.lastChild, p.firstChild); p.querySelector('#help-tour-tela').onclick = () => { this.close(); iniciar(tl); }; p.querySelector('#help-tour-modo').onclick = () => { this.close(); iniciar(modo()); }; p.querySelector('#help-atalhos').onclick = () => { this.close(); atalhos(); }; } return r; };
  })(0);

  // ─────────────────────────── Configurações do app ───────────────────────────
  const chavesVistas = () => { const L = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^tour_.*_done$/.test(k)) L.push(k); } } catch (e) { /* ignora */ } return L; };
  function secao() {
    if (document.getElementById('st-tour375')) return; const h = [...document.querySelectorAll('.settings-section h3')].find((x) => /Layout do app/.test(x.textContent || '')); if (!h) return; const ref = h.closest('.settings-section'), s = document.createElement('div'); s.className = 'settings-section' + (ref.classList.contains('hidden') ? ' hidden' : ''); s.dataset.cat = 'catalogo'; s.id = 'st-tour375';
    s.innerHTML = '<h3>🧭 Ajuda, Apresentação e Tour Guiado</h3><label class="radio-opt"><input type="checkbox" data-tr="auto"><span><span class="t">Exibir tour automático na primeira entrada de cada modo</span><br><span class="d">Quatro passos curtos em cada modo, uma vez só. Ligado de fábrica.</span></span></label><label class="radio-opt"><input type="checkbox" data-tr="anim"><span><span class="t">Ativar animações de demonstração no tour</span><br><span class="d">Mostra o botão da mini-demonstração de 5 segundos. Desligue num computador sem placa de vídeo.</span></span></label>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn secondary sm" data-tr="mapeamento">Iniciar Tour: Mapeamento de Ambientes</button><button type="button" class="btn secondary sm" data-tr="conferencia">Iniciar Tour: Conferência de Patrimônios</button><button type="button" class="btn secondary sm" data-tr="limpar" title="Os tours voltam a abrir na primeira entrada de cada modo">Redefinir Dicas Vistas</button><button type="button" class="btn secondary sm" data-tr="exemplo" title="Abre a sala pronta: paredes, porta, janela, objetos e duas fotos">Carregar Cenário de Exemplo</button></div>';
    ref.insertAdjacentElement('afterend', s); const q = (n) => s.querySelector('[data-tr="' + n + '"]'), atual = () => { q('auto').checked = autoLigado(); q('anim').checked = animLigado(); q('limpar').disabled = !chavesVistas().length; }; atual();
    q('auto').onchange = (e) => LS.set('tour_auto', e.target.checked ? '1' : '0'); q('anim').onchange = (e) => LS.set('tour_animacoes', e.target.checked ? '1' : '0');
    q('limpar').onclick = () => { const n = chavesVistas(); n.forEach(LS.tira); atual(); if (window.Utils) Utils.toast('Dicas redefinidas: os tours abrem de novo na primeira entrada de cada modo.', { type: 'ok' }); };
    const fecha = async () => { const b = [...document.querySelectorAll('#settings-fullscreen-close,.settings-fs-close,[data-fechar-config]')].find(visivel) || (s.closest('.modal-backdrop,.settings-fullscreen') && s.closest('.modal-backdrop,.settings-fullscreen').querySelector('button[title^="Fechar"],button[title^="Voltar"],.btn-close')); if (b) b.click(); await dorme(250); };
    ['mapeamento', 'conferencia'].forEach((m) => { q(m).onclick = async () => { await fecha(); await trocarModo(m); iniciar(m); }; }); if (!window.CenarioExemplo375) q('exemplo').style.display = 'none'; q('exemplo').onclick = async () => { await fecha(); await trocarModo('mapeamento'); await CenarioExemplo375.abrir(); };
  }
  /** o tour de um modo precisa do rodapé dele: troca o modo de operação como a Tela de abertura faz */
  async function trocarModo(m) { if (modo() === m || !window.ClassicMode) return; try { const p = ClassicMode._showSplashScreenModal({ jaTinhaModoSalvo: true }), b = document.getElementById('classicmode-splash-backdrop'); if (b) { b.style.visibility = 'hidden'; b.dataset.tour375 = '1'; const l = b.querySelector('.tour375-abre input'); if (l) { l.checked = false; l.dispatchEvent(new Event('change')); } b.querySelector('.classicmode-opmode-choice[data-mode="' + m + '"]').click(); } await p; await dorme(300); } catch (e) { console.warn('[375ª] trocar o modo para o tour', e); } }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);

  window.Tour375 = { iniciar, fim: () => fim('api'), ativo: () => !!T, passo: () => (T ? { i: T.i, n: T.passos.length, t: T.passos[T.i].t } : null), demonstrar, pararDemo, atalhos, telaAtual, ROTEIROS, NOMES, semUso };
})();
