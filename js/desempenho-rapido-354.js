/* js/desempenho-rapido-354.js — [354ª] lote D: janela "⚡ Desempenho" de acesso rápido no "Ver em 3D" (window.DesempenhoRapido354).
 *
 * Pedido (verbatim): "Deve ter um botão de fácil acesso pela tela do 'Ver em 3D' para o acesso a uma janela com as configurações de desempenho.
 * Faça um menu simplificado com as opções de desempenho que são aplicadas, com as opções que tem nas 'configurações 3D', dividido em seções
 * recolhíveis e no topo botões prontos com configurações predefinidas (os cards de desempenho na seção '🧩 Customizado'). Sendo possível
 * configurá-los. Deve ser bem simples de um jeito que seja possível rapidamente retomar ou mudar configurações de desempenho."
 *
 * Como funciona: botão "⚡ Desempenho" na barra de cima do 3D. A janela mostra no topo os MESMOS cartões do "🧩 Customizado" (clicar aplica;
 * "⚙️ Editar os cartões" abre as Configurações 3D na seção deles) e, abaixo, seções recolhíveis com as opções que mais pesam: distância e corte,
 * imagem, objetos, scripts, limites por quadro e Modo leve. Cada mudança grava nas Configurações 3D (MapConfig) — o 3D aplica na hora pelo
 * mesmo caminho de sempre (MapConfig.onChange) e os campos das Configurações 3D mostram o mesmo valor. O rodapé mostra fps, chamadas e
 * triângulos ao vivo. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MC = () => window.MapConfig, V3 = () => window.View3D;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  let jan = null;
  /* [375ª D] Pedido (verbatim): "Tudo que aparece na janela do botão '⚡ Desempenho' deve ser apenas um espelho da janela de 'configurações 3D'. As
     duas janelas devem controlar os mesmos dados." · "na seção '⛔ Limites por quadro', deve ter o controle dos triângulos também" · "Deve
     aparecer os controles de neblina." · "Na seção '🖥️ Resolução', deve ter o controle do campo 'Pixel ratio do 3D (setPixelRatio)'." · "deve ter
     o controle de ligar ou desligar as texturas" · "atualize o conteúdo da janela conforme as novas mudanças feitas no app. Nos campos de
     variação de valor, deixe como os campos da 'Transformação' [...] Use também os mesmos estilos de fonte."
     Cada linha é [chave, tipo, rótulo, opções…]: a chave é a MESMA do MapConfig usada pelas Configurações 3D ("a.b" = dentro do objeto a).
     Nada é guardado aqui: a janela lê MapConfig._cache e se atualiza a cada mudança (MapConfig.onChange), venha ela de onde vier.
     Tipos: c = caixa · s = lista · n = campo da Transformação (ModelerUI._createNumField: setas, arraste, clicar para digitar). */
  const ORC = () => (window.RenderBudget373 && RenderBudget373.cfg ? RenderBudget373.cfg() : { ativo: true, triAtivo: true, triMax: 500000, fpsAlvo: 0 });
  const PR = [['', 'Automático (densidade da tela)'], ['2', '2'], ['1.5', '1,5'], ['1', '1'], ['0.75', '0,75'], ['0.5', '0,5'], ['0.25', '0,25'], ['0.1', '0,1'], ['outro', 'Outro valor…']];
  const SEC = [
    ['res', '🖥️ Resolução', [
      ['@res', 's', 'Resolução de renderização', [['alta', 'Automática (nítido)'], ['media', 'Automática (média)'], ['baixa', 'Automática (mais FPS)'], ['custom', 'Personalizada…']]],
      ['@resW', 'n', 'Largura', { min: 16, max: 7680, step: 10, suf: 'px', se: (c) => !!c.resolucaoCustom3D }], ['@resH', 'n', 'Altura', { min: 16, max: 4320, step: 10, suf: 'px', se: (c) => !!c.resolucaoCustom3D }],
      ['@resFit', 's', 'Ajuste', [['esticar', 'Esticar (preenche tudo)'], ['caber', 'Caber (mantém a proporção)'], ['original', 'Original (tamanho real)']], { se: (c) => !!c.resolucaoCustom3D }],
      ['@pr', 's', 'Pixel ratio do 3D (setPixelRatio)', PR, { tit: 'Quantos pixels o 3D desenha para cada pixel da tela (ou da resolução personalizada). Menor que 1 desenha menos pixels e dá mais fps, com a imagem menos nítida.' }],
      ['@prV', 'n', 'Outro valor', { min: 0.05, max: 4, step: 0.05, casas: 2, suf: '×', se: (c) => prOutro(c) }],
      ['adaptTudoDesligado363', 'c', '⛔ Nada muda sozinho', { pad: true, tit: 'Ligado: nenhum campo adaptativo age e o detalhe não troca com a distância. Os campos adaptativos ficam nas Configurações 3D › 🎯 Campos adaptativos.' }],
      ['resMinW363', 'n', 'Mínima ao baixar sozinha: largura', { min: 64, max: 4000, step: 10, suf: 'px', pad: 500, se: (c) => c.adaptTudoDesligado363 === false && c.resolucaoAdaptativa3D === true }], ['resMinH363', 'n', 'Mínima ao baixar sozinha: altura', { min: 64, max: 4000, step: 10, suf: 'px', pad: 300, se: (c) => c.adaptTudoDesligado363 === false && c.resolucaoAdaptativa3D === true }]]],
    ['lim', '⛔ Limites por quadro', [
      ['objetoLimitePorFrameAtivo', 'c', 'Limitar objetos por quadro', { pad: true }], ['objetoLimitePorFrame', 'n', 'Objetos', { min: 1, max: 100000, step: 10, pad: 1200, se: (c) => c.objetoLimitePorFrameAtivo !== false }],
      ['limiteChamadasAtivo', 'c', 'Limitar chamadas de desenho por quadro'], ['limiteChamadas', 'n', 'Chamadas de desenho', { min: 10, max: 100000, step: 10, pad: 600, se: (c) => c.limiteChamadasAtivo === true }],
      ['orcamento373.triAtivo', 'c', 'Limitar triângulos por quadro'], ['orcamento373.triMax', 'n', 'Triângulos', { min: 50000, max: 5000000, step: 10000, se: () => ORC().triAtivo }],
      ['orcamento373.fpsAlvo', 'n', 'Alvo do orçamento (0 = automático)', { min: 0, max: 240, step: 1, suf: 'fps' }],
      ['orcamento373.distSuspende375', 'c', '“A distância de renderização manda” suspende os limites'], ['fpsLimite', 'n', 'FPS máximo (0 = sem limite)', { min: 0, max: 240, step: 1, suf: 'fps', pad: 0 }]]],
    ['dist', '📏 Distância e corte', [
      ['renderDistance', 'n', 'Distância de renderização', { min: 3, max: 5000, step: 1, suf: 'm', pad: 42 }], ['distanciaManda299', 'c', 'A distância de renderização manda', { pad: true, tit: 'Tudo o que está dentro dela é desenhado; os limites por quadro habilitados continuam valendo.' }],
      ['cameraZNear', 'n', 'Plano de corte — Início (near)', { min: 0.01, max: 50, step: 0.01, casas: 2, suf: 'm', pad: 0.01 }], ['cameraZFar', 'n', 'Plano de corte — Fim (far)', { min: 1, max: 10000, step: 10, suf: 'm', auto: (c) => Math.max((+c.renderDistance || 42) * 2.4, 60) }]]],
    ['neb', '🌫️ Neblina', [
      ['neblina3DAtiva', 'c', 'Neblina', { pad: true }], ['neblinaNoLimite292', 'c', 'Neblina no limite da distância', { se: (c) => c.neblina3DAtiva !== false }],
      ['neblinaHorizonte', 's', 'Neblina no horizonte', [['atual', 'Céu limpo acima do horizonte'], ['cobrir', 'Cobrir o horizonte com a neblina']], { pad: 'atual', se: (c) => c.neblina3DAtiva !== false }]]],
    ['img', '🖼️ Imagem', [
      ['@tex', 'c', 'Texturas dos objetos'], ['materiaisSimples353', 'c', 'Materiais simples (Lambert)'], ['antialiasing3D', 'c', 'Antisserrilhado', { pad: true }],
      ['sombras3D', 's', 'Sombras', [['desligadas', 'Desligadas (mais FPS)'], ['media', 'Médias (padrão)'], ['alta', 'Altas'], ['muito_alta', 'Muito altas']], { pad: 'media' }]]],
    ['ren', '🚀 Renderização do cenário', null],
    ['obj', '📦 Objetos', [
      ['objetoRenderModo', 's', 'Corte dos objetos', [['chunk', 'por setores (chunks)'], ['objeto', 'objeto a objeto']]], ['prototipos353', 'c', 'Geometria compartilhada entre objetos iguais', { pad: true }], ['descarregarLonge', 'c', 'Descarregar o que fica longe'],
      ['@lod', 'c', 'Simplificar os objetos da lista (LOD)', { tit: 'O mesmo "Simplificar os objetos da lista (LOD)" das Configurações 3D › 📉 Nível de detalhe dos objetos.' }]]],
    ['scr', '🎬 Scripts', [['scriptsModo353', 's', 'Scripts do cenário', [['setor', 'do setor carregado'], ['perto', 'só perto da câmera'], ['desligados', 'desligados']], { pad: 'setor' }], ['scriptsRaio353', 'n', 'Raio dos scripts "só perto"', { min: 1, max: 200, step: 1, suf: 'm', pad: 15, se: (c) => c.scriptsModo353 === 'perto' }]]],
  ];
  const PR_FIXOS = [2, 1.5, 1, 0.75, 0.5, 0.25, 0.1]; let prDigitar = false;
  const prOutro = (c) => { const v = +c.pixelRatio350; return prDigitar || (v > 0 && PR_FIXOS.indexOf(v) < 0); };
  const C = () => (MC() && MC()._cache) || {};
  const GOC = () => window.GraphicsOptimizationConfig, lodCfg = () => { const G = GOC(); try { return (G && (G._cache || (G.get && G.get()))) || {}; } catch (e) { return {}; } };
  function valor(k, o) {
    const c = C(), rc = c.resolucaoCustom3D;
    if (k === '@res') return rc ? 'custom' : (c.resolucao3D || 'alta'); if (k === '@resW') return rc ? rc.w : 800; if (k === '@resH') return rc ? rc.h : 500; if (k === '@resFit') return rc && (rc.fit === 'caber' || rc.fit === 'original') ? rc.fit : 'esticar';
    if (k === '@pr') { const v = +c.pixelRatio350; return prOutro(c) ? 'outro' : v > 0 ? String(v) : ''; } if (k === '@prV') return +c.pixelRatio350 > 0 ? +c.pixelRatio350 : 1;
    if (k === '@tex') return !c.semTexturas3D; if (k === '@lod') return !!lodCfg().ativo;
    if (k.indexOf('orcamento373.') === 0) return ORC()[k.slice(13)];
    const v = c[k]; if (v == null || v === '') return o && o.auto ? o.auto(c) : o && o.pad != null ? o.pad : v; return v;
  }
  const refazer3D = () => { try { const V = V3(); if (V && V._engine && V._rebuildScene) V._rebuildScene(); } catch (er) { /* 3D fechado */ } };
  const aplicarRes = () => { try { const E = V3() && V3()._engine, c = C(); if (!E) return; if (E.setCustomRes3D) E.setCustomRes3D(c.resolucaoCustom3D || null); if (E._config) { E._config.resolucao3D = c.resolucao3D; E._config.resolucaoCustom3D = c.resolucaoCustom3D; E._config.pixelRatio350 = c.pixelRatio350; } E._lastDpr = 0; E._lastW = -1; } catch (e) { /* 3D fechado */ } };
  async function gravar(k, v) {
    const M = MC(), c = C(), rc = Object.assign({ w: 800, h: 500, fit: 'caber' }, c.resolucaoCustom3D || {});
    if (k === '@res') { await M.set(v === 'custom' ? { resolucaoCustom3D: rc } : { resolucao3D: v, resolucaoCustom3D: null }); aplicarRes(); }
    else if (k === '@resW' || k === '@resH' || k === '@resFit') { rc[k === '@resW' ? 'w' : k === '@resH' ? 'h' : 'fit'] = v; await M.set({ resolucaoCustom3D: rc }); aplicarRes(); }
    else if (k === '@pr') { prDigitar = v === 'outro'; if (v !== 'outro') await M.set({ pixelRatio350: v === '' ? null : +v }); else atualizar(); aplicarRes(); }
    else if (k === '@prV') { await M.set({ pixelRatio350: v }); aplicarRes(); }
    else if (k === '@tex') { await M.set({ semTexturas3D: !v }); refazer3D(); }
    else if (k === '@lod') { if (GOC()) { await GOC().set({ ativo: v }); try { LOD351.refazer(); } catch (e) { /* ignora */ } } atualizar(); }
    else if (k.indexOf('orcamento373.') === 0) await M.set({ orcamento373: Object.assign({}, c.orcamento373 || {}, { [k.slice(13)]: v }) });
    else { await M.set({ [k]: v }); if (k === 'objetoRenderModo' || k === 'prototipos353' || k === 'materiaisSimples353') refazer3D(); }
  }
  function css() {
    if (document.getElementById('desemp375-css')) return; const s = document.createElement('style'); s.id = 'desemp375-css';
    /* fonte, cores e tamanhos dos campos: os da aba "Propriedades" (css/style.css .v3d-proppanel-*, css/modeler3d.css .m3d-numfield) */
    s.textContent = '.desemp375{position:fixed;right:16px;top:70px;z-index:10095;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 90px);overflow:auto;background:rgba(20,22,26,.97);color:#e8ecf2;border:1px solid rgba(255,255,255,.14);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-family:inherit;font-size:12px}'
      + '.desemp375 [data-cab]{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.1);cursor:move;position:sticky;top:0;background:rgb(20,22,26);z-index:3;font-size:12.5px}'
      + '.desemp375 .corpo375{padding:4px 8px 10px}.desemp375 .v3d-proppanel-body{gap:5px}.desemp375 .v3d-proppanel-head small{font-weight:400;font-size:11px;color:#9fb3c8;margin-left:8px;text-align:right}'
      + '.desemp375 label.c375{display:flex;gap:6px;align-items:flex-start;font-size:12px;color:#e8ecf2;cursor:pointer}.desemp375 label.c375 input{margin:1px 0 0}'
      + '.desemp375 label.s375{display:flex;flex-direction:column;gap:2px;font-size:11px;color:#9fb3c8}.desemp375 .corpo375 select{width:100%;height:24px;min-height:0;padding:0 6px;font-family:inherit;font-size:12px;color:#e8ecf2;background-color:#24272d;border:1px solid rgba(255,255,255,.18);border-radius:5px}'
      + '.desemp375 .m3d-numfield{border-radius:5px}.desemp375 .m3d-nf-label{flex-shrink:1}.desemp375 .off375{opacity:.42;pointer-events:none}.desemp375 .btn.sm{font-size:11.5px;padding:3px 8px;min-height:0}.desemp375 .bts375{display:flex;flex-wrap:wrap;gap:4px}'
      + '.desemp375 .t375{font-size:11px;color:#9fb3c8}.desemp375 .render375 b{font-size:12px}.desemp375 .render375 .d{font-size:11px!important}';
    document.head.appendChild(s);
  }
  let campos = [], ligado = false;
  const ABERTAS = 'desemp375.abertas', lerAb = () => { try { const L = JSON.parse(localStorage.getItem(ABERTAS)) || ['des', 'res', 'lim']; if (!localStorage.getItem('desemp380.des')) { localStorage.setItem('desemp380.des', '1'); if (L.indexOf('des') < 0) L.push('des'); localStorage.setItem(ABERTAS, JSON.stringify(L)); } return L; } catch (e) { return ['des', 'res', 'lim']; } };
  function campo(k, tipo, rot, a, b) {
    const o = (tipo === 's' ? b : a) || {}; let el, ler;
    if (tipo === 'c') { el = document.createElement('label'); el.className = 'c375'; el.innerHTML = '<input type="checkbox" data-k="' + k + '"> <span>' + esc(rot) + '</span>'; const i = el.firstChild; ler = () => { const v = !!valor(k, o); if (i.checked !== v) i.checked = v; }; i.addEventListener('change', () => gravar(k, i.checked)); }
    else if (tipo === 's') { el = document.createElement('label'); el.className = 's375'; el.innerHTML = '<span>' + esc(rot) + '</span><select data-k="' + k + '">' + a.map(([x, t]) => '<option value="' + x + '">' + esc(t) + '</option>').join('') + '</select>'; const s = el.lastChild; ler = () => { const v = String(valor(k, o) == null ? '' : valor(k, o)); if (s.value !== v) s.value = v; }; s.addEventListener('change', () => gravar(k, s.value)); }
    else {
      const casas = o.casas || 0, lim = (v) => { const f = Math.pow(10, Math.max(casas, o.step < 1 ? 2 : 0)); return Math.min(o.max, Math.max(o.min, Math.round(v * f) / f)); }; let tm = 0;
      const api = ModelerUI._createNumField({ label: rot, value: +valor(k, o) || 0, step: o.step, minDecimals: casas, suffix: o.suf || '', pxPerStep: 4, onCommit: (v) => { const x = lim(v); api.setValue(x); api._v = x; clearTimeout(tm); tm = setTimeout(() => { tm = 0; gravar(k, x); }, 90); } });
      el = api.el; el.dataset.k = k; ler = () => { if (tm || el.classList.contains('editing') || el.classList.contains('dragging')) return; const v = +valor(k, o) || 0; if (api._v !== v) { api._v = v; api.setValue(v); } };
    }
    el.title = o.tit || rot; campos.push({ el, ler, se: o.se }); return el;
  }
  function textoRes() { const R = window.ConfigResolucaoDesenho; if (!R || !R.texto) return ''; const t = R.texto(); return t; }
  function atualizar() {
    if (!jan || !jan.isConnected) return; const c = C();
    campos.forEach((f) => { f.ler(); if (f.se) { const off = !f.se(c); if (f.el.classList.contains('off375') !== off) { f.el.classList.toggle('off375', off); f.el.querySelectorAll('input,select').forEach((i) => { i.disabled = off; }); } } });
    const r = jan.querySelector('[data-res]'), t = textoRes(), l = jan.querySelector('[data-conta]'); if (r && t && r.textContent !== t.curto) r.textContent = t.curto; if (l && t) { const x = t.conta ? '= ' + t.conta + ' · ' + t.pct + ' % da largura da tela' : t.pct + ' % da largura da tela'; if (l.textContent !== x) l.textContent = x; }
    const lv = jan.querySelector('[data-leveest]'), on = (c.leve353 || {}).ativo; if (lv) lv.textContent = on ? 'ligado' : 'desligado';
    const ps = jan.querySelector('[data-cartoes]'), sig = (c.presets3D || []).map((x) => x.nome).join('|'); if (ps && ps._sig !== sig) { ps._sig = sig; ps.innerHTML = (c.presets3D || []).map((x, i) => '<button type="button" class="btn sm secondary" data-cartao="' + i + '" title="' + esc(x.descricao || x.nome || '') + '">' + esc(x.nome || ('Cartão ' + (i + 1))) + '</button>').join('') || '<i class="t375">nenhum cartão</i>'; }
  }
  function secao(id, titulo, extra) {
    const ab = lerAb().indexOf(id) >= 0, s = document.createElement('div'); s.className = 'v3d-proppanel-section' + (ab ? '' : ' collapsed'); s.dataset.sec = id;
    s.innerHTML = '<div class="v3d-proppanel-head" role="button" tabindex="0" aria-expanded="' + ab + '"><span><i class="v3d-proppanel-chevron">' + (ab ? '▾' : '▸') + '</i> ' + titulo + '</span>' + (extra || '') + '</div><div class="v3d-proppanel-body"></div>'; return s;
  }
  async function abrir() {
    const M = MC(); if (!M) return; await M.get(); if (jan) jan.remove(); css(); campos = []; prDigitar = false;
    if (!ligado && M.onChange) { ligado = true; M.onChange(() => { atualizar(); }); }
    jan = document.createElement('div'); jan.className = 'desemp354 desemp375';
    jan.innerHTML = '<div data-cab><b style="flex:1">⚡ Desempenho</b><button type="button" class="btn sm secondary" data-config title="Abrir as Configurações 3D na seção Desempenho 3D (esta janela mostra os mesmos dados)">⚙️</button><button type="button" data-x style="background:#dc2626;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer" title="Fechar">✕</button></div><div class="corpo375"></div>';
    const corpo = jan.querySelector('.corpo375');
    /* [380ª O28] "Nessa janela, deve ter um botão para destravar o 3D. Ou seja, deve ter um controle global." — o estado ao vivo, o que está segurando o cenário e os botões (js/destravar-3d-380.js) */
    if (window.Destravar380) { const d = secao('des', '🔓 Destravar o 3D'); corpo.appendChild(d); Destravar380.secao(d.lastChild); }
    const p = secao('pro', '🧩 Cartões prontos'); p.lastChild.innerHTML = '<div class="bts375" data-cartoes></div><div class="bts375"><button type="button" class="btn sm secondary" data-editar title="Abre as Configurações 3D na seção 🧩 Customizado">⚙️ Editar os cartões</button><button type="button" class="btn sm secondary" data-melhor title="Texturas, detalhe completo, resolução nítida e materiais completos, aplicado na hora (a cena é refeita)">✨ Melhor qualidade</button></div>'; corpo.appendChild(p);
    if (window.Leve353) { const l = secao('lev', '⚡ Modo leve', '<small data-leveest></small>'); l.lastChild.innerHTML = '<div class="bts375"><button type="button" class="btn sm" data-leve="ligar">⚡ Ligar</button><button type="button" class="btn sm secondary" data-leve="parar">⏹ Desligar</button><button type="button" class="btn sm secondary" data-leve="voltar">↩️ Voltar ao que era</button><button type="button" class="btn sm secondary" data-leve="medir">🎥 Medir</button></div>'; corpo.appendChild(l); }
    SEC.forEach(([id, t, L]) => {
      const s = secao(id, t, id === 'res' ? '<small data-res></small>' : ''), b = s.lastChild; corpo.appendChild(s);
      if (id === 'res') { const l = document.createElement('div'); l.className = 't375'; l.dataset.conta = ''; b.appendChild(l); }
      if (L) L.forEach((x) => b.appendChild(campo(...x)));
      else if (window.RenderConfig375 && RenderConfig375.ligar) { const d = document.createElement('details'); d.className = 'render375'; d.open = true; b.appendChild(d); RenderConfig375.ligar(d); const sm = document.createElement('style'); sm.textContent = '.desemp375 .render375>summary{display:none}'; s.appendChild(sm); }
    });
    const inf = document.createElement('div'); inf.dataset.info = ''; inf.className = 't375'; inf.style.cssText = 'padding:8px 4px 0'; corpo.appendChild(inf);
    document.body.appendChild(jan); atualizar();
    ['pointerdown', 'mousedown', 'keydown', 'wheel', 'dblclick'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
    const alternar = (h) => { const s = h.parentNode, f = s.classList.toggle('collapsed'); h.querySelector('i').textContent = f ? '▸' : '▾'; h.setAttribute('aria-expanded', !f); const L = lerAb().filter((x) => x !== s.dataset.sec); if (!f) L.push(s.dataset.sec); try { localStorage.setItem(ABERTAS, JSON.stringify(L)); } catch (e) { /* ignora */ } };
    const config = (sel) => { if (window.App369 && App369.abrirEm) return App369.abrirEm(sel); };   /* [380ª, A9] */
    jan.addEventListener('keydown', (e) => { const h = e.target.closest && e.target.closest('.v3d-proppanel-head'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); alternar(h); } });
    jan.addEventListener('click', async (e) => {
      e.stopPropagation(); const h = e.target.closest('.v3d-proppanel-head'); if (h) { alternar(h); return; }
      if (e.target.closest('[data-x]')) { jan.remove(); jan = null; return; }
      if (e.target.closest('[data-config]')) { config('#mc-res-mode'); return; } if (e.target.closest('[data-editar]')) { config('#mc-sec-customizado'); return; }
      if (e.target.closest('[data-melhor]')) { if (window.Ver3D363 && Ver3D363.melhorQualidade) await Ver3D363.melhorQualidade(); atualizar(); return; }
      const ca = e.target.closest('[data-cartao]'); if (ca) { const x = (C().presets3D || [])[+ca.dataset.cartao]; if (x) { prDigitar = false; await MC().aplicarPreset3D(x.valores || {}); toast('Cartão aplicado: ' + x.nome, { duration: 2200 }); atualizar(); } return; }
      const lv = e.target.closest('[data-leve]'); if (!lv || !window.Leve353) return; const L = window.Leve353;
      if (lv.dataset.leve === 'ligar') { await L.aplicar({ manual: true }); refazer3D(); }
      else if (lv.dataset.leve === 'parar') await L.desligar();
      else if (lv.dataset.leve === 'voltar') { await L.desfazer(); refazer3D(); }
      else { const r = await L.medir(8000); if (r) toast('🎥 ' + r.fps + ' fps · ' + r.chamadas + ' chamadas · ' + Number(r.triangulos).toLocaleString('pt-BR') + ' triângulos', { duration: 6000 }); return; }
      atualizar();
    });
    const j0 = jan, iv = setInterval(() => {
      if (jan !== j0 || !jan.isConnected) { clearInterval(iv); return; } atualizar(); const rd = jan.querySelector('.render375'); if (rd) RenderConfig375.atualizar(rd);
      const V = V3(), E = V && V._engine, el = jan.querySelector('[data-info]'); if (!el) return; let t = 'Abra o Ver em 3D para ver os números.';
      if (E && E._ready) { const O = window.RenderBudget373, r = O && O.resumo ? O.resumo() : null, i = E.renderer && E.renderer.info, n = (x) => Number(x || 0).toLocaleString('pt-BR'); t = 'Agora: ' + (r ? n(r.objetos) + ' objetos · ' + n(r.chamadas) + ' chamadas · ' + n(r.triangulos) + ' triângulos' : i ? n(i.render.calls) + ' chamadas · ' + n(i.render.triangles) + ' triângulos' : '') + (window.App374 && App374.fps3D ? ' · ' + App374.fps3D() + ' fps' : ''); }
      if (el.textContent !== t) el.textContent = t;
    }, 700);
  }
  function botao() {
    const V = V3(), c = V && V._container; if (!c || !c.isConnected) return; const bar = c.querySelector('.camera-topbar'); if (!bar || bar.querySelector('#v3d-desemp354')) return;
    const b = document.createElement('button'); b.className = 'icon-btn'; b.id = 'v3d-desemp354'; b.type = 'button'; b.textContent = '⚡ Desempenho'; b.title = 'Configurações de desempenho rápidas: cartões prontos, distância, imagem, objetos, scripts, limites e Modo leve';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (jan && jan.isConnected) { jan.remove(); jan = null; } else abrir(); });
    const ref = bar.querySelector('#v3d-search'); if (ref && ref.nextSibling) bar.insertBefore(b, ref.nextSibling); else bar.appendChild(b);
  }
  /* [354ª] Configurações (2D e 3D) › 🧍 Colisão: "Empilhar objetos sozinho" (ver Mapping._empilhar354) */
  function opcaoEmpilhar() {
    const ref = document.getElementById('mc-ocultos-col'); if (!ref) return; const lb = ref.closest('label') || ref; if (!lb.parentNode || lb.parentNode.querySelector('#mc-empilhar354')) return;
    const v = ((MC() && MC()._cache) || {}).empilhamentoAuto354 || 'ligado';
    const d = document.createElement('label'); d.className = 'field'; d.style.marginTop = '6px';
    d.title = 'Quando um objeto é posto em cima de outro (ou de um piso), o app pode subir a altura dele sozinho para ficar apoiado. "Ao colocar": só ao pôr um objeto novo — mover e abrir o mapa nunca mudam a altura. "Desligado": a altura é só a do campo Y.';
    d.innerHTML = '<span class="lbl">Empilhar objetos sozinho (subir para ficar em cima de outro)</span><select id="mc-empilhar354"><option value="ligado"' + (v === 'ligado' ? ' selected' : '') + '>Ligado — ao colocar, ao mover e ao abrir o mapa (padrão)</option><option value="aoColocar"' + (v === 'aoColocar' ? ' selected' : '') + '>Só ao colocar um objeto novo</option><option value="desligado"' + (v === 'desligado' ? ' selected' : '') + '>Desligado — nunca muda a altura sozinho</option></select>'
      + '<span style="display:block;font-size:11.5px;opacity:.75;margin-top:2px">No 3D, a "puxada" para cima de quem fica dentro da laje é outra opção: Configurações 2D › 🗺️ Mapa 2D › "Apoio na laje".</span>';
    lb.after(d); d.querySelector('select').addEventListener('change', async (e) => { await MC().set({ empilhamentoAuto354: e.target.value }); toast('Empilhar objetos sozinho: ' + e.target.selectedOptions[0].text, { duration: 3000 }); });
  }
  /* [354ª] Configurações 3D › Desempenho 3D › "Texturas dos objetos": com "Ligadas", a lista dos tipos que ficam com textura (vazia = todos) */
  function opcaoTexturas() {
    const ref = document.getElementById('mc-sem-texturas'); if (!ref) return; const lb = ref.closest('label') || ref; if (!lb.parentNode || lb.parentNode.querySelector('#mc-tex-tipos354')) return;
    const L = ((MC() && MC()._cache) || {}).texturasTipos354 || [];
    const d = document.createElement('label'); d.className = 'field'; d.style.marginTop = '4px';
    d.title = 'Só vale com "Texturas dos objetos: Ligadas". Escreva os tipos separados por vírgula (ex.: piso, armario, mesa). Vazio = todos os tipos com textura. Os de fora da lista ficam com a cor média da textura (mais leve).';
    d.innerHTML = '<span class="lbl">Tipos com textura (vazio = todos)</span><input type="text" id="mc-tex-tipos354" list="mc-tex-tipos354-l" placeholder="todos" value="' + esc(L.join(', ')) + '"><datalist id="mc-tex-tipos354-l"></datalist>';
    lb.after(d);
    try { const dl = d.querySelector('datalist'), S = new Set(); const V = V3(), M = (V && V._map) || (window.MapView && MapView._map); ((M && M.objects) || []).forEach((o) => o && o.tipo && S.add(o.tipo)); dl.innerHTML = [...S].sort().slice(0, 300).map((t) => '<option value="' + esc(t) + '">').join(''); } catch (e) { /* ignora */ }
    const inp = d.querySelector('input'), sinc = () => { const sem = ref.value === 'sem'; d.classList.toggle('mc-desabilitado', sem); inp.disabled = sem; };
    sinc(); ref.addEventListener('change', sinc);
    inp.addEventListener('change', async () => { const arr = inp.value.split(/[,;]+/).map((x) => x.trim()).filter(Boolean); await MC().set({ texturasTipos354: arr }); try { const V = V3(); if (V && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } toast(arr.length ? 'Texturas só em: ' + arr.join(', ') : 'Texturas em todos os tipos.', { duration: 3000 }); });
  }
  setInterval(() => { botao(); try { opcaoEmpilhar(); opcaoTexturas(); } catch (e) { /* ignora */ } }, 800);
  window.DesempenhoRapido354 = { abrir, SEC, atualizar, aberta: () => !!(jan && jan.isConnected) };
})();
