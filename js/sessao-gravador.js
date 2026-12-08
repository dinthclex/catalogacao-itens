/* js/sessao-gravador.js — [222ª] 🎥 Captura de sessão do "Ver em 3D" (window.SessaoGravador), junto do ⏺ Gravador de passos.
 *
 * Pedido: "Adicione, como se fosse uma filmagem, mas é uma captura das posições do personagem no cenário e estados das coisas. Para que se
 * possa investigar, por exemplo, gargalos que geram queda de FPS e outras situações. Além do mapa em questão, assim se pode reproduzir
 * fielmente o exato comportamento que se teve dentro do app para gerar a situação de bug ou outra coisa semelhante. Por exemplo: 'Estava
 * andando perto da porta de metal amarela e o fps cai, quando me afasto da porta o fps volta ao normal'."
 *
 * O QUE GRAVA (formato 'sessao-3d/1', um JSON):
 *   • cabeçalho: o MAPA inteiro no início (cópia), as configurações 3D, o aparelho (navegador, GPU via WEBGL_debug_renderer_info, núcleos,
 *     memória, tela, pixel ratio) e a versão do app (cache do service worker);
 *   • quadros a 10 Hz: tempo, câmera (x, y, z, yaw, pitch, gravidade/voo, sentado), FPS e tempo de quadro (médio e o pior da janela),
 *     draw calls, triângulos, geometrias, texturas, programas de shader, objetos desenhados, memória JS (quando o navegador informa);
 *   • a cada 1 s: os objetos mais perto (até 6 m) — id, tipo, nome, distância;
 *   • eventos: teclas, cliques no 3D (o que foi clicado), mudanças de estado de objetos/portas (Mapping.updateObject/addObject/removeObject/
 *     updateDoor, portas de metal, gavetas…) com o "patch" aplicado — é isso que permite reproduzir;
 *   • QUEDAS DE FPS detectadas na hora (FPS < 60 % da mediana dos últimos 3 s): posição, objetos perto e os objetos NA TELA que mais pesam
 *     (triângulos), draw calls/triângulos no momento — vira o "relatório" ("perto da porta de metal amarela: 12 fps, 48 mil triângulos").
 * REPRODUZIR: abre o arquivo, importa o mapa gravado como um mapa novo "(reprodução)", entra no 3D e refaz o caminho da câmera e os
 * eventos no mesmo tempo, com uma barra de tempo (pausar, velocidade, pular para as quedas) e o FPS gravado × o FPS agora.
 * Nada sai do aparelho: o arquivo só é gerado quando se clica em baixar.
 */
