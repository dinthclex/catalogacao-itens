/* js/destravar-3d-380.js — [380ª rodada] DESTRAVAR O "VER EM 3D" (window.Destravar380)
 *
 * Pedidos (verbatim): "Nessa janela [⚡ Desempenho], deve ter um botão para destravar o 3D. Ou seja, deve ter um controle global. Mesmo que trave por abrir a janela de
 * 'configurações 3D' ou entra no 'Ver através dessa câmera' ou outro meio de congelar a tela, servirá para destravar. O jeito que fará isso é trocar o estado da
 * variável que está causando isso. Porém, não somente isso, como as coisas são sistemáticas, aquilo que causava o congelamento deve ser interrompido (aquela pilha de
 * acessos, janelas)." e "Ao clicar em 'Ver através desta câmera', depois em 'Sair da câmera', o cenário ficou congelado."
 *
 * POR QUE O 3D PARAVA: são catorze módulos que podem segurar o 3D (janela Configurações 3D, Galeria por cima, Modo simples, tela de espera, bancadas, compilador, render
 * realista, vista de corte, computador, foco num objeto, voos, câmera de foto, modelador, janela sem foco) e nenhum sabia dos outros. Bastava um deles deixar a sua
 * marca ligada depois de fechado, ou um erro no meio de um quadro, para o cenário ficar parado sem nada dizer o motivo.
 *
 * O QUE FAZ
 *  • Lista única de motivos: cada um diz se está segurando o 3D, como se chama e como soltar (fecha a janela ou sai do modo, e troca a variável). Módulo novo entra com
 *    Destravar380.registrar({ id, rot, para, ativo, orfao, soltar }).
 *  • Vigia (1 vez por segundo): laço morto é religado; marca que ficou ligada sem a janela dona é solta sozinha. Tudo vai para o arquivo de passos.
 *  • Erro repetido no mesmo ponto do quadro: se quem falha é um objeto, procura qual é, esconde só ele e diz o nome; se é um passo de atualização, ele fica de fora por um
 *    tempo e o resto do quadro acontece. Se nada disso resolver, solta o que muda o desenho (câmera de foto, foco, desenho direto), refaz a cena, e por fim oferece
 *    reabrir o 3D no mesmo lugar.
 *  • Desenho rápido que falhou uma vez volta a ser usado 4 s depois (antes ele ficava desligado até recarregar a página).
 *  • Botão "🔓 Destravar o 3D" na janela ⚡ Desempenho, com o estado ao vivo e o que está segurando; o mesmo botão aparece sobre o cenário parado; atalho Ctrl+Shift+L.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Destravar380) return;
  const V3 = () => window.View3D, W = (n) => window[n], ag = () => performance.now(), esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tente = (f, d) => { try { return f(); } catch (e) { return d; } }, espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.02);
  const toast = (m, o) => tente(() => Utils.toast(m, o)), diag = (d) => tente(() => { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('destravar-3d-380', d); });
  const aberto = () => { const v = V3(); return !!(v && v._running && v._engine && v._container && v._container.isConnected); };
  const tela = () => { const v = V3(); return v && v._container && v._container.querySelector('#v3d-canvas'); };

  /* ═════════ os motivos ═════════
     para: true = nenhum quadro novo é desenhado; false = a cena anda, mas a câmera e o personagem não obedecem.
     cobre: a própria causa toma a tela inteira (não precisa de aviso sobre o cenário). orfao: a marca está ligada sem a janela ou o modo que a ligou. */
  const M = [], registrar = (m) => { const i = M.findIndex((x) => x.id === m.id); if (i >= 0) M[i] = m; else M.push(m); return m; };
  const fecharJanela = (el) => { const J = W('JanelasEsc374'); if (!el) return; const b = [...el.querySelectorAll('button')].find((x) => /^(mc-close-top|mc-close)$/.test(x.id) || /^(✕|×|✖)$/.test((x.textContent || '').trim()) || /^fechar\b/i.test((x.textContent || '').trim()) || /^fechar\b/i.test(x.title || '')); if (b) b.click(); else if (J) J.fechar({ el }); else el.remove(); };
  const LACO = { h: null, t: 0, ping: 0 };
  registrar({ id: 'laco', rot: '💥 O laço do 3D parou depois de um erro', para: true, ativo: () => (LACO.morto ? LACO : null), orfao: () => true, soltar: religar });
  registrar({ id: 'config3d', rot: '⚙️ Janela "Configurações 3D" aberta (o cenário espera atrás dela)', para: true,
    ativo: () => { const s = [...document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)')].find(visivel), C = W('Config3D370'); return s && C && !C.C.renderizar() && ag() > C.C.ate ? s : null; },
    soltar: (s) => { fecharJanela(s.closest('.modal-backdrop') || s); tente(() => Config3D370.acordar(1500)); } });
  registrar({ id: 'catalogo', rot: '🧊 Galeria, catálogo ou Apresentação por cima do 3D', para: true, cobre: true,
    ativo: () => { const M2 = W('MapView'), o = M2 && M2._acessarModelosOverlay; if (o && visivel(o)) return { o, t: 'galeria' }; if (window.App && App.currentView === 'modelos3d') return { t: 'tela' }; const a = document.querySelector('.apres-fundo'); if (a && !tente(() => InteragirObjeto.ativo(), false)) return { o: a, t: 'apres' }; return null; },
    orfao: (a) => a.t === 'apres' && !visivel(a.o),
    soltar: (a) => { if (a.t === 'apres') { if (visivel(a.o)) fecharJanela(a.o); setTimeout(() => { if (a.o.isConnected) a.o.remove(); }, 350); } else if (a.t === 'galeria') MapView._closeAcessarModelosConfinado(); else if (window.App) App.currentView = '__view3d__'; } });
  registrar({ id: 'simples', rot: '🧊 Modo simples aberto', para: true, cobre: true, ativo: () => { const S = W('ModoSimples344'); return S && S.aberto ? S._st : null; }, orfao: (s) => !(s.el && s.el.isConnected), soltar: () => ModoSimples344.fechar() });
  registrar({ id: 'espera', rot: '🎬 Tela de espera', para: true, cobre: true, ativo: () => { const T = W('TelaEspera285'); return T && T.D && T.D.ativo && T.D.el ? T.D : null; }, orfao: (d) => !visivel(d.el) && !d.saindo, soltar: (d) => d.parar() });
  registrar({ id: 'maquete', rot: '📐 Bancada de maquetes', para: true, cobre: true, ativo: () => { const B = W('MaqueteBancada366'); return B && B.S && B.S.ativo ? B : null; }, orfao: (B) => !(B.S.ui && B.S.ui.isConnected), soltar: (B) => { tente(() => B.fechar()); B.S.ativo = false; } });
  registrar({ id: 'bancada', rot: '🖨️ Bancada da impressora 3D', para: true, cobre: true, ativo: () => { const B = W('Bancada3D376'); return B && B.S && B.S.ativo ? B : null; }, soltar: (B) => { tente(() => B.fechar()); B.S.ativo = false; } });
  registrar({ id: 'compilar', rot: '🏗️ Janela "Compilar" (o cenário para de ser desenhado atrás dela)', para: true,
    ativo: () => { const v = V3(), E = v && v._engine; return E && E._pularDesenho && tente(() => E._pularDesenho(), false) && !tente(() => VisaoCorte.pausaPrincipal(), false) ? E : null; },
    orfao: () => !visivel(document.querySelector('div.comp354')) && !(window.CompiladorCena354 && CompiladorCena354._pular373),
    soltar: (E) => { const j = document.querySelector('div.comp354'); if (j) fecharJanela(j); tente(() => CompiladorCena354.pararAtras374(false)); if (E._pularDesenho && tente(() => E._pularDesenho(), true) && !tente(() => VisaoCorte.pausaPrincipal(), false)) delete E._pularDesenho; const c = document.getElementById('comp374-cortina'); if (c) c.remove(); } });
  registrar({ id: 'corte', rot: '✂️ Janela "Corte visto de fora" em foco', para: true, ativo: () => { const C = W('VisaoCorte'); return C && C.pausaPrincipal && C.pausaPrincipal() ? C : null; }, orfao: (C) => !(C.el && C.el.isConnected), soltar: (C) => { if (C.cheia && C.alternarCheia) tente(() => C.alternarCheia()); C.darFoco('principal'); if (C.pausaPrincipal()) C.fechar(); } });
  registrar({ id: 'realista', rot: '🖼️ Render realista usando a placa de vídeo', para: true, ativo: () => { const E = V3() && V3()._engine; return E && E._rr297Render ? E : null; }, orfao: () => !(window.RenderRealista && RenderRealista.sessao),
    soltar: (E) => { tente(() => RenderRealista.parar()); if (E._rr297Render) { E.render = E._rr297Render; delete E._rr297Render; } const a = document.getElementById('rr297-aviso'); if (a) a.remove(); } });
  registrar({ id: 'semfoco', rot: '🪟 "Com a janela fora de foco: sem desenhar" (Configurações 3D › Desempenho)', para: true, ativo: () => { const c = tente(() => V3()._engine._config, null); return c && c.fpsSemFoco3D === 'pausar' && !document.hasFocus() ? c : null; }, soltar: (c) => { tente(() => window.focus()); if (!document.hasFocus()) { c.fpsSemFoco3D = 'normal'; tente(() => MapConfig.set({ fpsSemFoco3D: 'normal' })); } } });
  /* a placa de vídeo pode descartar o 3D (memória cheia, driver reiniciado). O navegador costuma devolver sozinho; se em 6 s não devolver, o app monta um desenhista novo e
     reabre no mesmo lugar. A extensão que pede de volta tem de ser guardada ANTES: com o contexto perdido o navegador não a entrega mais. */
  const CTX = { R: null, x: null, desde: 0, tentou: 0 };
  function contexto() {
    const R = V3() && V3()._engine && V3()._engine.renderer, gl = R && tente(() => R.getContext(), null); if (!gl) return; if (CTX.R !== R) { CTX.R = R; CTX.x = tente(() => gl.getExtension('WEBGL_lose_context'), null); CTX.desde = CTX.tentou = 0; }
    if (!gl.isContextLost()) { CTX.desde = 0; if (ag() - CTX.tentou > 60000) CTX.tentou = 0; return; } if (!CTX.desde) CTX.desde = ag(); const ha = ag() - CTX.desde;
    if (ha > 2500 && ha < 4600) tente(() => CTX.x && CTX.x.restoreContext()); else if (ha > 6000 && !CTX.tentou) { CTX.tentou = ag(); diag({ o: 'contexto de vídeo não voltou: 3D remontado' }); novoDesenhista(); }
  }
  /** joga fora o desenhista compartilhado (canvas e contexto) e abre o 3D de novo no mesmo ponto */
  async function novoDesenhista() { const v = V3(), id = v && v._map && v._map.id; if (!id || !window.App) return false; const c = Object.assign({}, v._camera); await App.closeView3D(); await espera(150); tente(() => { const R = Engine3D._sharedRenderer; Engine3D._sharedRenderer = null; if (R) R.dispose(); }); await App.openView3D(id); const n = V3()._camera; if (n) ['x', 'y', 'z', 'yaw', 'pitch'].forEach((k) => { if (Number.isFinite(c[k])) n[k] = c[k]; }); return true; }
  registrar({ id: 'contexto', rot: '💾 A placa de vídeo descartou o 3D (falta de memória)', para: true, ativo: () => { const R = V3() && V3()._engine && V3()._engine.renderer, gl = R && tente(() => R.getContext(), null); return gl && gl.isContextLost && gl.isContextLost() ? { R, gl } : null; }, soltar: () => { if (CTX.x) tente(() => CTX.x.restoreContext()); setTimeout(() => { const R = V3() && V3()._engine && V3()._engine.renderer; if (R && R.getContext().isContextLost()) novoDesenhista(); }, 1200); } });
  /* a vista está inteira debaixo de outra coisa: o app desenha 1 quadro por segundo (js/fluidez-369.js) */
  function tampa() {
    const cv = tela(), v = V3(), C = W('Cobertura369'), D = W('DesenhoDireto369'); if (!cv || !C || !D || D.eng === v._engine || !C.ligado() || !D.pularCobertos() || !C.coberto(cv)) return null;
    const r = cv.getBoundingClientRect(), cont = v._container, conta = new Map(); let melhor = null, n = 0;
    for (let i = 1; i < 6; i++) for (let j = 1; j < 5; j++) { const e = document.elementsFromPoint(r.left + r.width * i / 6, r.top + r.height * j / 5).find((q) => q !== document.body && q !== document.documentElement && !cont.contains(q) && !q.contains(cont)); if (!e) continue; let t = e; while (t.parentElement && t.parentElement !== document.body && !t.parentElement.contains(cont)) t = t.parentElement; const k = (conta.get(t) || 0) + 1; conta.set(t, k); if (k > n) { n = k; melhor = t; } }
    return melhor && n >= 12 ? melhor : null;
  }
  const nomeDe = (el) => { const h = el && el.querySelector('h1,h2,h3,h4,.modal-title,[data-cab] b,header b,b'); return ((h && h.textContent) || (el && (el.getAttribute('aria-label') || el.id)) || 'uma janela').trim().slice(0, 60); };
  registrar({ id: 'coberto', rot: (el) => '🪟 "' + nomeDe(el) + '" cobre o cenário inteiro (1 quadro por segundo)', para: false, cobre: true, ativo: tampa, soltar: (el) => { fecharJanela(el); setTimeout(() => { if (tampa() === el) { el.dataset.escondido380 = '1'; el.style.setProperty('display', 'none', 'important'); } }, 400); } });
  /* — a cena anda, mas a câmera é de outro — */
  registrar({ id: 'camera', rot: '📷 "Ver através desta câmera"', vista: true, ativo: () => { const v = V3(); return v && v._fotoCamMode ? v : null; }, soltar: (v) => { v._exitFotoCameraView(); if (v._fotoCamMode) { v._fotoCamMode = null; tente(() => v._removeFotoCamOverlay()); } } });
  registrar({ id: 'voo', rot: '🛸 Voo automático da câmera', vista: true, ativo: () => { const v = V3(), C = W('CinemaTour'), F = W('FilmeConstrucao'); return (C && C.CT && C.CT.ativo) || (F && F.ativo) || (v && (v._flyToActive || v._flythroughActive)) ? { v, C, F } : null; },
    orfao: ({ v }) => (v._flyToActive && !v._flyTo) || (v._flythroughActive && !v._flythrough) || (v._flyTo && ag() - v._flyTo.t0 > 60000),
    soltar: ({ v, C, F }) => { if (C && C.CT && C.CT.ativo) C.pararControle('⏹ Parado.'); if (F && F.ativo) { const b = F.ui && F.ui.querySelector('[data-f="sair"]'); if (b) b.click(); else F.ativo = false; } if (v._flythroughActive) { if (v._flythrough) v._cancelFlythrough(); v._flythroughActive = false; } if (v._flyToActive) { if (v._flyTo) tente(() => v._finishFlyTo()); v._flyToActive = false; v._flyTo = null; } } });
  registrar({ id: 'imersao', rot: '🖥️ Usando um computador do cenário', vista: true, ativo: () => { const P = W('PCImersao'); return P && P.ativa ? P : null; }, orfao: (P) => !P._im && !P._cine, soltar: (P) => { tente(() => P.sair()); setTimeout(() => { if (P.ativa && !P._cine && (!P._im || P._im.fase === 'voltando')) { P._im = null; P.ativa = false; } }, 1500); } });
  registrar({ id: 'foco3d', rot: '🔎 Câmera focada num objeto', vista: true, ativo: () => { const F = W('Foco3D'); return F && F.ativo ? F : null; }, soltar: (F) => { F.sair(); setTimeout(() => { if (F._saindo && !F._anim) F._saindo = false; }, 1500); } });
  registrar({ id: 'modelador', rot: '🧊 Modelador 3D aberto', vista: true, ativo: () => { const D = W('Modeler3D'); return D && D.isActive && D.isActive() ? D : null; }, soltar: (D) => D.exit() });   /* sair grava o que foi modelado */
  const FORA = /^(ferramenta3d|edicao3d|vertices3d|mao|planta3d|camera-foto|voo|filme|pc|foco|dividir|medir|rota-calha|dutos|eletrocalha|cabo-|grua|carga-rede|sifao|pcmao|trilho|rede-passaros)/;
  registrar({ id: 'modo', rot: (a) => tente(() => a.m.nome(a.c), a.m.rot), ativo: () => { const X = W('Modos378'), id = X && tente(() => X.atual(), null); if (!id || FORA.test(id)) return null; const m = X.MODOS.find((x) => x.id === id), c = m && tente(() => m.ativo(), null); return c && !(m.onde === '2d') ? { m, c } : null; }, soltar: ({ m, c }) => { const s = m.sair && m.sair(c); if (s && s.a) s.a(); else if (s && s.k) Modos378.bater(s.k); } });

  const motivos = () => { if (!aberto()) return []; const out = []; M.forEach((m) => { const a = tente(() => m.ativo(), null); if (a) out.push({ id: m.id, rot: typeof m.rot === 'function' ? m.rot(a) : m.rot, para: !!m.para, cobre: !!m.cobre, vista: !!m.vista, a, m }); }); return out; };

  /* ═════════ o laço ═════════ */
  /** laço vivo = o número do quadro pedido muda (inclusive nas pausas, que também pedem o quadro seguinte) */
  const pedido = (v) => (v._loopHandle || 0) + '|' + (v._rafPausa329 || 0);
  function religar() { const v = V3(); if (!v || !v._running) return; LACO.morto = false; LACO.h = null; v._lastT = ag(); v._loopHandle = requestAnimationFrame((t) => v._loop(t)); }
  const desenhado = () => { const v = V3(), E = v && v._engine; return E ? (E.__ultDesenho369 || 0) + (v._quadros380 || 0) : 0; };
  let ultReligado = -1e9, falhaUlt = null, avisado = 0;
  const E380 = { religados: 0, soltos: 0, falhas: 0, ultima: null };
  function vigia() {
    const v = V3(); contexto(); LACO.ping++; if (!aberto() || document.hidden) { LACO.h = null; LACO.morto = false; return; }
    const h = pedido(v), t = ag(); if (h !== LACO.h) { LACO.h = h; LACO.t = t; LACO.morto = false; }
    /* 2,5 s sem pedir quadro com a página respondendo (o quadro longo segura a página inteira, e este relógio junto): o laço morreu */
    else if (t - LACO.t > 2500 && LACO.quadroOk) { LACO.morto = true; if (t - ultReligado > 1500) { ultReligado = t; E380.religados++; diag({ o: 'laço parado: religado', ha: Math.round(t - LACO.t) + ' ms', falha: E380.ultima, motivos: motivos().map((x) => x.id) }); religar(); } }
    LACO.quadroOk = false; requestAnimationFrame(() => { LACO.quadroOk = true; });
    motivos().forEach((x) => { const m = x.m; if (!m.orfao || m.id === 'laco' || !tente(() => m.orfao(x.a), false)) { m._orf = 0; return; } m._orf = (m._orf || 0) + 1; if (m._orf >= 3) { m._orf = 0; E380.soltos++; diag({ o: 'marca solta sozinha', motivo: m.id, rotulo: x.rot }); tente(() => m.soltar(x.a)); } });
    /* posição que deixou de ser número (uma conta dividida por zero basta): nada mais aparece, e nenhuma tecla traz de volta. Volta para o último lugar bom */
    const c = v._camera; if (c && ['x', 'y', 'z', 'yaw', 'pitch'].every((k) => Number.isFinite(c[k]))) v._poseBoa380 = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch };
    const M3 = W('Engine3D'); if (M3 && !M3.apresentacaoRapida && M3._rapidaFalhou380 && ag() - M3._rapidaFalhou380 > 4000) { M3._rapidaFalhou380 = 0; M3.apresentacaoRapida = true; diag({ o: 'desenho rápido religado' }); }
    aviso();
  }

  /** View3D._loop chama quando a posição da câmera deixou de ser um número */
  function pose() {
    const v = V3(), c = v && v._camera; if (!c) return; if (!v._poseBoa380) v._poseBoa380 = { x: 0, y: v.EYE_HEIGHT || 1.6, z: 0, yaw: 0, pitch: 0 };
    diag({ o: 'câmera sem posição válida: devolvida ao último lugar bom', era: [c.x, c.y, c.z, c.yaw, c.pitch].map(String).join(' ') }); Object.assign(c, v._poseBoa380); if (v._vel) ['x', 'y', 'z'].forEach((k) => { if (!Number.isFinite(v._vel[k])) v._vel[k] = 0; }); E380.poses = (E380.poses || 0) + 1;
  }

  /* ═════════ quem está falhando ═════════ */
  /** Um objeto com defeito (geometria, textura ou função própria) derruba o desenho INTEIRO: a biblioteca para no primeiro erro e nada mais é pintado. Procura quem é,
   *  dividindo a cena ao meio até sobrar um (cada tentativa desenha num quadradinho de 16 × 16 pontos), esconde só ele e diz o nome. */
  const nomeObj = (o) => { for (let q = o; q; q = q.parent) { const r = q.userData && ((q.userData.pick && q.userData.pick.ref) || q.userData.obj || q.userData.ref); if (r && typeof r === 'object' && (r.nome || r.tipo)) return { nome: r.nome || r.tipo, tipo: r.tipo, id: r.id }; } return { nome: o.name || o.type || 'peça sem nome' }; };
  let rtMini = null;
  function culpado() {
    const v = V3(), E = v && v._engine, R = E && E.renderer, T = E && E.THREE; if (!R || !T || !E.scene || !E.camera3) return null;
    rtMini = rtMini || new T.WebGLRenderTarget(16, 16); const antes = tente(() => R.getRenderTarget(), null), t0 = ag(); let vezes = 0;
    const falhaCom = () => { vezes++; try { R.setRenderTarget(rtMini); R.render(E.scene, E.camera3); return null; } catch (e) { return e || true; } };
    if (!falhaCom()) { tente(() => R.setRenderTarget(antes)); return null; }   /* o desenho em si está bom: o erro é de outro passo */
    const L = []; (function anda(o) { if (!o.visible) return; if (o.isMesh || o.isLine || o.isPoints || o.isSprite) L.push([o, o.layers.mask]); for (const f of o.children) anda(f); })(E.scene);
    const achados = [], so = (a, b) => { for (let i = 0; i < L.length; i++) L[i][0].layers.mask = i >= a && i < b ? L[i][1] : 0; };
    const busca = (a, b) => { if (achados.length >= 6 || vezes > 90 || ag() - t0 > 4000) return; so(a, b); if (!falhaCom()) return; if (b - a === 1) { achados.push(L[a][0]); return; } const m = (a + b) >> 1; busca(a, m); busca(m, b); };
    so(0, 0); const semNinguem = falhaCom(); if (!semNinguem) busca(0, L.length); L.forEach(([o, m]) => { o.layers.mask = m; }); tente(() => R.setRenderTarget(antes));
    const nomes = achados.map((o) => { o.visible = false; o.userData.escondido380 = true; return nomeObj(o); }); E380.escondidos = (E380.escondidos || 0) + nomes.length;
    diag({ o: 'objeto com defeito no desenho', achados: nomes, desenhos: vezes, ms: Math.round(ag() - t0), semNinguem: semNinguem ? String(semNinguem.message || semNinguem).slice(0, 120) : undefined });
    if (nomes.length && !W('Engine3D').apresentacaoRapida && Engine3D._rapidaFalhou380) { Engine3D._rapidaFalhou380 = 0; Engine3D.apresentacaoRapida = true; }
    return nomes;
  }
  /** Um passo de atualização com defeito (portas, relógio, luzes...) impedia o quadro de chegar ao desenho. O nome sai da pilha do erro; a função passa a ser chamada com
   *  proteção: a cada falha espera 5, 10, 20... até 120 s antes de tentar outra vez. Só entram funções de atualizar, nunca as de desenhar (sem desenho, a tela é que pararia). */
  const PASSO = /^_?(update|tick|atualiz|before|after|sync|mede|anima)/i, PROTEGIDAS = new Map();
  function isolar(e) {
    const v = V3(), E = v && v._engine, donos = [['View3D', v], ['Engine3D', E]], pilha = String((e && e.stack) || '').split('\n').map((s) => { const m = /at (?:new )?(?:([\w$]+)\.)?([\w$]+)(?: \[as ([\w$]+)\])? \(/.exec(s); return m && { dono: m[1], n: m[3] || m[2] }; }).filter(Boolean);
    for (const p of pilha) {
      if (!PASSO.test(p.n) || p.n === '_update') continue; let alvo = donos.find(([, d]) => d && typeof d[p.n] === 'function');
      if (!alvo && p.dono && p.dono !== 'Object') { const g = W(p.dono); if (g && typeof g[p.n] === 'function') alvo = [p.dono, g]; }
      if (!alvo && p.dono === 'Object') { const k = Object.keys(window).find((k) => /^[A-Z]/.test(k) && tente(() => window[k] && typeof window[k] === 'object' && Object.prototype.hasOwnProperty.call(window[k], p.n) && typeof window[k][p.n] === 'function', false)); if (k) alvo = [k, window[k]]; }
      if (!alvo) continue; const [nome, d] = alvo, chave = nome + '.' + p.n; if (PROTEGIDAS.has(chave) && d[p.n].__protegida380) continue;
      const f = d[p.n], st = { n: 0, ate: 0 }; PROTEGIDAS.set(chave, st); const g = function (...a) { if (ag() < st.ate) return undefined; try { const r = f.apply(this, a); st.n = Math.max(0, st.n - 0.002); return r; } catch (er) { st.ate = ag() + Math.min(120000, 5000 * 2 ** Math.floor(st.n)); st.n++; E380.ultima = String((er && er.message) || er).slice(0, 160) + ' · ' + chave; return undefined; } }; g.__protegida380 = true; d[p.n] = g;
      E380.protegidas = [...PROTEGIDAS.keys()]; diag({ o: 'passo com erro protegido', passo: chave, erro: String((e && e.message) || e).slice(0, 160) }); return chave;
    }
    return null;
  }

  /* ═════════ erro no meio do quadro ═════════ */
  /** View3D._loop chama aqui (n = quadros seguidos com erro) */
  function falha(e, n) {
    const msg = String((e && e.message) || e).slice(0, 200), onde = String((e && e.stack) || '').split('\n').slice(1, 5).map((s) => s.trim().replace(/https?:\/\/[^/]+\/|file:\/\/\/.*?\/js\//g, 'js/').slice(0, 110));
    E380.falhas++; const novo = !falhaUlt || falhaUlt.msg !== msg; if (novo) falhaUlt = { msg, onde, t: ag(), vezes: 0 }; falhaUlt.vezes++; E380.ultima = msg + ' · ' + (onde[0] || '');
    if (novo) { console.error('[Ver em 3D] erro num quadro (o laço segue):', e); diag({ o: 'erro num quadro', erro: msg, onde, motivos: motivos().map((x) => x.id) }); }
    if (n === 3 || n === 14 || n === 60) { const c = tente(culpado, null); if (c && c.length) { avisar('⚠️ ' + (c.length > 1 ? c.length + ' objetos têm defeito no desenho e foram escondidos' : '"' + c[0].nome + '" tem um defeito no desenho e foi escondido') + ' para o 3D continuar.'); return; } const p = tente(() => isolar(e), null); if (p) return; }
    if (n === 8) { const L = motivos().filter((x) => x.vista); if (L.length) { L.forEach((x) => tente(() => x.m.soltar(x.a))); diag({ o: 'erro repetido: saiu de', motivos: L.map((x) => x.id) }); avisar('⚠️ O 3D encontrou um erro e saiu de ' + L.map((x) => x.rot).join(', ') + ' para continuar.'); } else avisar('⚠️ O 3D encontrou um erro num quadro e continua tentando. Se algo parou, use ⚡ Desempenho › 🔓 Destravar o 3D.'); }
    else if (n === 40) { tente(() => { const D = W('DesenhoDireto369'); if (D) { D.ligado = () => false; } }); diag({ o: 'erro repetido: desenho direto desligado nesta sessão' }); }
    else if (n === 90) { tente(() => V3()._rebuildScene()); diag({ o: 'erro repetido: cena refeita' }); }
    else if (n === 260) { avisar('❌ O mesmo erro se repete no 3D: ' + msg + '. Abra ⚡ Desempenho › 🔓 Destravar o 3D para reabrir no mesmo lugar.'); }
  }
  const avisar = (m) => { const t = ag(); if (t - avisado < 12000) return; avisado = t; toast(m, { type: 'warn', duration: 7000 }); };

  /* ═════════ destravar ═════════ */
  let fazendo = null;
  function soltarTeclas() { const v = V3(); if (v && v._keys) Object.keys(v._keys).forEach((k) => { v._keys[k] = false; }); const a = document.activeElement; if (a && a !== document.body && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && !(a.closest && a.closest('.desemp354'))) tente(() => a.blur()); if (v) { v._pointerDrag = null; v._camTransition = null; } }
  /** a pilha de janelas temporárias que ficou por cima do 3D (menos a ⚡ Desempenho, de onde o botão foi apertado) */
  function fecharPilha() { const J = W('JanelasEsc374'), nomes = []; if (!J) return nomes; const fora = document.querySelector('.desemp354'); for (let i = 0; i < 14; i++) { const d0 = fora && fora.style.display; if (fora) fora.style.display = 'none'; let c = null; try { c = J.topo(); } finally { if (fora) fora.style.display = d0; } if (!c || nomes.ult === c.el) break; nomes.ult = c.el; nomes.push(nomeDe(c.el)); tente(() => J.fechar(c)); } return nomes; }
  const voltou = async (ms) => { const a = desenhado(), t0 = ag(); while (ag() - t0 < ms) { await espera(60); if (desenhado() > a + 1) return ag() - t0; } return 0; };
  function destravar(op) {
    if (fazendo) return fazendo;
    if (!aberto()) { toast('Abra o Ver em 3D: não há cenário 3D para destravar.', { type: 'warn' }); return Promise.resolve({ ok: false, feito: [] }); }
    return (fazendo = (async () => {
      const L = motivos(), feito = [], so = op && op.so; const para = L.filter((x) => x.para || x.cobre), vista = L.filter((x) => x.vista), resto = L.filter((x) => !x.para && !x.cobre && !x.vista);
      /* o veículo, o banco e os outros modos em que o personagem está só são deixados quando nada mais segura o 3D (ou quando a pessoa escolhe na lista) */
      const alvo = so ? L.filter((x) => x.id === so) : para.length || vista.length ? para.concat(vista) : resto;
      alvo.forEach((x) => { try { x.m.soltar(x.a); feito.push(x.rot); } catch (e) { console.warn('[destravar380]', x.id, e); } });
      if (!so) { const j = fecharPilha(); j.forEach((n) => { if (!feito.some((f) => f.indexOf(n) >= 0)) feito.push('🪟 ' + n); }); soltarTeclas(); }
      tente(() => Config3D370.acordar(1500)); let ms = await voltou(1800);
      if (!ms) { religar(); ms = await voltou(1500); }
      /* ainda parado: quem não saiu pelo caminho normal tem a marca trocada à força */
      if (!ms) { motivos().filter((x) => x.para).forEach((x) => { tente(() => x.m.soltar(x.a)); if (tente(() => x.m.ativo(), null)) { const E = V3()._engine; if (x.id === 'compilar' || x.id === 'corte') delete E._pularDesenho; if (x.id === 'config3d') tente(() => { (x.a.closest('.modal-backdrop') || x.a).remove(); }); if (x.id === 'catalogo' && x.a.o) x.a.o.remove(); } }); religar(); ms = await voltou(1500); }
      const cv = tela(); if (cv && cv.focus && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.desemp354'))) tente(() => cv.focus({ preventScroll: true }));
      const r = { ok: !!ms, ms: Math.round(ms), feito, reabrir: !ms }; diag({ o: 'botão destravar', resultado: r, falha: E380.ultima }); fazendo = null; aviso(); return r;
    })().catch((e) => { fazendo = null; return { ok: false, feito: [], erro: String(e) }; }));
  }
  /** último recurso: fecha e abre o 3D no mesmo lugar, olhando para o mesmo lado */
  async function reabrir() {
    const v = V3(), id = v && v._map && v._map.id, c = v && v._camera && Object.assign({}, v._camera); if (!id || !window.App) return false;
    await App.closeView3D(); await espera(120); await App.openView3D(id); const n = V3()._camera; if (c && n) ['x', 'y', 'z', 'yaw', 'pitch'].forEach((k) => { if (Number.isFinite(c[k])) n[k] = c[k]; });
    diag({ o: 'reaberto no mesmo lugar' }); return true;
  }
  const texto = (r) => (r.ok ? '🔓 O 3D voltou a se mover' + (r.feito.length ? '. Desfeito: ' + r.feito.join(' · ') : ' (nada o estava segurando; teclas e mouse foram soltos)') : '⚠️ O 3D ainda não respondeu' + (r.feito.length ? ' (desfeito: ' + r.feito.join(' · ') + ')' : '') + '. Use "Reabrir no mesmo lugar".');
  async function botao() { const r = await destravar(); toast(texto(r), { type: r.ok ? 'ok' : 'warn', duration: 6500 }); return r; }

  /* ═════════ o estado, em palavras (janela ⚡ Desempenho e aviso sobre o cenário) ═════════ */
  let qA = 0, qT = 0, fps = 0;
  function estado() {
    if (!aberto()) return { ic: '⚪', txt: 'O Ver em 3D está fechado.', L: [], fechado: true };
    const L = motivos(), t = ag(), E = V3()._engine, n = E.renderer ? E.renderer.info.render.frame : 0; if (t - qT > 900) { fps = qT ? Math.max(0, (V3()._quadros380 || 0) - qA) * 1000 / (t - qT) : 0; qA = V3()._quadros380 || 0; qT = t; }
    const par = L.filter((x) => x.para); if (par.length) return { ic: '⏸', txt: 'O cenário está parado.', L, parado: true, n };
    if (fps > 0 && fps < 1.5) return { ic: '🟠', txt: 'O 3D anda, mas muito devagar (' + fps.toFixed(1).replace('.', ',') + ' quadro por segundo).', L, lento: true, n };
    return { ic: '🟢', txt: 'O 3D está se movendo' + (fps ? ' (' + Math.round(fps) + ' quadros por segundo)' : '') + '.', L, n };
  }
  /** monta e mantém a parte "🔓 Destravar o 3D" da janela ⚡ Desempenho (js/desempenho-rapido-354.js) */
  function secao(b) {
    b.innerHTML = '<div class="t375" data-d380="est"></div><div data-d380="lista" style="display:flex;flex-direction:column;gap:4px"></div><div class="bts375"><button type="button" class="btn sm" data-d380="ir" title="Fecha as janelas e sai dos modos que estão segurando o cenário, solta teclas e mouse e religa o desenho (Ctrl+Shift+L)">🔓 Destravar o 3D</button><button type="button" class="btn sm secondary" data-d380="reabrir" title="Fecha e abre o Ver em 3D, voltando ao mesmo ponto e à mesma direção">🔄 Reabrir no mesmo lugar</button></div><div class="t375" data-d380="res" role="status"></div>';
    const q = (k) => b.querySelector('[data-d380="' + k + '"]'); let sig = '';
    b.addEventListener('click', async (e) => {
      const x = e.target.closest('button[data-d380],button[data-solta380]'); if (!x) return; const res = q('res'); x.disabled = true;
      if (x.dataset.solta380) { const r = await destravar({ so: x.dataset.solta380 }); res.textContent = texto(r); }
      else if (x.dataset.d380 === 'ir') { res.textContent = 'Destravando…'; const r = await destravar(); res.textContent = texto(r); }
      else if (x.dataset.d380 === 'reabrir') { res.textContent = 'Reabrindo…'; const ok = await reabrir(); res.textContent = ok ? '🔄 Ver em 3D reaberto no mesmo lugar.' : 'Não há mapa aberto no 3D.'; }
      x.disabled = false; pintar();
    });
    function pintar() {
      const s = estado(), h = s.ic + ' ' + s.txt + (E380.ultima && falhaUlt && ag() - falhaUlt.t < 60000 ? ' Último erro: ' + falhaUlt.msg : ''); const el = q('est'); if (el.textContent !== h) el.textContent = h;
      const g = s.L.map((x) => x.id + x.rot).join('|') + (s.lento ? 'L' : ''); if (g !== sig) { sig = g; q('lista').innerHTML = s.L.map((x) => '<div style="display:flex;gap:6px;align-items:center;font-size:12px"><span style="flex:1">' + esc(x.rot) + '</span><button type="button" class="btn sm secondary" data-solta380="' + x.id + '" title="Desfaz só este">Soltar</button></div>').join('') + (s.lento ? '<span class="t375">Isto é peso do cenário, não travamento: use os cartões prontos ou o Modo leve, logo abaixo.</span>' : ''); }
      q('ir').disabled = q('reabrir').disabled = !!s.fechado || !!fazendo;
    }
    pintar(); const iv = setInterval(() => { if (!b.isConnected) { clearInterval(iv); return; } pintar(); }, 700);
  }

  /* ═════════ aviso sobre o cenário parado ═════════ */
  let chip = null, desde = 0;
  const retangulos = () => [...document.querySelectorAll('.mapconfig-sheet,.comp354,.visaoCorte,.desemp354,.modal-sheet')].filter(visivel).map((e) => e.getBoundingClientRect());
  function aviso() {
    const L = motivos().filter((x) => x.para && !x.cobre), t = ag(); if (!L.length || fazendo) { desde = 0; if (chip) { chip.remove(); chip = null; } return; } if (!desde) desde = t; if (t - desde < 1900) return;
    if (!chip) { chip = document.createElement('div'); chip.id = 'parado380'; chip.dataset.janela374 = 'persistente'; chip.setAttribute('role', 'status'); chip.style.cssText = 'position:fixed;z-index:2147482950;display:flex;gap:8px;align-items:center;max-width:min(560px,calc(100vw - 24px));padding:6px 10px;border-radius:10px;border:1px solid rgba(250,204,21,.65);background:rgba(20,22,26,.95);color:#f8fafc;font:500 12.5px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.45)'; chip.innerHTML = '<span data-t></span><button type="button" class="btn sm" style="white-space:nowrap;min-height:0;padding:3px 9px;font-size:12px" title="Fecha o que está segurando o cenário (Ctrl+Shift+L)">🔓 Destravar</button>'; chip.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); botao(); }); ['pointerdown', 'mousedown', 'dblclick', 'wheel'].forEach((n) => chip.addEventListener(n, (e) => e.stopPropagation())); document.body.appendChild(chip); }
    const s = '⏸ Cenário parado: ' + L[0].rot, el = chip.querySelector('[data-t]'); if (el.textContent !== s) el.textContent = s;
    const c = tela(); if (!c) return; const r = c.getBoundingClientRect(), w = chip.offsetWidth, h = chip.offsetHeight, R = retangulos(), bate = (x, y) => R.some((q) => x < q.right + 4 && x + w > q.left - 4 && y < q.bottom + 4 && y + h > q.top - 4);
    const X = [r.left + (r.width - w) / 2, r.left + 12, r.right - w - 12], Y = [r.top + 62, r.bottom - h - 90, r.top + r.height / 2]; let p = [X[0], Y[0]]; achou: for (const y of Y) for (const x of X) if (x >= 0 && y >= 0 && !bate(x, y)) { p = [x, y]; break achou; }
    const lx = Math.round(Math.max(6, p[0])) + 'px', ty = Math.round(Math.max(6, p[1])) + 'px'; if (chip.style.left !== lx) chip.style.left = lx; if (chip.style.top !== ty) chip.style.top = ty;
  }

  window.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === 'KeyL' && aberto()) { e.preventDefault(); e.stopImmediatePropagation(); botao(); } }, true);
  setInterval(() => tente(vigia), 1000);
  window.Destravar380 = { registrar, motivos, destravar, botao, reabrir, falha, pose, estado, secao, religar, vigia, numeros: E380, MOTIVOS: M };
})();
