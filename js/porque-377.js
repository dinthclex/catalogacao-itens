/* js/porque-377.js — [377ª rodada, lote 2] "❔ POR QUE ESTÁ ASSIM", NA JANELA DE PROPRIEDADES (window.Porque377)
 *
 * Pedido (verbatim): "Sobre todos os objetos, na janela de propriedades de cada objeto, deve aparecer o porquê de ele poder estar sendo exibido de um jeito
 * diferente. Deve explicar que é por causa de alguma configuração aplicada, textura, estar na lista da seção '📉 Nível de detalhe dos objetos (LOD)' ou outra
 * configuração."
 *
 * COMO FUNCIONA: motivos(entidade, tipo) pergunta a cada sistema que muda a aparência se ele está agindo NESTE objeto agora — nível de detalhe
 * (repoligonador, lista do LOD, modelo de gabinete), textura e cor próprias, e as Configurações 3D que valem para o cenário todo. Cada motivo diz o que
 * mudou, de onde vem e traz o botão que leva até lá. Sem motivo nenhum, a seção diz que ele aparece como o modelo original.
 * Aparece em objetos, portas, janelas e paredes, no 2D e no 3D. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Porque377) return;
  const C = () => (window.MapConfig && MapConfig._cache) || {}, esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]));
  const no3D = () => { const V = window.View3D; return !!(V && V._running && V._container && V._container.isConnected); };
  const NOMES_MAT = { standard: 'MeshStandardMaterial', simples: 'MeshLambertMaterial (sem brilho)', basic: 'MeshBasicMaterial (sem luz)', minimo: 'Matcap (luz pintada)' };
  /** leva a uma seção das Configurações 3D (pelo id do campo) */
  async function irConfig(id) {
    const V = window.View3D, M = window.MapView; if (!(window.App369 && App369.folhaVista ? App369.folhaVista() : document.querySelector('.mapconfig-sheet'))) { if (no3D()) await V._openMapConfig(); else { const m = (M && M._map) || (V && V._map); if (!m || !window.MapConfig) return; await MapConfig.open(m, { context: '3d' }); } }
    for (let i = 0; i < 30; i++) { const e = document.getElementById(id); if (e) { for (let p = e; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; e.scrollIntoView({ block: 'center' }); e.style.outline = '2px solid #38bdf8'; e.style.outlineOffset = '3px'; setTimeout(() => { e.style.outline = ''; }, 2400); return true; } await new Promise((r) => setTimeout(r, 150)); }
    return false;
  }
  const seg = (fn) => { try { fn(); } catch (e) { /* um sistema ausente não esconde os outros motivos */ } };
  /** [{ onde: 'objeto' | 'cenario', t: título, d: explicação (html), ir: [rótulo, função] }] */
  function motivos(o, kind) {
    const R = [], c = C(), por = (onde, t, d, ir) => R.push({ onde, t, d, ir }), L = window.LOD351, lista = '“📉 Nível de detalhe dos objetos (LOD)”', cfg = (id) => ['Abrir a configuração', () => irConfig(id)], obj = kind === 'object', parede = kind === 'wall';
    // ── formas: menos polígonos ──
    if (!parede) seg(() => {
      const q = window.Repol375 ? Repol375.nivelDe(o, obj ? null : kind) : { v: 0 }, nv = !L ? 0 : obj ? L.nivelDe(o) : (window.LodAberturas375 ? LodAberturas375.nivelAbertura(o, kind) : 0), txt = window.Repol375 ? Repol375.textoNivel(o, obj ? null : kind) : '';
      if (q.de === 'objeto' && q.v > 0.001) por('objeto', '🔻 Com menos polígonos, só neste objeto', txt, ['Voltar ao original', () => { Guias375.gravar(kind, o.id, { repol375: null }, '↺ Nível de detalhe do objeto'); }]);
      else if (q.v > 0.001 && (q.de === 'modelo' || q.de === 'tipo')) por('objeto', '🔻 Com menos polígonos, pelo Repoligonador da Galeria', txt);
      if (nv > 0.001 && q.de !== 'objeto') por('cenario', '📉 Está na lista do nível de detalhe (LOD)', (q.v > 0.001 ? 'Nível da lista: <b>' + esc(L.nomeNivel(nv)) + '</b>. ' : txt + ' ') + 'As peças somem ou viram formas mais simples e continuam funcionando: ao usar, o objeto volta a aparecer completo.', ['Abrir a lista', () => L.abrirLOD(o.tipo && o.tipo !== kind ? o.tipo : kind)]);
    });
    if (obj) seg(() => { const G = window.GabineteSimples365; if (!G || !G.elegivel(o)) return; const d = o.detalhe365; if (d !== 'detalhado') por('objeto', '🧊 Modelo 3D ' + (d === 'leve' ? 'leve (peças pintadas numa imagem)' : 'intermediário'), 'Este tipo tem três modelos. O completo se escolhe em “🧊 Modelo 3D”, nesta janela.'); });
    if (obj && o.customMesh) por('objeto', '🧊 Malha própria', 'A forma foi editada no Modelador: não segue mais o modelo da Galeria.');
    // ── textura, material e cor do próprio objeto ──
    if (obj) seg(() => {
      const e = window.CorMaterial335 ? CorMaterial335.estado(o) : null; if (!e) return;
      if (e.tex) por('objeto', '🖼️ Imagem própria como textura', e.tinge ? 'A imagem carregada cobre o objeto, tingida pela cor do preenchimento.' : 'A imagem carregada cobre o objeto no lugar do material do modelo.');
      else if (e.mat !== 'modelo') por('objeto', '🎨 Material trocado: ' + esc(e.matNome), 'No lugar do material do modelo. Em “Material”, nesta janela, “O do modelo” devolve o original.');
      if (e.proprio && !e.ignora3d) por('objeto', '🎨 Cor própria <span style="display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid #64748b;vertical-align:-1px;background:' + esc(o.cor) + '"></span>', 'A cor do preenchimento ' + esc(e.cor3d) + '.');
    });
    if (obj) seg(() => { const op = +o.opacidade; if (o.opacidade != null && op < 0.995) por('objeto', '👻 Transparente', 'Opacidade de ' + Math.round(op * 100) + ' %, definida nesta janela.'); });
    if (obj && o.texTransf354 && Object.keys(o.texTransf354).length) por('objeto', '🖼️ Textura movida ou girada', 'A posição da textura foi ajustada neste objeto.');
    // ── valem para o cenário ──
    const sup = (c.superficie375 || {}).modo || 'padrao', semT = !!c.semTexturas3D;
    if (sup !== 'padrao') por('cenario', '🧱 Superfície do cenário: ' + ({ cores: 'somente cores', unica: 'uma textura para tudo', atlas: 'texturas num atlas' }[sup] || sup), sup === 'atlas' ? 'As texturas foram reduzidas para caber numa imagem só: de perto ficam menos nítidas.' : 'O objeto parado aparece com a cor média de cada material, sem a textura dele.', cfg('mc-render375'));
    if (semT) por('cenario', '🚫 Texturas desligadas', 'Cada peça aparece com a cor média da textura dela (madeira, tecido e tela ficam lisos).', cfg('mc-sem-texturas'));
    else seg(() => { const T = c.texturasTipos354; if (obj && Array.isArray(T) && T.length && !T.includes(o.tipo)) por('cenario', '🚫 Sem textura, por não estar na lista', 'As texturas estão ligadas só para os tipos escolhidos, e este não está entre eles.', cfg('mc-sem-texturas')); });
    if (c.materiaisSimples353) por('cenario', '💡 Materiais simplificados', 'Brilho e reflexo trocados por um material leve.', cfg('mc-leve353'));
    if (NOMES_MAT[c.shadersCenario]) por('cenario', '💡 Material do cenário: ' + NOMES_MAT[c.shadersCenario], obj ? 'Metal, vidro e verniz do que está parado perdem brilho e reflexo.' : 'Um material leve no lugar do original.', cfg('mc-shaders-cenario'));
    if (c.modoLuminarias3D === 'leve' && obj && /lumin|lampad|abajur|lustre|arandela|refletor|poste|vela|lanterna/i.test(o.tipo + ' ' + (o.nome || ''))) por('cenario', '💡 Luminárias só na cor', 'A lâmpada muda de cor ao acender e não ilumina em volta.', cfg('mc-modo-luminarias3d'));
    seg(() => { const g = c.longe375 || {}, N = window.Longe375; if (!parede && (g.modo === 'caixas' || g.modo === 'impostores')) por('cenario', '🔭 Longe, vira ' + (g.modo === 'caixas' ? 'uma caixa' : 'uma imagem do objeto'), 'A partir de ' + (+g.dist || 20) + ' m da câmera. Chegando perto, o modelo volta.', cfg('mc-render375')); });
    seg(() => { const N = window.Longe375, da = !parede && N && N.distAuto && N.distAuto(); if (da != null && da !== false) por('cenario', '🔭 No limite por quadro, longe vira uma caixa', 'O que está à vista passou do limite de triângulos ou de chamadas por quadro: a partir de ' + Math.round(da) + ' m da câmera, os objetos aparecem como caixas. Chegando perto, o modelo volta.', cfg('mc-render375')); });   /* [379ª] */
    seg(() => { const s = window.Renderizador377 && Renderizador377.modo(); if (s === 'sem') por('cenario', '🌥️ Sem sombra', 'O cenário usa só a luz ambiente e a do Sol: o objeto não faz nem recebe sombra.', cfg('mc-render377')); if (s === 'pintada') por('cenario', '🌥️ Sombra só no chão', 'A sombra é uma imagem pintada no chão: o objeto não a recebe.', cfg('mc-render377')); });
    seg(() => { const l = (c.leve353 || {}).ativo, p = (c.perfilGrafico375 || {}).id, a = c.desempenhoAuto352, PG = window.PerfilGrafico375; const de = l ? ['o <b>Modo leve</b>', 'mc-leve353'] : p && p !== 'nenhum' && PG ? ['o perfil gráfico <b>' + esc((PG.PERF[c.perfilGrafico375.real || p] || { nome: p }).nome) + '</b>', 'mc-render375'] : a && a.ativo !== false && a.aplicado ? ['o <b>desempenho automático</b>, pela placa de vídeo deste computador', 'mc-hw352'] : null; if (de && R.some((x) => x.onde === 'cenario')) por('cenario', '⚙️ Quem escolheu', 'Parte destas opções foi ligada por ' + de[0] + '.', cfg(de[1])); });
    return R;
  }
  function estilo() { if (document.getElementById('porque377-css')) return; const s = document.createElement('style'); s.id = 'porque377-css'; s.textContent = '.porque377 .pq-g{font-size:11.5px;opacity:.7;margin:8px 0 2px}.porque377 .pq-i{padding:5px 0;border-top:1px solid rgba(148,163,184,.22);font-size:12.5px;line-height:1.4}.porque377 .pq-g+.pq-i{border-top:0}.porque377 .pq-i b.t{font-weight:600}.porque377 .pq-i p{margin:2px 0 0;opacity:.82}.porque377 .pq-i button{margin-top:4px}.porque377 summary .n{opacity:.7;font-weight:400}'; document.head.appendChild(s); }
  const COL = { object: 'objects', porta: 'portas', janela: 'janelas', wall: 'walls' };
  function achar(k, id) { if (k !== 'wall' && window.Guias375) { const o = Guias375.achar(k, id); if (o) return o; } const V = window.View3D, M = window.MapView, m = (no3D() ? V._map : null) || (M && M._map) || (V && V._map); return m ? (m[COL[k]] || []).find((x) => String(x.id) === String(id)) : null; }
  function propriedades() {
    document.querySelectorAll('.map2d-props-panel[data-entity-id]').forEach((pn) => {
      const k = pn.dataset.panelType; if (!COL[k] || !pn.isConnected || pn.style.display === 'none') return; const o = achar(k, pn.dataset.entityId); if (!o) return;
      let b = pn.querySelector(':scope .porque377'); if (b && b._id !== o.id) { b.remove(); b = null; }
      const L = motivos(o, k), sg = JSON.stringify(L.map((x) => [x.t, x.d])); if (b && b._sg === sg) return;
      if (!b) { estilo(); b = document.createElement('details'); b.className = 'porque377 map-panel-section'; b._id = o.id; const ref = pn.querySelector('.repol375') || pn.querySelector('.assadorUi-pp') || pn.querySelector('.map-panel-section'); (ref ? ref.parentNode : pn).insertBefore(b, ref || null); b.addEventListener('click', (e) => { const x = e.target.closest('[data-pq]'); if (!x) return; e.preventDefault(); const m = b._L[+x.dataset.pq]; if (m && m.ir) m.ir[1](); }); }
      b._sg = sg; b._L = L; const bloco = (onde, tit) => { const X = L.map((x, i) => [x, i]).filter((x) => x[0].onde === onde); return X.length ? '<div class="pq-g">' + tit + '</div>' + X.map(([x, i]) => '<div class="pq-i"><b class="t">' + x.t + '</b><p>' + x.d + '</p>' + (x.ir ? '<button type="button" class="btn secondary sm" data-pq="' + i + '">' + esc(x.ir[0]) + '</button>' : '') + '</div>').join('') : ''; };
      b.innerHTML = '<summary title="O que muda a aparência dele em relação ao modelo original">❔ Por que está assim <span class="n">' + (L.length ? '(' + L.length + (L.length > 1 ? ' motivos)' : ' motivo)') : '(original)') + '</span></summary>' + (L.length ? bloco('objeto', 'Só neste') + bloco('cenario', 'Por configuração, em todo o cenário') : '<div class="pq-i" style="border:0">Nada muda a aparência dele: está como o modelo original.</div>');
    });
  }
  setInterval(() => { try { propriedades(); } catch (e) { /* ignora */ } }, 700); (function reg(n) { if (window.AoPainel332) AoPainel332(propriedades); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Porque377 = { motivos, irConfig, atualizar: propriedades };
})();
