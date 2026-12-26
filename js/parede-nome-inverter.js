/* js/parede-nome-inverter.js — [346ª rodada] PAREDE: campo Nome na janela de propriedades e botão "⇆ Inverter a parede (face A ↔ face B)"
 * (window.ParedeNomeInverter346).
 *
 * Pedido (verbatim): "Sobre o objeto Parede, deve ser possível acessar o seu nome pela sua janela de propriedades, além do recurso de trocar
 * as texturas entre a faca A e a face B, deve ter um botão para torcar a face A pela face B, ou seja, o que era face A passa a ser face B e o
 * que era face B passa a ser face A. Por consequência a seta que indica a direção de 1º vértice até o 2º vértice da parede troca de sentido
 * também (isso é visível quando a opção 'Mostrar faceA e face B na grade' está ativa)."
 *
 * Causa: a janela da parede não tinha o campo Nome (as portas, janelas e objetos têm); e "⇄ Trocar as faces" (326ª) troca só os MATERIAIS
 * das faces — a parede continua com o mesmo sentido.
 *
 * O que faz (janela de propriedades da parede, no 2D e no Ver em 3D):
 *   • Nome: o nome da parede, com a mesma regra de nome único do resto do app (Mapping.ensureUniqueName — sufixo .001 como no Blender).
 *   • "⇆ Inverter a parede (A ↔ B)": troca o 1º vértice pelo 2º. O lado que era a face A passa a ser a face B (e vice-versa) e a seta da
 *     grade vira junto. Portas e janelas presas a ela ficam exatamente no mesmo lugar e com a mesma abertura (a posição ao longo da parede
 *     passa a ser contada da outra ponta e o ângulo da porta ganha meia volta para compensar). Desfazer com Ctrl+Z.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (a) => { let v = a % (2 * Math.PI); if (v > Math.PI) v -= 2 * Math.PI; if (v <= -Math.PI) v += 2 * Math.PI; return Math.abs(v) < 1e-9 ? 0 : v; };
  function inverter(map, w) {
    const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
    [w.x1, w.x2] = [w.x2, w.x1]; [w.y1, w.y2] = [w.y2, w.y1];
    ['portas', 'janelas'].forEach((c) => (map[c] || []).forEach((d) => { if (!d || d.parentWallId !== w.id) return; d.posAoLongoDaParede = Math.max(0, len - (+d.posAoLongoDaParede || 0)); d.anguloExtra = norm((+d.anguloExtra || 0) + Math.PI); }));
    preservarForma361(w, len);
    /* [367ª] "Estando duas paredes [...] unidas pelo vértice [...] verifique se a inversão da face A e da face B ficam com a orientação correta" —
       a ponta de OUTRA parede ligada à aresta desta (ligaAresta288 = { wallId, t }, t contado da ponta 1 desta) ficava com o mesmo t: ao trocar
       as pontas, a outra parede pulava para a outra ponta (o ângulo entre elas mudava). Agora o t vira 1 − t e a ligação fica no mesmo lugar. */
    ((map && map.walls) || []).forEach((o) => { if (!o || o === w || !o.ligaAresta288) return; Object.keys(o.ligaAresta288).forEach((k) => { const l = o.ligaAresta288[k]; if (l && l.wallId === w.id && Number.isFinite(+l.t)) o.ligaAresta288[k] = Object.assign({}, l, { t: +(1 - +l.t).toFixed(6) }); }); });
    return w;
  }
  /* [361ª] Pedido: "Ao usar o recurso do botão '⇆ Inverter a parede (face A ↔ face B)', a forma da parede deve ser preservada, por exemplo, se o
     paralelogramo da parede estava com um lado mais elevado do que o outro, deve permanecer assim. As aberturas e recortes. A única coisa que deve
     acontecer é a referência de o que é lado A e o que é lado B". CAUSA: tudo o que é gravado "por ponta" (altura no fim, base de cada ponta,
     centro das aberturas contado da ponta 1, ligações de cada vértice) e "por face" (materiais, ajustes de textura, tinta, cabeceiras) continuava
     preso à ponta/face ANTIGA — a parede trocava as pontas e a forma espelhava. Agora cada um desses dados troca junto: a parede fica igual na
     tela e no 3D; só os nomes A/B (e ponta 1/ponta 2) mudam de lado. */
  function preservarForma361(w, len) {
    const tem = (v) => v != null && v !== '' && Number.isFinite(+v);
    /* [362ª] CORRIGIDO — "defini um formato de triângulo para uma parede, depois, cliquei em 'Inverter a parede' [...] A parede acabou modificando a
       sua forma ficando reta. Se clicava de novo, ficava alternando entre duas formas distintas." CAUSA: no triângulo a ponta 2 tem altura 0;
       ao inverter, a altura (ponta 1) virava 0 — e em todo o app "height 0" é lido como "sem altura → 2,6 m". Agora 0 vira 1 mm (mesma forma
       na tela) e a volta devolve exatamente o que era. */
    if (tem(w.alturaFim359)) { const h = +w.height > 0 ? +w.height : 2.6; w.height = Math.max(0.001, +w.alturaFim359); w.alturaFim359 = h <= 0.0015 ? 0 : h; }
    { const b0 = w.baseIni360, b1 = w.baseFim360; if (tem(b1)) w.baseIni360 = b1; else delete w.baseIni360; if (tem(b0)) w.baseFim360 = b0; else delete w.baseFim360; }
    if (Array.isArray(w.aberturas359)) w.aberturas359 = w.aberturas359.map((a) => Object.assign({}, a, { t: +(len - (+a.t || 0)).toFixed(6) }));
    /* [375ª] vértices a mais, giro das faces e inclinação: a forma no mundo fica a mesma */
    if (w.perfil375) { const p = {}; ['topo', 'base'].forEach((k) => { if (Array.isArray(w.perfil375[k]) && w.perfil375[k].length) p[k] = w.perfil375[k].map((q) => [+(len - q[0]).toFixed(6), q[1]]).reverse(); }); w.perfil375 = p; }
    if (w.faces375) { const f = w.faces375; w.faces375 = { A: f.B || 0, B: f.A || 0, c1: f.c2 || 0, c2: f.c1 || 0 }; }
    if (+w.inclinacao367) w.inclinacao367 = -w.inclinacao367;
    if (Array.isArray(w.desligada288) && w.desligada288.length === 2) w.desligada288 = [w.desligada288[1], w.desligada288[0]];
    ['separa326', 'uniao326', 'ligaAresta288'].forEach((c) => { const o = w[c]; if (!o || typeof o !== 'object') return; const n = {}; Object.keys(o).forEach((k) => { n[k === '0' ? '1' : k === '1' ? '0' : k] = o[k]; }); w[c] = n; });
    /* faces: o que estava no lado físico A continua lá (agora chamado B), e vice-versa */
    const fb = w.faceB326;
    if (fb && fb.ativo) {
      const aMat = w.material, aCor = w.colorRGB ? '#' + w.colorRGB.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('') : '';
      if (fb.material && fb.material !== 'padrao') w.material = fb.material; else delete w.material;
      w.colorRGB = fb.cor ? [parseInt(fb.cor.slice(1, 3), 16), parseInt(fb.cor.slice(3, 5), 16), parseInt(fb.cor.slice(5, 7), 16)] : null;
      w.faceB326 = Object.assign({}, fb, { material: aMat || 'padrao', cor: aCor });
    }
    const trocaAB = (v) => (v === 'a' ? 'b' : v === 'b' ? 'a' : v);
    if (w.faceOutras329 && fb && fb.ativo) w.faceOutras329 = Object.assign({}, w.faceOutras329, { modo: trocaAB(w.faceOutras329.modo) });
    if (w.revestimento && w.revestimento.faces) w.revestimento = Object.assign({}, w.revestimento, { faces: trocaAB(w.revestimento.faces) });
    if (w.rodape && w.rodape.faces) w.rodape = Object.assign({}, w.rodape, { faces: trocaAB(w.rodape.faces) });
    const trocaChaves = (o, pares) => { if (!o || typeof o !== 'object') return o; const n = Object.assign({}, o); pares.forEach(([x, y]) => { const vx = o[x], vy = o[y]; if (vy === undefined) delete n[x]; else n[x] = vy; if (vx === undefined) delete n[y]; else n[y] = vx; }); return n; };
    if (w.faces360) { const f = trocaChaves(w.faces360, [['cab1', 'cab2']]); if (fb && fb.ativo) Object.keys(f).forEach((k) => { if (f[k] && f[k].mat) f[k] = Object.assign({}, f[k], { mat: trocaAB(f[k].mat) }); }); w.faces360 = f; }
    if (w.texFaces360) w.texFaces360 = trocaChaves(w.texFaces360, [['A', 'B'], ['cab1', 'cab2']]);
    if (w.tinta360 && w.tinta360.faces) w.tinta360 = Object.assign({}, w.tinta360, { faces: trocaChaves(w.tinta360.faces, [['A', 'B'], ['cab1', 'cab2']]) });
    return w;
  }
  function gravar(M, w, rotulo, fn) {
    const map = M._map, copia = () => ({ w: JSON.parse(JSON.stringify(w)), d: ['portas', 'janelas'].map((c) => (map[c] || []).filter((d) => d && d.parentWallId === w.id).map((d) => [d, d.posAoLongoDaParede, d.anguloExtra])) });
    const antes = copia(); fn(); const depois = copia();
    const aplicar = (v) => { Object.keys(w).forEach((k) => { if (!(k in v.w)) delete w[k]; }); Object.assign(w, JSON.parse(JSON.stringify(v.w))); v.d.forEach((L) => L.forEach(([d, p, a]) => { d.posAoLongoDaParede = p; d.anguloExtra = a; })); try { M._saveMap(rotulo); } catch (e) { /* ignora */ } M._redrawDirty = true; try { M === window.View3D && M._rebuildScene && M._rebuildScene(); } catch (e) { /* ignora */ } };
    try { if (window.History && History.push) History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
    aplicar(depois);
  }
  function rodar() {
    [window.MapView, window.View3D].forEach((M) => {
      try {
        const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return;
        const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w) return;
        let box = pn.querySelector('.pni346'); if (box && box.dataset.id === String(w.id)) { const inp = box.querySelector('input'); if (document.activeElement !== inp && inp.value !== (w.nome || '')) inp.value = w.nome || ''; return; }
        if (box) box.remove();
        box = document.createElement('div'); box.className = 'map-panel-section pni346'; box.dataset.id = String(w.id); box.style.margin = '4px 0 6px';
        box.innerHTML = '<label class="map-panel-field" title="Nome da parede (único no mapa: se já existir, ganha .001, .002… como no Blender). É o nome usado nos scripts: Objeto(&quot;nome&quot;)"><span>Nome</span><input type="text" maxlength="80" value="' + esc(w.nome || '') + '" placeholder="sem nome"></label>'
          + '<button type="button" class="btn secondary sm" data-a="inv" style="width:100%;margin-top:4px" title="Troca o 1º vértice pelo 2º: o lado que era a face A passa a ser a face B e vice-versa, e a seta (Mostrar face A e face B na grade) vira junto. Portas e janelas presas a ela ficam no mesmo lugar. Desfazer: Ctrl+Z">⇆ Inverter a parede (face A ↔ face B)</button>';
        const ref = pn.querySelector('.map-panel-head') || pn.firstElementChild; if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.prepend(box);
        ['pointerdown', 'mousedown', 'keydown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
        const inp = box.querySelector('input');
        const salvarNome = () => { const v = inp.value.trim(); if (v === (w.nome || '')) return; const novo = v && window.Mapping && Mapping.ensureUniqueName ? Mapping.ensureUniqueName(M._map, v, w) : v; gravar(M, w, 'Nome da parede', () => { if (novo) w.nome = novo; else delete w.nome; }); inp.value = w.nome || ''; if (novo && novo !== v) { try { Utils.toast('Já havia uma peça "' + v + '": a parede ficou "' + novo + '".', { type: 'warn' }); } catch (e) { /* ignora */ } } };
        inp.addEventListener('change', salvarNome); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
        box.querySelector('[data-a="inv"]').addEventListener('click', () => gravar(M, w, '⇆ Inverter a parede', () => inverter(M._map, w)));
      } catch (e) { /* ignora */ }
    });
  }
  window.ParedeNomeInverter346 = { inverter, rodar, gravar, preservarForma361 };   /* [360ª] gravar exportado (⇆ no cabeçalho da seleção, js/mapa2d-360.js) */
  setInterval(rodar, 400); if (window.AoPainel332) try { AoPainel332(rodar); } catch (e) { /* ignora */ }
})();
