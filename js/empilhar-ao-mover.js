/* =====================================================================================================================
 * js/empilhar-ao-mover.js — [324ª rodada, 02/11/2026] EMPILHAR AO MOVER: LIGAR/DESLIGAR E POR TIPO (window.EmpilharAoMover)
 *
 * Pedido verbatim: "Ao mover objetos no 2D, o objeto ganha altura por ter ficado sobre outro no 3D. Deve ter uma opção global para que isso
 * não aconteça. Quando não estiver desativado, deve ser possível aplicar a todos os objetos ou a uma lista de tipos de objetos (mostrar
 * como o catálogo vertical do lado direito do 3D 'Objetos')."
 *
 * Quem dá a altura é Mapping.recalcularElevacao (43ª rodada: a pegada do objeto sobre a de outro → elevação = topo do de baixo), chamado a
 * cada movimento no 2D e no 3D. Esta opção (Configurações 2D › 📦 Empilhar ao mover) decide se ele age:
 *   • 'todos' (padrão, como antes) — qualquer objeto movido sobe para cima do que estiver embaixo;
 *   • 'tipos' — só os tipos marcados na lista (ícone + nome, no mesmo formato do catálogo "Objetos" da lateral do 3D, com busca);
 *   • 'nenhum' — mover nunca muda a altura (o objeto fica na elevação em que estava).
 * Colocar um objeto novo continua empilhando (isto vale só para MOVER). Gravado nas configurações do app (MapConfig: empilharAoMover324,
 * empilharTipos324). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CFG = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const modo = () => { const m = CFG().empilharAoMover324; return m === 'nenhum' || m === 'tipos' ? m : 'todos'; };
  const tipos = () => { const t = CFG().empilharTipos324; return Array.isArray(t) ? t : []; };
  /** este objeto pode ganhar altura ao ser movido? */
  function permite(obj) { const m = modo(); if (m === 'nenhum') return false; if (m === 'tipos') return !!(obj && tipos().includes(obj.tipo)); return true; }

  function catalogo() {
    let l = []; try { l = (window.Icons && Icons.mapObjectCatalog) ? Icons.mapObjectCatalog() : []; } catch (e) { l = []; }
    try { if (window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS.piso && !l.some((e) => e.key === 'piso')) l = l.concat([{ key: 'piso', label: 'Piso', svg: Icons.MAP_OBJECT_EXTRAS.piso.svg }]); } catch (e) { /* ignora */ }
    return l;
  }

  function htmlConfig(cfg) {
    const m = cfg.empilharAoMover324 === 'nenhum' || cfg.empilharAoMover324 === 'tipos' ? cfg.empilharAoMover324 : 'todos', sel = new Set(Array.isArray(cfg.empilharTipos324) ? cfg.empilharTipos324 : []);
    const lista = catalogo().map((e) => `<label class="emp324-row ${sel.has(e.key) ? 'on' : ''}" title="${esc(e.label || e.key)} — marcado: ganha altura ao ser movido sobre outro objeto"><input type="checkbox" value="${esc(e.key)}" ${sel.has(e.key) ? 'checked' : ''}><span class="emp324-ic">${e.svg || '📦'}</span><span class="emp324-nome">${esc(e.label || e.key)}</span></label>`).join('');
    return `
      <div class="mapconfig-section" id="mc-sec-empilhar324">
        <h4 title="Ao mover um objeto (no 2D ou no 3D) para cima de outro, ele sobe para o topo do de baixo. Aqui dá para desligar isso ou limitar a alguns tipos.">📦 Empilhar ao mover</h4>
        <label class="radio-opt" title="Como antes: qualquer objeto movido sobre outro sobe para o topo dele."><input type="radio" name="mc-emp324" value="todos" ${m === 'todos' ? 'checked' : ''}><span><span class="t">Todos os objetos (padrão)</span><br><span class="d">Mover sobre outro objeto faz subir para o topo dele; sair de cima faz voltar ao chão.</span></span></label>
        <label class="radio-opt" title="Só os tipos marcados na lista abaixo sobem ao serem movidos sobre outro objeto."><input type="radio" name="mc-emp324" value="tipos" ${m === 'tipos' ? 'checked' : ''}><span><span class="t">Só os tipos marcados</span><br><span class="d">Ex.: só "Notebook" e "Planta" sobem em mesas; o resto fica na altura em que está.</span></span></label>
        <div class="emp324-tipos" data-dep324="tipos" style="margin:6px 0 0 22px;padding-left:10px;border-left:2px solid var(--border,#334155)">
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><input type="search" class="emp324-busca" placeholder="🔍 Buscar tipo…" title="Filtrar a lista pelo nome" style="flex:1;min-width:0"><button type="button" class="btn btn-sm" data-emp324="todos" title="Marcar todos os tipos">Todos</button><button type="button" class="btn btn-sm" data-emp324="nenhum" title="Desmarcar todos os tipos">Nenhum</button></div>
          <div class="emp324-lista" title="Mesmo catálogo da lista 'Objetos' da lateral direita do 3D">${lista || '<div class="d">Catálogo indisponível.</div>'}</div>
          <span class="d emp324-qt" style="display:block;font-size:12px;color:var(--text-dim);margin-top:4px">${sel.size} tipo(s) marcado(s)</span>
        </div>
        <label class="radio-opt" title="Mover nunca muda a altura do objeto (colocar um objeto novo continua empilhando)."><input type="radio" name="mc-emp324" value="nenhum" ${m === 'nenhum' ? 'checked' : ''}><span><span class="t">Desativado — mover não muda a altura</span><br><span class="d">O objeto fica na elevação em que estava, esteja onde estiver.</span></span></label>
      </div>`;
  }
  function css() {
    if (document.getElementById('emp324-css')) return; const s = document.createElement('style'); s.id = 'emp324-css';
    s.textContent = '.emp324-lista{max-height:260px;overflow:auto;border:1px solid var(--border,#334155);border-radius:8px;background:rgba(15,23,42,.35)}'
      + '.emp324-row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-bottom:1px solid rgba(148,163,184,.12);cursor:pointer;font-size:13px}'
      + '.emp324-row:hover{background:rgba(59,130,246,.12)}.emp324-row.on{background:rgba(37,99,235,.22)}'
      + '.emp324-ic{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;flex:none}.emp324-ic svg{width:20px;height:20px}'
      + '.emp324-nome{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.mc-dep-off{opacity:.45}';
    document.head.appendChild(s);
  }
  function wireConfig(modal, set) {
    const sec = modal.querySelector('#mc-sec-empilhar324'); if (!sec) return; css();
    const caixa = sec.querySelector('.emp324-tipos');
    const dep = () => { const m = (sec.querySelector('input[name="mc-emp324"]:checked') || {}).value; const on = m === 'tipos'; caixa.classList.toggle('mc-dep-off', !on); caixa.querySelectorAll('input,button').forEach((i) => { i.disabled = !on; }); };
    const gravar = () => { const l = [...sec.querySelectorAll('.emp324-lista input:checked')].map((i) => i.value); set({ empilharTipos324: l }); sec.querySelector('.emp324-qt').textContent = l.length + ' tipo(s) marcado(s)'; sec.querySelectorAll('.emp324-row').forEach((r) => r.classList.toggle('on', r.querySelector('input').checked)); };
    sec.querySelectorAll('input[name="mc-emp324"]').forEach((r) => r.addEventListener('change', (e) => { if (e.target.checked) { set({ empilharAoMover324: e.target.value }); dep(); } }));
    sec.querySelector('.emp324-lista').addEventListener('change', gravar);
    sec.querySelectorAll('[data-emp324]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.emp324 === 'todos'; sec.querySelectorAll('.emp324-lista .emp324-row').forEach((r) => { if (r.style.display !== 'none') r.querySelector('input').checked = v; }); gravar(); }));
    const busca = sec.querySelector('.emp324-busca'), norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    busca.addEventListener('input', () => { const q = norm(busca.value.trim()); sec.querySelectorAll('.emp324-row').forEach((r) => { r.style.display = !q || norm(r.textContent).includes(q) ? '' : 'none'; }); });
    dep();
  }

  function instalar() {
    const M = window.Mapping; if (!M || !M.recalcularElevacao) return false; if (M._emp324) return true; M._emp324 = true;
    const orig = M.recalcularElevacao;
    M.recalcularElevacao = function (map, obj) { if (!permite(obj)) return false; return orig.apply(this, arguments); };
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 20000); }
  window.EmpilharAoMover = { htmlConfig, wireConfig, permite, modo, tipos };
})();
