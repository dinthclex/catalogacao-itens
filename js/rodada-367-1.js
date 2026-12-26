/* js/rodada-367-1.js — [367ª rodada, lote 1] AJUSTES DO APP E DO MAPA 2D (window.R367a). JavaScript global puro; funciona em file:///.
 *
 * Pedidos (resumidos, verbatim entre aspas):
 *  A) "Ao recarregar a página, o último modo selecionado deve ficar habilitado [...] Deve haver uma opção para isso em algum lugar [...]
 *     Definir o último modo de operação ou um da lista dos que tem." — opção "Ao abrir o app" (localStorage 'abertura367' + DB 'abertura367'):
 *       'ultimo'   (padrão) abre direto no último modo escolhido, sem a Tela de Abertura;
 *       'perguntar'         mostra a Tela de Abertura (como era);
 *       'conferencia' / 'mapeamento'  abre sempre nesse modo.
 *     Fica na própria Tela de Abertura (rodapé da janela) e em Configurações do app (no lugar da antiga caixa "Mostrar a Tela de Abertura").
 *  B) "Os botões ▴ e ▾ devem ficar sempre visíveis, inclusive [...] 'Apresentação' e, depois, 'Interagir'." — no Interagir (camada por cima
 *     de tudo, z 2147483101) os botões de borda ficavam por baixo. Agora ficam por cima e, ali, escondem/mostram a barra de cima do 3D e a
 *     barra de baixo (hotbar), que são o "cabeçalho" e o "rodapé" daquela tela.
 *  C) "Os titles devem ficar acima de tudo." — o balão já ia para a camada do topo (popover); mas uma janela/diálogo/tela cheia aberta DEPOIS
 *     do balão entrava por cima dele. Agora, sempre que algo entra na camada do topo com o balão aberto, o balão volta para cima.
 *  D) Ímãs da parede: mostrados só com a ferramenta Parede ou com parede(s) selecionada(s) (js/parede-vinculos.js) — aqui o acompanhamento
 *     da seleção feita por região/laço (que não redesenha a linha da ferramenta).
 *  E) "Giro em Y" (direção) + "Giro de inclinação" (−90° para baixo, 0° horizontal, +90° para cima, depois do giro em Y): campo no painel
 *     (js/cards/object-panel-card.js, obj.inclinacao367 em graus); o 3D gira o objeto em torno do próprio centro, no eixo lateral dele.
 *     Nos outros painéis (porta solta, texto…) o rótulo "Rotação (°)" vira "Giro em Y (°)".
 *  F) "No desenho na janela de propriedades (que indica a largura e a altura), deve haver algum desenho indicando a inclinação de modo que não
 *     polua visualmente" — mostrador pequeno no canto do desenho (vista de lado: horizonte tracejado e a seta da frente inclinada).
 *  G) "A opção 'Mostrar largura e profundidade' deve ter um correspondente visual no cenário 3D." — com a opção ligada, o objeto selecionado
 *     (no 2D ou no Modo Edição do 3D) ganha no 3D as duas cotas com setas e os textos "largura" e "profundidade", rente à base dele.
 */
