/* js/campos-cor-359.js — [359ª, lote A] CAMPOS DE COR: "↺ De fábrica", "⧉ Copiar" e "📋 Colar" EM TODOS (window.CamposCor359)
 *
 * Pedido (verbatim): "Sobre os campos 'cor' nas propriedades dos objetos, todos devem ter o botão 'De fábrica', 'copiar' (copia a cor) e
 * 'colar' (cola uma cor copiada)."
 * O que faz: ao lado de cada campo de cor das janelas de propriedades (2D e Ver em 3D — parede, porta, janela, objetos, texto…) entram três
 * botõezinhos:
 *   • ↺ De fábrica — se o campo já tem um botão próprio de voltar ao padrão ("Padrão", "↺ De fábrica"), é ele que roda; senão, o app procura no
 *     elemento a propriedade que guarda aquela cor e a devolve ao valor de fábrica (o de um objeto novo do mesmo tipo e modelo; sem valor de
 *     fábrica, a cor própria é apagada e vale a do modelo/material). A janela é reaberta com o valor novo. Ctrl+Z desfaz.
 *   • ⧉ Copiar — guarda a cor (também na área de transferência do sistema, como #rrggbb).
 *   • 📋 Colar — põe a cor guardada no campo (ou um #rrggbb copiado de outro programa) e aplica como se tivesse sido escolhida ali.
 * A cor copiada vale para qualquer campo de cor do app (fica guardada neste navegador).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CHAVE = 'cor359.copiada';
  const toast = (m, o) => { try { Utils.toast(m, o || { duration: 2200 }); } catch (e) { /* ignora */ } };
  const hex6 = (v) => { if (typeof v === 'string') { const s = v.trim(); if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase(); if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase(); return null; }
    if (Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every((n) => typeof n === 'number' && n >= 0 && n <= 255)) { const k = v.slice(0, 3).some((n) => n > 1) || v.slice(0, 3).every((n) => n === 0) ? 1 : 255; return '#' + v.slice(0, 3).map((n) => Math.round(n * k).toString(16).padStart(2, '0')).join(''); }
    if (typeof v === 'number' && v >= 0 && v <= 0xffffff && Number.isInteger(v)) return '#' + v.toString(16).padStart(6, '0'); return null; };
  const lerCopiada = () => { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } };
  function painelDe(inp) { return inp.closest('[data-entity-id]') || inp.closest('.map-panel, .map2d-props-panel'); }
  function elegivel(inp) {
    /* [372ª] as checagens baratas primeiro: getClientRects força o layout — com as Configurações 3D abertas (centenas de campos de cor),
       eram 243 ms a cada abertura só nisto */
    if (!inp || inp.type !== 'color' || inp._cor359 || !inp.isConnected) return false;
    if (inp.closest('.mapconfig-sheet, .docapp-root, .cor359, #settings-view, .settings-view')) return false;
    if (!painelDe(inp)) return false;
    return !!inp.getClientRects().length;
  }
  /* o elemento editado na janela (procura no mapa do 2D e no do 3D) */
  function entidade(pn) {
    const id = pn && pn.dataset && pn.dataset.entityId; if (!id) return null;
    for (const V of [window.MapView, window.View3D]) { const m = V && V._map; if (!m) continue;
      for (const k of Object.keys(m)) { const a = m[k]; if (!Array.isArray(a) || !a.length || typeof a[0] !== 'object') continue; const e = a.find((x) => x && String(x.id) === id); if (e) return { V, m, arr: k, e }; } }
    return null;
  }
  function padraoDe(ent) {
    if (ent.arr !== 'objects' || !window.Mapping || !Mapping.addObject) return {};
    try { const tmp = { objects: [], walls: [], portas: [], janelas: [], textos: [], layers: ent.m.layers || [] }; const ex = {}; if (ent.e.modelo) ex.modelo = ent.e.modelo; const o = Mapping.addObject(tmp, 0, 0, ent.e.tipo, ex); return (o && typeof o === 'object' ? o : tmp.objects[0]) || {}; } catch (e) { return {}; }
  }
  /* caminhos de propriedades cuja cor = a do campo */
  function caminhosCom(obj, alvo, pref, out, prof) {
    if (!obj || typeof obj !== 'object' || prof > 4) return out;
    for (const k of Object.keys(obj)) { if (k.charAt(0) === '_' || k === 'id' || k === 'historico' || k === 'script') continue; const v = obj[k], p = pref.concat(k);
      if (hex6(v) === alvo && (typeof v === 'string' || Array.isArray(v))) out.push(p);
      else if (v && typeof v === 'object' && !Array.isArray(v)) caminhosCom(v, alvo, p, out, prof + 1); }
    return out;
  }
  const pegar = (o, p) => p.reduce((a, k) => (a == null ? undefined : a[k]), o);
  const por = (o, p, v) => { const pai = pegar(o, p.slice(0, -1)); if (!pai || typeof pai !== 'object') return; const k = p[p.length - 1]; if (v === undefined) delete pai[k]; else pai[k] = JSON.parse(JSON.stringify(v)); };
  function reabrir(ent, pn) {
    const V = ent.V, e = ent.e;
    try { V._saveMap && V._saveMap('Cor de fábrica'); } catch (er) { /* ignora */ } V._redrawDirty = true;
    try { const W = window.View3D, E = W && W._engine; if (E && E.rebuildObjectIncremental && W._container && W._container.isConnected) { const oe = ((E.mapData && E.mapData.objects) || []).find((q) => q.id === e.id); if (oe) E.rebuildObjectIncremental(oe); } } catch (er) { /* ignora */ }
    try { const f = { objects: '_openObjectPanel', walls: '_openWallPanel', portas: '_openDoorPanel', janelas: '_openWindowPanel', textos: '_openTextPanel' }[ent.arr]; if (f && typeof V[f] === 'function' && pn && pn.isConnected) V[f](e); } catch (er) { /* ignora */ }
  }
  function deFabrica(inp) {
    const campo = inp.closest('label, .map-panel-field') || inp.parentElement;
    const proprio = campo && [...campo.querySelectorAll('button')].find((b) => !b.closest('.cor359') && /Padrão|De fábrica|Fábrica|↺/.test(b.textContent || ''));
    if (proprio) { if (proprio.disabled) { toast('Esta cor já está como de fábrica.'); return; } proprio.click(); toast('↺ Cor de fábrica.'); return; }
    const pn = painelDe(inp), ent = entidade(pn); if (!ent) { toast('Não achei o elemento desta janela.'); return; }
    const alvo = hex6(inp.value), ps = caminhosCom(ent.e, alvo, [], [], 0); if (!ps.length) { toast('Esta cor já está como de fábrica (ou vem do modelo).'); return; }
    const pad = padraoDe(ent), antes = ps.map((p) => [p, JSON.parse(JSON.stringify(pegar(ent.e, p)))]), depois = ps.map((p) => [p, pegar(pad, p)]);
    if (depois.every(([p, v], i) => hex6(v) === hex6(antes[i][1]))) { toast('Esta cor já está como de fábrica.'); return; }
    const aplicar = (lst) => { lst.forEach(([p, v]) => por(ent.e, p, v)); reabrir(ent, pn); };
    try { if (window.History && History.push) History.push({ label: 'Cor de fábrica', undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (er) { /* ignora */ }
    aplicar(depois); toast('↺ Cor de fábrica.');
  }
  function copiar(inp) { const h = hex6(inp.value) || inp.value; try { localStorage.setItem(CHAVE, h); } catch (e) { /* ignora */ } try { navigator.clipboard && navigator.clipboard.writeText(h).catch(() => {}); } catch (e) { /* ignora */ } toast('⧉ Cor copiada: ' + h); atualizarTitulos(); }
  async function colar(inp) {
    let h = lerCopiada(); if (!h) { try { const t = navigator.clipboard && await navigator.clipboard.readText(); h = hex6(String(t || '').trim()); } catch (e) { h = null; } }
    if (!h) { toast('Nenhuma cor copiada ainda — use ⧉ num campo de cor.'); return; }
    if (inp.disabled) { toast('Este campo de cor está desativado.'); return; }
    inp.value = h; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); toast('📋 Cor colada: ' + h);
  }
  function atualizarTitulos() { const h = lerCopiada(); document.querySelectorAll('.cor359 [data-c="colar"]').forEach((b) => { b.title = h ? 'Colar a cor copiada (' + h + ')' : 'Colar: nenhuma cor copiada ainda'; const s = b.querySelector('i'); if (s) s.style.background = h || 'transparent'; }); }
  function enfeitar(inp) {
    inp._cor359 = true; const h = lerCopiada();
    const g = document.createElement('span'); g.className = 'cor359';
    g.innerHTML = '<button type="button" data-c="fab" title="De fábrica: volta esta cor ao valor do modelo">↺</button><button type="button" data-c="copiar" title="Copiar esta cor">⧉</button><button type="button" data-c="colar" title="' + (h ? 'Colar a cor copiada (' + h + ')' : 'Colar: nenhuma cor copiada ainda') + '">📋<i style="background:' + (h || 'transparent') + '"></i></button>';
    ['pointerdown', 'mousedown', 'click', 'keydown'].forEach((t) => g.addEventListener(t, (e) => e.stopPropagation()));
    g.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; e.preventDefault(); const k = b.dataset.c; if (k === 'fab') deFabrica(inp); else if (k === 'copiar') copiar(inp); else colar(inp); });
    inp.after(g);
    const sinc = () => { g.classList.toggle('off', !!inp.disabled); }; sinc(); new MutationObserver(sinc).observe(inp, { attributes: true, attributeFilter: ['disabled'] });
  }
  function rodar() { document.querySelectorAll('input[type="color"]').forEach((i) => { if (elegivel(i)) enfeitar(i); }); }
  const css = document.createElement('style'); css.id = 'campos-cor-359';
  css.textContent = '.cor359{display:inline-flex;gap:2px;margin-left:4px;vertical-align:middle;flex:0 0 auto}.cor359 button{min-width:22px;height:22px;padding:0 4px;border:1px solid var(--border,#3a3f4a);border-radius:6px;background:var(--surface-2,rgba(255,255,255,.06));color:inherit;font-size:12px;line-height:1;cursor:pointer;position:relative}'
    + '.cor359 button:hover{border-color:var(--accent,#4f8cff)}.cor359 i{position:absolute;right:1px;bottom:1px;width:6px;height:6px;border-radius:2px}.cor359.off{opacity:.4;pointer-events:none}';
  (document.head || document.documentElement).appendChild(css);
  setInterval(rodar, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.CamposCor359 = { deFabrica, copiar, colar, hex6, caminhosCom, entidade, rodar };
})();
