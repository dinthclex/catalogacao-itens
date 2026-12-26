/* js/config3d-375.js — [375ª rodada, lote 4] CONFIGURAÇÕES 3D: COERÊNCIA ENTRE OS CAMPOS (window.Config3D375).
 *
 * Pedido (verbatim): "verifique a coerência entre o campo '⛔ Nada muda sozinho (padrão do app: LIGADO)' e todos os campos adaptativos. Acredito que
 * se ao menos um campo estiver ligado, o campo '⛔ Nada muda sozinho' deveria ser desativado. Ao estar ativado o campo '⛔ Nada muda sozinho', tudo em
 * baixo (na seção '🎯 Campos adaptativos') deveria ficar esmaecido e desativado." · "Se o campo 'Limitar chamadas de desenho por quadro' está
 * ativado, então, o campo 'Limite de chamadas de desenho por quadro' não deveria ficar esmaecido."
 *
 * CAUSAS: (1) o ⛔ impedia os campos de agir, mas eles continuavam MARCADOS (a tela mostrava "⛔ ligado" e "2 de 11 ligados" juntos); (2) o esmaecido
 * de um campo dependente só era refeito por quem clicava na caixa dele: quando o valor mudava por fora ("Aplicar os limites sugeridos", cartões, ⚡
 * Desempenho) a caixa acompanhava e o esmaecido não.
 * O que faz: • ⛔ ligado e campo adaptativo ligado nunca convivem. Ligar o ⛔ guarda quais campos estavam ligados (adaptGuardados375) e desmarca todos;
 * desligar devolve os guardados. Um cartão que liga campos com o ⛔ ligado só atualiza os guardados. • Com o ⛔ ligado, tudo abaixo dele na seção fica
 * esmaecido e desabilitado. • Caixa e campo dependente (limites por quadro) são conferidos juntos a cada mudança, venha de onde vier.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Config3D375) return;
  const C = () => (window.MapConfig && MapConfig._cache) || {};
  const chaves = () => (window.AdaptativoPrioridades346 ? AdaptativoPrioridades346.CAMPOS.map((f) => f.k) : []);
  let nadaAntes = null, mexendo = false;
  async function coerencia() {
    if (mexendo || !window.MapConfig || !MapConfig._cache) return; const K = chaves(); if (!K.length) return;
    const c = C(), nada = c.adaptTudoDesligado363 !== false, on = K.filter((k) => c[k] === true); let p = null;
    if (nada && on.length) { p = { adaptGuardados375: on }; on.forEach((k) => { p[k] = false; }); }
    else if (!nada && nadaAntes === true && !on.length && Array.isArray(c.adaptGuardados375) && c.adaptGuardados375.length) { p = { adaptGuardados375: [] }; c.adaptGuardados375.filter((k) => K.indexOf(k) >= 0).forEach((k) => { p[k] = true; }); }
    nadaAntes = nada; if (!p) return; mexendo = true; try { await MapConfig.set(p); } finally { mexendo = false; } pintar();
  }
  /* a tela acompanha o que está gravado (a lista de prioridade é montada uma vez só por js/adaptativo-prioridades.js) */
  function pintar() {
    const c = C(), box = document.getElementById('mc-campos-adaptativos');
    if (box) {
      const nada = c.adaptTudoDesligado363 !== false, A = window.AdaptativoPrioridades346, it = box.querySelector('#mc-nada363');
      if (A) A.CAMPOS.forEach((f) => { const i = box.querySelector('.ad346-lista li[data-id="' + f.id + '"] input[type="checkbox"]'); if (i && document.activeElement !== i && i.checked !== !!c[f.k]) { i.checked = !!c[f.k]; const li = i.closest('li'); if (li && li.classList.contains('lo-off') === i.checked) li.classList.toggle('lo-off', !i.checked); } });
      const cn = it && it.querySelector('[data-c363="adaptTudoDesligado363"]'); if (cn && cn.checked !== nada) cn.checked = nada;
      if (it) for (let x = it.nextElementSibling; x; x = x.nextElementSibling) {
        if (x.tagName === 'STYLE') continue; const ja = x.hasAttribute('data-nada375'); if (nada === ja && !(nada && x.querySelector('input:not(:disabled),select:not(:disabled),button:not(:disabled)'))) continue;
        x.toggleAttribute('data-nada375', nada); x.querySelectorAll('input,select,button').forEach((i) => { if (nada) { if (!i.disabled) { i.disabled = true; i.dataset.n375 = '1'; } } else if (i.dataset.n375) { i.disabled = false; delete i.dataset.n375; } });
      }
    }
    /* caixa ligada = campo utilizável */
    const par = (idC, idW, idV, on) => { const a = document.getElementById(idC), w = document.getElementById(idW), v = document.getElementById(idV); if (!a || !v) return; if (a.checked !== on && document.activeElement !== a) a.checked = on; if (w && w.classList.contains('mc-desabilitado') === on) w.classList.toggle('mc-desabilitado', !on); if (v.disabled === on) v.disabled = !on; };
    par('mc-limite-frame-ativo', 'mc-limite-frame-wrap', 'mc-limite-frame-valor', c.objetoLimitePorFrameAtivo !== false); par('mc-limite-dc-ativo', 'mc-limite-dc-wrap', 'mc-limite-dc', c.limiteChamadasAtivo === true);
    const val = (id, v) => { const e = document.getElementById(id); if (e && document.activeElement !== e && v != null && String(e.value) !== String(v)) e.value = v; }; val('mc-limite-frame-valor', c.objetoLimitePorFrame || 1200); val('mc-limite-dc', c.limiteChamadas || 600); val('mc-res-adaptativa-fps', c.resolucaoAdaptativaFps);
    const o = document.getElementById('mc-orc373'), R = window.RenderBudget373;
    if (o && R) { const g = R.cfg(); o.querySelectorAll('[data-orc373]').forEach((i) => { if (i === document.activeElement) return; const v = g[i.dataset.orc373]; if (i.type === 'checkbox') { if (i.checked !== !!v) i.checked = !!v; } else if (v != null && String(i.value) !== String(v)) i.value = v; }); const w = o.querySelector('[data-orc373-w="tri"]'); if (w) { w.style.opacity = g.triAtivo ? '' : '.45'; w.querySelector('input').disabled = !g.triAtivo; }
      const al = o.querySelector('[data-orc375-alvo]'); if (al) { const k = c.calib373, t = +g.fpsAlvo > 0 ? '(escolhido por você; 0 = automático)' : k && k.fpsVazio ? 'automático: ' + R.fpsAlvo() + ' fps (75 % dos ' + Math.round(k.fpsVazio) + ' fps do cenário vazio neste aparelho)' : 'automático: ' + R.fpsAlvo() + ' fps (sem medida deste aparelho)'; if (al.textContent !== t) al.textContent = t; } }
  }
  const css = () => { if (document.getElementById('cfg375-css')) return; const s = document.createElement('style'); s.id = 'cfg375-css'; s.textContent = '#mc-campos-adaptativos [data-nada375]{opacity:.42;cursor:not-allowed}#mc-campos-adaptativos [data-nada375] *{pointer-events:none}#mc-campos-adaptativos [data-nada375] .mc-desabilitado,#mc-campos-adaptativos [data-nada375] .adapt346-lista{opacity:1!important}'; (document.head || document.documentElement).appendChild(s); };
  (function ouvir() { const M = window.MapConfig; if (!M || !M.onChange || !window.AdaptativoPrioridades346) { setTimeout(ouvir, 400); return; } css(); M.onChange(() => { coerencia(); setTimeout(pintar, 0); }); (M._cache ? Promise.resolve() : M.get()).then(coerencia); })();
  setInterval(() => { if (document.getElementById('mc-campos-adaptativos')) { try { pintar(); } catch (e) { /* ignora */ } } }, 500);
  window.Config3D375 = { coerencia, pintar };
})();