(function () {
  'use strict';
  if (window.R367a) return;
  const LS_AB = 'abertura367';
  /* [369ª lote 2] "remova a opção 'Ao abrir o app' da parte de baixo da janela e coloque nas 'configurações do app'. O padrão deve ser sempre
     aparecer a splash screen (Tela de Abertura) para que se possa selecionar o 'Modo de operação' do app. O que fica carregado atrás da splash
     screen é que deve ficar, por padrão, de acordo com o último modo escolhido." — padrão agora 'perguntar' (Tela de Abertura com o último
     modo já montado atrás); a escolha só existe em ⚙️ Configurações do app. */
  const MODOS_AB = [['perguntar', 'Mostrar a Tela de Abertura, com o último modo já carregado atrás (padrão)'], ['ultimo', 'Abrir direto no último modo escolhido (sem a Tela de Abertura)'], ['conferencia', 'Sempre em Conferência de patrimônios'], ['mapeamento', 'Sempre em Mapeamento de ambientes']];
  const lerAb = () => { try { const v = localStorage.getItem(LS_AB); return MODOS_AB.some((m) => m[0] === v) ? v : 'perguntar'; } catch (e) { return 'perguntar'; } };
  /* [369ª] quem estava em 'ultimo' só porque era o padrão (a migração da 367ª gravou para todos) passa para o padrão novo, uma vez */
  (function migrar369() { try { if (localStorage.getItem('ab369') !== '1') { if (localStorage.getItem(LS_AB) === 'ultimo') localStorage.setItem(LS_AB, 'perguntar'); localStorage.setItem('ab369', '1'); localStorage.setItem('ab369db', '0'); } } catch (e) { /* ignora */ } })();

  /* ═════════ A) modo ao abrir ═════════ */
  /* roda já no carregamento (antes do app.js): o modo fixo vai para o cache síncrono que o app lê ao montar o rodapé */
  (function cedo() {
    const ab = lerAb();
    try { if (ab === 'conferencia' || ab === 'mapeamento') localStorage.setItem('catalogo_opMode', ab); } catch (e) { /* ignora */ }
  })();
  async function gravarAb(v) {
    try { localStorage.setItem(LS_AB, v); } catch (e) { /* ignora */ }
    try { if (window.DB) { await DB.setSetting('abertura367', v); await DB.setSetting('splashSempreAoAbrir', v === 'perguntar'); } } catch (e) { /* ignora */ }
    if (v === 'conferencia' || v === 'mapeamento') { try { localStorage.setItem('catalogo_opMode', v); } catch (e) { /* ignora */ } }
    document.querySelectorAll('select[data-ab367]').forEach((s) => { if (s.value !== v) s.value = v; });
  }
  function selectAb(estilo) {
    const v = lerAb();
    return '<select data-ab367 style="' + (estilo || '') + '">' + MODOS_AB.map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  }
  /* migração: na 1ª vez, quem nunca escolheu fica com 'ultimo' (o pedido: recarregar mantém o modo); a caixa antiga desligada = 'ultimo' */
  async function migrar() {
    try {
      if (!window.DB) return;
      let ja = await DB.getSetting('abertura367', null);
      /* [369ª] a mesma passagem para o padrão novo no banco (uma vez) */
      try { if (localStorage.getItem('ab369db') !== '1') { localStorage.setItem('ab369db', '1'); if (ja === 'ultimo') { await gravarAb('perguntar'); ja = 'perguntar'; } } } catch (e) { /* ignora */ }
      if (ja) { if (ja !== lerAb()) { try { localStorage.setItem(LS_AB, ja); } catch (e) { /* ignora */ } } return; }
      await gravarAb('perguntar');
    } catch (e) { /* ignora */ }
  }
  function instalarSplash() {
    const CM = window.ClassicMode; if (!CM || !CM.openSplashScreen || CM._ab367) return !!(CM && CM._ab367); CM._ab367 = true;
    const o0 = CM.openSplashScreen.bind(CM);
    CM.openSplashScreen = async function (opts) {
      opts = opts || {};
      if (!opts.force) {
        await migrar();
        const ab = lerAb();
        if (ab === 'conferencia' || ab === 'mapeamento') {
          let salvo = ''; try { salvo = await DB.getSetting(CM._OPMODE_KEY, ''); } catch (e) { /* ignora */ }
          if (salvo === ab) { try { CM.updateFooterForMode && CM.updateFooterForMode(ab === 'mapeamento'); } catch (e) { /* ignora */ } return ab; }
          /* modo fixo diferente do salvo: escolhe pela própria janela (mesmo caminho do clique: rodapé, tela e gravação) */
          const p = CM._showSplashScreenModal({ jaTinhaModoSalvo: true });
          setTimeout(() => { const b = document.querySelector('#classicmode-splash-backdrop [data-mode="' + ab + '"]'); if (b) b.click(); }, 0);
          return p;
        }
        if (ab === 'perguntar') {
          /* [369ª] atrás da Tela de Abertura já fica o último modo escolhido (rodapé, botões e tela inicial dele) */
          let salvo = ''; try { salvo = await DB.getSetting(CM._OPMODE_KEY, ''); } catch (e) { /* ignora */ }
          if (salvo === 'conferencia' || salvo === 'mapeamento') {
            try { CM._syncOpModeLSCache && CM._syncOpModeLSCache(salvo); } catch (e) { /* ignora */ }
            try { CM.updateFooterForMode && CM.updateFooterForMode(salvo === 'mapeamento'); } catch (e) { /* ignora */ }
            try { window.BSPLayout && BSPLayout.updateBotoesForMode && BSPLayout.updateBotoesForMode(salvo === 'mapeamento'); } catch (e) { /* ignora */ }
            try { const A = window.App, cv = A && A.currentView; if (A && A.navigate) { if (salvo === 'mapeamento' && (cv === 'tabela' || cv === 'cartoes' || !cv)) await A.navigate('caixa'); else if (salvo === 'conferencia' && (cv === 'ver3d' || cv === 'caixa' || cv === '__view3d__')) await A.navigate('tabela'); A._sincronizarDestaqueRodape && A._sincronizarDestaqueRodape(); } } catch (e) { /* ignora */ }
          }
          try { await DB.setSetting('splashSempreAoAbrir', true); } catch (e) { /* ignora */ }
          return o0(opts);
        }
        if (ab === 'ultimo') {
          let salvo = ''; try { salvo = await DB.getSetting(CM._OPMODE_KEY, ''); } catch (e) { /* ignora */ }
          if (salvo) return null;   /* já há um modo escolhido: abre direto nele */
          if (CM._splashAutoTentadaNesteBoot) return null; CM._splashAutoTentadaNesteBoot = true;
          return o0(Object.assign({}, opts, { force: true }));   /* nunca escolheu: a janela aparece para a 1ª escolha */
        }
      }
      return o0(opts);
    };
    return true;
  }
  /* rodapé da Tela de Abertura: "Ao abrir o app" */
  function decorarSplash() {
    return;   /* [369ª lote 2] a escolha saiu da Tela de Abertura: fica só em ⚙️ Configurações do app */
    const sh = document.querySelector('#classicmode-splash-backdrop .classicmode-opmode-sheet'); if (!sh || sh.querySelector('.ab367')) return;
    const d = document.createElement('label'); d.className = 'ab367';
    d.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:space-between;margin-top:12px;padding-top:10px;border-top:1px solid var(--border,#334155);font-size:12.5px;color:var(--text-dim,#9aa4b2)';
    d.title = 'O que acontece ao abrir (ou recarregar) o app. Também em ⚙️ Configurações do app.';
    d.innerHTML = '<span>Ao abrir o app</span>' + selectAb('flex:1;max-width:330px');
    sh.appendChild(d);
  }
  /* Configurações do app: troca a caixa "Mostrar a Tela de Abertura ao iniciar o app" pela escolha */
  function decorarConfig() {
    const cb = document.getElementById('st-splash-sempre'); if (!cb) return; const lab = cb.closest('label'); if (!lab || lab.dataset.ab367) return; lab.dataset.ab367 = '1';
    lab.style.display = 'none';
    const d = document.createElement('label'); d.className = 'radio-opt so-doismodos ab367'; d.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:4px;align-items:stretch';
    d.innerHTML = '<span class="t">🎬 Ao abrir o app (ou recarregar a página)</span>' + selectAb('') + '<span class="d">Padrão: a Tela de Abertura aparece para escolher o modo de operação, e atrás dela já fica carregado o último modo escolhido (Conferência de patrimônios ou Mapeamento de ambientes). A Tela de Abertura também abre em Ajuda (❓) › Tela de Abertura, para trocar o modo a qualquer momento.</span>';
    lab.after(d);
  }
  document.addEventListener('change', (e) => { const s = e.target && e.target.closest && e.target.closest('select[data-ab367]'); if (!s) return; e.stopPropagation(); gravarAb(s.value); try { Utils.toast('Ao abrir o app: ' + s.options[s.selectedIndex].text.replace(/ \(padrão\)/, '') + '.', { duration: 2600 }); } catch (er) { /* ignora */ } }, true);

  /* ═════════ B) ▴ ▾ no Interagir ═════════ */
  const css = document.createElement('style'); css.id = 'r367a-css';
  css.textContent = '#ab363-cab,#ab363-rod{z-index:2147483300!important}'
    + 'body.interagirTela-ativo #sh361-btn{z-index:2147483300!important}'
    + '.interagirTela.i367-semcab .camera-topbar{display:none!important}.interagirTela.i367-semrod .v3d-hotbar{display:none!important}'
    + '.cotasObj{position:relative}.inc367{position:absolute;right:2px;bottom:34px;pointer-events:none}'
    + '.titulo-script-balao{z-index:2147483647!important}';
  (document.head || document.documentElement).appendChild(css);
  const interagindo = () => document.body.classList.contains('interagirTela-ativo') && !!document.querySelector('.interagirTela');
  function abasInteragir() {
    const on = interagindo();
    { const t = document.getElementById('sh361-btn'); if (t && !t.hasAttribute('data-sem-topo')) t.setAttribute('data-sem-topo', ''); }
    ['ab363-cab', 'ab363-rod'].forEach((id) => {
      const b = document.getElementById(id); if (!b) return;
      if (!b.hasAttribute('data-sem-topo')) b.setAttribute('data-sem-topo', '');   /* fora da subida de janelas (js/ajustes-351.js): elas não sobem por cima dos botões */
      b.classList.toggle('ab367-top', on);
      if (on) { const t = document.querySelector('.interagirTela'), cab = id === 'ab363-cab', oculto = t && t.classList.contains(cab ? 'i367-semcab' : 'i367-semrod');
        const tx = cab ? (oculto ? '▾' : '▴') : (oculto ? '▴' : '▾'), ti = (oculto ? 'Mostrar ' : 'Ocultar ') + (cab ? 'a barra de cima do 3D' : 'a barra de baixo do 3D');
        if (b.textContent !== tx) b.textContent = tx; if (b.title !== ti) b.title = ti; }
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#ab363-cab, #ab363-rod'); if (!b || !interagindo()) return;
    e.stopPropagation(); e.preventDefault();
    const t = document.querySelector('.interagirTela'); t.classList.toggle(b.id === 'ab363-cab' ? 'i367-semcab' : 'i367-semrod'); abasInteragir();
  }, true);

  /* ═════════ C) titles por cima de tudo ═════════ */
  function balaoParaCima() {
    const T = window.TituloScript, b = T && T._bal; if (!b || b.style.display === 'none') return;
    try { if (b.showPopover && b.matches(':popover-open')) { b.hidePopover(); b.showPopover(); } else if (b.parentNode && b !== document.body.lastElementChild) document.body.appendChild(b); } catch (e) { /* ignora */ }
  }
  const reerguer = () => { setTimeout(balaoParaCima, 0); };
  try {
    const sp = HTMLElement.prototype.showPopover; if (sp && !sp._r367) { const f = function () { const r = sp.apply(this, arguments); if (!(this.classList && this.classList.contains('titulo-script-balao'))) reerguer(); return r; }; f._r367 = true; HTMLElement.prototype.showPopover = f; }
    const sm = window.HTMLDialogElement && HTMLDialogElement.prototype.showModal; if (sm && !sm._r367) { const f = function () { const r = sm.apply(this, arguments); reerguer(); return r; }; f._r367 = true; HTMLDialogElement.prototype.showModal = f; }
    document.addEventListener('fullscreenchange', reerguer);
  } catch (e) { /* ignora */ }
  /* janelas do app com z-index alto criadas com o balão aberto (sem popover): o balão fica sem popover → vai para o fim do body */
  new MutationObserver((l) => { const T = window.TituloScript, b = T && T._bal; if (!b || b.style.display === 'none' || b.showPopover) return; if (l.some((x) => [...x.addedNodes].some((n) => n !== b && n.nodeType === 1))) balaoParaCima(); }).observe(document.documentElement, { childList: true });

  /* ═════════ D) ímãs da parede acompanham a seleção ═════════ */
  function imas() {
    const M = window.MapView; if (!M || !M._map || !M._updateToolCtx) return; const el = document.getElementById('map-toolctx'); if (!el || !el.isConnected) return;
    const temParede = !!M._selectedWallId || [...(M._toolSelection || [])].some((k) => String(k).indexOf('wall:') === 0);
    const quer = !M._navMode && (M._ptool === 'parede' || temParede), tem = !!el.querySelector('.atr288');
    if (quer !== tem) { try { M._updateToolCtx(); } catch (e) { /* ignora */ } }
  }

  /* ═════════ E) Giro de inclinação no 3D ═════════ */
  function instalarEngine() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._inc367) return !!(E && E.prototype && E.prototype._inc367); E.prototype._inc367 = true;
    const ap0 = E.prototype._applyObjectExtraTransform;
    E.prototype._applyObjectExtraTransform = function (obj, baseY, childrenBefore) {
      const r = ap0.apply(this, arguments);
      try { if (window.Faces375) Faces375.aplicarObjeto(this, obj, childrenBefore, baseY); } catch (e) { console.warn('[375 faces]', e); }   /* [375ª] giro das faces: antes da inclinação da peça */
      try { aplicarInclinacao(this, obj, childrenBefore, baseY); } catch (e) { console.warn('[367 inclinação]', e); }
      return r;
    };
    const sig0 = E.prototype._liveSig;
    if (sig0) E.prototype._liveSig = function (o) { const s = sig0.apply(this, arguments); const i = +((o && o.inclinacao367) || 0), r = +((o && o.rolagem368) || 0); return (i ? s + '|inc' + i : s) + (r ? '|rol' + r : '') + (o && o.faces375 ? '|fc' + JSON.stringify(o.faces375) : ''); };   /* [368ª] + giro lateral; [375ª] + faces */
    return true;
  }
  function aplicarInclinacao(eng, obj, childrenBefore, baseY) {
    const graus = +((obj && obj.inclinacao367) || 0), rol = +((obj && obj.rolagem368) || 0); if ((!graus && !rol) || !eng._group) return;   /* [368ª] rolagem368 = giro lateral (graus, em torno da frente), vindo da seção Transformação */
    const THREE = eng.THREE || window.THREE; if (!THREE) return;
    const nos = eng._group.children.slice(childrenBefore); if (!nos.length) return;
    const box = new THREE.Box3(); nos.forEach((n) => { n.updateMatrixWorld(true); box.expandByObject(n); });
    if (box.isEmpty()) return;
    const piv = box.getCenter(new THREE.Vector3());
    if (window.Chao375 && Number.isFinite(+baseY)) Chao375.anotarPivo(obj, piv.x, piv.y - (+obj.elevacao || 0), piv.z, baseY - (+obj.elevacao || 0));   /* [375ª] o chão usa o mesmo pivô da malha */
    const rotY = -(obj.angulo || 0);   /* = objAnguloToRotY */
    /* frente = +Z local; girar −θ em torno do X local leva a frente para cima (+θ) — "+90° aponta para cima".
       [368ª] q = Ry · Rx(−θ) · Rz(giro lateral) · Ry⁻¹ (sem giro lateral é o mesmo giro em torno do eixo lateral de antes) — ver js/transformacao-368.js */
    const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const q = qY.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-graus * Math.PI / 180, 0, rol * Math.PI / 180, 'XYZ'))).multiply(qY.clone().invert());
    nos.forEach((n) => { const off = n.position.clone().sub(piv).applyQuaternion(q); n.position.copy(piv).add(off); n.quaternion.premultiply(q); n.updateMatrixWorld(true); });
  }

  /* rótulo "Rotação (°)" → "Giro em Y (°)" nos demais painéis */
  function renomear(raiz) {
    (raiz.querySelectorAll ? raiz.querySelectorAll('label.map-panel-field > span:first-child') : []).forEach((sp) => {
      const tn = sp.firstChild; if (!tn || tn.nodeType !== 3 || !/^\s*Rotação \(°/.test(tn.nodeValue)) return;
      tn.nodeValue = tn.nodeValue.replace(/Rotação \(°/, 'Giro em Y (°');
      const lab = sp.parentElement; if (lab && /Rotação em torno do eixo Y/.test(lab.title || '')) lab.title = 'Direção: para onde a frente aponta, girando em torno do eixo vertical (Y). ' + lab.title.replace(/^Rotação em torno do eixo Y \(o eixo vertical\)\.\s*/, '');
    });
  }
  new MutationObserver((l) => { for (const x of l) for (const n of x.addedNodes) { if (n.nodeType === 1 && (n.classList.contains('map-panel-field') || (n.querySelector && n.querySelector('label.map-panel-field')))) renomear(n.classList.contains('map-panel-field') ? n.parentElement || n : n); } }).observe(document.documentElement, { childList: true, subtree: true });

  /* ═════════ F) mostrador da inclinação no desenho do painel ═════════ */
  function mostrador(graus) {
    const g = Math.max(-90, Math.min(90, +graus || 0)), r = g * Math.PI / 180, L = 15, x = Math.cos(r) * L, y = -Math.sin(r) * L;
    const cor = g ? '#a78bfa' : '#64748b';
    return '<svg class="inc367" width="44" height="40" viewBox="-6 -20 40 40" aria-label="Inclinação ' + Math.round(g) + '°"><title>Giro de inclinação: ' + Math.round(g) + '° (vista de lado; tracejado = horizontal)</title>'
      + '<path d="M0 0H22" stroke="#64748b" stroke-width="1" stroke-dasharray="2 2"/>'
      + (g ? '<path d="M14 0A14 14 0 0 ' + (g > 0 ? 0 : 1) + ' ' + (Math.cos(r) * 14).toFixed(2) + ' ' + (-Math.sin(r) * 14).toFixed(2) + '" fill="none" stroke="' + cor + '" stroke-width="1" opacity=".7"/>' : '')
      + '<path d="M0 0L' + x.toFixed(2) + ' ' + y.toFixed(2) + '" stroke="' + cor + '" stroke-width="2"/><circle r="2" fill="' + cor + '"/>'
      + '<path d="M' + x.toFixed(2) + ' ' + y.toFixed(2) + 'l' + (-Math.cos(r - 0.5) * 5).toFixed(2) + ' ' + (Math.sin(r - 0.5) * 5).toFixed(2) + 'M' + x.toFixed(2) + ' ' + y.toFixed(2) + 'l' + (-Math.cos(r + 0.5) * 5).toFixed(2) + ' ' + (Math.sin(r + 0.5) * 5).toFixed(2) + '" stroke="' + cor + '" stroke-width="2" fill="none"/>'
      + '<text x="24" y="' + (g > 30 ? 12 : -6) + '" font-size="8" fill="' + cor + '" font-family="system-ui,sans-serif">' + Math.round(g) + '°</text></svg>';
  }
  function instalarCotas() {
    const C = window.Cotas2D; if (!C || C._inc367) return !!(C && C._inc367); C._inc367 = true;
    const html0 = C.html, wire0 = C.wire;
    C.html = function (obj) { const h = html0.apply(this, arguments); if (!h) return h; return h.replace('<div class="cotasObj-desenho">', '<div class="cotasObj-desenho" style="position:relative">').replace(/(<\/div><label class="map-panel-field")/, '<span class="inc367-w">' + mostrador(obj && obj.inclinacao367) + '</span>$1'); };
    C.wire = function (panel, obj) {
      const r = wire0.apply(this, arguments);
      const box = panel && panel.querySelector('#obj-cotasObj'); if (!box) return r;
      const at = () => { const i = panel.querySelector('#obj-inclinacao367'), w = box.querySelector('.inc367-w'); if (!w) return; const v = i ? parseFloat(i.value) || 0 : +(obj.inclinacao367 || 0); const h = mostrador(v); if (w._h !== h) { w._h = h; w.innerHTML = h; } };
      if (panel._inc367) panel.removeEventListener('input', panel._inc367);
      panel._inc367 = (e) => { if (e.target && e.target.id === 'obj-inclinacao367') at(); }; panel.addEventListener('input', panel._inc367);
      at(); return r;
    };
    return true;
  }

  /* ═════════ G) largura e profundidade no 3D ═════════ */
  let cot3d = null;   /* { grupo, sig } */
  function selecionados3D() {
    const ids = new Set(); const M = window.MapView;
    if (M && M._selectedObjectId) ids.add(M._selectedObjectId);
    try { if (M && M._toolSelection) M._toolSelection.forEach((k) => { if (String(k).indexOf('object:') === 0) ids.add(String(k).slice(7)); }); } catch (e) { /* ignora */ }
    try { const S = window.Edicao3DSelecao329 && Edicao3DSelecao329.SEL; if (S && S.itens) S.itens.forEach((v) => { if (v && v.kind === 'object') ids.add(v.id); }); } catch (e) { /* ignora */ }
    return ids;
  }
  function rotuloSprite(THREE, txt, cor) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d'), f = 44; ctx.font = 'bold ' + f + 'px system-ui,sans-serif';
    const w = Math.ceil(ctx.measureText(txt).width) + 24; c.width = w; c.height = f + 20;
    ctx.font = 'bold ' + f + 'px system-ui,sans-serif'; ctx.fillStyle = 'rgba(10,13,17,.78)'; ctx.fillRect(0, 0, w, c.height); ctx.fillStyle = cor; ctx.textBaseline = 'middle'; ctx.fillText(txt, 12, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 999; const h = 0.16; s.scale.set(h * w / c.height, h, 1); s.userData.semPick367 = true; return s;
  }
  function seta3D(THREE, a, b, cor) {
    const g = new THREE.Group(), m = new THREE.LineBasicMaterial({ color: cor, depthTest: false, transparent: true }), d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return g;
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), m); ln.renderOrder = 998; g.add(ln);
    const u = d.clone().normalize(), lado = new THREE.Vector3(-u.z, 0, u.x).multiplyScalar(Math.min(0.06, L * 0.12)), k = Math.min(0.1, L * 0.2);
    [[a, 1], [b, -1]].forEach(([p, s]) => { const base = p.clone().add(u.clone().multiplyScalar(k * s)); const pts = [base.clone().add(lado), p, base.clone().sub(lado)]; const l2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m); l2.renderOrder = 998; g.add(l2); });
    return g;
  }
  function cotas3D() {
    const V = window.View3D, E = V && V._engine, THREE = window.THREE;
    const ligado = !!(window.Cotas2D && Cotas2D.ligado && Cotas2D.ligado());
    const limpar = () => { if (!cot3d) return; try { cot3d.grupo.parent && cot3d.grupo.parent.remove(cot3d.grupo); cot3d.grupo.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } }); } catch (e) { /* ignora */ } cot3d = null; };
    if (!ligado || !E || !E.scene || !THREE || !E.mapData) { limpar(); return; }
    const ids = selecionados3D(); const objs = (E.mapData.objects || []).filter((o) => ids.has(o.id) && o.largura != null);
    const aP = E.mapData.alturaPiso || 2.8;
    const sig = objs.map((o) => [o.id, o.x, o.y, o.largura, o.profundidade, o.angulo, o.piso, o.elevacao].join(',')).join(';');
    if (cot3d && cot3d.sig === sig && cot3d.grupo.parent === E.scene) return;
    limpar(); if (!objs.length) return;
    const grupo = new THREE.Group(); grupo.name = 'cotas367'; grupo.userData.semPick367 = true;
    const COR_L = '#38bdf8', COR_P = '#fb923c', fmt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
    objs.forEach((o) => {
      const W = +o.largura || 0.5, D = +(o.profundidade ?? o.largura) || 0.5, y = (o.piso || 0) * aP + (o.elevacao || 0) + 0.03, ry = -(o.angulo || 0);
      const off = Math.max(0.12, Math.min(W, D) * 0.12);
      const P = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(o.x, y, o.y));
      grupo.add(seta3D(THREE, P(-W / 2, -D / 2 - off), P(W / 2, -D / 2 - off), COR_L));
      grupo.add(seta3D(THREE, P(W / 2 + off, -D / 2), P(W / 2 + off, D / 2), COR_P));
      const sl = rotuloSprite(THREE, 'largura ' + fmt(W) + ' m', COR_L); sl.position.copy(P(0, -D / 2 - off * 2.2)).add(new THREE.Vector3(0, 0.1, 0)); grupo.add(sl);
      const sp = rotuloSprite(THREE, 'profundidade ' + fmt(D) + ' m', COR_P); sp.position.copy(P(W / 2 + off * 2.2, 0)).add(new THREE.Vector3(0, 0.1, 0)); grupo.add(sp);
    });
    grupo.traverse((n) => { n.raycast = () => {}; });
    E.scene.add(grupo); cot3d = { grupo, sig };
  }

  /* ═════════ laço leve ═════════ */
  function passo() {
    instalarSplash(); instalarEngine(); instalarCotas();
    decorarSplash(); decorarConfig(); abasInteragir(); imas();
    try { cotas3D(); } catch (e) { /* ignora */ }
  }
  instalarSplash();
  document.addEventListener('DOMContentLoaded', passo);
  setInterval(passo, 400);
  window.R367a = { lerAb, gravarAb, MODOS_AB, aplicarInclinacao, mostrador, cotas3D };
})();
