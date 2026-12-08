/* =====================================================================================================================
 * js/debug-visao-corte.js — [249ª rodada] VISÃO DO CORTE VISTA DE FORA (window.VisaoCorte).
 *
 * Pergunta: "As duas imagens que tem em assets/doc [...] Parece ser da frustum e dos setores no 'Ver em 3D', como acessar o recurso que
 * proporciona aquela visualização?" — as imagens da documentação da otimização (243ª) foram geradas por um script de teste; agora a MESMA
 * visualização existe no app: Configurações 3D › Debug › "Ver o corte de fora (frustum, blocos e setores)".
 *
 *   • Janela flutuante (arrastável pelo título, redimensionável: ⤢) que mostra a cena por uma CÂMERA DE OBSERVAÇÃO alta, com:
 *       – a pirâmide do FRUSTUM da sua câmera (laranja, até o Fim/far, limitado a 150 m para caber na vista) e o ponto da câmera (amarelo);
 *       – os BLOCOS do corte por chunk (Engine3D._corteBlocos.blocos) coloridos pelo estado: verde = ativo (desenha tudo), azul = no frustum,
 *         longe (grandes + HLOD), cinza = fora (não é visitado);
 *       – as CAIXAS DOS SETORES (desenhados à mão em lilás, automáticos em cinza tracejado claro; ativos em verde-limão);
 *       – a legenda e os números do quadro (blocos por estado, setores ativos).
 *   • A câmera de observação segue a sua câmera; arrastar na janela gira em volta dela, a roda aproxima/afasta, duplo clique volta ao padrão.
 *   • Custo: só com o debug ligado e a janela aberta; ~4 quadros por segundo numa imagem pequena (render target + cópia para um canvas 2D),
 *     os auxiliares entram na cena só durante esse desenho e saem logo depois (não aparecem na sua vista nem no clique).
 *   • [252ª] pedidos: "Ao dar mais zoom [...] aparece como se fosse uma esfera azul atrás do chão" (era o céu — a esfera do céu e o Sol/Lua
 *     acompanham a SUA câmera e, vistos de fora, viravam uma bola azul: agora saem do desenho da janela, com fundo escuro); "ao clicar e arrastar
 *     para mover para esquerda-direita está invertido" (corrigido); "Deve ser possível fazer ficar em tela cheia [...] deve ter uma opção na seção
 *     debug aninhada à janela para renderizar as duas ou só a que estiver em foco" (botão ⛶ e menu ⚙ da janela); "Deve ser possível dar mais
 *     zoom ainda" (de 3 m a 3 km da câmera). O botão "🔭" da barra de debug (js/setores-debug.js › barra lateral) abre e fecha a janela.
 * JavaScript global puro; sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const VC = { el: null, cv: null, rt: null, W: 420, H: 260, az: 0.9, el0: 0.8, dist: 150, _t: 0, aberto: false, cheia: false, foco: 'principal', _antes: null };
  const modoRender = () => (cfg().visaoCorteRender === 'foco' ? 'foco' : 'ambas');   /* [252ª] 'ambas' (padrão) | 'foco' */
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().debugModoAtivo === true && cfg().debugVisaoCorte === true;
  const E = () => window.View3D && View3D._engine;
  const LEG = [['#facc15', 'câmera'], ['#ff9f1a', 'frustum (pirâmide até o Fim)'], ['#22c55e', 'bloco ativo: desenha tudo'], ['#38bdf8', 'bloco no frustum, longe: grandes + HLOD'], ['#14b8a6', 'bloco pré-carregado (atrás/ao lado): montado, não desenhado'], ['#94a3b8', 'bloco fora: não é visitado'], ['#c084fc', 'setor desenhado'], ['#a3e635', 'setor ativo']];

  function montarJanela() {
    const cont = (document.querySelector('#v3d-canvas') || {}).parentElement || document.body;
    const el = VC.el = document.createElement('div'); el.className = 'visaoCorte';
    el.innerHTML = '<div class="visaoCorte-tit" title="Arraste para mover">🔭 Corte visto de fora <span class="visaoCorte-info"></span><button data-vc="cfg" title="Debug da janela: renderizar as duas vistas ou só a que estiver em foco">⚙</button><button data-vc="tam" title="Aumentar / diminuir a janela">⤢</button><button data-vc="cheia" title="Tela cheia: cobre todo o Ver em 3D (de novo para voltar)">⛶</button><button data-vc="fechar" title="Fechar (desliga a opção nas Configurações 3D › Debug)">✕</button></div>'
      + '<div class="visaoCorte-menu" hidden><div class="visaoCorte-menu-tit">🐞 Debug da janela</div><label><input type="radio" name="vc-render" value="ambas"> Renderizar as duas vistas (principal e esta)</label><label><input type="radio" name="vc-render" value="foco"> Renderizar só a que estiver em foco (clique numa delas para dar o foco; em tela cheia, só esta)</label></div><canvas></canvas><div class="visaoCorte-pausa" hidden>⏸ pausada — foco na vista principal (clique aqui para voltar)</div>';
    el.style.cssText = 'position:absolute;right:12px;top:64px;z-index:58;background:rgba(15,23,42,.92);border:1px solid rgba(255,255,255,.18);border-radius:10px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.45);font:12px system-ui;color:#e2e8f0';
    cont.appendChild(el); VC.cv = el.querySelector('canvas'); dimensionar();
    if (!document.getElementById('visaoCorte-css')) { const st = document.createElement('style'); st.id = 'visaoCorte-css'; st.textContent = '.visaoCorte-tit{display:flex;align-items:center;gap:6px;padding:4px 8px;cursor:move;user-select:none;background:rgba(255,255,255,.06)}.visaoCorte-info{flex:1;opacity:.75;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.visaoCorte-tit button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:6px;padding:0 6px;cursor:pointer}.visaoCorte canvas{display:block;cursor:grab}.visaoCorte.cheia{left:0!important;top:0!important;right:0!important;bottom:0!important;border-radius:0}.visaoCorte.cheia canvas{width:100%!important}.visaoCorte.foco{border-color:#facc15}.visaoCorte-menu{position:absolute;right:8px;top:30px;z-index:3;background:#0f172a;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:8px 10px;max-width:300px;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 20px rgba(0,0,0,.5)}.visaoCorte-menu[hidden]{display:none}.visaoCorte-menu-tit{font-weight:700}.visaoCorte-menu label{display:flex;gap:6px;align-items:flex-start;cursor:pointer;line-height:1.35}.visaoCorte-pausa{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(15,23,42,.85);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:6px 10px;cursor:pointer}.visaoCorte-pausa[hidden]{display:none}'; document.head.appendChild(st); }
    ['pointerdown', 'wheel', 'dblclick', 'click', 'keydown'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    el.querySelector('[data-vc="fechar"]').onclick = () => { try { MapConfig.set({ debugVisaoCorte: false }); } catch (e) { /* ignora */ } fechar(); };
    el.querySelector('[data-vc="tam"]').onclick = () => { if (VC.cheia) alternarCheia(); const g = VC.W < 600; VC.W = g ? 760 : 420; VC.H = g ? 470 : 260; dimensionar(); };
    el.querySelector('[data-vc="cheia"]').onclick = () => alternarCheia();
    const menu = el.querySelector('.visaoCorte-menu');
    el.querySelector('[data-vc="cfg"]').onclick = () => { menu.hidden = !menu.hidden; menu.querySelectorAll('input[name="vc-render"]').forEach((r) => { r.checked = r.value === modoRender(); }); };
    menu.addEventListener('change', (e) => { if (e.target.name === 'vc-render') { try { MapConfig.set({ visaoCorteRender: e.target.value }); } catch (er) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.visaoCorteRender = e.target.value; VC._t = 0; } });
    el.querySelector('.visaoCorte-pausa').onclick = () => darFoco('janela');
    /* foco: clicar na janela dá o foco a ela; clicar na vista principal devolve (o canvas da janela para a propagação, então não conta como "fora") */
    el.addEventListener('pointerdown', () => darFoco('janela'), true);
    VC._foraFn = (e) => { if (VC.el && !VC.el.contains(e.target)) darFoco('principal'); };
    (cont || document).addEventListener('pointerdown', VC._foraFn, true);
    /* mover a janela */
    const tit = el.querySelector('.visaoCorte-tit'); tit.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { el.style.left = Math.max(0, ev.clientX - pr.left - dx) + 'px'; el.style.top = Math.max(0, ev.clientY - pr.top - dy) + 'px'; el.style.right = 'auto'; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    /* girar / aproximar a câmera de observação */
    VC.cv.addEventListener('pointerdown', (e) => { const x0 = e.clientX, y0 = e.clientY, a0 = VC.az, e0 = VC.el0; const mv = (ev) => { VC.az = a0 + (ev.clientX - x0) * 0.01;   /* [252ª] arrastar para a direita gira a vista para a direita (antes estava invertido) */ VC.el0 = Math.max(0.12, Math.min(1.5, e0 + (ev.clientY - y0) * 0.008)); VC._t = 0; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    VC.cv.addEventListener('wheel', (e) => { e.preventDefault(); VC.dist = Math.max(3, Math.min(3000, VC.dist * (e.deltaY > 0 ? 1.15 : 0.87)));   /* [252ª] mais zoom: de 3 m a 3 km */ VC._t = 0; }, { passive: false });
    VC.cv.addEventListener('dblclick', () => { VC.az = 0.9; VC.el0 = 0.8; VC.dist = 150; VC._t = 0; });
  }
  function dimensionar() { if (!VC.cv) return; VC._redesenhar = true; if (VC.el) VC.el.style.width = VC.cheia ? '' : VC.W + 'px'; VC.cv.width = VC.W; VC.cv.height = VC.H; VC.cv.style.width = VC.W + 'px'; VC.cv.style.height = VC.H + 'px'; if (VC.rt) { VC.rt.dispose(); VC.rt = null; } }
  const eng0 = () => ({});
  /** [252ª] tela cheia: a janela cobre todo o Ver em 3D (a imagem tem o tamanho dele) */
  function alternarCheia() {
    if (!VC.el) return; VC.cheia = !VC.cheia; VC.el.classList.toggle('cheia', VC.cheia);
    if (VC.cheia) { VC._antes = { W: VC.W, H: VC.H }; const c = VC.el.parentElement, tit = VC.el.querySelector('.visaoCorte-tit'); VC.W = Math.max(320, Math.round(c.clientWidth)); VC.H = Math.max(200, Math.round(c.clientHeight - (tit ? tit.offsetHeight : 24))); darFoco('janela'); }
    else if (VC._antes) { VC.W = VC._antes.W; VC.H = VC._antes.H; }
    dimensionar(); VC._t = 0;
  }
  function darFoco(q) { if (VC.foco === q) return; VC.foco = q; if (VC.el) VC.el.classList.toggle('foco', q === 'janela' && modoRender() === 'foco'); VC._t = 0; }
  /** a vista principal pula o desenho? (modo "só a que estiver em foco" com o foco na janela, ou em tela cheia nesse modo) */
  function pausaPrincipal() { return !!(VC.aberto && VC.el && modoRender() === 'foco' && (VC.foco === 'janela' || VC.cheia)); }
  function pausaJanela() { return !!(VC.aberto && modoRender() === 'foco' && VC.foco === 'principal' && !VC.cheia); }
  function fechar() { if (VC.cheia && VC.el) VC.el.classList.remove('cheia'); VC.cheia = false; if (VC._antes) { VC.W = VC._antes.W; VC.H = VC._antes.H; VC._antes = null; } if (VC.el) VC.el.remove(); if (VC._foraFn) { try { ((document.querySelector('#v3d-canvas') || {}).parentElement || document).removeEventListener('pointerdown', VC._foraFn, true); } catch (e) { /* ignora */ } VC._foraFn = null; } VC.el = null; VC.cv = null; if (VC.rt) { VC.rt.dispose(); VC.rt = null; } VC.aberto = false; VC.foco = 'principal'; }

  /** auxiliares (só durante o desenho da janela) */
  function auxiliares(eng) {
    const T = eng.THREE, hg = new T.Group(), cont = { ativo: 0, frustum: 0, fora: 0, setores: 0 };
    const G = eng._corteBlocos;
    if (G && G.blocos) G.blocos.forEach((b) => {
      if (!b.box || b.box.isEmpty()) return; const pre = b.modo > 0 && b.tela350 === false;   /* [350ª] só pré-carregado (fora da tela): montado, não desenhado */
      const cor = pre ? 0x14b8a6 : b.modo === 2 ? 0x22c55e : b.modo === 1 ? 0x38bdf8 : 0x94a3b8;
      cont[pre ? 'pre' : b.modo === 2 ? 'ativo' : b.modo === 1 ? 'frustum' : 'fora']++;
      const h = new T.Box3Helper(b.box, cor); h.material.depthTest = false; h.material.transparent = true; h.material.opacity = b.modo ? 1 : 0.4; h.renderOrder = 999; hg.add(h);
    });
    const S = window.SpatialOcclusionVolumeEngine;
    if (S && S.zonasDe && eng.mapData) { try { S.zonasDe(eng.mapData).forEach((z) => z.caixas.forEach((b) => {
      const box = new T.BoxGeometry(b.W, Math.max(0.1, b.y1 - b.y0), b.D), ed = new T.EdgesGeometry(box); box.dispose();
      const ls = new T.LineSegments(ed, new T.LineBasicMaterial({ color: z.ativo ? 0xa3e635 : (z.auto ? 0xcbd5e1 : 0xc084fc), transparent: true, opacity: z.auto ? 0.35 : 0.9, depthTest: false }));
      ls.position.set(b.x, (b.y0 + b.y1) / 2, b.z); ls.rotation.y = -(b.a || 0); ls.renderOrder = 998; hg.add(ls); if (z.ativo && !z.auto) cont.setores++;
    })); } catch (e) { /* ignora */ } }
    const cf = eng.camera3.clone(); cf.far = Math.min(eng.camera3.far, 150); cf.near = Math.max(0.3, eng.camera3.near); cf.updateProjectionMatrix(); cf.updateMatrixWorld(true);
    const ch = new T.CameraHelper(cf); ch.material.depthTest = false; ch.renderOrder = 1000; hg.add(ch);
    const marca = new T.Mesh(new T.SphereGeometry(0.9, 14, 10), new T.MeshBasicMaterial({ color: 0xfacc15, depthTest: false })); marca.position.copy(eng.camera3.position); marca.renderOrder = 1001; hg.add(marca);
    return { hg, cont };
  }
  function desenhar(eng) {
    const T = eng.THREE, W = VC.W, H = VC.H, p = eng.camera3.position;
    if (!VC.rt) VC.rt = new T.WebGLRenderTarget(W, H);
    const { hg, cont } = auxiliares(eng); eng.scene.add(hg);
    const d = VC.dist, cam = new T.PerspectiveCamera(50, W / H, Math.max(0.05, d / 400), Math.max(4000, d * 6));
    cam.position.set(p.x + Math.cos(VC.az) * Math.cos(VC.el0) * d, p.y + Math.sin(VC.el0) * d, p.z + Math.sin(VC.az) * Math.cos(VC.el0) * d); cam.lookAt(p.x, p.y * 0.3, p.z); cam.updateMatrixWorld(true);
    const fog = eng.scene.fog; eng.scene.fog = null; const rAnt = eng.renderer.getRenderTarget();
    /* [252ª] o céu (esfera em volta da SUA câmera) e o Sol/Lua, vistos de fora, viravam "uma esfera azul atrás do chão": saem deste desenho */
    const fx = eng._envFX || {}, ocultos = [fx.ceu, eng._sunMesh, eng._moonMesh, fx.weather && fx.weather.grupo].filter((o) => o && o.visible); ocultos.forEach((o) => { o.visible = false; });
    const fundo = eng.scene.background; eng.scene.background = new T.Color(0x0b1220);
    const px = new Uint8Array(W * H * 4);
    try { eng.renderer.setRenderTarget(VC.rt); eng.renderer.clear(); eng.renderer.render(eng.scene, cam); eng.renderer.readRenderTargetPixels(VC.rt, 0, 0, W, H, px); } catch (e) { /* ignora */ }
    finally { eng.renderer.setRenderTarget(rAnt); eng.scene.fog = fog; eng.scene.background = fundo; ocultos.forEach((o) => { o.visible = true; }); eng.scene.remove(hg); hg.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    const g = VC.cv.getContext('2d'), img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0);
    const big = W > 600, fs = big ? 12 : 9, lh = big ? 17 : 12, lw = big ? 280 : 196, y0 = H - 10 - LEG.length * lh; g.font = '600 ' + fs + 'px system-ui';   /* legenda pequena no canto de baixo */
    g.fillStyle = 'rgba(15,23,42,.62)'; g.fillRect(6, y0 - 4, lw, 6 + LEG.length * lh);
    LEG.forEach(([c, t], i) => { g.fillStyle = c; g.fillRect(12, y0 + i * lh, fs, fs); g.fillStyle = '#e2e8f0'; g.fillText(t, 12 + fs + 5, y0 + i * lh + fs - 1); });
    const info = VC.el && VC.el.querySelector('.visaoCorte-info'); if (info) info.textContent = 'blocos: ' + cont.ativo + ' ativos · ' + cont.frustum + ' no frustum · ' + (cont.pre || 0) + ' pré-carregados (não desenhados) · ' + cont.fora + ' fora · setores ativos: ' + cont.setores;
    VC.ultimo = cont;
  }
  function quadro(dt, view, eng) {
    eng = eng || E(); if (!eng || !eng.scene || !eng.camera3 || !eng.renderer) return;
    if (!ligado()) { if (VC.aberto) fechar(); return; }
    if (!VC.aberto) { montarJanela(); VC.aberto = true; VC._t = 0; }
    if (!VC.el || !VC.el.isConnected) { VC.aberto = false; return; }
    if (!eng._pularDesenho) eng._pularDesenho = pausaPrincipal;
    const pz = VC.el.querySelector('.visaoCorte-pausa'), pj = pausaJanela(); if (pz && pz.hidden === pj) pz.hidden = !pj;
    if (pj && !VC._redesenhar) return;   /* foco na vista principal: a janela guarda a última imagem (redesenha uma vez se mudou de tamanho) */
    if (pj) { VC._redesenhar = false; try { desenhar(eng); } catch (e) { /* ignora */ } return; }
    VC._t -= dt || 0.016; if (VC._t > 0) return; VC._t = pausaPrincipal() ? 0.05 : (VC.cheia ? 0.12 : 0.25);   /* com a principal pausada, a janela desenha mais vezes */
    VC._redesenhar = false; try { desenhar(eng); } catch (e) { console.warn('[VisaoCorte]', e); }
  }
  /** [252ª] abre/fecha pela barra de debug (liga/desliga a opção das Configurações 3D) */
  function alternar() { const on = !(cfg().debugVisaoCorte === true); try { MapConfig.set({ debugVisaoCorte: on }); } catch (e) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.debugVisaoCorte = on; if (!on) fechar(); return on; }
  function instalar() { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !VC._pq) { VC._pq = true; EnvironmentTimeSystem.porQuadro.push(quadro); return; } if (!VC._pq) setTimeout(instalar, 500); }
  instalar();
  Object.assign(VC, { quadro, desenhar, fechar, alternar, alternarCheia, pausaPrincipal, pausaJanela, darFoco });
  window.VisaoCorte = VC;
})();
