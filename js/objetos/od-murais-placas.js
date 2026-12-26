/* =====================================================================================================================
 * js/objetos/od-murais-placas.js — [253ª] MURAIS E PLACAS DE SINALIZAÇÃO com CONTEÚDO EDITÁVEL — tipos 'mural', 'placa-suspensa' e
 * 'quadro-sinalizacao'.
 *
 *   Mural ('mural')        quadro de avisos de parede. Medidas do usuário (foto do corredor): 122,5 cm de largura × 100,5 cm de altura × 1,5 cm
 *                          de espessura, a 96,5 cm do chão (parte de baixo), revestido de feltro verde dobrado nas bordas, sem moldura. O
 *                          revestimento é opcional: feltro (qualquer cor), cortiça, quadro branco, lousa verde, tecido/linho ou sem revestimento
 *                          (chapa de fibra/MDF); moldura opcional (nenhuma, alumínio ou madeira); e "vitrine" (quadro de avisos com porta de
 *                          vidro e fechadura — a porta abre com E/duplo clique).
 *   Placa suspensa ('placa-suspensa')  placa de sinalização direcional aérea (painel de sinalização suspensa). Medidas do usuário: 250,7 cm de
 *                          largura × 25,2 cm de altura × 25,4 cm de profundidade, 131,6 cm entre a parte de baixo e o chão — todas configuráveis.
 *                          Pelas fotos é um prisma de seção TRAPEZOIDAL invertida (quase triangular): duas faces escritas inclinadas (frente e
 *                          verso, viradas um pouco para baixo, para quem passa por baixo ler), face de cima plana de 25,4 cm, faixa estreita
 *                          embaixo (verde-claro) e tampas escuras nas pontas. Pendurada por uma haste de metal no meio, com o PIVÔ um pouco
 *                          acima do centro da seção: o giro é de pêndulo (o centro de massa fica abaixo do eixo), não de roda.
 *   Quadro de sinalização ('quadro-sinalizacao')  porta-cartaz de parede com mapa/informações. Medidas do usuário (com a moldura): 73 cm × 106 cm
 *                          × 1,5 cm, a 108,5 cm do chão (parte de baixo da moldura); moldura de 3 cm; uma segunda moldura (friso) de 0,5 cm,
 *                          0,8 cm mais funda, segura a placa fina de madeira com o cartaz (encaixada por trás do friso).
 *
 * CONTEÚDO DAS FACES (contrato com o editor de documentos, que grava o resultado numa imagem):
 *   obj.conteudo = { dataUrl: 'data:image/png;base64,...', resolucao: 1024, doc: {...} }  (na placa suspensa: obj.conteudo = frente,
 *   obj.conteudoVerso = verso; `doc` é do editor e é ignorado aqui). Com dataUrl, a face recebe uma textura de canvas com a imagem (cache por
 *   hash curto do dataUrl); sem dataUrl, um conteúdo padrão desenhado (parecido com o das fotos). No painel, "✏️ Editar conteúdo" chama
 *   EditorConteudo.abrir({ obj, face, largura, altura, salvar }). window.PlacasConteudo = { tipos, aplicarConteudo(engine, obj), faceDe(obj, face) }.
 *
 * Pesquisa (medidas/tipos): murais de feltro/cortiça/quadro branco do comércio em 60 × 40 até 200 × 120 cm (120 × 90 e 150 × 100 são os mais
 *   comuns), moldura de alumínio anodizado de ~2 cm ou de madeira de 4–5 cm (o caderno de especificações do DER-ES usa moldura de madeira de lei
 *   de 5,0 × 1,5 cm no quadro de avisos); porta-cartaz "clic" de alumínio com perfil de 25 mm (A1 = 59,4 × 84,1 cm); vitrine de avisos com porta
 *   de vidro e chave, 4–5 cm de profundidade; sinalização suspensa: NBR 9050 pede que elementos suspensos fiquem acima de 2,10 m (ou tenham piso
 *   tátil de alerta) — a medida de 131,6 cm do usuário fica como está (configurável).
 * ESTIMADO pelas fotos/pesquisa: na placa suspensa, base de baixo de 4 cm (trapézio), pivô 3 cm acima do centroide da seção, haste de Ø 16 mm com
 *   30 cm até o teto e flange de Ø 8 cm, tampas das pontas de 4 mm; no mural com moldura, perfil de alumínio de 2,2 cm e de madeira de 4 cm; na
 *   vitrine, 100 × 70 × 5 cm; no quadro de sinalização, a placa de madeira com o cartaz (1,5 mm) e os 4 parafusos dos cantos.
 * Convenções do ObjDet: frente = +z local, base em y = 0, x = largura. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TIPOS = ['mural', 'placa-suspensa', 'quadro-sinalizacao'];

  // ─────────────────────────── conteúdo: textura da imagem do editor (cache por hash) ───────────────────────────
  const CACHE = new Map();   /* chave → { tex, cv } (no máximo LIMITE; o mais antigo sai) */
  const LIMITE = 60;
  /** Hash curto (FNV-1a de 32 bits + comprimento) do dataUrl — chave do cache. */
  function hashCurto(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '_' + s.length.toString(36); }
  const temImagem = (ct) => !!(ct && typeof ct.dataUrl === 'string' && /^data:image\//.test(ct.dataUrl));
  /** Tamanho do canvas: largura = resolução (256–2048), altura na proporção da face (largura/altura úteis em metros). */
  function tamanho(res, larg, alt) {
    /* [253ª] até 4096 px (preset "Máxima" do editor de conteúdo) */
    let w = clamp(Math.round(num(res, 1024)), 256, 4096), h = Math.round(w * alt / Math.max(1e-4, larg));
    if (h > 4096) { w = Math.max(64, Math.round(w * 4096 / h)); h = 4096; }
    return [w, Math.max(16, h)];
  }
  function novaTex(T, cv) {
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    t.userData = { odCompartilhado: true }; return t;
  }
  function guardar(chave, ent) { CACHE.set(chave, ent); while (CACHE.size > LIMITE) { const k0 = CACHE.keys().next().value; const e0 = CACHE.get(k0); CACHE.delete(k0); try { e0.tex.dispose(); } catch (e) { /* ignora */ } } return ent; }
  /**
   * Textura de uma face: com dataUrl, a imagem do editor (fundo `fundo` por baixo, se a face for opaca); sem, o desenho padrão `padrao(g, w, h)`.
   * Retorna null quando não há imagem e não há desenho padrão (ex.: mural sem conteúdo de exemplo).
   */
  function texFace(T, ct, larg, alt, padrao, chavePadrao, fundo) {
    if (temImagem(ct)) {
      const [w, h] = tamanho(ct.resolucao, larg, alt), chave = 'img_' + hashCurto(ct.dataUrl) + '_' + w + 'x' + h + (fundo || '');
      const ja = CACHE.get(chave); if (ja) { CACHE.delete(chave); CACHE.set(chave, ja); return ja.tex; }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); }
      const ent = guardar(chave, { cv, tex: novaTex(T, cv) });
      /* a imagem carrega depois (assíncrona): desenha no MESMO canvas e marca a textura para reenviar (o material já tem o map desde o início) */
      const img = new Image();
      img.onload = () => { try { g.clearRect(0, 0, w, h); if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); } g.drawImage(img, 0, 0, w, h); ent.tex.needsUpdate = true; } catch (e) { /* ignora */ } };
      img.onerror = () => { try { g.fillStyle = '#c0392b'; g.font = 'bold ' + Math.round(h * 0.08) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('imagem inválida', w / 2, h / 2); ent.tex.needsUpdate = true; } catch (e) { /* ignora */ } };
      img.src = ct.dataUrl;
      return ent.tex;
    }
    if (!padrao) return null;
    const [w, h] = tamanho(1024, larg, alt), chave = 'pad_' + chavePadrao + '_' + w + 'x' + h;
    const ja = CACHE.get(chave); if (ja) return ja.tex;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; padrao(cv.getContext('2d'), w, h);
    return guardar(chave, { cv, tex: novaTex(T, cv) }).tex;
  }
  /* malha de face → como repintar (aplicarConteudo) */
  const FACES = new WeakMap();
  /**
   * Cria a malha de uma face de conteúdo (plano) e registra para repintura. opc: { face, larg, alt, padrao, chavePadrao, fundo, transparente }.
   * O material é próprio do objeto (descartado na reconstrução); a textura fica no cache.
   */
  function malhaFace(P, c, geo, x, y, z, opc) {
    const { T, K, obj } = c;
    const tex = texFace(T, obj[opc.face], opc.larg, opc.alt, opc.padrao, opc.chavePadrao, opc.fundo);
    if (!tex && !c.wf) return null;
    const mat = c.wf ? K.plastico(0xffffff) : new T.MeshStandardMaterial({ map: tex, roughness: opc.rough == null ? 0.6 : opc.rough, metalness: 0, transparent: !!opc.transparente, alphaTest: opc.transparente ? 0.02 : 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const m = P.add(geo, mat, x, y, z, { solta: true });
    if (m) { m.userData.placaFace = opc.face; m.userData.placaObjId = obj.id; m.castShadow = false; FACES.set(m, opc); }
    return m;
  }
  /** Repinta as faces de um objeto já construído (o editor chama depois de salvar/visualizar). */
  function aplicarConteudo(engine, obj) {
    if (!engine || !engine._group || !obj) return 0; const T = engine.THREE; let n = 0;
    engine._group.traverse((m) => {
      if (!m.isMesh || !m.userData || m.userData.placaObjId !== obj.id || !m.userData.placaFace) return;
      const opc = FACES.get(m); if (!opc || !m.material || !m.material.isMeshStandardMaterial) return;
      const tex = texFace(T, obj[opc.face], opc.larg, opc.alt, opc.padrao, opc.chavePadrao, opc.fundo);
      if (tex && m.material.map !== tex) { m.material.map = tex; m.material.needsUpdate = true; }
      m.visible = !!tex; n++;
    });
    return n;
  }

  // ─────────────────────────── utilidades de desenho (canvas) ───────────────────────────
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function texto(g, t, x, y, px, cor, peso, alinh, fonte) { g.fillStyle = cor; g.font = (peso || 'normal') + ' ' + Math.max(4, Math.round(px)) + 'px ' + (fonte || '"Segoe UI", Roboto, Arial, sans-serif'); g.textAlign = alinh || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function linhasTexto(g, x, y, w, n, passo, cor, alt, r) { g.fillStyle = cor; for (let i = 0; i < n; i++) g.fillRect(x, y + i * passo, w * (0.55 + r() * 0.45), alt); }
  /** Seta dentro de um quadrado: dir = 1 aponta para a esquerda (←), dir = −1 espelha (→). */
  function seta(g, cx, cy, tam, dir, cor) {
    g.save(); g.translate(cx, cy); g.scale(dir, 1); g.strokeStyle = cor; g.lineWidth = tam * 0.13; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(tam * 0.32, 0); g.lineTo(-tam * 0.3, 0); g.moveTo(-tam * 0.05, -tam * 0.26); g.lineTo(-tam * 0.32, 0); g.lineTo(-tam * 0.05, tam * 0.26); g.stroke(); g.restore();
  }

  // ═══════════════════════════════ MURAL ═══════════════════════════════
  const REVEST = { feltro: 'Feltro', cortica: 'Cortiça', branco: 'Quadro branco (fórmica/magnético)', lousa: 'Lousa verde (giz)', tecido: 'Tecido / linho', nenhum: 'Sem revestimento (chapa de fibra / MDF)' };
  const MOLDURAS = { nenhuma: 'Sem moldura (revestimento dobrado nas bordas)', aluminio: 'Alumínio anodizado (2,2 cm)', madeira: 'Madeira (4 cm)' };
  const PAD_MURAL = { revestimento: 'feltro', corFeltro: '#2f7a3d', moldura: 'nenhuma', vitrine: false, exemplo: true };
  const PAD_MODELO_MURAL = {
    feltro_verde: {},
    cortica_aluminio: { revestimento: 'cortica', moldura: 'aluminio' },
    feltro_azul_madeira: { revestimento: 'feltro', corFeltro: '#284c86', moldura: 'madeira' },
    branco_aluminio: { revestimento: 'branco', moldura: 'aluminio' },
    vitrine_vidro: { revestimento: 'feltro', corFeltro: '#7b1f2a', moldura: 'aluminio', vitrine: true },
  };
  const muralCfg = (o) => Object.assign({}, PAD_MURAL, PAD_MODELO_MURAL[(o && o.modelo) || 'feltro_verde'] || {}, (o && o.mural) || {});
  const hexCor = (s, d) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : d);
  function matRevest(K, s) {
    const T = K.T;
    if (s.revestimento === 'feltro' || s.revestimento === 'tecido') {
      const cc = hexCor(s.corFeltro, 0x2f7a3d), r = (cc >> 16) & 255, gg = (cc >> 8) & 255, b = cc & 255, tec = s.revestimento === 'tecido';
      if (tec) return K.tecido(cc);
      return K.textura('feltroMural_' + cc.toString(16), (g, w, h) => {
        g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h);
        const R = rnd(7); for (let i = 0; i < 5000; i++) { const k = (R() - 0.5) * 30; g.fillStyle = 'rgba(' + clamp(r + k, 0, 255) + ',' + clamp(gg + k, 0, 255) + ',' + clamp(b + k, 0, 255) + ',0.55)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.beginPath(); g.arc(R() * w, R() * h, 1.2, 0, Math.PI * 2); g.fill(); }   /* furinhos de alfinete */
      }, 256, 256, { roughness: 1, metalness: 0 });
    }
    if (s.revestimento === 'cortica') return K.textura('corticaMural', (g, w, h) => {
      g.fillStyle = '#b98a57'; g.fillRect(0, 0, w, h); const R = rnd(11);
      for (let i = 0; i < 2600; i++) { const k = R(); g.fillStyle = k < 0.45 ? 'rgba(120,80,40,0.55)' : k < 0.8 ? 'rgba(214,170,118,0.6)' : 'rgba(80,50,25,0.5)'; g.beginPath(); g.arc(R() * w, R() * h, 0.6 + R() * 2.2, 0, Math.PI * 2); g.fill(); }
    }, 256, 256, { roughness: 0.95, metalness: 0 });
    if (s.revestimento === 'branco') return K.brilho(0xf6f7f8);
    if (s.revestimento === 'lousa') return K.plastico(0x234d3b, 0.92);
    return K.madeira(0xd9c9a8, 'mdf');
  }
  /** Conteúdo de exemplo do mural (fundo transparente): cartazes amarelos, folhas A4 e recados presos com alfinetes, como na foto do corredor. */
  function padraoMural(g, w, h) {
    g.clearRect(0, 0, w, h); const R = rnd(253), u = w / 122.5;   /* u = pixels por cm */
    const papel = (x, y, pw, ph, cor, rot, tipo) => {
      g.save(); g.translate(x * u, y * u); g.rotate(rot);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-pw * u / 2 + 3, -ph * u / 2 + 4, pw * u, ph * u);   /* sombra */
      g.fillStyle = cor; g.fillRect(-pw * u / 2, -ph * u / 2, pw * u, ph * u);
      const x0 = -pw * u / 2 + pw * u * 0.1, ww = pw * u * 0.8;
      if (tipo === 'cartaz') {
        g.fillStyle = '#1f3d7a'; g.fillRect(x0, -ph * u / 2 + ph * u * 0.06, ww, ph * u * 0.1);
        texto(g, 'SEMINÁRIO', 0, -ph * u / 2 + ph * u * 0.11, ph * u * 0.06, '#fff', 'bold', 'center');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.fillStyle = 'rgba(40,40,40,0.75)'; g.fillRect(x0 + i * ww / 3 + 4, -ph * u / 2 + ph * u * (0.24 + j * 0.2), ww / 3 - 8, ph * u * 0.13); }
        linhasTexto(g, x0, ph * u * 0.36, ww, 3, ph * u * 0.04, 'rgba(30,30,30,0.7)', ph * u * 0.015, R);
      } else {
        g.fillStyle = 'rgba(25,25,25,0.85)'; g.fillRect(x0, -ph * u / 2 + ph * u * 0.07, ww * 0.6, ph * u * 0.035);
        linhasTexto(g, x0, -ph * u / 2 + ph * u * 0.16, ww, Math.floor(ph / 2.2), ph * u * 0.045, 'rgba(40,40,40,0.55)', Math.max(1.5, ph * u * 0.012), R);
      }
      g.restore();
      /* alfinete */
      g.fillStyle = ['#d62828', '#1e6fd9', '#f2c14e', '#2a9d8f'][Math.floor(R() * 4)]; g.beginPath(); g.arc(x * u, (y - ph / 2 + 1.5) * u, 0.9 * u, 0, Math.PI * 2); g.fill();
    };
    papel(17, 30, 21, 29.7, '#f4d93b', -0.02, 'cartaz'); papel(40, 30, 21, 29.7, '#f2dd4a', 0.015, 'cartaz');
    papel(62, 18, 15, 21, '#fafaf5', 0.01); papel(80, 22, 13, 18.5, '#f7f7f2', -0.03); papel(98, 26, 18, 25, '#ffffff', 0.02);
    papel(16, 64, 9, 12, '#f8f1d8', 0.04); papel(30, 66, 12, 17, '#fbfbf7', -0.02); papel(61, 50, 10, 21, '#f2f2ee', 0.0); papel(48, 74, 14, 10, '#fdfbe8', 0.03);
  }
  function mural(P, c) {
    const { K, T, W, H, D, obj } = c, s = muralCfg(obj), sup = matRevest(K, s);
    const alu = K.pintado(0xc4c8cc), mad = K.madeira(0x6b4426);
    const f = s.moldura === 'aluminio' ? 0.022 : s.moldura === 'madeira' ? 0.04 : 0;
    const mold = s.moldura === 'madeira' ? mad : alu;
    let zSup, aw, ah;   /* face do revestimento e área útil (conteúdo) */
    if (s.vitrine && !f) {
      /* [274ª] "com a opção 'Quadro de avisos com porta de vidro', ao colocar 'Sem moldura', acaba ficando como 'Alumínio anodizado'": antes a
         vitrine forçava a moldura de 2,2 cm. Agora, SEM MOLDURA: painel revestido (o feltro dá a volta nas bordas) e porta de VIDRO TEMPERADO
         sem caixilho (6 mm, bordas lapidadas) presa por 2 dobradiças de pinça cromadas à esquerda, afastada do painel por espaçadores
         cromados nos cantos, com a fechadura de vidro do lado direito */
      const ev = 0.006, ep = 0.015, gap = Math.max(0.012, D - ep - ev - 0.004);
      P.caixa(W, H, ep, 0, H / 2, -D / 2 + ep / 2, sup, { r: 0.004, chanfro: 0.003 });
      zSup = -D / 2 + ep; aw = W - 0.01; ah = H - 0.01;
      const cro = K.cromo(), zv = zSup + gap;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => P.cilDeitado(0.007, gap, 'z', sx * (W / 2 - 0.04), H / 2 + sy * (H / 2 - 0.04), zSup + gap / 2, cro));   /* espaçadores */
      P.sub(-W / 2 + 0.002, 0, zv, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.75 } }, (Q) => {
        Q.caixa(W - 0.004, H - 0.004, ev, W / 2 - 0.002, H / 2, ev / 2, K.vidro(0xdfeef4, 0.16));
        [H * 0.18, H * 0.82].forEach((y) => { Q.caixa(0.05, 0.04, ev + 0.008, 0.02, y, ev / 2, cro); Q.cilDeitado(0.006, 0.016, 'z', 0.02, y, -0.008, cro); });   /* dobradiças de pinça */
        Q.caixa(0.035, 0.05, ev + 0.008, W - 0.025, H / 2, ev / 2, cro); Q.cilDeitado(0.008, 0.006, 'z', W - 0.025, H / 2, ev + 0.006, cro);   /* fechadura de vidro */
      });
    } else if (s.vitrine) {
      /* VITRINE: caixa de moldura (fundo com o revestimento) + porta de vidro na frente (dobradiça à esquerda) */
      const fv = Math.max(0.02, f || 0.022), ep = 0.014, Dc = D - ep;
      [[0, H - fv / 2, W, fv], [0, fv / 2, W, fv]].forEach(([x, y, w, h]) => P.caixa(w, h, Dc, x, y, -D / 2 + Dc / 2, mold, { tinta: true }));
      [-1, 1].forEach((sx) => P.caixa(fv, H - 2 * fv, Dc, sx * (W / 2 - fv / 2), H / 2, -D / 2 + Dc / 2, mold, { tinta: true }));
      const esp = 0.012; P.caixa(W - 2 * fv + 0.008, H - 2 * fv + 0.008, esp, 0, H / 2, -D / 2 + 0.001 + esp / 2, sup);
      zSup = -D / 2 + 0.001 + esp; aw = W - 2 * fv; ah = H - 2 * fv;
      const fp = 0.03;
      P.sub(-W / 2, 0, D / 2 - ep, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.75 } }, (Q) => {
        [[W / 2, H - fp / 2, W, fp], [W / 2, fp / 2, W, fp]].forEach(([x, y, w, h]) => Q.caixa(w, h, ep, x, y, ep / 2, mold, { tinta: true }));
        [fp / 2, W - fp / 2].forEach((x) => Q.caixa(fp, H - 2 * fp, ep, x, H / 2, ep / 2, mold, { tinta: true }));
        Q.caixa(W - 2 * fp + 0.006, H - 2 * fp + 0.006, 0.004, W / 2, H / 2, ep / 2, K.vidro(0xdfeef4, 0.18));
        Q.cilDeitado(0.009, 0.006, 'z', W - fp / 2, H / 2, ep + 0.002, K.cromo());   /* fechadura */
        Q.caixa(0.006, 0.05, 0.004, W - fp / 2, H / 2 - 0.04, ep + 0.001, K.cromo());   /* puxador */
      });
    } else if (f > 0) {
      [[0, H - f / 2, W, f], [0, f / 2, W, f]].forEach(([x, y, w, h]) => P.caixa(w, h, D, x, y, 0, mold, { tinta: true, r: s.moldura === 'aluminio' ? 0.003 : 0.002 }));
      [-1, 1].forEach((sx) => P.caixa(f, H - 2 * f, D, sx * (W / 2 - f / 2), H / 2, 0, mold, { tinta: true }));
      const esp = D - 0.006 - 0.001;   /* chapa 6 mm mais funda que a moldura; 1 mm afastada do fundo (sem faces coplanares atrás) */
      P.caixa(W - 2 * f + 0.01, H - 2 * f + 0.01, esp, 0, H / 2, -D / 2 + 0.001 + esp / 2, sup);
      zSup = D / 2 - 0.006; aw = W - 2 * f; ah = H - 2 * f;
      if (s.revestimento === 'branco') { P.caixa(W * 0.4, 0.012, 0.05, 0, -0.006, D / 2 + 0.02, mold); }   /* calha para pincéis */
    } else {
      /* sem moldura: chapa inteira revestida (o feltro dá a volta nas bordas) */
      P.caixa(W, H, D, 0, H / 2, 0, sup, { r: 0.004, chanfro: 0.003 });
      zSup = D / 2; aw = W - 0.01; ah = H - 0.01;
    }
    /* conteúdo (imagem do editor ou recados de exemplo), 2 mm à frente do revestimento */
    const temPad = s.exemplo !== false && !['branco', 'lousa'].includes(s.revestimento);
    malhaFace(P, c, new T.PlaneGeometry(aw, ah), 0, H / 2, zSup + 0.002, { face: 'conteudo', larg: aw, alt: ah, padrao: temPad ? padraoMural : null, chavePadrao: 'mural', transparente: true, rough: 0.85 });
  }
  /** Área útil do mural (para o editor dimensionar a folha). */
  function faceMural(obj) {
    const m = window.ObjDet.REG.mural, md = m && m.modelos[obj.modelo] || m.modelos[m.padrao], s = muralCfg(obj), W = num(obj.largura, md.w), H = num(obj.altura, md.h);
    const f = s.moldura === 'aluminio' ? 0.022 : s.moldura === 'madeira' ? 0.04 : 0;   /* [274ª] a vitrine também pode ficar sem moldura */
    return f ? { largura: W - 2 * f, altura: H - 2 * f } : { largura: W - 0.01, altura: H - 0.01 };
  }

  // ═══════════════════════════════ PLACA SUSPENSA ═══════════════════════════════
  const FIXACOES = { central: 'Haste central (do teto ao pivô, no meio do comprimento)', pontas: 'Eixo nas pontas (suportes nas duas tampas)' };
  const PAD_PLACA = { alturaPainel: 0.252, base: 0.04, pivo: 0.03, giro: 0, fixacao: 'central', corFaixa: '#a6d36a' };
  const placaCfg = (o) => Object.assign({}, PAD_PLACA, (o && o.placaSusp) || {});
  /** Geometria da seção (trapézio invertido): alturas e larguras. */
  function secaoPlaca(obj, W, H, D) {
    const s = placaCfg(obj), h = clamp(num(s.alturaPainel, 0.252), 0.05, Math.max(0.05, H - 0.02)), b = D, a = clamp(num(s.base, 0.04), 0, b * 0.95);
    const yc = h * (a + 2 * b) / (3 * (a + b) || 1);                     /* centroide da seção, medido de baixo */
    const yP = clamp(yc + num(s.pivo, 0.03), 0.01, h - 0.012);           /* pivô (um pouco acima do centro) */
    const tc = 0.004, folga = s.fixacao === 'pontas' ? 0.03 : 0, L = Math.max(0.1, W - 2 * tc - 2 * folga);
    const sl = Math.hypot((b - a) / 2, h), fi = Math.atan2((b - a) / 2, h);
    return { s, h, a, b, yc, yP, tc, folga, L, sl, fi };
  }
  function padraoPlaca(verso) {
    return (g, w, h) => {
      g.fillStyle = '#3f8f2f'; g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const m = h * 0.07; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = Math.max(2, h * 0.025); g.strokeRect(m, m, w - 2 * m, h - 2 * m);   /* filete branco */
      const q = h - 2 * m, xq = verso ? w - m - q : m;                     /* quadrado escuro com a seta */
      g.fillStyle = '#1d2a22'; g.fillRect(xq, m, q, q); seta(g, xq + q / 2, h / 2, q * 0.8, verso ? -1 : 1, '#ffffff');   /* frente: ←; verso: → (mesmo sentido no espaço) */
      const x0 = verso ? m * 2.2 : xq + q + m * 1.6;
      texto(g, 'INSTITUTO DE FÍSICA', x0, h * 0.36, h * 0.3, '#ffffff', '600');
      texto(g, 'Setor de Eletrônica - Setor de Informática - Gabinetes', x0, h * 0.71, h * 0.17, '#f3f7ef', 'normal');
      texto(g, '43 132 - L2', verso ? xq - m * 1.6 : w - m * 2.2, h * 0.5, h * 0.36, '#ffffff', '600', 'right');
    };
  }
  function placaSuspensa(P, c) {
    const { K, T, W, H, D, obj } = c, S = secaoPlaca(obj, W, H, D), { h, a, b, yP, tc, L, sl, fi, s } = S;
    const corpo = K.pintado(0x3f8f2f), topoM = K.pintado(0x37792a), faixa = K.pintado(hexCor(s.corFaixa, 0xa6d36a)), tampa = K.plastico(0x232624, 0.6), metal = K.metal(0x9aa0a6, 0.4);
    const giro = clamp(num(s.giro, 0), -60, 60) * Math.PI / 180;
    P.sub(0, yP, 0, { rx: giro }, (Q) => {
      const yb = -yP, yt = h - yP;
      /* faces escritas (frente +z e verso −z), inclinadas: viradas um pouco para baixo */
      const gF = new T.PlaneGeometry(L, sl); gF.rotateX(fi);
      malhaFace(Q, c, gF, 0, (yb + yt) / 2, (a + b) / 4, { face: 'conteudo', larg: L, alt: sl, padrao: padraoPlaca(false), chavePadrao: 'placaF', fundo: '#ffffff', rough: 0.5 });
      const gV = new T.PlaneGeometry(L, sl); gV.rotateX(fi); gV.rotateY(Math.PI);
      malhaFace(Q, c, gV, 0, (yb + yt) / 2, -(a + b) / 4, { face: 'conteudoVerso', larg: L, alt: sl, padrao: padraoPlaca(true), chavePadrao: 'placaV', fundo: '#ffffff', rough: 0.5 });
      /* face de cima e faixa de baixo (casca fechada com as tampas: cada face uma vez, sem sobreposição) */
      Q.add(new T.PlaneGeometry(L, b).rotateX(-Math.PI / 2), topoM, 0, yt, 0, { tinta: true });
      if (a > 0.002) Q.add(new T.PlaneGeometry(L, a).rotateX(Math.PI / 2), faixa, 0, yb, 0);
      /* tampas das pontas (trapézio 1,5 mm maior que a seção) */
      const sh = new T.Shape(), o = 0.0015; sh.moveTo(-(a / 2 + o), yb - o); sh.lineTo(a / 2 + o, yb - o); sh.lineTo(b / 2 + o, yt + o); sh.lineTo(-(b / 2 + o), yt + o); sh.closePath();
      [-1, 1].forEach((sx) => Q.extrudar(sh, tc, sx * (L / 2 + tc / 2), 0, 0, tampa, { ry: Math.PI / 2 }));
      /* pino do pivô (eixo x) */
      if (s.fixacao === 'pontas') Q.cilDeitado(0.008, L + 2 * tc + 2 * S.folga, 'x', 0, 0, 0, metal);
      else { Q.cilDeitado(0.008, 0.1, 'x', 0, 0, 0, metal); Q.caixa(0.05, 0.006, 0.05, 0, yt - 0.004, 0, metal); }   /* pino + reforço interno sob a face de cima */
    });
    /* haste(s) até o teto (fixas — a placa gira em volta do pino) */
    const yTeto = H, hast = Math.max(0.02, yTeto - yP);
    if (s.fixacao === 'pontas') {
      [-1, 1].forEach((sx) => {
        const x = sx * (W / 2 - S.folga / 2);
        P.caixa(0.006, hast, 0.03, x, yP + hast / 2, 0, metal);                       /* barra chata do suporte */
        P.caixa(0.05, 0.006, 0.06, x, yTeto - 0.003, 0, metal);                         /* chapa no teto */
      });
    } else {
      P.cil(0.008, 0.008, hast, 0, yP + hast / 2, 0, metal, { seg: 12 });
      P.cil(0.04, 0.04, 0.008, 0, yTeto - 0.004, 0, metal, { seg: 20 });             /* flange no teto */
    }
  }
  function facePlaca(obj, face) {
    const m = window.ObjDet.REG['placa-suspensa'], md = m.modelos[obj.modelo] || m.modelos[m.padrao];
    const S = secaoPlaca(obj, num(obj.largura, md.w), num(obj.altura, md.h), num(obj.profundidade, md.d));
    void face; return { largura: S.L, altura: S.sl };
  }

  // ═══════════════════════════════ QUADRO DE SINALIZAÇÃO ═══════════════════════════════
  const PAD_QS = { moldura: 0.03, friso: 0.005, profFriso: 0.008 };
  const qsCfg = (o) => Object.assign({}, PAD_QS, (o && o.quadroSin) || {});
  function medQS(obj, W, H, D) {
    const s = qsCfg(obj), f = clamp(num(s.moldura, 0.03), 0.005, Math.min(W, H) / 3), l = clamp(num(s.friso, 0.005), 0, 0.05), r = clamp(num(s.profFriso, 0.008), 0.001, D - 0.004);
    return { s, f, l, r, aw: Math.max(0.02, W - 2 * f - 2 * l), ah: Math.max(0.02, H - 2 * f - 2 * l) };
  }
  /** Mapa/informações de exemplo (parecido com o da foto: faixa azul, área verde-limão com a planta do andar, faixa azul com o mapa do campus). */
  function padraoQuadro(g, w, h) {
    const R = rnd(43132), AZ = '#17506f', LI = '#b5cf4c';
    g.fillStyle = '#f4f6f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = AZ; g.fillRect(0, 0, w, h * 0.075);
    g.fillStyle = '#e8eef2'; g.fillRect(w * 0.04, h * 0.014, h * 0.047, h * 0.047); g.fillStyle = AZ; g.fillRect(w * 0.04 + h * 0.012, h * 0.026, h * 0.023, h * 0.023);
    texto(g, 'INSTITUTO DE FÍSICA', w * 0.96, h * 0.038, h * 0.032, '#ffffff', 'bold', 'right');
    g.fillStyle = '#123f59'; g.fillRect(0, h * 0.075, w, h * 0.05);
    texto(g, 'SETOR 1 - Prédio 43 132 - Andar L2', w * 0.05, h * 0.1, h * 0.026, '#ffffff', '600');
    g.fillStyle = LI; g.fillRect(0, h * 0.125, w, h * 0.53);
    ['Setor de Eletrônica', 'Setor de Informática', 'Laboratórios de Ensino Avançado', 'Secretaria de Física Experimental', 'Salas de Professores'].forEach((t, i) => texto(g, t, w * 0.05, h * (0.16 + i * 0.032 + (i > 1 ? 0.012 : 0) + (i > 2 ? 0.012 : 0)), h * 0.02, '#1c3a2a', 'normal'));
    /* planta do andar: fileira de salas brancas com números */
    const y0 = h * 0.39, sw = w * 0.9 / 12;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { if (R() < 0.12) continue; const x = w * 0.05 + i * sw, y = y0 + k * h * 0.085; g.fillStyle = '#ffffff'; g.fillRect(x + 2, y, sw - 4, h * 0.055); g.fillStyle = '#7a8a5a'; g.fillRect(x + sw * 0.25, y + h * 0.02, sw * 0.5, h * 0.012); }
    g.fillStyle = '#ffffff'; g.fillRect(w * 0.05, y0 + h * 0.06, w * 0.9, h * 0.02);   /* corredor */
    g.fillStyle = '#d7263d'; g.beginPath(); g.arc(w * 0.82, y0 + h * 0.07, h * 0.012, 0, Math.PI * 2); g.fill();      /* você está aqui */
    texto(g, 'você está aqui', w * 0.8, y0 + h * 0.2, h * 0.016, '#7a1020', 'bold', 'right');
    g.fillStyle = AZ; g.fillRect(0, h * 0.655, w, h * 0.345);
    for (let i = 0; i < 9; i++) { texto(g, (i + 1) + '.', w * 0.05, h * (0.69 + i * 0.03), h * 0.015, '#d8e6ee', 'bold'); g.fillStyle = 'rgba(220,235,240,0.6)'; g.fillRect(w * 0.09, h * (0.686 + i * 0.03), w * (0.18 + R() * 0.22), h * 0.008); }
    /* mapa do campus */
    const mx = w * 0.56, my = h * 0.68, mw = w * 0.4, mh = h * 0.29; g.fillStyle = '#e9efe6'; g.fillRect(mx, my, mw, mh);
    g.fillStyle = '#9fd3c7'; g.fillRect(mx + mw * 0.78, my, mw * 0.22, mh);
    for (let i = 0; i < 26; i++) { g.fillStyle = R() < 0.25 ? '#2f5d8a' : '#c9c39a'; g.fillRect(mx + R() * mw * 0.72, my + R() * mh * 0.92, mw * (0.04 + R() * 0.07), mh * (0.03 + R() * 0.05)); }
    g.strokeStyle = '#d7263d'; g.lineWidth = Math.max(2, w * 0.004); g.beginPath(); g.moveTo(mx + mw * 0.7, my + mh * 0.3); g.lineTo(mx + mw * 0.45, my + mh * 0.5); g.stroke();
  }
  function quadroSinalizacao(P, c) {
    const { K, T, W, H, D, obj } = c, Q = medQS(obj, W, H, D), { f, l, r, aw, ah } = Q;
    const mold = K.pintado(0xe4e6e2), friso = K.pintado(0xd5d8d4), placa = K.madeira(0xcbb38a, 'mdf'), paraf = K.metal(0xb8bcc0, 0.35);
    /* moldura externa (3 cm × profundidade toda) */
    [[0, H - f / 2, W, f], [0, f / 2, W, f]].forEach(([x, y, w, h]) => P.caixa(w, h, D, x, y, 0, mold, { tinta: true, r: 0.002 }));
    [-1, 1].forEach((sx) => P.caixa(f, H - 2 * f, D, sx * (W / 2 - f / 2), H / 2, 0, mold, { tinta: true }));
    /* friso interno (segunda moldura): 0,8 cm mais fundo que a face da moldura, 2 mm de chapa */
    const zf = D / 2 - r, ef = 0.002;
    if (l > 0.0005) {
      [[0, H - f - l / 2, W - 2 * f, l], [0, f + l / 2, W - 2 * f, l]].forEach(([x, y, w, h]) => P.caixa(w, h, ef, x, y, zf - ef / 2, friso, { tinta: true }));
      [-1, 1].forEach((sx) => P.caixa(l, H - 2 * f - 2 * l, ef, sx * (W / 2 - f - l / 2), H / 2, zf - ef / 2, friso, { tinta: true }));
    }
    /* placa fina de madeira encaixada atrás do friso, com o cartaz (a face do cartaz fica 1 mm atrás do friso; a chapa, 1,5 mm atrás do cartaz) */
    const zc = zf - ef - 0.001, zpF = zc - 0.0015, zpB = -D / 2 + 0.001;
    if (zpF - zpB > 0.0005) P.caixa(W - 2 * f + 0.004, H - 2 * f + 0.004, zpF - zpB, 0, H / 2, (zpF + zpB) / 2, placa);
    malhaFace(P, c, new T.PlaneGeometry(aw + 0.004, ah + 0.004), 0, H / 2, zc, { face: 'conteudo', larg: aw, alt: ah, padrao: padraoQuadro, chavePadrao: 'quadroSin', fundo: '#ffffff', rough: 0.55 });
    /* 4 parafusos nos cantos da moldura */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => P.cil(0.0045, 0.0045, 0.003, sx * (W / 2 - f / 2), H / 2 + sy * (H / 2 - f / 2), D / 2 + 0.0005, paraf, { rx: Math.PI / 2, seg: 12 })));
  }
  function faceQuadro(obj) {
    const m = window.ObjDet.REG['quadro-sinalizacao'], md = m.modelos[obj.modelo] || m.modelos[m.padrao];
    const Q = medQS(obj, num(obj.largura, md.w), num(obj.altura, md.h), num(obj.profundidade, md.d)); return { largura: Q.aw, altura: Q.ah };
  }

  // ─────────────────────────── painel (comum) ───────────────────────────
  const campoN = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const selN = (rot, id, mapa, v, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + Object.keys(mapa).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + mapa[k] + '</option>').join('') + '</select></label>';
  const chk = (rot, id, v, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + (tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (v ? ' checked' : '') + '><span>' + rot + '</span></label>';
  const cm1 = (v) => Math.round(v * 1000) / 10;
  const cmTxt = (v) => String(cm1(v)).replace('.', ',');
  const elevDe = (obj, m) => (typeof obj.elevacao === 'number' ? obj.elevacao : (m && m.y0) || 0);
  function modeloAtual(obj) { const d = window.ObjDet.REG[obj.tipo]; return d && (d.modelos[obj.modelo] || d.modelos[d.padrao]); }
  /** Botões de conteúdo (uma linha por face). */
  function htmlConteudo(obj, faces) {
    return '<div class="map-panel-field" style="flex-direction:column;align-items:stretch;gap:4px">' + faces.map(([face, rot]) =>
      '<div style="display:flex;gap:6px;align-items:center"><button type="button" class="btn btn-sm" data-placa-editar="' + face + '" title="Abre o editor de documentos (texto, planilha, formas, imagem) para o conteúdo desta face">✏️ Editar conteúdo' + (rot ? ' (' + rot + ')' : '') + '</button>'
      + (temImagem(obj[face]) ? '<button type="button" class="btn btn-sm" data-placa-limpar="' + face + '" title="Remove a imagem e volta ao conteúdo padrão">↺ Padrão</button>' : '') + '</div>').join('')
      + '<div class="placa-aviso" style="font-size:11px;opacity:.8;display:none"></div></div>';
  }
  function wireConteudo(panel, obj, salvar, dims) {
    panel.querySelectorAll('[data-placa-editar]').forEach((bt) => bt.addEventListener('click', () => {
      const face = bt.getAttribute('data-placa-editar'), d = dims(obj, face);
      const E = window.EditorConteudo;
      if (E && typeof E.abrir === 'function') { E.abrir({ obj, face, largura: d.largura, altura: d.altura, salvar: (conteudo) => salvar({ [face]: conteudo }) }); return; }
      const av = panel.querySelector('.placa-aviso'); if (av) { av.textContent = 'O editor de conteúdo não está disponível nesta versão (área útil: ' + cmTxt(d.largura) + ' × ' + cmTxt(d.altura) + ' cm).'; av.style.display = 'block'; }
      else alert('O editor de conteúdo não está disponível nesta versão.');
    }));
    panel.querySelectorAll('[data-placa-limpar]').forEach((bt) => bt.addEventListener('click', () => salvar({ [bt.getAttribute('data-placa-limpar')]: null })));
  }
  const ligarNum = (panel, id, fn) => { const el = panel.querySelector('#' + id); if (!el) return; ['change'].forEach((ev) => el.addEventListener(ev, () => { const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); })); };

  // ─────────────────────────── registros ───────────────────────────
  function reg(tipo, rotulo, cat, cor, icone, def) {
    registrar(tipo, Object.assign({ rotulo }, def));
    const d = window.ObjDet.REG[tipo], m0 = d.modelos[d.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo, categoria: cat, especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: cor }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, d);
  }

  reg('mural', 'Mural / quadro de avisos (feltro, cortiça, quadro branco, vitrine)', 'mobiliario', 0x2f7a3d, '<rect x="3" y="4" width="18" height="14" rx="1"/><path d="M6 7h5v6H6zM13 7h5M13 10h5M13 13h3"/>', {
    padrao: 'feltro_verde', semEmpilhar: true,
    modelos: {
      feltro_verde: { rotulo: 'Mural de feltro verde 122,5 × 100,5 cm, sem moldura (feltro dobrado nas bordas)', info: 'Espessura 1,5 cm; parte de baixo a 96,5 cm do chão', w: 1.225, d: 0.015, h: 1.005, y0: 0.965, build: mural },
      cortica_aluminio: { rotulo: 'Quadro de cortiça 120 × 90 cm, moldura de alumínio', info: 'Perfil de alumínio anodizado de 2,2 cm', w: 1.2, d: 0.02, h: 0.9, y0: 1.0, build: mural },
      feltro_azul_madeira: { rotulo: 'Mural de feltro azul 150 × 100 cm, moldura de madeira', info: 'Moldura de 4 cm', w: 1.5, d: 0.025, h: 1.0, y0: 0.95, build: mural },
      branco_aluminio: { rotulo: 'Quadro branco magnético 120 × 90 cm, moldura de alumínio e calha', w: 1.2, d: 0.02, h: 0.9, y0: 0.95, build: mural },
      vitrine_vidro: { rotulo: 'Quadro de avisos com porta de vidro (vitrine com fechadura) 100 × 70 cm, fundo de feltro', info: 'A porta abre (E ou duplo clique); 5 cm de profundidade', w: 1.0, d: 0.05, h: 0.7, y0: 1.1, build: mural },
    },
    painelExtra: (obj) => {
      const s = muralCfg(obj), m = modeloAtual(obj), cores = s.revestimento === 'feltro' || s.revestimento === 'tecido';
      return '<div class="map-panel-section"><div class="map-panel-section-title">📌 Mural</div>'
        + selN('Revestimento', 'mu-rev', REVEST, s.revestimento, 'O da foto é feltro verde; o revestimento é opcional')
        + (cores ? '<label class="map-panel-field"><span>Cor do ' + (s.revestimento === 'tecido' ? 'tecido' : 'feltro') + '</span><input type="color" id="mu-cor" value="' + (/^#[0-9a-f]{6}$/i.test(s.corFeltro) ? s.corFeltro : '#2f7a3d') + '"></label>' : '')
        + selN('Moldura', 'mu-mold', MOLDURAS, s.moldura, 'Sem moldura: o revestimento dá a volta nas bordas da chapa')
        + chk('Porta de vidro (vitrine com fechadura)', 'mu-vit', !!s.vitrine, 'Caixa com porta de vidro na frente; a porta abre com E ou duplo clique')
        + chk('Recados de exemplo (sem conteúdo próprio)', 'mu-ex', s.exemplo !== false, 'Mostra cartazes e folhas de exemplo enquanto não houver conteúdo editado')
        + campoN('Do chão até a parte de baixo (cm)', 'mu-elev', cm1(elevDe(obj, m)), ' min="0" step="0.5"')
        + htmlConteudo(obj, [['conteudo', '']]) + '</div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p) => salvar({ mural: Object.assign({}, (obj && obj.mural) || {}, p) });
      const on = (id, ev, fn) => { const el = panel.querySelector('#' + id); if (el) el.addEventListener(ev, () => fn(el)); };
      on('mu-rev', 'change', (e) => up({ revestimento: e.value }));
      on('mu-cor', 'change', (e) => up({ corFeltro: e.value }));
      on('mu-mold', 'change', (e) => up({ moldura: e.value }));
      on('mu-vit', 'change', (e) => up({ vitrine: e.checked }));   /* [274ª] a vitrine pode ficar sem moldura (vidro temperado sem caixilho) */
      on('mu-ex', 'change', (e) => up({ exemplo: e.checked }));
      ligarNum(panel, 'mu-elev', (v) => salvar({ elevacao: Math.max(0, v / 100), semY0: true }));
      wireConteudo(panel, obj, salvar, faceMural);
    },
  });

  reg('placa-suspensa', 'Placa de sinalização suspensa (painel direcional aéreo)', 'estrutura', 0x3f8f2f, '<path d="M3 8h18l-2 7H5z"/><path d="M12 2v6"/><path d="M9 11.5H6.5l1.5-1.5M6.5 11.5l1.5 1.5"/>', {
    padrao: 'prisma_250', semEmpilhar: true,
    modelos: {
      prisma_250: { rotulo: 'Placa suspensa em prisma 250,7 × 25,2 × 25,4 cm, duas faces escritas, haste central com pivô', info: 'Base a 131,6 cm do chão; gira como pêndulo (pivô acima do centro)', w: 2.507, d: 0.254, h: 0.252 + 0.3, y0: 1.316, build: placaSuspensa },
      prisma_150: { rotulo: 'Placa suspensa em prisma 150 × 20 × 20 cm (corredor)', w: 1.5, d: 0.2, h: 0.2 + 0.25, y0: 2.2, build: placaSuspensa },
    },
    painelExtra: (obj) => {
      const m = modeloAtual(obj), W = num(obj.largura, m.w), H = num(obj.altura, m.h), D = num(obj.profundidade, m.d), S = secaoPlaca(obj, W, H, D), s = S.s;
      return '<div class="map-panel-section"><div class="map-panel-section-title">🪧 Placa suspensa</div>'
        + campoN('Altura da placa (cm)', 'ps-alt', cm1(S.h), ' min="5" step="0.1"', 'Altura da seção (de cima até a faixa de baixo). A largura e a profundidade são as da Forma.')
        + campoN('Faixa de baixo (cm)', 'ps-base', cm1(S.a), ' min="0" step="0.1"', '0 = seção triangular; maior = trapézio')
        + campoN('Pivô acima do centro (cm)', 'ps-piv', cm1(num(s.pivo, 0.03)), ' step="0.1"', 'Distância do eixo de giro acima do centro da seção: positivo = gira como pêndulo')
        + campoN('Giro (graus)', 'ps-giro', num(s.giro, 0), ' min="-60" max="60" step="1"', 'Inclinação da placa em volta do pivô')
        + selN('Fixação', 'ps-fix', FIXACOES, s.fixacao)
        + campoN('Haste até o teto (cm)', 'ps-haste', cm1(Math.max(0.02, H - S.yP)), ' min="2" step="0.5"', 'Comprimento da haste, do pivô até o teto')
        + campoN('Do chão até a parte de baixo (cm)', 'ps-elev', cm1(elevDe(obj, m)), ' min="0" step="0.5"', 'NBR 9050: elementos suspensos acima de 2,10 m (ou com piso tátil de alerta)')
        + htmlConteudo(obj, [['conteudo', 'frente'], ['conteudoVerso', 'verso']]) + '</div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const m = modeloAtual(obj), dims = () => { const W = num(obj.largura, m.w), H = num(obj.altura, m.h), D = num(obj.profundidade, m.d); return { W, H, D, S: secaoPlaca(obj, W, H, D) }; };
      const up = (p, extra) => salvar(Object.assign({ placaSusp: Object.assign({}, (obj && obj.placaSusp) || {}, p) }, extra || {}));
      /* mudar a altura da placa mantém o comprimento da haste (a altura do objeto = placa + haste) */
      ligarNum(panel, 'ps-alt', (v) => { const { H, S } = dims(), haste = H - S.yP, h = Math.max(0.05, v / 100); const o2 = Object.assign({}, obj, { placaSusp: Object.assign({}, placaCfg(obj), { alturaPainel: h }) }); const S2 = secaoPlaca(o2, 99, 99, num(obj.profundidade, m.d)); up({ alturaPainel: h }, { altura: +(S2.yP + haste).toFixed(4) }); });
      ligarNum(panel, 'ps-base', (v) => up({ base: Math.max(0, v / 100) }));
      ligarNum(panel, 'ps-piv', (v) => up({ pivo: v / 100 }));
      ligarNum(panel, 'ps-giro', (v) => up({ giro: clamp(v, -60, 60) }));
      ligarNum(panel, 'ps-haste', (v) => { const { S } = dims(); salvar({ altura: +(S.yP + Math.max(0.02, v / 100)).toFixed(4) }); });
      ligarNum(panel, 'ps-elev', (v) => salvar({ elevacao: Math.max(0, v / 100), semY0: true }));
      const fx = panel.querySelector('#ps-fix'); if (fx) fx.addEventListener('change', () => up({ fixacao: fx.value }));
      wireConteudo(panel, obj, salvar, facePlaca);
    },
  });

  reg('quadro-sinalizacao', 'Quadro de sinalização (mapa e informações, porta-cartaz de parede)', 'estrutura', 0x17506f, '<rect x="5" y="2" width="14" height="20" rx="1"/><rect x="7.5" y="4.5" width="9" height="15"/><path d="M7.5 8h9M9 14h3"/>', {
    padrao: 'moldura_73x106', semEmpilhar: true,
    modelos: {
      moldura_73x106: { rotulo: 'Quadro de sinalização 73 × 106 cm, moldura de 3 cm e friso de 0,5 cm (placa de madeira com o cartaz)', info: 'Espessura 1,5 cm; friso 0,8 cm mais fundo; parte de baixo a 108,5 cm do chão', w: 0.73, d: 0.015, h: 1.06, y0: 1.085, build: quadroSinalizacao },
      a1_clic: { rotulo: 'Porta-cartaz de alumínio A1 (59,4 × 84,1 cm), perfil de 2,5 cm', w: 0.594 + 0.05, d: 0.014, h: 0.841 + 0.05, y0: 1.1, build: quadroSinalizacao },
    },
    painelExtra: (obj) => {
      const m = modeloAtual(obj), Q = medQS(obj, num(obj.largura, m.w), num(obj.altura, m.h), num(obj.profundidade, m.d));
      return '<div class="map-panel-section"><div class="map-panel-section-title">🗺️ Quadro de sinalização</div>'
        + campoN('Largura da moldura (cm)', 'qs-mold', cm1(Q.f), ' min="0.5" step="0.1"')
        + campoN('Largura do friso interno (cm)', 'qs-friso', cm1(Q.l), ' min="0" step="0.1"', 'Segunda moldura, que segura a placa de madeira com o cartaz')
        + campoN('Profundidade do friso (cm)', 'qs-pfriso', cm1(Q.r), ' min="0.1" step="0.1"', 'Quanto o friso fica mais fundo que a face da moldura')
        + campoN('Do chão até a parte de baixo (cm)', 'qs-elev', cm1(elevDe(obj, m)), ' min="0" step="0.5"')
        + '<div style="font-size:11px;opacity:.75">Área do cartaz: ' + cmTxt(Q.aw) + ' × ' + cmTxt(Q.ah) + ' cm</div>'
        + htmlConteudo(obj, [['conteudo', '']]) + '</div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p) => salvar({ quadroSin: Object.assign({}, (obj && obj.quadroSin) || {}, p) });
      ligarNum(panel, 'qs-mold', (v) => up({ moldura: Math.max(0.005, v / 100) }));
      ligarNum(panel, 'qs-friso', (v) => up({ friso: Math.max(0, v / 100) }));
      ligarNum(panel, 'qs-pfriso', (v) => up({ profFriso: Math.max(0.001, v / 100) }));
      ligarNum(panel, 'qs-elev', (v) => salvar({ elevacao: Math.max(0, v / 100), semY0: true }));
      wireConteudo(panel, obj, salvar, faceQuadro);
    },
  });

  /* ═══════════════════ [274ª] FOLHAS NO MURAL ═══════════════════
   * "Há um objeto 'Folha', deve ser possível colocar vários objetos 'Folha' no mural também." Uma Folha de papel posta (ou arrastada) até
   * 35 cm na frente de um mural, dentro da largura dele, PRENDE no mural: fica de pé, rente à face do revestimento (atrás da porta de vidro,
   * na vitrine), virada para a frente do mural, na altura obj.noMural.h (do pé do mural ao centro da folha; padrão = meio do mural; campo
   * "Altura no mural" no painel da folha). Arrastada para longe, solta. Dados: obj.noMural = { id, h }. */
  const FOLHA_A = 0.297, FOLHA_L = 0.21;
  function frenteMural(obj) {
    const m = window.ObjDet.REG.mural, md = (m && m.modelos[obj.modelo]) || m.modelos[m.padrao], s = muralCfg(obj), D = num(obj.profundidade, md.d);
    const f = s.moldura === 'aluminio' ? 0.022 : s.moldura === 'madeira' ? 0.04 : 0;
    if (s.vitrine && !f) return -D / 2 + 0.015; if (s.vitrine) return -D / 2 + 0.013; if (f) return D / 2 - 0.006; return D / 2;
  }
  function baseMural(o) { const m = window.ObjDet.REG.mural, md = (m && m.modelos[o.modelo]) || m.modelos[m.padrao]; return typeof o.elevacao === 'number' ? o.elevacao : (md.y0 || 0); }
  function localMural(o, x, y) { const a = o.angulo || 0, cs = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y; return { lx: dx * cs - dy * sn, lz: dx * sn + dy * cs }; }
  function mundoMural(o, lx, lz) { const a = o.angulo || 0, cs = Math.cos(a), sn = Math.sin(a); return { x: o.x + lx * cs - lz * sn, y: o.y + lx * sn + lz * cs }; }
  function muralPerto(map, f) {
    let best = null, bd = 1e9;
    ((map && map.objects) || []).forEach((o) => {
      if (o.tipo !== 'mural' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, f) : (o.piso || 0) === (f.piso || 0))) return; const m = window.ObjDet.REG.mural, md = (m && m.modelos[o.modelo]) || m.modelos[m.padrao];
      const W = num(o.largura, md.w), D = num(o.profundidade, md.d), L = localMural(o, f.x, f.y);
      if (Math.abs(L.lx) > W / 2 + 0.02 || L.lz < -D / 2 - 0.05 || L.lz > D / 2 + 0.35) return; const d = Math.abs(L.lz); if (d < bd) { bd = d; best = o; }
    });
    return best;
  }
  /** Prende (ou solta) a folha no mural mais perto. Devolve true se mudou algo. */
  function ancorarFolha(map, f) {
    if (!map || !f || f.tipo !== 'folha-papel') return false;
    const atual = f.noMural && (map.objects || []).find((o) => o.id === f.noMural.id && o.tipo === 'mural'), mu = muralPerto(map, f) || (atual && Math.abs(localMural(atual, f.x, f.y).lz) < 0.4 ? atual : null);
    if (!mu) { if (f.noMural) { delete f.noMural; delete f.elevacao; delete f.semY0; delete f._elevAuto; return true; } return false; }
    const m = window.ObjDet.REG.mural, md = (m && m.modelos[mu.modelo]) || m.modelos[m.padrao], W = num(mu.largura, md.w), H = num(mu.altura, md.h), fa = faceMural(mu);
    const L = localMural(mu, f.x, f.y), lx = clamp(L.lx, -fa.largura / 2 + FOLHA_L / 2, fa.largura / 2 - FOLHA_L / 2);
    const nh = f.noMural && f.noMural.id === mu.id && Number.isFinite(+f.noMural.h) ? +f.noMural.h : H / 2;
    const h = clamp(nh, (H - fa.altura) / 2 + FOLHA_A / 2, H - (H - fa.altura) / 2 - FOLHA_A / 2);
    const p = mundoMural(mu, lx, frenteMural(mu) + 0.0035), antes = JSON.stringify([f.x, f.y, f.angulo, f.elevacao, f.noMural, f.piso]);
    Object.assign(f, { x: p.x, y: p.y, angulo: mu.angulo || 0, piso: mu.piso || 0, elevacao: baseMural(mu) + h - FOLHA_A / 2, semY0: true, noMural: { id: mu.id, h: +h.toFixed(4) } });
    return antes !== JSON.stringify([f.x, f.y, f.angulo, f.elevacao, f.noMural, f.piso]);
  }
  function ganchoFolhas() {
    const M = window.Mapping; if (!M || M._folhasMural274 || !M.addObject || !M.recalcularElevacao) return !!(M && M._folhasMural274); M._folhasMural274 = true;
    const ad = M.addObject.bind(M), rc = M.recalcularElevacao.bind(M);
    M.addObject = function (map, x, y, tipo, extra) { const o = ad(map, x, y, tipo, extra); try { if (o && o.tipo === 'folha-papel') ancorarFolha(map, o); } catch (e) { console.warn('[274ª] folha no mural', e); } return o; };
    M.recalcularElevacao = function (map, obj) { if (obj && obj.tipo === 'folha-papel') { const r = ancorarFolha(map, obj); if (obj.noMural) return r; } return rc(map, obj); };
    return true;
  }
  if (!ganchoFolhas()) { document.addEventListener('DOMContentLoaded', ganchoFolhas); setTimeout(ganchoFolhas, 1500); }

  /** [274ª] "Enquanto se edita, deve ter como visualizar também como fica no próprio mural": aplica uma imagem PROVISÓRIA (a prévia do
   *  editor, sem gravar) nas faces do objeto já construído no 3D. aplicarConteudo(engine, obj) volta ao conteúdo gravado. */
  function previaNoObjeto(engine, obj, face, dataUrl) {
    if (!engine || !engine._group || !obj || !dataUrl) return 0; const T = engine.THREE; let n = 0;
    engine._group.traverse((m) => {
      if (!m.isMesh || !m.userData || m.userData.placaObjId !== obj.id || m.userData.placaFace !== (face || 'conteudo')) return;
      const opc = FACES.get(m); if (!opc || !m.material || !m.material.isMeshStandardMaterial) return;
      const tex = texFace(T, { dataUrl, resolucao: 640 }, opc.larg, opc.alt, null, null, opc.fundo); if (tex && m.material.map !== tex) { m.material.map = tex; m.material.needsUpdate = true; } m.visible = true; n++;
    });
    return n;
  }
  /** [274ª] Vista de frente do objeto com a imagem do editor por cima (canvas) — o painel "No mural" do editor (funciona também sem o 3D aberto). */
  function vistaFrente(obj, face, img, larguraPx) {
    const fa = faceDe(obj, face) || { largura: 1, altura: 1 }, Wpx = Math.max(120, larguraPx || 320);
    let W = fa.largura, H = fa.altura, f = 0, corMold = '#c4c8cc', corRev = '#ffffff', vit = false;
    if (obj.tipo === 'mural') {
      const m = window.ObjDet.REG.mural, md = (m && m.modelos[obj.modelo]) || m.modelos[m.padrao], sc = muralCfg(obj); W = num(obj.largura, md.w); H = num(obj.altura, md.h);
      f = sc.moldura === 'aluminio' ? 0.022 : sc.moldura === 'madeira' ? 0.04 : 0; corMold = sc.moldura === 'madeira' ? '#6b4426' : '#c4c8cc'; vit = !!sc.vitrine;
      corRev = sc.revestimento === 'feltro' || sc.revestimento === 'tecido' ? (sc.corFeltro || '#2f7a3d') : sc.revestimento === 'cortica' ? '#b98a57' : sc.revestimento === 'branco' ? '#f6f7f8' : sc.revestimento === 'lousa' ? '#234d3b' : '#d9c9a8';
    }
    const k = Wpx / W, cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); const g = cv.getContext('2d');
    g.fillStyle = f ? corMold : corRev; g.fillRect(0, 0, cv.width, cv.height);
    if (f) { g.fillStyle = corRev; g.fillRect(f * k, f * k, cv.width - 2 * f * k, cv.height - 2 * f * k); }
    if (img) { const x = (W - fa.largura) / 2 * k, y = (H - fa.altura) / 2 * k; try { g.drawImage(img, x, y, fa.largura * k, fa.altura * k); } catch (e) { /* ignora */ } }
    if (vit) { const gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(0.45, 'rgba(255,255,255,.04)'); gr.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); }
    return cv;
  }

  /** Área útil (m) de uma face — o editor usa para dimensionar a folha (proporção = largura / altura). */
  function faceDe(obj, face) {
    if (!obj) return null;
    if (obj.tipo === 'mural') return faceMural(obj);
    if (obj.tipo === 'placa-suspensa') return facePlaca(obj, face || 'conteudo');
    if (obj.tipo === 'quadro-sinalizacao') return faceQuadro(obj);
    return null;
  }
  window.PlacasConteudo = {
    tipos: TIPOS.slice(),
    faces: { mural: ['conteudo'], 'placa-suspensa': ['conteudo', 'conteudoVerso'], 'quadro-sinalizacao': ['conteudo'] },
    aplicarConteudo, previaNoObjeto, vistaFrente, faceDe, hashCurto, ancorarFolha, muralPerto, frenteMural,
  };
})();
