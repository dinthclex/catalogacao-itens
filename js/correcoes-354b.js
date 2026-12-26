/* js/correcoes-354b.js — [354ª] lote B: mapa 2D (window.Correcoes354b).
 *
 * Pedidos (verbatim, resumidos na ordem em que aparecem aqui):
 *  1. "ao clicar no valor de um campo em uma janela [...] arrastar (para selecionar) e soltar, o soltar fora da janela acaba fazendo ela não
 *     permanecer como janela mais a frente [...] O soltar na outra janela está fazendo com que ela assuma o foco e não deveria ser assim."
 *  2. "ao selecionar um objeto ou grupo de objetos e, depois selecionar a ferramenta 'Mover Selecionados' [...] deve aparecer uma janela
 *     flutuante para poder inserir os valores de deltas diretamente."
 *  3. Texto: "a área de hit do objeto Texto acaba ficando para além do retângulo que o representa [...] por conta da área total que ele ocupa no
 *     alinhamento horizontal (somados os 3 alinhamentos)"; "deve ter uma opção de quebra automática de linha"; "O campo Texto parece ter
 *     limite, pois uma parte do texto já não aparecia mais."
 *  4. Parede: "deve haver no cabeçalho da grade do mapa 2D, um botão de toggle para mostrar/ocultar as faces A e B da parede."
 *  5. "quando, na mesma camada, o cursor do mouse for posicionado sobre dois ou mais objetos na mesma região, deve haver algum jeito de poder
 *     varrer a lista de z-index dos objetos daquela região [...] deve aparecer próximo do mouse um ícone indicando qual o objeto que receberá o
 *     clique [...] Um número deve acompanhar indicando quantos objetos estão debaixo do clique."
 *  6. Parede: "Ao selecionar uma parede, tendo outra 'atrás' [...] a outra é que acabou 'pegando' o clique e sendo movida no arraste. A parede
 *     que estava selecionada é que deveria ter sido movida."
 *
 * COMO FUNCIONA
 *  1. Foco: o botão é pressionado DENTRO de uma janela e solto em outra → a de baixo do soltar não vem para a frente (só a de origem).
 *  2. Janela "✋ Deslocar seleção" (ferramenta Mover selecionados, com algo selecionado): ΔX e ΔZ em metros + Aplicar; o deslocamento é o
 *     mesmo para todos (o rodapé mostra o mesmo Δ). As setas também passaram a mover todos pelo mesmo valor (ver mapview.js).
 *  3. Texto (objeto "texto3d"): o clique vale só dentro da caixa justa das letras (a mesma caixa tracejada da seleção), não na caixa simétrica
 *     em volta da origem. "↵ Quebra automática de linha" liga a largura da caixa de texto (boxWidth) na largura atual; o campo do texto cresce
 *     com o conteúdo (até 14 linhas) — o campo nunca teve limite de caracteres, só mostrava 3 linhas.
 *  4. Botão "A|B" fixo no cabeçalho da grade (o mesmo da ferramenta Parede e da caixa da janela de propriedades — a mesma opção).
 *  5. Objetos sobrepostos (como no Inkscape — Alt+clique — e no Blender — clicar de novo no mesmo ponto): com a ferramenta Selecionar, se há
 *     2 ou mais elementos sob o cursor, aparece um selo junto do mouse com o que vai receber o clique e "1/3". Alt + roda do mouse (ou Alt +
 *     clique) passa para o de baixo; o clique seleciona o indicado. Só conta o que já pode ser clicado (camada visível e interagível).
 *  6. Ao pressionar o botão em cima de algo que JÁ está selecionado e que está entre os elementos sob o cursor, o arraste fica com ele.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MVf = () => window.MapView;
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };

  /* ───────── 1) janela da frente: o soltar não rouba o foco ───────── */
  const JAN = '.map2d-props-panel, .map-panel, #map-toolsidebar, .map-layers-panel, .modal-sheet, .lod350, .mtj-painel, .desloc354';
  let origem = null, soltando = false;
  document.addEventListener('pointerdown', (e) => { origem = e.target && e.target.closest ? e.target.closest(JAN) : null; }, true);
  document.addEventListener('pointerup', () => { soltando = true; setTimeout(() => { soltando = false; }, 0); }, true);
  const deveIgnorar = (el) => soltando && !!el && !(origem && (origem === el || el.contains(origem) || origem.contains(el)));
  function instalarFoco() {
    const U = window.Utils, M = MVf(); if (!U || !U.bringToFront || !M || typeof M._bringPanelToFront !== 'function') return false; if (U._foco354) return true; U._foco354 = true;
    const b0 = U.bringToFront; U.bringToFront = function (el) { if (deveIgnorar(el)) return; return b0.apply(this, arguments); };
    const p0 = M._bringPanelToFront; M._bringPanelToFront = function (el) { if (deveIgnorar(el)) return; return p0.apply(this, arguments); };
    return true;
  }

  /* ───────── 2) janela "Deslocar seleção" ───────── */
  /* [355ª] Pedido: "Ao variar a posição em relação a posição inicial (quando os objetos foram selecionados e receberam o foco), deve ir
     atualizando nos campos da janela dos deltas também. Deve ser recíproco [...] Deve haver o delta do Y. [...] Assim como na janela de
     propriedades, tem umas setinhas indicando a direção daquele eixo, deve ter nessa janela dos deltas também."
     Agora os campos mostram o Δ ACUMULADO desde que a seleção atual começou (referência = o 1º item selecionado, guardado quando a seleção
     muda): arrastar ou usar as setas atualiza os campos (a cada 0,4 s, sem mexer no campo que está sendo digitado); digitar um valor leva a
     seleção até aquele Δ (o app aplica só a diferença). ΔY muda a altura (Y global: elevação dos objetos, base das paredes, as duas pontas das
     medidas). Cada eixo tem a setinha da direção, como na janela de propriedades. */
  let jan = null, base = null;
  const temSelecao = (M) => !!((M._toolSelection && M._toolSelection.size) || M._selectedObjectId || M._selectedTextId);
  function chaves(M) { if (M._toolSelection && M._toolSelection.size) return [...M._toolSelection]; if (M._selectedObjectId) return ['object:' + M._selectedObjectId]; return []; }
  function arrDe(M, kind) { const m = M._map; if (!m) return null; return kind === 'wall' ? m.walls : kind === 'medida2d' ? m.medidas2d : kind === 'traco2d' ? m.tracos2d : kind === 'itemPin' ? m.itens : (M._mapArrForKind ? M._mapArrForKind(m, kind) : m.objects); }
  function elDel355(M, k) { const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1), a = arrDe(M, kind); const e = a ? a.find((x) => String(x.id) === id) : null; return e ? { kind, e } : null; }
  const posDe = (r) => { const e = r.e; return { x: e.x1 != null ? +e.x1 : +e.x || 0, z: e.y1 != null ? +e.y1 : +e.y || 0, y: r.kind === 'wall' ? +e.elevacaoBase || 0 : r.kind === 'medida2d' ? +e.z1 || 0 : +e.elevacao || 0 }; };
  const r3 = (v) => Math.round(v * 1e6) / 1e6;   /* [359ª] "deve aceitar precisão como '-0,0225'. Ao colocar esse valor, acabou ficando '-0,022'" — era 1 mm (3 casas); agora 0,001 mm (6 casas) */
  const virgula359 = (() => { try { return /^pt/i.test(navigator.language || 'pt'); } catch (e) { return true; } })();
  const fmt359 = (v) => { const t = String(+(+v || 0).toFixed(6)); return virgula359 ? t.replace('.', ',') : t; };
  function mudarY(M, dy) {
    let n = 0; chaves(M).forEach((k) => { const r = elDel355(M, k); if (!r) return; const e = r.e;
      if (r.kind === 'wall') { e.elevacaoBase = r3((+e.elevacaoBase || 0) + dy); n++; }
      else if (r.kind === 'medida2d') { e.z1 = r3((+e.z1 || 0) + dy); e.z2 = r3((+e.z2 || 0) + dy); n++; }
      else if ('x' in e || 'elevacao' in e) { e.elevacao = r3((+e.elevacao || 0) + dy); n++; } });
    if (n) { try { if (M._saveMap) M._saveMap('Deslocar Y'); } catch (e) { /* ignora */ } M._redrawDirty = true; }
    return n;
  }
  /* [357ª] "ao usar as teclas de seta para mover os objetos selecionados na grade do mapa, acaba por não atualizar os deltas da janela dos
     deltas." — o Δ era medido só pelo 1º elemento da seleção; quando ele é algo que as setas não movem (ou que está travado), o Δ ficava 0
     enquanto o resto andava. Agora guarda a posição de partida de todos (até 400) e o Δ vem do 1º elemento que de fato se moveu. */
  function fotoPos357(M, ks) { const mp = new Map(); ks.slice(0, 400).forEach((k) => { const r = elDel355(M, k); if (r) mp.set(k, posDe(r)); }); return mp; }
  function deltaDe357(M, ks, d0) {
    if (!base || !base.ps || (d0.x || d0.z || d0.y)) return d0;
    for (const k of ks.slice(0, 400)) { const b = base.ps.get(k); if (!b) continue; const r = elDel355(M, k); if (!r) continue; const p = posDe(r);
      if (Math.abs(p.x - b.x) > 1e-6 || Math.abs(p.z - b.z) > 1e-6 || Math.abs(p.y - b.y) > 1e-6) return { x: r3(p.x - b.x), z: r3(p.z - b.z), y: r3(p.y - b.y) }; }
    return d0;
  }
  function janelaDeltas() {
    const M = MVf(); if (!M || !M._renderer || !M._renderer.canvas || !M._renderer.canvas.isConnected) { if (jan) { jan.remove(); jan = null; } return; }
    let oc369 = false; try { oc369 = localStorage.getItem('desloc369') === 'oculta'; } catch (e) { /* ignora */ }   /* [369ª] botão ✋ no cabeçalho / ✕ da janela */
    const quer = !M._navMode && M._ptool === 'move-selected' && temSelecao(M) && !oc369;
    if (!quer) { if (jan) { jan.remove(); jan = null; } base = null; return; }
    const ks = chaves(M), n = ks.length || 1, sig = ks.slice().sort().join('|');
    if (!base || base.sig !== sig) { const r = ks.length ? elDel355(M, ks[0]) : null; base = { sig, k0: ks[0], p: r ? posDe(r) : null, ps: fotoPos357(M, ks) }; if (jan) jan.querySelectorAll('input[data-d]').forEach((x) => { x.value = '0'; }); }
    if (jan && jan.isConnected) {
      const c = jan.querySelector('[data-n]'); if (c) c.textContent = n + (n === 1 ? ' selecionado' : ' selecionados');
      const r0 = base.k0 && elDel355(M, base.k0); { const p = r0 && base.p ? posDe(r0) : null, d = deltaDe357(M, ks, p ? { x: r3(p.x - base.p.x), z: r3(p.z - base.p.z), y: r3(p.y - base.p.y) } : { x: 0, z: 0, y: 0 }); jan.querySelectorAll('input[data-d]').forEach((x) => { if (document.activeElement === x && !x._seta359) return; if (num(x.value) !== d[x.dataset.d] || x.value === '') x.value = fmt359(d[x.dataset.d]); }); }   /* [359ª] "enquanto eu digitava, ficava atualizando e perdendo o foco. Deve ser possível digitar o texto sem ele ficar piscando ou sendo substituído" — o campo em foco nunca é reescrito (antes: 1,5 s depois da última tecla), só depois das setas */   /* [356ª] campo em foco só fica de fora enquanto está sendo digitado (antes, com o foco parado nele, as setas não atualizavam) */
      return;
    }
    jan = document.createElement('div'); jan.className = 'desloc354';
    jan.style.cssText = 'position:fixed;left:calc(50% - 170px);top:96px;z-index:9000;width:340px;max-width:calc(100vw - 32px);background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
    const campo = (eixo, seta, cor, dica) => '<label title="' + dica + '" style="display:flex;flex-direction:column;gap:2px"><span><b style="color:' + cor + '">' + seta + '</b> Δ' + eixo.toUpperCase() + ' (m)</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="0" data-d="' + eixo + '" style="width:100%"></label>';
    jan.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid var(--border,#334155);cursor:move"><b style="flex:1">✋ Deslocar seleção</b><span data-n style="font-size:11.5px;opacity:.75"></span><button type="button" data-fechar369 title="Ocultar esta janela (a posição fica guardada). Para mostrar de novo: botão ✋ Deslocar no cabeçalho, que aparece com a ferramenta Mover selecionados" style="background:none;border:0;color:inherit;cursor:pointer;font-size:15px;line-height:1;padding:2px 4px;border-radius:5px">✕</button></div>'
      + '<div style="padding:9px 10px;display:flex;flex-direction:column;gap:7px">'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' + campo('x', '→', '#ef4444', 'Para a direita na planta (X). Negativo = esquerda.') + campo('z', '↓', '#3b82f6', 'Para baixo na planta (Z do 3D). Negativo = para cima.') + campo('y', '↑', '#22c55e', 'Para cima (altura, Y global). Negativo = para baixo.') + '</div>'
      + '<div style="font-size:11.5px;opacity:.75">Δ desde que a seleção começou. Arrastar ou usar as setas atualiza os campos; digitar leva a seleção até o valor. Todos andam o mesmo valor. Ctrl+Z desfaz.</div>'
      + '<div style="display:flex;gap:6px;justify-content:flex-end"><button type="button" class="btn secondary sm" data-zero title="Volta a seleção para onde estava quando foi selecionada">↺ Voltar ao início</button><button type="button" class="btn secondary sm" data-nova title="A posição de agora passa a ser o início (Δ = 0)">⌖ Novo início</button><button type="button" class="btn sm" data-ok>↔ Aplicar</button></div></div>';
    document.body.appendChild(jan);
    /* [356ª] "a janela dos deltas [...] deve guardar a posição em que foi deixada para não ficar aparecendo sempre em cima do objeto. Se for deixada
       para fora da área da tela, ao aparecer, deve ser colocada o suficiente para a área da tela." */
    posicionar356(jan);
    jan.querySelector('[data-n]').textContent = n + (n === 1 ? ' selecionado' : ' selecionados');
    ['pointerdown', 'keydown', 'wheel', 'click', 'dblclick'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
    const inp = (k) => jan.querySelector('[data-d="' + k + '"]');
    const irPara = (alvo) => {
      const M2 = MVf(); let r0 = base && base.k0 && elDel355(M2, base.k0), bp = base && base.p;
      /* [357ª] referência = o 1º selecionado que existe (com a posição de partida guardada) */
      if ((!r0 || !bp) && base && base.ps) { for (const k of chaves(M2)) { const r = elDel355(M2, k), b0 = base.ps.get(k); if (r && b0) { r0 = r; bp = b0; break; } } }
      if (!r0 || !bp) return; const p = posDe(r0), ix = r3(bp.x + alvo.x - p.x), iz = r3(bp.z + alvo.z - p.z), iy = r3(bp.y + alvo.y - p.y);
      let mexeu = false;
      if (ix || iz) { M2._deltaForcado354 = { dx: ix, dy: iz }; try { mexeu = M2._arrowKeyMoveSelected('ArrowRight'); } catch (e) { console.warn('[355ª] deslocar', e); } finally { M2._deltaForcado354 = null; } }
      if (iy) mexeu = mudarY(M2, iy) > 0 || mexeu;
      M2._redrawDirty = true; return mexeu;
    };
    const aplicar = () => { const a = { x: num(inp('x').value), z: num(inp('z').value), y: num(inp('y').value) }; const m = irPara(a); if (m === false) toast('Nada foi deslocado (a seleção tem só itens que as setas não movem).', { duration: 2400 }); };
    jan.querySelector('[data-ok]').onclick = aplicar;
    jan.querySelector('[data-fechar369]').onclick = (e) => { e.stopPropagation(); try { localStorage.setItem('desloc369', 'oculta'); } catch (er) { /* ignora */ } janelaDeltas(); try { const M2 = MVf(); M2 && M2._updateToolCtx && M2._updateToolCtx(); } catch (er) { /* ignora */ } };
    jan.querySelectorAll('input[data-d]').forEach((i) => {
      i.addEventListener('input', () => { i._t356 = performance.now(); i._seta359 = false; });
      i.addEventListener('focus', () => { i._seta359 = false; try { i.select(); } catch (e) { /* ignora */ } });
      i.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); aplicar(); return; }
        /* [356ª] setas com o foco num campo: movem a seleção no mapa (como com o foco no mapa) e os campos acompanham — não mexem no número */
        if (/^Arrow(Up|Down|Left|Right)$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); i._seta359 = true; i.blur(); const M2 = MVf(); try { M2._arrowKeyMoveSelected(e.key); M2._redrawDirty = true; } catch (er) { /* ignora */ } setTimeout(janelaDeltas, 0); }
      });
      i.addEventListener('change', aplicar);
    });
    jan.querySelector('[data-zero]').onclick = () => { irPara({ x: 0, z: 0, y: 0 }); };
    jan.querySelector('[data-nova]').onclick = () => { const r0 = base && base.k0 && elDel355(MVf(), base.k0); if (r0) base.p = posDe(r0); if (base) base.ps = fotoPos357(MVf(), chaves(MVf())); jan.querySelectorAll('input[data-d]').forEach((x) => { x.value = '0'; }); };
  }

  /* [356ª] posição da janela dos deltas: guardada ao soltar o arraste, recolocada dentro da tela */
  function posicionar356(j) {
    let pos = null; try { pos = JSON.parse(localStorage.getItem('desloc356.pos') || 'null'); } catch (e) { /* ignora */ }
    const caber = () => { const r = j.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight; const l = Math.max(0, Math.min(W - r.width, r.left)), t = Math.max(0, Math.min(H - r.height, r.top)); if (Math.abs(l - r.left) > 0.5 || Math.abs(t - r.top) > 0.5) { j.style.left = l + 'px'; j.style.top = t + 'px'; } };
    if (pos && Number.isFinite(pos.l) && Number.isFinite(pos.t)) { j.style.left = pos.l + 'px'; j.style.top = pos.t + 'px'; }
    caber(); { const r = j.getBoundingClientRect(); j._ult356 = { l: Math.round(r.left), t: Math.round(r.top) }; }
    j._caber356 = caber;
  }
  /* um ouvinte só (não um por janela): ao soltar o mouse em qualquer lugar, se a janela mudou de lugar, guarda; ao redimensionar, recoloca */
  document.addEventListener('pointerup', () => { const j = jan; if (!j || !j.isConnected) return; setTimeout(() => { if (!j.isConnected) return; if (j._caber356) j._caber356(); const r = j.getBoundingClientRect(), v = { l: Math.round(r.left), t: Math.round(r.top) }; if (j._ult356 && j._ult356.l === v.l && j._ult356.t === v.t) return; j._ult356 = v; try { localStorage.setItem('desloc356.pos', JSON.stringify(v)); } catch (e) { /* ignora */ } }, 40); }, true);
  window.addEventListener('resize', () => { if (jan && jan.isConnected && jan._caber356) jan._caber356(); });
  /* [356ª] seta com o foco no mapa: os campos acompanham logo em seguida (sem esperar o próximo passo de 0,4 s) */
  document.addEventListener('keydown', (e) => { if (jan && jan.isConnected && /^Arrow/.test(e.key)) setTimeout(() => { try { janelaDeltas(); } catch (er) { /* ignora */ } }, 30); }, true);

  /* ───────── 3) Texto: área de clique justa, quebra de linha, campo que cresce ───────── */
  function instalarTexto() {
    const M = MVf(); if (!M || typeof M._pointInObjectShape !== 'function') return false; if (M._texto354) return true; M._texto354 = true;
    const p0 = M._pointInObjectShape;
    M._pointInObjectShape = function (o, sx, sy, th) {
      if (o && o.tipo === 'texto3d' && window.Texto3D) {
        try {
          const T = window.Texto3D, bb = T.bbox2D ? T.bbox2D(o) : null;
          if (bb && bb.x1 > bb.x0) {
            const R = this._renderer, s = R.worldToScreen(o.x, o.y), z = R.view.zoom || 32, ang = o.angulo || 0, c = Math.cos(-ang), si = Math.sin(-ang), dx = sx - s.x, dy = sy - s.y;
            const lx = (dx * c - dy * si) / z, ly = (dx * si + dy * c) / z, t = Math.min(6, th == null ? 6 : th) / z;
            return lx >= bb.x0 - t && lx <= bb.x1 + t && ly >= bb.y0 - t && ly <= bb.y1 + t;
          }
        } catch (e) { /* cai no teste antigo */ }
      }
      return p0.apply(this, arguments);
    };
    return true;
  }
  function campoTexto() {
    document.querySelectorAll('textarea[data-t3d="texto"], #txt-conteudo').forEach((ta) => {
      if (!ta._cresce354) { ta._cresce354 = true; const ajustar = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 14 * 20) + 'px'; }; ta.addEventListener('input', ajustar); ajustar(); ta.title = 'Sem limite de caracteres; Enter quebra a linha. O campo cresce com o texto.'; }
      const box = ta.closest('.map2d-props-panel, .map-panel'); if (!box || box.querySelector('.quebra354')) return;
      const bw = box.querySelector('[data-t3d="boxWidth"]'); if (!bw) return;
      const lb = document.createElement('label'); lb.className = 'quebra354'; lb.style.cssText = 'display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0';
      lb.title = 'Quebra automática: as palavras passam para a linha de baixo ao chegar na largura da caixa de texto (Caixa de texto › largura). Desligado = cada linha só quebra onde há Enter.';
      lb.innerHTML = '<input type="checkbox"' + (num(bw.value) > 0 ? ' checked' : '') + '> ↵ Quebra automática de linha';
      ta.closest('label') ? ta.closest('label').after(lb) : ta.after(lb);
      lb.querySelector('input').addEventListener('change', (e) => {
        const M = MVf(); let larg = 2; try { const o = M && M._map && (M._map.objects || []).find((x) => x.id === (box.dataset.entityId || M._selectedObjectId)); if (o && o.largura) larg = Math.max(0.2, +(o.largura / 2).toFixed(2)); } catch (er) { /* ignora */ }
        bw.value = e.target.checked ? (num(bw.value) > 0 ? bw.value : larg) : 0;
        bw.dispatchEvent(new Event('input', { bubbles: true })); bw.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }

  /* ───────── 4) "A|B" no cabeçalho da grade ───────── */
  function botaoAB() {
    /* [363ª, lote A] "o botão 'A|B' (que é do objeto Parede), fica aparecendo sempre no cabeçalho. [...] deve aparecer quando a ferramenta
       Parede estiver selecionada ou quando for selecionado um objeto(s) Parede" — o A|B da ferramenta Parede e o da seleção (js/mapa2d-360.js)
       já cobrem esses dois casos; este, fixo na 1ª linha, sai. */
    document.querySelectorAll('#tbm-row0 .fab354-btn').forEach((x) => x.remove()); return;
    const F = window.ParedeFacesAB330; if (!F) return; const row = document.querySelector('#tbm-row0'); if (!row) return;
    let b = row.querySelector('.fab354-btn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm fab354-btn'; b.textContent = 'A|B';
      b.title = 'Mostrar/ocultar a face A (azul-ciano) e a face B (laranja) das paredes na grade — a mesma opção da janela de propriedades da Parede ("Mostrar face A e face B na grade") e do botão da ferramenta Parede';
      b.style.cssText = 'font-weight:700;font-size:11px;min-width:34px';
      b.addEventListener('click', (e) => { e.stopPropagation(); F.definir(!F.ligado()); setTimeout(botaoAB, 50); });
      const ref = row.querySelector('#map-navtoggle'); if (ref && ref.nextSibling) row.insertBefore(b, ref.nextSibling); else row.appendChild(b);
    }
    b.classList.toggle('active', !!F.ligado());
  }

  /* ───────── 5 e 6) objetos sobrepostos: lista sob o cursor, selo, Alt+roda, e o selecionado manda no arraste ───────── */
  const ARR = { point: 'points', porta: 'portas', janela: 'janelas', wall: 'walls', fotoPin: 'fotos', object: 'objects', medida2d: 'medidas2d', traco2d: 'tracos2d', text: 'textos', itemPin: 'itens' };
  const ICONE = { point: '•', porta: '🚪', janela: '🪟', wall: '🧱', fotoPin: '📷', object: '📦', medida2d: '📏', traco2d: '〰️', text: '🔤', itemPin: '📍' };
  function elDe(M, h) { const a = M._map && M._map[ARR[h.kind]]; return a ? a.find((x) => x && x.id === h.id) : null; }
  function rotulo(M, h) {
    const el = elDe(M, h) || {}; let t = { wall: 'Parede', porta: 'Porta', janela: 'Janela', medida2d: 'Medida', traco2d: 'Traço guia', text: 'Texto', fotoPin: 'Foto', point: 'Ponto', itemPin: 'Patrimônio' }[h.kind] || '';
    if (h.kind === 'object') { try { t = (window.ObjDet && ObjDet.REG[el.tipo] && ObjDet.REG[el.tipo].rotulo) || (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(el.tipo)) || el.tipo || 'Objeto'; } catch (e) { t = el.tipo || 'Objeto'; } t = String(t).split(/ — | \(/)[0]; }
    return (ICONE[h.kind] || '•') + ' ' + t + (el.nome ? ' · ' + String(el.nome).slice(0, 28) : '');
  }
  /** Todos os elementos que o _hitTestDrawable pegaria em (sx, sy), do que recebe o clique ao de baixo: o 1º, depois o tira (coordenada NaN
   *  só durante a conta) e pergunta de novo — a mesma regra de prioridade do app, sem repetir a geometria aqui. */
  function sob(M, sx, sy, max) {
    const h0 = M.__hitDrawable354 || M._hitTestDrawable, lista = [], tirados = [];
    try {
      for (let k = 0; k < (max || 8); k++) {
        const h = h0.call(M, sx, sy); if (!h || !h.kind) break;
        if (lista.some((x) => x.kind === h.kind && x.id === h.id)) break;
        lista.push({ kind: h.kind, id: h.id });
        const el = elDe(M, h); if (!el) break;
        const guarda = {}; ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'posAoLongoDaParede'].forEach((c) => { if (c in el) { guarda[c] = el[c]; el[c] = NaN; } });
        tirados.push([el, guarda]);
      }
    } catch (e) { /* ignora */ } finally { tirados.forEach(([el, g]) => Object.assign(el, g)); }
    return lista;
  }
  const CIC = { lista: [], i: 0, sx: 0, sy: 0, t: 0 };
  let selo = null;
  function mostrarSelo(M, cx, cy) {
    if (!selo) { selo = document.createElement('div'); selo.className = 'selo354'; selo.style.cssText = 'position:fixed;z-index:99990;pointer-events:none;background:rgba(15,23,42,.92);color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:3px 7px;font:12px system-ui;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.4)'; document.body.appendChild(selo); }
    const h = CIC.lista[CIC.i]; selo.innerHTML = rotulo(M, h).replace(/[<>&]/g, '') + ' <b style="color:#38bdf8">' + (CIC.i + 1) + '/' + CIC.lista.length + '</b> <span style="opacity:.65;font-size:11px">Alt+roda: trocar</span>';
    selo.style.left = (cx + 16) + 'px'; selo.style.top = (cy + 14) + 'px'; selo.style.display = '';
  }
  const esconderSelo = () => { if (selo) selo.style.display = 'none'; };
  const pertoDe = (sx, sy) => Math.hypot(sx - CIC.sx, sy - CIC.sy) <= 4;
  function telaDe(M, e) { const cv = M._renderer.canvas, q = cv.getBoundingClientRect(), k = cv.width / q.width; return { sx: (e.clientX - q.left) * k, sy: (e.clientY - q.top) * k }; }
  const ferramentaSel = (M) => !M._navMode && (M._ptool === 'select' || M._ptool === 'move-selected');
  let preferirSel = false;
  function instalarSobrepostos() {
    const M = MVf(); if (!M || typeof M._hitTestDrawable !== 'function' || !M._renderer) return false; if (M.__hitDrawable354) return true;
    M.__hitDrawable354 = M._hitTestDrawable;
    M._hitTestDrawable = function (sx, sy) {
      const h0 = M.__hitDrawable354;
      /* escolha da lista de sobrepostos (Alt+roda / Alt+clique) no mesmo ponto */
      if (CIC.lista.length > 1 && CIC.i > 0 && pertoDe(sx, sy) && performance.now() - CIC.t < 20000) { const h = CIC.lista[CIC.i]; if (elDe(this, h)) return { kind: h.kind, id: h.id }; }
      const r = h0.apply(this, arguments);
      /* 6) apertando em cima de algo já selecionado: ele fica com o arraste */
      if (preferirSel && r) {
        const R = this._renderer || {}, sel = new Set(this._toolSelection ? [...this._toolSelection] : []);
        if (R.selectedWallId) sel.add('wall:' + R.selectedWallId); if (R.selectedObjectId) sel.add('object:' + R.selectedObjectId); if (R.selectedDoorId) sel.add('porta:' + R.selectedDoorId); if (R.selectedWindowId) sel.add('janela:' + R.selectedWindowId);
        if (sel.size && !sel.has(r.kind + ':' + r.id)) { const l = sob(this, sx, sy, 6); const s2 = l.find((x) => sel.has(x.kind + ':' + x.id)); if (s2) return { kind: s2.kind, id: s2.id }; }
      }
      return r;
    };
    const cv0 = () => M._renderer && M._renderer.canvas;
    document.addEventListener('pointerdown', (e) => { const cv = cv0(); if (!cv || e.target !== cv || e.button !== 0 || !ferramentaSel(M)) return; preferirSel = !e.altKey; setTimeout(() => { preferirSel = false; }, 0); if (e.altKey) { const { sx, sy } = telaDe(M, e); if (!(CIC.lista.length > 1 && pertoDe(sx, sy))) { CIC.lista = sob(M, sx, sy); CIC.i = 0; CIC.sx = sx; CIC.sy = sy; } else CIC.i = (CIC.i + 1) % CIC.lista.length; CIC.t = performance.now(); if (CIC.lista.length > 1) mostrarSelo(M, e.clientX, e.clientY); } }, true);
    let pend = false, ult = null;
    document.addEventListener('mousemove', (e) => {
      const cv = cv0(); if (!cv || e.target !== cv || e.buttons || !ferramentaSel(M)) { if (!e.buttons) esconderSelo(); return; }
      ult = e; if (pend) return; pend = true;
      setTimeout(() => { pend = false; const ev = ult; if (!ev) return; const { sx, sy } = telaDe(M, ev);
        if (CIC.lista.length > 1 && pertoDe(sx, sy)) { mostrarSelo(M, ev.clientX, ev.clientY); return; }
        const l = sob(M, sx, sy, 6); CIC.lista = l; CIC.i = 0; CIC.sx = sx; CIC.sy = sy; CIC.t = performance.now();
        if (l.length > 1) mostrarSelo(M, ev.clientX, ev.clientY); else esconderSelo();
      }, 110);
    }, true);
    document.addEventListener('wheel', (e) => {
      const cv = cv0(); if (!cv || e.target !== cv || !e.altKey || !ferramentaSel(M) || CIC.lista.length < 2) return;
      e.preventDefault(); e.stopImmediatePropagation(); const n = CIC.lista.length; CIC.i = (CIC.i + (e.deltaY > 0 ? 1 : n - 1)) % n; CIC.t = performance.now(); mostrarSelo(M, e.clientX, e.clientY);
      M._hoverEl = null; M._redrawDirty = true;
    }, { capture: true, passive: false });
    return true;
  }

  function passo() { try { janelaDeltas(); campoTexto(); botaoAB(); } catch (e) { /* ignora */ } }
  function iniciar() { const a = instalarFoco(), b = instalarTexto(), c = instalarSobrepostos(); if (!(a && b && c)) setTimeout(iniciar, 800); }
  iniciar(); setInterval(passo, 400);
  window.Correcoes354b = { sob, CIC, janelaDeltas, instalarSobrepostos };
})();
