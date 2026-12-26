/* js/ver3d-hud-366.js — [366ª rodada, lote 3] ROSA DOS VENTOS E CAIXA DO DIA/HORA DO "VER EM 3D": segurar e arrastar a peça INTEIRA,
 * a caixa atrás da rosa, e "📍 Reposicionar" / "↺ Padrão" nas Configurações 3D (window.Ver3DHud366)
 *
 * Pedidos (verbatim, resumidos): "Rosa dos ventos: clicar e segurar solta só o botão 'N' — deve soltar a rosa inteira para reposicioná-la."
 *   "O bloco 'dia hora Expediente 1x' deve poder ser reposicionado segurando e arrastando, e ser desenhado atrás da rosa; botões Reposicionar
 *   e Padrão para a rosa e para o bloco (nome intuitivo), como na seção '📍 Botões do canto do Ver em 3D'."
 * Como: os botões da rosa (N, NE, …) ficam fora do "segurar qualquer botão" (data-sem-segurar); segurar a rosa ou a caixa pelo tempo de
 * "Segurar para soltar o botão" (o mesmo de sempre) solta a peça inteira, que anda com o ponteiro; ao soltar, a posição vai para as mesmas
 * chaves das Configurações 3D (bussola3DOffset / relogioMundoOffset, { top, right } em px). Esc cancela; Ctrl+Z desfaz (pilha do
 * SegurarTudo365). Um clique curto continua valendo (N gira para o norte; a caixa muda a velocidade).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ver3DHud366) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const seg = () => { const v = cfg().segurarSeg347; return v == null || v === '' || !isFinite(+v) ? 3 : Math.max(0.3, +v); };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2800 }); } catch (e) { /* ignora */ } };
  const PECAS = [
    { sel: '#v3d-compass-ring', alvo: '.v3d-compass-ring', chave: 'bussola3DOffset', nome: '🧭 Rosa dos ventos', pad: { top: 78, right: 96 }, botao: '#mc-bussola3d-posicao' },
    { sel: '.relogio-mundo-hud', alvo: '.relogio-mundo-hud', chave: 'relogioMundoOffset', nome: '🕐 Caixa do dia e hora (relógio do mundo)', pad: { top: 78, right: 156 }, botao: '#mc-relogiomundo-posicao' },
  ];
  const css = document.createElement('style'); css.id = 'v3dhud366-css';
  css.textContent = '.relogio-mundo-hud{z-index:5!important}.v3d-compass-ring{z-index:6}'
    + '.hud366-seg{outline:3px solid rgba(34,211,238,.85);outline-offset:4px;border-radius:12px;transition:outline-color .2s}'
    + '.hud366-arr{filter:drop-shadow(0 8px 16px rgba(0,0,0,.6));cursor:grabbing!important;opacity:.95}';
  (document.head || document.documentElement).appendChild(css);
  /* a rosa: os botões dela não "soltam" sozinhos */
  setInterval(() => { document.querySelectorAll('.v3d-compass-ring:not([data-sem-segurar])').forEach((r) => r.setAttribute('data-sem-segurar', '1')); }, 800);

  const pecaDe = (t) => { if (!t || !t.closest) return null; for (const p of PECAS) { const el = t.closest(p.alvo); if (el) return { p, el }; } return null; };
  /* {top,right} do elemento na tela, no referencial do container (o mesmo que _applyHudPosOverride usa) */
  function offsetDe(el) { const c = el.offsetParent || el.parentElement, rc = c.getBoundingClientRect(), cs = getComputedStyle(el); return { top: parseFloat(cs.top) || 0, right: parseFloat(cs.right) || 0, rc }; }
  let G = null;
  document.addEventListener('pointerdown', (e) => {
    if (G || (e.button !== 0 && e.pointerType !== 'touch') || !e.isPrimary) return;
    const pc = pecaDe(e.target); if (!pc) return;
    const s = seg(); G = { fase: 'seg', ...pc, x0: e.clientX, y0: e.clientY, pid: e.pointerId };
    G.tA = setTimeout(() => { if (G && G.fase === 'seg') try { G.anel = SegurarArrastar347.anel(G.el, s * 1000 - Math.min(400, s * 300)); } catch (er) { /* ignora */ } }, Math.min(400, s * 300));   /* [375ª H] a mesma animação de todos os botões */
    G.tS = setTimeout(() => { if (!G || G.fase !== 'seg') return; iniciar(); }, s * 1000);
  }, true);
  function limpar() { if (!G) return; clearTimeout(G.tA); clearTimeout(G.tS); if (G.anel) { G.anel.parar(); G.anel = null; } G.el.classList.remove('hud366-seg', 'hud366-arr'); }
  function iniciar() {
    const o = offsetDe(G.el); G.fase = 'arr'; G.top0 = o.top; G.right0 = o.right; G.antes = cfg()[G.p.chave] || null;
    if (G.anel) { G.anel.parar(); G.anel = null; } G.el.classList.add('hud366-arr');
    try { navigator.vibrate && navigator.vibrate(20); } catch (e) { /* ignora */ }
    toast('Arraste ' + G.p.nome.replace(/^\S+\s/, 'a ').toLowerCase() + ' e solte onde quiser. Esc cancela; Ctrl+Z desfaz depois.');
  }
  document.addEventListener('pointermove', (e) => {
    if (!G) return;
    if (G.fase === 'seg') { if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 8) { limpar(); G = null; } return; }
    e.preventDefault(); e.stopPropagation();
    const top = G.top0 + (e.clientY - G.y0), right = G.right0 - (e.clientX - G.x0);
    G.el.style.top = Math.round(top) + 'px'; G.el.style.right = Math.round(right) + 'px'; G.el.style.left = 'auto';
  }, true);
  const engolir = () => { const f = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', f, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', f, true), 500); };
  document.addEventListener('pointerup', async (e) => {
    if (!G) return; const S = G; G = null; limpar(); if (S.fase !== 'arr') return;
    e.stopPropagation(); engolir();
    const novo = { top: Math.round(parseFloat(S.el.style.top) || 0), right: Math.round(parseFloat(S.el.style.right) || 0) };
    try { await MapConfig.set({ [S.p.chave]: novo }); } catch (er) { /* ignora */ }
    const ST = window.SegurarTudo365; if (ST && ST.DESF) ST.DESF.push({ k: 'hud366:' + S.p.chave, t: Date.now(), fn: async () => { try { await MapConfig.set({ [S.p.chave]: S.antes }); } catch (er) { /* ignora */ } return S.p.nome; } });
    toast('📍 ' + S.p.nome + ' posta aqui — Ctrl+Z desfaz; "↺ Padrão" nas Configurações 3D volta ao canto de fábrica.', 'ok');
  }, true);
  document.addEventListener('pointercancel', () => { if (G) { const S = G; limpar(); G = null; if (S.fase === 'arr') voltar(S); } }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && G) { const S = G; e.preventDefault(); e.stopPropagation(); limpar(); G = null; if (S.fase === 'arr') { voltar(S); toast('↩️ Cancelado: ' + S.p.nome + ' voltou para onde estava.'); } } }, true);
  function voltar(S) { S.el.style.top = S.top0 + 'px'; S.el.style.right = S.right0 + 'px'; }

  /* ── Configurações 3D: Reposicionar / Padrão junto dos botões do canto ── */
  function linha(p) {
    const tem = !!cfg()[p.chave];
    return '<div class="hud366-linha fl362-linha" data-hud366="' + p.chave + '" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0"><span style="flex:1;min-width:150px">' + p.nome + ' <small style="opacity:.7">(' + (tem ? 'posição escolhida' : 'canto de fábrica') + ')</small></span>'
      + '<button type="button" class="btn secondary sm" data-hud366rep="' + p.chave + '" title="Esconde esta tela e deixa arrastar; confirme. Também dá para segurar a própria peça no Ver em 3D e arrastar.">📍 Reposicionar</button>'
      + '<button type="button" class="btn secondary sm" data-hud366pad="' + p.chave + '" title="Volta ao canto de fábrica">↺ Padrão</button></div>';
  }
  document.addEventListener('click', async (e) => {
    const r = e.target.closest && e.target.closest('[data-hud366rep]'), pd = e.target.closest && e.target.closest('[data-hud366pad]'); if (!r && !pd) return;
    e.preventDefault(); e.stopPropagation(); const p = PECAS.find((x) => x.chave === (r || pd).dataset[r ? 'hud366rep' : 'hud366pad']); if (!p) return;
    if (r) { const b = document.querySelector(p.botao); if (b) b.click(); else toast('Abra o Ver em 3D para reposicionar.'); return; }
    const antes = cfg()[p.chave] || null; try { await MapConfig.set({ [p.chave]: null }); } catch (er) { /* ignora */ }
    const ST = window.SegurarTudo365; if (ST && ST.DESF && antes) ST.DESF.push({ k: 'hud366:' + p.chave, t: Date.now(), fn: async () => { try { await MapConfig.set({ [p.chave]: antes }); } catch (er) { /* ignora */ } return p.nome; } });
    const ln = pd.closest('.hud366-linha'); if (ln) ln.outerHTML = linha(p); toast('↺ ' + p.nome + ': canto de fábrica.', 'ok');
  }, true);
  setInterval(() => {
    const sec = document.getElementById('mc-flut362'); if (!sec || sec.querySelector('.hud366-linha')) return;
    const h = sec.querySelector('h4'); if (h) h.textContent = '📍 Botões e caixas do canto do Ver em 3D (Mochila, Debug, Minimapa, rosa dos ventos, dia e hora)';
    const d = document.createElement('div'); d.innerHTML = PECAS.map(linha).join(''); while (d.firstChild) sec.appendChild(d.firstChild);
  }, 700);
  window.Ver3DHud366 = { PECAS, _estado: () => (G ? { fase: G.fase, chave: G.p.chave } : null) };
})();
