/* js/ver3d-368-9.js — [368ª rodada, lote 9] Ver em 3D: rodapé por cima dos botões, só FrontSide, empilhar com 3 momentos, canto sem
 * tremer, ocultos sem chão (window.Ver3D3689).
 *
 * Pedidos (verbatim, resumidos):
 *  1. "Ao ativar o botão que faz aparecer os botões de rodapé (do 'Ver em 3D'), eles acabam ficando por baixo dos botões do canto inferior
 *     esquerdo." → no celular o 🧰 abre a barra de 9 botões a 84 px do fundo, na MESMA faixa da coluna da esquerda (⇕ 🗺️ 🎒 🐞) e do
 *     joystick, e com z-index menor que eles. Agora a barra aberta sobe para logo acima da coluna da esquerda e fica por cima de tudo.
 *  2. "Nas 'configurações 3D', deve ter uma configuração para habilitar apenas 'FrontSide' e outra configuração para habilitar também o
 *     'DoubleSide'. Ao desativar o DoubleSide, tudo deve ser feito apenas com FrontSide." → Configurações 3D › 🧭 Interface… › "Faces dos
 *     materiais": "Também os dois lados (DoubleSide)" (padrão, como antes) ou "Só a frente (FrontSide)". Com só a frente, todo material de
 *     dois lados da cena passa a desenhar só a frente (volta ao de antes ao religar). Folhas, vidros planos e telhas de uma face ficam
 *     invisíveis vistos por trás — é o preço pedido (~metade dos triângulos dessas peças).
 *  3. "Empilhar objetos sozinho [...] deve ter a opção ligado e desligado. Quando estiver ligado, deve ter 3 opções. Ao colocar um novo objeto,
 *     ao mover um objeto e ao abrir o mapa. O padrão deve ser ao colocar e mover um objeto." → chave empilhar368 {ligado, colocar, mover,
 *     abrir}; Mapping._empilhar354 responde conforme o momento (colocar = Mapping.addObject; mover = recalcularElevacao; abrir =
 *     repararElevacoes). A escolha antiga (empilhamentoAuto354) vira a nova na 1ª vez: 'desligado' → desligado; 'aoColocar' → só colocar.
 *  4. "Quando a colisão com as paredes estiver habilitada, faça com que não fique tremendo ao ficar em um canto" → CAUSA: _resolveCollision
 *     empurra para fora de UMA parede de cada vez; no canto, sair da 2ª parede põe o personagem de volta dentro da 1ª, e o quadro seguinte
 *     empurra de novo para o outro lado (vai e volta a cada quadro; com pilar + parede, ~2 cm por quadro). Agora a resolução repete até
 *     assentar (no máximo 4 voltas, e só quando houve empurrão), e com o movimento bloqueado um passo menor que 3 mm, ou um recuo menor que
 *     5 cm contra a direção pedida, é ignorado (a câmera fica parada no canto).
 *  5. "'Invisíveis e sem colisão' [...] ainda algum objeto está servindo de chão" → além do chão do Mapping (que já pulava os ocultos):
 *     a colisão pela malha (js/colisao-global.js) usava todas as peças de um grupo ASSADO (as peças escondidas do assado entram na colisão
 *     desde a 366ª) sem olhar se a peça está numa camada oculta, e guardava isso para sempre; os prédios comerciais (od-predio) também não
 *     olhavam. Agora: peça oculta "sem colisão" fica fora da malha de colisão (e a malha é refeita quando a visibilidade das camadas muda) e
 *     prédios ocultos não servem de chão nem de parede. Para conferir no lugar: info.apoio no texto das informações (F8) diz o que está
 *     segurando o personagem.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ver3D3689) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = async (p) => { try { if (window.MapConfig && MapConfig.set) await MapConfig.set(p); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;
  const em3D = () => { const V = V3(); return !!(V && V._engine && V._container && V._container.isConnected); };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };
  const est = { facesPassadas: 0, materiaisFrente: 0, voltasColisao: 0, passosIgnorados: 0, ocultosForaDaMalha: 0 };

  /* ═════════ 1) barra de botões do rodapé (🧰 no celular) por cima e acima da coluna da esquerda ═════════ */
  function barraCelular() {
    const V = V3(); if (!em3D() || !document.body.classList.contains('cel348-3d')) return;
    const hb = V._container.querySelector('#v3d-hotbar'); if (!hb) return;
    if (!hb.classList.contains('cel348-aberta')) { if (hb.style.bottom) { hb.style.removeProperty('bottom'); hb.style.removeProperty('z-index'); } return; }
    const wrap = V._container.querySelector('.view3d-wrap') || V._container, rw = wrap.getBoundingClientRect(); if (!rw.height) return;
    let topo = Infinity;
    [...wrap.querySelectorAll('button, [class*="joy"], [class*="Joy"]'), ...document.querySelectorAll('#sh361-btn')].forEach((el) => {
      if (hb.contains(el) || el.classList.contains('cel348-ferr')) return; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (r.left - rw.left > 90 || r.bottom < rw.bottom - 280 || r.top < rw.top + rw.height * 0.45 || r.bottom > rw.bottom + 2 || el.closest('.m3d-sidebar-toggle, .v3d-objcat-toggle')) return;   /* só a coluna de baixo à esquerda */
      if (r.top < topo) topo = r.top;
    });
    const b = Number.isFinite(topo) ? Math.max(84, Math.round(rw.bottom - topo + 8)) : 84;
    const bs = b + 'px'; if (hb.style.bottom !== bs) hb.style.setProperty('bottom', bs, 'important');
    if (hb.style.zIndex !== '2147481000') hb.style.setProperty('z-index', '2147481000', 'important');
  }

  /* ═════════ 2) só FrontSide ═════════ */
  const soFrente = () => cfg().duasFaces368 === false;
  let facesAssin = '', facesT = 0, facesModo = null;
  function passarFaces(forcar) {
    const V = V3(), E = V && V._engine, T = E && E.THREE, cena = E && E.scene; if (!cena || !T) return;
    const quer = soFrente(), ag = performance.now();
    if (!quer && facesModo !== true) return;   /* nunca mexeu: nada a desfazer */
    const ri = E.renderer && E.renderer.info, assin = (E._group ? E._group.children.length : 0) + ':' + (ri && ri.memory ? ri.memory.geometries : 0) + ':' + quer;
    if (!forcar && assin === facesAssin && ag - facesT < 10000) return; facesAssin = assin; facesT = ag;
    let n = 0;
    const tratar = (m) => {
      if (!m) return;
      if (quer) { if (m.side === T.DoubleSide) { m.userData = m.userData || {}; m.userData.ds368 = true; m.side = T.FrontSide; m.needsUpdate = true; n++; } }
      else if (m.userData && m.userData.ds368) { m.side = T.DoubleSide; delete m.userData.ds368; m.needsUpdate = true; n++; }
    };
    cena.traverse((o) => { if (!o.isMesh && !o.isInstancedMesh) return; const m = o.material; if (Array.isArray(m)) m.forEach(tratar); else tratar(m); });
    est.facesPassadas++; if (quer) est.materiaisFrente += n;
    facesModo = quer ? true : null;
  }

  /* ═════════ 3) empilhar sozinho: ligado + 3 momentos ═════════ */
  const EMP_PADRAO = { ligado: true, colocar: true, mover: true, abrir: false };
  function emp() {
    const c = cfg(); let e = c.empilhar368;
    if (!e || typeof e !== 'object') {
      const v = c.empilhamentoAuto354; e = Object.assign({}, EMP_PADRAO);
      if (v === 'desligado') e.ligado = false; else if (v === 'aoColocar') { e.mover = false; e.abrir = false; }
    }
    return Object.assign({}, EMP_PADRAO, e);
  }
  let momento = 'colocar';
  function instalarEmpilhar() {
    const M = window.Mapping; if (!M || !M.recalcularElevacao || M._emp368) return !!(M && M._emp368); M._emp368 = true;
    M._empilhar354 = function () { const e = emp(); return e.ligado && e[momento] ? 'ligado' : 'desligado'; };
    const r0 = M.recalcularElevacao; M.recalcularElevacao = function () { const a = momento; momento = 'mover'; try { return r0.apply(this, arguments); } finally { momento = a; } };
    if (M.repararElevacoes) { const p0 = M.repararElevacoes; M.repararElevacoes = function () { const a = momento; momento = 'abrir'; try { return p0.apply(this, arguments); } finally { momento = a; } }; }
    return true;
  }
  function opcaoEmpilhar() {
    const sel = document.getElementById('mc-empilhar354'); if (!sel) return; const lb = sel.closest('label'); if (!lb || !lb.parentNode) return;
    let box = lb.parentNode.querySelector('.emp368');
    if (!box) {
      lb.style.display = 'none';
      box = document.createElement('div'); box.className = 'field emp368'; box.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:3px';
      box.title = 'Quando um objeto fica em cima de outro (ou de um piso), o app pode subir a altura dele sozinho para ficar apoiado. Escolha em que momentos isso acontece; nos outros a altura é só a do campo Y.';
      box.innerHTML = '<span class="lbl">Empilhar objetos sozinho (subir para ficar em cima de outro)</span>'
        + '<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-emp368="ligado"> <b>Ligado</b></label>'
        + '<div class="emp368-op" style="display:flex;flex-wrap:wrap;gap:4px 14px;padding-left:22px">'
        + '<label><input type="checkbox" data-emp368="colocar"> Ao colocar um novo objeto</label><label><input type="checkbox" data-emp368="mover"> Ao mover um objeto</label><label><input type="checkbox" data-emp368="abrir"> Ao abrir o mapa</label></div>'
        + '<span style="font-size:11.5px;opacity:.75">Padrão: ligado, ao colocar e ao mover. No 3D, a "puxada" para cima de quem fica dentro da laje é outra opção: Configurações 2D › 🗺️ Mapa 2D › "Apoio na laje".</span>';
      lb.after(box);
      box.addEventListener('change', async (e) => { const k = e.target && e.target.dataset && e.target.dataset.emp368; if (!k) return; e.stopPropagation(); const n = emp(); n[k] = e.target.checked; await setCfg({ empilhar368: n }); sinc(); toast('Empilhar objetos sozinho: ' + (n.ligado ? ['colocar', 'mover', 'abrir'].filter((x) => n[x]).map((x) => ({ colocar: 'ao colocar', mover: 'ao mover', abrir: 'ao abrir o mapa' }[x])).join(', ') || 'ligado, mas em nenhum momento' : 'desligado'), 'info'); });
    }
    function sinc() { const e = emp(); box.querySelectorAll('[data-emp368]').forEach((x) => { x.checked = !!e[x.dataset.emp368]; if (x.dataset.emp368 !== 'ligado') x.disabled = !e.ligado; }); box.querySelector('.emp368-op').style.opacity = e.ligado ? '' : '.5'; }
    sinc();
  }

  /* opção FrontSide/DoubleSide nas Configurações 3D (no bloco 🧭 Interface do Ver em 3D) */
  function opcaoFaces() {
    const sh = [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected && !s.classList.contains('mapconfig-sheet--2d')).pop(); if (!sh) return;
    if (sh.querySelector('#mc-faces368')) return;
    const ui = sh.querySelector('#mc-ui363 > div') || sh.querySelector('#mc-ui363'); if (!ui) return;
    const d = document.createElement('div'); d.id = 'mc-faces368'; d.style.cssText = 'display:flex;flex-direction:column;gap:3px;margin-top:4px;padding-top:6px;border-top:1px dashed rgba(148,163,184,.35)';
    const duas = !soFrente();
    d.innerHTML = '<b style="font-size:12.5px">Faces dos materiais</b>'
      + '<label class="radio-opt"><input type="radio" name="faces368" value="duas"' + (duas ? ' checked' : '') + '><span><span class="t">Também os dois lados (DoubleSide)</span><br><span class="d">Como sempre foi: folhas, vidros e telhas aparecem dos dois lados.</span></span></label>'
      + '<label class="radio-opt"><input type="radio" name="faces368" value="frente"' + (duas ? '' : ' checked') + '><span><span class="t">Só a frente (FrontSide)</span><br><span class="d">Tudo é desenhado só pela frente: ~metade dos triângulos das peças de dois lados deixa de ser processada. Peças finas (folhas, vidros planos, telhas) somem vistas por trás.</span></span></label>';
    ui.appendChild(d);
    d.addEventListener('change', async (e) => { if (e.target.name !== 'faces368') return; const so = e.target.value === 'frente'; await setCfg({ duasFaces368: !so }); passarFaces(true); toast(so ? '🔺 Só a frente (FrontSide): faces de trás deixam de ser desenhadas.' : '🔺 Dois lados (DoubleSide) de volta onde já era.', 'info'); });
  }

  /* ═════════ 4) colisão nas paredes sem tremer no canto ═════════ */
  function instalarColisao() {
    const V = V3(); if (!V || typeof V._resolveCollision !== 'function') return;
    if (V._resolveCollision._it368) return;
    const r0 = V._resolveCollision;
    const f = function (nx, nz, feetY) {
      if (this._dentro368) return r0.apply(this, arguments);
      this._dentro368 = true;
      try {
        let r = r0.call(this, nx, nz, feetY); if (!r) return r;
        let mov = Math.hypot(r.x - nx, r.z - nz);
        if (mov > 1e-6) {
          for (let i = 0; i < 3; i++) { const q = r0.call(this, r.x, r.z, feetY); if (!q) break; const d = Math.hypot(q.x - r.x, q.z - r.z); r = q; est.voltasColisao++; if (d < 1e-5) break; }
          /* passo minúsculo contra a parede (pressionando para o canto): fica parado — sem o vai e volta de milímetros a cada quadro */
          const c = this._camera;
          if (c && Number.isFinite(c.x)) {
            const dx = r.x - c.x, dz = r.z - c.z, ix = nx - c.x, iz = nz - c.z, d = Math.hypot(dx, dz);
            if (d < 0.003) { est.passosIgnorados++; return { x: c.x, z: c.z }; }
            /* bloqueado e a resolução devolveria um pouco PARA TRÁS do que se pediu (vai e volta entre duas superfícies, ex.: pilar + parede):
               fica onde está. Empurrões grandes (> 5 cm, alguém dentro de algo) continuam valendo. */
            if (d < 0.05 && dx * ix + dz * iz < 0) { est.passosIgnorados++; return { x: c.x, z: c.z }; }
          }
        }
        return r;
      } finally { this._dentro368 = false; }
    };
    f._it368 = true; V._resolveCollision = f;
  }

  /* ═════════ 5) ocultos "sem colisão" fora da malha de colisão e dos prédios ═════════ */
  const semCol = (o) => { try { return !!(o && window.Ocultos331 && Ocultos331.semColisao(o, (V3() && V3()._map) || null)); } catch (e) { return false; } };
  function instalarColisaoGlobal() {
    const C = window.ColisaoGlobal; if (!C || C._oc368) return; C._oc368 = true;
    const b0 = C._bvhs;
    C._bvhs = function (eng, o, perto) {
      /* a malha guardada é refeita quando a visibilidade das camadas (ou a opção) muda */
      const map = (V3() && V3()._map) || null, sig = window.Ocultos331 && map ? Ocultos331.assinatura(map) : 0;
      if (this._sig368 !== sig) { this._sig368 = sig; try { this.cache.clear(); } catch (e) { /* ignora */ } }
      const g = this._indice(eng).get(o.id);
      const C0 = this.cache.get(o.id);
      if (g && g.parent && !(C0 && C0.pronto && C0.g === g) && window.Ocultos331 && Ocultos331.modo() === 'remover') {
        /* esconde da varredura de b0 as peças ocultas deste grupo (marcadas como semColisao só durante a montagem da malha) */
        const marcadas = [];
        g.traverse((x) => { if (!x.isMesh) return; const u = x.userData || {}; const ref = (u.pick && u.pick.ref) || u.objRef || null; if (ref && ref !== o && semCol(ref) && !u.semColisao) { u.semColisao = 'oc368'; x.userData = u; marcadas.push(x); } });
        if (marcadas.length) { est.ocultosForaDaMalha += marcadas.length; try { return b0.apply(this, arguments); } finally { marcadas.forEach((x) => { if (x.userData.semColisao === 'oc368') delete x.userData.semColisao; }); } }
      }
      return b0.apply(this, arguments);
    };
  }
  /** prédios comerciais (od-predio) ocultos: fora do chão e da colisão lateral — o conjunto eng._odPredios é filtrado durante a consulta */
  function semPrediosOcultos(fn, self, args) {
    const E = V3() && V3()._engine, S = E && E._odPredios;
    if (!S || !S.size || !window.Ocultos331 || Ocultos331.modo() !== 'remover') return fn.apply(self, args);
    let tem = false; S.forEach((R) => { if (R && R.obj && semCol(R.obj)) tem = true; }); if (!tem) return fn.apply(self, args);
    const F = new Set(); S.forEach((R) => { if (!(R && R.obj && semCol(R.obj))) F.add(R); });
    E._odPredios = F; try { return fn.apply(self, args); } finally { if (E._odPredios === F) E._odPredios = S; }
  }
  function instalarPisoOcultos() {
    const V = V3(); if (!V || typeof V._surfaceHeightAt !== 'function' || V._surfaceHeightAt._oc368) return;
    const s0 = V._surfaceHeightAt; const f = function () { return semPrediosOcultos(s0, this, arguments); }; f._oc368 = true; V._surfaceHeightAt = f;
  }
  function instalarLateralOcultos() {
    const V = V3(); if (!V || typeof V._resolveCollision !== 'function') return;
    /* por dentro do laço do item 4 (a colisão lateral dos prédios também respeita os ocultos) */
    const f = V._resolveCollision; if (f._oc368) return;
    const g = function () { return semPrediosOcultos(f, this, arguments); }; g._oc368 = true; g._it368 = f._it368; V._resolveCollision = g;
  }

  /** o que está segurando o personagem (para o texto das informações F8: info.apoio) */
  function apoio() {
    try {
      const V = V3(), c = V._camera, map = V._map, M = window.Mapping; if (!c || !map || !M) return '';
      const pes = c.y - (V.EYE_HEIGHT || 1.6); if (Math.abs(pes) < 0.03) return 'terreno (chão do mapa, y = 0)';   /* [375ª A] */
      const objs = M._candidatosPiso ? M._candidatosPiso(map, c.x, c.z, 0) : (map.objects || []);
      for (const o of objs) { if (o.tipo === 'texto3d' || !M.pointInObjectFootprint(o, c.x, c.z)) continue; const t = M.objectTopHeightAt(o, c.x, c.z, map.alturaPiso, map); if (Math.abs(t - pes) < 0.03) return (o.nome || o.tipo || 'objeto') + (semCol(o) ? ' (OCULTO — não deveria segurar)' : ''); }
      const walls = V._analyzedWalls || map.walls || [];
      for (const w of walls) { const top = (w.piso || 0) * (map.alturaPiso || 2.8) + (+w.elevacaoBase || 0) + (w.height ?? 2.6); if (Math.abs(top - pes) > 0.03) continue; const dx = w.x2 - w.x1, dz = w.y2 - w.y1, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c.x - w.x1) * dx + (c.z - w.y1) * dz) / l2)); if (Math.hypot(c.x - (w.x1 + t * dx), c.z - (w.y1 + t * dz)) <= Math.max(0.06, (w.espessura || 0.12) / 2) + 0.05) return 'topo de parede' + (w.nome ? ' ' + w.nome : ''); }
      if (window.ColisaoGlobal && ColisaoGlobal.chao) { const y = ColisaoGlobal.chao(V, c.x, c.z, pes + 0.05); if (y != null && Math.abs(y - pes) < 0.05) {
        let nome = ''; try { (ColisaoGlobal._perto(V, c.x, c.z, 0.5) || []).some((o) => { const L = ColisaoGlobal._bvhs(V._engine, o, (p, I) => ColisaoGlobal._pedacoPerto(p, I, c.x, pes, c.z, 3)); if (!L || !L.some((it) => { const q = it.bvh.chaoEm(c.x, c.z, pes + 0.05, pes - 1); return q != null && Math.abs(q - pes) < 0.05; })) return false; nome = o.nome || o.tipo || 'objeto'; return true; }); } catch (e) { /* ignora */ }
        return nome || 'malha de um objeto (colisão pela malha)'; } }
      /* [375ª A] nada sob os pés: diz isso (antes dizia "outra superfície") — exceto se a física ainda acha um chão ali */
      const h = V._surfaceHeightAt ? V._surfaceHeightAt(c.x, c.z, pes) : 0;
      return Math.abs(h - pes) < 0.05 ? 'outra superfície (prédio, via, escada…)' : 'nada (no ar, a ' + (pes - h).toFixed(1).replace('.', ',') + ' m do chão)';
    } catch (e) { return ''; }
  }

  function tique() {
    try { instalarEmpilhar(); } catch (e) { /* ignora */ }
    try { instalarColisaoGlobal(); } catch (e) { /* ignora */ }
    try { opcaoEmpilhar(); } catch (e) { /* ignora */ }
    try { opcaoFaces(); } catch (e) { /* ignora */ }
    if (!em3D()) return;
    try { instalarColisao(); instalarLateralOcultos(); } catch (e) { /* ignora */ }
    try { instalarPisoOcultos(); } catch (e) { /* ignora */ }
    try { barraCelular(); } catch (e) { /* ignora */ }
    try { passarFaces(false); } catch (e) { /* ignora */ }
  }
  setInterval(tique, 700);
  document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('.cel348-ferr')) setTimeout(() => { try { barraCelular(); } catch (er) { /* ignora */ } }, 30); }, true);

  window.Ver3D3689 = { est, passarFaces, emp, apoio, barraCelular };
})();
