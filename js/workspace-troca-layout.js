/* =====================================================================================================================
 * js/workspace-troca-layout.js — [324ª rodada, 02/11/2026] ALTERNAR CLÁSSICO ⇄ WORKSPACE: QUAIS TELAS FICAM ONDE (window.WorkspaceTroca)
 *
 * Pedidos (verbatim):
 *  • "Ao alternar do 'Clássico' para o 'Workspace', as telas que aparecem na esquerda e na direita são diferentes conforme o modo de
 *    operação (Conferência: Tabela e Ver em 3D; Mapeamento: Mapa e Ver em 3D). Faça com que seja configurável para os dois modos."
 *  • "Também deve ter uma opção para que a tela que estava ativa no momento da alternância fique na esquerda ou na direita."
 *  • "Ao voltar para o 'Clássico', deve ter uma opção para voltar para a janela da esquerda, da direita ou da última tela em foco."
 *  • "Estas configurações devem ficar em 'Configurações do app' > '🗺️ Mapa, 3D e aparelho' > '🧩 Workspace'."
 *
 * Como funciona: ao SAIR do Clássico (ClassicMode.exit), depois de o Workspace ser montado, a divisão "esquerda | direita" do meio (o
 * primeiro split lado a lado com duas telas) recebe as telas escolhidas para o modo de operação atual; se "manter a tela ativa" estiver
 * ligado, a tela que estava aberta no Clássico ocupa o lado escolhido. Ao ENTRAR no Clássico (ClassicMode.enter), a tela aberta é a da
 * esquerda, a da direita ou a da última divisão clicada (foco), conforme a opção. Gravado em DB.setting 'workspaceTroca324'.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CHAVE = 'workspaceTroca324';
  const PADRAO = { telas: { conferencia: { esq: 'tabela', dir: 'ver3d' }, mapeamento: { esq: 'mapa2d', dir: 'ver3d' } }, aplicar: true, manter: 'nao', voltar: 'ultima' };
  let cfg = JSON.parse(JSON.stringify(PADRAO));
  const carregar = async () => { try { const v = typeof DB !== 'undefined' ? await DB.getSetting(CHAVE, null) : null; if (v && typeof v === 'object') cfg = Object.assign(JSON.parse(JSON.stringify(PADRAO)), v, { telas: Object.assign({}, PADRAO.telas, v.telas || {}) }); } catch (e) { /* padrão */ } return cfg; };
  const gravar = async () => { try { if (typeof DB !== 'undefined') await DB.setSetting(CHAVE, cfg); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* tela do Clássico (App.views) ⇄ tipo de folha do Workspace (BSPLayout.EDITOR_TYPES) */
  const VIEW_P_EDITOR = () => (window.BSPLayout && BSPLayout._MAP_BOTOES_TO_EDITOR) || { tabela: 'tabela', flashcards: 'flashcards', capturar: 'capturar', mapa: 'mapa2d', buscar: 'buscar', ver3d: 'ver3d', caixa: 'caixa' };
  const editorDaView = (v) => VIEW_P_EDITOR()[v] || (window.BSPLayout && BSPLayout.EDITOR_TYPES && BSPLayout.EDITOR_TYPES[v] ? v : null);
  const viewDoEditor = (ed) => { const m = VIEW_P_EDITOR(); const k = Object.keys(m).find((x) => m[x] === ed); if (k) return k; if (ed === 'plantabaixa') return 'mapa'; return window.App && App.views && App.views[ed] ? ed : null; };
  const EXCLUIR = new Set(['info', 'botoes', 'telas', 'configuracoes', '']);
  function opcoesTelas() { const E = (window.BSPLayout && BSPLayout.EDITOR_TYPES) || {}; return Object.keys(E).filter((k) => !EXCLUIR.has(k)).map((k) => [k, E[k].label || k]); }
  const modoOp = () => { try { return window.ClassicMode && ClassicMode.isModoMapeamento && ClassicMode.isModoMapeamento() ? 'mapeamento' : 'conferencia'; } catch (e) { return 'mapeamento'; } };

  /** o split "esquerda | direita" do meio: o 1º split 'row' com duas folhas de tela (não info/botões) */
  function parMeio(no) {
    if (!no || no.type !== 'split') return null;
    const [a, b] = no.children || [];
    if (no.dir === 'row' && a && b && a.type === 'leaf' && b.type === 'leaf' && !EXCLUIR.has(a.editorType || '') && !EXCLUIR.has(b.editorType || '')) return no;
    return parMeio(a) || parMeio(b);
  }

  /* última divisão em foco (clique dentro de uma folha do Workspace) */
  let ultimaFolha = null;
  document.addEventListener('pointerdown', (e) => { try { const lf = e.target && e.target.closest && e.target.closest('.bsp-leaf'); const sel = lf && lf.querySelector(':scope > .bsp-leaf-header .bsp-leaf-select, .bsp-leaf-select'); if (sel && sel.value && !EXCLUIR.has(sel.value)) ultimaFolha = sel.value; } catch (er) { /* ignora */ } }, true);

  function instalar() {
    const CM = window.ClassicMode; if (!CM || !CM.exit || !CM.enter) return false; if (CM._ws324) return true; CM._ws324 = true;
    const exit0 = CM.exit, enter0 = CM.enter;
    /* Clássico → Workspace */
    CM.exit = async function () {
      const ativoAntes = this._active && window.App ? App.currentView : null;
      const r = await exit0.apply(this, arguments);
      try {
        await carregar(); const BL = window.BSPLayout, par = BL && BL._tree && parMeio(BL._tree); if (!par) return r;
        const t = (cfg.telas && cfg.telas[modoOp()]) || PADRAO.telas[modoOp()]; let esq = t.esq, dir = t.dir;
        const edAtivo = ativoAntes && editorDaView(ativoAntes);
        if (edAtivo && cfg.manter === 'esquerda') { if (dir === edAtivo) dir = esq; esq = edAtivo; }
        else if (edAtivo && cfg.manter === 'direita') { if (esq === edAtivo) esq = dir; dir = edAtivo; }
        if (cfg.aplicar === false && cfg.manter === 'nao') return r;
        const E = BL.EDITOR_TYPES || {}; let mudou = false;
        if (E[esq] && par.children[0].editorType !== esq) { par.children[0].editorType = esq; mudou = true; }
        if (E[dir] && par.children[1].editorType !== dir) { par.children[1].editorType = dir; mudou = true; }
        if (mudou) { try { BL._unmountAll && BL._unmountAll(BL._tree); } catch (e) { /* ignora */ } await BL._render(); }
      } catch (e) { console.warn('[WorkspaceTroca] exit', e); }
      return r;
    };
    /* Workspace → Clássico */
    CM.enter = async function () {
      let alvo = null;
      try {
        await carregar(); const BL = window.BSPLayout, par = !this._active && BL && BL._tree && parMeio(BL._tree);
        const ed = cfg.voltar === 'esquerda' ? par && par.children[0].editorType : cfg.voltar === 'direita' ? par && par.children[1].editorType : (ultimaFolha || (par && par.children[0].editorType));
        alvo = ed && viewDoEditor(ed);
      } catch (e) { alvo = null; }
      const r = await enter0.apply(this, arguments);
      try { if (alvo && window.App && App.views && App.views[alvo] && App.currentView !== alvo) await App.navigate(alvo); } catch (e) { console.warn('[WorkspaceTroca] enter', e); }
      return r;
    };
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  /* ───────── Configurações do app › 🗺️ Mapa, 3D e aparelho › 🧩 Workspace ───────── */
  function html() {
    const op = opcoesTelas(), sel = (id, v, tit) => `<select id="${id}" title="${esc(tit)}">${op.map(([k, r]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
    const T = cfg.telas || PADRAO.telas, linha = (modo, rot) => `<div style="display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin:4px 0"><span style="min-width:150px;font-weight:600">${rot}</span><label title="Tela da divisão da esquerda">◧ esquerda ${sel('st-ws324-' + modo + '-esq', (T[modo] || PADRAO.telas[modo]).esq, 'Tela que aparece à esquerda ao alternar para o Workspace neste modo de operação')}</label><label title="Tela da divisão da direita">direita ◨ ${sel('st-ws324-' + modo + '-dir', (T[modo] || PADRAO.telas[modo]).dir, 'Tela que aparece à direita ao alternar para o Workspace neste modo de operação')}</label></div>`;
    return `<div class="ws324">
      <h4 class="st-sub" title="Vale ao clicar no 🔀 (Clássico ⇄ Workspace)">🔀 Ao alternar do Clássico para o Workspace</h4>
      <label class="radio-opt" title="Ligado: a divisão esquerda | direita do meio recebe as telas abaixo a cada alternância. Desligado: fica como o layout salvo."><input type="checkbox" id="st-ws324-aplicar" ${cfg.aplicar !== false ? 'checked' : ''}><span><span class="t">Usar as telas abaixo (por modo de operação)</span></span></label>
      <div class="ws324-telas" style="margin-left:22px">${linha('conferencia', '📋 Conferência')}${linha('mapeamento', '🗺️ Mapeamento')}</div>
      <label class="field" style="margin-top:6px" title="A tela que estava aberta no Clássico no momento do 🔀 ocupa o lado escolhido (a outra divisão fica com a tela configurada)."><span class="lbl">A tela que estava ativa no Clássico fica…</span>
        <select id="st-ws324-manter"><option value="nao" ${cfg.manter === 'nao' ? 'selected' : ''}>Não mudar (usar as telas acima)</option><option value="esquerda" ${cfg.manter === 'esquerda' ? 'selected' : ''}>◧ Na esquerda</option><option value="direita" ${cfg.manter === 'direita' ? 'selected' : ''}>Na direita ◨</option></select></label>
      <h4 class="st-sub" style="margin-top:12px" title="Vale ao clicar no 🔀 estando no Workspace">🔀 Ao voltar para o Clássico, abrir…</h4>
      <label class="radio-opt" title="Abre no Clássico a tela que está na divisão da esquerda"><input type="radio" name="st-ws324-voltar" value="esquerda" ${cfg.voltar === 'esquerda' ? 'checked' : ''}><span><span class="t">◧ A tela da esquerda</span></span></label>
      <label class="radio-opt" title="Abre no Clássico a tela que está na divisão da direita"><input type="radio" name="st-ws324-voltar" value="direita" ${cfg.voltar === 'direita' ? 'checked' : ''}><span><span class="t">A tela da direita ◨</span></span></label>
      <label class="radio-opt" title="Abre no Clássico a tela da última divisão em que se clicou"><input type="radio" name="st-ws324-voltar" value="ultima" ${cfg.voltar !== 'esquerda' && cfg.voltar !== 'direita' ? 'checked' : ''}><span><span class="t">A última tela em foco (padrão)</span></span></label>
    </div>`;
  }
  async function montarConfig(container) {
    const sec = container && container.querySelector('#st-ws324'); if (!sec) return;
    await carregar(); sec.innerHTML = html();
    const q = (s) => sec.querySelector(s);
    const dep = () => { const on = q('#st-ws324-aplicar').checked; const d = q('.ws324-telas'); d.style.opacity = on ? '' : '.45'; d.querySelectorAll('select').forEach((s) => { s.disabled = !on; }); };
    q('#st-ws324-aplicar').addEventListener('change', (e) => { cfg.aplicar = e.target.checked; dep(); gravar(); });
    ['conferencia', 'mapeamento'].forEach((m) => ['esq', 'dir'].forEach((l) => q('#st-ws324-' + m + '-' + l).addEventListener('change', (e) => { cfg.telas = cfg.telas || {}; cfg.telas[m] = Object.assign({}, PADRAO.telas[m], cfg.telas[m] || {}, { [l]: e.target.value }); gravar(); })));
    q('#st-ws324-manter').addEventListener('change', (e) => { cfg.manter = e.target.value; gravar(); });
    sec.querySelectorAll('input[name="st-ws324-voltar"]').forEach((r) => r.addEventListener('change', (e) => { if (e.target.checked) { cfg.voltar = e.target.value; gravar(); } }));
    dep();
  }
  window.WorkspaceTroca = { montarConfig, carregar, parMeio, get cfg() { return cfg; } };
})();
