/* =====================================================================================================================
 * js/config-dependencias.js — [324ª rodada, 02/11/2026] OPÇÕES QUE DEPENDEM DE OUTRAS: ESMAECIDAS E DESABILITADAS (window.ConfigDependencias)
 *
 * Pedido verbatim: "Verifique todas as dependências entre as opções. As opções dependentes devem ficar esmaecidas e desabilitadas."
 *
 * As relações do corte (js/config3d-relacoes-corte.js, 300ª) já marcavam ⛔ "inativa" e só esmaeciam; agora também desabilitam. Esta lista
 * cobre as outras dependências das Configurações 2D/3D (sub-opções que só valem com uma opção "mãe" ligada/escolhida): cada linha
 * dependente fica com opacidade reduzida, os campos dela ficam desabilitados e o title explica de quem depende. Ao mudar a opção mãe, tudo
 * é reavaliado na hora (antes de gravar). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const on = (id) => (s) => { const e = s.querySelector('#' + id); return !!(e && e.checked); };
  const val = (id, f) => (s) => { const e = s.querySelector('#' + id); return !!(e && f(e.value)); };
  /* [ids dependentes], id da mãe (para escutar), condição, nome legível */
  const DEPS = [
    [['mc-dentro325-voando'], 'mc-dentro325', on('mc-dentro325'), '"Olhar por dentro dos objetos" ligado'],
    [['mc-adapt-neblina'], 'mc-adapt-dist', on('mc-adapt-dist'), '"5. Distância de renderização" (campo adaptativo)'],
    [['mc-neblina-horizonte', 'mc-neblina-limite292'], 'mc-neblina-3d', on('mc-neblina-3d'), '"Neblina no Ver em 3D"'],
    [['mc-neblina-inicio378'], 'mc-neblina-limite292', on('mc-neblina-limite292'), '"Neblina marca o limite da cena"'],
    [['mc-minimapa-formato', 'mc-minimapa-girar', 'mc-minimapa-pos', 'mc-minimapa-raio', 'mc-minimapa-tam'], 'mc-minimapa-ativo', on('mc-minimapa-ativo'), '"Minimapa" ligado'],
    [['mc-raycast-precision', 'mc-raycast-style'], 'mc-raycast-on', on('mc-raycast-on'), '"Raycast" ligado'],
    [['mc-trena3d-snap'], 'mc-trena3d-snap-on', on('mc-trena3d-snap-on'), '"Snap da trena" ligado'],
    [['mc-trena3d-label-raio'], 'mc-trena3d-label-raio-ativo', on('mc-trena3d-label-raio-ativo'), '"Só perto do personagem" ligado'],
    [['mc-trena3d-ponto-medio-cor'], 'mc-trena3d-ponto-medio-ativo', on('mc-trena3d-ponto-medio-ativo'), '"Mostrar o ponto médio" ligado'],
    [['mc-trena3d-grade-snap-cor', 'mc-trena3d-grade-snap-espessura', 'mc-trena3d-grade-snap-gap', 'mc-trena3d-grade-snap-preview'], 'mc-trena3d-grade-snap', on('mc-trena3d-grade-snap'), '"Grade de snap (ladrilho)" ligada'],
    [['mc-trena3d-guia-grade-apos-1-ponto', 'mc-trena3d-guia-grade-cor-linha', 'mc-trena3d-guia-grade-cor-texto', 'mc-trena3d-guia-grade-finalizada', 'mc-trena3d-guia-grade-label-visivel', 'mc-trena3d-guia-grade-no-2-ponto', 'mc-trena3d-guia-grade-preview'], 'mc-trena3d-guia-grade', on('mc-trena3d-guia-grade'), '"Guia da grade" ligada'],
    [['mc-objeto-snap-grade-tam'], 'mc-objeto-snap-grade-on', on('mc-objeto-snap-grade-on'), '"Encaixar na grade" (objetos) ligado'],
    [['mc-parede-snap-grade-tam'], 'mc-parede-snap-grade-on', on('mc-parede-snap-grade-on'), '"Encaixar na grade" (paredes) ligado'],
    [['mc-parede-snap-angulo-inc'], 'mc-parede-snap-angulo', on('mc-parede-snap-angulo'), '"Encaixar no ângulo" ligado'],
    [['mc-porta-snap-modificador', 'mc-porta-snap-modificador-inverter'], 'mc-porta-snap-on', on('mc-porta-snap-on'), '"Snap de porta/janela" ligado'],
    [['mc-limite-frame-valor'], 'mc-limite-frame-ativo', on('mc-limite-frame-ativo'), '"Limitar objetos renderizados por quadro"'],
    [['mc-limite-dc'], 'mc-limite-dc-ativo', on('mc-limite-dc-ativo'), '"Limitar chamadas de desenho por quadro"'],
    [['mc-d2-limiar', 'mc-d2-afastar', 'mc-d2-aproximar', 'mc-d2-suav', 'mc-d2-refino', 'mc-d2-final'], 'mc-d2-cache', on('mc-d2-cache'), '"Quadro em cache durante o movimento"'],
    [['mc-d2-criterio', 'mc-d2-excedente'], 'mc-d2-limite', val('mc-d2-limite', (v) => +v > 0), 'um "Limite de objetos desenhados por quadro" maior que 0'],
  ];
  function linhaDe(el) { return el && (el.closest('label.radio-opt, label.field, .field, label') || el); }
  function css() {
    if (document.getElementById('cfgdep324-css')) return; const s = document.createElement('style'); s.id = 'cfgdep324-css';
    s.textContent = '.cfgdep324-off{opacity:.45!important;filter:saturate(.4)}.cfgdep324-off input,.cfgdep324-off select,.cfgdep324-off button{cursor:not-allowed}';
    document.head.appendChild(s);
  }
  function aplicar(modal) {
    if (!modal) return; css();
    const grupos = DEPS.map(([ids, mae, cond, nome]) => ({ linhas: ids.map((id) => modal.querySelector('#' + id)).filter(Boolean).map((el) => ({ el, linha: linhaDe(el) })), mae: modal.querySelector('#' + mae), cond, nome })).filter((g) => g.mae && g.linhas.length);
    const avaliar = () => grupos.forEach((g) => {
      const ok = g.cond(modal);
      g.linhas.forEach(({ el, linha }) => {
        if (linha._titulo324 === undefined) linha._titulo324 = linha.title || '';
        linha.classList.toggle('cfgdep324-off', !ok);
        (linha === el ? [el] : [...linha.querySelectorAll('input,select,button,textarea')]).forEach((i) => { if (i !== g.mae) i.disabled = !ok; });
        linha.title = ok ? linha._titulo324 : (linha._titulo324 ? linha._titulo324 + '\n\n' : '') + '⛔ Desabilitada: depende de ' + g.nome + '.';
      });
    });
    const maes = new Set(grupos.map((g) => g.mae));
    maes.forEach((m) => { m.addEventListener('change', avaliar); m.addEventListener('input', avaliar); });
    avaliar();
    /* [375ª D] "o campo 'Limitar chamadas de desenho por quadro' fica habilitado, embora o campo 'Limite de chamadas de desenho por quadro' fique
       esmaecido" — CAUSA: esta tabela só reavaliava quando a própria caixa era clicada; quando a caixa era marcada por código ("Aplicar os limites
       sugeridos", cartões, ⚡ Desempenho) a linha continuava esmaecida e o campo travado. Agora reavalia também a cada mudança gravada. */
    if (window.MapConfig && MapConfig.onChange) { const f = () => { if (modal.isConnected) setTimeout(avaliar, 320); else if (MapConfig.offChange) MapConfig.offChange(f); }; MapConfig.onChange(f); }
  }
  window.ConfigDependencias = { aplicar, DEPS };
})();
