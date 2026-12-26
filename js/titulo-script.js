/* js/titulo-script.js
 * [216ª] NOVO — "Todos os titles do app, agora, devem ser personalizados.
 * Uma linha adicional, logo abaixo do que já tem, deve ser colocada para
 * mostrar como acessar aquela propriedade por meio de um script." +
 * "Nas configurações 2D, deve haver uma opção [...] para ligar/desligar
 * [...] Por padrão, vem habilitada." (pedidos verbatim)
 *
 * Um único ouvinte delegado (sem tocar nas centenas de `title="..."` que
 * já existem): ao passar o mouse num elemento com `title`, o atributo é
 * guardado e tirado enquanto o cursor está em cima (o balão nativo do
 * navegador não aparece) e um balão próprio mostra o MESMO texto + uma
 * linha "📜" com o comando de script equivalente. Ao sair, o `title`
 * volta ao elemento (quem lê `el.title` no código continua funcionando).
 *
 * De onde vem a linha de script (nesta ordem):
 *  1. `data-script="..."` no elemento/controle (explícito);
 *  2. campo de um painel de propriedades (ancestral com `data-entity-id`)
 *     cujo id corresponda a uma propriedade da entidade →
 *     `Cena.objeto('Nome').prop` (js/cena-api.js);
 *  3. qualquer outro controle → `UI.valor('#id', v)` / `UI.marcar(...)` /
 *     `UI.clicar('seletor')` (também em js/cena-api.js).
 * Toggle: `TituloScript.ativo` (config 2D `titleLinhaScript`).
 *
 * [253ª] A linha agora usa a API de scripts do app (window.app, estilo bpy — js/core/AppRuntimeAPI.js), o MESMO caminho que se digita
 * no Console de scripts: campo de objeto → `app.data.objects["Nome"].largura = 1.2`; botão → `app.ui.buttons["v3d-scripts"].click()`;
 * campo/seletor → `app.ui.buttons["id"].value = 3`; caixa de marcar → `app.ui.buttons["id"].checked = true`; sem id →
 * `app.ui.buttons["seletor CSS único"]`. (`Cena`/`UI` de js/cena-api.js continuam funcionando por baixo.)
 */
