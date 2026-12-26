/* ============================================================================================================================================
 * js/fabrica-375.js — [375ª rodada, lote B] BOTÕES "↺ DE FÁBRICA" ESMAECIDOS QUANDO JÁ SE ESTÁ NA FÁBRICA (window.Fabrica375)
 *
 * Pedido (verbatim): "Os botões do app que fazem voltar para as configurações de fábrica localmente, ou seja, apenas aquela parte de uma janela
 * ou conjunto de opções, devem ficar esmaecidos e desativados, caso já se esteja nas configurações de fábrica para aquilo. Por exemplo, nas
 * 'configurações 2D', na seção '🧰 Janela Ferramentas', o botão '↺ Tamanho da janela de fábrica' deve ficar esmaecido e desativado [...]. Faça os
 * testes para que só fique nesse estado, em caso de não ter sido alterado."
 *
 * Causa: cada módulo criou o próprio botão de restaurar e nenhum comparava o que está guardado com o valor de fábrica — o botão ficava sempre aceso.
 * O que faz: uma lista única de regras [seletor do botão, função que responde "já está de fábrica?"]. As regras de valores guardados
 * (localStorage, MapConfig) ficam aqui; as que dependem do estado interno de um módulo são registradas pelo próprio módulo, com
 *     (window.FABRICA375 = window.FABRICA375 || []).push([seletor, (botao) => boolean]);
 * A conferência só olha botões que estão na tela e roda logo depois de qualquer clique, tecla ou mudança de campo (e a cada 1,2 s, para o que
 * muda por arraste). Regra com erro = botão aceso (na dúvida, nunca trava um botão útil). Um botão apagado por outro motivo não é mexido.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Fabrica375) return;
  const MC = () => window.MapConfig || null, C = () => (MC() && MC()._cache) || {};
  const ls = (k) => { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return undefined; } };
  const vazio = (v) => v == null || v === '' || (Array.isArray(v) ? !v.length : typeof v === 'object' && !Object.keys(v).length);
  /** igual ao padrão: chave ausente (ou nula) conta como padrão; números com folga; objetos por dentro */
  function igual(a, p) {
    if (a === undefined || a === p) return true; if (vazio(a) && vazio(p)) return true; if (a == null || p == null) return false;
    if (typeof a === 'number' && typeof p === 'number') return Math.abs(a - p) < 1e-6;
    if (typeof a === 'string' && typeof p === 'string') return a.toLowerCase() === p.toLowerCase();
    if (typeof a === 'object' && typeof p === 'object') return [...new Set([...Object.keys(a), ...Object.keys(p)])].every((k) => (k in a ? igual(a[k], p[k]) : true));
    return false;
  }
  const lsPadrao = (k, pad) => { const v = ls(k); return v === null || igual(v, pad); };
  const cfgVazias = (...ks) => ks.every((k) => vazio(C()[k]));
  const cfgFabrica = (ks) => { const D = (MC() && MC().DEFAULTS) || {}; return ks.every((k) => igual(C()[k], D[k])); };

  const L = window.FABRICA375 = window.FABRICA375 || [];
  L.push(
    ['[data-fa="tam"]', () => { const c = ls('ferrcfg363'); return !c || !c.tam; }],
    ['[data-fa="col2"]', () => { const c = ls('ferrcfg363'); return !c || c.colunas == null || +c.colunas === 2; }],
    ['[data-fl362pad]', (b) => { const p = ls('flut362'); return !p || !p[b.dataset.fl362pad]; }],
    ['[data-hud366pad]', (b) => vazio(C()[b.dataset.hud366pad])],
    ['[data-pad360]', (b) => !(C().atalhos2D360 || {})[b.dataset.pad360]],
    ['[data-fov374-pad]', () => { const f = C().fov374; return !f || ((+f.v || 72) === 72 && f.modo !== 'horizontal'); }],
    ['#mc-sil-cor288-padrao', () => { const c = C().raycastSilCor288; return vazio(c) || igual(c, { comum: '#00aaff', coletavel: '#00ff66', danificado: '#ff3333' }); }],
    ['#mc-luzambiente-reset', () => igual(C().luzAmbienteIntensidade, 1) && igual(C().luzAmbienteCor, '#ffffff')],
    ['#mc-trena3d-restaurar-padroes', () => cfgFabrica(Object.keys((MC() && MC().DEFAULTS) || {}).filter((k) => k.indexOf('trena3D') === 0))],
    ['#mc-origem-reset', () => { const o = C().origemObjetos; return vazio(o) || igual(o, (window.OrigemObj && OrigemObj.PADRAO) || { x: 'centro', y: 'base', z: 'centro' }); }],
    ['.docapp-area [data-a="fabrica"]', () => vazio(C().dicasPessoais348)],
    ['[data-rest]', (b) => regiaoIntacta(b.dataset.rest)],
    ['[data-b="pad"]', (b) => !!b._fab375 && b._fab375()],
    ['.be-reset', () => vazio(ls('barras2d335'))],
    ['[data-k="devolver"]', () => vazio(ls('soltos365'))],
    ['#porta-cor-reset, #janela-cor-reset', (b) => b.dataset.semcor375 === '1'],
    ['#st-icones-reset', () => icones === true],
  );
  let icones = null; const lerIcones = () => { try { Promise.resolve(window.DB && DB.getSetting && DB.getSetting('iconesSvgAliases', {})).then((v) => { icones = vazio(v); }, () => { icones = null; }); } catch (e) { icones = null; } };
  function regiaoIntacta(r) {
    const E = ls('espelhos362') || [], O = ls('ocultos362') || [], B = ls('barras2d335') || {}, S = ls('soltos365') || {}, BE = window.BotoesEspelho362;
    if (r === 'rodape' && !vazio(ls('rodape366'))) return false; if (r === 'cabecalho' && !vazio(ls('desc363'))) return false;
    if (vazio(E) && vazio(O) && vazio(B) && vazio(S)) return r !== 'tudo' || (vazio(ls('rodape366')) && vazio(ls('desc363')));
    if (r === 'tudo') return false;
    /* há mudança em alguma barra: só a da região acende este botão (sem como saber a região → aceso) */
    if (!BE || !BE.regiaoDeLugar) return false; if (!vazio(O) || !vazio(B)) return false;
    return !E.some((e) => BE.regiaoDeLugar(e.lugar) === r);
  }

  const css = document.createElement('style');
  css.textContent = 'button.fab375{opacity:.42!important;cursor:default!important;filter:saturate(.3)}'; (document.head || document.documentElement).appendChild(css);
  const NOTA = 'Já está como de fábrica';
  function aplicar(b, sim) {
    if (sim) { if (b.dataset.fab375 != null || b.disabled) return; b.dataset.fab375 = b.title || ''; b.title = NOTA + (b.title ? ' — ' + b.title : ''); b.disabled = true; b.classList.add('fab375'); b.setAttribute('aria-disabled', 'true'); }
    else if (b.dataset.fab375 != null) { b.title = b.dataset.fab375; delete b.dataset.fab375; b.disabled = false; b.classList.remove('fab375'); b.removeAttribute('aria-disabled'); }
  }
  function conferir() {
    if (!MC() || !MC()._cache) return 0; let n = 0; if (document.getElementById('st-icones-reset')) lerIcones();
    for (const [sel, fn] of L) { let bs; try { bs = document.querySelectorAll(sel); } catch (e) { continue; }
      for (const b of bs) { let ok = false; try { ok = fn(b) === true; } catch (e) { ok = false; } aplicar(b, ok); if (ok) n++; } }
    return n;
  }
  let t = 0; const logo = () => { if (t) return; t = setTimeout(() => { t = 0; try { conferir(); } catch (e) { /* ignora */ } }, 160); };
  ['click', 'change', 'input', 'keyup', 'pointerup'].forEach((ev) => document.addEventListener(ev, logo, true));
  setInterval(() => { if (!document.hidden) logo(); }, 1200);
  window.Fabrica375 = { regras: L, conferir, igual, lsPadrao };
})();
