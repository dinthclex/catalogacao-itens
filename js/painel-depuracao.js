/* js/painel-depuracao.js — [344ª rodada] PAINEL DE DEPURAÇÃO: janela com os números do cenário, controles por prédio e o objeto 3D
 * "painel de depuração" (window.PainelDepuracao344).
 *
 * Pedido (verbatim, 343ª): "No modo debug, deve ter painéis controladores (por prédio, movê-los até entre as camadas). Pesquise painéis de
 * depuração em programas/3D; implemente objeto 'painel de depuração' (controles, contagens de objetos por tipo, salas; versão 3D e janela)."
 *
 * Causa: os números do cenário estavam espalhados (HUD do 3D, janela ⚡ Otimizações, 🧊 Mapa simples) e não havia um lugar só para ver quantas
 * peças de cada tipo e de cada prédio existem, nem para mexer num prédio inteiro (esconder, deslocar, levar para outra aba de camadas).
 *
 * Pesquisa (assets/pesquisas/…-344): os painéis de depuração das engines juntam (1) estatísticas do quadro — fps, tempo do quadro, lotes/
 * chamadas de desenho, triângulos e vértices (janela Statistics do Unity, comandos `stat` do Unreal, Monitors do Godot, renderer.info do
 * three.js); (2) uma árvore da cena com liga/desliga e contagens (Outliner, Scene Explorer do Inspector do Babylon.js); (3) um inspetor do
 * que está selecionado/na mira. É essa a divisão usada aqui.
 *
 * O que faz:
 *   • ➕ › Ferramentas › "🐞 Painel de depuração" (janela): QUADRO (fps medido, chamadas de desenho, triângulos, geometrias, texturas, peças
 *     na cena / à mostra / assadas, itens de mira), CÂMERA (posição e direção, com "📋 Copiar"), NA MIRA (o que a mira acerta e o que há
 *     ESCONDIDO na linha da mira, com o motivo — fundido pelo assador ou cortado por distância/setor/limite), CAMADAS OCULTAS (o resumo do
 *     OcultosProcessamento344), CONTAGENS por tipo de objeto (no mapa e na cena), paredes/portas/janelas, SALAS (detectadas como no mapa
 *     simples) e PRÉDIOS — cada aba de camadas e cada grupo "prédio …": peças, 👁 mostrar/ocultar, deslocar (Δx, Δy, Δaltura) e "levar
 *     para" outra aba/grupo ou para a raiz (vira aba). "📋 Copiar relatório" leva tudo como texto.
 *   • Objeto do catálogo "Painel de depuração" (tipo 'painel-depuracao', modelos de parede 120 × 70 cm e totem 60 × 160 cm): uma tela no
 *     cenário com os mesmos números, atualizada a cada segundo; E / duplo clique abre a janela.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 */
