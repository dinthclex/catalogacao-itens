/* =====================================================================================================================
 * js/objetos/od-tuneladora.js — [247ª rodada, 15/10/2026] TUNELADORA ("TATUZÃO", TBM — Tunnel Boring Machine) (tipo 'tuneladora',
 * window.Tuneladora).
 *
 * Pedido: "Se tiver que passar por dentro de uma montanha, usam uma tuneladora (isto deve ser um novo objeto)."
 *   • MÁQUINA: escudo de aço em 3 seções (frontal amarelo, intermediário e cauda) com anéis de reforço; CABEÇA DE CORTE circular na frente
 *     (disco, 6 raios, cortadores de disco em anéis, cone central e aberturas de descarga) que GIRA no eixo da escavação; atrás, o GANTRY
 *     (trem de apoio) com pórticos sobre trilhos, equipamentos (transformador, tanques de argamassa, bombas), correia transportadora do
 *     material escavado no topo e o duto de ventilação; anéis de concreto (aduelas) saindo da cauda.
 *   • NO CATÁLOGO ('Objetos da cidade'): modelos "metrô/ferrovia" (Ø 7,4 m) e "rodoviária" (Ø 15 m); a cabeça gira sozinha no 3D (painel:
 *     "Cabeça de corte girando" → obj.ligado).
 *   • NA OBRA: a Construtora viária (js/objetos/od-construtora-viaria.js) e a Operadora ferroviária (js/objetos/od-operadora.js) criam uma
 *     instância de execução (Tuneladora.criar) no emboque do túnel — trecho do traçado marcado 'subsolo' ou que fura um terreno — e a
 *     avançam pelo traçado; a cada avanço o túnel revestido (anéis) aparece atrás dela (Tracado.tunel3D até obra.tunel).
 * Eixo local: +X = sentido da escavação (face da cabeça em x = xFrente), eixo do escudo a D/2 do chão.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Monta a tuneladora num coletor de peças (ObjDet.Pecas).
   *  opc = { D (diâmetro, m), xFrente (x da face da cabeça), Lg (comprimento do gantry; 0 = sem gantry), yPiso (y local onde o gantry roda;
   *  padrão 0), girar (cabeça gira sozinha no catálogo), aneis (mostra aduelas saindo da cauda) }. Devolve { R, Ls, Lg, comprimento }. */
  function montar(P, K, opc) {
    opc = opc || {};
    const D = cl(+opc.D || 7.4, 2, 20), R = D / 2, xF = +opc.xFrente || 0, Ls = Math.max(8, D * 1.1), Lg = opc.Lg == null ? Math.max(28, D * 3.6) : Math.max(0, +opc.Lg), yP = +opc.yPiso || 0;
    const amarelo = K.pintado(0xf2b705), aco = K.metal(0x8a9099, 0.42), escuro = K.metal(0x3a3f47, 0.5), verde = K.pintado(0x2f7d4f), vermelho = K.pintado(0xb83227), branco = K.pintado(0xeef0f2), borr = K.borracha(), conc = K.pintado(0xa8a9a6);
    const xs0 = xF - 0.95;   /* início do escudo (logo atrás da cabeça) */
    /* escudo: frontal (amarelo), intermediário e cauda (aço), levemente cônico, com anéis de reforço nas juntas */
    P.cilDeitado(R * 0.995, Ls * 0.42, 'x', xs0 - Ls * 0.21, R, 0, amarelo, { seg: 40 });
    P.cilDeitado(R * 0.985, Ls * 0.33, 'x', xs0 - Ls * 0.585, R, 0, aco, { seg: 40 });
    P.cilDeitado(R * 0.975, Ls * 0.25, 'x', xs0 - Ls * 0.875, R, 0, aco, { seg: 40 });
    [xs0 - 0.05, xs0 - Ls * 0.42, xs0 - Ls * 0.75].forEach((x) => P.toro(R * 0.995, Math.max(0.06, D * 0.012), x, R, 0, escuro, { ry: Math.PI / 2, seg: 40 }));
    /* faixa de identificação e escotilhas no escudo frontal */
    [-1, 1].forEach((sg) => { P.caixa(Ls * 0.3, D * 0.07, 0.04, xs0 - Ls * 0.2, R + R * 0.55, sg * R * 0.84, verde, { rx: sg * 0.58 }); P.cilDeitado(D * 0.06, 0.2, 'z', xs0 - Ls * 0.32, R, sg * R * 0.985, escuro); });   /* [378ª] escotilha rente ao casco (estava 38 cm para fora dele) */
    P.cilDeitado(R * 0.5, 0.34, 'x', xF - 0.88, R, 0, escuro, { seg: 24 });   /* rolamento principal: liga a cabeça ao escudo */
    /* CABEÇA DE CORTE (grupo próprio: gira no eixo X) */
    P.sub(xF - 0.45, R, 0, { parte: 'cabeca', gira: opc.girar ? { eixo: 'x', vel: 0.45 } : null }, (Q) => {
      Q.cilDeitado(R * 0.985, 0.7, 'x', 0, 0, 0, escuro, { seg: 40 });
      for (let k = 0; k < 3; k++) Q.caixa(0.36, R * 1.94, Math.max(0.35, D * 0.07), 0.45, 0, 0, amarelo, { rx: k * Math.PI / 3 });   /* 6 raios */
      Q.toro(R * 0.62, Math.max(0.08, D * 0.018), 0.42, 0, 0, amarelo, { ry: Math.PI / 2, seg: 32 });
      for (let k = 0; k < 6; k++) {   /* aberturas de descarga entre os raios */
        const a = (k + 0.5) * TAU / 6; Q.caixa(0.12, R * 0.34, Math.max(0.3, D * 0.06), 0.36, Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, K.pintado(0x111316), { rx: a });
      }
      const nR = Math.max(3, Math.round(D / 1.6));
      for (let k = 0; k < 6; k++) for (let j = 1; j <= nR; j++) {   /* cortadores de disco ao longo de cada raio */
        const a = k * TAU / 6 + (j % 2 ? 0.06 : -0.06), r = R * (0.12 + 0.84 * j / nR); Q.cilDeitado(Math.max(0.1, D * 0.022), 0.16, 'x', 0.7, Math.cos(a) * r, Math.sin(a) * r, aco, { seg: 10 });
      }
      Q.cil(0, Math.max(0.35, D * 0.07), Math.max(0.5, D * 0.1), 0.82, 0, 0, aco, { rz: -Math.PI / 2, seg: 16 });   /* cone central */
    });
    /* aduelas (anéis de concreto) saindo da cauda */
    const xT = xs0 - Ls;
    if (opc.aneis) for (let k = 0; k < 3; k++) { const x = xT - 0.75 - k * 1.5; P.torno([[R * 0.88, 0], [R * 0.93, 0], [R * 0.93, 1.5], [R * 0.88, 1.5], [R * 0.88, 0]], x + 0.78, R, 0, conc, { rz: Math.PI / 2, seg: 40 });   /* [378ª] com espessura: a aduela era uma casca só de fora e sumia vista por trás */ P.toro(R * 0.93, 0.05, x - 0.73, R, 0, K.pintado(0x6f7174), { ry: Math.PI / 2, seg: 40 }); }
    /* GANTRY (trem de apoio) sobre trilhos */
    if (Lg > 0) {
      const gw = Math.min(D * 0.62, 6.4), gh = Math.min(D * 0.58, 5.4), x0 = xT - (opc.aneis ? 4.6 : 0.6), nC = Math.max(1, Math.round(Lg / 9)), Lc = Lg / nC;
      [-1, 1].forEach((sg) => P.caixa(Lg + Ls * 0.6, 0.12, 0.08, x0 - Lg / 2 + Ls * 0.3, yP + 0.06, sg * gw / 2, aco));   /* trilhos */
      for (let i = 0; i < nC; i++) {
        const xc = x0 - Lc / 2 - i * Lc, yD = yP + gh * 0.55;
        [-1, 1].forEach((sg) => {
          P.caixa(Lc - 0.4, 0.26, 0.26, xc, yP + 0.55, sg * gw / 2, amarelo); P.caixa(Lc - 0.4, 0.26, 0.26, xc, yP + gh, sg * gw / 2, amarelo);
          [-1, 1].forEach((sx) => { const x = xc + sx * (Lc / 2 - 0.5); P.caixa(0.26, gh, 0.26, x, yP + gh / 2, sg * gw / 2, amarelo); P.cilDeitado(0.32, 0.2, 'z', x, yP + 0.32, sg * gw / 2, escuro, { seg: 12 }); });
          P.caixa(Lc - 0.6, 0.05, 0.05, xc, yD + 1.05, sg * (gw / 2 - 0.15), K.pintado(0xf97316));   /* guarda-corpo */
        });
        P.caixa(Lc - 0.4, 0.12, gw - 0.2, xc, yD, 0, aco);   /* piso do vagão */
        const eq = i % 3;
        if (eq === 0) { P.caixa(2.2, 1.5, gw * 0.42, xc - Lc * 0.2, yD + 0.81, -gw * 0.22, verde); P.caixa(1.4, 1.1, gw * 0.3, xc + Lc * 0.22, yD + 0.61, gw * 0.24, vermelho); }   /* transformador e bombas */
        else if (eq === 1) { const rq = Math.min(0.75, gw * 0.13); [-1, 1].forEach((sg) => { P.cilDeitado(rq, Lc * 0.55, 'x', xc, yD + 0.1 + rq, sg * gw * 0.2, branco, { seg: 16 }); [-1, 1].forEach((sx) => P.caixa(0.2, rq * 0.6, rq * 1.5, xc + sx * Lc * 0.18, yD + 0.06 + rq * 0.3, sg * gw * 0.2, escuro)); }); }   /* [378ª] nos berços */    /* tanques de argamassa */
        else { P.caixa(Lc * 0.5, 1.9, gw * 0.5, xc, yD + 1.0, 0, K.pintado(0x64748b)); P.caixa(Lc * 0.5 + 0.04, 0.5, 0.04, xc, yD + 1.4, gw * 0.25 + 0.02, K.vidro ? K.vidro(0x9ec5d8, 0.5) : branco); }   /* cabine de comando */
        P.cilDeitado(0.16, gw - 0.2, 'z', xc, yP + gh + 0.2, 0, escuro, { seg: 8 });   /* rolete da correia */
        { const rd = Math.min(0.55, D * 0.07); [-0.3, 0.3].forEach((u) => { P.caixa(0.14, 0.14, gw, xc + Lc * u, yP + gh + 0.2, 0, amarelo); P.caixa(0.1, 0.87 - rd, 0.1, xc + Lc * u, yP + gh + 0.25 + (0.87 - rd) / 2, gw * 0.28, amarelo); }); }   /* [378ª] travessas e pés do duto de ventilação (pairava sobre o vagão) */
      }
      P.caixa(Lg + Ls * 0.7, 0.16, Math.min(1.1, gw * 0.2), x0 - Lg / 2 + Ls * 0.35, yP + gh + 0.4, 0, borr);   /* correia transportadora */
      P.cilDeitado(Math.min(0.55, D * 0.07), Lg, 'x', x0 - Lg / 2, yP + gh + 1.1, gw * 0.28, K.pintado(0xf5d90a), { seg: 14 });   /* duto de ventilação */
      for (let x = x0 - 4; x > x0 - Lg; x -= 9) { P.caixa(0.6, 0.08, 0.3, x, yP + gh - 0.18, 0, K.emissor ? K.emissor(0xfff3c4, 1.5) : branco); [-0.25, 0.25].forEach((d) => P.cil(0.012, 0.012, 0.47, x + d, yP + gh + 0.09, 0, K.metal(0x6b7280, 0.5), { seg: 5 })); }   /* luzes — [378ª] penduradas na correia transportadora */
    }
    return { R, Ls, Lg, comprimento: (xF + 0.1) - (xT - (Lg > 0 ? Lg + (opc.aneis ? 4.6 : 0.6) : 0)) };
  }

  /* ─────────────────────────── instância de execução (obra) ─────────────────────────── */
  /** Cria uma tuneladora solta na cena (para as construtoras). opc = { D, cc (altura do eixo sobre a pista), Lg }.
   *  colocar(x, yPista, z, ang): face da cabeça em (x, z), sentido ang (atan2(dz, dx)); o eixo fica cc acima da pista. */
  function criar(eng, opc) {
    opc = opc || {}; if (!eng || !eng.THREE || !OD.kit || !OD.Pecas) return null;
    const T = eng.THREE, K = OD.kit(eng, false), P = new OD.Pecas(T, K), D = cl(+opc.D || 7.4, 2, 20), R = D / 2, cc = opc.cc == null ? R : +opc.cc;
    const info = montar(P, K, { D, xFrente: 0, Lg: opc.Lg, yPiso: R - cc, aneis: false });
    const g = new T.Group(); P.finalizar(g); g.userData.tuneladoraGrupo = true; g.name = 'tuneladoraGrupo';
    let cab = null; g.traverse((x) => { if (x.userData && x.userData.parte === 'cabeca') cab = x; });
    eng.scene.add(g);
    return {
      g, cab, D, R, cc, info,
      colocar(x, yPista, z, ang) { g.position.set(x, yPista + cc - R, z); g.rotation.y = -(ang || 0); },
      girar(dt, vel) { if (cab) cab.rotation.x += (vel == null ? 0.6 : vel) * Math.min(dt || 0.016, 0.1); },
      dispose() { if (g.parent) g.parent.remove(g); g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); },
    };
  }

  /* ─────────────────────────── objeto do catálogo ─────────────────────────── */
  function build(P, c) {
    const D = Math.max(2, Math.min(c.D, c.H)), info = montar(P, c.K, { D, xFrente: c.W / 2 - 0.1, Lg: Math.max(0, c.W - Math.max(8, D * 1.1) - 6), girar: true, aneis: true });
    void info;
  }
  function painel(obj) {
    return '<div class="map-panel-section"><div class="map-panel-section-title">🐛 Tuneladora (tatuzão)</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="tbm-gira"' + (obj.ligado !== false ? ' checked' : '') + ' style="width:auto"> <span>Cabeça de corte girando</span></label>'
      + '<div style="font-size:11px;opacity:.75">Escudo de aço, cabeça de corte com cortadores de disco, aduelas (anéis de concreto) saindo da cauda e gantry com correia transportadora. Nas obras desenhadas pelo cabeçalho do 2D (planta de planejamento), a Construtora viária e a Operadora ferroviária trazem uma tuneladora até a boca de cada túnel (trecho em ⛏️ subsolo ou que fura um terreno) e ela avança anel a anel.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) { const el = panel.querySelector('#tbm-gira'); if (el) el.addEventListener('change', () => salvar({ ligado: el.checked })); }
  const ICONE = '<circle cx="7" cy="12" r="5"/><path d="M7 7v10M2 12h10M12 9h10v6H12"/><path d="M15 15v3M19 15v3"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('tuneladora', { rotulo: 'Tuneladora (tatuzão, TBM) — escava túneis de metrô, ferrovia e rodovia', categoria: 'cidade', especial: true, perfil: { w: 46, d: 7.6, h: 7.6, y0: 0, color: 0xf2b705 }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('tuneladora', 'cidade');
  OD.registrar('tuneladora', { rotulo: 'Tuneladora (tatuzão)', padrao: 'metro', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    metro: { rotulo: 'Tuneladora de metrô/ferrovia Ø 7,4 m — escudo, cabeça de corte giratória, aduelas e gantry de 36 m', w: 46, d: 7.6, h: 7.6, build, colisores: (W, D) => [[0, 0, W, D, D]] },
    rodoviaria: { rotulo: 'Tuneladora rodoviária Ø 15 m — túnel de 2 faixas, gantry de 54 m', w: 72, d: 15.2, h: 15.2, build, colisores: (W, D) => [[0, 0, W, D, D]] },
  } });
  window.Tuneladora = { montar, criar };
})();
