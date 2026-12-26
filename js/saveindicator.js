/* =====================================================================================================================
 * [184ª] Indicador de gravação no banco — ÍCONE ANIMADO nos cabeçalhos das telas (à direita).
 *
 * Pedido verbatim: "O indicador de que algo foi salvo no banco deve mudar, não deve ser mais notificação no canto superior
 * direito, deve ser um ícone animado nos cabeçalhos das telas (à direita delas)."
 *
 * Antes: app.js mostrava um selo de texto ("💾 Salvando…" / "✅ Salvo — IndexedDB ...") fixo no canto superior direito, por
 * cima dos botões do cabeçalho. Agora: um ícone pequeno de "banco de dados" (cilindro) no fim de cada cabeçalho visível:
 *   - ocioso   → cinza discreto (só marca o lugar; o title diz quando foi a última gravação);
 *   - salvando → azul, anel girando em volta e uma seta "entrando" no cilindro;
 *   - salvo    → verde, um "✓" desenhado na hora; volta a ocioso depois de ~2,5 s;
 *   - erro     → vermelho com "!" piscando e NÃO volta sozinho (o toast de erro do db.js continua).
 * Clicar no ícone abre o Monitor do IndexedDB (js/dbmonitor.js), quando existir.
 *
 * Cabeçalhos atendidos (o mesmo estado em todos): `.topbar-default-row` (cabeçalho padrão de todas as telas, inclusive
 * "Visualização 3D"), `#tbm-row0` (1ª linha do cabeçalho da Planta baixa), `.bsp-leaf-header` (cada divisão do Workspace) e
 * qualquer elemento com `data-save-ind` (para telas futuras). Os cabeçalhos são recriados pelas telas (montar/desmontar), por
 * isso `garantir()` roda a cada mudança de estado e a cada 1 s (custo: 4 querySelectorAll).
 *
 * O "modo em lote" da importação de backup (App.setBulkSaveStatus: "Salvando (N/total)…" + barrinha) continua no canto — é
 * o progresso de uma importação, não o aviso de gravação.
 * Sem dependências; JavaScript global; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const HOSTS = ['.topbar-default-row', '#tbm-dir363', '.bsp-leaf-header', '[data-save-ind]'];   /* [363ª] no mapa 2D: #tbm-dir363 (2ª linha), não mais a 1ª */
  const VOLTA_OCIOSO_MS = 2500;
  let estado = 'ocioso', ultimo = null, onde = 'IndexedDB (banco de dados do navegador)', erroTxt = '', tVolta = null;

  const CSS = `
.save-ind{position:relative;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 auto;
  margin-left:6px;border-radius:50%;cursor:pointer;color:#8a94a6;opacity:.5;transition:opacity .3s,color .3s,background-color .3s;
  -webkit-tap-highlight-color:transparent;user-select:none}
.save-ind:hover{opacity:.9;background:rgba(127,127,127,.12)}
.save-ind svg{display:block;overflow:visible}
.save-ind .si-anel{position:absolute;inset:0;border-radius:50%;border:2px solid transparent;pointer-events:none}
.save-ind .si-seta,.save-ind .si-ok,.save-ind .si-ex{opacity:0;transition:opacity .2s}
.save-ind .si-ok path{stroke-dasharray:14;stroke-dashoffset:14}
.save-ind[data-estado="salvando"]{opacity:1;color:#4f8cff}
.save-ind[data-estado="salvando"] .si-anel{border-color:rgba(79,140,255,.25);border-top-color:#4f8cff;animation:siGira .8s linear infinite}
.save-ind[data-estado="salvando"] .si-seta{opacity:1;animation:siDesce .7s ease-in infinite}
.save-ind[data-estado="salvando"] .si-disco{animation:siPulsa .7s ease-in-out infinite}
.save-ind[data-estado="salvo"]{opacity:1;color:#3ddc84}
.save-ind[data-estado="salvo"] .si-ok{opacity:1}
.save-ind[data-estado="salvo"] .si-ok path{animation:siTraco .45s ease-out forwards}
.save-ind[data-estado="salvo"] .si-anel{border-color:#3ddc84;animation:siOnda .9s ease-out forwards}
.save-ind[data-estado="erro"]{opacity:1;color:#ff6b6b;animation:siTreme .5s ease-in-out 2}
.save-ind[data-estado="erro"] .si-ex{opacity:1;animation:siPisca 1s steps(2,start) infinite}
.save-ind[data-estado="servidor"]{color:#5fd0c8}
@keyframes siGira{to{transform:rotate(360deg)}}
@keyframes siDesce{0%{transform:translateY(-5px);opacity:0}30%{opacity:1}100%{transform:translateY(3px);opacity:0}}
@keyframes siPulsa{50%{transform:translateY(1px)}}
@keyframes siTraco{to{stroke-dashoffset:0}}
@keyframes siOnda{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.35);opacity:0}}
@keyframes siTreme{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
@keyframes siPisca{to{visibility:hidden}}
#tbm-row0>.save-ind{margin-left:auto}
.bsp-leaf-header>.save-ind{width:22px;height:22px;margin:0 4px}
/* [217ª] botão "Salvar Projeto" (força a gravação pendente; ponto laranja = há alteração esperando o debounce) */
.save-proj{position:relative;display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 7px;margin-left:6px;flex:0 0 auto;
  border:1px solid var(--border,#3a4250);border-radius:13px;background:transparent;color:inherit;font-size:12px;cursor:pointer;opacity:.75;white-space:nowrap}
.save-proj:hover{opacity:1;background:rgba(127,127,127,.12)}
.save-proj[data-pendente="1"]::after{content:'';position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:#ffb020}
#tbm-row0>.save-proj{margin-left:auto}
#tbm-row0>.save-proj+.save-ind{margin-left:6px}
/* [243ª] "a altura da caixa onde eles são colocados fique fixa, para que não aumente, quando eles aparecem" — a 1ª linha do cabeçalho da
   Planta baixa tem altura fixa e o Salvar/ícone do banco ficam do tamanho dos outros botões dela */
#tbm-row0{height:30px;min-height:30px;max-height:30px;box-sizing:border-box;flex-wrap:nowrap}
#tbm-row0>.save-proj{height:22px;padding:0 6px;font-size:11px}
#tbm-row0>.save-ind{width:22px;height:22px}
#tbm-row0>.save-ind svg{width:16px;height:16px}
/* [243ª] os outros botões do cabeçalho do app (lista, configurações, ajuda, Workspace/Clássico) à esquerda do Salvar */
#tbm-row0>.tbm-cab{display:inline-flex;align-items:center;gap:2px;margin-left:auto;flex:0 0 auto}
#tbm-row0>.tbm-cab+.save-proj{margin-left:6px}
#tbm-row0>.tbm-cab>button{height:22px;min-width:24px;display:inline-flex;align-items:center;justify-content:center}
.bsp-leaf-header>.save-proj{height:22px;padding:0 5px}
@media (max-width:640px){.save-proj .sp-txt{display:none}}
@media (prefers-reduced-motion:reduce){.save-ind *,.save-ind{animation:none!important}}
`;
  /* cilindro (banco de dados) + seta de entrada + ✓ + ! — tudo em currentColor */
  const SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<g class="si-disco"><ellipse cx="12" cy="6" rx="7" ry="2.6"/></g>'
    + '<path d="M5 6v11.5c0 1.45 3.13 2.6 7 2.6s7-1.15 7-2.6V6"/><path d="M5 11.8c0 1.45 3.13 2.6 7 2.6s7-1.15 7-2.6" opacity=".55"/>'
    + '<g class="si-seta"><path d="M12 -3v6M9.6 1l2.4 2.4L14.4 1"/></g>'
    + '<g class="si-ok"><circle cx="18.5" cy="18.5" r="5" fill="#0d1117" stroke="currentColor" stroke-width="1.6"/><path d="M16 18.6l1.7 1.7 3.2-3.4" stroke-width="2"/></g>'
    + '<g class="si-ex"><circle cx="18.5" cy="18.5" r="5" fill="#0d1117" stroke="currentColor" stroke-width="1.6"/><path d="M18.5 16v3.2M18.5 21.2v.1" stroke-width="2.2"/></g>'
    + '</svg><span class="si-anel"></span>';

  function css() {
    if (document.getElementById('save-ind-css')) return;
    const st = document.createElement('style'); st.id = 'save-ind-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const hora = (d) => d ? d.toLocaleTimeString('pt-BR') : '';
  function titulo() {
    if (estado === 'salvando') return '💾 Salvando no ' + onde + '…';
    if (estado === 'erro') return '⚠️ Falha ao salvar — ' + onde + (erroTxt ? '\n' + erroTxt : '') + '\n(clique para abrir o monitor do banco)';
    return (ultimo ? '✅ Salvo — ' + onde + ' às ' + hora(ultimo) : 'Nada gravado ainda nesta sessão — ' + onde) + '\n(clique para abrir o monitor do banco)';
  }
  function criar() {
    const el = document.createElement('span');
    el.className = 'save-ind'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = SVG;
    el.addEventListener('click', (e) => { e.stopPropagation(); try { if (window.DBMonitor && DBMonitor.alternarJanela) DBMonitor.alternarJanela(); } catch (er) { /* sem monitor */ } });
    aplicar(el); return el;
  }
  /* [217ª] botão "💾 Salvar Projeto": ignora o debounce e grava já os blocos sujos (PersistenceStateManager.salvarProjeto) */
  function criarBotao() {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'save-proj';
    b.innerHTML = '💾<span class="sp-txt">&nbsp;Salvar</span>';
    b.title = 'Salvar Projeto (Ctrl+S) — grava agora no IndexedDB o que ainda está esperando o tempo de inatividade (só os blocos do mapa que mudaram)';
    b.addEventListener('click', (e) => { e.stopPropagation(); try { if (window.PSM) window.PSM.salvarProjeto(); } catch (er) { /* sem PSM */ } });
    marcarPendente(b); return b;
  }
  function marcarPendente(b) { const p = !!(window.PSM && window.PSM.temPendencias()); if (b.getAttribute('data-pendente') !== (p ? '1' : '0')) b.setAttribute('data-pendente', p ? '1' : '0'); }
  function aplicar(el) { if (el.getAttribute('data-estado') !== estado) el.setAttribute('data-estado', estado); el.title = titulo(); el.setAttribute('aria-label', titulo().split('\n')[0]); }
  /** Põe o ícone (uma vez) no fim de cada cabeçalho conhecido. */
  function garantir() {
    css();
    HOSTS.forEach((sel) => document.querySelectorAll(sel).forEach((h) => {
      const el = h.querySelector(':scope > .save-ind');
      if (sel === '.topbar-default-row' && h.closest('.bsp-leaf')) { if (el) el.remove(); const b0 = h.querySelector(':scope > .save-proj'); if (b0) b0.remove(); return; }   /* no Workspace o cabeçalho da divisão "Info" já tem o ícone: um só */
      if (!el) h.appendChild(criar());
      else if (h.lastElementChild !== el) h.appendChild(el);   /* outra tela acrescentou botões depois: o ícone volta a ser o último (à direita) */
      const ind = h.querySelector(':scope > .save-ind');   /* [217ª] botão Salvar Projeto logo antes do ícone */
      let bt = h.querySelector(':scope > .save-proj');
      if (ind && !bt) h.insertBefore((bt = criarBotao()), ind);
      else if (ind && bt && bt.nextElementSibling !== ind) h.insertBefore(bt, ind);
      if (bt) marcarPendente(bt);
      if (sel === '#tbm-dir363' && bt) {   /* [243ª] botões do cabeçalho do app (escondido na Planta baixa) logo à esquerda do Salvar */
        let g = h.querySelector(':scope > .tbm-cab');
        if (!g) {
          g = document.createElement('span'); g.className = 'tbm-cab';
          ['btn-verlista-top', 'btn-settings-top', 'btn-ajuda-top', 'btn-layoutmode-top'].forEach((id) => {
            const o = document.getElementById(id); if (!o) return;
            const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn'; b.dataset.alvo = id; b.textContent = o.textContent.trim(); b.title = o.title || '';
            b.addEventListener('click', (e) => { e.stopPropagation(); const a = document.getElementById(id); if (a) a.click(); });
            g.appendChild(b);
          });
        }
        if (bt.previousElementSibling !== g) h.insertBefore(g, bt);
      }
    }));
  }
  function todos(fn) { document.querySelectorAll('.save-ind').forEach(fn); }
  /** status: 'saving' | 'saved' | 'error' (o mesmo de DB.onSaveStatus); info = { where, servidorAtivo }. */
  function definir(status, info) {
    if (info && info.where) onde = info.where;
    clearTimeout(tVolta); tVolta = null;
    if (status === 'saving') estado = 'salvando';
    else if (status === 'saved') { estado = 'salvo'; ultimo = new Date(); tVolta = setTimeout(() => { estado = 'ocioso'; todos(aplicar); }, VOLTA_OCIOSO_MS); }
    else if (status === 'error') { estado = 'erro'; erroTxt = (info && info.msg) || ''; }
    else estado = 'ocioso';
    garantir(); todos(aplicar);
  }
  window.SaveIndicator = { definir, garantir, estado: () => estado, ultimo: () => ultimo, HOSTS };

  function ligar() {
    garantir();
    if (window.DB && DB.onSaveStatus && !DB._saveIndLigado) { DB._saveIndLigado = true; DB.onSaveStatus((s, info) => definir(s, info)); }
    if (window.PSM && !window.PSM._saveIndLigado) { window.PSM._saveIndLigado = true; window.PSM.on(() => setTimeout(() => document.querySelectorAll('.save-proj').forEach(marcarPendente), 0)); }   /* [217ª] */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
  setInterval(() => { try { garantir(); } catch (e) { /* ignora */ } }, 1000);
})();
