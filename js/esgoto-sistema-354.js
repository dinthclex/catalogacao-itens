/* js/esgoto-sistema-354.js — [354ª] lote G: SISTEMA DE ESGOTO — submodo de montagem de ponta a ponta (window.EsgotoSistema354).
 *
 * Pedido (verbatim): "Sobre o esgoto e banheiro, no 'Ver em 3D', há um botão que já dá acesso para isso, o botão é o 'Esgoto' [...]. Deve haver
 * um modo, uma sistemática 'Sistema de esgoto' (ou simplemente 'Esgoto') para poder montar toda a estrutura de ponta a ponta desse tipo de
 * sistema. Deve haver interação, botões com os objetos que são usados para isso (vindos do catálogo de objetos do app). Do sistema interno como
 * a pia, vaso sanitário, ralo, tubos, conexões e caixas de inspeção até o sistema externo como ramais prediais, rede coletora, coletores-tronco e
 * interceptores, estação elevatória, Estação de Tratamento de Esgoto e Corpo Receptor. [...] Ghosts de tubos entre as partes, indicativos
 * visuais para a ligação entre as partes do sistema, modo automático, 'Montar o sistema'. Deve ser um modo a parte (um submodo) além do modo
 * do 'Ver em 3D', o 'Modo Edição'."
 *
 * O QUE JÁ EXISTIA (e é usado aqui, sem duplicar): peças sanitárias e a saída de esgoto de cada uma (BathroomSanitarySystem), tubos enterrados
 * com declividade, conexões e caixas automáticas, o grafo peça → rede → destino e o desenho no 3D (UndergroundSewageSystem, painel 🚽 Esgoto),
 * a rede urbana gerada pelas ruas até a ETE (ODEsgotoUrbano: PVs, coletores, emissário, vazões e diâmetros).
 * O QUE ESTE SUBMODO FAZ:
 *  • Janela "🧩 Sistema de esgoto" (botão no painel 🚽 Esgoto e EsgotoSistema354.abrir()) com as ETAPAS do caminho do esgoto, cada uma com o
 *    que há no mapa (✔/✖ e o motivo) e os botões das peças do catálogo:
 *      1. Peças (aparelhos): vaso, lavatório, bancada, mictório, ralo — ligadas por ramal?
 *      2. Ramais, tubos e conexões: trechos, conferência de declividade, conflitos;
 *      3. Caixas: de inspeção, de gordura (e fossa/filtro/biodigestor onde não há rede);
 *      4. Ramal predial → rede pública (PV);
 *      5. Rede coletora → coletor-tronco → interceptor → estação elevatória → ETE → corpo receptor (a rede urbana: ETE no mapa, ruas,
 *         emissário; o trecho mais longo e o mais carregado mostram o papel de coletor-tronco/interceptor).
 *  • ⚙️ "Montar o sistema" (automático): cada peça sem ramal ganha um tubo (PVC DN da peça, com a declividade da NBR 8160) até a caixa de
 *    inspeção mais próxima — criada a 1,5 m da peça se não houver nenhuma a menos de 15 m —; cada caixa sem saída é ligada à rede pública
 *    (PV) mais próxima — criado a 4 m se não houver. Tudo passa pelo criarTubo do 🚽 Esgoto (declividade, curvas, caixas a cada 15 m).
 *  • GHOSTS e indicadores (3D e 2D) com o submodo ligado: um marcador em cada peça/caixa (verde = chega ao destino; vermelho = solta) e uma
 *    linha tracejada (o "tubo fantasma") de cada peça ou caixa solta até onde o "Montar o sistema" a ligaria.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const USS = () => window.UndergroundSewageSystem, BSS = () => window.BathroomSanitarySystem, URB = () => window.ODEsgotoUrbano;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = { ativo: false, grupo: null, t: 0, sug: [] };
  const mapa = () => (window.View3D && View3D._engine && View3D._engine._ready && View3D._map) || (window.MapView && MapView._map) || null;
  const CAIXAS = ['caixa_inspecao', 'caixa_gordura'], TRAT = ['fossa_septica', 'filtro_anaerobio', 'biodigestor'];

  /* ───────── análise ───────── */
  function analisar(map) {
    const U = USS(), B = BSS(); if (!U || !B || !map) return null;
    let G = { pecas: [] }; try { G = U.grafo(map); } catch (e) { /* ignora */ }
    const objs = map.objects || [], tubos = objs.filter((o) => o.tipo === 'esgoto_tubo'), eqs = objs.filter((o) => U.EQ[o.tipo]);
    const por = (t) => eqs.filter((q) => q.tipo === t);
    const ruins = tubos.filter((o) => { try { return U.conferirTubo(o).length; } catch (e) { return 0; } }).length;
    const ete = objs.filter((o) => o.tipo === 'ete'), rt = URB() && URB().rt;
    return { G, tubos, eqs, caixas: eqs.filter((q) => CAIXAS.indexOf(q.tipo) >= 0), trat: eqs.filter((q) => TRAT.indexOf(q.tipo) >= 0), pv: por('rede_publica'), ruins, ete, rt };
  }
  /* sugestão de ligação de cada peça/caixa solta (o "tubo fantasma") */
  function sugestoes(map, A) {
    const out = [], perto = (p, L) => { let b = null; L.forEach((q) => { if ((q.piso || 0) !== (p.piso || 0)) return; const d = Math.hypot(q.x - p.x, q.y - (p.z != null ? p.z : p.y)); if (!b || d < b.d) b = { q, d }; }); return b; };
    A.G.pecas.forEach((p) => { if (p.ok) return; const c = perto(p, A.caixas); out.push({ de: { x: p.x, z: p.z, y: p.y, piso: p.piso }, para: c && c.d < 15 ? { x: c.q.x, z: c.q.y } : { x: p.x, z: p.z + 1.5, nova: 'caixa_inspecao' }, rot: 'ramal', peca: p.id }); });
    const temSaida = (q) => A.tubos.some((t) => { try { const P = USS().pontosMundo(t); return P.length && Math.hypot(P[0].x - q.x, P[0].z - q.y) <= (USS().EQ[q.tipo].raio || 0.4) + 0.3; } catch (e) { return false; } });
    A.caixas.forEach((q) => { if (temSaida(q)) return; const v = perto({ x: q.x, z: q.y, piso: q.piso }, A.pv); out.push({ de: { x: q.x, z: q.y, piso: q.piso || 0 }, para: v ? { x: v.q.x, z: v.q.y } : { x: q.x, z: q.y + 4, nova: 'rede_publica' }, rot: 'ramal predial', caixa: q.id }); });
    return out;
  }

  /* ───────── montagem automática ───────── */
  function montar() {
    const map = mapa(), U = USS(); if (!map || !U) { Utils.toast('Abra o Ver em 3D (ou o mapa) para montar o sistema.', { type: 'warn' }); return; }
    const A = analisar(map); if (!A) return; let nT = 0, nC = 0, nP = 0, erros = 0;
    const nova = (tipo, x, z, piso) => { const o = Mapping.addObject(map, x, z, tipo, { piso: piso || 0, elevacao: 0, angulo: 0 }); o.esgoto = Object.assign({}, o.esgoto || {}, { fundo: -0.6 }); return o; };
    /* 1) peças → caixa de inspeção */
    A.G.pecas.filter((p) => !p.ok).forEach((p) => {
      let c = null, dm = 15; A.caixas.forEach((q) => { if ((q.piso || 0) !== (p.piso || 0)) return; const d = Math.hypot(q.x - p.x, q.y - p.z); if (d < dm) { dm = d; c = q; } });
      if (!c) { c = nova('caixa_inspecao', p.x, p.z + 1.5, p.piso); A.caixas.push(c); nC++; }
      const r = U.criarTubo(map, [{ x: p.x, z: p.z }, { x: c.x, z: c.y }], { dn: Math.max(p.dn || 100, 40), material: 'pvc', piso: p.piso || 0, nome: 'Ramal de esgoto (montagem automática)', silencioso: true });
      if (r && r.ok) { r.obj.esgoto.de = { peca: p.id, tipo: p.tipo }; nT++; } else erros++;
    });
    /* 2) caixas sem saída → rede pública */
    const B2 = analisar(map);
    sugestoes(map, B2).filter((s) => s.caixa).forEach((s) => {
      const q = (map.objects || []).find((o) => o.id === s.caixa); if (!q) return;
      let v = null; if (s.para.nova) { v = nova('rede_publica', s.para.x, s.para.z, q.piso); nP++; } else v = (map.objects || []).find((o) => o.tipo === 'rede_publica' && Math.hypot(o.x - s.para.x, o.y - s.para.z) < 0.01);
      const r = U.criarTubo(map, [{ x: q.x, z: q.y }, { x: v.x, z: v.y }], { dn: 100, material: 'pvc', piso: q.piso || 0, nome: 'Ramal predial (montagem automática)', silencioso: true });
      if (r && r.ok) nT++; else erros++;
    });
    try { U.verificarLigacoes && U.verificarLigacoes(map, { semSalvar: true }); } catch (e) { /* ignora */ }
    try { if (window.MapView && MapView._map === map && MapView._saveMap) MapView._saveMap('⚙️ Montar o sistema de esgoto'); else if (window.DB) DB.saveMap(map); } catch (e) { /* ignora */ }
    try { const E = window.View3D && View3D._engine; if (E && E._ready && E.mapData === map && View3D._rebuildScene) View3D._rebuildScene(); } catch (e) { /* ignora */ }
    Utils.toast('⚙️ Sistema montado: ' + nT + ' tubo(s), ' + nC + ' caixa(s) de inspeção, ' + nP + ' ligação(ões) à rede pública' + (erros ? ' — ' + erros + ' trecho(s) não couberam (declividade/andares)' : '') + '.', { type: erros ? 'warn' : 'ok', duration: 4200 });
    abrir();
  }

  /* ───────── janela ───────── */
  function abrir() {
    if (!window.InfraUI) return; const map = mapa(); const P = InfraUI.painel('esg354', '🧩 Sistema de esgoto — montagem', { largura: 420 });
    st.ativo = true; const A = analisar(map);
    if (!A) { P.corpo.innerHTML = '<div style="font-size:12px">Sem o sistema 🚽 Esgoto carregado.</div>'; return; }
    const ok = (b) => (b ? '✔' : '✖'), nome = (id) => { const o = (map.objects || []).find((x) => x.id === id); return o ? (o.nome || o.tipo) : id; };
    const pecasOk = A.G.pecas.filter((p) => p.ok).length, U = USS();
    const btnEq = (k, t) => '<button type="button" class="btn sm secondary" data-esg-eq="' + k + '" title="' + esc((U.EQ[k] || {}).rotulo || t) + '">📍 ' + t + '</button>';
    const btnPeca = (k, t) => '<button type="button" class="btn sm secondary" data-esg-peca="' + k + '">➕ ' + t + '</button>';
    const etapa = (n, tit, status, corpo, aberta) => '<details' + (aberta ? ' open' : '') + ' style="border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px;margin:4px 0"><summary style="cursor:pointer;font-weight:600">' + n + '. ' + tit + ' <span style="float:right;font-weight:400;opacity:.85">' + status + '</span></summary><div style="font-size:12px;line-height:1.5;margin-top:4px">' + corpo + '</div></details>';
    const urbano = A.ete.length ? ('ETE no mapa: ' + A.ete.length + (A.rt && A.rt.nos ? ' · PVs da rede: ' + A.rt.nos.length : '') + (A.rt && A.rt.arestas ? ' · trechos de rede coletora: ' + A.rt.arestas.length : '')) : 'Sem ETE no mapa: a rede urbana (coletora → coletor-tronco → interceptor → ETE) é gerada pelas ruas assim que houver uma ETE.';
    P.corpo.innerHTML =
      '<div style="font-size:11.5px;opacity:.85;margin-bottom:4px">Submodo de montagem: marcadores <span style="color:#22c55e">●</span> ligado ao destino / <span style="color:#ef4444">●</span> solto e linhas tracejadas (tubos fantasmas) até onde a montagem automática ligaria. No 3D e no 2D.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn sm" id="esg-montar">⚙️ Montar o sistema</button><button type="button" class="btn sm secondary" id="esg-desenhar">✏️ Desenhar trecho</button><button type="button" class="btn sm secondary" id="esg-subsolo">👁️ Ver o subsolo</button><button type="button" class="btn sm secondary" id="esg-sair">⏹ Sair do submodo</button></div>'
      + etapa(1, 'Peças (aparelhos sanitários)', pecasOk + '/' + A.G.pecas.length + ' ligadas', (A.G.pecas.length ? A.G.pecas.map((p) => ok(p.ok) + ' ' + esc(nome(p.id)) + (p.ok ? '' : ' — <span style="color:#ef4444">' + esc(p.motivo || 'solta') + '</span>')).join('<br>') : 'Nenhuma peça sanitária no mapa.') + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + btnPeca('vaso_caixa_acoplada', 'Vaso') + btnPeca('lavatorio_suspenso', 'Lavatório') + btnPeca('bancada_cubas', 'Bancada (pia)') + btnPeca('mictorio_louca', 'Mictório') + btnPeca('ralo_sifonado', 'Ralo') + '</div>', !A.G.pecas.length || pecasOk < A.G.pecas.length)
      + etapa(2, 'Ramais, tubos e conexões', A.tubos.length + ' trecho(s)' + (A.ruins ? ' · ⛔ ' + A.ruins : ''), 'Tubos de PVC (NBR 5688) e manilhas (NBR 8890), declividade automática (2 % abaixo de DN 100; 1 % a partir de DN 100), curvas, junções e tês nas ligações.' + (A.ruins ? '<br><span style="color:#ef4444">⛔ ' + A.ruins + ' trecho(s) com declividade inválida.</span>' : ''))
      + etapa(3, 'Caixas (inspeção, gordura) e tratamento local', A.caixas.length + ' caixa(s)' + (A.trat.length ? ' · ' + A.trat.length + ' trat.' : ''), 'Caixa de inspeção nas mudanças de direção e a cada 15 m; caixa de gordura na saída das pias de cozinha; onde não há rede pública: fossa séptica (NBR 7229) → filtro anaeróbio (NBR 13969) ou biodigestor.<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + btnEq('caixa_inspecao', 'Caixa de inspeção') + btnEq('caixa_gordura', 'Caixa de gordura') + btnEq('fossa_septica', 'Fossa séptica') + btnEq('filtro_anaerobio', 'Filtro anaeróbio') + btnEq('biodigestor', 'Biodigestor') + '</div>')
      + etapa(4, 'Ramal predial → rede pública', A.pv.length ? ok(true) + ' ' + A.pv.length + ' PV(s)' : ok(false) + ' sem PV', 'O ramal predial sai da última caixa de inspeção do lote e chega ao poço de visita (PV) da rede pública na rua.<div style="margin-top:4px">' + btnEq('rede_publica', 'Rede pública (PV)') + '</div>')
      + etapa(5, 'Rede coletora → coletor-tronco → interceptor → estação elevatória → ETE → corpo receptor', A.ete.length ? ok(true) + ' ETE' : ok(false) + ' sem ETE', esc(urbano) + '<br>Rede coletora: as manilhas no eixo das ruas, recebendo os ramais prediais; coletor-tronco: o trecho principal que junta as coletoras (o de maior vazão); interceptor: o que corre no fundo do vale até a ETE; estação elevatória: onde a gravidade não leva (bombeia para uma cota mais alta); ETE: tratamento (UASB, filtro biológico, decantadores); corpo receptor: o rio/córrego que recebe o efluente tratado pelo emissário.<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn sm secondary" data-esg-tipo="ete">➕ ETE (Catálogo › Cidade)</button></div>');
    const q = (s) => P.corpo.querySelector(s);
    q('#esg-montar').onclick = montar;
    q('#esg-desenhar').onclick = () => { try { P.fechar(); USS().Desenho.iniciar({ colocar: null }); } catch (e) { /* ignora */ } };
    q('#esg-subsolo').onclick = () => { try { USS().Subsolo.alternar(); } catch (e) { /* ignora */ } };
    q('#esg-sair').onclick = () => { st.ativo = false; limpar(); P.fechar(); };
    P.corpo.querySelectorAll('[data-esg-eq]').forEach((b) => { b.onclick = () => { try { P.fechar(); USS().Desenho.iniciar({ colocar: b.dataset.esgEq }); } catch (e) { /* ignora */ } }; });
    P.corpo.querySelectorAll('[data-esg-peca],[data-esg-tipo]').forEach((b) => { b.onclick = () => colocarNaFrente(b.dataset.esgPeca || b.dataset.esgTipo); });
    const fecha = P.el.querySelector('.pcb-fechar, [data-fechar], .map-panel-close'); if (fecha) fecha.addEventListener('click', () => { st.ativo = false; limpar(); });
  }
  /** põe a peça do catálogo 2 m à frente da câmera (3D) ou no centro da vista (2D) */
  function colocarNaFrente(tipo) {
    const map = mapa(); if (!map) return; let x = 0, z = 0, piso = 0;
    const V = window.View3D; if (V && V._engine && V._engine._ready && V._camera) { const c = V._camera, yaw = +c.yaw || 0; x = c.x - Math.sin(yaw) * 2; z = c.z - Math.cos(yaw) * 2; piso = Math.max(0, Math.floor(((c.y || 1.6) - 0.3) / (map.alturaPiso || 2.8))); }
    else if (window.MapView && MapView._renderer) { x = MapView._renderer.view.cx; z = MapView._renderer.view.cy; }
    const o = Mapping.addObject(map, x, z, tipo, { piso }); if (!o) return;
    try { if (V && V._engine && V._engine.mapData === map && V._engine.addObjectIncremental) V._engine.addObjectIncremental(o); } catch (e) { /* ignora */ }
    try { if (window.MapView && MapView._map === map) { MapView._saveMap && MapView._saveMap('➕ ' + tipo); MapView._redrawDirty = true; } else if (window.DB) DB.saveMap(map); } catch (e) { /* ignora */ }
    Utils.toast('➕ ' + ((BSS() && BSS().CAT[tipo] && BSS().CAT[tipo].rotulo) || tipo) + ' colocado à frente.', { type: 'ok' }); abrir();
  }

  /* ───────── ghosts e marcadores ───────── */
  function limpar() { const E = window.View3D && View3D._engine; if (st.grupo && st.grupo.parent) st.grupo.parent.remove(st.grupo); if (st.grupo) st.grupo.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); st.grupo = null; if (window.MapView) MapView._redrawDirty = true; void E; }
  function atualizar3D() {
    const V = window.View3D, E = V && V._engine; if (!st.ativo || !E || !E._ready || !E._group) { if (st.grupo) limpar(); return; }
    const agora = performance.now(); if (agora - st.t < 1000) return; st.t = agora;
    const map = E.mapData, A = analisar(map); if (!A) return; st.sug = sugestoes(map, A);
    limpar(); const T = E.THREE, g = new T.Group(); g.userData.esg354 = true; const H = map.alturaPiso || 2.8;
    const marca = (x, y, z, ok) => { const m = new T.Mesh(new T.OctahedronGeometry(0.09, 0), new T.MeshBasicMaterial({ color: ok ? 0x22c55e : 0xef4444, depthTest: false, transparent: true, opacity: 0.9 })); m.position.set(x, y + 0.5, z); m.renderOrder = 998; g.add(m); };
    A.G.pecas.forEach((p) => marca(p.x, (p.piso || 0) * H + Math.max(0, +p.y || 0), p.z, !!p.ok));
    A.caixas.concat(A.pv, A.trat).forEach((q) => marca(q.x, (q.piso || 0) * H, q.y, !st.sug.some((s) => s.caixa === q.id)));
    st.sug.forEach((s) => {
      const y0 = (s.de.piso || 0) * H - 0.3, pts = [new T.Vector3(s.de.x, y0, s.de.z), new T.Vector3(s.para.x, y0 - 0.15, s.para.z)];
      const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xf59e0b, dashSize: 0.15, gapSize: 0.1, depthTest: false, transparent: true })); ln.computeLineDistances(); ln.renderOrder = 997; g.add(ln);
      if (s.para.nova) { const gm = new T.Mesh(new T.BoxGeometry(0.6, 0.05, 0.6), new T.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35, depthTest: false })); gm.position.set(s.para.x, (s.de.piso || 0) * H + 0.02, s.para.z); g.add(gm); }
    });
    E._group.add(g); st.grupo = g;
  }
  function instalar2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._renderFrame !== 'function') return false; if (R.prototype._esg354) return true; R.prototype._esg354 = true;
    const r0 = R.prototype._renderFrame;
    R.prototype._renderFrame = function () {
      const out = r0.apply(this, arguments);
      try {
        if (!st.ativo || !this.mapData) return out; const A = analisar(this.mapData); if (!A) return out; const S = sugestoes(this.mapData, A), ctx = this.ctx;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        const ponto = (x, z, ok) => { const s = this.worldToScreen(x, z); ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fillStyle = ok ? '#22c55e' : '#ef4444'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0b0e12'; ctx.stroke(); };
        ctx.setLineDash([6, 4]); ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
        S.forEach((s) => { const a = this.worldToScreen(s.de.x, s.de.z), b = this.worldToScreen(s.para.x, s.para.z); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); if (s.para.nova) { ctx.strokeRect(b.x - 8, b.y - 8, 16, 16); } });
        ctx.setLineDash([]);
        A.G.pecas.forEach((p) => ponto(p.x, p.z, !!p.ok)); A.caixas.concat(A.pv).forEach((q) => ponto(q.x, q.y, !S.some((s) => s.caixa === q.id)));
        ctx.restore();
      } catch (e) { /* ignora */ }
      return out;
    };
    return true;
  }
  /* botão no painel 🚽 Esgoto */
  function botaoNoPainel() {
    const d = document.querySelector('#uss-desenhar'); if (!d || d.parentNode.querySelector('#uss-sistema354')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.id = 'uss-sistema354'; b.textContent = '🧩 Sistema de esgoto (montagem)'; b.title = 'Submodo de montagem de ponta a ponta: etapas, peças do catálogo, ghosts e "Montar o sistema"';
    d.parentNode.insertBefore(b, d); b.addEventListener('click', abrir);
  }
  let ok2 = false;
  setInterval(() => { try { ok2 = ok2 || instalar2D(); botaoNoPainel(); } catch (e) { /* ignora */ } }, 600);
  setInterval(() => { try { atualizar3D(); if (st.ativo && window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }, 500);
  window.EsgotoSistema354 = { abrir, montar, analisar, sugestoes, estado: st, sair: () => { st.ativo = false; limpar(); } };
})();
