/* ============================================================================================================================================
 * js/planta-janela-3d.js — [349ª rodada] JANELA DE CONTROLES DA "🗺️ PLANTA" DO "VER EM 3D" (window.PlantaJanela349)
 *
 * Pedido literal: "Deve haver uma pequena janela flutuante com alguns controles expeciais como poder selecionar para visualizar o 1º andar
 * (assim os andares acima desaparecem, inclusive pisos ou tetos, objetivando-se ver as salas, ficando as paredes, portas, janelas, mobília e
 * demais objetos) ou outros andares (de acordo com a altura configurada nas 'configurações 2D' para o andar no app). [...] Um dos controles é
 * definir o andar pelo que está nas 'configurações 2D' (o valor definido lá) ou usar um raycaster vertical (perpendicular ao chão), podendo
 * reposicionar esta linha do raio para onde se deseja usar como referência para variação de altura entre um andar e outro. [...] O valor
 * obtido pelo raycaster deve aparecer no andar atual (altura do andar e altura em relação ao chão pela parte de baixo do andar. Se for um
 * último andar, não tendo um teto ou piso de referência acima, então, poderá se usar o definido no app ou uma médio dos demais opcionalmente.
 * Por padrão, deve ser uma média arredondada dos demais para não gerar números como '33.00000000001', mas sim '33.00'). Outro dos controles
 * deve ser quanto as configurações de renderzação. Deve haver um modo especial para esta vista top-down. Deve se poder ver, por exemplo, bem
 * afastado, sem gerar neblina e sem cortar. Tudo deve ser opcional [...]. Aqueles controles que tem no mapa 2D (no canto inferior direito,
 * são 5 botões) devem ser copiados nesse modo de visualização. Assim, será possível girar o mapa todo. Outros controles, são aqueles que tem
 * no 'Modo simples' na aba 'Mapa', na seção 'MOSTRAR', todos os checkboxes. [...] O zoom deve aproximar bastante. Se um andar estiver
 * selecionado, em vez de todos, então, o zoom fica limitado àquele andar, mas também com bastante profundidade de zoom para quele andar."
 *
 * Causa: a Planta do "Ver em 3D" só cortava no andar em que a câmera estava (pela altura fixa das Configurações 2D), sem escolha de andar,
 * sem giro, com a neblina e a distância de renderização do modo de andar, e com zoom de 3 a 300 m.
 *
 * O que faz: ao ligar a Planta abre a janela "🗺️ Planta" (pode ser fechada; "🗺️ Controles" no canto reabre):
 *   • ANDAR — "Todos" (sem corte) ou cada andar. O corte fica a "Corte a … m do piso" (padrão 2,20 m: some laje, forro, vigas e o que está
 *     acima; ficam paredes, portas, janelas e mobília). Com um andar escolhido o zoom vai até 0,5 m do piso DAQUELE andar.
 *   • DE ONDE VÊM OS ANDARES — "Configurações 2D" (altura do andar de lá, igual para todos) ou "Raio vertical": um raio de cima para baixo
 *     no ponto escolhido ("📍 Reposicionar" e clique no mapa) bate nos pisos/lajes do cenário; cada batida é o piso de um andar. A tabela
 *     mostra, de cada andar, a altura do piso em relação ao chão e a altura do andar (até o piso de cima). Último andar: média
 *     arredondada dos outros (padrão) ou o valor das Configurações 2D. O ponto do raio fica guardado no mapa.
 *   • GIRAR — os 5 botões do mapa 2D: 🧭 norte para cima, 🧲 encaixe do giro (15°), ↺, ↻ e "girar arrastando".
 *   • ZOOM — ＋ / − / enquadrar tudo (a roda do mouse aproxima no ponto do cursor).
 *   • RENDERIZAÇÃO — "Especial da planta" (sem neblina, distância acompanhando o zoom, opcional "todos os objetos mesmo de longe") ou
 *     "As das Configurações 3D". A oclusão por cômodos fica desligada enquanto a Planta está ligada (de cima se vê por cima das paredes).
 *   • MOSTRAR — as mesmas caixas de "👁️ Mostrar" (mesmos dados: mostrarTipos348).
 *   • 🖧 Dispositivos — abre a lista de dispositivos do próprio "Ver em 3D" (js/dispositivos-3d.js).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.PlantaJanela349) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const opc = () => Object.assign({ fonte: 'config', ultimo: 'media', corteAlt: 2.2, render: 'especial', semNeblina: true, semDist: true, tudo: false, snap: false }, cfg().planta349 || {});
  const gravarOpc = (o) => { try { return MapConfig.set({ planta349: Object.assign({}, cfg().planta349 || {}, o) }); } catch (e) { return null; } };
  const V3 = () => window.View3D, P = () => window.Planta3D347;
  const n2 = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  const nomeAndar = (i) => (i === 0 ? 'Térreo' : (i + 1) + 'º piso');
  let J = null, S = { niveis: [], sel: -1, pegando: false }, chip = null;

  /* ── de onde vêm os andares ── */
  function altCfg() { const V = V3(); return +(V && V._map && V._map.alturaPiso) || +cfg().alturaAndarM || 2.8; }
  function topoParedes() { const m = V3() && V3()._map; let y = 0; ((m && m.walls) || []).forEach((w) => { y = Math.max(y, (+w.elevacaoBase || +w.elevacao || 0) + (+w.piso || 0) * altCfg() + (+w.height || 2.8)); }); return y || altCfg(); }
  function niveisConfig() { const a = altCfg(), n = Math.max(1, Math.min(60, Math.ceil((topoParedes() - 0.3) / a))), L = []; for (let i = 0; i < n; i++) L.push({ base: i * a, altura: a, de: 'cfg' }); return L; }
  /* raio vertical: de cima para baixo no ponto (x, z); devolve as cotas (m) das faces de cima de pisos/lajes/chão que ele atravessa */
  function batidas(x, z) {
    const V = V3(), E = V && V._engine, T = E && (E.THREE || window.THREE); if (!E || !T || !E._group) return [];
    const rc = new T.Raycaster(new T.Vector3(x, 3000, z), new T.Vector3(0, -1, 0), 0, 6000); try { rc.layers.enableAll(); } catch (e) { /* ignora */ }
    const M = window.MostrarTipos348, catTipo = (t) => { const s = String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return /^(piso|laje|calcada|patamar)/.test(s) ? 'piso' : 'outro'; };
    const poolCat = new Map(); const pools = E._instancedPools || {}; Object.keys(pools).forEach((k) => { const p = pools[k]; if (p && p.mesh) poolCat.set(p.mesh, catTipo(p.tipo)); });
    const cat = (o) => { for (let n = o; n; n = n.parent) { if (poolCat.has(n)) return poolCat.get(n); const c = M && M.categoria ? M.categoria(n) : null; if (c) return c; if (n === E._group) break; } return null; };
    const alvos = [E._group]; if (E._floorMesh && !alvos.some((a) => { let p = E._floorMesh; while (p) { if (p === a) return true; p = p.parent; } return false; })) alvos.push(E._floorMesh);
    let hits = []; try { hits = rc.intersectObjects(alvos, true); } catch (e) { hits = []; }
    const nrm = new T.Vector3(), certos = [], duvida = [];
    hits.forEach((h) => {
      if (!h.face || !h.object || h.object.isLine || h.object.isSprite) return;
      nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (nrm.y < 0.5) return;   /* só faces viradas para cima */
      const c = cat(h.object); if (c === 'piso' || c === 'chao') certos.push(h.point.y); else if (c == null) duvida.push(h.point.y);   /* sem dono (peça assada): só conta se não houver piso identificado */
    });
    const ys = (certos.some((y) => y > 0.6) ? certos : certos.concat(duvida)).sort((a, b) => a - b), out = [];
    ys.forEach((y) => { const u = out.length - 1; if (u >= 0 && y - out[u] < 0.6) out[u] = Math.max(out[u], y); else out.push(y); });   /* camadas do mesmo piso (contrapiso, tapete) contam uma vez */
    return out;
  }
  function niveisRaio() {
    const V = V3(), m = V && V._map, c = V && V._camera; if (!m || !c) return [];
    if (!m.plantaRaio349 || !isFinite(m.plantaRaio349.x)) m.plantaRaio349 = { x: +c.x.toFixed(2), z: +c.z.toFixed(2) };   /* 1ª vez: debaixo da câmera */
    const r = m.plantaRaio349; let ys = batidas(r.x, r.z); if (!ys.length || ys[0] > 0.6) ys = [0].concat(ys);
    const L = ys.map((y, i) => ({ base: Math.round(y * 100) / 100, altura: i < ys.length - 1 ? Math.round((ys[i + 1] - y) * 100) / 100 : 0, de: 'raio' }));
    const u = L[L.length - 1], outros = L.slice(0, -1);
    if (opc().ultimo === 'cfg' || !outros.length) { u.altura = Math.round(altCfg() * 100) / 100; u.de = 'cfg'; }
    else { u.altura = Math.round(outros.reduce((s, a) => s + a.altura, 0) / outros.length * 100) / 100; u.de = 'media'; }   /* "média arredondada dos demais" */
    return L;
  }
  function recalcular() { S.niveis = opc().fonte === 'raio' ? niveisRaio() : niveisConfig(); if (S.sel >= S.niveis.length) S.sel = S.niveis.length - 1; marcaRaio(); }
  function andarDoY(y) { let i = 0; S.niveis.forEach((n, k) => { if (y >= n.base - 0.3) i = k; }); return i; }

  /* ── aplicar o andar escolhido (corte + limites do zoom) ── */
  function aplicarAndar(manterAltura) {
    const p = P(), e = p && p.estado(), V = V3(), c = V && V._camera; if (!e || !c) return;
    const hAntes = Math.max(0.5, c.y - (e.base || 0)), o = opc(), hMax = o.render !== 'config' && o.semDist !== false ? 3000 : 600;
    if (S.sel < 0 || !S.niveis[S.sel]) p.definir({ corte: null, base: 0, hMin: 0.5, hMax, y: manterAltura === false ? c.y : hAntes });
    else { const n = S.niveis[S.sel], alt = n.altura > 0.6 ? Math.min(+o.corteAlt || 2.2, n.altura - 0.3) : (+o.corteAlt || 2.2); p.definir({ corte: n.base + Math.max(0.3, alt), base: n.base, hMin: 0.5, hMax, y: n.base + hAntes }); }
    render();
  }
  /* [378ª] "Todos" mostra o prédio inteiro, com telhado: a vista sobe para cima dele. CAUSA de aparecer uma laje do meio num prédio alto: a câmera continuava
     a uns 20 m do chão, dentro do prédio */
  function porCima() { const p = P(), e = p && p.estado(), V = V3(), c = V && V._camera, u = S.niveis[S.niveis.length - 1]; if (!e || !c || !u) return; const y = u.base + u.altura + 20; if (c.y < y - 12) { p.definir({ y }); render(); } }
  /* ── renderização especial ── */
  let renderAplicado = false, ultRd = 0;
  function render() {
    const V = V3(), E = V && V._engine, p = P(), e = p && p.estado(), c = V && V._camera; if (!E || !E.setConfig) return;
    const o = opc(), base = cfg(), quer = !!e && o.render !== 'config';
    if (!quer) { if (renderAplicado) { renderAplicado = false; ultRd = 0; E.setConfig({ renderDistance: base.renderDistance, neblina3DAtiva: base.neblina3DAtiva, chunksAtivos: base.chunksAtivos, raioChunksAtivos: base.raioChunksAtivos }); } return; }
    const cv = E.canvas || E.renderer.domElement, asp = Math.max(0.3, (cv.clientWidth || 800) / Math.max(1, cv.clientHeight || 600)), cam = E.camera3 || E.camera, fov = ((cam && cam.fov) || 60) * Math.PI / 180;
    const h = Math.max(1, c.y - (e.base || 0)), raio = h * Math.tan(fov / 2) * Math.hypot(1, asp) * 1.3 + 12;
    /* a distância acompanha o zoom em degraus (×1,5) para não reconfigurar o motor a cada toque da roda */
    let rd = +base.renderDistance || 42; if (o.semDist !== false) { const dg = Math.pow(1.5, Math.ceil(Math.log(Math.max(raio, 10)) / Math.log(1.5))); rd = Math.max(rd, dg); }
    const alvo = { renderDistance: rd, neblina3DAtiva: o.semNeblina !== false ? false : base.neblina3DAtiva, chunksAtivos: o.tudo ? false : base.chunksAtivos, raioChunksAtivos: o.semDist !== false ? Math.max(+base.raioChunksAtivos || 32, Math.round(rd)) : base.raioChunksAtivos };
    const at = E._config || {};
    if (!renderAplicado || at.renderDistance !== alvo.renderDistance || at.neblina3DAtiva !== alvo.neblina3DAtiva || at.chunksAtivos !== alvo.chunksAtivos || at.raioChunksAtivos !== alvo.raioChunksAtivos) { E.setConfig(alvo); renderAplicado = true; ultRd = rd; try { E._needsRender = true; E.requestRender && E.requestRender(); } catch (er) { /* ignora */ } }
  }
  /* a oclusão por cômodos não vale na Planta (de cima, olha-se por cima das paredes; com o zoom fundo a câmera entra num cômodo e os outros sumiam) */
  function semOclusao() {
    const E = V3() && V3()._engine; if (!E || E._semOcl349 || typeof E._updateSectorOcclusionCulling !== 'function') return; E._semOcl349 = true;
    /* [350ª] "mesmo a opção 'sem cortar por distância' estando marcada, ao ficar por volta de 100m do piso, as coisas desaparecem" — causa: os dois
     * cortes por oclusão (paredes e consulta na GPU) deixavam escondido o que tinham tirado do desenho ANTES de a Planta ligar (só paravam de
     * atualizar), e a consulta na GPU não conhece o plano de corte (as lajes e o telhado cortados ainda "tapavam" o que está embaixo). Na Planta
     * eles ficam desligados e o que estava escondido volta; o raio dos trechos ativos acompanha o zoom (sem cortar por distância). */
    const o = E._updateSectorOcclusionCulling; E._updateSectorOcclusionCulling = function () { if (P() && P().ativa) { if (window.OclusaoCena) { try { OclusaoCena.mostrarTudo(this); OclusaoCena.mostrarTudoGPU(this); } catch (e) { /* ignora */ } } return; } return o.apply(this, arguments); };
  }

  /* ── o raio: marca na tela e linha no cenário ── */
  let linha = null;
  function marcaRaio() {
    const V = V3(), E = V && V._engine, m = V && V._map, M = window.Marcas3D349, ativo = !!(P() && P().ativa) && opc().fonte === 'raio' && m && m.plantaRaio349;
    if (!ativo) { if (M) M.tirar('raio349'); if (linha && linha.parent) linha.parent.remove(linha); return; }
    const r = m.plantaRaio349, topo = S.niveis.length ? S.niveis[S.niveis.length - 1].base + S.niveis[S.niveis.length - 1].altura : altCfg();
    if (M) M.por('raio349', { x: r.x, y: S.sel >= 0 && S.niveis[S.sel] ? S.niveis[S.sel].base : topo, z: r.z, icone: '↧', rotulo: 'raio dos andares', classe: 'raio', pulsar: false });
    try {
      const T = E.THREE || window.THREE; if (!linha) { linha = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xd946ef, depthTest: false, transparent: true })); linha.renderOrder = 999; linha.frustumCulled = false; }
      linha.geometry.setFromPoints([new T.Vector3(r.x, -0.5, r.z), new T.Vector3(r.x, topo + 1.5, r.z)]); if (linha.parent !== E.scene) E.scene.add(linha);
    } catch (e) { /* ignora */ }
  }
  /* ponto do chão (na altura do piso do andar) debaixo do cursor */
  function pontoNoChao(px, py) {
    const V = V3(), E = V._engine, T = E.THREE || window.THREE, cv = (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer.domElement), q = cv.getBoundingClientRect(), cam = E.camera3 || E.camera;
    const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((px - q.left) / q.width * 2 - 1, -((py - q.top) / q.height * 2 - 1)), cam);
    const y0 = S.sel >= 0 && S.niveis[S.sel] ? S.niveis[S.sel].base : 0, o = rc.ray.origin, d = rc.ray.direction; if (Math.abs(d.y) < 1e-6) return null; const t = (y0 - o.y) / d.y; if (t <= 0) return null;
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
  document.addEventListener('mousedown', (e) => {
    if (!S.pegando || !P() || !P().ativa) return; const V = V3(), E = V && V._engine, cv = E && (E.canvas || E.renderer.domElement); if (!cv || e.target !== cv || e.button !== 0) return;
    e.stopImmediatePropagation(); e.preventDefault(); S.pegando = false;
    const p = pontoNoChao(e.clientX, e.clientY); if (!p) return;
    V._map.plantaRaio349 = { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 };
    try { if (window.DB && DB.saveMap) DB.saveMap(V._map); } catch (er) { /* ignora */ }
    recalcular(); if (S.sel >= 0) aplicarAndar(); desenhar();
    try { Utils.toast('↧ Raio em x ' + n2(p.x) + ' · z ' + n2(p.z) + ': ' + S.niveis.length + ' andar(es) encontrados.', { type: 'info', duration: 2600 }); } catch (er) { /* ignora */ }
  }, true);

  /* ── giro ── */
  const PASSO_LIVRE = 5 * Math.PI / 180, PASSO_SNAP = 15 * Math.PI / 180;
  function girar(d) { const e = P().estado(); if (!e) return; const o = opc(); let y = e.yaw + d * (o.snap ? PASSO_SNAP : PASSO_LIVRE); if (o.snap) y = Math.round(y / PASSO_SNAP) * PASSO_SNAP; P().definir({ yaw: y }); angulo(); }
  function angulo() { const e = P() && P().estado(), s = J && J.corpo.querySelector('[data-i="ang"]'); if (!e || !s) return; let g = Math.round(((e.yaw - Math.PI) * 180 / Math.PI) % 360); if (g > 180) g -= 360; if (g <= -180) g += 360; s.textContent = (g === 0 ? 'norte para cima' : 'girado ' + g + '°'); }
  function enquadrar() {
    const V = V3(), c = V._camera, E = V._engine, e = P().estado(); if (!e || !window.VerTudo3D346) return; const L = limitesPredios(V._map), cam = E.camera3 || E.camera, fov = ((cam && cam.fov) || 60) * Math.PI / 180, cv = E.canvas || E.renderer.domElement, asp = Math.max(0.3, cv.clientWidth / Math.max(1, cv.clientHeight));
    const w = L.x1 - L.x0, d = L.z1 - L.z0, t = Math.tan(fov / 2), h = Math.max(d / (2 * t), w / (2 * t * asp), 4) * 1.15;
    c.x = (L.x0 + L.x1) / 2; c.z = (L.z0 + L.z1) / 2; P().definir({ y: (e.base || 0) + h }); render();
  }
  /* o retângulo dos prédios (paredes, portas e janelas); textos e objetos soltos longe do conjunto não entram no enquadramento */
  function limitesPredios(m) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; const p = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
    (m.walls || []).forEach((w) => { p(w.x1, w.y1); p(w.x2, w.y2); }); ['portas', 'janelas'].forEach((k) => (m[k] || []).forEach((d) => p(d.x, d.y)));
    return Number.isFinite(x0) && x1 - x0 > 0.5 ? { x0, x1, z0, z1 } : VerTudo3D346.limites(m);
  }
  /* centra a Planta num ponto (usado pela lista de Dispositivos): troca de andar se preciso e aproxima se estiver muito longe */
  function irPara(x, y, z, o) {
    const p = P(), e = p && p.estado(), V = V3(), c = V && V._camera; if (!e || !c) return false; o = o || {};
    if (S.sel >= 0 && isFinite(y)) { const i = andarDoY(y + 0.2); if (i !== S.sel) { S.sel = i; aplicarAndar(); } }
    const h = c.y - (S.sel >= 0 && S.niveis[S.sel] ? S.niveis[S.sel].base : 0), f = Cam3DMath.cameraForwardFlat({ yaw: e.yaw }), desl = Math.max(0, c.y - (isFinite(y) ? y : 0)) * Math.tan(Math.PI / 2 - p.PITCH);
    c.x = x - f.x * desl; c.z = z - f.z * desl;   /* a vista é quase a pino: o ponto olhado fica um pouco à frente da câmera */
    if (o.aproximar && h > o.aproximar) p.definir({ y: c.y - (h - o.aproximar) }); else p.definir({});
    render(); desenhar(); return true;
  }

  /* ── a janela ── */
  function desenhar() {
    if (!J || !J.el.isConnected) return; const o = opc(), M = window.MostrarTipos348, oc = cfg().mostrarTipos348 || {};
    const bt = (i, t, tit) => '<button type="button" class="btn sm ' + (S.sel === i ? '' : 'secondary') + '" data-andar="' + i + '" title="' + tit + '">' + t + '</button>';
    const atual = S.sel >= 0 ? S.niveis[S.sel] : null, DE = { cfg: 'Configurações 2D', raio: 'raio', media: 'média dos demais' };
    J.corpo.innerHTML = '<div class="jLinha" style="margin:0 0 6px"><button type="button" class="btn secondary sm" data-a="mostrar" title="O mesmo botão 👁️ Mostrar das Ferramentas: janela para exibir/ocultar tipos de peças">👁️ Mostrar…</button><button type="button" class="btn secondary sm" data-a="disp" title="Lista dos dispositivos do cenário; clicar num deles centra a planta nele e o destaca">🖧 Dispositivos…</button></div>'
      + '<h4>Andar à mostra</h4><div class="jLinha">' + bt(-1, 'Todos', 'Sem corte: o prédio inteiro, com telhado') + S.niveis.map((n, i) => bt(i, nomeAndar(i), 'Piso a ' + n2(n.base) + ' m do chão · altura do andar ' + n2(n.altura) + ' m')).join('') + '</div>'
      + (atual ? '<div class="jDica" data-i="andar"><b>' + nomeAndar(S.sel) + '</b>: piso a <b>' + n2(atual.base) + ' m</b> do chão · altura do andar <b>' + n2(atual.altura) + ' m</b> (' + DE[atual.de] + ')</div>' : '<div class="jDica">Todos os andares, sem corte.</div>')
      + '<div class="jLinha"><label title="Altura do corte acima do piso do andar: o que está acima some (laje, forro, vigas e andares de cima)">Corte a <input type="number" data-o="corteAlt" min="0.3" max="20" step="0.1" value="' + (+o.corteAlt || 2.2) + '"> m do piso</label></div>'
      + '<h4>De onde vêm os andares</h4><div class="jLinha"><label><input type="radio" name="pj349f" value="config"' + (o.fonte !== 'raio' ? ' checked' : '') + '> Configurações 2D (' + n2(altCfg()) + ' m por andar)</label><label title="Um raio de cima para baixo bate nos pisos e lajes do cenário no ponto escolhido"><input type="radio" name="pj349f" value="raio"' + (o.fonte === 'raio' ? ' checked' : '') + '> Raio vertical</label></div>'
      + (o.fonte === 'raio' ? '<div class="jLinha"><button type="button" class="btn secondary sm" data-a="raio" title="Depois clique no mapa, no ponto em que o raio deve descer (onde haja piso em todos os andares)">' + (S.pegando ? '👆 clique no mapa…' : '📍 Reposicionar o raio') + '</button><span class="jDica">' + (V3()._map.plantaRaio349 ? 'x ' + n2(V3()._map.plantaRaio349.x) + ' · z ' + n2(V3()._map.plantaRaio349.z) : '') + '</span></div>'
        + '<table><tr><th>Andar</th><th class="n">Piso (m do chão)</th><th class="n">Altura do andar</th></tr>' + S.niveis.map((n, i) => '<tr><td>' + nomeAndar(i) + '</td><td class="n">' + n2(n.base) + '</td><td class="n">' + n2(n.altura) + (n.de !== 'raio' ? ' <span class="jDica">(' + (n.de === 'media' ? 'média' : 'config.') + ')</span>' : '') + '</td></tr>').join('') + '</table>'
        + '<div class="jLinha"><span class="jDica">Último andar (sem piso acima):</span><label><input type="radio" name="pj349u" value="media"' + (o.ultimo !== 'cfg' ? ' checked' : '') + '> média dos demais</label><label><input type="radio" name="pj349u" value="cfg"' + (o.ultimo === 'cfg' ? ' checked' : '') + '> valor das Configurações 2D</label></div>' : '')
      + '<h4>Girar e zoom</h4><div class="jLinha"><button type="button" class="icon-btn sm" data-a="norte" title="Norte para cima (como o mapa 2D sem giro)">🧭</button><button type="button" class="icon-btn sm' + (o.snap ? ' active' : '') + '" data-a="snap" title="Encaixe do giro em múltiplos de 15° (desligado: passos de 5° e giro livre arrastando)">🧲</button><button type="button" class="icon-btn sm" data-a="ccw" title="Girar no sentido anti-horário">↺</button><button type="button" class="icon-btn sm" data-a="cw" title="Girar no sentido horário">↻</button>'
      + '<button type="button" class="icon-btn sm' + (P().estado() && P().estado().girarArrastando ? ' active' : '') + '" data-a="arr" title="Girar arrastando: ligado, arrastar no mapa gira em volta do meio da tela (em vez de deslocar)">⟳✋</button><span class="jDica" data-i="ang"></span></div>'
      + '<div class="jLinha"><button type="button" class="icon-btn sm" data-a="mais" title="Aproximar">＋</button><button type="button" class="icon-btn sm" data-a="menos" title="Afastar">－</button><button type="button" class="btn secondary sm" data-a="tudo" title="Enquadrar o mapa inteiro">⤢ Enquadrar tudo</button><span class="jDica" data-i="alt"></span></div>'
      + '<h4>Renderização</h4><div class="jLinha"><label><input type="radio" name="pj349r" value="especial"' + (o.render !== 'config' ? ' checked' : '') + '> Especial da planta</label><label title="Neblina, distância de renderização e carregamento por distância como estão nas Configurações 3D"><input type="radio" name="pj349r" value="config"' + (o.render === 'config' ? ' checked' : '') + '> As das Configurações 3D</label></div>'
      + (o.render !== 'config' ? '<div class="jLinha"><label><input type="checkbox" data-o="semNeblina"' + (o.semNeblina !== false ? ' checked' : '') + '> sem neblina</label><label title="A distância de renderização acompanha o zoom: afastando, nada é cortado"><input type="checkbox" data-o="semDist"' + (o.semDist !== false ? ' checked' : '') + '> sem cortar por distância</label><label title="Desenha também os objetos pequenos dos trechos distantes (mais pesado)"><input type="checkbox" data-o="tudo"' + (o.tudo ? ' checked' : '') + '> todos os objetos, mesmo de longe</label></div>' : '')
      + (M ? '<h4>Mostrar</h4><div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 10px">' + M.CATS.map(([k, n]) => '<label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-m="' + k + '"' + (oc[k] === false ? '' : ' checked') + '> ' + n + '</label>').join('') + '</div>' : '');
    angulo(); altura();
  }
  function altura() { const e = P() && P().estado(), s = J && J.el.isConnected && J.corpo.querySelector('[data-i="alt"]'), c = V3() && V3()._camera; if (e && s && c) s.textContent = 'câmera a ' + n2(c.y - (e.base || 0)) + ' m do piso'; }
  function abrir() {
    const F = window.Ferr344; if (!F || !F.janela || !P() || !P().ativa) return;
    if (J && J.el.isConnected) return; if (chip) { chip.remove(); chip = null; }
    J = F.janela({ classe: 'planta349', titulo: '🗺️ Planta', sub: 'vista de cima', largura: 340, aoFechar: () => { J = null; if (P() && P().ativa) porChip(); } });
    J.el.style.left = 'auto'; J.el.style.right = '14px'; J.el.style.top = '92px'; J.el.style.transform = 'none'; J.el.style.maxHeight = 'calc(100vh - 150px)'; J.rod.remove();
    J.corpo.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.a, e = P().estado(); if (!e) return;
      if (b.dataset.andar != null) { S.sel = +b.dataset.andar; aplicarAndar(); if (S.sel < 0) porCima(); desenhar(); return; }
      if (a === 'raio') { S.pegando = !S.pegando; desenhar(); }
      else if (a === 'norte') { P().definir({ yaw: Math.PI }); angulo(); }
      else if (a === 'snap') { Promise.resolve(gravarOpc({ snap: !opc().snap })).then(desenhar); }
      else if (a === 'ccw') girar(-1); else if (a === 'cw') girar(1);
      else if (a === 'arr') { e.girarArrastando = !e.girarArrastando; desenhar(); }
      else if (a === 'mais') { P().aproximar(1 / 1.35); render(); altura(); } else if (a === 'menos') { P().aproximar(1.35); render(); altura(); }
      else if (a === 'tudo') { enquadrar(); altura(); }
      else if (a === 'disp') { if (window.Dispositivos3D349) Dispositivos3D349.abrir(); }
      else if (a === 'mostrar') { if (window.MostrarTipos348) MostrarTipos348.abrir(); }
    });
    J.corpo.addEventListener('change', (ev) => {
      const i = ev.target;
      if (i.name === 'pj349f') Promise.resolve(gravarOpc({ fonte: i.value })).then(() => { const y = S.sel >= 0 && S.niveis[S.sel] ? S.niveis[S.sel].base : null; recalcular(); if (y != null) S.sel = andarDoY(y + 0.3); aplicarAndar(); desenhar(); });
      else if (i.name === 'pj349u') Promise.resolve(gravarOpc({ ultimo: i.value })).then(() => { recalcular(); aplicarAndar(); desenhar(); });
      else if (i.name === 'pj349r') Promise.resolve(gravarOpc({ render: i.value })).then(() => { aplicarAndar(); desenhar(); });
      else if (i.dataset.o === 'corteAlt') Promise.resolve(gravarOpc({ corteAlt: Math.max(0.3, Math.min(20, +i.value || 2.2)) })).then(() => { aplicarAndar(); });
      else if (i.dataset.o) Promise.resolve(gravarOpc({ [i.dataset.o]: i.checked })).then(() => { aplicarAndar(); });
      else if (i.dataset.m) { const o = {}; J.corpo.querySelectorAll('[data-m]').forEach((x) => { if (!x.checked) o[x.dataset.m] = false; }); Promise.resolve(MapConfig.set({ mostrarTipos348: o })).then(() => { try { MostrarTipos348.aplicar(); } catch (e) { /* ignora */ } }); }
    });
    desenhar();
  }
  function porChip() {
    const V = V3(), w = V && V._container && (V._container.querySelector('.view3d-wrap') || V._container); if (!w || chip) return;
    chip = document.createElement('button'); chip.type = 'button'; chip.className = 'btn secondary sm pj349-chip'; chip.textContent = '🗺️ Controles'; chip.title = 'Reabrir a janela de controles da Planta';
    chip.style.cssText = 'position:absolute;right:14px;top:92px;z-index:40'; chip.addEventListener('click', (e) => { e.stopPropagation(); abrir(); }); w.appendChild(chip);
  }
  document.addEventListener('planta3d:mudou', (ev) => {
    const on = ev.detail && ev.detail.ativa, p = P(), e = p && p.estado();
    if (on && e && !e._janela349) {   /* acabou de ligar */
      e._janela349 = true; semOclusao(); recalcular();
      const V = V3(), pes = (e.cam.y || 1.6) - (V.EYE_HEIGHT || 1.6); S.sel = andarDoY(pes + 0.3); S.pegando = false;
      aplicarAndar(false); abrir();
    } else if (!on) { S.pegando = false; if (J) { const j = J; J = null; try { j.fechar(); } catch (er) { /* ignora */ } } if (chip) { chip.remove(); chip = null; } marcaRaio(); render(); }
    else altura();
  });
  setInterval(() => { if (P() && P().ativa) { render(); altura(); if (opc().fonte === 'raio') marcaRaio(); } else if (renderAplicado) render(); }, 700);
  (function reg(n) { const F = window.Ferr344; if (F && F.botao) { F.botao({ id: 'planta-controles', html: '🗺️ Planta', titulo: '🗺️ Planta: vista de cima do Ver em 3D (liga/desliga), com a janela de controles — andar à mostra, raio dos andares, giro, zoom, renderização, Dispositivos e Mostrar', aoClicar: () => { if (!P()) return; P().alternar(); } }); return; } if (n < 200) setTimeout(() => reg(n + 1), 200); })(0);
  window.PlantaJanela349 = { abrir, irPara, recalcular, batidas, niveis: () => S.niveis.slice(), andar: () => S.sel, escolher: (i) => { S.sel = i; aplicarAndar(); if (i < 0) porCima(); desenhar(); }, _S: S };
})();
