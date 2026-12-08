/* js/mapa2d-zoom-361.js — [361ª, lote E] MAPA 2D NO ZOOM MÁXIMO: LINHAS TRACEJADAS RECORTADAS NA TELA E O "QUADRO LENTO" NO GRAVADOR DE PASSOS
 * (window.Mapa2DZoom361).
 *
 * Pedido (verbatim): "Sobre o objeto Piso, no mapa 2D, no 'Modo Desenho', ao clicar em um piso, o gizmo dele é ativado. Por algum motivo, o fps cai,
 * quando o gizmo do Piso está ativado e se dá zoom próximo do limite. [...] Se precisar, adicione informações no arquivo de passos para melhor
 * identificar possíveis problemas no futuro, conforme a situação narrada."
 *
 * O QUE O ARQUIVO DE PASSOS MOSTRA: zoom 107 168 e 241 889 px por metro, respostas de ~9–10 s no botão do meio e "travadas" de 200–350 ms no
 * arraste, só com o gizmo do piso ativo. Nesse zoom um piso de 6 m mede ~1,5 milhão de pixels: o contorno TRACEJADO do gizmo (e as linhas guia
 * tracejadas) tem centenas de milhares de traços por quadro — o navegador calcula o tracejado do caminho INTEIRO, inclusive a parte fora da tela
 * (o recorte da tela não evita esse cálculo). Com placa de vídeo integrada isso cai no desenho por software. (Aqui, no navegador sem tela dos
 * testes, o quadro não chega a travar — não deu para reproduzir o número exato.)
 *
 * O QUE FAZ
 *  • No contexto 2D do mapa: enquanto um tracejado está ligado, cada segmento (moveTo/lineTo/rect/closePath) é recortado na área da tela (com
 *    margem) ANTES de ir para o navegador — o que fica fora não entra no caminho. Na tela, nada muda; o custo passa a depender só do que se vê.
 *  • Gravador de passos: cada quadro do 2D que demora ≥ 120 ms entra como "diagnostico-quadro-2d" com o zoom, a ferramenta, se há gizmo
 *    (reedição de forma: tipo do objeto), quantos traços/preenchimentos/textos/imagens/tracejados foram feitos no quadro, quantos segmentos o
 *    recorte tirou e os ganchos extras de desenho — o suficiente para saber o que pesou.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MARG = 64;
  const st = { cont: {}, cortados: 0 };
  function clip(x0, y0, x1, y1, W, H) {   /* Liang–Barsky no retângulo [-M, W+M] × [-M, H+M] */
    const xmin = -MARG, ymin = -MARG, xmax = W + MARG, ymax = H + MARG, dx = x1 - x0, dy = y1 - y0; let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dy, dy], q = [x0 - xmin, xmax - x0, y0 - ymin, ymax - y0];
    for (let i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return null; } else { const r = q[i] / p[i]; if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } }
    return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy, t0 > 0, t1 < 1];
  }
  function instalar(ctx) {
    if (!ctx || ctx._z361) return; ctx._z361 = true;
    const O = {}; ['setLineDash', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'rect', 'arc', 'arcTo', 'bezierCurveTo', 'quadraticCurveTo', 'ellipse', 'stroke', 'fill', 'fillText', 'strokeText', 'drawImage'].forEach((n) => { O[n] = ctx[n].bind(ctx); });
    let dash = false, p = null, ini = null, aberto = false, pend = null, M = null, I = null, ops = [], cortou = false, replay = false;
    const conta = (n) => { st.cont[n] = (st.cont[n] || 0) + 1; };
    const dev = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f], usr = (X, Y) => [I.a * X + I.c * Y + I.e, I.b * X + I.d * Y + I.f];
    const prep = () => { M = ctx.getTransform(); I = M.inverse(); };
    const flush = () => { if (pend) { O.moveTo(pend[0], pend[1]); pend = null; aberto = true; } };
    ctx.setLineDash = function (a) { dash = !!(a && a.length); return O.setLineDash(a); };
    ctx.beginPath = function () { p = null; ini = null; aberto = false; pend = null; ops = []; cortou = false; return O.beginPath(); };
    ctx.moveTo = function (x, y) { if (!replay) ops.push(['moveTo', x, y]); if (!dash) return O.moveTo(x, y); prep(); p = dev(x, y); ini = [x, y]; pend = [x, y]; aberto = false; };
    ctx.lineTo = function (x, y) {
      if (!replay) ops.push(['lineTo', x, y]); if (!dash) return O.lineTo(x, y); if (!M) prep(); const q = dev(x, y); if (!p) { p = q; pend = [x, y]; return; }
      const cv = ctx.canvas, c = clip(p[0], p[1], q[0], q[1], cv.width, cv.height);
      if (!c) { st.cortados++; cortou = true; p = q; pend = null; aberto = false; return; }
      const a = usr(c[0], c[1]), b = usr(c[2], c[3]);
      if (c[4] || !aberto) { if (c[4] || !pend) O.moveTo(a[0], a[1]); else O.moveTo(pend[0], pend[1]); pend = null; aberto = true; if (c[4]) { st.cortados++; cortou = true; } }
      O.lineTo(b[0], b[1]); if (c[5]) { aberto = false; st.cortados++; cortou = true; }
      p = q;
    };
    ctx.closePath = function () { if (!dash || !ini) { if (!replay) ops.push(['closePath']); return O.closePath(); } ctx.lineTo(ini[0], ini[1]); };
    ctx.rect = function (x, y, w, h) { if (!dash) return O.rect(x, y, w, h); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y); };
    ['arc', 'arcTo', 'bezierCurveTo', 'quadraticCurveTo', 'ellipse'].forEach((n) => { ctx[n] = function () { if (!replay) ops.push([n].concat([...arguments])); if (dash) flush(); p = null; return O[n].apply(null, arguments); }; });
    /* preencher um caminho que foi recortado: preenche o caminho ORIGINAL (o recorte é só para o traço) e depois remonta o recortado */
    const refazer = (cru) => { replay = true; try { O.beginPath(); const d0 = dash; if (cru) dash = false; p = null; ini = null; aberto = false; pend = null; ops.forEach((o) => { const f = cru ? O[o[0]] : ctx[o[0]]; f.apply(null, o.slice(1)); }); dash = d0; } finally { replay = false; } };
    ['stroke', 'fill', 'fillText', 'strokeText', 'drawImage'].forEach((n) => { ctx[n] = function () { conta(n); if (n === 'stroke' && dash) conta('tracejado');
      if (n === 'fill' && cortou && !arguments.length && ops.length) { refazer(true); const r = O.fill(); refazer(false); return r; }
      return O[n].apply(null, arguments); }; });
  }
  /* quadro do 2D: tempo + diagnóstico */
  (function gancho(k) {
    const R0 = window.Map2DRenderer; if (!R0 || !R0.prototype || typeof R0.prototype.render !== 'function') { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (R0.prototype._z361) return; R0.prototype._z361 = true;
    const r0 = R0.prototype.render;
    R0.prototype.render = function () {
      try { if (this.ctx && !this.ctx._z361) instalar(this.ctx); } catch (e) { /* ignora */ }
      st.cont = {}; st.cortados = 0; const t0 = performance.now(); const r = r0.apply(this, arguments); const ms = performance.now() - t0; st.ultimoMs = ms;
      if (ms >= 120) { try { const SR = window.StepRecorder, MV = window.MapView; if (SR && SR.ativo && SR.ativo()) { const d = MV && MV._formaDraft; SR.diag('quadro-2d', { ms: Math.round(ms), zoom: this.view ? Math.round(this.view.zoom) : undefined, ferramenta: MV && MV._ptool, gizmo: d ? ((d.stamp && d.stamp.tipo) || (d.reedit ? 'reedição' : 'forma')) : undefined, chamadas: Object.assign({}, st.cont), segmentosForaDaTela: st.cortados, ganchosExtra: (window.Desenho2DExtra || []).length }); } } catch (e) { /* ignora */ } }
      return r;
    };
  })(0);
  window.Mapa2DZoom361 = { instalar, clip, st };
})();
