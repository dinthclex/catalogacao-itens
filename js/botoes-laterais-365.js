/* js/botoes-laterais-365.js — [365ª rodada, lote 9] VER EM 3D: ESCOLHER OS BOTÕES VERTICAIS DOS MENUS LATERAIS (window.Laterais365)
 *
 * Pedido literal (365ª): "Nas 'configurações 3D', deve ser possível habilitar/desabilitar botões que aparecem nos botões laterias do 'Ver em
 * 3D'. Por exemplo, deve ser possível, no botão lateral direito (+), fazem com que fiquem apenas 3 botões verticais."
 *
 * • Configurações 3D › "🧭 Interface do Ver em 3D" ganha "↔ Botões dos menus laterais": uma caixa por botão vertical do menu lateral
 *   DIREITO (＋ → Ferramentas, Objetos, Tijolos, Propriedades…) e do ESQUERDO (＋ Criar / Ferramentas → Criar, Texto…). Desmarcado = o
 *   botão some do menu. Fica sempre pelo menos um em cada lado; se o botão aberto for escondido, abre o primeiro que sobrou.
 * • Guardado nas configurações (lateraisOcultos365: { dir: [...], esq: [...] }).
 */
(function () {
  'use strict';
  if (window.Laterais365) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ocultos = () => { const o = cfg().lateraisOcultos365; return { dir: (o && Array.isArray(o.dir)) ? o.dir : [], esq: (o && Array.isArray(o.esq)) ? o.esq : [] }; };
  const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const LADOS = {
    dir: { sel: '.v3d-objcat-tab', chave: (b) => b.dataset.tab || norm(b.textContent), rot: '➡️ Menu lateral DIREITO (botão ＋ do lado direito)' },
    esq: { sel: '.m3d-sidebar-tab', chave: (b) => norm(b.textContent), rot: '⬅️ Menu lateral ESQUERDO (＋ Criar / Ferramentas)' },
  };
  const conhecidos = { dir: [], esq: [] };   /* o que já apareceu (para a lista funcionar com o 3D fechado) */
  const ROT_PAD = { dir: [['ferramentas', 'Ferramentas'], ['objetos', 'Objetos'], ['tijolos', 'Tijolos'], ['propriedades', 'Propriedades']], esq: [['Criar', 'Criar'], ['Texto', 'Texto']] };
  function lembrar(lado, k, r) { if (!conhecidos[lado].some((x) => x[0] === k)) conhecidos[lado].push([k, r]); }
  function aplicar() {
    const O = ocultos();
    Object.keys(LADOS).forEach((lado) => {
      const L = LADOS[lado], bs = [...document.querySelectorAll(L.sel)]; if (!bs.length) return;
      const ocl = O[lado]; let vis = 0;
      bs.forEach((b) => { const k = L.chave(b); lembrar(lado, k, norm(b.textContent)); const esc = ocl.includes(k); if (!esc) vis++; });
      bs.forEach((b) => { const k = L.chave(b), esc = ocl.includes(k) && vis > 0; const quer = esc ? 'none' : ''; if (b.style.display !== quer) b.style.display = quer; b.dataset.lat365 = esc ? 'oculto' : ''; });
      const ativo = bs.find((b) => b.classList.contains('active')); if (ativo && ativo.style.display === 'none') { const p = bs.find((b) => b.style.display !== 'none'); if (p) p.click(); }
    });
  }
  function htmlSecao() {
    const O = ocultos();
    return '<div id="mc-lat365" style="margin-top:4px"><div class="t" style="font-weight:700">↔ Botões dos menus laterais</div><span class="d" style="display:block;margin:2px 0 4px">Desmarque os botões verticais que não quer ver nos menus laterais do Ver em 3D (fica sempre pelo menos um em cada lado).</span>'
      + Object.keys(LADOS).map((lado) => { const lista = conhecidos[lado].length ? conhecidos[lado] : ROT_PAD[lado]; return '<div style="margin:4px 0"><div style="font-size:12.5px;opacity:.85">' + LADOS[lado].rot + '</div><div style="display:flex;flex-wrap:wrap;gap:4px 14px">' + lista.map(([k, r]) => '<label style="display:flex;gap:4px;align-items:center;font-size:12.5px"><input type="checkbox" data-lat365="' + lado + '" value="' + String(k).replace(/"/g, '&quot;') + '"' + (O[lado].includes(k) ? '' : ' checked') + '> ' + String(r).replace(/</g, '&lt;') + '</label>').join('') + '</div></div>'; }).join('')
      + '<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="btn secondary sm" data-lat365x="tres" title="Deixa só Ferramentas, Objetos e Propriedades no menu da direita">Só 3 à direita</button><button type="button" class="btn secondary sm" data-lat365x="todos">Mostrar todos</button></div></div>';
  }
  function secao() {
    const sh = [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected && !s.classList.contains('mapconfig-sheet--2d')).pop(); if (!sh) return;
    const ui = sh.querySelector('#mc-ui363 > div'); if (!ui) return;
    const velho = ui.querySelector('#mc-lat365'), quer = htmlSecao();
    if (velho && velho.dataset.h === String(quer.length) + JSON.stringify(ocultos())) return;
    const d = document.createElement('div'); d.innerHTML = quer; const novo = d.firstChild; novo.dataset.h = String(quer.length) + JSON.stringify(ocultos());
    if (velho) velho.replaceWith(novo); else ui.appendChild(novo);
  }
  async function gravar(O) { try { await MapConfig.set({ lateraisOcultos365: O }); } catch (e) { /* ignora */ } aplicar(); secao(); }
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.lat365) return; e.stopPropagation();
    const lado = t.dataset.lat365, O = ocultos(), L = O[lado].filter((k) => k !== t.value); if (!t.checked) L.push(t.value);
    const total = (conhecidos[lado].length ? conhecidos[lado] : ROT_PAD[lado]).length; if (L.length >= total) { t.checked = true; if (window.Utils && Utils.toast) Utils.toast('Fica pelo menos um botão em cada menu lateral.', { type: 'warn' }); return; }
    O[lado] = L; gravar(O);
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lat365x]'); if (!b) return; e.stopPropagation(); const O = ocultos();
    if (b.dataset.lat365x === 'todos') { O.dir = []; O.esq = []; }
    else { const lista = conhecidos.dir.length ? conhecidos.dir : ROT_PAD.dir; O.dir = lista.map((x) => x[0]).filter((k) => !['ferramentas', 'objetos', 'propriedades'].includes(k)); }
    gravar(O);
  }, true);
  setInterval(() => { try { aplicar(); secao(); } catch (e) { /* ignora */ } }, 700);
  window.Laterais365 = { aplicar, ocultos, conhecidos };
})();
