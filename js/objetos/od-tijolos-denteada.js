/* =====================================================================================================================
 * js/objetos/od-tijolos-denteada.js — [280ª rodada, 23/10/2026] PAREDE DE TIJOLOS (assentados um a um) COM JUNTA DENTEADA NAS QUINAS
 * + JUNTA DENTEADA NOS PILARES COM REVESTIMENTO DE TIJOLO
 *
 * Pedido: "Parede de tijolos: em uma quina, poder definir se é junta denteada, de modo que os tijolos fiquem saltados. Em pilares com
 * revestimento de tijolos deve ser possível fazer isto." (foto: parede de tijolo à vista encostada num pilar de concreto, com os tijolos da
 * ponta alternadamente saltados — a "espera" em dente).
 *
 *  • 'parede-tijolo': tijolos de verdade (cada um com cor própria, junta de argamassa de 1 cm recuada), aparelho CORRIDO (meia vez,
 *    juntas desencontradas) ou EMPILHADO; tijolo maciço 19 × 9 × 5,7 cm, baiano 19 × 9 × 14 cm e bloco de concreto 39 × 14 × 19 cm.
 *    Cada EXTREMIDADE (esquerda/direita) escolhe: reta (tijolos cortados no prumo), DENTEADA (fiadas alternadas saltam meio tijolo — a
 *    "espera" para amarrar outra parede ou encostar no pilar) ou QUINA AMARRADA (fiadas alternadas avançam a espessura da parede que chega,
 *    trançando com ela); a FASE (fiadas pares ou ímpares) permite encaixar as duas paredes da quina uma na outra. Saliência configurável.
 *  • PILAR com revestimento "Tijolo aparente": nova opção "Junta denteada nas quinas" — nas 4 arestas verticais, fiada sim, fiada não, um
 *    tijolo salta para fora alternando a face (x / z), como na foto; saliência e faces (todas ou só algumas quinas) configuráveis.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa;
  const TIJ = {
    macico: { rot: 'Tijolo maciço 19 × 9 × 5,7 cm', L: 0.19, h: 0.057, e: 0.09, cores: ['#a8532f', '#b5603a', '#9a4a2a', '#b86b45', '#8f4326'] },
    baiano: { rot: 'Tijolo baiano 19 × 9 × 14 cm (furos à vista nas pontas)', L: 0.19, h: 0.14, e: 0.09, cores: ['#c4683e', '#b85f37', '#cf7449'] },
    bloco: { rot: 'Bloco de concreto 39 × 14 × 19 cm', L: 0.39, h: 0.19, e: 0.14, cores: ['#9ca3a8', '#8f969b', '#a7aeb3'] },
  };
  const PAD = { tipo: 'macico', aparelho: 'corrido', junta: 0.01, esq: 'reta', dir: 'denteada', faseEsq: 1, faseDir: 1, saliencia: 0, argamassa: '#c9c1b2', argDente: false, render: 'tijolos' };   /* [282ª] argDente: argamassa em cima dos dentes (padrão: não); render: 'tijolos' (um a um) | 'textura' (parede inteira com textura, dentes só nas pontas) */
  const cfg = (o) => Object.assign({}, PAD, (o && o.tijolo280) || {});
  function texTijolo(K, cor, k) { return K.textura('tij280_' + cor + k, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '50,18,8' : '235,180,140') + ',' + Math.random() * 0.16 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); } }, 64, 32, { roughness: 0.9 }); }
  /** extremidade de uma fiada: deslocamento da ponta além do prumo (x) para a fiada i */
  function ponta(modo, fase, i, B, s, D) { if (modo === 'reta') return 0; const salta = (i % 2) === (fase ? 1 : 0); if (!salta) return 0; return modo === 'amarrada' ? D : (s.saliencia > 0 ? s.saliencia : B.L / 2 + s.junta / 2); }
  function parede(P, c) {
    const { K, W, H, D } = c, s = cfg(c.obj), B = TIJ[s.tipo] || TIJ.macico, j = s.junta, ch = B.h + j, nF = Math.max(1, Math.floor((H + j * 0.5) / ch)), mats = B.cores.map((cor, k) => texTijolo(K, cor, k));
    const arg = K.plastico(s.argamassa, 0.95), e = Math.min(D, B.e);
    if (s.render === 'textura') { paredeTextura(P, c, s, B, nF, ch, e); return; }   /* [282ª] */
    /* núcleo de argamassa (as juntas aparecem recuadas 6 mm). [282ª] z-fighting: o topo ficava no MESMO plano do topo da última fiada e a
       base no plano do chão/base dos tijolos — agora começa 2 mm acima e termina 3 mm abaixo (as faces nunca coincidem) */
    P.caixa(W - 0.004, nF * ch - j - 0.005, e - 0.012, 0, 0.002 + (nF * ch - j - 0.005) / 2, 0, arg);
    let rr = 1; const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
    for (let i = 0; i < nF; i++) {
      const y = i * ch + B.h / 2, xe = -W / 2 - ponta(s.esq, s.faseEsq, i, B, s, D), xd = W / 2 + ponta(s.dir, s.faseDir, i, B, s, D), off = s.aparelho === 'corrido' && (i % 2) ? (B.L + j) / 2 : 0;
      /* [281ª] "o objetivo da junta denteada é que fique como se fosse um único tijolo em cada dente": as fiadas são preenchidas A PARTIR DAS
         PONTAS denteadas/amarradas com tijolos INTEIROS (o dente é sempre um tijolo inteiro, com a textura de tijolo em todas as faces); o tijolo
         cortado (se houver) fica no meio da fiada. Ponta reta: corte no prumo, como antes. */
      const pe = s.esq !== 'reta', pd = s.dir !== 'reta', passo = B.L + j, tij = (a, b) => { if (b - a < 0.01) return; P.caixa(b - a, B.h, e, (a + b) / 2, y, 0, mats[(rnd() * mats.length) | 0], { tinta: false }); };
      if (!pe && !pd) {
        let x = -W / 2 - off; while (x > xe) x -= passo;
        for (; x < xd; x += passo) tij(Math.max(x, xe), Math.min(x + B.L, xd));
      } else if (pe && !pd) {
        for (let x = xe; x < xd; x += passo) tij(x, Math.min(x + B.L, xd));
      } else if (!pe && pd) {
        for (let x = xd; x > xe; x -= passo) tij(Math.max(x - B.L, xe), x);
      } else {
        const tot = xd - xe, nInt = Math.floor((tot + j) / passo), sobra = tot - (nInt * passo - j);
        const nE = Math.ceil(nInt / 2), nD = nInt - nE;
        let x = xe; for (let k = 0; k < nE; k++, x += passo) tij(x, x + B.L);
        /* [283ª] "Fase (dir.) — fiadas ímpares saltam: ainda fica um cimento na parte de dentro dos dentes": quando a sobra do meio era menor
           que junta + 1 cm, o tijolo de sobra não entrava e o cursor NÃO andava — os tijolos da direita acabavam até 2 cm antes da ponta e o
           núcleo de argamassa aparecia dentro do vão entre os dentes. Agora a sobra pequena só alarga a junta do meio. */
        if (sobra > j + 0.01) tij(x, x + sobra - j);
        x += Math.max(0, sobra);
        for (let k = 0; k < nD; k++, x += passo) tij(x, Math.min(x + B.L, xd));
      }
      /* argamassa em cima dos dentes (fora do núcleo). [282ª] "o cimento em cima de cada tijolo na parte dentada deve ser opcional, desativado
         por padrão" e "não deve ter cimento em cima da fileira de cima": só com s.argDente e nunca na última fiada */
      if (!s.argDente || i === nF - 1) continue;
      if (xe < -W / 2 - 0.001) P.caixa(-W / 2 - xe, j, e - 0.012, (xe - W / 2) / 2, i * ch + B.h + j / 2, 0, arg);
      if (xd > W / 2 + 0.001) P.caixa(xd - W / 2, j, e - 0.012, (xd + W / 2) / 2, i * ch + B.h + j / 2, 0, arg);
    }
    if (s.tipo === 'baiano') { /* furos à vista nas pontas retas */ }
  }
  /* ═════════ [282ª] PAREDE COM UMA TEXTURA SÓ (dentes apenas nas extremidades) ═════════
     Pedido: "Deve haver a opção de a parede toda ter uma textura e as superfícies dos dentes somente nas extremidades." Cada fiada é UMA caixa
     (fileira inteira, de ponta a ponta), com a textura de tijolo + junta mapeada em METROS no mundo (as fiadas e as juntas verticais caem no
     lugar certo em qualquer largura); a fase do aparelho é escolhida para que o tijolo do dente (ponta denteada/amarrada) seja um tijolo INTEIRO
     da textura. As faces de cima/baixo e as cabeceiras amostram a faixa do tijolo (ou da junta) da própria fiada; faces internas (entre fiadas e
     entre a fileira e o dente) não são geradas — nada coplanar, nada de z-fighting. 6 faces por fiada em vez de ≈ 10 tijolos por fiada. */
  function texParede(K, s, B, pitch, ch, nCol) {
    const chave = 'tij282_' + s.tipo + s.aparelho + s.argamassa + B.L + '_' + B.h + '_' + s.junta, W = 1024, H = Math.max(32, Math.min(1024, Math.round(W * 2 * ch / (pitch * nCol))));
    return K.textura(chave, (g, w, h) => {
      g.fillStyle = s.argamassa; g.fillRect(0, 0, w, h);
      for (let q = 0; q < 900; q++) { g.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.06 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }   /* areia da argamassa */
      const px = w / (pitch * nCol), bw = B.L * px, bh = B.h * px * (h / (px * 2 * ch));
      let rr = 3; const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
      [0, 1].forEach((r) => {
        const yTop = r === 0 ? h - bh : h * (1 - (ch + B.h) / (2 * ch)), off = r === 1 && s.aparelho === 'corrido' ? pitch / 2 * px : 0;
        for (let k = -1; k <= nCol; k++) {
          const x0 = off + k * pitch * px; if (x0 > w || x0 + bw < 0) continue;
          g.fillStyle = B.cores[(rnd() * B.cores.length) | 0]; g.fillRect(x0, yTop, bw, bh);
          for (let q = 0; q < 90; q++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '50,18,8' : '235,180,140') + ',' + rnd() * 0.16 + ')'; g.fillRect(x0 + rnd() * bw, yTop + rnd() * bh, 1 + rnd() * 4, 1 + rnd() * 2); }
          g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x0, yTop, bw, bh * 0.16);
        }
      });
    }, W, H, { roughness: 0.9 });
  }
  function paredeTextura(P, c, s, B, nF, ch, e) {
    const { K, W, D } = c, T = c.T, j = s.junta, pitch = B.L + j, nCol = 4, tw = pitch * nCol, mat = texParede(K, s, B, pitch, ch, nCol);
    const offRow = (i) => (s.aparelho === 'corrido' && (i % 2) ? pitch / 2 : 0);
    const salta = (fase, i) => (i % 2) === (fase ? 1 : 0);
    /* fase do aparelho: o dente da direita (ou da esquerda) é um tijolo inteiro */
    let base = -W / 2;
    if (s.dir !== 'reta') { const i = salta(s.faseDir, 0) ? 0 : 1; base = W / 2 + ponta(s.dir, s.faseDir, i, B, s, D) - B.L - offRow(i); }
    else if (s.esq !== 'reta') { const i = salta(s.faseEsq, 0) ? 0 : 1; base = -W / 2 - ponta(s.esq, s.faseEsq, i, B, s, D) - offRow(i); }
    const pos = [], nor = [], uv = [], U = (x) => (x - base) / tw, V = (y) => y / (2 * ch);
    const quad = (a, b, cc, d, n, uvs) => { [a, b, cc, a, cc, d].forEach((p, k) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); const t = uvs[[0, 1, 2, 0, 2, 3][k]]; uv.push(t[0], t[1]); }); };
    const z0 = -e / 2, z1 = e / 2;
    /* uma caixa [xa, xb] × [ya, yb] da fiada i; f = faces { fr, tr, cima, baixo, esq, dir }; vCima = v da faixa amostrada na face de cima */
    function caixa(xa, xb, ya, yb, i, f, vCima) {
      if (xb - xa < 0.00005) return;
      const vB = V(i * ch + B.h / 2), dz = (z) => z * 0.25 / (2 * ch);
      if (f.fr) quad([xa, ya, z1], [xb, ya, z1], [xb, yb, z1], [xa, yb, z1], [0, 0, 1], [[U(xa), V(ya)], [U(xb), V(ya)], [U(xb), V(yb)], [U(xa), V(yb)]]);
      if (f.tr) quad([xb, ya, z0], [xa, ya, z0], [xa, yb, z0], [xb, yb, z0], [0, 0, -1], [[U(xb), V(ya)], [U(xa), V(ya)], [U(xa), V(yb)], [U(xb), V(yb)]]);
      if (f.cima) { const v = vCima; quad([xa, yb, z1], [xb, yb, z1], [xb, yb, z0], [xa, yb, z0], [0, 1, 0], [[U(xa), v + dz(z1)], [U(xb), v + dz(z1)], [U(xb), v + dz(z0)], [U(xa), v + dz(z0)]]); }
      if (f.baixo) quad([xa, ya, z0], [xb, ya, z0], [xb, ya, z1], [xa, ya, z1], [0, -1, 0], [[U(xa), vB + dz(z0)], [U(xb), vB + dz(z0)], [U(xb), vB + dz(z1)], [U(xa), vB + dz(z1)]]);
      const ponta = (x, sg) => { const xs = (z) => x - sg * (0.012 + (sg > 0 ? z1 - z : z - z0)); return (z, y) => [U(xs(z)), V(y)]; };
      if (f.esq) { const m = ponta(xa, -1); quad([xa, ya, z0], [xa, ya, z1], [xa, yb, z1], [xa, yb, z0], [-1, 0, 0], [m(z0, ya), m(z1, ya), m(z1, yb), m(z0, yb)]); }
      if (f.dir) { const m = ponta(xb, 1); quad([xb, ya, z1], [xb, ya, z0], [xb, yb, z0], [xb, yb, z1], [1, 0, 0], [m(z1, ya), m(z0, ya), m(z0, yb), m(z1, yb)]); }
    }
    for (let i = 0; i < nF; i++) {
      const topo = i === nF - 1, y0 = i * ch, hMain = topo ? B.h : ch, xe = -W / 2 - ponta(s.esq, s.faseEsq, i, B, s, D), xd = W / 2 + ponta(s.dir, s.faseDir, i, B, s, D);
      const temE = xe < -W / 2 - 0.001, temD = xd > W / 2 + 0.001, hDen = s.argDente && !topo ? ch : B.h;
      const vTopoMain = V(y0 + B.h / 2);
      caixa(-W / 2, W / 2, y0, y0 + hMain, i, { fr: 1, tr: 1, cima: topo, baixo: i === 0, esq: !temE, dir: !temD }, vTopoMain);
      /* dente: só o tijolo (a junta de cima é opcional); a parte da fileira acima do dente (junta) ganha a cabeceira de junta */
      const vTopoDen = hDen > B.h ? V(y0 + B.h + j / 2) : V(y0 + B.h / 2);
      if (temE) { caixa(xe, -W / 2, y0, y0 + hDen, i, { fr: 1, tr: 1, cima: 1, baixo: 1, esq: 1 }, vTopoDen); if (hMain > hDen + 0.0005) caixa(-W / 2, -W / 2 + 0.0001, y0 + hDen, y0 + hMain, i, { esq: 1 }, 0); }
      if (temD) { caixa(W / 2, xd, y0, y0 + hDen, i, { fr: 1, tr: 1, cima: 1, baixo: 1, dir: 1 }, vTopoDen); if (hMain > hDen + 0.0005) caixa(W / 2 - 0.0001, W / 2, y0 + hDen, y0 + hMain, i, { dir: 1 }, 0); }
      /* fiada de baixo sem dente debaixo deste dente: a face de baixo do dente aparece (já gerada); fiada de cima sem dente: a de cima aparece (já gerada) */
    }
    if (!pos.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    P.add(g, mat, 0, 0, 0, {});
  }
  const MODOS = { reta: 'Reta (no prumo)', denteada: 'Denteada (tijolos saltados, espera)', amarrada: 'Quina amarrada (trança com a outra parede)' };
  CC.reg('parede-tijolo', { rotulo: 'Parede de tijolos (assentados, junta denteada nas quinas)', icone: '🧱', cat: 'estrutura', semEmpilhar: true, modelos: {
    meia_vez: { rotulo: 'Parede de tijolo maciço à vista — meia vez (9 cm)', info: 'Extremidades: reta, denteada ou quina amarrada (painel). Redimensionável.', w: 2.0, d: 0.09, h: 1.5, build: parede },
    uma_vez: { rotulo: 'Parede de tijolo maciço — uma vez (19 cm, duas fileiras)', w: 2.0, d: 0.19, h: 1.5, build: (P, c) => { const C2 = Object.assign({}, c, { D: c.D }); const e = 0.09; P.sub(0, 0, -(c.D - e) / 2, {}, (Q) => parede(Q, Object.assign({}, C2, { D: e }))); P.sub(0, 0, (c.D - e) / 2, {}, (Q) => parede(Q, Object.assign({}, C2, { D: e, obj: Object.assign({}, c.obj, { tijolo280: Object.assign({}, cfg(c.obj), { faseEsq: cfg(c.obj).faseEsq ? 0 : 1, faseDir: cfg(c.obj).faseDir ? 0 : 1 }) }) }))); } },
    baiano: { rotulo: 'Parede de tijolo baiano (9 cm)', w: 2.0, d: 0.09, h: 1.5, build: (P, c) => { if (c.obj && !(c.obj.tijolo280 && c.obj.tijolo280.tipo)) c.obj.tijolo280 = Object.assign({}, c.obj.tijolo280 || {}, { tipo: 'baiano' }); parede(P, c); } },
    bloco: { rotulo: 'Parede de bloco de concreto (14 cm)', w: 2.0, d: 0.14, h: 1.6, build: (P, c) => { if (c.obj && !(c.obj.tijolo280 && c.obj.tijolo280.tipo)) c.obj.tijolo280 = Object.assign({}, c.obj.tijolo280 || {}, { tipo: 'bloco', argamassa: '#b9b9b0' }); parede(P, c); } },
  },
  painelExtra: (o) => { const s = cfg(o), sel = (id, m, v) => '<select id="' + id + '">' + Object.keys(m).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + (m[k].rot || m[k]) + '</option>').join('') + '</select>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🧱 Tijolos</div>'
      + '<label class="map-panel-field"><span>Tijolo</span>' + sel('tj-tipo', TIJ, s.tipo) + '</label>'
      + '<label class="map-panel-field"><span>Aparelho</span>' + sel('tj-ap', { corrido: 'Corrido (juntas desencontradas)', empilhado: 'Empilhado (juntas a prumo)' }, s.aparelho) + '</label>'
      + '<label class="map-panel-field"><span>Extremidade esquerda</span>' + sel('tj-esq', MODOS, s.esq) + '</label><label class="map-panel-field"><span>Fase (esq.)</span>' + sel('tj-fe', { 1: 'Fiadas ímpares saltam', 0: 'Fiadas pares saltam' }, String(s.faseEsq)) + '</label>'
      + '<label class="map-panel-field"><span>Extremidade direita</span>' + sel('tj-dir', MODOS, s.dir) + '</label><label class="map-panel-field"><span>Fase (dir.)</span>' + sel('tj-fd', { 1: 'Fiadas ímpares saltam', 0: 'Fiadas pares saltam' }, String(s.faseDir)) + '</label>'
      + '<label class="map-panel-field"><span>Saliência do dente (cm, 0 = meio tijolo)</span><input type="number" id="tj-sal" min="0" max="40" step="0.5" value="' + Math.round(s.saliencia * 1000) / 10 + '"></label>'
      + '<label class="map-panel-field"><span>Junta (cm)</span><input type="number" id="tj-j" min="0.3" max="3" step="0.1" value="' + (s.junta * 100).toFixed(1) + '"></label>'
      + '<label class="map-panel-field"><span>Argamassa</span><input type="color" id="tj-arg" value="' + s.argamassa + '"></label>'
      /* [282ª] */
      + '<label class="map-panel-field" title="Tijolos um a um (cada um uma peça) ou a parede inteira com UMA textura de tijolo e junta, com os dentes só nas extremidades (bem mais leve)"><span>Desenho</span>' + sel('tj-render', { tijolos: 'Tijolos assentados um a um', textura: 'Parede com uma textura (dentes só nas pontas)' }, s.render) + '</label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Argamassa (junta) em cima de cada tijolo saltado da junta denteada. Nunca na última fiada."><input type="checkbox" id="tj-argd" style="width:auto"' + (s.argDente ? ' checked' : '') + '><span>Cimento em cima dos dentes</span></label>'
      + '<div style="font-size:11px;opacity:.75">Quina de duas paredes: numa use "Quina amarrada" com fase ímpar e na outra fase par — as fiadas trançam.</div></div>'; },
  wireExtra: (panel, obj, ctx, salvar) => { const q = (id) => panel.querySelector('#' + id); const sv = () => salvar({ tijolo280: Object.assign(cfg(obj), { tipo: q('tj-tipo').value, aparelho: q('tj-ap').value, esq: q('tj-esq').value, dir: q('tj-dir').value, faseEsq: +q('tj-fe').value, faseDir: +q('tj-fd').value, saliencia: Math.max(0, (+String(q('tj-sal').value).replace(',', '.') || 0) / 100), junta: Math.max(0.003, (+String(q('tj-j').value).replace(',', '.') || 1) / 100), argamassa: q('tj-arg').value, render: q('tj-render') ? q('tj-render').value : 'tijolos', argDente: !!(q('tj-argd') && q('tj-argd').checked) }) });
    ['tj-tipo', 'tj-ap', 'tj-esq', 'tj-dir', 'tj-fe', 'tj-fd', 'tj-sal', 'tj-j', 'tj-arg', 'tj-render', 'tj-argd'].forEach((id) => { const el = q(id); if (el) el.addEventListener('change', sv); }); } });

  // ═════════════════════════════════════ PILAR com revestimento de tijolo: junta denteada nas quinas ═════════════════════════════════════
  const dentes = (o) => o && o.revestimento && o.revestimento.tipo === 'tijolo' && o.revestimento.denteada;
  function dentesNoGrupo(eng, raiz, o) {
    const T = eng.THREE, r = o.revestimento, sal = Math.max(0.01, +r.saliencia || 0.06), fase = r.fase ? 1 : 0, quinas = r.quinas || 'todas';
    raiz.updateMatrixWorld(true); const inv = new T.Matrix4().copy(raiz.matrixWorld).invert(), bb = new T.Box3(), t0 = new T.Vector3(); let achouRev = false;
    raiz.traverse((m) => { if (m.isMesh && !(m.userData && m.userData.dente280)) { m.geometry.computeBoundingBox(); const M = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld), b = m.geometry.boundingBox.clone().applyMatrix4(M); bb.union(b); if (!achouRev && m.userData && m.userData.jaRevestida) { achouRev = true; t0.setFromMatrixPosition(M); } } });
    if (bb.isEmpty()) return 0;
    /* [281ª] "um único dente (tijolo) deve ter a textura de um único tijolo, não um recorte de textura em que parte fica tijolo e parte fica
       cimento. Todas as faces dos 'dentes' devem ter a textura do tijolo": cada dente é agora um TIJOLO INTEIRO (23 × 7 × 11 cm) — caixa com
       as UVs 0…1 em cada face e o material de UM tijolo (sem argamassa), em 4 variações de queima da cor do revestimento. O tijolo se apoia na
       fiada do revestimento (mesma altura: fiadas de 8 cm) e salta `saliência` além da quina; a face de fora fica 2 mm à frente da plaqueta. */
    /* [282ª] "No pilar, os tijolos devem ficar alinhados com a textura": a plaqueta do revestimento (js/objetos/od-revestimento.js) tem
       UV = coordenada / tamanho, a partir da ORIGEM da malha revestida — fiadas de 8 cm em y = k·0,08 (tijolo de k·0,08 + 5 mm a
       (k+1)·0,08 − 5 mm) e juntas verticais a cada 24 cm, deslocadas de 12 cm nas fiadas pares (aparelho corrido). Antes os dentes
       começavam no fundo da caixa envolvente (que inclui a espessura da plaqueta), ficando 2 cm fora das fiadas, e saltavam sempre a mesma
       medida (a ponta de dentro caía no meio de um tijolo da textura). Agora cada dente ocupa EXATAMENTE a faixa de uma fiada e o tijolo
       da textura que ele cobre (começa numa junta vertical); a saliência escolhida é aproximada pelo tijolo mais próximo (± 12 cm). */
    const ch = 0.08, bh = 0.07, L = 0.23, LARG = 0.11, PASSO = 0.24, J5 = 0.005, grupos = [[], [], [], []];
    const k0 = Math.ceil((bb.min.y - t0.y) / ch - 1e-6), k1 = Math.floor((bb.max.y - t0.y) / ch + 1e-6) - 1;
    const cantos = [[bb.min.x, bb.min.z, -1, -1], [bb.max.x, bb.min.z, 1, -1], [bb.max.x, bb.max.z, 1, 1], [bb.min.x, bb.max.z, -1, 1]].filter((_, k) => quinas === 'todas' || (quinas === 'frente' ? k >= 2 : quinas === 'esquerda' ? (k === 0 || k === 3) : quinas === 'direita' ? (k === 1 || k === 2) : true));
    let rr = 7; const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
    /* dente da fiada k na quina c (sentido sg, coordenada com origem o): a ponta de fora salta EXATAMENTE `sal`; a ponta de dentro cai na
       junta vertical da textura mais próxima de um tijolo de 23 cm (comprimento entre sal + 4 cm e sal + 28 cm) → [x0, x1] */
    const dente = (c, sg, o, k) => {
      const J = (((k % 2) + 2) % 2) ? 0 : PASSO / 2, fora = c + sg * sal, alvo = fora - sg * L;
      const borda0 = o + J + (sg > 0 ? J5 : J5 + L);   /* sg > 0: a ponta de dentro é o COMEÇO de um tijolo; sg < 0: o FIM */
      let dentro = borda0 + Math.round((alvo - borda0) / PASSO) * PASSO;
      while (sg * (fora - dentro) < sal + 0.04) dentro -= sg * PASSO;
      return sg > 0 ? [dentro, fora] : [fora, dentro];
    };
    for (let k = k0, i = 0; k <= k1; k++, i++) { if ((i % 2) !== fase) continue; const y = t0.y + k * ch + J5 + bh / 2;
      cantos.forEach(([cx, cz, sx, sz], q) => { const alongX = ((i >> 1) + q) % 2 === 0;   /* alterna a face de onde o tijolo salta */
        const [a, b] = alongX ? dente(cx, sx, t0.x, k) : dente(cz, sz, t0.z, k), Ld = b - a;
        const g = alongX ? new T.BoxGeometry(Ld, bh, LARG) : new T.BoxGeometry(LARG, bh, Ld);
        if (alongX) g.translate((a + b) / 2, y, cz - sz * (LARG / 2 - 0.002)); else g.translate(cx - sx * (LARG / 2 - 0.002), y, (a + b) / 2);
        grupos[(rnd() * 4) | 0].push(g); }); }
    const cfgR = (window.RevestimentoObj && RevestimentoObj.cfgDe) ? RevestimentoObj.cfgDe(o) : null, cor = (cfgR && cfgR.cor) || '#a8532f';
    let total = 0;
    grupos.forEach((geos, v) => { if (!geos.length) return; total += geos.length;
      let merged = null; try { const BU = T.BufferGeometryUtils || (window.BufferGeometryUtils); merged = BU && BU.mergeGeometries ? BU.mergeGeometries(geos) : null; } catch (er) { merged = null; }
      const mat = matTijoloInteiro(eng, cor, v);
      (merged ? [merged] : geos).forEach((g) => { const m = new T.Mesh(g, mat); m.userData.dente280 = true; m.userData.jaRevestida = true; m.castShadow = true; m.receiveShadow = true; raiz.add(m); }); });
    return total;
  }
  /** [281ª] material de UM tijolo inteiro (sem junta), com variação de queima (v = 0…3) — cache por motor */
  function matTijoloInteiro(eng, cor, v) {
    const T = eng.THREE, M = eng._tij281 || (eng._tij281 = new Map()), k = cor + v; if (M.has(k)) return M.get(k);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const g = cv.getContext('2d'), hx = cor.replace('#', '');
    const r0 = parseInt(hx.slice(0, 2), 16), g0 = parseInt(hx.slice(2, 4), 16), b0 = parseInt(hx.slice(4, 6), 16), dv = [-14, 0, 10, -26][v] || 0, cl = (x) => Math.max(0, Math.min(255, x | 0));
    g.fillStyle = 'rgb(' + cl(r0 + dv) + ',' + cl(g0 + dv * 0.7) + ',' + cl(b0 + dv * 0.6) + ')'; g.fillRect(0, 0, 128, 48);
    for (let q = 0; q < 260; q++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '60,20,10' : '235,175,135') + ',' + (Math.random() * 0.16) + ')'; g.fillRect(Math.random() * 128, Math.random() * 48, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    const gr = g.createLinearGradient(0, 0, 0, 48); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 48);
    g.strokeStyle = 'rgba(40,14,6,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 46);   /* aresta levemente gasta */
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true };
    const m = new T.MeshStandardMaterial({ map: t, roughness: 0.88, metalness: 0 }); m.userData.odCompartilhado = true; M.set(k, m); return m;
  }
  function instalarPilar() {
    const OT = window.ObjectTypes, d = OT && OT.get && OT.get('pilar'); if (!d || !d.buildMesh3D || !d.buildMesh3D._rev) return false; if (d.buildMesh3D._dente280) return true;
    const b0 = d.buildMesh3D; d.buildMesh3D = function (engine, obj) { const g = engine && engine._group, n0 = g ? g.children.length : 0; const r = b0.apply(this, arguments); try { if (g && dentes(obj)) for (let i = n0; i < g.children.length; i++) dentesNoGrupo(engine, g.children[i], obj); } catch (e) { console.warn('[280ª] junta denteada', e); } return r; }; d.buildMesh3D._dente280 = true; d.buildMesh3D._rev = true;
    const p0 = d.panelHtml, w0 = d.wirePanel;
    d.panelHtml = function (obj, ctx) { const base = p0 ? (p0.call(this, obj, ctx) || '') : ''; if (!(obj.revestimento && obj.revestimento.tipo === 'tijolo')) return base; const r = obj.revestimento; return base + '<div class="map-panel-section dente280"><div class="map-panel-section-title">🧱 Junta denteada (tijolo)</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="dn-on"' + (r.denteada ? ' checked' : '') + ' style="width:auto"> <span>Tijolos saltados nas quinas (fiada sim, fiada não)</span></label><label class="map-panel-field"><span>Saliência (cm)</span><input type="number" id="dn-sal" min="1" max="30" step="0.5" value="' + Math.round((+r.saliencia || 0.06) * 1000) / 10 + '"></label><label class="map-panel-field"><span>Fase</span><select id="dn-fase"><option value="0"' + (!r.fase ? ' selected' : '') + '>Fiadas pares</option><option value="1"' + (r.fase ? ' selected' : '') + '>Fiadas ímpares</option></select></label><label class="map-panel-field"><span>Quinas</span><select id="dn-q">' + [['todas', 'As 4 quinas'], ['frente', 'Só as da frente'], ['esquerda', 'Só as da esquerda'], ['direita', 'Só as da direita']].map(([k, t]) => '<option value="' + k + '"' + ((r.quinas || 'todas') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>'; };
    d.panelHtml._rev = true;
    d.wirePanel = function (panel, obj, ctx, salvar) { if (w0) w0.apply(this, arguments); const box = panel.querySelector('.dente280'); if (!box) return; const q = (id) => box.querySelector('#' + id); const sv = () => salvar({ revestimento: Object.assign({}, obj.revestimento || {}, { denteada: q('dn-on').checked, saliencia: Math.max(0.01, (+String(q('dn-sal').value).replace(',', '.') || 6) / 100), fase: +q('dn-fase').value, quinas: q('dn-q').value }) }); ['dn-on', 'dn-sal', 'dn-fase', 'dn-q'].forEach((id) => { const el = q(id); if (el) el.addEventListener('change', sv); }); };
    return true;
  }
  if (!instalarPilar()) { document.addEventListener('DOMContentLoaded', instalarPilar); [1600, 4200, 8000].forEach((t) => setTimeout(instalarPilar, t)); }
  window.TijolosDenteada = { parede, dentesNoGrupo, cfg, TIJ, matTijoloInteiro };
})();
