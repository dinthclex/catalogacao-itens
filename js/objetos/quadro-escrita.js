/* =====================================================================================================================
 * js/objetos/quadro-escrita.js — [281ª rodada, 23/10/2026] ESCREVER NO QUADRO BRANCO COM O PINCEL
 *
 * Pedido: "Quadro branco: deve ser possível escrever com a caneta."
 *  • Tipos novos do catálogo: 'pincel-quadro' (pincel atômico para quadro branco: azul, preto, vermelho, verde) e 'apagador-quadro'.
 *    Os dois vão para a mão (MaoItens). E num quadro branco com a mão vazia pega um pincel da calha.
 *  • Com o PINCEL na mão, mirando a superfície de um quadro branco a até 3 m: SEGURE o botão esquerdo e mova a mira — o traço sai na cor
 *    do pincel (R troca a cor). Com o APAGADOR, o mesmo gesto apaga (faixa larga). Funciona nos quadros 'quadro' (120 × 90, 200 × 120,
 *    flip chart com cavalete) e no quadro de moldura de madeira (real_madeira_120).
 *  • Os traços ficam gravados no objeto (obj.escrita281 = { tr: [{ c: cor, w: espessura (m), e: 1 = apagador, p: [x, y, x, y…] (m, no
 *    plano do quadro)}] }) e são redesenhados numa camada (textura com transparência) colada na superfície — reaparecem ao reabrir o 3D.
 *    Painel do quadro: "🧽 Apagar tudo".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const CORES = { azul: '#1e3a8a', preto: '#111111', vermelho: '#b91c1c', verde: '#15803d' }, ORDEM = Object.keys(CORES);
  const PX = 420;   /* pixels por metro da camada de escrita */

  /* ─────────────── pincel e apagador (itens de mão) ─────────────── */
  OD.registrar('pincel-quadro', { rotulo: 'Pincel para quadro branco (escreve no quadro)', padrao: 'azul', icone: '🖊️', mao: true, nomeMao: 'o pincel',
    modelos: Object.fromEntries(ORDEM.map((k) => [k, { rotulo: 'Pincel atômico para quadro branco — ' + k, info: 'Na mão: segure o botão esquerdo mirando um quadro branco para escrever; R troca a cor.', w: 0.13, d: 0.02, h: 0.02, build: (P, c) => {
      const { K } = c, cor = K.plastico(parseInt(CORES[k].slice(1), 16), 0.35);
      P.cil(0.0085, 0.0085, 0.1, 0, 0.0095, 0, K.plastico(0xf1f5f9, 0.4), { rz: Math.PI / 2, seg: 14 }); P.cil(0.0095, 0.0095, 0.035, 0.065, 0.0095, 0, cor, { rz: Math.PI / 2, seg: 14 }); P.cil(0.009, 0.009, 0.012, -0.055, 0.0095, 0, cor, { rz: Math.PI / 2, seg: 14 });
      P.caixa(0.06, 0.012, 0.0005, 0, 0.0095, 0.0086, K.textura('pincel281' + k, (g, w, h) => { g.fillStyle = '#f1f5f9'; g.fillRect(0, 0, w, h); g.fillStyle = CORES[k]; g.font = 'bold ' + Math.round(h * 0.7) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('QUADRIX', w / 2, h / 2); }, 128, 24));
    } }])) });
  OD.registrar('apagador-quadro', { rotulo: 'Apagador de quadro branco', padrao: 'feltro', icone: '🧽', mao: true, nomeMao: 'o apagador',
    modelos: { feltro: { rotulo: 'Apagador de quadro branco (base de feltro)', info: 'Na mão: segure o botão esquerdo mirando o quadro para apagar.', w: 0.15, d: 0.055, h: 0.04, build: (P, c) => { const { K } = c; P.caixa(0.15, 0.03, 0.055, 0, 0.025, 0, K.plastico(0x334155, 0.4), { r: 0.008 }); P.caixa(0.148, 0.01, 0.053, 0, 0.005, 0, K.tecido(0x6b7280)); } } } });
  if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('pincel-quadro', 'papelaria'); ObjCategorias.definir('apagador-quadro', 'papelaria'); }

  /* ─────────────── superfície de cada quadro (coordenadas locais do grupo) ─────────────── */
  function superficie(o) {
    if (!o || o.tipo !== 'quadro') return null; const d = OD.REG.quadro, mo = OD.modeloDe ? OD.modeloDe(o) : (o.modelo || d.padrao), md = d.modelos[mo]; if (!md || mo === 'cortica') return null;
    const W = +o.largura || md.w, H = +o.altura || md.h, D = +o.profundidade || md.d;
    if (mo === 'real_madeira_120') { const sx = W / 1.2, sy = H / 1.17, sz = D / 0.048; return { x0: -0.57 * sx, x1: 0.57 * sx, y0: 0.03 * sy, y1: 1.03 * sy, z: -0.016 * sz + 0.0008 }; }
    const m = 0.022, y0 = mo === 'cavalete' ? 0.85 : 0, hq = mo === 'cavalete' ? H - 0.85 : H;
    return { x0: -W / 2 + m, x1: W / 2 - m, y0: y0 + m, y1: y0 + hq - m, z: 0.0068 };
  }
  const grupoDe = (eng, o) => (eng._group.children || []).find((n) => { if (n.userData && n.userData.objRef === o) return true; let a = false; if (n.traverse) n.traverse((x) => { if (!a && x.userData && x.userData.pick && x.userData.pick.ref === o) a = true; }); return a; }) || null;

  /* ─────────────── camada de escrita ─────────────── */
  function camada(eng, o, g, S) {
    let L = g.userData.escrita281; if (L && L.mesh.parent === g) return L;
    const T = eng.THREE, w = S.x1 - S.x0, h = S.y1 - S.y0, cv = document.createElement('canvas'); cv.width = Math.max(64, Math.round(w * PX)); cv.height = Math.max(64, Math.round(h * PX));
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); mat.userData = { proprio281: true };
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); mesh.position.set((S.x0 + S.x1) / 2, (S.y0 + S.y1) / 2, S.z); mesh.renderOrder = 2; mesh.userData = { semPick: true, naoSalvar: true }; mesh.raycast = () => {};
    g.add(mesh); L = { mesh, cv, ctx: cv.getContext('2d'), tex, S }; g.userData.escrita281 = L; redesenhar(L, o); return L;
  }
  const paraPx = (L, x, y) => [(x - L.S.x0) * PX, (L.S.y1 - y) * PX];
  function traco(L, t, i0) {
    const g = L.ctx, p = t.p; if (p.length < 2) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(1, t.w * PX);
    if (t.e) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,1)'; } else { g.strokeStyle = t.c; g.globalAlpha = 0.93; }
    const ini = Math.max(0, (i0 || 0) - 2); g.beginPath(); let [x, y] = paraPx(L, p[ini], p[ini + 1]); g.moveTo(x, y); if (p.length === 2) g.lineTo(x + 0.1, y); for (let i = ini + 2; i < p.length; i += 2) { [x, y] = paraPx(L, p[i], p[i + 1]); g.lineTo(x, y); } g.stroke(); g.restore(); L.tex.needsUpdate = true;
  }
  function redesenhar(L, o) { L.ctx.clearRect(0, 0, L.cv.width, L.cv.height); ((o.escrita281 && o.escrita281.tr) || []).forEach((t) => traco(L, t, 0)); L.tex.needsUpdate = true; }

  /* ─────────────── mira → ponto no quadro ─────────────── */
  function pontoNoQuadro(view) {
    const eng = view && view._engine, m = view && view._map, cam = view && view._camera; if (!eng || !m || !cam || !eng.centerRay) return null; const T = eng.THREE;
    const r = eng.centerRay(cam), O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), Dd = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(); let melhor = null;
    (m.objects || []).forEach((o) => {
      if (o.tipo !== 'quadro' || Math.hypot(o.x - cam.x, o.y - cam.z) > 4) return; const S = superficie(o); if (!S) return; const g = grupoDe(eng, o); if (!g) return;
      g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), o2 = O.clone().applyMatrix4(inv), d2 = O.clone().add(Dd).applyMatrix4(inv).sub(o2);
      if (o2.z <= S.z || d2.z >= -1e-6) return;   /* só pela frente do quadro */ const t = (S.z - o2.z) / d2.z; if (t < 0 || t > 3) return;
      const x = o2.x + d2.x * t, y = o2.y + d2.y * t; if (x < S.x0 || x > S.x1 || y < S.y0 || y > S.y1) return; if (!melhor || t < melhor.t) melhor = { o, g, S, x, y, t };
    });
    return melhor;
  }

  /* ─────────────── escrever com o botão esquerdo (pincel/apagador na mão) ─────────────── */
  const E = { ativo: null, bloqClique: false };
  const mao = () => (window.MaoItens && MaoItens._m) || null;
  const ferramenta = () => { const m = mao(); if (!m) return null; if (m.tipo === 'pincel-quadro') return { c: CORES[(m.dados && m.dados.modelo) || 'azul'] || CORES.azul, w: 0.004 }; if (m.tipo === 'apagador-quadro') return { e: 1, w: 0.05 }; return null; };
  function ligarEntrada() {
    if (window._escrita281) return; window._escrita281 = true;
    window.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0 || E.ativo) return; const f = ferramenta(), view = window.View3D; if (!f || !view || !view._engine) return;
      const alvo = ev.target, noCanvas = alvo && alvo.tagName === 'CANVAS' && alvo.closest && alvo.closest('.view3d-wrap'); if (!noCanvas && !document.pointerLockElement) return;   /* clique no canvas do 3D (ou mira travada) */
      const pq = pontoNoQuadro(view); if (!pq) return;
      ev.preventDefault(); ev.stopImmediatePropagation(); E.bloqClique = true;
      const o = pq.o, L = camada(view._engine, o, pq.g, pq.S), t = Object.assign({ p: [+pq.x.toFixed(4), +pq.y.toFixed(4)] }, f);
      o.escrita281 = o.escrita281 || { tr: [] }; o.escrita281.tr.push(t); E.ativo = { o, L, t, g: pq.g }; traco(L, t, 0);
    }, true);
    const fim = (ev) => { if (!E.ativo) return; if (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); } const { o } = E.ativo; E.ativo = null; try { const m = window.View3D && View3D._map; if (window.DB && m) DB.saveMap(m); } catch (e) { /* ignora */ } void o; };
    window.addEventListener('mouseup', (ev) => { if (ev.button === 0) fim(ev); }, true);
    window.addEventListener('click', (ev) => { if (E.bloqClique && ev.button === 0) { E.bloqClique = false; ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  }
  ligarEntrada();
  /* a cada quadro: com o botão segurado, a mira (centro da tela) acrescenta pontos; quadros com escrita ganham a camada */
  (function gancho() { const EV = window.EnvironmentTimeSystem; if (!EV || !EV.porQuadro) { setTimeout(gancho, 400); return; } if (EV._esc281) return; EV._esc281 = true; let tCam = 0;
    EV.porQuadro.push((dt, view, eng) => { try {
      eng = eng || (view && view._engine); if (!eng || !eng._group || !view || !view._map) return;
      if (E.ativo) { const pq = pontoNoQuadro(view); if (pq && pq.o === E.ativo.o) { const p = E.ativo.t.p, lx = p[p.length - 2], ly = p[p.length - 1]; if (Math.hypot(pq.x - lx, pq.y - ly) > 0.0015 && p.length < 4000) { p.push(+pq.x.toFixed(4), +pq.y.toFixed(4)); traco(E.ativo.L, E.ativo.t, p.length - 2); } } }
      const agora = performance.now(); if (agora - tCam < 1500) return; tCam = agora;
      (view._map.objects || []).forEach((o) => { if (o.tipo !== 'quadro' || !(o.escrita281 && o.escrita281.tr && o.escrita281.tr.length)) return; const g = grupoDe(eng, o), S = superficie(o); if (g && S) camada(eng, o, g, S); });
    } catch (e) { /* ignora */ } }); })();
  /* R com o pincel na mão: troca a cor */
  (function ganchoR() { const M = window.MaoItens; if (!M || !M.registrarTeclaR) { setTimeout(ganchoR, 600); return; } if (M._esc281) return; M._esc281 = true;
    M.registrarTeclaR('pincel-quadro', (d) => { const i = ORDEM.indexOf(d.modelo || 'azul'), nx = ORDEM[(i + 1) % ORDEM.length]; toast('🖊️ Pincel ' + nx); return Object.assign({}, d, { modelo: nx }); }); })();
  /* E num quadro branco com a mão vazia: pega um pincel da calha */
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 500); return; } if (I._esc281) return; I._esc281 = true;
    I.registrar({ id: 'pincel-281', prioridade: 21, alvo(mi, view) { const o = mi.obj; if (!o || !superficie(o) || !window.MaoItens || MaoItens.segurando()) return null; return { rotulo: 'pegar o pincel para escrever', executar: () => { MaoItens.segurar(view, 'pincel-quadro', { modelo: 'azul' }, { desfazer: () => {} }); toast('🖊️ Pincel azul na mão: segure o botão esquerdo mirando o quadro para escrever · R troca a cor · Esc devolve.'); } }; } }); })();
  /* painel do quadro: apagar tudo */
  (function ganchoPainel() { const d = OD.REG.quadro; if (!d) { setTimeout(ganchoPainel, 800); return; } if (d._esc281) return; d._esc281 = true; const pe = d.painelExtra, we = d.wireExtra;
    d.painelExtra = (o) => (pe ? pe(o) || '' : '') + (superficie(o) ? '<div class="map-panel-section"><div class="map-panel-section-title">🖊️ Escrita no quadro</div><div style="font-size:12px">' + (((o.escrita281 && o.escrita281.tr) || []).length) + ' traço(s). No 3D: E no quadro pega um pincel; segure o botão esquerdo mirando a superfície para escrever.</div><button type="button" class="btn btn-sm" id="qb281-apaga">🧽 Apagar tudo</button></div>' : '');
    d.wireExtra = (p, o, ctx, salvar) => { if (we) we(p, o, ctx, salvar); const b = p.querySelector('#qb281-apaga'); if (b) b.addEventListener('click', () => { o.escrita281 = { tr: [] }; salvar({ escrita281: { tr: [] } }); try { const eng = window.View3D && View3D._engine, g = eng && grupoDe(eng, o); if (g && g.userData.escrita281) redesenhar(g.userData.escrita281, o); } catch (e) { /* ignora */ } toast('🧽 Quadro apagado.'); }); };
  })();
  window.QuadroEscrita281 = { superficie, pontoNoQuadro, camada, redesenhar, CORES, _E: E, ferramenta };
})();
