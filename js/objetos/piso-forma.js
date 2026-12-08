/* =====================================================================================================================
 * js/objetos/piso-forma.js — [281ª rodada, 23/10/2026] PISO/LAJE: TEXTURA DE CIMA E DE BAIXO + FORMA DE CONCRETO 60 × 318 cm
 *
 * Pedido: "Objeto piso: Deve ser possível colocar uma textura em cima e outra em baixo. Deve haver uma textura com formas de 60cm de largura e
 * 318cm de profundidade. O padrão vai se repetindo. Sendo possível aplicar o efeito de ação do tempo." (foto: fundo de laje de concreto
 * aparente com as marcas das tábuas/chapas da forma, manchas escuras de umidade e limo junto das juntas).
 *
 *  • Desenho novo 'forma318' em PisoCustom.PADROES: concreto aparente moldado em FORMA de 60 × 318 cm — cada chapa deixa a junta (fresta com
 *    rebarba), o veio da madeira impresso no concreto, furos de tirante e pequenas bolhas; o módulo se repete; direção das chapas configurável.
 *  • AÇÃO DO TEMPO (0–100 %): sujeira escorrida e LIMO nas juntas (camada do módulo) + manchas grandes de umidade, eflorescência branca e
 *    escurecimento (camada contínua de 6 × 6 m, que não coincide com o módulo — a repetição não aparece). 0 % = concreto novo, sem nada.
 *  • TEXTURA DE BAIXO: "Desenho de baixo" (face inferior da laje) — igual à de cima (padrão) ou qualquer outro desenho da lista (inclusive a
 *    forma). Feito no shader do próprio material (uma malha e um material só: a face com normal para baixo usa a textura de baixo).
 * [289ª] largura × comprimento da chapa editáveis (forma281.larg/comp em cm); laterais/baixo sem o relevo do desenho de cima.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const FL = 0.6, FP = 3.18, MANCHA = 6.0;
  const CFG0 = { tempo: 35, dir: 'y', cor: '#a9a59b', larg: 60, comp: 318 };   /* [289ª] larg/comp (cm) editáveis — antes fixos em 60 × 318 */
  const dimDe = (c) => [Math.max(0.05, Math.min(10, (+c.larg || 60) / 100)), Math.max(0.05, Math.min(20, (+c.comp || 318) / 100))];
  const cfgDe = (o) => Object.assign({}, CFG0, (o && o.forma281) || {});
  const cache = new Map();
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /** módulo da forma (u = largura 60 cm, v = comprimento 318 cm): concreto + veio de madeira + junta com rebarba + tirantes + bolhas */
  function desenharForma(cor, FL, FP) {
    FL = FL || 0.6; FP = FP || 3.18; const k = Math.min(420, 1600 / Math.max(FL, FP)), w = Math.round(FL * k), h = Math.round(FP * k), c = cv(w, h), g = c.getContext('2d'), r = rnd(318);
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    /* tábuas/chapa: faixas longitudinais com tom levemente diferente (cada tábua de ≈ 10 cm) */
    for (let x = 0; x < w; x += Math.round(0.1 * k)) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'; g.fillRect(x, 0, Math.round(0.1 * k), h); }
    /* veio da madeira impresso (linhas onduladas ao longo do comprimento) */
    for (let i = 0; i < 70; i++) { const x0 = r() * w, a = 0.25 + r() * 0.7; g.strokeStyle = 'rgba(' + (r() < 0.5 ? '70,66,60' : '220,216,206') + ',' + (0.05 + r() * 0.08) + ')'; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); for (let y = 0; y <= h; y += 12) { const x = x0 + Math.sin(y * 0.004 * a + i) * 6 + Math.sin(y * 0.021 + i * 3) * 1.6; if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    /* nós da madeira */
    for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, rx = 6 + r() * 10, ry = 14 + r() * 26; g.strokeStyle = 'rgba(60,56,50,.12)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(x, y, rx + q * 4, ry + q * 6, 0, 0, Math.PI * 2); g.stroke(); } }
    /* poros/bolhas de ar */
    for (let i = 0; i < 2200; i++) { const s = 0.6 + r() * r() * 3; g.fillStyle = 'rgba(40,38,34,' + (0.25 + r() * 0.4) + ')'; g.beginPath(); g.arc(r() * w, r() * h, s, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    /* junta entre as chapas (bordas do módulo): fresta escura com a rebarba de nata clara ao lado */
    const jj = 3; g.fillStyle = 'rgba(55,52,47,.85)'; g.fillRect(0, 0, jj, h); g.fillRect(w - jj, 0, jj, h); g.fillRect(0, 0, w, jj); g.fillRect(0, h - jj, w, jj);
    g.fillStyle = 'rgba(235,232,224,.35)'; g.fillRect(jj, 0, 3, h); g.fillRect(w - jj - 3, 0, 3, h); g.fillRect(0, jj, w, 3); g.fillRect(0, h - jj - 3, w, 3);
    /* furos de tirante (2 por chapa, tampados com argamassa) */
    [[0.5, 0.25], [0.5, 0.75]].forEach(([u, v]) => { const x = u * w, y = v * h; g.fillStyle = '#8e8a82'; g.beginPath(); g.arc(x, y, 0.012 * k, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(40,38,34,.6)'; g.lineWidth = 1.5; g.stroke(); });
    return c;
  }
  /** sujeira/limo nas juntas do módulo (alfa = intensidade; mistura proporcional à ação do tempo) */
  function desenharJuntas(FL, FP) {
    FL = FL || 0.6; FP = FP || 3.18; const k = Math.min(210, 900 / Math.max(FL, FP)), w = Math.round(FL * k), h = Math.round(FP * k), c = cv(w, h), g = c.getContext('2d'), r = rnd(77);
    const borda = (x0, y0, x1, y1, larg) => { const gr = x0 === x1 ? g.createLinearGradient(x0 - larg, 0, x0 + larg, 0) : g.createLinearGradient(0, y0 - larg, 0, y0 + larg); gr.addColorStop(0, 'rgba(34,40,26,0)'); gr.addColorStop(0.5, 'rgba(34,40,26,.75)'); gr.addColorStop(1, 'rgba(34,40,26,0)'); g.fillStyle = gr; if (x0 === x1) g.fillRect(x0 - larg, y0, larg * 2, y1 - y0); else g.fillRect(x0, y0 - larg, x1 - x0, larg * 2); };
    borda(0, 0, 0, h, 10); borda(w, 0, w, h, 10); borda(0, 0, w, 0, 10); borda(0, h, w, h, 10);
    /* escorridos de umidade a partir das juntas */
    for (let i = 0; i < 70; i++) { const x = r() < 0.5 ? r() * 8 : w - r() * 8, y = r() * h, L = 20 + r() * 120, gr = g.createLinearGradient(x, y, x + (x < w / 2 ? L : -L), y); gr.addColorStop(0, 'rgba(30,34,24,.45)'); gr.addColorStop(1, 'rgba(30,34,24,0)'); g.fillStyle = gr; g.fillRect(Math.min(x, x + (x < w / 2 ? L : -L)), y, L, 2 + r() * 5); }
    /* pontos de limo */
    for (let i = 0; i < 900; i++) { const lado = r() < 0.5, x = lado ? (r() < 0.5 ? r() * 14 : w - r() * 14) : r() * w, y = lado ? r() * h : (r() < 0.5 ? r() * 14 : h - r() * 14); g.fillStyle = r() < 0.6 ? 'rgba(52,74,30,.5)' : 'rgba(24,30,18,.55)'; g.beginPath(); g.arc(x, y, 0.8 + r() * 2.6, 0, Math.PI * 2); g.fill(); }
    return c;
  }
  /** manchas grandes (6 × 6 m, contínua nas emendas): umidade escura, limo, eflorescência branca */
  function desenharManchas() {
    const N = 1024, c = cv(N, N), g = c.getContext('2d'), r = rnd(4242), k = N / MANCHA;
    const blob = (x, y, rr, cor, a) => { [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N], [N, -N], [-N, N]].forEach(([dx, dy]) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr); gr.addColorStop(0, 'rgba(' + cor + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + cor + ',0)'); g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, rr * 2, rr * 2); }); };
    for (let i = 0; i < 26; i++) blob(r() * N, r() * N, k * (0.4 + r() * 1.4), '38,36,32', (0.25 + r() * 0.35).toFixed(3));   /* umidade */
    for (let i = 0; i < 40; i++) blob(r() * N, r() * N, k * (0.12 + r() * 0.5), r() < 0.5 ? '44,64,26' : '28,40,20', (0.25 + r() * 0.35).toFixed(3));   /* limo */
    for (let i = 0; i < 18; i++) blob(r() * N, r() * N, k * (0.1 + r() * 0.35), '236,234,226', (0.2 + r() * 0.3).toFixed(3));   /* eflorescência */
    for (let i = 0; i < 160; i++) { const x = r() * N, y = r() * N, L = k * (0.2 + r() * 0.9); g.strokeStyle = 'rgba(30,30,26,' + (0.08 + r() * 0.12) + ')'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + L); g.stroke(); }   /* escorridos */
    return c;
  }
  function tex(T, chave, fazer, repU, repV, srgb) {
    if (cache.has(chave)) return cache.get(chave);
    const t = new T.CanvasTexture(fazer()); t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb !== false && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(repU, repV); t.userData = { compartilhado: true, odCompartilhado: true }; t.needsUpdate = true; t.updateMatrix(); cache.set(chave, t); return t;
  }
  /** textura do módulo nas UVs em metros; dir 'x' = as chapas de 318 cm correm ao longo de x (a textura gira 90°) */
  /* [285ª] "Ao trocar 'Chapas de 318 cm ao longo de' só deve girar o desenho 90° — hoje fica embaçado" e "em y aparece uma linha no meio (159 cm) do
     piso de 7,2 × 3,18 m; deveria ter a cada 318 cm": (1) com a rotação de 90° a repetição era trocada (1/3,18 na largura do módulo e 1/0,6 no
     comprimento) — a textura de 60 × 318 cm era espremida em 318 × 60 (borrada); a rotação já leva cada eixo para o outro, então a repetição
     continua (1/0,6, 1/3,18). (2) As UVs do piso são as coordenadas locais em metros, centradas no meio do piso: o módulo começava no CENTRO
     (junta a 1,59 m da borda). Agora cada piso recebe a sua cópia da textura com o deslocamento que faz o 1º módulo começar na borda (canto de
     menor x/y do contorno) — juntas a cada 60 cm e a cada 318 cm a partir da borda, nas duas direções. */
  function posicionar(t0, cfg, caixa) {
    const t = caixa ? t0.clone() : t0; if (caixa) { t.needsUpdate = true; t.userData = { compartilhado: true, odCompartilhado: true }; }
    const [dl, dp] = dimDe(cfg), sx = 1 / dl, sy = 1 / dp, x0 = caixa ? caixa.x0 : 0, y0 = caixa ? caixa.y0 : 0;   /* [289ª] medidas da forma configuráveis */
    t.center.set(0, 0); t.repeat.set(sx, sy);
    if (cfg.dir === 'x') { t.rotation = Math.PI / 2; t.offset.set(-sx * y0, sy * (caixa ? caixa.x1 : 0)); }   /* (u, v) → (sx·v, −sy·u): começa na borda de y0 e na de x1 */
    else { t.rotation = 0; t.offset.set(-sx * x0, -sy * y0); }
    t.updateMatrix(); return t;
  }
  function texForma(T, cfg, caixa) { const [dl, dp] = dimDe(cfg); return posicionar(tex(T, 'forma:' + cfg.cor + ':' + dl + 'x' + dp, () => desenharForma(cfg.cor, dl, dp), 1 / dl, 1 / dp), cfg, caixa); }
  function texJuntas(T, cfg, caixa) { const [dl, dp] = dimDe(cfg); return posicionar(tex(T, 'formaJ:' + dl + 'x' + dp, () => desenharJuntas(dl, dp), 1 / dl, 1 / dp), cfg, caixa); }
  function caixaDe(obj) { try { const PR = window.PisosReferencia; if (PR && PR.caixa) return PR.caixa(obj); } catch (e) { /* ignora */ } const w = (obj && obj.largura || 10) / 2, d = (obj && obj.profundidade || 10) / 2; return { x0: -w, x1: w, y0: -d, y1: d }; }
  function texManchas(T) { return tex(T, 'formaM', desenharManchas, 1, 1); }

  /* ── injeção no shader: ação do tempo da forma (em cima/embaixo) e a TEXTURA DE BAIXO ── */
  /** opc = { cima: { forma: cfg } | null, baixo: { mapa, mapaM, cor, forma: cfg|null } | null } */
  function injetar(T, mat, opc0) {
    /* uma injeção só por material: chamadas seguintes juntam as opções (em cima + embaixo) */
    const ud = mat.userData || (mat.userData = {});
    if (ud.inj281) { if (opc0.cima) ud.inj281.cima = opc0.cima; if (opc0.baixo) ud.inj281.baixo = opc0.baixo; if (opc0.lado) ud.inj281.lado = opc0.lado; mat.needsUpdate = true; return mat; }
    ud.inj281 = { cima: opc0.cima || null, baixo: opc0.baixo || null, lado: opc0.lado || null };
    const ant = mat.onBeforeCompile, antKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    const chaveDe = (opc) => 'p281' + (opc.cima ? 'c' : '') + (opc.baixo ? 'b' + (opc.baixo.mapa ? 'm' : '') + (opc.baixo.forma ? 'f' : '') : '') + (opc.lado ? 'l' + (opc.lado.mapa ? 'm' : '') : '');
    mat.onBeforeCompile = function (sh, r) {
      if (ant) ant.call(this, sh, r);
      const opc = ud.inj281;
      const U = sh.uniforms, M = texManchas(T);
      U.tMan281 = { value: M };
      if (opc.cima) { U.tJc281 = { value: texJuntas(T, opc.cima.forma, opc.cima.caixa) }; U.mJc281 = { value: U.tJc281.value.matrix.clone() }; U.uTc281 = { value: Math.max(0, Math.min(1, (+opc.cima.forma.tempo || 0) / 100)) }; }
      if (opc.baixo) {
        U.uCorB281 = { value: new T.Color(opc.baixo.cor != null ? opc.baixo.cor : 0xffffff) };
        if (opc.baixo.mapa) { U.tMapB281 = { value: opc.baixo.mapa }; opc.baixo.mapa.updateMatrix(); U.mMapB281 = { value: opc.baixo.mapa.matrix.clone() }; }
        if (opc.baixo.forma) { U.tJb281 = { value: texJuntas(T, opc.baixo.forma, opc.baixo.caixa) }; U.mJb281 = { value: U.tJb281.value.matrix.clone() }; U.uTb281 = { value: Math.max(0, Math.min(1, (+opc.baixo.forma.tempo || 0) / 100)) }; }
      }
      /* [284ª] LATERAIS: "Textura em cima, outra embaixo, outra nas laterais (padrão laterais concreto lavado); opções independentes" — as faces
         verticais (|normal.y| pequeno) recebem a textura das laterais, com UV do mundo em metros (ao longo da face × altura), contínua entre faces */
      if (opc.lado) { U.uCorL284 = { value: new T.Color(opc.lado.cor != null ? opc.lado.cor : 0xffffff) }; if (opc.lado.mapa) { U.tMapL284 = { value: opc.lado.mapa }; opc.lado.mapa.updateMatrix(); U.mMapL284 = { value: opc.lado.mapa.matrix.clone() }; } }
      sh.vertexShader = 'varying vec2 vUv281; varying float vNy281; varying vec3 vPw284; varying vec3 vNw284;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vUv281 = uv;').replace('#include <project_vertex>', '#include <project_vertex>\n  vNw284 = normalize(mat3(modelMatrix) * objectNormal); vNy281 = vNw284.y; vPw284 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      let dec = 'varying vec2 vUv281; varying float vNy281; uniform sampler2D tMan281;\n'
        + 'vec3 tempo281(vec3 c, sampler2D tJ, mat3 mJ, float t) { if (t <= 0.0) return c; vec4 j = texture2D(tJ, (mJ * vec3(vUv281, 1.0)).xy); vec4 s = texture2D(tMan281, vUv281 / ' + MANCHA.toFixed(1) + '); c = mix(c, j.rgb, clamp(j.a * t * 1.1, 0.0, 1.0)); c = mix(c, s.rgb, clamp(s.a * t, 0.0, 1.0)); return c * (1.0 - 0.18 * t); }\n';
      let cod = '  float w289 = 0.0;\n';   /* [289ª] peso das faces com desenho próprio (laterais/baixo): o relevo (bumpMap) do desenho de cima não vale nelas */
      if (opc.cima) { dec += 'uniform sampler2D tJc281; uniform mat3 mJc281; uniform float uTc281;\n'; cod += '  if (vNy281 >= -0.5) diffuseColor.rgb = tempo281(diffuseColor.rgb, tJc281, mJc281, uTc281);\n'; }
      if (opc.baixo) {
        dec += 'uniform vec3 uCorB281;\n' + (opc.baixo.mapa ? 'uniform sampler2D tMapB281; uniform mat3 mMapB281;\n' : '') + (opc.baixo.forma ? 'uniform sampler2D tJb281; uniform mat3 mJb281; uniform float uTb281;\n' : '');
        cod += '  if (vNy281 < -0.5) { vec3 cb = uCorB281;' + (opc.baixo.mapa ? ' cb *= texture2D(tMapB281, (mMapB281 * vec3(vUv281, 1.0)).xy).rgb;' : '') + (opc.baixo.forma ? ' cb = tempo281(cb, tJb281, mJb281, uTb281);' : '') + ' diffuseColor.rgb = cb; w289 = 1.0; }\n';
      }
      dec += 'varying vec3 vPw284; varying vec3 vNw284;\n';
      if (opc.lado) {
        dec += 'uniform vec3 uCorL284;\n' + (opc.lado.mapa ? 'uniform sampler2D tMapL284; uniform mat3 mMapL284;\n' : '');
        cod += '  { float l284 = 1.0 - smoothstep(0.35, 0.6, abs(vNw284.y)); if (l284 > 0.0) { vec2 uvL = vec2(abs(vNw284.x) > abs(vNw284.z) ? vPw284.z : vPw284.x, vPw284.y); vec3 cl = uCorL284;' + (opc.lado.mapa ? ' cl *= texture2D(tMapL284, (mMapL284 * vec3(uvL, 1.0)).xy).rgb;' : '') + ' diffuseColor.rgb = mix(diffuseColor.rgb, cl, l284); w289 = max(w289, l284); } }\n';
      }
      sh.fragmentShader = dec + sh.fragmentShader.replace('#include <color_fragment>', cod + '#include <color_fragment>');
      /* [289ª] "Devem ser diferentes e um não deve afetar o outro [...] a 'Placa cesteiro' acaba se sobrepondo como uma camada por cima da textura
         que já está nas laterais (como se fosse uma combinação)": a COR das laterais/de baixo já era trocada, mas o RELEVO (bumpMap) da placa de
         cima continuava nessas faces — os filetes da placa apareciam em cima da textura das laterais. Agora a normal dessas faces volta à da
         geometria (sem o relevo do desenho de cima). */
      if (sh.fragmentShader.indexOf('#include <normal_fragment_maps>') >= 0 && (opc.lado || opc.baixo)) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'vec3 n289 = normal;\n#include <normal_fragment_maps>\n  normal = normalize(mix(normal, n289, w289));');
    };
    mat.customProgramCacheKey = () => antKey() + chaveDe(ud.inj281);
    mat.needsUpdate = true; return mat;
  }

  /* ── ganchos: PisoCustom (desenho novo + material) e o tipo 'piso' (textura de baixo) ── */
  function instalar() {
    const PC = window.PisoCustom, OT = window.ObjectTypes; if (!PC || !OT || !OT.get || !OT.get('piso')) return false; if (PC._f281) return true; PC._f281 = true;
    PC.PADROES.forma318 = 'Forma de concreto 60 × 318 cm (laje aparente; ação do tempo)';
    const k0 = PC.kindDe.bind(PC); PC.kindDe = function (pad, obj) { return pad === 'forma318' ? 'forma318' : k0(pad, obj); };
    const m0 = PC.materialPadrao;
    PC.materialPadrao = function (engine, obj, T, corPadrao, wireframe) {
      if (!wireframe && this.padraoDe(obj) === 'forma318') { const c = cfgDe(obj), cx = caixaDe(obj), m = new T.MeshLambertMaterial({ map: texForma(T, c, cx), color: 0xffffff }); return injetar(T, m, { cima: { forma: c, caixa: cx } }); }   /* [285ª] módulo a partir da borda */
      return m0.apply(this, arguments);
    };
    const tipos = ['piso', 'teto-modular', 'teto-gesso'];
    tipos.forEach((tp) => {
      const d = OT.get(tp); if (!d || !d.buildMesh3D || d.buildMesh3D._f281) return;
      const b0 = d.buildMesh3D;
      d.buildMesh3D = function (engine, obj, perfil, baseY, wireframe) {
        const n0 = engine && engine._group ? engine._group.children.length : 0, r = b0.apply(this, arguments);
        try { if (!wireframe) aplicarLados(engine, obj, tp, n0); } catch (e) { console.warn('[284ª] textura das laterais', e); }
        try {
          const pb = obj && obj.padraoBaixo; if (wireframe || !pb || !PC.PADROES[pb] || pb === PC.padraoDe(obj)) return r;
          const T = engine.THREE, ob = Object.assign({}, obj, { padrao: pb, acabamento: pb === 'lajota60' ? 'lajota' : 'liso' });
          const mb = PC.materialPadrao(engine, ob, T, tp === 'piso' ? '#8a92a3' : '#f3f4f6', false), forma = pb === 'forma318' ? cfgDe(obj) : null;
          const baixo = { mapa: mb.map || null, cor: mb.color ? mb.color.getHex() : 0xffffff, forma, caixa: forma ? caixaDe(obj) : null };
          for (let i = n0; i < engine._group.children.length; i++) { const m = engine._group.children[i]; if (m.isMesh && m.userData && m.userData.pick && m.userData.pick.ref === obj && m.material && !Array.isArray(m.material)) injetar(T, m.material, { baixo }); }
          try { if (mb.dispose && !mb.map) mb.dispose(); } catch (e) { /* ignora */ }
        } catch (e) { console.warn('[281ª] textura de baixo', e); }
        return r;
      };
      d.buildMesh3D._f281 = true;
    });
    /* [284ª] laterais: obj.padraoLados = 'lavado' (padrão do piso: concreto lavado da borda da placa cesteiro) | 'igual' (como em cima; padrão do
       teto) | 'concretoLiso' | qualquer desenho da lista. Aplicado no shader do material do objeto (uma malha só). */
    function aplicarLados(engine, obj, tp, n0) {
      const PRf = window.PisosReferencia, padL = obj && obj.padraoLados ? obj.padraoLados : (tp === 'piso' ? 'lavado' : 'igual'); if (padL === 'igual') return;
      const T = engine.THREE; let lado = null;
      if (padL === 'lavado' && PRf && PRf.concretoLado) { const t = PRf.concretoLado(T); lado = { mapa: t, cor: 0xffffff }; }
      else if (padL === 'concretoLiso') lado = { mapa: null, cor: 0x9c9d98 };
      else if (PC.PADROES[padL]) { const mb = PC.materialPadrao(engine, Object.assign({}, obj, { padrao: padL, acabamento: padL === 'lajota60' ? 'lajota' : 'liso' }), T, '#8a92a3', false); lado = { mapa: mb.map || null, cor: mb.color ? mb.color.getHex() : 0xffffff }; }
      if (!lado) return;
      for (let i = n0; i < engine._group.children.length; i++) { const m = engine._group.children[i]; if (m.isMesh && m.userData && m.userData.pick && m.userData.pick.ref === obj && m.material && !Array.isArray(m.material)) injetar(T, m.material, { lado }); }
    }
    /* painel: desenho de baixo + configuração da forma (junto do "Desenho de referência") */
    const PR = window.PisosReferencia;
    if (PR && PR.painelHtml && !PR._f281) {
      PR._f281 = true; const h0 = PR.painelHtml, l0 = PR.ligarPainel;
      PR.painelHtml = function (obj, atual) {
        const base = h0.apply(this, arguments), c = cfgDe(obj), pb = obj.padraoBaixo || '', vis = atual === 'forma318' || pb === 'forma318';
        return base + '<div id="obj-f281" style="display:grid;gap:4px;border-left:3px solid #a8a29e;padding-left:6px;margin:4px 0">'
          + '<label class="map-panel-field" title="[281ª] Textura da face de BAIXO da laje (o fundo, visto de baixo). \'Igual à de cima\' = o mesmo desenho dos dois lados."><span>Desenho de baixo</span><select id="f281-baixo"><option value="">Igual ao de cima</option>' + Object.keys(window.PisoCustom.PADROES).map((k) => '<option value="' + k + '"' + (k === pb ? ' selected' : '') + '>' + window.PisoCustom.PADROES[k] + '</option>').join('') + '</select></label>'
          + '<label class="map-panel-field" title="[284ª] Textura das LATERAIS (as faces verticais, a altura da laje), independente da de cima e da de baixo. Padrão do piso: concreto lavado (o mesmo da borda da placa cesteiro)."><span>Desenho das laterais</span><select id="f284-lados">' + [['', obj.tipo === 'piso' || !obj.tipo ? 'Concreto lavado (padrão)' : 'Igual ao de cima (padrão)'], ['lavado', 'Concreto lavado'], ['concretoLiso', 'Concreto liso (cor)'], ['igual', 'Igual ao de cima']].concat(Object.keys(window.PisoCustom.PADROES).map((k) => [k, window.PisoCustom.PADROES[k]])).map(([k, r]) => '<option value="' + k + '"' + (k === (obj.padraoLados || '') ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
          + '<div id="f281-forma" style="display:' + (vis ? 'grid' : 'none') + ';gap:4px"><div style="font-size:11px;opacity:.75">Forma de concreto ' + (+c.larg || 60) + ' × ' + (+c.comp || 318) + ' cm</div>'
          /* [289ª] "o padrão do formato deve poder ser modificado (os valores 60 e 318)" */
          + '<div style="display:flex;gap:6px"><label class="map-panel-field" style="flex:1" title="Largura de cada chapa da forma (padrão 60 cm)"><span>Largura da chapa (cm)</span><input type="number" id="f289-larg" min="5" max="1000" step="1" value="' + (+c.larg || 60) + '"></label><label class="map-panel-field" style="flex:1" title="Comprimento de cada chapa da forma (padrão 318 cm)"><span>Comprimento da chapa (cm)</span><input type="number" id="f289-comp" min="5" max="2000" step="1" value="' + (+c.comp || 318) + '"></label></div>'
          + '<label class="map-panel-field"><span>Ação do tempo (%) — 0 = concreto novo</span><input type="range" id="f281-tempo" min="0" max="100" step="5" value="' + c.tempo + '"><b id="f281-tempo-v">' + c.tempo + '%</b></label>'
          + '<div style="display:flex;gap:6px"><label class="map-panel-field" style="flex:1"><span>Chapas de 318 cm ao longo de</span><select id="f281-dir"><option value="y"' + (c.dir !== 'x' ? ' selected' : '') + '>y (profundidade)</option><option value="x"' + (c.dir === 'x' ? ' selected' : '') + '>x (largura)</option></select></label>'
          + '<label class="map-panel-field" style="flex:1"><span>Cor do concreto</span><input type="color" id="f281-cor" value="' + c.cor + '"></label></div></div></div>';
      };
      PR.ligarPainel = function (panel, obj, salvarCampo) {
        if (l0) l0.apply(this, arguments);
        const q = (id) => panel.querySelector('#' + id); if (!q('obj-f281')) return;
        const mostra = () => { const v = (q('f281-baixo') || {}).value === 'forma318' || ((panel.querySelector('#obj-padrao') || {}).value === 'forma318'); q('f281-forma').style.display = v ? 'grid' : 'none'; };
        panel.querySelector('#obj-padrao')?.addEventListener('change', mostra);
        q('f281-baixo').addEventListener('change', () => { mostra(); salvarCampo({ padraoBaixo: q('f281-baixo').value || null }); });
        q('f284-lados')?.addEventListener('change', () => salvarCampo({ padraoLados: q('f284-lados').value || null }));   /* [284ª] */
        const sv = () => salvarCampo({ forma281: { tempo: +q('f281-tempo').value, dir: q('f281-dir').value, cor: q('f281-cor').value, larg: Math.max(5, +((q('f289-larg') || {}).value) || 60), comp: Math.max(5, +((q('f289-comp') || {}).value) || 318) } });   /* [289ª] + medidas */
        q('f281-tempo').addEventListener('input', () => { q('f281-tempo-v').textContent = q('f281-tempo').value + '%'; });
        ['f281-tempo', 'f281-dir', 'f281-cor', 'f289-larg', 'f289-comp'].forEach((id) => q(id) && q(id).addEventListener('change', sv));
      };
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 250); setTimeout(() => clearInterval(t), 20000); }
  window.PisoForma281 = { cfgDe, texForma, texJuntas, texManchas, injetar, desenharForma, FL, FP };
})();
