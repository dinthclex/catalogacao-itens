/* =====================================================================================================================
 * js/objetos/od-eletro-casa.js — [280ª rodada, 23/10/2026] ELETRODOMÉSTICOS QUE FUNCIONAM DE VERDADE + DESPENSA
 *
 * Pedido: "aspirador, enceradeira, melhore os já existentes, por exemplo, a cafeteira deve ter um pegador e fazer café de verdade. Na geladeira,
 * deve ser possível colocar/retirar alimentos. No armário de dispensa de alimentos também [...]"
 *
 * • GELADEIRA (modelos da 188ª refeitos — mesmas medidas): gabinete OCO com revestimento interno, prateleiras de vidro, gaveta de legumes
 *   (desliza e guarda objetos), luz interna, freezer com grade, balcões nas portas e PORTAS QUE ABREM (E). Com um alimento/copo/garrafa na
 *   mão, mire uma prateleira aberta e aperte E para guardá-lo; E sobre um item lá dentro pega de volta. Novo modelo "inverse" (freezer gaveta
 *   embaixo). Painel: "🥕 Abastecer" cria alimentos de verdade (objetos do catálogo) nas prateleiras.
 * • DESPENSA (armário de mantimentos 2 portas / 1 porta / estante aberta): oca, prateleiras e portas — mesmo esquema de guardar/retirar;
 *   "🥫 Abastecer" cria pacotes de arroz, feijão, massa, café, açúcar, bolachas…
 * • CAFETEIRA ELÉTRICA (modelo 'eletrica' refeito): reservatório com janela de nível, tampa basculante, porta-filtro com o pó, chapa
 *   aquecedora e JARRA DE VIDRO REMOVÍVEL COM PEGADOR. Funciona de verdade: com um copo/jarra/regador com água na mão, mire o reservatório
 *   (E) → a água entra (até 1,2 L); com o pacote de café na mão, mire a tampa (E) → +10 g de pó no filtro; E na cafeteira liga: a água passa,
 *   o café pinga e SOBE NA JARRA (vapor, LED), na proporção água/pó (forte, médio, fraco). E na jarra pega pelo pegador: é um recipiente —
 *   serve café nas xícaras/canecas (despejar), R derrama; mire a chapa (E) para devolver a jarra.
 * • ASPIRADOR (de pó com rodas + mangueira; vertical sem fio; portátil de mão) e ENCERADEIRA (3 escovas que giram) — E liga/desliga.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2200 }); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;

  // ═════════════════════════════════════ criação de objetos (abastecer) ═════════════════════════════════════
  function criar(dados) {
    const V = V3(); if (V && V._engine && V._map && window.MaoItens && MaoItens.criarObjeto) return MaoItens.criarObjeto(V, dados);
    const M = window.MapView && MapView._map; if (!M || !window.Mapping) return null;
    const { tipo, x, y, ...ex } = dados; const o = Mapping.addObject(M, x, y, tipo, ex); Object.assign(o, { semY0: true });
    try { if (window.DB) DB.saveMap(M); MapView._redrawDirty = true; if (MapView.render) MapView.render(); } catch (e) { /* ignora */ }
    return o;
  }
  /** ponto local (lx, ly, lz) do objeto → dados de posição no mapa (x, y, elevacao) */
  function localParaMapa(o, lx, ly, lz) {
    const r = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), c = Math.cos(r), s = Math.sin(r);
    return { x: (o.x || 0) + lx * c + lz * s, y: (o.y || 0) - lx * s + lz * c, elevacao: (+o.elevacao || 0) + ly, piso: o.piso || 0, angulo: o.angulo || 0 };
  }
  function abastecer(o, prats, itens) {
    let n = 0; prats.forEach((p, i) => {
      const lista = itens[i % itens.length]; let x = p.x0 + 0.02;
      lista.forEach(([tipo, modelo, ex]) => { const md = OD.REG[tipo] && OD.REG[tipo].modelos[modelo]; if (!md) return; if (x + md.w > p.x1) return;
        const pos = localParaMapa(o, x + md.w / 2, p.y + 0.002, p.z); criar(Object.assign({ tipo, modelo, largura: md.w, profundidade: md.d, altura: md.h, _naoEmpilhar: true }, pos, ex || {})); x += md.w + 0.015; n++; });
    });
    toast(n ? '🥕 ' + n + ' itens guardados — E sobre um deles pega; com um alimento na mão, mire uma prateleira para guardar.' : 'Sem espaço nas prateleiras.');
  }

  // ═════════════════════════════════════ GELADEIRA (oca, portas que abrem) ═════════════════════════════════════
  /* compartimentos: { x0, x1, y0, y1 (frações), tipo: 'refri'|'freezer', puxador: 'esq'|'dir', prat: n, gaveta: bool, gavetaPorta: bool, vidro, dispenser } */
  const PRAT = {};   /* modelo → [{ x0, x1, y, z }] (local, para o "Abastecer") */
  function geladeira(P, c, s) {
    const { K, W, H, D, T } = c, inox = s.inox, corpo = inox ? K.metal(0xc8ccd0, 0.3) : K.plastico(c.cor || 0xf4f5f4, 0.3), liner = K.plastico(0xf7f8f6, 0.35), pux = inox ? K.metal(0x9aa0a6, 0.25) : K.plastico(0xd9dcdf, 0.3);
    const ped = 0.04, eP = 0.055, Dc = D - eP, zf = D / 2 - eP, zt = -D / 2, e = 0.035, vid = K.vidro(0xd6eef2, 0.35), H0 = ped, Hc = H - ped, prats = [];
    /* gabinete: costas, laterais, topo, base (casca externa + forro interno) */
    P.caixa(W, Hc, 0.03, 0, H0 + Hc / 2, zt + 0.015, corpo, { tinta: !inox });
    [-1, 1].forEach((k) => P.caixa(e, Hc, Dc, k * (W / 2 - e / 2), H0 + Hc / 2, zt + Dc / 2, corpo, { tinta: !inox, r: 0.006 }));
    P.caixa(W, e, Dc, 0, H - e / 2, zt + Dc / 2, corpo, { tinta: !inox, r: 0.006 }); P.caixa(W, e, Dc, 0, H0 + e / 2, zt + Dc / 2, corpo, { tinta: !inox });
    P.caixa(W - 2 * e, Hc - 2 * e, 0.004, 0, H0 + Hc / 2, zt + 0.032, liner);   /* fundo do forro */
    [-1, 1].forEach((k) => P.caixa(0.004, Hc - 2 * e, Dc - 0.03, k * (W / 2 - e - 0.002), H0 + Hc / 2, zt + Dc / 2 + 0.015, liner));
    P.caixa(W - 0.08, ped, 0.02, 0, ped / 2, zf - 0.02, K.plastico(0x1d1e21)); [-1, 1].forEach((k) => P.cil(0.018, 0.018, ped, k * (W / 2 - 0.05), ped / 2, zf - 0.08, K.borracha(), { seg: 10 }));
    const ix0 = -W / 2 + e + 0.004, ix1 = W / 2 - e - 0.004, zi0 = zt + 0.035, zi1 = zf - 0.005, dI = zi1 - zi0;
    s.comps.forEach((cp, ci) => {
      const X0 = -W / 2 + cp.x0 * W, X1 = -W / 2 + cp.x1 * W, Y0 = H0 + cp.y0 * Hc, Y1 = H0 + cp.y1 * Hc, w = X1 - X0, h = Y1 - Y0, xm = (X0 + X1) / 2;
      const ax0 = Math.max(ix0, X0 + (cp.x0 > 0 ? 0.012 : 0)), ax1 = Math.min(ix1, X1 - (cp.x1 < 1 ? 0.012 : 0)), ay0 = Math.max(Y0, H0 + e), ay1 = Math.min(Y1, H - e);
      if (cp.y0 > 0) P.caixa(W - 2 * e, 0.05, Dc - 0.03, 0, Y0, zt + Dc / 2 + 0.015, liner);   /* divisória horizontal (isolada) */
      if (cp.x0 > 0) P.caixa(0.05, Hc - 2 * e, Dc - 0.03, X0, H0 + Hc / 2, zt + Dc / 2 + 0.015, liner);   /* divisória vertical (side by side) */
      /* interior: prateleiras de vidro (refri) / grade (freezer) */
      const n = cp.prat || 0, yG = cp.gaveta ? ay0 + 0.2 : ay0;
      for (let i = 1; i <= n; i++) { const y = yG + (ay1 - yG) * i / (n + 1); if (cp.tipo === 'freezer') { for (let k = 0; k < 9; k++) P.cil(0.002, 0.002, dI - 0.04, ax0 + (k + 0.5) * (ax1 - ax0) / 9, y, (zi0 + zi1) / 2, K.metal(0xe5e7eb, 0.3), { rx: Math.PI / 2, seg: 4 }); P.caixa(ax1 - ax0, 0.006, 0.006, (ax0 + ax1) / 2, y, zi1 - 0.03, K.metal(0xe5e7eb, 0.3)); } else { P.caixa(ax1 - ax0 - 0.004, 0.005, dI - 0.04, (ax0 + ax1) / 2, y, (zi0 + zi1) / 2 - 0.01, vid); P.caixa(ax1 - ax0, 0.016, 0.012, (ax0 + ax1) / 2, y, zi1 - 0.03, K.plastico(0xe8eaec, 0.4)); }
        prats.push({ x0: ax0, x1: ax1, y: y + 0.003, z: (zi0 + zi1) / 2 - 0.04 }); }
      if (cp.tipo !== 'freezer' && !cp.gavetaPorta) prats.push({ x0: ax0, x1: ax1, y: cp.gaveta ? ay0 + 0.21 : ay0 + 0.003, z: (zi0 + zi1) / 2 - 0.04, base: true });
      if (cp.gaveta) {   /* gaveta de legumes: desliza e guarda objetos (interior em coordenadas locais, fechada) */
        const gw = ax1 - ax0 - 0.01, gh = 0.18, gd = dI - 0.06, gz = zi1 - 0.03, gy = ay0 + 0.005;
        P.sub((ax0 + ax1) / 2, gy, gz, { movel: { chave: 'gaveta' + ci, tipo: 'gaveta', curso: [0, 0, gd * 0.75], rotulos: ['abrir a gaveta de legumes', 'fechar a gaveta de legumes'], interior: [ax0 + 0.01, ax1 - 0.01, gy + 0.01, gy + gh - 0.01, gz - gd + 0.01, gz - 0.01] } }, (Q) => {
          Q.caixa(gw, 0.006, gd, 0, 0.003, -gd / 2, K.vidro(0xe6f2f5, 0.5)); [-1, 1].forEach((k) => Q.caixa(0.005, gh, gd, k * gw / 2, gh / 2, -gd / 2, K.vidro(0xe6f2f5, 0.5))); Q.caixa(gw, gh, 0.005, 0, gh / 2, -gd, K.vidro(0xe6f2f5, 0.5));
          Q.caixa(gw, gh, 0.008, 0, gh / 2, 0, K.vidro(0xcfe6ec, 0.45)); Q.caixa(gw * 0.5, 0.02, 0.012, 0, gh - 0.02, 0.006, K.plastico(0xe8eaec, 0.4), { r: 0.004 });
        });
        P.caixa(ax1 - ax0, 0.006, dI - 0.03, (ax0 + ax1) / 2, gy + gh + 0.006, (zi0 + zi1) / 2, vid);   /* tampa de vidro sobre a gaveta */
      }
      if (cp.tipo !== 'freezer') P.caixa(0.08, 0.02, 0.04, (ax0 + ax1) / 2, ay1 - 0.012, zi0 + 0.08, K.emissor(0xfff7e0, 0.9));   /* luz interna */
      /* PORTA (dobradiça do lado oposto ao puxador) ou GAVETA-freezer (inverse) */
      const dw = w - 0.006, dh = h - 0.008, hingeDir = cp.puxador === 'esq';
      if (cp.gavetaPorta) {
        const gd = dI - 0.06, gy = Y0 + 0.004;
        P.sub(xm, gy, zf, { movel: { chave: 'porta' + ci, tipo: 'gaveta', curso: [0, 0, gd * 0.8], rotulos: ['abrir o freezer (gaveta)', 'fechar o freezer'], interior: [ax0 + 0.01, ax1 - 0.01, gy + 0.03, Y1 - 0.06, zf - gd, zf - 0.03] } }, (Q) => {
          Q.caixa(dw, dh, eP, 0, dh / 2, eP / 2, corpo, { r: 0.012, tinta: !inox }); Q.caixa(dw * 0.6, 0.03, 0.03, 0, dh - 0.05, eP + 0.012, pux, { r: 0.01 });
          Q.caixa(ax1 - ax0 - 0.02, 0.006, gd, 0, 0.03, -gd / 2, K.plastico(0xf2f4f6, 0.4)); [-1, 1].forEach((k) => Q.caixa(0.006, dh - 0.1, gd, k * (ax1 - ax0 - 0.02) / 2, (dh - 0.1) / 2 + 0.03, -gd / 2, K.plastico(0xf2f4f6, 0.4))); Q.caixa(ax1 - ax0 - 0.02, dh - 0.1, 0.006, 0, (dh - 0.1) / 2 + 0.03, -gd, K.plastico(0xf2f4f6, 0.4));
        });
        return;
      }
      const hx = hingeDir ? X1 - 0.003 : X0 + 0.003, ox = hingeDir ? -dw / 2 : dw / 2;
      P.sub(hx, Y0 + h / 2, zf, { movel: { chave: 'porta' + ci, tipo: 'porta', eixo: 'y', angulo: hingeDir ? 1.75 : -1.75 /* [281ª] para fora */, rotulos: [cp.tipo === 'freezer' ? 'abrir o freezer' : 'abrir a geladeira', cp.tipo === 'freezer' ? 'fechar o freezer' : 'fechar a geladeira'] } }, (Q) => {
        /* [360ª] "a geladeira expositora de bebidas está com z-fighting na parte de cima. Essa geladeira deve ter uma opção de ser vidro na porta
           (isso deve ser o padrão)" — o PORQUÊ: a porta "de vidro" era uma caixa preta CHEIA com o vidro colado na frente (as bebidas não
           apareciam); e o letreiro vermelho tinha as mesmas faces laterais e o mesmo topo do gabinete (z-fighting). Agora a porta é um quadro
           vazado com o vidro no meio; obj.portaVidro360 = false deixa a porta cega (da cor do gabinete). */
        const vidroOk = cp.vidro && !(c.obj && c.obj.portaVidro360 === false);
        if (vidroOk) { const q = K.plastico(0x1d1e21, 0.4), b = 0.045; Q.caixa(dw, b, eP, ox, dh / 2 - b / 2, eP / 2, q); Q.caixa(dw, b * 1.8, eP, ox, -dh / 2 + b * 0.9, eP / 2, q); [-1, 1].forEach((k) => Q.caixa(b, dh - b * 2.8, eP, ox + k * (dw / 2 - b / 2), b * 0.4, eP / 2, q));
          Q.caixa(dw - 2 * b + 0.008, dh - b * 2.8 + 0.008, 0.008, ox, b * 0.4, eP / 2, K.vidro(0xd8eef4, 0.16)); }
        else if (cp.vidro) Q.caixa(dw, dh, eP, ox, 0, eP / 2, corpo, { r: 0.012, tinta: !inox });
        else Q.caixa(dw, dh, eP, ox, 0, eP / 2, corpo, { r: 0.012, tinta: !inox });
        if (!(cp.vidro && !(c.obj && c.obj.portaVidro360 === false))) Q.caixa(dw - 0.02, dh - 0.02, 0.008, ox, 0, -0.002, K.borracha(0x2a2a2a)); else [[dw - 0.02, 0.008, 0, dh / 2 - 0.012], [dw - 0.02, 0.008, 0, -dh / 2 + 0.012], [0.008, dh - 0.02, -dw / 2 + 0.012, 0], [0.008, dh - 0.02, dw / 2 - 0.012, 0]].forEach(([a, b2, xx, yy]) => Q.caixa(a, b2, 0.008, ox + xx, yy, -0.002, K.borracha(0x2a2a2a)));   /* gaxeta magnética (na de vidro, só a moldura) */
        if (!(cp.vidro && !(c.obj && c.obj.portaVidro360 === false))) Q.caixa(dw - 0.05, dh - 0.05, 0.004, ox, 0, -0.006, liner);   /* contraporta (não na porta de vidro: [360ª]) */
        const px = hingeDir ? ox - dw / 2 + 0.035 : ox + dw / 2 - 0.035;
        Q.caixa(0.025, Math.min(0.35, dh * 0.55), 0.035, px, (cp.y1 > 0.9 && cp.y0 > 0.3 ? -dh * 0.25 : cp.y0 < 0.1 && cp.y1 < 0.9 ? dh * 0.25 : 0), eP + 0.018, pux, { r: 0.008 });
        if (cp.dispenser) { Q.caixa(dw * 0.5, 0.25, 0.03, ox, dh * 0.08, eP + 0.004, K.plastico(0x2b2d31, 0.4), { r: 0.01 }); Q.caixa(dw * 0.3, 0.05, 0.01, ox, dh * 0.2, eP + 0.0045, K.tela(0x0a1520)); }
        if (!cp.vidro) {   /* balcões da porta (prateleiras com aba) — também recebem objetos quando a porta está fechada */
          const nb = cp.tipo === 'freezer' ? 1 : Math.max(2, Math.round(dh / 0.32)); for (let i = 0; i < nb; i++) { const y = -dh / 2 + 0.08 + i * (dh - 0.16) / Math.max(1, nb - 1) * (nb > 1 ? 1 : 0); Q.caixa(dw - 0.08, 0.006, 0.08, ox, y, -0.05, K.plastico(0xeef0f2, 0.35)); Q.caixa(dw - 0.08, 0.05, 0.005, ox, y + 0.025, -0.09, K.vidro(0xe8f2f5, 0.45)); [-1, 1].forEach((k) => Q.caixa(0.005, 0.05, 0.08, ox + k * (dw / 2 - 0.04), y + 0.025, -0.05, K.plastico(0xeef0f2, 0.35))); }
        }
      });
    });
    if (s.expositora) { P.caixa(W + 0.004, 0.16, Dc + 0.004, 0, H - 0.08 + 0.002, zt + Dc / 2, K.plastico(0xc62828, 0.4));   /* [360ª] 2 mm para fora do gabinete: sem z-fighting */
      P.caixa(W - 0.06, 0.02, 0.02, 0, H - 0.17, zf - 0.03, K.emissor(0xffffff, 1.2)); }
    PRAT[c.obj && c.obj.modelo || s.id] = prats;
  }
  const GEL = {
    duplex: { rotulo: 'Geladeira frost free duplex 375 L — 62,1 × 75,5 × 176 cm', info: 'Freezer em cima (86 L). Portas abrem (E); guarde alimentos nas prateleiras.', w: 0.621, d: 0.755, h: 1.76, s: { comps: [{ x0: 0, x1: 1, y0: 0.72, y1: 1, tipo: 'freezer', puxador: 'esq', prat: 1 }, { x0: 0, x1: 1, y0: 0, y1: 0.72, tipo: 'refri', puxador: 'esq', prat: 3, gaveta: true }] } },
    inverse: { rotulo: 'Geladeira frost free inverse 400 L — 70 × 74 × 186 cm (freezer gaveta embaixo)', w: 0.7, d: 0.74, h: 1.86, s: { inox: true, comps: [{ x0: 0, x1: 1, y0: 0.34, y1: 1, tipo: 'refri', puxador: 'esq', prat: 3, gaveta: true }, { x0: 0, x1: 1, y0: 0, y1: 0.33, tipo: 'freezer', gavetaPorta: true }] } },
    frigobar: { rotulo: 'Frigobar 120 L — 48 × 52 × 85 cm', w: 0.48, d: 0.52, h: 0.85, s: { comps: [{ x0: 0, x1: 1, y0: 0, y1: 1, tipo: 'refri', puxador: 'dir', prat: 2 }] } },
    side_by_side: { rotulo: 'Side by side inox com dispenser — 91 × 73 × 178 cm', w: 0.91, d: 0.73, h: 1.78, s: { inox: true, comps: [{ x0: 0, x1: 0.42, y0: 0, y1: 1, tipo: 'freezer', puxador: 'dir', prat: 4, dispenser: true }, { x0: 0.42, x1: 1, y0: 0, y1: 1, tipo: 'refri', puxador: 'esq', prat: 4, gaveta: true }] } },
    expositora: { rotulo: 'Geladeira expositora de bebidas, porta de vidro — 60 × 65 × 190 cm', w: 0.6, d: 0.65, h: 1.9, s: { expositora: true, comps: [{ x0: 0, x1: 1, y0: 0, y1: 0.91, tipo: 'refri', puxador: 'dir', prat: 4, vidro: true }] } },
  };
  const ITENS_GEL = [
    [['leite', 'integral'], ['leite', 'desnatado'], ['copo', 'americano', { liquido: { tipo: 'suco', nivel: 0.8 } }]],
    [['fruta', 'maca'], ['fruta', 'laranja'], ['fruta', 'pera'], ['fruta', 'maca']],
    [['doce', 'doce_leite'], ['doce', 'goiabada'], ['pao', 'frances']],
    [['fruta', 'mamao'], ['fruta', 'banana']],
  ];
  const painelAbastecer = (rot) => () => '<div class="map-panel-section"><div class="map-panel-section-title">' + rot + '</div><button type="button" class="btn btn-sm" data-abast280>' + rot + '</button><div style="font-size:11px;opacity:.75">Cria alimentos de verdade (objetos do catálogo) nas prateleiras. No 3D: abra a porta (E), mire um item e aperte E para pegá-lo; com um alimento na mão, mire uma prateleira e aperte E para guardá-lo.</div></div>';
  /** prateleiras de um modelo sem precisar do 3D aberto: roda o build com um construtor "mudo" (só registra as prateleiras) */
  function pratsSem3D(md) {
    if (PRAT[md] || !GEL[md]) return; const g = GEL[md], nada = () => null, PP = { caixa: nada, cil: nada, add: nada, esfera: nada, tubo: nada, torno: nada, plano: nada, sub(x, y, z, o, fn) { fn(PP); return null; } };
    try { geladeira(PP, { K: new Proxy({}, { get: () => () => ({}) }), W: g.w, H: g.h, D: g.d, obj: { modelo: md } }, Object.assign({ id: md }, g.s)); } catch (e) { console.warn('[280ª] prateleiras', e); }
  }
  function instalarGeladeira() {
    const d = OD.REG.geladeira; if (!d) return false; if (d._gel280) return true;
    const mods = {}; Object.keys(GEL).forEach((k) => { const g = GEL[k]; mods[k] = { rotulo: g.rotulo, info: g.info, w: g.w, d: g.d, h: g.h, build: (P, c) => geladeira(P, c, Object.assign({ id: k }, g.s)) }; });
    OD.registrar('geladeira', Object.assign({}, d, { modelos: Object.assign({}, d.modelos, mods), _gel280: true, painelExtra: painelAbastecer('🥕 Abastecer a geladeira'), wireExtra: (panel, obj) => { const b = panel.querySelector('[data-abast280]'); if (b) b.addEventListener('click', () => { const md = obj.modelo || 'duplex'; pratsSem3D(md); abastecer(obj, PRAT[md] || [], ITENS_GEL); }); } }));
    try { CC.categoria('geladeira', 'cozinha'); } catch (e) { /* ignora */ }
    return true;
  }
  if (!instalarGeladeira()) setTimeout(instalarGeladeira, 800);

  // ═════════════════════════════════════ DESPENSA ═════════════════════════════════════
  const PRAT_D = {};
  function despensa(P, c, s) {
    const { K, W, H, D } = c, mdf = K.madeira(c.cor || s.cor || 0xf1ece2, 'mdf'), pux = K.metal(0x9aa0a6, 0.3), e = 0.018, prats = [];
    P.caixa(W, e, D, 0, 0.08 + e / 2, 0, mdf); P.caixa(W, e, D, 0, H - e / 2, 0, mdf); [-1, 1].forEach((k) => P.caixa(e, H, D, k * (W / 2 - e / 2), H / 2, 0, mdf)); P.caixa(W, H - 0.08, 0.006, 0, 0.08 + (H - 0.08) / 2, -D / 2 + 0.003, mdf);
    P.caixa(W - 0.02, 0.08, 0.016, 0, 0.04, D / 2 - 0.03, mdf);   /* rodapé */
    const n = s.prat || 5, y0 = 0.08 + e, x0 = -W / 2 + e + 0.005, x1 = W / 2 - e - 0.005;
    prats.push({ x0, x1, y: y0 + 0.002, z: 0 });
    for (let i = 1; i <= n; i++) { const y = y0 + (H - e - y0) * i / (n + 1); P.caixa(W - 2 * e, e, D - 0.03, 0, y, -0.012, mdf); prats.push({ x0, x1, y: y + e / 2 + 0.002, z: -0.01 }); }
    if (!s.aberta) { const np = s.portas || 2, w = (W - 0.004) / np; for (let i = 0; i < np; i++) { const dir = np === 2 ? i === 1 : true; P.sub(-W / 2 + w * (i + 0.5) + (dir ? w / 2 : -w / 2), H / 2 + 0.04, D / 2 + 0.009, { movel: { chave: 'porta' + i, tipo: 'porta', eixo: 'y', angulo: dir ? 1.9 : -1.9 /* [281ª] para fora */ } }, (Q) => { const ox = dir ? -w / 2 : w / 2; Q.caixa(w - 0.003, H - 0.084, 0.018, ox, 0, 0, mdf, { tinta: true, r: 0.002 }); Q.caixa(0.012, 0.18, 0.014, dir ? ox - w / 2 + 0.04 : ox + w / 2 - 0.04, 0, 0.016, pux, { r: 0.004 }); if (s.temperos) for (let k = 0; k < 4; k++) { const yy = -H / 2 + 0.35 + k * 0.38; Q.caixa(w - 0.08, 0.008, 0.07, ox, yy, -0.045, mdf); Q.caixa(w - 0.08, 0.03, 0.006, ox, yy + 0.015, -0.08, mdf); } }); } }
    PRAT_D[c.obj && c.obj.modelo || s.id] = prats;
  }
  const DESP = {
    portas2: { rotulo: 'Despensa 2 portas — 80 × 45 × 200 cm (5 prateleiras)', w: 0.8, d: 0.45, h: 2.0, s: { portas: 2, prat: 5 } },
    portas2_temperos: { rotulo: 'Despensa 2 portas com porta-temperos nas portas — 90 × 50 × 210 cm', w: 0.9, d: 0.5, h: 2.1, s: { portas: 2, prat: 5, temperos: true } },
    porta1: { rotulo: 'Despensa estreita 1 porta — 45 × 45 × 200 cm', w: 0.45, d: 0.45, h: 2.0, s: { portas: 1, prat: 5 } },
    aberta: { rotulo: 'Estante de mantimentos aberta — 80 × 35 × 180 cm', w: 0.8, d: 0.35, h: 1.8, s: { aberta: true, prat: 4 } },
  };
  const ITENS_DESP = [
    [['pacote-alimento', 'arroz_5'], ['pacote-alimento', 'feijao_1'], ['pacote-alimento', 'feijao_preto']],
    [['pacote-alimento', 'espaguete'], ['pacote-alimento', 'parafuso'], ['pacote-alimento', 'fuba'], ['pacote-alimento', 'cafe_500']],
    [['pacote-alimento', 'acucar_1'], ['pacote-alimento', 'acucar_5']],
    [['pacote-alimento', 'agua_sal'], ['pacote-alimento', 'maisena'], ['pacote-alimento', 'recheada']],
    [['doce', 'goiabada_lata'], ['doce', 'chocolate'], ['leite', 'integral'], ['leite', 'integral']],
    [['pacote-alimento', 'pao_forma'], ['fruta', 'penca']],
  ];
  CC.reg('despensa', { rotulo: 'Despensa / armário de mantimentos', icone: '🥫', cat: 'cozinha', semEmpilhar: true,
    modelos: Object.fromEntries(Object.entries(DESP).map(([k, g]) => [k, { rotulo: g.rotulo, info: 'Portas abrem (E); guarde e retire mantimentos nas prateleiras.', w: g.w, d: g.d, h: g.h, build: (P, c) => despensa(P, c, Object.assign({ id: k }, g.s)) }])),
    painelExtra: painelAbastecer('🥫 Abastecer a despensa'),
    wireExtra: (panel, obj) => { const b = panel.querySelector('[data-abast280]'); if (b) b.addEventListener('click', () => { const md = obj.modelo || 'portas2', g = DESP[md]; if (!PRAT_D[md] && g) { const ps = [], e = 0.018, y0 = 0.08 + e; ps.push({ x0: -g.w / 2 + e + 0.005, x1: g.w / 2 - e - 0.005, y: y0 + 0.002, z: 0 }); for (let i = 1; i <= g.s.prat; i++) ps.push({ x0: -g.w / 2 + e + 0.005, x1: g.w / 2 - e - 0.005, y: y0 + (g.h - e - y0) * i / (g.s.prat + 1) + e / 2 + 0.002, z: -0.01 }); PRAT_D[md] = ps; } abastecer(obj, PRAT_D[md] || [], ITENS_DESP); }); } });

  // ═════════════════════════════════════ CAFETEIRA ELÉTRICA (jarra com pegador, faz café) ═════════════════════════════════════
  const CAP_RES = 1.2, CAP_JARRA = 1.2;
  const estCaf = (o) => Object.assign({ agua: 0, po: 0, jarra: true, jarraNivel: 0, jarraTipo: 'cafe', t0: 0, dur: 0, borra: false }, o.cafe280 || {});
  const PERFIL_JARRA = [[0.0, 0.0], [0.062, 0.0], [0.066, 0.006], [0.07, 0.05], [0.064, 0.1], [0.052, 0.128], [0.05, 0.14]];
  /** jarra de vidro com pegador (a mesma geometria na cafeteira e avulsa) — origem no centro do fundo; pegador em +z */
  function jarra(P, c, nivel, tipo, avulsa) {
    const { K } = c, vid = K.vidro(0xe8eef2, 0.28), pr = K.plastico(0x1b1c1f, 0.45);
    P.torno(CC.paredeFina(PERFIL_JARRA, 0.0025, 0.004), 0, 0, 0, vid, { seg: 28 });
    P.cil(0.064, 0.064, 0.012, 0, 0.006, 0, pr, { seg: 24, aberto: true });   /* anel de proteção do fundo */
    P.toro(0.051, 0.006, 0, 0.128, 0, pr, { rx: Math.PI / 2, seg: 24 });   /* aro do gargalo */
    P.cil(0.05, 0.054, 0.018, 0, 0.148, 0, pr, { seg: 24 }); P.cil(0.012, 0.012, 0.012, 0, 0.162, 0, pr, { seg: 12 });   /* tampa (com furo de passagem do café) */
    P.caixa(0.03, 0.01, 0.03, 0, 0.142, -0.06, pr, { r: 0.004 });   /* bico */
    /* PEGADOR: alça fechada (laço) presa ao aro de cima e à cinta de baixo */
    P.cil(0.069, 0.069, 0.016, 0, 0.035, 0, pr, { seg: 24, aberto: true });
    P.tubo([[0, 0.125, 0.05], [0, 0.135, 0.095], [0, 0.11, 0.118], [0, 0.06, 0.118], [0, 0.035, 0.098], [0, 0.035, 0.07]], 0.011, pr, { curvo: true, seg: 10, parte: 'pegador' });
    if (avulsa) window.Liquido.desenhar(P, c, CC.perfilInterno(PERFIL_JARRA, 0.0025, 0.004), 0, 0, { espuma: false });
    /* na cafeteira: volume do café com a altura cheia, escalado em y pelo nível (o laço do preparo anima a escala) */
    const liq = K.plastico((window.Liquido && Liquido.TIPOS && Liquido.TIPOS[tipo] && Liquido.TIPOS[tipo].cor) || 0x3b2414, 0.15);
    const m = P.torno([[0, 0], [0.062, 0], [0.066, 0.046], [0.061, 0.096], [0.05, 0.12], [0, 0.12]], 0, 0.004, 0, liq, { seg: 24, solta: true });
    if (m) { m.scale.y = Math.max(0.001, nivel || 0); m.visible = nivel > 0.001; }
    return m;
  }
  CC.reg('jarra-cafe', { rotulo: 'Jarra de vidro da cafeteira 1,2 L (com pegador)', icone: '🫖', cat: 'cozinha', mao: true, nomeMao: 'a jarra de café', modelos: {
    vidro_12: { rotulo: 'Jarra de vidro 1,2 L com pegador e tampa', info: 'Recipiente: serve café nas xícaras/canecas (despejar). Mire a chapa da cafeteira elétrica para devolvê-la.', w: 0.14, d: 0.24, h: 0.17, build: (P, c) => jarra(P, c, 0, 'cafe', true) },
  } });
  window.Liquido.registrar('jarra-cafe', { cap: CAP_JARRA, tipoPadrao: 'cafe', nivelPadrao: 0 });

  function cafeteira(P, c) {
    if (c.g && c.obj) c.g.userData.objRef = c.obj;   /* achado pela mão (água, pó, jarra) */
    const { K, W, H, D } = c, o = c.obj || {}, st = estCaf(o), corpo = K.plastico(c.cor || 0x1b1c1f, 0.4), vid = K.vidro(0xd8e6ee, 0.3), zc = -D / 2, zj = 0.035;
    const fazendo = st.t0 > 0 && st.dur > 0;
    P.caixa(W, 0.035, D, 0, 0.0175, 0, corpo, { r: 0.012, tinta: true });   /* base */
    P.cil(0.068, 0.068, 0.004, 0, 0.037, zj, K.metal(0x3a3a3a, 0.45), { seg: 26, parte: 'chapa' });   /* chapa aquecedora */
    /* coluna do reservatório (janela de nível na lateral) */
    P.caixa(W, H - 0.035, 0.085, 0, 0.035 + (H - 0.035) / 2, zc + 0.0425, corpo, { r: 0.012, tinta: true });
    P.caixa(0.004, H * 0.55, 0.05, W / 2 + 0.001, H * 0.5, zc + 0.045, vid);
    for (let i = 1; i <= 6; i++) P.caixa(0.003, 0.002, 0.012, W / 2 + 0.003, H * 0.25 + i * H * 0.075, zc + 0.03, K.plastico(0xffffff, 0.5));   /* marcas de xícaras */
    const hA = Math.max(0.0001, (fazendo ? st.agua : st.agua) / CAP_RES), agua = P.caixa(0.002, H * 0.55, 0.046, W / 2 + 0.0035, H * 0.225 + H * 0.275, zc + 0.045, K.vidro(0x7fc4ec, 0.65), { solta: true, parte: 'nivelAgua' });
    if (agua) { agua.scale.y = Math.max(0.001, hA); agua.position.y = H * 0.225 + H * 0.55 * hA / 2; agua.userData.base280 = { y0: H * 0.225, h: H * 0.55 }; }
    /* cabeçote com o porta-filtro (sobre a jarra) e a tampa basculante */
    P.caixa(W, 0.075, D - 0.04, 0, H - 0.0375, -0.02, corpo, { r: 0.014, tinta: true });
    P.cil(0.05, 0.03, 0.06, 0, H - 0.09, zj, K.plastico(0x2a2a2a, 0.5), { seg: 20 });   /* porta-filtro (cone) */
    P.cil(0.006, 0.004, 0.012, 0, H - 0.125, zj, K.plastico(0x2a2a2a, 0.5), { seg: 10 });   /* bico gotejador (corta-pingos) */
    P.sub(0, H + 0.001, zc + 0.09, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.25, rotulos: ['abrir a tampa (filtro/reservatório)', 'fechar a tampa'] } }, (Q) => {
      Q.caixa(W - 0.01, 0.012, D - 0.13, 0, 0.006, (D - 0.13) / 2, corpo, { r: 0.006, tinta: true });
    });
    if (st.po > 0) P.cil(0.042, 0.03, Math.min(0.03, 0.006 + st.po / 2000), 0, H - 0.07, zj, K.textura('po_cafe', (g, w, h) => { g.fillStyle = st.borra ? '#2a170c' : '#4a2a14'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? '#2a1608' : '#6a3a1a'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 64, 64), { seg: 18 });
    /* fio de café pingando (só preparando) */
    const fio = P.cil(0.0025, 0.0025, 0.1, 0, H - 0.18, zj, K.plastico(0x3b2414, 0.2), { solta: true, parte: 'fio280' }); if (fio) fio.visible = fazendo;
    /* jarra */
    if (st.jarra) { const g = P.sub(0, 0.039, zj, { parte: 'jarra' }, (Q) => { const lq = jarra(Q, c, st.jarraNivel, st.jarraTipo, false); if (lq) lq.userData.parte = 'liqJarra'; }); if (g) g.userData.jarra280 = true; }
    /* botão liga/desliga com LED */
    P.caixa(0.04, 0.018, 0.006, W * 0.22, 0.02, D / 2 + 0.002, K.plastico(0x111111, 0.4), { parte: 'ligar' });
    P.caixa(0.008, 0.008, 0.004, W * 0.36, 0.02, D / 2 + 0.003, fazendo ? K.led(0xef4444) : K.plastico(0x4a1010, 0.5));
  }
  function instalarCafeteira() {
    const d = OD.REG.cafeteira; if (!d || !d.modelos.eletrica) return false; if (d.modelos.eletrica._caf280) return true;
    Object.assign(d.modelos.eletrica, { rotulo: 'Cafeteira elétrica 30 xícaras (jarra de vidro com pegador, faz café de verdade) — 20 × 26 × 33 cm', info: 'Ponha água no reservatório (copo/jarra/regador com água na mão → mire a coluna) e pó (pacote de café na mão → mire a tampa); E liga. E na jarra pega pelo pegador.', build: cafeteira, _caf280: true });
    return true;
  }
  if (!instalarCafeteira()) setTimeout(instalarCafeteira, 800);
  const ehCaf = (o) => o && o.tipo === 'cafeteira' && (o.modelo || 'eletrica') === 'eletrica';

  /* preparo: água atravessa o pó e cai na jarra; 1 L ≈ 40 s de simulação */
  function ligarCafe(o) {
    const st = estCaf(o);
    if (st.t0) { const k = Math.min(1, (Date.now() - st.t0) / st.dur), passou = st.agua * k; CC.gravarObj(o, { cafe280: Object.assign(st, { t0: 0, dur: 0, agua: st.agua - passou, jarraNivel: Math.min(1, st.jarraNivel + passou / CAP_JARRA), borra: st.po > 0 }) }); toast('⏹ Cafeteira desligada.'); return; }
    if (st.agua < 0.05) { toast('💧 Ponha água no reservatório (copo, jarra ou regador com água na mão → mire a coluna da cafeteira e aperte E).'); return; }
    if (st.po < 5 || st.borra) { toast(st.borra ? '🗑 O filtro está com a borra do último café — com o pacote de café na mão, mire a tampa para trocar o pó.' : '☕ Ponha pó de café no filtro (pacote de café na mão → mire a tampa e aperte E).'); return; }
    if (!st.jarra) { toast('🫖 Coloque a jarra na chapa antes de ligar.'); return; }
    const cabe = (1 - st.jarraNivel) * CAP_JARRA; if (cabe < 0.02) { toast('A jarra está cheia — sirva o café primeiro.'); return; }
    CC.gravarObj(o, { cafe280: Object.assign(st, { t0: Date.now(), dur: Math.max(8, Math.min(st.agua, cabe) * 40) * 1000, jarraTipo: 'cafe' }) });
    toast('☕ Fazendo café… (' + Math.round(Math.min(st.agua, cabe) * 1000) + ' mL)');
  }
  function forca(st, ml) { const gpl = st.po / Math.max(0.05, ml / 1000); return gpl > 70 ? 'forte' : gpl >= 45 ? 'médio' : 'fraco'; }
  /* laço: nível da água baixa, café sobe na jarra; ao terminar grava */
  (function ganchoQ() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoQ, 400); return; } if (E._caf280) return; E._caf280 = true; let tl = 0;
    E.porQuadro.push((dt, view, eng) => { try {
      const now = Date.now(); eng = eng || (view && view._engine); const mp = view && view._map; if (!mp || (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(mp, 'cafeteira'))) return;
      (mp.objects || []).forEach((o) => {
        if (!ehCaf(o) || !o.cafe280 || !o.cafe280.t0) return; const st = estCaf(o), k = Math.min(1, (now - st.t0) / st.dur), cabe = (1 - st.jarraNivel) * CAP_JARRA, vol = Math.min(st.agua, cabe);
        if (eng && eng._group) { const root = eng._group.children.find((g) => g.userData && g.userData.objRef === o); if (root) root.traverse((m) => { const p = m.userData && m.userData.parte; if (p === 'nivelAgua' && m.userData.base280) { const f = Math.max(0.001, (st.agua - vol * k) / CAP_RES); m.scale.y = f; m.position.y = m.userData.base280.y0 + m.userData.base280.h * f / 2; } if (p === 'fio280') m.visible = true; if (p === 'liqJarra') { m.scale.y = Math.max(0.001, Math.min(1, (st.jarraNivel * CAP_JARRA + vol * k) / CAP_JARRA)); m.visible = true; } }); }
        if (k >= 1) { const ml = vol * 1000; CC.gravarObj(o, { cafe280: Object.assign(st, { t0: 0, dur: 0, agua: st.agua - vol, jarraNivel: Math.min(1, st.jarraNivel + vol / CAP_JARRA), jarraTipo: 'cafe', borra: true, forca: forca(st, ml) }) }); toast('☕ Café pronto! ' + Math.round(ml) + ' mL, ' + forca(st, ml) + '. E na jarra pega pelo pegador.'); try { if (window.UnifiedAudioManager && UnifiedAudioManager.clique) UnifiedAudioManager.clique(o.id, 0.4); } catch (e) { /* ignora */ } }
      });
      if (now - tl > 1000) tl = now;
    } catch (er) { /* ignora */ } }); })();

  /* E na cafeteira (antes do "fazer café" genérico da 260ª, prioridade 24) */
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 400); return; } if (I._caf280) return; I._caf280 = true;
    I.registrar({ id: 'cafeteira-280', prioridade: 26, alvo(mi, view) {
      const o = mi.obj; if (!ehCaf(o)) return null; const st = estCaf(o);
      if (mi.movel) return null;   /* tampa basculante: o handler de partes móveis abre/fecha */
      const naJarra = mi.parte === 'jarra' || mi.parte === 'pegador' || mi.parte === 'liqJarra';
      if (naJarra && st.jarra && !st.t0) return { rotulo: 'pegar a jarra pelo pegador' + (st.jarraNivel > 0.01 ? ' (' + Math.round(st.jarraNivel * CAP_JARRA * 1000) + ' mL de café)' : ''), executar: () => {
        const v = view || V3(); if (!window.MaoItens) return; const nivel = st.jarraNivel, tipo = st.jarraTipo;
        CC.gravarObj(o, { cafe280: Object.assign(estCaf(o), { jarra: false, jarraNivel: 0 }) });
        MaoItens.segurar(v, 'jarra-cafe', { modelo: 'vidro_12', liquido: { tipo, nivel } }, { desfazer: () => CC.gravarObj(o, { cafe280: Object.assign(estCaf(o), { jarra: true, jarraNivel: nivel, jarraTipo: tipo }) }) });
      } };
      return { rotulo: st.t0 ? 'desligar a cafeteira' : 'ligar a cafeteira (fazer café)', executar: () => ligarCafe(o) };
    } }); })();

  /* com algo na mão, perto da cafeteira: água → reservatório; pó → filtro; jarra → chapa */
  (function ganchoM() { const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(ganchoM, 400); return; } if (M._caf280) return; M._caf280 = true;
    M.registrarAlvos((view, tipo, mao) => {
      const eng = view._engine, T = eng && eng.THREE, out = []; if (!T || !mao) return out; const dados = mao.dados || {};
      (view._map.objects || []).forEach((o) => {
        if (!ehCaf(o)) return; const dx = (o.x || 0) - view._camera.x, dz = (o.y || 0) - view._camera.z; if (dx * dx + dz * dz > 9) return;
        const root = eng._group.children.find((g) => g.userData && g.userData.objRef === o); if (!root) return; root.updateMatrixWorld(true);
        const md = OD.REG.cafeteira.modelos.eletrica, H = md.h, D = md.d, st = estCaf(o), W2 = (lx, ly, lz) => root.localToWorld(new T.Vector3(lx, ly, lz)), q = root.getWorldQuaternion(new T.Quaternion());
        if (tipo === 'jarra-cafe' && !st.jarra) out.push({ w: W2(0, 0.04, 0.035), q, rotulo: 'chapa da cafeteira', acao: 'Devolver a jarra à cafeteira', encaixar: (d) => { const L = d.liquido || {}; CC.gravarObj(o, { cafe280: Object.assign(estCaf(o), { jarra: true, jarraNivel: L.nivel || 0, jarraTipo: L.tipo || 'cafe' }) }); toast('🫖 Jarra na chapa.'); } });
        const L = dados.liquido; if (window.Liquido && Liquido.ehRecipiente && Liquido.ehRecipiente(tipo) && L && L.tipo === 'agua' && L.nivel > 0.001 && st.agua < CAP_RES - 0.01) {
          out.push({ w: W2(0, H + 0.02, -D / 2 + 0.04), q: new T.Quaternion(), livre: true, inclina: -0.9, dy: 0.06, manter: true, rotulo: 'reservatório', acao: 'Pôr água no reservatório da cafeteira', encaixar: (d) => {
            const cap = Liquido.capDe ? Liquido.capDe(tipo, d.modelo) : 0.3, vol = (d.liquido.nivel || 0) * cap, cabe = CAP_RES - estCaf(o).agua, passa = Math.min(vol, cabe);
            CC.gravarObj(o, { cafe280: Object.assign(estCaf(o), { agua: estCaf(o).agua + passa }) }); toast('💧 ' + Math.round(passa * 1000) + ' mL de água no reservatório (' + Math.round((estCaf(o).agua) * 1000) + ' mL).');
            return Object.assign({}, d, { liquido: { tipo: 'agua', nivel: Math.max(0, (vol - passa) / cap) } });
          } });
        }
        if (tipo === 'pacote-alimento' && dados.modelo === 'cafe_500') out.push({ w: W2(0, H + 0.03, 0.03), q: new T.Quaternion(), livre: true, inclina: -1.1, dy: 0.08, manter: true, rotulo: 'filtro', acao: st.borra ? 'Trocar o filtro e pôr 10 g de pó' : 'Pôr pó de café no filtro (+10 g)', encaixar: (d) => { const s2 = estCaf(o), po = s2.borra ? 10 : Math.min(80, s2.po + 10); CC.gravarObj(o, { cafe280: Object.assign(s2, { po, borra: false }) }); toast('☕ ' + po + ' g de pó no filtro' + (s2.agua > 0.05 ? ' (para ' + Math.round(s2.agua * 1000) + ' mL: ' + forca({ po }, s2.agua * 1000) + ')' : '') + '.'); return d; } });
      });
      return out;
    });
  })();

  // ═════════════════════════════════════ ASPIRADOR / ENCERADEIRA ═════════════════════════════════════
  function aspirador(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado), cor = K.plastico(c.cor || s.cor || 0xc62828, 0.35), pr = K.plastico(0x1b1b1b, 0.5), vid = K.vidro(0xd6e2ea, 0.4);
    if (s.tipo === 'po') {   /* de pó com rodas: corpo, depósito transparente, mangueira sanfonada, tubo rígido e bocal */
      P.esfera(0.16, 0, 0.13, 0, cor, { sx: 1.35, sy: 0.75, seg: 24, tinta: true }); P.cil(0.09, 0.08, 0.14, -0.08, 0.2, 0, vid, { seg: 20 }); P.cil(0.092, 0.092, 0.02, -0.08, 0.28, 0, pr, { seg: 20 });
      [[-0.15, 0.1], [-0.15, -0.1]].forEach(([x, z]) => P.cil(0.07, 0.07, 0.03, x, 0.07, z * 1.25, pr, { rx: Math.PI / 2, seg: 20 })); P.esfera(0.025, 0.18, 0.025, 0, pr, { seg: 10 });
      P.caixa(0.08, 0.025, 0.03, 0.1, 0.24, 0, pr, { r: 0.01 }); P.caixa(0.02, 0.012, 0.004, 0.06, 0.23, 0.11, lig ? K.led(0x22c55e) : K.plastico(0x0a3a1a, 0.5));
      const m = []; for (let i = 0; i <= 12; i++) { const t = i / 12; m.push([0.2 + t * 0.35, 0.16 + Math.sin(t * Math.PI) * 0.12 - t * 0.02, t * 0.2]); } P.tubo(m, 0.02, K.plastico(0x5a5a5a, 0.6), { curvo: true, seg: 10 });
      for (let i = 0; i < 24; i++) { const t = i / 24, p = m[Math.round(t * 12)]; P.toro(0.021, 0.003, p[0], p[1], p[2], pr, { ry: -0.5, seg: 12, segT: 4 }); }
      P.tubo([[0.53, 0.145, 0.185], [0.62, 0.12, 0.31]], 0.022, pr, { seg: 10 }); P.tubo([[0.6, 0.125, 0.285], [0.985, 0.035, 0.81]], 0.016, K.metal(0xc8ccd0, 0.3), { seg: 12 });   /* [378ª] punho e tubo rígido: da mangueira ao bocal (o tubo passava por cima, solto) */
      P.caixa(0.28, 0.03, 0.07, 1.0, 0.015, 0.83, pr, { r: 0.01, ry: -0.6 }); P.caixa(0.27, 0.004, 0.02, 1.0, 0.002, 0.83, K.tecido(0x777777), { ry: -0.6 });
    } else if (s.tipo === 'vertical') {   /* vertical sem fio: cabo, motor/ciclone, bateria, bocal com escova rotativa */
      P.cil(0.014, 0.014, 0.7, 0, 0.45, 0, K.metal(0xc8ccd0, 0.3), { seg: 12 }); P.caixa(0.05, 0.12, 0.04, 0, 0.86, 0, pr, { r: 0.015 });
      P.cil(0.045, 0.045, 0.2, 0, 0.72, 0.05, vid, { seg: 18 }); P.cil(0.05, 0.05, 0.06, 0, 0.85, 0.05, cor, { seg: 18, tinta: true }); P.caixa(0.05, 0.08, 0.05, 0, 0.8, -0.05, cor, { r: 0.01, tinta: true });
      P.caixa(0.26, 0.05, 0.1, 0, 0.025, 0.03, cor, { r: 0.015, tinta: true }); P.cil(0.003, 0.003, 0.004, 0.11, 0.05, 0.08, lig ? K.led(0x22c55e) : K.plastico(0x0a3a1a, 0.5));
      P.sub(0, 0.022, 0.04, { gira: lig ? { eixo: 'x', vel: 25 } : null }, (Q) => { Q.cil(0.02, 0.02, 0.24, 0, 0, 0, K.tecido(0x333333), { rz: Math.PI / 2, seg: 12 }); for (let i = 0; i < 6; i++) Q.caixa(0.24, 0.004, 0.006, 0, Math.cos(i) * 0.02, Math.sin(i) * 0.02, K.plastico(0xc62828, 0.4), { rx: i }); });
    } else {   /* portátil de mão */
      P.cil(0.045, 0.04, 0.22, 0, 0.05, 0, cor, { rz: Math.PI / 2, seg: 18, tinta: true }); P.cil(0.042, 0.03, 0.1, -0.15, 0.05, 0, vid, { rz: Math.PI / 2, seg: 18 }); P.caixa(0.06, 0.02, 0.03, -0.22, 0.04, 0, pr, { r: 0.006 });
      P.tubo([[-0.045, 0.082, 0], [-0.03, 0.122, 0], [0.03, 0.138, 0], [0.08, 0.124, 0], [0.098, 0.082, 0]], 0.0125, pr, { curvo: true, seg: 8 }); P.caixa(0.026, 0.008, 0.016, 0.0, 0.095, 0, pr, { r: 0.003 });   /* [378ª] alça presa ao corpo nas duas pontas (uma ficava para fora) e o botão */
    }
  }
  CC.reg('aspirador', { rotulo: 'Aspirador (de pó com rodas, vertical sem fio, portátil)', icone: '🧹', cat: 'casa', ligarSemParte: true, modelos: {
    po: { rotulo: 'Aspirador de pó 1400 W com rodas, mangueira e tubo (sem saco)', info: 'E liga/desliga', w: 1.2, d: 1.0, h: 0.55, build: (P, c) => aspirador(P, c, { tipo: 'po' }) },
    vertical: { rotulo: 'Aspirador vertical sem fio (ciclone, escova rotativa) — 1,1 m', w: 0.26, d: 0.16, h: 0.93, build: (P, c) => aspirador(P, c, { tipo: 'vertical', cor: 0x6b21a8 }) },
    mao: { rotulo: 'Aspirador portátil de mão', w: 0.3, d: 0.1, h: 0.16, build: (P, c) => aspirador(P, c, { tipo: 'mao', cor: 0xf2f2f2 }) },
  } });
  CC.ligavel('aspirador', ['ligar o aspirador', 'desligar o aspirador']);
  function enceradeira(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado), cor = K.plastico(c.cor || 0xd9dcdf, 0.35), pr = K.plastico(0x1b1b1b, 0.5);
    P.cil(0.2, 0.21, 0.05, 0, 0.055, 0, cor, { seg: 28, tinta: true }); P.cil(0.21, 0.21, 0.015, 0, 0.03, 0, K.borracha(0x2a2a2a), { seg: 28 });   /* saia/para-choque */
    P.cil(0.09, 0.1, 0.17, 0, 0.165, 0, cor, { seg: 22, tinta: true }); P.cil(0.06, 0.06, 0.02, 0, 0.26, 0, pr, { seg: 16 });   /* motor */
    P.sub(0, 0.012, 0, { gira: lig ? { eixo: 'y', vel: 18 } : null }, (Q) => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; Q.cil(0.08, 0.08, 0.02, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1, K.madeira(0x9a6a3a), { seg: 18 }); Q.cil(0.075, 0.075, 0.012, Math.cos(a) * 0.1, -0.008, Math.sin(a) * 0.1, K.tecido(0x8a6a3a), { seg: 18 }); } });   /* 3 escovas */
    P.cil(0.014, 0.014, 1.0, 0, 0.72, 0.18, K.metal(0xc8ccd0, 0.3), { rx: 0.38, seg: 12 }); P.caixa(0.42, 0.03, 0.03, 0, 1.18, 0.36, pr, { r: 0.012 }); [-1, 1].forEach((k) => P.cil(0.018, 0.018, 0.1, k * 0.2, 1.18, 0.36, K.borracha(), { rz: Math.PI / 2, seg: 12 }));
    P.caixa(0.04, 0.012, 0.03, 0.12, 1.16, 0.38, K.plastico(0xc62828, 0.4)); P.tubo([[0.05, 0.25, -0.06], [0.1, 0.3, -0.2], [0.05, 0.05, -0.3]], 0.005, pr, { cabo: 1, curvo: true, seg: 6 });
  }
  CC.reg('enceradeira', { rotulo: 'Enceradeira / lustradora doméstica (3 escovas)', icone: '🪩', cat: 'casa', ligarSemParte: true, modelos: {
    tres_escovas: { rotulo: 'Enceradeira 3 escovas 420 W — Ø 42 cm, cabo 1,2 m', info: 'E liga/desliga (escovas giram)', w: 0.44, d: 0.62, h: 1.22, build: (P, c) => enceradeira(P, c, {}) },
  } });
  CC.ligavel('enceradeira', ['ligar a enceradeira', 'desligar a enceradeira']);

  window.EletroCasa280 = { geladeira, despensa, cafeteira, jarra, ligarCafe, abastecer, localParaMapa, pratsSem3D, ITENS_GEL, ITENS_DESP, GEL, DESP, PRAT, PRAT_D };
})();
