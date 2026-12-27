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
 * [376ª] "No objeto quadro branco, deve ser possível desenhar e escrever com a caneta. Como se fosse um mode de desenho com recursos de desenho
 *   e texto. Deve ter um quadro negro, como as mesmas características, porém tendo o desenho e escrita com giz colorido." CAUSA do que faltava:
 *   só havia o traço pela mira, com um único tipo de tinta. Agora os traços usam o motor Desenho376 (giz com falhas e pó, formas, texto) e o
 *   modo de desenho abre pela tecla E ou pelo painel. O quadro negro e o giz estão em js/objetos/quadro-negro-376.js.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const CORES = { azul: '#1e3a8a', preto: '#111111', vermelho: '#b91c1c', verde: '#15803d' }, ORDEM = Object.keys(CORES);
  const PX = 640;   /* pixels por metro da camada de escrita */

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
  const SUP = {};   /* [376ª] outros tipos de quadro: tipo → função (o, W, H, D, modelo) que devolve a superfície */
  const ehQuadro = (o) => !!o && (o.tipo === 'quadro' || !!SUP[o.tipo]), ehNegro = (o) => !!o && !!SUP[o.tipo];
  function superficie(o) {
    if (o && SUP[o.tipo]) { const d = OD.REG[o.tipo], mo = OD.modeloDe(o), md = d && (d.modelos[mo] || d.modelos[d.padrao]); return md ? SUP[o.tipo](o, +o.largura || md.w, +o.altura || md.h, +o.profundidade || md.d, mo) : null; }
    if (!o || o.tipo !== 'quadro') return null; const d = OD.REG.quadro, mo = OD.modeloDe ? OD.modeloDe(o) : (o.modelo || d.padrao), md = d.modelos[mo]; if (!md || mo === 'cortica') return null;
    const W = +o.largura || md.w, H = +o.altura || md.h, D = +o.profundidade || md.d;
    if (mo === 'real_madeira_120') { const sx = W / 1.2, sy = H / 1.17, sz = D / 0.048; return { x0: -0.57 * sx, x1: 0.57 * sx, y0: 0.03 * sy, y1: 1.03 * sy, z: -0.016 * sz + 0.0008 }; }
    const m = 0.022, y0 = mo === 'cavalete' ? 0.85 : 0, hq = mo === 'cavalete' ? H - 0.85 : H;
    return { x0: -W / 2 + m, x1: W / 2 - m, y0: y0 + m, y1: y0 + hq - m, z: 0.0068 };
  }
  const grupoDe = (eng, o) => (eng._group.children || []).find((n) => { if (n.userData && n.userData.objRef === o) return true; let a = false; if (n.traverse) n.traverse((x) => { if (!a && x.userData && x.userData.pick && x.userData.pick.ref === o) a = true; }); return a; }) || null;

  /* ─────────────── camada de escrita ─────────────── */
  function camada(eng, o, g, S) {
    let L = g.userData.escrita281; if (L && L.mesh.parent && L.eng === eng) return L;
    const T = eng.THREE, w = S.x1 - S.x0, h = S.y1 - S.y0, cv = document.createElement('canvas'); cv.width = Math.max(64, Math.round(w * PX)); cv.height = Math.max(64, Math.round(h * PX));
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); mat.userData = { proprio281: true };
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); mesh.renderOrder = 2; mesh.userData = { semPick: true, naoSalvar: true, semAssar: true, semColisao: true }; mesh.raycast = () => {};
    /* [376ª] a escrita sumia: a camada era filha do grupo do quadro, que fica invisível quando o quadro é fundido à malha geral. Ela agora fica à parte e acompanha a posição do quadro */
    let G = eng._escrita376; if (!G || !G.parent) { G = eng._escrita376 = new T.Group(); G.name = 'escrita376'; G.userData = { semPick: true, semAssar: true, semColisao: true }; G.raycast = () => {}; eng.scene.add(G); }
    mesh.matrixAutoUpdate = false; G.add(mesh); L = { mesh, cv, ctx: cv.getContext('2d'), tex, S, eng, g, o, loc: new T.Matrix4().makeTranslation((S.x0 + S.x1) / 2, (S.y0 + S.y1) / 2, S.z) }; mesh.userData.L = L; acompanhar(L); g.userData.escrita281 = L; redesenhar(L, o); return L;
  }
  function acompanhar(L) { L.g.updateMatrixWorld(true); L.mesh.matrix.multiplyMatrices(L.g.matrixWorld, L.loc); L.mesh.matrixWorldNeedsUpdate = true; }
  /** a cada quadro: camada de quadro refeito, movido ou excluído sai; as outras seguem o quadro */
  function cuidar(eng, map) { const G = eng._escrita376; if (!G) return; for (let i = G.children.length - 1; i >= 0; i--) { const me = G.children[i], L = me.userData.L; if (!L) continue; if (!L.g.parent || L.g.userData.escrita281 !== L || !(map.objects || []).includes(L.o)) { G.remove(me); me.geometry.dispose(); me.material.dispose(); L.tex.dispose(); if (L.g.userData.escrita281 === L) L.g.userData.escrita281 = null; } else acompanhar(L); } }
  const paraPx = (L, x, y) => [(x - L.S.x0) * PX, (L.S.y1 - y) * PX];
  const vistaDe = (L) => ({ s: PX, x0: L.S.x0, y0: L.S.y1, cima: true });
  function traco(L, t, i0) { Desenho376.traco(L.ctx, t, vistaDe(L), i0); L.tex.needsUpdate = true; }
  function redesenhar(L, o) { Desenho376.redesenhar(L.ctx, (o.escrita281 && o.escrita281.tr) || [], vistaDe(L)); L.tex.needsUpdate = true; }

  /* ─────────────── mira → ponto no quadro ─────────────── */
  function pontoNoQuadro(view) {
    const eng = view && view._engine, m = view && view._map, cam = view && view._camera; if (!eng || !m || !cam || !eng.centerRay) return null; const T = eng.THREE;
    const r = eng.centerRay(cam), O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), Dd = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(); let melhor = null;
    (m.objects || []).forEach((o) => {
      if (!ehQuadro(o) || Math.hypot(o.x - cam.x, o.y - cam.z) > 4) return; const S = superficie(o); if (!S) return; const g = grupoDe(eng, o); if (!g) return;
      g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), o2 = O.clone().applyMatrix4(inv), d2 = O.clone().add(Dd).applyMatrix4(inv).sub(o2);
      if (o2.z <= S.z || d2.z >= -1e-6) return;   /* só pela frente do quadro */ const t = (S.z - o2.z) / d2.z; if (t < 0 || t > 3) return;
      const x = o2.x + d2.x * t, y = o2.y + d2.y * t; if (x < S.x0 || x > S.x1 || y < S.y0 || y > S.y1) return; if (!melhor || t < melhor.t) melhor = { o, g, S, x, y, t };
    });
    return melhor;
  }

  /* ─────────────── escrever com o botão esquerdo (pincel/apagador na mão) ─────────────── */
  const E = { ativo: null, bloqClique: false };
  const mao = () => (window.MaoItens && MaoItens._m) || null;
  const ferramenta = () => { const m = mao(); if (!m) return null; if (m.tipo === 'pincel-quadro') return { c: CORES[(m.dados && m.dados.modelo) || 'azul'] || CORES.azul, w: 0.004 }; if (m.tipo === 'giz-quadro376') { const G = window.QuadroNegro376, k = (m.dados && m.dados.modelo) || 'branco'; return G ? { k: 'giz', c: (G.CORES[k] || G.CORES.branco)[1], w: 0.009 } : null; } if (m.tipo === 'apagador-quadro') return { e: 1, w: 0.05 }; return null; };
  function ligarEntrada() {
    if (window._escrita281) return; window._escrita281 = true;
    window.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0 || E.ativo) return; const f = ferramenta(), view = window.View3D; if (!f || !view || !view._engine) return;
      const alvo = ev.target, noCanvas = alvo && alvo.tagName === 'CANVAS' && alvo.closest && alvo.closest('.view3d-wrap'); if (!noCanvas && !document.pointerLockElement) return;   /* clique no canvas do 3D (ou mira travada) */
      const pq = pontoNoQuadro(view); if (!pq) return; if (f.k === 'giz' && !ehNegro(pq.o)) { toast('O giz escreve no quadro negro; no quadro branco, use o pincel.'); return; } if (!f.k && !f.e && ehNegro(pq.o)) { toast('No quadro negro, use o giz.'); return; } if (f.e && ehNegro(pq.o)) f.r = 1;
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
      eng = eng || (view && view._engine); if (!eng || !eng._group || !view || !view._map) return; cuidar(eng, view._map);
      if (E.ativo) { const pq = pontoNoQuadro(view); if (pq && pq.o === E.ativo.o) { const p = E.ativo.t.p, lx = p[p.length - 2], ly = p[p.length - 1]; if (Math.hypot(pq.x - lx, pq.y - ly) > 0.0015 && p.length < 4000) { p.push(+pq.x.toFixed(4), +pq.y.toFixed(4)); traco(E.ativo.L, E.ativo.t, p.length - 2); } } }
      const agora = performance.now(); if (agora - tCam < 1500) return; tCam = agora;
      (window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(view._map, 'quadros-escrita', (t) => ehQuadro({ tipo: t })) : (view._map.objects || [])).forEach((o) => { if (!ehQuadro(o) || !(o.escrita281 && o.escrita281.tr && o.escrita281.tr.length)) return; const g = grupoDe(eng, o), S = superficie(o); if (g && S) camada(eng, o, g, S); });
    } catch (e) { /* ignora */ } }); })();
  /* R com o pincel na mão: troca a cor */
  (function ganchoR() { const M = window.MaoItens; if (!M || !M.registrarTeclaR) { setTimeout(ganchoR, 600); return; } if (M._esc281) return; M._esc281 = true;
    M.registrarTeclaR('pincel-quadro', (d) => { const i = ORDEM.indexOf(d.modelo || 'azul'), nx = ORDEM[(i + 1) % ORDEM.length]; toast('🖊️ Pincel ' + nx); return Object.assign({}, d, { modelo: nx }); }); })();
  /* [380ª, O5] com o giz, o pincel ou o apagador na mão, E mirando no quadro guarda na calha (antes respondia "Mire numa superfície") */
  (function ganchoGuarda() { const M = window.MaoItens; if (!M || !M.registrarGuarda) { setTimeout(ganchoGuarda, 600); return; }
    [['pincel-quadro', 'o pincel', 'Pincel guardado na calha do quadro.'], ['giz-quadro376', 'o giz', 'Giz guardado na calha do quadro.'], ['apagador-quadro', 'o apagador', 'Apagador guardado na calha do quadro.']].forEach(([t, nm, feito]) => M.registrarGuarda(t, (view) => (pontoNoQuadro(view) ? { dica: 'segure o botão esquerdo para ' + (t === 'apagador-quadro' ? 'apagar' : 'escrever') + ' · E guarda ' + nm + ' na calha', feito } : null))); })();
  /* E num quadro branco com a mão vazia: pega um pincel da calha */
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 500); return; } if (I._esc281) return; I._esc281 = true;
    I.registrar({ id: 'pincel-281', prioridade: 21, alvo(mi, view) { const o = mi.obj; if (!o || !superficie(o) || !window.MaoItens || MaoItens.segurando()) return null; if (ehNegro(o)) return { rotulo: 'pegar o giz para escrever', executar: () => { MaoItens.segurar(view, 'giz-quadro376', { modelo: 'branco' }, { desfazer: () => {} }); toast('🖍️ Giz na mão: segure o botão esquerdo mirando o quadro para escrever · R troca a cor · E no quadro guarda na calha (Q guarda de qualquer lugar).'); } }; return { rotulo: 'pegar o pincel para escrever', executar: () => { MaoItens.segurar(view, 'pincel-quadro', { modelo: 'azul' }, { desfazer: () => {} }); toast('🖊️ Pincel azul na mão: segure o botão esquerdo mirando o quadro para escrever · R troca a cor · E no quadro guarda na calha (Q guarda de qualquer lugar).'); } }; } }); })();
  /* [376ª] modo de desenho: a folha é a superfície do quadro, em metros; o que se fixa aqui aparece no 3D, e o que foi escrito no 3D aparece aqui */
  function refletir(id) { const V = window.View3D, eng = V && V._engine, m = V && V._map; if (!eng || !eng._group || !m) return; const o = (m.objects || []).find((x) => x.id === id); if (!o) return; const g = grupoDe(eng, o), S = superficie(o); if (g && S) { const L = g.userData.escrita281; if (L) redesenhar(L, o); else camada(eng, o, g, S); } }
  function gravarTracos(o, tr, salvar) { const v = { escrita281: { tr } }; o.escrita281 = v.escrita281; if (salvar) salvar(v); else if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, v); [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { const x = m && (m.objects || []).find((y) => y.id === o.id); if (x) x.escrita281 = v.escrita281; }); refletir(o.id); }
  function desenhar(o, salvar) {
    const S = superficie(o); if (!S || !window.Desenho376) return null; const neg = ehNegro(o), N = window.QuadroNegro376, D = Desenho376; let guardado = JSON.stringify((o.escrita281 && o.escrita281.tr) || []);
    const guardar = (api) => { const t = JSON.stringify(api.tracos); if (t !== guardado) { guardado = t; gravarTracos(o, JSON.parse(t), salvar); } api.limpo(); };
    return D.abrir({ titulo: (neg ? '🖍️ Quadro negro' : '🖊️ Quadro branco') + (o.nome ? ': ' + o.nome : ''), W: S.x1 - S.x0, H: S.y1 - S.y0, V: { s: PX, x0: S.x0, y0: S.y1, cima: true }, unidade: 'm', ampliar: true, tracos: (o.escrita281 && o.escrita281.tr) || [], fundoCor: neg ? N.corDe(o) : '#f7f8f9', graoFundo: neg, residuo: neg, material: neg ? 'giz' : 'marcador',
      ferramentas: ['nada', neg ? 'giz' : 'marcador', 'borracha', 'texto', 'linha', 'seta', 'ret', 'eli', 'mover'], soltaEsc: true, inicial: neg ? 'giz' : 'marcador', pal: neg ? D.PALGIZ : D.PALMARC, estado: { ff: 'mao', tam: 58 }, larguras: { marcador: 3, giz: 6, borracha: 40, linha: neg ? 6 : 3, seta: neg ? 6 : 3, ret: neg ? 6 : 3, eli: neg ? 6 : 3 }, nomePng: () => 'quadro',
      acoes: [{ rotulo: '✔ Pronto', titulo: 'Guardar no quadro e fechar (Ctrl+S)', fn: (api) => { guardar(api); api.fechar(true); } }], aoFechar: (api) => { guardar(api); return true; } });
  }
  (function ganchoModo() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoModo, 500); return; } I.registrar({ id: 'desenhar-quadro376', prioridade: 20, alvo(mi) { const o = mi.obj; if (!ehQuadro(o) || !superficie(o) || mi.dist > 4) return null; return { rotulo: 'desenhar e escrever (tela inteira)', executar: () => desenhar(o) }; } }); })();
  /* painel do quadro */
  (function ganchoPainel(n) {
    ['quadro'].concat(Object.keys(SUP)).forEach((tipo) => { const d = OD.REG[tipo]; if (!d || d._esc281) return; d._esc281 = true; const pe = d.painelExtra, we = d.wireExtra;
      d.painelExtra = (o) => (pe ? pe(o) || '' : '') + (superficie(o) ? '<div class="map-panel-section"><div class="map-panel-section-title">🖊️ Escrita no quadro</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" id="qb376-des">✏️ Desenhar e escrever</button><button type="button" class="btn secondary sm" id="qb281-apaga">🧽 Apagar tudo</button></div><div style="font-size:12px;margin-top:5px">' + (((o.escrita281 && o.escrita281.tr) || []).length) + ' traço(s). No 3D: E no quadro pega ' + (ehNegro(o) ? 'um giz' : 'um pincel') + '; segure o botão esquerdo mirando para escrever; R troca a cor.</div></div>' : '');
      d.wireExtra = (p, o, ctx, salvar) => { if (we) we(p, o, ctx, salvar); const a = p.querySelector('#qb376-des'), b = p.querySelector('#qb281-apaga'); if (a) a.addEventListener('click', () => desenhar(o, salvar)); if (b) b.addEventListener('click', () => gravarTracos(o, [], salvar)); };
    });
    if (n < 40) setTimeout(() => ganchoPainel(n + 1), 500);
  })(0);
  window.QuadroEscrita281 = { superficie, pontoNoQuadro, camada, redesenhar, CORES, _E: E, ferramenta, SUP, desenhar, ehQuadro, ehNegro };
})();