(function () {
  'use strict';
  const PREFIXOS = ['obj', 'porta', 'janela', 'wall', 'md', 'txt', 'pin', 'ab', 'door', 'window', 'texto', 'parede', 'medida'];
  const TROCA = { esp: 'espessura', mat: 'material', z: 'y', rot: 'rotacao', vis: 'visibility', visivel: 'visibility' };

  const T = {
    ativo: true,
    atrasoMs: 450,
    _bal: null, _alvo: null, _timer: 0,

    /** comando de script de um elemento (texto) ou null */
    scriptPara(t) {
      if (!t || t.nodeType !== 1) return null;
      const c = controleDe(t);
      const ds = (t.dataset && t.dataset.script) || (c && c.dataset && c.dataset.script);
      if (ds) return ds;
      if (c && c.id) {
        const viaEnt = viaEntidade(c);
        if (viaEnt) return viaEnt;
        return viaUI(c, '#' + cssEsc(c.id));
      }
      const sel = seletor(c || t);
      return sel ? viaUI(c || t, sel) : null;
    },

    _mostrar(el, texto) {
      const b = this._bal || (this._bal = criarBalao());
      const sc = this.ativo ? this.scriptPara(el) : null;
      b.innerHTML = '';
      const p = document.createElement('div'); p.className = 'titulo-script-texto'; p.textContent = texto; b.appendChild(p);
      if (sc) { const l = document.createElement('div'); l.className = 'titulo-script-linha'; l.textContent = '📜 ' + sc; b.appendChild(l); }
      b.style.display = 'block'; b.style.left = '0px'; b.style.top = '0px';
      /* [338ª] "Sobre os titles do app, sempre deve aparecer acima de tudo, alguns titles estão aparecendo atrás de janelas." — o balão tinha
       *  z-index 100000 e várias janelas do app ficam acima disso (editor de prédios, documentação, tela de espera, apresentação…). Agora ele vai
       *  para a CAMADA DO TOPO do navegador (popover), que fica acima de qualquer z-index e até de <dialog> modal; sem popover, z-index máximo e
       *  último filho do <body>. */
      try { if (b.showPopover) { if (!b.hasAttribute('popover')) b.setAttribute('popover', 'manual'); if (b.matches(':popover-open')) b.hidePopover(); b.showPopover(); } else if (b.parentNode && b !== document.body.lastElementChild) document.body.appendChild(b); } catch (e) { /* ignora */ }
      const r = el.getBoundingClientRect(), bw = b.offsetWidth, bh = b.offsetHeight, W = window.innerWidth, H = window.innerHeight;
      let x = Math.min(Math.max(6, r.left + r.width / 2 - bw / 2), W - bw - 6);
      let y = r.bottom + 8; if (y + bh > H - 6) y = Math.max(6, r.top - bh - 8);
      b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px';
    },
    esconder() {
      clearTimeout(this._timer);
      if (this._bal) { this._bal.style.display = 'none'; try { if (this._bal.hidePopover && this._bal.matches(':popover-open')) this._bal.hidePopover(); } catch (e) { /* ignora */ } }
      if (this._obs) { this._obs.disconnect(); this._obs = null; }
      const a = this._alvo; this._alvo = null;
      if (a && a.hasAttribute('data-titulo-orig') && !a.hasAttribute('title')) a.setAttribute('title', a.getAttribute('data-titulo-orig'));
      if (a) a.removeAttribute('data-titulo-orig');
      /* [245ª] devolve os títulos dos ancestrais e os <title> de SVG tirados durante o hover */
      const extra = this._extras || []; this._extras = [];
      extra.forEach((x) => { try { if (x.tipo === 'attr') { if (!x.el.hasAttribute('title')) x.el.setAttribute('title', x.v); } else if (x.pai.isConnected && !x.no.parentNode) x.pai.insertBefore(x.no, x.pai.firstChild); } catch (e) { /* elemento já saiu */ } });
    },
  };

  function criarBalao() {
    const b = document.createElement('div');
    b.className = 'titulo-script-balao'; b.setAttribute('role', 'tooltip');
    b.style.display = 'none';
    document.body.appendChild(b);
    return b;
  }
  const cssEsc = (s) => (window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&'));
  const chave = (s) => JSON.stringify(String(s));   /* [253ª] app.data.objects["Nome"] / app.ui.buttons["id"] — aspas duplas, como no bpy */

  function controleDe(t) {
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(t.tagName)) return t;
    const lb = t.tagName === 'LABEL' ? t : t.closest && t.closest('label');
    if (lb) return lb.control || lb.querySelector('input,select,textarea') || t;
    return t;
  }
  function propDoId(id) {
    const m = /^([a-z]+)-(.+)$/.exec(id); if (!m || PREFIXOS.indexOf(m[1]) < 0) return null;
    const resto = m[2];
    if (TROCA[resto]) return TROCA[resto];
    return resto.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());
  }
  function viaEntidade(c) {
    const painel = c.closest && c.closest('[data-entity-id]');
    if (!painel || !window.Cena) return null;
    const ent = Cena.objeto(painel.dataset.entityId); if (!ent) return null;
    const prop = propDoId(c.id); if (!prop) return null;
    const ref = ent.ref;
    if (prop !== 'camada' && !(prop in ref)) return null;
    const base = 'app.data.objects[' + chave(ref.nome || ref.id) + ']';
    if (c.tagName === 'BUTTON' || c.tagName === 'A') return null;
    const v = prop === 'camada' ? ent.camada : ref[prop];
    const lit = typeof v === 'number' ? String(+v.toFixed(3)) : typeof v === 'boolean' ? String(v) : (typeof v === 'string' ? JSON.stringify(v) : null);
    const ident = /^[A-Za-z_$][\w$]*$/.test(prop);
    if (!ident) return base + '.setProperty(' + JSON.stringify(prop) + (lit != null ? ', ' + lit : '') + ')';
    return base + '.' + (prop === 'nome' ? 'name' : prop) + (lit != null ? ' = ' + lit : '');
  }
  function viaUI(c, sel) {
    /* [253ª] caminho de app.ui.buttons: o id puro quando há id (app.ui.buttons["v3d-scripts"]), senão o seletor único */
    const k = 'app.ui.buttons[' + chave(sel[0] === '#' && /^#[A-Za-z][\w-]*$/.test(sel) ? sel.slice(1) : sel) + ']';
    if (c.tagName === 'INPUT' && (c.type === 'checkbox' || c.type === 'radio')) return k + '.checked = ' + (c.type === 'radio' ? 'true' : String(!c.checked));
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName)) {
      const v = c.value; const lit = (c.type === 'number' || c.type === 'range') && v !== '' && Number.isFinite(+v) ? String(+v) : JSON.stringify(v);
      return k + '.value = ' + lit;
    }
    return k + '.click()';
  }
  /* seletor curto e ÚNICO pra elementos sem id */
  function seletor(el) {
    if (!el || el === document.body) return null;
    const unico = (s) => { try { return document.querySelectorAll(s).length === 1 ? s : null; } catch (_) { return null; } };
    const attrs = ['data-action', 'data-acao', 'data-tool', 'data-ptool', 'data-tab', 'data-mode', 'data-modo', 'data-id', 'data-tipo', 'name', 'aria-label'];
    for (const a of attrs) { const v = el.getAttribute(a); if (v) { const s = unico(el.tagName.toLowerCase() + '[' + a + '=' + JSON.stringify(v) + ']'); if (s) return s; } }
    const cls = Array.from(el.classList || []).filter((c) => !/hover|active|ativo|sel|open|show/.test(c)).slice(0, 3);
    if (cls.length) { const s = unico(el.tagName.toLowerCase() + '.' + cls.map(cssEsc).join('.')); if (s) return s; }
    /* caminho a partir do ancestral com id mais próximo */
    const partes = []; let e = el;
    while (e && e !== document.body && partes.length < 6) {
      if (e.id) { partes.unshift('#' + cssEsc(e.id)); break; }
      const pai = e.parentElement; if (!pai) break;
      const irmaos = Array.from(pai.children).filter((x) => x.tagName === e.tagName);
      partes.unshift(e.tagName.toLowerCase() + (irmaos.length > 1 ? ':nth-of-type(' + (irmaos.indexOf(e) + 1) + ')' : ''));
      e = pai;
    }
    return unico(partes.join(' > '));
  }

  /* ---- ouvintes delegados ---- */
  /* [245ª] "os titles padrão do navegador devem ser incorporados aos titles do app. Para que não fiquem dois titles para a mesma
   * coisa." Antes, só o `title` do elemento sob o cursor era tirado: o navegador então mostrava o balão NATIVO do ancestral mais
   * próximo que também tinha `title` (ex.: botão dentro de uma barra com title), ou o <title> de um ícone SVG — dois balões ao mesmo
   * tempo. Agora, enquanto o cursor está em cima: (1) todos os ancestrais com `title` também ficam sem ele (o texto deles entra no
   * balão do app só quando o próprio alvo não tem texto); (2) o <title> de SVG (ícones) sai do DOM e o texto dele vira o balão do app;
   * (3) se algum código regrava `el.title` durante o hover (painéis que atualizam ao vivo), o novo texto vai para o balão do app em
   * vez de reabrir o nativo. Ao sair, tudo volta como estava. */
  function textoSvgTitle(svg) { const t = svg && Array.from(svg.children || []).find((c) => c.tagName && c.tagName.toLowerCase() === 'title'); return t ? t : null; }
  /* [366ª] "Ao se clicar na janela 'Ferramentas' e arrastar, um title fica aparecendo. O title deve aparecer só quando posicionar o cursor do
     mouse, não no mover." — com um botão do mouse apertado (arrastando janela, desenhando, selecionando) nenhum balão nasce. */
  let prem366 = false;
  window.addEventListener('pointerdown', () => { prem366 = true; }, true);
  ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, () => { prem366 = false; }, true));
  document.addEventListener('mouseover', (ev) => {
    if (prem366 || (ev.buttons & 7)) return;
    const alvo0 = ev.target && ev.target.closest ? ev.target : null; if (!alvo0) return;
    let t = alvo0.closest('[title]');
    if (t && t instanceof SVGElement && !(t instanceof SVGSVGElement) && t.closest('svg') && !t.getAttribute('title')) t = null;
    /* <title> de SVG mais próximo (ícone desenhado em SVG dentro de um botão etc.) */
    let svgT = null; { let e = alvo0; while (e && e !== document.body) { if (e instanceof SVGElement) { const tt = textoSvgTitle(e); if (tt && tt.textContent.trim()) { svgT = { el: e, no: tt }; break; } } if (t && e === t) break; e = e.parentElement || e.parentNode; } }
    const dono = svgT && (!t || t.contains(svgT.el)) ? svgT.el : t;
    if (!dono || dono === T._alvo) return;
    const texto = dono === t ? t.getAttribute('title') : svgT.no.textContent.trim();
    if (!texto) return;
    T.esconder();
    T._alvo = dono; T._extras = [];
    if (dono === t) { t.setAttribute('data-titulo-orig', texto); t.removeAttribute('title'); }   /* sem balão nativo enquanto o cursor está em cima */
    else { T._extras.push({ tipo: 'svg', pai: svgT.no.parentNode, no: svgT.no }); svgT.no.remove(); if (t && t !== dono && t.getAttribute('title')) { /* nada */ } }
    /* ancestrais com title e <title> de SVG ancestrais: também calados */
    let e = (dono.parentElement || dono.parentNode);
    while (e && e.nodeType === 1 && e !== document.documentElement) {
      const v = e.getAttribute && e.getAttribute('title'); if (v) { T._extras.push({ tipo: 'attr', el: e, v }); e.removeAttribute('title'); }
      if (e instanceof SVGElement) { const tt = textoSvgTitle(e); if (tt) { T._extras.push({ tipo: 'svg', pai: e, no: tt }); tt.remove(); } }
      e = e.parentElement || e.parentNode;
    }
    let txtAtual = texto;
    try {
      T._obs = new MutationObserver(() => {
        if (T._alvo !== dono) return;
        const nv = dono.getAttribute('title'); if (nv == null) return;
        dono.removeAttribute('title'); if (!nv) return;
        dono.setAttribute('data-titulo-orig', nv); txtAtual = nv;
        if (T._bal && T._bal.style.display === 'block') T._mostrar(dono, nv);
      });
      T._obs.observe(dono, { attributes: true, attributeFilter: ['title'] });
    } catch (er) { /* sem MutationObserver */ }
    T._timer = setTimeout(() => { if (T._alvo === dono && dono.isConnected && !prem366) T._mostrar(dono, txtAtual); }, T.atrasoMs);
  }, true);
  document.addEventListener('mouseout', (ev) => {
    const a = T._alvo; if (!a) return;
    if (ev.relatedTarget && a.contains(ev.relatedTarget)) return;
    T.esconder();
  }, true);
  ['pointerdown', 'wheel', 'keydown', 'blur'].forEach((n) => window.addEventListener(n, () => T.esconder(), true));
  /* elemento removido com o balão aberto (painel fechado etc.) */
  setInterval(() => { if (T._alvo && !T._alvo.isConnected) T.esconder(); }, 500);

  /* estilo (inline pra não depender de style.css em cache antigo) */
  const st = document.createElement('style');
  st.textContent = '.titulo-script-balao[popover]{inset:auto;margin:0;overflow:visible}.titulo-script-balao{position:fixed;z-index:2147483647;max-width:380px;padding:6px 9px;border-radius:7px;background:var(--bg-elev,#171b21);color:var(--text,#e7ebf0);border:1px solid var(--border,#2a303a);box-shadow:var(--shadow,0 6px 24px rgba(0,0,0,.35));font:12px/1.35 var(--font,system-ui,sans-serif);pointer-events:none;white-space:pre-line;word-break:break-word}'
    + '.titulo-script-linha{margin-top:4px;padding-top:4px;border-top:1px dashed var(--border,#2a303a);font:11px/1.3 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--accent,#4f8cff);white-space:normal}';
  (document.head || document.documentElement).appendChild(st);

  window.TituloScript = T;
})();
