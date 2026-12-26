/* [369ª lote 8] Telhas: medidas do objeto valem + tamanho das ondulações configurável.
 *  Pedido: "pesquise sobre outras medidas usadas no mercado para as telhas. Por exemplo, a telha de fibrocimento (com ondulações de tamanho
 *  maior) com ondulações de 2x a 3x maiores ... Deve ter uma configuração para poder variar o tamanho das ondulações. Sem mexer na largura nem
 *  na altura e preservando a proporção das ondulações ... Essa configuração deve ter em todas as telhas com várias ondulações. Certifique-se de
 *  que é possível modificar as dimensões da telha. Tente mudar a largura e profundidade, porém não variaram."
 *  Causa do "não variam": telha362 (telhas-362.js) usava a largura/comprimento do MODELO (m.w/m.d) e ignorava as medidas do objeto.
 *  Agora: largura = ctx.W, comprimento = ctx.D. "Tamanho das ondulações" (obj.telha361.ondaEsc, 0,5×–3×) multiplica o passo E a altura da onda
 *  na mesma proporção (o desenho da onda fica igual, só maior), mantendo a largura e o comprimento da telha; o número de ondas se ajusta.
 *  Modelos novos (nota 255): fibrocimento Maxiplac (ondas ~1,5×) e Onda 50 (ondas ~2×), fibrocimento "onda grande" 2,5×, metálica ondulada e
 *  trapezoidal TP-25/TP-100. */
