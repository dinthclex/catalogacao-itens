/* js/objetos/primeiros-socorros-355.js — [355ª] Novo objeto: CAIXA DE PRIMEIROS SOCORROS / DE MEDICAMENTOS com itens dentro
 * (tipo 'caixa-primeiros-socorros', window.PrimeirosSocorros355).
 *
 * Pedido (verbatim): "Um novo objeto Caixa de medicamentos / primeiros socorros com vários itens dentro. Pesquise sobre formatos e tipos e
 * implemente para o cenário do projeto."
 *
 * Pesquisa (resumo; nota assets/pesquisas/primeiros-socorros-compilador-portas-355.md):
 *  • Formatos comuns: MALETA plástica com alça e tampa basculante (bandeja interna), ARMÁRIO/CAIXA DE PAREDE de aço branco com 1 porta e
 *    prateleiras (empresas, escolas; sinalizado com a cruz branca em fundo verde, ISO 7010 E003), BOLSA de tecido (vermelha, com zíper) e a
 *    CAIXA DE MEDICAMENTOS doméstica (organizadora com divisórias e tampa transparente).
 *  • Conteúdo típico (NR-7 deixa a lista ao médico do PCMSO; as listas de referência coincidem): compressas de gaze, ataduras de crepe,
 *    esparadrapo/fita, curativos adesivos, luvas descartáveis, tesoura de pontas rombas, pinça, soro fisiológico, antisséptico/álcool 70 %,
 *    algodão, termômetro, máscara de RCP, manta térmica, bolsa de gelo instantâneo; na caixa de medicamentos: cartelas de comprimidos, frascos.
 * O que faz: 4 modelos; a tampa/porta abre e fecha com E ou 2 cliques (parte móvel do ObjDet, a mesma das gavetas e armários) e os itens
 * aparecem dentro, cada um com poucos polígonos (caixas e cilindros de 6–10 lados). Painel: "Itens dentro" (liga/desliga) e a cor da caixa.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet;
  const RAD = Math.PI / 180;
  /* itens: caixinhas e rolos em poucas faces */
  function itens(Q, K, x0, y0, z0, w, d, varios) {
    const branco = K.papel ? K.papel(0xf4f4f0) : K.plastico(0xf4f4f0), azul = K.plastico(0x2b6cb0, 0.5), bege = K.plastico(0xd9c9a3, 0.8), verm = K.plastico(0xc53030, 0.5), verde = K.plastico(0x2f855a, 0.5), metal = K.metal ? K.metal(0xc9ced6, 0.3) : K.plastico(0xc9ced6), ambar = K.plastico(0x9c5a14, 0.3), prata = K.plastico(0xc0c4ca, 0.3);
    const L = [];
    L.push(() => Q.caixa(w * 0.28, 0.035, d * 0.55, x0 - w * 0.32, y0 + 0.0175, z0, branco));                       /* compressas de gaze */
    L.push(() => Q.cilDeitado(0.022, w * 0.18, 'x', x0 - w * 0.05, y0 + 0.022, z0 - d * 0.18, bege, { seg: 8 }));   /* atadura de crepe */
    L.push(() => Q.cil(0.022, 0.022, 0.025, x0 + w * 0.12, y0 + 0.0125, z0 - d * 0.2, branco, { seg: 10 }));       /* esparadrapo */
    L.push(() => Q.caixa(w * 0.22, 0.05, d * 0.4, x0 + w * 0.34, y0 + 0.025, z0 + d * 0.12, azul));                 /* luvas descartáveis */
    L.push(() => Q.cil(0.012, 0.012, 0.09, x0 + w * 0.1, y0 + 0.045, z0 + d * 0.2, verde, { seg: 8 }));              /* soro fisiológico */
    L.push(() => Q.cil(0.016, 0.016, 0.1, x0 - w * 0.1, y0 + 0.05, z0 + d * 0.22, ambar, { seg: 8 }));               /* antisséptico */
    if (varios) {
      L.push(() => { Q.caixa(0.09, 0.004, 0.012, x0 + w * 0.05, y0 + 0.002, z0 + d * 0.02, metal); Q.caixa(0.09, 0.004, 0.012, x0 + w * 0.05, y0 + 0.006, z0 + d * 0.05, metal); });   /* tesoura */
      L.push(() => Q.caixa(w * 0.18, 0.02, d * 0.3, x0 - w * 0.3, y0 + 0.045, z0 + d * 0.1, verm));                   /* curativos adesivos */
      L.push(() => Q.caixa(w * 0.2, 0.012, d * 0.3, x0 + w * 0.3, y0 + 0.056, z0 - d * 0.2, prata));                  /* manta térmica */
      L.push(() => Q.cil(0.004, 0.004, 0.12, x0, y0 + 0.004, z0 - d * 0.32, branco, { seg: 6, rz: Math.PI / 2 }));    /* termômetro */
    }
    L.forEach((f) => { try { f(); } catch (e) { /* ignora */ } });
  }
  const cruz = (Q, K, x, y, z, t, fundo) => { const b = K.plastico(0xffffff, 0.4); if (fundo != null) Q.caixa(t * 1.6, t * 1.6, 0.002, x, y, z - 0.001, K.plastico(fundo, 0.5)); Q.caixa(t, t * 0.3, 0.003, x, y, z, b); Q.caixa(t * 0.3, t, 0.003, x, y, z, b); };

  /* MALETA plástica: corpo, tampa basculante (dobradiça atrás), alça, fechos e bandeja */
  function maleta(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, cor = c.cor || 0xd62828, corpo = K.plastico(cor, 0.45), escuro = K.plastico(0x202225, 0.6);
    const hB = H * 0.72, hT = H - hB, e = 0.004;
    P.caixa(W, e, D, 0, e / 2, 0, corpo); P.caixa(W, hB, e, 0, hB / 2, D / 2 - e / 2, corpo); P.caixa(W, hB, e, 0, hB / 2, -D / 2 + e / 2, corpo); P.caixa(e, hB, D, -W / 2 + e / 2, hB / 2, 0, corpo); P.caixa(e, hB, D, W / 2 - e / 2, hB / 2, 0, corpo);
    P.caixa(W * 0.92, 0.004, D * 0.9, 0, hB * 0.55, 0, K.plastico(0xf0f0f0, 0.6));                                     /* bandeja */
    if (o.itens355 !== false) { itens(P, K, 0, e, 0, W * 0.92, D * 0.85, true); itens(P, K, 0, hB * 0.55 + 0.002, 0, W * 0.9, D * 0.85, false); }
    [-1, 1].forEach((s) => P.caixa(0.04, 0.025, 0.012, s * W * 0.3, hB - 0.01, D / 2 + 0.006, escuro));                 /* fechos */
    P.sub(0, hB, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -105 * RAD, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {
      Q.caixa(W, e, D, 0, hT - e / 2, D / 2, corpo); Q.caixa(W, hT, e, 0, hT / 2, D - e / 2, corpo); Q.caixa(e, hT, D, -W / 2 + e / 2, hT / 2, D / 2, corpo); Q.caixa(e, hT, D, W / 2 - e / 2, hT / 2, D / 2, corpo); Q.caixa(W, hT, e, 0, hT / 2, e / 2, corpo);
      Q.caixa(Math.min(W, D) * 0.12, 0.002, Math.min(W, D) * 0.4, 0, hT + 0.0009, D / 2, K.plastico(0xffffff, 0.4)); Q.caixa(Math.min(W, D) * 0.4, 0.002, Math.min(W, D) * 0.12, 0, hT + 0.0009, D / 2, K.plastico(0xffffff, 0.4));
      Q.caixa(W * 0.35, 0.02, 0.02, 0, hT + 0.012, D * 0.5, escuro);                                                 /* alça (na tampa) */
    });
  }
  /* ARMÁRIO DE PAREDE de aço: 1 porta (dobradiça à esquerda), 2 prateleiras com itens, cruz branca em fundo verde */
  function armario(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, cor = c.cor || 0xf2f2f2, corpo = K.metal ? K.metal(cor, 0.5) : K.plastico(cor), e = 0.008;
    P.caixa(W, H, e, 0, H / 2, -D / 2 + e / 2, corpo); P.caixa(e, H, D, -W / 2 + e / 2, H / 2, 0, corpo); P.caixa(e, H, D, W / 2 - e / 2, H / 2, 0, corpo); P.caixa(W, e, D, 0, e / 2, 0, corpo); P.caixa(W, e, D, 0, H - e / 2, 0, corpo);
    const n = 2; for (let i = 1; i <= n; i++) P.caixa(W - 2 * e, e, D - 2 * e, 0, H * i / (n + 1), 0, corpo);
    if (o.itens355 !== false) for (let i = 0; i <= n; i++) itens(P, K, 0, (i === 0 ? e : H * i / (n + 1) + e / 2), -0.005, W - 0.04, D - 0.03, i % 2 === 0);
    P.sub(-W / 2, 0, D / 2, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'y', angulo: -105 * RAD } }, (Q) => {
      Q.caixa(W, H, 0.012, W / 2, H / 2, 0.006, corpo);
      cruz(Q, K, W / 2, H * 0.6, 0.0135, Math.min(W, H) * 0.32, 0x1a8a4a);
      Q.caixa(0.012, 0.08, 0.02, W - 0.04, H / 2, 0.022, K.plastico(0x2a2b2e, 0.5));                                   /* puxador */
    });
  }
  /* BOLSA de tecido vermelha com zíper e alça */
  function bolsa(P, c) {
    const { K, W, H, D } = c, cor = c.cor || 0xb91c1c, tec = K.plastico(cor, 0.9), z = K.plastico(0x111111, 0.6);
    P.caixa(W, H, D, 0, H / 2, 0, tec, { r: Math.min(W, H, D) * 0.18 });
    P.caixa(W * 0.9, 0.006, 0.01, 0, H + 0.001, 0, z);                                                                  /* zíper */
    cruz(P, K, 0, H * 0.55, D / 2 + 0.003, Math.min(W, H) * 0.35, null);
    P.caixa(W * 0.5, 0.06, 0.015, 0, H + 0.03, 0, z);                                                                    /* alça */
  }
  /* CAIXA DE MEDICAMENTOS doméstica: organizadora com divisórias e tampa transparente basculante */
  function medicamentos(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, cor = c.cor || 0xffffff, corpo = K.plastico(cor, 0.5), e = 0.004;
    P.caixa(W, e, D, 0, e / 2, 0, corpo); [D / 2 - e / 2, -D / 2 + e / 2].forEach((zz) => P.caixa(W, H, e, 0, H / 2, zz, corpo)); [W / 2 - e / 2, -W / 2 + e / 2].forEach((xx) => P.caixa(e, H, D, xx, H / 2, 0, corpo));
    [-1, 0, 1].forEach((k) => P.caixa(0.003, H * 0.85, D - 2 * e, k * W / 4, H * 0.425, 0, corpo)); P.caixa(W - 2 * e, H * 0.85, 0.003, 0, H * 0.425, 0, corpo);   /* divisórias (8 nichos) */
    if (o.itens355 !== false) {
      const ve = K.plastico(0xc0c4ca, 0.3), fr = K.plastico(0x9c5a14, 0.3), az = K.plastico(0x2b6cb0, 0.5), br = K.plastico(0xf4f4f0, 0.6);
      [[-3, -1, ve], [-1, -1, fr], [1, -1, az], [3, -1, br], [-3, 1, br], [-1, 1, ve], [1, 1, fr], [3, 1, az]].forEach(([i, j, m], q) => {
        const x = i * W / 8, zz = j * D / 4;
        if (q % 3 === 1) P.cil(0.014, 0.014, H * 0.7, x, H * 0.35 + e, zz, m, { seg: 8 }); else P.caixa(W / 4 - 0.02, 0.012, D / 2 - 0.03, x, e + 0.006, zz, m);   /* frascos e cartelas — [378ª] metade delas pairava 1,2 cm acima do fundo */
      });
    }
    const vidro = K.vidro ? K.vidro() : K.plastico(0xdfefff, 0.1);
    P.sub(0, H, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -100 * RAD, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {
      Q.caixa(W, 0.004, D, 0, 0.002, D / 2, vidro);
      Q.sub(0, 0.0055, D / 2, { rx: -Math.PI / 2 }, (R) => cruz(R, K, 0, 0, 0, Math.min(W, D) * 0.25, 0xd62828));   /* [378ª] a cruz estava em pé, atravessada na tampa */
    });
  }
  function painel(obj) {
    return '<div class="map-panel-section ps355"><div class="map-panel-section-title">⛑️ Primeiros socorros</div>'
      + '<label class="map-panel-field"><span>Itens dentro</span><input type="checkbox" data-p="itens355"' + (obj.itens355 === false ? '' : ' checked') + '></label>'
      + '<div style="font-size:11.5px;opacity:.75">No Ver em 3D: E ou 2 cliques abre/fecha a tampa (ou a porta).</div></div>';
  }
  function ligar(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.ps355 [data-p]').forEach((el) => el.addEventListener('change', () => { salvar({ [el.dataset.p]: el.checked ? undefined : false }); }));
  }
  function registrar() {
    const CC = window.CatalogoCasa; if (!OD() || !OD().REG || !CC || !CC.reg) return false; if (OD().REG['caixa-primeiros-socorros']) return true;
    CC.reg('caixa-primeiros-socorros', { rotulo: 'Caixa de primeiros socorros / de medicamentos (com itens dentro)', icone: '⛑️', cat: 'casa', painelExtra: painel, wireExtra: ligar, modelos: {
      maleta: { rotulo: 'Maleta de primeiros socorros — plástica, tampa basculante e bandeja (40 × 22 × 18 cm)', w: 0.4, d: 0.22, h: 0.18, build: maleta, cor: 0xd62828 },
      armario: { rotulo: 'Armário de primeiros socorros de parede — aço, 1 porta, 2 prateleiras (40 × 15 × 50 cm)', w: 0.4, d: 0.15, h: 0.5, y0: 1.3, build: armario, cor: 0xf2f2f2 },
      bolsa: { rotulo: 'Bolsa de primeiros socorros — tecido vermelho com zíper (30 × 15 × 20 cm)', w: 0.3, d: 0.15, h: 0.2, build: bolsa, cor: 0xb91c1c },
      medicamentos: { rotulo: 'Caixa de medicamentos — organizadora com 8 nichos e tampa transparente (32 × 22 × 12 cm)', w: 0.32, d: 0.22, h: 0.12, build: medicamentos, cor: 0xffffff },
    } });
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.PrimeirosSocorros355 = { registrar, itens };
})();
