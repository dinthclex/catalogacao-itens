/* =====================================================================================================================
 * js/objetos/od-monumentos-render.js — [316ª rodada, 01/11/2026] GRANDES MONUMENTOS (Coliseu, Torre de Pisa) E RECURSOS DO RENDERIZADOR
 * (window.Monumentos316).
 *
 * Pedidos (verbatim): "O estádio que você fez tem a rede de contorno do estádio embaçada, quando se olha de perto e está fora de um tamanho
 * real (está muito grande e parece muito esticada horizontalmente). Faça a pesquisa sobre rede de cordas e como implementar de forma otimizada
 * usando a textura. Prompts para outros estádios além deste que você já fez, neles, tem outros estádios, coliseu e torre de pisa, além de
 * recursos para o renderizador [...]. Deve-se poder ativar/desativar estes recursos nas 'configurações 3D'. Verifique o que é melhor e deixe
 * ativado os melhores estados, por padrão."
 * Os prompts pedem (adaptado ao three.js do app, sem Nanite — que só existe na Unreal): LOD com 3+ níveis e transição sem "pop-in"
 * (dithering), material PBR + Parallax Occlusion Mapping (ray marching no espaço tangente, uHeightScale/uMinSamples/uMaxSamples), mipmaps com
 * filtro trilinear + anisotrópico, "streaming" de texturas e dispose (sem vazamento de VRAM) e transição de câmera com TWEEN (aérea → close-up).
 *
 * O QUE ESTE ARQUIVO FAZ
 *  1. REDES (matRede): textura de UMA malha (12 × 12 cm de fio de 4 mm, losango de alambrado de 5 cm…) repetida em METROS na peça (nítida de
 *     perto, no tamanho real); mipmaps gerados aqui com a COBERTURA preservada (cada nível reduzido mantém a mesma fração de fio acima do
 *     alphaTest — o fio não some nem "embaça" com a distância) e filtro anisotrópico máximo. Usado nas redes dos gols, na rede de proteção e no
 *     alambrado dos campos (js/objetos/od-logistica-futebol.js).
 *  2. PEDRA COM RELEVO (matPedra): travertino/mármore desenhados por código (cor + altura + normal); no nível de detalhe 0 o shader ganha o
 *     POM (onBeforeCompile no MeshStandardMaterial: base tangente pelas derivadas de tela, passos entre uMin e uMax conforme o ângulo,
 *     interpolação final entre as duas camadas).
 *  3. LOD (3 níveis) com troca por distância e TRANSIÇÃO POR DITHERING (padrão de Bayer 4 × 4: um nível some nos mesmos pixels em que o
 *     outro aparece — sem "pop-in" e sem transparência ordenada).
 *  4. TEXTURAS POR DISTÂNCIA ("streaming"): 256 px de longe, 1024 px perto (gerada em segundo plano); de longe a de 1024 é descartada
 *     (dispose) — e tudo do monumento é liberado quando ele sai da cena.
 *  5. VOO DE CÂMERA (TWEEN): da vista aérea até o close-up (na Torre de Pisa, no ângulo de 3,97°; no Coliseu, a arena; no estádio, o gramado).
 *  Cada recurso tem o seu liga/desliga em Configurações 3D › 🏛️ Monumentos e redes (todos ligados por padrão — ver a pesquisa).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cfg = () => { try { return (window.MapConfig && MapConfig._cache) || {}; } catch (e) { return {}; } };
  const PADRAO = { monLod316: true, monLodDither316: true, monPom316: true, monPomQualidade316: 'media', monTexStreaming316: true, monMipCobertura316: true, camTween316: true,
    /* [317ª] catálogo inteiro + itens do prompt de estádios */
    detRelevo317: true, detMipAlfa317: true, monVariacao317: true, monSolo317: true, monOrm317: true, monEscalaTex317: 1, monImpostor317: true };
  const opt = (k) => { const v = cfg()[k]; return v == null ? PADRAO[k] : v; };

  /* ═════════════════════ [317ª] DETALHE NO CATÁLOGO INTEIRO ═════════════════════
     "Sobre os novos recursos implementados de renderização com detalhamento, reestruture o app e os objetos e texturas se necessário para que
     adquiram esse nível de detalhes. Aplique em todos os objetos do catálogo (cercado etc), mesmo que demore mais de uma rodada."
     Fase 1 (esta rodada), no ponto onde TODO material texturizado do catálogo nasce (kit do ObjDet e texturas em metros):
     · relevo: normal map gerado da própria textura (luminância → gradiente de Sobel), para madeira, tecido e as superfícies em metros
       (concreto, tijolo, telha, piso, reboco, chapa…) — rótulos, telas e estampas ficam de fora;
     · texturas com recorte (telas, redes, grades, folhagens com alphaTest): mipmaps que PRESERVAM A COBERTURA — de longe a tela não some
       nem vira borrão (o mesmo recurso das redes do estádio);
     · filtro anisotrópico no máximo da placa em todas elas.
     Desligáveis em Configurações 3D › 🏛️ Monumentos e redes. */
  let _aniso = 0;
  const anisoDe = (engine) => { if (!_aniso) { try { _aniso = Math.min(16, engine.renderer.capabilities.getMaxAnisotropy()) || 8; } catch (e) { _aniso = 8; } } return _aniso; };
  const _normais = new WeakMap(), _mipsAlfa = new WeakMap();
  const pot2 = (n) => n > 0 && (n & (n - 1)) === 0;
  function normalDaImagem(T, img) {
    if (_normais.has(img)) return _normais.get(img);
    const W0 = img.width || 0, H0 = img.height || 0; if (W0 < 8 || H0 < 8) return null;
    const k = Math.min(1, 512 / Math.max(W0, H0)), W = Math.max(8, Math.round(W0 * k)), H = Math.max(8, Math.round(H0 * k));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const src = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255;
    const at = (x, y) => L[((y + H) % H) * W + ((x + W) % W)], out = g.createImageData(W, H), d = out.data, forca = 2.2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -gx * forca, ny = gy * forca, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * W + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.userData = { odCompartilhado: true };
    _normais.set(img, t); return t;
  }
  /** [318ª] mapa de altura (luminância normalizada e levemente desfocada) para o POM do catálogo */
  const _alturas = new WeakMap();
  function alturaDaImagem(T, img) {
    if (_alturas.has(img)) return _alturas.get(img);
    const W0 = img.width || 0, H0 = img.height || 0; if (W0 < 8 || H0 < 8) return null;
    const k = Math.min(1, 256 / Math.max(W0, H0)), W = Math.max(8, Math.round(W0 * k)), H = Math.max(8, Math.round(H0 * k));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.filter = 'blur(0.6px)'; g.drawImage(img, 0, 0, W, H); g.filter = 'none';
    const id = g.getImageData(0, 0, W, H), d = id.data; let mn = 255, mx = 0;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; d[i] = l; if (l < mn) mn = l; if (l > mx) mx = l; }
    const esc = mx - mn > 4 ? 255 / (mx - mn) : 1; for (let i = 0; i < d.length; i += 4) { const v = (d[i] - mn) * esc; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.userData = { odCompartilhado: true };
    _alturas.set(img, t); return t;
  }
  /** cadeia de mipmaps que preserva a fração de pixels acima do alphaTest (texturas recortadas: telas, grades, folhas) */
  function mipsAlfa(T, img, corte) {
    if (_mipsAlfa.has(img)) return _mipsAlfa.get(img);
    const W0 = img.width, H0 = img.height; if (!pot2(W0) || !pot2(H0) || W0 < 4 || H0 < 4) return null;
    const lim = Math.round((corte || 0.5) * 255), c0 = document.createElement('canvas'); c0.width = W0; c0.height = H0; c0.getContext('2d').drawImage(img, 0, 0);
    /* [379ª] desenho miúdo e uniforme (tela, grade): ao longe a opacidade fica igual em toda a imagem, e aqui ela virava chapa cheia; quem cuida dela é a trama
       do corte (recorteLonge, js/celula-unica-378.js) */
    if (window.CelulaUnica378 && CelulaUnica378.uniforme && CelulaUnica378.uniforme(c0.getContext('2d').getImageData(0, 0, W0, H0).data, W0, H0, 4)) { _mipsAlfa.set(img, null); return null; }
    const frac = (dd) => { let n = 0; for (let i = 3; i < dd.length; i += 4) if (dd[i] > lim) n++; return n / (dd.length / 4); };
    const alvo = frac(c0.getContext('2d').getImageData(0, 0, W0, H0).data), mips = [c0]; let ant = c0, w = W0, h = H0;
    while (w > 1 || h > 1) {
      const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), cv = document.createElement('canvas'); cv.width = w2; cv.height = h2; const g = cv.getContext('2d'); g.drawImage(ant, 0, 0, w2, h2);
      const id = g.getImageData(0, 0, w2, h2), dd = id.data, pa = ant.getContext('2d').getImageData(0, 0, w, h).data;
      let lo = 0.5, hi = 16; for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2; let n = 0; for (let i = 3; i < dd.length; i += 4) if (dd[i] * m > lim) n++; if (n / (dd.length / 4) < alvo) lo = m; else hi = m; }
      const f = (lo + hi) / 2;
      for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const i = (y * w2 + x) * 4 + 3, x1 = Math.min(w - 1, x * 2), y1 = Math.min(h - 1, y * 2), x2 = Math.min(w - 1, x1 + 1), y2 = Math.min(h - 1, y1 + 1); const mx = Math.max(pa[(y1 * w + x1) * 4 + 3], pa[(y1 * w + x2) * 4 + 3], pa[(y2 * w + x1) * 4 + 3], pa[(y2 * w + x2) * 4 + 3]); dd[i] = Math.min(255, Math.max(dd[i] * f, mx * 0.75)); }
      g.putImageData(id, 0, 0); mips.push(cv); ant = cv; w = w2; h = h2;
    }
    { const u = mips[mips.length - 1], g = u.getContext('2d'), id = g.getImageData(0, 0, 1, 1); id.data[3] = 255; g.putImageData(id, 0, 0); }   /* [379ª] o último nível, de um ponto só, cheio: é como o corte de longe sabe que estes níveis já vêm acertados */
    _mipsAlfa.set(img, mips); return mips;
  }
  const RELEVO_OK = /^(ma|tc)|^metro:|(madeira|tabua|t[áa]bua|concreto|tijol|pedra|telha|piso|reboco|grama|terra|asfalto|chapa|m[áa]rmore|granito|cer[âa]mica|azulejo|parede|muro|cal[çc]ada|couro|corti[çc]a|bloco|laje|cimento|areia|brita|palha|vime|ripa|deck|assoalho)/i;
  const RELEVO_NAO = /(r[óo]tulo|rotulo|label|placa|logo|texto|tela_|monitor|cartaz|poster|p[ôo]ster|bandeira|capa|jornal|livro|foto|quadro|mapa|letreiro|display|painel|etiqueta|pub|flanco|asf\d|faixa|sinaliza)/i;   /* [367ª] asfalto com faixas pintadas: a tinta não vira relevo (as faixas pareciam "pílulas" em alto-relevo na ponte HZMB) */
  const Detalhe317 = {
    material(m, engine, chave) {
      const T = engine && engine.THREE, map = m && m.map, img = map && map.image; if (!T || !img || !img.width) return;
      try { if (map.anisotropy < anisoDe(engine)) map.anisotropy = anisoDe(engine); } catch (e) { /* ignora */ }
      const alfa = (m.alphaTest || 0) > 0;
      if (alfa) {
        if (opt('detMipAlfa317') === false || map.mipmaps && map.mipmaps.length) return;
        const mips = mipsAlfa(T, img, m.alphaTest >= 0.2 ? m.alphaTest : 0.5); if (!mips) return;
        map.mipmaps = mips; map.generateMipmaps = false; map.minFilter = T.LinearMipmapLinearFilter; map.needsUpdate = true; m.userData.mips317 = true; return;
      }
      if (opt('detRelevo317') === false || m.normalMap || m.transparent || (m.userData && m.userData.semRelevo328)) return;   /* [328ª] semRelevo328: superfície lisa (manta vinílica) */
      const ch = String(chave || ''); if (!RELEVO_OK.test(ch) || RELEVO_NAO.test(ch)) return;
      const kE = m.userData && Number.isFinite(+m.userData.relevoEscala328) ? Math.max(0, +m.userData.relevoEscala328) : 1;   /* [328ª] profundidade própria do material */
      /* [328ª] material com mapa de relevo próprio (bumpMap — filetes do cesteiro, carpete): o POM usa ESSE relevo e a normal tirada da cor
         não entra (ela substituía o bumpMap) */
      if (m.bumpMap) { if (cfg().pomCatalogo318 !== false && !m.userData.pom316) { injetarPOM(m, m.bumpMap, 0.006 * kE, T); m.userData.pom318 = true; } return; }
      const base = normalDaImagem(T, img); if (!base) return;
      const n = base.clone(); n.repeat.copy(map.repeat); n.offset.copy(map.offset); n.wrapS = map.wrapS; n.wrapT = map.wrapT; n.anisotropy = map.anisotropy; n.needsUpdate = true; n.userData = { odCompartilhado: true };
      m.normalMap = n; m.normalScale = new T.Vector2(0.55 * kE, 0.55 * kE); m.needsUpdate = true; m.userData.relevo317 = true;
      /* [318ª] "Sobre o POM, continue no restante do catálogo": a mesma superfície ganha Parallax Occlusion Mapping — a altura sai da
         luminância da própria textura (juntas e veios escuros afundam), passos pelo ângulo de visão (Configurações 3D › qualidade do relevo) */
      if (cfg().pomCatalogo318 !== false && !m.userData.pom316) { const alt = alturaDaImagem(T, img); if (alt) { injetarPOM(m, alt, (/^ma|^tc/.test(ch) ? 0.008 : 0.012) * kE, T); m.userData.pom318 = true; } }
    },
    normalDaImagem, mipsAlfa,
  };
  window.Detalhe317 = Detalhe317;
  const QUAL = { leve: [4, 12], media: [8, 24], alta: [12, 40] };
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };

  // ═════════════════════════════════════ 1. REDES (textura de uma malha, mipmaps com cobertura) ═════════════════════════════════════
  const _texRede = new Map();
  /** textura de UMA célula (px × px, potência de 2), com mipmaps que preservam a cobertura do alphaTest 0,5 */
  function texRede(T, chave, px, desenhar) {
    const cob = opt('monMipCobertura316') !== false, k = chave + '|' + px + '|' + cob;
    if (_texRede.has(k)) return _texRede.get(k);
    const c0 = document.createElement('canvas'); c0.width = c0.height = px; const g0 = c0.getContext('2d'); desenhar(g0, px);
    let tex;
    if (cob) {
      const frac = (d) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; return n / (d.length / 4); };
      const alvo = frac(g0.getImageData(0, 0, px, px).data), mips = [c0];
      let ant = c0;
      for (let s = px / 2; s >= 1; s /= 2) {
        const cv = document.createElement('canvas'); cv.width = cv.height = s; const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(ant, 0, 0, s, s);
        const id = g.getImageData(0, 0, s, s), d = id.data, pa = ant.getContext('2d').getImageData(0, 0, s * 2, s * 2).data;
        /* procura o fator de alfa que devolve a mesma fração de pixels acima de 0,5 (busca binária) */
        let lo = 0.5, hi = 16;
        for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * m > 127) n++; if (n / (d.length / 4) < alvo) lo = m; else hi = m; }
        /* + o maior alfa do bloco 2 × 2 do nível de cima (× 0,75): o fio continua CONTÍNUO em todos os níveis — sem isso a cobertura se
           concentrava nos nós e, de longe/de lado, a rede virava uma fileira de pontos */
        const f = (lo + hi) / 2;
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const i = (y * s + x) * 4 + 3, j = (y * 2 * s * 2 + x * 2) * 4 + 3, mx = Math.max(pa[j], pa[j + 4], pa[j + s * 2 * 4], pa[j + s * 2 * 4 + 4]);
          d[i] = Math.min(255, Math.max(d[i] * f, mx * 0.75));
          if (d[i] > 127 && mx > 127) { const jj = [j, j + 4, j + s * 8, j + s * 8 + 4].reduce((a, b) => (pa[b] > pa[a] ? b : a)); d[i - 3] = pa[jj - 3]; d[i - 2] = pa[jj - 2]; d[i - 1] = pa[jj - 1]; }   /* cor do fio (não a média com o fundo transparente) */
        }
        g.putImageData(id, 0, 0); mips.push(cv); ant = cv;
      }
      tex = new T.Texture(c0); tex.mipmaps = mips; tex.generateMipmaps = false;
    } else { tex = new T.CanvasTexture(c0); }
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true; tex.userData = { odCompartilhado: true };
    _texRede.set(k, tex); return tex;
  }
  /** desenhos de uma célula: rede de fio (quadrada), alambrado (losango), rede de gol (fio grosso + nós) */
  const DESENHOS_REDE = {
    quadrada: (cor, fioFrac) => (g, px) => { g.clearRect(0, 0, px, px); g.strokeStyle = cor; g.lineWidth = Math.max(1.2, px * fioFrac); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, px / 2); g.lineTo(px, px / 2); g.moveTo(px / 2, 0); g.lineTo(px / 2, px); g.stroke(); g.fillStyle = cor; g.beginPath(); g.arc(px / 2, px / 2, px * fioFrac * 1.2, 0, TAU); g.fill(); },
    losango: (cor, fioFrac) => (g, px) => { g.clearRect(0, 0, px, px); g.strokeStyle = cor; g.lineWidth = Math.max(1.2, px * fioFrac); g.beginPath(); g.moveTo(0, px / 2); g.lineTo(px / 2, 0); g.lineTo(px, px / 2); g.lineTo(px / 2, px); g.closePath(); g.stroke(); },
  };
  /** material de rede: célula de `tile` m (fio de `fio` m), cor; double side, alphaTest 0,5, anisotropia máxima, textura em METROS */
  function matRede(c, tipo, tile, fio, cor) {
    const { T, engine } = c, C = engine && engine._odMats; const k = 'rede316|' + tipo + '|' + tile + '|' + fio + '|' + cor + '|' + (opt('monMipCobertura316') !== false);
    if (C && C.has(k)) return C.get(k);
    const base = texRede(T, tipo + '_' + fio / tile + '_' + cor, 128, (DESENHOS_REDE[tipo] || DESENHOS_REDE.quadrada)(cor, fio / tile));
    const t = base.clone(); t.mipmaps = base.mipmaps; t.needsUpdate = true; t.repeat.set(1 / tile, 1 / tile); try { t.anisotropy = OD.anisoMax ? OD.anisoMax(engine) : 8; } catch (e) { t.anisotropy = 8; } t.userData = { odCompartilhado: true };
    const m = new T.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.8, metalness: tipo === 'losango' ? 0.4 : 0 });
    m.userData.uvMetros = true; m.userData.odCompartilhado = true; m.userData.compartilhado = true;
    if (C) C.set(k, m); return m;
  }

  // ═════════════════════════════════════ 2. PEDRA COM RELEVO (cor + altura + normal) e POM ═════════════════════════════════════
  const PEDRAS = {
    travertino: { cor: [214, 198, 168], var: 26, junta: [150, 136, 112], bx: 4, by: 8, tile: 2.4, poros: true },
    marmore: { cor: [236, 233, 225], var: 12, junta: [190, 186, 176], bx: 3, by: 6, tile: 1.8, veios: true },
    marmoreCinza: { cor: [168, 170, 172], var: 14, junta: [120, 122, 124], bx: 3, by: 6, tile: 1.8, veios: true },
    concreto: { cor: [182, 178, 170], var: 12, junta: [150, 146, 138], bx: 2, by: 4, tile: 2.4, poros: true },   /* [317ª] concreto aparente (painéis de fôrma de 1,2 × 0,6 m) dos estádios */
  };
  const _texPedra = new Map();
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
  /** gera { cor, altura, normal } de uma pedra em `px` px (potência de 2) — cache por tipo e tamanho */
  function texPedra(T, tipo, px) {
    const k = tipo + '|' + px; if (_texPedra.has(k)) return _texPedra.get(k);
    const P = PEDRAS[tipo] || PEDRAS.travertino, cvC = document.createElement('canvas'), cvH = document.createElement('canvas'); cvC.width = cvC.height = cvH.width = cvH.height = px;
    const gC = cvC.getContext('2d'), gH = cvH.getContext('2d'), j = Math.max(1, px / 160);   /* junta ≈ 1,5 cm */
    gC.fillStyle = 'rgb(' + P.junta.join(',') + ')'; gC.fillRect(0, 0, px, px); gH.fillStyle = '#1a1a1a'; gH.fillRect(0, 0, px, px);
    const bw = px / P.bx, bh = px / P.by;
    for (let r = 0; r < P.by; r++) for (let q = -1; q < P.bx + 1; q++) {
      const off = (r % 2) * bw / 2, x = q * bw + off, y = r * bh, s = rnd(q * 31 + r, 3), v = (s - 0.5) * P.var;
      gC.fillStyle = 'rgb(' + P.cor.map((cc) => Math.round(cl(cc + v, 0, 255))).join(',') + ')'; gC.fillRect(x + j, y + j, bw - 2 * j, bh - 2 * j);
      const hb = 200 + Math.round(s * 40); gH.fillStyle = 'rgb(' + hb + ',' + hb + ',' + hb + ')'; gH.fillRect(x + j, y + j, bw - 2 * j, bh - 2 * j);
      /* bisel suave na borda do bloco */
      const gr = gH.createLinearGradient(x, y, x, y + bh * 0.18); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); gH.fillStyle = gr; gH.fillRect(x + j, y + j, bw - 2 * j, bh * 0.18);
    }
    /* poros do travertino / veios do mármore e desgaste */
    const n = Math.round(px * px / 900);
    for (let i = 0; i < n; i++) {
      const x = rnd(i, 7) * px, y = rnd(i, 9) * px;
      if (P.poros) { const r = (0.6 + rnd(i, 11) * 2.2) * px / 512; gC.fillStyle = 'rgba(120,104,80,' + (0.25 + rnd(i, 13) * 0.4) + ')'; gC.beginPath(); gC.ellipse(x, y, r * 2.4, r, 0, 0, TAU); gC.fill(); gH.fillStyle = 'rgba(0,0,0,.6)'; gH.beginPath(); gH.ellipse(x, y, r * 2.4, r, 0, 0, TAU); gH.fill(); }
      else if (P.veios && i % 6 === 0) { gC.strokeStyle = 'rgba(140,140,150,' + (0.12 + rnd(i, 15) * 0.2) + ')'; gC.lineWidth = px / 900; gC.beginPath(); gC.moveTo(x, y); for (let s = 0; s < 6; s++) gC.lineTo(x + (rnd(i, s) - 0.3) * px * 0.08 * s, y + (rnd(i, s + 9) - 0.5) * px * 0.05 * s); gC.stroke(); }
    }
    /* normal a partir da altura (Sobel) */
    const hd = gH.getImageData(0, 0, px, px).data, cvN = document.createElement('canvas'); cvN.width = cvN.height = px; const gN = cvN.getContext('2d'), nd = gN.createImageData(px, px), forca = 3.2 * px / 512;
    const H = (x, y) => hd[(((y + px) % px) * px + ((x + px) % px)) * 4] / 255;
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * forca, dy = (H(x, y + 1) - H(x, y - 1)) * forca, l = Math.hypot(dx, dy, 1), i = (y * px + x) * 4;
      nd.data[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); nd.data[i + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); nd.data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); nd.data[i + 3] = 255;
    }
    gN.putImageData(nd, 0, 0);
    const mk = (cv, cor) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; if (cor && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / P.tile, 1 / P.tile); t.userData = { odCompartilhado: true, pedra316: k }; return t; };
    /* [317ª] prompt de estádios, "Regras de empacotamento de canais (Channel Packing)": UMA textura ORM — R = oclusão (juntas e poros
       escuros), G = rugosidade (bloco liso, junta áspera, variação), B = metalicidade (0: pedra) — na convenção do three.js (aoMap lê R,
       roughnessMap lê G, metalnessMap lê B): 3 mapas numa só textura, 1/3 da memória e das amostras */
    const cvO = document.createElement('canvas'); cvO.width = cvO.height = px; const gO = cvO.getContext('2d'), od = gO.createImageData(px, px), base = Math.round((P.poros ? 0.86 : 0.5) * 255);
    for (let i = 0, n4 = px * px; i < n4; i++) { const hh = hd[i * 4] / 255, ao = Math.min(1, 0.35 + hh * 0.75), ru = Math.min(255, Math.max(0, base + (1 - hh) * 90 + (rnd(i, 21) - 0.5) * 30)); od.data[i * 4] = Math.round(ao * 255); od.data[i * 4 + 1] = ru; od.data[i * 4 + 2] = 0; od.data[i * 4 + 3] = 255; }
    gO.putImageData(od, 0, 0);
    const r = { cor: mk(cvC, true), altura: mk(cvH, false), normal: mk(cvN, false), orm: mk(cvO, false), px, tile: P.tile };
    _texPedra.set(k, r); return r;
  }
  function liberarPedra(tipo, px) { const k = tipo + '|' + px, r = _texPedra.get(k); if (!r) return; ['cor', 'altura', 'normal', 'orm'].forEach((n) => r[n] && r[n].dispose()); _texPedra.delete(k); }
  /** [317ª] prompt de estádios: "texturas repetíveis (Seamless), evitando repetição visual com decalques" e "blend com o terreno" (o
   *  equivalente web dos decals + Runtime Virtual Texture): variação de cor em escala grande, pela posição no MUNDO (a mesma pedra repetida
   *  ganha manchas diferentes em cada bloco do Coliseu / da Torre), e a base suja de terra até ~1,2 m do chão. */
  function injetarVariacao(m, T3) {
    const U = { uVar317: { value: opt('monVariacao317') !== false ? 0.16 : 0 }, uSolo317: { value: opt('monSolo317') !== false ? 1.2 : 0 } };
    m.userData.var317 = U; const ant = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (ant) ant(sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vWP317;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWP317 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vWP317; uniform float uVar317; uniform float uSolo317;
float h317(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n317(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h317(i), h317(i + vec2(1.0, 0.0)), f.x), mix(h317(i + vec2(0.0, 1.0)), h317(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
  { float a317 = n317(vWP317.xz * 0.07 + vWP317.yy * 0.05) * 0.6 + n317(vWP317.zx * 0.23 + vWP317.yy * 0.19) * 0.4;
    diffuseColor.rgb *= 1.0 + (a317 - 0.5) * 2.0 * uVar317;
    if (uSolo317 > 0.0) { float s317 = 1.0 - smoothstep(0.0, uSolo317, vWP317.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.31, 0.24) * (0.8 + 0.4 * a317), s317 * 0.6); } }`);
    };
    const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.customProgramCacheKey = () => 'var317|' + ck(); m.needsUpdate = true; return m;
  }

  /** injeta o POM num MeshStandardMaterial (map e normalMap com o mesmo repeat; altura em uAltura316) */
  const ANTES_POM = new WeakMap();
  function injetarPOM(m, alturaTex, escala, T3) {
    /* [328ª] pedido verbatim: "Ao se aproximar do chão (estando com a gravidade desligada) com a câmera do personagem, acaba-se percebendo uma
       variação [...] Até o ponto em que o efeito deixa de ser aplicado, a zona de transição deve ser suavizada. Por causa de o efeito ser
       aplicado somente muito próximo da câmera, acaba havendo uma zona de transição abrupta, quando o efeito deixa de ser aplicado mais
       distante." — o corte era seco: com o olhar rasante (Vt.z < 0,08, o que acontece no chão a poucos metros) o deslocamento passava do
       máximo direto para zero. Agora a profundidade some aos poucos: pelo ângulo (de 0,08 a 0,45) e pela distância (de uFade0 a uFade1, padrão
       4 → 12 m), e o deslocamento por passo é limitado (offset limiting) — sem degrau visível. */
    /* [379ª] com "Low poly" ligado não existe vNormal (face chapada): o relevo por paralaxe não compilava e a parede do monumento sumia; a normal sai da própria face */
    const U = { uAltura316: { value: alturaTex }, uEscala316: { value: escala }, uMin316: { value: 8 }, uMax316: { value: 24 }, uFade0316: { value: 4 }, uFade1316: { value: 12 } };
    m.userData.pom316 = U;
    const ant = m.onBeforeCompile; ANTES_POM.set(m, ant);   /* [378ª] o shader de antes do relevo, para a célula única (js/celula-unica-378.js) saber o que há por baixo */
    m.onBeforeCompile = (sh, r) => {
      if (ant) ant(sh, r);
      Object.assign(sh.uniforms, U);
      const TH = T3 || window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE), SC = TH && TH.ShaderChunk; if (!SC) return;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform sampler2D uAltura316; uniform float uEscala316; uniform float uMin316; uniform float uMax316; uniform float uFade0316; uniform float uFade1316;
vec2 pom316(vec2 uv) {
  vec3 p = -vViewPosition; vec3 dp1 = dFdx(p); vec3 dp2 = dFdy(p); vec2 du1 = dFdx(uv); vec2 du2 = dFdy(uv);
#ifdef FLAT_SHADED
  vec3 N = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
#else
  vec3 N = normalize(vNormal);
#endif
  vec3 dp2perp = cross(dp2, N); vec3 dp1perp = cross(N, dp1);
  vec3 Tg = dp2perp * du1.x + dp1perp * du2.x; vec3 Bg = dp2perp * du1.y + dp1perp * du2.y;
  float inv = inversesqrt(max(dot(Tg, Tg), dot(Bg, Bg)) + 1e-20); Tg *= inv; Bg *= inv;
  vec3 V = normalize(vViewPosition); vec3 Vt = vec3(dot(V, Tg), dot(V, Bg), dot(V, N));
  float fade316 = smoothstep(0.08, 0.45, Vt.z) * (1.0 - smoothstep(uFade0316, uFade1316, length(vViewPosition)));
  if (fade316 < 0.004) return uv;
  float n = floor(mix(uMax316, uMin316, clamp(Vt.z, 0.0, 1.0)));
  vec2 par316 = Vt.xy / max(Vt.z, 0.25); float lp316 = length(par316); if (lp316 > 2.5) par316 *= 2.5 / lp316;
  float camada = 1.0 / n; vec2 duv = par316 * uEscala316 * fade316 / n;
  vec2 cur = uv; float prof = 0.0; float h = 1.0 - textureGrad(uAltura316, cur, du1, du2).r;
  for (int i = 0; i < 48; i++) { if (float(i) >= n || prof >= h) break; cur -= duv; h = 1.0 - textureGrad(uAltura316, cur, du1, du2).r; prof += camada; }
  vec2 prev = cur + duv; float depois = h - prof; float antes = (1.0 - textureGrad(uAltura316, prev, du1, du2).r) - prof + camada;
  float w = depois / (depois - antes + 1e-5);
  return mix(cur, prev, clamp(w, 0.0, 1.0));
}
void main() {`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec2 uvP316 = pom316(vMapUv);\n' + SC.map_fragment.replace(/vMapUv/g, 'uvP316'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', SC.normal_fragment_maps.replace(/vNormalMapUv/g, 'uvP316'));
    };
    const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.customProgramCacheKey = () => 'pom316|' + ck();
    m.needsUpdate = true;
    return m;
  }
  /** material de pedra para o nível de detalhe `nivel` (0 = POM + normal, 1 = normal, 2 = só cor) — base compartilhada (o LOD clona) */
  function matPedra(c, tipo, nivel) {
    const { T, engine } = c, C = engine && engine._odMats, px = nivel === 0 && opt('monTexStreaming316') === false ? 1024 : 256;
    const esc = Math.max(0.25, Math.min(4, +opt('monEscalaTex317') || 1)), orm = opt('monOrm317') !== false, vari = opt('monVariacao317') !== false || opt('monSolo317') !== false;
    const pom = nivel === 0 && opt('monPom316') !== false, k = 'pedra316|' + tipo + '|' + nivel + '|' + px + '|' + pom + '|' + esc + orm + vari;
    if (C && C.has(k)) return C.get(k);
    const tx = texPedra(T, tipo, px);
    const m = new T.MeshStandardMaterial({ map: tx.cor, roughness: tipo === 'travertino' ? 0.88 : 0.55, metalness: 0 });
    if (nivel <= 1) { m.normalMap = tx.normal; m.normalScale = new T.Vector2(0.9, 0.9); }
    /* [317ª] escala da textura (Configurações 3D): o mesmo desenho maior/menor; o POM acompanha */
    if (esc !== 1) ['cor', 'normal', 'altura', 'orm'].forEach((n) => { if (tx[n]) tx[n].repeat.set(1 / (tx.tile * esc), 1 / (tx.tile * esc)); });
    if (orm && nivel <= 1) { m.aoMap = tx.orm; m.aoMapIntensity = 0.9; m.roughnessMap = tx.orm; m.metalnessMap = tx.orm; m.roughness = 1; m.metalness = 1; }
    if (pom) injetarPOM(m, tx.altura, 0.016 * esc, T);
    if (vari && nivel <= 1) injetarVariacao(m, T);
    m.userData.uvMetros = true; m.userData.odCompartilhado = true; m.userData.compartilhado = true; m.userData.pedra316 = { tipo, nivel, px };
    if (C) C.set(k, m); return m;
  }

  // ═════════════════════════════════════ 3. LOD com transição por dithering ═════════════════════════════════════
  const BAYER = 'float bayer316(vec2 p) { int x = int(mod(p.x, 4.0)); int y = int(mod(p.y, 4.0)); int i = x + y * 4; float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (m[i] + 0.5) / 16.0; }';
  function clonarComDither(mat, U) {
    const m = mat.clone(); m.userData = Object.assign({}, mat.userData, { compartilhado: false, odCompartilhado: false, dither316: true });
    const ant = mat.onBeforeCompile, pom = mat.userData && mat.userData.pom316;
    if (pom) m.userData.pom316 = pom;
    m.onBeforeCompile = (sh, r) => {
      if (ant) ant.call(mat, sh, r);
      sh.uniforms.uFade316 = U.f; sh.uniforms.uModo316 = U.m;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uFade316; uniform float uModo316;\n' + BAYER + '\nvoid main() {\n  if (uFade316 > 0.0) { float b316 = bayer316(gl_FragCoord.xy); if (uModo316 < 0.5 ? (b316 < uFade316) : (b316 >= uFade316)) discard; }');
    };
    const ck = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    m.customProgramCacheKey = () => 'dither316|' + ck();
    return m;
  }
  const INST = new Map();   /* id → { g, o, niveis: [{ grupo, U, mats }], raio, cortes: [d1, d2], atual, eng } */
  /** prepara o LOD de um monumento (chamado no `depois`): os grupos com parte 'lod0'/'lod1'/'lod2' */
  function prepararLOD(g, c, raio) {
    const eng = c.engine; if (!eng || eng._estudio3d || c.wf) return;
    const niveis = [];
    ['lod0', 'lod1', 'lod2'].forEach((p) => { let gr = null; g.traverse((x) => { if (!gr && x.userData && x.userData.parte === p) gr = x; }); if (!gr) return;
      const U = { f: { value: 0 }, m: { value: 0 } }, cache = new Map(), mats = [];
      gr.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; let m2 = cache.get(x.material); if (!m2) { m2 = clonarComDither(x.material, U); cache.set(x.material, m2); mats.push(m2); } x.material = m2; });
      niveis.push({ grupo: gr, U, mats });
    });
    if (!niveis.length) return;
    const ant = INST.get(c.obj.id); if (ant && ant.g !== g) descartar(c.obj.id);
    INST.set(c.obj.id, { g, o: c.obj, niveis, raio, cortes: [raio * 1.6 + 60, raio * 4 + 180], atual: 0, eng, px: 256 });
    niveis.forEach((n, i) => { n.grupo.visible = i === 0; });
  }
  function descartar(id) {
    const I = INST.get(id); if (!I) return; INST.delete(id);
    I.niveis.forEach((n) => n.mats.forEach((m) => { try { m.dispose(); } catch (e) { /* ignora */ } }));
  }
  /** por quadro: nível pela distância da câmera, transição por dithering, texturas por distância */
  function quadroLOD(dt, view) {
    if (!INST.size) return; const eng = view && view._engine, cam = eng && (eng.camera3 || eng.camera); if (!cam) return;
    const lodOn = opt('monLod316') !== false, dith = opt('monLodDither316') !== false, q = QUAL[opt('monPomQualidade316')] || QUAL.media, P = cam.position;
    INST.forEach((I, id) => {
      if (!I.g.parent) { descartar(id); return; }
      const d = Math.hypot(P.x - I.g.position.x, P.y - I.g.position.y - I.raio * 0.3, P.z - I.g.position.z), N = I.niveis.length;
      const vis = new Array(N).fill(false); let fade = 0, sai = -1, entra = -1;
      if (!lodOn || N === 1) vis[0] = true;
      else {
        let nv = 0; I.cortes.forEach((cte, k) => { if (d >= cte && k + 1 < N) nv = k + 1; });
        vis[nv] = true;
        if (dith) I.cortes.forEach((cte, k) => { if (k + 1 >= N) return; const banda = cte * 0.08; if (Math.abs(d - cte) < banda) { sai = k; entra = k + 1; fade = (d - (cte - banda)) / (2 * banda); vis[k] = vis[k + 1] = true; } });
        I.atual = nv;
      }
      I.niveis.forEach((n, i) => {
        n.grupo.visible = vis[i];
        if (i === sai) { n.U.f.value = fade; n.U.m.value = 0; } else if (i === entra) { n.U.f.value = fade; n.U.m.value = 1; } else { n.U.f.value = 0; n.U.m.value = 0; }
        n.mats.forEach((m) => { const U = m.userData.pom316; if (U) { U.uMin316.value = q[0]; U.uMax316.value = q[1]; } });
      });
      /* texturas por distância (só o nível 0 usa a de 1024) */
      if (opt('monTexStreaming316') !== false) {
        const quer = d < I.raio * 1.2 + 70 ? 1024 : d > I.raio * 2.5 + 160 ? 256 : I.px;
        if (quer !== I.px && !I.trocando) trocarResolucao(I, quer);
      } else if (I.px !== 1024 && !I.trocando) trocarResolucao(I, 1024);
    });
  }
  function trocarResolucao(I, px) {
    I.trocando = true;
    const fazer = () => {
      try {
        const n0 = I.niveis[0]; if (!n0) return;
        n0.mats.forEach((m) => { const pd = m.userData.pedra316; if (!pd) return; const tx = texPedra(I.eng.THREE, pd.tipo, px); m.map = tx.cor; if (m.normalMap) m.normalMap = tx.normal; if (m.userData.pom316) m.userData.pom316.uAltura316.value = tx.altura; m.userData.pedra316 = Object.assign({}, pd, { px }); });
        const antes = I.px; I.px = px;
        /* ninguém mais usa a de 1024 desse tipo: libera a VRAM */
        if (antes === 1024 && px !== 1024) { const tipos = new Set(); I.niveis[0].mats.forEach((m) => m.userData.pedra316 && tipos.add(m.userData.pedra316.tipo)); tipos.forEach((t) => { let usa = false; INST.forEach((J) => { if (J.px === 1024) J.niveis[0].mats.forEach((m) => { if (m.userData.pedra316 && m.userData.pedra316.tipo === t) usa = true; }); }); if (!usa) liberarPedra(t, 1024); }); }
      } finally { I.trocando = false; }
    };
    if (px === 1024 && window.requestIdleCallback) requestIdleCallback(fazer, { timeout: 800 }); else setTimeout(fazer, 0);
  }

  // ═════════════════════════════════════ 5. VOO DE CÂMERA (TWEEN) ═════════════════════════════════════
  let VOO = null;
  /** poses: [{ x, y, z, alvo: [x, y, z] }, …] (mundo); duração total em ms */
  /** [318ª] geometria virtual (estilo Nanite) no nível 0 do monumento — antes do LOD do objeto inteiro (que clona os materiais dos pedaços) */
  function nanite318(g, c) { try { if (window.NaniteWeb) NaniteWeb.preparar(g, c); } catch (e) { console.warn('[318ª] nanite', e); } }
  function voar(view, poses, ms) {
    const V = view || window.View3D; if (!V || !V._camera || !poses.length) return;
    const pose = (p) => { const dx = p.alvo[0] - p.x, dy = p.alvo[1] - p.y, dz = p.alvo[2] - p.z; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) }; };
    const alvo = pose(poses[poses.length - 1]);
    try { if (window.NaniteWeb) NaniteWeb.prioridade(alvo, ms); } catch (e) { /* ignora */ }   /* [318ª] o destino do voo é preparado antes da chegada */
    if (opt('camTween316') === false || !window.TWEEN) { Object.assign(V._camera, alvo); return; }
    if (VOO) { try { VOO.forEach((t) => t.stop()); } catch (e) { /* ignora */ } }
    const gr0 = V._gravityEnabled; V._gravityEnabled = false;
    const c0 = { x: V._camera.x, y: V._camera.y, z: V._camera.z, yaw: V._camera.yaw || 0, pitch: V._camera.pitch || 0 }, cad = [c0].concat(poses.map(pose));
    for (let i = 1; i < cad.length; i++) { let dyaw = cad[i].yaw - cad[i - 1].yaw; dyaw = ((dyaw + Math.PI) % TAU + TAU) % TAU - Math.PI; cad[i].yaw = cad[i - 1].yaw + dyaw; }   /* gira pelo lado mais curto */
    const tw = []; const estado = Object.assign({}, c0), trava = { o: null, x: c0.x, y: c0.y, z: c0.z, chao: 0, fx: 0, fz: 1, voo316: true };
    V._sentado = trava;
    for (let i = 1; i < cad.length; i++) {
      const t = new TWEEN.Tween(estado).to(cad[i], ms / (cad.length - 1)).easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => { trava.x = estado.x; trava.y = estado.y; trava.z = estado.z; Object.assign(V._camera, estado); });
      if (tw.length) tw[tw.length - 1].chain(t); tw.push(t);
    }
    tw[tw.length - 1].onComplete(() => { VOO = null; if (V._sentado === trava) V._sentado = null; V._gravityEnabled = gr0; });
    VOO = tw; tw[0].start();
    toast('🎥 Voo de câmera (aérea → close-up). Andar (W/A/S/D) interrompe.', 'ok');
  }
  /** poses de voo para um objeto: vista aérea a 2,2 × o tamanho e o close-up pedido (local → mundo) */
  function vooObjeto(o, closeLocal, olharLocal) {
    const V = window.View3D; if (!V || !V._engine) return;
    const H = (V._map && V._map.alturaPiso) || 2.8, a = o.angulo || 0, base = (o.piso || 0) * H + (o.elevacao || 0);
    const mundo = (p) => ({ x: o.x + p[0] * Math.cos(a) - p[2] * Math.sin(a), y: base + p[1], z: o.y + p[0] * Math.sin(a) + p[2] * Math.cos(a) });
    const R = Math.max(+o.largura || 20, +o.profundidade || 20) / 2, ae = mundo([-R * 1.3, R * 1.6, R * 1.6]), cA = mundo([0, 0, 0]), c1 = mundo(closeLocal), al = mundo(olharLocal);
    voar(V, [{ x: ae.x, y: ae.y, z: ae.z, alvo: [cA.x, cA.y + R * 0.1, cA.z] }, { x: c1.x, y: c1.y, z: c1.z, alvo: [al.x, al.y, al.z] }], 6000);
  }

  // ═════════════════════════════════════ GEOMETRIAS AUXILIARES ═════════════════════════════════════
  /** ponto, tangente e normal (para fora) da elipse (a, b) no parâmetro t */
  const elip = (a, b, t) => ({ x: a * Math.cos(t), z: b * Math.sin(t), tx: -a * Math.sin(t), tz: b * Math.cos(t) });
  /** parâmetros t_i que dividem a elipse em n arcos de mesmo comprimento */
  function divisoesElipse(a, b, n) {
    const M = 2048, acc = [0]; let L = 0, p0 = elip(a, b, 0);
    for (let i = 1; i <= M; i++) { const p = elip(a, b, i / M * TAU); L += Math.hypot(p.x - p0.x, p.z - p0.z); acc.push(L); p0 = p; }
    const ts = []; let j = 0; for (let k = 0; k < n; k++) { const alvo = k / n * L; while (acc[j + 1] < alvo) j++; const f = (alvo - acc[j]) / Math.max(1e-9, acc[j + 1] - acc[j]); ts.push((j + f) / M * TAU); }
    return { ts, L };
  }
  /** parede contínua sobre uma elipse (faces de fora, de dentro e de cima), de y0 a y1, espessura esp (para dentro) */
  function paredeElipse(T, a, b, y0, y1, esp, seg) {
    const pos = [], idx = [], uv = [], n = seg || 96, rep = 2; let v = 0;   /* uv: u dá a volta `rep` vezes (textura de 40 arcos → 80), v = altura */
    const anel = (ea, eb, sentido) => { const base = v; for (let i = 0; i <= n; i++) { const t = i / n * TAU, x = ea * Math.cos(t), z = eb * Math.sin(t); pos.push(x, y0, z, x, y1, z); uv.push(i / n * rep, 0, i / n * rep, 1); v += 2; } for (let i = 0; i < n; i++) { const a0 = base + i * 2; if (sentido > 0) idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); else idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); } };
    anel(a, b, 1); anel(a - esp, b - esp, -1);   /* [378ª] "faces invertidas": o lado de fora olhava para dentro e o de dentro, para fora — do ático e do pódio via-se a face de trás da parede */
    const base = v; for (let i = 0; i <= n; i++) { const t = i / n * TAU; pos.push(a * Math.cos(t), y1, b * Math.sin(t), (a - esp) * Math.cos(t), y1, (b - esp) * Math.sin(t)); uv.push(i / n * rep, 1, i / n * rep, 1); v += 2; }
    for (let i = 0; i < n; i++) { const a0 = base + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /** coroa elíptica plana (anel) na altura y, de (a0, b0) a (a1, b1) */
  function anelElipse(T, a0, b0, a1, b1, esp, seg) {
    const sh = new T.Shape(); sh.absellipse(0, 0, a0, b0, 0, TAU, false); const h = new T.Path(); h.absellipse(0, 0, a1, b1, 0, TAU, true); sh.holes.push(h);
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: seg || 96 }); g.rotateX(-Math.PI / 2); return g;   /* extrusão para cima (y) */
  }
  /** vão em arco: retângulo w × h com abertura (largura wa, altura até o pé do arco ya, arco semicircular), extrudado `prof` (z) */
  function geoArco(T, w, h, wa, ya, prof) {
    const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
    const r = wa / 2, ho = new T.Path(); ho.moveTo(-r, 0.001); ho.lineTo(r, 0.001); ho.lineTo(r, ya); ho.absarc(0, ya, r, 0, Math.PI, false); ho.lineTo(-r, 0.001); sh.holes.push(ho);
    const g = new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -prof / 2); return g;
  }
  /** coloca a geometria g (local: x ao longo da tangente, z para fora) no ponto t da elipse */
  function noAnel(P, geo, mat, a, b, t, y, deslocFora) {
    const p = elip(a, b, t), ang = Math.atan2(p.tz, p.tx), nx = p.tz, nz = -p.tx, nl = Math.hypot(nx, nz) || 1;
    P.add(geo, mat, p.x + nx / nl * (deslocFora || 0), y, p.z + nz / nl * (deslocFora || 0), { ry: -ang });
  }

  // ═════════════════════════════════════ COLISEU (Anfiteatro Flaviano) ═════════════════════════════════════
  /* Medidas (pesquisa 316ª): elipse externa 189 × 156 m, 48 m de altura, 80 arcos por andar; arena 83 × 48 m; 3 andares de arcadas com
     meias-colunas toscanas, jônicas e coríntias + ático com pilastras e 40 janelas; travertino. 'ruina' = estado atual (anel externo só ao
     norte, o lado sul mostra o anel interno; arena sem piso, com os corredores do hipogeu). */
  const COL = { A: 94.5, B: 78, andares: [[0, 10.5, 'toscana'], [10.5, 22.35, 'jonica'], [22.35, 33.95, 'corintia']], atico: [33.95, 48.5], arena: [41.5, 24], vaos: 80, prof: 3.2 };
  function coliseu(P, c, s) {
    const { T, K } = c, ruina = !!s.ruina, A = COL.A, B = COL.B, N = COL.vaos, { ts } = divisoesElipse(A, B, N);
    const sul = (t) => ruina && Math.sin(t) > 0.15 && Math.cos(t) < 0.75;   /* trecho do anel externo que caiu (lado +z = sul) */
    const larg = (i) => { const p = elip(A, B, ts[i]), q = elip(A, B, ts[(i + 1) % N]); return Math.hypot(q.x - p.x, q.z - p.z); };
    const arena = K.plastico(0xc8b38a, 0.98), escuro = K.plastico(0x6b5d48, 0.95);
    /* ── LOD 0: arcadas de verdade (vãos extrudados), meias-colunas, cornijas, ático com janelas, arquibancadas em degraus ── */
    P.sub(0, 0, 0, { parte: 'lod0' }, (Q) => {
      const pedra = matPedra(c, 'travertino', 0), pedraEsc = matPedra(c, 'travertino', 1);
      COL.andares.forEach(([y0, y1, ordem], li) => {
        const h = y1 - y0, geoCache = new Map();
        for (let i = 0; i < N; i++) {
          const t = (ts[i] + ts[(i + 1) % N] + (i === N - 1 ? TAU : 0)) / 2, w = larg(i); if (sul(t) && li >= 1) continue;
          const kw = w.toFixed(2); let geo = geoCache.get(kw); if (!geo) { geo = geoArco(T, w, h, w * 0.62, h * (li ? 0.52 : 0.58), COL.prof); geoCache.set(kw, geo); }
          noAnel(Q, geo, pedra, A - COL.prof / 2, B - COL.prof / 2, t, y0, 0);
          /* meia-coluna no pilar (frente) com base e capitel */
          const tp = ts[i], p = elip(A, B, tp), nx = p.tz, nz = -p.tx, nl = Math.hypot(nx, nz), r = li === 0 ? 0.48 : 0.42;
          Q.cil(r, r, h - 1.2, p.x + nx / nl * 0.15, y0 + 0.4 + (h - 1.2) / 2, p.z + nz / nl * 0.15, pedra, { seg: 10 });
          Q.caixa(1.2, 0.4, 1.2, p.x + nx / nl * 0.15, y0 + 0.2, p.z + nz / nl * 0.15, pedra, { ry: -Math.atan2(p.tz, p.tx), semArred: true });
          Q.caixa(ordem === 'corintia' ? 1.3 : 1.1, ordem === 'toscana' ? 0.4 : 0.7, ordem === 'corintia' ? 1.3 : 1.1, p.x + nx / nl * 0.15, y1 - 0.85, p.z + nz / nl * 0.15, pedra, { ry: -Math.atan2(p.tz, p.tx), semArred: true });
        }
        /* cornija (entablamento) do andar */
        if (!(ruina && li >= 1)) Q.add(anelElipse(T, A + 0.6, B + 0.6, A - COL.prof, B - COL.prof, 0.8, 160), pedraEsc, 0, y1 - 0.8, 0);
        else for (let i = 0; i < N; i++) { const t = (ts[i] + ts[(i + 1) % N] + (i === N - 1 ? TAU : 0)) / 2; if (sul(t)) continue; const p = elip(A, B, t); Q.caixa(larg(i), 0.8, COL.prof + 0.6, p.x, y1 - 0.4, p.z, pedraEsc, { ry: -Math.atan2(p.tz, p.tx), semArred: true }); }   /* na ruína, a cornija só onde o anel ficou de pé */
      });
      /* ático: parede contínua com pilastras coríntias e 40 janelas (uma a cada dois vãos) e as mísulas dos mastros do velário */
      const [ya0, ya1] = COL.atico;
      if (!ruina) {
        Q.add(paredeElipse(T, A, B, ya0, ya1, 1.6, 240), pedra, 0, 0, 0);
        for (let i = 0; i < N; i++) {
          const tp = ts[i], p = elip(A, B, tp), nx = p.tz, nz = -p.tx, nl = Math.hypot(nx, nz), ry = -Math.atan2(p.tz, p.tx);
          Q.caixa(0.9, ya1 - ya0 - 1.0, 0.4, p.x + nx / nl * 0.2, (ya0 + ya1) / 2, p.z + nz / nl * 0.2, pedra, { ry, semArred: true });   /* pilastra */
          if (i % 2) { const t = (ts[i] + ts[(i + 1) % N] + (i === N - 1 ? TAU : 0)) / 2, q = elip(A, B, t), mx = q.tz, mz = -q.tx, ml = Math.hypot(mx, mz); Q.caixa(1.6, 2.2, 0.2, q.x + mx / ml * 0.05, ya0 + 3.4, q.z + mz / ml * 0.05, escuro, { ry: -Math.atan2(q.tz, q.tx), semArred: true }); }   /* janela */
          Q.caixa(0.5, 0.5, 0.7, p.x + nx / nl * 0.45, ya1 - 3.5, p.z + nz / nl * 0.45, pedra, { ry, semArred: true });   /* mísula do mastro */
        }
        Q.add(anelElipse(T, A + 0.4, B + 0.4, A - 1.6, B - 1.6, 0.6, 160), pedraEsc, 0, ya1 - 0.6, 0);
      } else {
        /* lado norte ainda inteiro (ático) */
        for (let i = 0; i < N; i++) { const t = ts[i]; if (sul(t)) continue; const w = larg(i), p = elip(A, B, (t + ts[(i + 1) % N] + (i === N - 1 ? TAU : 0)) / 2); Q.caixa(w, ya1 - ya0, 1.6, p.x, (ya0 + ya1) / 2, p.z, pedra, { ry: -Math.atan2(p.tz, p.tx), semArred: true }); }
        /* lado sul: o anel INTERNO (2º anel de arcadas) que ficou exposto, mais baixo e irregular */
        const Ai = A - 7.5, Bi = B - 7.5, d2 = divisoesElipse(Ai, Bi, N);
        for (let i = 0; i < N; i++) { const t = (d2.ts[i] + d2.ts[(i + 1) % N] + (i === N - 1 ? TAU : 0)) / 2; if (!sul(t)) continue; const p = elip(Ai, Bi, d2.ts[i]), q = elip(Ai, Bi, d2.ts[(i + 1) % N]), w = Math.hypot(q.x - p.x, q.z - p.z), h = 22 + 8 * rnd(i, 2);
          noAnel(Q, geoArco(T, w, h, w * 0.6, h * 0.42, 2.4), pedraEsc, Ai, Bi, t, 0, 0); }
      }
      /* arquibancadas (cávea): 14 degraus largos do pódio até o ático, entre o anel externo e a arena */
      const nD = 14, [ar, br] = COL.arena, y0 = 4.0, y1 = 38;
      for (let k = 0; k < nD; k++) {
        const f0 = k / nD, f1 = (k + 1) / nD, a0 = ar + 2 + (A - COL.prof - ar - 2) * f0, b0 = br + 2 + (B - COL.prof - br - 2) * f0, a1 = ar + 2 + (A - COL.prof - ar - 2) * f1, b1 = br + 2 + (B - COL.prof - br - 2) * f1;
        const y = y0 + (y1 - y0) * f0, hY = (y1 - y0) / nD; if (ruina && k > 10) continue;
        Q.add(anelElipse(T, a1, b1, a0, b0, hY, 120), k % 2 ? pedraEsc : pedra, 0, y, 0);
      }
      Q.add(paredeElipse(T, ar + 2, br + 2, 0, 4.0, 1.2, 120), pedraEsc, 0, 0, 0);   /* pódio (muro da arena) */
      /* arena: piso (inteiro) ou hipogeu aberto (ruína) */
      if (!ruina) Q.add(new T.CylinderGeometry(1, 1, 0.3, 64).scale(ar + 0.95, 1, br + 0.95), arena, 0, 0.15, 0);   /* [378ª] encosta no pódio (sobrava um vão de 80 cm em volta) */
      else { Q.add(new T.CylinderGeometry(1, 1, 0.3, 64).scale(ar, 1, br), escuro, 0, -5.8, 0); for (let i = -6; i <= 6; i++) Q.caixa(0.9, 5.6, br * 1.6 * Math.sqrt(Math.max(0.05, 1 - (i / 6.6) ** 2)), i * ar / 7, -3, 0, pedraEsc, { semArred: true }); for (let k = -2; k <= 2; k++) Q.caixa(ar * 1.7 * Math.sqrt(Math.max(0.05, 1 - (k / 2.6) ** 2)), 5.6, 0.9, 0, -3, k * br / 3, pedraEsc, { semArred: true }); Q.caixa(ar * 0.9, 0.3, br * 0.5, ar * 0.3, 0.1, 0, arena); }
    });
    /* ── LOD 1: blocos simples nos pilares, vergas retas, cornijas, ático e 5 degraus ── */
    const gL1 = P.sub(0, 0, 0, { parte: 'lod1' }, (Q) => {
      const pedra = matPedra(c, 'travertino', 1);
      COL.andares.forEach(([y0, y1], li) => {
        for (let i = 0; i < N; i += 2) { const t = ts[i]; if (sul(t) && li >= 1) continue; const p = elip(A, B, t), ry = -Math.atan2(p.tz, p.tx), w = larg(i) * 2; Q.caixa(w * 0.32, y1 - y0, COL.prof, p.x - p.tz / Math.hypot(p.tx, p.tz) * 0, (y0 + y1) / 2, p.z, pedra, { ry, semArred: true }); Q.caixa(w, (y1 - y0) * 0.3, COL.prof, p.x, y1 - (y1 - y0) * 0.15, p.z, pedra, { ry, semArred: true }); }
      });
      if (!ruina) Q.add(paredeElipse(T, A, B, COL.atico[0], COL.atico[1], 1.6, 96), pedra, 0, 0, 0);
      const [ar, br] = COL.arena;
      for (let k = 0; k < 5; k++) { const f0 = k / 5, f1 = (k + 1) / 5; Q.add(anelElipse(T, ar + 2 + (A - 3 - ar - 2) * f1, br + 2 + (B - 3 - br - 2) * f1, ar + 2 + (A - 3 - ar - 2) * f0, br + 2 + (B - 3 - br - 2) * f0, 34 / 5, 64), pedra, 0, 4 + 34 * f0, 0); }
      Q.add(new T.CylinderGeometry(1, 1, 0.3, 32).scale(ar, 1, br), K.plastico(ruina ? 0x6b5d48 : 0xc8b38a, 0.98), 0, ruina ? -5.8 : 0.15, 0);
    });
    /* ── LOD 2: casca elíptica com as arcadas desenhadas na textura ── */
    const gL2 = P.sub(0, 0, 0, { parte: 'lod2' }, (Q) => {
      const tx = K.textura('coliseuLonge316', (g, w, h) => { g.fillStyle = '#d6c6a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4033'; for (let i = 0; i < 40; i++) for (let l = 0; l < 3; l++) { const x = i * w / 40 + w / 160, y = h - (l + 1) * h * 0.23 + h * 0.04; g.beginPath(); g.moveTo(x, y + h * 0.15); g.lineTo(x, y + h * 0.05); g.arc(x + w / 160, y + h * 0.05, w / 160, Math.PI, 0); g.lineTo(x + w / 80, y + h * 0.15); g.fill(); } }, 1024, 256, { roughness: 0.9 });
      Q.add(paredeElipse(T, A, B, 0, ruina ? 40 : 48.5, 2, 48), tx, 0, 0, 0);
      Q.add(anelElipse(T, A - 2, B - 2, COL.arena[0], COL.arena[1], 4, 32), K.plastico(0xbfae8f, 0.95), 0, 2, 0);
    });
    [gL1, gL2].forEach((x) => { if (x) x.visible = false; });   /* só o nível 0 aparece até o LOD assumir (estúdio/documentação: só o 0) */
  }
  /* parede de LOD 2 (textura com as arcadas): UVs ao redor da elipse — a paredeElipse não tem UV; a Pecas recalcula em metros só com uvMetros */
  CC.reg('coliseu', { rotulo: 'Coliseu (Anfiteatro Flaviano, Roma) — 189 × 156 × 48 m, 80 arcos por andar', icone: '🏛️', cat: 'cidade', semEmpilhar: true, naoApoio: true,
    painelExtra: () => '<div class="map-panel-section"><div class="map-panel-section-title">🏛️ Coliseu</div><button type="button" class="btn secondary sm" id="mon-voo">🎥 Voo: aérea → arena</button><div style="font-size:11px;opacity:.75;margin-top:4px">Níveis de detalhe (LOD), relevo da pedra (POM) e texturas por distância: Configurações 3D › 🏛️ Monumentos e redes.</div></div>',
    wireExtra: (p, o) => { const b = p.querySelector('#mon-voo'); if (b) b.onclick = () => vooObjeto(o, [-COL.arena[0] * 0.55, 9, COL.arena[1] * 0.4], [COL.arena[0] * 0.3, 2, 0]); },
    modelos: {
      inteiro: { rotulo: 'Coliseu como foi construído (80 d.C.) — anel externo completo, ático com 40 janelas, arena com piso', w: 190.5, d: 157.5, h: 48.5, build: (P, c) => coliseu(P, c, {}), depois: (g, c) => { nanite318(g, c); prepararLOD(g, c, 95); } },
      ruina: { rotulo: 'Coliseu hoje — anel externo só ao norte, anel interno exposto ao sul, hipogeu aberto', w: 190.5, d: 157.5, h: 48.5, build: (P, c) => coliseu(P, c, { ruina: true }), depois: (g, c) => { nanite318(g, c); prepararLOD(g, c, 95); } },
    } });

  // ═════════════════════════════════════ TORRE DE PISA ═════════════════════════════════════
  /* Medidas (pesquisa 316ª): 55,86 m do lado baixo (56,67 do alto), Ø externo de 15,48 m na base, 8 andares (térreo com 15 arcos cegos,
     6 galerias com 30 colunas cada e a cela dos sinos com 12), 207 colunas, mármore; inclinação de ~3,97° hoje (≈ 5,5° antes da
     estabilização de 1990–2001). */
  /* [317ª] "Sobre a torre de pisa, deve ser possível ficar encima de cada um de seus andares como se fosse um piso ali. Atualmente, o
     personagem cai direto. Por dentro da torre as paredes ficam 'transparentes', acredito que deve ser porque estão invertidas. Alinhe os
     arcos com os pilares, pois estão deslocados." — torre OCA de verdade: poço central (r = 3 m), escada helicoidal de 294 degraus no
     corredor dentro da parede (como a real), paredes com face de fora E de dentro (antes era um cilindro só, visto por dentro = invisível),
     portas nos patamares, laje em cada andar (poço + galeria), cela dos sinos e o terraço do topo (escada de marinheiro). Arcos: centro no
     ponto médio da CORDA entre duas colunas e raio = meia corda — as pontas do arco caem exatamente sobre os capitéis. */
  const PISA = { R: 7.74, hT: 10.6, hG: 6.6, nG: 6, hS: 5.66, rS: 5.4, rI: 3.0, sk: 0.25, rE: 4.35, prof: 1.9, nDeg: 294, porVolta: 75, porta: Math.PI / 2 };
  PISA.rCore = PISA.R - PISA.prof; PISA.yS = PISA.hT + PISA.nG * PISA.hG; PISA.hs = (PISA.yS + 0.5 - 0.6) / PISA.nDeg; PISA.dA = TAU / PISA.porVolta; PISA.a0 = PISA.porta + 0.32;
  PISA.pisoGaleria = (gI) => PISA.hT + gI * PISA.hG + 0.5;
  PISA.angPatamar = (h) => PISA.a0 + (Math.round((h - 0.6) / PISA.hs) - 0.5) * PISA.dA;
  PISA.INCL = { atual: 3.97, antes_1990: 5.5, projeto: 0 };
  /* superfícies (no referencial da torre, sem inclinação): [altura, teste(r, φ)] — usadas pelo "andar sobre" (superficies-andaveis.js) */
  PISA.pisos = () => {
    const L = [[0.05, (r) => r <= PISA.R + 4], [0.6, (r) => r <= PISA.R + 0.35]];
    for (let gI = 0; gI < PISA.nG; gI++) L.push([PISA.pisoGaleria(gI), (r) => r <= PISA.rI + PISA.sk || (r >= PISA.rE - 0.02 && r <= PISA.R + 0.25)]);
    L.push([PISA.yS + 0.5, (r) => r <= PISA.rS + 0.3], [PISA.yS + PISA.hS, (r) => r <= PISA.rS + 0.35]);
    return L;
  };
  /* geometria: face de cilindro entre os ângulos φ0..φ1 (φ = atan2(z, x)); dentro = normais para o eixo */
  function faceCil(T, r, y0, y1, f0, f1, dentro, seg) {
    const g = new T.CylinderGeometry(r, r, y1 - y0, Math.max(2, Math.round(seg * (f1 - f0) / TAU)), 1, true, Math.PI / 2 - f1, f1 - f0);
    if (dentro) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
    g.translate(0, (y0 + y1) / 2, 0); return g;
  }
  /** parede cilíndrica com vãos de porta: gaps = [[φ centro, meia largura em metros, altura do vão]] */
  function parede(Q, T, m, r, y0, y1, dentro, gaps, seg) {
    /* [318ª] "logo no início da escada tem a quina da parede à esquerda transparente": o vão era mw/r radianos em cada face (faces de raios
       diferentes = bordas que não se encontravam, via-se o "avesso" pela fresta). Agora o vão é um TÚNEL de lados paralelos (meia largura mw
       medida na perpendicular ao eixo da porta): em cada raio o ângulo é asin(mw/r) — as bordas de todas as faces caem nos batentes. */
    const G = (gaps || []).map(([fc, mw, hv]) => { const da = Math.asin(Math.min(0.99, mw / r)); return [fc - da, fc + da, hv]; }).sort((a, b) => a[0] - b[0]);
    if (!G.length) { Q.add(faceCil(T, r, y0, y1, 0, TAU, dentro, seg), m, 0, 0, 0); return; }
    for (let i = 0; i < G.length; i++) {
      const fim = G[i][1], prox = i + 1 < G.length ? G[i + 1][0] : G[0][0] + TAU;
      if (prox - fim > 1e-3) Q.add(faceCil(T, r, y0, y1, fim, prox, dentro, seg), m, 0, 0, 0);
      if (G[i][2] < y1 - y0 - 0.05) Q.add(faceCil(T, r, y0 + G[i][2], y1, G[i][0], G[i][1], dentro, 8), m, 0, 0, 0);   /* verga sobre o vão */
    }
  }
  /** batentes (laterais do vão atravessando a parede de rIn a rOut) */
  function batentes(Q, m, fc, mw, rIn, rOut, y0, hv) {
    /* [318ª] batentes PARALELOS ao eixo da porta, a ±(mw + 6 cm) dele, cobrindo de rIn a rOut (com folga: nos cantos o arco fica fora da corda) */
    const a0 = Math.sqrt(Math.max(0, rIn * rIn - mw * mw)) - 0.08, a1 = rOut + 0.04, L = a1 - a0, rm = (a0 + a1) / 2, cx = Math.cos(fc), cz = Math.sin(fc), tx = -Math.sin(fc), tz = Math.cos(fc);
    [-1, 1].forEach((k) => { const off = k * (mw + 0.06); Q.caixa(L, hv, 0.12, cx * rm + tx * off, y0 + hv / 2, cz * rm + tz * off, m, { ry: -fc, semArred: true }); });
    Q.caixa(L, 0.12, 2 * mw + 0.24, cx * rm, y0 + hv + 0.06, cz * rm, m, { ry: -fc, semArred: true });
  }
  function aro(Q, T, m, rIn, rOut, y, cima, seg) { const g = new T.RingGeometry(rIn, rOut, seg || 64, 1); g.rotateX(cima ? -Math.PI / 2 : Math.PI / 2); Q.add(g, m, 0, y, 0); }
  /** arco de volta perfeita entre as colunas i e i+1 de um anel de n colunas de raio rc */
  function arcoEntre(Q, T, m, rc, n, i, ySpring, tubo, f0) {
    const fm = (f0 || 0) + (i + 0.5) / n * TAU, ra = rc * Math.sin(Math.PI / n), rm = rc * Math.cos(Math.PI / n);
    Q.add(new T.TorusGeometry(ra, tubo, 6, 16, Math.PI), m, Math.cos(fm) * rm, ySpring, Math.sin(fm) * rm, { ry: -fm - Math.PI / 2 });
  }
  /** escada helicoidal (294 degraus) no corredor rIn..rOut */
  function geoEscada(T) {
    const pos = [], rIn = PISA.rI + PISA.sk, rOut = PISA.rE, P3 = (r, f, y) => [Math.cos(f) * r, y, Math.sin(f) * r];
    const tri = (a, b, c, n) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c); };
    const quad = (a, b, c, d, n) => { tri(a, b, c, n); tri(a, c, d, n); };
    for (let i = 0; i < PISA.nDeg; i++) {
      const fa = PISA.a0 + i * PISA.dA, fb = fa + PISA.dA, top = 0.6 + (i + 1) * PISA.hs, bot = top - 0.32, fm = (fa + fb) / 2;
      const A = (r, f, y) => P3(r, f, y);
      quad(A(rIn, fa, top), A(rOut, fa, top), A(rOut, fb, top), A(rIn, fb, top), [0, 1, 0]);
      quad(A(rIn, fa, bot), A(rOut, fa, bot), A(rOut, fb, bot), A(rIn, fb, bot), [0, -1, 0]);
      const tA = [Math.sin(fa), 0, -Math.cos(fa)], tB = [-Math.sin(fb), 0, Math.cos(fb)];
      quad(A(rIn, fa, bot), A(rOut, fa, bot), A(rOut, fa, top), A(rIn, fa, top), tA);
      quad(A(rIn, fb, bot), A(rOut, fb, bot), A(rOut, fb, top), A(rIn, fb, top), tB);
      quad(A(rOut, fa, bot), A(rOut, fb, bot), A(rOut, fb, top), A(rOut, fa, top), [Math.cos(fm), 0, Math.sin(fm)]);
      quad(A(rIn, fa, bot), A(rIn, fb, bot), A(rIn, fb, top), A(rIn, fa, top), [-Math.cos(fm), 0, -Math.sin(fm)]);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  }
  function pisaDetalhada(Q, c) {
    const { T, K } = c, R = PISA.R, m = matPedra(c, 'marmore', 0), mc = matPedra(c, 'marmoreCinza', 1), esc = K.plastico(0x2b2a28, 0.9), S = 72;
    const rIn = PISA.rI, rSk = PISA.rI + PISA.sk, rE = PISA.rE, hP = 2.3, mwP = 0.65;
    /* praça e embasamento (o topo do embasamento, a 0,60 m, é o piso do térreo inteiro) */
    Q.cil(R + 4, R + 4, 0.05, 0, 0.025, 0, K.plastico(0x9ca37a, 0.95), { seg: 48 });
    Q.cil(R + 0.35, R + 0.35, 0.6, 0, 0.3, 0, mc, { seg: S });
    /* ── TÉRREO: parede externa com a porta, arcada cega de 15 arcos (colunas e arcos alinhados), corredor da escada e o salão (poço) ── */
    const yT0 = 0.6, yT1 = PISA.hT;
    parede(Q, T, m, R, yT0, yT1, false, [[PISA.porta, 1.1, 3.6]], S);
    parede(Q, T, m, rE, yT0, yT1, true, [[PISA.porta, 1.1, 3.6]], S);   /* face de dentro da alvenaria (corredor da escada) */
    parede(Q, T, m, rSk, yT0, yT1, false, [[PISA.porta, mwP, hP]], S);   /* pele do poço, lado do corredor */
    parede(Q, T, m, rIn, yT0, yT1, true, [[PISA.porta, mwP, hP]], S);    /* pele do poço, lado do salão */
    batentes(Q, mc, PISA.porta, 1.1, rE, R, yT0, 3.6); batentes(Q, mc, PISA.porta, mwP, rIn, rSk, yT0, hP);
    [-1, 1].forEach((k) => { const f = PISA.porta + k * 1.1 / R; Q.caixa(0.08, 3.5, 1.05, Math.cos(f) * (R - 0.55) , yT0 + 1.75, Math.sin(f) * (R - 0.55), esc, { ry: -f + k * 1.2, semArred: true }); });   /* folhas da porta, abertas */
    const rB = R + 0.05, nB = 15, ySpB = yT0 + 8.0;
    for (let i = 0; i < nB; i++) { const f = i / nB * TAU; if (Math.abs(Math.atan2(Math.sin(f - PISA.porta), Math.cos(f - PISA.porta))) < 0.12) continue; Q.cil(0.32, 0.32, ySpB - yT0 - 0.4, Math.cos(f) * rB, yT0 + (ySpB - yT0 - 0.4) / 2, Math.sin(f) * rB, m, { seg: 12 }); Q.caixa(0.8, 0.4, 0.8, Math.cos(f) * rB, ySpB - 0.2, Math.sin(f) * rB, mc, { ry: -f, semArred: true }); }
    for (let i = 0; i < nB; i++) arcoEntre(Q, T, mc, rB, nB, i, ySpB, 0.26);
    /* ── 6 GALERIAS ── */
    for (let gI = 0; gI < PISA.nG; gI++) {
      const y0 = PISA.hT + gI * PISA.hG, yP = y0 + 0.5, y1 = y0 + PISA.hG, fL = PISA.angPatamar(yP);
      /* laje: disco do poço + anel da galeria (o corredor da escada fica livre) */
      Q.cil(rSk, rSk, 0.5, 0, y0 + 0.25, 0, mc, { seg: S });
      aro(Q, T, mc, rE, R + 0.25, yP, true, S); aro(Q, T, mc, rE, R + 0.25, y0, false, S); Q.add(faceCil(T, R + 0.25, y0, yP, 0, TAU, false, S), mc, 0, 0, 0);
      /* paredes: núcleo (face externa = fundo da galeria), alvenaria (face do corredor) e pele do poço — portas no patamar */
      parede(Q, T, m, PISA.rCore, yP, y1, false, [[fL, mwP, hP]], S);
      parede(Q, T, m, rE, y0, y1, true, [[fL, mwP, hP + 0.5]], S);
      parede(Q, T, m, rSk, yP, y1, false, [[fL, mwP, hP]], S); parede(Q, T, m, rIn, yP, y1, true, [[fL, mwP, hP]], S);
      batentes(Q, mc, fL, mwP, rE, PISA.rCore, yP, hP); batentes(Q, mc, fL, mwP, rIn, rSk, yP, hP);
      /* colunata: 30 colunas, capitéis e arcos com as pontas sobre os capitéis */
      const nC = 30, rc = R - 0.15, ra = rc * Math.sin(Math.PI / nC), hc = PISA.hG - 0.5 - 0.3 - ra - 0.35, ySp = yP + hc + 0.3;
      for (let i = 0; i < nC; i++) { const f = i / nC * TAU, x = Math.cos(f) * rc, z = Math.sin(f) * rc; Q.cil(0.2, 0.23, hc, x, yP + hc / 2, z, m, { seg: 10 }); Q.caixa(0.5, 0.3, 0.5, x, yP + hc + 0.15, z, mc, { ry: -f, semArred: true }); Q.cil(0.27, 0.27, 0.12, x, yP + 0.06, z, mc, { seg: 10 }); }
      for (let i = 0; i < nC; i++) arcoEntre(Q, T, m, rc, nC, i, ySp, 0.15);
      /* faixa sobre os arcos (sustenta a laje de cima) */
      Q.add(faceCil(T, rc + 0.27, ySp + ra - 0.05, y1, 0, TAU, false, S), m, 0, 0, 0); Q.add(faceCil(T, rc - 0.27, ySp + ra - 0.05, y1, 0, TAU, true, S), m, 0, 0, 0); aro(Q, T, m, rc - 0.27, rc + 0.27, ySp + ra - 0.05, false, S);
    }
    /* ── escada helicoidal de 294 degraus ── */
    Q.add(geoEscada(T), mc, 0, 0, 0);
    /* ── CELA DOS SINOS ── */
    const yS = PISA.yS, rS = PISA.rS, fS = PISA.angPatamar(yS + 0.5);
    Q.cil(rS + 0.3, rS + 0.3, 0.5, 0, yS + 0.25, 0, mc, { seg: S });
    parede(Q, T, m, rS - 1.2, yS + 0.5, yS + PISA.hS - 0.6, false, [[fS, mwP, hP]], S); parede(Q, T, m, rS - 1.45, yS + 0.5, yS + PISA.hS - 0.6, true, [[fS, mwP, hP]], S);
    batentes(Q, mc, fS, mwP, rS - 1.45, rS - 1.2, yS + 0.5, hP);
    const nS = 12, hcS = PISA.hS - 0.5 - 0.6 - rS * Math.sin(Math.PI / nS) - 0.25;
    for (let i = 0; i < nS; i++) { const f = i / nS * TAU; Q.cil(0.2, 0.2, hcS, Math.cos(f) * rS, yS + 0.5 + hcS / 2, Math.sin(f) * rS, m, { seg: 10 }); }
    for (let i = 0; i < nS; i++) arcoEntre(Q, T, mc, rS, nS, i, yS + 0.5 + hcS + 0.1, 0.14);
    Q.cil(rS + 0.35, rS + 0.2, 0.6, 0, yS + PISA.hS - 0.3, 0, mc, { seg: S });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, rr = rS - 0.75; Q.add(new T.CylinderGeometry(0.18, 0.55, 0.9, 16, 1, true), K.metal(0x8a6a2a, 0.35), Math.cos(a) * rr, yS + 2.6, Math.sin(a) * rr); }   /* sinos de bronze */
    /* escada de marinheiro até o terraço (W sobe) e guarda-corpo do terraço */
    const fM = PISA.porta + Math.PI, rM = 1.8, xM = Math.cos(fM) * rM, zM = Math.sin(fM) * rM, hM = PISA.hS - 0.5, ferro = K.metal(0x374151, 0.5);
    [-0.25, 0.25].forEach((d) => Q.cil(0.025, 0.025, hM + 1, xM - Math.sin(fM) * d, yS + 0.5 + (hM + 1) / 2, zM + Math.cos(fM) * d, ferro, { seg: 6 }));
    for (let y = 0.3; y < hM; y += 0.3) Q.cil(0.015, 0.015, 0.5, xM, yS + 0.5 + y, zM, ferro, { seg: 5, rx: Math.PI / 2, ry: -fM + Math.PI / 2 });
    for (let i = 0; i < 24; i++) { const f = i / 24 * TAU; Q.cil(0.02, 0.02, 1.0, Math.cos(f) * (rS + 0.25), yS + PISA.hS + 0.5, Math.sin(f) * (rS + 0.25), ferro, { seg: 5 }); }
    Q.add(new T.TorusGeometry(rS + 0.25, 0.025, 4, 64), ferro, 0, yS + PISA.hS + 1.0, 0, { rx: Math.PI / 2 });
  }
  /** escada de marinheiro da cela dos sinos para o terraço (trilho do od-escadas-metal), no referencial do objeto (já inclinado) */
  PISA.trilhos = (incl) => {
    const fM = PISA.porta + Math.PI, rM = 1.8, th = -incl, cs = Math.cos(th), sn = Math.sin(th);
    const L = (r, f, y) => { const x = Math.cos(f) * r, z = Math.sin(f) * r; return [x * cs - y * sn, x * sn + y * cs, z]; };
    return [{ a: L(rM, fM, PISA.yS + 0.5), b: L(rM, fM, PISA.yS + PISA.hS), saida: L(rM + 0.8, fM, PISA.yS + PISA.hS), rotulo: 'Escada para o terraço da Torre', alcance: 0.9 }];
  };
  /** [317ª] textura da colunata (1 coluna + 1 arco por repetição; 30 repetições na volta) com recorte */
  function matColunata(c) {
    const { T, engine } = c, C = engine && engine._odMats, k = 'colunata317'; if (C && C.has(k)) return C.get(k);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d'); g.clearRect(0, 0, 64, 256);
    const cor = '#e9e4da', sombra = '#b9b2a4', yA = 256 * (1 - 5.46 / 6.1);   /* arranque do arco (proporção da galeria) */
    g.fillStyle = cor; [0, 64].forEach((x) => { g.fillRect(x - 7, yA, 14, 256 - yA); g.fillStyle = sombra; g.fillRect(x - 9, yA - 6, 18, 7); g.fillStyle = cor; });   /* colunas (meia em cada borda) e capitéis */
    g.strokeStyle = cor; g.lineWidth = 6; g.beginPath(); g.arc(32, yA, 32, Math.PI, 0); g.stroke();   /* arco */
    g.fillStyle = cor; g.fillRect(0, 0, 64, Math.max(4, yA - 34));   /* faixa sobre os arcos */
    const tx = new T.CanvasTexture(cv); tx.wrapS = T.RepeatWrapping; tx.wrapT = T.ClampToEdgeWrapping; tx.repeat.set(30, 1); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    const mips = mipsAlfa(T, cv, 0.5); if (mips) { tx.mipmaps = mips; tx.generateMipmaps = false; tx.minFilter = T.LinearMipmapLinearFilter; }
    try { tx.anisotropy = anisoDe(engine); } catch (e) { /* ignora */ }
    const m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, metalness: 0 }); m.userData.odCompartilhado = true; m.userData.compartilhado = true;
    if (C) C.set(k, m); return m;
  }
  function torrePisa(P, c, s) {
    const { T, K } = c, incl = (s.incl == null ? 3.97 : s.incl) * Math.PI / 180, R = PISA.R;
    const camada = (Q, nivel) => {
      if (nivel === 0) { pisaDetalhada(Q, c); return; }
      const m = matPedra(c, 'marmore', nivel), mc = matPedra(c, 'marmoreCinza', Math.min(2, nivel + 1));
      /* de longe (LOD 1/2): cilindros fechados, 15 colunas por galeria no LOD 1 */
      Q.add(new T.CylinderGeometry(R - 0.2, R, PISA.hT, 24, 1, false), m, 0, PISA.hT / 2, 0);
      Q.cil(R + 0.25, R + 0.35, 0.6, 0, 0.3, 0, mc, { seg: 24 });
      const imp = opt('monImpostor317') !== false, mImp = imp ? matColunata(c) : null;
      for (let gI = 0; gI < PISA.nG; gI++) {
        const y0 = PISA.hT + gI * PISA.hG, nCol = imp ? 0 : nivel === 1 ? 15 : 0;
        /* [317ª] prompt: "Como tratar as centenas de colunas (quando usar geometria real de baixo polígono + Smooth Shading e quando usar planos
           com Alpha Cutout)": de perto (LOD 0) 207 colunas de verdade; de longe, UM anel por galeria com a colunata desenhada numa textura
           recortada (alphaTest + mipmaps que preservam a cobertura) — 30 colunas e 30 arcos por 2 triângulos cada */
        if (mImp) Q.add(new T.CylinderGeometry(R - 0.15, R - 0.15, PISA.hG - 0.5, nivel === 1 ? 60 : 30, 1, true), mImp, 0, y0 + 0.5 + (PISA.hG - 0.5) / 2, 0);
        Q.add(new T.CylinderGeometry(PISA.rCore, PISA.rCore, PISA.hG, 20, 1, false), m, 0, y0 + PISA.hG / 2, 0);
        Q.cil(R + 0.25, R + 0.25, 0.5, 0, y0 + 0.25, 0, mc, { seg: 20 });
        Q.cil(R + 0.12, R + 0.12, 0.9, 0, y0 + PISA.hG - 0.45, 0, m, { seg: 20 });
        for (let i = 0; i < nCol; i++) { const a = i / nCol * TAU; Q.cil(0.22, 0.24, PISA.hG - 1.4, Math.cos(a) * (R - 0.15), y0 + 0.5 + (PISA.hG - 1.4) / 2, Math.sin(a) * (R - 0.15), m, { seg: 6 }); }
      }
      const yS = PISA.yS;
      Q.add(new T.CylinderGeometry(PISA.rS - 1.2, PISA.rS - 1.2, PISA.hS, 16, 1, false), m, 0, yS + PISA.hS / 2, 0);
      Q.cil(PISA.rS + 0.35, PISA.rS + 0.2, 0.6, 0, yS + PISA.hS - 0.3, 0, mc, { seg: 16 });
    };
    /* a torre inteira inclina para o sul (+x local) a partir da base */
    P.sub(0, 0, 0, { rz: -incl }, (Q) => { Q.sub(0, 0, 0, { parte: 'lod0' }, (R0) => camada(R0, 0)); const g1 = Q.sub(0, 0, 0, { parte: 'lod1' }, (R1) => camada(R1, 1)), g2 = Q.sub(0, 0, 0, { parte: 'lod2' }, (R2) => camada(R2, 2)); [g1, g2].forEach((x) => { if (x) x.visible = false; }); });
  }
  const PISA_H = PISA.hT + PISA.nG * PISA.hG + PISA.hS;
  const modPisa = (incl, rot) => ({ rotulo: rot, w: 2 * PISA.R + 8 + PISA_H * Math.sin(incl * Math.PI / 180), d: 2 * PISA.R + 8, h: PISA_H, build: (P, c) => torrePisa(P, c, { incl }), depois: (g, c) => { nanite318(g, c); prepararLOD(g, c, 30); try { if (!c.wf && !(c.engine && c.engine._estudio3d) && window.ODEscadasMetal && ODEscadasMetal.ENT) ODEscadasMetal.ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, trilhos: PISA.trilhos(incl * Math.PI / 180) }); } catch (e) { /* ignora */ } } });   /* [317ª] escada de marinheiro até o terraço */
  CC.reg('torre-pisa', { rotulo: 'Torre de Pisa (campanário inclinado) — 55,86 m, Ø 15,48 m, 207 colunas', icone: '🗼', cat: 'cidade', semEmpilhar: true, naoApoio: true,
    painelExtra: () => '<div class="map-panel-section"><div class="map-panel-section-title">🗼 Torre de Pisa</div><button type="button" class="btn secondary sm" id="mon-voo">🎥 Voo: aérea → close-up na torre</button><div style="font-size:11px;opacity:.75;margin-top:4px">LOD, POM e texturas por distância: Configurações 3D › 🏛️ Monumentos e redes.</div></div>',
    wireExtra: (p, o) => { const b = p.querySelector('#mon-voo'); if (b) b.onclick = () => vooObjeto(o, [16, 4, 10], [2, 22, 0]); },
    modelos: {
      atual: modPisa(3.97, 'Torre de Pisa hoje — inclinação de 3,97° (depois da estabilização de 1990–2001)'),
      antes_1990: modPisa(5.5, 'Torre de Pisa em 1990 — inclinação de ~5,5° (antes da obra de estabilização)'),
      projeto: modPisa(0, 'Torre de Pisa como projetada (sem inclinação)'),
    } });

  // ═════════════════════════════════════ quadro e documentação ═════════════════════════════════════
  (function ligar() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligar, 500); return; } if (E._mon316) return; E._mon316 = true;
    E.porQuadro.push((dt, view) => { try { quadroLOD(dt, view); } catch (e) { /* nunca derruba o laço */ } });
    /* andar interrompe o voo de câmera */
    window.addEventListener('keydown', (e) => { if (VOO && /^Key[WASD]$/.test(e.code)) { try { VOO.forEach((t) => t.stop()); } catch (er) { /* ignora */ } VOO = null; const V = window.View3D; if (V && V._sentado && V._sentado.voo316) V._sentado = null; if (V) V._gravityEnabled = true; } }, true);
  })();
  const DOCS = {
    coliseu: { r: 'Coliseu (Anfiteatro Flaviano, Roma, 70–80 d.C.): como foi construído e como está hoje.', u: 'Objeto grande: abra no Ver em 3D e use o 🎥 Voo do painel. De longe ele troca para versões mais simples (LOD) sem "pular" (transição por pontilhado); de perto as pedras ganham relevo (POM).', m: 'Elipse externa de 189 × 156 m, 48 m de altura (4 andares: 3 de arcadas com 80 arcos e meias-colunas toscanas, jônicas e coríntias + ático com pilastras e 40 janelas); arena de 83 × 48 m; travertino; capacidade estimada de 50 a 80 mil pessoas.', fontes: ['Parco archeologico del Colosseo: https://colosseo.it/en/area/the-colosseum/', 'World History Encyclopedia — Colosseum: https://www.worldhistory.org/Colosseum/'] },
    'torre-pisa': { r: 'Torre de Pisa (campanário da catedral de Pisa, 1173–1372) inclinada.', u: 'Use o 🎥 Voo do painel (aérea → close-up). Modelos: hoje (3,97°), em 1990 (~5,5°) e como projetada (reta).', m: '55,86 m no lado mais baixo e 56,67 m no mais alto; Ø externo de 15,48 m na base; 8 andares (térreo, 6 galerias e a cela dos sinos), 207 colunas, 7 sinos; mármore branco e cinza.', fontes: ['Opera della Primaziale Pisana — Torre: https://www.opapisa.it/en/the-square-of-miracles/the-tower/', 'Wikipedia — Leaning Tower of Pisa: https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa'] },
  };
  (function docs() { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { setTimeout(docs, 600); return; } Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; }); })();

  window.Monumentos316 = { antesDoPom: ANTES_POM, nanite318, PADRAO, opt, matRede, texRede, matPedra, texPedra, injetarPOM, clonarComDither, prepararLOD, INST, quadroLOD, voar, vooObjeto, paredeElipse, anelElipse, divisoesElipse, COL, PISA };
})();
