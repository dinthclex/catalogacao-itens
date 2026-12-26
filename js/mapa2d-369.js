/* js/mapa2d-369.js — [369ª rodada, lote 3] MAPA 2D
 *
 * Pedido (verbatim, trecho): "Sobre as 'configurações 2D', os botões de cabeçalho da janela vão surgindo a cada vez que ela é aberta. Eles já
 *   devem estar nas suas posições e não ir surgindo a todo o momento. Verifique se isso está acontecendo nas 'configurações 3D', também."
 *
 * Causa: os botões extras do topo das Configurações 2D/3D (📰 Diário, 📌 Definir padrões, espelhos 🪞 e o editor de barras) eram postos por
 * temporizadores de cada módulo (a cada 500 ms, 900 ms…) — a janela aparecia e eles iam "pipocando" depois. Com o ⏸️ Sistemas em segundo
 * plano estacionando esses temporizadores, a demora ficava ainda maior. Agora um MutationObserver (que roda ANTES da tela ser pintada) chama
 * todos esses montadores no mesmo instante em que a janela entra na página — 2D e 3D (é a mesma janela, MapConfig).
 */
(function () {
  'use strict';
  if (window.Mapa2D369) return;
  const tentar = (f) => { try { f(); } catch (e) { /* ignora */ } };

  /* ═════════ 1) botões do topo das Configurações 2D/3D já no lugar ═════════ */
  function decorarConfig() {
    tentar(() => window.App363b && App363b.botaoDiario && App363b.botaoDiario());
    tentar(() => window.BotoesEspelho362 && BotoesEspelho362.aplicar && BotoesEspelho362.aplicar());
    tentar(() => window.BarrasEditor335 && BarrasEditor335.aplicar && BarrasEditor335.aplicar());
    tentar(() => secaoVinculo());
  }
  const temSheet = (n) => n.nodeType === 1 && (n.classList.contains('mapconfig-sheet') || (n.querySelector && n.querySelector('.mapconfig-sheet')));
  try {
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) if (temSheet(n)) { decorarConfig(); return; }
    }).observe(document.body, { childList: true });
  } catch (e) { /* ignora */ }


  /* ═════════ 2) copiar/colar com o terreno: região da seleção, todas as alturas, independente de camada/aba ═════════
   * Pedido (verbatim, trecho): "ao ativar para levar as escavações e blocos junto, a área selecionada com as ferramentas de seleção deve ser
   *   copiada/colada em todas as alturas em que se tem escavações e blocos, independente de camada. Deve funcionar clicando na grade, deste
   *   modo o copiar colar da região atuará apenas sobre as escavações e blocos, além dos objetos na camada que está ativa no momento. Se
   *   selecionar um região com as ferramentas de seleção, depois, clicar em uma aba e estiver habilitado para levar as escavações e blocos
   *   junto, então, a aba é copiada (como sempre, pois foi a última a receber o foco) e as escavações e blocos junto."
   * Com o ⛰️ ligado e uma região desenhada (Selecionar/Laço/Elipse):
   *  • Ctrl+C na grade → o terreno é o de DENTRO DA REGIÃO (não mais a caixa dos objetos), em todas as profundidades e alturas, de qualquer
   *    camada; os objetos copiados são só os da camada ativa. Sem objeto nenhum dentro, copia só o terreno (antes dava "Nada selecionado").
   *  • Ctrl+V de "só terreno" → cola onde está o mouse (encaixado nas células).
   *  • Ctrl+C numa aba/pasta/camada da janela Camadas → copia a aba como sempre + o terreno da região; ao colar a aba, o terreno vem junto
   *    (no mesmo lugar, como os objetos da aba — serve para levar a outro mapa ou a outra aba do navegador). */
  const MV = () => window.MapView, CTm = () => window.CopiarTerreno360;
  const terrenoLigado = () => { const C = CTm(); return !!(C && C.CT && C.CT.opc && C.CT.opc.terreno); };
  const regioes = (M) => (M && M._selectionRegions && M._selectionRegions.length ? M._selectionRegions : null);
  function bboxRegioes(R) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const ad = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); };
    R.forEach((r) => { if (r.mode === 'subtract') return; if (r.type === 'rect') { ad(+r.x0, +r.y0); ad(+r.x1, +r.y1); } else if (r.type === 'ellipse') { ad(r.cx - Math.abs(r.rx), r.cy - Math.abs(r.ry)); ad(r.cx + Math.abs(r.rx), r.cy + Math.abs(r.ry)); } else if (r.pts) r.pts.forEach((p) => ad(+p.x, +p.y)); });
    return Number.isFinite(a) ? { x0: a, x1: c, z0: b, z1: d } : null;
  }
  function dentroRegioes(M, R, x, y) {
    const em = (r) => { try { return M._pointInRegion(x, y, r); } catch (e) { return false; } };
    return R.some((r) => r.mode !== 'subtract' && em(r)) && !R.some((r) => r.mode === 'subtract' && em(r));
  }
  /** terreno dentro das regiões (todas as alturas; escavações de qualquer camada; blocos sem camada) */
  function capturarRegioes(M, map) {
    const C = CTm(), R = regioes(M); if (!C || !R || !map) return null; const bb = bboxRegioes(R); if (!bb) return null;
    const P = C.capturar(map, bb, null), t = P.tam;
    P.cel = P.cel.filter(([a, j, b]) => dentroRegioes(M, R, (P.i0 + a + 0.5) * t, (P.k0 + b + 0.5) * t));
    P.rampas = P.rampas.filter(([a, j, b]) => dentroRegioes(M, R, (P.i0 + a + 0.5) * t, (P.k0 + b + 0.5) * t));
    P.tij = P.tij.filter((q) => dentroRegioes(M, R, +q.x, +q.z));
    const js = P.cel.map((c) => c[1]); P.jMin = js.length ? Math.min(...js) : 0; P.jMax = js.length ? Math.max(...js) : -1; P.regiao369 = true;
    return P;
  }
  const soTerreno = { t: 0, P: null };
  const contar = (P) => P.cel.length + ' célula' + (P.cel.length === 1 ? '' : 's') + ' escavada' + (P.cel.length === 1 ? '' : 's') + ' e ' + P.tij.length + ' bloco' + (P.tij.length === 1 ? '' : 's');
  function ganchoCopiar() {
    const M = MV(); if (!M || typeof M._clipboardCutOrCopy !== 'function') return false; if (M._cc369) return true; M._cc369 = true;
    const c0 = M._clipboardCutOrCopy;
    M._clipboardCutOrCopy = async function (mode) {
      const R = regioes(this), C = CTm();
      if (!R || !terrenoLigado() || !C || !this._map) return c0.apply(this, arguments);
      const P = capturarRegioes(this, this._map);
      /* só os objetos da camada ativa (paredes, portas, textos etc. seguem a seleção como sempre) */
      const ativa = this._activeLayerId, ant = this._toolSelection; let f = null;
      if (ativa && ant && ant.size) { f = new Set(); const porId = new Map((this._map.objects || []).map((x) => ['object:' + x.id, x])); ant.forEach((k) => { if (k.indexOf('object:') !== 0) { f.add(k); return; } const o = porId.get(k); if (!o || !o.layerId || o.layerId === ativa) f.add(k); }); this._toolSelection = f; }
      try {
        if (this._toolSelection && this._toolSelection.size) {
          C.CT.regiaoForcada = bboxRegioes(R);
          const r = await c0.apply(this, arguments);
          if (P) { P.clipRef = this._clipboard; P.bbObjs = null; C.CT.dados = P; C.CT.ultimoClip = this._clipboard; soTerreno.t = 0; if (mode === 'copy' && C.temTerreno(P)) tentar(() => Utils.toast('⛰️ Terreno da região junto: ' + contar(P) + ' (todas as alturas, de qualquer camada).', { duration: 2600 })); }
          return r;
        }
        if (!P || !C.temTerreno(P)) { tentar(() => Utils.toast('📋 Nada para copiar na região: nenhum objeto da camada ativa, escavação ou bloco.', { type: 'warn', duration: 2400 })); return; }
        C.CT.dados = P; C.CT.ultimoClip = this._clipboard; soTerreno.t = Date.now(); soTerreno.P = P;
        if (mode === 'cut') { const m = this._map, antes = foto(m); limparTerreno(m, P); historico('Recortar terreno', antes, foto(m)); await salvar(m, 'Recortar terreno'); }
        tentar(() => Utils.toast('⛰️ ' + (mode === 'cut' ? 'Recortado' : 'Copiado') + ' só o terreno da região: ' + contar(P) + '. Ctrl+V cola onde está o mouse.', { duration: 3200 }));
      } finally { if (f && this._toolSelection === f) this._toolSelection = ant; }
    };
    return true;
  }
  const CAMPOS = ['tijolos', 'subsolo'];
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const foto = (m) => { const s = {}; CAMPOS.forEach((k) => { s[k] = m[k] === undefined ? null : clone(m[k]); }); return s; };
  async function salvar(m, rot) { const M = MV(); try { if (M && M._map === m) { await M._saveMap(rot); M._redrawDirty = true; } else if (window.DB) await DB.saveMap(m); } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._map && V._map.id === m.id && V._afterMapMutated) V._afterMapMutated(); } catch (e) { /* ignora */ } }
  function historico(rot, antes, depois) {
    const ap = async (snap) => { const M = MV(), m = M && M._map; if (!m) return; CAMPOS.forEach((k) => { if (snap[k] === null) delete m[k]; else m[k] = clone(snap[k]); }); await salvar(m, rot); };
    tentar(() => window.History && History.push && History.push({ label: rot, undo: () => ap(antes), redo: () => ap(depois) }));
  }
  function limparTerreno(m, P) {
    const S = m.subsolo;
    if (S && P.cel.length) { const set = new Set(P.cel.map(([a, j, b]) => (P.i0 + a) + ',' + j + ',' + (P.k0 + b))); S.celulas = S.celulas.filter((c) => !set.has(c)); if (S.rampas) P.rampas.forEach(([a, j, b]) => { delete S.rampas[(P.i0 + a) + ',' + j + ',' + (P.k0 + b)]; }); S._v = (S._v || 0) + 1; }
    if (P.tij.length) { const ids = new Set(P.tij.map((t) => t.id)); m.tijolos = (m.tijolos || []).filter((t) => !ids.has(t.id)); }
  }
  async function colarSoTerreno2D(M) {
    const C = CTm(), P = soTerreno.P, m = M._map; if (!C || !P || !m) return;
    const mo = C.CT.mouse2D; let DX = 0, DZ = 0; if (mo && Number.isFinite(mo.x)) { DX = mo.x - P.cx; DZ = mo.z - P.cz; }
    DX = Math.round(DX / P.tam) * P.tam; DZ = Math.round(DZ / P.tam) * P.tam;
    const antes = foto(m), r = C.aplicarTerreno(m, P, DX, DZ, 0, 'mesclar'); historico('Colar terreno', antes, foto(m)); await salvar(m, 'Colar terreno');
    tentar(() => Utils.toast('⛰️ Terreno colado: ' + r.cel + ' célula(s) escavada(s) e ' + r.tij + ' bloco(s)' + (r.fora ? ' (' + r.fora + ' fora da profundidade possível)' : '') + '. Ctrl+Z desfaz.', { duration: 2800 }));
  }
  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.code !== 'KeyV' || !soTerreno.t) return;
    const M = MV(); if (!M || !M._map || !M._renderer || !M._renderer.canvas || !M._renderer.canvas.isConnected) return;
    const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
    try { if (window.View3D && View3D._engine && View3D._container && View3D._container.isConnected) return; } catch (er) { /* ignora */ }
    const tObj = M._clipboardT288 || 0, tEst = (M._camadasClip && M._camadasClip.t) || 0;
    if (soTerreno.t < tObj || soTerreno.t < tEst) { soTerreno.t = 0; return; }
    e.preventDefault(); e.stopImmediatePropagation(); colarSoTerreno2D(M);
  }, true);
  /* aba/pasta/camada copiada leva o terreno da região */
  function ganchoEstrutura() {
    const M = MV(); if (!M) return false; if (M._est369) return true;
    const d = Object.getOwnPropertyDescriptor(M, '_camadasClip'); if (!d || !d.set) return false; M._est369 = true;
    Object.defineProperty(M, '_camadasClip', { configurable: true, get: d.get, set(v) {
      try { if (v && typeof v === 'object' && !v.terreno369 && terrenoLigado() && regioes(M) && M._map) { const P = capturarRegioes(M, M._map); if (P && CTm().temTerreno(P)) { delete P.clipRef; v.terreno369 = clone(P); soTerreno.t = 0; setTimeout(() => tentar(() => Utils.toast('⛰️ E o terreno da região selecionada: ' + contar(P) + ' — vem junto ao colar.', { duration: 3000 })), 50); } } } catch (e) { /* ignora */ }
      d.set.call(M, v);
    } });
    const a0 = M._camadasAplicar;
    if (typeof a0 === 'function') M._camadasAplicar = function (rot) {
      const r = a0.apply(this, arguments);
      try { if (r && /^Colado: /.test(String(rot || ''))) { const cl = this._camadasClip, P = cl && cl.terreno369, m = this._map; if (P && m) { const antes = foto(m), q = CTm().aplicarTerreno(m, P, 0, 0, 0, 'mesclar'); if (q.cel || q.tij) { historico('Colar terreno (junto da aba)', antes, foto(m)); salvar(m, 'Colar terreno'); tentar(() => Utils.toast('⛰️ Terreno junto: ' + q.cel + ' célula(s) e ' + q.tij + ' bloco(s) colados (no mesmo lugar).', { duration: 2600 })); } } } } catch (e) { console.warn('[369] terreno da aba', e); }
      return r;
    };
    return true;
  }

  /* ═════════ 3) escavações e blocos: independentes de aba/pasta/camada (padrão) ou atrelados ═════════
   * Pedido (verbatim, trecho): "ao ocultar uma aba, o desenho das escavações e blocos desaparecem também. Como é independente de camada ou
   *   aba, então, não devem desaparecer por esse controle. Nas 'configurações 2D', deve ter uma opção para que seja de acordo com a aba, pasta
   *   ou camada ativas. [...] Por padrão, fica independete de aba, pasta ou camada."
   * Causa: as escavações guardam a camada em que a primeira foi feita (map.subsolo.layerId, desde a 222ª) e a hachura sumia com a camada
   * oculta — ocultar a aba oculta as camadas dela. Agora a opção "terrenoVinculo369" decide: independente (padrão) | aba | pasta | camada. */
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const modoVinc = () => { const v = cfg().terrenoVinculo369; return v === 'aba' || v === 'pasta' || v === 'camada' ? v : 'independente'; };
  function terrenoVisivel(map, R) {
    const modo = modoVinc(), lid = map && map.subsolo && map.subsolo.layerId; if (modo === 'independente' || !lid) return true;
    const T = window.LayerTree; const l = T ? T.camada(map, lid) : (map.layers || []).find((x) => x.id === lid); if (!l) return true;
    if (modo === 'camada') return R && R._layerVisible ? R._layerVisible(lid) : l.visivel !== false;
    if (!T) return true; const anc = T.ancestrais(map, l.grupoPai);   /* do mais perto para a raiz */
    const alvo = modo === 'pasta' ? anc[0] : (anc.filter((n) => n.tipo === 'aba').pop() || anc[anc.length - 1]);
    if (!alvo) return true; const i = anc.indexOf(alvo); return !anc.slice(i).some((n) => n.visivel === false);
  }
  function ganchoVinculo() {
    const S = window.Subsolo, R2 = window.Map2DRenderer; if (!S || !S.desenhar2D || !R2 || !R2.prototype || !R2.prototype._blocos360) return false; if (S._v369) return true; S._v369 = true;
    const d0 = S.desenhar2D;
    S.desenhar2D = function (R, ctx) {
      const map = R && R.mapData, sub = map && map.subsolo; if (!sub || !sub.layerId) return d0.apply(this, arguments);
      if (!terrenoVisivel(map, R)) return;
      const lid = sub.layerId; sub.layerId = null; try { return d0.apply(this, arguments); } finally { sub.layerId = lid; }   /* a decisão já foi tomada aqui */
    };
    const f0 = R2.prototype._renderFrame;   /* blocos acima do chão (mapa2d-360.js) seguem a mesma regra */
    R2.prototype._renderFrame = function () {
      const map = this.mapData; if (!map || !map.tijolos || !map.tijolos.length || modoVinc() === 'independente' || terrenoVisivel(map, this)) return f0.apply(this, arguments);
      const tj = map.tijolos; map.tijolos = []; try { return f0.apply(this, arguments); } finally { map.tijolos = tj; }
    };
    return true;
  }
  function secaoVinculo() {
    const s2 = document.querySelector('.mapconfig-sheet--2d'), sec = s2 && s2.querySelector('#mc-subsolo360'); if (!sec || sec.querySelector('[data-vinc369]')) return;
    const v = modoVinc(), op = (k, t) => '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>' + t + '</option>';
    const d = document.createElement('div'); d.className = 'vinc369'; d.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed var(--border,#334155)';
    d.innerHTML = '<label class="map-panel-field" style="display:flex;flex-direction:column;gap:3px"><span><b>Escavações e blocos atrelados a</b></span><select data-vinc369>'
      + op('independente', 'Nada — independentes de aba, pasta e camada (padrão)') + op('aba', 'Aba — somem quando a aba deles é ocultada') + op('pasta', 'Pasta — somem quando a pasta deles é ocultada') + op('camada', 'Camada — somem quando a camada deles é ocultada') + '</select></label>'
      + '<div class="d" style="font-size:11.5px;opacity:.8;margin-top:3px">A aba, pasta ou camada "deles" é a que estava ativa quando a primeira escavação do mapa foi feita' + camadaAtualTxt() + '. Copiar/colar com o ⛰️ sempre pega todas as alturas, de qualquer camada.</div>'
      + '<button type="button" class="btn secondary sm" data-vinc369-agora style="margin-top:5px" title="As escavações e os blocos passam a ser da camada ativa agora (e, assim, da aba e da pasta dela)">📌 Atrelar à camada ativa agora</button>';
    sec.appendChild(d);
    d.querySelector('[data-vinc369]').addEventListener('change', (e) => { tentar(() => MapConfig.set({ terrenoVinculo369: e.target.value })); const M = MV(); if (M) M._redrawDirty = true; });
    d.querySelector('[data-vinc369-agora]').addEventListener('click', async (e) => { e.preventDefault(); const M = MV(), m = M && M._map; if (!m || !M._activeLayerId) return; if (!m.subsolo) m.subsolo = { tam: 1, celulas: [] }; m.subsolo.layerId = M._activeLayerId; await salvar(m, 'Atrelar escavações à camada'); const x = d.querySelector('.d'); if (x) x.innerHTML = x.innerHTML.replace(/ \(agora: .*?\)/, '') ; tentar(() => Utils.toast('📌 Escavações e blocos atrelados à camada ativa.', { duration: 2200 })); });
  }
  function camadaAtualTxt() {
    try { const M = MV(), m = M && M._map, lid = m && m.subsolo && m.subsolo.layerId; if (!lid) return ' (agora: nenhuma)'; const l = (m.layers || []).find((x) => x.id === lid); return l ? ' (agora: camada "' + String(l.nome || lid).replace(/[<>&"]/g, '') + '")' : ''; } catch (e) { return ''; }
  }

  /* ═════════ 4) botão ✋ Deslocar no cabeçalho (só com a ferramenta Mover selecionados) ═════════
   * Pedido (verbatim, trecho): "Essa janela deve ter um botão, no cabeçalho, que exibe ou oculta ela. Essa janela deve ter um botão de fechar e
   *   sua posição deve ser preservada [...] o botão (para ocultá-la ou exibi-la), no cabeçalho, deve aparecer quando esta ferramenta é
   *   selecionada." — o ✕ fica na própria janela (js/correcoes-354b.js); a posição já era guardada (desloc356.pos). */
  const ocultaDesloc = () => { try { return localStorage.getItem('desloc369') === 'oculta'; } catch (e) { return false; } };
  function ganchoToolCtx() {
    const M = MV(); if (!M || typeof M._updateToolCtx !== 'function') return false; if (M._tc369) return true; M._tc369 = true;
    const u0 = M._updateToolCtx;
    M._updateToolCtx = function () {
      const r = u0.apply(this, arguments);
      try {
        const el = document.getElementById('map-toolctx'); if (!el || this._navMode || this._ptool !== 'move-selected' || el.querySelector('.desloc369-bt')) return r;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn desloc369-bt' + (ocultaDesloc() ? '' : ' active');
        b.textContent = '✋ Deslocar'; b.setAttribute('aria-pressed', ocultaDesloc() ? 'false' : 'true');
        b.title = (ocultaDesloc() ? 'Mostrar' : 'Ocultar') + ' a janela "✋ Deslocar seleção" (ΔX, ΔZ, ΔY) — ela volta no mesmo lugar onde foi deixada';
        b.addEventListener('click', (e) => { e.stopPropagation(); try { localStorage.setItem('desloc369', ocultaDesloc() ? 'mostrar' : 'oculta'); } catch (er) { /* ignora */ } tentar(() => window.Correcoes354b && Correcoes354b.janelaDeltas()); tentar(() => MV()._updateToolCtx()); if (!ocultaDesloc() && !((MV()._toolSelection || {}).size)) tentar(() => Utils.toast('✋ A janela aparece quando houver algo selecionado.', { duration: 2200 })); });
        el.appendChild(b);
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }


  /* ═════════ 5) Documentação: o que querem dizer os números do ⏸️ Sistemas em segundo plano ═════════
   * Pedido (verbatim, trecho): "Muitas das opções aparece '— 0 arquivo(s), 0 temporizador(es)', na descrição. Isso significa que não tem naquele
   *   momento ou sempre? Isso deve ficar explicado na documentação do app." */
  const DOCS = [
    ['segundo-plano-numeros', 'mapa2d', '⏸️ Sistemas em segundo plano: o que é "0 arquivo(s), 0 temporizador(es)"',
      'Configurações 2D › ⏸️ Sistemas em segundo plano. Os números ao lado de cada sistema contam o que rodou NESTA SESSÃO (desde que a página foi aberta): quantos arquivos do app daquele sistema já criaram temporizadores ou laços de desenho, e quantos temporizadores estão ativos agora. "0 arquivo(s), 0 temporizador(es)" quer dizer que nada daquele sistema rodou até agora — por exemplo, os Robôs ficam em 0 até você colocar um robô ou abrir o Ver em 3D com um. Não quer dizer que o sistema não existe: os números sobem quando você usa a parte do app correspondente e voltam ao normal ao recarregar a página. Cada sistema mostra em amarelo o que para de funcionar se ele for desligado ("Desligado: …"). A Galeria de modelos, a Apresentação, o Interagir, a Documentação dos objetos e o próprio mapa nunca são estacionados, mesmo com 🧩 Montadores da interface desligado (era esse sistema, que pegava tudo o que não tinha outro dono, que parava a Apresentação).', '⏸️'],
    ['terreno-copiar-369', 'mapa2d', '⛰️ Copiar e colar com as escavações e blocos (região, todas as alturas)',
      'Com o botão ⛰️ ligado (levar escavações e blocos junto) e uma região desenhada com Selecionar, Laço ou Elipse: Ctrl+C na grade copia o terreno de dentro da região, em todas as profundidades e alturas e de qualquer camada, mais os objetos da camada ativa; sem objeto nenhum, copia só o terreno e o Ctrl+V cola onde está o mouse. Com a região desenhada, clicar numa aba, pasta ou camada da janela 🗂️ Camadas e dar Ctrl+C copia a aba como sempre e mais o terreno da região, que vem junto ao colar. Por padrão as escavações e blocos não dependem de aba, pasta ou camada (ocultar uma aba não os esconde); para atrelar, Configurações 2D › Mostrar escavações e blocos › "Escavações e blocos atrelados a".', '⛰️'],
  ];
  function registrarDocs() {
    const INV = window.DOC_APP_INVENTARIO; if (!INV || !Array.isArray(INV.itens)) return false;
    DOCS.forEach(([id, area, rot, desc, ic]) => { const k = 'dicas348:' + id; if (INV.itens.some((x) => x && x.k === k)) return; INV.itens.push({ k, area, grupo: '⭐ Recursos úteis', sub: '', tipo: 'secao', id: 'dicas348-' + id, rotulo: rot, desc, opcoes: [], render: '<span class="docapp-objicone">' + ic + '</span>' }); });
    return true;
  }
  setTimeout(registrarDocs, 1500); setInterval(registrarDocs, 4000);

  /* ═════════ instalação ═════════ */
  let n = 0; const iv = setInterval(() => {
    let ok = true; [ganchoCopiar, ganchoEstrutura, ganchoVinculo, ganchoToolCtx].forEach((f) => { try { if (!f()) ok = false; } catch (e) { ok = false; } });
    if (ok || ++n > 120) clearInterval(iv);
  }, 500);
  setInterval(() => tentar(secaoVinculo), 700);

  window.Mapa2D369 = { decorarConfig, capturarRegioes, terrenoVisivel, modoVinc, soTerreno };
})();
