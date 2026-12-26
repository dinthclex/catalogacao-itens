/* js/vidros-renderizacao.js — [336ª] VER ATRAVÉS DO VIDRO sem objetos sumindo e reaparecendo (window.VidrosRenderizacao336).
 *
 * Pedido (verbatim): "Ao olhar através de um vidro, alguns objetos acabam sumindo e reaparecendo. Pesquise nos sites de engines como unreal e
 * Unity e fóruns de construção de motores de cenários 3D, para observar quais as soluções e metodologias usadas nessa situação. Depois,
 * implemente no motor de nosso app. Coloque no modo estudo em uma aba sobre renderização de cenários."
 *
 * CAUSAS ACHADAS NO MOTOR (duas, independentes):
 *   1. OCLUSÃO POR SETORES (Engine3D._buildOcclusionSectors): o mapa vira uma grade de cômodos; o que está noutro cômodo nem é desenhado.
 *      Só as JANELAS presas a uma parede abriam a grade. Bloqueavam a visão (e escondiam o outro lado): portas de vidro FECHADAS (Porta 4,
 *      portas com visor), DIVISÓRIAS de vidro (que são paredes) e janelas/portas SOLTAS em cima de uma parede. Além disso a grade só era
 *      montada ao abrir a cena: abrir/fechar uma porta não mudava nada. E perto do vidro a câmera cai numa célula "de parede" (sem setor) e o
 *      corte desliga; um passo depois liga de novo — o "some e reaparece".
 *   2. ORDEM DOS TRANSPARENTES: o three.js desenha os objetos transparentes de trás para a frente pela distância do CENTRO de cada um. Um vidro
 *      grande tem o centro longe; o vidro era desenhado ANTES de um objeto transparente que está atrás dele e, como gravava profundidade
 *      (depthWrite), o objeto de trás era recusado no teste de profundidade — some em alguns ângulos e volta em outros.
 *
 * O QUE AS ENGINES FAZEM (pesquisa — ver assets/pesquisas/…-336): Unity e Unreal desenham os translúcidos depois dos opacos, ordenados
 * por distância, SEM gravar profundidade (ZWrite Off / translucency), com prioridade de ordenação ajustável (render queue / Translucency
 * Sort Priority); vidros grandes são divididos em pedaços ou ordenados pelo limite (bounds) e não pelo pivô; para casos difíceis há OIT
 * (order-independent transparency: weighted blended, depth peeling) ou dithering. Na oclusão (portais/PVS, "occlusion culling" do Unity e
 * Unreal), vidro NÃO é oclusor: só malhas opacas entram como "occluder"; portas/janelas são portais.
 *
 * O QUE FOI FEITO AQUI (as duas opções em Configurações 3D › "🪟 Vidros e transparência", ligadas por padrão):
 *   A. VIDRO NÃO É OCLUSOR: na grade de setores, porta de vidro/visor (ou com postigo) não fecha o vão, divisória com vidro não conta como
 *      parede, janela/porta solta em cima de uma parede abre o vão; abrir/fechar porta remonta a grade (só dela, sem refazer a cena).
 *   B. ORDEM PELO PONTO MAIS PRÓXIMO + VIDRO SEM PROFUNDIDADE: os transparentes são ordenados pela distância até a superfície da esfera que os
 *      envolve (não até o centro), e vidros/transparentes não gravam profundidade (o objeto atrás sempre passa no teste).
 *   C. Modo estudo: "🎞️ Renderização de cenários — ver através do vidro" (2D interativo, 3D lado a lado com e sem as correções e o texto).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligadoOclusao = () => cfg().vidroOclusao336 !== false;
  const ligadoOrdem = () => cfg().vidroOrdem336 !== false;
  /* tipos de porta que, fechados, ainda deixam ver o outro lado (vidro, visor, grade) */
  const PORTA_OPACA = { padrao: 1, madeira: 1, metal: 1, preta_lambri: 1, azul_lisa: 1, metal_amarela_cadeado: 1, metal_fixadores_pegador: 1, metal_veneziana_baixa: 1, div_giro: 1, div_correr: 1, grade_dupla: 1, metal_amarela_x: 1 };
  const portaVeAtraves = (d) => !!d && (d.postigo === true || !PORTA_OPACA[d.tipo || 'padrao']);
  const paredeDeVidro = (w) => { try { const dv = w && w.divisoria; if (dv && /vidro/i.test(JSON.stringify(dv))) return true; return /vidro|glass/i.test(String((w && (w.material || w.tipo)) || '')); } catch (e) { return false; } };

  /* ─────────────── A. oclusão por setores: vidro não é oclusor ─────────────── */
  function mapaParaOclusao(md) {
    const walls = (md.walls || []).filter((w) => !paredeDeVidro(w));
    const portas = (md.portas || []).map((d) => (d && !d.parentWallId ? d : (portaVeAtraves(d) ? Object.assign({}, d, { aberta: true }) : Object.assign({}, d, { aberta: abertaAgora(d) }))));
    const janelas = (md.janelas || []).slice();
    /* soltas em cima de uma parede: vira vão daquela parede (só para a grade) */
    const encaixar = (el, lista) => {
      if (el.parentWallId) return; const x = +el.x, z = +el.y; if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      let melhor = null;
      walls.forEach((w) => { if ((w.piso || 0) !== (el.piso || 0)) return; const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L = Math.hypot(dx, dz); if (L < 1e-3) return; const ux = dx / L, uz = dz / L, t = (x - w.x1) * ux + (z - w.y1) * uz; if (t < -0.05 || t > L + 0.05) return; const d = Math.abs((x - w.x1) * -uz + (z - w.y1) * ux); const lim = (+w.espessura || 0.15) / 2 + 0.2; if (d > lim) return; if (Math.abs(Math.sin((+el.angulo || 0) - Math.atan2(dz, dx))) > 0.35) return; if (!melhor || d < melhor.d) melhor = { w, t, d }; });
      if (melhor) lista.push(Object.assign({}, el, { parentWallId: melhor.w.id, posAoLongoDaParede: melhor.t, aberta: true }));
    };
    (md.janelas || []).forEach((j) => encaixar(j, janelas));
    (md.portas || []).forEach((d) => { if (!d.parentWallId && (portaVeAtraves(d) || d.aberta)) encaixar(d, portas); });
    return Object.assign({}, md, { walls, portas, janelas });
  }
  /* [348ª] "Ao fechar a porta, o cenário atrás somente deve descarregar, quando a porta completar a animação de fechar. Atualmente, está
   * desaparecendo antes de fechar a porta completamente." — o dado da porta vira 0° no clique; a grade de setores fechava o vão na hora. Agora
   * a porta conta como aberta enquanto o ÂNGULO ANIMADO (Engine3D._doorRuntime) ainda não chegou a fechado; ao abrir, já no 1º grau. */
  let _eng348 = null;
  const abertaAgora = (d) => { if (!d) return false; if (d.aberta || (+d.anguloAbertura || 0) > 5) return true; const rt = _eng348 && _eng348._doorRuntime && _eng348._doorRuntime.get(d.id); return !!(rt && Math.abs(+rt.anguloAtualAnim || 0) > 1); };
  const assinaturaPortas = (md) => (md && md.portas ? md.portas.map((d) => d.id + (abertaAgora(d) ? '1' : '0')).join(',') : '');
  function instalarOclusao() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildOcclusionSectors) return false; if (E.prototype._buildOcclusionSectors._v336) return true;
    const b0 = E.prototype._buildOcclusionSectors;
    E.prototype._buildOcclusionSectors = function (md) {
      _eng348 = this; this._occAss336 = assinaturaPortas(md);
      if (!md || !ligadoOclusao()) return b0.call(this, md);
      let m2 = md; try { m2 = mapaParaOclusao(md); } catch (e) { m2 = md; }
      return b0.call(this, m2);
    };
    E.prototype._buildOcclusionSectors._v336 = true;
    /* abrir/fechar porta (ou trocar a opção) remonta só a grade de setores */
    const u0 = E.prototype._updateSectorOcclusionCulling;
    if (u0 && !u0._v336) {
      E.prototype._updateSectorOcclusionCulling = function (camera) {
        try {
          _eng348 = this; const md = this.mapData, ch = assinaturaPortas(md) + '|' + ligadoOclusao();
          if (md && this._floorInfo && this._occChave336 !== undefined && this._occChave336 !== ch && performance.now() - (this._occT336 || 0) > 250) { this._occT336 = performance.now(); this._buildOcclusionSectors(md); }
          this._occChave336 = ch;
        } catch (e) { /* ignora */ }
        return u0.apply(this, arguments);
      };
      E.prototype._updateSectorOcclusionCulling._v336 = true;
    }
    return true;
  }

  /* ─────────────── B. ordem dos transparentes + vidro sem profundidade ─────────────── */
  const _esf = new Map(); let _quadro = -1;
  function distSuperficie(item, cam, T) {
    const o = item.object; let c = _esf.get(o.id);
    if (!c) {
      const g = o.geometry; let r = 0, x = 0, y = 0, z = 0;
      try { if (g && !g.boundingSphere) g.computeBoundingSphere(); const bs = g && g.boundingSphere; if (bs) { const v = new T.Vector3().copy(bs.center).applyMatrix4(o.matrixWorld); x = v.x; y = v.y; z = v.z; const e = o.matrixWorld.elements; r = bs.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])); } else { x = o.matrixWorld.elements[12]; y = o.matrixWorld.elements[13]; z = o.matrixWorld.elements[14]; } } catch (e) { /* ignora */ }
      c = Math.max(0, Math.hypot(x - cam.x, y - cam.y, z - cam.z) - (o.isInstancedMesh ? 0 : r)); _esf.set(o.id, c);
    }
    return c;
  }
  function ordenar(eng) {
    const R = eng && eng.renderer, T = eng && eng.THREE; if (!R || !T || !R.setTransparentSort) return;
    if (R._ordem336 === eng) return; R._ordem336 = eng;
    R.setTransparentSort(function (a, b) {
      if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
      if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
      if (!ligadoOrdem() || eng._sem336) { if (a.z !== b.z) return b.z - a.z; return a.id - b.id; }
      const f = R.info && R.info.render ? R.info.render.frame : 0; if (f !== _quadro) { _quadro = f; _esf.clear(); }
      const cam = (eng.camera3 && eng.camera3.position) || (eng.camera && eng.camera.position) || { x: 0, y: 0, z: 0 };
      const da = distSuperficie(a, cam, T), db = distSuperficie(b, cam, T);
      if (da !== db) return db - da;   /* de trás para a frente pela superfície mais próxima */
      if (a.z !== b.z) return b.z - a.z; return a.id - b.id;
    });
  }
  /* vidros e transparentes deixam de gravar profundidade (mantém quem pediu explicitamente: userData.manterProfundidade) */
  function semProfundidade(eng) {
    if (!eng || !eng.scene || !ligadoOrdem()) return;
    /* [372ª] antes: varredura da cena inteira a cada 4 s mesmo sem nada novo; agora só quando a estrutura da cena muda (IndiceCena372) — e, sem o índice, como era */
    const IC = window.IndiceCena372;
    if (IC) { if (!IC.mudouEm(eng.scene, 'vidros336') && (eng._dwT336 || 0) > performance.now() - 30000) return; eng._dwT336 = performance.now(); }
    else { const n = eng.scene.children.length + ':' + ((eng._pickMeshes && eng._pickMeshes.length) || 0); if (eng._dw336 === n && (eng._dwT336 || 0) > performance.now() - 4000) return; eng._dw336 = n; eng._dwT336 = performance.now(); }
    eng.scene.traverse((x) => {
      const ms = x.material ? [].concat(x.material) : null; if (!ms) return;
      ms.forEach((m) => { if (!m || m.userData && (m.userData.dw336 || m.userData.manterProfundidade)) return; if (m.transparent && m.opacity < 0.98 && m.depthWrite && !m.isShadowMaterial && !m.isLineBasicMaterial) { m.depthWrite = false; m.userData = m.userData || {}; m.userData.dw336 = true; m.needsUpdate = true; } });
    });
  }
  setInterval(() => { try { const V = window.View3D, e = V && V._engine; if (e && e.renderer) { ordenar(e); semProfundidade(e); } } catch (er) { /* ignora */ } }, 1000);
  (function tentar(n) { if (!instalarOclusao() && n < 200) setTimeout(() => tentar(n + 1), 150); })(0);

  /* ─────────────── Configurações 3D › 🪟 Vidros e transparência ─────────────── */
  setInterval(() => {
    const ref = document.getElementById('mc-espelho3d'), sec = ref && ref.closest('.mapconfig-section'); if (!sec || document.getElementById('mc-sec-vidros336')) return;
    const c = cfg(), box = document.createElement('div'); box.className = 'mapconfig-section'; box.id = 'mc-sec-vidros336';
    box.innerHTML = '<h4>🪟 Vidros e transparência</h4>'
      + '<label class="field" style="display:flex;gap:8px;align-items:flex-start" title="Na oclusão por setores (o que está noutro cômodo nem é desenhado), vidro não esconde o outro lado: porta de vidro ou com visor/postigo, divisória com vidro e janela/porta solta em cima de uma parede. Abrir/fechar uma porta atualiza na hora."><input type="checkbox" id="mc-vidro-oclusao336"' + (c.vidroOclusao336 !== false ? ' checked' : '') + ' style="margin-top:3px"><span><span class="lbl">Ver através de vidros (oclusão por cômodos)</span><br><span class="d">Padrão: ligado. Sem isto, o que está atrás de uma porta ou divisória de vidro pode sumir e reaparecer.</span></span></label>'
      + '<label class="field" style="display:flex;gap:8px;align-items:flex-start;margin-top:8px" title="Os objetos transparentes são desenhados de trás para a frente pela superfície mais próxima (e não pelo centro), e vidros não gravam profundidade — como o ZWrite Off do Unity e a translucidez do Unreal."><input type="checkbox" id="mc-vidro-ordem336"' + (c.vidroOrdem336 !== false ? ' checked' : '') + ' style="margin-top:3px"><span><span class="lbl">Ordem certa dos transparentes atrás do vidro</span><br><span class="d">Padrão: ligado. Evita que um objeto transparente (outro vidro, água, peças semitransparentes) suma atrás de um vidro grande.</span></span></label>'
      + '<div style="margin-top:8px"><button type="button" class="btn secondary sm" id="mc-vidro-estudo336">🔬 Estudo: renderização de cenários (ver através do vidro)</button></div>';
    sec.parentNode.insertBefore(box, sec.nextSibling);
    const set = (k, v) => { try { if (window.MapConfig && MapConfig.set) MapConfig.set({ [k]: v }); else if (window.MapConfig) MapConfig._cache[k] = v; } catch (e) { /* ignora */ } };
    box.querySelector('#mc-vidro-oclusao336').addEventListener('change', (e) => set('vidroOclusao336', e.target.checked));
    box.querySelector('#mc-vidro-ordem336').addEventListener('change', (e) => { set('vidroOrdem336', e.target.checked); try { const eng = window.View3D && View3D._engine; if (eng && eng.scene && !e.target.checked) eng.scene.traverse((x) => [].concat(x.material || []).forEach((m) => { if (m && m.userData && m.userData.dw336) { m.depthWrite = true; delete m.userData.dw336; m.needsUpdate = true; } })); } catch (er) { /* ignora */ } });
    box.querySelector('#mc-vidro-estudo336').addEventListener('click', () => estudo());
  }, 800);

  /* ─────────────── C. modo estudo ─────────────── */
  const TXT = {
    oque: '<h4>Por que algo some atrás do vidro</h4><p>Um motor 3D desenha em <b>duas levas</b>: primeiro os opacos (em qualquer ordem — o <b>z-buffer</b> guarda a profundidade de cada pixel e decide quem fica na frente), depois os <b>transparentes</b>, de trás para a frente, misturando a cor com o que já está na tela. Dois problemas clássicos:</p>'
      + '<p><b>1. Ordem.</b> A ordem dos transparentes é por objeto, pela distância do <b>centro</b> de cada um. Um vidro grande tem o centro longe da câmera mesmo quando a parte que você olha está perto; ele acaba desenhado <b>antes</b> de um objeto transparente que está atrás dele. Se o vidro <b>grava profundidade</b>, o objeto de trás é recusado no teste de profundidade: <b>some</b>. Um passo para o lado muda as distâncias e ele <b>volta</b>.</p>'
      + '<p><b>2. Oclusão (corte do que não se vê).</b> Para ganhar FPS, o app divide a planta em cômodos (setores) e não desenha o que está noutro cômodo. Se um vidro conta como parede, o outro lado deixa de existir para o motor; e perto do vidro a câmera às vezes cai numa célula sem cômodo e o corte desliga — o "pisca".</p>',
    engines: '<h4>Como as engines resolvem</h4><p><b>Unity</b>: filas de renderização (Background, Geometry, AlphaTest, Transparent, Overlay); os transparentes vêm depois e são ordenados de trás para a frente; shaders transparentes usam <code>ZWrite Off</code>; quando a ordem por objeto não basta, ajusta-se a fila (render queue) ou o "sorting fudge"/prioridade. <b>Unreal</b>: materiais translúcidos não gravam profundidade; a ordem é pelo limite (bounds) do objeto, com <i>Translucency Sort Priority</i> para forçar casos; "Separate Translucency" e dithering (TAA) para casos difíceis. <b>Ordem independente</b> (OIT): <i>weighted blended OIT</i> (McGuire e Bavoil, 2013) e <i>depth peeling</i> dispensam a ordenação, a um custo maior. Na oclusão, só malhas <b>opacas</b> entram como oclusoras; portas e janelas são <b>portais</b>.</p>',
    app: '<h4>O que o app faz agora</h4><p>(1) <b>Vidro não é oclusor</b>: porta de vidro/visor ou com postigo, divisória com vidro e janela/porta solta em cima de uma parede deixam ver o outro cômodo; abrir ou fechar uma porta atualiza na hora. (2) <b>Ordem pela superfície mais próxima</b>: cada transparente é ordenado pela distância até a esfera que o envolve, não até o centro. (3) <b>Vidro sem profundidade</b> (como o ZWrite Off). Tudo em Configurações 3D › 🪟 Vidros e transparência (ligado por padrão).</p>',
  };
  function estudo(opc) {
    const E3 = window.Estudo320; if (!E3) { try { Utils.toast('Modo estudo indisponível nesta versão.'); } catch (e) { /* ignora */ } return; }
    const o = opc || {};
    let ordemCentro = false, vidroProf = false, vidroOclusor = false, camX = 0.15;   /* começa como o app faz agora; marque "como antes" para ver o problema */
    E3.janela({ titulo: '🎞️ Renderização de cenários — ver através do vidro', voz: !!o.voz, aba: o.aba || 'r2d',
      abas: [{ id: 'r2d', rotulo: '📐 2D — ordem e oclusão' }, { id: 'r3d', rotulo: '🧊 3D — com e sem a correção' }, { id: 'oque', rotulo: '📖 O que é' }, { id: 'eng', rotulo: '🏗️ Unity, Unreal e OIT' }],
      aoTrocar(id, api) {
        if (id === 'oque') { api.texto(TXT.oque + TXT.app, 'Transparentes são desenhados de trás para a frente; um vidro grande pode passar na frente de quem está atrás dele.'); return; }
        if (id === 'eng') { api.texto(TXT.engines, 'Unity e Unreal desenham translúcidos sem gravar profundidade e ordenam pelo limite do objeto.'); return; }
        if (id === 'r2d') {
          E3.controles(api, [['range', 'Câmera (de lado a lado)', 0, 100, 1, Math.round(camX * 100), (v) => { camX = v / 100; }, (v) => v + '%'],
            ['check', 'ordenar pelo CENTRO (como antes)', ordemCentro, (v) => { ordemCentro = v; }], ['check', 'vidro grava profundidade (como antes)', vidroProf, (v) => { vidroProf = v; }], ['check', 'vidro conta como parede na oclusão (como antes)', vidroOclusor, (v) => { vidroOclusor = v; }]]);
          E3.tela2D(api, (g, W, H) => {
            g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H);
            const X = (u) => 30 + u * (W - 60), Y = (v) => 30 + v * (H - 90);
            /* vidro: linha comprida horizontal no meio; objeto transparente atrás (em cima); câmera embaixo */
            const vid = { x0: 0.05, x1: 0.95, y: 0.45 }, obj = { x: 0.75, y: 0.22, r: 0.06 }, cam = { x: camX, y: 0.9 };
            const d = (p) => Math.hypot(p.x - cam.x, p.y - cam.y);
            const cVid = { x: (vid.x0 + vid.x1) / 2, y: vid.y }, pertoVid = { x: Math.max(vid.x0, Math.min(vid.x1, cam.x)), y: vid.y };
            const dVid = ordemCentro ? d(cVid) : d(pertoVid), dObj = ordemCentro ? d(obj) : Math.max(0, d(obj) - obj.r);
            const vidroPrimeiro = dVid > dObj;   /* de trás para a frente: o mais longe primeiro */
            const some = (vidroPrimeiro && vidroProf) || vidroOclusor;
            /* cômodos */
            g.fillStyle = 'rgba(56,189,248,.06)'; g.fillRect(X(0), Y(0), X(1) - X(0), Y(vid.y) - Y(0)); g.fillStyle = 'rgba(250,204,21,.05)'; g.fillRect(X(0), Y(vid.y), X(1) - X(0), Y(1) - Y(vid.y));
            g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('cômodo B', X(0.02), Y(0.04)); g.fillText('cômodo A (câmera)', X(0.02), Y(0.98));
            /* raios de visão */
            g.strokeStyle = 'rgba(226,232,240,.25)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(cam.x), Y(cam.y)); g.lineTo(X(obj.x), Y(obj.y)); g.stroke(); g.setLineDash([]);
            /* vidro */
            g.strokeStyle = vidroOclusor ? '#ef4444' : '#7dd3fc'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(vid.x0), Y(vid.y)); g.lineTo(X(vid.x1), Y(vid.y)); g.stroke(); g.lineWidth = 1;
            g.fillStyle = '#7dd3fc'; g.beginPath(); g.arc(X(cVid.x), Y(cVid.y), 5, 0, 7); g.fill(); g.fillText('centro do vidro', X(cVid.x) + 8, Y(cVid.y) - 8);
            if (!ordemCentro) { g.strokeStyle = '#7dd3fc'; g.beginPath(); g.arc(X(pertoVid.x), Y(pertoVid.y), 7, 0, 7); g.stroke(); g.fillText('ponto mais próximo', X(pertoVid.x) + 10, Y(pertoVid.y) + 16); }
            /* objeto transparente */
            g.globalAlpha = some ? 0.15 : 0.85; g.fillStyle = '#a78bfa'; g.beginPath(); g.arc(X(obj.x), Y(obj.y), obj.r * (W - 60), 0, 7); g.fill(); g.globalAlpha = 1;
            g.fillStyle = some ? '#f87171' : '#86efac'; g.fillText(some ? 'objeto atrás do vidro: SOME' : 'objeto atrás do vidro: aparece', X(obj.x) - 60, Y(obj.y) - obj.r * (W - 60) - 8);
            /* câmera */
            g.fillStyle = '#facc15'; g.beginPath(); g.moveTo(X(cam.x), Y(cam.y) - 10); g.lineTo(X(cam.x) - 8, Y(cam.y) + 6); g.lineTo(X(cam.x) + 8, Y(cam.y) + 6); g.fill(); g.fillText('câmera', X(cam.x) + 12, Y(cam.y) + 4);
            g.fillStyle = '#e2e8f0'; g.fillText('ordem de desenho dos transparentes: ' + (vidroPrimeiro ? '1º vidro, 2º objeto' : '1º objeto, 2º vidro') + '   ·   distâncias: vidro ' + dVid.toFixed(2) + ', objeto ' + dObj.toFixed(2), 14, H - 34);
            g.fillText(vidroOclusor ? 'oclusão: o vidro é parede → o cômodo B nem é desenhado' : (some ? 'o vidro foi desenhado antes e gravou profundidade → o objeto de trás falha no teste de profundidade' : 'sem gravar profundidade (ou desenhado depois), o vidro só mistura a cor por cima'), 14, H - 14);
          });
          api.texto('<p>Começa como o app faz agora (objeto sempre visível). Marque "ordenar pelo centro" e "vidro grava profundidade" e mova a câmera de um lado ao outro: o objeto transparente atrás do vidro some e reaparece conforme a posição. "Vidro conta como parede" mostra o outro problema (a oclusão por cômodos).</p>', 'Ordem pelo ponto mais próximo, vidro sem profundidade e vidro que não é oclusor.');
          return;
        }
        if (id === 'r3d') {
          let corrigir = true;
          E3.controles(api, [['check', 'com as correções (desmarque para ver como era)', true, (v) => { corrigir = v; aplicar(); }]]);
          let st0 = null;
          const aplicar = () => { const st = st0; if (!st || !st.E || !st.E.scene) return; st.E._sem336 = !corrigir; st.E.scene.traverse((x) => { [].concat(x.material || []).forEach((m) => { if (m && m.transparent && m.opacity < 0.98) { m.depthWrite = !corrigir; m.needsUpdate = true; } }); }); };
          E3.cena3D(api, { tipo: 'vazio', afastar: 1.6, mapa: (m) => {
            m.walls = [{ id: 'w-r1', x1: -2, y1: 0, x2: -0.5, y2: 0, height: 2.4, espessura: 0.12, piso: 0 }, { id: 'w-r2', x1: 0.5, y1: 0, x2: 2, y2: 0, height: 2.4, espessura: 0.12, piso: 0 }];
            m.portas = [{ id: 'p-r', tipo: 'aluminio_vidro_bandeira', parentWallId: 'w-r1', posAoLongoDaParede: 0.75, largura: 1.21, altura: 2.2, piso: 0, aberta: false }];
            m.janelas = [{ id: 'j-r', tipo: 'padrao', parentWallId: 'w-r2', posAoLongoDaParede: 0.75, largura: 1.2, altura: 1.2, alturaPeitoril: 0.9, piso: 0 }];
            m.objects = (m.objects || []).concat([{ id: 'o-r1', tipo: 'armario', modelo: 'real_madeira1', x: -1.25, y: -0.9, piso: 0, opacidade: 0.55, cor: '#a855f7' }, { id: 'o-r2', tipo: 'cadeira', x: 1.25, y: -0.9, piso: 0, opacidade: 0.6 }]);
          } }).then((st) => { st0 = st; if (!st || !st.E) return; ordenar(st.E); if (st.orb) { st.orb.alvo = new st.T.Vector3(0, 1.0, -0.4); st.orb.d = 4.2; st.orb.yaw = 0.25; st.orb.pitch = 0.12; } setTimeout(aplicar, 400); });
          api.texto('<p>Uma porta de vidro e uma janela; atrás delas, um armário e uma cadeira semitransparentes. Gire a cena (arraste): com as correções eles aparecem sempre através do vidro; sem elas, somem em alguns ângulos.</p>', 'Gire a cena para ver os objetos através da porta de vidro.');
        }
      } });
  }
  (function reg(n) { const D = window.ObjDocsEstudos || (window.ObjDocsEstudos = {}); ['janela', 'porta'].forEach((t) => { D[t] = D[t] || []; if (!D[t].some((x) => x.id336)) D[t].push({ id336: true, rotulo: '🎞️ Renderização de cenários — ver através do vidro', abrir: estudo }); }); if (n < 3) setTimeout(() => reg(n + 1), 1500); })(0);
  window.VidrosRenderizacao336 = { mapaParaOclusao, portaVeAtraves, paredeDeVidro, estudo };
})();
