/* js/painel-estavel-361.js — [361ª, lote B] JANELAS DE PROPRIEDADES QUE NÃO PULAM AO MUDAR UM CAMPO (window.PainelEstavel361)
 *
 * Pedido (verbatim): "Sobre a janela de propriedades dos objetos, ao alterar um opção ou valor em algum campo, o scroll acaba voltando para o
 * início em algumas situações. A propriedade do objeto deve ser alterada, os valores nos campos, mas a janela inteira não precisa ser refeita
 * para isso."
 *
 * O QUE HOUVE: várias opções (trocar o tipo, ligar uma peça, uma seção que aparece ou some) remontam o conteúdo da janela (o HTML inteiro é
 * gerado de novo e trocado — `panel.innerHTML = html` em _openObjectPanel/_openDoorPanel/_openWindowPanel/_openWallPanel). No instante da troca
 * o conteúdo novo pode ficar mais curto (seções que chegam depois) e o navegador "encosta" a rolagem no topo; o campo em foco também se perde.
 *
 * O QUE FAZ (para TODAS as janelas de propriedades, 2D e 3D, sem mexer em cada campo):
 *  • guarda, a cada rolagem, a posição da janela e das áreas roláveis dentro dela (por janela + objeto);
 *  • quando o conteúdo é trocado (observador de mutações — roda antes de a tela ser desenhada), devolve a rolagem e, se o foco caiu no corpo
 *    da página, devolve o foco ao campo equivalente (mesmo id/classe/chave), com o cursor no fim;
 *  • as seções recolhidas (<details>) voltam abertas/fechadas como estavam;
 *  • nos casos mais comuns a janela nem é refeita: a seção das aberturas da parede (js/paredes-359.js) e as placas da porta 16 (lote D) se
 *    atualizam no lugar.
 *  • Gravador de passos: cada remontagem de janela entra como "diagnostico-painel-refeito" (tipo, objeto, rolagem antes/depois, foco).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const SEL = '.map2d-props-panel[data-panel-type]';
  const REG = new Map();   /* chave do painel → { t, rol: Map(caminho → scrollTop), foco: {caminho, ini, fim, t}, abertos: Map(texto → bool) } */
  const chavePainel = (p) => (p.dataset.panelType || '?') + ':' + (p.dataset.entityId || '?');
  function caminho(el, p) {
    if (el === p) return '.';
    if (el.id) return '#' + el.id;
    const k = el.getAttribute && (el.getAttribute('data-k') || el.getAttribute('name') || el.getAttribute('data-campo'));
    const parts = []; let x = el;
    while (x && x !== p && parts.length < 14) {
      if (x.id) { parts.unshift('#' + x.id); break; }
      const par = x.parentElement; if (!par) break; let i = 0; for (const c of par.children) { if (c === x) break; if (c.tagName === x.tagName) i++; }
      parts.unshift(x.tagName + (x.classList && x.classList[0] ? '.' + x.classList[0] : '') + ':' + i); x = par;
    }
    return parts.join('>') + (k ? '[' + k + ']' : '');
  }
  function achar(p, cam) {
    if (cam === '.') return p;
    if (/^#[^>]+$/.test(cam)) { try { return p.querySelector(cam.replace(/\[[^\]]*\]$/, '').replace(/^#(.*)$/, (m, id) => '#' + (window.CSS && CSS.escape ? CSS.escape(id) : id))); } catch (e) { return null; } }
    const k = /\[([^\]]*)\]$/.exec(cam), partes = cam.replace(/\[[^\]]*\]$/, '').split('>'); let x = p;
    for (const pt of partes) {
      if (!x) return null;
      if (pt[0] === '#') { try { x = p.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(pt.slice(1)) : pt.slice(1))); } catch (e) { x = null; } continue; }
      const m = /^([A-Z0-9-]+)(?:\.([^:]+))?:(\d+)$/.exec(pt); if (!m) return null; let i = +m[3], achou = null;
      for (const c of x.children) { if (c.tagName === m[1]) { if (i === 0) { achou = c; break; } i--; } }
      x = achou;
    }
    if (x && k && k[1] && x.getAttribute && (x.getAttribute('data-k') || x.getAttribute('name') || x.getAttribute('data-campo')) !== k[1]) return null;
    return x;
  }
  const reg = (p) => { const c = chavePainel(p); let r = REG.get(c); if (!r) { r = { t: 0, rol: new Map(), foco: null, abertos: new Map() }; REG.set(c, r); } return r; };

  /* rolagem: guardada a cada movimento do usuário (captura: a rolagem não sobe pela árvore) */
  let restaurando = false;
  document.addEventListener('scroll', (e) => {
    if (restaurando) return; const el = e.target; if (!el || el.nodeType !== 1) return;
    const p = el.matches && el.matches(SEL) ? el : (el.closest && el.closest(SEL)); if (!p) return;
    const r = reg(p); r.rol.set(caminho(el, p), el.scrollTop); r.t = Date.now();
  }, true);
  /* foco: o último campo usado em cada janela */
  document.addEventListener('focusin', (e) => {
    const el = e.target, p = el && el.closest && el.closest(SEL); if (!p || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    reg(p).foco = { cam: caminho(el, p), t: Date.now(), el };
  }, true);
  /* saiu do campo DE VERDADE (clicou fora, Tab): esquece — o foco só volta quando o campo SUMIU por causa da remontagem (o navegador não avisa a
     saída nesse caso, ou avisa com o campo já fora da página) */
  document.addEventListener('focusout', (e) => {
    const el = e.target, p = el && el.closest && el.closest(SEL); if (!p) return; const r = REG.get(chavePainel(p)); if (!r || !r.foco || r.foco.el !== el) return;
    setTimeout(() => { if (el.isConnected && r.foco && r.foco.el === el) r.foco = null; }, 0);
  }, true);
  document.addEventListener('input', (e) => { const el = e.target, p = el && el.closest && el.closest(SEL); if (p) { const r = reg(p); if (r.foco) r.foco.t = Date.now(); } }, true);
  document.addEventListener('toggle', (e) => { const d = e.target; if (!d || d.tagName !== 'DETAILS') return; const p = d.closest(SEL); if (!p) return; const s = d.querySelector('summary'); reg(p).abertos.set((s && s.textContent || '').trim().slice(0, 60), d.open); }, true);
  /* fechar a janela: esquece a rolagem (reabrir começa do topo, como sempre) */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.map-panel-close'); const p = b && b.closest(SEL); if (p) REG.delete(chavePainel(p)); }, true);

  const stats = { remontagens: 0, restauradas: 0, focos: 0 };
  function restaurar(p, motivo) {
    const r = REG.get(chavePainel(p)); if (!r) return;
    let mexeu = false, antes = p.scrollTop;
    restaurando = true;
    try {
      r.rol.forEach((v, cam) => { const el = achar(p, cam); if (el && Math.abs(el.scrollTop - v) > 1) { el.scrollTop = v; mexeu = true; } });
      if (r.abertos.size) p.querySelectorAll('details').forEach((d) => { const s = d.querySelector('summary'), k = (s && s.textContent || '').trim().slice(0, 60); if (r.abertos.has(k) && d.open !== r.abertos.get(k)) d.open = r.abertos.get(k); });
      const ae = document.activeElement, semFoco = !ae || ae === document.body || ae === document.documentElement || !ae.isConnected;
      if (r.foco && semFoco && Date.now() - r.foco.t < 4000 && (!r.foco.el || !r.foco.el.isConnected)) {
        const el = achar(p, r.foco.cam);
        if (el && el.focus && !el.disabled) { try { el.focus({ preventScroll: true }); if (el.tagName === 'INPUT' && /^(text|search|)$/.test(el.type || '') && el.setSelectionRange) { const n = String(el.value).length; el.setSelectionRange(n, n); } stats.focos++; } catch (e) { /* ignora */ } }
      }
    } finally { restaurando = false; }
    if (mexeu) stats.restauradas++;
    try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('painel-refeito', { painel: chavePainel(p).slice(0, 60), motivo, rolagemAntes: Math.round(antes), rolagemDepois: Math.round(p.scrollTop), rolagemDevolvida: mexeu }); } catch (e) { /* ignora */ }
  }
  /* troca de conteúdo de uma janela → devolve rolagem/foco (o observador roda antes do próximo desenho da tela) */
  const pend = new Set(); let agendado = false;
  const mo = new MutationObserver((lst) => {
    for (const m of lst) {
      if (m.type !== 'childList' || (!m.removedNodes.length && !m.addedNodes.length)) continue;
      const t = m.target, p = t.nodeType === 1 ? (t.matches(SEL) ? t : t.closest(SEL)) : null; if (!p) continue;
      /* só remontagens grandes (um bloco inteiro sai): digitação num campo não gera childList */
      let grande = false; m.removedNodes.forEach((n) => { if (n.nodeType === 1 && (n.querySelector && n.querySelector('input,select,button,textarea'))) grande = true; }); if (!grande) continue;
      pend.add(p);
    }
    if (!pend.size) return;
    [...pend].forEach((p) => { stats.remontagens++; restaurar(p, 'conteúdo trocado'); });
    if (!agendado) { agendado = true; requestAnimationFrame(() => { agendado = false; [...pend].forEach((p) => { if (p.isConnected) restaurar(p, 'quadro seguinte'); }); pend.clear(); }); }
  });
  const ligar = () => { if (document.body) mo.observe(document.body, { childList: true, subtree: true }); else setTimeout(ligar, 50); };
  ligar();

  window.PainelEstavel361 = { stats, restaurar, caminho, achar, _reg: REG };
})();