(function () {
  'use strict';
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; }, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* base de cada família ondulada: passo (m) e altura (m) da onda no tamanho 1× */
  const BASE = { fibrocimento: { p: 0.177, A: 0.051 }, translucida: { p: 0.177, A: 0.051 }, onduladaMetal: { p: 0.076, A: 0.017 }, trapezoidal: { p: 0.245, A: 0.04, trap: true } };
  const NOVOS = {
    maxiplac369: { fam: 'fibrocimento', esc: 1.5, rotulo: 'Telha Fibrocimento Maxiplac 6 mm — 330 × 106,4 cm (ondas ~1,5× maiores)', w: 1.064, d: 3.30, esp: 0.006 },
    onda50369: { fam: 'fibrocimento', esc: 2, rotulo: 'Telha Fibrocimento Onda 50 8 mm — 370 × 60,5 cm (ondas ~2× maiores)', w: 0.605, d: 3.70, esp: 0.008 },
    fibroGrande369: { fam: 'fibrocimento', esc: 2.5, rotulo: 'Telha Fibrocimento onda grande 8 mm — 305 × 110 cm (ondas 2,5×; ajuste 2× a 3×)', w: 1.10, d: 3.05, esp: 0.008 },
    fibro8369: { fam: 'fibrocimento', esc: 1, rotulo: 'Telha Fibrocimento ondulada 8 mm — 366 × 110 cm', w: 1.10, d: 3.66, esp: 0.008 },
    fibro5369: { fam: 'fibrocimento', esc: 1, rotulo: 'Telha Fibrocimento ondulada 5 mm — 183 × 110 cm', w: 1.10, d: 1.83, esp: 0.005 },
    tp25369: { fam: 'trapezoidal', esc: 0.7, rotulo: 'Telha Metálica trapezoidal TP-25 — 300 × 103 cm (útil)', w: 1.03, d: 3.0, esp: 0.0005 },
    tp100369: { fam: 'trapezoidal', esc: 2.5, rotulo: 'Telha Metálica trapezoidal TP-100 (grande vão) — 600 × 75 cm (útil)', w: 0.75, d: 6.0, esp: 0.0008 },
  };
  function familia(tp) { return BASE[tp] ? tp : (NOVOS[tp] && NOVOS[tp].fam) || null; }
  function escPadrao(tp) { return (NOVOS[tp] && NOVOS[tp].esc) || 1; }
  function escDe(obj, tp) { const s = (obj && obj.telha361) || {}; return cl(num(s.ondaEsc, escPadrao(tp)), 0.1, 8); /* [375ª F] o passo da onda agora é digitado em cm */ }

  function instalar(k) {
    const OD = window.ObjDet, R = OD && OD.REG && OD.REG.telha361, T362 = window.Telhas362;
    if (!R || !T362 || !R._t362) { if (k < 200) setTimeout(() => instalar(k + 1), 250); return; }
    if (R._t369) return; R._t369 = true;
    const velho = T362.telha362;
    Object.keys(NOVOS).forEach((id) => { const n = NOVOS[id]; R.modelos[id] = { rotulo: n.rotulo, info: 'Medida de mercado (nota 255). "Tamanho das ondulações" muda passo e altura da onda juntos', w: n.w, d: n.d, h: 0.06 * n.esc, build: telha369 }; });
    function telha369(P, c) {
      const { T, K, obj } = c, tp = OD.modeloDe(obj) || 'colonial', fam = familia(tp);
      const larg = cl(num(c.W, R.modelos[tp].w), 0.05, 20), comp = cl(num(c.D, R.modelos[tp].d), 0.05, 20);
      if (!fam) { /* cerâmicas e shingle: o desenho antigo, mas com a largura/comprimento do objeto */
        const m = R.modelos[tp], w0 = m.w, d0 = m.d; m.w = larg; m.d = comp; try { velho(P, c); } finally { m.w = w0; m.d = d0; } return;
      }
      const b = BASE[fam], k = escDe(obj, tp), p = b.p * k, A = b.A * k;
      const nOnd = Math.max(1, Math.round(larg / p - 0.5));
      const s = Object.assign({ qtd: 1 }, (obj && obj.telha361) || {}), n = cl(Math.round(num(s.qtd, 1)), 1, 40);
      const COR = { fibrocimento: 0xb3b4ad, trapezoidal: 0xc9ced4, onduladaMetal: 0xc5cbd2, translucida: 0xdfe9e6 };
      const mat = fam === 'translucida' ? new T.MeshStandardMaterial({ color: COR[fam], transparent: true, opacity: 0.6, roughness: 0.4, side: T.DoubleSide })
        : /trap|onduladaMetal/.test(fam) ? K.pintado(COR[fam]) : K.pintado(COR[fam]);
      const e = (NOVOS[tp] && NOVOS[tp].esp) || ({ fibrocimento: 0.006, translucida: 0.0015, onduladaMetal: 0.0005, trapezoidal: 0.0005 })[fam];
      const pts = T362.perfilOnda(larg, nOnd, A, !!b.trap), pr = larg / (nOnd + 0.5);
      const passo = fam === 'trapezoidal' ? larg - pr * 0.2 : fam === 'onduladaMetal' ? larg - pr / 2 : larg - pr / 4;   /* sobreposição lateral de ~¼–½ onda */
      const g = T362.solido(T, pts, Math.max(e, 0.0008), comp, 0);
      for (let i = 0; i < n; i++) P.add(g.clone(), mat, (i - (n - 1) / 2) * passo, e + 0.001, 0, { tinta: true });
    }
    Object.keys(R.modelos).forEach((m) => { R.modelos[m].build = telha369; });
    const pe = R.painelExtra, we = R.wireExtra;
    R.painelExtra = (obj) => {
      let h = pe ? pe(obj) : ''; const tp = OD.modeloDe(obj), fam = familia(tp);
      if (!fam) return h;
      const k = escDe(obj, tp), b = BASE[fam];
      const campo = '<label class="map-panel-field" title="Muda o passo e a altura da onda na mesma proporção; a largura e o comprimento da telha não mudam"><span>Tamanho das ondulações</span>' +
        '<input type="range" id="t369-onda" min="0.5" max="3" step="0.1" value="' + k + '"><output id="t369-ondav">' + k.toFixed(1).replace('.', ',') + '× · passo ' + Math.round(b.p * k * 1000) + ' mm · altura ' + Math.round(b.A * k * 1000) + ' mm</output></label>' +
        '<div style="font-size:11px;opacity:.75">Largura e comprimento: use Largura/Profundidade do objeto.</div>';
      return h.replace(/<\/div>\s*$/, campo + '</div>');
    };
    R.wireExtra = (panel, obj, ctx, salvar) => {
      if (we) we(panel, obj, ctx, salvar);
      const r = panel.querySelector('#t369-onda'), o = panel.querySelector('#t369-ondav'); if (!r) return;
      const fam = familia(OD.modeloDe(obj)), b = BASE[fam];
      r.addEventListener('input', () => { const k = +r.value; if (o && b) o.textContent = k.toFixed(1).replace('.', ',') + '× · passo ' + Math.round(b.p * k * 1000) + ' mm · altura ' + Math.round(b.A * k * 1000) + ' mm'; });
      r.addEventListener('change', () => salvar({ telha361: Object.assign({}, obj.telha361 || {}, { ondaEsc: cl(+r.value || 1, 0.5, 3) }) }));
    };
  }
  instalar(0);
  window.Telhas369 = { BASE, NOVOS, familia, escDe };
})();
