/* js/render-config-375.js — [375ª C] Configurações 3D › "🚀 Renderização do cenário": reúne o perfil gráfico, a prioridade (fluidez × coerência), a
 * renderização de superfície (atlas, textura única, só cores, uma chamada de desenho) e o que fazer com os elementos longe da câmera.
 *
 * Pedido (verbatim, prompt-IA melhoria de fps): "seção 'Desempenho e Compatibilidade' com toggles"; (prompt-IA atlas): "seletor 'Renderização de
 * Superfície': Padrão (Cache) | Texture Atlas + Mesclagem | Textura Única + Cores | Somente Cores (Ultra FPS)" e o indicador do que foi poupado.
 * Só interface: quem faz o trabalho são superficie-375.js e longe-375.js. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.RenderConfig375) return;
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]));
  const op = (L, v) => L.map(([a, t, d]) => '<option value="' + a + '"' + (a === v ? ' selected' : '') + (d ? ' title="' + esc(d) + '"' : '') + '>' + esc(t) + '</option>').join('');
  const SUP = [['padrao', 'Padrão (cada material separado)'], ['atlas', 'Atlas de texturas + malhas juntas'], ['unica', 'Textura única + cores'], ['cores', 'Somente cores (mais fps)']];
  const CH = [['juntas', 'Tudo o que está parado em uma chamada (o que se mexe e os vidros à parte)'], ['uma', 'Uma única chamada para o cenário inteiro']];
  const LG = [['auto', 'Malha reduzida pelo tamanho na tela (padrão)'], ['caixas', 'Caixas simples da cor do objeto'], ['impostores', 'Impostores (caixa com as 6 vistas do objeto)'], ['desligado', 'Desligado: malha completa, sem simplificação']];
  const est = 'display:flex;flex-direction:column;gap:3px;margin-top:8px';
  function html() {
    const P = window.PerfilGrafico375, R = window.Prioridade375, s = Superficie375.cfg(), l = Longe375.cfg(), pf = P.atual();
    return '<style>#mc-render375,.render375{font-size:13px}#mc-render375 .d,.render375 .d{font-size:12px;opacity:.75;line-height:1.35}#mc-render375 select,#mc-render375 input[type=number]{font-size:13px}.render375 select,.render375 input[type=number]{font-size:12px}</style><summary><b>🚀 Renderização do cenário</b></summary>'
      + '<div style="' + est + '"><b>🎛️ Perfil gráfico</b><div style="display:flex;gap:4px;flex-wrap:wrap">'
      + [['auto', '🤖 Automático', 'Escolhe pelo que o navegador usa para desenhar: com placa de vídeo, Equilibrado; por software, Compatibilidade.']].concat(Object.keys(P.PERF).map((k) => [k, P.PERF[k].nome, P.PERF[k].d])).map(([k, n, d]) => '<button type="button" class="btn sm' + (pf === k ? '' : ' secondary') + '" data-perfil="' + k + '" title="' + esc(d) + '">' + esc(n) + '</button>').join('')
      + '<button type="button" class="btn sm secondary" data-perfil-voltar title="Volta às opções de antes do primeiro perfil aplicado"' + (pf === 'nenhum' ? ' disabled style="opacity:.45"' : '') + '>↩️ Voltar ao que era</button></div><span class="d" data-desc-perfil></span></div>'
      + '<label class="field" style="' + est + '" title="Vale para a montagem do cenário em segundo plano, para a pré-carga e para quem sai primeiro quando um limite por quadro é atingido."><span class="lbl">Prioridade</span><select data-r="pri">' + op(Object.keys(R.PRI).map((k) => [k, R.PRI[k].nome]), R.atual()) + '</select><span class="d" data-desc-pri>' + esc(R.PRI[R.atual()].d) + '</span></label>'
      + '<label class="field" style="' + est + '"><span class="lbl">Renderização de superfície</span><select data-r="sup">' + op(SUP, s.modo) + '</select><span class="d">Atlas: as texturas viram ladrilhos de uma imagem só. Textura única: a mesma textura neutra, com a cor média de cada material. As sombras em tempo real ficam desligadas nestes modos.</span></label>'
      + '<div data-w="sup" style="display:flex;flex-direction:column;gap:4px;margin:4px 0 0 14px"><label style="display:flex;flex-direction:column;gap:2px">Chamadas de desenho <select data-r="ch">' + op(CH, s.chamada) + '</select></label>'
      + '<label style="display:flex;gap:6px;align-items:center" title="Escurece um pouco as faces verticais junto ao piso (0,75) até 60 cm de altura (1,0): dá volume sem custar nada por quadro."><input type="checkbox" data-r="ao"' + (s.ao !== false ? ' checked' : '') + '> Sombra falsa junto ao piso</label></div>'
      + '<label class="field" style="' + est + '"><span class="lbl">Elementos longe da câmera</span><select data-r="lg">' + op(LG, l.modo) + '</select></label>'
      + '<label data-w="lg" style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin:4px 0 0 14px" title="A partir desta distância os objetos viram caixas ou impostores. Pode ser de poucos metros. Paredes, pisos, telhados, escadas e vias continuam com a malha.">A partir de (m) <input type="number" data-r="dist" min="2" max="2000" step="1" value="' + l.dist + '" style="width:84px"></label>'
      /* [379ª] "As peças não podem desaparecer; longe, usar caixas ou imagens simples, com distância configurável." */
      + '<label data-w="lim" style="display:flex;gap:6px;align-items:center;margin:4px 0 0 14px" title="Quando o que está à vista passa do limite de triângulos ou de chamadas por quadro, os objetos mais distantes são desenhados como caixas da cor deles, a partir da distância que couber no limite (nunca a menos de 8 m). Desligado: os que não cabem ficam sem ser desenhados. Vale no modo “Malha reduzida pelo tamanho na tela”; com a célula única não se aplica, porque ela junta o cenário numa chamada só."><input type="checkbox" data-r="cxlim"' + (l.caixasNoLimite !== false ? ' checked' : '') + '> Passou do limite por quadro: os mais distantes viram caixas (em vez de não aparecer)</label>'
      + '<label style="' + est + '" title="Vale para as texturas do cenário. Menos filtro = menos leitura de textura por pixel (pesa no desenho por software)."><span class="lbl">Filtro das texturas</span><select data-r="filtro">' + op([['original', 'De cada textura (padrão)'], ['4', 'Anisotropia até 4×'], ['2', 'Anisotropia até 2×'], ['1', 'Sem anisotropia'], ['rapido', 'Rápido (sem anisotropia e sem mipmaps)']], String(Ritmo375.cfg().filtro)) + '</select></label>'
      + '<label style="' + est + '" title="Update(dt) dos componentes Script. O dt vem somado: a velocidade não muda, só a quantidade de passos."><span class="lbl">Scripts dos objetos</span><select data-r="scripts">' + op([['0', 'A cada quadro (padrão)'], ['30', '30 vezes por segundo'], ['20', '20 vezes por segundo'], ['10', '10 vezes por segundo']], String(Ritmo375.cfg().scripts)) + '</select></label>'
      + '<label style="' + est + '" title="De quanto em quanto tempo o texto do F8 (fps, chamadas, triângulos) é refeito."><span class="lbl">Informações na tela (F8)</span><select data-r="info">' + op([['100', '10 vezes por segundo'], ['250', '4 vezes por segundo (padrão)'], ['500', '2 vezes por segundo'], ['1000', '1 vez por segundo']], String(Ritmo375.cfg().info)) + '</select></label>'
      + '<div data-vivo style="margin-top:8px;font-family:ui-monospace,monospace;font-size:12px;opacity:.9;white-space:pre-wrap"></div>';
  }
  function dim(d) { const s = Superficie375.cfg(), l = Longe375.cfg(), f = (w, on) => { const e = d.querySelector('[data-w="' + w + '"]'); if (!e) return; e.style.opacity = on ? '' : '.45'; e.querySelectorAll('input,select').forEach((i) => { i.disabled = !on; }); }; f('sup', s.modo !== 'padrao'); f('lg', l.modo === 'caixas' || l.modo === 'impostores'); f('lim', l.modo === 'auto' && s.modo === 'padrao' && !(window.CelulaUnica378 && CelulaUnica378.ativa())); }
  function vivo(d) {
    const c9 = !!(window.CelulaUnica378 && CelulaUnica378.ativa()); if (d._cel9 !== c9) { d._cel9 = c9; dim(d); }   /* [379ª] ligar ou desligar a célula única muda o que se aplica */
    const e = d.querySelector('[data-vivo]'); if (!e || !d.offsetParent) return; const V = window.View3D; if (!V || !V._engine) { e.textContent = ''; return; }
    const a = Superficie375.est, b = Longe375.est, i = V._engine.renderer && V._engine.renderer.info, L = []; if (i && i.render.calls <= 2 && i.render.triangles <= 4) { if (secao.ult) L.push(secao.ult); } else /* com o 3D parado atrás da janela só a cópia da tela é desenhada: fica o último quadro de verdade */ if (i) L.push(secao.ult = 'No último quadro: ' + i.render.calls + ' chamadas · ' + Math.round(i.render.triangles).toLocaleString('pt-BR') + ' triângulos · ' + (i.programs ? i.programs.length : 0) + ' programas');
    if (Superficie375.cfg().modo !== 'padrao') L.push('Superfícies juntas: ' + a.membros + ' malhas em ' + a.faixas + ' de ' + a.celulas + ' células · ' + a.texturas + ' texturas no atlas · ' + String(a.mb).replace('.', ',') + ' MB' + (a.montando ? ' · montando…' : '') + (a.multiDraw === false ? '\n   (este navegador não tem WEBGL_multi_draw: uma chamada por célula à vista)' : ''));
    const cel = window.CelulaUnica378 && CelulaUnica378.ativa(V._engine), lj = Longe375.cfg();
    if (cel) { if (lj.modo !== 'auto') L.push(lj.modo === 'desligado' ? 'Longe: a célula única desenha a malha completa a qualquer distância' : 'Longe: com a célula única, a partir de ' + lj.dist + ' m cada peça usa o nível mais simples dela, sem chamada a mais'); }   /* [379ª] */
    else if (lj.modo === 'auto' && Longe375.distAuto && Longe375.distAuto() != null) L.push('Longe: no limite por quadro, a partir de ' + Math.round(Longe375.distAuto()) + ' m os objetos são caixas (' + b.longe + ' de ' + b.objetos + ')');   /* [379ª] */
    else if (Longe375.ativo()) L.push('Longe: ' + b.longe + ' de ' + b.objetos + ' objetos simplificados' + (b.modelos ? ' · ' + b.modelos + ' modelos fotografados' : ''));
    e.textContent = L.join('\n');
  }
  function sinc(d) { const f = document.activeElement; if (f && d.contains(f) && /INPUT|SELECT/.test(f.tagName)) return; const k = JSON.stringify([C0().superficie375, C0().longe375, C0().prioridade375, (C0().perfilGrafico375 || {}).id, C0().ritmo375]); if (d._k === k) return; d._k = k; d.innerHTML = html(); dim(d); }
  const aviso = (t) => { try { Utils.toast(t, { duration: 4000 }); } catch (e) { /* ignora */ } };
  function reconstruir() { try { const V = window.View3D; if (V && V._engine && V._rebuildScene) V._rebuildScene(); } catch (e) { /* 3D fechado */ } }
  function secao() {
    const ref = document.getElementById('mc-sec-shaders-oclusao'); let d = document.getElementById('mc-render375'); if (!ref) return; if (d) { sinc(d); vivo(d); return; }
    d = document.createElement('details'); d.id = 'mc-render375'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(96,165,250,.55);border-radius:8px'; ref.parentNode.insertBefore(d, ref); ligar(d);
  }
  /* [375ª D] a mesma seção também aparece na janela ⚡ Desempenho (mesmos dados, dois acessos) */
  function ligar(d) {
    sinc(d);
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.addEventListener('change', async (e) => {
      const k = e.target.dataset.r, v = e.target.value; if (!k) return; const s = Object.assign({}, Superficie375.cfg()), l = Object.assign({}, Longe375.cfg()), lg0 = l.modo;
      if (k === 'pri') { await Prioridade375.aplicar(v); d.querySelector('[data-desc-pri]').textContent = Prioridade375.PRI[v].d; }
      else if (k === 'sup' || k === 'ch') { s[k === 'sup' ? 'modo' : 'chamada'] = v; await MapConfig.set({ superficie375: s }); }
      else if (k === 'ao') { s.ao = e.target.checked; await MapConfig.set({ superficie375: s }); }
      else if (k === 'lg') { l.modo = v; await MapConfig.set({ longe375: l }); if ((v === 'desligado') !== (lg0 === 'desligado')) { try { LOD351.refazer(); LodAberturas375.refazerTudo(); } catch (er) { /* ignora */ } } }
      else if (k === 'cxlim') { l.caixasNoLimite = e.target.checked; await MapConfig.set({ longe375: l }); }
      else if (k === 'dist') { l.dist = Math.max(2, +v || 40); e.target.value = l.dist; await MapConfig.set({ longe375: l }); }
      else if (k === 'filtro' || k === 'scripts' || k === 'info') { const r = Ritmo375.cfg(); r[k] = k === 'filtro' ? v : +v; await MapConfig.set({ ritmo375: r }); }
      dim(d);
    });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-perfil],[data-perfil-voltar]'); if (!b) return; e.preventDefault();
      if (b.dataset.perfil) { const r = await PerfilGrafico375.aplicar(b.dataset.perfil); aviso('Perfil aplicado: ' + PerfilGrafico375.PERF[r].nome); } else { await PerfilGrafico375.voltar(); aviso('As opções de antes do perfil voltaram.'); }
      try { const m = MapConfig, modal = d.closest('.mapconfig-modal') || d.closest('.modal-backdrop') || d.closest('.modal-sheet') || document; if (m._presetSincronizarUI) m._presetSincronizarUI(modal, m._cache); } catch (er) { /* ignora */ }
      b.blur(); sinc(d); reconstruir();
    });
  }
  setInterval(() => { try { if (window.Superficie375 && window.Longe375 && window.MapConfig) secao(); } catch (e) { /* ignora */ } }, 700);
  window.RenderConfig375 = { secao, ligar, atualizar: (d) => { sinc(d); vivo(d); } };
})();
