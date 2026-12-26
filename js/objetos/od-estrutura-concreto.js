/* =====================================================================================================================
 * js/objetos/od-estrutura-concreto.js — [223ª rodada] PEÇAS DE CONCRETO DO PRÉDIO (fotos em C:\Users\PC\Desktop\refs):
 *   • viga-calha       — viga que é também calha: seção em "V" (trapézio) com a parte de baixo de 24,5 cm, nervuras ("gomos") transversais
 *                        por fora a cada X m. Tipo (V / retangular / semicircular), espessura e distância entre os gomos configuráveis.
 *   • abobada-berco    — abóbada de berço (casca cilíndrica): 13,5 cm de espessura, 124 cm de profundidade, abertura curva de 261 cm por dentro
 *                        (sem contar o contorno). A curva é uma Bézier cúbica: flecha (altura) e "curvatura" (quanto os pontos de controle
 *                        entram para o meio) configuráveis, além da espessura.
 *   • viga-parapeito   — quebra-sol / platibanda protetora: placa de 750 × 215 × 8 cm com a "perna do T" opcional (padrão: ligada) de 40 cm,
 *                        16 cm de espessura e o mesmo comprimento, a uma distância configurável da borda (padrão: no meio). Espessuras configuráveis.
 *   • emenda-calha     — [245ª] chapa dobrada em U no vão entre duas viga-calhas lado a lado, ao longo do comprimento (foto); também luva interna
 *                        e cinta externa para a junta ponta com ponta.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. Medidas padrão = as do pedido; tudo pelo painel (seção própria).
 * Pesquisa/fontes: assets/pesquisas/pesquisa-objetos-detalhados.md, seção 36.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const lowPolyAtivo = () => !!(window.LowPoly && window.LowPoly.ativo);   /* [253ª] Configurações 3D › Modelos 3D = Low poly */

  /* concreto aparente (manchas de intemperismo, poros) — textura de canvas, 1 repetição por metro (UV das extrusões em metros) */
  function concreto(K, cor) {
    if (cor != null) return K.pintado(cor);
    return K.textura('concretoEstrutura', (g, w, h) => {
      g.fillStyle = '#a7a9a8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const k = Math.random() * 40 - 20 | 0, c = 167 + k; g.fillStyle = 'rgba(' + c + ',' + (c + 2) + ',' + (c + 1) + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
      for (let i = 0; i < 14; i++) { const x = Math.random() * w, gr = g.createLinearGradient(x, 0, x + 10, h); gr.addColorStop(0, 'rgba(70,72,70,0.18)'); gr.addColorStop(1, 'rgba(70,72,70,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + Math.random() * 14, h * (0.4 + Math.random() * 0.6)); }
      for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(40,40,40,0.45)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.2, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(90,92,90,0.25)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);   /* junta da fôrma a cada metro */
    }, 256, 256, { roughness: 0.92 });
  }
  /** Extrude um Shape do plano (z, y) ao longo do eixo x, centrado (comprimento L). */
  let arredAtual = 0;   /* [235ª] raio dos cantos arredondados do objeto em construção (0 = vivos) */
  function extrudarX(T, shape, L) {
    const r = Math.max(0, Math.min(arredAtual, L / 4));
    if (r > 0.0005) {   /* bisel para dentro: mantém a seção e o comprimento */
      const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, L - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 3, curveSegments: 24 });
      g.rotateY(-Math.PI / 2); g.translate(L / 2 - r, 0, 0); return g;
    }
    const g = new T.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false, curveSegments: 24 });
    g.rotateY(-Math.PI / 2); g.translate(L / 2, 0, 0); return g;
  }
  /** Extrude um Shape do plano (x, y) ao longo de z, centrado (profundidade D). */
  function extrudarZ(T, shape, D) {
    const g = new T.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, curveSegments: 48 });
    g.translate(0, 0, -D / 2); return g;
  }
  /* [360ª] "Deve poder aceitar valores com precisão como '11,57cm'. Atualmente [...] acaba sendo arredondado para '11,6cm'." — campo de texto
     decimal (aceita vírgula em qualquer idioma do navegador; o número não é arredondado ao digitar) e o valor mostrado com até 4 casas */
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="' + id + '" value="' + String(val).replace('.', ',') + '"' + (ex || '') + '></label>';
  const ligarNum = (panel, id, fn) => panel.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); });

  // ═══════════════════════════════ VIGA-CALHA ═══════════════════════════════
  const VC_PAD = { tipo: 'V', espessura: 0.08, fundo: 0.245, gomoDist: 1.25, gomoEsp: 0.12, gomoSaliencia: 0.04, gomos: true, projecao: 0.08, projEsp: 0.08, friso: false, frisoMargem: false, frisoMargemM: 0.10, frisoLarg: 0.015, frisoProf: 0.01, frisoDist: 0.02 };   /* [328ª] friso; [225ª] projeção horizontal de 8 cm nas 2 pontas de cima */
  const vcCfg = (o) => Object.assign({}, VC_PAD, (o && o.vigaCalha) || {});
  /** Cadeia EXTERNA da seção (do topo esquerdo, por baixo, até o topo direito), afastada `d` para fora (d < 0: para dentro). */
  function cadeiaExt(T, s, D, H, d) {
    const bf = Math.max(0.05, Math.min(D, s.fundo)), out = [];
    if (s.tipo === 'retangular') { const x = D / 2 + d; return [new T.Vector2(-x, H), new T.Vector2(-x, -d), new T.Vector2(x, -d), new T.Vector2(x, H)]; }
    if (s.tipo === 'semicircular') {
      const cy = Math.min(D / 2, H), R = D / 2 + d; out.push(new T.Vector2(-R, H));
      for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; out.push(new T.Vector2(Math.cos(a) * R, cy + Math.sin(a) * R)); }
      out.push(new T.Vector2(R, H)); return out;
    }
    return [new T.Vector2(-(D / 2 + d), H), new T.Vector2(-(bf / 2 + d), -d), new T.Vector2(bf / 2 + d, -d), new T.Vector2(D / 2 + d, H)];
  }
  /** Cadeia INTERNA (o canal da calha), também do topo esquerdo ao topo direito. */
  function cadeiaInt(T, s, D, H, e) {
    const bf = Math.max(0.05, Math.min(D, s.fundo)), out = [];
    if (s.tipo === 'retangular') { const x = D / 2 - e; return [new T.Vector2(-x, H), new T.Vector2(-x, e), new T.Vector2(x, e), new T.Vector2(x, H)]; }
    if (s.tipo === 'semicircular') {
      const cy = Math.min(D / 2, H), R = Math.max(0.02, D / 2 - e); out.push(new T.Vector2(-R, H));
      for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; out.push(new T.Vector2(Math.cos(a) * R, cy + Math.sin(a) * R)); }
      out.push(new T.Vector2(R, H)); return out;
    }
    const inc = Math.hypot((D - bf) / 2, H) / H, eh = e * inc;   /* parede inclinada deslocada `e` na perpendicular = `eh` na horizontal */
    const xbi = Math.max(0.01, bf / 2 + (D - bf) / 2 * (e / H) - eh), xti = Math.max(xbi, D / 2 - eh);
    return [new T.Vector2(-xti, H), new T.Vector2(-xbi, e), new T.Vector2(xbi, e), new T.Vector2(xti, H)];
  }
  /** x (negativo, lado esquerdo) do contorno externo na altura y — interpolado na cadeia (que desce do topo esquerdo). */
  function xEsqNaAltura(cad, y) {
    for (let i = 0; i < cad.length - 1; i++) { const a = cad[i], b = cad[i + 1]; if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); }
    return cad[0].x;
  }
  function vigaCalha(P, c) {
    const { K, T, W, H, obj, cor } = c, s = vcCfg(obj), mat = concreto(K, cor);
    arredAtual = window.ObjDet.arredDe ? window.ObjDet.arredDe(obj) : 0;   /* [235ª] */
    /* [225ª] "a viga-calha tem uma projeção de 8 cm em ambas as pontas de cima do V. Isto deve ser configurável." — abas horizontais
       saindo para fora no topo de cada lado. A Profundidade do objeto inclui as abas: a seção (V/U/meia-cana) usa D − 2 × projeção. */
    const proj = Math.max(0, Math.min(+s.projecao || 0, c.D * 0.3)), D = Math.max(0.1, c.D - 2 * proj), e = Math.min(s.espessura, H * 0.45, D * 0.3);
    const ext0 = cadeiaExt(T, s, D, H, 0);
    const secao = new T.Shape(ext0.concat(cadeiaInt(T, s, D, H, e).reverse()));
    P.add(extrudarX(T, secao, W), mat, 0, 0, 0, { tinta: true });
    let yAba = H;
    if (proj > 0.001) {
      const el = Math.max(0.02, Math.min(+s.projEsp || 0.08, H * 0.5)); yAba = H - el;
      const xt = ext0[0].x, xb = xEsqNaAltura(ext0, H - el);
      /* [328ª] pedido verbatim: "Sobre o objeto viga-calha, deve ter uma opção para habilitar um friso nas pontas do 'V'. E uma subopção para
         o friso ir até as extremidades ou deixar uma margem." — sulco (pingadeira) embaixo de cada aba, perto da borda de fora, ao longo da
         viga; o tamanho se encaixa na aba. Com margem, as pontas da viga (o comprimento da margem) ficam sem o sulco. */
      const fr = s.friso && proj > 0.012 ? (() => { const fl = Math.min(Math.max(0.003, +s.frisoLarg || 0.015), proj * 0.45), fd = Math.min(Math.max(0.002, +s.frisoDist || 0.02), proj - fl - 0.002), fp = Math.min(Math.max(0.002, +s.frisoProf || 0.01), el * 0.6); return fd > 0.001 ? { fl, fd, fp } : null; })() : null;
      const forma = (sx, comFriso) => {
        const q = comFriso ? [[xt, H], [xt - proj, H], [xt - proj, H - el], [xt - proj + fr.fd, H - el], [xt - proj + fr.fd, H - el + fr.fp], [xt - proj + fr.fd + fr.fl, H - el + fr.fp], [xt - proj + fr.fd + fr.fl, H - el], [xb, H - el]]
          : [[xt, H], [xt - proj, H], [xt - proj, H - el], [xb, H - el]];
        const pts = q.map(([x, y]) => new T.Vector2(sx * x, y)); if (sx > 0) pts.reverse(); return new T.Shape(pts);
      };
      const mg = fr && s.frisoMargem ? Math.min(Math.max(0, +s.frisoMargemM || 0.1), W * 0.45) : 0;
      [-1, 1].forEach((sx) => {
        /* aba encostada na face externa da parede (aresta comum, sem face sobreposta): topo no mesmo nível do topo da parede, lado a lado */
        if (!fr) { P.add(extrudarX(T, forma(sx, false), W), mat, 0, 0, 0, { tinta: true }); return; }
        if (mg < 0.001) { P.add(extrudarX(T, forma(sx, true), W), mat, 0, 0, 0, { tinta: true }); return; }
        [[-W / 2 + mg / 2, mg, false], [0, W - 2 * mg, true], [W / 2 - mg / 2, mg, false]].forEach(([xc, L, cf]) => { const g = extrudarX(T, forma(sx, cf), L); g.translate(xc, 0, 0); P.add(g, mat, 0, 0, 0, { tinta: true }); });
      });
    }
    /* gomos: nervuras transversais por fora — faixa entre o contorno externo ampliado (`gomoSaliencia`) e o contorno externo 1 mm para
       dentro (nenhuma face coincide com a da calha: sem z-fighting), a cada `gomoDist`, nas duas pontas também */
    if (s.gomos && s.gomoDist > 0.1) {
      const sal = Math.max(0.005, s.gomoSaliencia), ge = Math.max(0.02, s.gomoEsp), n = Math.max(1, Math.round(W / s.gomoDist)), passo = W / n;
      /* com abas, o gomo para logo abaixo delas (sem face no mesmo plano que a aba) */
      const corta = (cad) => { if (yAba >= H) return cad; const yc = yAba - 0.002, xe = xEsqNaAltura(cad, yc), r = cad.filter((p) => p.y < yc); return [new T.Vector2(xe, yc)].concat(r, [new T.Vector2(-xe, yc)]); };
      const faixa = new T.Shape(corta(cadeiaExt(T, s, D, H, sal)).concat(corta(cadeiaExt(T, s, D, H, -0.001)).reverse()));
      for (let i = 0; i <= n; i++) { const x = -W / 2 + Math.min(W - ge / 2, Math.max(ge / 2, i * passo)); const g = extrudarX(T, faixa, ge); g.translate(x, 0, 0); P.add(g, mat, 0, 0, 0, { tinta: true }); }
    }
  }
  registrar('viga-calha', {
    rotulo: 'Viga-calha (concreto)', padrao: 'v_6m', semEmpilhar: true, naoApoio: false,
    modelos: {
      v_6m: { rotulo: 'Viga-calha em "V" — 6 m, fundo de 24,5 cm, 75 cm no topo + abas de 8 cm, 55 cm de altura, gomos a cada 1,25 m', info: 'Seção trapezoidal; abas horizontais no topo; nervuras transversais por fora', w: 6, d: 0.91, h: 0.55, y0: 3.0, build: vigaCalha },
      v_3m: { rotulo: 'Viga-calha em "V" — 3 m', w: 3, d: 0.91, h: 0.55, y0: 3.0, build: vigaCalha },
    },
    painelExtra: (obj) => {
      const s = vcCfg(obj);
      return '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Viga-calha</div>'
        + '<label class="map-panel-field"><span>Tipo de seção</span><select id="vc-tipo">' + [['V', 'Em "V" (trapézio)'], ['retangular', 'Retangular (U reto)'], ['semicircular', 'Semicircular (meia-cana)']].map(([v, t]) => '<option value="' + v + '"' + (s.tipo === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + campo('Fundo do "V" (cm)', 'vc-fundo', +(s.fundo * 100).toFixed(1), ' min="5" max="200"', 'Largura da parte de baixo da seção em V')
        + campo('Espessura (cm)', 'vc-esp', +(s.espessura * 100).toFixed(1), ' min="2" max="40"')
        + campo('Projeção no topo (cm)', 'vc-proj', +((+s.projecao || 0) * 100).toFixed(1), ' min="0" max="60"', 'Aba horizontal que sai para fora em cada ponta de cima da seção (0 = sem aba). A Profundidade do objeto acompanha, mantendo a largura do V')
        + campo('Espessura da projeção (cm)', 'vc-projesp', +((+s.projEsp || 0.08) * 100).toFixed(1), ' min="2" max="40"', 'Altura (espessura) das abas do topo')
        + '<label class="map-panel-field" title="Sulco (pingadeira) embaixo de cada aba do topo, perto da borda de fora, ao longo da viga. Precisa da Projeção no topo"><input type="checkbox" id="vc-friso"' + (s.friso ? ' checked' : '') + '> Friso nas pontas do "V" (embaixo das abas)</label>'
        + (s.friso ? '<label class="map-panel-field" style="padding-left:14px" title="Desligado: o friso vai até as extremidades da viga. Ligado: deixa uma margem sem friso em cada ponta"><input type="checkbox" id="vc-frmg"' + (s.frisoMargem ? ' checked' : '') + '> Deixar margem nas extremidades</label>'
          + (s.frisoMargem ? campo('Margem (cm)', 'vc-frmgm', +((+s.frisoMargemM || 0.1) * 100).toFixed(1), ' min="0" max="300"', 'Comprimento sem friso em cada ponta da viga') : '')
          + campo('Friso — largura (cm)', 'vc-frl', +((+s.frisoLarg || 0.015) * 100).toFixed(1), ' min="0.3" max="10"') + campo('Friso — profundidade (cm)', 'vc-frp', +((+s.frisoProf || 0.01) * 100).toFixed(1), ' min="0.2" max="10"') + campo('Friso — distância da borda (cm)', 'vc-frd', +((+s.frisoDist || 0.02) * 100).toFixed(1), ' min="0.2" max="20"') : '')
        + '<label class="map-panel-field"><input type="checkbox" id="vc-gomos"' + (s.gomos ? ' checked' : '') + '> Gomos (nervuras transversais)</label>'
        + campo('Distância entre gomos (m)', 'vc-gdist', s.gomoDist, ' min="0.2" max="20"', 'Distância de um gomo ao próximo')
        + campo('Largura do gomo (cm)', 'vc-gesp', +(s.gomoEsp * 100).toFixed(1), ' min="2" max="60"')
        + campo('Saliência do gomo (cm)', 'vc-gsal', +(s.gomoSaliencia * 100).toFixed(1), ' min="0.5" max="30"', 'Quanto o gomo sai para fora da calha')
        + '<div style="font-size:11px;opacity:.75">Largura do objeto = comprimento da viga; Profundidade = largura no topo (com as abas); Altura = altura da seção.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p) => salvar({ vigaCalha: Object.assign({}, vcCfg(obj), p) });
      panel.querySelector('#vc-tipo')?.addEventListener('change', (e) => up({ tipo: e.target.value }));
      panel.querySelector('#vc-gomos')?.addEventListener('change', (e) => up({ gomos: e.target.checked }));
      /* [328ª] friso nas pontas do V (a seção é refeita para os campos dependentes aparecerem) */
      const refazer = () => setTimeout(() => { try { const sec = panel.querySelector('#vc-tipo') && panel.querySelector('#vc-tipo').closest('.map-panel-section'), R = ObjDet.REG['viga-calha'], vivo = ((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj; if (!sec || !R) return; const tmp = document.createElement('div'); tmp.innerHTML = R.painelExtra(vivo); if (tmp.firstElementChild) { sec.replaceWith(tmp.firstElementChild); R.wireExtra(panel, vivo, ctx, salvar); } } catch (e) { /* ignora */ } }, 0);
      panel.querySelector('#vc-friso')?.addEventListener('change', (e) => { up({ friso: e.target.checked }); refazer(); });
      panel.querySelector('#vc-frmg')?.addEventListener('change', (e) => { up({ frisoMargem: e.target.checked }); refazer(); });
      ligarNum(panel, 'vc-frmgm', (v) => up({ frisoMargemM: Math.max(0, v / 100) }));
      ligarNum(panel, 'vc-frl', (v) => up({ frisoLarg: Math.max(0.003, v / 100) }));
      ligarNum(panel, 'vc-frp', (v) => up({ frisoProf: Math.max(0.002, v / 100) }));
      ligarNum(panel, 'vc-frd', (v) => up({ frisoDist: Math.max(0.002, v / 100) }));
      ligarNum(panel, 'vc-fundo', (v) => up({ fundo: Math.max(0.05, v / 100) }));
      ligarNum(panel, 'vc-esp', (v) => up({ espessura: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'vc-proj', (v) => { const p0 = +vcCfg(obj).projecao || 0, p1 = Math.max(0, v / 100), D0 = num(obj.profundidade, 0.91); salvar({ vigaCalha: Object.assign({}, vcCfg(obj), { projecao: p1 }), profundidade: +(D0 - 2 * p0 + 2 * p1).toFixed(4) }); });
      ligarNum(panel, 'vc-projesp', (v) => up({ projEsp: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'vc-gdist', (v) => up({ gomoDist: Math.max(0.2, v) }));
      ligarNum(panel, 'vc-gesp', (v) => up({ gomoEsp: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'vc-gsal', (v) => up({ gomoSaliencia: Math.max(0.005, v / 100) }));
    },
  });

  // ═══════════════════════════════ ABÓBADA DE BERÇO ═══════════════════════════════
  const AB_PAD = { espessura: 0.135, curvatura: 0.12, pes: 0, nervuras: null, nervProj: null, nervLarg: 0.20 };   /* [226ª] nervuras em arco (null = segue o modelo) */
  const abCfg = (o) => Object.assign({}, AB_PAD, o && o.modelo === 'nervurada' ? { espessura: 0.05 } : {}, (o && o.abobada) || {});   /* [227ª] o modelo nervurado nasce com casca de 5 cm */
  /** Curva interna (Bézier cúbica) do vão S com flecha f: P0(−S/2,0) P1(−S/2+a·S/2, 4f/3) P2(S/2−a·S/2, 4f/3) P3(S/2,0) — o ápice fica em y = f. */
  /** [289ª] curva Bézier livre (janela "✏️ Curva Bézier"): bz = {x1, y1, x2, y2} normalizados — pé esquerdo (0,0), pé direito (1,0), y em
   *  frações da flecha. Os y são reescalados para o ponto mais alto da curva ficar exatamente na flecha (a altura do objeto não muda). */
  function bezNorm(bz) {
    if (!bz || ![bz.x1, bz.y1, bz.x2, bz.y2].every((v) => Number.isFinite(+v))) return null;
    const cl = (v, a, b) => Math.max(a, Math.min(b, +v)), x1 = cl(bz.x1, 0, 1), x2 = cl(bz.x2, 0, 1), y1 = cl(bz.y1, 0, 3), y2 = cl(bz.y2, 0, 3);
    let pk = 0; for (let i = 0; i <= 64; i++) { const t = i / 64, y = 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2; if (y > pk) pk = y; }
    if (pk < 1e-3) return null; return { x1, x2, y1: y1 / pk, y2: y2 / pk };
  }
  function curvaInterna(T, S, f, a, yPe, bz) {
    const bn = bezNorm(bz);   /* [289ª] */
    if (bn) return new T.CubicBezierCurve(new T.Vector2(-S / 2, yPe), new T.Vector2(-S / 2 + bn.x1 * S, yPe + bn.y1 * f), new T.Vector2(-S / 2 + bn.x2 * S, yPe + bn.y2 * f), new T.Vector2(S / 2, yPe));
    const k = 4 / 3 * f, ax = a * S / 2;
    return new T.CubicBezierCurve(new T.Vector2(-S / 2, yPe), new T.Vector2(-S / 2 + ax, yPe + k), new T.Vector2(S / 2 - ax, yPe + k), new T.Vector2(S / 2, yPe));
  }
  function abobada(P, c) {
    const { K, T, W, H, D, obj, cor } = c, s = abCfg(obj), mat = concreto(K, cor);
    const t = Math.max(0.02, Math.min(s.espessura, W * 0.2)), S = Math.max(0.2, W - 2 * t), pe = Math.max(0, Math.min(s.pes, H - t - 0.05)), f = Math.max(0.05, H - t - pe), a = Math.max(0, Math.min(0.95, s.curvatura));
    /* [253ª] "Abóbada de berço: ao selecionar 'Low poly', não está havendo mudança alguma" — a seção é uma polilinha de pontos (o Low poly
       só reduz curvas do three.js, não pontos prontos); agora, com o Low poly ligado, a curva é amostrada em 8 trechos em vez de 64. As
       nervuras em arco usam os MESMOS pontos e as mesmas normais, então continuam rentes à casca. */
    const curva = curvaInterna(T, S, f, a, pe), N = lowPolyAtivo() ? 8 : 64, ins = curva.getSpacedPoints(N);
    /* seção da casca com espessura `e`: curva externa = interna deslocada `e` pela normal para FORA (a normal (−ty, tx) aponta para fora
       quando a curva vai da esquerda para a direita); com pés retos, desce na vertical até o chão dos dois lados */
    const secao = (e) => {
      const ext = ins.map((p, i) => { const tg = curva.getTangentAt(i / N); return new T.Vector2(p.x - tg.y * e, p.y + tg.x * e); });
      const pts = [new T.Vector2(ext[0].x, 0)].concat(ext, [new T.Vector2(ext[N].x, 0)]);
      if (pe > 0) pts.push(new T.Vector2(S / 2, 0));
      for (let i = N; i >= 0; i--) pts.push(ins[i]);
      if (pe > 0) pts.push(new T.Vector2(-S / 2, 0));
      return new T.Shape(pts);
    };
    /* [226ª] "opção de fazer aparecer três nervuras em arco [...] faz-se um afinamento da espessura da abóbada (até ficar 5 cm) e, com a mesma
       espessura de 13,5 cm, as nervuras em arco ficam salientes. Elas têm largura de 20 cm [...] uma em cada extremidade e uma no meio."
       A casca fina e as nervuras usam a MESMA curva interna (o intradorso fica liso) e são peças lado a lado ao longo da profundidade
       — nenhuma face sobreposta, sem z-fighting. */
    const nerv = s.nervuras != null ? !!s.nervuras : !!(c.m && c.m.nervuras);
    if (!nerv) { P.add(extrudarZ(T, secao(t), D), mat, 0, 0, 0, { tinta: true }); return; }
    /* [227ª] "as nervuras são projeções para fora com espessura configurável. Ao ativá-las, a abóbada deve permanecer com a sua espessura.
       Atualmente, mesmo variando a espessura das nervuras, elas não mudam." — a casca fica com a Espessura (campo de sempre) e as nervuras
       saem PARA FORA dela `nervProj` (padrão 8,5 cm: casca de 5 cm + 8,5 = os 13,5 cm do modelo nervurado). */
    /* [283ª] "Deve ser possível especificar a quantidade delas e suas posições, espessura (na largura e na altura) individualmente": lista de
       nervuras (obj.abobada.nervurasL: { z = centro a partir da frente, larg = largura ao longo da profundidade, proj = quanto sai para fora });
       a profundidade é fatiada em todas as bordas das nervuras e cada fatia usa a maior saliência das nervuras que a cobrem (sobreposição sem
       faces duplicadas). */
    const lista = nervurasDe(obj, c.m, D).filter((n) => n.on !== false), cortes = [-D / 2, D / 2];
    if (c.g) c.g.userData.ab289 = { ins: ins.map((p) => [p.x, p.y]), tg: ins.map((p, i) => { const q = curva.getTangentAt(i / N); return [q.x, q.y]; }), t, D, pe, S };   /* [289ª] guias de edição das nervuras (DestaqueAB) */
    const faixasN = lista.map((n) => { const L = Math.max(0.01, +n.larg || 0.2), zc = -D / 2 + (+n.z || 0); return [Math.max(-D / 2, zc - L / 2), Math.min(D / 2, zc + L / 2), Math.max(0.005, +n.proj || 0.085)]; }).filter((f) => f[1] - f[0] > 0.002);
    faixasN.forEach(([a, b]) => cortes.push(a, b)); cortes.sort((a, b) => a - b);
    for (let i = 0; i < cortes.length - 1; i++) {
      const z0 = cortes[i], z1 = cortes[i + 1]; if (z1 - z0 < 0.002) continue; const zm = (z0 + z1) / 2;
      const pr = faixasN.reduce((m, f) => (zm > f[0] && zm < f[1] ? Math.max(m, f[2]) : m), 0);
      const g = extrudarZ(T, secao(t + pr), z1 - z0); g.translate(0, 0, zm); P.add(g, mat, 0, 0, 0, { tinta: true });
    }
  }
  /** [283ª] nervuras em arco: lista gravada ou a distribuição padrão (uma em cada ponta e uma no meio) com a largura/saliência de sempre */
  function nervurasDe(obj, m, D) {
    const s = abCfg(obj); if (Array.isArray(s.nervurasL)) return s.nervurasL;
    const proj = Math.max(0.005, +(s.nervProj != null ? s.nervProj : (m && m.nervProj != null ? m.nervProj : 0.085))), L = Math.max(0.02, Math.min(+s.nervLarg || 0.2, D / 3));
    return [['Nervura da frente', L / 2], ['Nervura do meio', D / 2], ['Nervura do fundo', D - L / 2]].map(([nome, z], i) => ({ id: 'nv' + i, nome, on: true, z: +z.toFixed(4), larg: +L.toFixed(4), proj: +proj.toFixed(4) }));
  }
  const reabrirAb = (panel, obj, ctx) => setTimeout(() => {
    if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop;
    const vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj;
    Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
  }, 0);
  function cfgNervuras(obj) {
    const d = window.ObjDet.REG['abobada-berco'], m = d && d.modelos[obj.modelo || d.padrao], D = num(obj.profundidade, (m && m.d) || 1.24), IT = window.Itens282;
    return { id: 'ab283-nv', pref: 'abnv', titulo: '⌒ Nervuras em arco', rotNovo: 'Nervura', lista: nervurasDe(obj, m, D), dica: 'Cada nervura: posição do centro a partir da frente (início da profundidade), largura ao longo da profundidade e espessura para fora da casca (na altura). "↺ Padrão" = uma em cada ponta e uma no meio.',
      campos: [{ f: 'z', rot: 'Posição (cm, da frente)', minV: 0 }, { f: 'larg', rot: 'Espessura na largura (cm)', minV: 0.01, tit: 'Largura da nervura ao longo da profundidade da abóbada' }, { f: 'proj', rot: 'Espessura na altura (cm, para fora)', minV: 0.005, tit: 'Quanto a nervura sai para fora da casca' }],
      snaps: [{ rot: '⤒', tit: 'Encostar na frente', f: 'z', v: (it) => +((+it.larg || 0.2) / 2).toFixed(4) }, { rot: '↕', tit: 'No meio da profundidade', f: 'z', v: () => +(D / 2).toFixed(4) }, { rot: '⤓', tit: 'Encostar no fundo', f: 'z', v: (it) => +(D - (+it.larg || 0.2) / 2).toFixed(4) }],
      novo: (lst) => { const u = lst[lst.length - 1] || { z: 0.1, larg: 0.2, proj: 0.085 }; return Object.assign({}, u, { id: IT ? IT.uid('nv') : 'nv' + Date.now(), nome: 'Nervura ' + (lst.length + 1), on: true, z: +Math.min(D, (+u.z || 0) + 0.3).toFixed(4) }); } };
  }
  /* [289ª] "Ao editar as nervuras, deve ter destaques assim como os volumes no objeto pilar/viga": com a janela da abóbada aberta no 3D e o
     foco num cartão de nervura, a nervura fica em azul-claro translúcido (faixa de fora + as duas faces em arco) com contorno, e uma cota
     amarela mostra o campo em edição — Posição: da frente até o centro da nervura; Espessura na largura: de uma face à outra; Espessura na
     altura: da casca até o lado de fora da nervura (no topo do arco). As outras nervuras ficam só contornadas. */
  const DestaqueAB = {
    _t: 0, _alvo: null, sel: null,
    vigiar(panel, obj, ctx) {
      this._alvo = { panel, id: obj.id, ctx };
      const pega = (e) => { const card = e.target && e.target.closest && e.target.closest('[data-it282="ab283-nv"] .it282'); if (!card) return; const f = (e.target.closest('[data-f]') || {}).dataset; this.sel = { id: card.dataset.id, f: f && f.f && f.f !== 'on' && f.f !== 'nome' ? f.f : null }; this._passo(); };
      panel.addEventListener('focusin', pega); panel.addEventListener('pointerdown', pega);
      if (!this._t) this._t = setInterval(() => this._passo(), 300); this._passo();
    },
    _limpar(eng) { const G = eng && eng._group; if (!G) return; const fora = []; G.traverse((o) => { if (o.userData && o.userData.ab289Marca) fora.push(o); }); fora.forEach((o) => { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    _passo() {
      const a = this._alvo, eng = a && a.ctx && a.ctx._engine, aberto = a && a.panel.isConnected && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id));
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this._t); this._t = 0; this._alvo = null; this.sel = null; } return; }
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      const v = g && g.userData.ab289, obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!v || !obj) { this._limpar(eng); return; }
      const d = window.ObjDet.REG['abobada-berco'], m = d && d.modelos[obj.modelo || d.padrao], L = nervurasDe(obj, m, v.D).filter((n) => n.on !== false);
      const chave = JSON.stringify([this.sel, L, v.t, v.D, v.ins.length, v.ins[0], v.ins[v.ins.length >> 1]]); const ja = g.children.find((x) => x.userData && x.userData.ab289Marca); if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      const T = eng.THREE, grp = new T.Group(); grp.userData = { ab289Marca: true, chave, semPick: true };
      const faceM = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const linM = new T.LineBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.95 }), linF = new T.LineBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.35 }), cotaM = new T.LineBasicMaterial({ color: 0xffd166, depthTest: false });
      const ext = (e) => v.ins.map((p, i) => [p[0] - v.tg[i][1] * e, p[1] + v.tg[i][0] * e]);
      const linha = (pts, mat) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), mat || linM); l.renderOrder = 1000; grp.add(l); };
      const arco = (P, z, mat) => linha(P.map((q) => new T.Vector3(q[0], q[1], z)), mat);
      L.forEach((n) => {
        const larg = Math.max(0.01, +n.larg || 0.2), zc = -v.D / 2 + (+n.z || 0), z0 = Math.max(-v.D / 2, zc - larg / 2), z1 = Math.min(v.D / 2, zc + larg / 2), pr = Math.max(0.005, +n.proj || 0.085);
        const A = ext(v.t), B = ext(v.t + pr), ativa = this.sel && String(this.sel.id) === String(n.id);
        if (!ativa) { [z0, z1].forEach((z) => arco(B, z, linF)); return; }
        /* faixa de fora (B) entre z0 e z1 + faces em arco (entre A e B) nas duas pontas */
        const pos = []; for (let i = 0; i < B.length - 1; i++) { const p = B[i], q = B[i + 1]; pos.push(p[0], p[1], z0, q[0], q[1], z0, q[0], q[1], z1, p[0], p[1], z0, q[0], q[1], z1, p[0], p[1], z1); }
        [z0, z1].forEach((z) => { for (let i = 0; i < B.length - 1; i++) { const a1 = A[i], a2 = A[i + 1], b1 = B[i], b2 = B[i + 1]; pos.push(a1[0], a1[1], z, a2[0], a2[1], z, b2[0], b2[1], z, a1[0], a1[1], z, b2[0], b2[1], z, b1[0], b1[1], z); } });
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); grp.add(new T.Mesh(geo, faceM));
        [z0, z1].forEach((z) => { arco(B, z); arco(A, z); });
        const k = B.length >> 1, top = B[k], topA = A[k], yT = top[1] + 0.04, f = this.sel.f;
        const cota = (P1, P2, tick) => { linha([P1, P2], cotaM); [P1, P2].forEach((Q) => linha([Q.clone().sub(tick), Q.clone().add(tick)], cotaM)); };
        if (f === 'larg') cota(new T.Vector3(top[0], yT, z0), new T.Vector3(top[0], yT, z1), new T.Vector3(0, 0.03, 0));
        else if (f === 'proj') cota(new T.Vector3(topA[0], topA[1], z1 + 0.04), new T.Vector3(top[0], top[1], z1 + 0.04), new T.Vector3(0.03, 0, 0));
        else { linha([new T.Vector3(-v.S / 2 - v.t, yT, -v.D / 2), new T.Vector3(v.S / 2 + v.t, yT, -v.D / 2)], linM); cota(new T.Vector3(top[0], yT, -v.D / 2), new T.Vector3(top[0], yT, zc), new T.Vector3(0, 0.03, 0)); }
      });
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      g.add(grp); if (eng.requestRender) try { eng.requestRender(); } catch (e) { /* ignora */ }
    },
  };
  registrar('abobada-berco', {
    rotulo: 'Abóbada de berço (concreto)', padrao: 'padrao', semEmpilhar: true,
    modelos: {
      padrao: { rotulo: 'Abóbada de berço — vão interno de 261 cm, 13,5 cm de espessura, 124 cm de profundidade', info: 'Curva Bézier cúbica (flecha e curvatura configuráveis)', w: 2.61 + 2 * 0.135, d: 1.24, h: 0.85 + 0.135, y0: 2.6, build: abobada },
      rebaixada: { rotulo: 'Abóbada de berço rebaixada — flecha de 55 cm', w: 2.61 + 2 * 0.135, d: 1.24, h: 0.55 + 0.135, y0: 2.6, build: abobada },
      nervurada: { rotulo: 'Abóbada de berço com 3 nervuras em arco — casca de 5 cm, nervuras de 20 cm saindo 8,5 cm para fora (13,5 cm no total)', info: 'Intradorso liso; as nervuras ficam salientes por fora', nervuras: true, nervProj: 0.085, w: 2.61 + 2 * 0.05, d: 1.24, h: 0.85 + 0.135, y0: 2.6, build: abobada },   /* [226ª] */
    },
    painelExtra: (obj) => {
      const s = abCfg(obj), t = s.espessura, W = num(obj.largura, 2.88), H = num(obj.altura, 0.985);
      return '<div class="map-panel-section"><div class="map-panel-section-title">⌒ Abóbada de berço</div>'
        + campo('Espessura (cm)', 'ab-esp', +(t * 100).toFixed(1), ' min="2" max="60"', 'Espessura da casca (contorno)')
        + campo('Vão interno (cm)', 'ab-vao', +((W - 2 * t) * 100).toFixed(1), ' min="20"', 'Abertura curva por dentro, sem contar o contorno — muda a Largura do objeto')
        + campo('Flecha / altura interna (cm)', 'ab-flecha', +((H - t - (s.pes || 0)) * 100).toFixed(1), ' min="5"', 'Altura do arco por dentro — muda a Altura do objeto')
        + '<label class="map-panel-field" title="0 = arco cheio e "quadrado" (pontos de controle nas pontas); maior = arco mais fechado no topo"><span>Curvatura (0–0,95)</span><input type="range" min="0" max="0.95" step="0.01" id="ab-curv" value="' + s.curvatura + '"></label>'
        + campo('Pés retos (cm)', 'ab-pes', +((s.pes || 0) * 100).toFixed(1), ' min="0" max="200"', 'Trecho vertical antes do começo da curva')
        + (() => { const d = window.ObjDet.REG['abobada-berco'], m = d && d.modelos[obj.modelo || d.padrao], on = s.nervuras != null ? !!s.nervuras : !!(m && m.nervuras), IT = window.Itens282;
          /* [283ª] lista de nervuras (quantidade, posição, largura e saliência de cada uma); desligadas → a lista fica esmaecida e desabilitada */
          const lista = IT ? IT.secao(cfgNervuras(obj)) : '';
          return '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Nervuras em arco salientes por fora da casca (a casca mantém a Espessura de cima)"><input type="checkbox" id="ab-nerv" style="width:auto"' + (on ? ' checked' : '') + '> <span>Nervuras em arco</span></label>'
            + (on ? lista : '<div data-esmaecido="1" title="Ligue “Nervuras em arco” para editar" style="opacity:.45;pointer-events:none">' + lista.replace(/<(input|select|button)(?![^>]*\bdisabled\b)/g, '<$1 disabled') + '</div>'); })()
        + '<div style="font-size:11px;opacity:.75">A curva interna é uma Bézier cúbica: começa e termina na vertical, ápice na flecha.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const s = () => abCfg(obj), up = (p, ex) => salvar(Object.assign({ abobada: Object.assign({}, s(), p) }, ex || {}));
      ligarNum(panel, 'ab-esp', (v) => { const t = Math.max(0.02, v / 100), vao = num(obj.largura, 2.88) - 2 * s().espessura, fl = num(obj.altura, 0.985) - s().espessura - (s().pes || 0); up({ espessura: t }, { largura: +(vao + 2 * t).toFixed(4), altura: +(fl + t + (s().pes || 0)).toFixed(4) }); });
      ligarNum(panel, 'ab-vao', (v) => up({}, { largura: +(Math.max(0.2, v / 100) + 2 * s().espessura).toFixed(4) }));
      ligarNum(panel, 'ab-flecha', (v) => up({}, { altura: +(Math.max(0.05, v / 100) + s().espessura + (s().pes || 0)).toFixed(4) }));
      ligarNum(panel, 'ab-pes', (v) => { const fl = num(obj.altura, 0.985) - s().espessura - (s().pes || 0), pe = Math.max(0, v / 100); up({ pes: pe }, { altura: +(fl + s().espessura + pe).toFixed(4) }); });
      panel.querySelector('#ab-curv')?.addEventListener('change', (e) => up({ curvatura: Math.max(0, Math.min(0.95, +e.target.value || 0)) }));
      panel.querySelector('#ab-nerv')?.addEventListener('change', (e) => { up({ nervuras: e.target.checked }); reabrirAb(panel, obj, ctx); });   /* [283ª] remonta: a lista habilita/esmaece */
      if (window.Itens282) { const C = cfgNervuras(obj); C.gravar = (lista) => up({ nervurasL: lista }); C.redesenhar = () => reabrirAb(panel, obj, ctx); window.Itens282.ligar(panel, C); }
      try { DestaqueAB.vigiar(panel, obj, ctx); } catch (e) { /* ignora */ }   /* [289ª] destaques das nervuras no 3D */
    },
  });

  // ═══════════════════════════════ VIGA-PARAPEITO (quebra-sol / platibanda) ═══════════════════════════════
  const VP_PAD = { espPlaca: 0.08, perna: true, pernaComp: 0.40, pernaEsp: 0.16, pernaPos: null, pernaLarg: null, pernaBase: null, incCima: 0, incBaixo: 0 };
  /* [279ª] "a contagem de distanciamento da perna é em relação ao seu centro, não à sua lateral — deve ser em relação à lateral (parte de
     baixo)": pernaBase = distância da borda de baixo da placa até a FACE DE BAIXO da perna (junto da placa). Objetos antigos com pernaPos (o
     centro) continuam no mesmo lugar (base = pernaPos − espessura/2); sem nenhum dos dois, a perna fica no meio. "A perna do T deve ser
     possível inclinar cada lado, transformando em um trapézio a seção transversal": incCima / incBaixo (graus) — positivo = a face se
     inclina em direção ao meio da perna até a ponta (a perna afina); negativo = abre. */
  function vpGeo(s, H) {
    const pe = Math.max(0.02, Math.min(s.pernaEsp, H)), comp = s.perna ? Math.max(0.02, s.pernaComp) : 0;
    let base = s.pernaBase != null ? +s.pernaBase : s.pernaPos != null ? +s.pernaPos - pe / 2 : (H - pe) / 2;
    base = Math.max(0, Math.min(H - pe, base));
    const tC = Math.tan(Math.max(-60, Math.min(60, +s.incCima || 0)) * Math.PI / 180), tB = Math.tan(Math.max(-60, Math.min(60, +s.incBaixo || 0)) * Math.PI / 180);
    let yb1 = base + comp * tB, yt1 = base + pe - comp * tC;
    if (yt1 - yb1 < 0.005) { const m = (yt1 + yb1) / 2; yb1 = m - 0.0025; yt1 = m + 0.0025; }
    return { pe, comp, base, yb0: base, yt0: base + pe, yb1, yt1 };
  }
  const vpCfg = (o) => Object.assign({}, VP_PAD, o && o.modelo === 'sem_t' ? { perna: false } : {}, (o && o.parapeito) || {});   /* [225ª] modelo antigo 'sem_t' = perna desligada */
  /** [329ª] valores da perna do T "encaixados" nas medidas atuais da placa — exatamente o que o desenho usa (sem nada sendo cortado na
   *  hora de desenhar): espessura da perna ≤ altura da placa; distância à borda de baixo entre 0 e (altura − espessura); largura da perna ≤
   *  largura da placa (na largura toda = null); inclinações limitadas para a ponta da perna manter ao menos 5 mm (as duas encolhem na mesma
   *  proporção; com `prior` = 'incCima'/'incBaixo', o campo que se está editando fica e só o outro encolhe). Devolve uma cópia de `cfg`
   *  (o objeto do campo `parapeito`). */
  function vpNormalizar329(cfg, o, prior) {
    const c = Object.assign({}, cfg), H = num(o && o.altura, 2.15), W = num(o && o.largura, 7.5), r4 = (v) => +(+v).toFixed(4);
    c.pernaComp = r4(Math.max(0.02, num(c.pernaComp, VP_PAD.pernaComp)));
    c.pernaEsp = r4(Math.max(0.02, Math.min(H, num(c.pernaEsp, VP_PAD.pernaEsp))));
    if (c.pernaLarg != null) { const l = Math.max(0.02, num(c.pernaLarg, W)); c.pernaLarg = l >= W - 1e-4 ? null : r4(l); }
    if (c.pernaBase != null || c.pernaPos != null) {   /* explícita: grava a base efetiva (pernaPos antigo vira pernaBase) */
      const base = c.pernaBase != null ? +c.pernaBase : +c.pernaPos - c.pernaEsp / 2;
      c.pernaBase = r4(Math.max(0, Math.min(H - c.pernaEsp, Number.isFinite(base) ? base : (H - c.pernaEsp) / 2))); c.pernaPos = null;
    }
    let iC = Math.max(-60, Math.min(60, +c.incCima || 0)), iB = Math.max(-60, Math.min(60, +c.incBaixo || 0));
    const tC = Math.tan(iC * Math.PI / 180), tB = Math.tan(iB * Math.PI / 180), afina = (tC + tB) * c.pernaComp, folga = c.pernaEsp - 0.005;
    if (afina > folga && tC + tB > 0) {
      const lim = Math.max(0, folga) / c.pernaComp, grau = (t) => Math.atan(t) * 180 / Math.PI;
      if (prior === 'incCima' || prior === 'incBaixo') {   /* o campo editado vale; o outro encolhe o que precisar */
        const tE = prior === 'incCima' ? tC : tB, tO = prior === 'incCima' ? tB : tC, tE2 = Math.min(tE, lim + Math.max(0, -tO)), tO2 = Math.min(tO, lim - tE2);
        if (prior === 'incCima') { iC = grau(tE2); iB = grau(tO2); } else { iB = grau(tE2); iC = grau(tO2); }
      } else { const f = Math.max(0, folga) / afina; iC = grau(tC * f); iB = grau(tB * f); }
    }
    c.incCima = +iC.toFixed(2); c.incBaixo = +iB.toFixed(2);
    return c;
  }
  /* [245ª] "ao modificar o valor de Profundidade, a profundidade da forma 3D não está mudando. A seção forma deve definir o tamanho da
   * placa. A projeção do 'T' tem forma própria." Antes, Largura × Altura × Profundidade da seção Forma eram a caixa do conjunto todo
   * (placa + perna do T): a placa tinha espessura própria (espPlaca) e ficava encostada na frente da caixa, a perna ocupava o resto — mudar
   * a Profundidade só empurrava a placa, sem mudar nada. Agora a Forma É a placa (largura, altura e espessura = Profundidade) e a perna do
   * T sai atrás dela com medidas próprias (projeção, espessura, largura e posição), fora da caixa da Forma.
   * Objetos antigos (caixa = placa + perna, sem a marca versaoPlaca) continuam com o desenho de antes até o painel abrir: aí viram o formato novo
   * (Profundidade = espessura da placa) e a posição é corrigida para a placa não sair do lugar. */
  const vpLegado = (o, D) => { const s = vpCfg(o); return !s.versaoPlaca && !!s.perna && D > s.espPlaca + 0.01 && Math.abs(D - (s.espPlaca + s.pernaComp)) < 0.002; };
  function parapeito(P, c) {
    const { K, W, H, D, obj, cor } = c, s = vpCfg(obj), mat = concreto(K, cor);
    const legado = vpLegado(obj, D);
    const perna = !!s.perna, e = legado ? Math.max(0.02, s.espPlaca) : Math.max(0.005, D), pe = Math.max(0.02, Math.min(s.pernaEsp, H)), comp = perna ? Math.max(0.02, s.pernaComp) : 0;
    const zPlaca = legado ? D / 2 - e / 2 : 0;   /* legado: placa na frente da caixa; novo: a caixa da Forma é a própria placa. A perna do T sai para trás (−z) */
    P.caixa(W, H, e, 0, H / 2, zPlaca, mat, { tinta: true });
    if (perna) {
      const gv = vpGeo(s, H);
      const wl = s.pernaLarg == null ? W : Math.max(0.02, Math.min(W, s.pernaLarg));
      /* a perna começa 1 mm DENTRO da placa (sem face coincidente com a face de trás da placa) */
      const z0 = zPlaca - e / 2 + 0.001, z1 = z0 - comp - 0.001;
      if (Math.abs(gv.yb1 - gv.yb0) < 1e-5 && Math.abs(gv.yt1 - gv.yt0) < 1e-5) P.caixa(wl, pe, z0 - z1, 0, gv.base + pe / 2, (z0 + z1) / 2, mat, { tinta: true });
      else {   /* [279ª] seção em trapézio (faces de cima/baixo inclinadas), extrudada ao longo da largura da perna */
        const T = c.T, sh = new T.Shape(); sh.moveTo(z0, gv.yb0); sh.lineTo(z1, gv.yb1); sh.lineTo(z1, gv.yt1); sh.lineTo(z0, gv.yt0); sh.closePath();
        const g = new T.ExtrudeGeometry(sh, { depth: wl, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(wl / 2, 0, 0); P.add(g, mat, 0, 0, 0, { tinta: true });
      }
      if (c.g) c.g.userData.vp279 = { W, H, e, zPlaca, z0, z1, wl, gv };   /* guias de edição (DestaqueVP) */
    }
  }
  /* [279ª] GUIAS DE EDIÇÃO DA PERNA DO T ("ao posicionar a perna do T, deve aparecer traços guia, assim como no pilar ou na viga aparecem retas e
     superfícies de referência para se saber qual lado está sendo editado [...] e ter noção de onde a distância é contada"): com a janela da
     viga-parapeito aberta no 3D e a perna ligada, a face correspondente ao campo em edição fica em azul-claro e uma cota amarela mostra a
     medida (ex.: "Distância da perna à borda de baixo": da borda de baixo da placa até a face de baixo da perna). No 2D, a perna aparece na
     planta (ver o gancho de desenho 2D logo abaixo) e fica em azul-claro enquanto se edita. */
  const DestaqueVP = {
    _t: 0, _alvo: null, campo: 'vp-pos',
    vigiar(panel, obj, ctx) {
      this._alvo = { panel, id: obj.id, ctx };
      panel.addEventListener('focusin', (e) => { const id = e.target && e.target.id; if (/^vp-/.test(id || '')) this.campo = id; });
      panel.addEventListener('pointerdown', (e) => { const el = e.target && e.target.closest && e.target.closest('label'); const inp = el && el.querySelector('input[id^="vp-"]'); if (inp) this.campo = inp.id; });
      if (!this._t) this._t = setInterval(() => this._passo(), 300); this._passo();
    },
    editando(id) { const a = this._alvo; return !!(a && String(a.id) === String(id) && a.panel.isConnected && a.panel.getClientRects().length > 0); },
    _limpar(eng) { const G = eng && eng._group; if (!G) return; const fora = []; G.traverse((o) => { if (o.userData && o.userData.vpMarca) fora.push(o); }); fora.forEach((o) => { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    _passo() {
      const a = this._alvo, eng = a && a.ctx && a.ctx._engine, aberto = a && a.panel.isConnected && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id));
      try { if (window.MapView && MapView._map && MapView._render && a) { const k = aberto ? a.id + ':' + this.campo : ''; if (k !== this._k2d) { this._k2d = k; MapView._render(); } } } catch (e) { /* ignora */ }
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this._t); this._t = 0; this._alvo = null; } return; }
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      const v = g && g.userData.vp279; if (!v) { this._limpar(eng); return; }
      const chave = JSON.stringify([this.campo, v]); const ja = g.children.find((x) => x.userData && x.userData.vpMarca); if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      const T = eng.THREE, grp = new T.Group(); grp.userData = { vpMarca: true, chave, semPick: true };
      const faceM = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const linM = new T.LineBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.95 }), cotaM = new T.LineBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true, opacity: 1 });
      const V3 = (x, y, z) => new T.Vector3(x, y, z), gv = v.gv, hw = v.wl / 2, zb = v.zPlaca - v.e / 2;
      const quad = (p) => { const geo = new T.BufferGeometry().setFromPoints([p[0], p[1], p[2], p[0], p[2], p[3]]); const m = new T.Mesh(geo, faceM); grp.add(m); const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(p), linM); l.renderOrder = 999; grp.add(l); };
      const linha = (pts, mat) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), mat || linM); l.renderOrder = 1000; grp.add(l); };
      const cota = (A, B, tick) => { linha([A, B], cotaM); [A, B].forEach((P0) => linha([P0.clone().sub(tick), P0.clone().add(tick)], cotaM)); };
      const fundo = [V3(-hw, gv.yb0, v.z0), V3(hw, gv.yb0, v.z0), V3(hw, gv.yb1, v.z1), V3(-hw, gv.yb1, v.z1)], topo = [V3(-hw, gv.yt0, v.z0), V3(hw, gv.yt0, v.z0), V3(hw, gv.yt1, v.z1), V3(-hw, gv.yt1, v.z1)];
      const ponta = [V3(-hw, gv.yb1, v.z1), V3(hw, gv.yb1, v.z1), V3(hw, gv.yt1, v.z1), V3(-hw, gv.yt1, v.z1)], lado = (k) => [V3(k * hw, gv.yb0, v.z0), V3(k * hw, gv.yb1, v.z1), V3(k * hw, gv.yt1, v.z1), V3(k * hw, gv.yt0, v.z0)];
      const xc = Math.min(v.W / 2, hw) + 0.06, tY = V3(0.03, 0, 0), tZ = V3(0, 0.03, 0);
      const c = this.campo;
      if (c === 'vp-comp') { quad(ponta); cota(V3(xc, gv.yt0 + 0.05, v.z0), V3(xc, gv.yt0 + 0.05, v.z1), tZ); }
      else if (c === 'vp-pesp') { quad(fundo); quad(topo); cota(V3(xc, gv.yb0, v.z0 - 0.02), V3(xc, gv.yt0, v.z0 - 0.02), tY); }
      else if (c === 'vp-plarg') { quad(lado(-1)); quad(lado(1)); cota(V3(-hw, gv.yt1 + 0.05, v.z1), V3(hw, gv.yt1 + 0.05, v.z1), V3(0, 0.03, 0)); }
      else if (c === 'vp-incC') { quad(topo); linha([V3(hw + 0.02, gv.yt0, v.z0), V3(hw + 0.02, gv.yt0, v.z1)], cotaM); }
      else if (c === 'vp-incB') { quad(fundo); linha([V3(hw + 0.02, gv.yb0, v.z0), V3(hw + 0.02, gv.yb0, v.z1)], cotaM); }
      else if (c === 'vp-esp') { quad([V3(-v.W / 2, 0, zb), V3(v.W / 2, 0, zb), V3(v.W / 2, v.H, zb), V3(-v.W / 2, v.H, zb)]); cota(V3(xc, 0, zb), V3(xc, 0, zb + v.e), tZ); }
      else {   /* vp-pos (padrão) e os demais: face de baixo da perna + cota da borda de baixo da placa até ela */
        quad(fundo); linha([V3(-v.W / 2, 0, zb - 0.002), V3(v.W / 2, 0, zb - 0.002)]);
        cota(V3(xc, 0, zb - 0.01), V3(xc, gv.yb0, zb - 0.01), tY); linha([V3(hw, gv.yb0, zb - 0.01), V3(xc + 0.03, gv.yb0, zb - 0.01)], cotaM);
      }
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      g.add(grp); if (eng.requestRender) try { eng.requestRender(); } catch (e) { /* ignora */ }
    },
  };
  /* [279ª] "Ao ativar a perna do T, no mapa 2D, deve ter um desenho equivalente": a perna aparece na planta, atrás da placa (lado −y local),
     na largura e na projeção dela (preenchimento claro + contorno tracejado; azul-claro enquanto se edita a viga-parapeito). */
  function desenharPerna2D(rnd, ctx, obj) {
    const s = vpCfg(obj); if (!s.perna) return;
    const z = (rnd && rnd.view && rnd.view.zoom) || 1, W = num(obj.largura, 7.5), D = num(obj.profundidade, 0.08), H = num(obj.altura, 2.15);
    const legado = vpLegado(obj, D), e = legado ? s.espPlaca : D, gv = vpGeo(s, H), wl = s.pernaLarg == null ? W : Math.max(0.02, Math.min(W, s.pernaLarg));
    const yP = legado ? D / 2 - e : -D / 2, y0 = yP - gv.comp, ed = DestaqueVP.editando(obj.id);
    ctx.save(); ctx.beginPath(); ctx.rect(-wl / 2 * z, y0 * z, wl * z, (yP - y0) * z);
    ctx.fillStyle = ed ? 'rgba(34,211,238,.28)' : 'rgba(150,152,148,.45)'; ctx.fill();
    ctx.setLineDash([Math.max(2, 4), 3]); ctx.lineWidth = ed ? 2 : 1.2; ctx.strokeStyle = ed ? '#22d3ee' : (obj.corContorno || obj.cor || '#8a92a3'); ctx.stroke(); ctx.setLineDash([]);
    if (wl * z > 40 && gv.comp * z > 12) { ctx.fillStyle = ed ? '#0e7490' : 'rgba(60,62,60,.8)'; ctx.font = '600 ' + Math.max(9, Math.min(13, gv.comp * z * 0.45)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('perna do T', 0, (y0 + yP) / 2 * z); }
    ctx.restore();
  }
  /** [279ª] retângulo local (x0, y0, x1, y1 em m, no 2D) do que o objeto ocupa além da caixa da Forma — a perna do T (ver _computeGroupBox). */
  { const ant = window.ObjDet.extensao2D; window.ObjDet.extensao2D = function (o) {
    if (o && o.tipo === 'viga-parapeito') { const s = vpCfg(o); if (!s.perna) return null; const W = num(o.largura, 7.5), D = num(o.profundidade, 0.08), H = num(o.altura, 2.15), leg = vpLegado(o, D), e = leg ? s.espPlaca : D, gv = vpGeo(s, H), wl = s.pernaLarg == null ? W : Math.max(0.02, Math.min(W, s.pernaLarg)), yP = leg ? D / 2 - e : -D / 2; return [-wl / 2, yP - gv.comp, wl / 2, yP]; }
    return ant ? ant(o) : null; }; }
  (function ganchoVP2D() {
    const OT = window.ObjectTypes; if (!OT || OT._vp279) { if (!OT) setTimeout(ganchoVP2D, 300); return; } OT._vp279 = true;
    const orig = OT.tryDraw2D.bind(OT);
    OT.tryDraw2D = function (renderer, ctx, obj, iconBoxPx, strokeColor, strokeW) {
      if (obj && obj.tipo === 'viga-parapeito') { try { desenharPerna2D(renderer, ctx, obj); } catch (e) { /* ignora */ } return true; }
      return orig(renderer, ctx, obj, iconBoxPx, strokeColor, strokeW);
    };
  })();
  registrar('viga-parapeito', {
    rotulo: 'Viga-parapeito / quebra-sol (concreto)', padrao: 'padrao', semEmpilhar: true,
    modelos: {
      padrao: { rotulo: 'Viga-parapeito (quebra-sol, platibanda protetora) — placa 750 × 215 × 8 cm com perna de T de 40 × 16 cm no meio', info: 'Forma = placa; perna do T opcional, com medidas próprias', w: 7.5, d: 0.08, h: 2.15, y0: 3.0, build: parapeito },
      /* [225ª] modelo 'sem_t' removido: a perna do T já liga/desliga pelo checkbox (objetos antigos com modelo 'sem_t' viram 'padrao' sem perna) */
    },
    painelExtra: (obj) => {
      const s = vpCfg(obj), H = num(obj.altura, 2.15), W = num(obj.largura, 7.5), D = num(obj.profundidade, 0.08), e = vpLegado(obj, D) ? s.espPlaca : D;
      return '<div class="map-panel-section"><div class="map-panel-section-title">▭ Viga-parapeito</div>'
        + '<div class="map-panel-hint" style="font-size:11.5px;opacity:.8;margin:0 0 4px">Largura, Altura e Profundidade da seção Forma = a placa. A perna do T (abaixo) tem medidas próprias e sai atrás da placa.</div>'
        + campo('Espessura da placa (cm)', 'vp-esp', +(e * 100).toFixed(1), ' min="0.5" max="60"', 'O mesmo que a Profundidade da seção Forma')
        + '<label class="map-panel-field"><input type="checkbox" id="vp-perna"' + (s.perna ? ' checked' : '') + '> Perna do T (projeção atrás da placa)</label>'
        + campo('Projeção da perna (cm)', 'vp-comp', +(s.pernaComp * 100).toFixed(1), ' min="2" max="300"' + (s.perna ? '' : ' disabled'))
        + campo('Espessura da perna (cm)', 'vp-pesp', +(s.pernaEsp * 100).toFixed(1), ' min="2" max="100"' + (s.perna ? '' : ' disabled'))
        + campo('Largura da perna (cm)', 'vp-plarg', +((s.pernaLarg == null ? W : Math.min(W, s.pernaLarg)) * 100).toFixed(1), ' min="2"' + (s.perna ? '' : ' disabled'), 'Comprimento da perna ao longo da placa, centrado — padrão: a largura toda da placa')
        + campo('Distância da perna à borda de baixo (cm)', 'vp-pos', +(vpGeo(s, H).base * 100).toFixed(1), ' min="0"' + (s.perna ? '' : ' disabled'), 'Da borda de baixo da placa até a FACE DE BAIXO da perna (junto da placa) — padrão: perna no meio')
        + campo('Inclinação da face de cima (°)', 'vp-incC', +(+s.incCima || 0).toFixed(1), ' min="-60" max="60" step="0.5"' + (s.perna ? '' : ' disabled'), 'Inclina a face de cima da perna: positivo desce em direção à ponta (a perna afina); negativo sobe — a seção vira um trapézio')
        + campo('Inclinação da face de baixo (°)', 'vp-incB', +(+s.incBaixo || 0).toFixed(1), ' min="-60" max="60" step="0.5"' + (s.perna ? '' : ' disabled'), 'Inclina a face de baixo da perna: positivo sobe em direção à ponta (a perna afina); negativo desce')
        + '<button type="button" class="btn secondary sm" id="vp-meio" title="Centraliza a perna do T na altura da placa: coloca o centro da perna exatamente no meio entre a borda de baixo e a de cima (o campo Distância da perna à borda de baixo volta a ser a metade da altura)."' + (s.perna ? '' : ' disabled') + '>⇕ Perna no meio</button>'
        + ' <button type="button" class="btn secondary sm" id="vp-plarg-toda" title="A perna volta a ocupar a largura toda da placa"' + (s.perna ? '' : ' disabled') + '>⇔ Perna na largura toda</button></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const map = ctx && ctx._map, vivo = () => ((map && map.objects) || []).find((o) => o.id === obj.id) || obj, s = () => vpCfg(vivo());
      /* objeto antigo (caixa = placa + perna): converte para "Forma = placa" sem tirar a placa do lugar */
      const converter = () => {
        const o = vivo(), D = num(o.profundidade, 0.48); if (!vpLegado(o, D)) return null;
        const c = s(), k = D / 2 - c.espPlaca / 2, a = +o.angulo || 0, nx = -Math.sin(a), ny = Math.cos(a);
        return { profundidade: +c.espPlaca.toFixed(4), x: +((+o.x || 0) + nx * k).toFixed(4), y: +((+o.y || 0) + ny * k).toFixed(4) };
      };
      /* [329ª] "Sobre o objeto 'Viga-parapeito / quebra-sol', verifique se, ao modificar os valores, os demias são ajustados
         automaticamente. Para que não ocorra 'saltos' dos projeções, por exemplo, ao mudar um valor, depois de ter mudado um outro valor
         antes." — antes, cada campo gravava só o próprio valor e o desenho "cortava" os outros na hora (perna mais grossa que a placa,
         distância maior que o que cabe, largura da perna maior que a placa, inclinações que fecham a ponta): o valor gravado ficava
         diferente do desenhado e, ao mudar OUTRO campo depois, o valor antigo voltava a valer e a perna pulava. Agora toda mudança (inclusive
         Largura/Altura/Profundidade da seção Forma) passa por vpNormalizar329: os valores gravados viram exatamente os desenhados, e os
         campos da janela são atualizados na hora com eles. */
      const up = (p, extra) => {
        const o = Object.assign({}, vivo(), extra || {}), n = vpNormalizar329(Object.assign({}, s(), p, { versaoPlaca: true }), o, Object.keys(p || {})[0]);
        salvar(Object.assign({ parapeito: n }, converter() || {}, extra || {})); setTimeout(sincronizar, 0);
      };
      const sincronizar = () => {   /* campos da janela = valores vivos (menos o que está com o foco) */
        const o = vivo(), c = vpCfg(o), H = num(o.altura, 2.15), W = num(o.largura, 7.5), D = num(o.profundidade, 0.08), e = vpLegado(o, D) ? c.espPlaca : D;
        const val = { 'vp-esp': e * 100, 'vp-comp': c.pernaComp * 100, 'vp-pesp': c.pernaEsp * 100, 'vp-plarg': (c.pernaLarg == null ? W : Math.min(W, c.pernaLarg)) * 100, 'vp-pos': vpGeo(c, H).base * 100, 'vp-incC': +c.incCima || 0, 'vp-incB': +c.incBaixo || 0 };
        Object.keys(val).forEach((id) => { const el = panel.querySelector('#' + id); if (el && el !== document.activeElement) { const v = String(+(+val[id]).toFixed(id.indexOf('inc') > 0 ? 1 : 1)); if (el.value !== v) el.value = v; } });
      };
      /* Largura/Altura/Profundidade (seção Forma) mudaram: normaliza a perna com as medidas novas (só grava se algo mudou) */
      panel.addEventListener('change', (ev) => {
        const id = (ev.target && ev.target.id) || ''; if (/^vp-/.test(id)) return;
        setTimeout(() => { const o = vivo(); if (!o || converter()) return; const a = vpCfg(o), n = vpNormalizar329(Object.assign({}, a), o); if (JSON.stringify(n) !== JSON.stringify(Object.assign({}, a))) salvar({ parapeito: n }); sincronizar(); }, 60);
      });
      if (converter()) setTimeout(() => { if (converter()) up({}); }, 0);
      ligarNum(panel, 'vp-esp', (v) => up({}, { profundidade: Math.max(0.005, v / 100) }));
      panel.querySelector('#vp-perna')?.addEventListener('change', (e) => up({ perna: e.target.checked }));
      ligarNum(panel, 'vp-comp', (v) => up({ pernaComp: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'vp-pesp', (v) => up({ pernaEsp: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'vp-plarg', (v) => { const W = num(vivo().largura, 7.5), l = Math.max(0.02, v / 100); up({ pernaLarg: l >= W - 1e-4 ? null : l }); });
      ligarNum(panel, 'vp-pos', (v) => up({ pernaBase: Math.max(0, v / 100), pernaPos: null }));   /* [279ª] até a face de baixo da perna */
      ligarNum(panel, 'vp-incC', (v) => up({ incCima: Math.max(-60, Math.min(60, v)) }));
      ligarNum(panel, 'vp-incB', (v) => up({ incBaixo: Math.max(-60, Math.min(60, v)) }));
      panel.querySelector('#vp-meio')?.addEventListener('click', () => up({ pernaPos: null, pernaBase: null }));
      DestaqueVP.vigiar(panel, obj, ctx);   /* [279ª] guias no 3D */
      panel.querySelector('#vp-plarg-toda')?.addEventListener('click', () => up({ pernaLarg: null }));
    },
  });

  // ═══════════════════════════════ CÚPULA DE FECHAMENTO (metálica) ═══════════════════════════════
  /* [224ª] Pedido: "cúpula de fechamento: uma parte vai no final de passarela e outras partes vão no meio da passarela, com papel parecido
   * com a abóbada de berço." Fotos (refs): cápsula de chapa metálica laranja-ferrugem por fora; por dentro, a mesma cor enferrujada.
   *   • extremidade — meia cúpula (a seção é o MESMO arco da abóbada de berço, girado 180° em volta do eixo vertical): fecha a ponta da
   *                   passarela. O lado aberto (plano) fica atrás (−z), para encostar no último trecho; a "bolha" vai para a frente (+z).
   *   • meio        — trecho reto da cobertura em arco (casca cilíndrica de chapa), com flanges/nervuras nas duas pontas e emendas das
   *                   chapas: emenda-se um atrás do outro ao longo da passarela e termina com a extremidade.
   * O arco interno usa a curva Bézier da abóbada (vão, flecha, curvatura); espessura da chapa e nº de nervuras configuráveis.
   * Material: aço com ferrugem (textura de canvas gerada, sem arquivos — funciona offline). Pesquisa: seção 37. */
  const CF_PAD = { espessura: 0.012, curvatura: 0.12, nervuras: 6, saia: false, saiaAltura: 0.5, arco: 180, pes: false, nervEstilo: 'polo', forma: 'cilindros', juncao: 0.6, curvPlanta: 0 };   /* [264ª] forma 'cilindros' (cilindro horizontal + junção + cilindro vertical), juncao (fração da profundidade na curva), curvPlanta (curvatura do cilindro vertical) */   /* [253ª] "o campo 'Pés (sapatas de apoio)' deve vir desabilitado, por padrão" — pes: false */   /* [243ª] pes (sapatas opcionais), nervEstilo 'polo' | 'lateral'; arco = só a saia */   /* [236ª] arco (graus, vista de cima) que a casca e a saia abraçam */   /* [226ª] saia opcional da extremidade */
  const cfCfg = (o) => Object.assign({}, CF_PAD, (o && o.cupula) || {});
  const CF_COR_CAT289 = '#b4521f';   /* cor do catálogo gravada em obj.cor ao criar (não é escolha da pessoa) */
  const corPersCF289 = (o) => !!(o && typeof o.cor === 'string' && /^#[0-9a-fA-F]{6}/.test(o.cor) && o.cor.toLowerCase().slice(0, 7) !== CF_COR_CAT289);
  function ferrugem(K, cor) {
    if (cor != null) return K.metal ? K.metal(cor, 0.55) : K.pintado(cor);
    return K.textura('ferrugemTex', (g, w, h) => {
      g.fillStyle = '#b4521f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) { const r = 150 + (Math.random() * 60 | 0), gg = 60 + (Math.random() * 40 | 0), b = 20 + (Math.random() * 25 | 0); g.fillStyle = 'rgba(' + r + ',' + gg + ',' + b + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 4); }
      for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(70,32,14,' + (0.15 + Math.random() * 0.25) + ')'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 9, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 18; i++) { const x = Math.random() * w, gr = g.createLinearGradient(x, 0, x, h); gr.addColorStop(0, 'rgba(90,40,16,0.28)'); gr.addColorStop(1, 'rgba(90,40,16,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + Math.random() * 5, h * (0.3 + Math.random() * 0.7)); }   /* escorridos */
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(220,140,70,0.25)'; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 8, 1 + Math.random() * 2); }
    }, 256, 256, { roughness: 0.78, metalness: 0.35, side: K.T.DoubleSide });   /* casca fina: vista por dentro e por fora */
  }
  /* [289ª] "Ao colocar grandes dimensões para este objeto, a textura deve ir se repetindo, não esticar, acabando por ficar desfocada e irregular":
   * as grades do casco tinham uv 0..1 (a textura inteira esticada no objeto, de qualquer tamanho). Agora as coordenadas de textura são em
   * METROS (1 repetição por metro, textura com repetição): nas grades, pelo comprimento ao longo das linhas e colunas; nas outras peças
   * (tampas, abas, sapatas), projeção pela face dominante (caixa). */
  const TILE289 = 1;
  function uvGrade289(geo, G) {
    const uv = geo.attributes.uv, nC = G.nJ + 1, Pp = G.P, jm = Math.round(G.nJ / 2);
    for (let i = 0; i <= G.nI; i++) { const cum = [0]; for (let j = 1; j <= G.nJ; j++) cum.push(cum[j - 1] + Pp[i][j].distanceTo(Pp[i][j - 1])); for (let j = 0; j <= G.nJ; j++) uv.setX(i * nC + j, (cum[j] - cum[jm]) / TILE289); }
    for (let j = 0; j <= G.nJ; j++) { let v = 0; for (let i = 0; i <= G.nI; i++) { if (i) v += Pp[i][j].distanceTo(Pp[i - 1][j]); uv.setY(i * nC + j, v / TILE289); } }
    uv.needsUpdate = true; geo.userData.uv289 = true; return geo;
  }
  function uvCaixa289(geo) {
    const pos = geo.attributes.position; if (!pos) return geo; if (!geo.attributes.normal) geo.computeVertexNormals();
    const nor = geo.attributes.normal, n = pos.count, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i)), x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; } uv[i * 2] = u / TILE289; uv[i * 2 + 1] = v / TILE289; }
    geo.setAttribute('uv', new geo.attributes.position.constructor(uv, 2)); geo.userData.uv289 = true; return geo;
  }
  /** Pecas com uv em metros em tudo o que for adicionado (as grades já chegam com uv289). */
  const pecasUV289 = (P) => { const P2 = Object.create(P); P2.add = function (geo) { try { if (geo && geo.attributes && geo.attributes.position && !(geo.userData && geo.userData.uv289)) uvCaixa289(geo); } catch (e) { /* segue */ } return P.add.apply(P, arguments); }; return P2; };
  /* [289ª] "Ação do tempo" (0–1) em todos os materiais da cúpula, inclusive o metal: 0 = novo; 1 = bem envelhecido.
   *   • Metal: de aço galvanizado (cinza, com o brilho das flores de zinco) até a ferrugem de sempre (1 = a textura antiga); com cor própria
   *     (Preenchimento), a tinta vai ganhando manchas e escorridos de ferrugem.
   *   • Fibra de vidro: amarelamento, manchas, "afloramento" das fibras (esbranquiçado de pó de giz) e pontinhos escuros.
   *   • Policarbonato: amarelado, poeira e riscos.
   * Novo material "Fibra de vidro envelhecida (laranja)": a chapa das fotos — laranja/cobre translúcida, com manchas mais escuras e mais claras
   * (a luz atravessando a espessura irregular), fibras e pó esbranquiçado e pontinhos escuros. A textura brilha onde é mais clara
   * (emissiveMap = a própria textura: a luz que atravessa a chapa). Todas as texturas são feitas para emendar sem costura (repetição). */
  const TEMPO_PAD289 = { metal: 1, fibra: 0.35, policarbonato: 0.15, 'fibra-velha': 0.85 };
  const tempoDe289 = (s) => { const v = s.tempo; const q = (v != null && v !== '' && Number.isFinite(+v)) ? +v : (TEMPO_PAD289[s.material || 'metal'] != null ? TEMPO_PAD289[s.material || 'metal'] : 0.5); return Math.round(Math.max(0, Math.min(1, q)) * 20) / 20; };
  /** desenha `fn(x, y)` também nos lados opostos quando perto da borda (textura sem costura) */
  const w9 = (w, h, x, y, r, fn) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const X = x + dx * w, Y = y + dy * h; if (X < -r || X > w + r || Y < -r || Y > h + r) continue; fn(X, Y); } };
  const mancha = (g, w, h, x, y, rx, ry, cor, a) => w9(w, h, x, y, Math.max(rx, ry), (X, Y) => { g.save(); g.translate(X, Y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(' + cor + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + cor + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore(); });
  const traco = (g, w, h, x, y, L, ang, cor, lw) => w9(w, h, x, y, L, (X, Y) => { g.strokeStyle = cor; g.lineWidth = lw; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(ang) * L, Y + Math.sin(ang) * L); g.stroke(); });
  const ponto = (g, w, h, x, y, r, cor) => w9(w, h, x, y, r, (X, Y) => { g.fillStyle = cor; g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.fill(); });
  /** gerador pseudoaleatório com semente (a mesma textura sempre) */
  const rnd289 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function metalTempo289(K, cor, q) {
    if (cor == null && q >= 0.999) return ferrugem(K, null);   /* 1 = a ferrugem de sempre */
    const T = K.T, base = cor != null ? cor : 0x8e979d, chave = 'cfMetal289_' + (cor == null ? 'g' : cor.toString(16)) + '_' + q.toFixed(2);
    return K.textura(chave, (g, w, h) => {
      const R = rnd289(1289 + Math.round(q * 100)), rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], [r0, g0, b0] = rgb(base), sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
      const fr = cor == null ? sm(0.2, 0.95, q) : 0, mix = (a, b) => Math.round(a + (b - a) * fr);
      g.fillStyle = 'rgb(' + mix(r0, 0xb4) + ',' + mix(g0, 0x52) + ',' + mix(b0, 0x1f) + ')'; g.fillRect(0, 0, w, h);
      if (cor == null && q < 0.7) for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, l = 6 + R() * 16, cc = (R() < 0.5 ? '235,240,244' : '70,78,84'), a0 = (0.06 + R() * 0.08) * (1 - q), vs = []; for (let k2 = 0; k2 < 5; k2++) { const a = k2 / 5 * Math.PI * 2 + R(), rr = l * (0.4 + R() * 0.6); vs.push([Math.cos(a) * rr, Math.sin(a) * rr]); } w9(w, h, x, y, l, (X, Y) => { g.fillStyle = 'rgba(' + cc + ',' + a0 + ')'; g.beginPath(); vs.forEach(([dx, dy], k2) => (k2 ? g.lineTo(X + dx, Y + dy) : g.moveTo(X + dx, Y + dy))); g.closePath(); g.fill(); }); }   /* flores de zinco */
      const nM = Math.round(80 * q); for (let i = 0; i < nM; i++) mancha(g, w, h, R() * w, R() * h, 4 + R() * 28 * q, 3 + R() * 20 * q, R() < 0.6 ? '150,62,22' : '90,40,16', (0.12 + R() * 0.3) * Math.min(1, q * 1.5));
      const nP = Math.round(1800 * q * q); for (let i = 0; i < nP; i++) { g.fillStyle = 'rgba(' + (150 + (R() * 60 | 0)) + ',' + (60 + (R() * 40 | 0)) + ',' + (20 + (R() * 25 | 0)) + ',0.35)'; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
      const nE2 = Math.round(22 * q); for (let i = 0; i < nE2; i++) { const x = R() * w, y0 = R() * h, L = h * (0.15 + R() * 0.5 * q); const lw = 1.5 + R() * 4; w9(w, h, x, y0, L, (X, Y) => { const gr = g.createLinearGradient(X, Y, X, Y + L); gr.addColorStop(0, 'rgba(110,48,18,' + (0.3 * q) + ')'); gr.addColorStop(1, 'rgba(110,48,18,0)'); g.fillStyle = gr; g.fillRect(X, Y, lw, L); }); }   /* escorridos */
    }, 256, 256, { roughness: 0.32 + 0.5 * q, metalness: cor != null ? 0.3 - 0.1 * q : 0.75 - 0.4 * q, side: T.DoubleSide });
  }
  function chapaTempo289(K, s, cor, q) {
    const T = K.T, CT = window.ODCoberturaTranslucida, CORES = (CT && CT.CORES) || {}, m = s.material, velha = m === 'fibra-velha', fib = m === 'fibra' || velha;
    const def = velha ? 0xdc6f1c : m === 'fibra' ? 0xeea04e : 0xe4f1f6;
    const c = cor != null ? cor : (s.corChapa && s.corChapa !== 'personalizado' && CORES[s.corChapa] ? CORES[s.corChapa].c : def);
    const op = Math.max(0.08, Math.min(1, s.opacidade != null && s.opacidade !== '' ? +s.opacidade : (velha ? 0.72 : 0.6)));
    const N = velha ? 512 : 256, chave = 'cfChapa289_' + m + '_' + c.toString(16) + '_' + op.toFixed(2) + '_' + q.toFixed(2);
    const mt = K.textura(chave, (g, w, h) => {
      const R = rnd289(2289 + (velha ? 7 : 0) + Math.round(q * 100)), rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      g.fillStyle = 'rgb(' + rgb.join(',') + ')'; g.fillRect(0, 0, w, h);
      if (fib) {
        const k = w / 256;
        /* manchas: mais escuras (espessura/sujeira) e mais claras (a luz atravessa mais) — na fibra envelhecida, bem marcadas */
        const nM = Math.round((velha ? 70 : 26) * (0.4 + q)); for (let i = 0; i < nM; i++) mancha(g, w, h, R() * w, R() * h, (10 + R() * 50) * k, (6 + R() * 40) * k, R() < 0.55 ? (velha ? '150,58,10' : '95,38,12') : (velha ? '120,45,8' : '120,52,18'), (velha ? 0.1 + R() * 0.2 : 0.06 + R() * 0.1) * (0.5 + q));
        const nC2 = Math.round((velha ? 45 : 12) * (0.5 + q)); for (let i = 0; i < nC2; i++) mancha(g, w, h, R() * w, R() * h, (8 + R() * 36) * k, (5 + R() * 26) * k, velha ? '255,150,40' : '255,214,140', (velha ? 0.22 + R() * 0.28 : 0.08 + R() * 0.1));
        /* fios da manta de vidro */
        const nF = Math.round((velha ? 1600 : 900)); for (let i = 0; i < nF; i++) traco(g, w, h, R() * w, R() * h, (6 + R() * 26) * k, R() * Math.PI, 'rgba(255,240,200,' + (0.04 + R() * 0.1) + ')', 0.6 * k);
        /* afloramento das fibras (pó esbranquiçado) */
        const nB = Math.round(1400 * q * (velha ? 0.55 : 1)); for (let i = 0; i < nB; i++) traco(g, w, h, R() * w, R() * h, (3 + R() * 14) * k, R() * Math.PI, 'rgba(238,228,212,' + (0.04 + R() * 0.1 * q) + ')', 0.7 * k);
        const nH = Math.round(18 * q); for (let i = 0; i < nH; i++) mancha(g, w, h, R() * w, R() * h, (20 + R() * 60) * k, (10 + R() * 40) * k, '232,222,205', 0.05 + R() * 0.1 * q);
        /* amarelamento */
        if (q > 0 && !velha) { g.fillStyle = 'rgba(150,80,20,' + (0.18 * q) + ')'; g.fillRect(0, 0, w, h); }
        /* pontinhos escuros (furinhos, sujeira) */
        const nD = Math.round((velha ? 70 : 60) * q); for (let i = 0; i < nD; i++) ponto(g, w, h, R() * w, R() * h, (0.6 + R() * 1.8) * k, 'rgba(55,22,8,' + (0.45 + R() * 0.4) + ')');
        /* escorridos verticais */
        const nE2 = Math.round(14 * q); for (let i = 0; i < nE2; i++) { const x = R() * w, y0 = R() * h, L = h * (0.1 + R() * 0.35); const lw = (2 + R() * 5) * k; w9(w, h, x, y0, L, (X, Y) => { const gr = g.createLinearGradient(X, Y, X, Y + L); gr.addColorStop(0, 'rgba(90,40,14,' + (0.16 * q) + ')'); gr.addColorStop(1, 'rgba(90,40,14,0)'); g.fillStyle = gr; g.fillRect(X, Y, lw, L); }); }
      } else {
        for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(R() * w, R() * h, 2, 2); }
        if (q > 0) { g.fillStyle = 'rgba(200,170,60,' + (0.22 * q) + ')'; g.fillRect(0, 0, w, h); }
        const nP = Math.round(500 * q); for (let i = 0; i < nP; i++) ponto(g, w, h, R() * w, R() * h, 0.5 + R() * 1.4, 'rgba(160,150,135,' + (0.15 + R() * 0.25) + ')');
        const nR = Math.round(70 * q); for (let i = 0; i < nR; i++) traco(g, w, h, R() * w, R() * h, 10 + R() * 50, R() * Math.PI, 'rgba(255,255,255,' + (0.06 + R() * 0.1) + ')', 0.5);
      }
    }, N, N, { transparent: op < 0.999, opacity: op, depthWrite: op >= 0.5, side: T.DoubleSide, roughness: fib ? 0.68 + 0.2 * q : 0.18 + 0.4 * q, metalness: 0, emissive: 0xffffff, emissiveIntensity: fib ? (velha ? 0.5 : 0.2) : 0.07 });
    if (mt && mt.map && !mt.emissiveMap) { mt.emissiveMap = mt.map; mt.needsUpdate = true; }   /* brilha onde a chapa é mais clara (a luz atravessando) */
    return mt;
  }
  /** [286ª] material da cúpula — [289ª] com a "Ação do tempo" e a fibra envelhecida; cor própria só no "Personalizado" (ver painel). */
  function matCupula(K, cor, s) {
    const q = tempoDe289(s);
    if (s.material === 'fibra' || s.material === 'policarbonato' || s.material === 'fibra-velha') { try { return chapaTempo289(K, s, cor, q); } catch (e) { console.warn('[Cúpula 289] chapa', e); } }
    return metalTempo289(K, cor, q);
  }
  /** Pontos interno/externo do arco (meio arco do ápice até o pé direito quando `meio`=true). */
  function arcoCF(T, W, H, s, meio, saia, nSeg) {
    saia = Math.max(0, saia || 0);
    const t = Math.max(0.003, Math.min(s.espessura, W * 0.1)), S = Math.max(0.2, W - 2 * t), f = Math.max(0.05, H - t - saia), a = Math.max(0, Math.min(0.95, s.curvatura));
    /* [253ª] nSeg: trechos do arco inteiro (par) — 64 no normal, 8 no Low poly (o meio arco fica com 4) */
    const curva = curvaInterna(T, S, f, a, saia, s.bez), N = nSeg || 64, ins = curva.getSpacedPoints(N);   /* [289ª] s.bez: curva Bézier livre */
    const ext = ins.map((p, i) => { const tg = curva.getTangentAt(i / N); return new T.Vector2(p.x - tg.y * t, p.y + tg.x * t); });
    ext[0].y = saia; ext[N].y = saia;
    return meio ? { ins: ins.slice(N / 2), ext: ext.slice(N / 2), t, S, f } : { ins, ext, t, S, f };
  }
  function cupulaMeio(P, c) {
    /* [253ª] Low poly: o arco (casca, flanges e emendas) sai dos mesmos 8 trechos — as emendas ficam nos vértices do polígono */
    const { K, T, W, H, D, obj, cor } = c, s = cfCfg(obj), mat = matCupula(K, cor, s), { ins, ext, t } = arcoCF(T, W, H, s, false, 0, lowPolyAtivo() ? 8 : 64);
    const pts = ext.slice().concat(ins.slice().reverse());
    P.add(extrudarZ(T, new T.Shape(pts), D), mat, 0, 0, 0, { tinta: true });
    /* flanges nas duas pontas (aba saliente 4 cm por fora, 5 cm de largura) + emendas das chapas (finas, a cada 1/nervuras do arco) */
    const aba = 0.04, larg = 0.05, N = ext.length - 1;
    const abaPts = ext.map((p, i) => { const q = ins[i], dx = p.x - q.x, dy = p.y - q.y, L = Math.hypot(dx, dy) || 1; return new T.Vector2(p.x + dx / L * aba, Math.max(0, p.y + dy / L * aba)); });
    /* [253ª] a flange começa 1 mm fora da chapa (antes a face de dentro dela coincidia com a face de fora da casca — coplanares de costas) */
    const extO = ext.map((p, i) => { const q = ins[i], dx = p.x - q.x, dy = p.y - q.y, L = Math.hypot(dx, dy) || 1; return new T.Vector2(p.x + dx / L * 0.001, Math.max(0, p.y + dy / L * 0.001)); });
    const flange = new T.Shape(abaPts.concat(extO.reverse()));
    [-1, 1].forEach((sz) => P.add(extrudarZ(T, flange, larg), mat, 0, 0, sz * (D / 2 - larg / 2), { tinta: true }));
    const n = Math.max(0, Math.round(s.nervuras));
    /* [253ª] as emendas param 1 mm antes das flanges (antes a ponta de cada emenda encostava na face da flange — faces coplanares de costas,
       e com a chapa de dupla face as duas piscavam) */
    for (let k = 1; k < n; k++) { const i = Math.round(k * N / n), p = ext[i], q = ins[i], ang = Math.atan2(p.y - q.y, p.x - q.x); P.caixa(0.012, 0.03, D - 2 * larg - 0.002, p.x + Math.cos(ang) * 0.008, p.y + Math.sin(ang) * 0.008, 0, mat, { rz: ang - Math.PI / 2, tinta: true }); }
    /* sapatas de apoio nas duas pontas do arco — [243ª] opcionais; a base fica 1 mm abaixo do pé da casca (antes as duas faces de baixo eram
       coplanares em y = 0 e piscavam — z-fighting) */
    if (s.pes !== false) [-1, 1].forEach((sx) => P.caixa(t + 0.08, 0.013, D, sx * (W / 2 - t / 2), 0.0055, 0, mat, { tinta: true }));
  }
  /** [226ª] altura da saia (prolongamento vertical) da extremidade: 0 se desligada. */
  const saiaDe = (s, H) => (s.saia ? Math.max(0, Math.min(+s.saiaAltura || 0, H - 0.1)) : 0);
  /* [253ª] Pedido: "Cúpula de fechamento: ao selecionar 'Low poly', a saia deve acompanhar as linhas da cúpula e as nervuras devem ficar rentes
   * à cúpula e à saia. Também o arco principal deve ser reduzido nos polígonos e seguir as faces limitadas da cúpula. [...] A saia e a cúpula
   * devem seguir o mesmo padrão de polígonos para que, no Low poly, não fique uma abertura entre elas." + "Para todos os tipos de nervuras, elas
   * devem seguir a curvatura do casco e vice-versa" + novo jeito de dispor as nervuras: "partindo das pontas do arco (quando está sem a saia) e
   * se estenderem [...] na parte da saia".
   * Antes: a casca e a saia eram dois tornos (LatheGeometry) com divisões diferentes — o Low poly reduzia cada um por conta própria (6 giros em
   * 180° na cúpula e 6 giros no arco da saia, perfis cortados de jeitos diferentes) e abria frestas; as nervuras eram tubos pela curva lisa
   * (cortados em 8 trechos pelo Low poly) e a aba de contorno ("arco principal") era a extrusão do arco liso de 64 pontos.
   * Agora tudo sai de UMA grade (js/objetos/od-casco-facetado.js): o perfil do arco tem 64 trechos (normal) ou 8 (Low poly) e os giros são
   * múltiplos do MESMO passo angular (3,75° no normal, 30° no Low poly) na cúpula e na saia — o anel de cima da saia é exatamente o anel do pé da
   * cúpula. As nervuras são cortes dessa grade por planos e ficam assentadas nas facetas (1 mm acima); a aba de contorno é montada sobre as
   * facetas da borda aberta, com os mesmos vértices do perfil. */
  /* [264ª] Pedido: "Nas laterais da cúpula, na verdade, é um 'L' e 2 nervuras saem deste 'L'. É como se fosse uma casca de cilindro disposta
   * horizontalmente e outra disposta verticalmente. Uma junção curva une elas, cada uma tem a sua curvatura de modo que dê para ajustar entre um
   * arco de círculo normal e um arco de círculo achatado/bézier. A parte vertical do 'L' aparece quando se ativa a 'saia'."
   * Forma 'cilindros' (nova, padrão): visto de lado, cada corte x = constante da cúpula é um "L" de cantos arredondados:
   *   • perna horizontal — casca de CILINDRO HORIZONTAL (o mesmo arco da abóbada de berço, eixo ao longo da passarela): y = arco(x), de z0
   *     (lado aberto) até zA(x);
   *   • junção curva   — quarto de elipse de (zA, arco(x)) até (zSaia(x), altura da saia), tangente às duas pernas;
   *   • perna vertical  — casca de CILINDRO VERTICAL (a saia): a planta é um arco z = zSaia(x) de uma ponta à outra do lado aberto, do chão
   *     até a altura da saia (só aparece com a saia ligada).
   *   As duas NERVURAS ficam nas emendas da junção com cada cilindro e saem juntas das quinas do "L" (as pontas do arco no lado aberto, onde o
   *   cilindro horizontal, a junção e o vertical se encontram). Curvatura do arco (cilindro horizontal) = "Curvatura" de sempre; curvatura da
   *   planta (cilindro vertical) = "Curvatura da planta" (0 = arco de círculo; maior = arco achatado/Bézier); "Junção" = parte da profundidade
   *   ocupada pela curva (o resto é cilindro horizontal reto).
   *   Tudo sai de UMA grade (CascoFacetado) — casca de fora, de dentro, tampas, aba de contorno e nervuras assentadas nas mesmas facetas (também
   *   no Low poly). A forma antiga (meia cúpula de revolução) continua no painel: Forma = "Revolução". */
  /* [289ª] Pedido (Cúpula de fechamento, Forma "Dois cilindros + junção (L)"):
   *   • "as bordas verticais da saia que se projetam para baixo devem ser verticais desde o início até o final" — com o Arco da saia menor que
   *     180°, a saia só descia nas COLUNAS da grade dentro do arco: entre a última coluna de dentro (no chão) e a primeira de fora (na altura da
   *     saia) ficava um triângulo inclinado. Agora há duas colunas EXATAMENTE no ângulo do fim do arco (uma desce até o chão, a outra fica na
   *     altura da saia): a borda é uma reta vertical e o "Arco da saia" muda a forma grau a grau (antes só de coluna em coluna, ~3,75°).
   *   • "A nervura é como uma conformação do metal": em vez de um friso colado por fora, a CHAPA é estampada — as duas cascas (de fora e de
   *     dentro) são deslocadas juntas pela normal: de um lado fica o sulco côncavo, do outro o relevo convexo (espessura da chapa constante).
   *     Sentido: "para dentro" (padrão, prensada de fora para dentro: sulco por fora, relevo por dentro) ou "para fora".
   *     – 3 nervuras em "U" que dão a volta pelas cascas de cilindro: uma na quina do "L" (meio da junção) e uma em cada borda do "L" (emenda
   *       cilindro horizontal ↔ junção e junção ↔ saia); perfil arredondado (cosseno).
   *     – com a saia cortada (Arco da saia < 180°), 2 nervuras em "L" perto das bordas verticais (esquerda e direita), com o DOBRO da largura e
   *       da profundidade, perfil retangular de cantos arredondados de conformação; a da direita prensada da direita para a esquerda e a da
   *       esquerda da esquerda para a direita (sempre para o lado de dentro da chapa).
   *   • a grade ganhou linhas e colunas extras só onde há nervura (o perfil fica bem desenhado sem pesar no resto). */
  function cupulaCilindros(P, c) {
    const { K, T, W, H, D, obj, cor } = c, s = cfCfg(obj), mat = matCupula(K, cor, s), sa = saiaDe(s, H), CF = window.CascoFacetado, lp = lowPolyAtivo();
    let { ins, ext, t } = arcoCF(T, W, H, s, true, sa, lp ? 8 : 64);   /* [292ª] let: no modo "boca em arco" o perfil do arco é refeito (abaixo) */
    const R = W / 2, z0 = -D / 2, k = Math.max(0.1, Math.min(1, s.juncao != null ? +s.juncao : 0.6)), cp = Math.max(0, Math.min(0.95, +s.curvPlanta || 0));
    const nJ0 = lp ? 12 : 48, nE = lp ? 2 : 10, V3 = (x, y, z) => new T.Vector3(x, y, z), arcoS = Math.max(60, Math.min(300, +s.arco || 180)) * Math.PI / 180;   /* [270ª] arco da saia */
    const temSaia = sa > 0.001, cortada = temSaia && arcoS < Math.PI - 1e-3, meioArco = arcoS / 2;
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const temNerv = Math.round(+s.nervuras || 0) > 0, sent = s.nervSentido === 'fora' ? -1 : 1;
    const WU = cl(Number.isFinite(+s.nervLarg) && s.nervLarg !== '' && s.nervLarg != null ? +s.nervLarg : 0.04, 0.01, 0.3), DU = cl(Number.isFinite(+s.nervProf) && s.nervProf !== '' && s.nervProf != null ? +s.nervProf : 0.015, 0.002, 0.1);
    const WL = 2 * WU, DL = 2 * DU, MU = lp ? 2 : 5, ML = lp ? 3 : 7;
    const profU = (q) => (Math.abs(q) >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * q)));
    const profL = (q) => { const a = Math.abs(q); return a >= 1 ? 0 : a <= 0.55 ? 1 : 0.5 * (1 + Math.cos(Math.PI * (a - 0.55) / 0.45)); };
    /** altura do arco em x (meio perfil do ápice ao pé, interpolado; |x| além do pé = altura do pé) */
    const arcoDe = (prof) => { const pts = prof.map((p) => [Math.abs(p.x), p.y]).sort((a, b) => a[0] - b[0]); return (x) => { const a = Math.abs(x); if (a <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (a <= pts[i][0]) { const f = (a - pts[i - 1][0]) / Math.max(1e-9, pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f; } return Math.max(sa, pts[pts.length - 1][1]); }; };
    /* planta (vista de cima) em polilinha densa, com comprimento acumulado e o ângulo "phi" de cada ponto (−90° numa ponta, 0 no meio, 90°) */
    const RrI = Math.max(0.05, ins[ins.length - 1].x), DdI = Math.max(0.02, D - t);
    /* [291ª] NOVO MODO (coexiste com o de arco): "Laterais da abertura retas" (s.ladoAbertura = 'reto'). Pedido: com a saia abaixo de 180°
       fica uma abertura em cada lado; a linha de cima dela — um arco visto de cima — "deve ficar reta horizontalmente e alinhada na direção
       trás-frente para ambos lados, de modo que fiquem paralelos entre si. O casco da parte de cima deve ser conformado para esta nova
       disposição", e a projeção mais grossa vai NA BORDA desse contorno (a linha de cima e a vertical da saia). Na planta, além do fim do arco
       da saia, a curva vira uma reta x = x do fim do arco, do fim do arco até a frente; as colunas da casca nesse trecho ficam no plano
       x = constante (a lateral de cima vira uma parede plana conformada), e o contorno ganha a borda engrossada (borda291, abaixo). */
    const reto291 = cortada && s.ladoAbertura === 'reto';
    const denso = (Rr, Dd) => {
      const pts = curvaInterna(T, 2 * Rr, Math.max(0.02, Dd), cp, 0, s.bezPlanta).getSpacedPoints(lp ? 96 : 480).map((q) => ({ x: q.x, z: Math.max(0, q.y) }));
      pts[0] = { x: -Rr, z: 0 }; pts[pts.length - 1] = { x: Rr, z: 0 }; let L = 0;
      pts.forEach((p, i) => { p.phi = i === 0 ? -Math.PI / 2 : i === pts.length - 1 ? Math.PI / 2 : Math.atan2(p.x / Rr, p.z / Math.max(0.02, Dd)); });
      if (reto291) {   /* [291ª] lados retos além do fim do arco da saia */
        const fim = (sg) => { const alvo = sg * meioArco; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((alvo - a.phi) * (alvo - b.phi) <= 0) { const f = Math.abs(b.phi - a.phi) < 1e-12 ? 0 : (alvo - a.phi) / (b.phi - a.phi); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; } } return { x: sg * Rr, z: 0 }; };
        const fE = fim(-1), fD = fim(1), larg = Math.PI / 2 - meioArco;
        pts.forEach((p) => { if (Math.abs(p.phi) <= meioArco) return; const f = p.phi < 0 ? fE : fD, t = larg > 1e-9 ? (Math.abs(p.phi) - meioArco) / larg : 1; p.x = f.x; p.z = f.z * (1 - t); });
      }
      pts.forEach((p, i) => { if (i) L += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = L; });
      return pts;
    };
    const interp = (dn, key, v) => { for (let i = 1; i < dn.length; i++) { const a = dn[i - 1], b = dn[i]; if ((v - a[key]) * (v - b[key]) <= 0) { const den = b[key] - a[key], f = Math.abs(den) < 1e-12 ? 0 : (v - a[key]) / den; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, s: a.s + (b.s - a.s) * f, phi: a.phi + (b.phi - a.phi) * f }; } } return v < dn[0][key] ? dn[0] : dn[dn.length - 1]; };
    const dE = denso(R, D), dI = denso(RrI, DdI), LtE = dE[dE.length - 1].s;
    /* [292ª] BOCA DA FRENTE EM ARCO (modo de laterais retas). Pedido: "deve se dar um jeito para que a boca da frente da cúpula seja um arco
       também, de uma borda grossa até a outra borda grossa. Deste jeito, tanto o arco da saia quanto o arco da boca serão arcos mesmo e serão
       simétricos à 90 graus." e "As bordas grossas verticais da saia e as bordas grossas horizontais das extremidades dos arcos da boca devem
       formar, em cada lado, um esquadro em L, alinhados e paralelos entre si." Antes (291ª) a boca tinha a largura toda do objeto e, nas laterais
       retas (x = ± x do fim do arco da saia), sobrava uma parede plana vertical entre o arco e a borda grossa. Agora o perfil do cilindro
       horizontal (o arco da boca, visto de frente) é refeito com os pés EXATAMENTE em x = ± x do fim do arco da saia, na altura da saia: a boca é
       um arco de uma borda grossa à outra; o arco da saia (visto de cima) liga as mesmas duas quinas — os dois arcos ficam em planos a 90° um do
       outro (vertical na frente, horizontal na saia) e se encontram nas quinas do L. A parede lateral plana deixa de existir (as colunas das
       laterais ficam na altura da saia). Janela › "Boca da frente em arco (de borda a borda)" (padrão: ligado; desligado = como na 291ª). */
    const boca292 = reto291 && s.bocaArco292 !== false;
    let xbE292 = null;
    if (boca292) {
      xbE292 = Math.abs(interp(dE, 'phi', meioArco).x);
      if (xbE292 > t * 3) { const A2 = arcoCF(T, 2 * xbE292, H, s, true, sa, lp ? 8 : 64); ins = A2.ins; ext = A2.ext; }
    }
    /* colunas (por ângulo phi, as mesmas na casca de fora e na de dentro) */
    let cols = []; for (let j = 0; j <= nJ0; j++) cols.push({ phi: j === 0 ? -Math.PI / 2 : j === nJ0 ? Math.PI / 2 : interp(dE, 's', LtE * j / nJ0).phi, ord: 0, dentro: null });
    const centrosL = [], sB = [];
    if (cortada) [-1, 1].forEach((sg) => {
      const pb = sg * meioArco, sb = interp(dE, 'phi', pb).s; sB.push(sb);
      cols = cols.filter((cc) => Math.abs(interp(dE, 'phi', cc.phi).s - sb) > 0.002);
      cols.push({ phi: pb, ord: -1, dentro: sg > 0 }, { phi: pb, ord: 1, dentro: sg < 0 });   /* as duas colunas do fim do arco: borda vertical */
      if (temNerv && !reto291) { const sc = sb - sg * WL * 1.1;   /* [291ª] no modo de lados retos, a projeção grossa vai na borda (borda291) */ if (sc > 0 && sc < LtE) { centrosL.push(sc); for (let m = -ML; m <= ML; m++) cols.push({ phi: interp(dE, 's', sc + WL / 2 * m / ML).phi, ord: 0, dentro: null }); } }
    });
    cols.sort((a, b) => (a.phi - b.phi) || (a.ord - b.ord));
    cols = cols.filter((cc, i) => i === 0 || cc.ord !== 0 || Math.abs(cc.phi - cols[i - 1].phi) > 1e-7);
    cols.forEach((cc) => { if (cc.dentro == null) cc.dentro = !cortada || Math.abs(cc.phi) <= meioArco + 1e-9; cc.sE = interp(dE, 'phi', cc.phi).s; });
    const nC = cols.length - 1;
    /* nervuras em "U": u = 1 (emenda cilindro horizontal ↔ junção), 1,5 (quina do "L") e 2 (emenda junção ↔ saia) */
    const nervU = temNerv ? [k < 0.98 ? 1 : null, 1.5, temSaia ? 2 : null].filter((v) => v != null) : [];
    const nbJ = lp ? 1 : Math.max(1, Math.round(nE / 2) - 1);
    /** perfil (z, y) de uma coluna e as linhas da grade nele: { pts:[V3], dep:[profundidade U], iJ0, iJ1 } */
    const colunaPerfil = (Rr, prof, Dd, pl, dentro) => {
      const ya = arcoDe(prof), x = pl.x, Zp = pl.z, Y = Math.max(sa, ya(x)), zA = z0 + (1 - k) * Zp, rz = k * Zp, ry = Y - sa;
      const dn = [{ z: z0, y: Y, v: 0 }, { z: zA, y: Y, v: zA - z0 }], NJ = 32; let v15 = 0;
      for (let e = 1; e <= NJ; e++) { const f = e / NJ * Math.PI / 2, q = { z: zA + rz * Math.sin(f), y: sa + ry * Math.cos(f) }, a = dn[dn.length - 1]; q.v = a.v + Math.hypot(q.z - a.z, q.y - a.y); dn.push(q); if (e === NJ / 2) v15 = q.v; }
      const v1 = zA - z0, v2 = dn[dn.length - 1].v;
      if (temSaia && dentro) dn.push({ z: z0 + Zp, y: 0, v: v2 + sa });
      const v3 = dn[dn.length - 1].v;
      const em = (v) => { v = cl(v, 0, v3); for (let i = 1; i < dn.length; i++) if (v <= dn[i].v + 1e-12) { const a = dn[i - 1], b = dn[i], f = (v - a.v) / Math.max(1e-12, b.v - a.v); return V3(x, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); } const u = dn[dn.length - 1]; return V3(x, u.y, u.z); };
      const anc = { 1: v1, 1.5: v15, 2: v2 }, h0 = WU / 2;
      const hDe = (u) => u === 1 ? Math.min(h0, v1 * 0.9, (v15 - v1) / 2.2) : u === 1.5 ? Math.min(h0, (v15 - v1) / 2.2, (v2 - v15) / 2.2) : Math.min(h0, (v2 - v15) / 2.2, sa * 0.9);
      const V = [], dep = []; let iJ0 = 0, iJ1 = 0;
      const pushV = (v, d) => { V.push(cl(v, 0, v3)); dep.push(d || 0); };
      const bloco = (u) => { const ok = nervU.includes(u), h = ok ? Math.max(0, hDe(u)) : 0, dd = ok ? DU * h / h0 : 0, c0 = anc[u]; if (!ok) { pushV(c0, 0); return V.length - 1; } let ic = 0; for (let m = -MU; m <= MU; m++) { pushV(c0 + h * m / MU, dd * profU(m / MU)); if (m === 0) ic = V.length - 1; } return ic; };
      const hA = (u) => (nervU.includes(u) ? Math.max(0, hDe(u)) : 0);
      const entre = (a, b, n) => { for (let q = 1; q <= n; q++) pushV(a + (b - a) * q / (n + 1), 0); };
      pushV(0, 0);
      iJ0 = bloco(1);
      entre(v1 + hA(1), v15 - hA(1.5), nbJ);
      bloco(1.5);
      entre(v15 + hA(1.5), v2 - hA(2), nbJ);
      iJ1 = bloco(2);
      if (temSaia) { pushV(v2 + hA(2) + (v3 - v2 - hA(2)) * 0.5, 0); pushV(v3, 0); }
      return { pts: V.map(em), dep, iJ0, iJ1 };
    };
    const montar = (Rr, prof, Dd, dn) => { const L = []; let info = null; cols.forEach((cc, j) => { const pl = interp(dn, 'phi', cc.phi), cp2 = colunaPerfil(Rr, prof, Dd, j === 0 ? { x: reto291 ? dn[0].x : -Rr, z: 0 } : j === nC ? { x: reto291 ? dn[dn.length - 1].x : Rr, z: 0 } : pl, cc.dentro); if (!info) info = cp2; cp2.pts.forEach((p, i) => { (L[i] = L[i] || [])[j] = p; }); (L.dep = L.dep || []).push(cp2.dep); }); L.iJ0 = info.iJ0; L.iJ1 = info.iJ1; L.dentro = cols.map((cc) => cc.dentro); return L; };
    const Le = montar(R, ext, D, dE), Li = montar(RrI, ins, DdI, dI), ult = Le.length - 1, iJ1 = Le.iJ1;
    /* [289ª] estampa das nervuras: as duas cascas andam juntas na normal (de fora → dentro = Li − Le) */
    if (temNerv) {
      const taper2 = (cc) => { if (!cortada) return 1; if (!cc.dentro) return 0; const d = Math.min(...sB.map((sb) => Math.abs(cc.sE - sb))); const q = cl(d / (0.5 * WL), 0, 1); return q * q * (3 - 2 * q); };
      for (let j = 0; j <= nC; j++) {
        const cc = cols[j], dl = centrosL.reduce((m, sc) => Math.max(m, DL * profL((cc.sE - sc) / (WL / 2))), 0), tp = taper2(cc);
        const dU = Le.dep[j];
        for (let i = 0; i <= ult; i++) {
          const ehU2 = i >= iJ1 - MU && i <= iJ1 + MU && nervU.includes(2);
          const d = Math.max(dU[i] * (ehU2 ? tp : 1), cc.dentro ? dl : 0); if (d <= 1e-6) continue;
          const n = Li[i][j].clone().sub(Le[i][j]); const ln = n.length(); if (ln < 1e-6) continue; n.multiplyScalar(sent * d / ln);
          Le[i][j].add(n); Li[i][j].add(n);
        }
      }
    }
    const fora = (p) => V3(p.x, p.y - sa * 0.5, p.z - z0 + 1e-4);
    const Ge = CF.grade(T, Le, fora), Gi = CF.grade(T, Li, fora);
    P.add(uvGrade289(CF.malhaGrade(T, Ge), Ge), mat, 0, 0, 0, { tinta: true });
    P.add(uvGrade289(CF.malhaGrade(T, Gi, true), Gi), mat, 0, 0, 0, { tinta: true });
    /* tampas: borda do lado aberto (plano z0), borda do pé (chão) e as faces das pontas da saia (as quinas do "L", plano z0) */
    P.add(CF.malhaGrade(T, CF.grade(T, [Le[0], Li[0]], () => V3(0, 0, -1))), mat, 0, 0, 0, { tinta: true });
    P.add(CF.malhaGrade(T, CF.grade(T, [Le[ult], Li[ult]], () => V3(0, -1, 0))), mat, 0, 0, 0, { tinta: true });
    /* [272ª] com o arco menor que 180° as "pernas" (pontas da saia: tampa da ponta, aba de contorno que desce e sapata) vão para onde a saia termina */
    const jIni = cortada ? Math.max(0, Le.dentro.indexOf(true)) : 0, jFim = cortada ? Math.max(jIni, Le.dentro.lastIndexOf(true)) : nC;
    if (temSaia && !cortada) [0, nC].forEach((j) => P.add(CF.malhaGrade(T, CF.grade(T, [[Le[0][j], Le[ult][j]], [Li[0][j], Li[ult][j]]], () => V3(0, 0, -1))), mat, 0, 0, 0, { tinta: true }));
    if (cortada) [jIni, jFim].forEach((j, kk) => {   /* tampa vertical na ponta da saia (da altura da saia ao chão) — reta, de cima a baixo */
      const oT = Le[iJ1][j], iT = Li[iJ1][j], oB = V3(oT.x, 0, oT.z), iB = V3(iT.x, 0, iT.z);
      const nrm = (kk ? 1 : -1), dir = V3(nrm * (oT.z - z0), 0, -nrm * oT.x).normalize();
      P.add(CF.malhaGrade(T, CF.grade(T, [[oT, oB], [iT, iB]], () => dir.clone())), mat, 0, 0, 0, { tinta: true });
      /* aba de contorno que desce na ponta (perna) */
      const foraP = V3(oT.x, 0, oT.z - z0).normalize(), lat = V3(-foraP.z, 0, foraP.x).multiplyScalar(kk ? -1 : 1);
      P.caixa(0.04, sa, 0.006, oT.x + lat.x * 0.02 + foraP.x * 0.003, sa / 2, oT.z + lat.z * 0.02 + foraP.z * 0.003, mat, { ry: Math.atan2(foraP.x, foraP.z), tinta: true });
    });
    /* aba de contorno no lado aberto: desce pela ponta da saia (perna vertical do "L"), passa por cima do arco e desce pela outra ponta */
    const ABA = 0.04, LF = 0.05, nZ = V3(0, 0, 1), pZ = V3(0, 0, z0), est = [];
    const corteF = CF.juntar(CF.cortePlano(Ge, nZ, z0 + LF)).reduce((a, cm) => (cm.pts.length > a.length ? cm.pts : a), []);
    const naFrente = (B) => {
      const th = Math.atan2(B.y - sa, B.x), dx = Math.cos(th), dy = Math.sin(th); let melhor = null;
      for (let q = 0; q < corteF.length - 1; q++) {
        const a = corteF[q], b = corteF[q + 1], ex = b.x - a.x, ey = b.y - a.y, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
        const wx = a.x, wy = a.y - sa, tt = (wx * ey - wy * ex) / den, mu = (wx * dy - wy * dx) / den;
        if (mu < -1e-6 || mu > 1 + 1e-6 || tt <= 0) continue;
        if (!melhor || tt > melhor.t) melhor = { t: tt, p: a.clone().lerp(b, Math.max(0, Math.min(1, mu))) };
      }
      return melhor ? melhor.p : B.clone().add(V3(0, 0, LF));
    };
    const nSaia = temSaia && !cortada ? Math.max(2, Math.ceil(sa / 0.15)) : 0;   /* [272ª] com a saia cortada, a aba não desce nas quinas (ver acima) */
    const estSaia = (sx, desce) => { for (let q = 0; q <= nSaia; q++) { const y = desce ? sa * (1 - q / nSaia) : sa * q / nSaia; if ((desce && q === 0) || (!desce && q === nSaia)) continue; const B = V3(sx * R, y, z0), ring = []; for (let j = 0; j <= nC; j++) { const top = Le[iJ1][sx < 0 ? j : nC - j]; ring.push(V3(top.x, y, top.z)); } est.push({ B, F: CF.pontoADistancia(ring, nZ, pZ, LF), u: V3(sx, 0, 0) }); } };
    if (nSaia) estSaia(-1, false);
    for (let j = 0; j <= nC; j++) {
      const B = Le[0][j], a = Le[0][Math.max(0, j - 1)], b = Le[0][Math.min(nC, j + 1)], u = V3(-(b.y - a.y), b.x - a.x, 0);
      if (u.lengthSq() < 1e-12) u.set(j < nC / 2 ? -1 : 1, 0, 0); u.normalize(); if (u.x * B.x + u.y * (B.y - sa) < 0) u.negate();
      if (j === 0) u.set(-1, 0, 0); if (j === nC) u.set(1, 0, 0);
      if (j > 0 && B.distanceTo(Le[0][j - 1]) < 1e-6) continue;   /* colunas repetidas (fim do arco da saia) */
      est.push({ B: B.clone(), F: naFrente(B), u });
    }
    if (nSaia) estSaia(1, true);
    const ab = CF.aba(T, est, ABA); if (ab) P.add(ab, mat, 0, 0, 0, { tinta: true });
    /* [270ª] arco da saia > 180°: a saia continua ATRÁS do lado aberto (envolvendo as laterais, como um capacete), seguindo a elipse da planta */
    if (temSaia && arcoS > Math.PI + 1e-3) {
      const Ri = RrI, Di = DdI, passo = Math.PI / (lp ? 6 : 48);
      [-1, 1].forEach((sx) => {
        const angs = []; for (let a = Math.PI / 2; a < arcoS / 2 - 1e-6; a += passo) angs.push(a); angs.push(arcoS / 2);
        const pO = (a, y) => V3(sx * R * Math.sin(a), y, z0 + D * Math.cos(a)), pI = (a, y) => V3(sx * Ri * Math.sin(a), y, z0 + Di * Math.cos(a));
        const fS = (p) => V3(p.x, 0, p.z - z0), cima = () => V3(0, 1, 0), baixo = () => V3(0, -1, 0);
        const g1 = CF.grade(T, [angs.map((a) => pO(a, sa)), angs.map((a) => pO(a, 0))], fS), g2 = CF.grade(T, [angs.map((a) => pI(a, sa)), angs.map((a) => pI(a, 0))], fS);
        P.add(uvGrade289(CF.malhaGrade(T, g1), g1), mat, 0, 0, 0, { tinta: true });
        P.add(uvGrade289(CF.malhaGrade(T, g2, true), g2), mat, 0, 0, 0, { tinta: true });
        P.add(CF.malhaGrade(T, CF.grade(T, [angs.map((a) => pI(a, sa)), angs.map((a) => pO(a, sa))], cima)), mat, 0, 0, 0, { tinta: true });
        P.add(CF.malhaGrade(T, CF.grade(T, [angs.map((a) => pO(a, 0)), angs.map((a) => pI(a, 0))], baixo)), mat, 0, 0, 0, { tinta: true });
        const aF = angs[angs.length - 1], dF = pO(aF, 0).sub(pO(aF - 0.01, 0)).normalize();
        P.add(CF.malhaGrade(T, CF.grade(T, [[pO(aF, sa), pO(aF, 0)], [pI(aF, sa), pI(aF, 0)]], () => dF.clone())), mat, 0, 0, 0, { tinta: true });   /* tampa da ponta */
      });
    }
    if (s.pes !== false) {
      if (cortada) [jIni, jFim].forEach((j) => { const o = Le[iJ1][j], foraP = V3(o.x, 0, o.z - z0).normalize(); P.caixa(t + 0.08, 0.013, 0.12, o.x - foraP.x * t / 2, 0.0055, o.z - foraP.z * t / 2, mat, { ry: Math.atan2(foraP.x, foraP.z) + Math.PI / 2, tinta: true }); });   /* [272ª] sapatas nas pontas da saia */
      else [-1, 1].forEach((sx) => P.caixa(t + 0.08, 0.013, 0.12, sx * (R - t / 2), 0.0055, z0 + 0.06, mat, { tinta: true }));
    }
    if (reto291) {
      /* [291ª] frente da parede lateral plana (plano z0): tampa entre a casca de fora e a de dentro nas colunas das pontas */
      [0, nC].forEach((j) => { const A = Le.map((row) => row[j]), B = Li.map((row) => row[j]); P.add(CF.malhaGrade(T, CF.grade(T, [A, B], () => V3(0, 0, -1))), mat, 0, 0, 0, { tinta: true }); });
      /* [291ª] BORDA ENGROSSADA no contorno da abertura: linha de cima (reta, y = saia, da frente ao fim do arco) + vertical da saia (do fim
         do arco ao chão). Seção retangular de cantos arredondados de conformação: WL ao longo da chapa × (espessura + DL) — para dentro
         (padrão) ou para fora, conforme o sentido das nervuras */
      const RBe = Math.max(0.004, Math.min(WL, t + DL) * 0.3);
      const barra = (p0, p1, u, v, wU, hV) => {
        const dir = V3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), L = dir.length(); if (L < 1e-4) return; dir.normalize();
        const r = Math.min(RBe, Math.abs(wU) / 2.2, Math.abs(hV) / 2.2), sh = new T.Shape(), x0 = Math.min(0, wU), x1 = Math.max(0, wU), y0 = Math.min(0, hV), y1 = Math.max(0, hV);
        sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1); sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
        const g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: lp ? 1 : 4 });
        g.applyMatrix4(new T.Matrix4().makeBasis(u, v, dir).setPosition(p0[0], p0[1], p0[2])); g.computeVertexNormals(); P.add(g, mat, 0, 0, 0, { tinta: true });
      };
      [-1, 1].forEach((sg) => {
        const jb = sg < 0 ? Le.dentro.indexOf(true) : Le.dentro.lastIndexOf(true); if (jb < 0) return;
        const Pb = Le[iJ1][jb], xb = Pb.x, zb = Pb.z, dentro = sent > 0, eNorm = V3(-sg, 0, 0);   /* normal para dentro da parede lateral (x = xb) */
        const esp = t + DL, deslN = dentro ? 0 : -(DL), off = (v, k) => v.clone().multiplyScalar(k);
        /* linha de cima: seção no plano (x, y) — u = para dentro (−sg·x) com espessura, v = para cima (ao longo da chapa) com WL */
        if (boca292) {
          /* [292ª] ESQUADRO EM L no plano x = x da borda (as duas barras com a MESMA seção: espessura para dentro em x e WL no plano da
             lateral): a horizontal (y da saia → saia + WL) vai da boca (z0, pé do arco da boca) até o fim do arco da saia + WL; a vertical
             (z = fim do arco da saia → + WL) desce do topo da horizontal até o chão. Esquerda e direita ficam paralelas (planos x = ± x). */
          const h0 = V3(xb, sa, z0 + 0.001).add(off(eNorm, deslN)), h1 = V3(xb, sa, zb + WL).add(off(eNorm, deslN));
          barra([h0.x, h0.y, h0.z], [h1.x, h1.y, h1.z], eNorm, V3(0, 1, 0), esp, WL);
          if (temSaia) { const v0 = V3(xb, 0.001, zb).add(off(eNorm, deslN)); barra([v0.x, v0.y, v0.z], [v0.x, sa + WL, v0.z], eNorm, V3(0, 0, 1), esp, WL); }
          return;
        }
        const base0 = V3(xb, sa, z0 + 0.001).add(off(eNorm, deslN)), base1 = V3(xb, sa, zb).add(off(eNorm, deslN));
        barra([base0.x, base0.y, base0.z], [base1.x, base1.y, base1.z], eNorm, V3(0, 1, 0), esp, WL);
        /* vertical da saia: seção no plano horizontal — u = para dentro da saia (radial), v = ao longo da saia, para trás (tangente) */
        if (temSaia) {
          const pp = Le[iJ1][Math.max(0, Math.min(nC, jb - sg))], tg = V3(pp.x - xb, 0, pp.z - zb); if (tg.lengthSq() < 1e-10) tg.set(0, 0, 1); tg.normalize();
          const rad = V3(-xb, 0, -(zb - z0)).normalize(), u = rad, v = tg, b0 = V3(xb, 0.001, zb).add(off(rad, dentro ? 0 : -DL));
          barra([b0.x, b0.y, b0.z], [b0.x, sa + WL * 0.5, b0.z], u, v, esp, WL);
        }
      });
    }
    c.g.userData.cf289 = { nervU: nervU.length, nervL: centrosL.length, colunas: nC + 1, linhas: ult + 1, reto291, boca292, xb292: xbE292 };
  }
  function cupulaExtremidade(P, c) {
    if (window.CascoFacetado && (cfCfg(c.obj).forma || 'cilindros') !== 'revolucao') return cupulaCilindros(P, c);   /* [264ª] padrão: dois cilindros + junção ('L') */
    const { K, T, W, H, D, obj, cor } = c, s = cfCfg(obj), mat = matCupula(K, cor, s), sa = saiaDe(s, H), CF = window.CascoFacetado, lp = lowPolyAtivo();
    const { ins, ext, t } = arcoCF(T, W, H, s, true, sa, lp ? 8 : 64);
    /* meio perfil (raio, y): externo do ápice ao pé, depois interno do pé ao ápice — girado 180° em volta do eixo vertical */
    const perfil = ext.map((p) => new T.Vector2(Math.max(0, p.x), p.y)).concat(ins.slice().reverse().map((p) => new T.Vector2(Math.max(0, p.x), p.y)));
    const R = W / 2, z0 = -D / 2;   /* lado aberto em z0 (−D/2); a bolha vai até z0 + R */
    const kz = Math.max(0.05, D / R), PH0 = -Math.PI / 2, ARCO_C = Math.PI;
    const arcoS = Math.max(60, Math.min(300, +s.arco || 180)) * Math.PI / 180, ph0s = -arcoS / 2;
    const Ro = ext[ext.length - 1].x, Ri = ins[ins.length - 1].x, M = ext.length - 1;
    if (!CF) { const pf = perfil.concat([perfil[0].clone()]); P.add(new T.LatheGeometry(pf, 48, PH0, ARCO_C), mat, 0, 0, z0, { tinta: true, sz: kz }); return; }
    /* giros: múltiplos do passo (os da saia caem nos mesmos ângulos da cúpula) + as pontas */
    const passo = Math.PI / (lp ? 6 : 48);
    const angulos = (a0, a1) => { const out = [a0]; for (let k = Math.ceil(a0 / passo - 1e-6); k * passo < a1 - 1e-6; k++) if (k * passo > a0 + 1e-6) out.push(k * passo); out.push(a1); return out; };
    const angC = angulos(PH0, PH0 + ARCO_C), angS = angulos(ph0s, -ph0s);
    /* [253ª] ângulo fora do passo (pontas da saia com arco qualquer): o ponto fica na CORDA entre os dois giros vizinhos — o anel da saia e o
       da cúpula são sempre o mesmo polígono (sem degrau entre a ponta da saia e a faceta da cúpula, também no Low poly) */
    const dirDe = (phi) => {
      const k0 = Math.floor(phi / passo + 1e-9), a0 = k0 * passo;
      if (Math.abs(phi - a0) < 1e-7 || Math.abs(phi - a0 - passo) < 1e-7) return [Math.sin(phi), Math.cos(phi)];
      const f = (phi - a0) / passo, a1 = a0 + passo;
      return [Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * f, Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * f];
    };
    const pos = (r, y, phi) => { const d = dirDe(phi); return new T.Vector3(d[0] * r, y, z0 + d[1] * r * kz); };
    /** tampa plana de uma ponta cortada: o perfil (r, y) colocado no giro phi com o mesmo pos() dos anéis */
    const tampa = (pts2, phi) => { const g = new T.ShapeGeometry(new T.Shape(pts2), 4), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const q = pos(ps.getX(i), ps.getY(i), phi); ps.setXYZ(i, q.x, q.y, q.z); } ps.needsUpdate = true; g.computeVertexNormals(); return g; };
    const linhas = (prof, angs) => prof.map((p) => angs.map((phi) => pos(Math.max(0, p.x), p.y, phi)));
    const foraC = (p) => new T.Vector3(p.x, p.y - sa, (p.z - z0) / kz), foraS = (p) => new T.Vector3(p.x, 0, p.z - z0), baixo = () => new T.Vector3(0, -1, 0), cima = () => new T.Vector3(0, 1, 0);
    const Gext = CF.grade(T, linhas(ext, angC), foraC), Gins = CF.grade(T, linhas(ins, angC), foraC);
    P.add(CF.malhaGrade(T, Gext), mat, 0, 0, 0, { tinta: true });
    P.add(CF.malhaGrade(T, Gins, true), mat, 0, 0, 0, { tinta: true });
    /* [253ª] borda do pé da cúpula e topo da saia: no trecho em que as duas se encontram não há tampa nenhuma (a chapa passa direto de uma para
       a outra — antes as duas tampas ficavam coplanares, de costas uma para a outra, no mesmo anel); só fica a tampa do trecho que sobra */
    const fora = (b0, b1, c0, c1) => (sa > 0.001 ? [[b0, Math.min(b1, c0)], [Math.max(b0, c1), b1]] : [[b0, b1]]).filter(([a, b]) => b - a > 1e-6).map(([a, b]) => angulos(a, b));
    fora(PH0, PH0 + ARCO_C, ph0s, -ph0s).forEach((angs) => P.add(CF.malhaGrade(T, CF.grade(T, [angs.map((phi) => pos(Ro, sa, phi)), angs.map((phi) => pos(Ri, sa, phi))], baixo)), mat, 0, 0, 0, { tinta: true }));   /* borda do pé */
    /* [243ª] tampa nas duas pontas cortadas da casca (voltadas para o horizonte) — com o mesmo perfil (reduzido no Low poly) */
    [PH0, PH0 + ARCO_C].forEach((phi) => P.add(tampa(perfil, phi), mat, 0, 0, 0, { tinta: true }));
    /* [226ª]/[236ª]/[243ª] saia: casca vertical do chão até o começo da curva, abraçando `arco` graus (só a saia); tampas nas duas pontas */
    let GsExt = null;
    if (sa > 0.001) {
      const anelS = (r, y) => angS.map((phi) => pos(r, y, phi));
      GsExt = CF.grade(T, [anelS(Ro, sa), anelS(Ro, 0)], foraS);
      P.add(CF.malhaGrade(T, GsExt), mat, 0, 0, 0, { tinta: true });
      P.add(CF.malhaGrade(T, CF.grade(T, [anelS(Ri, sa), anelS(Ri, 0)], foraS), true), mat, 0, 0, 0, { tinta: true });
      P.add(CF.malhaGrade(T, CF.grade(T, [anelS(Ro, 0), anelS(Ri, 0)], baixo)), mat, 0, 0, 0, { tinta: true });
      fora(ph0s, -ph0s, PH0, PH0 + ARCO_C).forEach((angs) => P.add(CF.malhaGrade(T, CF.grade(T, [angs.map((phi) => pos(Ri, sa, phi)), angs.map((phi) => pos(Ro, sa, phi))], cima)), mat, 0, 0, 0, { tinta: true }));   /* topo da saia além da cúpula */
      const anel = [new T.Vector2(Ri, 0), new T.Vector2(Ro, 0), new T.Vector2(Ro, sa), new T.Vector2(Ri, sa)];
      [ph0s, ph0s + arcoS].forEach((phi) => P.add(tampa(anel, phi), mat, 0, 0, 0, { tinta: true }));
    }
    /* aba de contorno ("arco principal") no lado aberto: 4 cm para fora, 5 cm de largura, assentada nas facetas da borda (mesmos vértices) */
    const ABA = 0.04, LF = 0.05, nZ = new T.Vector3(0, 0, 1), pZ = new T.Vector3(0, 0, z0), estC = [];
    /* [253ª] a borda de dentro da aba (F) fica no corte do casco pelo plano z = z0 + LF, no MESMO ângulo (visto de frente, em volta do centro do
       arco) da estação da borda — antes era procurada só no anel horizontal da estação, que perto do topo não chega a 5 cm da borda (as estações
       de cima caíam todas no mesmo ponto e a frente da aba ficava dobrada sobre si mesma) */
    const corteF = CF.juntar(CF.cortePlano(Gext, nZ, z0 + LF)).reduce((a, cm) => (cm.pts.length > a.length ? cm.pts : a), []);
    const naFrente = (B) => {
      const th = Math.atan2(B.y - sa, B.x), dx = Math.cos(th), dy = Math.sin(th); let melhor = null;
      for (let k = 0; k < corteF.length - 1; k++) {
        const a = corteF[k], b = corteF[k + 1], ex = b.x - a.x, ey = b.y - a.y, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
        const wx = a.x, wy = a.y - sa, t = (wx * ey - wy * ex) / den, mu = (wx * dy - wy * dx) / den;
        if (mu < -1e-6 || mu > 1 + 1e-6 || t <= 0) continue;
        if (!melhor || t > melhor.t) melhor = { t, p: a.clone().lerp(b, Math.max(0, Math.min(1, mu))) };
      }
      return melhor && melhor.p;
    };
    const estacao = (i, lado) => {
      const lin = Gext.P[i], anel = lado < 0 ? lin : lin.slice().reverse();
      const u = new T.Vector3(lado * (ext[i].x - ins[i].x), ext[i].y - ins[i].y, 0); if (u.lengthSq() < 1e-12) u.set(0, 1, 0); u.normalize();
      const B = anel[0].clone();
      estC.push({ B, F: naFrente(B) || CF.pontoADistancia(anel, nZ, pZ, LF), u });
    };
    for (let i = M; i >= 0; i--) estacao(i, -1);
    for (let i = 1; i <= M; i++) estacao(i, 1);
    P.add(CF.aba(T, estC, ABA), mat, 0, 0, 0, { tinta: true });
    /* [244ª] continuação da aba pela saia, nas DUAS pontas dela (giradas para fora no ângulo de cada ponta), assentada nas facetas da saia */
    if (GsExt) [[ph0s, 1], [-ph0s, -1]].forEach(([phi, sg]) => {
      const de = new T.Vector3(Math.sin(phi), 0, Math.cos(phi) * kz).normalize(), ne = new T.Vector3().crossVectors(de, new T.Vector3(0, 1, 0)).normalize();
      const est = [0, 1].map((r) => { const lin = GsExt.P[r], anel = sg > 0 ? lin : lin.slice().reverse(); return { B: anel[0].clone(), F: CF.pontoADistancia(anel, ne, anel[0], LF), u: de.clone() }; });
      P.add(CF.aba(T, est, ABA), mat, 0, 0, 0, { tinta: true });
    });
    /* nervuras por fora (emendas das chapas): cortes da grade por planos, assentados nas facetas. Estilos:
       'polo' (meridianos que se encontram no topo e descem pela saia), 'paralelos' (anéis horizontais — também na saia), 'lateral' (planos de z
       constante, continuam na saia), 'lateral-meridianos' (polo no pé da frente) e [253ª] 'pontas' (planos que passam pelas pontas do arco no
       chão — os pés do lado aberto quando não há saia — e continuam pela saia até elas). Perto de um polo a nervura afina até sumir. */
    const n = Math.max(0, Math.round(s.nervuras)), est = s.nervEstilo || 'polo', WN = lp ? 0.024 : 0.022, HN = lp ? 0.012 : 0.011;
    const grades = [Gext].concat(GsExt ? [GsExt] : []), caminhos = [], polos = [];
    const angDe = (p) => Math.atan2(p.x, (p.z - z0) / kz);
    const cortaC = (nv, cc) => CF.cortePlano(Gext, nv, cc).flatMap((cm) => CF.recortar(cm, (p) => p.z - (z0 + 0.004)));   /* não chega no plano da aba */
    const cortaS = (nv, cc, extra) => (GsExt ? CF.cortePlano(GsExt, nv, cc).flatMap((cm) => CF.recortar(cm, (p) => { const a = angDe(p), d = Math.min(a - ph0s, -ph0s - a) * Ro - 0.004; return extra ? Math.min(d, extra(p)) : d; })) : []);
    const plano = (nv, cc, naSaia, extra) => { caminhos.push(...CF.juntar(cortaC(nv, cc).concat(naSaia ? cortaS(nv, cc, extra) : []))); };
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    if (est === 'paralelos') {
      /* comprimento do perfil de fora (ápice → pé) para espaçar os anéis por igual ao longo da chapa */
      const acum = [0]; for (let i = 1; i < ext.length; i++) acum.push(acum[i - 1] + Math.hypot(ext[i].x - ext[i - 1].x, ext[i].y - ext[i - 1].y));
      const Lc = acum[acum.length - 1], pN = Lc / Math.max(1, n);
      for (let k = 1; k < n; k++) {
        const alvo = pN * k; let i = 1; while (i < acum.length - 1 && acum[i] < alvo) i++;
        const f = (alvo - acum[i - 1]) / Math.max(1e-6, acum[i] - acum[i - 1]), r = ext[i - 1].x + (ext[i].x - ext[i - 1].x) * f, y = ext[i - 1].y + (ext[i].y - ext[i - 1].y) * f;
        if (r > WN * 1.5) plano(V3(0, 1, 0), y, false);
      }
      if (GsExt && n > 0) {   /* emenda na passagem da cúpula para a saia + anéis na saia com o mesmo passo */
        caminhos.push(...cortaS(V3(0, 1, 0), sa - 1e-6));
        for (let y = sa - pN; y > pN * 0.35; y -= pN) caminhos.push(...cortaS(V3(0, 1, 0), y));
      }
    } else if (est === 'lateral') {
      for (let k = 1; k < n; k++) plano(V3(0, 0, 1), z0 + Ro * k / n * kz, true);
    } else if (est === 'lateral-meridianos') {
      /* planos que contêm o eixo horizontal (x = 0, y = pé da cúpula): cada arco sai da borda aberta e desce até o polo da frente */
      for (let k = 1; k < n; k++) { const th = Math.PI * k / n; plano(V3(Math.sin(th), -Math.cos(th), 0), -sa * Math.cos(th), false); }
      polos.push({ p: V3(0, sa, z0 + Ro * kz), r: 1.3 * WN * n / Math.PI });
    } else if (est === 'pontas') {
      /* planos pela reta do chão no lado aberto (y = 0, z = z0): sem saia, ela passa pelas duas pontas do arco e as nervuras saem delas em leque.
         Cada plano passa também por um ponto do meridiano da frente da cúpula, espaçados por igual ao longo dele.
         [253ª] Com saia: "continuando como nervuras de abóbada de berço na parte da saia" — onde cada nervura da cúpula chega ao pé dela, desce
         reta (vertical) pela saia até o chão, como as nervuras da abóbada descem pelos pés retos. */
      const fr = ext.map((p) => [p.y, z0 + Math.max(0.0005, p.x) * kz]);
      const ac = [0]; for (let i = 1; i < fr.length; i++) ac.push(ac[i - 1] + Math.hypot(fr[i][0] - fr[i - 1][0], fr[i][1] - fr[i - 1][1]));
      const Lt = ac[ac.length - 1];
      for (let k = 1; k < n; k++) {
        const alvo = Lt * k / n; let i = 1; while (i < ac.length - 1 && ac[i] < alvo) i++;
        const f = (alvo - ac[i - 1]) / Math.max(1e-6, ac[i] - ac[i - 1]), yq = fr[i - 1][0] + (fr[i][0] - fr[i - 1][0]) * f, zq = fr[i - 1][1] + (fr[i][1] - fr[i - 1][1]) * f;
        const nv = V3(0, -(zq - z0), yq), cc = yq * z0;
        const naCupula = cortaC(nv, cc);
        if (!GsExt) { caminhos.push(...CF.juntar(naCupula)); continue; }
        /* pés das nervuras no anel de baixo da cúpula → meridiano da saia naquele giro (só do lado do ponto) */
        const naSaia = [];
        naCupula.forEach((cm) => [cm.pts[0], cm.pts[cm.pts.length - 1]].forEach((pe) => {
          if (Math.abs(pe.y - sa) > 0.003) return;
          const phi = angDe(pe), sn = Math.sin(phi), cs = Math.cos(phi);
          naSaia.push(...cortaS(V3(-cs * kz, 0, sn), sn * z0, (p) => p.x * sn + (p.z - z0) / kz * cs));
        }));
        caminhos.push(...CF.juntar(naCupula.concat(naSaia), 0.004));
      }
      if (!GsExt) [-1, 1].forEach((sx) => polos.push({ p: V3(sx * Ro, 0, z0), r: 1.3 * WN * 2 * n / Math.PI }));
    } else {
      for (let k = 1; k < n; k++) {
        const phi = PH0 + ARCO_C * k / n, sn = Math.sin(phi), cs = Math.cos(phi);
        /* plano do meridiano (contém o eixo vertical); na saia, só do lado do meridiano (o plano também corta o lado oposto) */
        plano(V3(-cs * kz, 0, sn), sn * z0, true, (p) => p.x * sn + (p.z - z0) / kz * cs);
      }
      polos.push({ p: V3(0, ext[0].y, z0), r: 1.3 * WN * n / Math.PI });
    }
    caminhos.forEach((cm) => { const g = CF.nervura(T, cm, { larg: WN, alt: HN, forma: lp ? 'reta' : 'meia', colunas: lp ? 5 : 7, polos, grades }); if (g) P.add(g, mat, 0, 0, 0, { tinta: true }); });
    /* pés (sapatas) — [243ª] opcionais (desligados por padrão desde a [253ª]), 1 mm abaixo do pé da casca (sem faces coplanares) */
    if (s.pes !== false) [-1, 1].forEach((sx) => P.caixa(t + 0.08, 0.013, 0.12, sx * (R - t / 2), 0.0055, z0 + 0.06, mat, { tinta: true }));
  }
  const W_CF = 2.61 + 2 * 0.012, H_CF = 0.85 + 0.012;
  registrar('cupula-fechamento', {
    rotulo: 'Cúpula de fechamento (metálica, passarela)', padrao: 'extremidade', semEmpilhar: true,
    modelos: {
      extremidade: { rotulo: 'Cúpula de fechamento — extremidade (meia cúpula que fecha a ponta da passarela)', info: 'Mesmo arco da abóbada de berço girado 180°; lado aberto atrás (−z) para encostar no último trecho', w: W_CF, d: W_CF / 2, h: H_CF, y0: 2.6, build: (P, c) => cupulaExtremidade(pecasUV289(P), c) },
      meio: { rotulo: 'Cúpula de fechamento — trecho do meio (arco de chapa com flanges, 124 cm)', info: 'Emenda-se um atrás do outro ao longo da passarela', w: W_CF, d: 1.24, h: H_CF, y0: 2.6, build: (P, c) => cupulaMeio(pecasUV289(P), c) },
      meio_curto: { rotulo: 'Cúpula de fechamento — trecho do meio curto (62 cm)', w: W_CF, d: 0.62, h: H_CF, y0: 2.6, build: (P, c) => cupulaMeio(pecasUV289(P), c) },
    },
    painelExtra: (obj) => {
      const s = cfCfg(obj), t = s.espessura, W = num(obj.largura, W_CF), H = num(obj.altura, H_CF);
      return '<div class="map-panel-section"><div class="map-panel-section-title">◠ Cúpula de fechamento</div>'
        + (() => { const CT = window.ODCoberturaTranslucida, mt = s.material || 'metal', tr = mt !== 'metal', cores = (CT && CT.CORES) || {}, pers = corPersCF289(obj), q = tempoDe289(s);
          /* [289ª] "Fibra de vidro envelhecida (laranja)" (a chapa das fotos), "Personalizado" na Cor da chapa (= a cor do Preenchimento) e a
             "Ação do tempo" em todos os materiais */
          const ops = (mt === 'fibra-velha' ? [['', 'Laranja envelhecida']] : []).concat(Object.keys(cores).map((k) => [k, cores[k].rot]), [['personalizado', 'Personalizado' + (pers ? ' (' + String(obj.cor).slice(0, 7) + ')' : ' (a cor do Preenchimento)')]]);
          const vSel = pers ? 'personalizado' : (s.corChapa != null ? s.corChapa : (mt === 'fibra' ? 'ambar' : mt === 'fibra-velha' ? '' : 'cristal'));
          return '<label class="map-panel-field" title="Metal: chapa de aço (galvanizada quando nova, enferrujada com a ação do tempo). Fibra de vidro / policarbonato: chapa translúcida como a da Cobertura translúcida, com opacidade. Fibra de vidro envelhecida: laranja/cobre translúcida com manchas, fibras aparentes e pontinhos"><span>Material</span><select id="cf-mat">' + [['metal', 'Metal (aço — galvanizado → ferrugem)'], ['fibra', 'Fibra de vidro / poliéster (translúcida)'], ['fibra-velha', 'Fibra de vidro envelhecida (laranja, translúcida)'], ['policarbonato', 'Policarbonato (translúcido)']].map(([v, r]) => '<option value="' + v + '"' + (mt === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
            + (tr ? '<label class="map-panel-field" title="Cor da chapa translúcida. &quot;Personalizado&quot; usa a cor do campo Preenchimento — escolher uma cor do Preenchimento muda para Personalizado sozinho"><span>Cor da chapa</span><select id="cf-corchapa">' + ops.map(([k, r]) => '<option value="' + k + '"' + (k === vSel ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
              + '<label class="map-panel-field" title="0 = transparente, 1 = opaca (contínuo até 1)"><span>Opacidade (0–1)</span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="cf-op-r" min="0.08" max="1" step="0.01" value="' + (s.opacidade != null ? s.opacidade : (mt === 'fibra-velha' ? 0.72 : 0.6)) + '" style="flex:1"><input type="number" step="0.01" id="cf-op" value="' + (s.opacidade != null ? s.opacidade : (mt === 'fibra-velha' ? 0.72 : 0.6)) + '" min="0.08" max="1" style="width:70px"></div></label>' : '')
            + '<label class="map-panel-field" title="Ação do tempo: 0 = material novo; 1 = bem envelhecido. Metal: de galvanizado a enferrujado (1 = a ferrugem de sempre). Fibra: amarelamento, manchas, fibras esbranquiçadas e pontinhos. Policarbonato: amarelado, poeira e riscos. A textura se repete a cada metro (não estica em cúpulas grandes)."><span>Ação do tempo (0–1)</span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="cf-tempo-r" min="0" max="1" step="0.05" value="' + q + '" style="flex:1"><input type="number" step="0.05" id="cf-tempo" value="' + q + '" min="0" max="1" style="width:70px"></div></label>'; })()
        + campo('Espessura da chapa (mm)', 'cf-esp', +(t * 1000).toFixed(1), ' min="3" max="100"', 'Espessura da casca')
        + campo('Vão interno (cm)', 'cf-vao', +((W - 2 * t) * 100).toFixed(1), ' min="20"', 'Abertura do arco por dentro — muda a Largura (na extremidade, também a Profundidade = metade)')
        + campo('Flecha / altura interna (cm)', 'cf-flecha', +((H - t - ((obj.modelo || 'extremidade') === 'extremidade' && s.saia ? (+s.saiaAltura || 0) : 0)) * 100).toFixed(1), ' min="5"', 'Altura do arco por dentro (sem a saia) — muda a Altura do objeto')
        + '<label class="map-panel-field" title="0 = arco cheio; maior = arco mais fechado no topo (igual à abóbada de berço)' + (s.bez ? ' — agora a curva é a da janela Bézier (↺ volta a esta barra)' : '') + '"><span>Curvatura (0–0,95)' + (s.bez ? ' · Bézier' : '') + '</span><input type="range" min="0" max="0.95" step="0.01" id="cf-curv" value="' + s.curvatura + '"' + (s.bez ? ' style="opacity:.45"' : '') + '></label>'
        + '<div style="display:flex;gap:6px;margin:2px 0 6px"><button type="button" class="btn sm secondary" id="cf-bez" style="flex:1" title="Janela com os pontos de controle da curva Bézier do arco (vista de frente): arraste os pontos para um controle mais detalhado da curvatura">✏️ Curva Bézier do arco…</button>' + (s.bez ? '<button type="button" class="btn sm secondary" id="cf-bez-0" title="Volta à curva da barra Curvatura">↺</button>' : '') + '</div>'
        + ((obj.modelo || 'extremidade') === 'extremidade' ? '<label class="map-panel-field" title="Dois cilindros: visto de lado, cada corte é um L de canto arredondado — casca de cilindro horizontal (o arco da abóbada), junção curva e casca de cilindro vertical (a saia); as 2 nervuras ficam nas emendas da junção e saem das quinas do L. Revolução: a meia cúpula girada de antes."><span>Forma</span><select id="cf-forma">' + [['cilindros', 'Dois cilindros + junção (L)'], ['revolucao', 'Revolução (meia cúpula)']].map(([v, r]) => '<option value="' + v + '"' + ((s.forma || 'cilindros') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
          + '<label class="map-panel-field" title="Parte da profundidade ocupada pela junção curva entre o cilindro horizontal e o vertical (100% = sem trecho reto do cilindro horizontal)"><span>Junção (' + Math.round((s.juncao != null ? s.juncao : 0.6) * 100) + '%)</span><input type="range" min="0.1" max="1" step="0.01" id="cf-juncao" value="' + (s.juncao != null ? s.juncao : 0.6) + '"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled') + '></label>'
          + '<label class="map-panel-field" title="Curvatura do cilindro vertical (planta, vista de cima): 0 = arco de círculo; maior = arco achatado (Bézier), como a Curvatura do arco"><span>Curvatura da planta (0–0,95)</span><input type="range" min="0" max="0.95" step="0.01" id="cf-curv-planta" value="' + (+s.curvPlanta || 0) + '"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled') + (s.bezPlanta ? ' style="opacity:.45"' : '') + '></label>'
          + '<div style="display:flex;gap:6px;margin:2px 0 6px"><button type="button" class="btn sm secondary" id="cf-bezp" style="flex:1"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled') + ' title="Janela com os pontos de controle da curva Bézier da planta (vista de cima, o cilindro vertical)">✏️ Curva Bézier da planta…</button>' + (s.bezPlanta ? '<button type="button" class="btn sm secondary" id="cf-bezp-0" title="Volta à curva da barra Curvatura da planta">↺</button>' : '') + '</div>'
          + '<label class="map-panel-field" title="A nervura é uma conformação da chapa (estampada): de um lado o sulco côncavo, do outro o relevo convexo. Para dentro = prensada de fora para dentro (sulco por fora, relevo por dentro)."><span>Nervuras (conformação)</span><select id="cf-nerv-sent"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled') + '><option value="dentro"' + (s.nervSentido !== 'fora' ? ' selected' : '') + '>Para dentro (prensadas de fora)</option><option value="fora"' + (s.nervSentido === 'fora' ? ' selected' : '') + '>Para fora (prensadas de dentro)</option></select></label>'
          + campo('Largura da nervura em U (cm)', 'cf-nerv-larg', +((Number.isFinite(+s.nervLarg) && s.nervLarg != null && s.nervLarg !== '' ? +s.nervLarg : 0.04) * 100).toFixed(1), ' min="1" max="30" step="0.5"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled'), 'As 3 nervuras em U (quina e bordas do L). As nervuras em L (perto das bordas verticais da saia cortada) têm o dobro')
          + campo('Profundidade da nervura em U (mm)', 'cf-nerv-prof', +((Number.isFinite(+s.nervProf) && s.nervProf != null && s.nervProf !== '' ? +s.nervProf : 0.015) * 1000).toFixed(1), ' min="2" max="100" step="1"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled'), 'Quanto a chapa é afundada; as nervuras em L têm o dobro') : '')
        + campo('Nervuras / emendas', 'cf-nerv', s.nervuras, ' min="0" max="24" step="1"', 'Quantidade de gomos de chapa (as emendas ficam entre eles). Na forma "Dois cilindros": 0 = sem nervuras; 1 ou mais = as 3 nervuras em U (quina e bordas do L) e, com a saia cortada, as 2 nervuras em L.')
        + ((obj.modelo || 'extremidade') === 'extremidade' ? '<label class="map-panel-field" title="Prolongamento vertical da casca, do chão até o começo da curva (como os pés retos da abóbada de berço)"><input type="checkbox" id="cf-saia"' + (s.saia ? ' checked' : '') + '> Saia (prolongamento vertical)</label>'
          + campo('Altura da saia (cm)', 'cf-saia-h', +((+s.saiaAltura || 0) * 100).toFixed(1), ' min="1" max="400"' + (s.saia ? '' : ' disabled'), 'Altura do trecho vertical — a Altura do objeto acompanha') : '')
        + ((obj.modelo || 'extremidade') === 'extremidade' ? campo('Arco da saia (graus, vista de cima)', 'cf-arco', Math.round(+s.arco || 180), ' min="60" max="300" step="1"' + (s.saia ? '' : ' disabled'), 'Só a saia: 180° = meia volta, igual à cúpula; maior que 180° envolve as laterais como um capacete. A cúpula de cima fica sempre inteira.')
          + '<label class="map-panel-field" title="Com o Arco da saia abaixo de 180° fica uma abertura em cada lado. Em arco (o modo de antes): a linha de cima da abertura segue a curva da planta e as nervuras em L ficam perto das bordas. Retas: a linha de cima da abertura fica reta, na direção trás-frente, e as duas laterais ficam paralelas — a casca de cima é conformada (parede lateral plana) e a projeção mais grossa vai na própria borda (linha de cima e vertical da saia)."><span>Laterais da abertura (saia &lt; 180°)</span><select id="cf-lado291"' + ((s.forma || 'cilindros') === 'cilindros' ? '' : ' disabled') + '><option value="curvo"' + (s.ladoAbertura !== 'reto' ? ' selected' : '') + '>Em arco (como antes)</option><option value="reto"' + (s.ladoAbertura === 'reto' ? ' selected' : '') + '>Retas e paralelas (trás-frente), borda engrossada</option></select></label>'
          + '<label class="map-panel-field" title="Só com as laterais retas: a boca da frente vira um arco de uma borda grossa até a outra (os pés do arco da boca ficam exatamente nas quinas do L, na altura da saia) — o arco da boca (de frente) e o arco da saia (de cima) ligam as mesmas quinas, em planos a 90°. As bordas grossas formam, em cada lado, um esquadro em L (horizontal + vertical da saia) com a mesma seção, paralelos entre si. Desligado: como na 291ª (boca na largura toda, parede lateral plana)."><input type="checkbox" id="cf-boca292"' + (s.bocaArco292 !== false ? ' checked' : '') + ((s.forma || 'cilindros') === 'cilindros' && s.ladoAbertura === 'reto' ? '' : ' disabled') + '> Boca da frente em arco (de borda a borda)</label>'
          + '<label class="map-panel-field" title="Polo no topo: meridianos que se encontram no alto, ou paralelos (anéis horizontais, como as emendas das chapas vistas por dentro). Polo na lateral: paralelos de um pé ao outro passando pelo topo (continuam pela saia), ou meridianos que saem da borda aberta e se encontram no pé da frente. Partindo das pontas do arco: sem saia, arcos que saem das duas pontas do arco (os pés do lado aberto) e sobem pela cúpula, como um leque; com saia, onde cada arco chega ao pé da cúpula ele desce reto pela saia até o chão, como as nervuras da abóbada de berço nos pés retos. Em todos os estilos as nervuras ficam assentadas no casco (também no Low poly)."><span>Nervuras</span><select id="cf-nerv-estilo">' + [['polo', 'Polo no topo (meridianos)'], ['paralelos', 'Polo no topo (paralelos — anéis horizontais)'], ['lateral', 'Polo na lateral (paralelos, continuam na saia)'], ['lateral-meridianos', 'Polo na lateral (meridianos)'], ['pontas', 'Partindo das pontas do arco (na saia, descem retas)']].map(([v, r]) => '<option value="' + v + '"' + ((s.nervEstilo || 'polo') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>' : '')
        + '<label class="map-panel-field" title="Sapatas de apoio nos pés do arco"><input type="checkbox" id="cf-pes"' + (s.pes !== false ? ' checked' : '') + '> Pés (sapatas de apoio)</label>'
        + '<div style="font-size:11px;opacity:.75">Use a extremidade na ponta da passarela e trechos do meio emendados atrás dela. Largura, Profundidade e Altura valem também no 3D.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const s = () => cfCfg(obj), up = (p, ex) => salvar(Object.assign({ cupula: Object.assign({}, s(), p) }, ex || {}));
      const ehExt = () => (obj.modelo || 'extremidade') === 'extremidade';
      const comLarg = (L) => Object.assign({ largura: +L.toFixed(4) }, ehExt() ? { profundidade: +(L / 2).toFixed(4) } : {});
      ligarNum(panel, 'cf-esp', (v) => { const t = Math.max(0.003, v / 1000), vao = num(obj.largura, W_CF) - 2 * s().espessura, fl = num(obj.altura, H_CF) - s().espessura; up({ espessura: t }, Object.assign(comLarg(vao + 2 * t), { altura: +(fl + t).toFixed(4) })); });
      ligarNum(panel, 'cf-vao', (v) => up({}, comLarg(Math.max(0.2, v / 100) + 2 * s().espessura)));
      ligarNum(panel, 'cf-flecha', (v) => up({}, { altura: +(Math.max(0.05, v / 100) + s().espessura + (ehExt() && s().saia ? (+s().saiaAltura || 0) : 0)).toFixed(4) }));
      ligarNum(panel, 'cf-nerv', (v) => up({ nervuras: Math.max(0, Math.min(24, Math.round(v))) }));
      /* [286ª] material translúcido (fibra/policarbonato) com opacidade */
      panel.querySelector('#cf-mat')?.addEventListener('change', (e) => { up({ material: e.target.value, corChapa: undefined });   /* [289ª] cada material volta à sua cor padrão */ reabrirAb(panel, obj, ctx); });   /* reabre: aparecem cor e opacidade */
      panel.querySelector('#cf-corchapa')?.addEventListener('change', (e) => {
        /* [289ª] Personalizado = a cor do Preenchimento (como na Cobertura translúcida); uma cor da lista devolve o Preenchimento à cor do catálogo */
        const v = e.target.value, CT = window.ODCoberturaTranslucida, cores = (CT && CT.CORES) || {};
        if (v === 'personalizado') { if (!corPersCF289(obj)) { const cc = cores[s().corChapa] ? cores[s().corChapa].c : (s().material === 'fibra-velha' ? 0xd06a26 : s().material === 'fibra' ? 0xeea04e : 0xe4f1f6); up({}, { cor: '#' + cc.toString(16).padStart(6, '0') }); } reabrirAb(panel, obj, ctx); return; }
        up({ corChapa: v }, corPersCF289(obj) ? { cor: CF_COR_CAT289 } : null); reabrirAb(panel, obj, ctx);
      });
      ['input', 'change'].forEach((ev) => { panel.querySelector('#cf-tempo')?.addEventListener(ev, (e) => { const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return; const r = panel.querySelector('#cf-tempo-r'); if (r) r.value = v; up({ tempo: Math.max(0, Math.min(1, v)) }); });
        panel.querySelector('#cf-tempo-r')?.addEventListener(ev, (e) => { const v = parseFloat(e.target.value); const c2 = panel.querySelector('#cf-tempo'); if (c2) c2.value = v; up({ tempo: Math.max(0, Math.min(1, v)) }); }); });
      /* [289ª] janela Bézier (arco e planta) */
      const abrirBez = (chave, titulo, ehPlanta) => { const BE = window.BezierEditor289; if (!BE) return; const a = ehPlanta ? (+s().curvPlanta || 0) : (+s().curvatura || 0); BE.abrir({ titulo, valor: s()[chave], padrao: { x1: a / 2, y1: 4 / 3, x2: 1 - a / 2, y2: 4 / 3 }, rotulos: ehPlanta ? { base: 'lado aberto', topo: 'fundo da cúpula' } : { base: 'pés do arco', topo: 'flecha' }, aoMudar: (v) => up({ [chave]: v }), aoFechar: () => reabrirAb(panel, obj, ctx) }); };
      panel.querySelector('#cf-bez')?.addEventListener('click', () => abrirBez('bez', 'Curva Bézier do arco (vista de frente)', false));
      panel.querySelector('#cf-bezp')?.addEventListener('click', () => abrirBez('bezPlanta', 'Curva Bézier da planta (vista de cima)', true));
      panel.querySelector('#cf-bez-0')?.addEventListener('click', () => { up({ bez: null }); reabrirAb(panel, obj, ctx); });
      panel.querySelector('#cf-bezp-0')?.addEventListener('click', () => { up({ bezPlanta: null }); reabrirAb(panel, obj, ctx); });
      panel.querySelector('#cf-nerv-sent')?.addEventListener('change', (e) => up({ nervSentido: e.target.value === 'fora' ? 'fora' : 'dentro' }));
      panel.querySelector('#cf-lado291')?.addEventListener('change', (e) => { up({ ladoAbertura: e.target.value === 'reto' ? 'reto' : 'curvo' }); const b = panel.querySelector('#cf-boca292'); if (b) b.disabled = e.target.value !== 'reto'; });   /* [291ª]; [292ª] liga/desliga a opção da boca */
      panel.querySelector('#cf-boca292')?.addEventListener('change', (e) => up({ bocaArco292: !!e.target.checked }));   /* [292ª] */
      ligarNum(panel, 'cf-nerv-larg', (v) => up({ nervLarg: Math.max(0.01, Math.min(0.3, v / 100)) }));
      ligarNum(panel, 'cf-nerv-prof', (v) => up({ nervProf: Math.max(0.002, Math.min(0.1, v / 1000)) }));
      ['input', 'change'].forEach((ev) => { panel.querySelector('#cf-op')?.addEventListener(ev, (e) => { const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return; const r = panel.querySelector('#cf-op-r'); if (r) r.value = v; up({ opacidade: Math.max(0.08, Math.min(1, v)) }); });
        panel.querySelector('#cf-op-r')?.addEventListener(ev, (e) => { const v = parseFloat(e.target.value); const c = panel.querySelector('#cf-op'); if (c) c.value = v; up({ opacidade: Math.max(0.08, Math.min(1, v)) }); }); });
      const hSaia = () => (s().saia ? (+s().saiaAltura || 0) : 0);
      panel.querySelector('#cf-saia')?.addEventListener('change', (e) => { const h0 = hSaia(), on = e.target.checked, h1 = on ? (+s().saiaAltura || 0.5) : 0; const sh = panel.querySelector('#cf-saia-h'), ar = panel.querySelector('#cf-arco'); if (sh) sh.disabled = !on; if (ar) ar.disabled = !on; up({ saia: on }, { altura: +(num(obj.altura, H_CF) - h0 + h1).toFixed(4) }); });
      panel.querySelector('#cf-pes')?.addEventListener('change', (e) => up({ pes: e.target.checked }));   /* [243ª] */
      panel.querySelector('#cf-nerv-estilo')?.addEventListener('change', (e) => up({ nervEstilo: ['polo', 'paralelos', 'lateral', 'lateral-meridianos', 'pontas'].includes(e.target.value) ? e.target.value : 'polo' }));   /* [243ª]; [253ª] 'pontas' */
      ligarNum(panel, 'cf-saia-h', (v) => { const h0 = hSaia(), h1 = Math.max(0.01, v / 100); up({ saiaAltura: h1 }, s().saia ? { altura: +(num(obj.altura, H_CF) - h0 + h1).toFixed(4) } : {}); });
      panel.querySelector('#cf-curv')?.addEventListener('change', (e) => up({ curvatura: Math.max(0, Math.min(0.95, +e.target.value || 0)) }));
      ligarNum(panel, 'cf-arco', (v) => up({ arco: Math.max(60, Math.min(300, Math.round(v))) }));   /* [236ª] */
      panel.querySelector('#cf-arco')?.addEventListener('input', (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v) && v >= 60 && v <= 300) up({ arco: Math.round(v) }); });   /* [289ª] grau a grau já nas setinhas */
      /* [264ª] forma, junção e curvatura da planta (cúpula em "L": dois cilindros + junção) */
      panel.querySelector('#cf-forma')?.addEventListener('change', (e) => { const v = e.target.value === 'revolucao' ? 'revolucao' : 'cilindros'; ['cf-juncao', 'cf-curv-planta', 'cf-bezp', 'cf-nerv-sent', 'cf-nerv-larg', 'cf-nerv-prof', 'cf-lado291'].forEach((id) => { const el = panel.querySelector('#' + id); if (el) el.disabled = v !== 'cilindros'; }); up({ forma: v }); });
      panel.querySelector('#cf-juncao')?.addEventListener('change', (e) => up({ juncao: Math.max(0.1, Math.min(1, +e.target.value || 0.6)) }));
      panel.querySelector('#cf-curv-planta')?.addEventListener('change', (e) => up({ curvPlanta: Math.max(0, Math.min(0.95, +e.target.value || 0)) }));
    },
  });

  // ═══════════════════════════════ PINGADEIRA / PEITORIL (entre duas paredes do mesmo andar) ═══════════════════════════════
  /* [244ª] Pedido: "Assim como nesta foto que te enviei ('pingadeira.jpg'), faça um novo objeto chamado Pingadeira ou Peitoril. De modo que seja
   * possível colocar uma parede, depois a pingadeira, depois, uma outra parede em cima para um mesmo andar." A foto: parede de tijolo à vista até
   * ~1,1 m, uma faixa de concreto saliente por cima (a pingadeira) e, acima dela, a parede recuada com a janela gradeada.
   *   • Seção (extrudada ao longo da largura): largura da parede de baixo + projeção para a frente + projeção para trás; topo levemente inclinado
   *     para a frente (a água escorre para fora) e, embaixo de cada aba saliente, o FRISO (sulco que faz a gota pingar longe da parede).
   *   • "Assentar sobre a parede mais próxima": pega a parede mais perto do objeto e copia comprimento, ângulo, andar e altura do topo dela
   *     (a pingadeira fica em cima, com a parede no meio das duas abas).
   *   • "Criar parede em cima": cria uma parede na mesma linha, com a base no topo da pingadeira (Y local da base = elevacaoBase da parede) e
   *     altura até o pé-direito do andar — parede + pingadeira + parede no mesmo andar. */
  const PG_PAD = { espParede: 0.15, projFrente: 0.05, projTras: 0.02, espessura: 0.06, inclinacao: 0.012, friso: true, acabamento: 'concreto', alturaCima: null,
    /* [326ª] "Sobre o objeto peitoril, ele deve ter um controle maior sobre a sua forma, deve ser possível definir a inclinação em só uma parte,
       deixando a parte que fica na parede plana e outros controles." — onde inclina ('tudo' | 'aba' = só a aba da frente, a parte sobre a parede
       fica plana | 'plano' = plano a partir de trás por planoLarg), chanfro/boleado da quina da frente, testeira (aba que desce na frente),
       ressalto atrás (batente/encosto), medidas do friso e inclinação lateral nenhuma (a seção é a mesma ao longo da largura). */
    ondeInclina: 'tudo', planoLarg: 0.10, chanfro: 0, boleado: false, testeiraAlt: 0, testeiraEsp: 0.02, ressaltoAlt: 0, ressaltoLarg: 0.02, frisoLarg: 0.012, frisoProf: 0.008, frisoDist: 0.018, frisoPrincipal: true, frisoTesteira: true };
  const pgCfg = (o) => Object.assign({}, PG_PAD, (o && o.pingadeira) || {});
  function granito(K, cor) {
    if (cor != null) return K.pintado(cor);
    return K.textura('granitoTex', (g, w, h) => { g.fillStyle = '#8d8f91'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const c = [40, 70, 190, 220, 120][i % 5] + (Math.random() * 30 | 0); g.fillStyle = 'rgba(' + c + ',' + c + ',' + (c + 3) + ',0.55)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5); } }, 256, 256, { roughness: 0.45, metalness: 0.05 });
  }
  /** [326ª] contorno da seção no plano (z, y), frente = +z, de trás para a frente por baixo e de volta por cima (anti-horário) */
  function perfilPingadeira(s, D, H) {
    const pf = Math.max(0, Math.min(+s.projFrente || 0, D)), pt = Math.max(0, Math.min(+s.projTras || 0, D - pf)), zf = D / 2, zb = -D / 2;
    const inc = Math.max(0, Math.min(+s.inclinacao || 0, H * 0.9)), fl = Math.max(0.002, Math.min(0.05, +s.frisoLarg || 0.012)), fp = Math.max(0.001, Math.min(H * 0.7, +s.frisoProf || 0.008)), fd = Math.max(0.003, +s.frisoDist || 0.018);
    /* [327ª] pedido verbatim: "A propriedade 'Espessura da [testeira] (cm)' não tem efeito além do valor 5." — a espessura era limitada pela
       projeção para a frente (5 cm no padrão); agora vai até quase toda a profundidade da peça (passando da projeção, a testeira avança sobre a
       face da parede de baixo, como um peitoril "de capa"). */
    const ta = Math.max(0, Math.min(0.3, +s.testeiraAlt || 0)), te = ta > 0 ? Math.max(0.005, Math.min(D - 0.005, +s.testeiraEsp || 0.02)) : 0, zfl = zf - te;
    /* [327ª] pedido verbatim: "Os frisos não aparecem. Deve ter frisos embaixo da terceira aba (testeira) e embaixo da parte principal." — antes
       o friso só entrava se o vão coubesse a largura + a distância da borda inteiras (com as medidas padrão nunca cabia: 3 cm de vão para 3,4 cm
       pedidos). Agora o friso se ENCAIXA no vão que existir (largura e distância encolhem até caber, sempre com sobra dos dois lados) e há dois
       ligáveis à parte: embaixo da parte principal (abas da frente e de trás) e embaixo da testeira. */
    const encaixe = (vao) => { if (vao < 0.006) return null; const l = Math.min(fl, vao * 0.45), d = Math.min(fd, Math.max(0.0015, (vao - l) * 0.5)); return { l, d }; };
    /* [359ª] "A opção de friso 'Embaixo da parte principal' acaba por ativar a da frente e a de trás ao mesmo tempo. Deve haver uma para cada."
       — frisoTras / frisoFrente (sem valor: seguem o frisoPrincipal antigo, para os peitoris já feitos) */
    const fPrinc = s.friso !== false && s.frisoPrincipal !== false, fTest = s.friso !== false && s.frisoTesteira !== false;
    const fTras = s.friso !== false && (s.frisoTras != null ? s.frisoTras !== false : fPrinc), fFrente = s.friso !== false && (s.frisoFrente != null ? s.frisoFrente !== false : fPrinc);
    const pts = [[zb, 0]];
    if (fTras) { const e = encaixe(pt); if (e) pts.push([zb + e.d, 0], [zb + e.d, fp], [zb + e.d + e.l, fp], [zb + e.d + e.l, 0]); }
    if (fFrente) { const e = encaixe(pf - te); if (e) { const z1 = zfl - e.d - e.l; pts.push([z1, 0], [z1, fp], [z1 + e.l, fp], [z1 + e.l, 0]); } }
    if (ta > 0) {
      pts.push([zfl, 0], [zfl, -ta]);
      const e = fTest ? encaixe(te) : null, fpt = Math.min(fp, ta * 0.6);
      if (e && fpt > 0.0008) { const z1 = zfl + (te - e.l) / 2; pts.push([z1, -ta], [z1, -ta + fpt], [z1 + e.l, -ta + fpt], [z1 + e.l, -ta]); }
      pts.push([zf, -ta]);
    } else pts.push([zf, 0]);
    /* topo: onde começa a cair */
    const esp = Math.max(0, +s.espParede || 0), plano = s.ondeInclina === 'aba' ? pt + esp : s.ondeInclina === 'plano' ? Math.max(0, Math.min(D, +s.planoLarg || 0)) : 0;
    const yF = H - inc, ch = Math.max(0, Math.min(+s.chanfro || 0, Math.min(D - plano, yF) * 0.9));
    if (ch > 0 && s.boleado) { for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push([zf - ch + Math.cos(a) * ch, yF - ch + Math.sin(a) * ch]); } }
    else if (ch > 0) pts.push([zf, yF - ch], [zf - ch, yF + (inc > 0 && D - plano > 0 ? ch * inc / Math.max(1e-6, D - plano) : 0)]);
    else pts.push([zf, yF]);
    const zs = zb + plano;
    if (plano > 0.0005 && zs < zf - ch - 0.0005) pts.push([zs, H]);
    const ra = Math.max(0, Math.min(0.2, +s.ressaltoAlt || 0)), rl = Math.max(0.005, Math.min(Math.max(0.005, (plano > 0 ? plano : D * 0.5)), +s.ressaltoLarg || 0.02));
    if (ra > 0) pts.push([zb + rl, H], [zb + rl, H + ra], [zb, H + ra]); else pts.push([zb, H]);
    return pts;
  }
  function pingadeira(P, c) {
    arredAtual = 0;
    const { K, T, W, H, D, obj, cor } = c, s = pgCfg(obj), mat = s.acabamento === 'granito' ? granito(K, cor) : concreto(K, cor);
    const sh = new T.Shape();
    /* contorno no plano (z, y) — frente = +z; o Shape usa (x = z, y = y) e a extrusão vai ao longo de x */
    const pts = perfilPingadeira(s, D, H);
    sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
    /* extrudarX monta a seção no plano (z, y) do Shape (x do Shape = z do objeto) */
    /* [359ª] recorte das pontas (meia-esquadria para dois peitoris em ângulo) e quina arredondada: anéis extras perto das pontas (js/peitoril-359.js) */
    const corte = window.Peitoril359 && Peitoril359.temCorte(s);
    const geo = new T.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 4, steps: corte ? 40 : 1 });
    geo.rotateY(-Math.PI / 2); geo.translate(W / 2, 0, 0);
    if (corte) try { Peitoril359.recortar(T, geo, s, W, D, H); } catch (e) { console.warn('[Peitoril 359] recorte', e); }
    /* UV em metros (textura do concreto = 1 repetição por metro) */
    P.add(geo, mat, 0, 0, 0, { tinta: true });
  }
  /** [326ª] desenho da seção (SVG) para o painel: a peça em escala, a parede de baixo em cinza, cotas da inclinação */
  function secaoSvg(obj, s) {
    const D = Math.max(0.02, +obj.profundidade || ((s.espParede || 0) + (s.projFrente || 0) + (s.projTras || 0)) || 0.22), H = Math.max(0.005, +obj.altura || s.espessura || 0.06);
    const P = perfilPingadeira(s, D, H), ys = P.map((p) => p[1]), y0 = Math.min(...ys, 0) - 0.04, y1 = Math.max(...ys) + 0.01, Wv = 250, Hv = 120;
    const k = Math.min((Wv - 20) / D, (Hv - 16) / (y1 - y0)), X = (z) => 10 + (z + D / 2) * k, Y = (y) => Hv - 8 - (y - y0) * k;
    const zb = -D / 2, pt = Math.max(0, +s.projTras || 0), esp = Math.max(0, +s.espParede || 0);
    const parede = '<rect x="' + X(zb + pt).toFixed(1) + '" y="' + Y(0).toFixed(1) + '" width="' + (esp * k).toFixed(1) + '" height="' + (Y(y0) - Y(0)).toFixed(1) + '" fill="#64748b" opacity=".55"/>';
    const poly = '<polygon points="' + P.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '" fill="' + (s.acabamento === 'granito' ? '#9ca3af' : '#cbd5e1') + '" stroke="#0f172a" stroke-width="1"/>';
    return '<svg viewBox="0 0 ' + Wv + ' ' + Hv + '" width="100%" style="max-width:250px;background:#0b1220;border-radius:6px">' + parede + poly
      + '<text x="' + (Wv - 6) + '" y="12" text-anchor="end" font-size="10" fill="#94a3b8">frente →</text><text x="6" y="12" font-size="10" fill="#94a3b8">← trás</text></svg>';
  }
  /** Parede mais próxima do centro do objeto (no mesmo andar, de preferência) → { w, d, t, L } */
  function paredeMaisPerto(map, obj) {
    let best = null; const px = +obj.x || 0, py = +obj.y || 0;
    (map && map.walls || []).forEach((w) => { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy); if (L < 0.05) return; const t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / (L * L))), d = Math.hypot(w.x1 + dx * t - px, w.y1 + dy * t - py) + (!(window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, obj) : (w.piso || 0) === (obj.piso || 0)) ? 50 : 0); if (!best || d < best.d) best = { w, d, L }; });
    return best;
  }
  window.PingadeiraForma359 = { perfilPingadeira: (s2, D, H) => perfilPingadeira(s2, D, H), secaoSvg: (o, s2) => secaoSvg(o, s2), pgCfg: (o) => pgCfg(o) };   /* [359ª] js/peitoril-359.js (destaque, corte destacado) */
  registrar('pingadeira', {
    rotulo: 'Pingadeira / peitoril (entre a parede de baixo e a de cima)', padrao: 'concreto', semEmpilhar: true,
    modelos: {
      concreto: { rotulo: 'Pingadeira de concreto (parede de 15 cm, aba de 5 cm na frente e 2 cm atrás)', info: 'Topo inclinado para fora e friso (sulco) embaixo das abas', w: 1.2, d: 0.22, h: 0.06, y0: 1.1, build: pingadeira },
      granito: { rotulo: 'Peitoril de granito (parede de 15 cm, aba de 3 cm)', info: 'Granito cinza polido, topo quase plano', w: 1.2, d: 0.2, h: 0.03, y0: 1.1, build: (P, c) => pingadeira(P, Object.assign({}, c, { obj: Object.assign({}, c.obj, { pingadeira: Object.assign({ acabamento: 'granito', projFrente: 0.03, projTras: 0.02, espessura: 0.03, inclinacao: 0.004 }, c.obj.pingadeira || {}) }) })) },
    },
    painelExtra: (obj) => {
      const s = pgCfg(obj), cm = (v) => +(v * 100).toFixed(4);   /* [360ª] antes toFixed(1): 11,57 cm virava 11,6 */
      return '<div class="map-panel-section"><div class="map-panel-section-title">▭ Pingadeira / peitoril</div>'
        + campo('Largura da parede de baixo (cm)', 'pg-parede', cm(s.espParede), ' min="2" max="100"', 'Espessura da parede em que a pingadeira se apoia — a Profundidade do objeto = esta + as duas projeções')
        + campo('Projeção para a frente (cm)', 'pg-pf', cm(s.projFrente), ' min="0" max="60"', 'Quanto a aba sai para fora da parede, do lado da frente (o lado da chuva)')
        + campo('Projeção para trás (cm)', 'pg-pt', cm(s.projTras), ' min="0" max="60"', 'Quanto a aba sai do outro lado da parede')
        + campo('Espessura (cm)', 'pg-esp', cm(+obj.altura || 0.06), ' min="1" max="40"', 'Espessura da peça — a Altura do objeto')
        + campo('Inclinação do topo (cm de queda)', 'pg-inc', cm(s.inclinacao), ' min="0" max="10"', 'Quanto a frente fica mais baixa que o fundo (escoamento da água)')
        /* [326ª] forma: onde inclina, chanfro/boleado, testeira, ressalto, friso — com a seção desenhada */
        + '<label class="map-panel-field" title="Só a aba da frente: a parte que fica sobre a parede (e a aba de trás) é plana e só a aba que sai para fora cai. Plano por uma largura: os primeiros cm a partir de trás ficam planos."><span>Onde inclina</span><select id="pg-onde"><option value="tudo"' + (s.ondeInclina !== 'aba' && s.ondeInclina !== 'plano' ? ' selected' : '') + '>O topo todo (de trás até a frente)</option><option value="aba"' + (s.ondeInclina === 'aba' ? ' selected' : '') + '>Só a aba da frente (sobre a parede fica plano)</option><option value="plano"' + (s.ondeInclina === 'plano' ? ' selected' : '') + '>Plano por uma largura a partir de trás</option></select></label>'
        + (s.ondeInclina === 'plano' ? campo('Largura plana a partir de trás (cm)', 'pg-plano', cm(s.planoLarg), ' min="0" max="200"', 'Os primeiros cm (a partir do lado de trás) ficam planos; o resto cai até a frente') : '')
        + campo('Chanfro da quina da frente (cm)', 'pg-ch', cm(s.chanfro), ' min="0" max="10"', 'Corta a quina de cima da frente (0 = quina viva)')
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Em vez de um corte reto, a quina fica arredondada (boleada) com o raio do chanfro"><input type="checkbox" id="pg-bol" style="width:auto"' + (s.boleado ? ' checked' : '') + '><span>Quina boleada (arredondada)</span></label>'
        + campo('Testeira: aba que desce na frente (cm)', 'pg-testa', cm(s.testeiraAlt), ' min="0" max="30"', 'Peitoril com testeira: uma aba vertical na frente, descendo abaixo da peça (0 = sem)')
        + (s.testeiraAlt > 0 ? campo('Espessura da testeira (cm)', 'pg-testae', cm(s.testeiraEsp), ' min="0.5" max="' + Math.max(1, Math.round(((+obj.profundidade || 0.22) - 0.005) * 100)) + '"', 'Até quase a profundidade toda da peça; passando da projeção para a frente, a testeira avança sobre a face da parede') : '')
        + campo('Ressalto atrás — altura (cm)', 'pg-ra', cm(s.ressaltoAlt), ' min="0" max="20"', 'Encosto/batente que sobe no lado de trás (onde encosta a esquadria). 0 = sem')
        + (s.ressaltoAlt > 0 ? campo('Ressalto atrás — largura (cm)', 'pg-rl', cm(s.ressaltoLarg), ' min="0.5" max="30"') : '')
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Sulco embaixo de cada aba saliente: a gota pinga ali e não escorre pela parede"><input type="checkbox" id="pg-friso" style="width:auto"' + (s.friso ? ' checked' : '') + '><span>Friso (pingadeira) embaixo das abas</span></label>'
        + (s.friso ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;padding-left:14px" title="Sulco embaixo da aba da FRENTE (a que sai para fora da parede do lado da chuva)"><input type="checkbox" id="pg-friso-f" style="width:auto"' + ((s.frisoFrente != null ? s.frisoFrente !== false : s.frisoPrincipal !== false) ? ' checked' : '') + '><span>Embaixo da parte principal — aba da frente</span></label>'
          + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;padding-left:14px" title="Sulco embaixo da aba de TRÁS"><input type="checkbox" id="pg-friso-tr" style="width:auto"' + ((s.frisoTras != null ? s.frisoTras !== false : s.frisoPrincipal !== false) ? ' checked' : '') + '><span>Embaixo da parte principal — aba de trás</span></label>'
          + (s.testeiraAlt > 0 ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;padding-left:14px" title="Sulco na face de baixo da testeira (a aba que desce na frente)"><input type="checkbox" id="pg-friso-t" style="width:auto"' + (s.frisoTesteira !== false ? ' checked' : '') + '><span>Embaixo da testeira</span></label>' : '') : '')
        + (s.friso ? campo('Friso — largura (cm)', 'pg-fl', cm(s.frisoLarg), ' min="0.2" max="5"') + campo('Friso — profundidade (cm)', 'pg-fp', cm(s.frisoProf), ' min="0.1" max="3"') + campo('Friso — distância da borda (cm)', 'pg-fd', cm(s.frisoDist), ' min="0.3" max="10"') : '')
        + '<div title="Seção do peitoril (corte), na escala: a parede de baixo em cinza; a frente à direita" style="margin:4px 0">' + secaoSvg(obj, s) + '</div>'
        + '<label class="map-panel-field"><span>Acabamento</span><select id="pg-acab"><option value="concreto"' + (s.acabamento !== 'granito' ? ' selected' : '') + '>Concreto aparente</option><option value="granito"' + (s.acabamento === 'granito' ? ' selected' : '') + '>Granito</option></select></label>'
        + '<button type="button" class="btn sm" id="pg-assentar" style="width:100%;margin-top:6px" title="Pega a parede mais perto e coloca a pingadeira em cima dela: mesmo comprimento, ângulo e andar, com a parede no meio das abas">⬇ Assentar sobre a parede mais próxima</button>'
        + '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn sm secondary" id="pg-virar" style="flex:1" title="Troca o lado da frente (aba maior) com o de trás">⇅ Inverter frente/trás</button><button type="button" class="btn sm" id="pg-parede-cima" style="flex:1" title="Cria uma parede na mesma linha, apoiada no topo da pingadeira, até o pé-direito do andar">🧱 Criar parede em cima</button></div>'
        + '<div style="font-size:11px;opacity:.75;margin-top:4px">Parede + pingadeira + parede no mesmo andar: a parede de cima nasce com a base (Y local) no topo da pingadeira.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const map = ctx && ctx._map, vivo = () => ((map && map.objects) || []).find((o) => o.id === obj.id) || obj, s = () => pgCfg(vivo());
      const prof = (c) => +((c.espParede || 0) + (c.projFrente || 0) + (c.projTras || 0)).toFixed(4);
      /* [326ª] a seção se refaz depois de cada mudança (campos que aparecem/somem e o desenho da seção) */
      const refazerSecao = () => setTimeout(() => { try { const sec = panel.querySelector('#pg-onde') && panel.querySelector('#pg-onde').closest('.map-panel-section'), D = window.ObjDet && ObjDet.REG && ObjDet.REG.pingadeira; if (!sec || !D || !D.painelExtra) return; const tmp = document.createElement('div'); tmp.innerHTML = D.painelExtra(vivo()); const novo = tmp.firstElementChild; if (!novo) return; sec.replaceWith(novo); D.wireExtra(panel, obj, ctx, salvar); } catch (e) { /* ignora */ } }, 0);
      const up = (p, ex) => { const c = Object.assign({}, s(), p); salvar(Object.assign({ pingadeira: c, profundidade: prof(c) }, ex || {})); refazerSecao(); };
      ligarNum(panel, 'pg-parede', (v) => up({ espParede: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'pg-pf', (v) => up({ projFrente: Math.max(0, v / 100) }));
      ligarNum(panel, 'pg-pt', (v) => up({ projTras: Math.max(0, v / 100) }));
      ligarNum(panel, 'pg-esp', (v) => up({ espessura: Math.max(0.01, v / 100) }, { altura: Math.max(0.01, v / 100) }));
      ligarNum(panel, 'pg-inc', (v) => up({ inclinacao: Math.max(0, v / 100) }));
      /* [326ª] forma */
      panel.querySelector('#pg-onde')?.addEventListener('change', (e) => up({ ondeInclina: e.target.value }));
      ligarNum(panel, 'pg-plano', (v) => up({ planoLarg: Math.max(0, v / 100) }));
      ligarNum(panel, 'pg-ch', (v) => up({ chanfro: Math.max(0, v / 100) }));
      panel.querySelector('#pg-bol')?.addEventListener('change', (e) => up({ boleado: e.target.checked }));
      ligarNum(panel, 'pg-testa', (v) => up({ testeiraAlt: Math.max(0, v / 100) }));
      ligarNum(panel, 'pg-testae', (v) => up({ testeiraEsp: Math.max(0.005, v / 100) }));
      ligarNum(panel, 'pg-ra', (v) => up({ ressaltoAlt: Math.max(0, v / 100) }));
      ligarNum(panel, 'pg-rl', (v) => up({ ressaltoLarg: Math.max(0.005, v / 100) }));
      ligarNum(panel, 'pg-fl', (v) => up({ frisoLarg: Math.max(0.002, v / 100) }));
      ligarNum(panel, 'pg-fp', (v) => up({ frisoProf: Math.max(0.001, v / 100) }));
      ligarNum(panel, 'pg-fd', (v) => up({ frisoDist: Math.max(0.003, v / 100) }));
      panel.querySelector('#pg-friso')?.addEventListener('change', (e) => up({ friso: e.target.checked }));
      panel.querySelector('#pg-friso-p')?.addEventListener('change', (e) => up({ frisoPrincipal: e.target.checked }));   // [327ª]
      panel.querySelector('#pg-friso-f')?.addEventListener('change', (e) => up({ frisoFrente: e.target.checked }));     // [359ª]
      panel.querySelector('#pg-friso-tr')?.addEventListener('change', (e) => up({ frisoTras: e.target.checked }));      // [359ª]
      panel.querySelector('#pg-friso-t')?.addEventListener('change', (e) => up({ frisoTesteira: e.target.checked }));    // [327ª]
      panel.querySelector('#pg-acab')?.addEventListener('change', (e) => up({ acabamento: e.target.value === 'granito' ? 'granito' : 'concreto' }));
      const refazerCena = () => { try { if (ctx._saveMap) ctx._saveMap(); } catch (e) { /* ignora */ } try { if (ctx._rebuildScene) ctx._rebuildScene(); else ctx._redrawDirty = true; } catch (e) { /* ignora */ } };
      panel.querySelector('#pg-assentar')?.addEventListener('click', () => {
        const o = vivo(), b = paredeMaisPerto(map, o); if (!b) { try { Utils.toast('Não há parede no mapa para assentar a pingadeira.', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
        const w = b.w, c = Object.assign({}, s(), { espParede: Math.max(0.02, +w.espessura || 0.12) }), a = Math.atan2(w.y2 - w.y1, w.x2 - w.x1), mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2;
        const desl = ((c.projFrente || 0) - (c.projTras || 0)) / 2, nx = -Math.sin(a), ny = Math.cos(a), y0 = 1.1;
        const topoLocal = (+w.elevacaoBase || 0) + (+w.height || 2.6);
        salvar({ pingadeira: c, profundidade: prof(c), largura: +b.L.toFixed(4), angulo: a, x: +(mx + nx * desl).toFixed(4), y: +(my + ny * desl).toFixed(4), piso: w.piso || 0, elevacao: +(topoLocal - y0).toFixed(4) });
        try { Utils.toast('▭ Pingadeira assentada sobre "' + (w.nome || 'parede') + '" (' + b.L.toFixed(2).replace('.', ',') + ' m, topo a ' + (topoLocal + (+vivo().altura || 0.06)).toFixed(2).replace('.', ',') + ' m).', { duration: 2600 }); } catch (e) { /* ignora */ }
      });
      panel.querySelector('#pg-virar')?.addEventListener('click', () => { const o = vivo(), c = s(), a = (o.angulo || 0) + Math.PI, desl = ((c.projFrente || 0) - (c.projTras || 0)), nx = -Math.sin(o.angulo || 0), ny = Math.cos(o.angulo || 0); salvar({ angulo: a, x: +((+o.x || 0) - nx * desl).toFixed(4), y: +((+o.y || 0) - ny * desl).toFixed(4) }); });
      panel.querySelector('#pg-parede-cima')?.addEventListener('click', () => {
        const o = vivo(), c = s(); if (!map || !window.Mapping || !Mapping.addWall) return;
        const a = o.angulo || 0, L = +o.largura || 1.2, desl = ((c.projFrente || 0) - (c.projTras || 0)) / 2, nx = -Math.sin(a), ny = Math.cos(a), cx = (+o.x || 0) - nx * desl, cy = (+o.y || 0) - ny * desl, ux = Math.cos(a), uy = Math.sin(a);
        const topo = (+o.elevacao || 0) + 1.1 + (+o.altura || 0.06), pd = +map.alturaPiso || 2.8, alt = Math.max(0.3, (c.alturaCima > 0 ? c.alturaCima : pd - topo));
        const nova = Mapping.addWall(map, +(cx - ux * L / 2).toFixed(4), +(cy - uy * L / 2).toFixed(4), +(cx + ux * L / 2).toFixed(4), +(cy + uy * L / 2).toFixed(4), { espessura: Math.max(0.02, (c.espParede || 0.15) - 0.03), height: +alt.toFixed(3), piso: o.piso || 0, elevacaoBase: +topo.toFixed(4), layerId: o.layerId || null });
        refazerCena();
        try { Utils.toast('🧱 Parede criada em cima da pingadeira (base a ' + topo.toFixed(2).replace('.', ',') + ' m, ' + alt.toFixed(2).replace('.', ',') + ' m de altura)' + (nova ? '' : '.'), { duration: 2600 }); } catch (e) { /* ignora */ }
      });
    },
  });

  /* catálogo (Estrutura e Acabamento) */
  // ═══════════════════════════════ EMENDA ENTRE VIGA-CALHAS (chapa dobrada em U / luvas) ═══════════════════════════════
  /* [245ª] Pedidos: "há uma chapa de união, luva de emenda ou simplesmente junção/emenda de calha ou perfil de viga-calha [...] Estime a
   * medida de acordo com as medidas do objeto viga-calha" + (com a foto) "Aquele perfil de viga-calha da foto fica entre uma e outra
   * viga-calha" + "É COMO UMA CHAPA dobrada nas pontas, ficando um U. E fica entre uma e outra viga-calha na dimensão mais comprida."
   * Peça principal (padrão, 'entre'): CHAPA DE AÇO DOBRADA EM U, corrida ao longo do comprimento, no vão entre duas viga-calhas lado a lado
   * (paralelas): o fundo do U fecha o vão entre as abas das duas vigas e as duas dobras (abas do U) encostam nas bordas das abas de
   * concreto, com o topo no nível do topo da viga. É a faixa escura da foto, entre uma viga e a outra.
   * Medidas estimadas pela viga-calha padrão (abas de 8 cm de espessura, 55 cm de altura, 6 m): comprimento 6 m (o da viga), vão interno
   * do U 10 cm, abas do U de 8 cm (= espessura da aba da viga), chapa de 3/16" (4,75 mm).
   * "Encaixar" acha as duas viga-calhas paralelas mais próximas e põe o U no meio do vão entre elas: mesmo ângulo, comprimento da parte em
   * que as duas correm juntas, vão = a distância real entre as abas, topo no topo das vigas.
   * Alternativas (para a junta transversal, ponta com ponta): luva interna (forra o canal no perfil do V) e cinta externa. */
  const EM_PAD = { lado: 'entre', abertura: 'cima', espChapa: 0.00475, rejunte: false, abasTopo: true, parafusos: false, fileiras: 2, acabamento: 'galvanizado', tipo: 'V', fundo: 0.245, espessura: 0.08, projecao: 0.08, projEsp: 0.08 };
  const emCfg = (o) => Object.assign({}, EM_PAD, (o && o.emenda) || {});
  /** amostra a polilinha por fração do comprimento → { x, y, nx, ny } com a normal (nx, ny) = (dy, −dx) normalizada (para fora da seção) */
  function amostrarCadeia(cad, f) {
    let tot = 0; const seg = []; for (let i = 0; i < cad.length - 1; i++) { const l = Math.hypot(cad[i + 1].x - cad[i].x, cad[i + 1].y - cad[i].y); seg.push(l); tot += l; }
    let alvo = Math.max(0, Math.min(1, f)) * tot;
    for (let i = 0; i < seg.length; i++) { if (alvo <= seg[i] || i === seg.length - 1) { const a = cad[i], b = cad[i + 1], t = seg[i] > 0 ? Math.min(1, alvo / seg[i]) : 0, dx = (b.x - a.x) / (seg[i] || 1), dy = (b.y - a.y) / (seg[i] || 1); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, nx: dy, ny: -dx }; } alvo -= seg[i]; }
    return { x: 0, y: 0, nx: 0, ny: -1 };
  }
  const matEmenda = (K, s, cor) => (s.acabamento === 'ferrugem' ? ferrugem(K, cor) : (K.metal ? K.metal(cor != null ? cor : 0x6f757b, 0.45) : K.pintado(cor != null ? cor : 0x6f757b)));
  /** chapa em U: Largura = comprimento (ao longo das vigas), Profundidade = largura externa do U, Altura = altura das abas do U */
  function chapaU(P, c) {
    const { K, T, W, H, D, obj, cor } = c, s = emCfg(obj), mat = matEmenda(K, s, cor);
    const t = Math.max(0.001, Math.min(0.03, +s.espChapa || 0.00475, D / 3, H / 2)), x = D / 2;
    const pts = s.abertura === 'baixo'
      ? [[-x, 0], [-x, H], [x, H], [x, 0], [x - t, 0], [x - t, H - t], [-x + t, H - t], [-x + t, 0]]
      : [[-x, H], [-x, 0], [x, 0], [x, H], [x - t, H], [x - t, t], [-x + t, t], [-x + t, H]];
    P.add(extrudarX(T, new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b))), W), mat, 0, 0, 0, { tinta: true });
  }
  function emendaCalha(P, c) {
    const { K, T, W, H, obj, cor } = c, s = emCfg(obj);
    if (s.lado === 'entre') return chapaU(P, c);
    const mat = matEmenda(K, s, cor), matP = K.metal ? K.metal(0x5d6268, 0.35) : K.pintado(0x5d6268);
    const proj = Math.max(0, Math.min(+s.projecao || 0, c.D * 0.3)), D = Math.max(0.1, c.D - 2 * proj), e = Math.min(s.espessura, H * 0.45, D * 0.3), t = Math.max(0.001, Math.min(0.05, +s.espChapa || 0.0063));
    const folga = 0.001;   /* 1 mm de afastamento da superfície do concreto: nenhuma face coincide (sem z-fighting) */
    const el = proj > 0.001 ? Math.max(0.02, Math.min(+s.projEsp || 0.08, H * 0.5)) : 0, yAba = H - el;
    const corta = (cad) => { if (el <= 0) return cad; const yc = yAba - 0.002, xe = xEsqNaAltura(cad, yc), r = cad.filter((q) => q.y < yc); return [new T.Vector2(xe, yc)].concat(r, [new T.Vector2(-xe, yc)]); };
    if (s.rejunte) {   /* faixa de argamassa de 1 cm por fora da junta */
      const a0 = corta(cadeiaExt(T, s, D, H, folga)), a1 = corta(cadeiaExt(T, s, D, H, folga + 0.01));
      P.add(extrudarX(T, new T.Shape(a1.concat(a0.slice().reverse())), Math.max(0.05, W)), K.pintado ? K.pintado(0x8f9291) : mat, 0, 0, 0, { tinta: false });
    }
    let cadSup;   /* superfície da chapa onde ficam as cabeças dos parafusos */
    if (s.lado === 'externa') {
      const dentro = corta(cadeiaExt(T, s, D, H, folga)), fora = corta(cadeiaExt(T, s, D, H, folga + t));
      P.add(extrudarX(T, new T.Shape(fora.concat(dentro.slice().reverse())), W), mat, 0, 0, 0, { tinta: true });
      cadSup = fora;
      if (s.abasTopo && proj > 0.001) { const xt = cadeiaExt(T, s, D, H, 0)[0].x; [-1, 1].forEach((sx) => P.caixa(W, t, proj, 0, H + folga + t / 2, sx * (Math.abs(xt) + proj / 2), mat, { tinta: true }));
        /* [378ª] a cinta abraça a aba da viga (por fora e por baixo): a chapa de cima não encostava em nada */
        if (el > 0) { const xe = Math.abs(fora[0].x), xo = Math.abs(xt) + proj + folga; [-1, 1].forEach((sx) => { P.caixa(W, el + 2 * (folga + t), t, 0, yAba + el / 2, sx * (xo + t / 2), mat, { tinta: true }); P.caixa(W, t, xo - xe + 0.002, 0, yAba - folga - t / 2, sx * ((xo + xe) / 2 - 0.001), mat, { tinta: true }); }); } }
    } else {
      const fora = cadeiaInt(T, s, D, H, e + folga), dentro = cadeiaInt(T, s, D, H, e + folga + t);
      P.add(extrudarX(T, new T.Shape(fora.concat(dentro.slice().reverse())), W), mat, 0, 0, 0, { tinta: true });
      cadSup = dentro;
      if (s.abasTopo) { const xi = Math.abs(dentro[0].x), xo = Math.abs(cadeiaExt(T, s, D, H, 0)[0].x) + proj, larg = Math.max(0.01, xo - xi); [-1, 1].forEach((sx) => P.caixa(W, t, larg, 0, H + folga + t / 2, sx * (xi + larg / 2), mat, { tinta: true })); }
    }
    if (s.parafusos) {
      const nf = Math.max(1, Math.min(4, Math.round(+s.fileiras || 2))), rr = 0.0095, hh = 0.008, interna = s.lado !== 'externa';
      const xs = nf === 1 ? [0] : Array.from({ length: nf }, (_, i) => -W / 2 + W * (i + 0.5) / nf);
      (s.tipo === 'semicircular' ? [0.22, 0.5, 0.78] : [0.25, 0.5, 0.75]).forEach((f) => {
        const a = amostrarCadeia(cadSup, f), sg = interna ? -1 : 1, nz = a.nx * sg, ny = a.ny * sg, rx = Math.atan2(nz, ny);
        xs.forEach((x) => { P.cil(rr, rr, hh, x, a.y + ny * hh / 2, a.x + nz * hh / 2, matP, { seg: 6, rx }); P.cil(0.006, 0.006, 0.006, x, a.y + ny * (hh + 0.003), a.x + nz * (hh + 0.003), matP, { seg: 8, rx }); });
      });
    }
  }
  /** viga-calha mais perto do objeto (mesmo andar de preferência) e a ponta dela mais próxima → { v, x, y } */
  function vigaCalhaMaisPerto(map, obj) {
    let best = null; const px = +obj.x || 0, py = +obj.y || 0;
    ((map && map.objects) || []).forEach((v) => {
      if (v.tipo !== 'viga-calha' || v.id === obj.id) return;
      const a = +v.angulo || 0, L = +v.largura || 6, ux = Math.cos(a), uy = Math.sin(a);
      [-1, 1].forEach((sg) => { const x = (+v.x || 0) + ux * sg * L / 2, y = (+v.y || 0) + uy * sg * L / 2, d = Math.hypot(x - px, y - py) + ((v.piso || 0) !== (obj.piso || 0) ? 50 : 0); if (!best || d < best.d) best = { v, x, y, d }; });
    });
    return best;
  }
  /** outra viga-calha com a ponta a até 0,5 m da ponta `b` (junta transversal, ponta com ponta) → { v, x, y (meio da junta), vao } */
  function juntaVigaCalha(map, b) {
    let best = null;
    ((map && map.objects) || []).forEach((v) => {
      if (v.tipo !== 'viga-calha' || v.id === b.v.id || (v.piso || 0) !== (b.v.piso || 0)) return;
      const a = +v.angulo || 0, L = +v.largura || 6, ux = Math.cos(a), uy = Math.sin(a);
      [-1, 1].forEach((sg) => { const x = (+v.x || 0) + ux * sg * L / 2, y = (+v.y || 0) + uy * sg * L / 2, d = Math.hypot(x - b.x, y - b.y); if (d <= 0.5 && (!best || d < best.vao)) best = { v, x: (x + b.x) / 2, y: (y + b.y) / 2, vao: d }; });
    });
    return best;
  }
  /** As duas viga-calhas PARALELAS (lado a lado) mais perto do ponto → onde vai a chapa em U, ao longo do comprimento:
   *  { a, b, x, y (meio do vão, no meio do trecho em comum), ang, comp (trecho em que correm juntas), vao (entre as bordas das abas) } */
  function vaoEntreVigasCalha(map, obj) {
    const vs = ((map && map.objects) || []).filter((v) => v.tipo === 'viga-calha' && (v.piso || 0) === (obj.piso || 0));
    const px = +obj.x || 0, py = +obj.y || 0; let best = null;
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
      const A = vs[i], B = vs[j], aa = +A.angulo || 0, ab = +B.angulo || 0;
      let da = Math.abs(((aa - ab) % Math.PI + Math.PI) % Math.PI); da = Math.min(da, Math.PI - da); if (da > 0.06) continue;   /* paralelas (±3,4°) */
      const ux = Math.cos(aa), uy = Math.sin(aa), nx = -uy, ny = ux;
      const off = ((+B.x || 0) - (+A.x || 0)) * nx + ((+B.y || 0) - (+A.y || 0)) * ny, dist = Math.abs(off);
      const vao = dist - (num(A.profundidade, 0.91) + num(B.profundidade, 0.91)) / 2; if (vao < -0.02 || vao > 1.0) continue;   /* lado a lado: vão de até 1 m */
      const sA = 0, sB = ((+B.x || 0) - (+A.x || 0)) * ux + ((+B.y || 0) - (+A.y || 0)) * uy, LA = num(A.largura, 6), LB = num(B.largura, 6);
      const s0 = Math.max(sA - LA / 2, sB - LB / 2), s1 = Math.min(sA + LA / 2, sB + LB / 2); if (s1 - s0 < 0.1) continue;   /* precisam correr juntas */
      const sm = (s0 + s1) / 2, cx = (+A.x || 0) + ux * sm + nx * off / 2, cy = (+A.y || 0) + uy * sm + ny * off / 2, d = Math.hypot(cx - px, cy - py);
      if (!best || d < best.d) best = { a: A, b: B, x: cx, y: cy, ang: aa, comp: s1 - s0, vao: Math.max(0, vao), d };
    }
    return best;
  }
  const baseViga = (v) => (typeof v.elevacao === 'number' ? v.elevacao : 3.0);
  registrar('emenda-calha', {
    rotulo: 'Emenda entre viga-calhas (chapa dobrada em U / luva de emenda)', padrao: 'entre', semEmpilhar: true,
    modelos: {
      entre: { rotulo: 'Chapa dobrada em U entre duas viga-calhas lado a lado — corrida no comprimento (6 m), vão de 10 cm, abas de 8 cm, chapa 4,75 mm', info: 'Fica no vão entre uma viga-calha e a outra, ao longo do comprimento; "Encaixar" acha as duas vigas paralelas e ajusta comprimento, vão e altura', w: 6, d: 0.1095, h: 0.08, y0: 3.47, build: emendaCalha },
      interna: { rotulo: 'Luva de emenda interna (junta ponta com ponta) — chapa 6,3 mm no perfil do V, forra o canal e dobra sobre o topo, 20 cm, parafusos M12', w: 0.2, d: 0.91, h: 0.55, y0: 3.0, build: (P, c) => emendaCalha(P, Object.assign({}, c, { obj: Object.assign({}, c.obj, { emenda: Object.assign({ lado: 'interna', espChapa: 0.0063, parafusos: true }, c.obj.emenda || {}) }) })) },
      externa: { rotulo: 'Cinta de emenda externa (junta ponta com ponta) — chapa 6,3 mm por fora da calha, abaixo das abas, 20 cm, parafusos M12', w: 0.2, d: 0.91, h: 0.55, y0: 3.0, build: (P, c) => emendaCalha(P, Object.assign({}, c, { obj: Object.assign({}, c.obj, { emenda: Object.assign({ lado: 'externa', espChapa: 0.0063, parafusos: true }, c.obj.emenda || {}) }) })) },
    },
    painelExtra: (obj) => {
      const s = emCfg(obj), cm = (v) => +(v * 100).toFixed(2), U = s.lado === 'entre', t = +s.espChapa || 0.00475;
      let h = '<div class="map-panel-section"><div class="map-panel-section-title">🔩 Emenda entre viga-calhas</div>'
        + '<label class="map-panel-field" title="Chapa em U: no vão entre duas viga-calhas lado a lado, ao longo do comprimento. Luva/cinta: na junta ponta com ponta."><span>Peça</span><select id="em-lado">'
        + [['entre', 'Chapa em U entre as vigas (comprimento)'], ['interna', 'Luva interna (junta ponta com ponta)'], ['externa', 'Cinta externa (junta ponta com ponta)']].map(([v, tt]) => '<option value="' + v + '"' + (s.lado === v ? ' selected' : '') + '>' + tt + '</option>').join('') + '</select></label>'
        + campo('Espessura da chapa (mm)', 'em-esp', +(t * 1000).toFixed(2), ' min="1" max="30"', 'Chapa de aço — padrão 4,75 mm (3/16") no U, 6,3 mm (1/4") nas luvas');
      if (U) {
        h += campo('Vão interno do U (cm)', 'em-vao', cm(Math.max(0.002, num(obj.profundidade, 0.1095) - 2 * t)), ' min="0.5" max="100"', 'Largura do fundo do U por dentro — o vão entre as abas das duas viga-calhas. A Profundidade do objeto = vão + 2 × espessura.')
          + campo('Altura das abas do U (cm)', 'em-alt', cm(num(obj.altura, 0.08)), ' min="1" max="60"', 'Altura das dobras das pontas — padrão 8 cm, a espessura da aba de concreto da viga-calha (a Altura do objeto)')
          + '<label class="map-panel-field"><span>Abertura</span><select id="em-abert"><option value="cima"' + (s.abertura !== 'baixo' ? ' selected' : '') + '>U aberto para cima (calha entre as vigas)</option><option value="baixo"' + (s.abertura === 'baixo' ? ' selected' : '') + '>U invertido (tampa sobre o vão)</option></select></label>';
      } else {
        h += '<label class="map-panel-field" title="Dobra da chapa por cima do topo das paredes (e das abas)"><input type="checkbox" id="em-abas"' + (s.abasTopo ? ' checked' : '') + '> Dobra sobre o topo</label>'
          + '<label class="map-panel-field" title="Faixa de argamassa de 1 cm por fora da junta"><input type="checkbox" id="em-rej"' + (s.rejunte ? ' checked' : '') + '> Faixa de rejunte por fora</label>'
          + '<label class="map-panel-field"><input type="checkbox" id="em-paraf"' + (s.parafusos !== false ? ' checked' : '') + '> Parafusos</label>'
          + campo('Fileiras de parafusos', 'em-fil', s.fileiras, ' min="1" max="4" step="1"', 'Fileiras ao longo da viga — 2 = uma em cada viga, dos dois lados da junta')
          + '<label class="map-panel-field"><span>Tipo de seção</span><select id="em-tipo">' + [['V', 'Em "V" (trapézio)'], ['retangular', 'Retangular (U reto)'], ['semicircular', 'Semicircular (meia-cana)']].map(([v, tt]) => '<option value="' + v + '"' + (s.tipo === v ? ' selected' : '') + '>' + tt + '</option>').join('') + '</select></label>'
          + campo('Fundo do "V" (cm)', 'em-fundo', cm(s.fundo), ' min="5" max="200"')
          + campo('Espessura da parede da calha (cm)', 'em-pesp', cm(s.espessura), ' min="2" max="40"')
          + campo('Projeção no topo (cm)', 'em-proj', cm(s.projecao), ' min="0" max="60"')
          + campo('Espessura da projeção (cm)', 'em-projesp', cm(s.projEsp), ' min="2" max="40"');
      }
      h += '<label class="map-panel-field"><span>Acabamento</span><select id="em-acab"><option value="galvanizado"' + (s.acabamento !== 'ferrugem' ? ' selected' : '') + '>Aço (escuro)</option><option value="ferrugem"' + (s.acabamento === 'ferrugem' ? ' selected' : '') + '>Aço com ferrugem</option></select></label>'
        + '<button type="button" class="btn sm" id="em-encaixar" style="width:100%;margin-top:6px" title="' + (U ? 'Acha as duas viga-calhas paralelas mais perto e põe a chapa em U no vão entre elas: mesmo ângulo, comprimento do trecho em que correm juntas, vão = distância real entre as abas e topo no topo das vigas' : 'Pega a viga-calha mais perto, copia a seção dela e põe a luva na ponta (ou no meio da junta com a viga seguinte)') + '">🔗 ' + (U ? 'Encaixar entre as duas viga-calhas mais próximas' : 'Encaixar na junta da viga-calha mais próxima') + '</button>'
        + '<div style="font-size:11px;opacity:.75;margin-top:4px">' + (U ? 'Largura = comprimento da chapa ao longo das vigas; Profundidade = largura externa do U; Altura = altura das abas do U.' : 'Largura = comprimento da luva ao longo da viga; Profundidade e Altura = as da viga-calha.') + '</div></div>';
      return h;
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const map = ctx && ctx._map, vivo = () => ((map && map.objects) || []).find((o) => o.id === obj.id) || obj, s = () => emCfg(vivo());
      const up = (p, ex) => salvar(Object.assign({ emenda: Object.assign({}, s(), p) }, ex || {}));
      const toast = (m, warn) => { try { Utils.toast(m, warn ? { type: 'warn' } : { duration: 2800 }); } catch (e) { /* ignora */ } };
      panel.querySelector('#em-lado')?.addEventListener('change', (e) => {
        const l = ['entre', 'interna', 'externa'].includes(e.target.value) ? e.target.value : 'entre', m = window.ObjDet.REG['emenda-calha'].modelos[l];
        const ex = { modelo: l }; if (l === 'entre' || s().lado === 'entre') Object.assign(ex, { largura: m.w, profundidade: m.d, altura: m.h });
        up({ lado: l, espChapa: l === 'entre' ? 0.00475 : 0.0063, parafusos: l !== 'entre' }, ex);
      });
      ligarNum(panel, 'em-esp', (v) => { const t0 = +s().espChapa || 0.00475, t1 = Math.max(0.001, Math.min(0.03, v / 1000)), ex = s().lado === 'entre' ? { profundidade: +(num(vivo().profundidade, 0.1095) - 2 * t0 + 2 * t1).toFixed(5) } : {}; up({ espChapa: t1 }, ex); });
      ligarNum(panel, 'em-vao', (v) => up({}, { profundidade: +(Math.max(0.005, v / 100) + 2 * (+s().espChapa || 0.00475)).toFixed(5) }));
      ligarNum(panel, 'em-alt', (v) => { const o = vivo(), h0 = num(o.altura, 0.08), h1 = Math.max(0.01, v / 100), ex = { altura: h1 }; if (typeof o.elevacao === 'number') ex.elevacao = +(o.elevacao + h0 - h1).toFixed(4); up({}, ex); });   /* o topo fica onde estava */
      panel.querySelector('#em-abert')?.addEventListener('change', (e) => up({ abertura: e.target.value === 'baixo' ? 'baixo' : 'cima' }));
      panel.querySelector('#em-abas')?.addEventListener('change', (e) => up({ abasTopo: e.target.checked }));
      panel.querySelector('#em-rej')?.addEventListener('change', (e) => up({ rejunte: e.target.checked }));
      panel.querySelector('#em-paraf')?.addEventListener('change', (e) => up({ parafusos: e.target.checked }));
      ligarNum(panel, 'em-fil', (v) => up({ fileiras: Math.max(1, Math.min(4, Math.round(v))) }));
      panel.querySelector('#em-acab')?.addEventListener('change', (e) => up({ acabamento: e.target.value === 'ferrugem' ? 'ferrugem' : 'galvanizado' }));
      panel.querySelector('#em-tipo')?.addEventListener('change', (e) => up({ tipo: e.target.value }));
      ligarNum(panel, 'em-fundo', (v) => up({ fundo: Math.max(0.05, v / 100) }));
      ligarNum(panel, 'em-pesp', (v) => up({ espessura: Math.max(0.02, v / 100) }));
      ligarNum(panel, 'em-proj', (v) => { const p0 = +s().projecao || 0, p1 = Math.max(0, v / 100), D0 = num(vivo().profundidade, 0.91); up({ projecao: p1 }, { profundidade: +(D0 - 2 * p0 + 2 * p1).toFixed(4) }); });
      ligarNum(panel, 'em-projesp', (v) => up({ projEsp: Math.max(0.02, v / 100) }));
      panel.querySelector('#em-encaixar')?.addEventListener('click', () => {
        const o = vivo(), c = s();
        if (c.lado === 'entre') {
          const j = vaoEntreVigasCalha(map, o);
          if (!j) { toast('Não achei duas viga-calhas lado a lado (paralelas, no mesmo andar, com até 1 m de vão) para pôr a chapa em U.', true); return; }
          const t = +c.espChapa || 0.00475, hU = num(o.altura, 0.08), topo = Math.max(baseViga(j.a) + num(j.a.altura, 0.55), baseViga(j.b) + num(j.b.altura, 0.55));
          const vao = Math.max(0.005, j.vao), patch = { emenda: c, largura: +j.comp.toFixed(4), profundidade: +(vao + 2 * t).toFixed(5), angulo: j.ang, x: +j.x.toFixed(4), y: +j.y.toFixed(4), piso: j.a.piso || 0, elevacao: +(topo - hU).toFixed(4), semY0: true, _odElevPadrao: false };
          salvar(patch);
          toast('🔩 Chapa em U entre "' + (j.a.nome || 'viga-calha') + '" e "' + (j.b.nome || 'viga-calha') + '": ' + j.comp.toFixed(2).replace('.', ',') + ' m de comprimento, vão de ' + (vao * 100).toFixed(1).replace('.', ',') + ' cm' + (j.vao < 0.005 ? ' (as vigas encostam: vão mínimo)' : '') + '.');
          return;
        }
        const b = vigaCalhaMaisPerto(map, o);
        if (!b) { toast('Não há viga-calha no mapa para encaixar a emenda.', true); return; }
        const v = b.v, vc = vcCfg(v), patch = { emenda: Object.assign({}, c, { tipo: vc.tipo, fundo: vc.fundo, espessura: vc.espessura, projecao: +vc.projecao || 0, projEsp: +vc.projEsp || 0.08 }), profundidade: num(v.profundidade, 0.91), altura: num(v.altura, 0.55), angulo: +v.angulo || 0, x: +b.x.toFixed(4), y: +b.y.toFixed(4), piso: v.piso || 0 };
        const jj = juntaVigaCalha(map, b); if (jj) { patch.x = +jj.x.toFixed(4); patch.y = +jj.y.toFixed(4); }
        if (typeof v.elevacao === 'number') patch.elevacao = v.elevacao;
        ['semY0', '_odElevPadrao'].forEach((k) => { if (v[k] != null) patch[k] = v[k]; });
        salvar(patch);
        toast('🔩 Luva encaixada ' + (jj ? 'na junta de "' + (v.nome || 'viga-calha') + '" com "' + (jj.v.nome || 'viga-calha') + '"' : 'na ponta de "' + (v.nome || 'viga-calha') + '"') + '.');
      });
    },
  });

  const ICONES = {
    'viga-calha': '<path d="M2 7h20l-6 9H8z"/><path d="M6 7v10M12 7v10M18 7v10" opacity=".5"/>',
    'abobada-berco': '<path d="M3 19V12a9 7 0 0 1 18 0v7"/><path d="M6 19v-7a6 4.5 0 0 1 12 0v7"/>',
    'viga-parapeito': '<rect x="2" y="5" width="20" height="9" rx="1"/><path d="M2 10h20M12 14v5"/>',
    'cupula-fechamento': '<path d="M3 18v-5a9 8 0 0 1 9-8h0a7 7 0 0 1 7 7v6"/><path d="M12 5v13M3 13h16" opacity=".5"/>',   /* [224ª] */
    'emenda-calha': '<path d="M1 6l5 9h3l2-9M23 6l-5 9h-3l-2-9" opacity=".45"/><path d="M10.5 6v5h3V6"/>',   /* [245ª] */
    'pingadeira': '<path d="M2 10h20v3H2z"/><path d="M4 13v8M20 13v8M5 10V3M19 10V3" opacity=".55"/><path d="M3 13l-1 1M21 13l1 1"/>',   /* [244ª] */
  };
  const COR = { 'viga-calha': 0xa7a9a8, 'abobada-berco': 0xa7a9a8, 'viga-parapeito': 0xa7a9a8, 'cupula-fechamento': 0xb4521f, pingadeira: 0xa7a9a8, 'emenda-calha': 0x6f757b };
  Object.keys(ICONES).forEach((tipo) => {
    const def = window.ObjDet.REG[tipo], m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: 'estrutura', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: COR[tipo] }, icone: ICONES[tipo], build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'estrutura');
    registrar(tipo, def);   /* de novo, depois do InfraTipos (mesma ordem do od-instalacoes) */
  });
  window.ODEstruturaConcreto = { vcCfg, abCfg, vpCfg, cfCfg, pgCfg, emCfg, curvaInterna, paredeMaisPerto, vigaCalhaMaisPerto, juntaVigaCalha, vaoEntreVigasCalha };
})();
