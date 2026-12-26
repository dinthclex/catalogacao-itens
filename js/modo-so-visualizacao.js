/* =====================================================================================================================
 * js/modo-so-visualizacao.js — [337ª] MODO SÓ VISUALIZAÇÃO do "Ver em 3D" e LISTA DE OTIMIZAÇÕES (do app e do mapa aberto)
 * (window.ModoVisualizacao337).
 *
 * Pedido (verbatim): "Faça o 'modo só visualização'. Pesquise sobre, busque por otimização para um modo exclusivo de visualização do cenário
 * em site de engines como Unreal e Unity e sites especializados." e "Sobre a lista de coisas para otimizar tanto no funcionamento do app como
 * para um mapa específico deve ficar em algum lugar intuitivo para isso."
 *
 * O QUE AS ENGINES FAZEM QUANDO NADA VAI MUDAR (resumo da pesquisa, ver assets/pesquisas/modo-so-visualizacao-config3d-edificio-if.md):
 *   • Unity: objetos marcados como "Static" — o motor junta as malhas (static batching), pré-calcula a oclusão (occlusion culling) e a luz
 *     (lightmaps); nada disso precisa ser refeito porque nada se mexe.
 *   • Unreal: HLOD/"Merge Actors" (juntar malhas distantes num só desenho), instâncias (ISM/HISM) para peças repetidas, oclusão e LOD.
 *   • Visualizadores web (three.js): menos chamadas de desenho (juntar geometrias, InstancedMesh), matrizes paradas, e desenhar SÓ quando a
 *     câmera mexe ("render on demand") — parado, a placa de vídeo descansa.
 * NO APP (botão "👁️ Só visualizar" no cabeçalho do Ver em 3D, ou Configurações 3D › 👁️ Modo só visualização):
 *   1. Nada é editável: Modo Edição, ferramentas de construir, Delete, Ctrl+Z/Ctrl+V/Ctrl+X/Ctrl+D e Alt+arrastar ficam travados (aviso).
 *   2. Desenho sob demanda: com a câmera parada a cena é redesenhada só N vezes por segundo (padrão 5 — chuva, portas e relógio continuam,
 *      mais devagar); ao mexer a câmera (ou o mouse/teclado) volta ao ritmo normal na hora.
 *   3. Perfil de visualização (opcional, padrão ligado): corte por setor/chunk, HLOD ao longe, oclusão pelas paredes, lógica só nos chunks
 *      ativos, montagem periódica desligada (o mapa não muda) e medidas da Trena fora da cena. Ao sair, os valores de antes voltam.
 * LISTA DE OTIMIZAÇÕES ("⚡ Otimizações"): no "+" lateral › Ferramentas do Ver em 3D [343ª: antes no cabeçalho], no topo das Configurações 3D (ao lado do cadeado) e na seção do modo.
 *   Duas partes — "O app (vale para todos os mapas)" e "Este mapa" — com o estado de cada item (✅ já está / 💡 sugerido) e um botão para
 *   aplicar ou abrir a ferramenta certa. A parte do mapa conta o que pesa nele (objetos, malhas próprias grandes, luzes, duplicados, portas
 *   soltas copiadas, medidas, fotos, camadas ocultas).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V3 = () => window.View3D, MV = () => window.MapView;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (patch) => { try { return window.MapConfig && MapConfig.set ? MapConfig.set(patch) : null; } catch (e) { return null; } };
  const toast = (t, ty, d) => { try { Utils.toast(t, { type: ty || 'ok', duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ativo = () => cfg().modoVis337 === true;
  const fpsParado = () => Math.max(1, Math.min(30, +cfg().modoVis337Fps || 5));

  /* ═════════ perfil de visualização (aplica e devolve) ═════════ */
  const PERFIL = { objetoRenderModo: 'chunk', chunksAtivos: true, hlodPortasJanelas: true, oclusaoParedes: true, logicaChunksAtivos: true, montagemPeriodica3D: false, medidas3dDesenho289: false };
  async function aplicarPerfil() {
    if (cfg().modoVis337Perfil === false) return;
    const c = cfg(), antes = {}; Object.keys(PERFIL).forEach((k) => { antes[k] = c[k] === undefined ? null : c[k]; });
    await setCfg(Object.assign({ modoVis337Antes: antes }, PERFIL));
  }
  async function devolverPerfil() {
    const a = cfg().modoVis337Antes; if (!a || typeof a !== 'object') return;
    const patch = { modoVis337Antes: null }; const D = (window.MapConfig && MapConfig.DEFAULTS) || {}; Object.keys(a).forEach((k) => { patch[k] = a[k] === null ? D[k] : a[k]; });
    await setCfg(patch);
  }

  /* ═════════ liga / desliga ═════════ */
  async function definir(lig) {
    lig = !!lig; if (lig === ativo()) { atualizarUI(); return; }
    if (lig) { await setCfg({ modoVis337: true }); await aplicarPerfil(); travar(true); toast('👁️ Modo só visualização: nada é editável e, com a câmera parada, a cena é redesenhada só ' + fpsParado() + '×/s. Clique de novo em "👁️" para sair.', 'ok', 4200); }
    else { await setCfg({ modoVis337: false }); await devolverPerfil(); travar(false); toast('🛠️ Modo só visualização desligado: edição liberada e desenho no ritmo normal.'); }
    atualizarUI();
    try { const v = V3(); if (v && v._engine && v._engine.setConfig) v._engine.setConfig(cfg()); } catch (e) { /* ignora */ }
  }

  /* ═════════ 1. trava da edição ═════════ */
  let travado = false;
  function aviso() { const t = performance.now(); if (t - (aviso.t || 0) < 1500) return; aviso.t = t; toast('👁️ Modo só visualização: nada é editável. Saia pelo botão "👁️ Só visualizar" no cabeçalho do 3D.', 'warn'); }
  function instalarTrava() {
    const v = V3(); if (!v || v._mv337Trava) return; v._mv337Trava = true;
    const emb = (nome) => { const f = v[nome]; if (typeof f !== 'function') return; v[nome] = function () { if (travado) { aviso(); return undefined; } return f.apply(this, arguments); }; };
    emb('_cliqueEdicao3D'); emb('_placeWithBuildTool'); emb('_paintTijoloClick');
    const sel0 = v._selectBuildTool; if (typeof sel0 === 'function') v._selectBuildTool = function (tool) { if (travado && tool) { aviso(); return; } return sel0.apply(this, arguments); };
    const no3D = () => { const c = document.getElementById('v3d-canvas'); return !!(c && c.isConnected && c.offsetParent !== null); };
    window.addEventListener('mousedown', (e) => { if (!travado) return; const c = document.getElementById('v3d-canvas'); if (e.altKey && c && e.target === c) { e.stopImmediatePropagation(); e.preventDefault(); aviso(); } }, true);
    window.addEventListener('click', (e) => { if (!travado) return; const b = e.target && e.target.closest && e.target.closest('#v3d-modelar-toggle'); if (b) { e.stopImmediatePropagation(); e.preventDefault(); aviso(); } }, true);
    window.addEventListener('keydown', (e) => {
      if (!travado || !no3D()) return; const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      const k = (e.key || '').toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if (e.key === 'Delete' || e.key === 'Backspace' || (ctrl && ['z', 'y', 'v', 'x', 'd'].includes(k))) { e.stopImmediatePropagation(); e.preventDefault(); aviso(); }
    }, true);
  }
  function travar(sim) {
    const v = V3(); if (v) instalarTrava();
    if (sim && !travado) {
      travado = true; if (!v) return; v._mv337EdicaoAntes = !!v._modelarObjetosHabilitado;
      try { if (v._buildTool) { v._buildTool = null; v._wallChainStart = null; v._renderHotbar && v._renderHotbar(); } } catch (e) { /* ignora */ }
      v._modelarObjetosHabilitado = false; try { v._syncModelarToggleUI3D && v._syncModelarToggleUI3D(); } catch (e) { /* ignora */ }
      try { v._closeCard3D && v._closeCard3D(); } catch (e) { /* ignora */ }
      document.body.classList.add('mv337-ativo');
    } else if (!sim && travado) {
      travado = false; document.body.classList.remove('mv337-ativo');
      if (v && v._mv337EdicaoAntes) { v._modelarObjetosHabilitado = true; try { v._syncModelarToggleUI3D && v._syncModelarToggleUI3D(); } catch (e) { /* ignora */ } }
    }
  }

  /* ═════════ 2. desenho sob demanda ═════════ */
  let ultimaAtividade = 0, ultimoDesenho = 0, ultimaPose = '', desenhosPulados = 0, desenhos = 0;
  ['pointermove', 'pointerdown', 'wheel', 'keydown', 'keyup', 'touchmove', 'resize'].forEach((ev) => window.addEventListener(ev, () => { ultimaAtividade = performance.now(); }, { capture: true, passive: true }));
  function poseDe(c) { if (!c) return ''; const r = (x) => (+x || 0).toFixed(4); return [r(c.x), r(c.y), r(c.z), r(c.yaw), r(c.pitch), r(c.fov), r(c.roll)].join('|'); }
  function instalarDesenho() {
    const v = V3(), eng = v && v._engine; if (!eng || typeof eng.render !== 'function' || eng._mv337) return; eng._mv337 = true;
    const r0 = eng.render;
    eng.render = function (cam) {
      if (!ativo()) return r0.apply(this, arguments);
      const t = performance.now(), p = poseDe(cam);
      const mexeu = p !== ultimaPose || t - ultimaAtividade < 1200 || !!(v._flyAnim || v._voo);
      if (!mexeu && t - ultimoDesenho < 1000 / fpsParado()) { desenhosPulados++; return undefined; }
      ultimaPose = p; ultimoDesenho = t; desenhos++;
      return r0.apply(this, arguments);
    };
  }

  /* ═════════ UI: botões no cabeçalho do 3D, no topo das Configurações 3D e seção ═════════ */
  function css() {
    if (document.getElementById('mv337-css')) return; const s = document.createElement('style'); s.id = 'mv337-css';
    s.textContent = '#v3d-visualizar337.on{background:#1d4ed8;color:#fff;border-color:#60a5fa}'
      + 'body.mv337-ativo #v3d-modelar-toggle{opacity:.45}'
      + '.otim337{position:fixed;z-index:100020;right:16px;top:70px;width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 100px);display:flex;flex-direction:column;background:var(--bg-elev,#1b1f27);color:var(--text,#e8eaed);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px/1.4 system-ui,sans-serif}'
      + '.otim337 .oCab{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move}.otim337 .oCab b{flex:1}'
      + '.otim337 .oCorpo{overflow:auto;padding:8px 12px 12px}.otim337 h5{margin:10px 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#4f8cff)}'
      + '.otim337 .oItem{display:grid;grid-template-columns:22px 1fr auto;gap:6px;align-items:start;padding:6px 0;border-bottom:1px dashed rgba(148,163,184,.25)}'
      + '.otim337 .oItem small{display:block;color:var(--text-dim,#9aa4b2);font-size:11.5px}.otim337 .oItem button{white-space:nowrap}'
      + '.otim337 .oResumo{font-size:12px;color:var(--text-dim,#9aa4b2);margin:2px 0 6px}';
    document.head.appendChild(s);
  }
  function atualizarUI() {
    const on = ativo();
    document.querySelectorAll('#v3d-visualizar337').forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Modo só visualização LIGADO: nada é editável e a cena parada é redesenhada poucas vezes por segundo. Clique para voltar a editar.' : 'Modo só visualização: só olhar e andar pelo cenário, com o desenho otimizado (nada é editável; parado, a placa de vídeo descansa). Clique para ligar.'; });
    document.querySelectorAll('#mc-mv337').forEach((c) => { c.checked = on; });
  }
  function botoes3D() {
    const ref = document.getElementById('v3d-modelar-toggle'); if (!ref || document.getElementById('v3d-visualizar337')) return;
    css();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.id = 'v3d-visualizar337'; b.textContent = '👁️ Só visualizar';
    b.addEventListener('click', (e) => { e.stopPropagation(); definir(!ativo()); });
    /* [343ª] "No 'Ver em 3D', coloque o botão de cabeçalho 'Otimizações', no botão lateral direito ('+'), no botão 'Ferramentas'.": o ⚡ saiu do
     * cabeçalho (337ª) e passou a ser um botão da aba Ferramentas do "+" lateral — ver ferramentaOtim343() logo abaixo */
    ref.insertAdjacentElement('afterend', b);
    atualizarUI();
  }
  function ferramentaOtim343() {
    const V = window.View3D; if (!V || typeof V._renderFerramentasPanel !== 'function') return false;
    if (V._renderFerramentasPanel._otim343) return true;
    const orig = V._renderFerramentasPanel;
    V._renderFerramentasPanel = function () {
      const r = orig.apply(this, arguments);
      try {
        const grid = this._container && this._container.querySelector('#v3d-objcat-tab-content-ferramentas .v3d-ferr-grid');
        if (grid && !grid.querySelector('.v3d-ferr-otim343')) {
          const o = document.createElement('button'); o.type = 'button'; o.className = 'v3d-ferr-btn v3d-ferr-otim343'; o.id = 'v3d-otim337'; o.innerHTML = '⚡ Otimizações';
          o.title = '⚡ Otimizações: o que deixa o app e este mapa mais leves (o que já está feito e o que é sugerido, com botões para aplicar)';
          o.addEventListener('click', (e) => { e.stopPropagation(); try { document.exitPointerLock && document.exitPointerLock(); } catch (er) { /* ignora */ } abrirLista(); });
          grid.appendChild(o);
        }
      } catch (e) { console.warn('[Otimizações 343]', e); }
      return r;
    };
    V._renderFerramentasPanel._otim343 = true; return true;
  }
  if (!ferramentaOtim343()) { const t343 = setInterval(() => { if (ferramentaOtim343()) clearInterval(t343); }, 400); setTimeout(() => clearInterval(t343), 30000); }
  function botaoConfig() {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      const modal = sh.closest('.modal-backdrop, .modal') || document; if (modal.querySelector('#mc-otim337-topo')) return;
      const ref = modal.querySelector('#dep337-trava') || modal.querySelector('#mc-toggle-selecionavel') || modal.querySelector('#mc-close-top'); if (!ref) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.id = 'mc-otim337-topo'; b.style.flex = 'none'; b.textContent = '⚡';
      b.title = '⚡ Otimizações do app e deste mapa (lista com o que já está feito e o que é sugerido)'; b.addEventListener('click', () => abrirLista());
      ref.insertAdjacentElement('beforebegin', b);
    });
  }
  function secaoConfig() {
    const ref = document.getElementById('mc-sec-vidros336') || (document.getElementById('mc-render-distance') && document.getElementById('mc-render-distance').closest('.mapconfig-section'));
    if (!ref || document.getElementById('mc-sec-modovis337')) return;
    const c = cfg(), box = document.createElement('div'); box.className = 'mapconfig-section'; box.id = 'mc-sec-modovis337';
    box.innerHTML = '<h4>👁️ Modo só visualização</h4>'
      + '<label class="radio-opt"><input type="checkbox" id="mc-mv337"' + (ativo() ? ' checked' : '') + '><span><span class="t">Ligar o modo só visualização</span><br><span class="d">Para só olhar e andar pelo cenário: nada é editável e, com a câmera parada, a cena é redesenhada poucas vezes por segundo (a placa de vídeo descansa). Como os objetos "Static" do Unity e o HLOD do Unreal: o que não vai mudar é tratado como fixo. Também pelo botão "👁️ Só visualizar" no cabeçalho do Ver em 3D.</span></span></label>'
      + '<label style="display:flex;align-items:center;gap:6px;font-size:12.5px;margin:6px 0 0 26px" title="Quantas vezes por segundo a cena é redesenhada com a câmera e o mouse parados (chuva, portas e relógio continuam, mais devagar)">Com a câmera parada, redesenhar <input type="number" id="mc-mv337-fps" min="1" max="30" step="1" style="width:56px" value="' + fpsParado() + '"> vezes por segundo</label>'
      + '<label class="radio-opt" style="margin:6px 0 0 26px"><input type="checkbox" id="mc-mv337-perfil"' + (c.modoVis337Perfil !== false ? ' checked' : '') + '><span><span class="t">Aplicar o perfil de visualização</span><br><span class="d">Padrão: ligado. Ao entrar: corte por setor/chunk, HLOD ao longe, oclusão pelas paredes, lógica só nos chunks ativos, montagem periódica desligada e medidas fora da cena. Ao sair, os valores de antes voltam.</span></span></label>'
      + '<div style="margin-top:8px"><button type="button" class="btn secondary sm" id="mc-mv337-lista">⚡ Lista de otimizações (app e este mapa)</button></div>';
    ref.parentNode.insertBefore(box, ref.nextSibling);
    box.querySelector('#mc-mv337').addEventListener('change', (e) => definir(e.target.checked));
    box.querySelector('#mc-mv337-fps').addEventListener('change', (e) => { const n = Math.round(+e.target.value); if (n >= 1) setCfg({ modoVis337Fps: Math.min(30, n) }); });
    box.querySelector('#mc-mv337-perfil').addEventListener('change', (e) => setCfg({ modoVis337Perfil: !!e.target.checked }));
    box.querySelector('#mc-mv337-lista').addEventListener('click', () => abrirLista());
  }

  /* ═════════ 3. lista de otimizações ═════════ */
  const ok = (cond) => (cond ? '✅' : '💡');
  /* [377ª] "Verifique o arquivo 'otimizar PC com 4GB de RAM.md'": as recomendações dele, uma a uma (js/renderizador-377.js) */
  const itensPC4 = () => { try { return window.Renderizador377 ? Renderizador377.itens() : []; } catch (e) { return []; } };
  function itensApp() {
    const c = cfg();
    const it = (id, rot, feito, det, patch) => ({ id, rot, feito: !!feito, det, patch });
    return [
      it('chunk', 'Corte por setor/chunk (detalhe completo só perto da câmera)', c.objetoRenderModo === 'chunk' && c.chunksAtivos !== false, 'Como o World Partition do Unreal: longe, só o que é grande.', { objetoRenderModo: 'chunk', chunksAtivos: true }),
      it('hlod', 'Ao longe, paredes, portas, janelas e objetos grandes fundidos (HLOD)', c.hlodPortasJanelas !== false, 'Junta o que está longe num desenho só (HLOD / Merge Actors do Unreal).', { hlodPortasJanelas: true }),
      it('oclusao', 'Não desenhar o que está atrás das paredes (oclusão)', c.oclusaoParedes !== false, 'Occlusion culling: cômodo que não se vê não é desenhado.', { oclusaoParedes: true }),
      it('limite', 'Limitar objetos desenhados por quadro', c.objetoLimitePorFrameAtivo !== false, 'Teto de objetos por quadro (os mais perto primeiro).', { objetoLimitePorFrameAtivo: true }),
      it('adapt', 'Resolução adaptativa (segura o FPS alvo)', c.resolucaoAdaptativa3D === true || (!!c.resolucaoCustom3D && c.resolucaoCustom3D.w * c.resolucaoCustom3D.h <= (+c.resMinW363 || 500) * (+c.resMinH363 || 300) * 1.02) /* [378ª] na mínima não há o que baixar */, 'Baixa a resolução só enquanto o FPS está abaixo do alvo.', { resolucaoAdaptativa3D: true }),
      it('shaders', 'Shaders do cenário simples', c.shadersCenario === 'simples', 'Um material leve compartilhado nas paredes, pisos e estruturas.', { shadersCenario: 'simples' }),
      it('sombras', 'Sombras desligadas', c.sombras3D === 'desligadas', 'Sombras em tempo real são o efeito mais caro da cena.', { sombras3D: 'desligadas' }),
      it('luz', 'Luminárias leves (cor, sem luz de verdade)', c.modoLuminarias3D === 'leve', 'Cada luz pontual a mais multiplica o custo dos materiais.', { modoLuminarias3D: 'leve' }),
      it('aquecer', 'Aquecer shaders e texturas em segundo plano', c.aquecerGPU292 !== false, 'Evita os "engasgos" na primeira vez que algo aparece.', { aquecerGPU292: true }),
      it('foco', 'Com a janela fora de foco: até 15 fps', c.fpsSemFoco3D && c.fpsSemFoco3D !== 'normal', 'O app em segundo plano não disputa a placa de vídeo.', { fpsSemFoco3D: '15' }),
      it('incr', 'Refazer só o que mudou (atualização incremental)', c.atualizacaoIncremental3D !== false, 'Mudou um objeto: só ele é refeito, não a cena toda.', { atualizacaoIncremental3D: true }),
      it('aa', 'Sem antialiasing e sem refração nos vidros', c.antialiasing3D !== true && c.refracaoVidros3D !== true, 'Os dois custam muito em telas grandes.', { antialiasing3D: false, refracaoVidros3D: false }),
      /* [340ª] "Para que mesmo tendo milhares de objetos, configurações de ajuste puderem tornar mais fluido e melhorar o desempenho no 2D e no 3D" */
      /* [341ª] "O 'assar' deve ser automático [...] Todas as opções desse tipo (assar, fundir) devem estar marcadas por padrão." */
      it('assarAuto341', 'Assar automaticamente o que pode ser assado (paredes, batentes, janelas, objetos parados)', c.assarAuto341 !== false, 'No IF-mapa com 13 prédios a rua passou de 20 mil para cerca de mil chamadas de desenho. A folha das portas e o que anda, acende ou tem script ficam de fora.', { assarAuto341: true }),
      it('hlodDist341', 'Fundir o que está longe (HLOD) também dentro da distância de renderização', c.hlodDentroDistancia341 !== false && c.hlodPortasJanelas !== false, 'Além do raio dos chunks ativos, portas, janelas e objetos grandes são desenhados por uma malha fundida por célula. Nada some.', { hlodDentroDistancia341: true, hlodPortasJanelas: true }),
      it('ritmo340', 'Lógica secundária em ritmo automático (sistemas que não mexem na câmera rodam 1 vez a cada 2–4 quadros quando o quadro pesa)', c.ritmoLogica340 == null || c.ritmoLogica340 === 'auto' || +c.ritmoLogica340 > 1, 'Mais de cem pequenos sistemas (sons, portas, relógios, veículos…) rodam por quadro; em mapas grandes eles são escalonados, com o tempo acumulado.', { ritmoLogica340: 'auto' }),
      it('mira340', 'Mira (objeto sob a cruz) testada até 30 vezes por segundo em cenas grandes', c.miraIntervaloMs340 == null || c.miraIntervaloMs340 === 'auto' || +c.miraIntervaloMs340 >= 33, 'O teste de mira percorre as malhas clicáveis; 30 vezes por segundo não se nota e poupa cerca de 1,5 ms por quadro.', { miraIntervaloMs340: 'auto' }),
      it('vis', 'Modo só visualização (quando for só olhar)', ativo(), 'Nada editável e desenho sob demanda com a câmera parada.', null),
    ].concat(itensPC4());
  }
  function itensMapa() {
    const M = MV(), v = V3(), m = (M && M._map) || (v && v._map); if (!m) return { m: null, itens: [] };
    const objs = m.objects || [], c = cfg();
    const it = (id, rot, feito, det, acao, rotAcao) => ({ id, rot, feito: !!feito, det, acao, rotAcao });
    const pesadas = objs.filter((o) => o && o.customMesh && Array.isArray(o.customMesh.vertices) && o.customMesh.vertices.length > 20000);
    const luzes = objs.filter((o) => o && /lumin|lampad|lâmpad|refletor|poste/i.test(String(o.tipo || ''))).length, pool = c.poolLuzes === 0 ? Infinity : (+c.poolLuzes || 6);
    let dup = 0; try { const D = window.Mapa2DDuplicados; if (D && D.encontrar && M && M._map) dup = (D.encontrar(M, { escopo: 'mapa' }).remover || []).length; } catch (e) { dup = 0; }
    let soltas = 0; try { soltas = window.PortasCopiasSoltas && PortasCopiasSoltas.acharCopias ? PortasCopiasSoltas.acharCopias(m).length : 0; } catch (e) { soltas = 0; }
    const fotosKB = Math.round(objs.reduce((s, o) => s + (o && typeof o.src === 'string' && o.src.startsWith('data:') ? o.src.length * 0.75 : 0), 0) / 1024);
    const ocultas = (m.layers || []).filter((l) => l && l.visivel === false).map((l) => l.id), nOcultos = objs.filter((o) => o && ocultas.includes(o.layerId)).length;
    const medidas = (m.medidas2d || []).length, setor = !!(m.setores3D && m.setores3D.auto);
    const assados = (m.assados || []).length, grupos = {}; objs.forEach((o) => { if (o && !o.assado) { const k = o.tipo + '|' + (o.modelo || ''); grupos[k] = (grupos[k] || 0) + 1; } });
    const repetidos = Object.keys(grupos).filter((k) => grupos[k] >= 30).sort((a, b) => grupos[b] - grupos[a]);
    const abrir3D = () => { try { if (M && m && window.App && App.openView3D) App.openView3D(m.id); } catch (e) { /* ignora */ } };
    return { m, itens: [
      it('tam', 'Tamanho: ' + objs.length + ' objetos, ' + (m.walls || []).length + ' paredes, ' + (m.portas || []).length + ' portas, ' + (m.janelas || []).length + ' janelas', objs.length < 3000, objs.length < 3000 ? 'Tamanho tranquilo para o corte por chunk.' : 'Mapa grande: corte por chunk, HLOD e limite por quadro fazem diferença (parte do app, acima).', null),
      it('dup', dup ? dup + ' objeto(s) duplicado(s) no mesmo lugar' : 'Sem objetos duplicados no mesmo lugar', !dup, 'Duplicado é desenhado duas vezes e pisca (z-fighting).', dup ? () => { try { window.Mapa2DDuplicados.identificar && window.Mapa2DDuplicados.identificar(M); } catch (e) { /* ignora */ } toast('⧉ Duplicados selecionados no mapa 2D — use "⧉ Remover duplicados" no cabeçalho para tirar.', 'ok', 4000); } : null, '⧉ Selecionar'),
      it('soltas', soltas ? soltas + ' porta(s) solta(s) copiada(s) em cima de outra' : 'Sem cópias soltas de portas', !soltas, 'Sobra de cópia de aba/pasta: a porta fica duas vezes no mesmo vão.', soltas && window.PortasCopiasSoltas && PortasCopiasSoltas.remover ? () => PortasCopiasSoltas.remover(m, PortasCopiasSoltas.acharCopias(m)) : null, '🗑️ Remover (Ctrl+Z desfaz)'),
      it('malha', pesadas.length ? pesadas.length + ' objeto(s) com malha própria muito grande (> 20 mil vértices)' : 'Sem malhas próprias muito grandes', !pesadas.length, pesadas.length ? 'Ex.: ' + pesadas.slice(0, 3).map((o) => esc(o.nome || o.tipo)).join(', ') + ' — simplifique no Modelador ou use o modelo do catálogo.' : 'Malhas do Modelador leves.', null),
      it('luzes', luzes + ' luminária(s)/poste(s) — ' + (pool === Infinity ? 'todas as luzes pontuais acesas' : 'até ' + pool + ' luz(es) pontual(is) ao mesmo tempo'), luzes <= pool || c.modoLuminarias3D === 'leve', 'Com muitas luzes, "Luminárias leves" ou um teto de luzes ao mesmo tempo seguram o FPS.', luzes > pool && c.modoLuminarias3D !== 'leve' ? () => setCfg({ modoLuminarias3D: 'leve' }).then(() => redesenhar()) : null, 'Luminárias leves'),
      it('medidas', medidas + ' medida(s) da Trena' + (c.medidas3dDesenho289 !== false && medidas ? ' desenhadas na cena 3D' : ''), !(medidas > 200 && c.medidas3dDesenho289 !== false), 'Centenas de medidas viram centenas de textos no 3D; dá para deixar só no 2D.', medidas > 200 && c.medidas3dDesenho289 !== false ? () => setCfg({ medidas3dDesenho289: false }).then(() => redesenhar()) : null, 'Só no 2D'),
      it('rep', repetidos.length ? 'Peças muito repetidas: ' + repetidos.slice(0, 3).map((k) => esc(k.split('|')[0]) + ' ×' + grupos[k]).join(', ') : 'Sem grupos grandes de peças repetidas fora do 🔥 Assar', !repetidos.length, 'Juntar peças iguais e paradas num desenho só (🔥 Assar — como o static batching do Unity e o Merge Actors do Unreal). Já assados: ' + assados + ' grupo(s).', null),
      /* [340ª] paredes, portas e janelas fora do 🔥 Assar: cada uma é uma (ou mais) chamada de desenho; no IF-mapa assar o que faltava levou de 1258 para 441 chamadas */
      (() => { const A = window.Assador, fora = (lista, kind) => (lista || []).filter((e) => e && !e.assado && (!A || !A.assavel || A.assavel(e, kind))).length; const nW = fora(m.walls, 'wall'), nP = fora(m.portas, 'porta'), nJ = fora(m.janelas, 'janela'), nO = fora(objs, 'object'), tot = nW + nP + nJ + nO;
        return it('assar340', tot >= 200 ? 'Fora do 🔥 Assar: ' + nW + ' parede(s), ' + nP + ' porta(s), ' + nJ + ' janela(s) e ' + nO + ' objeto(s) parado(s)' : 'Quase tudo o que é parado já está no 🔥 Assar (ou o mapa é pequeno)', tot < 200, 'Cada peça solta é pelo menos uma chamada de desenho por quadro. Assar junta as paradas por material e por célula de 40 m; continuam editáveis e dá para desassar no painel 🔥 Assar.', tot >= 200 && A && A.assarTudo ? () => { const r = A.assarTudo(m, { prefixo: '' }); toast('🔥 Assado: ' + r.n + ' peça(s) em ' + r.grupos + ' grupo(s)' + (r.ignorados ? ' · ' + r.ignorados + ' ficaram de fora (mexem, acendem ou têm script)' : '') + '. Para desfazer: painel 🔥 Assar › desassar.', 'ok', 6000); setTimeout(() => { if (painel && painel.isConnected) desenharLista(); }, 400); } : null, '🔥 Assar o que falta'); })(),
      it('setor', setor ? 'Setorização automática ligada' : 'Setorização automática desligada', setor || objs.length < 1500, 'Divide o mapa em setores e carrega por perto (Configurações 3D › 🧊 Setorização automática).', !setor && objs.length >= 1500 ? () => { abrir3D(); toast('🧊 Ligue em Configurações 3D › Setorização automática (este mapa).', 'ok', 4000); } : null, 'Onde fica'),
      it('fotos', fotosKB ? 'Imagens dentro do mapa: ' + (fotosKB > 1024 ? (fotosKB / 1024).toFixed(1) + ' MB' : fotosKB + ' KB') : 'Sem imagens pesadas dentro do mapa', fotosKB < 8 * 1024, 'Fotos grandes deixam a abertura e a gravação do mapa lentas.', null),
      it('ocultas', ocultas.length ? ocultas.length + ' camada(s) oculta(s) com ' + nOcultos + ' objeto(s)' : 'Sem camadas ocultas', true, 'Camada oculta não é desenhada (não pesa no FPS), mas continua no arquivo.', null),
    ] };
  }
  function redesenhar() { try { const v = V3(); if (v && v._engine && v._engine.setConfig) v._engine.setConfig(cfg()); } catch (e) { /* ignora */ } if (painel && painel.isConnected) desenharLista(); }
  let painel = null;
  function abrirLista(foco) {
    css();
    if (painel && painel.isConnected && foco !== 'pc4') { painel.remove(); painel = null; return; }
    if (painel) painel.remove(); painel = document.createElement('div'); painel.className = 'otim337'; painel.setAttribute('role', 'dialog');
    painel.innerHTML = '<div class="oCab"><b>⚡ Otimizações — o app e este mapa</b><button type="button" class="icon-btn sm" data-a="atualizar" title="Conferir de novo">↻</button><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div><div class="oCorpo"></div>';
    document.body.appendChild(painel);
    painel.querySelector('[data-a="fechar"]').onclick = () => { painel.remove(); painel = null; };
    painel.querySelector('[data-a="atualizar"]').onclick = () => desenharLista();
    ['pointerdown', 'mousedown', 'click', 'wheel', 'keydown'].forEach((t) => painel.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(painel, painel.querySelector('.oCab'), {}); } catch (e) { /* ignora */ }
    try { if (window.Utils && Utils.bringToFront) Utils.bringToFront(painel); } catch (e) { /* ignora */ }
    desenharLista(); if (foco === 'pc4') { const h5 = painel.querySelector('[data-pc4tit]'); if (h5) h5.scrollIntoView({ block: 'start' }); }
  }
  function desenharLista() {
    if (!painel) return; const corpo = painel.querySelector('.oCorpo'), app = itensApp(), mp = itensMapa();
    const nA = app.filter((x) => !x.feito && !/^pc4_/.test(x.id)).length, nM = mp.itens.filter((x) => !x.feito).length;
    let h = '<div class="oResumo">✅ = já está assim · 💡 = sugerido. Os botões aplicam na hora (Configurações 3D; Ctrl+Z não desfaz configurações — clique de novo para voltar).</div>';
    h += '<h5>O app (vale para todos os mapas) — ' + (nA ? nA + ' sugestão(ões)' : 'tudo em dia') + '</h5>';
    const linhaApp = (x) => '<div class="oItem"><span>' + ok(x.feito) + '</span><span>' + esc(x.rot) + '<small>' + esc(x.det) + '</small></span>' + (x.id === 'vis' ? '<button type="button" class="btn secondary sm" data-vis>' + (ativo() ? 'Sair' : '👁️ Ligar') + '</button>' : (!x.feito && x.patch ? '<button type="button" class="btn secondary sm" data-app="' + x.id + '">Aplicar</button>' : '<span></span>')) + '</div>';
    const ehPC4 = (x) => /^pc4_/.test(x.id), p4 = app.filter(ehPC4), n4 = p4.filter((x) => !x.feito && x.patch).length;
    h += app.filter((x) => !ehPC4(x)).map(linhaApp).join('');
    h += '<button type="button" class="btn sm" data-cartao style="margin:8px 0 2px">🏁 Aplicar o cartão "Melhor desempenho (1000 m)"</button>';
    if (p4.length) h += '<h5 data-pc4tit>Computador com 4 GB e sem placa de vídeo — ' + (n4 ? n4 + ' por aplicar' : 'tudo aplicado') + '</h5><div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 4px">' + (n4 ? '<button type="button" class="btn sm" data-pc4="todas">Aplicar todas</button>' : '') + (cfg().pc4antes377 ? '<button type="button" class="btn secondary sm" data-pc4="voltar" title="Devolve o que estava configurado antes de “Aplicar todas”">↩ Voltar ao que era</button>' : '') + '</div>' + p4.map(linhaApp).join('');
    h += '<h5>Este mapa' + (mp.m ? ' — "' + esc(mp.m.nome || '') + '"' : '') + ' — ' + (mp.m ? (nM ? nM + ' sugestão(ões)' : 'tudo em dia') : 'nenhum mapa aberto') + '</h5>';
    h += mp.itens.map((x, i) => '<div class="oItem"><span>' + ok(x.feito) + '</span><span>' + x.rot + '<small>' + x.det + '</small></span>' + (x.acao ? '<button type="button" class="btn secondary sm" data-mapa="' + i + '">' + esc(x.rotAcao || 'Abrir') + '</button>' : '<span></span>') + '</div>').join('');
    corpo.innerHTML = h;
    corpo.querySelectorAll('[data-app]').forEach((b) => { b.onclick = async () => { const x = app.find((y) => y.id === b.dataset.app); if (x && x.patch) { await setCfg(x.patch); toast('⚡ ' + x.rot); redesenhar(); } }; });
    corpo.querySelectorAll('[data-mapa]').forEach((b) => { b.onclick = async () => { const x = mp.itens[+b.dataset.mapa]; if (x && x.acao) { await x.acao(); setTimeout(desenharLista, 400); } }; });
    corpo.querySelectorAll('[data-pc4]').forEach((b) => { b.onclick = async () => { const R = Renderizador377; if (b.dataset.pc4 === 'todas') { await R.aplicarTodas(); toast('⚡ Recomendações aplicadas. A placa de vídeo econômica vale ao recarregar a página.', 'ok', 4500); } else { await R.voltarTodas(); toast('↩ Configurações de antes devolvidas.'); } redesenhar(); } ; });
    const bv = corpo.querySelector('[data-vis]'); if (bv) bv.onclick = async () => { await definir(!ativo()); desenharLista(); };
    const bc = corpo.querySelector('[data-cartao]'); if (bc) bc.onclick = async () => { try { const MC = window.MapConfig, p = (MC.presetsFabrica() || []).find((x) => x.id === 'melhor-desempenho-1000'); if (p) { await MC.aplicarPreset3D(p.valores); toast('🏁 Cartão aplicado: Melhor desempenho (1000 m)'); redesenhar(); } } catch (e) { console.warn('[Otimizações] cartão', e); } };
  }

  /* ═════════ vigia ═════════ */
  setInterval(() => {
    try {
      botoes3D(); botaoConfig(); secaoConfig(); instalarDesenho();
      const v = V3(), no3D = !!(v && v._running);
      if (ativo() && no3D && !travado) travar(true);
      if (travado && (!ativo() || !no3D)) { if (!ativo()) travar(false); }
    } catch (e) { /* ignora */ }
  }, 600);

  window.ModoVisualizacao337 = { definir, ativo, abrirLista, itensApp, itensMapa, _estado: () => ({ travado, desenhos, desenhosPulados }) };
})();
