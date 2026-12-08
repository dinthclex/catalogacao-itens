/* =====================================================================================================================
 * js/painel-quadro.js — [242ª rodada, 14/10/2026] PAINEL DO QUADRO + ORÇAMENTO DE LÓGICA POR QUADRO — window.PainelQuadro.
 *
 * Pedido: "Coloque um painel com as informações do que está sendo renderizado naquele quadro, acessível pelas configurações 3D, tempos,
 * chamadas desde o início do 'Ver em 3D' e outras informações."
 *
 * 1. MEDIDOR (sempre ligado, custo de 2 leituras de relógio por sistema): mede, a cada quadro do "Ver em 3D", o tempo de CPU de cada sistema
 *    (simulador de PCs, elétrica, ganchos por quadro de cada módulo, relógio/energia/chamados, física e câmera, scripts, gatilhos, chão, trena,
 *    corte por chunk, limite de objetos, mira, desenho e sombra), as chamadas de desenho/triângulos/linhas/pontos de TODAS as passadas do
 *    renderer (cena, sombra, minimapa…) e, quando o navegador tem EXT_disjoint_timer_query_webgl2, o tempo de GPU do quadro.
 * 2. ACUMULADOS desde que o "Ver em 3D" abriu: quadros, tempo, FPS médio, chamadas de desenho e triângulos somados, quadros lentos
 *    (> 33 ms e > 100 ms), pior quadro, shaders compilados, redesenhos do mapa de sombra e o nº de chamadas e o tempo total de cada sistema.
 * 3. ORÇAMENTO DE LÓGICA POR QUADRO (Configurações 3D › "Orçamento de lógica por quadro", ms; 0 = sem limite): quando a lógica do quadro já
 *    gastou o orçamento, os sistemas caros e adiáveis (ganchos por quadro que não mexem na câmera, simulador de PCs, elétrica, scripts
 *    longe da câmera) pulam ESTE quadro e rodam no seguinte com o tempo acumulado (nenhum fica mais de 3 quadros sem rodar; os scripts
 *    a até 10 m da câmera rodam sempre). É o "time slicing" dos motores de jogo: o custo por quadro deixa de crescer com o tamanho do mapa.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const agora = () => performance.now();
  const Q = { cur: null, ult: null, hist: [], acum: null, sis: new Map(), _eng: null, gpu: { ok: null, ms: null, pend: [] } };
  Q.orcamento = () => { const v = +cfg().orcamentoLogica; return Number.isFinite(v) ? Math.max(0, v) : 6; };

  // ─────────────────────────── medidor ───────────────────────────
  function novoQuadro(t) { return { t0: t, logica: 0, render: 0, sombra: 0, dc: 0, dcSombra: 0, tri: 0, linhas: 0, pontos: 0, passadas: 0, pulados: 0, sis: new Map() }; }
  function zerarAcum(eng) {
    const R = eng && eng.renderer;
    Q.acum = { t0: agora(), quadros: 0, cpu: 0, dc: 0, tri: 0, lentos33: 0, lentos100: 0, pior: 0, sombras: 0, programas0: R && R.info && R.info.programs ? R.info.programs.length : 0, pulados: 0, sis: new Map() };
  }
  /** soma `dt` (ms) ao sistema `rot` no quadro atual e nos acumulados; `logica` = conta no orçamento de lógica */
  function somar(rot, dt, logica) {
    const q = Q.cur; if (!q) return;
    q.sis.set(rot, (q.sis.get(rot) || 0) + dt); if (logica) q.logica += dt;
    const A = Q.acum; if (A) { let s = A.sis.get(rot); if (!s) { s = { ms: 0, n: 0 }; A.sis.set(rot, s); } s.ms += dt; s.n++; }
  }
  Q.somar = somar;
  /** [340ª] de quantos em quantos quadros roda a lógica secundária (ganchos que não mexem na câmera). Config `ritmoLogica340`: 'auto' (padrão) = 1 enquanto a lógica do quadro custa pouco; 2 quando a média passa de 4 ms; 3 acima de 8 ms; 4 acima de 14 ms — só em mapas com 1500 objetos ou mais. Um número (1–6) fixa o ritmo. */
  Q.ritmo340 = function (eng) {
    /* só escalona com as mãos livres, andando ou olhando: dirigindo, com uma peça/cabo/item na mão ou com uma ferramenta de construção, tudo roda a cada quadro (o que acompanha a câmera não pode atrasar) */
    { const V0 = window.View3D; if (V0 && (V0._carroControlado || V0._redeCargaSt || V0._caboLigSt || V0._caboMoldarSt || V0._buildTool || V0._sentado || V0._flyToActive || (window.PCSim3D && PCSim3D._mao) || (window.MaoItens && MaoItens._m))) return 1; }
    const v = cfg().ritmoLogica340; if (v != null && v !== 'auto' && v !== '') { const n = Math.round(+v); return n >= 1 ? Math.min(6, n) : 1; }
    const R = Q._rit340 || (Q._rit340 = { n: 1, t: 0, ms: 0 }), t = agora(), u = Q.ult;
    if (u) R.ms = R.ms * 0.95 + (u.logica || 0) * (R.n || 1) * 0.05;   /* custo que a lógica teria rodando todo quadro */
    if (t - R.t > 1000) { R.t = t; const V = window.View3D, m = V && V._map, nObj = m && m.objects ? m.objects.length : 0; R.n = nObj < 1500 ? 1 : R.ms > 14 ? 4 : R.ms > 8 ? 3 : R.ms > 4 ? 2 : 1; }
    return R.n;
  };
  /** embrulha obj[nome] para medir; logica=true soma no orçamento de lógica */
  function medir(obj, nome, rot, logica) {
    if (!obj || typeof obj[nome] !== 'function' || obj[nome]._medido) return;
    const f = obj[nome]; const w = function () { if (!Q.cur) return f.apply(this, arguments); const a = agora(); try { return f.apply(this, arguments); } finally { somar(rot, agora() - a, logica); } };
    w._medido = true; w._orig = f; obj[nome] = w;
  }
  Q.medir = medir;

  /* sistema adiável (orçamento de lógica): pula quando o quadro já gastou o orçamento e roda depois com o delta acumulado */
  function adiavel(obj, nome, rot, posDelta) {
    if (!obj || typeof obj[nome] !== 'function' || obj[nome]._medido) return;
    const f = obj[nome], st = { custo: 0, acc: 0, pulos: 0 };
    const w = function () {
      const args = Array.prototype.slice.call(arguments), d = +args[posDelta] || 0;
      if (!Q.cur) return f.apply(this, args);
      st.acc += d; const orc = Q.orcamento();
      if (orc > 0 && st.custo > 0.3 && st.pulos < 3 && Q.cur.logica + st.custo > orc) { st.pulos++; Q.cur.pulados++; if (Q.acum) Q.acum.pulados++; return undefined; }
      args[posDelta] = Math.min(0.25, st.acc); st.acc = 0; st.pulos = 0;
      const a = agora(); try { return f.apply(this, args); } finally { const dt = agora() - a; st.custo = st.custo * 0.8 + dt * 0.2; somar(rot, dt, true); }
    };
    w._medido = true; w._orig = f; w._st = st; obj[nome] = w;
  }

  /* nome legível de um gancho por quadro: o 1º "objeto.metodo(" ou "funcao(" do corpo */
  function nomeGancho(fn, i) {
    const s = String(fn).slice(0, 400); const m = s.match(/\b([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g) || [];
    const ign = /^(function|if|for|while|try|catch|return|switch|Math\.|Number|String|Array|Object|console|requestAnimationFrame|performance)/;
    const nomes = m.map((x) => x.replace(/\s*\($/, '')).filter((n) => !ign.test(n) && n.length > 2 && !/^(TM|IT|S|E|CE|NM|IR|OD|TR|WS)$/.test(n));
    const mod = nomes.find((n) => /^[A-Z][\w$]*\.[a-z_]/.test(n) && !/^(TM|IT)\(/.test(n));   /* prefere "Modulo.metodo" (ex.: PowerContinuity.passo) */
    if (mod) return 'gancho: ' + mod; if (nomes.length) return 'gancho: ' + nomes[0];
    return 'gancho #' + i;
  }
  function envolverGancho(fn, i) {
    if (fn._medido) return fn;
    const rot = nomeGancho(fn, i), essencial = /camera|_camera|viajar|EYE_HEIGHT|pointerLock/.test(String(fn)), st = { custo: 0, acc: 0, pulos: 0 };
    const w = function (delta, view, eng) {
      if (!Q.cur) return fn.apply(this, arguments);
      st.acc += +delta || 0; const orc = Q.orcamento();
      /* [340ª] "Implemente novas otimização no 2D e no 3D para maior fluidez e desempenho": ritmo da lógica secundária — os ganchos que não mexem na câmera rodam 1 vez a cada N quadros, escalonados (cada um num quadro diferente), com o tempo acumulado; N vem de Q.ritmo340() (automático pelo custo do quadro, ou fixo nas Configurações 3D). */
      const N340 = Q.ritmoN340 || 1; if (!essencial && N340 > 1 && ((Q.nq340 + i) % N340) && st.acc < 0.25) { if (Q.acum) Q.acum.ritmo340 = (Q.acum.ritmo340 || 0) + 1; return undefined; }
      if (!essencial && orc > 0 && st.custo > 0.3 && st.pulos < 3 && Q.cur.logica + st.custo > orc) { st.pulos++; Q.cur.pulados++; if (Q.acum) Q.acum.pulados++; return undefined; }
      const d = Math.min(0.25, st.acc); st.acc = 0; st.pulos = 0;
      const a = agora(); try { return fn.call(this, d, view, eng); } finally { const dt = agora() - a; st.custo = st.custo * 0.8 + dt * 0.2; somar(rot, dt, true); }
    };
    w._medido = true; w._orig = fn; w._st = st; return w;
  }
  function instalarGanchos() {
    const E = window.EnvironmentTimeSystem; if (!E || !Array.isArray(E.porQuadro)) return false;
    const L = E.porQuadro; for (let i = 0; i < L.length; i++) L[i] = envolverGancho(L[i], i);
    if (!L._medido) { L._medido = true; const p = L.push; L.push = function () { for (let i = 0; i < arguments.length; i++) arguments[i] = envolverGancho(arguments[i], this.length + i); return p.apply(this, arguments); }; }
    return true;
  }
  function instalarRelogio() {
    const TM = window.TimeManager; if (!TM || !TM._ouvintes) return false;
    const L = TM._ouvintes.onTick || (TM._ouvintes.onTick = []);
    for (let i = 0; i < L.length; i++) { const f = L[i]; if (f._medido) continue; const rot = nomeGancho(f, i).replace('gancho', 'relógio'); const w = function () { if (!Q.cur) return f.apply(this, arguments); const a = agora(); try { return f.apply(this, arguments); } finally { somar(rot, agora() - a, true); } }; w._medido = true; L[i] = w; }
    if (!TM._medido) { TM._medido = true; const on = TM.on; TM.on = function (ev, fn) { const r = on.apply(this, arguments); if (ev === 'onTick') setTimeout(instalarRelogio, 0); return r; }; }
    return true;
  }

  /* renderer e GPU do motor atual (o "Ver em 3D" cria um motor novo a cada vez que abre) */
  function instalarMotor(eng) {
    const R = eng.renderer; if (!R || R._medido) return; R._medido = true;
    const r0 = R.render; R.render = function () {
      const q = Q.cur; const a = agora(); const out = r0.apply(this, arguments);
      if (q) { const i = R.info.render; q.render += agora() - a; q.dc += i.calls; q.tri += i.triangles; q.linhas += i.lines; q.pontos += i.points; q.passadas++; }
      return out;
    };
    const sm = R.shadowMap; if (sm && typeof sm.render === 'function') { const s0 = sm.render; sm.render = function () { const q = Q.cur; const c0 = R.info.render.calls, a = agora(); const out = s0.apply(this, arguments); const dc = R.info.render.calls - c0; if (q) { q.sombra += agora() - a; q.dcSombra += dc; } if (dc > 0 && Q.acum) Q.acum.sombras++; return out; }; }
    zerarAcum(eng);
  }
  function gpuIni(eng) {
    const G = Q.gpu; if (!Q.aberto) return;
    const gl = eng.renderer && eng.renderer.getContext && eng.renderer.getContext(); if (!gl) return;
    if (G.gl !== gl) { G.gl = gl; G.pend = []; G.ext = (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null; G.ok = !!G.ext; G.t0 = agora(); }
    if (!G.ext || G.ativa) return;
    try { const qq = gl.createQuery(); gl.beginQuery(G.ext.TIME_ELAPSED_EXT, qq); G.ativa = qq; } catch (e) { G.ok = false; G.ext = null; }
  }
  function gpuFim() {
    const G = Q.gpu, gl = G.gl; if (!G.ext || !gl) return;
    if (G.ativa) { try { gl.endQuery(G.ext.TIME_ELAPSED_EXT); G.pend.push(G.ativa); } catch (e) { /* ignora */ } G.ativa = null; }
    while (G.pend.length) {
      const qq = G.pend[0]; let disp = false; try { disp = gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE); } catch (e) { disp = true; }
      if (!disp) break; G.pend.shift();
      try { if (!gl.getParameter(G.ext.GPU_DISJOINT_EXT)) { const ns = gl.getQueryParameter(qq, gl.QUERY_RESULT); G.ms = G.ms == null ? ns / 1e6 : G.ms * 0.8 + ns / 1e6 * 0.2; } gl.deleteQuery(qq); } catch (e) { /* ignora */ }
    }
    if (G.pend.length > 8) { G.pend.splice(0, G.pend.length - 8).forEach((qq) => { try { gl.deleteQuery(qq); } catch (e) { /* ignora */ } }); }
  }

  function inicioQuadro(V) {
    const eng = V && V._engine; if (!eng || !eng.renderer) return;
    if (eng !== Q._eng) { Q._eng = eng; instalarMotor(eng); Q.hist = []; }
    if (!Q.acum) zerarAcum(eng);
    Q.cur = novoQuadro(agora()); gpuIni(eng);
    Q.nq340 = ((Q.nq340 | 0) + 1) % 1000000; Q.ritmoN340 = Q.ritmo340(eng);
  }
  function fimQuadro() {
    const q = Q.cur; if (!q) return; Q.cur = null; gpuFim();
    q.cpu = agora() - q.t0; q.fim = agora(); Q.ult = q; Q.hist.push(q); if (Q.hist.length > 240) Q.hist.shift();
    const A = Q.acum; if (A) { A.quadros++; A.cpu += q.cpu; A.dc += q.dc; A.tri += q.tri; if (q.cpu > A.pior) A.pior = q.cpu; }
    if (Q.hist.length > 1) { const dt = q.t0 - Q.hist[Q.hist.length - 2].t0; if (A) { if (dt > 33.4) A.lentos33++; if (dt > 100) A.lentos100++; } }
  }

  function instalar() {
    const V = window.View3D, E = window.Engine3D; if (!V || !E || !E.prototype || typeof V._loop !== 'function') return false;
    if (!V._medido) {
      V._medido = true; const f = V._loop;
      V._loop = function () { inicioQuadro(this); try { return f.apply(this, arguments); } finally { fimQuadro(); } };
      medir(V, '_update', 'física, câmera e lógica (_update)', false);
      medir(V, '_updateScriptLifecycle', '↳ scripts, portas, LEDs, rede', true);
      medir(V, '_updateScriptProximityTriggers', '↳ gatilhos de proximidade', true);
      medir(V, '_surfaceHeightAt', '↳ altura do chão (colisão)', true);
      medir(V, '_trena3DAtualizarOclusao', 'trena: oclusão das medidas', true);
      const P = E.prototype;
      medir(P, 'render', 'motor: render() total', false);
      medir(P, '_updateDistanceCulling', '↳ corte por chunk/distância', false);
      medir(P, '_updateFrameBudgetCulling', '↳ limite de objetos por quadro', false);
      medir(P, '_updateHoverHighlight', '↳ mira (hover)', false);
      medir(P, '_presentFrame', '↳ desenho (renderer + sombra)', false);
      medir(P, 'getRenderInfo', 'rodapé (getRenderInfo)', false);
      medir(P, '_updateSectorOcclusionCulling', '↳ oclusão por setor', false);
      medir(P, '_updateItemBadgeOcclusion', '↳ etiquetas dos itens', false);
      medir(P, '_updateEffects', '↳ efeitos', false);
      medir(P, '_updateSky', '↳ céu', false);
      medir(P, '_updateRefGrid', '↳ grade/chão que segue a câmera', false);
      medir(P, '_resize', '↳ tamanho/resolução do canvas', false);
      medir(P, 'updateActiveLights', 'luzes ativas (luminárias)', false);
    }
    if (window.PCSim3D) adiavel(window.PCSim3D, 'tick', 'simulador de PCs (tick)', 1);
    if (window.EletricaDisp) adiavel(window.EletricaDisp, 'tick', 'elétrica: teclas e quadros (tick)', 1);
    if (window.EnvironmentTimeSystem) medir(window.EnvironmentTimeSystem, 'tick', 'ambiente: céu, clima e ganchos (tick)', false);
    const g = instalarGanchos(), r = instalarRelogio();
    return !!(V._medido && window.PCSim3D && window.PCSim3D.tick._medido && g && r);
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 30000); }
  document.addEventListener('DOMContentLoaded', instalar);
  setTimeout(instalar, 5000);
  Q.instalar = instalar;

  // ─────────────────────────── scripts com orçamento ───────────────────────────
  /** Roda os scripts da lista: os a até 10 m da câmera sempre; o resto em rodízio até gastar a fatia do orçamento (metade dele). Cada um
   *  recebe o tempo desde a última vez que rodou (no máx. 0,25 s). Sem orçamento (0): todos, todo quadro, como antes. */
  const _ultScript = new WeakMap();
  Q.rodarScripts = function (lista, ctx, dt, view) {
    const C = window.Components; if (!C) return;
    const orc = Q.orcamento(), n = lista.length, t = agora();
    if (!(orc > 0) || n === 0) { for (let i = 0; i < n; i++) C.tickEntity(lista[i], ctx, dt); return; }
    const cam = view && view._camera, fatia = Math.max(1, orc * 0.5), perto = (e) => cam && Number.isFinite(+e.x) && Math.hypot(+e.x - cam.x, +e.y - cam.z) < 10;
    const roda = (e) => { const u = _ultScript.get(e); const d = u == null ? dt : Math.min(0.25, (t - u) / 1000); _ultScript.set(e, t); C.tickEntity(e, ctx, d); };
    let i0 = Q._rr || 0; if (i0 >= n) i0 = 0; let feitos = 0, k = 0;
    for (; k < n; k++) {
      const e = lista[(i0 + k) % n];
      if (perto(e)) { roda(e); continue; }
      if (feitos > 0 && agora() - t > fatia) break;
      roda(e); feitos++;
    }
    for (let j = k; j < n; j++) { const e = lista[(i0 + j) % n]; if (perto(e)) roda(e); else if (Q.cur) Q.cur.pulados++; }   /* os de perto que ficaram depois do corte */
    Q._rr = (i0 + k) % n;
  };

  // ─────────────────────────── painel ───────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n, d) => (n == null || !Number.isFinite(+n)) ? '—' : (+n).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const med = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  let _jan = null, _tmr = null, _cena = { t: 0 };

  function contarCena(eng) {
    if (agora() - _cena.t < 2000 && _cena.eng === eng) return _cena;
    let nos = 0, visitados = 0, malhas = 0; const sc = eng.scene;
    /* mesma regra do three.js: nó com matrixAutoUpdate (ou já forçado) força todos os filhos; os outros só descem se matrixWorldAutoUpdate */
    const rec = (o, force) => { visitados++; const f = force || o.matrixAutoUpdate || o.matrixWorldNeedsUpdate; for (let i = 0; i < o.children.length; i++) { const c = o.children[i]; if (c.matrixWorldAutoUpdate || f) rec(c, f); } };
    if (sc) { sc.traverse((o) => { nos++; if (o.isMesh) malhas++; }); rec(sc, false); }
    _cena = { t: agora(), eng, nos, visitados, malhas, topo: eng._group ? eng._group.children.length : 0 }; return _cena;
  }
  function dados() {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng.renderer) return null;
    const H = Q.hist.filter((q) => q.fim > agora() - 1000), A = Q.acum || {}, R = eng.renderer, c = cfg();
    const fps = H.length > 1 ? (H.length - 1) * 1000 / (H[H.length - 1].t0 - H[0].t0) : 0;
    const sis = new Map(); H.forEach((q) => q.sis.forEach((v, k) => sis.set(k, (sis.get(k) || 0) + v)));
    const u = Q.ult || novoQuadro(0), cs = eng._corteBlocosInfo || {};
    const D = window.Desempenho, RS = window.Residencia, AS = window.Assador, cena = contarCena(eng);
    const tAberto = (agora() - (A.t0 || agora())) / 1000;
    return {
      fps, cpu: med(H.map((q) => q.cpu)), pior1s: H.reduce((m, q) => Math.max(m, q.cpu), 0), logica: med(H.map((q) => q.logica)), render: med(H.map((q) => q.render)), sombra: med(H.map((q) => q.sombra)),
      gpu: Q.gpu.ok === false ? 'indisponível neste navegador' : Q.gpu.ms == null ? (Q.gpu.t0 && agora() - Q.gpu.t0 > 4000 ? 'sem resposta da GPU' : 'medindo…') : fmt(Q.gpu.ms, 1) + ' ms', orc: Q.orcamento(), pulados: med(H.map((q) => q.pulados)),
      dc: u.dc, dcSombra: u.dcSombra, tri: u.tri, linhas: u.linhas, pontos: u.pontos, passadas: u.passadas,
      programas: R.info.programs ? R.info.programs.length : 0, geo: R.info.memory.geometries, tex: R.info.memory.textures,
      luzes: D && D.luzes ? D.luzes(eng) : null,
      cena, cs, desenhados: eng._objetosDesenhados, limite: c.objetoLimitePorFrameAtivo === false ? null : (+c.objetoLimitePorFrame || 1200),
      scripts: D ? D.estat : {}, pool: eng._pool ? (RS && RS.estat.luzesPool) || 0 : null, poolN: eng._pool ? eng._pool.n : 0, poolCand: RS ? RS.estat.luzesCandidatas || 0 : 0, hlod: RS ? RS.estat : {}, as: AS ? AS.estat : {}, modo: c.objetoRenderModo || 'objeto',
      sis: (() => { const L = [...sis.entries()].map(([k, v]) => [k, v / Math.max(1, H.length)]); const tot = (sis.get('motor: render() total') || 0) / Math.max(1, H.length); if (tot > 0) { const filhos = L.filter(([k]) => /^↳ (corte|limite|mira|desenho|oclusão|etiquetas|efeitos|céu|grade|tamanho)/.test(k)).reduce((a, x) => a + x[1], 0); const resto = tot - filhos; if (resto > 0.05) L.push(['↳ outros dentro do render() (módulos que o embrulham)', resto]); } return L.sort((a, b) => b[1] - a[1]); })(),
      acum: { tAberto, quadros: A.quadros || 0, fpsMedio: tAberto > 0 ? (A.quadros || 0) / tAberto : 0, dc: A.dc || 0, tri: A.tri || 0, lentos33: A.lentos33 || 0, lentos100: A.lentos100 || 0, pior: A.pior || 0, sombras: A.sombras || 0, shaders: Math.max(0, (R.info.programs ? R.info.programs.length : 0) - (A.programas0 || 0)), pulados: A.pulados || 0,
        sis: [...(A.sis || new Map()).entries()].sort((a, b) => b[1].ms - a[1].ms) },
    };
  }
  function linhas(d) {
    const L = (k, v, dica) => `<div class="pq-l"${dica ? ` title="${esc(dica)}"` : ''}><span>${esc(k)}</span><b>${v}</b></div>`;
    const lz = d.luzes, cs = d.cs, h = d.hlod || {};
    const sec = (t, corpo) => `<div class="pq-sec"><div class="pq-st">${t}</div>${corpo}</div>`;
    return sec('⏱️ Este quadro (média do último segundo)',
      L('FPS', fmt(d.fps, 1)) + L('CPU do quadro', fmt(d.cpu, 1) + ' ms (pior: ' + fmt(d.pior1s, 1) + ' ms)', 'Tempo do laço do "Ver em 3D" no processador: lógica + envio das chamadas de desenho. Para 60 fps, tudo (CPU e GPU) precisa caber em 16,7 ms.') +
      L('↳ lógica medida', fmt(d.logica, 1) + ' ms' + (d.orc > 0 ? ' (orçamento ' + fmt(d.orc, 1) + ' ms; ' + fmt(d.pulados, 1) + ' adiado(s)/quadro)' : ' (sem orçamento)')) +
      L('↳ renderer (envio à GPU)', fmt(d.render, 1) + ' ms' + (d.sombra ? ' · sombra ' + fmt(d.sombra, 1) + ' ms' : '')) + L('GPU (desenho)', d.gpu, 'EXT_disjoint_timer_query_webgl2: tempo que a placa de vídeo levou para desenhar o quadro.')) +
      sec('🎨 Desenho', L('Chamadas de desenho (draw calls)', fmt(d.dc) + (d.dcSombra ? ' (' + fmt(d.dcSombra) + ' da sombra)' : '')) + L('Passadas do renderer', fmt(d.passadas)) + L('Triângulos', fmt(d.tri)) + L('Linhas · pontos', fmt(d.linhas) + ' · ' + fmt(d.pontos)) +
        L('Shaders · geometrias · texturas', fmt(d.programas) + ' · ' + fmt(d.geo) + ' · ' + fmt(d.tex)) + (lz ? L('Luzes', fmt(lz.acesas) + ' acesa(s) · ' + (lz.sombra ? fmt(lz.sombra) + ' com sombra' : 'sem sombra')) : '') + (d.pool != null ? L('Luzes pontuais (número fixo)', fmt(d.pool) + ' em uso de ' + fmt(d.poolN) + ' · ' + fmt(d.poolCand) + ' candidata(s)', 'A cena tem sempre o mesmo número de luzes pontuais (as luminárias acesas mais perto da câmera): sem recompilar shaders quando luminárias entram ou saem do desenho.') : '')) +
      sec('🧊 Cena e chunks', L('Corte', d.modo === 'chunk' ? 'por setor/chunk' : 'por objeto') + (cs.blocos != null ? L('Blocos no frustum · ativos · total', fmt(cs.dentro) + ' · ' + fmt(cs.ativos) + ' · ' + fmt(cs.blocos)) + L('Células ativas (raio ' + fmt(cs.raio) + ' m)', fmt(cs.celulasAtivas) + ' de ' + fmt(cs.celulas)) + L('Itens candidatos', fmt(cs.itens)) : '') +
        L('Objetos desenhados', fmt(d.desenhados) + (d.limite ? ' de no máx. ' + fmt(d.limite) : '')) + L('Nós na cena · de topo', fmt(d.cena.nos) + ' · ' + fmt(d.cena.topo)) + L('Nós visitados por quadro (matrizes)', fmt(d.cena.visitados), 'Nós que o three.js percorre para atualizar matrizes: os blocos fora dos chunks ativos ficam congelados e não entram aqui.') +
        L('HLOD (fundidas ao longe)', fmt(h.prontas) + ' célula(s) · ' + fmt(h.malhas) + ' malha(s) · ' + fmt(h.pecas) + ' peça(s)' + (h.fila ? ' · ' + fmt(h.fila) + ' na fila' : '')) + L('Assador', fmt((d.as || {}).folhas) + ' peça(s) em ' + fmt((d.as || {}).malhas) + ' malha(s)') +
        L('Scripts', fmt(d.scripts.scripts) + ' rodando de ' + fmt(d.scripts.scriptsTotal))) +
      /* [292ª] aquecedor de shaders/texturas e medidas da Trena (js/desempenho.js) */
      (window.Desempenho292 ? (() => { const e = Desempenho292.estat || {}; return sec('🔥 Aquecimento da GPU e medidas', L('Shaders pedidos antes do 1º desenho', fmt(e.compilados), 'Objetos que entraram na cena com material sem programa: compilados fora do desenho (aquecedor) — antes o 1º desenho travava o quadro esperando a compilação.') + L('Segurados até compilar · na fila', fmt(e.segurados) + ' · ' + fmt(e.fila)) + L('Programas fixos', fmt(e.programasFixos), 'Programas que não são mais destruídos quando o último material sai (evita recompilar o mesmo shader de novo).') + L('Texturas enviadas antes', fmt(e.texturas)) + L('Medidas: ocultas · simplificadas · total', fmt(e.medidasOcultas) + ' · ' + fmt(e.medidasSimples) + ' · ' + fmt(e.medidas))); })() : '') +
      /* [293ª] oclusão das paredes (js/oclusao-cena.js) e shaders do cenário (js/shaders-cenario.js) */
      (window.OclusaoCena ? (() => { const e = OclusaoCena.estat || {}; return sec('🧱 Oclusão (paredes e GPU)', L('Estado', e.ligado ? 'cortando' : ('parado' + (e.motivo ? ' — ' + e.motivo : ''))) + L('Nós fora do desenho (atrás de paredes) · candidatos', fmt(e.cortados) + ' · ' + fmt(e.candidatos), 'Objetos, paredes e peças fundidas cuja caixa não toca nenhuma célula vista a partir do olho.') + L('Paredes que tapam · raios', fmt(e.paredes) + ' · ' + fmt(e.raios)) + L('Visibilidade · corte (ms)', fmt(e.msVis, 2) + ' · ' + fmt(e.msNos, 2)) + (() => { const g = OclusaoCena.estatGPU || {}; return L('GPU: blocos tapados · total', (g.ligado ? fmt(g.escondidos) + ' · ' + fmt(g.blocos) : 'desligada' + (g.motivo && g.motivo !== 'desligado' ? ' — ' + g.motivo : '')), 'Consulta de oclusão: blocos de 8 × 8 m por andar cuja caixa não teve nenhum pixel visível no quadro.') + L('GPU: consultas neste quadro · nós nos blocos', fmt(g.consultas) + ' · ' + fmt(g.nos)); })()); })() : '') +
      (window.ShadersCenario ? (() => { const e = ShadersCenario.estat || {}; return sec('🎨 Shaders do cenário', L('Modo', { completo: 'completos', simples: 'simples (Lambert)', minimo: 'mínimos (matcap)' }[e.modo] || '—') + L('Malhas trocadas · materiais simples', fmt(e.trocados) + ' · ' + fmt(e.materiais))); })() : '') +
      sec('⚙️ Sistemas (ms por quadro)', d.sis.slice(0, 20).map(([k, v]) => L(k, fmt(v, 2))).join('') || '<div class="pq-l"><span>—</span></div>') +
      sec('📈 Desde o início do "Ver em 3D"', L('Aberto há', fmt(d.acum.tAberto, 0) + ' s') + L('Quadros · FPS médio', fmt(d.acum.quadros) + ' · ' + fmt(d.acum.fpsMedio, 1)) + L('Chamadas de desenho (soma)', fmt(d.acum.dc)) + L('Triângulos (soma)', fmt(d.acum.tri)) +
        L('Quadros lentos (> 33 ms · > 100 ms)', fmt(d.acum.lentos33) + ' · ' + fmt(d.acum.lentos100)) + L('Pior quadro (CPU)', fmt(d.acum.pior, 1) + ' ms') + L('Shaders compilados', fmt(d.acum.shaders), 'Cada shader novo trava o quadro enquanto compila (ex.: o número de luzes mudou).') + L('Redesenhos da sombra', fmt(d.acum.sombras)) + L('Sistemas adiados pelo orçamento', fmt(d.acum.pulados)) +
        '<details class="pq-det"><summary>Chamadas e tempo total por sistema</summary>' + d.acum.sis.map(([k, s]) => L(k, fmt(s.n) + '× · ' + fmt(s.ms, 0) + ' ms')).join('') + '</details>');
  }
  function texto(d) { const div = document.createElement('div'); div.innerHTML = linhas(d); return [...div.querySelectorAll('.pq-st, .pq-l')].map((e) => e.classList.contains('pq-st') ? '\n' + e.textContent : e.children[0].textContent + ': ' + (e.children[1] ? e.children[1].textContent : '')).join('\n').trim(); }
  function atualizar() {
    if (!_jan || !_jan.isConnected) { clearInterval(_tmr); _jan = null; Q.aberto = false; return; }
    const d = dados(), corpo = _jan.querySelector('.pq-corpo'); if (!corpo) return;
    if (!d) { corpo.innerHTML = '<p class="pq-vazio">Abra o "Ver em 3D" para ver o que está sendo desenhado em cada quadro.</p>'; return; }
    const det = corpo.querySelector('details'); const aberto = det && det.open; corpo.innerHTML = linhas(d); if (aberto) corpo.querySelector('details').open = true;
  }
  Q.abrir = function () {
    if (_jan && _jan.isConnected) { _jan.style.display = ''; return _jan; }
    _jan = document.createElement('div'); _jan.className = 'painelQuadro'; _jan.id = 'painel-quadroTempos';
    _jan.innerHTML = '<div class="pq-cab"><b>📊 Painel do quadro</b><span><button type="button" data-pq="copiar" title="Copiar como texto">📋</button><button type="button" data-pq="zerar" title="Zerar os acumulados">↺</button><button type="button" data-pq="fechar" title="Fechar">✕</button></span></div><div class="pq-corpo"></div>';
    document.body.appendChild(_jan); Q.aberto = true;
    _jan.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pq]'); if (!b) return; const a = b.dataset.pq;
      if (a === 'fechar') { _jan.remove(); _jan = null; Q.aberto = false; clearInterval(_tmr); }
      else if (a === 'zerar') { zerarAcum(window.View3D && View3D._engine); atualizar(); }
      else if (a === 'copiar') { const d = dados(); if (d && navigator.clipboard) navigator.clipboard.writeText(texto(d)).catch(() => {}); b.textContent = '✔'; setTimeout(() => { b.textContent = '📋'; }, 1200); }
    });
    /* arrastar pelo cabeçalho */
    const cab = _jan.querySelector('.pq-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = _jan.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; _jan.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; _jan.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; _jan.style.right = 'auto'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    atualizar(); clearInterval(_tmr); _tmr = setInterval(atualizar, 250);
    return _jan;
  };
  Q.fechar = () => { if (_jan) { _jan.remove(); _jan = null; } Q.aberto = false; clearInterval(_tmr); };
  Q.dados = dados; Q.texto = () => { const d = dados(); return d ? texto(d) : ''; };
  window.PainelQuadro = Q;
})();
