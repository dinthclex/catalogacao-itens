/* js/objetos/mesa37-358.js — [358ª, lote B] MESA 37: DIVISÓRIA QUE SE PEGA E LEVA, TÁBUAS DE JUNÇÃO E CALHA COMO OBJETOS DO CATÁLOGO;
 * GHOST DO TAMANHO DO MODELO; "✅ SELECIONAR ESTE OBJETO" NA APRESENTAÇÃO (window.Mesa37358).
 *
 * Pedido (verbatim): "Sobre a divisória, deve ter duas sistemáticas: a atual, em que se eleva e fica levitando; e outra, de modo que se pegue
 * ese objeto e se possa colocar em outro lugar. A divisória deve ser um objeto à parte no catálogo de objetos. As tábuas que unem as duas mesas
 * e a calha embaixo também devem ser objetos do catálogo de objetos. O ghost da mesa 37, com 4 mesas juntas, deve ser do tamanho em que vai
 * ficar no mapa. Atualmente, fica do tamanho de uma única mesa. O ghost dos objetos sempre deve ser como vão ficar ao serem inseridos na mapa.
 * [...] Deve haver um botão 'Selecionar este objeto' na janela que aparece quando se clica em 'Apresentação'. [...] Dá para ficar na mesma
 * linha do botão 'Interagir', mais no canto à direita."
 *
 * O que faz:
 *  • Tipos novos (categoria Mobiliário, vão para a mão com E): 'divisoria-mesa37' (a divisória em T, a mesma peça desenhada no conjunto —
 *    Pilhas352.desenharDivisoria37), 'tabua-juncao-mesa37' (10 × 1,5 × 33 cm) e 'calha-mesa37' (U de alumínio de 68,8 cm).
 *  • Divisória no conjunto: E (ou a lista do E) tem as duas ações — "tirar a divisória (levantar)", a de antes, e "pegar a divisória (levar
 *    para outro lugar)": ela sai do conjunto (obj.divSem358[junção] = true) e fica na mão; E num lugar a deixa como objeto avulso; mirando o
 *    vão de um conjunto sem divisória, o encaixe verde a põe de volta (vale para qualquer conjunto). O painel escolhe qual das duas o E faz
 *    primeiro ("🪵 Junção das mesas › Divisória com o E"), tem "📤 Tirar para o mapa" (divisórias/calha viram objetos ao lado da mesa) e,
 *    com uma divisória avulsa perto, "📥 Encaixar a divisória avulsa".
 *  • Ghost: com um modelo escolhido (galeria "Selecionar este objeto" ou a barra Modelo), o ghost do 2D usa as medidas desse modelo — a Mesa 37
 *    em conjunto de 4 aparece com 180 × 132,2 cm, como vai ficar.
 *  • Apresentação: "✅ Selecionar este objeto" na linha do 🕹️ Interagir (à direita), com a variação mostrada.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa, PL = () => window.Pilhas352;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty, ms) => { try { Utils.toast(t, { type: ty || 'ok', duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const ehConj = (o) => o && o.tipo === 'mesa' && /^real_mesa37_(par|quad)$/.test(o.modelo || '');
  const juncoes = (o) => (o.modelo === 'real_mesa37_quad' ? [{ i: 0, xc: -0.45 }, { i: 1, xc: 0.45 }] : [{ i: 2, xc: 0 }]);
  const Y0_DIV = 0.688;   /* base da divisória no conjunto (pinos) — a origem do objeto avulso */
  const mapas = () => { const L = []; [window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData, window.MapView && MapView._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  function gravar(o, patch) {   /* grava no objeto (em todos os mapas abertos) e refaz o 3D dele */
    mapas().forEach((m) => { const x = (m.objects || []).find((q) => q.id === o.id); if (x) Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete x[k]; else x[k] = JSON.parse(JSON.stringify(patch[k])); }); });
    const V = window.View3D, E = V && V._engine; try { if (E && E.rebuildObjectIncremental && V._container && V._container.isConnected) { const oe = ((E.mapData && E.mapData.objects) || []).find((q) => q.id === o.id); if (oe) E.rebuildObjectIncremental(oe); } } catch (e) { /* ignora */ }
    try { if (window.MapView && MapView._map && MapView._map.objects.some((q) => q.id === o.id)) { MapView._saveMap && MapView._saveMap('Mesa 37'); MapView._redrawDirty = true; } else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
  }
  /** ponto (mundo) de uma junção: centro do vão, na altura `y` local */
  function pontoJuncao(o, xc, y) { const a = window.objAnguloToRotY ? objAnguloToRotY(+o.angulo || 0) : -(+o.angulo || 0), H = ((window.View3D && View3D._map && View3D._map.alturaPiso) || 2.8); return { x: o.x + Math.cos(a) * xc, z: o.y - Math.sin(a) * xc, y: (+o.piso || 0) * H + (+o.elevacao || 0) + y, rotY: a }; }

  /* ═════════════ tipos do catálogo ═════════════ */
  function divisoria(P, c) { const K = c.K, o = c.obj || {}; P.sub(0, -Y0_DIV, 0, {}, (Q) => { if (PL() && PL().desenharDivisoria37) PL().desenharDivisoria37(Q, K, o, 1, 1, 1); else Q.caixa(0.902, 0.34, 0.015, 0, 0.895, 0, K.madeira(0x1b1b1d, 'mdf')); }); }
  function tabua(P, c) { P.caixa(0.10, 0.015, 0.33, 0, 0.0075, 0, c.K.madeira(0xc8b08a, 'mdf'), { r: 0.001 }); }
  function calha(P, c) {
    const K = c.K, alu = K.metal(0xc3c7cc, 0.32), e = 0.0015, L = 0.688, h = 0.055;
    P.caixa(L, e, 0.155, 0, e / 2, 0, alu);
    [-1, 1].forEach((k) => { P.caixa(L, h, e, 0, h / 2, k * 0.0775, alu); P.caixa(L, e, 0.015, 0, h - e / 2, k * (0.0775 + 0.0075), alu); [-1, 1].forEach((j) => P.cil(0.004, 0.004, 0.002, j * 0.32, h + 0.001, k * 0.085, K.cromo(), { seg: 8 })); });
  }
  function registrar() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['divisoria-mesa37']) return true;
    R.reg('divisoria-mesa37', { rotulo: 'Divisória em T da Mesa 37 (90,2 × 12 cm, parte de cima de 34 cm, aba com 6 rasgos para os cabos)', icone: '▥', cat: 'mobiliario', mao: true, nomeMao: 'a divisória', modelos: {
      padrao: { rotulo: 'Divisória em T invertido — MDF preto 90,2 × 12 × 37,7 cm (aba de 2,5 cm com rasgos, parte vertical de 1,5 cm, 4 pinos)', w: 0.902, d: 0.12, h: 1.065 - Y0_DIV, build: divisoria, cor: 0x1b1b1d } } });
    R.reg('tabua-juncao-mesa37', { rotulo: 'Tábua de junção da Mesa 37 (10 × 1,5 × 33 cm, MDF)', icone: '▭', cat: 'mobiliario', mao: true, nomeMao: 'a tábua de junção', modelos: {
      padrao: { rotulo: 'Tábua de junção — 10 × 33 cm, 1,5 cm de espessura (une as duas mesas pelo vão)', w: 0.10, d: 0.33, h: 0.015, build: tabua, cor: 0xc8b08a } } });
    R.reg('calha-mesa37', { rotulo: 'Calha de cabos em U da Mesa 37 (alumínio, 68,8 cm)', icone: '⊔', cat: 'mobiliario', mao: true, nomeMao: 'a calha', modelos: {
      padrao: { rotulo: 'Calha em U de alumínio — 68,8 cm, fundo de 15,5 cm, abas de 5,5 cm e dobras de 1,5 cm parafusadas (chapa de 1,5 mm)', w: 0.688, d: 0.185, h: 0.055, build: calha, cor: 0xc3c7cc } } });
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);

  /* ═════════════ E na divisória: levantar (de antes) ou pegar e levar ═════════════ */
  function instalarInteracao() {
    const I = window.Interacao, MI = window.MaoItens; if (!I || !I.registrar || !MI) return false; if (I._div358) return true; I._div358 = true;
    const alvo = (m, view, principal) => {
      if (!m.movel || !m.obj || !ehConj(m.obj)) return null; const mv = m.movel.userData.odMovel; if (!mv || !/^divisoria352:/.test(mv.chave || '')) return null;
      const quer = (m.obj.modoDiv358 || 'levantar') === 'pegar'; if (quer !== principal) return null;
      return { rotulo: 'pegar a divisória (levar para outro lugar)', executar: () => pegarDoConjunto(view || window.View3D, m.obj, +String(mv.chave).split(':')[1]) };
    };
    I.registrar({ id: 'divisoria-pegar-358', prioridade: 21, alvo: (m, v) => alvo(m, v, true) });   /* "Divisória com o E: pegar" → vem antes do levantar (20) */
    I.registrar({ id: 'divisoria-pegar-358b', prioridade: 19, alvo: (m, v) => alvo(m, v, false) });   /* padrão: levantar primeiro; pegar na lista do E */
    /* com a divisória na mão: o vão de qualquer conjunto sem divisória vira um encaixe */
    MI.registrarAlvos((view, tipo) => {
      if (tipo !== 'divisoria-mesa37') return []; const eng = view && view._engine, T = eng && eng.THREE, out = []; if (!T) return out;
      ((view._map && view._map.objects) || []).forEach((o) => { if (!ehConj(o)) return; juncoes(o).forEach((j) => {
        const livre = o.semDivisoria352 === true || (o.divSem358 && o.divSem358[j.i]); if (!livre) return;
        const pw = pontoJuncao(o, j.xc, 0.70), pb = pontoJuncao(o, j.xc, Y0_DIV), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), pw.rotY);
        out.push({ w: new T.Vector3(pw.x, pw.y, pw.z), pos: new T.Vector3(pb.x, pb.y, pb.z), q, rotulo: 'vão do conjunto ' + (o.nome || 'Mesa 37'), acao: 'Encaixar a divisória no conjunto ' + (o.nome || 'Mesa 37'), encaixar: (d) => encaixarNo(o, j.i, d) });
      }); });
      return out;
    });
    return true;
  }
  function pegarDoConjunto(view, o, idx) {
    const MI = window.MaoItens; if (!MI) return;
    const sem = Object.assign({}, o.divSem358 || {}); sem[idx] = true; const antes = o.divSem358 ? JSON.parse(JSON.stringify(o.divSem358)) : undefined;
    gravar(o, { divSem358: sem });
    MI.segurar(view, 'divisoria-mesa37', { modelo: 'padrao', corDivisoria354: o.corDivisoria354 }, { desfazer: () => gravar(o, { divSem358: antes }) });
    toast('▥ Divisória na mão: E num lugar a deixa ali; mirando o vão de um conjunto, encaixa.');
  }
  function encaixarNo(o, idx, d) {
    const sem = Object.assign({}, o.divSem358 || {}); delete sem[idx]; const patch = { divSem358: Object.keys(sem).length ? sem : undefined };
    if (o.semDivisoria352 === true) { patch.semDivisoria352 = undefined; if (o.modelo === 'real_mesa37_quad') { patch.divSem358 = Object.assign({ 0: true, 1: true }, sem); delete patch.divSem358[idx]; } }
    if (d && d.corDivisoria354) patch.corDivisoria354 = d.corDivisoria354;
    gravar(o, patch); toast('▥ Divisória encaixada.');
  }

  /* ═════════════ painel do conjunto: modo do E, tirar para o mapa, encaixar a avulsa ═════════════ */
  function instalarPainel() {
    const d = OD() && OD().REG && OD().REG.mesa; if (!d || d._p358) return !!(d && d._p358); d._p358 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => {
      let h = h0 ? (h0(obj) || '') : ''; if (!ehConj(obj)) return h;
      const perto = avulsasPerto(obj);
      h += '<div class="map-panel-section d358"><div class="map-panel-section-title">▥ Divisória e peças (358ª)</div>'
        + '<label class="map-panel-field"><span>Divisória com o E</span><select data-d358="modo"><option value="levantar"' + ((obj.modoDiv358 || 'levantar') === 'levantar' ? ' selected' : '') + '>Levantar (fica no ar, como antes)</option><option value="pegar"' + (obj.modoDiv358 === 'pegar' ? ' selected' : '') + '>Pegar e levar (vai para a mão)</option></select></label>'
        + '<div style="font-size:11px;opacity:.75;margin:2px 0 4px">As duas ações ficam na lista do E; aqui se escolhe qual o E faz direto.</div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:4px"><button type="button" class="btn secondary sm" data-d358="tira-div" title="Cada divisória encaixada vira um objeto Divisória da Mesa 37 ao lado do conjunto">📤 Divisória(s) para o mapa</button>'
        + (obj.semCalha352 ? '' : '<button type="button" class="btn secondary sm" data-d358="tira-calha" title="A calha sai de baixo das tábuas e vira um objeto Calha da Mesa 37 ao lado do conjunto">📤 Calha para o mapa</button>')
        + (perto ? '<button type="button" class="btn secondary sm" data-d358="poe-div" title="Encaixa a divisória avulsa mais perto (até 2 m) no vão livre">📥 Encaixar a divisória avulsa</button>' : '') + '</div></div>';
      return h;
    };
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar); if (!ehConj(obj)) return;
      const s = panel.querySelector('.d358 [data-d358="modo"]'); if (s) s.addEventListener('change', () => salvar({ modoDiv358: s.value === 'pegar' ? 'pegar' : undefined }));
      panel.querySelectorAll('.d358 button[data-d358]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.d358; if (k === 'tira-div') tirarParaMapa(obj, 'div'); else if (k === 'tira-calha') tirarParaMapa(obj, 'calha'); else if (k === 'poe-div') porAvulsa(obj); try { if (window.MapView && MapView._closePanel) MapView._closePanel(); } catch (e) { /* ignora */ } }));
    };
    return true;
  }
  function addObjeto(dados) {
    const V = window.View3D, M = window.MapView, map = (V && V._container && V._container.isConnected && V._map) || (M && M._map); if (!map || !window.Mapping) return null;
    const { tipo, x, y, ...ex } = dados; const o = Mapping.addObject(map, x, y, tipo, ex); Object.assign(o, { semY0: true });
    try { if (map === (V && V._map) && V._afterObjectAddedIncremental) V._afterObjectAddedIncremental(o); else { if (M && M._saveMap) M._saveMap('Peça da Mesa 37'); if (M) M._redrawDirty = true; } } catch (e) { /* ignora */ }
    return o;
  }
  function tirarParaMapa(obj, qual) {
    const o = ((window.MapView && MapView._map && MapView._map.objects) || []).find((q) => q.id === obj.id) || ((window.View3D && View3D._map && View3D._map.objects) || []).find((q) => q.id === obj.id); if (!o) return;
    const a = window.objAnguloToRotY ? objAnguloToRotY(+o.angulo || 0) : -(+o.angulo || 0), fora = (o.profundidade || 1.322) / 2 + 0.35, base = { piso: o.piso || 0, layerId: o.layerId, angulo: o.angulo || 0 };
    if (qual === 'calha') { if (o.semCalha352) return; const x = o.x + Math.sin(a) * fora, y = o.y + Math.cos(a) * fora; addObjeto(Object.assign({ tipo: 'calha-mesa37', modelo: 'padrao', x, y, elevacao: 0, largura: 0.688, profundidade: 0.185, altura: 0.055 }, base)); gravar(o, { semCalha352: true }); toast('⊔ A calha virou um objeto ao lado da mesa.'); return; }
    const sem = Object.assign({}, o.divSem358 || {}); let n = 0;
    if (o.semDivisoria352 !== true) juncoes(o).forEach((j, k) => { if (sem[j.i]) return; sem[j.i] = true; n++; const x = o.x + Math.sin(a) * (fora + 0.15 * k) + Math.cos(a) * j.xc, y = o.y + Math.cos(a) * (fora + 0.15 * k) - Math.sin(a) * j.xc;
      addObjeto(Object.assign({ tipo: 'divisoria-mesa37', modelo: 'padrao', x, y, elevacao: 0, largura: 0.902, profundidade: 0.12, altura: 1.065 - Y0_DIV, corDivisoria354: o.corDivisoria354 }, base)); });
    if (!n) { toast('Este conjunto já está sem divisória.', 'warn'); return; }
    gravar(o, { divSem358: sem }); toast('▥ ' + n + ' divisória(s) viraram objetos ao lado da mesa.');
  }
  function avulsasPerto(o) { const M = (window.View3D && View3D._container && View3D._container.isConnected && View3D._map) || (window.MapView && MapView._map); return ((M && M.objects) || []).filter((q) => q.tipo === 'divisoria-mesa37' && (+q.piso || 0) === (+o.piso || 0) && Math.hypot(q.x - o.x, q.y - o.y) < 2.2).sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y)); }
  function porAvulsa(obj) {
    const lista = avulsasPerto(obj); if (!lista.length) { toast('Nenhuma divisória avulsa a até 2 m.', 'warn'); return; }
    const j = juncoes(obj).find((q) => obj.semDivisoria352 === true || (obj.divSem358 && obj.divSem358[q.i])); if (!j) { toast('O conjunto já tem as divisórias encaixadas.', 'warn'); return; }
    const q = lista[0]; mapas().forEach((m) => { const i = (m.objects || []).findIndex((x) => x.id === q.id); if (i >= 0) m.objects.splice(i, 1); });
    try { const MI = window.MaoItens; if (MI && MI.tirarObjeto && window.View3D && View3D._engine) { /* tira do 3D (já tirado dos mapas acima) */ const E = View3D._engine, deste = (n) => n && n.userData && n.userData.pick && n.userData.pick.id === q.id; E._group.children.filter((n) => { let a = deste(n); if (!a && n.traverse) n.traverse((x) => { if (deste(x)) a = true; }); return a; }).forEach((n) => E._group.remove(n)); E._pickMeshes = (E._pickMeshes || []).filter((x) => !deste(x)); } } catch (e) { /* ignora */ }
    encaixarNo(obj, j.i, q);
  }

  /* ═════════════ ghost do 2D com as medidas do modelo escolhido ═════════════ */
  function instalarGhost() {
    const Mp = window.Mapping; if (!Mp || typeof Mp.objectFootprintFor !== 'function') return false; if (Mp._fp358) return true; Mp._fp358 = true;
    const f0 = Mp.objectFootprintFor;
    Mp.objectFootprintFor = function (o) {
      const fp = f0.apply(this, arguments);
      try {
        if (o && o._ghost358 && o.modelo && !(o.largura > 0) && OD() && OD().REG[o.tipo]) {
          const d = OD().REG[o.tipo], m = OD().medidaModelo ? OD().medidaModelo(d.modelos[o.modelo], o) : d.modelos[o.modelo];
          if (m && m.w > 0 && m.d > 0) { fp.forma = 'retangulo'; fp.largura = m.w; fp.profundidade = m.d; }
        }
      } catch (e) { /* ignora */ }
      return fp;
    };
    return true;
  }

  /* ═════════════ "✅ Selecionar este objeto" na Apresentação ═════════════ */
  new MutationObserver(() => {
    const ctl = document.querySelector('.apres-fundo .apres-ctl'); if (!ctl || ctl.querySelector('[data-a358="sel"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'apres-bt'; b.dataset.a358 = 'sel'; b.textContent = '✅ Selecionar este objeto'; b.style.marginLeft = 'auto';
    b.title = 'Deixa este objeto, na variação mostrada, escolhido para colocar no mapa 2D — a janela continua aberta';
    b.addEventListener('click', (e) => { e.stopPropagation(); const A = window.ApresentacaoModelos, G = window.GaleriaSelecionar334; if (!A || !G || !A._tipo) return; const nome = (document.querySelector('.apres-fundo .apres-nome') || {}).textContent || A._tipo; G.selecionar({ tipo: A._tipo, modelo: A._modelo || '', titulo: nome }); });
    const it = ctl.querySelector('[data-a="interagir"]'); if (it && it.nextSibling) ctl.insertBefore(b, it.nextSibling); else ctl.appendChild(b);
    if (it) it.style.marginLeft = '';
  }).observe(document.body, { childList: true });   /* a Apresentação entra direto no body */

  let k = 0; const iv = setInterval(() => { const a = instalarInteracao(), b = instalarPainel(), c = instalarGhost(); if ((a && b && c) || ++k > 200) clearInterval(iv); }, 300);
  window.Mesa37358 = { pegarDoConjunto, encaixarNo, tirarParaMapa, porAvulsa, juncoes, pontoJuncao };
})();
