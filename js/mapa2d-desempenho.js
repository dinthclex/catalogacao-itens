/* [260ª] DESEMPENHO DO MAPA 2D COM MILHARES DE OBJETOS — window.Mapa2DDesempenho
 *
 * Pedido: "deve haver algum jeito ou algum método inovador para que, quando tiver milhares de objetos no mapa, não diminua grandemente o
 * FPS, no mapa 2D. Um limite de objetos renderizados ou apenas desenhar algumas camadas ou desenhar objetos mais acima ou de maior
 * destaque."
 *
 * Três mecanismos que se somam (Configurações 2D › ⚡ Desempenho do 2D):
 *
 * 1) QUADRO EM CACHE DURANTE O MOVIMENTO (refinamento progressivo, como os mapas de satélite): enquanto a vista está sendo arrastada,
 *    girada ou com a roda do mouse, o último quadro completo é reaproveitado — copiado com a transformação afim que leva a vista antiga
 *    na nova (translação + rotação + escala, 1 drawImage, custo constante). A cada 0,35 s de gesto contínuo (ou quando a vista para) o
 *    quadro é redesenhado de verdade e vira o novo cache. O que entra pela borda fica no fundo até esse redesenho. Só vale a partir de
 *    N objetos (padrão 1.500).
 *
 * 2) ORÇAMENTO DE DESENHO POR PRIORIDADE: no máximo N objetos com o desenho completo por quadro (padrão 3.000; 0 = sem limite). A
 *    prioridade é: selecionado / sob o mouse / em destaque (scripts) / com patrimônio associado → depois o critério escolhido: "mais
 *    acima" (topo mais alto — o que se enxerga de cima, como no 3D), "maior na tela" ou "camada ativa primeiro". O excedente vira um ponto
 *    da cor do objeto (pintado em lote, igual ao nível de detalhe da 214ª) ou nem é desenhado.
 *
 * 3) GRADE ESPACIAL (hash de células): os objetos ficam indexados em células de tamanho adaptativo (√(área/n), entre 2 e 64 m); a cada
 *    quadro só as células que cruzam a tela (com folga de 4 m para quem se move) são consultadas — o teste "está na tela?" deixa de ser
 *    feito objeto a objeto. A grade é refeita quando o array/número de objetos muda ou a cada 1 s (objetos que andam).
 *
 * Também: a lista de relógios visíveis (que o laço do 2D varria a CADA requestAnimationFrame, mesmo parado) fica em cache por 1 s.
 */
