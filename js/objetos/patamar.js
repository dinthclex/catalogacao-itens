/* =====================================================================================================================
 * js/objetos/patamar.js — [282ª rodada, 23/10/2026] PATAMAR (objeto individual) para escadas e rampas.
 *
 * Pedido: "Apesar de a escada e a rampa ter como colocar patamar, deve ter um objeto patamar individual para poder colocar em escadas e rampas."
 * e "Deve ser possível colocar no patamar nenhum pilar ou a quantidade que se selecionar, podendo posicioná-los e definir a sua seção
 * transversal, altura (podendo ir até o chão ou não). Mesma sistemática dos 'Volumes' do pilar/viga, só que são pilares."
 *   • Laje de concreto Largura × Profundidade com o PISO na Altura do objeto (o nível do patamar); espessura configurável; embaixo: vão livre
 *     (laje sobre pilares) ou preenchido até o chão.
 *   • Pilares: lista (js/objetos/estrutura-itens.js) — nenhum ou quantos quiser, cada um com posição, seção (retangular/redonda), "vai até
 *     o chão" ou altura própria. Padrão: um em cada canto.
 *   • Piso: concreto liso, concreto lavado (granilha) ou granilite (placas claras/escuras configuráveis como no piso); guia de balizamento e
 *     guarda-corpo/corrimão opcionais em cada lado (tubo de seção constante), para fechar os lados livres quando encostado numa escada/rampa.
 *   • Dá para andar em cima no Ver em 3D (superfície = Altura) e passar por baixo do vão livre.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Itens282 || !window.ODRampaCanteiro) return;
  const OD = window.ObjDet, IT = window.Itens282, RC = window.ODRampaCanteiro;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cm = (m) => Math.round(m * 1000) / 10;
  const PAD = { espessura: 0.12, cheio: false, piso: 'liso', guia: false, guiaH: 0.08, guiaL: 0.12, lados: { frente: false, tras: false, esq: false, dir: false }, corrimao: 'guarda', corCorrimao: '#e8b81a', diam: 0.045 };
  const cfgModelo = (o) => { const d = OD.REG.patamar, m = d && (d.modelos[o && o.modelo] || d.modelos[d.padrao]); return (m && m.cfg) || {}; };
  const cfg = (o) => { const mc = cfgModelo(o), r = Object.assign({}, PAD, mc, (o && o.patamar282) || {}); r.lados = Object.assign({}, PAD.lados, mc.lados || {}, ((o && o.patamar282) || {}).lados || {}); return r; };
  function padraoPilares(W, D) { const b = 0.2, d = 0.2; return [[d / 2, b / 2], [d / 2, W - b / 2], [D - d / 2, b / 2], [D - d / 2, W - b / 2]].map(([u, x], i) => ({ id: 'pp' + i, nome: 'Pilar ' + (i + 1), on: true, u: +u.toFixed(4), x: +x.toFixed(4), b, d, ateChao: true, alt: 1, forma: 'ret' })); }
  const pilaresDe = (o, s, W, D) => (Array.isArray(s.pilares) ? s.pilares : padraoPilares(W, D));

  function construir(P, c) {
    const { K, T, W, H, D, obj } = c, s = cfg(obj), t = cl(num(s.espessura, 0.12), 0.03, Math.max(0.03, H)), conc = RC.texConcreto(K, 'liso', '#9c9d98', false), gran = RC.texConcreto(K, 'granilha', '#8f908b', true);
    /* [356ª] "deve ser possível colocar qualquer textura, assim como o objeto Piso e o objeto Escada [...] Deve ser possível deixar a textura que
       já vem, por padrão, no objeto Escada." — além de concreto liso/lavado e granilite: qualquer desenho da lista do Piso (o mesmo material do
       Piso, numa placa por cima, em metros) e "Como a Escada" (a cor lisa da escada, #8a92a3 ou a Cor do patamar). */
    let topo = s.piso === 'granilha' ? gran : conc, mPiso = null;
    const PC = window.PisoCustom, eng = window.View3D && View3D._engine;
    if (s.piso === 'escada') topo = new T.MeshLambertMaterial({ color: new T.Color(typeof obj.cor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.cor) ? obj.cor : '#8a92a3') });
    else if (PC && PC.PADROES && PC.PADROES[s.piso] && s.piso !== 'granilite' && s.piso !== 'nenhum' && eng && typeof PC.materialPadrao === 'function') {
      try { mPiso = PC.materialPadrao(eng, Object.assign({}, obj, { tipo: 'piso', padrao: s.piso, acabamento: s.piso === 'lajota60' ? 'lajota' : 'liso' }), T, '#8a92a3', false); } catch (e) { mPiso = null; }
    }
    const y0 = s.cheio ? 0 : Math.max(0, H - t);
    P.caixa(W, H - y0, D, 0, (H + y0) / 2, 0, topo);
    if (mPiso) { const g = new T.PlaneGeometry(W, D), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * W, (uv.getY(i) - 0.5) * D); P.add(g, mPiso, 0, H + 0.0015, 0, { rx: -Math.PI / 2 }); }
    if (s.piso === 'granilite' && window.PisosReferencia && PisosReferencia.desenharGranilite) {
      const cfgG = PisosReferencia.cfgDe ? PisosReferencia.cfgDe(obj, 'granilite') : null, k = Math.min(2048 / Math.max(W, D), 180);
      const m = K.textura('patamar282_gr_' + W.toFixed(2) + 'x' + D.toFixed(2) + JSON.stringify(cfgG || {}).replace(/[^\w.#-]/g, ''), (g, w, h) => { try { g.drawImage(PisosReferencia.desenharGranilite(W, D, cfgG), 0, 0, w, h); } catch (e) { g.fillStyle = '#d6d0c3'; g.fillRect(0, 0, w, h); } }, Math.max(32, Math.round(W * k)), Math.max(32, Math.round(D * k)), { roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      P.add(new T.PlaneGeometry(W, D), m, 0, H + 0.0015, 0, { rx: -Math.PI / 2 });
    }
    /* guia de balizamento nos lados marcados */
    const L = s.lados, gH = cl(num(s.guiaH, 0.08), 0.03, 0.3), gL = cl(num(s.guiaL, 0.12), 0.04, 0.4);
    if (s.guia) {
      const zf = L.frente ? D / 2 - gL : D / 2, zt = L.tras ? -D / 2 + gL : -D / 2;
      if (L.frente) P.caixa(W, gH, gL, 0, H + gH / 2, D / 2 - gL / 2, conc); if (L.tras) P.caixa(W, gH, gL, 0, H + gH / 2, -D / 2 + gL / 2, conc);
      if (L.esq) P.caixa(gL, gH, zf - zt, -W / 2 + gL / 2, H + gH / 2, (zf + zt) / 2, conc); if (L.dir) P.caixa(gL, gH, zf - zt, W / 2 - gL / 2, H + gH / 2, (zf + zt) / 2, conc);
    }
    /* guarda-corpo / corrimão (tubo de seção constante) nos lados marcados */
    if (s.corrimao !== 'nenhum' && (L.frente || L.tras || L.esq || L.dir)) {
      const r = cl(num(s.diam, 0.045), 0.02, 0.08) / 2, met = K.pintado(s.corCorrimao || '#e8b81a'), e = s.guia ? gL / 2 : 0.06, alts = s.corrimao === 'simples' ? [0.92] : s.corrimao === 'duplo' ? [0.7, 0.92] : [0.7, 0.92, 1.05], yB = s.guia ? gH : 0;
      const seg = { tras: [[-W / 2 + e, -D / 2 + e], [W / 2 - e, -D / 2 + e]], dir: [[W / 2 - e, -D / 2 + e], [W / 2 - e, D / 2 - e]], frente: [[W / 2 - e, D / 2 - e], [-W / 2 + e, D / 2 - e]], esq: [[-W / 2 + e, D / 2 - e], [-W / 2 + e, -D / 2 + e]] };
      const ordem = ['tras', 'dir', 'frente', 'esq'], linhas = []; let atual = null;
      const ini = ordem.findIndex((k, i) => L[k] && !L[ordem[(i + 3) % 4]]);
      if (ini < 0) linhas.push(ordem.map((k) => seg[k][0]).concat([seg.tras[0]]));
      else for (let q = 0; q < 4; q++) { const k = ordem[(ini + q) % 4]; if (L[k]) { if (!atual) { atual = [seg[k][0]]; linhas.push(atual); } atual.push(seg[k][1]); } else atual = null; }
      linhas.forEach((ln) => {
        alts.forEach((ha) => P.tuboDobrado(ln.map(([x, z]) => [x, H + ha, z]), r, met, { seg: 12, raio: 0.06 }));
        for (let i = 0; i < ln.length; i++) { P.cil(r, r, Math.max(alts[alts.length - 1] - yB, 0.05), ln[i][0], H + yB + (alts[alts.length - 1] - yB) / 2, ln[i][1], met, { seg: 10 }); if (i < ln.length - 1) { const a = ln[i], b = ln[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / 1.4); for (let q = 1; q <= n; q++) { const f = q / (n + 1); P.cil(r, r, alts[alts.length - 1] - yB, a[0] + (b[0] - a[0]) * f, H + yB + (alts[alts.length - 1] - yB) / 2, a[1] + (b[1] - a[1]) * f, met, { seg: 10 }); } } }
      });
    }
    /* pilares (lista) */
    if (!s.cheio) pilaresDe(obj, s, W, D).forEach((p) => {
      if (p.on === false) return; const b = cl(num(p.b, 0.2), 0.03, W), d = cl(num(p.d, 0.2), 0.03, D), y1 = H - t, yb = p.ateChao === false ? Math.max(0, y1 - Math.max(0.02, num(p.alt, 1))) : 0; if (y1 - yb < 0.02) return;
      const x = -W / 2 + num(p.x, b / 2), z = -D / 2 + num(p.u, d / 2);
      if (p.forma === 'circ') P.add(new T.CylinderGeometry(b / 2, b / 2, y1 - yb, 24), conc, x, (y1 + yb) / 2, z, { sz: d / b }); else P.caixa(b, y1 - yb, d, x, (y1 + yb) / 2, z, conc);
    });
  }
  const sel = RC.sel, campo = RC.campo, chk = RC.chk;
  function cfgLista(o, s, W, D) {
    const r4 = (v) => +(+v).toFixed(4);
    return { id: 'pat282-pil', pref: 'patpl', titulo: '🏛️ Pilares', rotNovo: 'Pilar', lista: pilaresDe(o, s, W, D), dica: 'Nenhum ou quantos quiser. Posição pelo centro: X a partir da borda −x (esquerda no 2D sem giro), Y a partir da borda −y (de cima no 2D).',
      campos: [{ f: 'x', rot: 'X (cm)' }, { f: 'u', rot: 'Y (cm)' }, { f: 'b', rot: 'Seção — largura (cm)', minV: 0.03 }, { f: 'd', rot: 'Seção — profundidade (cm)', minV: 0.03 }, { f: 'forma', rot: 'Seção', tipo: 'sel', ops: [['ret', 'Retangular'], ['circ', 'Redonda (Ø = largura)']] },
        { f: 'ateChao', rot: 'Vai até o chão', tipo: 'chk', tit: 'Desmarcado: o pilar desce só a Altura abaixo da laje' }, { f: 'alt', rot: 'Altura (cm)', minV: 0.02, se: (it) => it.ateChao === false }],
      snaps: [{ rot: '⇤', tit: 'Borda −x', f: 'x', v: (it) => r4(num(it.b, 0.2) / 2) }, { rot: '◎', tit: 'Centro em x', f: 'x', v: () => r4(W / 2) }, { rot: '⇥', tit: 'Borda +x', f: 'x', v: (it) => r4(W - num(it.b, 0.2) / 2) },
        { rot: '⤒', tit: 'Borda −y', f: 'u', v: (it) => r4(num(it.d, 0.2) / 2) }, { rot: '↕', tit: 'Centro em y', f: 'u', v: () => r4(D / 2) }, { rot: '⤓', tit: 'Borda +y', f: 'u', v: (it) => r4(D - num(it.d, 0.2) / 2) }],
      novo: (lst) => { const u = lst[lst.length - 1] || { x: 0.1, u: 0.1, b: 0.2, d: 0.2, ateChao: true, alt: 1, forma: 'ret' }; return Object.assign({}, u, { id: IT.uid('pp'), nome: 'Pilar ' + (lst.length + 1), on: true, x: r4(Math.min(W - num(u.b, 0.2) / 2, num(u.x, 0) + 0.5)) }); } };
  }
  const medidas = (o) => { const d = OD.REG.patamar, m = d.modelos[o.modelo] || d.modelos[d.padrao]; return { W: num(o.largura, m.w), D: num(o.profundidade, m.d), H: num(o.altura, m.h) }; };
  OD.registrar('patamar', { rotulo: 'Patamar (escadas e rampas)', padrao: 'laje', semEmpilhar: true, naoApoio: false, icone: '⬛', modelos: {
    laje: { rotulo: 'Patamar de concreto sobre pilares — 1,20 × 1,20 m, piso a 0,90 m', info: 'Laje de 12 cm com um pilar em cada canto (lista editável)', w: 1.2, d: 1.2, h: 0.9, build: construir },
    largo: { rotulo: 'Patamar largo de escada em U — 2,70 × 1,30 m, piso a 1,44 m', w: 2.7, d: 1.3, h: 1.44, build: construir },
    rampa: { rotulo: 'Patamar de rampa (NBR 9050: 1,50 × 1,50 m), piso a 0,80 m, guarda-corpo em dois lados', w: 1.5, d: 1.5, h: 0.8, cfg: { guia: true, lados: { frente: true, dir: true } }, build: construir },
    macico: { rotulo: 'Patamar maciço (preenchido até o chão) — 1,20 × 1,20 m, piso a 0,54 m', w: 1.2, d: 1.2, h: 0.54, cfg: { cheio: true }, build: construir },
  },
  painelExtra(o) {
    const s = cfg(o), M = medidas(o), L = s.lados, PR = window.PisosReferencia;
    return '<div class="map-panel-section pat282"><div class="map-panel-section-title">⬛ Patamar</div>'
      + '<div style="font-size:11px;opacity:.8">A Altura do objeto é o nível do piso do patamar (' + cm(M.H) + ' cm). Encoste-o no fim de um lance de escada ou de rampa.</div>'
      + campo('Espessura da laje (cm)', 'pt-esp', cm(num(s.espessura, 0.12)), ' min="3" max="100" step="0.5"', '')
      + sel('pt-cheio', 'Embaixo', [['vao', 'Vão livre (laje sobre pilares)'], ['cheio', 'Preenchido até o chão']], s.cheio ? 'cheio' : 'vao', '')
      + sel('pt-piso', 'Piso', [['escada', 'Como a Escada (o padrão dela: cor lisa)'], ['liso', 'Concreto liso'], ['granilha', 'Concreto lavado (granilha)'], ['granilite', 'Granilite do corredor (placas claras e escuras, 125 / 125 / 250 / 250 cm)']].concat(window.PisoCustom && PisoCustom.PADROES ? Object.keys(PisoCustom.PADROES).filter((k) => k !== 'nenhum' && k !== 'granilite').map((k) => [k, PisoCustom.PADROES[k] + ' (do Piso)']) : []), s.piso, 'Os mesmos desenhos do Piso e da Escada')
      + (s.piso === 'granilite' && PR && PR.painelHtml ? PR.painelHtml(o, 'granilite') : '')
      + '<div style="font-size:12px;font-weight:600;margin:6px 0 2px">Lados livres (guia e guarda-corpo)</div><div style="display:flex;gap:8px;flex-wrap:wrap">'
      + [['frente', 'Frente (+y)'], ['tras', 'Trás (−y)'], ['esq', 'Esquerda (−x)'], ['dir', 'Direita (+x)']].map(([k, r]) => chk('pt-l-' + k, r, !!L[k], 'Lado sem nada encostado: recebe guia e guarda-corpo')).join('') + '</div>'
      + chk('pt-guia', 'Guia de balizamento nos lados livres', !!s.guia, '') + sel('pt-cor', 'Proteção nos lados livres', [['guarda', 'Guarda-corpo 1,05 m + corrimãos 0,70 e 0,92 m'], ['duplo', 'Corrimão duplo 0,70 e 0,92 m'], ['simples', 'Corrimão 0,92 m'], ['nenhum', 'Nenhuma']], s.corrimao, '')
      + RC.cor('pt-cc', 'Cor do tubo', s.corCorrimao || '#e8b81a') + '</div>'
      + (s.cheio ? '' : '<div class="map-panel-section">' + IT.secao(cfgLista(o, s, M.W, M.D)) + '</div>');
  },
  wireExtra(panel, obj, ctx, salvar) {
    const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj, up = (p, re) => { salvar({ patamar282: Object.assign({}, vivo().patamar282 || {}, p) }); if (re) RC.reabrir(panel, obj, ctx); };
    RC.ligar(panel, 'pt-esp', (v) => up({ espessura: cl(v / 100, 0.03, 1) })); RC.ligar(panel, 'pt-cheio', (v) => up({ cheio: v === 'cheio' }, true), 'txt'); RC.ligar(panel, 'pt-piso', (v) => up({ piso: v }, true), 'txt');
    ['frente', 'tras', 'esq', 'dir'].forEach((k) => RC.ligar(panel, 'pt-l-' + k, (v) => up({ lados: Object.assign({}, cfg(vivo()).lados, { [k]: v }) }), 'chk'));
    RC.ligar(panel, 'pt-guia', (v) => up({ guia: v }), 'chk'); RC.ligar(panel, 'pt-cor', (v) => up({ corrimao: v }), 'txt'); RC.ligar(panel, 'pt-cc', (v) => up({ corCorrimao: v }), 'txt');
    if (window.PisosReferencia && PisosReferencia.ligarPainel && panel.querySelector('.pat282 #obj-pisoref-wrap')) PisosReferencia.ligarPainel(panel, vivo(), salvar);
    const M = medidas(vivo()), c = cfgLista(vivo(), cfg(vivo()), M.W, M.D); c.gravar = (lista) => up({ pilares: lista }); c.redesenhar = () => RC.reabrir(panel, obj, ctx); IT.ligar(panel, c);
  } });
  if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos.patamar)) InfraTipos.registrar('patamar', { rotulo: 'Patamar (escadas e rampas)', categoria: 'estrutura', especial: false, perfil: { w: 1.2, d: 1.2, h: 0.9, y0: 0, color: 0x9c9d98 }, icone: '<rect x="3" y="9" width="18" height="5"/><path d="M5 14v6M19 14v6"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('patamar', 'estrutura');
  OD.registrar('patamar', OD.REG.patamar);   /* de novo depois do InfraTipos (mesmo padrão da rampa/canteiro) */
  /* superfície para andar (topo = Altura) */
  if (RC.SUPERFICIE) RC.SUPERFICIE.patamar = (o, lx, lz) => { const M = medidas(o); if (Math.abs(lx) > M.W / 2 + 1e-6 || Math.abs(lz) > M.D / 2 + 1e-6) return null; return M.H; };
  /* 2D: contorno e pilares tracejados */
  if (window.ObjectTypes) { const t = ObjectTypes.get('patamar') || {}; t.matchesDraw2D = (o) => o.tipo === 'patamar'; t.draw2D = (renderer, ctx, o, box, sc, sw) => {
    const M = medidas(o), s = cfg(o), kx = box.w / M.W, kz = box.h / M.D; ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = Math.max(1, sw * 0.7);
    const fs = Math.max(7, Math.min(12, Math.min(box.w, box.h) * 0.16)); ctx.font = fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; if (box.w > fs * 5) ctx.fillText('patamar ' + cm(M.H) + ' cm', 0, 0);
    if (!s.cheio) { ctx.setLineDash([3, 2]); pilaresDe(o, s, M.W, M.D).forEach((p) => { if (p.on === false) return; const b = num(p.b, 0.2), d = num(p.d, 0.2), x = -M.W / 2 + num(p.x, 0), z = -M.D / 2 + num(p.u, 0); ctx.strokeRect((x - b / 2) * kx, (z - d / 2) * kz, b * kx, d * kz); }); }
    ctx.restore(); }; }
  window.Patamar282 = { cfg, construir, padraoPilares };
})();
