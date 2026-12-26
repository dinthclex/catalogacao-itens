/* js/telhas-fiadas-375.js — [375ª F] TELHAS ONDULADAS: QUANTIDADE E TAMANHO DAS ONDAS, FIADAS NOS DOIS SENTIDOS E ENCAIXE CERTO (window.Telhas375).
 *
 * Pedido (verbatim): "sobre as telhas de fibrocimento e metálicas, deve ser possível ter uma configuração para controlar a quantidade de
 *  ondulações e outra para controlar o tamanho delas. Por consequência, as dimensões devem mudar de acordo também. Ao mudar a quantidade da
 *  fiada, as fiadas devem ser posicionadas de modo que, ao cair água em cima da telha, a água escorra para o vale da telha do lado. [...] Deve
 *  ter outra configuração para controlar o quanto uma telha fica próximo da outra na fiada. Ao aumentar o número de fiada de talhas, as
 *  dimensões do objeto devem aumentar e a representação 2D deve ser de acordo. Sobre as configurações da fiada, deve poder ser nos dois sentidos."
 *
 * Causa: o perfil começava no VALE e terminava na CRISTA, e o passo entre telhas (largura − ¼ de onda) não era múltiplo da onda: as ondas
 *  vizinhas ficavam fora de fase, e a crista de uma despejava embaixo da outra. A largura do objeto era a de UMA telha, e as outras saíam da área dele.
 * Agora: cada telha tem N ondas + ½ e as duas bordas descem ¼ de onda depois de uma crista. O passo é um número inteiro de ondas; a telha de cima
 *  cobre a crista da vizinha e a borda dela aponta para o vale seguinte. As telhas ficam levemente inclinadas (a espessura), como na obra.
 *  obj.telha361 = { ondas, ondaEsc, qtd (lado a lado), filas (ao longo da água), sobre (ondas cobertas: 0,5/1,5/2,5), ajuste (m, afasta ou aproxima),
 *  sobreL (m, sobreposição no comprimento), v375: 1 } — com v375 a Largura e a Profundidade do objeto são as do conjunto inteiro.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
  const COR = { fibrocimento: 0xb3b4ad, trapezoidal: 0xc9ced4, onduladaMetal: 0xc5cbd2, translucida: 0xdfe9e6 }, ESP = { fibrocimento: 0.006, translucida: 0.0015, onduladaMetal: 0.0005, trapezoidal: 0.0005 };
  /** medidas do conjunto: { p, A, N, n, m, larg, comp, passoX, passoZ, W, D } */
  function medidas(obj, tp, W, D) {
    const T9 = window.Telhas369, fam = T9.familia(tp), b = T9.BASE[fam], s = (obj && obj.telha361) || {}, mod = window.ObjDet.REG.telha361.modelos[tp] || {}, k = T9.escDe(obj, tp);
    const n = cl(Math.round(num(s.qtd, 1)), 1, 40), m = cl(Math.round(num(s.filas, 1)), 1, 40), sob = cl(num(s.sobre, 0.5), 0.5, 2.5), aj = cl(num(s.ajuste, 0), -0.15, 0.3), sL = cl(num(s.sobreL, 0.14), 0.02, 0.6);
    const nov = s.v375 === 1, W1 = +W || mod.w || 1.1, D1 = +D || mod.d || 2.44, N = cl(Math.round(num(s.ondas, Math.max(1, Math.round((nov ? (mod.w || 1.1) : W1) / (b.p * k) - 0.5)))), 1, 60), sb = Math.min(sob, N);
    let p, comp;
    if (nov) { p = (W1 - (n - 1) * aj) / ((N + 0.5) + (n - 1) * (N + 0.5 - sb)); comp = (D1 + (m - 1) * sL) / m; } else { p = W1 / (N + 0.5); comp = D1; }
    p = Math.max(0.01, p); const larg = (N + 0.5) * p, passoX = (N + 0.5 - sb) * p + aj, passoZ = Math.max(0.05, comp - sL);
    return { fam, trap: !!b.trap, k, p, A: b.A * k, N, n, m, sob: sb, aj, sL, larg, comp, passoX, passoZ, W: larg + (n - 1) * passoX, D: comp + (m - 1) * passoZ };
  }
  /** altura do perfil em u (0 = borda esquerda; a 1ª crista fica a ¼ de onda da borda) */
  const alt = (u, p, A, trap) => { const f = (((u / p + 0.25) % 1) + 1) % 1; return trap ? A * (f < 0.12 ? 0 : f < 0.35 ? (f - 0.12) / 0.23 : f < 0.65 ? 1 : f < 0.88 ? 1 - (f - 0.65) / 0.23 : 0) : A * (1 - Math.cos(2 * Math.PI * f)) / 2; };
  function perfil(q, e) {
    const pts = [], passos = q.trap ? [0, 0.12, 0.35, 0.65, 0.88] : Array.from({ length: 10 }, (_, i) => i / 10), us = new Set([0, q.larg]);
    for (let i = -1; i <= q.N + 1; i++) passos.forEach((f) => { const u = (i + f - 0.25) * q.p; if (u > 1e-4 && u < q.larg - 1e-4) us.add(u); });
    const incl = q.n > 1 ? e * 1.15 : 0;   /* borda esquerda por cima da vizinha, direita por baixo */
    [...us].sort((a, b) => a - b).forEach((u) => pts.push([u - q.larg / 2, alt(u, q.p, q.A, q.trap) + incl * (1 - u / q.larg)])); return pts;
  }
  function build(P, c) {
    const { T, K, obj } = c, tp = ObjDet.modeloDe(obj), q = medidas(obj, tp, c.W, c.D), T9 = window.Telhas369, T2 = window.Telhas362, e = Math.max((T9.NOVOS[tp] && T9.NOVOS[tp].esp) || ESP[q.fam], 0.0008);
    const mat = q.fam === 'translucida' ? new T.MeshStandardMaterial({ color: COR[q.fam], transparent: true, opacity: 0.6, roughness: 0.4, side: T.DoubleSide }) : K.pintado(COR[q.fam]);
    const g = T2.solido(T, perfil(q, e), e, q.comp, 0);
    if (q.m > 1) { const dz = e * 2.6, h = q.comp, po = g.attributes.position; for (let i = 0; i < po.count; i++) po.setY(i, po.getY(i) + dz * (po.getZ(i) / h + 0.5)); g.computeVertexNormals(); }   /* a ponta de baixo (frente) por cima da fila seguinte */
    const lista = []; for (let j = 0; j < q.m; j++) for (let i = 0; i < q.n; i++) lista.push([(i - (q.n - 1) / 2) * q.passoX, (j - (q.m - 1) / 2) * q.passoZ]);
    lista.forEach(([x, z]) => P.add(lista.length > 1 ? g.clone() : g, mat, x, e + 0.001, z, { tinta: true }));
  }
  /* ═════ painel ═════ */
  const f1 = (v, d) => (+v).toFixed(d == null ? 1 : d).replace('.', ',');
  function painel(obj) {
    const tp = ObjDet.modeloDe(obj), q = medidas(obj, tp, obj.largura, obj.profundidade), nu = (k, rot, v, mn, mx, st, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="number" data-t375="' + k + '" min="' + mn + '" max="' + mx + '" step="' + st + '" value="' + v + '"></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🟫 Telha ondulada</div>'
      + nu('ondas', 'Quantidade de ondulações (por telha)', q.N, 1, 60, 1, 'Mais ondas = telha mais larga; o tamanho de cada onda não muda')
      + nu('onda', 'Tamanho da ondulação: passo (cm)', f1(q.p * 100, 2).replace(',', '.'), 2, 60, 0.1, 'Distância entre duas cristas. A altura da onda acompanha, e a largura do objeto também')
      + '<div style="font-size:11px;opacity:.75">Altura da onda: ' + f1(q.A * 1000, 0) + ' mm · uma telha: ' + f1(q.larg * 100) + ' × ' + f1(q.comp * 100) + ' cm</div>'
      + nu('comp', 'Comprimento de cada telha (cm)', +(q.comp * 100).toFixed(1), 20, 1500, 1, 'No sentido em que a água corre')
      + '<div class="map-panel-section-title" style="margin-top:6px">Fiada</div>'
      + nu('qtd', 'Telhas lado a lado', q.n, 1, 40, 1, 'A largura do objeto cresce junto') + nu('filas', 'Telhas no comprimento (descendo a água)', q.m, 1, 40, 1, 'A profundidade do objeto cresce junto; a frente do objeto é o lado de baixo da água')
      + '<label class="map-panel-field" title="Quanto uma telha cobre a do lado"><span>Sobreposição lateral</span><select data-t375="sobre">' + [[0.5, '½ onda (1 crista coberta)'], [1.5, '1½ onda (2 cristas)'], [2.5, '2½ ondas (3 cristas)']].filter(([v]) => v <= q.N).map(([v, t]) => '<option value="' + v + '"' + (v === q.sob ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + nu('ajuste', 'Ajuste fino entre telhas (mm)', Math.round(q.aj * 1000), -150, 300, 1, 'Zero = ondas encaixadas uma na outra. Positivo afasta, negativo aproxima')
      + nu('sobreL', 'Sobreposição no comprimento (cm)', +(q.sL * 100).toFixed(1), 2, 60, 0.5, 'Fibrocimento: 14 cm é a mais comum com 15° ou mais; com pouca inclinação usa-se mais')
      + '<div style="font-size:11px;opacity:.75">Conjunto: ' + f1(q.W * 100) + ' × ' + f1(q.D * 100) + ' cm, ' + q.n * q.m + ' telha' + (q.n * q.m > 1 ? 's' : '') + '.' + (Math.abs(q.aj) > 0.004 && q.n > 1 ? ' <b>As ondas estão fora do encaixe</b> por causa do ajuste fino.' : '') + '</div></div>';
  }
  function patch(obj, k, v) {
    const tp = ObjDet.modeloDe(obj), q = medidas(obj, tp, obj.largura, obj.profundidade), b = Telhas369.BASE[q.fam], s = Object.assign({}, obj.telha361 || {}); let p = q.p, comp = q.comp;
    if (k === 'onda') { p = cl(v / 100, 0.02, 0.6); s.ondaEsc = cl(p / b.p, 0.1, 8); } else if (k === 'comp') comp = cl(v / 100, 0.2, 15); else if (k === 'ajuste') s.ajuste = cl(v / 1000, -0.15, 0.3); else if (k === 'sobreL') s.sobreL = cl(v / 100, 0.02, 0.6); else if (k === 'ondas') s.ondas = cl(Math.round(v), 1, 60); else if (k === 'sobre') s.sobre = v; else s[k] = cl(Math.round(v), 1, 40);
    s.ondas = s.ondas || q.N; s.v375 = 1; const N = s.ondas, n = cl(Math.round(num(s.qtd, 1)), 1, 40), m = cl(Math.round(num(s.filas, 1)), 1, 40), sb = Math.min(num(s.sobre, 0.5), N), larg = (N + 0.5) * p, W = larg + (n - 1) * ((N + 0.5 - sb) * p + num(s.ajuste, 0)), D = comp + (m - 1) * Math.max(0.05, comp - num(s.sobreL, 0.14));
    const A = b.A * Telhas369.escDe({ telha361: s }, tp);
    return { telha361: s, largura: +W.toFixed(4), profundidade: +D.toFixed(4), altura: +(A + 0.012).toFixed(4) };
  }
  (function inst(n) {
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG.telha361; if (!R || !R._t369 || !window.Telhas369) { if (n < 300) setTimeout(() => inst(n + 1), 250); return; } if (R._t375) return; R._t375 = true;
    Object.keys(R.modelos).forEach((m) => { if (Telhas369.familia(m)) R.modelos[m].build = build; });
    const pe = R.painelExtra, we = R.wireExtra, ond = (o) => !!Telhas369.familia(ObjDet.modeloDe(o));
    R.painelExtra = (o) => (ond(o) ? painel(o) : pe ? pe(o) : '');
    R.wireExtra = (panel, obj, ctx, salvar) => { if (!ond(obj)) { if (we) we(panel, obj, ctx, salvar); return; }
      panel.querySelectorAll('[data-t375]').forEach((i) => i.addEventListener('change', () => { const v = num(i.value, NaN); if (!isFinite(v)) return; const pt = patch(obj, i.dataset.t375, v); salvar(pt); [['largura', '#obj-w'], ['profundidade', '#obj-d']].forEach(([k, s]) => { const c = panel.querySelector(s); if (c) c.value = pt[k]; }); })); };
  })(0);
  window.Telhas375 = { medidas, patch, perfil };
})();
