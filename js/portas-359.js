/* js/portas-359.js — [359ª, lote B] PORTAS: ghost do tipo escolhido, posição entre as faces da parede, trancas da Porta 16 que funcionam,
 * prendedor de piso (trava-porta com mola) e o abrir/fechar embutido em toda porta (window.Portas359).
 *
 * Pedidos (verbatim):
 *  • "ao selecionar a ferramenta 'Porta' (na janela 'Ferramentas' no mapa 2D), o ghost deve ser o do tipo da porta selecionada, não da porta
 *    padrão. O ghost de qualquer objeto deve sempre ser conforme o objeto que vai ser inserido no mapa ao se clicar na grade do mapa 2D."
 *  • "na porta 16 [...] Aquelas duas trancas que tem nessa porta deve ser possível ativar desativar e devem ser funcionais."
 *  • "Todas os tipos de porta devem vir com o script de abrir e fechar a porta. [...] O que fica melhor: um script para cada porta do cenário
 *    (acessível pelo botão 'Editar componentes') ou sem acesso a script, tendo cada objeto porta fazendo isso naturalmente, o que é mais
 *    otimizado? Implemente o que for mais otimizado."
 *  • "Sobre a posição da parede (mais para trás ou mais para a frente em relação à parede), assim como há essa configuração nas janelas, deve
 *    haver também em todas as portas."
 *  • "Deve haver um prendedor de porta de piso (também vendido como fixador ou trava-porta de piso com mola/encaixe). Para quando a opção
 *    'Braço de mola aérea (fecha sozinha)' estiver habilitada, a porta não fechar sozinha. Deve ser possível deixar esse prendedor tanto a parte
 *    que fica no chão, quando a parte que fica na porta, mesmo que não esteja marcada a opção 'Braço de mola aérea (fecha sozinha)'."
 *
 * O QUE FAZ
 *  • GHOST (2D): o ghost da ferramenta Porta/Janela é feito pelo MESMO caminho do clique (Mapping.addDoor/addWindow num mapa de rascunho, com a
 *    parede, a altura e o tipo escolhido no cabeçalho/galeria) — é exatamente a peça que vai entrar: tipo, largura, altura, desenho.
 *  • ABRIR/FECHAR EMBUTIDO (a resposta: é o mais otimizado): toda porta abre e fecha por E / duplo clique sem script — o comportamento fica no
 *    motor (um código para todas), em vez de uma cópia do script em cada porta (texto guardado em cada porta do mapa, compilado e rodado na
 *    caixa de areia dos scripts, um gatilho de evento por porta). Vale para qualquer medida e tipo, porque o motor recalcula a dobradiça a
 *    cada montagem. O Script continua possível (➕ na seção 🚪 Abertura) para quem quer um comportamento diferente.
 *  • POSIÇÃO ENTRE AS FACES (el.desvioFaces334, o mesmo campo das janelas): + = para o lado da face A, − = face B, 0 = no meio. A porta inteira
 *    (marco, folhas, ferragens, mola) anda junto — as peças entram num grupo deslocado, então a animação da folha continua certa.
 *  • TRANCAS DA PORTA 16: "Tranca do meio" / "Tranca de baixo" (tem ou não tem) e "🔒 trancada" (a lingueta entra no batente). Trancada, a porta
 *    não abre (E, duplo clique, script, painel): volta fechada com o aviso. E na porta mostra "🔑 trancar / 🔓 destrancar" cada tranca.
 *  • PRENDEDOR DE PISO (el.prendedor359 = { chao, porta }): a parte do chão (base redonda Ø 5 cm aparafusada, haste e a cabeça em gota, como na
 *    foto) no lugar onde a ponta da folha chega aberta no máximo; a parte da porta (chapa com a mola em "U" de lâminas) embaixo da folha, perto
 *    da ponta. Com as duas, a porta aberta até o fim fica PRESA: a mola aérea não fecha; fechar (E / duplo clique) solta. Cada parte pode
 *    existir sozinha (só desenho).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const toast = (m, o) => { try { Utils.toast(m, o || { duration: 2400 }); } catch (e) { /* ignora */ } };
  const maxDe = (d) => { const v = +d.anguloMax334; return Number.isFinite(v) && v > 0 && v < 90 ? v : 90; };
  const anguloDe = (d) => ((d.anguloAbertura != null && d.anguloAbertura !== '') ? Math.max(0, Math.min(135, +d.anguloAbertura)) : (d.aberta ? 90 : 0));
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); }); return [...out]; }
  function gravar(id, patch) { copias(id).forEach((d) => Object.keys(patch).forEach((k) => { const v = patch[k]; if (v === null || v === undefined) delete d[k]; else d[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v; })); }
  function salvarMapas() { try { const V = window.View3D; if (V && V._map && window.DB) DB.saveMap(V._map); else if (window.MapView && MapView._saveMap) MapView._saveMap('Porta'); } catch (e) { /* ignora */ } }
  function refazer3D(id) { try { const E = window.View3D && View3D._engine; if (!E || !E.rebuildAberturaIncremental) return; const d = ((E.mapData && E.mapData.portas) || []).find((x) => x.id === id); if (d) E.rebuildAberturaIncremental('porta', d, [d.parentWallId]); } catch (e) { /* ignora */ } }

  /* ═════════════ 1. GHOST = a peça que vai entrar ═════════════ */
  function instalarGhost() {
    const M = window.MapView; if (!M || typeof M._computeDoorWindowGhost !== 'function' || !window.Mapping) return false; if (M._gh359) return true; M._gh359 = true;
    const g0 = M._computeDoorWindowGhost;
    M._computeDoorWindowGhost = function (sx, sy) {
      const g = g0.apply(this, arguments); if (!g || !this._map) return g;
      try {
        const mp = this._map, tmp = { id: mp.id, walls: mp.walls || [], portas: [], janelas: [], layers: mp.layers || [], alturaPiso: mp.alturaPiso, objects: [] };
        const extra = { layerId: this._activeLayerId };
        if (g.parentWallId) { extra.parentWallId = g.parentWallId; extra.posAoLongoDaParede = g.posAoLongoDaParede; const w = (mp.walls || []).find((x) => x.id === g.parentWallId); if (w && +w.elevacaoBase > 0) extra.alturaPeitoril = +w.elevacaoBase + (g.isDoor ? 0 : 1.0); }
        if (g.elevacaoBase) extra.elevacaoBase = g.elevacaoBase;
        const el = g.isDoor ? Mapping.addDoor(tmp, g.x, g.y, extra) : Mapping.addWindow(tmp, g.x, g.y, extra);
        if (!el) return g;
        const pos = Mapping.resolveDoorWindowPos(tmp, el) || g.pos;
        return Object.assign({}, el, { isDoor: g.isDoor, attached: g.attached, baseObj: g.baseObj, pos, ghost359: true });
      } catch (e) { return g; }
    };
    return true;
  }

  /* ═════════════ 2. MONTAGEM: posição entre as faces e prendedor de piso ═════════════ */
  function caixasFolha(T, folha) {
    folha.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(folha.matrixWorld).invert(), Mx = new T.Matrix4(); let painel = null, ar = 0;
    folha.traverse((m) => { if (!m.isMesh || !m.geometry || (m.userData && (m.userData.mac334 || m.userData.prend359))) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(Mx.multiplyMatrices(inv, m.matrixWorld)); const s = bb.getSize(new T.Vector3()); if (s.x * s.y > ar) { ar = s.x * s.y; painel = bb; } });
    return painel;
  }
  function matAco(T, wf) { return wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: 0xb9bec5, roughness: 0.32, metalness: 0.85 }); }
  /** prendedor: parte do chão (no lugar da ponta da folha aberta no máximo) e parte da porta (embaixo da folha, perto da ponta) */
  function montarPrendedor(engine, el, rt) {
    const P = el.prendedor359; if (!P || (!P.chao && !P.porta) || !rt || !rt.leafMesh || rt.slide) return [];
    const T = engine.THREE, folha = rt.leafMesh, pb = caixasFolha(T, folha); if (!pb) return [];
    const hs = el.abertura === 'esquerda' ? -1 : 1, sw = el.sentidoAbertura === 'tras' ? -1 : 1, mat = matAco(T, engine.mode === 'wireframe'), novos = [];
    const xPonta = hs > 0 ? pb.min.x + 0.07 : pb.max.x - 0.07, zFace = sw > 0 ? pb.max.z : pb.min.z, yBaixo = pb.min.y;
    /* parte da porta: chapa + mola em U de duas lâminas, presa na face que vai na frente ao abrir */
    if (P.porta) {
      const add = (geo, x, y, z, rz) => { const k = new T.Mesh(geo, mat); k.position.set(x, y, z); if (rz) k.rotation.z = rz; k.userData.prend359 = true; k.userData.mac334 = true; if (folha.userData && folha.userData.pick) k.userData.pick = folha.userData.pick; folha.add(k); return k; };
      add(new T.BoxGeometry(0.06, 0.022, 0.003), xPonta, yBaixo + 0.03, zFace + sw * 0.0015);
      [-1, 1].forEach((k) => { add(new T.BoxGeometry(0.004, 0.034, 0.02), xPonta + k * 0.011, yBaixo + 0.016, zFace + sw * 0.012, k * 0.18); add(new T.BoxGeometry(0.009, 0.004, 0.02), xPonta + k * 0.016, yBaixo + 0.0, zFace + sw * 0.012); });
    }
    /* parte do chão: onde a mola da folha chega com a porta aberta no máximo */
    if (P.chao) {
      const atual = Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : anguloDe(el), alvo = maxDe(el);
      const hinge = folha.localToWorld(new T.Vector3(hs > 0 ? pb.max.x : pb.min.x, 0, 0)), pt = folha.localToWorld(new T.Vector3(xPonta, yBaixo, zFace + sw * 0.016));
      const th = (alvo - atual) * Math.PI / 180 * hs * sw, c = Math.cos(th), s = Math.sin(th), dx = pt.x - hinge.x, dz = pt.z - hinge.z;
      const x = hinge.x + dx * c + dz * s, z = hinge.z - dx * s + dz * c, ry = folha.rotation.y + th;
      const g = new T.Group(); g.position.set(x, pt.y - 0.006, z); g.rotation.y = ry; g.userData.prend359 = true;
      const base = new T.Mesh(new T.CylinderGeometry(0.025, 0.026, 0.003, 24), mat); base.position.y = 0.0015; g.add(base);
      const haste = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0065, 0.026, 12), mat); haste.position.set(0, 0.016, -sw * 0.006); g.add(haste);
      const sh = new T.Shape(); sh.moveTo(-0.008, 0); sh.quadraticCurveTo(-0.012, 0.022, 0, 0.036); sh.quadraticCurveTo(0.012, 0.022, 0.008, 0); sh.closePath();   /* cabeça em gota (a "língua" que a mola abraça) */
      const cab = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2 }), mat); cab.rotation.x = -Math.PI / 2 * 0; cab.position.set(0, 0.026, -sw * 0.006 - 0.007); g.add(cab);
      const paraf = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.001, 10), new T.MeshStandardMaterial({ color: 0x55595e, roughness: 0.6, metalness: 0.5 })); paraf.position.set(0.014, 0.0035, 0.006); g.add(paraf);
      const pk = { id: el.id, type: 'porta', ref: el, pos: { x, y: pt.y, z }, center: { x, y: pt.y, z }, radius: 0.04, obb: { half: { x: 0.026, y: 0.03, z: 0.026 }, rotY: ry } };
      g.traverse((o) => { if (o.isMesh) { o.userData.pick = pk; o.castShadow = true; } });
      engine._group.add(g); novos.push(g);
    }
    return novos;
  }
  /** desloca a porta inteira entre as faces: as peças novas entram num grupo deslocado (a animação continua no referencial do grupo) */
  function deslocar(engine, el, mapData, novos) {
    const v = +el.desvioFaces334 || 0; if (!v || !novos.length) return;
    const T = engine.THREE, pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { angulo: el.angulo || 0 }, a = pos.angulo || 0;
    const nx = Math.sin(a) * v, nz = -Math.cos(a) * v;   /* normal da face A no plano (como nas janelas, js/janelas-folhas-moveis.js) */
    const G = new T.Group(); G.position.set(nx, 0, nz); G.userData.desvio359 = el.id; G.userData.pick = null;
    novos.forEach((n) => { if (n.parent) n.parent.remove(n); G.add(n); }); engine._group.add(G);
    const vistos = new Set(); (engine.pickables || []).forEach((p) => { if (!p || p.type !== 'porta' || p.ref !== el) return; [p.pos, p.center].forEach((c) => { if (c && !vistos.has(c)) { vistos.add(c); c.x += nx; c.z += nz; } }); });
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !E.prototype._updateDoorAnimations) return false; if (E.prototype._p359) return true; E.prototype._p359 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'porta' || !el || !this._group || (this._moldeGeoAjustada && this._moldeGeoAjustada('porta', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g.children.length; const r = b0.apply(this, arguments);
      try { const rt = this._doorRuntime && this._doorRuntime.get(el.id); montarPrendedor(this, el, rt); } catch (e) { console.warn('[Portas 359] prendedor', e); }
      try { deslocar(this, el, mapData, g.children.slice(antes)); } catch (e) { console.warn('[Portas 359] posição entre as faces', e); }
      return r;
    };
    const u0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) {
      try { porQuadro(this); } catch (e) { /* ignora */ }
      const r = u0.apply(this, arguments);
      try { (this.mapData.portas || []).forEach((el) => { if (!el || !el.prendedorPreso359) return; const rt = this._doorRuntime && this._doorRuntime.get(el.id); if (rt && rt.calcoPorta) rt.calcoPorta.visible = false; }); } catch (e) { /* ignora */ }   /* o calço de borracha não aparece: quem segura é o prendedor */
      return r;
    };
    return true;
  }

  /* ═════════════ 3. POR QUADRO: trancas e prendedor ═════════════ */
  let tAviso = 0;
  function trancada(el) { const PM = window.PortasModelos; return PM && PM.trancada359 ? PM.trancada359(el) : null; }
  function porQuadro(engine) {
    const ps = engine.mapData && engine.mapData.portas; if (!ps || !ps.length) return;
    for (const el of ps) {
      if (!el) continue;
      /* trancas: trancada não abre */
      if (el.tipo === 'metal_amarela_cadeado') { const tr = trancada(el); if (tr && anguloDe(el) > 0.5) { gravar(el.id, { anguloAbertura: 0, aberta: false }); const ag = performance.now(); if (ag - tAviso > 1500) { tAviso = ag; toast('🔒 Porta trancada (tranca ' + (tr === 'meio' ? 'do meio' : 'de baixo') + '). Destranque com E na porta ou no painel.'); } } }
      /* prendedor de piso: com as duas partes, aberta até o fim fica presa (a mola não fecha); fechar solta */
      const P = el.prendedor359; if (!P || !P.chao || !P.porta) { if (el.prendedorPreso359) gravar(el.id, { prendedorPreso359: null, calcada: null }); continue; }
      const rt = engine._doorRuntime && engine._doorRuntime.get(el.id); if (!rt) continue;
      const alvo = anguloDe(el), cur = Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : alvo, mx = maxDe(el);
      if (el.prendedorPreso359) {
        if (alvo < cur - 1 && !rt._molaFechando) { gravar(el.id, { prendedorPreso359: null, calcada: null }); toast('🧲 Prendedor solto — a porta fecha.'); }

      } else if (!el.calcada && cur >= mx - 1.5 && alvo >= mx - 1.5) { gravar(el.id, { prendedorPreso359: true, calcada: true }); toast('🧲 Porta presa no prendedor de piso.'); }
    }
  }
  function fecharSeTrancada(d) { if (d && anguloDe(d) > 0.5) { gravar(d.id, { anguloAbertura: 0, aberta: false }); salvarMapas(); } }

  /* ═════════════ 4. E na porta: trancar / destrancar ═════════════ */
  function instalarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._p359) return true; I._p359 = true;
    const PM = () => window.PortasModelos;
    ['meio', 'baixo'].forEach((k) => I.registrar({ id: 'porta-tranca-' + k + '-359', prioridade: 26, alvo(m) {
      const pk = m.malha && m.malha.userData.pick, d = pk && pk.type === 'porta' ? pk.ref : null; if (!d || d.tipo !== 'metal_amarela_cadeado' || !PM()) return null;
      const s = PM().cfgDe(d), tem = k === 'meio' ? s.trancaMeio !== false : s.trancaBaixo !== false; if (!tem) return null;
      const on = k === 'meio' ? !!s.trancadoMeio : !!s.trancadoBaixo, chave = k === 'meio' ? 'trancadoMeio' : 'trancadoBaixo';
      if (!on && anguloDe(d) > 0.5) return null;   /* aberta não tranca */
      return { rotulo: (on ? '🔓 destrancar' : '🔑 trancar') + ' a tranca ' + (k === 'meio' ? 'do meio' : 'de baixo'), executar: () => { const pm = Object.assign({}, d.portaModelo || {}, { [chave]: !on }); gravar(d.id, { portaModelo: pm }); salvarMapas(); refazer3D(d.id); toast(on ? '🔓 Tranca ' + (k === 'meio' ? 'do meio' : 'de baixo') + ' destrancada.' : '🔒 Tranca ' + (k === 'meio' ? 'do meio' : 'de baixo') + ' trancada.'); } };
    } }));
    return true;
  }

  /* ═════════════ 5. JANELA DA PORTA (2D e Ver em 3D) ═════════════ */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      const P = d.prendedor359 || {}, assin = [d.id, +d.desvioFaces334 || 0, P.chao ? 1 : 0, P.porta ? 1 : 0].join('|');
      let box = pn.querySelector('.p359'); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      const w = d.parentWallId && (ctx._map.walls || []).find((x) => x.id === d.parentWallId), espP = (w && +w.espessura) || 0.15, mx = Math.round(espP * 100 / 2 + 10);
      box = document.createElement('div'); box.className = 'map-panel-section p359'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      box.innerHTML = '<label class="map-panel-field" title="Desloca a porta inteira (marco, folhas, ferragens) entre as duas faces da parede: 0 = no meio (padrão); positivo = para o lado da face A; negativo = face B. O vão na parede não muda."><span>↔ Posição entre as faces (cm) <small style="opacity:.7">(+ face A · − face B)</small></span><input type="number" class="p359-faces" step="0.5" min="' + (-mx) + '" max="' + mx + '" value="' + (+(((+d.desvioFaces334 || 0) * 100).toFixed(1))) + '"></label>'
        + '<div class="map-panel-section-title" style="margin-top:4px">🧲 Prendedor de piso (trava-porta com mola)</div>'
        + '<div style="display:flex;gap:10px;flex-wrap:wrap"><label title="Base redonda aparafusada no chão, com a cabeça em gota, onde a ponta da folha chega aberta no máximo"><input type="checkbox" class="p359-chao"' + (P.chao ? ' checked' : '') + '> Parte no chão</label>'
        + '<label title="Chapa com a mola em U, embaixo da folha, perto da ponta"><input type="checkbox" class="p359-porta"' + (P.porta ? ' checked' : '') + '> Parte na porta</label></div>'
        + '<div class="map2d-toolctx-info" style="display:block;margin:2px 0;font-size:11.5px">Com as duas, a porta aberta até o fim fica presa — a mola aérea não a fecha. Fechar (E / duplo clique) solta.</div>'
        + '<div class="map2d-toolctx-info" style="display:block;margin:4px 0 0;font-size:11.5px">🚪 Abrir e fechar já vem embutido em toda porta (E / duplo clique no 3D), sem script — mais leve: o motor faz para todas, em qualquer medida. Um Script só é preciso para um comportamento diferente.</div>';
      const ref = pn.querySelector('.pa334') || (pn.querySelector('#porta-aberta') && pn.querySelector('#porta-aberta').closest('label'));
      if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const aplicar = (patch, label) => { gravar(d.id, patch); try { ctx._saveMap && ctx._saveMap(label); } catch (e) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true; refazer3D(d.id); queueMicrotask(painel); };
      box.querySelector('.p359-faces').addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; const c = Math.max(-mx, Math.min(mx, v)); aplicar({ desvioFaces334: c ? +(c / 100).toFixed(4) : null }, '🚪 Posição entre as faces'); });
      const pr = () => { const c = box.querySelector('.p359-chao').checked, q = box.querySelector('.p359-porta').checked; aplicar({ prendedor359: c || q ? { chao: c, porta: q } : null, prendedorPreso359: c && q ? d.prendedorPreso359 || null : null, calcada: c && q ? d.calcada : (d.prendedorPreso359 ? null : d.calcada) }, '🧲 Prendedor de piso'); };
      box.querySelector('.p359-chao').addEventListener('change', pr); box.querySelector('.p359-porta').addEventListener('change', pr);
    });
  }
  /* ═════════════ 6. ABRIR/FECHAR EMBUTIDO ═════════════
     Portas novas não recebem mais o Script de fábrica (o molde padrão que nunca foi mudado): o abrir/fechar fica no motor. As que já têm
     EXATAMENTE o par de fábrica (Script + Gatilho "Ao Clicar Duas Vezes") passam ao embutido ao abrir o mapa — o mesmo comportamento, sem o
     texto do script em cada porta. Um script mudado pela pessoa (ou um molde mudado) continua como está. */
  const ehScriptFab = (c) => !!c && c.type === 'Script' && typeof c.code === 'string' && c.code.length < 6000 && c.code.indexOf('function aoClicarDuasVezes()') >= 0 && c.code.indexOf('_calcularVelocidadeGrausPorSeg') >= 0 && c.code.indexOf('obj.anguloAbertura = estaAberta ? 0 : 90;') >= 0 && c.code.indexOf('var _debounceAte = 0;') >= 0;
  const ehTrigFab = (c, sid) => !!c && c.type === 'EventTrigger' && Array.isArray(c.events) && c.events.length === 1 && c.events[0].event === 'onDoubleClick' && Array.isArray(c.events[0].actions) && c.events[0].actions.length === 1 && c.events[0].actions[0].method === 'aoClicarDuasVezes' && (!sid || !c.events[0].actions[0].targetComponentId || c.events[0].actions[0].targetComponentId === sid);
  function ehParFabrica(cs) { if (!Array.isArray(cs) || cs.length !== 2) return false; const sc = cs.find((c) => c && c.type === 'Script'), tg = cs.find((c) => c && c.type === 'EventTrigger'); return !!(sc && tg && sc.enabled !== false && ehScriptFab(sc) && ehTrigFab(tg, sc.id)); }
  const est = { convertidas: 0, novasSemScript: 0, duplos: 0 };
  function instalarEmbutido() {
    const OS = window.ObjectStandard, Mp = window.Mapping, V = window.View3D; if (!OS || !OS.applyDefaultComponents || !Mp || !Mp.ensureNewFields || !V || typeof V._dispatchMouseHit3D !== 'function') return false; if (OS._emb359) return true; OS._emb359 = true;
    const a0 = OS.applyDefaultComponents;
    OS.applyDefaultComponents = function (entity, tipoKey) { if (tipoKey === 'porta' && entity && !(Array.isArray(entity.components) && entity.components.length) && ehParFabrica(this._cache && this._cache.porta)) { est.novasSemScript++; return; } return a0.apply(this, arguments); };
    const e0 = Mp.ensureNewFields;
    Mp.ensureNewFields = function (map) { const r = e0.apply(this, arguments); try { (map && map.portas || []).forEach((d) => { if (d && ehParFabrica(d.components)) { d.components = []; est.convertidas++; } }); } catch (e) { /* ignora */ } return r; };
    /* duplo clique numa porta sem o Gatilho: o embutido (com a velocidade do duplo clique, como o script de fábrica) — se nenhum outro
       tratador (folhas, trava, bandeira, Porta 19…) já mexeu na porta */
    const d0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) {
      if (evento !== 'DoubleClick' || !this._engine || !this._camera) return d0.apply(this, arguments);
      /* o alvo é o que o próprio despacho escolhe (a mira ou o cursor — js/correcoes-354a.js): o 1º pickFromRay da chamada */
      /* [362ª] usa o pickFromRay ATUAL da instância (pode estar trocado: Alt + roda da pilha, porta aberta no vão — js/ferramentas-3d-362.js) e o
         devolve no fim; antes pegava o do protótipo e apagava a troca */
      const eng = this._engine, proprio362 = Object.prototype.hasOwnProperty.call(eng, 'pickFromRay'), P0 = eng.pickFromRay; let hit = null;
      eng.pickFromRay = function () { const h = P0.apply(this, arguments); if (hit === null) hit = h || false; return h; };
      const sig = (x) => x ? JSON.stringify([x.anguloAbertura, x.aberta, x.anguloFolha2, x.folhas334, x.ferrolhos, x.basculantes, x.bandeiraAberta, x.calcada, x.portaModelo]) : '';
      const snap = new Map(); [((this._map && this._map.portas) || []), ((eng.mapData && eng.mapData.portas) || [])].forEach((L) => L.forEach((x) => snap.set(x, sig(x))));
      let r; try { r = d0.apply(this, arguments); } finally { if (proprio362) eng.pickFromRay = P0; else delete eng.pickFromRay; }
      const d = hit && hit.type === 'porta' && hit.ref, antes = d && snap.has(d) ? snap.get(d) : null;
      try {
        if (d && antes !== null && sig(d) === antes) {
          const cs = d.components || [], temTrig = cs.some((c) => c && c.type === 'EventTrigger' && c.enabled !== false && (c.events || []).some((ev) => ev.event === 'onDoubleClick'));
          if (!temTrig) { const ag = Date.now(); if (ag >= (d._deb359 || 0)) { const ms = typeof this._ultimoIntervaloDuploCliqueMs === 'number' ? this._ultimoIntervaloDuploCliqueMs : 300, t = (Math.max(100, Math.min(600, ms)) - 100) / 500, vel = 360 + (112.5 - 360) * t, mx = maxDe(d), ab = anguloDe(d) > mx / 2, v = ab ? 0 : mx;
            copias(d.id).concat([d]).forEach((x) => { x._velocidadeGrausPorSeg = vel; x.anguloAbertura = v; x.aberta = v > 0; }); d._deb359 = ag + Math.round(mx / vel * 1000) + 50; est.duplos++; salvarMapas(); } }
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }
  function iniciar(n) { const a = instalarGhost(), b = instalarMotor(), c = instalarInteracao(), d = instalarEmbutido(); if (!(a && b && c && d) && n < 120) setTimeout(() => iniciar(n + 1), 250); }
  iniciar(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Portas359 = { fecharSeTrancada, trancada, montarPrendedor, gravar, maxDe, anguloDe, ehParFabrica, est };
})();