(function () {
  'use strict';
  const F = () => window.Ferr344, V = () => window.View3D, E = () => (V() && V()._engine) || null, mapa = () => (V() && V()._map) || (window.MapView && MapView._map) || null;
  const nf = (n) => (n == null || !isFinite(n)) ? '—' : Math.round(n).toLocaleString('pt-BR');
  /* fps próprio (média de 1 s), só enquanto alguém está olhando (janela aberta ou tela 3D na cena) */
  const med = { fps: 0, ms: 0, n: 0, t0: 0, ult: 0, pior: 0, ativo: false };
  function medir(t) { if (!med.ativo) return; if (med.ult) { const d = t - med.ult; if (d > med.pior) med.pior = d; } med.ult = t; med.n++; if (t - med.t0 >= 1000) { med.fps = med.n * 1000 / (t - med.t0); med.ms = med.pior; med.n = 0; med.t0 = t; med.pior = 0; } requestAnimationFrame(medir); }
  function ligarMedida() { if (med.ativo) return; med.ativo = true; med.t0 = performance.now(); med.ult = 0; med.n = 0; requestAnimationFrame(medir); }

  /* ─────────── prédios = abas de camadas + grupos "prédio …" ─────────── */
  function arvore(m) {
    const nos = (m && m.camadasNos) || [], porId = new Map(nos.map((n) => [n.id, n]));
    const filhosDe = (id) => nos.filter((n) => n.pai === id), desc = (id, set) => { set = set || new Set(); filhosDe(id).forEach((n) => { if (!set.has(n.id)) { set.add(n.id); desc(n.id, set); } }); return set; };
    const camadasDe = (id) => { const ids = desc(id); ids.add(id); return ((m && m.layers) || []).filter((l) => l && l.grupoPai && ids.has(l.grupoPai)); };
    return { nos, porId, desc, camadasDe };
  }
  function predios(m) {
    const a = arvore(m), out = [];
    a.nos.forEach((n) => { const raiz = !n.pai || !a.porId.get(n.pai); if (!raiz && !/^pr[ée]dio\b/i.test(String(n.nome || ''))) return;
      const cs = a.camadasDe(n.id), ids = new Set(cs.map((l) => l.id)), c = (L) => ((m[L] || []).filter((o) => o && ids.has(o.layerId)).length);
      out.push({ id: n.id, nome: n.nome || n.id, raiz, pai: raiz ? null : n.pai, camadas: cs.length, ocultas: cs.filter((l) => l.visivel === false).length, paredes: c('walls'), objetos: c('objects'), portas: c('portas'), janelas: c('janelas') }); });
    return out;
  }
  function elementosDe(m, noId) { const ids = new Set(arvore(m).camadasDe(noId).map((l) => l.id)), f = (L) => (m[L] || []).filter((o) => o && ids.has(o.layerId)); return { ids, walls: f('walls'), objects: f('objects'), portas: f('portas'), janelas: f('janelas'), textos: f('textos'), medidas: f('medidas2d') }; }
  async function aplicar(rot) { const v = V(), m = mapa(); try { if (v && v._map === m && typeof v._afterMapMutated === 'function') await v._afterMapMutated(); else if (window.MapView && MapView._map === m && MapView._saveMap) await MapView._saveMap(rot); else if (window.DB) await DB.saveMap(m); } catch (e) { console.warn('[PainelDepuracao344]', e); } }
  /** desloca um prédio inteiro: paredes, portas, janelas, objetos, textos e medidas das camadas dele (metros; dz = altura) */
  async function moverPredio(noId, dx, dy, dz) {
    const m = mapa(); if (!m) return 0; dx = +dx || 0; dy = +dy || 0; dz = +dz || 0; if (!dx && !dy && !dz) return 0; const e = elementosDe(m, noId); let n = 0;
    e.walls.forEach((w) => { w.x1 += dx; w.x2 += dx; w.y1 += dy; w.y2 += dy; if (dz) w.elevacaoBase = (+w.elevacaoBase || 0) + dz; n++; });
    e.objects.forEach((o) => { o.x += dx; o.y += dy; if (dz) o.elevacao = (+o.elevacao || 0) + dz; n++; });
    [e.portas, e.janelas].forEach((L) => L.forEach((d) => { if (isFinite(d.x)) d.x += dx; if (isFinite(d.y)) d.y += dy; if (dz) d.elevacaoBase = (+d.elevacaoBase || 0) + dz; n++; }));
    e.textos.forEach((t) => { if (isFinite(t.x)) t.x += dx; if (isFinite(t.y)) t.y += dy; if (dz && isFinite(t.elevacao)) t.elevacao += dz; n++; });
    e.medidas.forEach((q) => { ['x1', 'x2'].forEach((k) => { if (isFinite(q[k])) q[k] += dx; }); ['y1', 'y2'].forEach((k) => { if (isFinite(q[k])) q[k] += dy; }); n++; });
    await aplicar('🐞 Mover prédio'); return n;
  }
  /** leva um prédio (aba ou grupo) para dentro de outra aba/grupo, ou para a raiz (destino null → vira aba) */
  async function levarPredio(noId, destinoId) {
    const m = mapa(); if (!m) return false; const a = arvore(m), n = a.porId.get(noId); if (!n) return false;
    if (destinoId) { if (destinoId === noId || !a.porId.get(destinoId) || a.desc(noId).has(destinoId)) return false; n.pai = destinoId; n.tipo = 'grupo'; if (n.formato === 'arvore') n.formato = 'pasta'; }
    else { n.pai = null; n.tipo = 'aba'; n.formato = 'arvore'; }
    await aplicar('🐞 Levar prédio para outra aba'); return true;
  }
  async function mostrarPredio(noId, vis) {
    const m = mapa(); if (!m) return 0; const a = arvore(m), n = a.porId.get(noId); if (!n) return 0; vis = !!vis; n.visivel = vis; a.desc(noId).forEach((id) => { const x = a.porId.get(id); if (x) x.visivel = vis; });
    const cs = a.camadasDe(noId); cs.forEach((l) => { l.visivel = vis; }); await aplicar('🐞 ' + (vis ? 'Mostrar' : 'Ocultar') + ' prédio'); return cs.length;
  }

  /* ─────────── números ─────────── */
  let salasCache = null;
  function salas(forcar) {
    const m = mapa(), MS = window.MapaSimples342; if (!m || !MS) return null; const sig = m.id + '|' + (m.walls || []).length + '|' + (m.atualizadoEm || '');
    if (!forcar && salasCache && salasCache.sig === sig) return salasCache.r;
    let r = null; try { const ms = MS.gerar(m, { modo: 'extremo' }), L = ms.salas || []; r = { total: L.length, comNome: L.filter((s) => !s.auto).length, area: L.reduce((x, s) => x + (+s.area || 0), 0), lista: L.slice(0, 60).map((s) => ({ nome: s.nome, predio: s.predio, andar: s.andar, area: s.area })), dispositivos: (ms.dispositivos || []).length }; } catch (e) { r = null; }
    salasCache = { sig, r }; return r;
  }
  function dados(opc) {
    const m = mapa(), e = E(), v = V(), o = { quando: new Date().toISOString(), fps: med.fps, piorQuadroMs: med.ms };
    if (e && e.renderer) { const i = e.renderer.info; o.chamadas = i.render.calls; o.triangulos = i.render.triangles; o.geometrias = i.memory.geometries; o.texturas = i.memory.textures;
      const fs = e._group ? e._group.children : []; o.nos = fs.length; let vis = 0, ass = 0; for (let k = 0; k < fs.length; k++) { const n = fs[k]; if (n.visible) vis++; else if (n.userData && n.userData.assadorUiFora) ass++; } o.nosVisiveis = vis; o.nosAssados = ass;
      o.itensDeMira = (e.pickables || []).length; o.malhasDeMira = (e._pickMeshes || []).length; o.celulasAssadas = (e._as && e._as.celulas && e._as.celulas.size) || 0;
      o.config = { modoRender: e._config && e._config.objetoRenderModo, mira: e._config && e._config.raycastPrecision, distancia: (typeof e._renderDistance === 'function') ? Math.round(e._renderDistance()) : null }; }
    if (v && v._camera) { const c = v._camera; o.camera = { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), yaw: +(c.yaw || 0).toFixed(3), pitch: +(c.pitch || 0).toFixed(3), gravidade: !!v._gravityEnabled }; }
    if (m) {
      const porTipo = new Map(); (m.objects || []).forEach((x) => { const t = x.tipo || '?'; porTipo.set(t, (porTipo.get(t) || 0) + 1); });
      const naCena = new Map(); if (e && e.mapData && e.mapData !== m) (e.mapData.objects || []).forEach((x) => { const t = x.tipo || '?'; naCena.set(t, (naCena.get(t) || 0) + 1); });
      o.mapa = { nome: m.nome, objetos: (m.objects || []).length, paredes: (m.walls || []).length, portas: (m.portas || []).length, janelas: (m.janelas || []).length, camadas: (m.layers || []).length, camadasOcultas: (m.layers || []).filter((l) => l && l.visivel === false).length, textos: (m.textos || []).length };
      o.porTipo = [...porTipo.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ tipo: t, mapa: n, cena: e && e.mapData && e.mapData !== m ? (naCena.get(t) || 0) : n }));
      o.predios = predios(m);
      if (window.OcultosProcessamento344) try { o.ocultos = OcultosProcessamento344.relatorio(); } catch (er) { /* ignora */ }
      if (opc && opc.salas) o.salas = salas(opc.salas === 'forcar');
    }
    return o;
  }
  /** o que a mira acerta e o que está ESCONDIDO na linha da mira (até 40 m), com o motivo */
  function naMira() {
    const e = E(), v = V(); if (!e || !v || !e.THREE || !e._group || !v._camera) return null; const T = e.THREE;
    let ray = null; try { ray = e.centerRay(v._camera); } catch (er) { ray = null; } if (!ray) return null;
    let hit = null; try { hit = e.hoverPick ? e.hoverPick(v._camera) : null; } catch (er) { hit = null; }
    const m = mapa(), nomeCamada = (ref) => { const l = ref && m && (m.layers || []).find((x) => x.id === ref.layerId); return l ? l.nome : ''; };
    const R = new T.Ray(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize()), bb = new T.Box3(), p = new T.Vector3(), esc = [];
    const fs = e._group.children;
    /* [345ª] além do .visible (distância, setor, limite), a oclusão pelas paredes (js/oclusao-cena.js) corta pela CAMADA do three.js (bit 0) —
       inclusive as malhas fundidas do assador; foi assim que a parede atrás do visor da Porta.034 sumia */
    const testa = (n, motivo, assada) => { bb.setFromObject(n); if (bb.isEmpty() || !R.intersectBox(bb, p)) return; const d = p.distanceTo(R.origin); if (d > 40) return;
      let pk = n.userData && n.userData.pick; if (!pk) n.traverse((x) => { if (!pk && x.userData && x.userData.pick) pk = x.userData.pick; });
      esc.push({ dist: +d.toFixed(2), tipo: (pk && pk.type) || (n.userData && n.userData.assadorMesh ? 'fundida' : '?'), nome: (pk && pk.ref && (pk.ref.nome || pk.ref.tipo)) || (n.userData && n.userData.assadorMesh ? 'célula ' + n.userData.celula + ' (' + (n.userData.partes || 0) + ' partes)' : ''), motivo, assada: !!assada }); };
    for (let i = 0; i < fs.length; i++) { const n = fs[i], u = n.userData || {};
      if (u.assadorRaiz) { n.children.forEach((ms) => { if (ms.userData.celula378 || ms.userData.semAssar) return; if (!ms.visible) testa(ms, 'malha fundida escondida', false); else if ((ms.layers.mask & 1) === 0) testa(ms, 'malha fundida cortada pela oclusão das paredes', false); }); continue; }
      if (u.assadorMesh) continue;
      const semCamada = (n.layers.mask & 1) === 0 && !u.assadorUiFora;
      if (n.visible && !semCamada) continue;
      testa(n, u.assadorUiFora ? 'fundida pelo assador (desenhada pela malha da célula)' : semCamada ? 'cortada pela oclusão das paredes' : 'cortada (distância, setor ou limite de objetos)', !!u.assadorUiFora); }
    esc.sort((a, b) => a.dist - b.dist);
    return { alvo: hit ? { tipo: hit.type, nome: (hit.ref && (hit.ref.nome || hit.ref.tipo)) || '', id: (hit.ref && hit.ref.id) || hit.id || '', camada: nomeCamada(hit.ref), dist: hit.t != null ? +hit.t.toFixed(2) : null } : null, escondidos: esc.slice(0, 12), totalEscondidos: esc.length, cortados: esc.filter((x) => !x.assada).length };
  }
  function relatorioTexto() {
    const d = dados({ salas: true }), mi = naMira(), L = [];
    L.push('Painel de depuração — ' + (d.mapa ? d.mapa.nome : 'sem mapa') + ' — ' + d.quando + ' — ' + ((window.Utils && Utils.APP_VERSION) || ''));
    L.push('Quadro: ' + (d.fps ? d.fps.toFixed(0) : '—') + ' fps · pior quadro ' + (d.piorQuadroMs ? d.piorQuadroMs.toFixed(0) : '—') + ' ms · ' + nf(d.chamadas) + ' chamadas · ' + nf(d.triangulos) + ' triângulos · ' + nf(d.geometrias) + ' geometrias · ' + nf(d.texturas) + ' texturas');
    L.push('Cena: ' + nf(d.nos) + ' peças (' + nf(d.nosVisiveis) + ' à mostra, ' + nf(d.nosAssados) + ' fundidas em ' + nf(d.celulasAssadas) + ' célula(s)) · mira: ' + nf(d.itensDeMira) + ' itens / ' + nf(d.malhasDeMira) + ' malhas' + (d.config ? ' · render ' + d.config.modoRender + ' · mira ' + d.config.mira + ' · distância ' + d.config.distancia + ' m' : ''));
    if (d.camera) L.push('Câmera: x ' + d.camera.x + ' · y ' + d.camera.y + ' · z ' + d.camera.z + ' · yaw ' + d.camera.yaw + ' · pitch ' + d.camera.pitch + (d.camera.gravidade ? ' · gravidade ligada' : ' · gravidade desligada'));
    if (mi) { L.push('Na mira: ' + (mi.alvo ? mi.alvo.tipo + ' "' + mi.alvo.nome + '" [' + mi.alvo.id + '] camada "' + mi.alvo.camada + '" a ' + mi.alvo.dist + ' m' : 'nada'));
      L.push('Escondido na linha da mira (até 40 m): ' + mi.totalEscondidos + ' peça(s), ' + mi.cortados + ' cortada(s)'); mi.escondidos.forEach((x) => L.push('  ' + x.dist + ' m · ' + x.tipo + ' "' + x.nome + '" — ' + x.motivo)); }
    if (d.mapa) L.push('Mapa: ' + nf(d.mapa.objetos) + ' objetos · ' + nf(d.mapa.paredes) + ' paredes · ' + nf(d.mapa.portas) + ' portas · ' + nf(d.mapa.janelas) + ' janelas · ' + nf(d.mapa.camadas) + ' camadas (' + nf(d.mapa.camadasOcultas) + ' ocultas)');
    if (d.ocultos) L.push('Camadas ocultas: modo "' + d.ocultos.modo + '" · ' + nf(d.ocultos.pecasOcultas) + ' peças ocultas · ' + nf(d.ocultos.semColisao) + ' sem colisão · no motor: ' + nf(d.ocultos.nosNoMotor) + ' nós, ' + nf(d.ocultos.itensDeMira) + ' itens de mira');
    if (d.salas) L.push('Salas: ' + nf(d.salas.total) + ' (' + nf(d.salas.comNome) + ' com nome) · ' + nf(d.salas.area) + ' m² · ' + nf(d.salas.dispositivos) + ' dispositivo(s)');
    (d.predios || []).forEach((p) => L.push('Prédio ' + (p.raiz ? '[aba] ' : '[grupo] ') + p.nome + ': ' + p.paredes + ' paredes · ' + p.objetos + ' objetos · ' + p.portas + ' portas · ' + p.janelas + ' janelas · ' + p.camadas + ' camadas (' + p.ocultas + ' ocultas)'));
    (d.porTipo || []).slice(0, 40).forEach((t) => L.push('  ' + t.tipo + ': ' + t.mapa + (t.cena !== t.mapa ? ' (na cena ' + t.cena + ')' : '')));
    return L.join('\n');
  }

  /* ─────────── janela ─────────── */
  let jan = null, tick = null;
  function abrir() {
    const f = F(); if (!f) return; if (!mapa()) { f.toast('Abra um mapa primeiro.', 'warn'); return; }
    ligarMedida(); const esc = f.esc;
    jan = f.janela({ classe: 'dep344', titulo: '🐞 Painel de depuração', sub: 'números do cenário e controles por prédio', largura: 780, aoFechar: () => { clearInterval(tick); tick = null; jan = null; if (!telas.length) med.ativo = false; } });
    jan.corpo.innerHTML = '<h4>Quadro</h4><div id="d344-quadro" class="jLinha"></div><h4>Câmera</h4><div class="jLinha"><span id="d344-cam"></span><button type="button" class="btn secondary sm" data-a="copiar-cam">📋 Copiar</button></div>'
      + '<h4>Na mira</h4><div id="d344-mira" class="jDica"></div><h4>Camadas ocultas</h4><div id="d344-oc" class="jDica"></div>'
      + '<h4>Prédios (abas de camadas e grupos “prédio …”)</h4><div id="d344-predios"></div>'
      + '<h4>Salas</h4><div class="jLinha"><span id="d344-salas" class="jDica">Detecta os cômodos fechados pelas paredes (como no mapa simples).</span><button type="button" class="btn secondary sm" data-a="salas">Contar salas</button></div>'
      + '<h4>Objetos por tipo</h4><div id="d344-tipos"></div>';
    jan.rod.innerHTML = '<button type="button" class="btn sm" data-a="atualizar">Atualizar</button><button type="button" class="btn secondary sm" data-a="relatorio">📋 Copiar relatório</button><span class="jDica" data-a="msg"></span>';
    const q = (s) => jan.el.querySelector(s), msg = (t) => { const x = q('[data-a="msg"]'); if (x) x.textContent = t; };
    const copiar = (txt, aviso) => { const fim = () => msg(aviso); try { navigator.clipboard.writeText(txt).then(fim, () => { window.prompt('Copie:', txt); }); } catch (e) { window.prompt('Copie:', txt); } };
    function vivo() {
      if (!jan) return; const d = dados();
      q('#d344-quadro').innerHTML = [['fps', d.fps ? d.fps.toFixed(0) : '—'], ['pior quadro', d.piorQuadroMs ? d.piorQuadroMs.toFixed(0) + ' ms' : '—'], ['chamadas', nf(d.chamadas)], ['triângulos', nf(d.triangulos)], ['geometrias', nf(d.geometrias)], ['texturas', nf(d.texturas)], ['peças na cena', nf(d.nos)], ['à mostra', nf(d.nosVisiveis)], ['fundidas', nf(d.nosAssados)], ['itens de mira', nf(d.itensDeMira)]].map((x) => '<span><b>' + x[1] + '</b> ' + x[0] + '</span>').join(' · ');
      q('#d344-cam').textContent = d.camera ? 'x ' + d.camera.x + ' · y ' + d.camera.y + ' · z ' + d.camera.z + ' · yaw ' + d.camera.yaw + ' · pitch ' + d.camera.pitch : 'Ver em 3D fechado';
      const mi = naMira();
      q('#d344-mira').innerHTML = mi ? ('<b>Alvo:</b> ' + (mi.alvo ? esc(mi.alvo.tipo) + ' “' + esc(mi.alvo.nome) + '” · camada “' + esc(mi.alvo.camada) + '”' + (mi.alvo.dist != null ? ' · ' + mi.alvo.dist + ' m' : '') : 'nada') + '<br><b>Escondido na linha da mira:</b> ' + mi.totalEscondidos + ' peça(s)' + (mi.cortados ? ', <b>' + mi.cortados + ' cortada(s)</b> (não desenhadas)' : ' — todas fundidas pelo assador (são desenhadas pela malha da célula)') + (mi.escondidos.filter((x) => !x.assada).slice(0, 5).map((x) => '<br>&nbsp;· ' + x.dist + ' m — ' + esc(x.tipo) + ' “' + esc(x.nome) + '”: ' + esc(x.motivo)).join(''))) : 'Abra o Ver em 3D para usar a mira.';
      q('#d344-oc').textContent = d.ocultos ? 'Opção “' + (d.ocultos.modo === 'remover' ? 'invisíveis e sem colisão' : 'só invisíveis') + '” · ' + nf(d.ocultos.camadasOcultas) + ' camada(s) oculta(s) · ' + nf(d.ocultos.pecasOcultas) + ' peça(s) oculta(s) · sem colisão: ' + nf(d.ocultos.semColisao) + ' · ainda no motor: ' + nf(d.ocultos.nosNoMotor) + ' nó(s), ' + nf(d.ocultos.itensDeMira) + ' item(ns) de mira' : '—';
    }
    function parado() {
      if (!jan) return; const d = dados(), a = arvore(mapa());
      const destinos = (p) => '<option value="">levar para…</option><option value="@raiz"' + (p.raiz ? ' disabled' : '') + '>↑ raiz (vira aba)</option>' + a.nos.filter((n) => n.id !== p.id && !a.desc(p.id).has(n.id)).map((n) => '<option value="' + esc(n.id) + '">' + esc(n.nome || n.id) + '</option>').join('');
      q('#d344-predios').innerHTML = d.predios && d.predios.length ? '<table><tr><th>Prédio</th><th class="n">Paredes</th><th class="n">Objetos</th><th class="n">Portas</th><th class="n">Janelas</th><th class="n">Camadas</th><th>Controles</th></tr>'
        + d.predios.map((p) => '<tr data-no="' + esc(p.id) + '"><td>' + (p.raiz ? '📑 ' : '📁 ') + esc(p.nome) + '</td><td class="n">' + nf(p.paredes) + '</td><td class="n">' + nf(p.objetos) + '</td><td class="n">' + nf(p.portas) + '</td><td class="n">' + nf(p.janelas) + '</td><td class="n">' + p.camadas + (p.ocultas ? ' (' + p.ocultas + ' oc.)' : '') + '</td>'
          + '<td><button type="button" class="btn secondary sm" data-p="olho" title="Mostrar/ocultar todas as camadas deste prédio">' + (p.camadas && p.ocultas === p.camadas ? '🙈 mostrar' : '👁 ocultar') + '</button> '
          + 'Δx <input type="number" step="0.5" data-p="dx" value="0" title="Deslocar no eixo x do mapa (m)"> Δy <input type="number" step="0.5" data-p="dy" value="0" title="Deslocar no eixo y do mapa (m)"> Δalt <input type="number" step="0.1" data-p="dz" value="0" title="Subir/descer (m)"> <button type="button" class="btn secondary sm" data-p="mover">Mover</button> '
          + '<select data-p="levar" title="Levar este prédio para dentro de outra aba/grupo de camadas">' + destinos(p) + '</select></td></tr>').join('') + '</table>' : '<span class="jDica">Este mapa não tem abas de camadas.</span>';
      q('#d344-tipos').innerHTML = '<div class="jDica">' + (d.mapa ? nf(d.mapa.objetos) + ' objetos · ' + nf(d.mapa.paredes) + ' paredes · ' + nf(d.mapa.portas) + ' portas · ' + nf(d.mapa.janelas) + ' janelas · ' + nf(d.mapa.textos) + ' textos · ' + nf(d.mapa.camadas) + ' camadas' : '') + '</div>'
        + '<table><tr><th>Tipo</th><th class="n">No mapa</th><th class="n">Na cena 3D</th></tr>' + (d.porTipo || []).map((t) => '<tr><td>' + esc(t.tipo) + '</td><td class="n">' + nf(t.mapa) + '</td><td class="n">' + nf(t.cena) + '</td></tr>').join('') + '</table>';
      jan.el.querySelectorAll('#d344-predios tr[data-no]').forEach((tr) => { const id = tr.dataset.no, g = (s) => tr.querySelector('[data-p="' + s + '"]');
        g('olho').addEventListener('click', async () => { const p = predios(mapa()).find((x) => x.id === id), mostrar = !!p && p.camadas > 0 && p.ocultas === p.camadas; const n = await mostrarPredio(id, mostrar); msg((mostrar ? 'À mostra: ' : 'Oculto: ') + n + ' camada(s).'); parado(); });
        g('mover').addEventListener('click', async () => { const n = await moverPredio(id, g('dx').value, g('dy').value, g('dz').value); msg(n ? 'Movido: ' + n + ' elemento(s).' : 'Informe um deslocamento.'); parado(); });
        g('levar').addEventListener('change', async () => { const d2 = g('levar').value; if (!d2) return; const ok = await levarPredio(id, d2 === '@raiz' ? null : d2); msg(ok ? 'Prédio levado para ' + (d2 === '@raiz' ? 'a raiz (aba).' : 'outra aba/grupo.') : 'Não deu para levar para lá.'); parado(); }); });
    }
    q('[data-a="copiar-cam"]').addEventListener('click', () => { const c = dados().camera; if (c) copiar('x ' + c.x + ' · y ' + c.y + ' · z ' + c.z + ' · yaw ' + c.yaw + ' · pitch ' + c.pitch, 'Posição copiada.'); });
    q('[data-a="salas"]').addEventListener('click', () => { const s = salas(true); q('#d344-salas').innerHTML = s ? '<b>' + nf(s.total) + '</b> sala(s) (' + nf(s.comNome) + ' com nome) · ' + nf(s.area) + ' m² · ' + nf(s.dispositivos) + ' dispositivo(s)' + (s.lista.length ? '<br>' + s.lista.slice(0, 24).map((x) => esc((x.predio ? x.predio + ' › ' : '') + (x.andar ? x.andar + ' › ' : '') + x.nome) + ' (' + nf(x.area) + ' m²)').join(' · ') : '') : 'Não deu para detectar as salas.'; });
    q('[data-a="atualizar"]').addEventListener('click', () => { parado(); vivo(); msg('Atualizado.'); });
    q('[data-a="relatorio"]').addEventListener('click', () => copiar(relatorioTexto(), 'Relatório copiado.'));
    parado(); vivo(); tick = setInterval(vivo, 1000);
  }

  /* ─────────── objeto 3D "painel de depuração" ─────────── */
  const telas = [];
  function pintar(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, d = dados();
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H); g.fillStyle = '#58a6ff'; g.font = 'bold 30px monospace'; g.textBaseline = 'top'; g.fillText('PAINEL DE DEPURAÇÃO', 22, 16);
    g.fillStyle = '#8b949e'; g.font = '18px monospace'; g.fillText((d.mapa ? String(d.mapa.nome).slice(0, 40) : 'sem mapa') + '  ' + new Date().toLocaleTimeString('pt-BR'), 22, 54);
    const lin = (t, y, cor) => { g.fillStyle = cor || '#e6edf3'; g.font = '22px monospace'; g.fillText(t, 22, y); };
    lin((d.fps ? d.fps.toFixed(0) : '--') + ' fps   ' + nf(d.chamadas) + ' chamadas   ' + nf(d.triangulos) + ' tri', 90, '#3fb950');
    lin('cena: ' + nf(d.nos) + ' peças, ' + nf(d.nosVisiveis) + ' à mostra, ' + nf(d.nosAssados) + ' fundidas', 122);
    if (d.mapa) { lin('mapa: ' + nf(d.mapa.objetos) + ' obj  ' + nf(d.mapa.paredes) + ' par  ' + nf(d.mapa.portas) + ' port  ' + nf(d.mapa.janelas) + ' jan', 154); lin('camadas: ' + nf(d.mapa.camadas) + ' (' + nf(d.mapa.camadasOcultas) + ' ocultas)   prédios: ' + nf((d.predios || []).length), 186); }
    const s = salasCache && salasCache.r; lin('salas: ' + (s ? nf(s.total) + ' (' + nf(s.area) + ' m²)' : 'abra a janela › Contar salas'), 218, '#d29922');
    g.fillStyle = '#8b949e'; g.font = '18px monospace'; (d.porTipo || []).slice(0, 12).forEach((t, i) => { const col = i % 2, row = (i / 2) | 0; g.fillText((t.tipo + '                    ').slice(0, 22) + String(t.mapa).padStart(5), 22 + col * 372, 258 + row * 24); });
    g.fillStyle = '#58a6ff'; g.font = '16px monospace'; g.fillText('E / duplo clique: abrir a janela', 22, H - 26);
  }
  function construir(P, c) {
    const T = c.T, K = c.K, W = c.W, H = c.H, D = c.D, totem = c.m && c.m.totem;
    const hTela = totem ? Math.min(H * 0.45, W * 0.62) : H * 0.9, yTela = totem ? H - hTela / 2 - 0.05 : H / 2, esp = totem ? Math.min(D, 0.08) : D;
    if (totem) { P.caixa(W * 0.5, H - hTela - 0.06, D * 0.6, 0, (H - hTela - 0.06) / 2, 0, K.plastico(c.cor || 0x2a2f37), { tinta: true }); P.caixa(W, 0.03, D, 0, 0.015, 0, K.metal(0x5a6068)); }
    P.caixa(W, hTela + (totem ? 0.06 : H * 0.1), esp, 0, yTela, 0, K.plastico(c.cor || 0x20242b), { tinta: true });
    if (c.wf) return;
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 448; try { pintar(cv); } catch (e) { /* tela vazia */ }
    const tex = new T.CanvasTexture(cv); if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const tela = new T.Mesh(new T.PlaneGeometry(W * 0.94, hTela * 0.94), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); tela.position.set(0, yTela, esp / 2 + 0.003); tela.userData.semAssar = true; tela.userData.telaDepuracao344 = true;
    c.g.add(tela); telas.push({ cv, tex, tela }); ligarMedida(); if (!tickTelas) tickTelas = setInterval(atualizarTelas, 1000);
  }
  let tickTelas = null;
  function atualizarTelas() {
    for (let i = telas.length - 1; i >= 0; i--) { const t = telas[i]; let vivo = false; for (let a = t.tela; a; a = a.parent) if (a.isScene) { vivo = true; break; } if (!vivo) { try { t.tex.dispose(); t.tela.material.dispose(); t.tela.geometry.dispose(); } catch (e) { /* ignora */ } telas.splice(i, 1); continue; } try { pintar(t.cv); t.tex.needsUpdate = true; } catch (e) { /* ignora */ } }
    if (!telas.length) { clearInterval(tickTelas); tickTelas = null; if (!jan) med.ativo = false; }
  }
  function registrarObjeto() {
    const OD = window.ObjDet; if (!OD || !OD.registrar) return false; if (registrarObjeto._ok) return true; registrarObjeto._ok = true;
    OD.registrar('painel-depuracao', { rotulo: 'Painel de depuração (tela com os números do cenário)', padrao: 'parede', icone: '🐞', semEmpilhar: true,
      modelos: { parede: { rotulo: 'Painel de depuração de parede — 120 × 70 cm', info: 'Tela com fps, chamadas de desenho, triângulos e as contagens do mapa; E / duplo clique abre a janela', w: 1.2, d: 0.05, h: 0.7, y0: 1.2, build: construir },
        totem: { rotulo: 'Painel de depuração em totem — 60 × 160 cm', info: 'O mesmo painel num totem de chão', w: 0.6, d: 0.3, h: 1.6, totem: true, build: construir } } });
    return true;
  }
  function registrarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._dep344) return true; I._dep344 = true;
    I.registrar({ id: 'painel-depuracao', prioridade: 24, alvo(mi) { const o = mi && mi.obj; if (!o || o.tipo !== 'painel-depuracao') return null; return { rotulo: 'abrir o painel de depuração', executar: () => { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrir(); } }; } });
    return true;
  }
  window.PainelDepuracao344 = { abrir, dados, naMira, relatorioTexto, predios, moverPredio, levarPredio, mostrarPredio, salas, _telas: telas };
  let n = 0, botaoOk = false; const tenta = (fn) => { try { return fn(); } catch (e) { console.warn('[PainelDepuracao344]', e); return true; } };
  const iv = setInterval(() => {
    const f = F(); if (f && !botaoOk) { botaoOk = true; f.botao({ id: 'painel-depuracao', html: '🐞 Painel de depuração', titulo: '🐞 Painel de depuração: fps, chamadas de desenho, triângulos, o que está na mira (e o que está escondido nela), contagens por tipo, salas e controles por prédio (ocultar, mover, levar para outra aba)', aoClicar: abrir }); }
    const a = tenta(registrarObjeto), b = tenta(registrarInteracao); if ((a && b && botaoOk) || ++n > 200) clearInterval(iv);
  }, 300);
})();
