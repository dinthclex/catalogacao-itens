/* js/assado-fantasmas-364d.js — [364ª, lote D] VIGIA DE "FANTASMAS" DO ASSAR/DESASSAR (window.AssadoFantasmas364).
 *
 * Pedido (verbatim): "No exemplo 'Exemplo 361 — robôs limpador e copeiro, varal, cesto, escada para o 1º andar', ao abrir as duas folhas, uma
 * delas ficava no estado anterior também, ou seja, duplicava e não apagava a posição do estado anterior, antes de iniciar a animação. Tive que
 * sair do 'Ver em 3D' e entrar novamente para que desaparecesse. Certifique-se que o desassar e o assar estão acontecendo de modo que essas
 * duplicatas não fiquem acontecendo nos objetos, por exemplo, janelas e portas, assim como os outros objetos."
 *
 * Como era: cada sistema que mexe numa peça assada (portas e janelas: Assador.vigiarPortas, 10×/s, pela MUDANÇA de pose; gavetas e portas de
 * móveis: interacao.js no 1º passo; peça refeita: assado-vivo-359) tira a peça da malha fundida — cada um do seu jeito. Se um deles não vê a
 * peça a tempo (a pose foi lida pela 1ª vez já no meio do movimento, a peça foi refeita no meio da animação, a célula foi fundida de novo com
 * a peça dentro enquanto o cenário ainda montava), a cópia parada continua na malha fundida até a célula ser refeita — ou até reabrir o 3D.
 * Agora há uma rede de segurança única para TODAS as peças que se mexem (folhas de janela e de porta, segunda folha, pino, gavetas, portas e
 * tampas de móveis): 4×/s e logo depois do E/clique, confere se alguma peça que está fora da fusão (ou mexendo) ainda tem triângulos vivos
 * numa malha fundida/compilada ou uma cópia numa instância — se tiver, apaga a cópia na hora (Assador.soltarNo354/colapsar354), devolve a
 * peça ao desenho e marca a célula para ser refeita. Cada correção entra no ⏺ arquivo de passos ("diagnostico-fantasma-corrigido").
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const est = { varreduras: 0, corrigidos: 0, ultimos: [] };
  function fundidas(eng) {
    const L = []; const G = eng.scene; if (!G) return L;
    const raizes = []; if (eng._as && eng._as.raiz) raizes.push(eng._as.raiz); G.children.forEach((c) => { if (c.userData && (c.userData.comp354 || c.name === 'compilado354')) raizes.push(c); }); if (eng._group) eng._group.children.forEach((c) => { if (c.userData && (c.userData.comp354 || c.name === 'compilado354')) raizes.push(c); });
    if (eng._as && eng._as.celulas) eng._as.celulas.forEach((C) => (C.malhas || []).forEach((m) => L.push(m)));
    raizes.forEach((r) => r.traverse((m) => { if (m.isMesh && L.indexOf(m) < 0) L.push(m); }));
    return L.filter((m) => (m.geometry && m.geometry.userData && m.geometry.userData.faixas354) || (m.isInstancedMesh && m.userData && m.userData.inst354));
  }
  const M4 = {};
  function vivas(eng, malhas, no) {
    let n = 0; const T = eng.THREE, Z = M4.m || (M4.m = new T.Matrix4());
    for (const m of malhas) {
      const fx = m.geometry.userData && m.geometry.userData.faixas354;
      if (fx && m.geometry.index) { const lst = fx.get(no); if (lst) { const a = m.geometry.index.array; for (let i = 0; i < lst.length; i += 2) { const s0 = lst[i], c = lst[i + 1]; for (let j = s0 + 1; j < s0 + c; j++) if (a[j] !== a[s0]) { n++; break; } } } }
      const im = m.isInstancedMesh && m.userData.inst354; if (im) { const i = im.get(no); if (i != null) { m.getMatrixAt(i, Z); if (Math.abs(Z.determinant()) > 1e-12) n++; } }
    }
    return n;
  }
  function moveis(eng) {
    const L = [];
    /* entra quem JÁ saiu da fusão (semAssar: não pode ter cópia viva) ou quem está FORA da pose em que foi visto/fundido (mexendo) */
    const poseJ = (G) => G.rotation.x.toFixed(4) + ',' + G.rotation.y.toFixed(4) + ',' + G.position.x.toFixed(3) + ',' + G.position.y.toFixed(3) + ',' + G.position.z.toFixed(3) + ',' + G.rotation.z.toFixed(4);
    const poseP = (M) => M.rotation.y.toFixed(4) + ',' + M.position.x.toFixed(3) + ',' + M.position.z.toFixed(3);
    const JF = eng._jf333; if (JF && JF.size) JF.forEach((r, id) => (r.folhas || []).forEach((fo) => (fo && fo.partes377 ? [fo.grupo].concat(fo.partes377) : [fo && fo.grupo]).forEach((G) => { if (G && (G.userData.semAssar || (G.userData._asPose != null && G.userData._asPose !== poseJ(G)))) L.push([G, (eng.mapData.janelas || []).find((p) => p.id === id) || null, 'janela']); })));
    const DR = eng._doorRuntime; if (DR && DR.size) DR.forEach((rt, id) => { const ref = (eng.mapData.portas || []).find((p) => p.id === id) || null; [rt && rt.leafMesh, rt && rt.folha2_265 && rt.folha2_265.mesh, rt && rt.pino325 && rt.pino325.mesh].forEach((M) => { if (M && (M.userData.semAssar || (M.userData._asPose != null && M.userData._asPose !== poseP(M)))) L.push([M, ref, 'porta']); }); });
    const OD = window.ObjDet;
    const OM = eng._odMoveis; if (OM && OM.size) OM.forEach((g) => { const mv = g.userData.odMovel; if (!mv) return; let alvo = null; try { alvo = OD && OD.poseAberta ? (OD.poseAberta(mv.obj, mv) ? 1 : 0) : null; } catch (e) { alvo = null; } if (g.userData.semAssar || g.userData._solta354 || (alvo != null && Math.abs((mv.k || 0) - alvo) > 0.001)) L.push([g, mv.obj || null, 'movel']); });
    return L;
  }
  function varrer(eng, motivo) {
    const A = window.Assador; if (!eng || !eng.scene || !eng.THREE || !A) return 0;
    const ms = fundidas(eng); if (!ms.length) return 0; est.varreduras++;
    let corr = 0;
    for (const [no, ref, tipo] of moveis(eng)) {
      let v = 0; no.traverse((c) => { v += vivas(eng, ms, c); });
      if (!v) continue;
      let ok = false; try { ok = A.soltarNo354 ? A.soltarNo354(eng, no, ref && ref.x != null ? ref : null) : false; } catch (e) { ok = false; }
      if (!ok && A.colapsar354) { try { A.colapsar354(eng, no); } catch (e) { /* ignora */ } }
      no.traverse((c) => { c.userData.semAssar = true; if (c.userData.assadorUiFolha) { delete c.userData.assadorUiFolha; c.visible = c.userData.assadorUiVis !== false; delete c.userData.assadorUiVis; c.matrixWorldAutoUpdate = true; c.matrixWorldNeedsUpdate = true; } });
      if (A.marcarSujo) { try { A.marcarSujo(ref); } catch (e) { /* ignora */ } }
      corr++; est.corrigidos++; const id = (ref && ref.id) || ''; est.ultimos.push(tipo + ':' + id); if (est.ultimos.length > 20) est.ultimos.shift();
      try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('fantasma-corrigido', { tipo, peca: String(id).slice(0, 40), triangulosVivos: v, motivo }); } catch (e) { /* ignora */ }
    }
    return corr;
  }
  let tU = 0;
  function tick() {
    const V = window.View3D, E = V && V._engine; if (!E || !V._container || !V._container.isConnected) return;
    const ag = performance.now(); if (ag - tU < 240) return; tU = ag;
    try { varrer(E, 'vigia'); } catch (e) { /* ignora */ }
  }
  setInterval(tick, 250);
  /* logo depois da interação (E, clique, números): a peça começa a se mexer no próximo quadro */
  const logo = () => { [60, 160, 400].forEach((d) => setTimeout(() => { try { const E = window.View3D && View3D._engine; if (E) varrer(E, 'interacao'); } catch (e) { /* ignora */ } }, d)); };
  document.addEventListener('keydown', (e) => { if (!e.repeat && /^(e|E|[1-9])$/.test(e.key) && document.body.classList.contains('view3d-aberto')) logo(); }, true);
  document.addEventListener('pointerup', (e) => { if (e.target && e.target.id === 'v3d-canvas') logo(); }, true);
  window.AssadoFantasmas364 = { est, varrer, moveis, fundidas };
})();
