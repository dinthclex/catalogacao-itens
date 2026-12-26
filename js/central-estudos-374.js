/* ============================================================================================================================================
 * js/central-estudos-374.js — [374ª rodada, lote D] 🔬 CENTRAL DOS MODOS ESTUDO (window.CentralEstudos374)
 *
 * Pedido (verbatim): "Muitos objetos tem o modo estudo. Deve ter algum lugar (ou lagares) do app em que seja possível acessar todos os modos
 * estudo que há disponíveis no app."
 *
 * O que faz: uma janela com TODOS os modos estudo registrados (window.ObjDocsEstudos — cada objeto registra os seus), agrupados por objeto,
 * com busca (nome do objeto ou do estudo), contagem e um clique para abrir. Também as explicações do próprio app (🎞️ Como a renderização
 * funciona, 📘 Como a otimização funciona). Acesso: ❓ Ajuda › "🔬 Modos estudo", menu ⇕ (Telas do app) e Ver em 3D › ➕ › Ferramentas.
 * A lista é montada na hora de abrir (os estudos que módulos carregados depois registrarem também aparecem).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.CentralEstudos374) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function nomeTipo(t) {
    try { const D = window.ObjDet, def = D && D.REG && D.REG[t]; if (def && def.rotulo) return def.rotulo; } catch (e) { /* ignora */ }
    try { const L = window.Icons && ((Icons.LIBRARY && Icons.LIBRARY[t]) || (Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t])); if (L && L.label) return L.label; } catch (e) { /* ignora */ }
    return String(t).replace(/[-_]/g, ' ').replace(/\d{3}[a-z]?$/, '').trim();
  }
  function lista() {
    const D = window.ObjDocsEstudos || {}, grupos = [];
    Object.keys(D).forEach((t) => { const L = Array.isArray(D[t]) ? D[t] : []; const its = L.map((it, i) => ({ i, rotulo: (it && (it.rotulo || it.titulo)) || 'Estudo', titulo: (it && it.titulo) || '', abrir: it && it.abrir })).filter((x) => typeof x.abrir === 'function'); if (its.length) grupos.push({ t, nome: nomeTipo(t), its }); });
    grupos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return grupos;
  }
  let J = null;
  function abrir() {
    if (J && J.isConnected) { J.remove(); J = null; return; }
    const G = lista(), n = G.reduce((s, g) => s + g.its.length, 0);
    J = document.createElement('div'); J.className = 'ce374'; J.setAttribute('data-janela374', 'temporaria'); J.setAttribute('role', 'dialog');
    J.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(820px,96vw);height:min(640px,88vh);z-index:2147482700;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;box-shadow:0 16px 40px rgba(0,0,0,.6);font:13px system-ui,sans-serif';
    J.innerHTML = '<style>.ce374 .g{border:1px solid #1e293b;border-radius:10px;padding:8px 10px;background:rgba(255,255,255,.025)}.ce374 .g h4{margin:0 0 6px;font-size:13px;display:flex;gap:6px;align-items:center}.ce374 .g h4 small{opacity:.6;font-weight:400}'
      + '.ce374 .its{display:flex;flex-wrap:wrap;gap:5px}.ce374 .its button{padding:4px 9px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:inherit;font:12px system-ui;cursor:pointer;transition:background .12s,border-color .12s}.ce374 .its button:hover{background:#334155;border-color:#60a5fa}.ce374 .its button:active{transform:scale(.97)}</style>'
      + '<div data-cab style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">🔬 Modos estudo do app <span style="opacity:.6;font-weight:400">(' + n + ' estudos em ' + G.length + ' objetos)</span></b><button type="button" class="btn sm secondary" data-x title="Fechar (Esc)">✕</button></div>'
      + '<div style="padding:8px 12px;border-bottom:1px solid #1e293b;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input data-q placeholder="Buscar pelo objeto ou pelo estudo (ex.: rádio, Ackermann, papel)…" style="flex:1;min-width:200px;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 8px">'
      + '<span data-n style="opacity:.7"></span></div>'
      + '<div data-l style="flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px;content-visibility:auto"></div>';
    document.body.appendChild(J);
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((t) => J.addEventListener(t, (e) => { if (t !== 'keydown' || e.key !== 'Escape') e.stopPropagation(); }));
    const L = J.querySelector('[data-l]');
    const extras = [];
    if (window.ComoRenderiza374) extras.push(['🎞️ Como a renderização funciona', () => ComoRenderiza374.abrir()]);
    if (window.DocOtimizacao && DocOtimizacao.abrir) extras.push(['📘 Como a otimização funciona', () => DocOtimizacao.abrir()]);
    extras.push(['📖 Como o 3D ficou fluido sem placa de vídeo (página com demonstrações)', () => window.open('assets/docs/rodadas-372-a-378/index.html', '_blank', 'noopener')]);   /* [378ª] a página das rodadas 372 a 378 */
    function pintar() {
      const q = sem(J.querySelector('[data-q]').value.trim()); let vis = 0, nE = 0; const h = [];
      if (extras.length && (!q || extras.some(([r]) => sem(r).indexOf(q) >= 0))) { h.push('<div class="g"><h4>🧭 O próprio app</h4><div class="its">' + extras.map(([r], k) => (!q || sem(r).indexOf(q) >= 0) ? '<button type="button" data-ex="' + k + '">' + esc(r) + '</button>' : '').join('') + '</div></div>'); }
      G.forEach((g, gi) => { const okG = !q || sem(g.nome).indexOf(q) >= 0 || sem(g.t).indexOf(q) >= 0; const its = g.its.filter((it) => okG || sem(it.rotulo + ' ' + it.titulo).indexOf(q) >= 0); if (!its.length) return; vis++; nE += its.length;
        h.push('<div class="g"><h4>' + esc(g.nome) + ' <small>' + esc(g.t) + '</small></h4><div class="its">' + its.map((it) => '<button type="button" data-g="' + gi + '" data-i="' + it.i + '" title="' + esc(it.titulo || it.rotulo) + '">' + esc(it.rotulo) + '</button>').join('') + '</div></div>'); });
      L.innerHTML = h.join('') || '<div style="opacity:.6;padding:20px;text-align:center">Nenhum modo estudo com esse nome.</div>';
      J.querySelector('[data-n]').textContent = q ? nE + ' estudo(s) em ' + vis + ' objeto(s)' : '';
    }
    pintar();
    J.querySelector('[data-q]').addEventListener('input', pintar);
    J.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) { J.remove(); J = null; return; }
      const ex = e.target.closest('[data-ex]'); if (ex) { const f = extras[+ex.dataset.ex]; J.remove(); J = null; try { f[1](); } catch (er) { /* ignora */ } return; }
      const b = e.target.closest('[data-g]'); if (!b) return; const g = G[+b.dataset.g], it = g && g.its.find((x) => x.i === +b.dataset.i); if (!it) return;
      J.remove(); J = null;
      try { it.abrir({ obj: { tipo: g.t }, tipo: g.t }); } catch (er) { try { Utils.toast('Não deu para abrir este estudo: ' + er.message, { type: 'warn' }); } catch (e2) { /* ignora */ } }
    });
    { const cab = J.querySelector('[data-cab]'); let o = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(); o = { x: e.clientX - r.left, y: e.clientY - r.top }; J.style.transform = 'none'; J.style.left = r.left + 'px'; J.style.top = r.top + 'px'; try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
      cab.addEventListener('pointermove', (e) => { if (!o) return; J.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - o.x)) + 'px'; J.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - o.y)) + 'px'; }); cab.addEventListener('pointerup', () => { o = null; }); }
    setTimeout(() => { try { J.querySelector('[data-q]').focus(); } catch (e) { /* ignora */ } }, 50);
  }
  /* acessos: ❓ Ajuda, menu ⇕ e Ferramentas do 3D */
  (function ajuda(n) {
    const M = window.MenuAjuda; if (!M || !M.toggle) { if (n < 200) setTimeout(() => ajuda(n + 1), 300); return; }
    if (M.toggle._ce374) return; const t0 = M.toggle;
    M.toggle = function () { const r = t0.apply(this, arguments); try { const pop = this._el, ref = pop && pop.querySelector('#help-exportar-app'); if (ref && !pop.querySelector('#help-estudos374')) { const b = document.createElement('button'); b.type = 'button'; b.className = ref.className; b.id = 'help-estudos374'; b.title = 'Todos os modos estudo do app, por objeto, com busca'; b.innerHTML = '<span class="t">🔬 Modos estudo</span>'; b.onclick = () => { this.close(); abrir(); }; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ } return r; };
    M.toggle._ce374 = true;
  })(0);
  setInterval(() => {
    const m = document.getElementById('sh361-menu'); if (m && !m.querySelector('[data-ce374]')) { const x = document.createElement('button'); x.type = 'button'; x.dataset.ce374 = '1'; x.textContent = '🔬 Modos estudo'; x.addEventListener('click', (e) => { e.stopPropagation(); m.remove(); abrir(); }); const hr = m.querySelector('hr'); if (hr) hr.insertAdjacentElement('afterend', x); else m.appendChild(x); }
    const g = document.querySelector('.v3d-ferr-grid'); if (g && g.children.length && !g.querySelector('[data-ce374]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'v3d-ferr-btn'; b.dataset.ce374 = '1'; b.innerHTML = '🔬 Modos estudo'; b.title = 'Todos os modos estudo do app, por objeto, com busca'; b.addEventListener('click', (e) => { e.stopPropagation(); try { document.exitPointerLock && document.exitPointerLock(); } catch (er) { /* ignora */ } abrir(); }); g.appendChild(b); }
  }, 1000);
  window.CentralEstudos374 = { abrir, lista };
})();
