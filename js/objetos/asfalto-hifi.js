/* =====================================================================================================================
 * js/objetos/asfalto-hifi.js — [247ª rodada, 15/10/2026] ASFALTO REALISTA E BARATO (window.AsfaltoHiFi — "HiFiAsphaltMaterial").
 *
 * Pedido: "O asfalto deve ser mais realista ainda sim barato para a cpu." + prompts 1a/1b (asfalto realista): PBR nativo do Three
 * (MeshStandardMaterial), normalMap + roughnessMap de repetição, metalness 0, roughness 0,52, normalScale 0,8, asfalto molhado na chuva
 * (roughness 0,52 → 0,12 e envMapIntensity 1,0 → 2,2) ligado ao WeatherEnvironmentSystem, e cache SINGLETON (nada de material por objeto).
 *
 * COMO FUNCIONA (custo de CPU ≈ zero — tudo é trabalho do fragment shader padrão do Three, sem shader próprio):
 *   • GANCHOS: od-estradas.js (pista das estradas em traçado livre) e od-vias.js (asfalto repetido da 'via-urbana') chamam
 *     AsfaltoHiFi.aplicar(material, ctx, { chave }) e usam o material devolvido. O material devolvido é UM por chave (modelo de seção da
 *     estrada / repetição da via) e por motor 3D — quilômetros de estradas = poucos materiais, poucos programas, mesmas chamadas de desenho.
 *   • O `map` original (sinalização horizontal: faixas, bordos, eixo) é mantido; entram:
 *       normalMap   — ladrilho 256 × 256 GERADO UMA VEZ num canvas (≈ 0,3 MB de vídeo para a cidade inteira): campo de alturas com grãos de
 *                     brita (1–3 cm, topo arredondado), micro-rugosidade do ligante e micro-rachaduras (caminhadas aleatórias com ramos),
 *                     convertido em normais por diferenças centrais com borda periódica (o ladrilho não emenda);
 *       roughnessMap — mesmo ladrilho em tons de cinza (canal G): ligante liso (0,55), brita fosca (0,95), rachadura/sujeira (0,40).
 *                     O Three MULTIPLICA o texel por material.roughness — por isso a umidade só mexe no número base (uniform).
 *   • REPETIÇÃO INDEPENDENTE: no r160 cada mapa tem a própria transformação de UV (texture.repeat/offset → normalMapTransform etc.), então
 *     a brita repete a cada ~2,5 m enquanto a sinalização segue o seu `map` (12 m por repetição ao longo da estrada). Os clones do ladrilho
 *     compartilham a mesma Source → uma única textura na GPU para todos os materiais.
 *   • MOLHADO — setUmidade(k ∈ [0, 1]) (apelido setWetness): roughness 0,52 → 0,12, envMapIntensity 1,0 → 1,6 (o prompt pede 2,2; medido, lavava a
 *     sinalização — AsfaltoHiFi.MOLHADO.env ajusta), normalScale 0,8 → 0,18 (a lâmina d'água
 *     enche os poros) e a cor escurece (asfalto molhado absorve mais: × 0,78 com mapa de ambiente, × 0,60 sem ele — sem envMap o brilho vem só
 *     do especular das luzes diretas, então escurecer é o que "vende" o molhado). Só uniforms: NENHUMA recompilação de shader.
 *     Ligado ao WeatherEnvironmentSystem pelo laço por quadro do EnvironmentTimeSystem: RAIN → 0,70, STORM → 1,0, CLEAN/CLOUDY → 0; molha
 *     em ~4 s e seca devagar (~25 s), interpolação exponencial (mesmo efeito do Tween, sem alocar objetos).
 *   • AMBIENTE: se o MaterialLibrary (alumínio PBR, 180ª) estiver ativo, a pista MOLHADA (> 5 %) usa o mesmo envMap gerado do céu (PMREM) — o
 *     reflexo do céu nublado. Seco fica sem envMap (medido: o reflexo rasante do céu clareava o asfalto seco em +50 %). A cor é dividida pela
 *     intensidade do ambiente (a irradiância difusa não cresce, só o reflexo); à noite o reflexo cai a 35 %. Conferido 1×/s.
 *   • Respeita o modo arame (K.wf → devolve o material original) e a chave de configuração MapConfig._cache.asfaltoRealista === false.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  /* [366ª] "na chuva, a estrada deve virar espelho / lâmina d'água": o molhado vai a roughness 0,05 e normalScale 0,06 (a água enche os poros
     e fica lisa — reflexo nítido do céu e das luzes); a chuva normal molha a 0,85 (era 0,7) */
  const SECO = { r: 0.52, env: 1.0, ns: 0.8 }, MOLHADO = { r: 0.05, env: 1.6, ns: 0.06 };   /* o prompt sugere envMapIntensity 2,2: nas capturas o céu nublado refletido lavava a sinalização — 1,6 (ajustável) */
  const TILE_M = 1.25;   /* metros por repetição do ladrilho de brita (256 px → ~5 mm/px: brita de 1–3 cm) */
  /* calibragem de brilho (medida em capturas: o asfalto seco com o PBR fica no mesmo tom do material antigo) */
  const AJ = { corSeco: 0.86, corMolhado: 0.42, corSecoEnv: 0.44, corMolhadoEnv: 0.3 };
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().asfaltoRealista !== false;

  /* ─────────────────────────── ladrilhos procedurais (gerados uma vez, preguiçosamente) ─────────────────────────── */
  let _base = null;   /* { normal: Texture, rough: Texture } */
  function rnd(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gerarLadrilhos(T) {
    if (_base) return _base;
    const N = 256, H = new Float32Array(N * N), R = new Float32Array(N * N), rand = rnd(24715);
    const at = (x, y) => (((y % N) + N) % N) * N + (((x % N) + N) % N);
    /* 1) ligante: ruído fino suavizado */
    for (let i = 0; i < N * N; i++) H[i] = (rand() - 0.5) * 0.16;
    const tmp = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += H[at(x + dx, y + dy)]; tmp[at(x, y)] = s / 9; }
    H.set(tmp); R.fill(0.74);
    /* 2) brita: discos de topo arredondado (máximo, não soma — pedras não se fundem) */
    for (let k = 0; k < 1100; k++) {
      const cx = rand() * N, cy = rand() * N, r = 1.1 + Math.pow(rand(), 1.8) * 3.4, h = 0.35 + rand() * 0.65, ex = 0.7 + rand() * 0.6, rot = rand() * Math.PI;
      const c = Math.cos(rot), s = Math.sin(rot), rr = Math.ceil(r * Math.max(ex, 1 / ex)) + 1;
      for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
        const lx = (dx * c + dy * s) / (r * ex), ly = (-dx * s + dy * c) / (r / ex), d2 = lx * lx + ly * ly; if (d2 >= 1) continue;
        const i = at(Math.floor(cx) + dx, Math.floor(cy) + dy), v = h * Math.sqrt(1 - d2) + 0.08;
        if (v > H[i]) { H[i] = v; R[i] = 0.9 + rand() * 0.1; }
      }
    }
    /* 3) micro-rachaduras: caminhadas aleatórias com ramos, rebaixando o campo */
    for (let k = 0; k < 4; k++) {
      let x = rand() * N, y = rand() * N, a = rand() * Math.PI * 2; const L = 40 + rand() * 110;
      for (let t = 0; t < L; t++) {
        a += (rand() - 0.5) * 0.7; x += Math.cos(a); y += Math.sin(a);
        const i = at(Math.round(x), Math.round(y)); H[i] = Math.min(H[i], -0.3); R[i] = 0.62;
        if (rand() < 0.35) { const j = at(Math.round(x + Math.sin(a)), Math.round(y - Math.cos(a))); H[j] = Math.min(H[j], -0.12); R[j] = Math.min(R[j], 0.68); }
        if (rand() < 0.03) { let bx = x, by = y, ba = a + (rand() < 0.5 ? 1 : -1) * (0.6 + rand() * 0.6); for (let u = 0; u < 12 + rand() * 20; u++) { ba += (rand() - 0.5) * 0.8; bx += Math.cos(ba); by += Math.sin(ba); const q = at(Math.round(bx), Math.round(by)); H[q] = Math.min(H[q], -0.2); R[q] = 0.65; } }
      }
    }
    /* 4) normais (diferenças centrais, borda periódica) e rugosidade */
    const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = N; return cv; };
    const cvN = mk(), cvR = mk(), gN = cvN.getContext('2d'), gR = cvR.getContext('2d'), iN = gN.createImageData(N, N), iR = gR.createImageData(N, N), K = 2.6;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H[at(x + 1, y)] - H[at(x - 1, y)]) * K, dy = (H[at(x, y + 1)] - H[at(x, y - 1)]) * K, l = Math.hypot(dx, dy, 1), p = (y * N + x) * 4;
      iN.data[p] = (-dx / l * 0.5 + 0.5) * 255; iN.data[p + 1] = (dy / l * 0.5 + 0.5) * 255; iN.data[p + 2] = (1 / l * 0.5 + 0.5) * 255; iN.data[p + 3] = 255;
      const g = cl(R[at(x, y)], 0, 1) * 255; iR.data[p] = iR.data[p + 1] = iR.data[p + 2] = g; iR.data[p + 3] = 255;
    }
    gN.putImageData(iN, 0, 0); gR.putImageData(iR, 0, 0);
    const tex = (cv) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.userData = { odCompartilhado: true, asfaltoTex: true }; if (T.NoColorSpace) t.colorSpace = T.NoColorSpace; return t; };
    _base = { normal: tex(cvN), rough: tex(cvR) };
    return _base;
  }
  /** Clone do ladrilho com repetição própria (a Source é a mesma → uma textura na GPU). */
  function ladrilho(T, qual, rx, ry) { const b = gerarLadrilhos(T)[qual], t = b.clone(); t.repeat.set(rx, ry); t.userData = { odCompartilhado: true, asfaltoTex: true }; t.needsUpdate = true; return t; }

  /** Repetição do ladrilho a partir do contexto (UV de cada gancho). */
  function repeticao(mat, ctx, opc) {
    const chave = String((opc && opc.chave) || '');
    if (/^estrada_/.test(chave)) {   /* od-estradas: u = s / 12 (12 m por repetição ao longo), v = 0..1 na largura da pista */
      const mod = chave.slice(8), S = window.Estradas && Estradas.SECOES && (Estradas.SECOES[mod] || Estradas.SECOES.rua), larg = S ? S.pista[1] - S.pista[0] : 7;
      return [12 / TILE_M, larg / TILE_M];
    }
    /* od-vias: caixa com UV 0..1 por face e map.repeat = (W/4, D/4) → 1 repetição do map = 4 m */
    const r = mat && mat.map && mat.map.repeat ? mat.map.repeat : { x: 1, y: 1 };
    return [Math.max(1, r.x * 4 / TILE_M), Math.max(1, r.y * 4 / TILE_M)];
  }

  /* ─────────────────────────── materiais (cache por motor + chave) ─────────────────────────── */
  const _mats = new Set();   /* todos os materiais de asfalto vivos (umidade) */
  let _fCeu = 1, _comEnv = false, _umid = 0, _manual = null, _estadoVisto = null, _tEnv = 0, _engVisto = null;

  function aplicar(mat, ctx, opc) {
    try {
      if (!ligado() || !mat || !mat.isMeshStandardMaterial) return mat;
      const K = ctx && ctx.K; if ((K && K.wf) || mat.wireframe) return mat;
      const eng = ctx && ctx.engine, T = (ctx && ctx.T) || (eng && eng.THREE) || window.THREE; if (!T) return mat;
      const chave = 'asfaltoCache:' + String((opc && opc.chave) || (mat.map && mat.map.uuid) || 'padrao');
      const C = eng ? (eng._asf || (eng._asf = new Map())) : (aplicar._g || (aplicar._g = new Map()));
      if (C.has(chave)) return C.get(chave);
      const [rx, ry] = repeticao(mat, ctx, opc);
      const m = new T.MeshStandardMaterial({
        map: mat.map || null, color: mat.color ? mat.color.clone() : new T.Color(0xffffff), metalness: 0, roughness: SECO.r,
        normalMap: ladrilho(T, 'normal', rx, ry), normalScale: new T.Vector2(SECO.ns, SECO.ns), roughnessMap: ladrilho(T, 'rough', rx, ry), envMapIntensity: SECO.env,
      });
      if (!mat.map) m.color.setHex(0x333333);   /* sem textura de sinalização: o tom de piche do prompt */
      m.name = 'asfaltoTex:' + chave.slice(7);
      m.userData.odCompartilhado = true; m.userData.asfaltoTex = { cor0: m.color.clone(), eng: eng || null };
      const env = _comEnv ? envAtual(eng, true) : null; if (env) m.envMap = env;
      C.set(chave, m); _mats.add(m); umidadeEm(m, _umid);
      return m;
    } catch (e) { console.warn('[AsfaltoHiFi] aplicar:', e); return mat; }
  }

  function umidadeEm(m, k) {
    const u = m.userData.asfaltoTex; if (!u) return;
    const envBase = lerp(SECO.env, MOLHADO.env, k);
    m.roughness = lerp(SECO.r, MOLHADO.r, k); m.envMapIntensity = envBase * _fCeu;   /* à noite o céu gerado ainda vem claro: o reflexo cai a 35 % */
    const ns = lerp(SECO.ns, MOLHADO.ns, k); m.normalScale.set(ns, ns);
    /* envMapIntensity escala também a luz DIFUSA do céu (irradiância): sem compensar, o asfalto molhado ficaria mais CLARO. A cor é dividida
       pela intensidade do ambiente — a parcela difusa fica constante e só o reflexo especular cresce; e escurece (água absorve). */
    const A = AJ; m.color.copy(u.cor0).multiplyScalar(m.envMap ? lerp(A.corSecoEnv, A.corMolhadoEnv, k) / envBase : lerp(A.corSeco, A.corMolhado, k));
  }
  function setUmidade(k, opc) {
    k = cl(+k || 0, 0, 1); _umid = k; if (!(opc && opc.auto)) _manual = k;
    _mats.forEach((m) => umidadeEm(m, k));
    return k;
  }

  /** envMap do MaterialLibrary (céu gerado) — null se a biblioteca estiver em 'basico' ou ausente. */
  function envAtual(eng, semGerar) {
    const ML = window.MaterialLibrary; if (!ML || !ML.envMap || cfg().aluminio3D === 'basico') return null;
    eng = eng || (window.View3D && View3D._engine); if (!eng || !eng.renderer) return null;
    if (semGerar && envAtual._ult && envAtual._ult.eng === eng) return envAtual._ult.t;
    try { const t = ML.envMap(eng); envAtual._ult = { eng, t }; return t; } catch (e) { return null; }
  }

  function alvoClima() {
    const W = window.WeatherEnvironmentSystem; if (!W) return 0;
    const e = W.estado; return e === 'STORM' ? 1 : e === 'RAIN' ? 0.85 : e === 'DRIZZLE' ? 0.35 : 0;   /* [366ª] chuva fina molha menos */
  }

  /* ─────────────────────────── por quadro (barato: só números) ─────────────────────────── */
  let _tQ = 0;
  function quadro(dt, view, eng) {
    if (!_mats.size) return;
    { const t = performance.now(); dt = _tQ ? Math.min(5, (t - _tQ) / 1000) : (dt || 0.016); _tQ = t; }   /* relógio de parede: a secagem não depende do FPS (até 5 s por passo, para máquinas muito lentas) */
    if (eng && _engVisto !== eng) {   /* troca de motor: esquece materiais do motor antigo */
      _engVisto = eng; _mats.forEach((m) => { const e = m.userData.asfaltoTex && m.userData.asfaltoTex.eng; if (e && e !== eng) _mats.delete(m); });
    }
    const W = window.WeatherEnvironmentSystem, est = W ? W.estado : null;
    if (est !== _estadoVisto) { _estadoVisto = est; _manual = null; }   /* mudou o clima: volta ao automático */
    const alvo = _manual != null ? _manual : alvoClima();
    if ((_comEnv ? _umid <= 0.01 : _umid > 0.05)) _tEnv = 0;   /* cruzou o limiar: aplica/retira o reflexo já */
    if (Math.abs(alvo - _umid) > 0.002) {
      const tau = alvo > _umid ? 4 : 25, k = _manual != null ? alvo : _umid + (alvo - _umid) * (1 - Math.exp(-(dt || 0.016) / tau));
      setUmidade(k, { auto: true });
    }
    _tEnv -= dt || 0.016; if (_tEnv <= 0) {
      /* o reflexo do céu só entra com a pista MOLHADA (> 5 %; sai abaixo de 1 %): seco, o envMap clareava o asfalto (reflexo azul em
         ângulo rasante, medido +50 % de brilho) — e o asfalto seco real quase não reflete o céu. Troca rara = no máx. 1 recompilação por mudança de clima. */
      const TM = window.TimeManager, f = TM && TM.estado && TM.estado.noite ? 0.35 : 1; if (f !== _fCeu) { _fCeu = f; _mats.forEach((m) => umidadeEm(m, _umid)); }
      _tEnv = 1; _comEnv = _comEnv ? _umid > 0.01 : _umid > 0.05; const env = _comEnv ? envAtual(eng, false) : null;
      _mats.forEach((m) => { if (env && m.envMap !== env) { const novo = !m.envMap; m.envMap = env; if (novo) m.needsUpdate = true; umidadeEm(m, _umid); } else if (!env && m.envMap) { m.envMap = null; m.needsUpdate = true; umidadeEm(m, _umid); } });
    }
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  window.AsfaltoHiFi = {
    aplicar, setUmidade, setWetness: setUmidade, quadro, gerarLadrilhos,
    get umidade() { return _umid; },
    get materiais() { return [..._mats]; },
    /** volta ao clima automático (desfaz um setUmidade manual) */
    automatico() { _manual = null; },
    SECO, MOLHADO, TILE_M, AJUSTE: AJ, reaplicar() { _mats.forEach((m) => umidadeEm(m, _umid)); },
  };
})();
