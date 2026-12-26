/* =====================================================================================================================
 * js/objetos/od-vidros.js — [235ª rodada] VIDROS DE FACHADA E PORTAS DE VIDRO COMO OBJETOS, COM COLISÃO CONFIGURÁVEL (tipo 'vidro-entrada').
 *
 * Pedido (limitação da 234ª): "os vidros da fachada e da porta da entrada como objetos com colisão configurável".
 *  • Modelos: painel fixo de vidro temperado (fachada), porta automática de correr (2 folhas) e porta pivotante (1 folha).
 *  • Propriedades: "Colisão" (padrão: ligada — o personagem não atravessa o vidro; desligada, atravessa) e, nas portas de correr,
 *    "Abre sozinha ao aproximar" (padrão: ligada — sensor de presença a 2,8 m; com a porta aberta o vão fica livre).
 *    A porta pivotante abre/fecha com E (ou fica sempre aberta, se a pessoa preferir).
 *  • Museu e Biblioteca: o painel deles ganhou "🪟 Pôr vidros da entrada como objetos", que coloca estas peças no vão de entrada de cada
 *    modelo (o prédio não muda) — cada uma pode ser movida, apagada e configurada como qualquer objeto.
 * Colisão: Estruturas (paredes locais) — fixas para o painel e os batentes; as folhas entram como parte dinâmica (Estruturas.extra) só
 * enquanto a porta está fechada. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const VIVOS = new Map();   /* id → { g, obj, folhas: [mesh/grupo…], k (0 fechada → 1 aberta), alvo } */
  const temColisao = (o) => !(o && o.colisao === false);

  function batentes(P, c, W, H, K) {
    const al = K.metal(0x9ca3af), e = 0.06;
    [-1, 1].forEach((s) => P.caixa(e, H, 0.1, s * (W / 2 - e / 2), H / 2, 0, al));
    P.caixa(W, e, 0.1, 0, H - e / 2, 0, al);
    return al;
  }
  const modelos = {
    painel: { rotulo: 'Painel de vidro temperado da fachada (1,20 × 2,60 m, 10 mm)', w: 1.2, d: 0.1, h: 2.6, build(P, c) {
      const { K, W, H } = c, al = K.metal(0x9ca3af); P.caixa(W - 0.04, H - 0.06, 0.01, 0, H / 2 + 0.01, 0, K.vidro(0xbfe3f2, 0.28)); P.caixa(W, 0.05, 0.08, 0, 0.025, 0, al); P.caixa(W, 0.05, 0.08, 0, H - 0.025, 0, al);
    } },
    porta_correr: { rotulo: 'Porta automática de vidro, de correr (2 folhas, 2,00 × 2,40 m, sensor de presença)', w: 2.0, d: 0.12, h: 2.4, build(P, c) {
      const { K, W, H } = c, vid = K.vidro(0xbfe3f2, 0.3), al = batentes(P, c, W, H, K);
      P.caixa(W, 0.18, 0.2, 0, H + 0.09, 0, K.metal(0x6b7280));   /* caixa do motor e do sensor */
      P.caixa(0.12, 0.03, 0.03, 0, H + 0.02, 0.11, K.emissor(0x22c55e, 0.8));
      const fw = (W - 0.12) / 2;
      [-1, 1].forEach((s) => P.sub(s * fw / 2, 0, 0.02 * s, { parte: s < 0 ? 'folhaE' : 'folhaD' }, (Q) => { Q.caixa(fw, H - 0.08, 0.012, 0, (H - 0.06) / 2, 0, vid); Q.caixa(fw, 0.04, 0.03, 0, 0.02, 0, al); Q.caixa(0.03, H - 0.08, 0.03, -s * (fw / 2 - 0.015), (H - 0.06) / 2, 0, al); }));
    }, depois(g, c) { registrarVivo(g, c, 'correr'); } },
    porta_pivotante: { rotulo: 'Porta de vidro pivotante (1 folha, 1,00 × 2,40 m)', w: 1.0, d: 0.1, h: 2.4, build(P, c) {
      const { K, W, H } = c, vid = K.vidro(0xbfe3f2, 0.3), al = batentes(P, c, W, H, K);
      P.sub(-W / 2 + 0.07, 0, 0, { parte: 'folhaP' }, (Q) => { Q.caixa(W - 0.14, H - 0.1, 0.012, (W - 0.14) / 2, (H - 0.08) / 2 + 0.01, 0, vid); Q.cil(0.012, 0.012, 0.35, W - 0.24, 1.05, 0.05, K.cromo(), { seg: 8 }); [-0.13, 0.13].forEach((dy) => Q.cilDeitado(0.008, 0.05, 'z', W - 0.24, 1.05 + dy, 0.026, K.cromo(), { seg: 8 })); });   /* [378ª] fixações do puxador no vidro */
    }, depois(g, c) { registrarVivo(g, c, 'pivo'); } },
  };
  function registrarVivo(g, c, tipo) {
    if (c.wf) return; const folhas = [];
    g.traverse((x) => { const p = x.userData && x.userData.parte; if (p === 'folhaE' || p === 'folhaD' || p === 'folhaP') folhas.push(x); });
    folhas.forEach((f) => { f.userData.x0 = f.position.x; });
    const ant = VIVOS.get(c.obj.id), k = ant ? ant.k : (c.obj.portaAberta ? 1 : 0);
    VIVOS.set(c.obj.id, { g, obj: c.obj, folhas, tipo, k, alvo: k, W: c.W, H: c.H });
    pose(VIVOS.get(c.obj.id));
  }
  function pose(V) {
    const fw = (V.W - 0.12) / 2;
    V.folhas.forEach((f) => {
      const p = f.userData.parte;
      if (p === 'folhaE') f.position.x = f.userData.x0 - fw * 0.95 * V.k;
      else if (p === 'folhaD') f.position.x = f.userData.x0 + fw * 0.95 * V.k;
      else f.rotation.y = -Math.PI / 2 * 0.95 * V.k;
    });
    const aberta = V.k > 0.6;
    if (V._aberta !== aberta && window.Estruturas) { V._aberta = aberta; Estruturas.extra(V.obj, 'folhas', aberta || !temColisao(V.obj) ? null : { paredes: [[-V.W / 2 + 0.06, 0, V.W / 2 - 0.06, 0, 0, V.H, 0.06]] }); }
  }
  function quadro() {
    if (!VIVOS.size) return; const view = window.View3D, cam = view && view._camera, agora = performance.now(), dt = Math.min(0.1, (agora - (quadro._t || agora)) / 1000); quadro._t = agora;
    VIVOS.forEach((V, id) => {
      if (!V.g.parent) { VIVOS.delete(id); if (window.Estruturas) Estruturas.extra(V.obj, 'folhas', null); return; }
      if (V.tipo === 'correr') {
        if (V.obj.portaAuto !== false && cam) { const p = V.g.getWorldPosition(V._p || (V._p = new V.g.position.constructor())); V.alvo = Math.hypot(p.x - cam.x, p.z - cam.z) < 2.8 && Math.abs(cam.y - p.y - 1.6) < 2.5 ? 1 : 0; }
        else V.alvo = V.obj.portaAberta ? 1 : 0;
      } else V.alvo = V.obj.portaAberta ? 1 : 0;
      if (Math.abs(V.k - V.alvo) > 0.001) { V.k += Math.sign(V.alvo - V.k) * Math.min(Math.abs(V.alvo - V.k), dt * (V.tipo === 'correr' ? 1.6 : 1.2)); pose(V); }
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  else { const loop = () => { quadro(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

  /* colisão fixa: painel inteiro ou só os batentes (as folhas entram por Estruturas.extra) */
  function estruturas(o) {
    const mid = OD.modeloDe(o) || 'painel', W = +o.largura || modelos[mid].w, H = +o.altura || modelos[mid].h, out = { paredes: [] };
    if (!temColisao(o)) return out;
    if (mid === 'painel') out.paredes.push([-W / 2, 0, W / 2, 0, 0, H, 0.06]);
    else { out.paredes.push([-W / 2, 0, -W / 2 + 0.06, 0, 0, H, 0.12], [W / 2 - 0.06, 0, W / 2, 0, 0, H, 0.12]); }
    return out;
  }
  if (window.Estruturas) Estruturas.registrar('vidro-entrada', estruturas);

  function painel(obj) {
    const mid = OD.modeloDe(obj);
    return '<div class="map-panel-section"><div class="map-panel-section-title">🪟 Vidro</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Ligada: o personagem não atravessa o vidro (nem a porta fechada). Desligada: o vidro é atravessável."><input type="checkbox" id="vid-colisao" style="width:auto"' + (temColisao(obj) ? ' checked' : '') + '><span>Colisão</span></label>'
      + (mid === 'porta_correr' ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Sensor de presença: abre quando alguém chega a 2,8 m e fecha ao se afastar"><input type="checkbox" id="vid-auto" style="width:auto"' + (obj.portaAuto !== false ? ' checked' : '') + '><span>Abre sozinha ao aproximar</span></label>' : '')
      + (mid !== 'painel' ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Deixa a porta aberta (na de correr, vale com o sensor desligado). Também pela tecla E."><input type="checkbox" id="vid-aberta" style="width:auto"' + (obj.portaAberta ? ' checked' : '') + '><span>Porta aberta</span></label>' : '')
      + '</div>';
  }
  function wire(panel, obj, ctx, salvarCampo) {
    const c = panel.querySelector('#vid-colisao'); if (c) c.addEventListener('change', () => { salvarCampo({ colisao: c.checked }); const V = VIVOS.get(obj.id); if (V) { V._aberta = null; pose(V); } });
    const a = panel.querySelector('#vid-auto'); if (a) a.addEventListener('change', () => salvarCampo({ portaAuto: a.checked }));
    const b = panel.querySelector('#vid-aberta'); if (b) b.addEventListener('change', () => salvarCampo({ portaAberta: b.checked }));
  }
  OD.registrar('vidro-entrada', { rotulo: 'Vidro de fachada / porta de vidro (colisão configurável)', padrao: 'painel', modelos, painelExtra: painel, wireExtra: wire, semEmpilhar: true, icone: '🪟' });

  /* tecla E: abre/fecha a porta pivotante (e a de correr com o sensor desligado) */
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true;
    I.registrar({ id: 'vidro-porta', prioridade: 19, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'vidro-entrada') return null; const mid = OD.modeloDe(o); if (mid === 'painel' || (mid === 'porta_correr' && o.portaAuto !== false)) return null;
      return { rotulo: o.portaAberta ? 'fechar a porta de vidro' : 'abrir a porta de vidro', executar: () => { const v = !o.portaAberta; if (I.gravarObj) I.gravarObj(o, { portaAberta: v }); else o.portaAberta = v; } };
    } });
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);

  /** Vidros da entrada de um prédio (museu/biblioteca) como objetos: devolve [{ modelo, x, z (locais), ry, largura? }]. */
  const ENTRADAS = {
    'biblioteca:classica': [{ modelo: 'porta_correr', x: 0, z: 9.05, ry: 0, largura: 2.6, altura: 3.0 }],
    'biblioteca:rotunda': [{ modelo: 'porta_correr', x: 0, z: 15.15, ry: 0, largura: 2.4, altura: 3.2 }],
    'biblioteca:moderna': [{ modelo: 'porta_correr', x: 0, z: 15.05, ry: 0, largura: 3.2, altura: 2.6 }, { modelo: 'painel', x: -3.0, z: 15.05, ry: 0, largura: 2.4, altura: 2.6 }, { modelo: 'painel', x: 3.0, z: 15.05, ry: 0, largura: 2.4, altura: 2.6 }],
    'museu-tecnologia:organico': [{ modelo: 'porta_correr', x: 0, z: 23.9, ry: 0, largura: 4.6, altura: 3.4 }],
    'museu-tecnologia:classico': [{ modelo: 'porta_correr', x: 0, z: 19.9, ry: 0, largura: 2.8, altura: 3.4 }],
    'museu-tecnologia:contemporaneo': [{ modelo: 'porta_correr', x: 0, z: 20.05, ry: 0, largura: 3.2, altura: 3.0 }, { modelo: 'painel', x: -3.4, z: 20.05, ry: 0, largura: 3.2, altura: 3.0 }, { modelo: 'painel', x: 3.4, z: 20.05, ry: 0, largura: 3.2, altura: 3.0 }],
  };
  /** Coloca no mapa os vidros da entrada do prédio `obj` (ctx = MapView/View3D, para gravar e redesenhar). Devolve quantos colocou. */
  function porNaEntrada(obj, ctx) {
    const lista = ENTRADAS[obj.tipo + ':' + (OD.modeloDe(obj) || '')]; if (!lista || !ctx || !ctx._map || !window.Mapping) return 0;
    const a = obj.angulo || 0, c = Math.cos(a), s = Math.sin(a), antes = JSON.parse(JSON.stringify(ctx._map.objects || [])), mapId = ctx._map.id, ids = [];
    lista.forEach((v) => {
      const x = obj.x + v.x * c - v.z * s, y = obj.y + v.x * s + v.z * c, m = modelos[v.modelo];
      const o = Mapping.addObject(ctx._map, x, y, 'vidro-entrada', { _naoEmpilhar: true, modelo: v.modelo, largura: v.largura || m.w, profundidade: m.d, altura: v.altura || m.h, angulo: a + (v.ry || 0), piso: obj.piso, elevacao: obj.elevacao, layerId: obj.layerId, vidroDe: obj.id });
      if (o) ids.push(o.id);
    });
    if (typeof ctx._saveMap === 'function') ctx._saveMap('vidros da entrada'); ctx._redrawDirty = true;
    try { if (ctx._engine && ctx._rebuildScene) ctx._rebuildScene(); } catch (e) { /* ignora */ }
    if (window.History && ids.length) { const depois = JSON.parse(JSON.stringify(ctx._map.objects || [])); History.push({ label: 'vidros da entrada como objetos', undo: async () => { const m = await DB.getMap(mapId); if (!m) return; m.objects = antes; await DB.saveMap(m); if (ctx._reloadMapIfShowing) await ctx._reloadMapIfShowing(mapId); }, redo: async () => { const m = await DB.getMap(mapId); if (!m) return; m.objects = depois; await DB.saveMap(m); if (ctx._reloadMapIfShowing) await ctx._reloadMapIfShowing(mapId); } }); }
    return ids.length;
  }
  function botaoEntradaHtml(obj) { return ENTRADAS[obj.tipo + ':' + (OD.modeloDe(obj) || '')] ? '<button type="button" class="btn secondary sm" data-vidros title="Coloca, no vão de entrada deste prédio, a porta de vidro (automática) e os painéis de vidro como objetos do mapa — com colisão configurável em cada um">🪟 Pôr vidros da entrada como objetos</button>' : ''; }
  function ligarBotaoEntrada(panel, obj, ctx) { const b = panel.querySelector('[data-vidros]'); if (b) b.onclick = () => { const n = porNaEntrada(obj, ctx); try { Utils.toast(n ? '🪟 ' + n + ' vidro(s) da entrada colocados como objetos (colisão configurável nas propriedades de cada um).' : 'Sem vidros de entrada para este modelo.', { type: n ? 'ok' : 'warn' }); } catch (e) { /* ignora */ } }; }
  /* acrescenta o botão nos painéis do museu e da biblioteca (depois que eles registrarem) */
  function instalarBotoes() {
    ['biblioteca', 'museu-tecnologia'].forEach((t) => {
      const d = OD.REG[t]; if (!d || d._vid) return; d._vid = true;
      const p0 = d.painelExtra, w0 = d.wireExtra;
      d.painelExtra = (obj) => (p0 ? (p0(obj) || '') : '') + '<div class="map-panel-section">' + botaoEntradaHtml(obj) + '</div>';
      d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); ligarBotaoEntrada(panel, obj, ctx); };
    });
  }
  instalarBotoes(); document.addEventListener('DOMContentLoaded', instalarBotoes); setTimeout(instalarBotoes, 1500);
  window.ODVidros = { VIVOS, ENTRADAS, porNaEntrada, estruturas, temColisao };
})();
