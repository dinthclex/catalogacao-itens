/* =====================================================================================================================
 * js/objetos/od-trens-objetos.js — [256ª] TRENS NA LISTAGEM DOS OBJETOS: composição, carro motor e vagão separados.
 *
 * Pedido (verbatim): "Os trens devem aparecer na listagem dos objetos, os vagões separados e o vagão que tem o motor também."
 * Até aqui os trens só existiam DENTRO do objeto 'ferrovia' (a via cria as composições). Agora há três objetos na janela Objetos
 * (🏙️ Objetos da cidade), com os mesmos carros da ferrovia (js/objetos/od-ferrovia.js › ODFerrovia.construirCarro — mesma carroceria com
 * vãos de porta reais, janelas de vidro, salão com bancos e balaústres, truques e escadas de teto):
 *   'trem-composicao' — trem completo parado: N carros engatados (2 a 10; engate de 0,8 m), cabine nas duas pontas;
 *   'trem-motor'      — o carro com o motor: cabine do maquinista, truques motores e, nos trens de catenária, o pantógrafo;
 *   'trem-vagao'      — carro intermediário (reboque), sem cabine.
 * Modelos = os tipos de trem da ferrovia: Metrô (azul e prata), Metropolitano vermelho (catenária), VLT e Metropolitano inox (faixas
 * esmeralda/cinza, 3 kV CC). Opções no painel: "Sobre trilhos" (trecho de via com lastro, dormentes a cada 0,6 m e trilhos na bitola de
 * 1,60 m; desligado: as rodas apoiam no chão), "Portas abertas" (as folhas deslizam 0,68 m — as plug saem 6 cm e deslizam, como na via)
 * e, na composição, o número de carros.
 * Medidas (TIPOS_TREM): metrô 21,0 × 3,10 × 3,55 m; metropolitano 20,0 × 3,0 × 3,7 m; VLT 12,0 × 2,65 × 3,4 m; inox 21,5 × 2,98 × 3,65 m
 * (comprimento × largura × altura da caixa; o piso fica a 1,15 m do topo do trilho).
 * Frente = +x local (sentido da cabine principal); largura (x) = comprimento do carro; profundidade (z) = largura do carro.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = () => window.ODFerrovia;
  const TOPO_TRILHO = 0.6, ENGATE = 0.8;
  const TIPOS = { metro: 'Metrô (azul e prata)', regional: 'Metropolitano vermelho (catenária)', vlt: 'VLT', inox_metropolitano: 'Metropolitano inox (esmeralda/cinza, 3 kV CC)' };
  const tt = (tipo) => (F() && F().TIPOS_TREM[tipo]) || { Lc: 21, W: 3.1, H: 3.55, vagoes: 6 };
  const cfgDe = (o) => Object.assign({ trilhos: true, portas: false, carros: null }, (o && o.tremObj) || {});

  /** Trecho de via sob o(s) carro(s): lastro (perfil trapezoidal), dormentes a cada 0,6 m e os dois trilhos (bitola 1,60 m). */
  function via(P, c, comp) {
    const { K, T } = c, brita = K.wf ? K.plastico() : K.textura('fer_brita', (g, w, h) => { g.fillStyle = '#7d7a75'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 80 + Math.random() * 90 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 9) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); } });
    const sh = new T.Shape(); sh.moveTo(-1.7, 0.01); sh.lineTo(-1.3, 0.38); sh.lineTo(1.3, 0.38); sh.lineTo(1.7, 0.01); sh.closePath();
    P.extrudar(sh, comp, 0, 0, 0, brita, { ry: Math.PI / 2 });   /* extrusão em z → girada para correr ao longo de x */
    const dorm = K.pintado(0x5b5048); for (let x = -comp / 2 + 0.3; x <= comp / 2 - 0.3; x += 0.6) P.caixa(0.24, 0.16, 2.8, x, 0.43, 0, dorm);
    const trilho = K.metal(0x9aa0a6, 0.3); [-0.8, 0.8].forEach((z) => { P.caixa(comp, 0.13, 0.072, 0, 0.535, z, trilho); P.caixa(comp, 0.02, 0.15, 0, 0.475, z, trilho); });
  }
  function abrirPortas(car, ab) {
    (car.userData.folhas || []).forEach((f, k) => { const pl = f.userData.plug; if (pl) { const sai = Math.min(1, ab / 0.25), des = Math.max(0, (ab - 0.25) / 0.75); f.position.z = pl.s * 0.06 * sai; f.position.x = pl.d * 0.68 * des; } else f.position.x = (k ? 1 : -1) * 0.68 * ab; });
  }
  /** Carros: lista de { cabF, cabT, i, x } (x = centro do carro ao longo do objeto). */
  function carrosDe(papel, tipo, n) {
    const L = tt(tipo).Lc;
    if (papel === 'motor') return [{ cabF: true, cabT: false, i: 0, x: 0 }];
    if (papel === 'vagao') return [{ cabF: false, cabT: false, i: 1, x: 0 }];
    const out = [], passo = L + ENGATE; for (let i = 0; i < n; i++) out.push({ cabF: i === 0, cabT: i === n - 1, i, x: (n - 1) / 2 * passo - i * passo }); return out;
  }
  function nCarros(o, tipo) { const c = cfgDe(o); return Math.round(cl(c.carros != null ? +c.carros : Math.min(4, tt(tipo).vagoes), 2, 10)); }
  function comprimento(papel, tipo, n) { const L = tt(tipo).Lc; return papel === 'composicao' ? n * L + (n - 1) * ENGATE : L; }

  function build(papel, tipo) {
    return (P, c) => {
      const cf = cfgDe(c.obj), n = nCarros(c.obj, tipo), comp = comprimento(papel, tipo, n);
      if (cf.trilhos) via(P, c, comp + 2);
      if (c.wf || !F()) { const t = tt(tipo); P.caixa(comp, t.H, t.W, 0, (cf.trilhos ? TOPO_TRILHO : 0) + 0.55 + t.H / 2, 0, c.K.plastico(0x9aa0a6)); }
    };
  }
  function depois(papel, tipo) {
    return (g, c) => {
      if (c.wf || !F() || !F().construirCarro) return;
      const cf = cfgDe(c.obj), n = nCarros(c.obj, tipo), K = OD.kit(c.engine, false, 0), dy = cf.trilhos ? 0 : -TOPO_TRILHO;
      carrosDe(papel, tipo, n).forEach((k) => {
        const car = F().construirCarro(c.T, K, tipo, k.cabF, k.cabT, k.i); car.position.set(k.x, dy, 0);
        if (cf.portas) abrirPortas(car, 1);
        car.userData.semAssar = false; g.add(car);
      });
    };
  }
  function painel(papel) {
    return {
      html(obj) {
        const cf = cfgDe(obj), tipo = OD.modeloDe(obj), t = tt(tipo), n = nCarros(obj, tipo);
        const chk = (id, on, rot, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' style="width:auto"><span>' + rot + '</span></label>';
        return '<div class="map-panel-section"><div class="map-panel-section-title">🚆 ' + (papel === 'composicao' ? 'Trem (composição)' : papel === 'motor' ? 'Carro motor' : 'Vagão') + '</div>'
          + chk('tr-trilhos', cf.trilhos, 'Sobre trilhos (trecho de via com lastro e dormentes)', 'Desligado: as rodas apoiam direto no chão (vagão em exposição, pátio, oficina).')
          + chk('tr-portas', cf.portas, 'Portas abertas')
          + (papel === 'composicao' ? '<label class="map-panel-field"><span>Número de carros</span><input type="number" id="tr-n" min="2" max="10" step="1" value="' + n + '"></label>' : '')
          + '<div style="font-size:11px;opacity:.78;margin-top:4px">Carro: ' + t.Lc.toFixed(1).replace('.', ',') + ' × ' + t.W.toFixed(2).replace('.', ',') + ' × ' + t.H.toFixed(2).replace('.', ',') + ' m · piso a 1,15 m do topo do trilho · ' + t.vmax + ' km/h'
          + (papel === 'composicao' ? ' · comprimento total ' + comprimento(papel, tipo, n).toFixed(1).replace('.', ',') + ' m' : '') + (papel === 'motor' ? (t.cat ? ' · pantógrafo (catenária)' : ' · tração por 3º trilho') : '') + '</div></div>';
      },
      wire(panel, obj, ctx, salvar) {
        const q = (id) => panel.querySelector('#' + id), up = (p) => { const tipo = OD.modeloDe(obj), novo = Object.assign({}, cfgDe(obj), p), n = nCarros({ tremObj: novo }, tipo); const patch = { tremObj: novo, altura: +((novo.trilhos ? TOPO_TRILHO : 0) + 0.55 + tt(tipo).H).toFixed(3) }; if (papel === 'composicao') patch.largura = +comprimento(papel, tipo, n).toFixed(3); salvar(patch); };
        q('tr-trilhos')?.addEventListener('change', (e) => up({ trilhos: e.target.checked }));
        q('tr-portas')?.addEventListener('change', (e) => up({ portas: e.target.checked }));
        q('tr-n')?.addEventListener('change', (e) => up({ carros: Math.round(cl(+e.target.value || 4, 2, 10)) }));
      },
    };
  }
  function draw2D(papel) {
    return (renderer, ctx, obj, box) => {
      const tipo = OD.modeloDe(obj), t = tt(tipo), n = papel === 'composicao' ? nCarros(obj, tipo) : 1, L = t.Lc, comp = comprimento(papel, tipo, n), k = box.w / comp;
      ctx.save(); const hh = Math.min(box.h, t.W * k) / 2;
      carrosDe(papel, tipo, n).forEach((c) => {
        const x0 = (c.x - L / 2) * k, x1 = (c.x + L / 2) * k; ctx.fillStyle = t.cor || '#1d4ed8'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.rect(x0, -hh, x1 - x0, hh * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(x0 + (x1 - x0) * 0.04, -hh * 0.55, (x1 - x0) * 0.92, hh * 1.1);
        ctx.fillStyle = '#111827'; const nP = L > 15 ? 4 : 2; for (let i = 0; i < nP; i++) { const xp = x0 + (x1 - x0) * (i + 0.5) / nP; ctx.fillRect(xp - 0.65 * k, -hh, 1.3 * k, hh * 0.18); ctx.fillRect(xp - 0.65 * k, hh * 0.82, 1.3 * k, hh * 0.18); }
        if (c.cabF) { ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(x1, -hh); ctx.lineTo(x1 + 0.6 * k, -hh * 0.6); ctx.lineTo(x1 + 0.6 * k, hh * 0.6); ctx.lineTo(x1, hh); ctx.closePath(); ctx.fill(); }
        if (c.cabT) { ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(x0, -hh); ctx.lineTo(x0 - 0.6 * k, -hh * 0.6); ctx.lineTo(x0 - 0.6 * k, hh * 0.6); ctx.lineTo(x0, hh); ctx.closePath(); ctx.fill(); }
        if (papel === 'motor' || (c.cabF && papel === 'composicao')) { ctx.fillStyle = '#facc15'; ctx.font = 'bold ' + Math.max(8, hh * 0.9) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M', (x0 + x1) / 2, 0); }
      });
      ctx.restore();
    };
  }
  const ICONE = { 'trem-composicao': '<rect x="2" y="8" width="6" height="7" rx="1"/><rect x="9" y="8" width="6" height="7" rx="1"/><rect x="16" y="8" width="6" height="7" rx="1"/><path d="M2 18h20"/>',
    'trem-motor': '<path d="M3 8h13l4 4v4H3z"/><path d="M6 11h3M11 11h3M16 12h3"/><circle cx="7" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/><path d="M8 8l2-4h3"/>',
    'trem-vagao': '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M6 11h3M11 11h3M16 11h3"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>' };
  function registrar() {
    if (!F() || !F().TIPOS_TREM) return false;
    [['trem-composicao', 'composicao', 'Trem (composição completa, parada)'], ['trem-motor', 'motor', 'Trem — carro motor (cabine, tração e pantógrafo)'], ['trem-vagao', 'vagao', 'Trem — vagão (carro reboque, sem cabine)']].forEach(([tipo, papel, rotulo]) => {
      const modelos = {};
      Object.keys(TIPOS).forEach((k) => { const t = tt(k), n = Math.min(4, t.vagoes); modelos[k] = { rotulo: (papel === 'composicao' ? TIPOS[k] + ' — ' + n + ' carros' : papel === 'motor' ? 'Carro motor — ' + TIPOS[k] : 'Vagão — ' + TIPOS[k]) + ' (' + t.Lc.toFixed(1).replace('.', ',') + ' m por carro)', w: +comprimento(papel, k, n).toFixed(3), d: t.W, h: +(TOPO_TRILHO + 0.55 + t.H).toFixed(3), build: build(papel, k), depois: depois(papel, k),
        medidasPara: (o) => ({ w: +comprimento(papel, k, nCarros(o, k)).toFixed(3), h: +((cfgDe(o).trilhos ? TOPO_TRILHO : 0) + 0.55 + t.H).toFixed(3) }) }; });
      const pn = painel(papel);
      if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: modelos.metro.w, d: modelos.metro.d, h: modelos.metro.h, y0: 0, color: 0x1d4ed8 }, icone: ICONE[tipo], build: () => {} });
      if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade');
      OD.registrar(tipo, { rotulo, padrao: 'metro', modelos, semEmpilhar: true, manterForma: true, painelExtra: pn.html, wireExtra: pn.wire });
      if (window.ObjectTypes) { const t = ObjectTypes.get(tipo) || {}; t.matchesDraw2D = (o) => o.tipo === tipo; t.draw2D = draw2D(papel); }
    });
    return true;
  }
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);
  window.ODTrensObjetos = { carrosDe, comprimento, nCarros, TIPOS };
})();
