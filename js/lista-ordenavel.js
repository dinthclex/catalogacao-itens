/* js/lista-ordenavel.js — [346ª rodada] LISTA ORDENÁVEL (arrastar e soltar + incluir/remover) usada pelo HUD de performance, pela faixa de
 * informações do Ver em 3D e pela lista de prioridades da otimização adaptativa (window.ListaOrdenavel346).
 *
 * Pedido (verbatim, item da otimização adaptativa): "Deve ser possível escolher a prioridade das otimizações adaptativas (arrastando e
 * soltando), incluir e remover itens da lista".
 *
 * O que faz: ListaOrdenavel346.montar(host, { itens:[{id,nome,desc}], ordem:[ids], ativos:[ids] | null, aoMudar({ordem,ativos}) })
 *   • ⠿ arrasta a linha (mouse, caneta ou dedo — Pointer Events, sem o drag-and-drop do HTML, que não funciona no toque);
 *   • ↑ ↓ movem uma posição (teclado e telas pequenas); a caixa de marcar inclui/remove o item.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function css() {
    if (document.getElementById('lo346-css')) return; const st = document.createElement('style'); st.id = 'lo346-css';
    st.textContent = '.lo346{list-style:none;margin:4px 0;padding:0;display:flex;flex-direction:column;gap:3px}'
      + '.lo346 li{display:flex;align-items:center;gap:6px;padding:4px 6px;border:1px solid var(--border,#2a303a);border-radius:7px;background:rgba(127,127,127,.07);font-size:12.5px;line-height:1.25}'
      + '.lo346 li.arrastando{opacity:.85;outline:2px dashed #4da3ff;background:rgba(77,163,255,.12)}'
      + '.lo346 li.fora{opacity:.55}'
      + '.lo346 .lo-mao{cursor:grab;touch-action:none;user-select:none;font-size:15px;padding:0 3px;opacity:.75}'
      + '.lo346 .lo-n{flex:0 0 auto;min-width:1.4em;text-align:right;opacity:.6;font-variant-numeric:tabular-nums}'
      + '.lo346 .lo-t{flex:1 1 auto;min-width:0}.lo346 .lo-t small{display:block;opacity:.65;font-size:11px}'
      + '.lo346 .lo-b,.lo346 .lo-g{border:0;background:transparent;color:inherit;cursor:pointer;padding:0 3px;font-size:12px;opacity:.7}.lo346 .lo-b:hover,.lo346 .lo-g:hover{opacity:1}.lo346 li{flex-wrap:wrap}.lo346 .lo-sub{flex:1 0 100%;margin:4px 0 0 2.4em}';
    (document.head || document.documentElement).appendChild(st);
  }
  function montar(host, o) {
    css();
    const porId = {}; o.itens.forEach((i) => { porId[i.id] = i; });
    let ordem = (o.ordem || []).filter((id) => porId[id]); o.itens.forEach((i) => { if (ordem.indexOf(i.id) < 0) ordem.push(i.id); });
    const ativos = o.ativos ? new Set(o.ativos) : null;
    const ul = document.createElement('ul'); ul.className = 'lo346'; ul.setAttribute('role', 'list');
    const avisar = () => { try { o.aoMudar && o.aoMudar({ ordem: ordem.slice(), ativos: ativos ? ordem.filter((id) => ativos.has(id)) : null }); } catch (e) { /* ignora */ } };
    function desenhar() {
      ul.innerHTML = ordem.map((id, k) => { const i = porId[id], on = !ativos || ativos.has(id);
        return '<li data-id="' + esc(id) + '"' + (on ? '' : ' class="fora"') + '><span class="lo-mao" title="Arraste para mudar a prioridade">⠿</span><span class="lo-n">' + (k + 1) + '.</span>'
          + (ativos ? '<input type="checkbox"' + (on ? ' checked' : '') + ' title="Incluir / remover da lista">' : '')
          + '<span class="lo-t">' + esc(i.nome) + (i.desc ? '<small>' + esc(i.desc) + '</small>' : '') + '</span>'
          + (o.botaoAntes ? o.botaoAntes(id) : '')   /* [374ª B] botão extra à esquerda do ↑ (ex.: ☰ degraus do campo adaptativo) */
          + '<button type="button" class="lo-b" data-m="-1" title="Subir">↑</button><button type="button" class="lo-b" data-m="1" title="Descer">↓</button></li>'; }).join('');
      try { o.aoDesenhar && o.aoDesenhar(ul); } catch (e) { /* ignora */ }   /* [374ª B] quem usa pode pôr sub-opções dentro das linhas */
    }
    ul.addEventListener('click', (e) => {
      const b = e.target.closest('.lo-b'); if (!b) return; const id = b.closest('li').dataset.id, k = ordem.indexOf(id), j = k + (+b.dataset.m);
      if (j < 0 || j >= ordem.length) return; ordem.splice(k, 1); ordem.splice(j, 0, id); desenhar(); avisar();
    });
    ul.addEventListener('change', (e) => { if (e.target.type !== 'checkbox' || !ativos) return; const id = e.target.closest('li').dataset.id; if (e.target.checked) ativos.add(id); else ativos.delete(id); e.target.closest('li').classList.toggle('fora', !e.target.checked); avisar(); });
    let arr = null;
    ul.addEventListener('pointerdown', (e) => {
      const m = e.target.closest('.lo-mao'); if (!m) return; e.preventDefault(); e.stopPropagation();
      const li = m.closest('li'); arr = { li, id: li.dataset.id, pid: e.pointerId }; li.classList.add('arrastando'); try { m.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    });
    ul.addEventListener('pointermove', (e) => {
      if (!arr || e.pointerId !== arr.pid) return;
      const outros = [...ul.children].filter((x) => x !== arr.li);
      let antes = null; for (const x of outros) { const r = x.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { antes = x; break; } }
      if (antes) { if (arr.li.nextSibling !== antes) ul.insertBefore(arr.li, antes); } else if (ul.lastChild !== arr.li) ul.appendChild(arr.li);
    });
    const soltar = (e) => {
      if (!arr || (e && e.pointerId !== arr.pid)) return; arr.li.classList.remove('arrastando');
      const nova = [...ul.children].map((x) => x.dataset.id); arr = null;
      if (nova.join('|') !== ordem.join('|')) { ordem = nova; desenhar(); avisar(); }
    };
    ul.addEventListener('pointerup', soltar); ul.addEventListener('pointercancel', soltar);
    ['mousedown', 'keydown'].forEach((t) => ul.addEventListener(t, (e) => e.stopPropagation()));
    desenhar(); host.appendChild(ul);
    return { el: ul, ordem: () => ordem.slice(), ativos: () => (ativos ? ordem.filter((id) => ativos.has(id)) : null) };
  }
  /* janelinha flutuante simples (para o HUD e a faixa — funciona também fora do Ver em 3D) */
  function janela(titulo, larg, opc) {   /* [347ª] opc.centro: abre no meio da tela */
    document.querySelectorAll('.jan346').forEach((x) => { if (x.dataset.t === titulo) x.remove(); });
    const el = document.createElement('div'); el.className = 'jan346'; el.dataset.t = titulo;
    el.style.cssText = 'position:fixed;z-index:2147483647;top:70px;right:16px;width:' + (larg || 330) + 'px;max-width:calc(100vw - 24px);max-height:calc(100vh - 90px);overflow:auto;background:var(--surface,#151a22);color:var(--text,#e6e9ef);border:1px solid var(--border,#2a303a);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px;font-size:13px';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;cursor:move" class="jan346-cab"><b style="flex:1">' + esc(titulo) + '</b><button type="button" class="icon-btn sm" title="Fechar" style="border:0;background:transparent;color:inherit;cursor:pointer;font-size:15px">✕</button></div><div class="jan346-corpo"></div>';
    el.querySelector('.jan346-cab button').addEventListener('click', () => el.remove());
    const cab = el.querySelector('.jan346-cab'); let d = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    cab.addEventListener('pointermove', (e) => { if (!d) return; el.style.left = Math.max(0, e.clientX - d.x) + 'px'; el.style.top = Math.max(0, e.clientY - d.y) + 'px'; el.style.right = 'auto'; });
    cab.addEventListener('pointerup', () => { d = null; });
    ['mousedown', 'keydown', 'wheel', 'pointerdown'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    document.body.appendChild(el);
    const corpo = el.querySelector('.jan346-corpo');
    if (opc && opc.centro) { const centrar = () => { const r = el.getBoundingClientRect(); el.style.right = 'auto'; el.style.left = Math.max(8, Math.round((innerWidth - r.width) / 2)) + 'px'; el.style.top = Math.max(8, Math.round((innerHeight - r.height) / 2)) + 'px'; }; centrar(); requestAnimationFrame(centrar); }
    return { el, corpo, fechar: () => el.remove(), centrar: () => { if (opc && opc.centro) { const r = el.getBoundingClientRect(); el.style.left = Math.max(8, Math.round((innerWidth - r.width) / 2)) + 'px'; el.style.top = Math.max(8, Math.round((innerHeight - r.height) / 2)) + 'px'; } } };
  }
  window.ListaOrdenavel346 = { montar, janela, esc };
})();
