/* js/objetos/objetos-354.js — [354ª] lote G (1ª parte): armários (1 porta e lado, aéreo com 3 portas, fundo alto), Mesa 37 (montar/desmontar,
 * unir mesas), Mesa 39 (a "novo mesa 1": tampo em P com suporte de teclado), Grade (objeto), periféricos do PC ligados sem cabo (window.Objetos354).
 *
 * Pedidos (verbatim, resumidos):
 *  • "os armários com duas portas, deve ser possível colocá-los com uma única porta, podendo escolher o lado." · "Armário de parede (aéreo) [...]
 *    deve ser possível colocar 3 portas nele [...] podendo escolher o lado de abertura das portas." · "armário 1 - de aço 2 portas - 90 x 40 x
 *    200,7 cm, deve ter uma versão dele com o fundo (parte de baixo) maior, ou seja, como uma caixa oca [...] controlar a altura dessa superfície"
 *    → campos "Portas", "Dobradiças" e "Altura do fundo" (modelo novo "Armário de aço 2 portas com fundo alto"); a montagem está em
 *    od-mobiliario.js (armario) e od-casa-mobilia.js (aereo).
 *  • Mesa 37: "aquelas aberturas ficam da parte horizontal do 'T', não na parte vertical [...] 3 aberturas em cada lado da parte vertical [...]
 *    no centro da extensão da divisória. Sua cor é preta." (od-mobiliario-352.js) + "Deve ser possível desmontar/montar essa mesa. [...] ao colocar
 *    uma do lado da outra independentemente no cenário, poder uni-las." → botões "🔗 Unir com a mesa da frente / com o conjunto ao lado" e
 *    "✂️ Desmontar" (conjunto de 4 → 2 conjuntos de 2 → 2 mesas).
 *  • "Sobre um novo objeto mesa, na pasta 'novo mesa 1'" (medidas do usuário) → Mesa 39.
 *  • "Sobre um novo objeto grade, é apenas a grade, não uma porta (pasta 'grade')." → tipo 'grade-protecao'.
 *  • "os objetos monitor, gabinete, teclado, mouse, projetor [...] deve ser possível definir qual periférico está ligado a qual computador pela
 *    janela de propriedades. [...] sem os cabos aparecendo no 3D (no 2D também opcionalmente). Ainda sim, deve haver algum indicativo visual no
 *    2D [...] desenhar uma bézier no 3D mesmo, assim como no 2D, poupando o processamento como uma das opções de exibição dos cabos."
 *    → seção "🔗 Ligado ao computador" nos periféricos (cria as ligações do simulador marcadas como "sem cabo visível"); no 2D, cada PC ganha uma
 *    COR e um NÚMERO e os periféricos dele mostram um selo com a mesma cor/número (e, com o PC selecionado, linhas tracejadas até eles);
 *    Configurações 3D › "Cabos dos PCs": Tubos roteados (de sempre) · Linhas leves (curvas de Bézier numa malha só: 1 chamada de desenho para
 *    todos os cabos) · Ocultos.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TAU = Math.PI * 2;

  /* ═════════ painéis dos armários ═════════ */
  function painelArmario(obj) {
    const m = OD().modeloDe ? OD().modeloDe(obj) : obj.modelo, vest = /vestiario/.test(m || ''), aereo = obj.tipo === 'armario-parede';
    if (vest || (aereo && m === 'basculante')) return '';
    const n = +obj.portasArm354 || 0, lado = obj.ladoPortas354 || '';
    const op = (v, t, cur) => '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + t + '</option>';
    let h = '<div class="map-panel-section arm354"><div class="map-panel-section-title">🚪 Portas do armário</div>'
      + '<label class="map-panel-field"><span>Portas</span><select data-a="portasArm354">' + op('', 'Do modelo', n || '') + op(1, '1 porta', n) + op(2, '2 portas', n) + (aereo ? op(3, '3 portas', n) : '') + '</select></label>'
      + '<label class="map-panel-field" title="Lado das dobradiças (para onde a porta abre)"><span>Dobradiças</span><select data-a="ladoPortas354">' + op('', aereo ? 'Do modelo (alternadas)' : 'Do modelo', lado) + op('esquerda', 'À esquerda', lado) + op('direita', 'À direita', lado) + '</select></label>';
    if (m === 'aco2p_fundo') h += '<label class="map-panel-field" title="Altura do piso de dentro acima do rodapé; embaixo fica a caixa oca"><span>Altura do fundo (cm)</span><input type="number" data-a="alturaFundo354" min="3" max="120" step="0.5" value="' + (+obj.alturaFundo354 > 0 ? +(obj.alturaFundo354 * 100).toFixed(1) : 20) + '"></label>';
    return h + '</div>';
  }
  function ligarArmario(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.arm354 [data-a]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.a; let v = el.value;
      if (k === 'portasArm354') v = v ? +v : undefined; else if (k === 'alturaFundo354') { const n = parseFloat(String(v).replace(',', '.')); v = Number.isFinite(n) ? Math.max(0.03, n / 100) : undefined; } else v = v || undefined;
      salvar({ [k]: v });
    }));
  }
  function encadear(tipo, h, w) {
    const d = OD() && OD().REG[tipo]; if (!d || d['_x354' + h.name]) return false; d['_x354' + h.name] = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (h(obj) || '');
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); try { w(panel, obj, ctx, salvar); } catch (e) { console.warn('[354] painel', e); } };
    return true;
  }

  /* ═════════ Mesa 37: unir / desmontar ═════════ */
  const ehM37 = (o) => o && o.tipo === 'mesa' && /^real_mesa37/.test(o.modelo || '');
  function eixos(a) { return { ux: Math.cos(a), uy: Math.sin(a), vx: -Math.sin(a), vy: Math.cos(a) }; }   /* u = largura (x local), v = profundidade (z local) */
  function g37() { const m = OD().REG.mesa.modelos.real_mesa37_par; return m ? +(m.d - 1.2).toFixed(4) : 0.122; }
  function novoDe(base, patch) { const o = JSON.parse(JSON.stringify(base)); o.id = (window.Utils && Utils.uid) ? Utils.uid('obj') : 'obj_' + Math.random().toString(36).slice(2); delete o.historico; return Object.assign(o, patch); }
  /* [358ª] "a clicar no botão 'Demontar', está gerando tantas mesas quanto as vezes que se clica no botão. Ao clicar em 'Desmontar', apenas deve
   * separar as mesas já existente, não criar novos objetos. [...] o botão deve desaparecer ou ficar inativo, pois já foi desmontado." — causa: a
   * troca era feita só no mapa do 2D e, quando a mesa vinha de outro mapa (o do Ver em 3D) ou de um painel que continuou aberto, o objeto não
   * era achado e a cópia do painel (`|| obj`) virava a base de mesas NOVAS a cada clique. Agora: a troca vale em todos os mapas abertos que
   * têm a mesa (2D, 3D e o do motor 3D), o 3D é refeito só nas peças trocadas, e sem a mesa em nenhum mapa nada é criado (o botão fica inativo). */
  function mapasCom(id) { const L = []; [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { if (m && L.indexOf(m) < 0 && (m.objects || []).some((o) => o.id === id)) L.push(m); }); return L; }
  function refazer3D(tirados, novos) {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group || !V._container || !V._container.isConnected) return;
    const ids = new Set(tirados.map((o) => o.id)), deste = (n) => n && n.userData && n.userData.pick && (ids.has(n.userData.pick.id) || (n.userData.pick.ref && ids.has(n.userData.pick.ref.id)));
    E._group.children.filter((n) => { let a = deste(n); if (!a && n.traverse) n.traverse((x) => { if (deste(x)) a = true; }); return a; }).forEach((n) => E._group.remove(n));
    E._pickMeshes = (E._pickMeshes || []).filter((x) => !deste(x)); E.pickables = (E.pickables || []).filter((p) => !(ids.has(p.id) || (p.ref && ids.has(p.ref.id))));
    novos.forEach((o) => { const oe = ((E.mapData && E.mapData.objects) || []).find((x) => x.id === o.id) || o; try { if (E.rebuildObjectIncremental) E.rebuildObjectIncremental(oe); } catch (e) { /* ignora */ } });
  }
  function trocar(M, tirar, por, rot) {
    const ids = new Set(tirar.map((o) => o.id)), mapas = []; tirar.forEach((o) => mapasCom(o.id).forEach((m) => { if (mapas.indexOf(m) < 0) mapas.push(m); }));
    if (!mapas.length) { Utils.toast('Esta mesa já foi trocada (desmontada ou unida): não está mais no mapa.', { type: 'warn' }); return false; }
    const antes = mapas.map((m) => m.objects.slice());
    const aplicar = (lista) => { mapas.forEach((m, k) => { m.objects = lista ? lista[k].slice() : m.objects.filter((o) => !ids.has(o.id)).concat(por); }); };
    const salvar = () => { if (M && M._map && mapas.indexOf(M._map) >= 0 && M._saveMap) M._saveMap(rot); else if (window.DB && DB.saveMap) { try { DB.saveMap(mapas[0]); } catch (e) { /* ignora */ } } if (M) M._redrawDirty = true; };
    aplicar(null); const depois = mapas.map((m) => m.objects.slice());
    salvar(); refazer3D(tirar, por);
    const desfazer = () => { aplicar(antes); salvar(); refazer3D(por, tirar); }, refazer = () => { aplicar(depois); salvar(); refazer3D(tirar, por); };
    if (M && M._closePanel) M._closePanel();
    if (window.History && History.push) History.push({ label: rot, undo: desfazer, redo: refazer });
    try { if (M) { M._selectedObjectId = por[0].id; if (M._renderer) M._renderer.selectedObjectId = por[0].id; if (M._openObjectPanel && M._map && M._map.objects.indexOf(por[0]) >= 0) M._openObjectPanel(por[0]); } } catch (e) { /* ignora */ }
    Utils.toast(rot + ' ✔', { type: 'ok' });
    return true;
  }
  function vizinha(M, o, quer, dU, dV) {   /* outra mesa 37 do modelo `quer` deslocada (dU, dV) no referencial de `o` (±0,20 m) */
    const E = eixos(+o.angulo || 0); let melhor = null;
    ((mapasCom(o.id)[0] || M._map).objects || []).forEach((p) => {
      if (p === o || p.id === o.id || p.tipo !== 'mesa' || (p.modelo || '') !== quer || (p.layerId || '') !== (o.layerId || '') || (+p.piso || 0) !== (+o.piso || 0)) return;
      const dx = p.x - o.x, dy = p.y - o.y, u = dx * E.ux + dy * E.uy, v = dx * E.vx + dy * E.vy;
      const ang = Math.abs(((((+p.angulo || 0) - (+o.angulo || 0)) % Math.PI) + Math.PI) % Math.PI); const paralela = ang < 0.06 || Math.PI - ang < 0.06;
      [[dU, dV], [-dU, -dV]].forEach(([qu, qv]) => { const d = Math.hypot(u - qu, v - qv); if (paralela && d < 0.25 && (!melhor || d < melhor.d)) melhor = { p, d, sinal: qu === dU && qv === dV ? 1 : -1 }; });
    });
    return melhor;
  }
  function painelM37(obj) {
    if (!ehM37(obj)) return '';
    const m = obj.modelo, b = (id, t, tit) => '<button type="button" class="btn secondary sm" data-m37="' + id + '" title="' + esc(tit) + '" style="margin:2px 4px 2px 0">' + t + '</button>';
    let h = '<div class="map-panel-section m37u354"><div class="map-panel-section-title">🔧 Montar / desmontar</div><div style="font-size:11px;opacity:.8;margin-bottom:4px">Mesas 37 colocadas uma de frente para a outra (pelo lado de 90 cm, com o vão da divisória) ou dois conjuntos lado a lado se unem num conjunto, com as tábuas de junção, a calha e a divisória em T.</div>';
    if (m === 'real_mesa37') h += b('unir2', '🔗 Unir com a mesa da frente', 'A outra mesa 37 (sozinha) de frente para esta, a ~' + Math.round((0.6 + g37()) * 100) + ' cm de centro a centro');
    if (m === 'real_mesa37_par') h += b('unir4', '🔗 Unir com o conjunto ao lado', 'Outro conjunto de 2 encostado pelo lado (90 cm de centro a centro)') + b('sep2', '✂️ Desmontar em 2 mesas', 'Separa em duas Mesas 37 sozinhas, nos mesmos lugares');
    if (m === 'real_mesa37_quad') h += b('sep4', '✂️ Desmontar em 2 conjuntos de 2', 'Separa em dois conjuntos de 2, nos mesmos lugares');
    return h + '</div>';
  }
  function ligarM37(panel, obj) {
    const inativar = (msg) => { panel.querySelectorAll('[data-m37]').forEach((b) => { b.disabled = true; b.style.opacity = '.45'; }); const sec = panel.querySelector('.m37u354'); if (sec && !sec.querySelector('.m37feito')) sec.insertAdjacentHTML('beforeend', '<div class="m37feito" style="font-size:11.5px;margin-top:4px">✔ ' + esc(msg) + '</div>'); };
    if (!mapasCom(obj.id).length) inativar('Esta mesa não está mais no mapa (já foi desmontada ou unida).');
    panel.querySelectorAll('[data-m37]').forEach((bt) => {
      /* [358ª] linhas guia: passando o mouse no botão de unir, mostra onde a outra mesa (ou conjunto) é procurada e o raio de captura */
      if (/^unir/.test(bt.dataset.m37)) { bt.addEventListener('mouseenter', () => { const o = (mapasCom(obj.id)[0] || {}).objects; const oo = o && o.find((x) => x.id === obj.id); if (oo) guia(oo, bt.dataset.m37, 4000); }); }
      bt.addEventListener('click', () => {
        if (bt.disabled) return;
        const M = window.MapView, mp = mapasCom(obj.id)[0]; const o = mp && mp.objects.find((x) => x.id === obj.id);
        if (!o) { inativar('Esta mesa não está mais no mapa (já foi desmontada ou unida).'); Utils.toast('Esta mesa já foi trocada: não está mais no mapa.', { type: 'warn' }); return; }
        const E = eixos(+o.angulo || 0), G = g37(), op = bt.dataset.m37, P = OD().REG.mesa.modelos; let ok = false;
        if (op === 'unir2') { const v = vizinha(M, o, 'real_mesa37', 0, 0.6 + G); if (!v) { guia(o, op, 8000); Utils.toast('Não achei outra Mesa 37 de frente para esta (a ' + Math.round((0.6 + G) * 100) + ' cm, mesma camada e mesmo ângulo): veja as linhas guia — a outra mesa precisa estar num dos círculos.', { type: 'warn', duration: 5000 }); return; }
          const cx = (o.x + v.p.x) / 2, cy = (o.y + v.p.y) / 2; ok = trocar(M, [o, v.p], [novoDe(o, { modelo: 'real_mesa37_par', largura: P.real_mesa37_par.w, profundidade: P.real_mesa37_par.d, altura: P.real_mesa37_par.h, x: cx, y: cy })], '🔗 Mesas 37 unidas'); }
        else if (op === 'unir4') { const v = vizinha(M, o, 'real_mesa37_par', 0.9, 0); if (!v) { guia(o, op, 8000); Utils.toast('Não achei outro conjunto de 2 encostado pelo lado (90 cm de centro a centro): veja as linhas guia — o outro conjunto precisa estar num dos círculos.', { type: 'warn', duration: 5000 }); return; }
          const cx = (o.x + v.p.x) / 2, cy = (o.y + v.p.y) / 2; ok = trocar(M, [o, v.p], [novoDe(o, { modelo: 'real_mesa37_quad', largura: P.real_mesa37_quad.w, profundidade: P.real_mesa37_quad.d, altura: P.real_mesa37_quad.h, x: cx, y: cy })], '🔗 Conjuntos unidos'); }
        else if (op === 'sep2') { const k = 0.30 + G / 2, s1 = P.real_mesa37;
          ok = trocar(M, [o], [novoDe(o, { modelo: 'real_mesa37', largura: s1.w, profundidade: s1.d, altura: s1.h, x: o.x + E.vx * k, y: o.y + E.vy * k }), novoDe(o, { modelo: 'real_mesa37', largura: s1.w, profundidade: s1.d, altura: s1.h, x: o.x - E.vx * k, y: o.y - E.vy * k, angulo: (+o.angulo || 0) + Math.PI })], '✂️ Conjunto desmontado'); }
        else if (op === 'sep4') { const s2 = P.real_mesa37_par;
          ok = trocar(M, [o], [-1, 1].map((sg) => novoDe(o, { modelo: 'real_mesa37_par', largura: s2.w, profundidade: s2.d, altura: s2.h, x: o.x + E.ux * 0.45 * sg, y: o.y + E.uy * 0.45 * sg })), '✂️ Conjunto de 4 desmontado'); }
        if (ok) inativar(/^sep/.test(op) ? 'Desmontada — as peças são objetos separados agora.' : 'Unidas — o conjunto é um objeto só agora.');
      });
    });
  }
  /* [358ª] "Deve aparecer linhas guia, para essa sistemática, quando não se encontra a mesa para unir. A linha deve indicar a distancia de atuação
   * que considera para capturar uma mesa ou conjunto de mesas próximas." — da mesa até cada lugar onde a outra é procurada (dos dois lados), com
   * o círculo de captura (±25 cm) e a distância; no 2D (mapa) e no Ver em 3D, por alguns segundos */
  function guia(o, op, ms) {
    const E = eixos(+o.angulo || 0), G = g37(), alvo = op === 'unir2' ? [0, 0.6 + G] : [0.9, 0], R = 0.25, L = [];
    [[alvo[0], alvo[1]], [-alvo[0], -alvo[1]]].forEach(([u, v]) => L.push({ x0: o.x, y0: o.y, x1: o.x + E.ux * u + E.vx * v, y1: o.y + E.uy * u + E.vy * v, r: R, txt: Math.round(Math.hypot(u, v) * 100) + ' cm ±' + Math.round(R * 100) }));
    Guia358.mostrar({ itens: L, piso: +o.piso || 0, y: (+o.elevacao || 0) + 0.76, rotulo: op === 'unir2' ? 'outra Mesa 37 sozinha, de frente' : 'outro conjunto de 2, ao lado' }, ms || 6000);
  }
  const Guia358 = window.Guia358 = window.Guia358 || {
    atual: null, _g3: null,
    mostrar(g, ms) { this.atual = Object.assign({ ate: performance.now() + (ms || 6000) }, g); try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } this.no3D(); clearTimeout(this._t); this._t = setTimeout(() => { this.atual = null; this.no3D(); try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }, (ms || 6000) + 50); },
    no3D() {
      const V = window.View3D, E = V && V._engine, T = E && E.THREE; if (this._g3) { if (this._g3.parent) this._g3.parent.remove(this._g3); this._g3.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); this._g3 = null; }
      const g = this.atual; if (!g || !E || !E.scene || !T || !V._container || !V._container.isConnected) return;
      const grp = new T.Group(), H = (V._map && V._map.alturaPiso) || 2.8, y = g.piso * H + g.y; grp.userData.semPick = true;
      g.itens.forEach((it) => {
        const ln = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(it.x0, y, it.y0), new T.Vector3(it.x1, y, it.y1)]), new T.LineDashedMaterial({ color: 0xffd34d, dashSize: 0.08, gapSize: 0.05, depthTest: false, transparent: true })); ln.computeLineDistances(); ln.renderOrder = 20; grp.add(ln);
        const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; pts.push(new T.Vector3(it.x1 + Math.cos(a) * it.r, y, it.y1 + Math.sin(a) * it.r)); }
        const c = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x4ade80, depthTest: false, transparent: true })); c.renderOrder = 20; grp.add(c);
      });
      grp.traverse((x) => { x.raycast = () => {}; }); E.scene.add(grp); this._g3 = grp;
    },
    desenhar2D(R) {
      const g = this.atual; if (!g || performance.now() > g.ate || !R || !R.worldToScreen) return; const ctx = R.ctx || (R.canvas && R.canvas.getContext('2d')); if (!ctx) return;
      const z = (R.view && R.view.zoom) || 40; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 2; ctx.font = '600 12px system-ui,sans-serif'; ctx.textAlign = 'center';
      g.itens.forEach((it) => { const a = R.worldToScreen(it.x0, it.y0), b = R.worldToScreen(it.x1, it.y1); ctx.setLineDash([7, 5]); ctx.strokeStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = '#4ade80'; ctx.fillStyle = 'rgba(74,222,128,.13)'; ctx.beginPath(); ctx.arc(b.x, b.y, Math.max(6, it.r * z), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; ctx.fillStyle = 'rgba(15,18,24,.82)'; const w = ctx.measureText(it.txt).width + 10; ctx.fillRect(mx - w / 2, my - 16, w, 18); ctx.fillStyle = '#ffd34d'; ctx.fillText(it.txt, mx, my - 3); });
      const b0 = R.worldToScreen(g.itens[0].x1, g.itens[0].y1); ctx.fillStyle = '#4ade80'; ctx.fillText('procura aqui: ' + g.rotulo, b0.x, b0.y - Math.max(6, g.itens[0].r * z) - 6);
      ctx.restore();
    },
  };
  /* ═════════ Mesa 39 (a "novo mesa 1") ═════════ */
  /* contorno do tampo em P (vista de cima): 90,5 × 90,5 com o recorte de 60,5 × 28,5 no canto da frente à direita; cantos com r = 1 cm, menos o
     vértice de dentro (reto). Em coordenadas (x, z) do objeto (z + = frente). */
  function contornoP(W, D, nx, nz, r, ins) {
    const x0 = -W / 2 + ins, x1 = W / 2 - ins, z0 = -D / 2 + ins, z1 = D / 2 - ins, xn = W / 2 - nx - ins * 0, zn = D / 2 - nz - ins * 0;
    const xi = xn - ins, zi = zn - ins * 0; void zi;
    /* sentido: trás-esq → trás-dir → (dir) desce até o recorte → entra → vértice de dentro → desce até a frente → frente-esq */
    return [{ x: x0, z: z0, r }, { x: x1, z: z0, r }, { x: x1, z: zn - ins, r }, { x: xi, z: zn - ins, r: 0 }, { x: xi, z: z1, r }, { x: x0, z: z1, r }];
  }
  function shapeArred(T, pts) {   /* polígono com cantos arredondados (raio por vértice), no plano XY com y = −z */
    const sh = new T.Shape(), n = pts.length;
    const P = (p) => new T.Vector2(p.x, -p.z);
    for (let i = 0; i < n; i++) {
      const a = P(pts[(i + n - 1) % n]), b = P(pts[i]), c = P(pts[(i + 1) % n]), r = pts[i].r || 0;
      const v1 = a.clone().sub(b).normalize(), v2 = c.clone().sub(b).normalize();
      if (r > 0) { const p1 = b.clone().add(v1.clone().multiplyScalar(r)), p2 = b.clone().add(v2.clone().multiplyScalar(r)); if (i === 0) sh.moveTo(p1.x, p1.y); else sh.lineTo(p1.x, p1.y); sh.quadraticCurveTo(b.x, b.y, p2.x, p2.y); }
      else { if (i === 0) sh.moveTo(b.x, b.y); else sh.lineTo(b.x, b.y); }
    }
    sh.closePath(); return sh;
  }
  function placa(P, T, pts, esp, yTopo, matTopo, matBorda) {   /* tampo laminado com a borda de impacto (2 mm para dentro em cima e embaixo) */
    const ins = 0.002, por = pts.map((p) => ({ x: p.x - Math.sign(p.x) * ins, z: p.z - Math.sign(p.z) * ins, r: p.r ? Math.max(0, p.r - ins) : 0 }));
    P.extrudar(shapeArred(T, por), esp, 0, yTopo - esp / 2, 0, matTopo, { rx: -Math.PI / 2, curva: 4 });
    P.extrudar(shapeArred(T, pts), esp - 2 * ins, 0, yTopo - esp / 2, 0, matBorda, { rx: -Math.PI / 2, curva: 4 });
  }
  const M39 = { w: 0.905, d: 0.905, h: 0.734 };
  function mesa39(P, c) {
    const { K, T } = c, sx = c.W / M39.w, sy = c.H / M39.h, sz = c.D / M39.d;
    const W = M39.w * sx, D = M39.d * sz, yT = M39.h * sy, e = 0.019;
    const branco = K.plastico(0xf1f1ed, 0.35), borda = K.plastico(0x161718, 0.6), preto = K.pintado(0x1a1b1d), aco = K.metal(0x1d1e20, 0.5), plast = K.plastico(0x111213, 0.5), cinza = K.plastico(0x6b6f74, 0.5), zinc = K.cromo ? K.cromo() : K.metal(0xc9ced6, 0.3);
    const nx = 0.605 * sx, nz = 0.285 * sz, r = 0.01;
    placa(P, T, contornoP(W, D, nx, nz, r, 0), e, yT, branco, borda);
    /* suporte de teclado: 60,5 × 28,5 × 1,9, todos os cantos arredondados, topo 4,3 cm abaixo do topo do tampo, no recorte */
    const tx = W / 2 - nx / 2, tz = D / 2 - nz / 2, yS = yT - 0.043;
    const ptsS = [{ x: -nx / 2 + 0.002, z: -nz / 2 + 0.002, r }, { x: nx / 2 - 0.002, z: -nz / 2 + 0.002, r }, { x: nx / 2 - 0.002, z: nz / 2 - 0.002, r }, { x: -nx / 2 + 0.002, z: nz / 2 - 0.002, r }].map((p) => ({ x: p.x + tx, z: p.z + tz, r: p.r }));
    placa(P, T, ptsS, e, yS, branco, borda);
    /* hastes de metal em cima de cada perna: 39 cm (+ as pontas de plástico em P), a 13,5 cm do fundo do tampo e a 3 cm da lateral */
    const yB = yT - e - 0.015, zB0 = -D / 2 + 0.135, zB1 = zB0 + 0.39, zBc = (zB0 + zB1) / 2;
    [-1, 1].forEach((k) => {
      const xB = k * (W / 2 - 0.03 - 0.015);
      P.caixa(0.03, 0.03, 0.39, xB, yB, zBc, aco);
      /* pontas de plástico em "P" (vistas de lado): 2,7 × 3 cm, 3 cm de largura; a barriga do P para a frente (na ponta da frente) e para trás (na de trás) */
      [[zB1, 1], [zB0, -1]].forEach(([zz, sg]) => { P.caixa(0.03, 0.03, 0.012, xB, yB, zz + sg * 0.006, plast); P.cilDeitado(0.0135, 0.03, 'x', xB, yB + 0.0015, zz + sg * 0.0135, plast, { seg: 14 }); });
      /* perna 3 (lado) × 9 (frente-trás) e pé 3 × 5 cm, 1 cm acima do chão por 2 reguladores */
      const zP = zBc, hPe = 0.05, yPe0 = 0.01, yPerna0 = yPe0 + hPe, yPerna1 = yB - 0.015;
      P.caixa(0.03, yPerna1 - yPerna0, 0.09, xB, (yPerna0 + yPerna1) / 2, zP, aco);
      const zF = zP + 0.045 + 0.31, zT = zB0;
      P.caixa(0.03, hPe, zF - zT, xB, yPe0 + hPe / 2, (zF + zT) / 2, aco);
      [zF - 0.03, zT + 0.03].forEach((zz) => { P.cil(0.015, 0.015, 0.01, xB, 0.005, zz, cinza, { seg: 14 }); P.cil(0.005, 0.005, 0.012, xB, 0.012, zz, zinc, { seg: 8 }); });
    });
    /* tábua preta entre as pernas: 28 cm de altura, rente embaixo do tampo, de perna a perna, 1,9 cm */
    P.caixa(W - 2 * (0.03 + 0.03), 0.28, e, 0, yT - e - 0.14, zBc, preto);
    /* suporte do teclado: 2 "L" da mesa (haste de 15 cm, 3 × 2, + pino vertical maciço) ligados por uma haste (a ferradura em U) e 2 "L" do
       suporte (haste + cilindro oco com rasgo, onde o pino entra e desliza) — regula a distância entre o tampo e o suporte */
    const xR = W / 2 - 0.03 - 0.015 - 0.047 - 0.01, xL = 2 * tx - xR, yL = yT - e - 0.015, zL1 = D / 2 - nz - 0.01, zL0 = zL1 - 0.15;
    [xL, xR].forEach((x) => { P.caixa(0.02, 0.03, 0.15, x, yL, (zL0 + zL1) / 2, aco); });
    /* [355ª] "A haste horizontal (na direção lado-lado) que fica em baixo do tampo da mesa e liga as duas hastes perpendiculares (formando o 'U')
       deve ficar na outra extremidade dessas hastes" — passa para a ponta da frente (perto dos pinos) */
    P.caixa(Math.abs(xR - xL), 0.03, 0.02, (xL + xR) / 2, yL, zL1 - 0.01, aco);
    /* [355ª] "a parte de cima do cilindro maior (com abertura no interior para que o outro deslize) deve ficar soldado na extremidade da haste
       que fica debaixo do suporte para teclado, formando um 'L'. Afrouxando os parafusos, dá para retirar o suporte do teclado, e tanto as duas
       hastes quanto seus cilindros com abertura no interior vão junto" — a haste do suporte vai até o cilindro e o cilindro desce da ponta dela */
    const zC = zL1 + 0.008, ySup = yS - e - 0.015, zFrenteH = tz + 0.05, Lh = zFrenteH - zC, hC = 0.06, yCtop = ySup + 0.015, yCc = yCtop - hC / 2;
    [xL, xR].forEach((x) => {
      P.caixa(0.02, 0.03, Lh, x, ySup, zC + Lh / 2, aco);                                                          /* haste do L do suporte (até o cilindro) */
      P.cil(0.012, 0.012, hC, x, yCc, zC, aco, { seg: 14 });                                                        /* cilindro oco, soldado pelo topo na ponta da haste */
      P.caixa(0.003, hC - 0.01, 0.004, x, yCc, zC + 0.012, K.plastico(0x050505));                                  /* o rasgo */
      const yPino0 = yCtop - hC + 0.008, yPino1 = yL - 0.015;
      P.cil(0.007, 0.007, yPino1 - yPino0, x, (yPino0 + yPino1) / 2, zC, zinc, { seg: 10 });                         /* pino maciço (do L da mesa), desliza dentro do cilindro */
      P.cilDeitado(0.004, 0.03, 'z', x, yCc - 0.01, zC - 0.02, zinc, { seg: 8 }); P.cil(0.011, 0.011, 0.012, x, yCc - 0.01, zC - 0.04, plast, { seg: 6, rx: Math.PI / 2 });   /* parafuso de aperto, manípulo para trás */
    });
    void TAU;
  }

  /* ═════════ Grade (objeto) ═════════ */
  function grade(P, c) {
    const { K, W, H, D, obj } = c, cor = c.cor || 0x2f4f9a, mat = K.pintado(cor), o = obj || {};
    const passo = Math.max(0.06, +o.gradePasso354 || 0.12), nT = Math.max(0, Math.min(6, o.gradeTravessas354 != null ? +o.gradeTravessas354 : 2)), q = 0.03, br = 0.006;
    P.caixa(W, q, 0.008, 0, q / 2, 0, mat); P.caixa(W, q, 0.008, 0, H - q / 2, 0, mat); P.caixa(q, H, 0.008, -W / 2 + q / 2, H / 2, 0, mat); P.caixa(q, H, 0.008, W / 2 - q / 2, H / 2, 0, mat);   /* moldura de barra chata */
    const li = W - 2 * q, n = Math.max(1, Math.round(li / passo) - 1), dx = li / (n + 1);
    for (let i = 1; i <= n; i++) P.cil(br, br, H - 2 * q, -li / 2 + i * dx, H / 2, 0, mat, { seg: 8 });
    for (let i = 1; i <= nT; i++) P.caixa(li, 0.025, 0.006, 0, q + i * (H - 2 * q) / (nT + 1), 0.006, mat);
    if (o.gradeChumb354 !== false) [0.2, H / 2, H - 0.2].forEach((y) => [-1, 1].forEach((s) => { P.caixa(0.08, 0.025, 0.004, s * (W / 2 + 0.04), y, -D / 2 + 0.01, K.metal(0x6b6f75, 0.4)); }));   /* chumbadores */
  }
  function painelGrade(obj) {
    return '<div class="map-panel-section gr354"><div class="map-panel-section-title">▦ Grade</div>'
      + '<label class="map-panel-field"><span>Espaço entre as barras (cm)</span><input type="number" data-g="gradePasso354" min="6" max="40" step="0.5" value="' + (+obj.gradePasso354 > 0 ? +(obj.gradePasso354 * 100).toFixed(1) : 12) + '"></label>'
      + '<label class="map-panel-field"><span>Travessas</span><input type="number" data-g="gradeTravessas354" min="0" max="6" step="1" value="' + (obj.gradeTravessas354 != null ? obj.gradeTravessas354 : 2) + '"></label>'
      + '<label class="map-panel-field"><span>Chumbadores</span><input type="checkbox" data-g="gradeChumb354"' + (obj.gradeChumb354 === false ? '' : ' checked') + '></label></div>';
  }
  function ligarGrade(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.gr354 [data-g]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.g; if (k === 'gradeChumb354') { salvar({ [k]: el.checked ? undefined : false }); return; }
      const n = parseFloat(String(el.value).replace(',', '.')); if (!Number.isFinite(n)) return; salvar({ [k]: k === 'gradePasso354' ? Math.max(0.06, n / 100) : Math.round(n) });
    }));
  }

  /* ═════════ periféricos ligados ao computador sem cabo ═════════ */
  const PERIF = new Set(['monitor', 'teclado', 'mouse', 'som', 'projetor', 'impressora', 'webcam', 'headset']);
  const S = () => window.PCSim;
  const classe = (o) => { try { return S() && S().classeDe ? S().classeDe(o.tipo) : null; } catch (e) { return null; } };
  const ehPC = (o) => { const c = classe(o); return !!(c && S().HOSTS && S().HOSTS[c]); };
  const ehPerif = (o) => { const c = classe(o); return !!(c && !ehPC(o) && (PERIF.has(c) || /monitor|teclado|mouse|caixa|projetor|impressora/.test(o.tipo || ''))); };
  function pcsDoMapa(map) { return (map.objects || []).filter(ehPC); }
  function numeroPC(map, pc) { const L = pcsDoMapa(map).sort((a, b) => String(a.id).localeCompare(String(b.id))); return L.indexOf(pc) + 1; }
  function corPC(id) { let h = 0; String(id).split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return 'hsl(' + (h % 360) + ',72%,52%)'; }
  function pcDoPeriferico(map, o) {
    const L = (S() && S().cabos(map)) || []; for (const c of L) { const outro = c.a.obj === o.id ? c.b.obj : c.b.obj === o.id ? c.a.obj : null; if (!outro) continue; const p = (map.objects || []).find((x) => x.id === outro); if (p && ehPC(p)) return p; }
    return null;
  }
  /** liga o periférico ao PC: para cada porta do periférico (menos a de força), a 1ª porta livre compatível do PC; cabo marcado "sem cabo visível" */
  function ligar(map, per, pc, visivel) {
    const Sx = S(); if (!Sx) return 0; const L = Sx.cabos(map);
    for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if ((c.a.obj === per.id || c.b.obj === per.id) && c.tipo !== 'ac') { const o2 = c.a.obj === per.id ? c.b.obj : c.a.obj; const p2 = (map.objects || []).find((x) => x.id === o2); if (p2 && ehPC(p2)) L.splice(i, 1); } }
    if (!pc) return 0;
    let n = 0; const usadas = new Set(L.filter((c) => c.a.obj === pc.id || c.b.obj === pc.id).map((c) => c.a.obj === pc.id ? c.a.porta : c.b.porta));
    (Sx.portas(per) || []).forEach((pp) => {
      if (pp.tipo === 'ac' || L.some((c) => (c.a.obj === per.id && c.a.porta === pp.id) || (c.b.obj === per.id && c.b.porta === pp.id))) return;
      const q = (Sx.portas(pc) || []).find((qq) => qq.tipo === pp.tipo && !usadas.has(qq.id) && qq.ativa !== false); if (!q) return;
      usadas.add(q.id); L.push({ id: 'cabo_' + Math.random().toString(36).slice(2, 9), tipo: pp.tipo, a: { obj: per.id, porta: pp.id }, b: { obj: pc.id, porta: q.id }, invisivel354: !visivel }); n++;
    });
    return n;
  }
  function painelPerif(obj) {
    const M = window.MapView, map = M && M._map; if (!map || !ehPerif(obj)) return '';
    const pc = pcDoPeriferico(map, obj), pcs = pcsDoMapa(map).map((p) => ({ p, d: Math.hypot(p.x - obj.x, p.y - obj.y) })).sort((a, b) => a.d - b.d).slice(0, 40);
    const vis = pc && ((S().cabos(map) || []).some((c) => !c.invisivel354 && (c.a.obj === obj.id || c.b.obj === obj.id) && (c.a.obj === pc.id || c.b.obj === pc.id)));
    return '<div class="map-panel-section per354"><div class="map-panel-section-title">🔗 Ligado ao computador</div>'
      + '<label class="map-panel-field"><span>Computador</span><select data-p="pc"><option value="">— nenhum —</option>' + pcs.map(({ p, d }) => '<option value="' + esc(p.id) + '"' + (pc && pc.id === p.id ? ' selected' : '') + '>PC ' + numeroPC(map, p) + ' · ' + esc(p.nome || p.tipo) + ' (' + d.toFixed(1) + ' m)</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" title="Desmarcado: a ligação vale (o computador reconhece o periférico), mas nenhum cabo é desenhado — bom para salas com muitos computadores"><span>Mostrar o cabo</span><input type="checkbox" data-p="vis"' + (vis ? ' checked' : '') + '></label>'
      + '<div style="font-size:11px;opacity:.75">No 2D, o selo colorido com o número do PC mostra a qual computador cada periférico está ligado.</div></div>';
  }
  function ligarPerif(panel, obj) {
    const sel = panel.querySelector('.per354 [data-p="pc"]'), vis = panel.querySelector('.per354 [data-p="vis"]'); if (!sel) return;
    const aplicar = () => { const M = window.MapView, map = M._map, pc = (map.objects || []).find((x) => x.id === sel.value) || null; const n = ligar(map, obj, pc, vis && vis.checked);
      try { if (window.PCSim3D) PCSim3D.marcarCabos(); S().salvar(map); S().atualizar(map, { forcar: true }); } catch (e) { /* ignora */ } M._redrawDirty = true;
      Utils.toast(pc ? '🔗 Ligado ao PC ' + numeroPC(map, pc) + ' (' + n + ' ligação' + (n === 1 ? '' : 'ões') + (vis && vis.checked ? ', com cabo' : ', sem cabo visível') + ')' : 'Desligado do computador.', { type: pc && !n ? 'warn' : 'ok' }); };
    sel.addEventListener('change', aplicar); if (vis) vis.addEventListener('change', aplicar);
  }
  /* 2D: selo do PC (cor + número) nos PCs e periféricos ligados; com o PC selecionado, linhas tracejadas até eles */
  function instalar2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._renderFrame !== 'function') return false; if (R.prototype._per354) return true; R.prototype._per354 = true;
    const r0 = R.prototype._renderFrame;
    R.prototype._renderFrame = function () {
      const out = r0.apply(this, arguments);
      try { if (window.Guia358 && Guia358.atual) Guia358.desenhar2D(this); } catch (e) { /* ignora */ }   /* [358ª] linhas guia da Mesa 37 */
      try {
        const map = this.mapData, Sx = S(); if (!map || !Sx || !(map.pcCabos || []).length || (window.MapConfig && MapConfig._cache && MapConfig._cache.selosPC354 === false)) return out;
        const ctx = this.ctx || (this.canvas && this.canvas.getContext('2d')); if (!ctx) return out; const z = this.view.zoom; if (z < 18) return out;
        const porId = new Map(); (map.objects || []).forEach((o) => porId.set(o.id, o));
        const lig = new Map(); (map.pcCabos || []).forEach((c) => { const a = porId.get(c.a.obj), b = porId.get(c.b.obj); if (!a || !b || c.tipo === 'ac') return; const pc = ehPC(a) ? a : ehPC(b) ? b : null, per = pc === a ? b : a; if (!pc || !per || ehPC(per)) return; if (!lig.has(pc.id)) lig.set(pc.id, new Set()); lig.get(pc.id).add(per); });
        if (!lig.size) return out;
        const nums = new Map(); pcsDoMapa(map).sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach((p, i) => nums.set(p.id, i + 1));
        const sel = this.selectedObjectId, rr = Math.max(7, Math.min(11, z * 0.12));
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = '700 ' + Math.round(rr * 1.1) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const noAndar = (o) => (!this._pisoVisible || this._pisoVisible(o)) && (!this._layerVisible || this._layerVisible(o.layerId));   /* [378ª] num prédio de vários andares, os selos de todos os andares apareciam por cima da planta do andar aberto */
        const selo = (o, cor, n, quad) => { if (!noAndar(o)) return; const s = this.worldToScreen(o.x, o.y), x = s.x + rr * 0.9, y = s.y - rr * 0.9; ctx.beginPath(); if (quad) ctx.rect(x - rr, y - rr, 2 * rr, 2 * rr); else ctx.arc(x, y, rr, 0, TAU); ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(10,12,16,.85)'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(String(n), x, y + 0.5); };
        lig.forEach((pers, pid) => {
          const pc = porId.get(pid), cor = corPC(pid), n = nums.get(pid) || '?';
          if (pc && noAndar(pc) && (sel === pid || [...pers].some((p) => p.id === sel))) { const a = this.worldToScreen(pc.x, pc.y); ctx.setLineDash([5, 4]); ctx.strokeStyle = cor; ctx.lineWidth = 1.5; pers.forEach((p) => { const b = this.worldToScreen(p.x, p.y); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 20, b.x, b.y); ctx.stroke(); }); ctx.setLineDash([]); }
          if (pc) selo(pc, cor, n, true); pers.forEach((p) => selo(p, cor, n, false));
        });
        ctx.restore();
      } catch (e) { /* ignora */ }
      return out;
    };
    return true;
  }
  /* 3D: modo dos cabos (Configurações 3D › Cabos dos PCs) */
  function instalarCabos() {
    const P3 = window.PCSim3D; if (!P3 || typeof P3.reconstruirCabos !== 'function') return false; if (P3._cab354) return true; P3._cab354 = true;
    const r0 = P3.reconstruirCabos;
    P3.reconstruirCabos = function (engine, map) {
      const modo = ((window.MapConfig && MapConfig._cache) || {}).cabosPC354 || 'tubos', L = (S() && map) ? S().cabos(map) : [];
      const tira = (eng) => { if (eng._linhas354) { eng._group.remove(eng._linhas354); try { eng._linhas354.geometry.dispose(); if (!(eng._linhas354.material.userData || {}).compartilhado) eng._linhas354.material.dispose(); } catch (e) { /* ignora */ } eng._linhas354 = null; } };
      if (!engine || !engine._group || !map) return r0.apply(this, arguments);
      /* os invisíveis (e, em "linhas"/"ocultos", todos) saem da lista durante a montagem dos tubos */
      const guardados = L.slice(), vis = L.filter((c) => !c.invisivel354 && modo === 'tubos');
      L.length = 0; vis.forEach((c) => L.push(c));
      let r; try { r = r0.apply(this, arguments); } finally { L.length = 0; guardados.forEach((c) => L.push(c)); }
      tira(engine);
      if (modo === 'linhas') {
        const T = engine.THREE, C378 = window.Cabos378, itens = [], pos = [], col = [], cor = new T.Color();
        guardados.forEach((c) => {
          if (c.invisivel354 || c.direto) return; const oa = S().obj(c.a.obj, map), ob = S().obj(c.b.obj, map); if (!oa || !ob) return;
          const A = S().posPorta(map, oa, c.a.porta), B = S().posPorta(map, ob, c.b.porta); if (!A || !B) return;
          const k = (S().CONECTORES && S().CONECTORES[c.tipo]) || { cor: 0x222222 }; cor.setHex(k.cor || 0x222222);
          const d = Math.hypot(A.x - B.x, A.z - B.z), mY = Math.min(A.y, B.y) - Math.min(0.35, d * 0.25);
          /* [378ª] cabo moldado pelos orbs do Modo Edição passa pelos nós; cada linha fica na lista de cabos para a mira achá-la */
          const mao378 = P3.rotaManual378 && P3.rotaManual378(engine, c, A, B), cv = mao378 || new T.QuadraticBezierCurve3(new T.Vector3(A.x, A.y, A.z), new T.Vector3((A.x + B.x) / 2, mY, (A.z + B.z) / 2), new T.Vector3(B.x, B.y, B.z)), ps = mao378 ? P3.amostra378(cv) : cv.getPoints(10);
          if (engine._pcCabosInfo) engine._pcCabosInfo.set(c.id, { pts: ps, raio: k.raio || 0.003, comprimentoM: cv.getLength(), A, B }); if (C378) { itens.push({ p: C378.corrida(ps), r: k.raio || 0.003, cor: k.cor || 0x222222 }); return; }
          for (let i = 0; i < ps.length - 1; i++) { pos.push(ps[i].x, ps[i].y, ps[i].z, ps[i + 1].x, ps[i + 1].y, ps[i + 1].z); col.push(cor.r, cor.g, cor.b, cor.r, cor.g, cor.b); }
        });
        if (itens.length) { const ls = C378.malha(T, itens, { aspecto: 'traco' }); ls.userData.cabos354 = true; engine._group.add(ls); ls.updateMatrixWorld(true); engine._linhas354 = ls; }   /* [378ª] a linha recebe a luz da cena: com cor pura brilhava no escuro */
        if (pos.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
          const ls = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true })); ls.userData.cabos354 = true; engine._group.add(ls); engine._linhas354 = ls; }
      }
      return r;
    };
    return true;
  }
  function opcaoCabos() {
    /* [378ª] a escolha do desenho dos cabos dos computadores (#mc-cabos354) agora fica em Configurações 3D › 🔌 Cabos no 3D (js/cabos-simples-378.js); aqui ficou só o selo do 2D */
    const ref = document.querySelector('.mapconfig-sheet #mc-semcabo352'); if (!ref) return; const lb = ref.closest('label'); if (!lb || lb.parentNode.querySelector('#mc-selos354')) return;
    const s2 = ((window.MapConfig && MapConfig._cache) || {}).selosPC354 !== false, d = document.createElement('div'); d.className = 'field'; d.style.margin = '6px 0';
    d.innerHTML = '<label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" id="mc-selos354"' + (s2 ? ' checked' : '') + '> No 2D: selo com a cor e o número do PC nos periféricos ligados</label>';
    lb.after(d); d.querySelector('#mc-selos354').addEventListener('change', async (e) => { await MapConfig.set({ selosPC354: e.target.checked }); if (window.MapView) MapView._redrawDirty = true; });
  }

  /* ═════════ registro ═════════ */
  function registrar() {
    const O = OD(), CC = window.CatalogoCasa; if (!O || !O.REG || !O.REG.mesa || !O.REG.armario || !O.REG['armario-parede'] || !CC) return false; if (O._obj354) return true; O._obj354 = true;
    encadear('armario', painelArmario, ligarArmario); encadear('armario-parede', painelArmario, ligarArmario);
    O.REG.mesa.modelos.real_mesa39 = { rotulo: 'Mesa 39 — tampo em "P" 90,5 × 90,5 cm com suporte de teclado (60,5 × 28,5 cm), pés em T e tábua preta', info: 'Topo a 73,4 cm; suporte do teclado 4,3 cm abaixo, regulável; pés 1 cm acima do chão (2 reguladores cada)', w: M39.w, d: M39.d, h: M39.h, build: mesa39 };
    encadear('mesa', painelM37, ligarM37);
    CC.reg('grade-protecao', { rotulo: 'Grade de proteção (janela, vão ou mureta)', icone: '▦', cat: 'casa', semEmpilhar: true, painelExtra: painelGrade, wireExtra: ligarGrade, modelos: {
      janela: { rotulo: 'Grade de janela — 150 × 120 cm (barras a cada 12 cm, 2 travessas)', w: 1.5, d: 0.04, h: 1.2, y0: 0.9, build: grade },
      alta: { rotulo: 'Grade alta — 300 × 230 cm, azul', w: 3.0, d: 0.04, h: 2.3, y0: 0.3, build: grade },
      vao: { rotulo: 'Grade de vão — 100 × 210 cm', w: 1.0, d: 0.04, h: 2.1, build: grade },
    } });
    try { if (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES['grade-protecao']) OBJECT3D_PROFILES['grade-protecao'].color = 0x2f4f9a; } catch (e) { /* ignora */ }
    /* periféricos: a seção vai em todos os tipos do simulador de PC que forem periféricos (ObjDet ou não: pelo painel genérico) */
    return true;
  }
  function painelGenerico() {
    const M = window.MapView; if (!M || !M._map || !S()) return;
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (pn.querySelector('.per354')) return; const o = (M._map.objects || []).find((x) => String(x.id) === pn.dataset.entityId); if (!o || !ehPerif(o)) return;
      const h = painelPerif(o); if (!h) return; const box = document.createElement('div'); box.innerHTML = h; const sec = box.firstElementChild;
      const ref = pn.querySelector('.map-panel-actions'); if (ref) ref.parentNode.insertBefore(sec, ref); else pn.appendChild(sec);
      sec.addEventListener('pointerdown', (e) => e.stopPropagation()); ligarPerif(sec.parentNode, o);
    });
  }
  (function tentar(n) { if (!registrar() && n < 80) setTimeout(() => tentar(n + 1), 250); })(0);
  let ok2 = false, okC = false; setInterval(() => { try { ok2 = ok2 || instalar2D(); okC = okC || instalarCabos(); painelGenerico(); opcaoCabos(); } catch (e) { /* ignora */ } }, 500);
  window.Objetos354 = { mesa39, contornoP, ligar, pcDoPeriferico, ehPC, ehPerif, numeroPC, corPC, vizinha, g37 };
})();
