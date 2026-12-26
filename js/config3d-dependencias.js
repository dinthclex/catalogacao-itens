/* js/config3d-dependencias.js — [336ª] nas Configurações 3D, a opção que depende de outra fica ESMAECIDA E DESATIVADA quando a outra está
 * desligada (window.Config3DDependencias336).
 *
 * Pedido (verbatim): "As opções devem ser coerentes. Se o campo 'Takes de' estiver com a opção 'Só o cenário atual' marcada, então, a opção
 * 'Trocar de mapa com fade para preto' deve ficar esmaecida e desativada, pois não haverá troca de mapa. Faça uma verificação nas opções das
 * 'configurações 3D' e veja se outras situações desse tipo estão acontecendo. Se uma opção depende de outra para poder ser ativada, senão
 * sim e a opção estiver desativado, então, todas as dependentes dela devem ficar esmaecidas e desabilitadas."
 *
 * VERIFICAÇÃO (as 340 opções das Configurações 3D, t/t336-cfg3d.js): já tratavam isso o FPS alvo (adaptativos), o limite de chamadas, os
 * objetos pequenos só de perto, o reflexo do espelho, as pontas soltas das paredes e o minimapa. Faltavam as regras abaixo — a tabela REGRAS é
 * a lista completa; cada regra diz QUEM depende de QUÊ e o motivo, mostrado no título da opção e numa linha amarela. Vale na hora (o valor na
 * tela, antes de gravar) e a cada troca. Nada muda no que está gravado: a opção só fica travada enquanto não faz efeito.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  /* v.on(id) = checkbox marcado (sem o campo: undefined) · v.val(id) = valor do select/campo */
  const REGRAS = [
    /* 🎬 Tela de espera */
    { ids: ['mc-te285-mapas'], se: (v) => v.val('mc-te285-fonte') === 'atual' && 'Takes de "Só o cenário atual": não há troca de mapa' },
    { ids: ['mc-te285-min', 'mc-te337-qualquer'], se: (v) => v.on('mc-te285-ocioso') === false && 'depende de "Depois de um tempo parado, mostrar takes do cenário"' },
    { ids: ['mc-te285-fonte', 'mc-te285-take', 'mc-te286-mov', 'mc-te286-vel', 'mc-te286-parado', 'mc-te285-takes', 'mc-te285-mapas', 'mc-te336-desempenho', 'mc-te336-dentro', 'mc-te336-salas'], se: (v) => v.val('mc-te285-modo') !== 'cinematica' && v.on('mc-te285-ocioso') === false && 'sem tela de espera: "Tela de abertura" está em "janela Modo de operação" e "Depois de um tempo parado" está desligado' },
    { ids: ['mc-te286-vel'], se: (v) => v.val('mc-te286-mov') !== 'carrossel' && 'só no movimento "Carrossel"' },
    { ids: ['mc-te285-take', 'mc-te285-takes'], se: (v) => v.val('mc-te286-mov') === 'carrossel' && 'no carrossel a câmera percorre todos os pontos numa volta (troca de mapa a cada volta)' },
    { ids: ['mc-te336-salas'], se: (v) => v.on('mc-te336-dentro') === false && 'depende de "Passadas por dentro das construções"' },
    /* 🌦️ Tempo e clima — chuva */
    { ids: ['mc-chuva-gotas336', 'mc-chuva-cort336', 'mc-chuva-resp336'], se: (v) => v.on('mc-chuva-gpu336') === false && 'depende de "Chuva na GPU" (a chuva de antes não tem cortinas nem respingos)' },
    /* 🧊 Setorização automática */
    { ids: ['mc-setor-viz'], se: (v) => v.on('mc-setor-auto') === false && 'depende de "Setorizar o mapa todo automaticamente"' },
    /* Raycasting / silhueta */
    { ids: ['mc-raycast-style', 'mc-raycast-precision'], se: (v) => v.on('mc-raycast-on') === false && 'depende de "Mostrar destaque do raycasting"' },
    { ids: ['mc-sil-cores285', 'mc-sil-trac285', 'mc-sil-esp285', 'mc-sil-pulsar287'], se: (v) => (v.on('mc-raycast-on') === false && 'depende de "Mostrar destaque do raycasting"') || (v.val('mc-raycast-style') !== 'silhueta' && 'só com o estilo "Silhueta pontilhada"') },
    { ids: ['mc-sil-cor288-comum', 'mc-sil-cor288-coletavel', 'mc-sil-cor288-danificado', 'mc-sil-cor288-padrao'], se: (v) => (v.on('mc-raycast-on') === false && 'depende de "Mostrar destaque do raycasting"') || (v.val('mc-raycast-style') !== 'silhueta' && 'só com o estilo "Silhueta pontilhada"') || (v.on('mc-sil-cores285') === false && 'depende de "Silhueta: cor pelo estado do objeto"') },
    /* Desempenho 3D */
    { ids: ['mc-res-custom3d-w', 'mc-res-custom3d-h', 'mc-res-custom3d-fit'], se: (v) => v.val('mc-res-mode') !== 'custom' && 'só com "Resolução de renderização" = personalizada' },
    /* [337ª] "o campo 'Distância de renderização' não consegue ser alterado ('só com a distância personalizada')". As regras do campo personalizado da distância
     *  e do limite de FPS saíram: o campo fica no MESMO rótulo do select que o controla, e travar o rótulo travava o próprio select (autotrava). Esses campos
     *  já ficam escondidos fora do "Personalizada…". */
    { ids: ['mc-mon-dither'], se: (v) => v.on('mc-mon-lod') === false && 'depende de "Níveis de detalhe (LOD)"' },
    { ids: ['mc-mon-pomq'], se: (v) => v.on('mc-mon-pom') === false && 'depende de "Relevo da pedra de perto (POM)"' },
    { ids: ['mc-nan-px', 'mc-nan-fade', 'mc-nan-mem', 'mc-nan-ver'], se: (v) => v.on('mc-nan') === false && 'depende de "Monumentos e estádios em pedaços com níveis"' },
    { ids: ['mc-limite-frame-valor'], se: (v) => v.on('mc-limite-frame-ativo') === false && 'depende de "Limitar objetos renderizados por quadro"' },
    { ids: ['mc-objeto-chunk-tam', 'mc-modo-vis', 'mc-chunks-ativos', 'mc-chunk3d', 'mc-precarga290-on'], se: (v) => v.val('mc-objeto-render-modo') !== 'chunk' && 'só com o corte "Por setor/chunk"' },
    { ids: ['mc-raio-chunks', 'mc-raio-grande', 'mc-raio-cabos'], se: (v) => (v.val('mc-objeto-render-modo') !== 'chunk' && 'só com o corte "Por setor/chunk"') || (v.on('mc-chunks-ativos') === false && 'depende de "Só os chunks ativos com tudo"') },
    /* [378ª] cabos no 3D (js/cabos-simples-378.js) */
    { ids: ['mc-raio-cabos'], se: (v) => ['fita', 'traco'].indexOf(v.val('mc-cabos378-aspecto')) >= 0 && 'só com o desenho detalhado dos cabos (seção "Cabos no 3D"): no simples eles somem sozinhos quando ficariam mais finos que 1/10 de pixel' },
    { ids: ['mc-cabos378-plugues'], se: (v) => ['traco', 'tubo'].indexOf(v.val('mc-cabos378-aspecto')) >= 0 && 'só no desenho em fita' },
    { ids: ['mc-cabos378-embutidos'], se: (v) => v.val('mc-cabos378-aspecto') === 'tubo' && 'só nos desenhos simples' },
    { ids: ['mc-orbes378-mira', 'mc-orbes378-portas', 'mc-orbes378-grudar', 'mc-orbes378-tam', 'mc-orbes378-alcance'], se: (v) => !v.on('mc-orbes378-ligado') && 'só com os orbs no cabo selecionado ligados' },
    { ids: ['mc-cabos378-selecionado'], se: (v) => v.val('mc-cabos378-aspecto') === 'tubo' && 'no desenho detalhado todos os cabos já aparecem inteiros' },
    { ids: ['mc-chunk-alt'], se: (v) => (v.val('mc-objeto-render-modo') !== 'chunk' && 'só com o corte "Por setor/chunk"') || (v.on('mc-chunk3d') === false && 'depende de "Blocos em 3D"') },
    { ids: ['mc-precarga290-raio', 'mc-precarga290-margem', 'mc-precarga290-atraso', 'mc-precarga290-trocas', 'mc-precarga290-gpu'], se: (v) => (v.val('mc-objeto-render-modo') !== 'chunk' && 'só com o corte "Por setor/chunk"') || (v.on('mc-precarga290-on') === false && 'depende de "Pré-carregar setores"') },
    { ids: ['mc-hlod-cel'], se: (v) => v.on('mc-hlodRaiz') === false && 'depende de "Ao longe, paredes, portas, janelas e objetos grandes fundidos" (HLOD)' },
    { ids: ['mc-raio-logica', 'mc-orc-logica'], se: (v) => v.on('mc-logica-chunks') === false && 'depende de "Lógica só nos chunks ativos"' },
    { ids: ['mc-carga-perto375', 'mc-carga-perto375-m'], se: (v) => v.on('mc-carga') === false && 'depende de "Carregar só até a distância de corte"' },
    { ids: ['mc-descarga'], se: (v) => v.on('mc-carga') === false && 'depende de "Carregar só até a distância de corte"' },
    { ids: ['mc-jardinagem-dia'], se: (v) => v.val('mc-jardinagem-nivel') === 'desligado' && 'a jardinagem está desligada' },
    { ids: ['mc-montagem-intervalo'], se: (v) => v.on('mc-montagem-periodica') === false && 'depende de "Periodicamente"' },
    { ids: ['mc-montagem-passo'], se: (v) => v.on('mc-montagem-mover') === false && 'depende de "Ao mover-se"' },
    /* Paredes / medidas / olhar por dentro */
    { ids: ['mc-trena-dist292', 'mc-trena-lod292'], se: (v) => v.on('mc-medidas3d289') === false && 'depende de "Desenhar as medidas na cena 3D"' },
    { ids: ['mc-dentro325-voando', 'mc-luz-dentro327'], se: (v) => v.on('mc-dentro325') === false && 'depende de "Mostrar o lado de dentro quando a câmera entra num objeto"' },
    /* Item associado */
    { ids: ['mc-atravesparedes-dourado'], se: (v) => v.on('mc-destaque-extra-dourado-3d') === false && 'depende de "Anel dourado"' },
    { ids: ['mc-atravesparedes-raio'], se: (v) => v.on('mc-destaque-extra-raio-3d') === false && 'depende de "Raio azul"' },
    /* Debug */
    { ids: ['mc-debug-efeito', 'mc-debug-efeito-cor', 'mc-debug-efeito-forca', 'mc-debug-legenda', 'mc-debug-setores', 'mc-debug-visao-corte', 'mc-debug-visao-corte-2d', 'mc-debug-setores-edit', 'mc-debug-chunksCaixas'], se: (v) => v.on('mc-debug-modo-ativo') === false && 'depende de "Ativar modo Debug"' },
    { ids: ['mc-debug-efeito-cor', 'mc-debug-efeito-forca'], se: (v) => v.val('mc-debug-efeito') === 'nenhum' && 'o efeito do Debug está em "nenhum"' },
    /* Parede (desenho no 3D) */
    { ids: ['mc-parede-snap-grade-tam'], se: (v) => v.on('mc-parede-snap-grade-on') === false && 'depende de "Snap magnético de grade"' },
    { ids: ['mc-parede-snap-angulo-inc'], se: (v) => v.on('mc-parede-snap-angulo') === false && 'depende de "Travamento de ângulos"' },
    /* Objetos */
    { ids: ['mc-porta-snap-modificador', 'mc-porta-snap-modificador-inverter'], se: (v) => v.on('mc-porta-snap-on') === false && 'depende de "Travar no centro do bloco"' },
    { ids: ['mc-objeto-snap-grade-tam', 'mc-objeto-snap-modificador', 'mc-objeto-snap-modificador-inverter'], se: (v) => v.on('mc-objeto-snap-grade-on') === false && 'depende de "Snap magnético de grade"' },
    /* Trena 3D */
    { ids: ['mc-trena3d-ponto-medio-cor'], se: (v) => v.on('mc-trena3d-ponto-medio-ativo') === false && 'depende de "Mostrar ponto médio da medida"' },
    { ids: ['mc-trena3d-guia-chao-cor-linha', 'mc-trena3d-guia-chao-cor-texto', 'mc-trena3d-guia-chao-label-visivel'], se: (v) => v.on('mc-trena3d-guia-chao-ao-vivo') === false && v.on('mc-trena3d-guia-chao-finalizada') === false && 'a guia rente ao chão está desligada (ao vivo e finalizada)' },
    { ids: ['mc-trena3d-guia-grade-apos-1-ponto', 'mc-trena3d-guia-grade-no-2-ponto', 'mc-trena3d-guia-grade-finalizada', 'mc-trena3d-guia-grade-cor-linha', 'mc-trena3d-guia-grade-cor-texto', 'mc-trena3d-guia-grade-desloc-linha-vertical', 'mc-trena3d-guia-grade-label-visivel'], se: (v) => v.on('mc-trena3d-guia-grade') === false && 'depende de "Mostrar linhas guia até o ladrilho do mundo"' },
    { ids: ['mc-trena3d-grade-snap-cor'], se: (v) => v.on('mc-trena3d-grade-snap') === false && 'depende de "Mostrar gradeado"' },
    { ids: ['mc-trena3d-mostrar-medida-linha-ancora'], se: (v) => v.on('mc-trena3d-continuar-linha-ancora') === false && 'depende de "Continuar desenhando a linha tracejada"' },
  ];

  /* [337ª] o invólucro só é o rótulo inteiro quando o rótulo não tem OUTRO controle (senão a regra travaria o vizinho — ex.: o select que a controla) */
  const CONTROLES = 'input, select, textarea, button';
  function contem(el) {
    const w = el.closest('label.field, label.radio-opt, .radio-opt, label') || el.parentElement;
    if (w && [...w.querySelectorAll(CONTROLES)].some((c) => c !== el && c.type !== 'hidden')) return el;
    return w;
  }
  /* [337ª] Preferências (localStorage 'config3dDep337'): trava = travar as dependentes (padrão: sim); notas = mostrar a linha amarela (padrão: não — o
   *  motivo fica no título da opção, ao passar o mouse). */
  const PREF_CH = 'config3dDep337';
  function pref() { try { return Object.assign({ trava: true, notas: false }, JSON.parse(localStorage.getItem(PREF_CH) || '{}')); } catch (e) { return { trava: true, notas: false }; } }
  function gravarPref(p) { try { localStorage.setItem(PREF_CH, JSON.stringify(p)); } catch (e) { /* ignora */ } }
  function marcar(el, motivo) {
    const w = contem(el); if (!w) return;
    if (motivo && !pref().trava) {
      /* bloqueio desligado: nada é travado, mas o título continua explicando de quem a opção depende */
      if (el.dataset.dep336) marcar(el, null);
      const t = 'Sem efeito agora: ' + motivo + ' (o bloqueio das dependências está desligado — botão ⛓️ no topo das Configurações 3D)';
      if (w.dataset.dep337t !== t) { if (w.dataset.dep336tit == null) w.dataset.dep336tit = w.getAttribute('title') || ''; w.dataset.dep337t = t; w.setAttribute('title', t + (w.dataset.dep336tit ? '\n\n' + w.dataset.dep336tit : '')); }
      return;
    }
    if (!motivo && w.dataset.dep337t) { delete w.dataset.dep337t; if (w.dataset.dep336tit != null && !el.dataset.dep336) { if (w.dataset.dep336tit) w.setAttribute('title', w.dataset.dep336tit); else w.removeAttribute('title'); delete w.dataset.dep336tit; } }
    if (motivo) {
      if (!el.dataset.dep336) { el.dataset.dep336 = el.disabled ? 'ja' : '1'; el.disabled = true; }
      if (!w.classList.contains('dep336') && w.classList.contains('mc-desabilitado')) w.dataset.mcDesabOriginal = '1';
      w.classList.add('mc-desabilitado', 'dep336'); w.style.pointerEvents = 'auto';   /* o title explica mesmo travado */
      const t = 'Desativado: ' + motivo; if (w.dataset.dep336t !== t) { w.dataset.dep336t = t; if (w.dataset.dep336tit == null) w.dataset.dep336tit = w.getAttribute('title') || ''; w.setAttribute('title', t + (w.dataset.dep336tit ? '\n\n' + w.dataset.dep336tit : '')); }
      let n = w === el ? (el.nextElementSibling && el.nextElementSibling.classList.contains('dep336-nota') ? el.nextElementSibling : null) : w.querySelector(':scope > .dep336-nota'); if (!n) { n = document.createElement('span'); n.className = 'dep336-nota'; if (w === el) el.insertAdjacentElement('afterend', n); else w.appendChild(n); } if (n.textContent !== '↳ ' + motivo) n.textContent = '↳ ' + motivo;
    } else if (el.dataset.dep336) {
      if (el.dataset.dep336 === '1') el.disabled = false; delete el.dataset.dep336;
      if (!w.querySelectorAll('[data-dep336]').length) { w.classList.remove('dep336'); if (!w.dataset.mcDesabOriginal) w.classList.remove('mc-desabilitado'); w.style.pointerEvents = ''; const n = w === el ? (el.nextElementSibling && el.nextElementSibling.classList.contains('dep336-nota') ? el.nextElementSibling : null) : w.querySelector(':scope > .dep336-nota'); if (n) n.remove(); if (w.dataset.dep336tit != null) { if (w.dataset.dep336tit) w.setAttribute('title', w.dataset.dep336tit); else w.removeAttribute('title'); } delete w.dataset.dep336t; delete w.dataset.dep336tit; }
    }
  }
  function avaliar(sheet) {
    if (!sheet) return;
    const el = (id) => sheet.querySelector('#' + id);
    const v = { on: (id) => { const e = el(id); return e ? !!e.checked : undefined; }, val: (id) => { const e = el(id); return e ? e.value : undefined; } };
    const motivos = new Map();   /* um campo pode ter várias regras: vale a primeira que trava */
    REGRAS.forEach((r) => { let m = false; try { m = r.se(v); } catch (e) { m = false; } r.ids.forEach((id) => { if (!motivos.has(id) || !motivos.get(id)) motivos.set(id, m || motivos.get(id) || false); }); });
    motivos.forEach((m, id) => { const e = el(id); if (e) marcar(e, m || null); });
  }
  function estilo() { if (document.getElementById('dep336-css')) return; const s = document.createElement('style'); s.id = 'dep336-css'; s.textContent = '.mapconfig-sheet .dep336-nota{display:none;font-size:11px;color:#facc15;margin-top:2px;flex-basis:100%}.mapconfig-sheet.dep337-notas .dep336-nota{display:block}.mapconfig-sheet .dep336{cursor:help}#dep337-trava.off,#dep337-notas.off{opacity:.45;filter:grayscale(1)}#dep337-trava.off{text-decoration:line-through}'; document.head.appendChild(s); }
  /* [337ª] "Coloque, ao lado do cadeado em cima da janela 'configurações 3D', um botão para habilitar/desabilitar esse bloqueio, com ícone intuitivo." e
   *  "As notas das dependências devem ficar controladas por um botão, desativado por padrão. O título deve ficar com a explicação." */
  function botoes(sh) {
    const modal = sh.closest('.modal-backdrop, .modal') || document;
    const ref = modal.querySelector('#mc-toggle-selecionavel') || modal.querySelector('#mc-close-top'); if (!ref) return;
    const p = pref();
    if (!modal.querySelector('#dep337-trava')) {
      const mk = (id, txt) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.id = id; b.style.flex = 'none'; b.textContent = txt; ref.insertAdjacentElement('beforebegin', b); return b; };
      const bt = mk('dep337-trava', '⛓️'), bn = mk('dep337-notas', '💬');
      bt.addEventListener('click', () => { const q = pref(); q.trava = !q.trava; gravarPref(q); estado(); avaliar(sh); });
      bn.addEventListener('click', () => { const q = pref(); q.notas = !q.notas; gravarPref(q); estado(); });
    }
    const estado = () => {
      const q = pref(), bt = modal.querySelector('#dep337-trava'), bn = modal.querySelector('#dep337-notas');
      if (bt) { bt.classList.toggle('off', !q.trava); bt.setAttribute('aria-pressed', q.trava ? 'true' : 'false'); bt.title = q.trava ? 'Bloqueio das dependências LIGADO: a opção que depende de outra desligada fica esmaecida e travada. Clique para desligar (tudo fica editável; o título da opção continua dizendo de quem ela depende).' : 'Bloqueio das dependências DESLIGADO: todas as opções ficam editáveis. Clique para voltar a travar as opções que dependem de outra desligada.'; }
      if (bn) { bn.classList.toggle('off', !q.notas); bn.setAttribute('aria-pressed', q.notas ? 'true' : 'false'); bn.title = q.notas ? 'Notas das dependências VISÍVEIS (linha amarela "↳ depende de…" embaixo da opção travada). Clique para esconder — a explicação continua no título (passe o mouse).' : 'Notas das dependências escondidas (padrão). A explicação fica no título da opção — passe o mouse. Clique para mostrar a linha amarela "↳ depende de…".'; }
      sh.classList.toggle('dep337-notas', !!q.notas);
    };
    estado();
  }
  /** [337ª] Verificação: nenhuma regra pode travar o próprio controle que a decide (o invólucro travado não pode conter um campo lido pela regra). */
  function verificar(sheet) {
    const erros = [];
    REGRAS.forEach((r) => {
      const ctrl = [...String(r.se).matchAll(/v\.(?:on|val)\('([^']+)'\)/g)].map((m) => m[1]);
      r.ids.forEach((id) => { const e = sheet.querySelector("#" + id); if (!e) return; const w = contem(e) || e; ctrl.forEach((c) => { const ce = sheet.querySelector('#' + c); if (ce && (ce === e || (w !== e && w.contains(ce)))) erros.push(id + ' ⟵ ' + c); }); });
    });
    return erros;
  }
  /* liga em cada folha das Configurações 3D (e reavalia a cada mudança) */
  setInterval(() => {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      estilo();
      botoes(sh);
      if (!sh._dep336) { sh._dep336 = true; ['change', 'input'].forEach((ev) => sh.addEventListener(ev, () => setTimeout(() => avaliar(sh), 0), true)); }
      avaliar(sh);
    });
  }, 700);
  window.Config3DDependencias336 = { REGRAS, avaliar, verificar, pref };
})();
