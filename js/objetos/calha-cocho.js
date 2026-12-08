/* =====================================================================================================================
 * js/objetos/calha-cocho.js — [283ª rodada, 23/10/2026] CALHA-COCHO (canal aberto de concreto) — tipo 'calha-cocho'.
 *
 * Pedido: "Conforme visto na foto, logo abaixo das nervuras externas das abóbodas de berço, estão posicionadas algumas calhas dessas.
 * Pesquise sobre este tipo de implementação neste tipo de estrutura, busque por modelos, formatos, tipos, medidas e documentação. Depois,
 * implemente no nosso projeto." (foto: cobertura de abóbadas de berço de concreto aparente; na borda da laje, no encontro de duas abóbadas
 * — logo abaixo das nervuras em arco — peças curtas em "V", de concreto claro, que recolhem a água do vale e a lançam para fora.)
 *
 * O que é (assets/pesquisas/pesquisa-283-*.md): "cocho" é o canal aberto em V/trapézio (como o cocho de alimentar o gado). Nas coberturas de
 * concreto aparente ele aparece como (1) BICA/gárgula curta no vale entre duas abóbadas, em balanço para fora da fachada, com caimento e a
 * ponta de trás fechada; (2) CALHA corrida no vale (trapezoidal/U/meia-cana), como as calhas de concreto dos pré-moldados (viga-calha U/I,
 * ≈ 40 cm de largura) que levam a água às pontas. Medidas usuais das peças curtas: 40–60 cm de comprimento, boca de 30–45 cm, 15–25 cm de
 * altura, parede de 4–6 cm, caimento de 5–15 %; calhas corridas: boca de 40–50 cm, fundo de 20–25 cm, caimento ≥ 0,5–1 %.
 *
 * Modelo: seção (V, V com fundo chato, trapezoidal/cocho, U retangular, meia-cana) extrudada no comprimento; a parede tem espessura
 * constante (a cadeia de dentro é a de fora deslocada pela normal, com cantos em esquadria); caimento (a ponta da frente fica mais baixa);
 * tampa na ponta de trás e/ou da frente, abas horizontais no topo e pingadeira embaixo da boca de saída. Frente = +z (por onde a água sai).
 * Dados: obj.calha283 = { secao, fundo, esp, caimento, abas, tampaTras, tampaFrente, pingadeira } (metros; caimento em fração).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const SECOES = [['V', 'Em V (fundo vivo)'], ['Vf', 'Em V com fundo chato'], ['trapezio', 'Trapezoidal (cocho)'], ['U', 'U retangular'], ['meia-cana', 'Meia-cana (semicircular)']];
  const PAD = { secao: 'trapezio', fundo: 0.2, esp: 0.05, caimento: 0.02, abas: 0, tampaTras: true, tampaFrente: false, pingadeira: true };
  const cfgDe = (o, m) => Object.assign({}, PAD, (m && m.cfg) || {}, (o && o.calha283) || {});

  /* concreto claro (as peças da foto são mais claras que as abóbadas) — 1 repetição por metro */
  function concretoClaro(K, cor) {
    if (cor != null) return K.pintado(cor);
    return K.textura('calhaCocho283', (g, w, h) => {
      g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) { const k = Math.random() * 36 - 18 | 0, c = 196 + k; g.fillStyle = 'rgba(' + c + ',' + (c - 2) + ',' + (c - 8) + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
      for (let i = 0; i < 10; i++) { const x = Math.random() * w, gr = g.createLinearGradient(x, 0, x, h); gr.addColorStop(0, 'rgba(70,66,55,0.22)'); gr.addColorStop(1, 'rgba(70,66,55,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + Math.random() * 10, h * (0.3 + Math.random() * 0.6)); }   /* escorrido */
      for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(50,50,45,0.4)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random(), 0, Math.PI * 2); g.fill(); }
    }, 256, 256, { roughness: 0.9 });
  }
  /** Cadeia de FORA da seção (do topo esquerdo, descendo, até o topo direito), largura da boca W, altura H. */
  function cadeiaFora(s, W, H) {
    const fb = cl(num(s.fundo, 0), 0, W * 0.95);
    if (s.secao === 'U') return [[-W / 2, H], [-W / 2, 0], [W / 2, 0], [W / 2, H]];
    if (s.secao === 'meia-cana') { const out = [], n = 20; for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; out.push([W / 2 * Math.cos(a), H + H * Math.sin(a)]); } return out; }
    if (s.secao === 'V') return [[-W / 2, H], [0, 0], [W / 2, H]];
    if (s.secao === 'Vf') { const bb = baseVf(s, W); return [[-W / 2, H], [-bb / 2, 0], [bb / 2, 0], [W / 2, H]]; }
    return [[-W / 2, H], [-Math.max(0.01, fb) / 2, 0], [Math.max(0.01, fb) / 2, 0], [W / 2, H]];
  }
  /* [284ª] "'Em V com fundo chato' e 'Trapezoidal (cocho)' dão o mesmo resultado": as duas usavam a mesma cadeia (trapézio de parede
     constante com o mesmo 'fundo'). Agora são seções diferentes, como as peças pré-moldadas: TRAPEZOIDAL = cocho de parede constante,
     fundo largo (Largura do fundo); V COM FUNDO CHATO = canal em V por dentro (paredes íngremes que descem até um fundo chato estreito,
     'Fundo chato interno', 2–8 cm) e base externa plana e larga para assentar ('Base externa'): o miolo sob o V é maciço. */
  function fundoVf(s, W) { return cl(num(s.fundoV, Math.min(num(s.fundo, 0.06), W * 0.25)), 0, W * 0.5); }
  function baseVf(s, W) { return cl(num(s.baseV, W * 0.6), Math.max(0.02, fundoVf(s, W) + 0.02), W); }
  function cadeiaDentroDe(s, O, t, W, H) {
    if (s.secao !== 'Vf') return cadeiaDentro(O, t, H);
    const I0 = cadeiaDentro(O, t, H), fv = Math.min(fundoVf(s, W), Math.abs(I0[0][0]) * 2 - 0.01), yb = Math.min(t, H * 0.8);
    return [I0[0], [-fv / 2, yb], [fv / 2, yb], I0[I0.length - 1]];
  }
  /** Cadeia de DENTRO: a de fora deslocada `t` pela normal para dentro do canal (cantos em esquadria; as pontas ficam em y = H). */
  function cadeiaDentro(O, t, H) {
    const L = [];
    for (let i = 0; i < O.length - 1; i++) {
      const [x0, y0] = O[i], [x1, y1] = O[i + 1], dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      L.push({ p: [x0 + nx * t, y0 + ny * t], d: [dx / n, dy / n] });
    }
    const cruz = (a, b) => { const den = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (Math.abs(den) < 1e-9) return [b.p[0], b.p[1]]; const k = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / den; return [a.p[0] + a.d[0] * k, a.p[1] + a.d[1] * k]; };
    const noTopo = (l) => { if (Math.abs(l.d[1]) < 1e-9) return [l.p[0], H]; const k = (H - l.p[1]) / l.d[1]; return [l.p[0] + l.d[0] * k, H]; };
    const I = [noTopo(L[0])];
    for (let i = 0; i < L.length - 1; i++) I.push(cruz(L[i], L[i + 1]));
    I.push(noTopo(L[L.length - 1]));
    return I;
  }
  function construir(P, c) {
    const { K, T, W, H, D, obj, m, cor } = c, s = cfgDe(obj, m), mat = concretoClaro(K, cor);
    const t = cl(num(s.esp, 0.05), 0.01, Math.min(W, H) * 0.45), O = cadeiaFora(s, W, H), I = cadeiaDentroDe(s, O, t, W, H);
    const th = Math.atan(cl(num(s.caimento, 0), 0, 1)), lift = D / 2 * Math.sin(th) + (s.pingadeira ? 0.025 * Math.cos(th) : 0);
    const forma = (pts) => { const sh = new T.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); return sh; };
    const ext = (sh, prof, z0) => { const g = new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, z0); return g; };
    P.sub(0, lift, 0, { rx: th }, (Q) => {
      /* parede do canal (fora + dentro invertida) */
      Q.add(ext(forma(O.concat(I.slice().reverse())), D, -D / 2), mat, 0, 0, 0, { tinta: true });
      /* tampas: enchem o canal (cadeia de dentro, 0,5 mm menor) na ponta de trás e/ou da frente */
      const tampa = (z0) => { const enc = I.map(([x, y]) => [x * 0.998, y]); Q.add(ext(forma(enc), t, z0), mat, 0, 0, 0, { tinta: true }); };
      if (s.tampaTras) tampa(-D / 2 + 0.0005);
      if (s.tampaFrente) tampa(D / 2 - t - 0.0005);
      /* abas horizontais no topo (para apoiar/embutir na borda da laje) */
      const aba = cl(num(s.abas, 0), 0, 1);
      if (aba > 0.005) [-1, 1].forEach((k) => Q.caixa(aba, Math.min(t, H), D, k * (W / 2 + aba / 2 - 0.0005), H - Math.min(t, H) / 2, 0, mat, { tinta: true }));
      /* pingadeira: friso embaixo da boca de saída (a água pinga e não escorre por baixo) */
      if (s.pingadeira) { const yb = O.reduce((mn, p) => Math.min(mn, p[1]), H), xs = O.filter((p) => p[1] <= yb + 1e-6).map((p) => p[0]), lb = Math.max(0.03, (Math.max(...xs) - Math.min(...xs)) || 0.03); Q.caixa(lb, 0.025, 0.03, 0, yb - 0.0125 + 0.0005, D / 2 - 0.04, mat, { tinta: true }); }
    });
  }
  const MODELOS = {
    v_abobada: { rotulo: 'Calha-cocho em V sob a nervura da abóbada (como na foto) — 60 cm, boca 40 cm, 22 cm de altura, parede 5 cm, caimento 10 %', info: 'Bica curta no vale entre duas abóbadas, em balanço para fora da fachada; ponta de trás fechada; pingadeira na boca.', w: 0.4, d: 0.6, h: 0.22, y0: 2.6, cfg: { secao: 'Vf', fundo: 0.06, fundoV: 0.06, baseV: 0.24, esp: 0.05, caimento: 0.10, tampaTras: true, pingadeira: true } },
    trapezio: { rotulo: 'Calha-cocho trapezoidal — 1,00 m, boca 40 cm, fundo 20 cm, 20 cm de altura', w: 0.4, d: 1.0, h: 0.2, cfg: { secao: 'trapezio', fundo: 0.2, esp: 0.05, caimento: 0.02 } },
    vale_longa: { rotulo: 'Calha corrida no vale entre duas abóbadas — 3,0 m, trapezoidal 50/25 × 20 cm, caimento 1 %', info: 'Corre ao longo do vale e leva a água até a ponta (sem tampa na frente).', w: 0.5, d: 3.0, h: 0.2, cfg: { secao: 'trapezio', fundo: 0.25, esp: 0.05, caimento: 0.01, tampaTras: true, pingadeira: false } },
    u_retangular: { rotulo: 'Calha U retangular de concreto 25 × 20 cm — 1,00 m', w: 0.25, d: 1.0, h: 0.2, cfg: { secao: 'U', esp: 0.05, caimento: 0.01 } },
    meia_cana: { rotulo: 'Meia-cana de concreto Ø 30 cm — 1,00 m', w: 0.3, d: 1.0, h: 0.15, cfg: { secao: 'meia-cana', esp: 0.04, caimento: 0.01, pingadeira: false } },
    v_aba: { rotulo: 'Calha-cocho em V com abas de 8 cm (embutida na borda da laje) — 60 cm', w: 0.36, d: 0.6, h: 0.2, cfg: { secao: 'V', esp: 0.05, caimento: 0.08, abas: 0.08 } },
  };
  Object.keys(MODELOS).forEach((k) => { MODELOS[k].build = construir; });
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const chk = (id, rot, on, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (on ? ' checked' : '') + '> <span>' + rot + '</span></label>';
  const cm = (v) => Math.round(v * 1000) / 10;
  OD.registrar('calha-cocho', {
    rotulo: 'Calha-cocho (canal de concreto: V, trapézio, U, meia-cana)', icone: '🌧️', padrao: 'v_abobada', semEmpilhar: true, modelos: MODELOS,
    painelExtra: (obj) => {
      const d = OD.REG['calha-cocho'], m = d.modelos[obj.modelo] || d.modelos[d.padrao], s = cfgDe(obj, m), temFundo = s.secao === 'trapezio', W0 = num(obj.largura, num(m.w, 0.4));   /* [284ª] */
      return '<div class="map-panel-section cc283"><div class="map-panel-section-title">🌧️ Calha-cocho</div>'
        + '<label class="map-panel-field"><span>Seção</span><select id="cc-sec">' + SECOES.map(([v, r]) => '<option value="' + v + '"' + (v === s.secao ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
        + '<div style="font-size:11px;opacity:.75;margin:-2px 0 4px">Boca = Largura, altura = Altura e comprimento = Profundidade do objeto (a água sai pela frente).</div>'
        + (s.secao === 'Vf'
          ? campo('Fundo chato interno (cm)', 'cc-fv', cm(fundoVf(s, W0)), ' min="0" max="150"', 'Largura do fundo do V por dentro (2–8 cm nas bicas)') + campo('Base externa (cm)', 'cc-bv', cm(baseVf(s, W0)), ' min="2" max="300"', 'Base plana por fora, para assentar (o miolo sob o V é maciço)')
          : '<div' + (temFundo ? '' : ' data-esmaecido="1" title="Só na seção trapezoidal (cocho)" style="opacity:.45"') + '>' + campo('Largura do fundo (cm)', 'cc-fundo', cm(num(s.fundo, 0.2)), ' min="1" max="300"' + (temFundo ? '' : ' disabled')) + '</div>')
        + campo('Espessura da parede (cm)', 'cc-esp', cm(num(s.esp, 0.05)), ' min="1" max="30"', 'Constante em toda a seção')
        + campo('Caimento (%)', 'cc-cai', +(num(s.caimento, 0) * 100).toFixed(2), ' min="0" max="60" step="0.5"', 'Inclinação para a frente (saída da água). NBR 10844: calhas com caimento ≥ 0,5 %.')
        + campo('Abas no topo (cm, cada lado)', 'cc-abas', cm(num(s.abas, 0)), ' min="0" max="60"', 'Abas horizontais para apoiar ou embutir a calha na borda da laje (0 = sem abas)')
        + chk('cc-tt', 'Ponta de trás fechada', !!s.tampaTras, 'Tampa na ponta de trás (bica em balanço)') + chk('cc-tf', 'Ponta da frente fechada', !!s.tampaFrente, 'Tampa na frente (calha corrida com saída por tubo)')
        + chk('cc-pg', 'Pingadeira embaixo da saída', !!s.pingadeira, 'Friso embaixo da boca: a água pinga em vez de escorrer por baixo da peça') + '</div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const box = panel.querySelector('.cc283'); if (!box) return;
      const d = OD.REG['calha-cocho'], m = () => d.modelos[obj.modelo] || d.modelos[d.padrao];
      const up = (p, re) => { salvar({ calha283: Object.assign({}, cfgDe(obj, m()), p) }); if (re && ctx && typeof ctx._openObjectPanel === 'function') setTimeout(() => { if (panel.isConnected) ctx._openObjectPanel(((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj, ctx._engine ? { modoVer3D: true } : undefined); }, 0); };
      const nm = (id, f) => box.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) up(f(v)); });
      box.querySelector('#cc-sec')?.addEventListener('change', (e) => up({ secao: e.target.value }, true));
      nm('cc-fundo', (v) => ({ fundo: cl(v / 100, 0.01, 3) })); nm('cc-fv', (v) => ({ fundoV: cl(v / 100, 0, 1.5) })); nm('cc-bv', (v) => ({ baseV: cl(v / 100, 0.02, 3) }));   /* [284ª] */ nm('cc-esp', (v) => ({ esp: cl(v / 100, 0.01, 0.3) })); nm('cc-cai', (v) => ({ caimento: cl(v / 100, 0, 0.6) })); nm('cc-abas', (v) => ({ abas: cl(v / 100, 0, 0.6) }));
      [['cc-tt', 'tampaTras'], ['cc-tf', 'tampaFrente'], ['cc-pg', 'pingadeira']].forEach(([id, k]) => box.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: e.target.checked })));
    },
  });
  try { if (window.Engine3D && Array.isArray(Engine3D.TIPOS_ESTRUTURA)) ['calha-cocho', 'patamar'].forEach((t) => { if (!Engine3D.TIPOS_ESTRUTURA.includes(t)) Engine3D.TIPOS_ESTRUTURA.push(t); }); } catch (e) { /* ignora */ }
  window.CalhaCocho283 = { cadeiaFora, cadeiaDentro, cadeiaDentroDe, construir, MODELOS, SECOES };
})();
