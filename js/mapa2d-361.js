/* js/mapa2d-361.js — [361ª, lote A] MAPA 2D: MEDIDAS CORTADAS NAS RÉGUAS, GRADE EM ALTO CONTRASTE, RODAPÉ SEM SALTO, NOME SEM REPETIR NO
 * RODAPÉ E DESTAQUE DO "MOVER SELECIONADOS" (window.Mapa2D361).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Medida (feita com a Trena [...]), o desenho da medida na grade do mapa 2D está sendo feito, inclusive por cima das réguas.
 *    Assim como os demais objetos, deve ser cortado nas réguas [...]. Deve haver uma opção, nas 'configurações 2D' na seção da Trena para isso.
 *    Por padrão, deve ficar desabilitada (o desenhar sobre as réguas)."
 *  • "Sobre o desenho da grade do mapa 2D, nas 'configurações 2D', deve ter uma opção de alto contraste." (o desenho está em mapview.js
 *    _drawWorldGrid; a opção mora aqui)
 *  • "No 'Modo Desenho', ao se dar dois cliques em um objeto [...] o nome do objeto acaba por ser inserido novamente no rodapé [...] 'Pilar -
 *    Pilar.007 deltaX:...'. Não precisa adicionar o mesmo nome novamente após os desenhos dos gismos (xz e y)."
 *  • "No rodapé da grade do mapa 2D, quando não cabe tudo na mesma linha, acaba surgindo uma outra linha [...] o desenho do mapa acaba dando um
 *    salto para cima." (a correção está em Map2DRenderer.resize, mapview.js; a opção mora aqui)
 *  • "ao ativar a ferramenta 'Mover selecionados' [...], os objetos selecionados devem ficar destacados [...]. Deve haver uma opção para isso nas
 *    'configurações 2D'. Por padrão, devem ficar destacados."
 *
 * O QUE HOUVE / O QUE FAZ
 *  • Medidas: são desenhadas numa passada própria DEPOIS do quadro (MapView._drawMedidasTracos2D), por cima de tudo — inclusive das réguas, que
 *    o resto do desenho respeita. Agora essa passada é recortada na área do mapa (fora das duas faixas de 22 px das réguas). Configurações 2D ›
 *    📏 Trena › "Desenhar as medidas por cima das réguas" (desligada por padrão).
 *  • Nome repetido: além do "Tipo · nome" ao lado dos deltas (o rodapé novo da seleção), o leitor antigo #bbm-selection-readout ("Objeto: pilar:
 *    Pilar.007") aparecia quando a janela de propriedades abria (2 cliques). O antigo some enquanto o novo estiver à vista.
 *  • Mover selecionados: com a ferramenta ✋ ativa, cada elemento selecionado ganha um contorno ciano pulsante (objetos: o retângulo girado;
 *    paredes: a linha grossa; portas/janelas/textos: um anel).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (p) => { try { return MapConfig.set(p); } catch (e) { return null; } };
  const redesenhar = () => { try { MV()._redrawDirty = true; } catch (e) { /* ignora */ } };

  const st = document.createElement('style'); st.id = 'mapa2d-361';
  st.textContent = '#bottombar-mapa:has(#bbm-sel-tipo:not(.hidden)) #bbm-selection-readout{display:none!important}';
  (document.head || document.documentElement).appendChild(st);

  /* ── medidas recortadas nas réguas ── */
  function ganchoMedidas() {
    const M = MV(); if (!M || typeof M._drawMedidasTracos2D !== 'function') return false; if (M._clip361) return true; M._clip361 = true;
    const d0 = M._drawMedidasTracos2D;
    M._drawMedidasTracos2D = function () {
      const R = this._renderer, ctx = R && R.ctx;
      if (!ctx || !R.showRulers || cfg().medidasSobreReguas361) return d0.apply(this, arguments);
      const w = R.canvas.width, h = R.canvas.height, B = 22;
      ctx.save(); ctx.beginPath(); ctx.rect(B, B, Math.max(0, w - B), Math.max(0, h - B)); ctx.clip();
      try { return d0.apply(this, arguments); } finally { ctx.restore(); }
    };
    return true;
  }
  /* ── destaque do "Mover selecionados" ── */
  const ARR = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas', text: 'textos', medida2d: 'medidas2d', traco2d: 'tracos2d' };
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const M = MV(); if (!M || M._ptool !== 'move-selected' || cfg().moverSelDestaque361 === false || !M._toolSelection || !M._toolSelection.size || !M._map) return;
    const t = performance.now() / 1000, a = 0.55 + 0.35 * Math.sin(t * 4), z = R.view && R.view.zoom || 1, n = M._toolSelection.size; if (n > 3000) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = 'rgba(34,211,238,' + a.toFixed(2) + ')'; ctx.fillStyle = 'rgba(34,211,238,0.10)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 4]); ctx.lineDashOffset = -t * 30;
    M._toolSelection.forEach((k) => {
      const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1), L = M._map[ARR[kind]]; const el = L && L.find((x) => x && String(x.id) === id); if (!el) return;
      if (kind === 'wall' || el.x1 != null) { const p = R.worldToScreen(el.x1, el.y1), q = R.worldToScreen(el.x2, el.y2); ctx.save(); ctx.lineWidth = Math.max(6, (+el.espessura || 0.12) * z + 6); ctx.globalAlpha = 0.35; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.restore(); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); return; }
      let x = +el.x, y = +el.y; if ((kind === 'porta' || kind === 'janela') && el.parentWallId && window.Mapping) { try { const ps = Mapping.resolveDoorWindowPos(M._map, el); x = ps.x; y = ps.y; } catch (e) { /* ignora */ } }
      if (!Number.isFinite(x) || !Number.isFinite(y)) return; const c = R.worldToScreen(x, y);
      if (kind === 'object' && (+el.largura || +el.profundidade)) {
        const w = (+el.largura || 0.3) * z / 2 + 4, d = (+el.profundidade || 0.3) * z / 2 + 4, ang = (window.objAnguloToRotY ? -objAnguloToRotY(el.angulo || 0) : (el.angulo || 0)) + ((R.view && R.view.rot) || 0);
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-w, -d, 2 * w, 2 * d); ctx.fill(); ctx.stroke(); ctx.restore(); return;
      }
      ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.restore(); M._redrawDirty = true;   /* o contorno anda */
  });
  /* ── opções nas Configurações 2D ── */
  function opcoes() {
    const s2 = document.querySelector('.mapconfig-sheet--2d'); if (!s2) return;
    if (!s2.querySelector('#mc-trena361')) { const h = [...s2.querySelectorAll('h4')].find((x) => /^\s*📏 Trena\s*$/.test(x.textContent || '')); if (h) { const d = document.createElement('label'); d.className = 'radio-opt'; d.id = 'mc-trena361'; d.innerHTML = '<input type="checkbox" data-c361="medidasSobreReguas361"' + (cfg().medidasSobreReguas361 ? ' checked' : '') + '><span><span class="t">Desenhar as medidas por cima das réguas</span><span class="d">Desligado (padrão): as medidas e os traços-guia são cortados nas réguas, como o resto do desenho.</span></span>'; const sec = h.parentElement; sec.appendChild(d); } }
    if (!s2.querySelector('#mc-361')) {
      const secs = s2.querySelectorAll('.mapconfig-section'), ref = secs[secs.length - 1]; if (!ref) return; const c = cfg();
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-361';
      const ck = (k, rot, desc, padTrue) => '<label class="radio-opt"><input type="checkbox" data-c361="' + k + '"' + ((padTrue ? c[k] !== false : !!c[k]) ? ' checked' : '') + '><span><span class="t">' + rot + '</span><span class="d">' + desc + '</span></span></label>';
      d.innerHTML = '<h4>🔲 Grade, rodapé, seleção e camadas</h4>'
        + ck('gradeAltoContraste361', 'Grade em alto contraste', 'Pontos e linhas da grade com contorno escuro e miolo claro — aparecem sobre fundo claro (foto, câmera ortográfica, imagem de referência) e escuro.', false)
        + ck('rodapeSemSalto361', 'Rodapé sem salto', 'Quando o rodapé da grade ganha ou perde uma linha, o desenho do mapa não se mexe (a vista se ajusta).', true)
        + ck('moverSelDestaque361', 'Destacar os selecionados no "Mover selecionados"', 'Com a ferramenta ✋ Mover selecionados, o que está selecionado ganha um contorno ciano.', true)
        + ck('camadasEscavacoes361', 'Controle das escavações e blocos na janela Camadas', 'Uma linha "⛏️ Escavações e blocos" no topo da lista de camadas: mostrar/ocultar e a opacidade, sem abrir as configurações. Padrão: desligada.', false);
      d.addEventListener('change', (e) => { const k = e.target.dataset.c361; if (k) { setCfg({ [k]: e.target.checked }); redesenhar(); } });
      ref.parentNode.insertBefore(d, ref.nextSibling);
    }
    const t = s2.querySelector('#mc-trena361 input'); if (t && !t._l361) { t._l361 = true; t.addEventListener('change', (e) => { setCfg({ medidasSobreReguas361: e.target.checked }); redesenhar(); }); }
  }
  (function tentar(n) { if (!ganchoMedidas() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(opcoes, 700);
  window.Mapa2D361 = { opcoes };
})();
