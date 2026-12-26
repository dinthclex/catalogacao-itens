/* js/core/MaterialLibrary.js — [180ª rodada, 06/10/2026] FÁBRICA DE MATERIAIS PBR DE ALUMÍNIO (window.MaterialLibrary, singleton com cache).
 *
 * Pedido (prompt do alumínio): alumínio realista para eletrocalhas/perfilados, mictórios de metal, esquadrias de janela e gabinetes de PC, com
 * IBL (iluminação baseada em imagem), material compartilhado (uma instância por perfil) e opção nas Configurações 3D.
 *
 * COMO O METAL "ACONTECE" NO SHADER PBR DO THREE (MeshStandardMaterial / MeshPhysicalMaterial, modelo de Cook-Torrance com GGX):
 *   • metalness = 1 → a cor DIFUSA vai a zero e a cor do material vira a cor do REFLEXO ESPECULAR (F0 = color). Metal não espalha luz por
 *     baixo da superfície: tudo o que você vê é reflexo. Por isso um metal sem nada para refletir (sem envMap) fica preto/cinza chapado — o
 *     envMap é obrigatório (gancho `envMap` abaixo).
 *   • roughness controla a largura do lóbulo especular (distribuição de microfacetas GGX): 0 = espelho; 0,22 (escovado) = reflexo ainda
 *     reconhecível mas borrado; 0,32 (anodizado) = brilho acetinado. No IBL, o three escolhe o nível de mip do mapa PMREM pela roughness —
 *     quanto mais áspero, mais "desfocado" o céu refletido, sem custo extra por pixel.
 *   • anisotropy (só MeshPhysicalMaterial, r155+) estica o lóbulo especular numa direção (ao longo dos riscos do escovado): o brilho vira
 *     uma faixa alongada perpendicular às ranhuras — é isso que o olho reconhece como "alumínio escovado". O normalMap de ranhuras lineares
 *     acrescenta a variação fina de normal que quebra o reflexo em linhas.
 *   • envMapIntensity 1,2 → reflexo do céu um pouco mais forte que a luz direta, como o alumínio real ao ar livre.
 *
 * AMBIENTE (envMap): não há HDR no projeto (offline, sem arquivos), então o mapa de ambiente é GERADO: uma esfera com o degradê do céu atual
 * (cor do fundo/horizonte do EnvironmentTimeSystem), o chão escuro e o disco do Sol na posição da luz direcional, com o brilho do Sol
 * reduzido pelo clima do WeatherEnvironmentSystem (CLEAN ao meio-dia = brilho forte; STORM = céu cinza-escuro e sem Sol → metal fosco e
 * escuro). PMREMGenerator.fromScene converte em mapa pré-filtrado por rugosidade. É refeito só quando o céu muda de verdade (no máx. 1×/3 s).
 * NÃO usa scene.environment (isso mudaria TODOS os materiais da cena); vai em material.envMap só nos materiais desta biblioteca.
 *
 * ECONOMIA: cache por perfil (tipo + cor). Todas as malhas com o mesmo perfil apontam para a MESMA instância → um programa de shader, um
 * conjunto de uniforms, e o three agrupa as chamadas; só a matriz de cada malha muda.
 *
 * APLICAÇÃO: MaterialLibrary.aplicarNaCena(engine) troca, nas malhas metálicas dos objetos alvo, o material original pelo da biblioteca
 * (guarda o original em userData para voltar). Configurações 3D › 🪞 Espelhos e metais › "Alumínio e metais":
 *   'realista' (PBR + IBL, escovado nas peças de inox/gabinete) | 'leve' (anodizado PBR + IBL em tudo, sem MeshPhysical) | 'basico' (materiais originais).
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const _cache = new Map();        /* chave do perfil → material compartilhado */
  const _copias = new Set();       /* [378ª] cópias feitas pelo Assador (cor por vértice / por instância) */
  let _normalRiscos = null, _env = null, _envChave = '', _envT = 0, _pmrem = null;

  /** Normal map de ranhuras lineares (escovado): faixas finas aleatórias em X, repetidas. 256×8 px → custo de memória desprezível. */
  function normalRiscos(T) {
    if (_normalRiscos) return _normalRiscos;
    const W = 256, H = 8, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const linha = []; for (let y = 0; y < H; y++) linha.push((rnd() - 0.5) * 0.5);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ny = linha[y] + (rnd() - 0.5) * 0.08, i = (y * W + x) * 4; im.data[i] = 128; im.data[i + 1] = 128 + ny * 127; im.data[i + 2] = 255 * Math.sqrt(1 - ny * ny); im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    _normalRiscos = new T.CanvasTexture(cv); _normalRiscos.wrapS = _normalRiscos.wrapT = T.RepeatWrapping; _normalRiscos.repeat.set(2, 60); return _normalRiscos;
  }

  /** [378ª] o que o metal reflete, quase sem cor: em volta de uma janela há parede, chão, rua e nuvens, não só céu limpo. Com o céu puro, a esquadria de
   *  alumínio ficava azul-clara, como se fosse pintada. (js/celula-unica-378.js usa a mesma conta na malha da célula.) */
  function neutro(c) { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, k = 0.7; c.r += (l - c.r) * k; c.g += (l - c.g) * k; c.b += (l - c.b) * k; return c; }

  /** Gancho de ambiente: devolve o envMap atual (gera/atualiza conforme o céu e o clima). */
  function envMap(engine) {
    const eng = engine || (window.View3D && View3D._engine); if (!eng || !eng.renderer || !eng.scene) return null;
    const T = eng.THREE, bg = eng.scene.background && eng.scene.background.isColor ? eng.scene.background.getHex() : 0x8fb4d8;
    /* [340ª] gargalo medido no IF-mapa: a cena inteira (milhares de malhas) era percorrida 1 vez por segundo só para achar o Sol; agora a luz achada fica guardada enquanto continuar na cena */
    let sol = eng._solML340 && eng._solML340.parent ? eng._solML340 : null, intens = 0; if (!sol) { eng.scene.traverse((o) => { if (!sol && o.isDirectionalLight) sol = o; }); eng._solML340 = sol; } if (sol) intens = sol.intensity;
    const W = window.WeatherEnvironmentSystem, nub = W && W.atual ? W.atual.nublado : 0;
    const chave = bg.toString(16) + ':' + Math.round(intens * 10) + ':' + Math.round(nub * 10) + ':' + (sol ? sol.position.clone().normalize().toArray().map((v) => Math.round(v * 5)).join(',') : '');
    const agora = performance.now(); if (_env && (chave === _envChave || agora - _envT < 3000)) return _env.texture;
    _envChave = chave; _envT = agora;
    const cena = new T.Scene(), ceu = new T.Color(bg), zenite = ceu.clone().lerp(new T.Color(0x2a5aa0), 0.35 * (1 - nub)), chao = new T.Color(0x2a2b2d).lerp(ceu, 0.15); [ceu, zenite, chao].forEach(neutro);
    const geo = new T.SphereGeometry(10, 32, 16), mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { z: { value: zenite }, h: { value: ceu }, c: { value: chao } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 z; uniform vec3 h; uniform vec3 c; varying vec3 vP; void main(){ float y = vP.y; vec3 col = y > 0.0 ? mix(h, z, pow(y, 0.6)) : mix(h, c, pow(-y, 0.35)); gl_FragColor = vec4(col, 1.0); }' });
    cena.add(new T.Mesh(geo, mat));
    let discoGeo = null, discoMat = null;
    if (sol && intens > 0.05) {   /* disco do Sol: brilho > 1 (HDR) para gerar o realce especular nítido no metal liso */
      const brilho = Math.min(8, intens * 3 * (1 - nub * 0.9)); discoGeo = new T.SphereGeometry(0.6, 12, 8); discoMat = new T.MeshBasicMaterial({ color: new T.Color(1, 0.96, 0.88).multiplyScalar(brilho) });
      const d = new T.Mesh(discoGeo, discoMat); d.position.copy(sol.position).normalize().multiplyScalar(9); cena.add(d);
    }
    if (!_pmrem) _pmrem = new T.PMREMGenerator(eng.renderer);
    const novo = _pmrem.fromScene(cena, 0.02);
    geo.dispose(); mat.dispose(); if (discoGeo) { discoGeo.dispose(); discoMat.dispose(); }
    const velho = _env; _env = novo;
    [_cache, _copias].forEach((L) => L.forEach((m) => { m.envMap = novo.texture; m.needsUpdate = true; }));   /* [378ª] as cópias das malhas fundidas também: elas ficavam com o mapa antigo, já descartado, e a esquadria escurecia */
    if (velho) velho.dispose();
    return novo.texture;
  }

  /** Alumínio anodizado (MeshStandardMaterial): leve, para replicar em massa (eletrocalhas, perfilados, esquadrias). */
  function getAnodizedAluminum(opc) {
    const T = window.THREE, cor = (opc && opc.cor != null) ? opc.cor : 0xcccccc, vc = !!(opc && opc.vc), k = 'anod:' + cor.toString(16) + (vc ? ':vc' : '');
    if (_cache.has(k)) return _cache.get(k);
    const m = new T.MeshStandardMaterial({ color: cor, metalness: 1.0, roughness: 0.32, envMap: envMap(), envMapIntensity: 1.2, vertexColors: vc });
    m.userData.biblioteca = k; _cache.set(k, m); return m;
  }
  /** Alumínio/inox escovado (MeshPhysicalMaterial com anisotropia + normalMap de ranhuras): pias, mictórios, gabinetes de PC. */
  function getBrushedAluminum(opc) {
    const T = window.THREE, cor = (opc && opc.cor != null) ? opc.cor : 0xdddddd, vc = !!(opc && opc.vc), k = 'esc:' + cor.toString(16) + (vc ? ':vc' : '');
    if (_cache.has(k)) return _cache.get(k);
    const m = new T.MeshPhysicalMaterial({ color: cor, metalness: 1.0, roughness: 0.22, anisotropy: 0.7, anisotropyRotation: 0, normalMap: (opc && opc.normalMap) || normalRiscos(T), normalScale: new T.Vector2(0.35, 0.35), envMap: envMap(), envMapIntensity: 1.2, vertexColors: vc });
    m.userData.biblioteca = k; _cache.set(k, m); return m;
  }

  // ───────────────── aplicação nos objetos do projeto ─────────────────
  /* Quem recebe o quê: escovado = peças de inox/alumínio "de toque" (mictório, barras, bancada, gabinete); anodizado = eletrocalhas,
   * perfilados, eletrodutos de aço e esquadrias de janela. Só malhas METÁLICAS (metalness ≥ 0,35 no material original, ou caixilho de janela). */
  const ESCOVADO = /^(mictorio_coletivo|barra_apoio|bancada_cubas|lavatorio_suspenso|suporte_papel_higienico|pc_|gabinete|desktop)/;
  const ANODIZADO = /^ct-/;
  const ehMetal = (m) => m && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) && m.metalness >= 0.35 && !m.transparent && !m.userData.biblioteca;
  function alvoDe(mesh) {
    let o = mesh, ref = null, tipoPick = null; while (o && !ref) { const pk = o.userData && o.userData.pick; if (pk) { ref = pk.ref; tipoPick = pk.type; } o = o.parent; }
    if (!ref) return null; const t = ref.tipo || '';
    if (tipoPick === 'janela') return 'janela';
    if (ESCOVADO.test(t)) return 'escovado'; if (ANODIZADO.test(t)) return 'anodizado'; return null;
  }
  function aplicarNaCena(engine) {
    const eng = engine || (window.View3D && View3D._engine); if (!eng || !eng._group) return 0;
    const modo = cfg().aluminio3D || 'realista'; let n = 0;
    eng._group.traverse((mesh) => { if (naPeca(mesh, modo)) n++; });
    return n;
  }
  /** [378ª] uma malha. O Assador chama antes de fundir: sem isto a esquadria era fundida com o material de antes (cinza-escuro) e só virava alumínio
   *  quando a célula fosse refeita por outro motivo — a mesma janela mudava de cor sozinha. */
  function naPeca(mesh, modo) {
      if (!mesh.isMesh || !mesh.userData || !mesh.material || Array.isArray(mesh.material)) return false; modo = modo || cfg().aluminio3D || 'realista';
      if (mesh.userData && mesh.userData._bk) return false;   /* [215ª] peça assada (BuildingBakingManager): o material já foi aplicado antes de assar; a malha fundida o desenha */
      if (modo === 'basico') { if (mesh.userData._matOrig) { mesh.material = mesh.userData._matOrig; delete mesh.userData._matOrig; return true; } return false; }
      const orig = mesh.userData._matOrig || mesh.material; if (!orig.isMeshStandardMaterial && !orig.isMeshLambertMaterial) return false; if (orig.map || orig.alphaMap || orig.alphaTest > 0) return false;   /* [378ª] grade perfurada, etiqueta: o desenho está na textura (virava uma chapa branca lisa) */ const alvo = alvoDe(mesh); if (!alvo) return false;
      const metal = ehMetal(orig) || (alvo === 'janela' && (orig.isMeshLambertMaterial || orig.isMeshStandardMaterial) && !orig.transparent && orig.color && orig.color.getHSL({}).s < 0.12 && orig.color.getHSL({}).l > 0.45);   /* caixilho cinza-claro */
      if (!metal) return false;
      const cor = orig.color ? orig.color.getHex() : 0xcccccc, vc = !!(orig.vertexColors && mesh.geometry && mesh.geometry.attributes.color);   /* [378ª] peças de várias cores numa malha só (gabinete de PC): sem a cor dos vértices, a chapa preta virava alumínio branco */
      const novo = (alvo === 'escovado' && modo === 'realista') ? getBrushedAluminum({ cor, vc }) : getAnodizedAluminum({ cor, vc });
      if (mesh.material !== novo) { mesh.userData._matOrig = orig; mesh.material = novo; return true; }
      return false;
  }
  const copia = (m) => { _copias.add(m); return m; };
  /** Por quadro: aplica de novo quando a cena muda (objetos refeitos) ou a opção muda, e mantém o envMap em dia com o céu/clima. */
  let _ultimo = '', _t = 0;
  function passo(dt, view, eng) {
    if (!eng || !eng._group) return; _t += dt || 0; if (_t < 1) return; _t = 0;
    const modo = cfg().aluminio3D || 'realista', chave = modo + ':' + eng._group.children.length + ':' + (eng._group.uuid || '');
    if (modo !== 'basico' && _cache.size) envMap(eng);
    if (chave !== _ultimo) { _ultimo = chave; aplicarNaCena(eng); }
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { try { passo(dt, view, eng); } catch (e) { /* ignora */ } });

  window.MaterialLibrary = {
    getAnodizedAluminum, getBrushedAluminum, envMap, neutro, aplicarNaCena, naPeca, copia, normalRiscos,
    get tamanhoCache() { return _cache.size; },
    /** Libera materiais, texturas e o mapa de ambiente (troca de cena). */
    dispose() { _cache.forEach((m) => m.dispose()); _cache.clear(); if (_normalRiscos) { _normalRiscos.dispose(); _normalRiscos = null; } if (_env) { _env.dispose(); _env = null; _envChave = ''; _copias.forEach((m) => { m.envMap = null; m.needsUpdate = true; }); } if (_pmrem) { _pmrem.dispose(); _pmrem = null; } _ultimo = ''; },
  };
})();
