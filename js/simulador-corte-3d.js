/* =====================================================================================================================
 * js/simulador-corte-3d.js — SIMULADOR DO CORTE DO "VER EM 3D": DESENHO AO VIVO DO QUE CADA OPÇÃO FAZ (window.SimuladorCorte3D)
 *
 * [300ª rodada, 29/10/2026] Pedido (verbatim): "Sobre as opções de corte, deve ter algum desenho renderizado representativa que deve aparecer
 * em uma janela à parte para poder se ter noção do que acontece quando se ativa/desativa, seleciona/deseleciona cada opção dessas."
 *
 * Janela flutuante (não bloqueia as Configurações 3D: dá para mexer nas opções com ela aberta) com uma cena de exemplo renderizada pelo
 * three.js — vista DE CIMA (padrão) ou EM 3D (arrastar gira, roda aproxima):
 *   • a câmera do jogador (seta), o frustum (leque azul até o Fim/far), os anéis da Distância de renderização, do Fim, do corte final
 *     (o menor dos dois), dos chunks ativos, dos cabos, de "objetos pequenos só de perto", da carga (+6 m), da pré-carga, da distância
 *     adaptativa e da lógica — cada um só aparece quando a opção correspondente está valendo;
 *   • a grade dos blocos (setor/chunk): verde = bloco ativo (tudo), azul = bloco dentro da vista além do raio (só estrutura/grandes),
 *     roxo = pré-carregado fora da vista;
 *   • ~330 objetos de exemplo em posições fixas (distribuídos em escala logarítmica de 1,5 a 420 m, para haver objetos em qualquer zoom):
 *     pequenos, médios, grandes (árvores/lajes), paredes com portas e janelas, cabos. Desenhados = cor do tipo; HLOD = magenta (fundidos);
 *     cortados = fantasmas cinza (ou vermelhos quando a opção que os cortou está sob o mouse);
 *   • ao lado, a contagem por motivo (além da distância/Fim, fora do frustum, chunks ativos, cabos, objetos pequenos, oclusão, limites,
 *     não montados) e "Última mudança": qual opção mudou e quantos objetos entraram/saíram do desenho.
 * As regras são uma réplica simplificada das de js/engine3d.js (_corteSetores, _updateFrameBudgetCulling, _cfgRes, _distObrigatoria299,
 * _lodEfetivo) e js/scene-streamer.js (raio de carga), com os valores ATUAIS da tela (lidos ao vivo por Config3DRelacoesCorte.leitor).
 * Tamanhos dos objetos fora de escala (aumentados para aparecer no zoom); distâncias em escala.
 * Renderiza só quando algo muda (sem laço contínuo). JavaScript global puro; usa o THREE global (r160); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
  let J = null;   /* estado da janela aberta */
  /* ─────────── cena de exemplo (sempre a mesma: semente fixa) ─────────── */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gerarCena(hHalf) {
    const R = rng(300), objs = [], paredes = [];
    const P = [[-7, 13, 5, 13], [9, 28, 9, 50], [-34, 58, -12, 62], [22, 92, 48, 97], [-64, 128, -30, 140], [34, 178, 66, 172], [-18, 248, 16, 252], [-12, 7, -12, 22], [70, 40, 70, 75]];
    P.forEach(([x0, z0, x1, z1], i) => {
      const L = Math.hypot(x1 - x0, z1 - z0), w = { x0, z0, x1, z1, h: 2.8, i }; paredes.push(w);
      objs.push({ tipo: 'parede', x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: L / 2, h: 2.8, est: true, sempre: true, ang: Math.atan2(z1 - z0, x1 - x0), L, parede: i, dc: 1 });
      [0.3, 0.7].forEach((f, k) => objs.push({ tipo: k ? 'janela' : 'porta', x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, r: 0.5, h: k ? 1.2 : 2.1, est: true, ang: Math.atan2(z1 - z0, x1 - x0), parede: i, dc: 3 }));
    });
    for (let i = 0; i < 300; i++) {
      const u = R(), d = 1.5 * Math.pow(420 / 1.5, u), naVista = R() < 0.72, a = naVista ? (R() * 2 - 1) * (hHalf + 0.35) : R() * Math.PI * 2, x = Math.sin(a) * d, z = Math.cos(a) * d, t = R();
      if (t < 0.48) objs.push({ tipo: 'pequeno', x, z, r: 0.12 + R() * 0.11, h: 0.15 + R() * 0.2, dc: 1 });
      else if (t < 0.7) objs.push({ tipo: 'medio', x, z, r: 0.45 + R() * 0.8, h: 0.8 + R() * 1.2, dc: 2 });
      else if (t < 0.81) objs.push({ tipo: R() < 0.6 ? 'arvore' : 'laje', x, z, r: 2.4 + R() * 3.8, h: 3 + R() * 6, sempre: true, dc: 2 });
      else if (t < 0.93) objs.push({ tipo: 'cabo', x, z, r: 0.35 + R() * 0.5, h: 0.05, fino: R() < 0.4, ang: R() * Math.PI, dc: 3 });
      else objs.push({ tipo: 'medio', x, z, r: 0.6 + R() * 0.6, h: 1.0, dc: 2 });
    }
    objs.forEach((o) => { o.d = Math.hypot(o.x, o.z); o.a = Math.atan2(o.x, o.z); });
    return { objs, paredes };
  }
  /* ─────────── parâmetros da câmera do jogador ─────────── */
  function camJogador() {
    const e = window.View3D && View3D._engine, c = e && e.camera3;
    const fov = c && c.fov ? c.fov : 72, asp = c && c.aspect ? c.aspect : 16 / 9;
    return { fov, asp, hHalf: Math.atan(Math.tan(fov / 2 * Math.PI / 180) * asp) };
  }
  /* [304ª] pedido verbatim: "Sobre a janela do 'Simulador de corte - o que cada opção faz' os valores apresentados ali devem ser exatos,
     não aproximados. Ou seja, deve acessar os mesmos dados que o restante do 'Ver em 3D' acessa." — com o Ver em 3D aberto, os números
     vêm do PRÓPRIO motor (Engine3D): distância efetiva (_renderDistance, com a adaptativa), Fim real da câmera (camera3.far), corte da cena
     = o mesmo min() do _updateDistanceCulling, raios do _cfgRes (com "a distância manda"), tamanho do bloco e modo do _config, raio de carga
     do SceneStreamer; e o painel mostra as contagens REAIS do quadro (blocos, itens desenhados, montagem). Sem o 3D aberto, as mesmas
     fórmulas do motor aplicadas às Configurações. A cena desenhada continua sendo a de exemplo (os objetos do mapa não cabem num desenho). */
  function motor() { const e = window.View3D && View3D._engine; return e && e.camera3 && e._config && typeof e._renderDistance === 'function' ? e : null; }
  function cfgDoMotor(v, e) {
    const C = e._config, rd = e._renderDistance(), far = e.camera3.far, RC = e._cfgRes ? e._cfgRes() : null;
    v.rd = rd; v.far = far; v.corte = Math.min(rd, far); v.farU = Number.isFinite(+C.cameraZFar) && +C.cameraZFar > 0 ? +C.cameraZFar : null;
    v.manda = e._distObrigatoria299 ? e._distObrigatoria299() > 0 : C.distanciaManda299 !== false;
    v.modo = C.objetoRenderModo || 'objeto'; v.tam = Math.max(2, Number(C.objetoChunkTamanho) || 10);
    if (RC) { v.ativos = RC.ativo; v.grande = RC.grande; v.hlod = RC.hlod; v.hcel = RC.hcel; }
    v.raio = +C.raioChunksAtivos || 32; v.cabos = +C.raioCabos || 10;
    try { const ss = window.SceneStreamer && SceneStreamer.info(e); v.cargaReal = ss && ss.raio != null ? ss.raio : null; v.montagem = ss; } catch (er) { /* segue */ }
    v.infoBlocos = e._corteBlocosInfo || null; v.fonte = 'motor';
    return v;
  }
  function cfgAtual() {
    const sheet = document.querySelector('.mapconfig-sheet #mc-render-distance') ? document.querySelector('.mapconfig-sheet') : document.createElement('div');
    const e = motor();
    if (window.Config3DRelacoesCorte) { const v = Config3DRelacoesCorte.leitor(sheet); return e ? cfgDoMotor(v, e) : Object.assign(v, { fonte: 'config' }); }
    const C = (window.MapConfig && MapConfig._cache) || {}, rd = Math.max(3, +C.renderDistance || 42), far = +C.cameraZFar > 0 ? +C.cameraZFar : Math.max(rd * 2.4, 60);
    return { rd, far, corte: Math.min(rd, far), manda: C.distanciaManda299 !== false, modo: C.objetoRenderModo || 'chunk', tam: 16, ativos: true, raio: 32, grande: 2, cabos: 10, hlod: true, hcel: 48, neb: true, carga: true, lim: true, limN: 1200 };
  }
  /* ─────────── geometria 2D (vista de cima; jogador na origem olhando para +z) ─────────── */
  const dentroLeque = (x, z, hH, far) => { const d = Math.hypot(x, z); if (d > far) return false; if (d < 1e-6) return true; return Math.abs(Math.atan2(x, z)) <= hH; };
  function segCaixa(x0, z0, x1, z1, b) {   /* segmento × caixa (slab) */
    let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const [p, dp, mn, mx] of [[x0, dx, b.x0, b.x1], [z0, dz, b.z0, b.z1]]) { if (Math.abs(dp) < 1e-9) { if (p < mn || p > mx) return false; } else { let a = (mn - p) / dp, c = (mx - p) / dp; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; } }
    return true;
  }
  function caixaNoLeque(b, hH, far) {
    const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]]; if (cs.some(([x, z]) => dentroLeque(x, z, hH, far))) return true;
    if (0 >= b.x0 && 0 <= b.x1 && 0 >= b.z0 && 0 <= b.z1) return true;
    for (const s of [-1, 1]) if (segCaixa(0, 0, Math.sin(s * hH) * far, Math.cos(s * hH) * far, b)) return true;
    for (let i = 0; i < 16; i++) { const a0 = -hH + 2 * hH * i / 16, a1 = -hH + 2 * hH * (i + 1) / 16; if (segCaixa(Math.sin(a0) * far, Math.cos(a0) * far, Math.sin(a1) * far, Math.cos(a1) * far, b)) return true; }
    return false;
  }
  const distCaixa = (b) => Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.z0, Math.min(0, b.z1)));
  function cruza(ax, az, bx, bz, cx, cz, dx, dz) { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return t > 0.001 && t < 0.999 && u >= 0 && u <= 1; }
  /* ─────────── as regras (réplica simplificada do motor) ─────────── */
  function avaliar(cena, v, cam, op) {
    const hH = cam.hHalf, far = v.far, M = v.manda, k = Math.max(1, op.k || 1);
    let corte = v.corte; const adaptOn = !M && op.fpsBaixo;
    if (adaptOn && v.aDist) corte = corte * 0.35;
    const R = { ativo: v.ativos !== false, raio: Math.max(4, v.raio, M ? corte : 0), grande: Math.max(0.25, v.grande), hlod: v.hlod !== false, hcel: Math.max(8, v.hcel), cabos: Math.max(2, v.cabos, M ? corte : 0) };
    const lod = M || v.modo !== 'objeto' ? 0 : (adaptOn && v.aLod ? 8 : (v.lod || 0)), lodR = adaptOn && v.aLod ? 0.5 : 0.25;
    const cargaR = v.cargaReal != null ? v.cargaReal : v.carga ? Math.max(8, corte) + 6 : Infinity,   /* [304ª] o raio do SceneStreamer, quando o 3D está aberto */ raioDet = !M && v.raioDet > 0 && v.raioDet < cargaR ? v.raioDet : 0;
    const tam = Math.max(2, v.tam || 16), blocos = new Map(), cel = new Map();
    const est = (o) => o.est || !R.ativo || o.r >= R.grande;
    cena.objs.forEach((o) => {
      o.motivo = null; o.hlodF = false;
      const dE = Math.max(0, o.d - o.r);
      if (!o.sempre && o.d > cargaR) { o.motivo = 'naoMontado'; return; }
      if (raioDet && !o.est && o.r < 0.3 && o.d > raioDet) { o.motivo = 'naoMontado'; return; }
      if (v.modo === 'objeto') {
        if (dE > corte) { o.motivo = 'distancia'; return; }
      } else {
        const bx = Math.floor(o.x / tam), bz = Math.floor(o.z / tam), kb = bx + ',' + bz; let b = blocos.get(kb);
        if (!b) { b = { x0: bx * tam, x1: (bx + 1) * tam, z0: bz * tam, z1: (bz + 1) * tam, k: kb }; b.dB = distCaixa(b); b.tela = b.dB <= corte && caixaNoLeque(b, hH, far); b.perto = !R.ativo || b.dB <= R.raio; blocos.set(kb, b);
          const ck = Math.floor((b.x0 + tam / 2) / R.hcel) + ',' + Math.floor((b.z0 + tam / 2) / R.hcel); let ce = cel.get(ck); if (!ce) { const cx = Math.floor((b.x0 + tam / 2) / R.hcel), cz = Math.floor((b.z0 + tam / 2) / R.hcel); ce = { x0: cx * R.hcel, x1: (cx + 1) * R.hcel, z0: cz * R.hcel, z1: (cz + 1) * R.hcel }; ce.perto = !R.ativo || distCaixa(ce) <= R.raio; cel.set(ck, ce); } b.cel = ce;
          b.pre = !b.tela && v.pre && b.dB <= corte && (b.dB <= Math.min(v.preRaio || 0, corte) || caixaNoLeque(b, hH + 25 * Math.PI / 180, far)); }
        o.bloco = b;
        if (b.dB > corte) { o.motivo = 'distancia'; return; }
        if (!b.tela) { o.motivo = 'frustum'; return; }
        if (!b.perto && !est(o)) { o.motivo = 'chunks'; return; }
        if (!b.perto && R.hlod && b.cel && !b.cel.perto && (o.tipo === 'parede' || o.tipo === 'porta' || o.tipo === 'janela' || o.r >= R.grande)) o.hlodF = true;
        if (o.tipo === 'cabo' && b.perto && o.d > (o.fino && !M ? Math.min(3, R.cabos) : R.cabos)) { o.motivo = 'cabos'; return; }
      }
      if (dE > far) { o.motivo = 'distancia'; return; }
      if (o.tipo !== 'parede') { const ang = Math.abs(Math.atan2(o.x, o.z)), marg = o.d > 0.01 ? Math.asin(Math.min(1, o.r / o.d)) : Math.PI; if (ang > hH + marg) { o.motivo = 'frustum'; return; } }
      if (lod > 0 && o.r < lodR && dE > lod) { o.motivo = 'lod'; return; }
      if (v.ocl && o.tipo !== 'parede' && o.h <= 2.8 && cena.paredes.some((w) => w.i !== o.parede && cruza(0, 0, o.x, o.z, w.x0, w.z0, w.x1, w.z1))) { o.motivo = 'ocl'; return; }
      if (v.oclGpu && o.tipo !== 'parede') { const tapa = cena.objs.some((q) => q !== o && q.r >= 2.4 && q.h > o.h && q.d + q.r * 0.5 < o.d && !q.motivo && Math.abs(Math.atan2(q.x, q.z) - o.a) < Math.asin(Math.min(1, q.r * 0.7 / Math.max(q.d, 0.1)))); if (tapa) { o.motivo = 'oclGpu'; return; } }
    });
    /* limites por quadro: estruturas primeiro, depois do mais perto ao mais longe (fundidos do HLOD descontados) */
    const vis = cena.objs.filter((o) => !o.motivo && !o.hlodF).sort((a, b) => (est(b) - est(a)) || (a.d - b.d));
    if (!M && v.lim) { const lim = Math.max(1, Math.round(v.limN / k)); vis.slice(lim).forEach((o) => { o.motivo = 'limite'; }); }
    if (!M && v.dc) { const lim = Math.max(1, v.dcN / k); let s = 0; vis.forEach((o) => { if (o.motivo) return; s += o.dc; if (s > lim) o.motivo = 'limiteDc'; }); }
    return { corte, R, lod, cargaR, raioDet, blocos: [...blocos.values()], cel: [...cel.values()], adaptOn };
  }
  const MOTIVOS = [
    ['ok', '● Desenhados', '#e2e8f0'], ['hlod', '▦ Desenhados fundidos (HLOD)', '#d946ef'],
    ['distancia', '○ Além da distância/Fim', '#64748b', 'manda'], ['frustum', '○ Fora do frustum (fora da tela)', '#64748b', 'modo'],
    ['chunks', '✂ Chunks ativos (detalhe além do raio)', '#f59e0b', 'raio'], ['cabos', '✂ Cabos além do raio dos cabos', '#f59e0b', 'cabos'],
    ['lod', '✂ Objetos pequenos só de perto', '#f59e0b', 'lod'], ['ocl', '◐ Atrás das paredes (oclusão)', '#a3a3a3', 'ocl'], ['oclGpu', '◐ Tapados (oclusão na GPU)', '#a3a3a3', 'oclGpu'],
    ['limite', '✂ Limite de objetos por quadro', '#f59e0b', 'limite'], ['limiteDc', '✂ Limite de chamadas de desenho', '#f59e0b', 'limDc'], ['naoMontado', '◌ Não montados (carga por distância)', '#475569', 'carga'],
  ];
  const DESTAQUE_MOTIVOS = { raio: ['chunks'], grande: ['chunks'], cabos: ['cabos'], hlod: ['hlod'], limite: ['limite'], limDc: ['limiteDc'], lod: ['lod'], ocl: ['ocl'], oclGpu: ['oclGpu'], carga: ['naoMontado'], raioDet: ['naoMontado'], manda: ['distancia', 'chunks', 'cabos', 'lod', 'limite', 'limiteDc'], adaptDist: ['distancia'], modo: ['frustum', 'distancia'], tam: ['frustum', 'distancia'] };
  const DESTAQUE_ANEL = { raio: 'raio', grande: 'raio', cabos: 'cabos', lod: 'lod', carga: 'carga', raioDet: 'raioDet', manda: 'corte', adaptDist: 'adapt', precarga: 'pre', logica: 'logica', neblina: 'corte', nebLim: 'corte', hlod: 'raio' };
  const NOMES = { rd: 'Distância de renderização', far: 'Fim (far)', manda: 'A distância de renderização manda', neb: 'Neblina', nebLim: 'Neblina marca o limite', modo: 'Corte por objeto/setor', tam: 'Tamanho do bloco', ativos: 'Só os chunks ativos', raio: 'Raio dos chunks ativos', grande: 'Objetos grandes além do raio', cabos: 'Raio dos cabos', hlod: 'HLOD', hcel: 'Célula do HLOD', logica: 'Lógica só nos chunks ativos', raioLog: 'Raio da lógica', c3d: 'Blocos em 3D', alt: 'Altura do bloco', carga: 'Carregar só até a distância', pre: 'Pré-carga', preRaio: 'Raio da pré-carga', ocl: 'Oclusão pelas paredes', oclGpu: 'Oclusão na GPU', lim: 'Limite de objetos', limN: 'Limite de objetos (nº)', dc: 'Limite de chamadas', dcN: 'Limite de chamadas (nº)', lod: 'Objetos pequenos só de perto', aDist: 'Distância adaptativa', aLod: 'Pequenos só de perto (adaptativo)', raioDet: 'Detalhes pequenos só a até' };
  const fmtV = (k, x) => typeof x === 'boolean' ? (x ? 'ligado' : 'desligado') : typeof x === 'number' ? n1(x) + (/^(rd|far|raio|grande|cabos|hcel|raioLog|alt|preRaio|lod|raioDet|tam)$/.test(k) ? ' m' : '') : x === 'chunk' ? 'por setor/chunk' : x === 'objeto' ? 'por objeto' : String(x);

  /* ─────────── janela ─────────── */
  function estilo() {
    if (document.getElementById('simcorte-css')) return; const st = document.createElement('style'); st.id = 'simcorte-css';
    st.textContent = '.simcorte{position:fixed;right:16px;top:64px;width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 80px);z-index:99990;display:flex;flex-direction:column;background:var(--bg-elev,#141a26);color:var(--text,#e5e7eb);border:1px solid rgba(56,189,248,.55);border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.5);font-size:12.5px;resize:both;overflow:hidden;min-width:300px;min-height:260px}'
      + '.simcorte-cab{display:flex;align-items:center;gap:8px;padding:7px 10px;background:rgba(56,189,248,.12);cursor:move;user-select:none;font-weight:700}'
      + '.simcorte-cab button{margin-left:auto;background:transparent;border:0;color:inherit;font-size:18px;cursor:pointer;line-height:1}'
      + '.simcorte-corpo{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}'
      + '.simcorte-tela{position:relative;width:100%;aspect-ratio:16/10;background:#0b1220;border-radius:8px;overflow:hidden;touch-action:none}'
      + '.simcorte-tela canvas{width:100%!important;height:100%!important;display:block}'
      + '.simcorte-rot{position:absolute;transform:translate(-50%,-110%);font-size:10.5px;font-weight:700;padding:0 4px;border-radius:4px;background:rgba(2,6,23,.72);white-space:nowrap;pointer-events:none}'
      + '.simcorte-barra{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.simcorte-barra label{display:flex;gap:4px;align-items:center;white-space:nowrap}.simcorte-barra select{width:auto!important;min-width:0;padding:1px 4px;height:auto;font-size:12px}'
      + '.simcorte-barra button.on{background:rgba(56,189,248,.25)}'
      + '.simcorte-leg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 10px}'
      + '.simcorte-leg div{display:flex;gap:6px;align-items:baseline;padding:1px 4px;border-radius:4px;cursor:default}.simcorte-leg div:hover,.simcorte-leg div.real{background:rgba(250,204,21,.16)}'
      + '.simcorte-leg b{margin-left:auto;font-variant-numeric:tabular-nums}'
      + '.simcorte-mud{padding:5px 8px;border-radius:6px;background:rgba(250,204,21,.10);border:1px solid rgba(250,204,21,.35);line-height:1.4}'
      + '.simcorte-regras{line-height:1.45;opacity:.9}.simcorte-regras span{display:inline-block;margin-right:8px}';
    document.head.appendChild(st);
  }
  function abrir() {
    if (!window.THREE) { try { Utils.toast('O simulador precisa do three.js carregado.', { type: 'error' }); } catch (e) { /* ignora */ } return; }
    if (J) { J.el.style.display = ''; J.el.style.zIndex = 99990; render(); return; }
    estilo();
    const el = document.createElement('div'); el.className = 'simcorte'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Simulador do corte do Ver em 3D');
    el.innerHTML = '<div class="simcorte-cab" title="Arraste por aqui para mover; o canto de baixo à direita redimensiona">🖼️ Simulador do corte — o que cada opção faz<button type="button" data-x title="Fechar">×</button></div>'
      + '<div class="simcorte-corpo">'
      + '<div class="simcorte-tela" title="Vista do alto: o jogador (seta amarela) olha para cima. Arraste para girar (vista 3D) e use a roda para aproximar/afastar."></div>'
      + '<div class="simcorte-barra">'
      + '<button type="button" class="btn secondary sm on" data-vista="cima" title="Vista do alto (ortográfica): anéis e blocos em escala">⬇ De cima</button>'
      + '<button type="button" class="btn secondary sm" data-vista="3d" title="Vista em perspectiva, por trás e acima do jogador (arraste para girar)">🧊 Em 3D</button>'
      + '<label title="Mostra os objetos cortados como fantasmas (cinza; vermelhos quando a opção que os corta está sob o mouse)"><input type="checkbox" data-fant checked> fantasmas</label>'
      + '<label title="Simula o FPS abaixo do alvo com os campos adaptativos no máximo: a distância adaptativa encolhe para 35 % e os objetos pequenos (adaptativo) ficam a até 8 m — só quando eles estão ligados e &quot;A distância de renderização manda&quot; está desligada."><input type="checkbox" data-fps> simular FPS baixo</label>'
      + '<label title="Cada objeto do desenho vale quantos objetos do mapa (para o limite de objetos/chamadas por quadro fazer sentido na cena de exemplo)">1 objeto = <select data-k><option value="1" title="Cada objeto do desenho vale 1 objeto do mapa (os limites por quadro quase nunca chegam a cortar).">1</option><option value="5" title="Cada objeto do desenho vale 5 objetos do mapa (mapa de ~1.650 objetos).">5</option><option value="25" title="Cada objeto do desenho vale 25 objetos do mapa (mapa de ~8 mil objetos).">25</option><option value="100" title="Cada objeto do desenho vale 100 objetos do mapa (mapa de ~33 mil objetos).">100</option></select> do mapa</label>'
      + '</div>'
      + '<div class="simcorte-regras"></div><div class="simcorte-leg"></div><div class="simcorte-mud" style="display:none"></div>'
      + '<div style="opacity:.65;font-size:11px">Desenho representativo (cena de exemplo): as distâncias estão em escala; o tamanho dos objetos é aumentado para aparecerem no zoom. Os valores (distância, Fim, corte, raios, bloco) são os do motor do "Ver em 3D" — com ele aberto, lidos dele na hora; as contagens do mapa aberto aparecem acima da legenda.</div>'
      + '</div>';
    document.body.appendChild(el);
    const tela = el.querySelector('.simcorte-tela'), T = window.THREE;
    const ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setClearColor(0x0b1220); tela.appendChild(ren.domElement);
    const cam = camJogador(), cena = gerarCena(cam.hHalf);
    const mapa = window.View3D && View3D._map, nObj = mapa && mapa.objects ? mapa.objects.length : 0; const kIni = nObj > 20000 ? 100 : nObj > 5000 ? 25 : nObj > 1000 ? 5 : 1;
    J = { el, tela, ren, T, cam, cena, vista: 'cima', fant: true, fps: false, k: kIni, yaw: 0, pitch: 0.95, zoom: 1, dest: null, ant: null, antCfg: null, rots: [] };
    el.querySelector('[data-k]').value = String(kIni);
    /* ouvintes */
    el.querySelector('[data-x]').addEventListener('click', fechar);
    el.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => { J.vista = b.getAttribute('data-vista'); el.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('on', x === b)); render(); }));
    el.querySelector('[data-fant]').addEventListener('change', (e) => { J.fant = e.target.checked; render(); });
    el.querySelector('[data-fps]').addEventListener('change', (e) => { J.fps = e.target.checked; render(); });
    el.querySelector('[data-k]').addEventListener('change', (e) => { J.k = +e.target.value || 1; render(); });
    /* arrastar a janela pelo cabeçalho */
    { const cab = el.querySelector('.simcorte-cab'); let o = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); o = { x: e.clientX - r.left, y: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
      cab.addEventListener('pointermove', (e) => { if (!o) return; el.style.left = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - o.x)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - o.y)) + 'px'; el.style.right = 'auto'; });
      cab.addEventListener('pointerup', () => { o = null; }); }
    /* girar (vista 3D) e aproximar */
    { let a = null; tela.addEventListener('pointerdown', (e) => { a = { x: e.clientX, y: e.clientY, yaw: J.yaw, pitch: J.pitch }; tela.setPointerCapture(e.pointerId); });
      tela.addEventListener('pointermove', (e) => { if (!a) return; if (J.vista !== '3d') { J.vista = '3d'; el.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('on', x.getAttribute('data-vista') === '3d')); } J.yaw = a.yaw - (e.clientX - a.x) * 0.008; J.pitch = Math.max(0.15, Math.min(1.5, a.pitch + (e.clientY - a.y) * 0.006)); render(); });
      tela.addEventListener('pointerup', () => { a = null; });
      tela.addEventListener('wheel', (e) => { e.preventDefault(); J.zoom = Math.max(0.15, Math.min(4, J.zoom * (e.deltaY > 0 ? 1.15 : 1 / 1.15))); render(); }, { passive: false }); }
    /* ao vivo: config gravada (MapConfig) e campos da tela (antes de gravar) */
    J.onCfg = () => agendar(); if (window.MapConfig && MapConfig.onChange) MapConfig.onChange(J.onCfg);
    J.onDom = (e) => { if (e.target && e.target.closest && e.target.closest('.mapconfig-sheet')) agendar(); }; document.addEventListener('input', J.onDom, true); document.addEventListener('change', J.onDom, true);
    J.ro = window.ResizeObserver ? new ResizeObserver(() => agendar()) : null; if (J.ro) J.ro.observe(tela);
    J.tVivo = setInterval(() => { if (J && motor()) agendar(); }, 1500);   /* [304ª] contagens reais do Ver em 3D atualizadas ao vivo */
    render();
  }
  let _pend = 0; function agendar() { if (_pend || !J) return; _pend = requestAnimationFrame(() => { _pend = 0; render(); }); }
  function fechar() {
    if (!J) return; const j = J; J = null;
    try { if (window.MapConfig && MapConfig.offChange) MapConfig.offChange(j.onCfg); } catch (e) { /* ignora */ }
    document.removeEventListener('input', j.onDom, true); document.removeEventListener('change', j.onDom, true); if (j.ro) j.ro.disconnect(); clearInterval(j.tVivo);
    try { limparCena(j); j.ren.dispose(); j.ren.forceContextLoss && j.ren.forceContextLoss(); } catch (e) { /* ignora */ }
    j.el.remove();
  }
  function limparCena(j) { if (!j.scene) return; j.scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }); j.scene = null; }
  function destacar(chave) { if (!J) return; if (J.dest === chave) return; J.dest = chave; agendar(); }

  /* ─────────── desenho ─────────── */
  function render() {
    if (!J) return; const { T, ren, tela, cam, cena } = J;
    const w = Math.max(50, tela.clientWidth), h = Math.max(40, tela.clientHeight); ren.setSize(w, h, false);
    const v = cfgAtual(), res = avaliar(cena, v, cam, { k: J.k, fpsBaixo: J.fps });
    limparCena(J); const S = new T.Scene(); J.scene = S;
    const corte = res.corte, viewR = Math.min(430, Math.max(24, Math.max(corte, v.modo === 'chunk' ? corte + (v.tam || 16) : corte) * 1.2)) * J.zoom;
    const escala = Math.max(1, viewR / 60);   /* objetos aumentados para aparecer no zoom */
    S.add(new T.AmbientLight(0xffffff, 0.75)); const dl = new T.DirectionalLight(0xffffff, 0.9); dl.position.set(-30, 80, -20); S.add(dl);
    /* chão */
    const chao = new T.Mesh(new T.PlaneGeometry(viewR * 4, viewR * 4), new T.MeshBasicMaterial({ color: 0x0f172a })); chao.rotation.x = -Math.PI / 2; chao.position.set(0, -0.05, viewR * 0.4); S.add(chao);
    /* blocos (setor/chunk) */
    if (v.modo === 'chunk') {
      const tam = Math.max(2, v.tam || 16), pts = [], lim = viewR * 1.6;
      for (let x = Math.floor(-lim / tam) * tam; x <= lim; x += tam) { pts.push(x, 0, -lim * 0.6, x, 0, lim * 1.4); }
      for (let z = Math.floor(-lim * 0.6 / tam) * tam; z <= lim * 1.4; z += tam) { pts.push(-lim, 0, z, lim, 0, z); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1e293b })));
      const realce = J.dest === 'tam' || J.dest === 'modo' || J.dest === 'raio' || J.dest === 'precarga' || J.dest === 'chunk3d';
      res.blocos.forEach((b) => { const cor = b.tela ? (b.perto ? 0x22c55e : 0x3b82f6) : b.pre ? 0xa855f7 : null; if (cor == null) return;
        const q = new T.Mesh(new T.PlaneGeometry(tam * 0.96, tam * 0.96), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: realce ? 0.32 : 0.16, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.position.set(b.x0 + tam / 2, 0.01, b.z0 + tam / 2); S.add(q);
        if (v.c3d && J.vista === '3d' && b.tela) { const bx = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(tam * 0.96, Math.max(2, v.alt || 12), tam * 0.96)), new T.LineBasicMaterial({ color: cor, transparent: true, opacity: 0.35 })); bx.position.set(b.x0 + tam / 2, Math.max(2, v.alt || 12) / 2, b.z0 + tam / 2); S.add(bx); } });
      if (v.hlod && v.ativos && J.dest === 'hlod') res.cel.forEach((c) => { if (c.perto) return; const L = new T.LineLoop(new T.BufferGeometry().setFromPoints([new T.Vector3(c.x0, 0.05, c.z0), new T.Vector3(c.x1, 0.05, c.z0), new T.Vector3(c.x1, 0.05, c.z1), new T.Vector3(c.x0, 0.05, c.z1)]), new T.LineBasicMaterial({ color: 0xd946ef })); S.add(L); });
    }
    /* frustum (leque até o Fim) */
    { const hH = cam.hHalf, fr = Math.min(v.far, viewR * 3), pts = [new T.Vector2(0, 0)]; for (let i = 0; i <= 32; i++) { const a = -hH + 2 * hH * i / 32; pts.push(new T.Vector2(Math.sin(a) * fr, Math.cos(a) * fr)); }
      const sh = new T.Shape(pts), m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: J.dest === 'modo' ? 0.16 : 0.08, depthWrite: false, side: T.DoubleSide })); m.rotation.x = Math.PI / 2; m.position.y = 0.02; S.add(m);
      const lp = [0, 0.03, 0, Math.sin(-hH) * fr, 0.03, Math.cos(-hH) * fr, 0, 0.03, 0, Math.sin(hH) * fr, 0.03, Math.cos(hH) * fr]; const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); S.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x38bdf8 }))); }
    /* anéis */
    J.rots.forEach((r) => r.remove()); J.rots = []; const aneis = [];
    const anel = (chave, r, cor, txt, tracejado) => { if (!(r > 0) || !isFinite(r)) return; const forte = DESTAQUE_ANEL[J.dest] === chave; const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(new T.Vector3(Math.sin(a) * r, 0.06, Math.cos(a) * r)); }
      const g = new T.BufferGeometry().setFromPoints(pts), mat = tracejado ? new T.LineDashedMaterial({ color: forte ? 0xfacc15 : cor, dashSize: Math.max(0.4, viewR / 70), gapSize: Math.max(0.3, viewR / 110) }) : new T.LineBasicMaterial({ color: forte ? 0xfacc15 : cor });
      const L = new T.Line(g, mat); if (tracejado) L.computeLineDistances(); S.add(L);
      if (forte) { const g2 = new T.RingGeometry(r - viewR * 0.004, r + viewR * 0.004, 128); const m2 = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false })); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.07; S.add(m2); }
      aneis.push({ chave, r, cor: forte ? '#facc15' : '#' + cor.toString(16).padStart(6, '0'), txt }); };
    anel('dist', v.rd, 0x22d3ee, 'Distância ' + n1(v.rd) + ' m', false);
    anel('far', v.far, 0xef4444, 'Fim/far ' + n1(v.far) + ' m', true);
    if (v.far < v.rd - 0.01 || res.adaptOn) anel('corte', res.corte, 0xffffff, 'Corte ' + n1(res.corte) + ' m' + (res.adaptOn && v.aDist ? ' (adaptativo, 35 %)' : ''), false);
    if (v.modo === 'chunk' && v.ativos && res.R.raio < res.corte) anel('raio', res.R.raio, 0x22c55e, 'Chunks ativos ' + n1(res.R.raio) + ' m', true);
    if (v.modo === 'chunk' && v.ativos && res.R.cabos < res.corte) anel('cabos', res.R.cabos, 0xfb923c, 'Cabos ' + n1(res.R.cabos) + ' m', true);
    if (res.lod > 0) anel('lod', res.lod, 0xfde047, 'Pequenos ' + n1(res.lod) + ' m', true);
    if (v.carga && isFinite(res.cargaR)) anel('carga', res.cargaR, 0x64748b, 'Carga ' + n1(res.cargaR) + ' m', true);
    if (res.raioDet) anel('raioDet', res.raioDet, 0x94a3b8, 'Detalhes ' + n1(res.raioDet) + ' m', true);
    if (v.modo === 'chunk' && v.pre && v.preRaio > 0) anel('pre', Math.min(v.preRaio, res.corte), 0xa855f7, 'Pré-carga ' + n1(Math.min(v.preRaio, res.corte)) + ' m', true);
    if (!v.manda && v.aDist && !res.adaptOn) anel('adapt', v.corte * 0.35, 0x22d3ee, 'Adaptativa até ' + n1(v.corte * 0.35) + ' m', true);
    if (v.logica && J.dest === 'logica') anel('logica', v.raioLog, 0xf472b6, 'Lógica ' + n1(v.raioLog) + ' m', true);
    /* objetos */
    const dm = DESTAQUE_MOTIVOS[J.dest] || [], fogCor = new T.Color(0x9fb3c8);
    const corTipo = { pequeno: 0xf8fafc, medio: 0xfbbf24, arvore: 0x22c55e, laje: 0x94a3b8, parede: 0xcbd5e1, porta: 0xf97316, janela: 0x38bdf8, cabo: 0xe879f9 };
    const mats = new Map(); const matDe = (cor, op) => { const k = cor + '|' + op; let m = mats.get(k); if (!m) { m = new T.MeshLambertMaterial({ color: cor, transparent: op < 1, opacity: op, depthWrite: op >= 1 }); mats.set(k, m); } return m; };
    const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(0.5, 0.5, 1, 10);
    cena.objs.forEach((o) => {
      const mot = o.motivo, desenha = !mot; if (!desenha && !J.fant) return; if (o.d > viewR * 2.2) return;
      let cor, op = 1;
      if (desenha) { cor = new T.Color(o.hlodF ? 0xd946ef : corTipo[o.tipo] || 0xffffff);
        if (v.neb) { const ini = v.nebLim ? res.corte * 0.4 : res.corte * 0.55, f = Math.max(0, Math.min(1, (o.d - ini) / Math.max(1, res.corte - ini))); cor.lerp(fogCor, f * 0.75); }
        if (dm.indexOf(o.hlodF ? 'hlod' : 'ok') >= 0) cor = new T.Color(0xfacc15); }
      else { const real = dm.indexOf(mot) >= 0; cor = new T.Color(real ? 0xef4444 : 0x64748b); op = real ? 0.85 : 0.2; }
      const mat = matDe(cor.getHex(), op); let m;
      if (o.tipo === 'parede') { m = new T.Mesh(caixa, mat); m.scale.set(o.L, o.h, Math.max(0.25, 0.2 * escala)); m.rotation.y = -o.ang; m.position.set(o.x, o.h / 2, o.z); }
      else if (o.tipo === 'arvore') { m = new T.Mesh(cil, mat); const r = Math.max(o.r, 0.6 * escala); m.scale.set(r * 2, o.h, r * 2); m.position.set(o.x, o.h / 2, o.z); }
      else if (o.tipo === 'cabo') { m = new T.Mesh(caixa, mat); m.scale.set(Math.max(o.r * 2, 0.9 * escala), 0.06, Math.max(0.05, 0.12 * escala)); m.rotation.y = o.ang; m.position.set(o.x, 0.05, o.z); }
      else { const s = Math.max(o.r * 2, (o.tipo === 'pequeno' ? 0.45 : 0.8) * escala); m = new T.Mesh(caixa, mat); m.scale.set(o.tipo === 'porta' || o.tipo === 'janela' ? s * 1.6 : s, o.tipo === 'laje' ? 0.3 : o.h, o.tipo === 'porta' || o.tipo === 'janela' ? Math.max(0.35, 0.3 * escala) : s); if (o.ang != null) m.rotation.y = -o.ang; m.position.set(o.x, (o.tipo === 'laje' ? 0.3 : o.h) / 2 + (o.tipo === 'janela' ? 0.9 : 0), o.z); }
      S.add(m);
    });
    /* jogador (seta) */
    { const s = Math.max(1.2, viewR / 28), sh = new T.Shape([new T.Vector2(0, s), new T.Vector2(s * 0.55, -s * 0.6), new T.Vector2(0, -s * 0.25), new T.Vector2(-s * 0.55, -s * 0.6)]); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0xfacc15, side: T.DoubleSide, depthTest: false })); m.rotation.x = Math.PI / 2; m.position.y = 0.2; m.renderOrder = 20; S.add(m);
      const aro = new T.Mesh(new T.RingGeometry(s * 1.05, s * 1.3, 32), new T.MeshBasicMaterial({ color: 0x0b1220, side: T.DoubleSide, depthTest: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.19; aro.renderOrder = 19; S.add(aro); }   /* a seta fica sempre por cima dos objetos */
    /* câmera do desenho */
    let C3;
    if (J.vista === 'cima') { const asp = w / h, alt = viewR * 1.05, larg = alt * asp; C3 = new T.OrthographicCamera(-larg / 2, larg / 2, alt / 2, -alt / 2, 0.1, 2000); C3.position.set(0, 600, viewR * 0.42); C3.up.set(0, 0, 1); C3.lookAt(0, 0, viewR * 0.42); C3.rotation.z = Math.PI; C3.up.set(0, 0, 1); C3.lookAt(0, 0, viewR * 0.42); }
    else { C3 = new T.PerspectiveCamera(50, w / h, 0.1, 5000); const dist = viewR * 1.25, alvo = new T.Vector3(0, 0, viewR * 0.38); C3.position.set(alvo.x + Math.sin(J.yaw + Math.PI) * Math.cos(J.pitch) * dist, Math.sin(J.pitch) * dist, alvo.z + Math.cos(J.yaw + Math.PI) * Math.cos(J.pitch) * dist); C3.lookAt(alvo); }
    ren.render(S, C3);
    /* rótulos dos anéis (no ponto do anel 25° à direita do jogador) */
    const vec = new T.Vector3(); let usados = [];
    aneis.forEach((a, i) => { const ang = 0.42 + (i % 3) * 0.16; vec.set(Math.sin(ang) * a.r, 0, Math.cos(ang) * a.r).project(C3); if (vec.z > 1 || Math.abs(vec.x) > 1.02 || Math.abs(vec.y) > 1.02) { a.fora = true; return; }
      let px = (vec.x + 1) / 2 * w, py = (1 - vec.y) / 2 * h; while (usados.some((u) => Math.abs(u[0] - px) < 70 && Math.abs(u[1] - py) < 14)) py += 14; usados.push([px, py]);
      const d = document.createElement('div'); d.className = 'simcorte-rot'; d.style.left = px + 'px'; d.style.top = py + 'px'; d.style.color = a.cor; d.textContent = a.txt; tela.appendChild(d); J.rots.push(d); });
    painel(v, res, aneis);
  }
  function painel(v, res, aneis) {
    const el = J.el, cont = {}; MOTIVOS.forEach(([k]) => { cont[k] = 0; });
    J.cena.objs.forEach((o) => { const k = o.motivo || (o.hlodF ? 'hlod' : 'ok'); cont[k] = (cont[k] || 0) + 1; });
    const fora = aneis.filter((a) => a.fora).map((a) => a.txt);
    const regras = [];
    regras.push('<span>📐 Corte da cena = menor entre distância (' + n1(v.rd) + ' m) e Fim (' + n1(v.far) + ' m' + (v.farU == null ? ', auto' : '') + ') = <b>' + n1(res.corte) + ' m</b></span>');
    regras.push(v.manda ? '<span style="color:#22c55e">✅ A distância manda: nada é tirado de dentro dela</span>' : '<span style="color:#f59e0b">⚠️ A distância NÃO manda: cortes de desempenho valem dentro dela</span>');
    regras.push('<span>' + (v.modo === 'chunk' ? '🧱 Por setor/chunk (blocos de ' + n1(v.tam) + ' m)' : '🔍 Por objeto') + '</span>');
    /* [304ª] de onde vêm os números, e as contagens reais do quadro do Ver em 3D */
    if (v.fonte === 'motor') {
      const ib = v.infoBlocos, ss = v.montagem;
      regras.push('<span style="color:#38bdf8">📡 Valores do Ver em 3D aberto agora (exatos, do motor)</span>');
      if (ib) regras.push('<span>No mapa aberto: <b>' + ib.itens.toLocaleString('pt-BR') + '</b> objetos desenhados no quadro · blocos ' + ib.dentro + ' de ' + ib.blocos + ' na vista, ' + ib.ativos + ' ativos' + (ib.raio ? ' (raio ' + n1(ib.raio) + ' m)' : '') + '</span>');
      if (ss && ss.usar) regras.push('<span>Montagem: ' + ss.feitos.toLocaleString('pt-BR') + ' de ' + ss.total.toLocaleString('pt-BR') + ' na fila já montados' + (ss.raio != null ? ' · raio de carga ' + n1(ss.raio) + ' m' : '') + '</span>');
    } else regras.push('<span style="opacity:.8">Ver em 3D fechado: as mesmas fórmulas do motor, com os valores das Configurações 3D</span>');
    if (fora.length) regras.push('<span style="opacity:.75">fora do desenho: ' + fora.join(', ') + '</span>');
    el.querySelector('.simcorte-regras').innerHTML = regras.join('');
    const total = J.cena.objs.length;
    el.querySelector('.simcorte-leg').innerHTML = MOTIVOS.filter(([k]) => k === 'ok' || cont[k]).map(([k, txt, cor, chave]) => '<div data-m="' + k + '" data-chave="' + (chave || '') + '" class="' + ((DESTAQUE_MOTIVOS[J.dest] || []).indexOf(k) >= 0 ? 'real' : '') + '" title="' + (k === 'ok' ? 'Objetos do exemplo desenhados no quadro (de ' + total + ').' : 'Passe o mouse para ver estes objetos em vermelho no desenho.') + '"><span style="color:' + cor + '">' + txt + '</span><b>' + cont[k] + '</b></div>').join('');
    el.querySelectorAll('.simcorte-leg [data-m]').forEach((d) => { const m = d.getAttribute('data-m'); d.addEventListener('mouseenter', () => { J.destM = J.dest; const ch = Object.keys(DESTAQUE_MOTIVOS).find((c) => DESTAQUE_MOTIVOS[c].length === 1 && DESTAQUE_MOTIVOS[c][0] === m) || (m === 'distancia' ? 'adaptDist' : m === 'frustum' ? 'modo' : m === 'hlod' ? 'hlod' : null); if (ch) destacar(ch); }); d.addEventListener('mouseleave', () => destacar(null)); });
    /* última mudança: compara com a configuração e as contagens anteriores */
    const desenhados = cont.ok + cont.hlod;
    if (J.antCfg) {
      const mud = Object.keys(NOMES).filter((k) => v[k] !== undefined && J.antCfg[k] !== undefined && JSON.stringify(v[k]) !== JSON.stringify(J.antCfg[k]));
      if (mud.length) {
        const dif = desenhados - J.ant, porMotivo = MOTIVOS.filter(([k]) => k !== 'ok' && (cont[k] || 0) !== (J.antCont[k] || 0)).map(([k, t]) => t.replace(/^\S+\s/, '') + ' ' + (J.antCont[k] || 0) + ' → ' + (cont[k] || 0));
        const box = el.querySelector('.simcorte-mud'); box.style.display = '';
        box.innerHTML = '🔁 <b>Última mudança:</b> ' + mud.slice(0, 3).map((k) => NOMES[k] + ': ' + fmtV(k, J.antCfg[k]) + ' → ' + fmtV(k, v[k])).join(' · ') + '<br>Desenhados: ' + J.ant + ' → ' + desenhados + ' (' + (dif > 0 ? '+' : '') + dif + ')' + (porMotivo.length ? ' · ' + porMotivo.join(' · ') : ' · nada mudou no desenho desta cena' + (v.manda && /raio|cabos|lim|dc|lod|grande|aDist|aLod|raioDet/.test(mud.join(',')) ? ' (a distância manda: esta opção não corta nada dentro dela)' : ''));
      }
    }
    J.antCfg = JSON.parse(JSON.stringify(v)); J.ant = desenhados; J.antCont = cont;
  }
  window.SimuladorCorte3D = { abrir, fechar, destacar, _avaliar: avaliar, _gerarCena: gerarCena, aberto: () => !!J };
})();