(function () {
  'use strict';
  const CFG = () => (window.MapConfig && MapConfig._cache) || {};
  const D = {
    est: { cacheUsos: 0, cheios: 0, quadrosCheios: 0, visiveis: 0, cheio: 0, pontos: 0, ocultos: 0, grade: 0, msPrep: 0 },

    // ─────────────────────────── 3) grade espacial ───────────────────────────
    _g: null,
    grade(objs) {
      const g = this._g, agora = performance.now();
      if (g && g.arr === objs && g.n === objs.length && agora - g.t < 1000) return g;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const o of objs) { const x = +o.x || 0, y = +o.y || 0; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      const area = Math.max(1, (maxX - minX) * (maxY - minY)), cel = Math.max(2, Math.min(64, Math.sqrt(area / Math.max(1, objs.length)) * 3));
      const mapa = new Map(), grandes = [];
      for (const o of objs) {
        const r = Math.max(+o.largura || 0, +o.profundidade || 0, (+o.raio || 0) * 2, 0.6) * 0.75 + 0.6;
        if (r > cel * 4 || o.pontos || o.trajeto || o.vertices) { grandes.push(o); continue; }   /* grandes/longos: sempre testados */
        const k = Math.floor((+o.x || 0) / cel) + ',' + Math.floor((+o.y || 0) / cel); let l = mapa.get(k); if (!l) mapa.set(k, (l = [])); l.push(o);
      }
      this.est.grade++;
      return (this._g = { arr: objs, n: objs.length, t: agora, cel, mapa, grandes });
    },
    /** Objetos candidatos a aparecer no retângulo R (mundo) — Set. */
    naArea(objs, R) {
      const g = this.grade(objs), c = g.cel, folga = 4 + c, out = new Set();
      const i0 = Math.floor((R.minX - folga) / c), i1 = Math.floor((R.maxX + folga) / c), j0 = Math.floor((R.minY - folga) / c), j1 = Math.floor((R.maxY + folga) / c);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > g.mapa.size * 2) { g.mapa.forEach((l) => l.forEach((o) => out.add(o))); }   /* zoom bem afastado: mais barato varrer as células cheias */
      else for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = g.mapa.get(i + ',' + j); if (l) for (const o of l) out.add(o); }
      g.grandes.forEach((o) => out.add(o));
      return out;
    },

    // ─────────────────────────── 2) orçamento por prioridade ───────────────────────────
    /** Chamado pelo _renderFrame antes do passe de objetos. Devolve null (sem restrição) ou
     *  { vis: Set, cheio: Set|null, pontos: bool }. */
    prepararQuadro(R, objs, Rv, selIds) {
      const c = CFG(); if (!objs || !Rv) return null;
      const lim = Math.max(0, Math.round(+c.desempenho2DLimiteObjetos || 0)), usarGrade = c.desempenho2DGradeEspacial !== false && objs.length > 800;
      if (!usarGrade && !(lim > 0 && objs.length > lim)) return null;
      const t0 = performance.now();
      const vis = usarGrade ? this.naArea(objs, Rv) : null;
      let cheio = null;
      const cand = vis ? [...vis] : objs.filter((o) => R._naTela2D(o, Rv));
      this.est.visiveis = cand.length;
      if (lim > 0 && cand.length > lim) {
        const MV = window.MapView, ativa = MV && MV._activeLayerId, z = R.view.zoom, crit = c.desempenho2DCriterio || 'altura';
        const pri = (o) => {
          let p = 0;
          if (o.id === R.selectedObjectId || (selIds && selIds.has('object:' + o.id))) p += 1e9;
          if (o.destacado) p += 1e8; if ((o.itemIds || []).length) p += 1e7; if (o.forma === 'imagem') p += 5e6;
          const tam = Math.max(+o.largura || 0.6, +o.profundidade || 0.6) * z;
          if (crit === 'tamanho') p += tam * 10;
          else if (crit === 'camada') p += (o.layerId === ativa ? 1e6 : 0) + tam;
          else p += ((R._topo2D ? R._topo2D(o) : (+o.elevacao || 0) + (+o.altura || 0)) * 1000) + tam;   /* 'altura': o que está mais acima primeiro */
          return p;
        };
        const ord = cand.map((o) => [pri(o), o]).sort((a, b) => b[0] - a[0]);
        cheio = new Set(); for (let i = 0; i < lim; i++) cheio.add(ord[i][1]);
        this.est.cheio = lim; this.est.ocultos = cand.length - lim;
      } else { this.est.cheio = cand.length; this.est.ocultos = 0; }
      this.est.msPrep = +(performance.now() - t0).toFixed(2);
      return { vis, cheio, pontos: (c.desempenho2DExcedente || 'pontos') === 'pontos' };
    },

    // ─────────────────────────── 1) quadro em cache durante o movimento ───────────────────────────
    _rodaT: 0, _cache: null, _timer: 0,
    cacheLigado(R) { const c = CFG(), objs = (R.mapData && R.mapData.objects) || []; return c.desempenho2DCacheMovimento !== false && objs.length >= Math.max(0, +c.desempenho2DCacheLimiar || 1500); },
    /** [321ª] réguas por cima (espaço de tela), fora do quadro em cache */
    reguas(R, o) { if (!R.showRulers || !R._drawRulers) return; const ctx = R.ctx; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); try { R._drawRulers(ctx, R.canvas.width, R.canvas.height, o.cursorScreen, o.selectionBoundsWorld); } finally { ctx.restore(); } },
    gesto() {
      const MV = window.MapView; if (!MV) return false;
      return !!(MV._panDragging || MV._pinchAtivo || performance.now() - this._rodaT < 220 || (MV._motivoQuadro2D === 'vista'));
    },
    podeUsarCache(R) {
      const c = CFG(), objs = (R.mapData && R.mapData.objects) || [];
      if (c.desempenho2DCacheMovimento === false) return false;
      if (objs.length < Math.max(0, +c.desempenho2DCacheLimiar || 1500)) return false;
      const K = this._cache; if (!K || K.cv.width !== R.canvas.width || K.cv.height !== R.canvas.height || K.mapa !== R.mapData) return false;
      if (!this.gesto()) return false;
      const v = R.view; if (v.cx === K.v.cx && v.cy === K.v.cy && v.zoom === K.v.zoom && (v.rot || 0) === K.v.rot) return false;   /* vista igual: algo mudou de verdade */
      if (performance.now() - K.t > Math.max(60, +c.desempenho2DRefinoMs || 350)) return false;   /* refina a cada 0,35 s mesmo com o gesto contínuo */
      const k = v.zoom / K.v.zoom; if (k > 6 || k < 1 / 6) return false;
      /* [324ª] "Ao diminuir o zoom [...] objetos grandes (como o piso) aparecem cortados por um momento [...] Ao aumentar o zoom, fica borrado
         por um momento [...] Faça com que estas duas coisas sejam configuráveis" — a causa é ESTE quadro em cache (não o corte pela tela): ao
         afastar, o quadro antigo encolhe e a borda nova só aparece no refinamento; ao aproximar, ele é ampliado até o refinamento. */
      if (k < 0.999 && c.desempenho2DZoomAfastar === 'redesenhar') return false;
      if (k > 1.001 && c.desempenho2DZoomAproximar === 'redesenhar') return false;
      return true;
    },
    capturar(R) {
      const c = CFG(), objs = (R.mapData && R.mapData.objects) || [];
      if (c.desempenho2DCacheMovimento === false || objs.length < Math.max(0, +c.desempenho2DCacheLimiar || 1500)) { this._cache = null; return; }
      let K = this._cache; if (!K) K = this._cache = { cv: document.createElement('canvas') };
      if (K.cv.width !== R.canvas.width || K.cv.height !== R.canvas.height) { K.cv.width = R.canvas.width; K.cv.height = R.canvas.height; }
      const g = K.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, K.cv.width, K.cv.height); g.drawImage(R.canvas, 0, 0);
      K.v = { cx: R.view.cx, cy: R.view.cy, zoom: R.view.zoom, rot: R.view.rot || 0 }; K.t = performance.now(); K.mapa = R.mapData;
      this.est.quadrosCheios++;
    },
    /** Copia o quadro em cache com a transformação vista antiga → vista nova:
     *  s1 = C + z1·Rot(r1)·(w0 − w1) + (z1/z0)·Rot(r1 − r0)·(s0 − C). */
    blit(R) {
      const K = this._cache, ctx = R.ctx, W = R.canvas.width, H = R.canvas.height, v = R.view, r1 = v.rot || 0, k = v.zoom / K.v.zoom;
      const dwx = K.v.cx - v.cx, dwy = K.v.cy - v.cy, c1 = Math.cos(r1), s1 = Math.sin(r1);
      const tx = W / 2 + v.zoom * (dwx * c1 - dwy * s1), ty = H / 2 + v.zoom * (dwx * s1 + dwy * c1), dr = r1 - K.v.rot;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0a0d11'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(tx, ty); if (dr) ctx.rotate(dr); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2);
      const suav = CFG().desempenho2DSuavizarAmpliado; ctx.imageSmoothingEnabled = k < 1 || suav === true; ctx.drawImage(K.cv, 0, 0); ctx.restore();
      this.est.cacheUsos++;
      /* garante o redesenho completo quando o gesto parar */
      clearTimeout(this._timer); this._timer = setTimeout(() => { if (window.MapView) MapView._redrawDirty = true; }, Math.max(30, +CFG().desempenho2DFinalMs || 240));
    },

    // ─────────────────────────── configurações (Configurações 2D › ⚡ Desempenho do 2D) ───────────────────────────
    htmlConfig(cfg) {
      const lim = Math.max(0, Math.round(+cfg.desempenho2DLimiteObjetos || 0)), crit = cfg.desempenho2DCriterio || 'altura', exc = cfg.desempenho2DExcedente || 'pontos';
      /* [321ª] "Este jeito de apresentar o 2D [os retângulos azuis do Mapa em texto], deve ser mais uma opção de apresentação nas 'configurações
         2D'. A cor deve ser possível escolher. Por padrão, não fica selecionado [...] e a cor azul já vem marcada" + "existe algum jeito de
         otimizar o 2D para que fique fluido mesmo com dezenas de milhares de objetos? [...] desenhar só retângulos preenchidos, sem efeitos
         visuais [...] por padrão desativado." */
      const ap = cfg.apresentacao2DObjetos321 || 'icones', corR = /^#[0-9a-f]{6}$/i.test(cfg.cor2DRetangulos321 || '') ? cfg.cor2DRetangulos321 : '#78aaff';
      return `
          <h5 class="mc-subtitulo" style="margin-top:12px">🖼️ Apresentação dos objetos</h5>
          <label class="radio-opt"><input type="radio" name="mc-ap2d" value="icones" ${ap === 'icones' ? 'checked' : ''}>
            <span><span class="t">Ícones e formas (padrão)</span><br><span class="d">Cada objeto com o seu ícone/forma, rótulos e destaques.</span></span></label>
          <label class="radio-opt"><input type="radio" name="mc-ap2d" value="retangulos" ${ap === 'retangulos' ? 'checked' : ''}>
            <span><span class="t">Retângulos (como no 🔤 Mapa em texto)</span><br><span class="d">Cada objeto vira o retângulo do seu tamanho real (largura × profundidade, girado), na cor escolhida, com borda.</span></span></label>
          <label class="radio-opt"><input type="radio" name="mc-ap2d" value="rapido" ${ap === 'rapido' ? 'checked' : ''}>
            <span><span class="t">⚡ Ultrarrápido — só retângulos preenchidos</span><br><span class="d">Para dezenas de milhares de objetos: todos os retângulos vão num único caminho e são pintados de uma vez por quadro (sem ícones, rótulos, bordas, sombras nem efeitos). Selecionado e sob o mouse continuam destacados.</span></span></label>
          <label class="field" style="margin-top:6px"><span class="lbl">Cor dos retângulos</span><input type="color" id="mc-ap2d-cor" value="${corR}" style="width:64px;height:28px;padding:0"></label>
          <!-- [330ª] "verifique qual a diferença verdadeira entre a opção 'Retângulos' e '⚡ Ultrarrápido'" — Retângulos: cada objeto, parede,
               porta e janela é pintado sozinho (preenchimento claro 22 % + borda de 1 px na cor, respeitando a opacidade da camada e do objeto);
               Ultrarrápido: todos entram num único caminho e são pintados de uma vez por quadro (sem borda, cor cheia, sem opacidade por camada). -->
          <div style="font-size:11.5px;opacity:.8;margin:4px 0 2px;line-height:1.45">Diferença: em <b>Retângulos</b> cada elemento é pintado sozinho — preenchimento claro + borda de 1 px na cor, com a opacidade da camada e do objeto. No <b>⚡ Ultrarrápido</b> todos vão num caminho único, pintado de uma vez por quadro — cor cheia, sem borda e sem opacidade por camada (bem mais rápido com dezenas de milhares). Nos dois, paredes, portas e janelas também viram retângulos.</div>
          <label class="radio-opt" title="[330ª] Objetos, paredes, portas e janelas com a caixa '🚩 Não verificado' marcada nas propriedades ficam vermelhos também nos modos Retângulos e Ultrarrápido (no Ultrarrápido é um segundo caminho único: custa um preenchimento a mais por quadro). No modo Ícones e formas o destaque aparece sempre.">
            <input type="checkbox" id="mc-ap2d-nv" ${cfg.destaqueNV2DRetangulos330 === true ? 'checked' : ''}>
            <span><span class="t">🚩 Destacar os "não verificados" também nos modos de retângulos</span><br><span class="d">Desligado por padrão. No modo Ícones e formas, quem tem "🚩 Não verificado" marcado já aparece em vermelho claro com contorno.</span></span></label>
          <h5 class="mc-subtitulo" style="margin-top:12px">📝 Texto</h5>
          <label class="radio-opt" title="[332ª] O texto fica com o brilho total (ignora a opacidade da camada, como quando está selecionado) e ganha um contorno escuro fino: legível em zoom afastado, em qualquer fundo.">
            <input type="checkbox" id="mc-txt-brilho" ${cfg.texto2DBrilho332 === true ? 'checked' : ''}>
            <span><span class="t">Textos sempre com brilho total</span><br><span class="d">Desligado: como antes (o texto acompanha a opacidade da camada e só fica brilhante selecionado).</span></span></label>
          <label class="radio-opt" title="[332ª] Os tracejados claros do hover ganham uma faixa escura por baixo (dois tons): visíveis sobre fundo claro e escuro, com muitos objetos.">
            <input type="checkbox" id="mc-hover-contraste" ${cfg.hover2DContraste332 !== false ? 'checked' : ''}>
            <span><span class="t">Hover com contorno escuro (dois tons)</span><br><span class="d">Padrão: ligado. Desligado: o tracejado claro de sempre.</span></span></label>
          <h5 class="mc-subtitulo" style="margin-top:12px">🗺️ Milhares de objetos</h5>
          <label class="radio-opt" title="Durante arrastar/girar/zoom da vista, reaproveita o último quadro completo (transformado) e só redesenha de verdade a cada 0,35 s ou quando a vista para — o custo do gesto deixa de depender do número de objetos.">
            <input type="checkbox" id="mc-d2-cache" ${cfg.desempenho2DCacheMovimento !== false ? 'checked' : ''}>
            <span><span class="t">Quadro em cache durante o movimento (padrão: ativado)</span><br><span class="d">A partir de ${Math.max(0, +cfg.desempenho2DCacheLimiar || 1500)} objetos: arrastar/girar/zoom move o último quadro pronto e refina logo depois (a borda que entra aparece no refinamento).</span></span>
          </label>
          <div class="mc-dep324" data-dep="mc-d2-cache" style="margin-left:22px;padding-left:10px;border-left:2px solid var(--border,#334155)">
          <label class="field" style="margin-top:4px" title="A partir de quantos objetos no mapa o quadro em cache entra em ação."><span class="lbl">A partir de quantos objetos</span><input type="number" id="mc-d2-limiar" min="0" max="1000000" step="100" value="${Math.max(0, +cfg.desempenho2DCacheLimiar || 1500)}"></label>
          <label class="field" style="margin-top:4px" title="Afastar com o quadro em cache: o quadro antigo encolhe e o que entra pela borda (ex.: o resto de um piso grande) só aparece no refinamento — parece 'cortado' por um instante. Redesenhar: sempre completo (mais pesado com muitos objetos)."><span class="lbl">Ao afastar (diminuir o zoom)</span>
            <select id="mc-d2-afastar"><option value="cache" ${cfg.desempenho2DZoomAfastar !== 'redesenhar' ? 'selected' : ''}>Usar o quadro em cache (rápido; a borda aparece no refinamento)</option><option value="redesenhar" ${cfg.desempenho2DZoomAfastar === 'redesenhar' ? 'selected' : ''}>Redesenhar tudo a cada passo (nada cortado)</option></select></label>
          <label class="field" style="margin-top:4px" title="Aproximar com o quadro em cache: o quadro antigo é ampliado (fica serrilhado/borrado) até o refinamento. Redesenhar: nítido a cada passo (mais pesado)."><span class="lbl">Ao aproximar (aumentar o zoom)</span>
            <select id="mc-d2-aproximar"><option value="cache" ${cfg.desempenho2DZoomAproximar !== 'redesenhar' ? 'selected' : ''}>Usar o quadro em cache (rápido; fica nítido no refinamento)</option><option value="redesenhar" ${cfg.desempenho2DZoomAproximar === 'redesenhar' ? 'selected' : ''}>Redesenhar tudo a cada passo (sempre nítido)</option></select></label>
          <label class="radio-opt" title="Ligado: o quadro ampliado é suavizado (borrado, sem serrilhado). Desligado: pixels duros (serrilhado)."><input type="checkbox" id="mc-d2-suav" ${cfg.desempenho2DSuavizarAmpliado === true ? 'checked' : ''}><span><span class="t">Suavizar o quadro ampliado</span></span></label>
          <label class="field" style="margin-top:4px" title="Durante um gesto contínuo, de quanto em quanto tempo o quadro é redesenhado de verdade (menor = mais nítido, mais pesado)."><span class="lbl">Refinar a cada (ms)</span><input type="number" id="mc-d2-refino" min="60" max="3000" step="10" value="${Math.max(60, +cfg.desempenho2DRefinoMs || 350)}"></label>
          <label class="field" style="margin-top:4px" title="Quanto tempo depois do último movimento vem o redesenho completo."><span class="lbl">Redesenho final depois de parar (ms)</span><input type="number" id="mc-d2-final" min="30" max="3000" step="10" value="${Math.max(30, +cfg.desempenho2DFinalMs || 240)}"></label>
          </div>
          <label class="field" style="margin-top:8px" title="Corte pela tela (viewport culling): objetos fora da tela não são desenhados. Esta é a folga, em pixels de tela, além da borda — aumente se algo grande sumir perto da borda."><span class="lbl">Folga do corte pela tela — culling (px)</span><input type="number" id="mc-d2-margem" min="0" max="2000" step="10" value="${Math.max(0, cfg.desempenho2DMargemCull != null ? +cfg.desempenho2DMargemCull : 40)}"></label>
          <label class="radio-opt" title="Índice espacial: só as células da grade que cruzam a tela são consultadas a cada quadro.">
            <input type="checkbox" id="mc-d2-grade" ${cfg.desempenho2DGradeEspacial !== false ? 'checked' : ''}>
            <span><span class="t">Grade espacial (só consulta o que está na tela)</span><br><span class="d">Acima de 800 objetos, os objetos ficam em células; fora da tela nem são testados.</span></span>
          </label>
          <label class="field" style="margin-top:6px" title="Máximo de objetos com o desenho completo por quadro (0 = sem limite). Os de maior prioridade ganham o desenho completo; o resto vira ponto ou some.">
            <span class="lbl">Limite de objetos desenhados por quadro (0 = sem limite)</span>
            <input type="number" id="mc-d2-limite" min="0" max="200000" step="500" value="${lim}">
          </label>
          <label class="field" style="margin-top:6px"><span class="lbl">Prioridade (quem é desenhado primeiro)</span>
            <select id="mc-d2-criterio">
              <option value="altura" ${crit === 'altura' ? 'selected' : ''}>Mais acima primeiro (topo mais alto, como visto de cima)</option>
              <option value="tamanho" ${crit === 'tamanho' ? 'selected' : ''}>Maior na tela primeiro</option>
              <option value="camada" ${crit === 'camada' ? 'selected' : ''}>Camada ativa primeiro</option>
            </select></label>
          <label class="field" style="margin-top:6px"><span class="lbl">O que passar do limite</span>
            <select id="mc-d2-excedente">
              <option value="pontos" ${exc === 'pontos' ? 'selected' : ''}>Vira um ponto da cor do objeto</option>
              <option value="ocultar" ${exc === 'ocultar' ? 'selected' : ''}>Não é desenhado</option>
            </select></label>
          <span class="d" style="display:block;font-size:12px;color:var(--text-dim);margin-top:4px">Sempre com o desenho completo: selecionados, sob o mouse, em destaque e com patrimônio associado. Para desenhar só algumas camadas, esconda as outras na janela Camadas (👁).</span>`;
    },
    wireConfig(modal, set) {
      const q = (s) => modal.querySelector(s);
      q('#mc-d2-cache')?.addEventListener('change', (e) => set({ desempenho2DCacheMovimento: e.target.checked }));
      q('#mc-d2-grade')?.addEventListener('change', (e) => set({ desempenho2DGradeEspacial: e.target.checked }));
      /* [324ª] zoom/corte configuráveis */
      const num324 = (id, k, a, b) => q(id)?.addEventListener('change', (e) => { const v = Math.max(a, Math.min(b, Math.round(+e.target.value) || 0)); e.target.value = v; set({ [k]: v }); });
      num324('#mc-d2-limiar', 'desempenho2DCacheLimiar', 0, 1000000); num324('#mc-d2-refino', 'desempenho2DRefinoMs', 60, 3000); num324('#mc-d2-final', 'desempenho2DFinalMs', 30, 3000); num324('#mc-d2-margem', 'desempenho2DMargemCull', 0, 2000);
      q('#mc-d2-afastar')?.addEventListener('change', (e) => set({ desempenho2DZoomAfastar: e.target.value }));
      q('#mc-d2-aproximar')?.addEventListener('change', (e) => set({ desempenho2DZoomAproximar: e.target.value }));
      q('#mc-d2-suav')?.addEventListener('change', (e) => set({ desempenho2DSuavizarAmpliado: e.target.checked }));
      { const dep = () => { const on = !!(q('#mc-d2-cache') && q('#mc-d2-cache').checked); modal.querySelectorAll('.mc-dep324[data-dep="mc-d2-cache"]').forEach((d) => { d.style.opacity = on ? '' : '.45'; d.querySelectorAll('input,select').forEach((i) => { i.disabled = !on; }); }); }; q('#mc-d2-cache')?.addEventListener('change', dep); dep(); }
      q('#mc-d2-limite')?.addEventListener('change', (e) => { const v = Math.max(0, Math.min(200000, Math.round(+e.target.value) || 0)); e.target.value = v; set({ desempenho2DLimiteObjetos: v }); });
      q('#mc-d2-criterio')?.addEventListener('change', (e) => set({ desempenho2DCriterio: e.target.value }));
      q('#mc-d2-excedente')?.addEventListener('change', (e) => set({ desempenho2DExcedente: e.target.value }));
      modal.querySelectorAll('input[name="mc-ap2d"]').forEach((i) => i.addEventListener('change', (e) => { if (e.target.checked) { set({ apresentacao2DObjetos321: e.target.value }); if (window.MapView) MapView._redrawDirty = true; } }));
      q('#mc-ap2d-cor')?.addEventListener('input', (e) => { set({ cor2DRetangulos321: e.target.value }); if (window.MapView) MapView._redrawDirty = true; });
      q('#mc-hover-contraste')?.addEventListener('change', (e) => { set({ hover2DContraste332: e.target.checked }); if (window.MapView) MapView._redrawDirty = true; });   /* [332ª] */
      q('#mc-txt-brilho')?.addEventListener('change', (e) => { set({ texto2DBrilho332: e.target.checked }); if (window.MapView) MapView._redrawDirty = true; });   /* [332ª] */
      q('#mc-ap2d-nv')?.addEventListener('change', (e) => { set({ destaqueNV2DRetangulos330: e.target.checked }); if (window.MapView) MapView._redrawDirty = true; });   /* [330ª] */
      const redesenha = () => { if (window.MapView) MapView._redrawDirty = true; };
      modal.querySelectorAll('#mc-d2-cache,#mc-d2-grade,#mc-d2-limite,#mc-d2-criterio,#mc-d2-excedente,#mc-d2-margem,#mc-d2-limiar').forEach((el) => el.addEventListener('change', redesenha));
    },

    instalar() {
      const R2 = window.Map2DRenderer; if (!R2 || !R2.prototype || R2.prototype._d2Patch) return !!(R2 && R2.prototype && R2.prototype._d2Patch);
      R2.prototype._d2Patch = true;
      const r0 = R2.prototype.render;
      /* [321ª] "as réguas (horizontal e vertical) [...] Estão indo junto no arraste, em vez de apenas deslizar no seu eixo": o quadro em cache
         guardava as réguas junto com o desenho e o blit as deslocava/girava. Agora, quando o cache está em uso, o quadro é desenhado SEM as
         réguas, capturado, e as réguas (espaço de tela) são desenhadas por cima — também por cima do quadro transformado durante o gesto. */
      R2.prototype.render = function (opts) {
        const o = opts || {};
        try { if (D.podeUsarCache(this)) { this.resize(); D.blit(this); D.reguas(this, o); return; } } catch (e) { /* cai no desenho normal */ }
        const cache = D.cacheLigado(this);
        if (cache) this._reguasDepois321 = true;
        let r; try { r = r0.apply(this, arguments); } finally { this._reguasDepois321 = false; }
        try { D.capturar(this); } catch (e) { /* ignora */ }
        if (cache) D.reguas(this, o);
        return r;
      };
      /* roda do mouse = gesto de zoom (marca o instante; o redesenho completo vem 240 ms depois do último quadro em cache) */
      document.addEventListener('wheel', (e) => { const cv = window.MapView && MapView._renderer && MapView._renderer.canvas; if (cv && e.target === cv) D._rodaT = performance.now(); }, { capture: true, passive: true });
      return true;
    },
  };
  /** relógios visíveis (o laço do 2D pergunta a cada rAF) — cache de 1 s ou quando o array/nº de objetos muda */
  D.relogios = function (MV) {
    const objs = (MV._map && MV._map.objects) || [], c = this._rel, t = performance.now();
    if (c && c.arr === objs && c.n === objs.length && t - c.t < 1000) return c.l;
    const l = objs.filter((o) => o.tipo === 'relogio' && MV._layerVisible(o.layerId));
    this._rel = { arr: objs, n: objs.length, t, l }; return l;
  };
  window.Mapa2DDesempenho = D;
  if (!D.instalar()) { document.addEventListener('DOMContentLoaded', () => D.instalar()); setTimeout(() => D.instalar(), 1500); }
})();
