/* =====================================================================================================================
 * js/parede-faces.js — [326ª rodada, 03/11/2026] PAREDE COM MATERIAL DIFERENTE EM CADA FACE (window.ParedeFaces326)
 *
 * Pedido verbatim: "Deve ser possível colocar uma diferente em cada face da parede."
 *   • Janela da parede › 🎨 Material e cor › "Face B diferente": a face B ganha material e cor próprios (pintura, concreto, drywall, tijolo,
 *     tijolo laminado, cerâmica 41 × 41, pedra grês); a face A, o topo e as cabeceiras continuam com o Material/Cor da parede.
 *     Lado A = à esquerda de quem anda da ponta 1 para a ponta 2 (vista de cima) — o mesmo lado A/B do revestimento em faixas e do rodapé.
 *   • "⇄ Trocar as faces" passa o material da face A para a B e vice-versa.
 *   • No 3D (engine3d.js › addWallBox): a caixa da parede recebe 6 materiais (um por face da BoxGeometry); a face B (−x local) usa o daqui,
 *     com as coordenadas de textura dela em METROS (as juntas seguem a posição na parede, como na face A).
 * Dados: w.faceB326 = { ativo, material, cor ('#rrggbb' ou '' = cor do material) }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* [328ª] "A 'Face B' deve ter todas as opções do campo 'Material', que é a 'Face A' da parede." — a mesma lista e a mesma ordem do Material */
  const MATS = [['padrao', 'Padrão (alvenaria pintada)'], ['vidro', 'Vidro (pele de vidro)'], ['concreto', 'Concreto aparente'], ['drywall', 'Drywall'], ['tijolo', 'Tijolo aparente (cor)'], ['tijolo_laminado', 'Tijolo laminado cerâmico maciço com junta frisada (textura)'], ['ceramica', 'Cerâmica 41 × 41 cm (azulejo branco liso)'], ['gres', 'Pedra grês (blocos de arenito)'], ['cobogo', 'Cobogó (blocos vazados)'], ['carpete', 'Carpete (parede forrada)'], ['tecido', 'Tecido / papel de parede texturizado'],
    /* [359ª] "No campo 'Material das outras faces', deve ter mais opções como a 'concreto lavado'." (valem também para a face B) */
    ['concreto_lavado', 'Concreto lavado (agregado aparente)'], ['reboco', 'Reboco rústico / chapisco'], ['concreto_liso', 'Concreto liso polido (cimento queimado)'], ['granito', 'Granito (polido)'], ['marmore', 'Mármore claro'], ['madeira', 'Madeira (lambri)'], ['pastilha', 'Pastilha 2,5 × 2,5 cm'], ['pedra_ferro', 'Pedra ferro / pedra mineira']];
  const COR_PAD = { padrao: 0xece7dc, vidro: 0x7fb0d6, concreto: 0x9b9ea1, drywall: 0xf1efe9, tijolo: 0xb5603f, tijolo_laminado: 0xffffff, ceramica: 0xffffff, gres: 0xffffff, cobogo: 0xe8e2d6, carpete: 0x2c4f86, tecido: 0xb9a68e, concreto_lavado: 0xffffff, reboco: 0xffffff, concreto_liso: 0xffffff, granito: 0xffffff, marmore: 0xffffff, madeira: 0xffffff, pastilha: 0xffffff, pedra_ferro: 0xffffff };
  /* [359ª] texturas desenhadas (canvas) dos materiais novos: { metros do ladrilho, brilho, desenho } */
  const TEX359 = {
    concreto_lavado: { m: 0.5, brilho: 4, f(g, N, r) { g.fillStyle = '#a49c90'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const x = r() * N, y = r() * N, rr = 1.2 + r() * 4.5, t = r(); const c = t < 0.35 ? [196, 186, 170] : t < 0.6 ? [120, 112, 104] : t < 0.8 ? [168, 140, 112] : [90, 86, 82]; g.fillStyle = 'rgb(' + c.map((v) => Math.round(v + (r() - 0.5) * 24)).join(',') + ')'; g.beginPath(); g.ellipse(x, y, rr, rr * (0.7 + r() * 0.3), r() * 3, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.35, 0, Math.PI * 2); g.fill(); } } },
    reboco: { m: 0.6, brilho: 2, f(g, N, r) { g.fillStyle = '#d9d3c7'; g.fillRect(0, 0, N, N); for (let i = 0; i < 9000; i++) { const v = 170 + Math.floor(r() * 70); g.fillStyle = 'rgba(' + v + ',' + (v - 4) + ',' + (v - 12) + ',0.55)'; const s2 = 1 + r() * 2.5; g.fillRect(r() * N, r() * N, s2, s2); } for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(60,55,50,0.18)'; g.fillRect(r() * N, r() * N, 1.5, 1.5); } } },
    concreto_liso: { m: 1.2, brilho: 40, f(g, N, r) { g.fillStyle = '#9c9fa1'; g.fillRect(0, 0, N, N); for (let i = 0; i < 70; i++) { const gr = g.createRadialGradient(r() * N, r() * N, 0, r() * N, r() * N, 20 + r() * 80); const v = 140 + Math.floor(r() * 50); gr.addColorStop(0, 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.35)'); gr.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, N, N); } } },
    granito: { m: 0.6, brilho: 70, f(g, N, r) { g.fillStyle = '#6d6a66'; g.fillRect(0, 0, N, N); for (let i = 0; i < 14000; i++) { const t = r(); g.fillStyle = t < 0.4 ? '#1d1c1b' : t < 0.7 ? '#b8b2a8' : t < 0.85 ? '#8d7f73' : '#f1ece4'; const s2 = 1 + r() * 2.2; g.fillRect(r() * N, r() * N, s2, s2); } } },
    marmore: { m: 1.0, brilho: 80, f(g, N, r) { g.fillStyle = '#eeebe5'; g.fillRect(0, 0, N, N); for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(120,118,115,' + (0.15 + r() * 0.25) + ')'; g.lineWidth = 0.6 + r() * 2.2; g.beginPath(); let x = r() * N, y = 0; g.moveTo(x, y); while (y < N) { x += (r() - 0.5) * 22; y += 6 + r() * 10; g.lineTo(x, y); } g.stroke(); } } },
    madeira: { m: 0.6, brilho: 18, f(g, N, r) { const tabua = N / 6; for (let i = 0; i < 6; i++) { const t = 0.85 + r() * 0.3; g.fillStyle = 'rgb(' + Math.round(150 * t) + ',' + Math.round(100 * t) + ',' + Math.round(62 * t) + ')'; g.fillRect(i * tabua, 0, tabua, N); for (let k = 0; k < 18; k++) { g.strokeStyle = 'rgba(70,40,20,' + (0.08 + r() * 0.18) + ')'; g.lineWidth = 0.5 + r() * 1.5; const x0 = i * tabua + r() * tabua; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= N; y += 16) g.lineTo(x0 + Math.sin(y * 0.02 + k) * 3, y); g.stroke(); } g.fillStyle = 'rgba(40,22,10,0.55)'; g.fillRect(i * tabua, 0, 2, N); } } },
    pastilha: { m: 0.3, brilho: 90, f(g, N, r) { g.fillStyle = '#d8d6d0'; g.fillRect(0, 0, N, N); const n = 12, c = N / n; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const t = r(); g.fillStyle = t < 0.5 ? '#2f7fb8' : t < 0.8 ? '#4a98c9' : '#9dc8e4'; g.fillRect(i * c + 1.5, k * c + 1.5, c - 3, c - 3); } } },
    pedra_ferro: { m: 0.8, brilho: 6, f(g, N, r) { g.fillStyle = '#6a5a4c'; g.fillRect(0, 0, N, N); let y = 0; while (y < N) { const h = 18 + r() * 34; let x = -r() * 40; while (x < N) { const w2 = 30 + r() * 70, t = 0.75 + r() * 0.4; g.fillStyle = 'rgb(' + Math.round(110 * t) + ',' + Math.round(82 * t) + ',' + Math.round(60 * t) + ')'; g.fillRect(x + 2, y + 2, w2 - 4, h - 4); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,22,16,0.25)'; g.fillRect(x + r() * w2, y + r() * h, 2, 2); } x += w2; } y += h; } } },
  };
  const _tex359 = {};
  function tex359(T, tipo) {
    if (_tex359[tipo]) return _tex359[tipo]; const D = TEX359[tipo], N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    let sd = 1; for (const ch of tipo) sd = (sd * 31 + ch.charCodeAt(0)) % 2147483647; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    D.f(g, N, r); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; _tex359[tipo] = t; return t;
  }
  let _cob = null;
  /** cobogó na face B: os blocos vazados desenhados (a face continua inteira; os furos são escuros) — ladrilho de 0,2 m */
  function texCobogo(T) {
    if (_cob) return _cob; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N); g.fillStyle = '#2a2622'; const m = N * 0.12, r = N * 0.16;
    [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([fx, fy]) => { g.beginPath(); g.ellipse(fx * N, fy * N, N * 0.25 - m / 2, N * 0.25 - m / 2, 0, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#ffffff'; [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]].forEach(([fx, fy]) => { g.beginPath(); g.arc(fx * N, fy * N, r, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = '#b7ad9d'; g.lineWidth = 4; g.strokeRect(2, 2, N - 4, N - 4);
    _cob = new T.CanvasTexture(cv); _cob.wrapS = _cob.wrapT = T.RepeatWrapping; _cob.anisotropy = 8; if (T.SRGBColorSpace) _cob.colorSpace = T.SRGBColorSpace; return _cob;
  }
  const cfg = (w) => Object.assign({ ativo: false, material: 'concreto', cor: '' }, (w && w.faceB326) || {});
  let _cer = null, _lam = null;
  function texCeramica(T) {
    if (_cer) return _cer;
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#f8f8f6'); gr.addColorStop(0.5, '#efefed'); gr.addColorStop(1, '#f5f5f3'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(205,205,200,0.22)'; g.fillRect(Math.random() * N, Math.random() * N, 2, 2); }
    const j = N / 410 * 2.5 / 2; g.strokeStyle = '#857565'; g.lineWidth = j * 2; g.strokeRect(j, j, N - 2 * j, N - 2 * j);
    _cer = new T.CanvasTexture(cv); _cer.wrapS = _cer.wrapT = T.RepeatWrapping; _cer.anisotropy = 8; if (T.SRGBColorSpace) _cer.colorSpace = T.SRGBColorSpace; return _cer;
  }
  const _esperando = new Set();   /* [346ª] cópias da textura do tijolo laminado esperando a imagem carregar */
  function texLaminado(T) {
    const TT = window.TEXTURA_TIJOLO_LAMINADO; if (!TT) return null;
    /* [346ª] gravação de passos do usuário: "Texture marked for update but no image data found" (dezenas de vezes) — a cópia da textura do
       tijolo laminado era marcada para envio antes de a imagem carregar e o três.js tentava a cada quadro; agora as cópias esperam a imagem */
    if (!_lam) { _lam = new T.TextureLoader().load(TT.url, () => { _esperando.forEach((c) => { c.needsUpdate = true; }); _esperando.clear(); }); _lam.wrapS = _lam.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) _lam.colorSpace = T.SRGBColorSpace; _lam.anisotropy = 8; }
    return _lam;
  }
  /** UVs da face B (normal −x) em unidades do ladrilho (mu × mv metros), pela posição ao longo da parede */
  function uvFaceB0(geo, segLen, segH, t0, y0, mu, mv) {
    const uv = geo.attributes.uv, nr = geo.attributes.normal, ps = geo.attributes.position; if (!uv || !nr || !ps) return;
    geo.computeBoundingBox(); const bb = geo.boundingBox, L = Math.max(1e-4, bb.max.z - bb.min.z);
    for (let i = 0; i < uv.count; i++) { if (nr.getX(i) > -0.5) continue; uv.setXY(i, (t0 + (bb.max.z - ps.getZ(i)) * segLen / L) / mu, (y0 + (ps.getY(i) - bb.min.y)) / mv); }
    uv.needsUpdate = true;
  }
  /* [329ª] UVs das OUTRAS faces (topo, base e cabeceiras: normal ±y ou ±z) em unidades do ladrilho: topo/base pela posição ao longo da
     parede × a espessura; cabeceiras pela espessura × a altura (y0 = altura do pé do trecho) */
  function uvOutras329(geo, segLen, segH, t0, y0, mu, mv) {
    const uv = geo.attributes.uv, nr = geo.attributes.normal, ps = geo.attributes.position; if (!uv || !nr || !ps) return;
    geo.computeBoundingBox(); const bb = geo.boundingBox, L = Math.max(1e-4, bb.max.z - bb.min.z);
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(nr.getX(i)) > 0.5) continue;
      if (Math.abs(nr.getY(i)) > 0.5) uv.setXY(i, (t0 + (bb.max.z - ps.getZ(i)) * segLen / L) / mu, (ps.getX(i) - bb.min.x) / mv);
      else uv.setXY(i, (ps.getX(i) - bb.min.x) / mu, (y0 + (ps.getY(i) - bb.min.y)) / mv);
    }
    uv.needsUpdate = true;
  }
  /** material da face B para um trecho da parede (o mesmo trecho de addWallBox) */
  function materialFaceB(T, w, geo, segLen, segH, t0, y0, matA) {
    const f = cfg(w); if (!f.ativo) return null;
    return materialFace329(T, w, geo, segLen, segH, t0, y0, matA, f.material || 'padrao', f.cor, 'b');
  }
  /** [329ª] material de um tipo do campo Material para a face B (alvo 'b') ou para as outras faces (alvo 'outras') */
  function materialFace329(T, w, geo, segLen, segH, t0, y0, matA, tipo0, cor0, alvo) {
    const tipo = tipo0 || 'padrao', cor = cor0 ? new T.Color(cor0) : new T.Color(COR_PAD[tipo] != null ? COR_PAD[tipo] : 0xece7dc);
    const ehB = alvo !== 'outras', marca = ehB ? 'faceB326' : 'faceOutras329';
    const uvFaceB = ehB ? uvFaceB0 : uvOutras329, doAlvo = (nr, i) => (ehB ? nr.getX(i) <= -0.5 : Math.abs(nr.getX(i)) <= 0.5);
    if (TEX359[tipo]) {   /* [359ª] concreto lavado, reboco, cimento queimado, granito, mármore, madeira, pastilha, pedra ferro */
      const D = TEX359[tipo], tx = tex359(T, tipo).clone(); tx.needsUpdate = true; uvFaceB(geo, segLen, segH, t0, y0, D.m, D.m);
      const m = new T.MeshPhongMaterial({ color: cor, map: tx, shininess: D.brilho, specular: new T.Color(D.brilho > 30 ? 0x444444 : 0x111111) }); m.userData.texTijoloClone = true; m.userData[marca] = true;
      if (D.bumpTex) { const b = D.bumpTex(T).clone(); b.needsUpdate = true; m.bumpMap = b; m.bumpScale = D.bumpScale || 2; }   /* [360ª] texturas com relevo (rolada, travertino, projetada) */
      return m;
    }
    if (tipo === 'ceramica') {
      const tx = texCeramica(T).clone(); tx.needsUpdate = true; uvFaceB(geo, segLen, segH, t0, y0, 0.41, 0.41);
      const m = new T.MeshPhongMaterial({ color: cor, map: tx, shininess: 70, specular: new T.Color(0x555555) }); m.userData.texTijoloClone = true; m.userData[marca] = true; return m;
    }
    if (tipo === 'tijolo_laminado') {
      const base = texLaminado(T), TT = window.TEXTURA_TIJOLO_LAMINADO; if (!base) return new T.MeshLambertMaterial({ color: 0xb5603f });
      const tx = base.clone(); if (base.image) tx.needsUpdate = true; else _esperando.add(tx); uvFaceB(geo, segLen, segH, t0, y0, TT.larguraM, TT.alturaM);
      const m = new T.MeshLambertMaterial({ color: cor, map: tx }); m.userData.texTijoloClone = true; m.userData[marca] = true; return m;
    }
    if (tipo === 'gres' && window.ParedeGres282 && ParedeGres282.material) {
      /* o grês refaz as UVs e a cor de vértice (limo) da caixa inteira: monta numa cópia e passa só os da face B */
      const gc = geo.clone(), wB = Object.assign({}, w, { material: 'gres', colorRGB: cor0 /* [378ª] era f.cor: o f não existe aqui desde que a função passou a servir também às outras faces, e o grês na face B dava erro ao montar a parede */ ? [Math.round(cor.r * 255), Math.round(cor.g * 255), Math.round(cor.b * 255)] : null });
      const m = ParedeGres282.material(T, wB, segLen, segH, t0, y0, cor, gc); if (!m) return null;
      const nr = geo.attributes.normal, uvO = geo.attributes.uv, uvC = gc.attributes.uv, cC = gc.attributes.color;
      if (cC && !geo.attributes.color) { const a = new Float32Array(nr.count * cC.itemSize).fill(1); geo.setAttribute('color', new T.BufferAttribute(a, cC.itemSize)); }
      const cO = geo.attributes.color;
      for (let i = 0; i < nr.count; i++) { if (!doAlvo(nr, i)) continue; if (uvO && uvC) uvO.setXY(i, uvC.getX(i), uvC.getY(i)); if (cC && cO) for (let c = 0; c < cC.itemSize; c++) cO.setComponent(i, c, cC.getComponent(i, c)); }
      if (uvO) uvO.needsUpdate = true; if (cO) cO.needsUpdate = true; gc.dispose(); m.userData[marca] = true;
      if (matA && !matA.vertexColors && cO) { /* a face A não usa a cor de vértice */ }
      return m;
    }
    /* [328ª] os outros materiais do campo Material */
    if (tipo === 'vidro') { const m = new T.MeshStandardMaterial({ color: cor, metalness: 0.6, roughness: 0.08 }); m.userData[marca] = true; return m; }   /* pele de vidro numa face só: refletiva e opaca (a caixa da parede não tem miolo para aparecer através) */
    if (tipo === 'cobogo') { const tx = texCobogo(T).clone(); tx.needsUpdate = true; uvFaceB(geo, segLen, segH, t0, y0, 0.2, 0.2); const m = new T.MeshLambertMaterial({ color: cor, map: tx }); m.userData.texTijoloClone = true; m.userData[marca] = true; return m; }
    if ((tipo === 'carpete' || tipo === 'tecido') && window.RevestimentoParede && RevestimentoParede.material) { uvFaceB(geo, segLen, segH, t0, y0, 0.5, 0.5); const m = RevestimentoParede.material(T, false, tipo, '#' + cor.getHexString()); m.userData[marca] = true; return m; }
    if (tipo === 'concreto' || tipo === 'drywall' || tipo === 'tijolo' || tipo === 'padrao') { const m = new T.MeshLambertMaterial({ color: cor }); m.userData[marca] = true; return m; }
    const m = new T.MeshLambertMaterial({ color: cor }); m.userData[marca] = true; return m;
  }

  /* ─────────────── janela da parede: "Face B diferente" dentro de 🎨 Material e cor ─────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* [329ª] "Sobre o objeto Parede, deve ser possível selecionar a textura que vai ficar nas faces que não são a 'face A' e 'face B', ou
     seja, as 4 outras faces da Parede. Pois, atualmente, está assumindo a textura da 'face A'." — w.faceOutras329 = { modo, material, cor }:
     modo 'a' (como antes: iguais à face A), 'b' (iguais à face B) ou 'proprio' (material e cor próprios). Vale para o topo, a base e as
     duas cabeceiras de cada trecho da parede (inclusive as laterais e o fundo dos vãos de portas e janelas, que também são "outras faces"). */
  const cfgOutras329 = (w) => Object.assign({ modo: 'a', material: 'concreto', cor: '' }, (w && w.faceOutras329) || {});
  function materialOutras329(T, w, geo, segLen, segH, t0, y0, matA) {
    const c = cfgOutras329(w); if (c.modo === 'b') { const f = cfg(w); if (!f.ativo) return null; return materialFace329(T, w, geo, segLen, segH, t0, y0, matA, f.material, f.cor, 'outras'); }
    if (c.modo === 'proprio') return materialFace329(T, w, geo, segLen, segH, t0, y0, matA, c.material, c.cor, 'outras');
    return null;
  }
  const corDe = (f) => f.cor || ('#' + (COR_PAD[f.material] != null ? COR_PAD[f.material] : 0xece7dc).toString(16).padStart(6, '0'));
  function html(w) {
    const f = cfg(w), corHex = corDe(f), o = cfgOutras329(w);
    /* [329ª] "Sobre a janela de propriedades do objeto parede, deve ter um botão de troca (swap) entre as texturas da face A e da face B da
       parede. Assim é possível trocá-las sem precisar girar a parede." — o botão fica sempre no topo (antes só aparecia no fim, com a Face B
       diferente ligada); com a Face B igual à A ele explica o que falta. */
    return '<div id="faceb326" data-h="" style="border-top:1px dashed var(--border,#3a4250);margin-top:6px;padding-top:6px">'
      + '<button type="button" class="btn secondary sm" id="fb326-trocar" style="width:100%;margin-bottom:6px"' + (f.ativo ? '' : ' disabled') + ' title="' + (f.ativo ? 'A face A fica com o material/cor da face B e a B com os da A (e o revestimento em faixas de uma face passa para a outra) — sem girar a parede' : 'Ligue a Face B diferente abaixo para as faces poderem ter materiais diferentes') + '">⇄ Trocar as texturas da face A e da face B</button>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="A face B (lado direito de quem anda da ponta 1 para a ponta 2, vista de cima) ganha material e cor próprios; a face A fica com o Material/Cor acima. É o mesmo lado A/B do revestimento em faixas e do rodapé."><input type="checkbox" id="fb326-on" style="width:auto"' + (f.ativo ? ' checked' : '') + '><span>🎭 Face B diferente (cada face com o seu material)</span></label>'
      + (f.ativo ? '<label class="map-panel-field"><span>Material da face B</span><select id="fb326-mat">' + MATS.map(([k, r]) => '<option value="' + k + '"' + (k === f.material ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>'
        + '<div class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"><span style="flex:1">Cor da face B' + (f.cor ? '' : ' <span style="opacity:.6;font-size:11px">(do material)</span>') + '</span><input type="color" id="fb326-cor" value="' + esc(corHex) + '"><button type="button" class="btn secondary sm" id="fb326-cor0" title="Volta à cor do material">↺</button></div>' : '')
      + '<div style="border-top:1px dotted var(--border,#3a4250);margin-top:6px;padding-top:6px">'
      + '<label class="map-panel-field" title="Topo, base e as duas cabeceiras da parede (e as laterais/fundo dos vãos de portas e janelas)"><span>🧱 Outras faces (topo, base e cabeceiras)</span><select id="fo329-modo">'
      + [['a', 'Iguais à face A'], ['b', 'Iguais à face B' + (f.ativo ? '' : ' (ligue a Face B diferente)')], ['proprio', 'Material próprio']].map(([k, r]) => '<option value="' + k + '"' + (k === o.modo ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>'
      + (o.modo === 'proprio' ? '<label class="map-panel-field"><span>Material das outras faces</span><select id="fo329-mat">' + MATS.map(([k, r]) => '<option value="' + k + '"' + (k === o.material ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>'
        + '<div class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"><span style="flex:1">Cor das outras faces' + (o.cor ? '' : ' <span style="opacity:.6;font-size:11px">(do material)</span>') + '</span><input type="color" id="fo329-cor" value="' + esc(corDe(o)) + '"><button type="button" class="btn secondary sm" id="fo329-cor0" title="Volta à cor do material">↺</button></div>' : '')
      + '</div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:3px">Face A = à esquerda de quem anda da ponta 1 para a ponta 2 (vista de cima); face B = a outra.</div>'
      + '</div>';
  }
  function ligar(M, pn, w) {
    const q = (id) => pn.querySelector('#' + id);
    const gravar = (rotulo, fn) => {
      const foto = () => ({ f: w.faceB326 ? JSON.parse(JSON.stringify(w.faceB326)) : undefined, m: w.material, c: w.colorRGB ? w.colorRGB.slice() : null, o: w.faceOutras329 ? JSON.parse(JSON.stringify(w.faceOutras329)) : undefined, r: w.revestimento ? JSON.parse(JSON.stringify(w.revestimento)) : undefined });
      const antes = foto(); fn(); const depois = foto();
      const aplicar = (v) => { if (v.f) w.faceB326 = JSON.parse(JSON.stringify(v.f)); else delete w.faceB326; if (v.m) w.material = v.m; else delete w.material; w.colorRGB = v.c ? v.c.slice() : null;
        if (v.o) w.faceOutras329 = JSON.parse(JSON.stringify(v.o)); else delete w.faceOutras329; if (v.r) w.revestimento = JSON.parse(JSON.stringify(v.r)); else delete w.revestimento; M._saveMap(rotulo); M._redrawDirty = true; const box = pn.querySelector('#faceb326'); if (box) box.dataset.h = ''; };
      try { if (window.History && History.push) History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
      aplicar(depois);
    };
    const up = (p) => gravar('Face B da parede', () => { w.faceB326 = Object.assign(cfg(w), p); });
    q('fb326-on')?.addEventListener('change', (e) => up({ ativo: e.target.checked }));
    q('fb326-mat')?.addEventListener('change', (e) => up({ material: e.target.value }));
    q('fb326-cor')?.addEventListener('change', (e) => up({ cor: e.target.value }));
    q('fb326-cor0')?.addEventListener('click', () => up({ cor: '' }));
    const upO = (p) => gravar('Outras faces da parede', () => { w.faceOutras329 = Object.assign(cfgOutras329(w), p); });
    q('fo329-modo')?.addEventListener('change', (e) => upO({ modo: e.target.value }));
    q('fo329-mat')?.addEventListener('change', (e) => upO({ material: e.target.value }));
    q('fo329-cor')?.addEventListener('change', (e) => upO({ cor: e.target.value }));
    q('fo329-cor0')?.addEventListener('click', () => upO({ cor: '' }));
    q('fb326-trocar')?.addEventListener('click', () => gravar('Trocar as faces da parede', () => {
      const f = cfg(w), aMat = w.material || 'padrao', aCor = w.colorRGB ? '#' + w.colorRGB.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('') : '';
      const conhecidoA = MATS.some(([k]) => k === aMat), novoA = f.material === 'padrao' ? undefined : f.material;
      if (novoA) w.material = novoA; else delete w.material;
      w.colorRGB = f.cor ? [parseInt(f.cor.slice(1, 3), 16), parseInt(f.cor.slice(3, 5), 16), parseInt(f.cor.slice(5, 7), 16)] : null;
      w.faceB326 = Object.assign(f, { material: conhecidoA ? aMat : 'padrao', cor: aCor });
      /* [329ª] o revestimento em faixas de uma face só passa para a outra (a textura da face troca junto) */
      if (w.revestimento && (w.revestimento.faces === 'a' || w.revestimento.faces === 'b')) w.revestimento.faces = w.revestimento.faces === 'a' ? 'b' : 'a';
      try { const s = pn.querySelector('#wall-mat'); if (s) s.value = w.material || 'padrao'; } catch (e) { /* ignora */ }
    }));
  }
  /* [328ª] pedido verbatim: "A janela de propriedades de cada objeto deve ser a mesma tanto no 2D quanto no 3D. Testei com a janela de
     propriedades do objeto Parede. No mapa 2D, aparece uma opção que não aparece no 'Ver em 3D'. A opção que não aparece é 'Face B diferente
     (cada face com o seu material)'." — esta seção só olhava a janela do 2D (MapView); agora olha as duas (o Ver em 3D abre a MESMA janela,
     _openWallPanel, com o View3D como dono) e a de cada dono recebe a seção. */
  { const rodar332 = () => [window.MapView, window.View3D].forEach((M) => {
    try {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !pn.getClientRects().length || !M._map) return;
      const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w || w.divisoria) return;
      const sec = pn.querySelector('#wall-sec-mat'); if (!sec) return;
      const h = html(w); let box = pn.querySelector('#faceb326');
      if (box && box.dataset.h === h) return;
      if (box && box.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
      const tmp = document.createElement('div'); tmp.innerHTML = h; const novo = tmp.firstChild; novo.dataset.h = h;
      if (box) box.replaceWith(novo); else sec.appendChild(novo);
      ligar(M, pn, w);
    } catch (e) { /* ignora */ }
  }); setInterval(rodar332, 400); if (window.AoPainel332) AoPainel332(rodar332); }   /* [332ª] também na hora em que a janela aparece */
  window.ParedeFaces326 = { MATS, cfg, materialFaceB, uvFaceB: uvFaceB0, materialFace329, cfgOutras329, materialOutras329, TEX359, tex359, COR_PAD };   /* [360ª] TEX359/tex359 para a escada e as faces individuais */
})();