(function () {
  'use strict';
  const HZ = 10, MAX_QUADROS = 18000;   /* 30 min a 10 Hz */
  const V3 = () => window.View3D;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, Object.assign({ duration: 2600 }, o || {})); } catch (e) { /* ignora */ } };

  const S = { on: false, t0: 0, cab: null, quadros: [], eventos: [], quedas: [], perto: [], _dts: [], _tq: 0, _tp: 0, _tQueda: 0, _fpsHist: [], ultima: null };

  function aparelho() {
    const d = { navegador: navigator.userAgent, nucleos: navigator.hardwareConcurrency || null, memoriaGB: navigator.deviceMemory || null, tela: [screen.width, screen.height], janela: [innerWidth, innerHeight], pixelRatio: devicePixelRatio };
    try { const eng = V3() && V3()._engine, gl = eng && eng.renderer && eng.renderer.getContext && eng.renderer.getContext(); if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); d.gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); d.gpuFabricante = x ? gl.getParameter(x.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR); d.webgl = gl.getParameter(gl.VERSION); } } catch (e) { /* ignora */ }
    return d;
  }
  function versaoApp() { try { const s = [...document.scripts].map((x) => x.src).find((u) => /app\.js/.test(u)); return s || ''; } catch (e) { return ''; } }

  // ─────────────────────────── gravação ───────────────────────────
  function iniciar() {
    const V = V3(); if (!V || !V._map || !V._engine) { toast('Abra o "Ver em 3D" antes de capturar a sessão.', { type: 'warn' }); return false; }
    S.on = true; S.t0 = performance.now(); S.quadros = []; S.eventos = []; S.quedas = []; S.perto = []; S._dts = []; S._fpsHist = []; S._tq = 0; S._tp = 0; S._tQueda = 0;
    let cfg = {}; try { cfg = JSON.parse(JSON.stringify((window.MapConfig && MapConfig._cache) || {})); } catch (e) { cfg = {}; }
    S.cab = { formato: 'sessao-3d/1', app: 'catalogacao-itens', versao: versaoApp(), inicio: new Date().toISOString(), aparelho: aparelho(), config: cfg, mapa: JSON.parse(JSON.stringify(V._map)), mapaId: V._map.id, mapaNome: V._map.nome };
    evento('inicio', { camera: cam(V) });
    marcar(true);
    toast('🎥 Capturando a sessão (posições, FPS e estados)…');
    return true;
  }
  function parar() { if (!S.on) return null; evento('fim', { camera: cam(V3()) }); S.on = false; marcar(false); S.ultima = montar(); toast('🎥 Captura encerrada: ' + S.quadros.length + ' quadros, ' + S.quedas.length + ' quedas de FPS.'); return S.ultima; }
  function montar() { return Object.assign({}, S.cab, { fim: new Date().toISOString(), duracao: r3((performance.now() - S.t0) / 1000), hz: HZ, quadros: S.quadros, eventos: S.eventos, quedas: S.quedas, perto: S.perto, passos: (window.StepRecorder && StepRecorder.eventos ? StepRecorder.eventos().slice(-500) : []) }); }
  function baixar(dados) {
    const d = dados || S.ultima || (S.on ? montar() : null); if (!d) { toast('Nenhuma captura ainda.', { type: 'warn' }); return; }
    const f = new Date(), p2 = (n) => String(n).padStart(2, '0'), nome = 'sessao3d-' + f.getFullYear() + p2(f.getMonth() + 1) + p2(f.getDate()) + '-' + p2(f.getHours()) + p2(f.getMinutes()) + '.json';
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } catch (e) { toast('Não foi possível baixar: ' + e.message, { type: 'error' }); }
  }
  const agoraS = () => r3((performance.now() - S.t0) / 1000);
  function cam(V) { const c = V && V._camera; return c ? { x: r3(c.x), y: r3(c.y), z: r3(c.z), yaw: r3(c.yaw || 0), pitch: r3(c.pitch || 0) } : null; }
  function evento(tipo, dados) { if (!S.on) return; S.eventos.push(Object.assign({ t: agoraS(), tipo }, dados || {})); if (S.eventos.length > 20000) S.eventos.shift(); }

  /** Chamado a cada quadro do 3D (gancho no View3D._update). */
  function quadro(V, delta) {
    if (!S.on) return; const dt = Math.max(0.0001, +delta || 0.016); S._dts.push(dt);
    const ag = performance.now(); if (ag - S._tq < 1000 / HZ) return; S._tq = ag;
    const dts = S._dts.splice(0), med = dts.reduce((a, b) => a + b, 0) / dts.length, pior = Math.max(...dts), fps = 1 / med;
    const eng = V._engine, inf = (eng && eng.renderer && eng.renderer.info) || {}, ri = eng && eng.getRenderInfo ? eng.getRenderInfo() : {};
    const q = { t: agoraS(), c: cam(V), fps: Math.round(fps * 10) / 10, ms: r3(med * 1000), msPior: r3(pior * 1000), calls: (inf.render && inf.render.calls) || 0, tri: (inf.render && inf.render.triangles) || 0,
      geo: (inf.memory && inf.memory.geometries) || 0, tex: (inf.memory && inf.memory.textures) || 0, prog: (inf.programs && inf.programs.length) || 0, obj: ri.desenhados != null ? ri.desenhados : null, voo: V._gravityEnabled === false ? 1 : 0 };
    if (V._sentado) q.sentado = V._sentado.o && V._sentado.o.id;
    if (performance.memory) q.heapMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
    S.quadros.push(q); if (S.quadros.length > MAX_QUADROS) S.quadros.shift();
    if (ag - S._tp > 1000) { S._tp = ag; S.perto.push({ t: q.t, objs: pertoDe(V, 6, 8) }); }
    /* queda de FPS: abaixo de 60 % da mediana dos últimos 3 s (e abaixo de 45 fps) */
    S._fpsHist.push(fps); if (S._fpsHist.length > HZ * 3) S._fpsHist.shift();
    const ord = S._fpsHist.slice().sort((a, b) => a - b), mediana = ord[ord.length >> 1];
    if (S._fpsHist.length >= HZ && fps < mediana * 0.6 && fps < 45 && ag - S._tQueda > 3000) { S._tQueda = ag; S.quedas.push({ t: q.t, fps: q.fps, mediana: Math.round(mediana), c: q.c, calls: q.calls, tri: q.tri, perto: pertoDe(V, 6, 8), pesadosNaTela: pesados(V, 6) }); }
  }
  function nomeObj(o) { return o.nome || o.tipo || o.id; }
  function pertoDe(V, raio, n) {
    const c = V._camera, map = V._map; if (!c || !map) return [];
    const out = []; (map.objects || []).forEach((o) => { const d = Math.hypot(o.x - c.x, o.y - c.z); if (d <= raio) out.push({ id: o.id, tipo: o.tipo, nome: nomeObj(o), d: r3(d) }); });
    (map.portas || []).forEach((p) => { const d = Math.hypot(p.x - c.x, p.y - c.z); if (d <= raio) out.push({ id: p.id, tipo: 'porta:' + (p.tipo || 'padrao'), nome: p.nome || 'Porta', d: r3(d) }); });
    return out.sort((a, b) => a.d - b.d).slice(0, n);
  }
  /** Objetos NA TELA (frustum) com mais triângulos — só nas quedas (custa um pouco). */
  function pesados(V, n) {
    const eng = V._engine, T = eng && eng.THREE; if (!T || !eng.camera3 || !eng._group) return [];
    const fr = new T.Frustum(), m = new T.Matrix4().multiplyMatrices(eng.camera3.projectionMatrix, eng.camera3.matrixWorldInverse); fr.setFromProjectionMatrix(m);
    const por = new Map(), box = new T.Box3();
    eng._group.traverse((x) => {
      if (!x.isMesh || x.visible === false || !x.geometry) return; const pk = x.userData && x.userData.pick, ref = pk && pk.ref; const chave = ref ? (ref.id || ref) : (x.name || x.parent && x.parent.name || 'sem-nome');
      box.setFromObject(x); if (box.isEmpty() || !fr.intersectsBox(box)) return;
      const g = x.geometry, tri = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (x.isInstancedMesh ? x.count : 1);
      const e = por.get(chave) || { id: ref && ref.id, tipo: ref ? (ref.tipo || pk.type) : (pk ? pk.type : 'malha'), nome: ref ? (ref.nome || ref.tipo) : chave, tri: 0, malhas: 0 }; e.tri += tri; e.malhas++; por.set(chave, e);
    });
    return [...por.values()].sort((a, b) => b.tri - a.tri).slice(0, n).map((e) => Object.assign(e, { tri: Math.round(e.tri) }));
  }

  // ─────────────────────────── ganchos de estado (para reproduzir) ───────────────────────────
  function ganchos() {
    const M = window.Mapping;
    if (M && !M._sessaoPatch) {
      M._sessaoPatch = true;
      ['updateObject', 'updateDoor', 'updateWindow', 'updateWall'].forEach((fn) => { const o = M[fn]; if (typeof o !== 'function') return; M[fn] = function (map, id, patch) { const r = o.apply(this, arguments); try { if (S.on && V3() && map === V3()._map) evento('patch', { alvo: fn.replace('update', '').toLowerCase(), id, patch: JSON.parse(JSON.stringify(patch || {})) }); } catch (e) { /* ignora */ } return r; }; });
      const add = M.addObject; if (typeof add === 'function') M.addObject = function (map) { const r = add.apply(this, arguments); try { if (S.on && V3() && map === V3()._map && r) evento('add', { obj: JSON.parse(JSON.stringify(r)) }); } catch (e) { /* ignora */ } return r; };
      const rm = M.removeObject; if (typeof rm === 'function') M.removeObject = function (map, id) { const r = rm.apply(this, arguments); try { if (S.on && V3() && map === V3()._map) evento('remove', { id }); } catch (e) { /* ignora */ } return r; };
    }
    const MD = window.MetalDoors; if (MD && MD.gravarPorta && !MD._sessaoPatch) { MD._sessaoPatch = true; const g = MD.gravarPorta; MD.gravarPorta = function (id, patch) { try { evento('patch', { alvo: 'door', id, patch: JSON.parse(JSON.stringify(patch || {})) }); } catch (e) { /* ignora */ } return g.apply(this, arguments); }; }
    const I = window.Interacao; if (I && I.gravarObj && !I._sessaoPatch) { I._sessaoPatch = true; const g = I.gravarObj; I.gravarObj = function (id, patch) { try { evento('patch', { alvo: 'object', id, patch: JSON.parse(JSON.stringify(patch || {})) }); } catch (e) { /* ignora */ } return g.apply(this, arguments); }; }
    const V = V3(); if (V && V._update && !V._sessaoPatch) {
      V._sessaoPatch = true; const u = V._update;
      V._update = function (delta) { const r = u.apply(this, arguments); try { quadro(this, delta); Player.quadro(this); } catch (e) { /* nunca derruba o 3D */ } return r; };
    }
    return !!(V && V._sessaoPatch);
  }
  document.addEventListener('keydown', (e) => { if (!S.on || e.repeat) return; const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; evento('tecla', { code: e.code }); }, true);
  document.addEventListener('keyup', (e) => { if (!S.on) return; const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; if (/^(Key[WASDEQ]|Space|ShiftLeft|ShiftRight|Arrow\w+)$/.test(e.code)) evento('teclaSolta', { code: e.code }); }, true);
  document.addEventListener('pointerdown', (e) => {
    if (!S.on) return; const V = V3(); if (!V || !V._container || !V._container.contains(e.target)) return;
    let alvo = null; try { const eng = V._engine, ray = eng.centerRay(V._camera), h = eng.pickFromRay(ray.origin, ray.dir); if (h) alvo = { tipo: h.type, id: h.id || (h.ref && h.ref.id), nome: h.ref && (h.ref.nome || h.ref.tipo) }; } catch (er) { /* ignora */ }
    evento('clique', { botao: e.button, travado: !!document.pointerLockElement, alvo });
  }, true);

  function marcar(on) {
    const V = V3(), c = V && V._container; if (!c) return; let b = c.querySelector('.v3d-sessao-rec');
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'v3d-sessao-rec'; b.innerHTML = '<span></span> REC <button type="button" title="Parar e baixar a captura">⏹</button>'; (c.querySelector('.view3d-wrap') || c).appendChild(b); b.querySelector('button').onclick = (e) => { e.stopPropagation(); const d = parar(); if (d) baixar(d); }; }
  }

  // ─────────────────────────── relatório ───────────────────────────
  function relatorio(d) {
    d = d || S.ultima; if (!d) return '<p>Nenhuma captura.</p>';
    const q = d.quadros || [], fps = q.map((x) => x.fps).filter(Number.isFinite), med = fps.length ? fps.slice().sort((a, b) => a - b)[fps.length >> 1] : 0, mn = fps.length ? Math.min(...fps) : 0;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const quedas = (d.quedas || []).map((x, i) => `<tr><td>${x.t.toFixed(1).replace('.', ',')} s</td><td><b>${x.fps}</b> (mediana ${x.mediana})</td><td>${(x.perto || []).slice(0, 3).map((p) => esc(p.nome) + ' (' + p.d.toFixed(1).replace('.', ',') + ' m)').join(', ') || '—'}</td><td>${(x.pesadosNaTela || []).slice(0, 3).map((p) => esc(p.nome) + ': ' + (p.tri / 1000).toFixed(1).replace('.', ',') + ' mil tri').join('<br>') || '—'}</td><td>${x.calls} / ${(x.tri / 1000).toFixed(0)} mil</td><td><button type="button" class="btn sm secondary" data-sg-ir="${i}">▶ ir</button></td></tr>`).join('');
    return `<p>${esc(d.mapaNome || '')} · ${d.duracao.toFixed(0)} s · ${q.length} quadros · FPS mediano <b>${med}</b> · mínimo <b>${mn}</b> · ${(d.eventos || []).length} eventos · GPU: ${esc((d.aparelho || {}).gpu || '?')}</p>
      ${quedas ? `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th>Quando</th><th>FPS</th><th>Mais perto</th><th>Mais pesados na tela</th><th>Draw calls / triângulos</th><th></th></tr>${quedas}</table>` : '<p>Nenhuma queda de FPS detectada.</p>'}`;
  }
  function abrirRelatorio(d) {
    d = d || S.ultima; document.getElementById('sg-rel')?.remove();
    const m = document.createElement('div'); m.id = 'sg-rel'; m.className = 'modal-backdrop'; m.style.zIndex = '10006';
    m.innerHTML = `<div class="modal-sheet" style="max-width:900px;max-height:86vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">🎥 Captura de sessão — relatório</h3><button type="button" class="icon-btn sm" id="sg-fechar">✕</button></div><div style="font-size:13px;line-height:1.5">${relatorio(d)}</div><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn" id="sg-play">▶ Reproduzir</button><button type="button" class="btn secondary" id="sg-baixar">💾 Baixar JSON</button></div></div>`;
    document.body.appendChild(m);
    const fechar = () => m.remove(); m.querySelector('#sg-fechar').onclick = fechar; m.addEventListener('pointerdown', (e) => { if (e.target === m) fechar(); });
    m.querySelector('#sg-baixar').onclick = () => baixar(d);
    m.querySelector('#sg-play').onclick = () => { fechar(); Player.carregar(d); };
    m.querySelectorAll('[data-sg-ir]').forEach((b) => { b.onclick = () => { fechar(); Player.carregar(d, Math.max(0, d.quedas[+b.dataset.sgIr].t - 2)); }; });
  }

  // ─────────────────────────── reprodução ───────────────────────────
  const Player = {
    d: null, t: 0, vel: 1, pausado: false, _ult: 0, _iev: 0, ativo: false, _gravAntes: null,
    async carregar(d, tInicial) {
      if (!d || d.formato !== 'sessao-3d/1' || !d.mapa) { toast('Arquivo de captura inválido.', { type: 'error' }); return; }
      const mapa = JSON.parse(JSON.stringify(d.mapa)); mapa.id = (d.mapaId || 'mapa') + '-reproducao'; mapa.nome = (d.mapaNome || 'Mapa') + ' (reprodução)';
      try { await DB.importMaps([mapa], 'substituir'); await DB.setCurrentMap(mapa.id); } catch (e) { toast('Não foi possível importar o mapa gravado: ' + e.message, { type: 'error' }); return; }
      if (window.App && App.openView3D) await App.openView3D(mapa.id);
      const espera = () => new Promise((r) => { const t0 = performance.now(); const f = () => { const V = V3(); if (V && V._engine && V._engine.scene && V._map && V._map.id === mapa.id) r(true); else if (performance.now() - t0 > 60000) r(false); else setTimeout(f, 200); }; f(); });
      if (!(await espera())) { toast('O 3D não abriu para reproduzir.', { type: 'error' }); return; }
      ganchos();
      this.d = d; this.t = 0; this._iev = 0; this.vel = 1; this.pausado = false; this.ativo = true; this._ult = performance.now(); const V = V3(); this._gravAntes = V._gravityEnabled; V._gravityEnabled = false;
      if (tInicial) this.pular(tInicial);
      this.hud();
      toast('▶ Reproduzindo a sessão gravada (' + d.duracao.toFixed(0) + ' s).');
    },
    parar() { this.ativo = false; const V = V3(); if (V && this._gravAntes != null) V._gravityEnabled = this._gravAntes; const h = document.querySelector('.v3d-sessao-player'); if (h) h.remove(); },
    pular(t) { this.t = Math.max(0, Math.min(this.d.duracao, t)); this._iev = 0; const V = V3(); /* reaplica do zero os eventos até t (estado coerente com o momento) */ (this.d.eventos || []).forEach((e, i) => { if (e.t <= this.t) { this.aplicarEvento(V, e); this._iev = i + 1; } }); },
    aplicarEvento(V, e) {
      if (!V || !V._map) return; const map = V._map, eng = V._engine;
      try {
        if (e.tipo === 'patch') {
          if (e.alvo === 'door') { const d = (map.portas || []).find((x) => x.id === e.id); if (d) Object.assign(d, e.patch); const d2 = eng && eng.mapData && (eng.mapData.portas || []).find((x) => x.id === e.id); if (d2 && d2 !== d) Object.assign(d2, e.patch); }
          else if (e.alvo === 'object') { const o = (map.objects || []).find((x) => x.id === e.id); if (o) { Object.assign(o, e.patch); if (eng && eng.rebuildObjectIncremental && !('abertos' in e.patch) && !('x' in e.patch && Object.keys(e.patch).length === 1)) eng.rebuildObjectIncremental(o); } }
          else if (e.alvo === 'wall') { const w = (map.walls || []).find((x) => x.id === e.id); if (w) Object.assign(w, e.patch); }
          else if (e.alvo === 'window') { const w = (map.janelas || []).find((x) => x.id === e.id); if (w) Object.assign(w, e.patch); }
        } else if (e.tipo === 'add' && e.obj && !(map.objects || []).some((x) => x.id === e.obj.id)) { map.objects.push(JSON.parse(JSON.stringify(e.obj))); if (eng && eng.rebuildObjectIncremental) eng.rebuildObjectIncremental(map.objects[map.objects.length - 1]); }
        else if (e.tipo === 'remove') { const i = (map.objects || []).findIndex((x) => x.id === e.id); if (i >= 0) { map.objects.splice(i, 1); if (V._rebuildScene) V._rebuildScene(); } }
      } catch (er) { console.warn('[SessaoGravador] evento', er); }
    },
    quadro(V) {
      if (!this.ativo || !this.d) return; const ag = performance.now(), dt = (ag - this._ult) / 1000; this._ult = ag;
      if (!this.pausado) this.t = Math.min(this.d.duracao, this.t + dt * this.vel);
      const q = this.d.quadros; if (!q.length) return;
      let i = 0, lo = 0, hi = q.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (q[m].t <= this.t) { i = m; lo = m + 1; } else hi = m - 1; }
      const a = q[i], b = q[Math.min(q.length - 1, i + 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (this.t - a.t) / (b.t - a.t))) : 0;
      if (a.c && b.c) { const c = V._camera, L = (u, v) => u + (v - u) * k; let dy = b.c.yaw - a.c.yaw; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; c.x = L(a.c.x, b.c.x); c.y = L(a.c.y, b.c.y); c.z = L(a.c.z, b.c.z); c.yaw = a.c.yaw + dy * k; c.pitch = L(a.c.pitch, b.c.pitch); if (V._vel) { V._vel.x = V._vel.y = V._vel.z = 0; } }
      const ev = this.d.eventos || []; while (this._iev < ev.length && ev[this._iev].t <= this.t) { this.aplicarEvento(V, ev[this._iev]); this._iev++; }
      this._fpsAgora = (this._fpsAgora || 60) * 0.9 + (dt > 0 ? 1 / dt : 60) * 0.1;
      if (ag - (this._tHud || 0) > 150) { this._tHud = ag; this.atualizarHud(a); }
      if (this.t >= this.d.duracao && !this.pausado) { this.pausado = true; this.atualizarHud(a); }
    },
    hud() {
      const V = V3(), c = V && V._container; if (!c) return; c.querySelectorAll('.v3d-sessao-player').forEach((x) => x.remove());
      const h = document.createElement('div'); h.className = 'v3d-sessao-player';
      const marcas = (this.d.quedas || []).map((q, i) => `<i data-q="${i}" style="left:${(q.t / this.d.duracao * 100).toFixed(2)}%" title="Queda: ${q.fps} fps"></i>`).join('');
      h.innerHTML = `<button type="button" data-a="pp" title="Pausar / continuar">⏸</button><div class="sg-barra"><div class="sg-prog"></div>${marcas}</div><select data-a="vel" title="Velocidade">${[0.25, 0.5, 1, 2, 4].map((v) => `<option value="${v}" ${v === 1 ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select><span class="sg-info"></span><button type="button" data-a="rel" title="Relatório das quedas de FPS">📊</button><button type="button" data-a="x" title="Sair da reprodução">✕</button>`;
      (c.querySelector('.view3d-wrap') || c).appendChild(h);
      h.querySelector('[data-a=pp]').onclick = () => { this.pausado = !this.pausado; if (!this.pausado && this.t >= this.d.duracao) this.pular(0); };
      h.querySelector('[data-a=vel]').onchange = (e) => { this.vel = +e.target.value; };
      h.querySelector('[data-a=x]').onclick = () => this.parar();
      h.querySelector('[data-a=rel]').onclick = () => abrirRelatorio(this.d);
      h.querySelector('.sg-barra').onclick = (e) => { const q = e.target.closest('[data-q]'); if (q) { this.pular(Math.max(0, this.d.quedas[+q.dataset.q].t - 2)); return; } const r = e.currentTarget.getBoundingClientRect(); this.pular((e.clientX - r.left) / r.width * this.d.duracao); };
    },
    atualizarHud(q) {
      const h = document.querySelector('.v3d-sessao-player'); if (!h) return;
      h.querySelector('.sg-prog').style.width = (this.t / this.d.duracao * 100).toFixed(2) + '%';
      h.querySelector('[data-a=pp]').textContent = this.pausado ? '▶' : '⏸';
      h.querySelector('.sg-info').textContent = this.t.toFixed(1).replace('.', ',') + ' / ' + this.d.duracao.toFixed(0) + ' s · gravado: ' + (q ? q.fps : '?') + ' fps · agora: ' + Math.round(this._fpsAgora || 0) + ' fps';
    },
  };

  // ─────────────────────────── controles (seção do Gravador de passos) ───────────────────────────
  function controlsHtml(idp) {
    return `<div class="sg-ctrl" style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border)">
      <div style="font-weight:600;margin-bottom:4px" title="Como uma filmagem, mas grava as posições do personagem, o FPS e os estados das coisas no Ver em 3D, junto com o mapa — para reproduzir exatamente o que aconteceu e achar gargalos (ex.: o FPS cai perto de um objeto)">🎥 Captura de sessão (Ver em 3D)</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="${idp}-sg-rec">⏺ Capturar sessão</button><button type="button" class="btn secondary sm" id="${idp}-sg-stop" title="Para a captura e baixa o arquivo JSON">⏹ Parar e baixar</button>
      <button type="button" class="btn secondary sm" id="${idp}-sg-rel" title="Quedas de FPS da última captura, com os objetos perto e os mais pesados na tela">📊 Relatório</button><button type="button" class="btn secondary sm" id="${idp}-sg-abrir" title="Abre um arquivo de captura (.json) e reproduz no 3D">▶ Reproduzir arquivo…</button></div>
      <div class="sg-estado" id="${idp}-sg-info" style="font-size:12px;opacity:.75;margin-top:4px"></div></div>`;
  }
  function wireControls(raiz, idp) {
    if (!raiz) return; const q = (x) => raiz.querySelector('#' + idp + '-sg-' + x);
    const info = () => { const i = q('info'); if (i) i.textContent = S.on ? '🔴 Capturando — ' + S.quadros.length + ' quadros, ' + S.quedas.length + ' quedas de FPS' : S.ultima ? 'Última captura: ' + S.ultima.duracao.toFixed(0) + ' s, ' + S.ultima.quedas.length + ' quedas de FPS' : 'Abra o Ver em 3D e clique em Capturar.'; };
    const rec = q('rec'); if (rec) rec.onclick = () => { if (!S.on) iniciar(); info(); };
    const st = q('stop'); if (st) st.onclick = () => { const d = parar(); if (d) baixar(d); info(); };
    const rl = q('rel'); if (rl) rl.onclick = () => abrirRelatorio();
    const ab = q('abrir'); if (ab) ab.onclick = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); document.querySelectorAll('.modal-backdrop').forEach((m) => { if (m.querySelector('.mapconfig-sheet')) m.remove(); }); abrirRelatorio(d); } catch (e) { toast('Arquivo inválido: ' + e.message, { type: 'error' }); } }; inp.click(); };
    info();
  }
  /* liga os controles dentro da seção do ⏺ Gravador de passos (mesma seção nas Configurações 2D e 3D) */
  function ganchoStepRecorder() {
    const SR = window.StepRecorder; if (!SR || SR._sessaoPatch) return !!SR; SR._sessaoPatch = true;
    const h = SR.controlsHtml, w = SR.wireControls;
    SR.controlsHtml = function (idp) { return h.call(this, idp) + controlsHtml(idp); };
    SR.wireControls = function (raiz, idp) { w.call(this, raiz, idp); wireControls(raiz, idp); };
    return true;
  }
  function iniciarModulo() { ganchoStepRecorder(); ganchos(); }
  iniciarModulo(); document.addEventListener('DOMContentLoaded', iniciarModulo); setTimeout(iniciarModulo, 1500);
  window.SessaoGravador = { iniciar, parar, baixar, montar, relatorio, abrirRelatorio, Player, estado: S, _quadro: quadro, _pertoDe: pertoDe, _pesados: pesados };
})();
