/* =====================================================================================================================
 * js/superficie-375.js — [375ª C] RENDERIZAÇÃO DE SUPERFÍCIE: ATLAS, TEXTURA ÚNICA, SÓ CORES E "UMA CHAMADA DE DESENHO" (window.Superficie375)
 *
 * Pedido (verbatim): "Sobre a otimização, uma textura, uma textura atlas, cor apenas e outras implementações (verifique como é possível agregar ao
 * nosso projeto como configurações de aumento de desempenho e fps): 'promtp-IA textura atlas e cor para 1 draw call.txt' [...] Deste modo, deve
 * ser possível ter a opção de fazer uma única draw call para todo o cenário, uma única passada de desenho da GPU."
 *
 * COMO FUNCIONA
 *  • As malhas paradas do cenário (inclusive as do 🔥 Assar e as instâncias) são reunidas em UM só buffer (posição, normal, cor, uv, ladrilho),
 *    dividido em células de 16 m. Um material só para tudo: Standard, Lambert ou Basic (o "Material do cenário").
 *  • Atlas: cada textura do cenário vira um ladrilho (com borda) de uma imagem de 2048²; a repetição (tijolo, piso) é refeita no shader
 *    (fract + textureGrad), então a parede de 10 m continua com os tijolos no tamanho certo.
 *    Textura única: a mesma textura neutra para tudo × a cor média de cada material. Só cores: nenhuma textura.
 *  • Uma chamada: as células à vista são desenhadas com WEBGL_multi_draw (uma chamada de desenho com várias faixas do mesmo buffer), da mais
 *    perto para a mais longe; o corte por campo de visão e por distância continua, o limite de triângulos também.
 *  • "Por material" (padrão do app) deixa tudo como sempre. "Juntas + o que se mexe": o que se mexe ou é transparente continua sozinho.
 *    "Uma só chamada": só o buffer é desenhado — transparências viram um pontilhado (alphaHash), o céu vira a cor de fundo.
 *  • Quem se mexe, muda de material ou é refeito SAI do buffer na hora (os índices dele viram triângulos vazios) e volta a ser desenhado
 *    sozinho; quando para, entra de novo. Clique, seleção, colisão e propriedades continuam nas peças originais (só deixam de ser desenhadas).
 *  • [378ª] TRÊS NÍVEIS POR CÉLULA: malha inteira, malha simplificada (tolerância de 3 cm, os mesmos vértices com outro índice) e caixas dos objetos.
 *    DEFEITO: "As peças não podem desaparecer" (281ª) e, com o limite de triângulos ligado, as células que passavam dele simplesmente não eram
 *    desenhadas. Agora todas as células à vista entram pelo nível mais leve e o que sobra do limite vai subindo de nível as mais perto da câmera.
 *  • [378ª] CÉLULA DA ALTURA DE UM ANDAR. DEFEITO visto na torre do projeto: a célula tinha 12 m de altura, três andares numa só. Quem estava no CPD
 *    (3º andar) pagava pelos móveis do 4º e do 5º, o limite de triângulos estourava e a célula inteira, com os racks a 3 m da pessoa, sumia da tela.
 *    Agora, em mapa com andares, a célula vai de um piso ao outro; o que está para lá da laje de cima ou da de baixo é o último a receber triângulos,
 *    e nada a menos de 10 m da câmera some (o limite cede antes disso).
 *  • [378ª] CÉLULA REMONTADA SÓ VALE NA TROCA DO BUFFER. DEFEITO: ao refazer uma célula, as contas dela (onde começa, quantos triângulos) mudavam na
 *    hora, com o buffer antigo ainda na tela, e por alguns quadros (segundos, no desenho por software) pilares, portas e racks sumiam. Agora a célula
 *    nova fica à parte (cel.prox, mb.p) e tudo troca junto; quem sair no meio da montagem é apagado também do buffer novo.
 *  • Sombra falsa (AO): 0,75 junto ao piso → 1,0 a 60 cm, nas faces verticais.
 * Chave: MapConfig.superficie375 = { modo: 'padrao'|'atlas'|'unica'|'cores', chamada: 'juntas'|'uma', ao: bool, celula: 16 }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Superficie375) return;
  const PADRAO = { modo: 'padrao', chamada: 'juntas', ao: true, celula: 16 };
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const cfg = () => Object.assign({}, PADRAO, C0().superficie375 || {});
  const GR = 16, LAD = 128, BORDA = 8, TAM = GR * LAD;
  const est = { membros: 0, celulas: 0, triBuffer: 0, triQuadro: 0, faixas: 0, texturas: 0, chamadasPoupadas: 0, msMontar: 0, montando: false, multiDraw: null, mb: 0, expulsos: 0, motivos: {} };
  let S = null;   /* estado da cena atual */
  let T = null;

  const desenha = (k) => k && k.visible !== false && !(k.transparent && k.opacity === 0) && k.colorWrite !== false && !(k.userData && (k.userData.asFantasma || k.userData.bkFantasma));
  const simplesOk = (k) => !k.isShaderMaterial && !k.isRawShaderMaterial && !k.isLineBasicMaterial && !k.isPointsMaterial && !k.isSpriteMaterial && !k.isShadowMaterial;
  const transp = (k) => !!(k.transparent && ((k.opacity == null ? 1 : k.opacity) < 0.98 || !(k.alphaTest > 0))) || (k.transmission > 0.05);
  const texViva = (t) => !!(t && (t.isVideoTexture || t.isRenderTargetTexture || (t.image && t.image.tagName === 'VIDEO')));

  /* ───────── atlas ───────── */
  function novoAtlas() {
    const cv = document.createElement('canvas'); cv.width = cv.height = TAM; cv._fica379 = true; /* [379ª] recebe ladrilho novo a todo momento: não é compactado */ const g = cv.getContext('2d', { willReadFrequently: false }); g.fillStyle = '#fff'; g.fillRect(0, 0, TAM, TAM);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 1; t.userData = { odCompartilhado: true, compartilhado: true };
    return { cv, g, t, mapa: new Map(), n: 1, livres: [], usados: 0, sujo: false };   /* ladrilho 0 = branco */
  }
  const imgDe = (t) => { const im = t && (t.image || (t.source && t.source.data)); if (!im) return null; if (im.data && im.width) { if (im._cv375) return im._cv375; try { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const a = new Uint8ClampedArray(im.width * im.height * 4), ch = im.data.length / (im.width * im.height); for (let i = 0; i < im.width * im.height; i++) { for (let k = 0; k < 4; k++) a[i * 4 + k] = k < ch ? im.data[i * ch + k] : (k === 3 ? 255 : im.data[i * ch]); } cv.getContext('2d').putImageData(new ImageData(a, im.width, im.height), 0, 0); im._cv375 = cv; return cv; } catch (e) { return null; } } const w = im.naturalWidth || im.videoWidth || im.width; return w > 0 ? im : null; };
  const verDe = (t) => (t ? t.version - (t._filtros379 || 0) : 0);   /* [379ª] trocar o filtro não é desenho novo (js/ritmo-375.js) */
  /** devolve o ladrilho da imagem (índice + 256 × largura em ladrilhos), ou -1. [378ª] placa comprida (letreiro 8 × 1) ocupa 2 ou 4 ladrilhos lado a lado:
      espremida num ladrilho quadrado, a letra ficava com 5 pontos de largura. */
  function ladrilho(t) {
    const im = imgDe(t); if (!im || texViva(t)) return -1; const A = S.atlas, k = im; let e = A.mapa.get(k); if (!e) { e = {}; A.mapa.set(k, e); } const ch = t.flipY === false ? 'b' : 'a', ver = verDe(t.source || t);
    /* [379ª] DEFEITO: a gravura e a foto chegam do disco depois de a moldura já estar pronta. O desenho novo tirava a peça da malha única e, ao voltar, ela recebia o
       ladrilho antigo, porque ele era achado só pela imagem: ficava o retângulo cinza de espera. Mudou o desenho, o ladrilho é repintado no mesmo lugar. */
    if (e[ch] != null) { if (e[ch] >= 0 && e['v' + ch] !== ver) { e['v' + ch] = ver; pintarLadrilho(A, e[ch] & 255, e[ch] >> 8, im, t); } return e[ch]; }
    const w = im.naturalWidth || im.videoWidth || im.width, h = im.naturalHeight || im.videoHeight || im.height, umaVez = !t.repeat || Math.abs(Math.abs(t.repeat.x) - 1) < 0.02; let vao = umaVez && w >= 200 ? (w / h >= 5 ? 4 : w / h >= 2 ? 2 : 1) : 1, i = -1;
    while (vao >= 1 && i < 0) {
      if (vao === 1 && A.livres.length) { i = A.livres.pop(); break; }
      let a = A.n; const c = a % GR; if (c + vao > GR) a += GR - c; if (a + vao <= GR * GR) { for (let q = A.n; q < a; q++) A.livres.push(q); i = a; A.n = a + vao; } else vao = Math.floor(vao / 2);
    }
    if (i < 0) return (e[ch] = -1);
    e['v' + ch] = ver; if (!pintarLadrilho(A, i, vao, im, t)) return (e[ch] = -1); est.texturas = ++A.usados; return (e[ch] = i + vao * 256);
  }
  function pintarLadrilho(A, i, vao, im, t) {
    const x = (i % GR) * LAD, y = Math.floor(i / GR) * LAD, L = LAD * vao, d = LAD - BORDA * 2, dx = L - BORDA * 2, g = A.g;
    try {
      g.save(); g.beginPath(); g.rect(x, y, L, LAD); g.clip(); g.clearRect(x, y, L, LAD); g.imageSmoothingQuality = 'high';
      /* o atlas é enviado sem inverter: a linha 0 do canvas é v = 0; a imagem comum (flipY) entra de cabeça para baixo. As bordas repetem o lado oposto. */
      const um = (ax, ay) => { g.save(); g.translate(x + BORDA + ax, y + BORDA + ay); if (t.flipY !== false) { g.translate(0, d); g.scale(1, -1); } g.drawImage(im, 0, 0, dx, d); g.restore(); };
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) um(a * dx, b * d);
      g.restore(); A.sujo = true; return true;
    } catch (er) { try { g.restore(); } catch (e2) { /* ignora */ } return false; }
  }
  const medias = new WeakMap(); let cv1 = null;
  function corMedia(t) { const im = imgDe(t); if (!im || texViva(t)) return null; let m = medias.get(im); if (m) return m; try { if (!cv1) { cv1 = document.createElement('canvas'); cv1.width = cv1.height = 4; } const g = cv1.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 4, 4); g.drawImage(im, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; let r = 0, gg = 0, b = 0, a = 0; for (let i = 0; i < 64; i += 4) { const w = d[i + 3]; r += d[i] * w; gg += d[i + 1] * w; b += d[i + 2] * w; a += w; } if (!a) return null; const c = new T.Color().setRGB(r / a / 255, gg / a / 255, b / a / 255, T.SRGBColorSpace); m = [c.r, c.g, c.b]; medias.set(im, m); return m; } catch (e) { return null; } }
  function texNeutra() {   /* "Textura única": grão neutro que repete a cada metro de uv */
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), I = g.createImageData(128, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 128 * 128; i++) { const v = 226 + Math.round(r() * 29); I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = v; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.userData = { compartilhado: true }; return t;
  }

  /* ───────── o que tem luz própria ─────────
     [378ª] "Sobre essas coisas que você está identificando nos testes, já use para aplicar correções no renderizador." — a luminária acesa escurecia
     segundos depois de aparecer: ao entrar no buffer, a cor dela passava a depender da luz da cena, e a face de baixo não recebe nenhuma. O mesmo valia
     para letreiro, visor, LED e placa de saída. A parte da cor que é luz própria vai no alfa da cor do vértice: 0 (toda) a 30 (nenhuma); de 31 a 255
     continua sendo a transparência da “Uma só chamada”. */
  const intLuz = (k) => (k.emissiveIntensity == null ? 1 : Math.max(0, k.emissiveIntensity));
  const luzPropria = (k) => {
    if (k.isMeshBasicMaterial) return 1; const e = k.emissive, m = e ? Math.max(e.r, e.g, e.b) * intLuz(k) : 0; if (m < 0.02) return 0;
    /* a soma cor + luz passa de 1 e é cortada: a parte própria sai da conta do que se veria com a luz da cena em 40 % (o difusor de 0,6 ficava cinza) */
    const b = k.color ? Math.max(k.color.r, k.color.g, k.color.b) : 1, c = Math.min(1, b + Math.min(1, m)), L = 0.4; return Math.max(0, Math.min(1, (Math.min(1, m + L * b) - L * c) / (c * (1 - L))));
  };
  const alfaLuz = (f) => (f > 0.03 ? Math.round(30 * (1 - Math.min(1, f))) : 255);
  function comBrilho(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBrilho;').replace('#include <color_vertex>', '#include <color_vertex>\n  vBrilho = 0.0;\n#ifdef USE_COLOR_ALPHA\n  if (vColor.a < 0.1197) { vBrilho = 1.0 - vColor.a / 0.117647; vColor.a = 1.0; }\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBrilho;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, vBrilho);\n#include <opaque_fragment>');
  }
  /** a cor de agora (uma soma): LED que pisca, semáforo e luminária mudam a cor do mesmo material, e no buffer ficava a de quando a peça entrou */
  const corAgora = (k) => { if (!k) return 0; if (Array.isArray(k)) { let n = 0; for (let i = 0; i < k.length; i++) n = n * 1.7 + corAgora(k[i]); return n; } const c = k.color, e = k.emissive; return (c ? c.r * 3 + c.g * 5 + c.b * 7 : 0) + (e ? (e.r * 11 + e.g * 13 + e.b * 17) * (k.emissiveIntensity == null ? 1 : k.emissiveIntensity) : 0) + (k.opacity == null ? 1 : k.opacity) * 19 + (k.visible === false ? 90 : 0); };

  /* ───────── material único ───────── */
  function material() {
    const c = S.c, uma = c.chamada === 'uma', qual = window.ShadersCenario && ShadersCenario.modo ? ShadersCenario.modo() : 'completo';
    const op = { vertexColors: true, side: T.DoubleSide }; if (S.atlas) op.map = S.atlas.t; else if (c.modo === 'unica') op.map = S.neutra || (S.neutra = texNeutra());
    const m = qual === 'basic' ? new T.MeshBasicMaterial(op) : qual === 'standard' ? new T.MeshStandardMaterial(Object.assign(op, { roughness: 0.85, metalness: 0 })) : new T.MeshLambertMaterial(op);
    if (uma) m.alphaHash = true; m.userData = { semShader293: true, superficie375: true, compartilhado: true };
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = '#undef USE_BATCHING\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )\n  vColor.rgb *= vColor.rgb;\n#endif');
      comBrilho(sh); if (!S.atlas) return;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLad;\nflat varying vec2 vLad;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvLad = aLad;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vLad;\nconst float TRAMA[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);').replace('#include <map_fragment>',
        ['#ifdef USE_MAP', '  if (vLad.y > 0.5) {', '    float li = floor(vLad.x + 0.5); vec2 lo = vec2(mod(li, ' + GR + '.0), floor(li / ' + GR + '.0)) * ' + (LAD / TAM).toFixed(8) + ';',
          '    vec2 esc = vec2((floor(vLad.y + 0.5) * ' + LAD + '.0 - ' + (BORDA * 2) + '.0) / ' + TAM + '.0, ' + ((LAD - BORDA * 2) / TAM).toFixed(8) + '); vec2 gx = dFdx(vMapUv) * esc, gy = dFdy(vMapUv) * esc;',
          '    float comp = max(length(gx), length(gy)) * ' + TAM + '.0; float lim = min(1.0, 7.0 / max(comp, 1e-4)); gx *= lim; gy *= lim;',
          '    vec4 sampledDiffuseColor = textureGrad(map, lo + ' + (BORDA / TAM).toFixed(8) + ' + fract(vMapUv) * esc, gx, gy);', 
          /* [378ª] visto de longe, o texto sem fundo é lido já misturado com os vãos entre as letras e passava inteiro no corte de 40 %: o título pintado no
             chão virava uma faixa branca cheia. Quando muitos pontos da imagem caem num só ponto da tela, o corte vira uma trama 4 × 4: some a parte que é vão. */
          '    ivec2 tr = ivec2(mod(gl_FragCoord.xy, 4.0)); float corte = mix(0.4, (TRAMA[tr.x + tr.y * 4] + 0.5) / 16.0, smoothstep(3.0, 8.0, comp));', '    if (sampledDiffuseColor.a < corte) discard;', '    diffuseColor.rgb *= sampledDiffuseColor.rgb;', '  }', '#endif'].join('\n'));
    };
    const at = S.atlas ? 'a' : ''; m.customProgramCacheKey = () => 'sup375b|' + c.modo + at + '|' + (uma ? 1 : 0); return m;
  }

  /* [378ª] "Manter as que têm texto ou desenho" (semTexturasTexto378) no modo “Somente cores”: a placa, o rótulo e o mostrador do relógio entram no atlas
     da malha única (nenhuma chamada a mais); o resto continua só com a cor. Atlas cheio, tela que acende ou imagem que ainda vem: a peça fica fora do
     buffer, com a textura dela. → 0 = não é desenho; 1 = desenho no atlas; -1 = deixar fora */
  function desenho(k) {
    const X = window.SemTexturas, t = k.map; if (!X || !X.conteudo) return 0; const fixa = k.userData && k.userData.manterTextura;
    if (k.emissiveMap && (fixa || X.conteudo(k.emissiveMap))) return -1; if (!t) return 0; const q = X.conteudo(t); if (!q && !fixa) return 0; if (q && (q.video || q.espera) || !S.atlas) return -1; if (k.transparent && q && !q.duro) return -1; return ladrilho(t) < 0 ? -1 : 1;
  }
  const transpDesenho = (k) => (k.opacity == null ? 1 : k.opacity) < 0.98 || k.transmission > 0.05;   /* rótulo sem fundo: recortado, como folha */

  /* ───────── quem entra ───────── */
  const M4 = () => new T.Matrix4();
  const oculta = (n) => n.visible === false && !(n.userData && (n.userData.corte372 || n.userData.vivoCorte === true));
  function coletar() {
    const eng = S.eng, uma = S.c.chamada === 'uma', out = [];
    const folha = (m, topo) => {
      const g = m.geometry; if (!g || !g.attributes || !g.attributes.position || m.isSkinnedMesh || m.isBatchedMesh || (g.morphAttributes && g.morphAttributes.position)) return;
      const u = m.userData || {}; if (u.lod375Fora || u.superficie375 || u.semLod372 || m.renderOrder > 0 || S.vivos.has(m)) return;
      const ks = Array.isArray(m.material) ? m.material : [m.material]; let algum = false;
      for (const k of ks) { if (!desenha(k)) continue; if (!simplesOk(k)) { if (!uma) return; continue; } const dz = S.texto ? desenho(k) : 0; if (dz < 0) return; if (!uma && ((dz ? transpDesenho(k) : transp(k)) || texViva(k.map) || k.depthTest === false)) return;
        /* [378ª] o chão da cena (900 m em 2 triângulos) é desenhado antes de tudo e sem gravar profundidade. No buffer ele passava a gravar, e a conta da
           profundidade de um triângulo desse tamanho erra mais do que 6 mm: os pisos do cenário, 6 mm acima dele, sumiam assim que entravam no buffer. */
        if (!uma && (k.depthWrite === false || m.renderOrder < 0)) return; algum = true; }
      if (!algum) return; if (!uma && m.isInstancedMesh && m.count * ((g.index ? g.index.count : g.attributes.position.count) / 3) > 400000) return;
      out.push([m, topo]);
    };
    const anda = (n, topo) => { if (oculta(n) || (n.userData && (n.userData.assadorUiFora || n.userData.assadorUiFolha || n.userData.hlodRaiz || n.userData.comp354))) return; if (n.isMesh) folha(n, topo); const ch = n.children; for (let i = 0; i < ch.length; i++) anda(ch[i], topo); };
    const raiz = eng._group; if (raiz) raiz.children.forEach((t) => { const p = t.userData && t.userData.pick, r = p && p.ref; if (r && r.visibility === false) return; anda(t, t.userData && t.userData.assadorRaiz ? null : t); });
    if (uma) eng.scene.children.forEach((t) => { if (t === raiz || t === S.malha || t.isLight || t.isCamera || t.userData.semPick === true && !t.isMesh) return; if (t.isMesh && t.userData && t.userData.pick) anda(t, t); });
    return out;
  }
  const soma = (e) => e[0] + e[5] * 3 + e[10] * 7 + e[12] * 11 + e[13] * 13 + e[14] * 17 + e[8] * 19;
  function chaveCel(m) { const g = m.geometry; let bs = m.isInstancedMesh ? (m.boundingSphere || (m.computeBoundingSphere(), m.boundingSphere)) : (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)); const v = S.v.copy(bs.center).applyMatrix4(m.matrixWorld), t = S.c.celula; return Math.floor(v.x / t) + ',' + Math.floor(v.y / S.hCel + 0.002) + ',' + Math.floor(v.z / t); }
  /** altura da célula: a do andar quando o mapa tem andares; senão 12 m (casa térrea, praça, estrada) */
  function alturaCelula(E) { const m = E.mapData || {}, h = +m.alturaPiso || 2.8, sobe = (o) => (+o.piso || 0) !== 0 || !!o.edificioId; return (m.walls || []).some(sobe) || (m.objects || []).some(sobe) ? Math.max(2.2, Math.min(12, h)) : 12; }

  /* ───────── montar uma célula ─────────
     [379ª] refazer uma célula criava 7 vetores do tamanho dela, e simplificá-la mais 9: 1,3 GB em 49 s andando na torre. Os vetores agora voltam para um depósito depois de escritos no
     buffer, e os rascunhos da simplificação são sempre os mesmos. */
  const DEP = new Map(); let mbDep = 0;
  function pega(C, n, zera) {
    const L = DEP.get(C); let k = -1; if (L) for (let i = 0; i < L.length; i++) if (L[i].length >= n && L[i].length <= n * 5 + 20000 && (k < 0 || L[i].length < L[k].length)) k = i;
    let a; if (k >= 0) { a = L.splice(k, 1)[0]; mbDep -= a.byteLength; } else a = new C(Math.ceil(n * 1.2) + 600); const r = a.subarray(0, n); if (zera) r.fill(0); return r;
  }
  function devolve(r) { if (!r || r.byteOffset) return; const C = r.constructor, a = new C(r.buffer); if (mbDep + a.byteLength > 67108864) return; let L = DEP.get(C); if (!L) DEP.set(C, L = []); if (L.length < 90) { L.push(a); mbDep += a.byteLength; } }
  const RAS = new Map();
  function rasc(nome, C, n, v) { let a = RAS.get(nome); if (!a || a.length < n) RAS.set(nome, a = new C(Math.ceil(n * 1.4) + 1000)); const r = a.subarray(0, n); if (v !== undefined) r.fill(v); return r; }
  /* [378ª] "Sobre essas coisas que você está identificando nos testes, já use para aplicar correções no renderizador." PONTINHOS CLAROS nas paredes das
     salas da torre: vinham da eletrocalha do corredor de trás (45,6 m de comprimento, chapa de 1,5 mm). Um triângulo com uma ponta a 28 m e a outra ao lado
     da câmera tem, na tela, 143 mil pontos de comprimento por 0,01 de altura; a conta de profundidade dele não cabe na precisão da placa e alguns pontos
     saíam na FRENTE da parede, já com a cor da neblina. Peça comprida com face muito fina entra no buffer cortada em trechos (3 m, ou 1/16 do
     comprimento). O corte é nos mesmos lugares em todas as faces: nenhuma fresta entre elas. */
  const fatiadas = new WeakMap();
  function fatiada(m) {
    const g = m.geometry, P = g.attributes.position; if (m.isInstancedMesh || !P || P.count < 4 || Array.isArray(m.material) || (g.userData && g.userData.faixas354) || (g.drawRange && (g.drawRange.start > 0 || g.drawRange.count !== Infinity))) return null;
    if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, e = m.matrixWorld.elements, es = [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])], t = [(bb.max.x - bb.min.x) * es[0], (bb.max.y - bb.min.y) * es[1], (bb.max.z - bb.min.z) * es[2]], x = t[0] >= t[1] && t[0] >= t[2] ? 0 : t[1] >= t[2] ? 1 : 2;
    if (!(t[x] > 8)) return null; const chv = es.map((v) => v.toFixed(3)).join(), ja = fatiadas.get(g); if (ja && ja.chv === chv && ja.pos === P) return ja.r;
    const I = g.index ? g.index.array : null, n = I ? I.length : P.count, c = (v, k) => (k === 0 ? P.getX(v) : k === 1 ? P.getY(v) : P.getZ(v)), d2 = (a, b) => Math.hypot((c(a, 0) - c(b, 0)) * es[0], (c(a, 1) - c(b, 1)) * es[1], (c(a, 2) - c(b, 2)) * es[2]); let r = null, fina = false;
    for (let i = 0; i + 2 < n && !fina; i += 3) { const a = I ? I[i] : i, b = I ? I[i + 1] : i + 1, d = I ? I[i + 2] : i + 2, l1 = d2(a, b), l2 = d2(b, d), l3 = d2(d, a), L = Math.max(l1, l2, l3); if (L < 8) continue; const h = (l1 + l2 + l3) / 2, ar = Math.sqrt(Math.max(0, h * (h - l1) * (h - l2) * (h - l3))); fina = ar > 0 ? 2 * ar / L < L / 1200 : false; if (!fina && !ar) fina = true; }
    if (fina) {
      const nomes = ['position', 'normal', 'uv', 'color'].filter((k) => g.attributes[k]), A = nomes.map((k) => { const q = g.attributes[k], v = [], z = q.itemSize; for (let i = 0; i < q.count; i++) { v.push(q.getX(i), q.getY(i)); if (z > 2) v.push(q.getZ(i)); if (z > 3) v.push(q.getW(i)); } return [k, z, v]; }), V = A[0][2];
      const o0 = x === 0 ? bb.min.x : x === 1 ? bb.min.y : bb.min.z, passo = Math.max(3, t[x] / 16) / es[x], nc = Math.ceil((t[x] / es[x]) / passo - 1e-6), pl = (j) => (j <= 0 ? -Infinity : j >= nc ? Infinity : Math.fround(o0 + j * passo)), feitos = new Map(), S1 = [];
      const corta = (a, b, j) => {   /* sempre da ponta menor para a maior: as duas faces que dividem a aresta ganham exatamente o mesmo ponto */
        let i = a, k = b; for (let q = 0; q < 3; q++) { const u = V[a * 3 + q], w = V[b * 3 + q]; if (u !== w) { if (u > w) { i = b; k = a; } break; } } const cc = i + '|' + k + '|' + j, f = feitos.get(cc); if (f !== undefined) return f;
        const p = pl(j), u = V[i * 3 + x], y = (p - u) / (V[k * 3 + x] - u), nv = V.length / 3; A.forEach(([nm, z, v]) => { for (let q = 0; q < z; q++) v.push(nm === 'position' && q === x ? p : v[i * z + q] + (v[k * z + q] - v[i * z + q]) * y); }); feitos.set(cc, nv); return nv;
      };
      for (let i = 0; i + 2 < n; i += 3) {
        const tr = [I ? I[i] : i, I ? I[i + 1] : i + 1, I ? I[i + 2] : i + 2], cs = tr.map((v) => V[v * 3 + x]), mn = Math.min(...cs), mx = Math.max(...cs); let j = 0; while (j < nc - 1 && pl(j + 1) <= mn) j++;
        for (; j < nc && (j === 0 || pl(j) < mx || mn === mx); j++) {
          const p0 = pl(j), p1 = pl(j + 1), pol = []; for (let q = 0; q < 3; q++) { const a = tr[q], b = tr[(q + 1) % 3], ca = cs[q], cb = cs[(q + 1) % 3]; if (ca >= p0 && ca <= p1) pol.push(a); if (ca < cb) { if (ca < p0 && p0 < cb) pol.push(corta(a, b, j)); if (ca < p1 && p1 < cb) pol.push(corta(a, b, j + 1)); } else { if (cb < p1 && p1 < ca) pol.push(corta(a, b, j + 1)); if (cb < p0 && p0 < ca) pol.push(corta(a, b, j)); } }
          for (let q = 1; q + 1 < pol.length; q++) S1.push(pol[0], pol[q], pol[q + 1]); if (mn === mx) break;
        }
      }
      r = new T.BufferGeometry(); A.forEach(([nm, z, v]) => r.setAttribute(nm, new T.BufferAttribute(new Float32Array(v), z))); r.setIndex(new T.BufferAttribute(new Uint32Array(S1), 1)); est.fatiadas = (est.fatiadas || 0) + 1;
    }
    fatiadas.set(g, { chv, pos: P, r }); return r;
  }
  function partes(m, gf) {
    const g = gf || m.geometry, ks = Array.isArray(m.material) ? m.material : [m.material], n = g.index ? g.index.count : g.attributes.position.count, d = g.drawRange || { start: 0, count: Infinity };
    const F = Array.isArray(m.material) && g.groups.length ? g.groups.map((q) => [q.start, q.count, ks[q.materialIndex || 0]]) : [[d.start || 0, Math.min(d.count, n), ks[0]]];
    return F.filter((f) => f[2] && desenha(f[2]) && simplesOk(f[2])).map((f) => [f[0], Math.max(0, Math.min(f[1], n - f[0])), f[2]]).filter((f) => f[1] >= 3);
  }
  function* montar(cel) {
    const c = S.c, uma = c.chamada === 'uma', L = [], lista = cel.membros.slice(); let nv = 0, ni = 0; cel.sujo = false;   /* o que mudar daqui em diante suja a célula de novo */
    for (const mb of lista) {
      const m = mb.m, g = m.geometry; mb.p = { i0: 0, ni: 0, segs: null, s: soma(m.matrixWorld.elements), g, k: m.material, tv: S.atlas ? versao(m.material) : 0, li: S.atlas ? lads(m.material) : '0', iv: instancias(m), cv: corAgora(m.material) }; if (!g || !g.attributes.position) continue; if (!g.attributes.normal) { try { g.computeVertexNormals(); } catch (e) { continue; } }
      const gf = fatiada(m) || g, cop = m.isInstancedMesh ? m.count : 1, ps = partes(m, gf); let v = 0, i = 0;
      ps.forEach((p) => { let a = Infinity, b = -1; const ix = gf.index && gf.index.array; if (ix) { for (let q = p[0]; q < p[0] + p[1]; q++) { const x = ix[q]; if (x < a) a = x; if (x > b) b = x; } } else { a = p[0]; b = p[0] + p[1] - 1; } p[3] = a; p[4] = b - a + 1; v += p[4]; i += p[1]; });
      mb.p.i0 = ni; mb.p.ni = i * cop; L.push([mb, ps, cop, gf]); nv += v * cop; ni += i * cop;
    }
    const pos = pega(Float32Array, nv * 3), nor = pega(Int8Array, nv * 4), cor = pega(Uint8Array, nv * 4), uv = c.modo === 'cores' && !S.atlas ? null : pega(Float32Array, nv * 2, true), lad = S.atlas ? pega(Uint8Array, nv * 2, true) : null, ind = pega(Uint32Array, ni);
    /* [375ª C] com "caixas/impostores longe" (longe-375.js) os índices da célula ficam em três blocos: objetos | estrutura | caixas dos objetos.
       Perto desenha objetos + estrutura; longe, estrutura + caixas — sempre uma faixa contínua, na mesma chamada. */
    const LG = window.Longe375 && Longe375.ativo() ? Longe375 : null, cls = LG ? [] : null, caixas = [];
    let ov = 0, oi = 0; const mm = M4(), mi = M4(), n3 = new T.Matrix3(), cc = new T.Color(), box = new T.Box3(), aP = (S.eng.mapData && S.eng.mapData.alturaPiso) || 2.8;
    for (const [mb, ps, cop, g] of L) {
      const m = mb.m, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, ix = g.index && g.index.array;
      for (let q = 0; q < cop; q++) {
        if (m.isInstancedMesh) { m.getMatrixAt(q, mi); mm.multiplyMatrices(m.matrixWorld, mi); } else mm.copy(m.matrixWorld);
        const e = mm.elements, inverte = mm.determinant() < 0; n3.getNormalMatrix(mm); const o3 = n3.elements;
        for (const [s, ct, k, v0, qv] of ps) {
          let r = 1, gg = 1, b = 1; if (k.color) { r = k.color.r; gg = k.color.g; b = k.color.b; } if (m.isInstancedMesh && m.instanceColor) { m.getColorAt(q, cc); r *= cc.r; gg *= cc.g; b *= cc.b; }
          let il = 0, tx = k.map; if (tx) { tx.matrixAutoUpdate && tx.updateMatrix(); il = ladDe(k); if (!il) { const md = corMedia(tx); if (md) { r *= md[0]; gg *= md[1]; b *= md[2]; } } }
          if (k.emissive && !k.isMeshBasicMaterial) { const f = Math.min(1, k.emissiveIntensity == null ? 1 : k.emissiveIntensity); r += k.emissive.r * f; gg += k.emissive.g * f; b += k.emissive.b * f; }
          /* [378ª] adesivo colado na face (polygonOffset): sem o desvio do material ele piscaria; sai 2 mm da face. Chão da cena na “Uma só chamada”: 3 cm abaixo */
          const salta = k.polygonOffset && k.polygonOffsetFactor < 0 ? 0.002 : 0, fundo = k.depthWrite === false && m.renderOrder < 0 ? 0.03 : 0;
          const op1 = uma ? Math.min(1, k.transparent ? (k.opacity == null ? 1 : k.opacity) : 1) * (k.transmission > 0.05 ? 0.35 : 1) : 1, al = op1 < 0.98 ? Math.max(31, Math.round(255 * op1)) : alfaLuz(luzPropria(k)), usaC = !!(k.vertexColors && K), tm = tx ? tx.matrix.elements : null, presa = il && tx.wrapS === 1001 && tx.wrapT === 1001;   /* imagem que não repete: a ponta não pode ler o lado oposto do ladrilho */
          for (let i = 0; i < qv; i++) {
            const v = v0 + i, x = P.getX(v), y = P.getY(v), z = P.getZ(v), o = ov + i, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
            pos[o * 3] = X; pos[o * 3 + 1] = Y - fundo; pos[o * 3 + 2] = Z;
            const a = N.getX(v), d = N.getY(v), f = N.getZ(v); let nx = o3[0] * a + o3[3] * d + o3[6] * f, ny = o3[1] * a + o3[4] * d + o3[7] * f, nz = o3[2] * a + o3[5] * d + o3[8] * f; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
            nor[o * 4] = nx * 127; nor[o * 4 + 1] = ny * 127; nor[o * 4 + 2] = nz * 127; if (salta) { pos[o * 3] += nx * salta; pos[o * 3 + 1] += ny * salta; pos[o * 3 + 2] += nz * salta; }
            let ao = 1; if (c.ao !== false && Math.abs(ny) < 0.5) { const h = Y - Math.floor((Y + 0.02) / aP) * aP; ao = h < 0.6 ? 0.75 + 0.25 * Math.max(0, h) / 0.6 : 1; }
            const c1 = usaC ? K.getX(v) : 1, c2 = usaC ? K.getY(v) : 1, c3 = usaC ? K.getZ(v) : 1;
            /* cor guardada em raiz quadrada: 8 bits bastam nos tons escuros (o shader eleva ao quadrado) */
            cor[o * 4] = 255 * Math.sqrt(Math.min(1, Math.max(0, r * c1 * ao))); cor[o * 4 + 1] = 255 * Math.sqrt(Math.min(1, Math.max(0, gg * c2 * ao))); cor[o * 4 + 2] = 255 * Math.sqrt(Math.min(1, Math.max(0, b * c3 * ao))); cor[o * 4 + 3] = al;
            if (uv && U) { const u = U.getX(v), w = U.getY(v); if (tm) { uv[o * 2] = tm[0] * u + tm[3] * w + tm[6]; uv[o * 2 + 1] = tm[1] * u + tm[4] * w + tm[7]; } else { uv[o * 2] = u; uv[o * 2 + 1] = w; } if (presa) { uv[o * 2] = Math.min(0.9995, Math.max(0.0005, uv[o * 2])); uv[o * 2 + 1] = Math.min(0.9995, Math.max(0.0005, uv[o * 2 + 1])); } }
            if (lad && il) { lad[o * 2] = il & 255; lad[o * 2 + 1] = il >> 8; }
          }
          for (let i = 0; i < ct; i++) ind[oi + i] = (ix ? ix[s + i] : s + i) - v0 + ov;
          if (cls) classificar(LG, cls, caixas, mb, ix, s, ct, oi);
          if (inverte) for (let i = 0; i + 2 < ct; i += 3) { const t = ind[oi + i]; ind[oi + i] = ind[oi + i + 1]; ind[oi + i + 1] = t; }
          ov += qv; oi += ct;
        }
        if (qv0(ov)) yield;
      }
    }
    let D = { pos, nor, cor, uv, lad, ind, nv, ni, nO: 0, nE: ni, nC: 0 }; if (LG) D = comCaixas(LG, D, cls, caixas, lista);
    yield; D.nM = 0; try { nivelDoMeio(D, LG ? D.nO : D.ni); } catch (e) { D.nM = 0; }
    box.setFromArray(D.pos); cel.prox = { D, lista, caixa: box, esf: box.getBoundingSphere(new T.Sphere()), deitadas: deitadas(D) };   /* passa a valer em trocarMalha */
  }
  /** as faces deitadas da estrutura (piso, laje, forro) de meio metro quadrado para cima: [ax, az, bx, bz, cx, cz, y]… */
  function deitadas(D) {
    const P = D.pos, I = D.ind, H = []; for (let i = D.nO, f = D.nO + D.nE; i + 2 < f && H.length < 28000; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, y = P[a + 1]; if (Math.abs(P[b + 1] - y) > 0.004 || Math.abs(P[c + 1] - y) > 0.004) continue; if (Math.abs((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[c] - P[a]) * (P[b + 2] - P[a + 2])) < 1) continue; H.push(P[a], P[a + 2], P[b], P[b + 2], P[c], P[c + 2], y); }
    return new Float32Array(H);
  }
  /* [378ª] NÍVEL DO MEIO: os `n` primeiros índices da célula (os objetos ou, sem caixas ao longe, tudo) simplificados com 3 cm de tolerância — a mais de
     10 m isso não chega a 2 pixels. Usa os mesmos vértices: solda por posição e cor, simplifica e, na volta, escolhe em cada canto o vértice cuja normal
     mais combina com a face (a quina da caixa continua quina e a esfera continua lisa). Os índices vão para o fim do bloco da célula. */
  const TOL_MEIO = 0.03; let MSI = null; if (window.MeshoptSimplifier) MeshoptSimplifier.ready.then(() => { MSI = window.MeshoptSimplifier; }).catch(() => { /* sem WebAssembly: fica só a malha inteira e as caixas */ });
  /** "As peças não podem desaparecer": com 3 cm de tolerância uma perna de mesa, um cano ou um corrimão cabem inteiros no erro e viravam nada — visto nas
      salas da torre, com o tampo da mesa parado no ar a 8 m. Cada corpo solto é medido (área ÷ duas vezes a diagonal ≈ largura): os finos e compridos
      têm a tolerância deles, de 6 mm. */
  function simplificar(I, P, nw) {
    const pai = rasc('pai', Int32Array, nw), raiz = (v) => { while (pai[v] !== v) { pai[v] = pai[pai[v]]; v = pai[v]; } return v; }; for (let i = 0; i < nw; i++) pai[i] = i;
    for (let t = 0; t < I.length; t += 3) { const a = raiz(I[t]), b = raiz(I[t + 1]); if (a !== b) pai[a] = b; const c = raiz(I[t + 2]), d = raiz(I[t]); if (c !== d) pai[c] = d; }
    const area = rasc('area', Float32Array, nw, 0), cx = rasc('cx', Float32Array, nw * 6); for (let i = 0; i < nw; i++) { cx[i * 6] = cx[i * 6 + 1] = cx[i * 6 + 2] = 1e9; cx[i * 6 + 3] = cx[i * 6 + 4] = cx[i * 6 + 5] = -1e9; }
    for (let i = 0; i < nw; i++) { const q = raiz(i) * 6; for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < cx[q + k]) cx[q + k] = v; if (v > cx[q + 3 + k]) cx[q + 3 + k] = v; } }
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; area[raiz(I[t])] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
    const fina = (v) => { const r = raiz(v), q = r * 6, d = Math.hypot(cx[q + 3] - cx[q], cx[q + 4] - cx[q + 1], cx[q + 5] - cx[q + 2]); return d > 0.2 && area[r] / (2 * d) < 0.12; };
    const G = rasc('G', Uint32Array, I.length), F = rasc('F', Uint32Array, I.length); let g = 0, f = 0; for (let t = 0; t < I.length; t += 3) { if (fina(I[t])) { F[f++] = I[t]; F[f++] = I[t + 1]; F[f++] = I[t + 2]; } else { G[g++] = I[t]; G[g++] = I[t + 1]; G[g++] = I[t + 2]; } }
    const r1 = g ? MSI.simplify(G.subarray(0, g), P, 3, 0, TOL_MEIO, ['ErrorAbsolute', 'Prune'])[0] : G.subarray(0, 0), r2 = f ? MSI.simplify(F.subarray(0, f), P, 3, 0, 0.006, ['ErrorAbsolute', 'Prune'])[0] : F.subarray(0, 0);
    est.meioFinos = (est.meioFinos || 0) + r2.length / 3; const R = new Uint32Array(r1.length + r2.length); R.set(r1); R.set(r2, r1.length); return R;
  }
  function nivelDoMeio(D, n) {
    if (!MSI || n < 3000) return; const P = D.pos, K = D.cor, N = D.nor, I = D.ind, Q = D.lad, im = Math.imul, id = rasc('id', Int32Array, D.nv, -1), sub = rasc('sub', Uint32Array, n); let cap = 1024; while (cap < n * 1.4) cap *= 2;
    const tab = rasc('tab', Int32Array, cap, -1), prox = rasc('prox', Int32Array, D.nv, -1), prim = rasc('prim', Uint32Array, D.nv), posW = rasc('posW', Float32Array, D.nv * 3); let nw = 0;
    for (let t = 0; t < n; t++) {
      const v = I[t]; let w = id[v];
      if (w < 0) {
        const a = Math.round(P[v * 3] * 1000) | 0, b = Math.round(P[v * 3 + 1] * 1000) | 0, c = Math.round(P[v * 3 + 2] * 1000) | 0, k = (K[v * 4] >> 3) << 10 | (K[v * 4 + 1] >> 3) << 5 | (K[v * 4 + 2] >> 3) | (Q ? Q[v * 2] << 16 : 0); let h = im(a, 73856093) ^ im(b, 19349663) ^ im(c, 83492791) ^ im(k, 2654435761); h = (h ^ (h >>> 15)) & (cap - 1);
        while ((w = tab[h]) >= 0) { const u = prim[w]; if ((Math.round(P[u * 3] * 1000) | 0) === a && (Math.round(P[u * 3 + 1] * 1000) | 0) === b && (Math.round(P[u * 3 + 2] * 1000) | 0) === c && ((K[u * 4] >> 3) << 10 | (K[u * 4 + 1] >> 3) << 5 | (K[u * 4 + 2] >> 3) | (Q ? Q[u * 2] << 16 : 0)) === k) break; h = (h + 1) & (cap - 1); }
        if (w < 0) { w = nw++; tab[h] = w; prim[w] = v; posW[w * 3] = P[v * 3]; posW[w * 3 + 1] = P[v * 3 + 1]; posW[w * 3 + 2] = P[v * 3 + 2]; } else { prox[v] = prox[prim[w]]; prox[prim[w]] = v; } id[v] = w;
      } sub[t] = w;
    }
    let o = 0; for (let t = 0; t + 2 < n; t += 3) { const a = sub[t], b = sub[t + 1], c = sub[t + 2]; if (a === b || b === c || a === c) continue; sub[o++] = a; sub[o++] = b; sub[o++] = c; } if (o < 3) return;
    const r = simplificar(sub.subarray(0, o), posW.subarray(0, nw * 3), nw); if (!r || r.length < 3 || r.length > n * 0.75) return;   /* poupa pouco: não vale a memória */
    const S1 = pega(Uint32Array, D.ind.length + r.length); S1.set(D.ind); let q = D.ind.length;
    for (let t = 0; t < r.length; t += 3) {
      const a = r[t] * 3, b = r[t + 1] * 3, c = r[t + 2] * 3, ux = posW[b] - posW[a], uy = posW[b + 1] - posW[a + 1], uz = posW[b + 2] - posW[a + 2], vx = posW[c] - posW[a], vy = posW[c + 1] - posW[a + 1], vz = posW[c + 2] - posW[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let j = 0; j < 3; j++) { let v = prim[r[t + j]], m = v, d = -1e30; for (let k = 0; v >= 0 && k < 24; k++) { const e = N[v * 4] * nx + N[v * 4 + 1] * ny + N[v * 4 + 2] * nz; if (e > d) { d = e; m = v; } v = prox[v]; } S1[q++] = m; }
    }
    devolve(D.ind); D.ind = S1; D.nM = r.length; D.ni = S1.length;
  }
  const topoDe = new WeakMap();
  function topo(n) { let t = topoDe.get(n); if (t) return t; t = n; while (t.parent && t.parent !== S.eng._group) t = t.parent; if (t.parent) topoDe.set(n, t); return t; }
  /** peça miúda solta de um objeto (os 480 furos dos trilhos de um rack, um parafuso): não tem caixa ao longe, mas também não é estrutura. Contava como
      parede e ia inteira em todos os níveis: 46 mil triângulos de furos num CPD de 8 racks, vistos de qualquer distância. */
  function miudo(t, m) { const pk = t.userData && t.userData.pick; if (!pk || pk.type !== 'object') return false; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = m.matrixWorld.elements; return g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2]) < 0.03; }
  /** cls: [início no índice da célula, quantos, é objeto?] — malha solta: pelo topo; malha do assado: pelos trechos (faixas354) */
  function classificar(LG, cls, caixas, mb, ix, s, ct, oi) {
    const m = mb.m, add = (t, a, n) => { const it = LG.ehObjeto(t); if (it && caixas.indexOf(it) < 0) caixas.push(it); if (n > 0) cls.push([a, n, it || miudo(t, m) ? 1 : 0, mb]); };
    const fx = m.geometry.userData && m.geometry.userData.faixas354;
    if (fx && fx.size && ix) { const L = []; fx.forEach((a, n) => { for (let i = 0; i + 1 < a.length; i += 2) L.push([a[i], a[i + 1], n]); }); L.sort((a, b) => a[0] - b[0]); let k = s; L.forEach(([a, n, no]) => { if (a + n <= s || a >= s + ct) return; if (a > k) cls.push([oi + k - s, a - k, 0, mb]); add(topo(no), oi + a - s, n); k = a + n; }); if (k < s + ct) cls.push([oi + k - s, s + ct - k, 0, mb]); return; }
    if (m.isInstancedMesh && m.userData.inst354) { const n0 = m.userData.inst354.keys().next().value; add(n0 ? topo(n0) : m, oi, ct); if (n0) m.userData.inst354.forEach((q, n) => { const it = LG.ehObjeto(topo(n)); if (it && caixas.indexOf(it) < 0) caixas.push(it); }); return; }
    add(topo(m), oi, ct);
  }
  function comCaixas(LG, d, cls, caixas, lista) {
    const nb = caixas.length, nv = d.nv + nb * 24, ni = d.ni + nb * 36, cop = (A, n, k) => { if (!A) return A; const B = pega(A.constructor, n * k); B.set(A); B.fill(0, A.length); devolve(A); return B; };
    const D = { pos: cop(d.pos, nv, 3), nor: cop(d.nor, nv, 4), cor: cop(d.cor, nv, 4), uv: cop(d.uv, nv, 2), lad: cop(d.lad, nv, 2), ind: pega(Uint32Array, ni), nv, ni }; let o = 0; lista.forEach((mb) => { mb.p.segs = []; });
    [1, 0].forEach((q) => { cls.forEach((c) => { if (c[2] !== q) return; D.ind.set(d.ind.subarray(c[0], c[0] + c[1]), o); c[3].p.segs.push([o, c[1]]); o += c[1]; }); if (q) D.nO = o; }); D.nE = o - D.nO; D.nC = nb * 36;
    devolve(d.ind); caixas.forEach((it, i) => { LG.escreverCaixa(it, D.pos, D.nor, D.cor, null, D.ind, d.nv + i * 24, o, true, -1); const mb = lista.find((x) => x.m === it.topo || topo(x.m) === it.topo); if (mb) mb.p.segs.push([o, 36]); o += 36; }); return D;
  }
  let ultQ = 0; const qv0 = (n) => { if (n - ultQ > 20000 || n < ultQ) { ultQ = n; return true; } return false; };

  /* ───────── juntar as células num buffer só ─────────
     [379ª] "Sobre as coisas que você identificar nos testes, já use para aplicar correções no renderizador." CAUSA MEDIDA (torre do mapa de exemplo, 49 s andando): cada célula que
     mudava fazia o buffer INTEIRO ser alocado, copiado e enviado de novo; foram 1,6 GB de vetores jogados fora, e a página inchava até o navegador recolher. Agora cada célula tem um
     lugar no buffer, com folga: a que mudou é escrita no lugar dela e só aquele trecho vai para a placa. O buffer só é refeito quando falta espaço. Depois de escrita, a célula não guarda
     mais a cópia dela (era o tamanho do buffer outra vez, em memória). */
  const comFolga = (n) => Math.ceil(n * 1.12 / 48) * 48, ATR = [['position', 'pos', 3], ['normal', 'nor', 4], ['color', 'cor', 4], ['uv', 'uv', 2], ['aLad', 'lad', 2]];
  function escrever(g, d, l) { const at = g.attributes; ATR.forEach(([a, k, n]) => { if (at[a] && d[k]) at[a].array.set(d[k], l.v0 * n); }); const I = g.index.array, D = d.ind, v0 = l.v0, i0 = l.i0; for (let i = 0, f = d.ni; i < f; i++) I[i0 + i] = D[i] + v0; }
  const esvaziar = (d) => { [d.pos, d.nor, d.cor, d.uv, d.lad, d.ind].forEach(devolve); d.pos = d.nor = d.cor = d.uv = d.lad = d.ind = null; };
  /** acha lugar no buffer que já existe para as células que mudaram; null = não coube */
  function lugares(cs) {
    const B = S.buf, vivas = new Set(cs), muda = cs.filter((c) => c.prox), livres = B.livres.slice(), novo = new Map(), sem = []; let tv = B.topV, ti = B.topI;
    S.cs.forEach((c) => { if (c.lug && !vivas.has(c)) { livres.push(c.lug); c.lug = null; } });
    muda.forEach((c) => { const d = c.prox.D, l = c.lug; if (l && d.nv <= l.nv && d.ni <= l.ni) novo.set(c, l); else { if (l) livres.push(l); sem.push(c); } }); sem.sort((a, b) => b.prox.D.ni - a.prox.D.ni);
    for (const c of sem) {
      const d = c.prox.D; let k = -1; for (let i = 0; i < livres.length; i++) { const l = livres[i]; if (l.nv >= d.nv && l.ni >= d.ni && (k < 0 || l.ni < livres[k].ni)) k = i; } if (k >= 0) { novo.set(c, livres[k]); livres.splice(k, 1); continue; }
      const cv = comFolga(d.nv), ci = comFolga(d.ni); if (tv + cv > B.capV || ti + ci > B.capI) return null; novo.set(c, { v0: tv, nv: cv, i0: ti, ni: ci }); tv += cv; ti += ci;
    }
    B.livres = livres; B.topV = tv; B.topI = ti; return novo;
  }
  /** o espaço existe, mas em pedaços: as células deslizam para o começo do mesmo buffer (nunca para a frente, então uma não escreve por cima da outra) */
  function compactar(g, cs) {
    const B = S.buf, at = g.attributes, I = g.index.array; let tv = 0, ti = 0; cs.forEach((c) => { if (c.prox) c.lug = null; });
    cs.filter((c) => c.lug).sort((a, b) => a.lug.v0 - b.lug.v0).forEach((c) => {
      const l = c.lug, d = c.dados, v0 = l.v0, i0 = l.i0; if (v0 !== tv) ATR.forEach(([a, , n]) => { if (at[a]) at[a].array.copyWithin(tv * n, v0 * n, (v0 + d.nv) * n); });
      if (v0 !== tv || i0 !== ti) for (let i = 0; i < d.ni; i++) { const v = I[i0 + i]; I[ti + i] = v < v0 ? tv : v - v0 + tv; } c.lug = { v0: tv, nv: Math.min(comFolga(d.nv), l.nv), i0: ti, ni: Math.min(comFolga(d.ni), l.ni) }; tv += c.lug.nv; ti += c.lug.ni;
    });
    B.livres = []; B.topV = tv; B.topI = ti; est.compactados = (est.compactados || 0) + 1;
  }
  function* juntar() {
    let nv = 0, ni = 0; const cs = [], de = (c) => (c.prox ? c.prox.D : c.dados); for (const c of S.celulas.values()) { const d = de(c); if (!d || !d.ni) continue; cs.push(c); nv += comFolga(d.nv); ni += comFolga(d.ni); }
    est.triBuffer = cs.reduce((a, c) => a + de(c).ni, 0) / 3; est.celulas = cs.length; const g0 = S.malha && S.malha.geometry;
    if (g0 && S.buf && (nv * 8 > S.buf.capV || S.buf.capV < 600000)) {
      let novo = lugares(cs), tudo = false; if (!novo && nv < S.buf.capV * 0.95 && ni < S.buf.capI * 0.95) { compactar(g0, cs); tudo = true; novo = lugares(cs); }
      if (novo) { novo.forEach((l, c) => { escrever(g0, c.prox.D, l); c.lug = l; }); est.noLugar = (est.noLugar || 0) + 1; trocarMalha(g0, cs, novo, tudo); return; }
    }
    let fv = 0, fi = 0; for (const x of S.celulas.values()) if (x.sujo) for (const mb of x.membros) if (!mb.ni && !mb.p) { const q = mb.m.geometry, p = q && q.attributes.position, k = mb.m.isInstancedMesh ? mb.m.count : 1; if (p) { fv += p.count * k; fi += (q.index ? q.index.count : p.count) * k; } }   /* o que já está na fila para montar também vai precisar de lugar */
    const c = S.c, B0 = S.buf, cresce = (n, f, u) => Math.ceil(Math.max((n + Math.min(f, 3e6)) * 1.3, u ? Math.min(u * 2, n * 3) : 0)), capV = cresce(nv, fv, B0 ? B0.capV : 0) + 6000, capI = cresce(ni, fi * 1.2, B0 ? B0.capI : 0) + 18000,
      pos = new Float32Array(capV * 3), nor = new Int8Array(capV * 4), cor = new Uint8Array(capV * 4), uv = c.modo === 'cores' && !S.atlas ? null : new Float32Array(capV * 2), lad = S.atlas ? new Uint8Array(capV * 2) : null, ind = new Uint32Array(capI);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('color', new T.BufferAttribute(cor, 4, true));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (lad) g.setAttribute('aLad', new T.BufferAttribute(lad, 2, false)); g.setIndex(new T.BufferAttribute(ind, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e7);
    yield; let k = 0, tv = 0, ti = 0; const novo = new Map();
    for (const q of cs) {
      const d = de(q), l = { v0: tv, nv: comFolga(d.nv), i0: ti, ni: comFolga(d.ni) }, a = q.lug; tv += l.nv; ti += l.ni; novo.set(q, l);
      if (q.prox || !a) escrever(g, d, l); else { ATR.forEach(([n, , e]) => { if (g.attributes[n]) g.attributes[n].array.set(g0.attributes[n].array.subarray(a.v0 * e, (a.v0 + d.nv) * e), l.v0 * e); }); const I = g0.index.array; for (let i = 0; i < d.ni; i++) { const v = I[a.i0 + i]; ind[l.i0 + i] = v < a.v0 ? l.v0 : v - a.v0 + l.v0; } }   /* triângulo apagado (0,0,0) continua sem área */
      if (++k % 6 === 0) yield;
    }
    est.mb = Math.round((pos.byteLength + nor.byteLength + cor.byteLength + (uv ? uv.byteLength : 0) + (lad ? lad.byteLength : 0) + ind.byteLength) / 1048576 * 10) / 10; est.refeitos = (est.refeitos || 0) + 1;
    novo.forEach((l, q) => { q.lug = l; }); S.buf = { capV, capI, topV: tv, topI: ti, livres: [] }; trocarMalha(g, cs, null);
  }
  const trechos = (mb) => (mb.segs && mb.segs.length ? mb.segs : [[mb.i0, mb.ni]]);
  function trocarMalha(g, cs, noLugar, tudo) {
    /* as células refeitas entram em vigor junto com o buffer delas */
    for (const c of S.celulas.values()) { const p = c.prox; if (!p) continue; c.prox = null; c.dados = p.D; c.caixa = p.caixa; c.esf = p.esf; c.deitadas = p.deitadas; c.semMeio = false; p.lista.forEach((mb) => { Object.assign(mb, mb.p); mb.d = p.D; mb.p = null; }); }
    cs.forEach((c) => { c.v0 = c.lug.v0; c.i0 = c.lug.i0; if (c.dados.ind) esvaziar(c.dados); });
    /* [379ª] só os trechos das células que mudaram vão para a placa (o que for apagado logo abaixo entra junto: o envio é no próximo quadro) */
    if (noLugar && (tudo || noLugar.size)) { const at = g.attributes, faixa = (x, f) => { if (tudo) { x.clearUpdateRanges(); x.addUpdateRange(0, f === 0 ? S.buf.topI : S.buf.topV * f); } else noLugar.forEach((l, c) => x.addUpdateRange(f === 0 ? l.i0 : l.v0 * f, (f === 0 ? c.dados.ni : c.dados.nv * f))); x.needsUpdate = true; }; ATR.forEach(([a, , n]) => { if (at[a]) faixa(at[a], n); }); faixa(g.index, 0); }
    S.tirados.forEach((mb) => { const c = mb.cel; if (!c || !c.dados || mb.d !== c.dados || !mb.ni || cs.indexOf(c) < 0) return;   /* mb.d: os dados a que os trechos dela se referem */ trechos(mb).forEach(([q, n]) => { g.index.array.fill(0, c.i0 + q, c.i0 + q + n); }); c.sujo = c.semMeio = true; }); S.tirados.length = 0;
    if (!S.malha) {
      const m = new T.Mesh(g, S.mat || (S.mat = material())); m.name = 'superficie375'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; m.raycast = () => { /* o clique é nas peças originais */ };
      Object.assign(m.userData, { superficie375: true, semPick: true, orcamento373Fora: true, semLod372: true, semShader293: true, semOrcamento: true }); m.isBatchedMesh = true; m._multiDrawStarts = new Int32Array(0); m._multiDrawCounts = new Int32Array(0); m._multiDrawCount = 0; m.visible = false; S.malha = m; S.eng.scene.add(m);
    } else if (S.malha.geometry !== g) { const a = S.malha.geometry; S.malha.geometry = g; a.dispose(); }
    S.malha._multiDrawStarts = new Int32Array(Math.max(2, cs.length * 2)); S.malha._multiDrawCounts = new Int32Array(Math.max(2, cs.length * 2)); S.cs = cs;   /* [378ª] a célula no nível do meio usa duas faixas */
    if (S.atlas && S.atlas.sujo) { S.atlas.sujo = false; S.atlas.t.needsUpdate = true; }
    /* daqui em diante os membros montados deixam de ser desenhados sozinhos */
    S.dentro.clear(); const ag = performance.now(); S.tTroca = ag; cs.forEach((c) => c.membros.forEach((mb) => { if (mb.ni) { mb.cel = c; if (!mb.te) mb.te = ag; S.dentro.set(mb.m, mb); } })); S.lista = [...S.dentro.values()]; est.membros = S.lista.length; S.k = 0;
  }
  /** a peça mudou: sai do buffer agora (índices zerados) e volta a ser desenhada sozinha */
  function expulsar(mb, por) {
    if (!S.dentro.delete(mb.m)) return; est.expulsos++; const c = mb.cel, g = S.malha && S.malha.geometry; if (g && c && mb.ni) { const a = g.index, tt = trechos(mb), um = tt.length > 8; let i0 = Infinity, i1 = -1; tt.forEach(([q, n]) => { const s = c.i0 + q; a.array.fill(0, s, s + n); if (um) { i0 = Math.min(i0, s); i1 = Math.max(i1, s + n); } else if (a.addUpdateRange) a.addUpdateRange(s, n); }); if (um && a.addUpdateRange) a.addUpdateRange(i0, i1 - i0);   /* [378ª] peça de muitos pedaços: um envio só, do primeiro ao último (medido: 41 mil envios de poucos bytes em 9 s depois de um salto) */ a.needsUpdate = true; } if (S.obra) S.tirados.push(mb);
    if (c) { c.membros = c.membros.filter((x) => x !== mb); c.sujo = true; c.semMeio = true; /* [378ª] o nível do meio é da célula inteira: não vale até ela ser refeita */ } const h = S.hist.get(mb.m) || { n: 0, t: 0 }, ag = performance.now(); h.n += (por === 'desenho mudou' || por === 'cor mudou') && ag - (mb.te || ag) > 4000 ? 3 : 1;   /* [378ª] visor redesenhado depois de já estar no buffer: vai mudar de novo. Antes voltava ao buffer duas vezes, e cada volta remontava a célula inteira (no CPD, 111 mil triângulos por causa de um monitor) */ h.t = ag; S.hist.set(mb.m, h); if (h.n >= 3) S.vivos.add(mb.m);
  }
  /* [378ª] ponteiro do relógio, visor e tela são redesenhados na mesma textura: no atlas ficaria parado o primeiro desenho */
  const versao = (k) => { if (Array.isArray(k)) { let n = 0; for (let i = 0; i < k.length; i++) n += k[i] && k[i].map ? verDe(k[i].map) : 0; return n; } return k && k.map ? verDe(k.map) : 0; };
  /** o ladrilho de cada material da peça (0 = só a cor) */
  const ladDe = (k) => { if (!k || !k.map || !S.atlas || !(S.c.modo === 'atlas' || desenho(k) > 0)) return 0; const il = ladrilho(k.map); return il < 0 ? 0 : il; };
  const lads = (k) => (Array.isArray(k) ? k.map(ladDe).join() : String(ladDe(k)));
  /* [378ª] a peça repetida (tufos de grama em volta da pessoa) muda de lugar trocando as matrizes das cópias, com a malha parada: no buffer ficavam as antigas */
  const instancias = (m) => (m.isInstancedMesh ? m.instanceMatrix.version * 100003 + m.count : 0);
  const noAr = (m) => { let p = m, n = 0; while (p && n++ < 40) { if (p === S.eng.scene) return true; p = p.parent; } return false; };
  function conferir(qtd) {
    const L = S.lista; if (!L || !L.length) return; for (let i = 0; i < Math.min(qtd, L.length); i++) { const mb = L[S.k = (S.k + 1) % L.length]; if (!S.dentro.has(mb.m)) continue; const m = mb.m; const q = m.geometry !== mb.g ? 'geometria' : m.material !== mb.k && !(window.ShadersCenario && ShadersCenario.ativo()) ? 'material' : Math.abs(soma(m.matrixWorld.elements) - mb.s) > 1e-3 || instancias(m) !== mb.iv ? 'moveu' : S.atlas && versao(m.material) !== mb.tv ? 'desenho mudou' : m.material === mb.k && Math.abs(corAgora(m.material) - mb.cv) > 0.05 ? 'cor mudou' : !noAr(m) ? 'saiu' : (m.userData && (m.userData.assadorUiFolha || m.userData.lod375Fora)) ? 'trocada' : foraPai(m) ? 'escondida' : '';
      /* [379ª] a gravura, a foto ou o cartaz que terminou de chegar: o ladrilho é repintado no lugar e a peça continua na malha. Antes ela saía, a célula inteira era remontada e, passados
         4 s, ela ficava para sempre desenhada à parte. Quem muda pela 3ª vez (relógio, visor) sai, como estava. */
      if (q === 'desenho mudou' && /[1-9]/.test(mb.li || '') && (mb.rep || 0) < 2 && lads(m.material) === mb.li) { mb.rep = (mb.rep || 0) + 1; mb.tv = versao(m.material); est.repintadas = (est.repintadas || 0) + 1; continue; }
      if (q) { est.motivos[q] = (est.motivos[q] || 0) + 1; expulsar(mb, q); } }
  }
  const foraPai = (m) => { let p = m; while (p && p !== S.eng._group) { const u = p.userData; if (u && u.assadorUiFora) return true; if (p.visible === false && !(u && (u.corte372 || u.vivoCorte === true || u.sup375)) && !S.escond.has(p)) return true; p = p.parent; } return false; };

  /** ladrilho repintado com a malha já no ar: o atlas vai para a placa no máximo a cada 1,5 s (em montagem, quem manda é trocarMalha) */
  function mandarAtlas() { const A = S.atlas; if (!A || !A.sujo || S.obra || !S.malha) return; const ag = performance.now(); if (ag - (A.tE || 0) < 1500) return; A.tE = ag; A.sujo = false; A.t.needsUpdate = true; }

  /* ───────── trabalho em segundo plano ───────── */
  function varrer() {
    /* [378ª] com células ainda por montar não há o que esperar: antes cada leva esperava 0,6 s, e a aba da cidade do projeto levava 16 s até assentar */
    const ag = performance.now(); if (S.obra || ag - S.tVar < (S.resta ? 60 : 600)) return; S.tVar = ag; let novos = 0; const vis = new Map();
    for (const [m] of coletar()) { if (S.dentro.has(m)) continue; const h = S.hist.get(m); if (h && ag - h.t < 2500) continue; const s = soma(m.matrixWorld.elements); if (S.pre.get(m) !== s) { vis.set(m, s); novos += 0.001; continue; } const k = chaveCel(m); let c = S.celulas.get(k); if (!c) { c = { k, membros: [], dados: null, sujo: true }; S.celulas.set(k, c); } if (!c.membros.some((x) => x.m === m)) { c.membros.push({ m }); c.sujo = true; novos++; } vis.set(m, s); }
    S.pre = vis; const suj = [...S.celulas.values()].filter((c) => c.sujo); S.resta = 0; if (!suj.length) { if (mbDep && ag - S.tTroca > 25000) { DEP.clear(); RAS.clear(); mbDep = 0; } return; }   /* cenário assentado: o depósito e os rascunhos não ficam ocupando memória */
    /* [378ª] uma ou outra peça que mudou (a tela do computador, a roda que parou) fica desenhada à parte por alguns segundos: refazer na hora reenviava o
       buffer inteiro à placa por causa dela (no CPD do projeto, 50 MB a cada segundo) */
    if (S.malha && S.tTroca && ag - S.tTroca < 8000) { let n = 0; for (const c of suj) { for (const x of c.membros) if (!S.dentro.has(x.m) && ++n > 12) break; if (n > 12) break; } if (n <= 12) return; }
    /* [378ª] a célula de onde a pessoa está vem primeiro: antes era a ordem de chegada, e depois de um salto entre andares o que ficava longe era montado antes do que ela via */
    if (suj.length > 1) { const p = S.eng.camera3.position, t = S.c.celula, dd = (c) => { const q = c.k.split(','); return Math.hypot((+q[0] + 0.5) * t - p.x, (+q[1] + 0.5) * S.hCel - p.y, (+q[2] + 0.5) * t - p.z); }; suj.forEach((c) => { c.dCam = dd(c); }); suj.sort((a, b) => a.dCam - b.dCam); if (S.malha) { let q = 0, n = 0; while (n < suj.length && (n < 3 || n < 80 && q < 1200)) q += suj[n++].membros.length; S.resta = suj.length - n; suj.length = n; } }
    S.obra = obra(suj); est.montando = true;
  }
  function* obra(suj) { const t0 = performance.now(); for (const c of suj) { if (!c.membros.length) { S.celulas.delete(c.k); continue; } yield* montar(c); yield; } yield* juntar(); est.msMontar = Math.round(performance.now() - t0); }
  function trabalhar(ms) { if (!S.obra) return; const fim = performance.now() + ms; try { while (performance.now() < fim) { if (S.obra.next().done) { S.obra = null; est.montando = false; S.tVar = performance.now(); break; } } } catch (e) { S.obra = null; est.montando = false; S.erro = String(e && e.message || e); console.warn('[375ª] superfície', e); S.parar = performance.now() + 15000; } }

  /* ───────── cada quadro ───────── */
  let FR = null, PM = null; const PERTO = 10;
  /** altura da laje (ou do forro) logo acima e do piso logo abaixo do ponto p; refeita a cada 20 cm de passo */
  function lajes(p) {
    const K = S.laj; if (K && K.cs === S.cs && Math.abs(K.x - p.x) < 0.2 && Math.abs(K.y - p.y) < 0.2 && Math.abs(K.z - p.z) < 0.2) return K;
    const x = p.x, z = p.z; let t = Infinity, f = -Infinity;
    for (const c of S.cs) {
      const H = c.deitadas, b = c.caixa; if (!H || !H.length || x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z) continue;
      for (let i = 0; i < H.length; i += 7) {
        const y = H[i + 6]; if (y > p.y ? y >= t : y <= f) continue; const u = (H[i + 2] - H[i]) * (z - H[i + 1]) - (H[i + 3] - H[i + 1]) * (x - H[i]), v = (H[i + 4] - H[i + 2]) * (z - H[i + 3]) - (H[i + 5] - H[i + 3]) * (x - H[i + 2]), w = (H[i] - H[i + 4]) * (z - H[i + 5]) - (H[i + 1] - H[i + 5]) * (x - H[i + 4]);
        if (!((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0))) continue; if (y > p.y) t = y; else f = y;
      }
    }
    return (S.laj = { cs: S.cs, x, y: p.y, z, t, f });
  }
  function escolher(E) {
    const cam = E.camera3; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); const p = cam.position, rd = Math.max(5, (E._renderDistance ? E._renderDistance() : 150)), L = [], K = lajes(p);
    /* x = [ordem, célula, distância, para lá da laje?]. A distância é até a caixa da célula: até a esfera em volta dela, uma célula baixa e larga parecia
       bem mais perto do que estava. */
    for (const c of S.cs) { const b = c.caixa; if (!FR.intersectsBox(b)) continue; const d = b.distanceToPoint(p); if (d > rd) continue; const tras = b.min.y > K.t + 0.05 || b.max.y < K.f - 0.05; L.push([tras ? d + 1000 : d, c, d, tras]); }
    /* [378ª] "As peças não podem desaparecer": antes, a primeira célula que passava do limite encerrava o quadro (medido no pátio do projeto: 3 células
       desenhadas, 221 mil triângulos, e tudo atrás delas sumia). Agora cada célula à vista entra pelo nível mais leve que ela tem e o resto do limite sobe
       de nível as mais perto da câmera: primeiro para a malha simplificada, depois para a inteira. Faltando lugar: 1) as de perto ficam na malha
       simplificada; 2) saem as escondidas pela laje; 3) saem as mais longe. A menos de 10 m nenhuma sai, mesmo que o limite passe um pouco. */
    const LGa = !!(window.Longe375 && Longe375.ativo()), LG = LGa ? Longe375.cfg().dist : Infinity, RB = window.RenderBudget373 ? RenderBudget373.st : null, l0 = RB ? RB.lim.tri : Infinity, lim = l0 === Infinity ? l0 : l0 - Math.min(l0 * 0.35, RB.triSoltas || 0);   /* o que não está no buffer (o que se mexe, vidros) também precisa de lugar no limite */
    L.sort((a, b) => a[0] - b[0]); const M = S.malha; let n = 0, tri = 0; const nv = est.niveis = [0, 0, 0];
    for (const x of L) { const c = x[1], q = c.dados, meio = q.nM > 0 && !c.semMeio; x.t2 = (q.nO + q.nE) / 3; x.t1 = meio ? ((LGa ? q.nE : 0) + q.nM) / 3 : -1; x.t0 = LGa ? (q.nE + q.nC) / 3 : (meio ? x.t1 : x.t2); x.nv = x[0] <= 3 ? 2 : 0;   /* a menos de 3 m nunca vira caixa: no máximo a malha simplificada (visto ao saltar de andar: a mesa a 1,6 m ficava numa célula que não continha a câmera e, com o limite cheio, aparecia como caixa) */ x.t = x.nv ? x.t2 : x.t0; tri += x.t; }
    if (lim !== Infinity && tri > lim) {
      for (let i = L.length - 1; i >= 0 && tri > lim; i--) { const x = L[i]; if (x.nv === 2 && x.t1 >= 0 && x.t1 < x.t) { tri -= x.t - x.t1; x.t = x.t1; x.nv = 1; } }
      for (let i = L.length - 1; i > 0 && tri > lim && L[i][0] > PERTO; i--) { const x = L[i]; tri -= x.t; x.t = 0; x.nv = -1; }
    }
    for (let alvo = 1; alvo <= 2; alvo++) for (const x of L) { if (x.nv < 0 || x.nv >= alvo || x[2] > LG || (alvo === 2 && x[3] && x.t1 >= 0)) continue; const t = alvo === 1 ? x.t1 : x.t2; if (t < 0) continue; const folga = x[1].nv >= alvo ? lim * 0.05 : 0; if (tri - x.t + t > lim + folga) { if (alvo === 2) break; continue; } tri += t - x.t; x.t = t; x.nv = alvo; }   /* quem já estava no nível tem 5 % de folga: senão a célula do limite ficaria trocando a cada passo */
    const faixa = (c, a, k) => { if (!k) return; M._multiDrawStarts[n] = (c.i0 + a) * 4; M._multiDrawCounts[n] = k; n++; };
    for (const x of L) { const c = x[1], q = c.dados; c.nv = x.nv; if (x.nv < 0) continue; nv[x.nv]++; if (x.nv === 2) faixa(c, 0, q.nO + q.nE); else if (x.nv === 1 || !LGa && x.t0 === x.t1) { if (LGa) faixa(c, q.nO, q.nE); faixa(c, q.nO + q.nE + q.nC, q.nM); } else if (LGa) faixa(c, q.nO, q.nE + q.nC); else faixa(c, 0, q.nO + q.nE); }
    M._multiDrawCount = n; est.triQuadro = tri; est.faixas = n; return n;
  }
  function antes(E) {
    const c = S.c, uma = c.chamada === 'uma', h = S.escond; h.clear(); if (!S.malha || !S.cs || !S.cs.length || !S.dentro.size) return null;
    const n = escolher(E), V = []; S.malha.visible = n > 0;
    if (uma) { E.scene.children.forEach((o) => { if (o !== S.malha && !o.isLight && !o.isCamera && o.visible) { o.visible = false; V.push(o); } }); const R = E.renderer; S.auto = R.shadowMap.autoUpdate; S.need = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; if (!E.scene.background) { S.bg = null; const cv = E.scene.fog && E.scene.fog.color; E.scene.background = cv || S.ceu; } }
    else S.dentro.forEach((mb, m) => { if (m.visible) { m.visible = false; V.push(m); } });
    V.forEach((o) => h.add(o)); est.chamadasPoupadas = V.length; return V;
  }
  function depois(E, V) { if (!V) return; for (let i = 0; i < V.length; i++) V[i].visible = true; S.malha.visible = false; S.escond.clear(); if (S.c.chamada === 'uma') { const R = E.renderer; R.shadowMap.autoUpdate = S.auto; R.shadowMap.needsUpdate = S.need; if (S.bg === null) { E.scene.background = null; S.bg = undefined; } } }

  function soltar() { if (!S) return; try { if (S.malha) { if (S.malha.parent) S.malha.parent.remove(S.malha); S.malha.geometry.dispose(); } if (S.mat) S.mat.dispose(); if (S.atlas) S.atlas.t.dispose(); if (S.neutra) S.neutra.dispose(); } catch (e) { /* ignora */ } S = null; Object.assign(est, { membros: 0, celulas: 0, triBuffer: 0, triQuadro: 0, faixas: 0, texturas: 0, chamadasPoupadas: 0, mb: 0, montando: false }); }
  function preparar(E) {
    T = E.THREE || window.THREE; if (!T) return false; const c = cfg(); if (c.modo === 'padrao') { if (S) soltar(); return false; }
    const mt = window.ShadersCenario && ShadersCenario.modo ? ShadersCenario.modo() : '', lg = !!(window.Longe375 && Longe375.ativo()), texto = c.modo !== 'atlas' && !!C0().semTexturasTexto378, sig = JSON.stringify([c.modo, c.chamada, c.ao, c.celula, mt, lg, texto]);
    if (S && (S.eng !== E || S.grupo !== E._group || S.sig !== sig)) soltar(); if (E.mode === 'wireframe' || (window.Compilador354 && Compilador354.ativo && Compilador354.ativo())) { if (S) soltar(); return false; }
    if (!S) { FR = new T.Frustum(); PM = new T.Matrix4(); S = { eng: E, grupo: E._group, c, sig, texto, celulas: new Map(), dentro: new Map(), lista: [], hist: new WeakMap(), vivos: new WeakSet(), pre: new Map(), escond: new Set(), tVar: 0, tTroca: 0, resta: 0, k: 0, v: new T.Vector3(), cs: [], buf: null, ceu: new T.Color(0x9ec7ee), parar: 0, hCel: alturaCelula(E), laj: null, tirados: [] }; if (c.modo === 'atlas' || texto && c.modo === 'cores') S.atlas = novoAtlas(); try { est.multiDraw = !!E.renderer.extensions.get('WEBGL_multi_draw'); } catch (e) { est.multiDraw = null; } }
    return true;
  }
  function instalar() {
    const V = window.View3D, E = V && V._engine, R = E && E.renderer; if (!R || !R.__rb373 || R.__sup375) return; R.__sup375 = true; const r0 = R.render;
    R.render = function (scene, camera) {
      const Ev = window.View3D && View3D._engine; if (!Ev || scene !== Ev.scene || camera !== Ev.camera3 || scene.overrideMaterial) return r0.apply(this, arguments);
      let V1 = null; try { if (preparar(Ev) && performance.now() > S.parar) { conferir(500); mandarAtlas(); varrer(); trabalhar(Math.max(S.malha ? 5 : 12, Math.min(1500, (window.RenderBudget373 && RenderBudget373.st.frameMs) || 16) * 0.3)); V1 = antes(Ev); } } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[375ª] superfície', e); } V1 = null; }
      try { return r0.apply(this, arguments); } finally { if (S && V1) depois(Ev, V1); }
    };
  }
  setInterval(() => { try { instalar(); const V = window.View3D; if (S && (!V || !V._engine || V._engine !== S.eng)) soltar(); } catch (e) { /* ignora */ } }, 400);
  window.Superficie375 = { corMedia: (t, T0) => { T = T || T0; return corMedia(t); }, cfg, est, PADRAO, soltar, estado: () => S, comBrilho, luzPropria, alfaLuz };
})();
