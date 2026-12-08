/* js/pisos-texturas-354.js — [354ª] lote E: ajuste das texturas do Piso (deslocamento, continuidade entre pisos, inverter, desenho de referência),
 * lajota 30 × 30 com outros materiais (a preta da foto) e a cor de preenchimento da lajota no 3D (window.PisosTexturas354).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Sobre as texturas, deve haver um offset nas duas dimensões. Para, por exemplo, em uma situação em que se tenha vários pisos um do lado do
 *    outro e se deseje ter uma perspectiva de continuidade no desenho da textura, mesmo as medidas dos pisos [...] não sejam múltiplas dos padrões
 *    do desenho da textura." + prompt-IA "controles de textura" (Offset, Scale/Stretch e Skew por objeto, opcional, sem pesar quando não usado).
 *  • "deve ter desenhos de referência assim como tem no objeto pilar ao editá-lo, indicando, por exemplo, qual a borda de baixo, qual a borda de
 *    cima. Deve ser possível inverter, assim como o botão de inverter a face A pela face B do objeto Parede."
 *  • "Deve haver uma textura 30x30cm, como na foto 'lajota 30x30cm preta.jpg' [...] nesses padrões de lajota, deve ser possível colocar texturas
 *    de outros materiais, por exemplo, entre um material preto como no da foto e outros."
 *  • "ao colocar no campo 'Desenho de referência' a opção 'Lajota 30x30 cm' [...] e trocar a cor no campo 'Preenchimento', apesar de no 2D
 *    assumir a cor, no 3D, não assumiu."
 *
 * COMO FUNCIONA (só age em piso que usa estas opções — os outros não passam por nada novo):
 *  • obj.texTransf354 = { offX, offY (cm), escala (1 = como é), giro (graus — [359ª] qualquer ângulo; antes o campo andava de 90 em 90), skew (graus), espelharX, espelharY, mundo }. O material do piso
 *    (PisoCustom.materialPadrao) recebe CÓPIAS das texturas repetidas (mapa de cor e relevo) com offset/repeat/rotação ajustados e, para o skew,
 *    a matriz de UV montada à mão (texture.matrixAutoUpdate = false) — o shader padrão do three.js já multiplica o UV por essa matriz, então
 *    não há shader novo nem custo por quadro. "Continuar o desenho entre pisos vizinhos" (mundo) soma a posição do piso no mapa ao deslocamento:
 *    dois pisos encostados mostram o desenho contínuo, qualquer que seja a medida de cada um.
 *  • Desenho de referência (como o do pilar): planta do piso com Cima/Baixo/Esquerda/Direita (os mesmos nomes dos campos das bordas), o X/Z do
 *    mapa e a seta da sequência das placas. "⇅ Inverter cima ↔ baixo" e "⇆ Inverter esquerda ↔ direita" trocam as bordas de lado (granilite,
 *    cesteiro), invertem a sequência das placas e espelham a textura repetida.
 *  • Lajota 30 × 30 e 60 × 60: "Material da lajota" — vinílico semiflexível preto mesclado (a foto: tipo Paviflex, com brilho), cerâmica esmaltada,
 *    porcelanato polido, granito preto, mármore branco, terracota, cimentícia ou "a Cor de preenchimento". Com o material padrão e uma Cor de
 *    preenchimento escolhida, a lajota passa a ter essa cor no 3D (antes o material era sempre branco × textura bege).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MATS = {
    padrao: { rot: 'Como era (bege, rejunte escuro)' },
    vinilicoPreto: { rot: 'Vinílico semiflexível preto mesclado (como na foto)', base: [38, 44, 52], var: 14, rej: '#6b737c', rejMm: 1.5, brilho: 60, mesc: true },
    ceramica: { rot: 'Cerâmica esmaltada clara', base: [222, 216, 204], var: 8, rej: '#a8a297', rejMm: 4, brilho: 40 },
    porcelanato: { rot: 'Porcelanato polido cinza', base: [176, 176, 172], var: 10, rej: '#8e8e8a', rejMm: 2, brilho: 90 },
    granitoPreto: { rot: 'Granito preto (São Gabriel)', base: [30, 30, 32], var: 22, rej: '#3a3a3c', rejMm: 1, brilho: 80, graos: true },
    marmoreBranco: { rot: 'Mármore branco com veios', base: [232, 230, 226], var: 6, rej: '#c9c6c0', rejMm: 1, brilho: 70, veios: true },
    terracota: { rot: 'Terracota (barro cozido)', base: [176, 92, 58], var: 18, rej: '#d6cfc4', rejMm: 8, brilho: 0 },
    cimenticia: { rot: 'Placa cimentícia', base: [150, 148, 142], var: 16, rej: '#6f6d68', rejMm: 3, brilho: 0, mesc: true },
    cor: { rot: 'A Cor de preenchimento do piso', var: 6, rej: '#4a4f55', rejMm: 1, brilho: 30 },
  };
  const TAM = { lajota30: 0.30, lajota60: 0.60 };
  const CACHE = new Map();
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return [138, 146, 163]; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  /** textura de UMA lajota (o repeat faz o resto): fundo do material, manchas, rejunte (meia junta em cada borda) */
  function texLajota(T, mat, tam, cor) {
    const ch = mat + '|' + tam + '|' + (mat === 'cor' ? cor : ''); if (CACHE.has(ch)) return CACHE.get(ch);
    const M = MATS[mat] || MATS.ceramica, N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), r = rnd(354 + tam * 1000);
    const base = mat === 'cor' ? hexRgb(cor) : M.base, v = M.var || 8, k = N / tam;
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 40; i++) { const x = r() * N, y = r() * N, rr = N * (0.05 + r() * 0.25), gr = g.createRadialGradient(x, y, 0, x, y, rr), d = (r() - 0.5) * 2 * v, cc = base.map((c) => Math.max(0, Math.min(255, Math.round(c + d)))).join(','); gr.addColorStop(0, 'rgba(' + cc + ',.5)'); gr.addColorStop(1, 'rgba(' + cc + ',0)');   /* termina na MESMA cor transparente (ir até preto transparente escurecia as bordas das manchas) */ g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    if (M.mesc) for (let i = 0; i < N * 3; i++) { const c = r() < 0.5 ? 'rgba(255,255,255,' : 'rgba(0,0,0,'; g.fillStyle = c + (0.05 + r() * 0.12).toFixed(3) + ')'; g.fillRect(r() * N, r() * N, 1 + r() * 4, 1 + r() * 2); }
    if (M.graos) for (let i = 0; i < N * 6; i++) { const t = r(); g.fillStyle = t < 0.15 ? 'rgba(220,220,220,.5)' : t < 0.3 ? 'rgba(120,110,100,.45)' : 'rgba(0,0,0,.35)'; g.fillRect(r() * N, r() * N, 1 + r() * 3, 1 + r() * 3); }
    if (M.veios) { g.strokeStyle = 'rgba(140,138,134,.35)'; for (let i = 0; i < 6; i++) { g.lineWidth = 0.6 + r() * 2.2; g.beginPath(); let x = r() * N, y = 0; g.moveTo(x, y); while (y < N) { x += (r() - 0.5) * 40; y += 10 + r() * 30; g.lineTo(x, y); } g.stroke(); } }
    const jp = Math.max(1, (M.rejMm || 1) / 1000 / 2 * k); g.fillStyle = M.rej || '#555'; g.fillRect(0, 0, N, jp); g.fillRect(0, N - jp, N, jp); g.fillRect(0, 0, jp, N); g.fillRect(N - jp, 0, jp, N);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / tam, 1 / tam); if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
    t.userData = { compartilhado: true, piso263: true };
    const out = { map: t, brilho: M.brilho || 0 }; CACHE.set(ch, out); return out;
  }
  /* a cor que o piso ganha ao ser colocado (#b0b0b0, perfil do catálogo) e as cores neutras de fábrica não contam como "cor escolhida": a lajota continua bege */
  const CORES_FABRICA = ['#8a92a3', '#b0b0b0', '#9c9b95', '#a8a8a8'];
  const corPropria = (obj) => typeof obj.cor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.cor) && (obj.corEscolhida355 || CORES_FABRICA.indexOf(obj.cor.toLowerCase()) < 0);
  /* [355ª] "o objetivo é que a cor que aparece no campo de cor de preenchimento seja o que o objeto está naquele momento" — não era: nos pisos
     com desenho (lajota, cerâmica, cesteiro…) o 3D usa a cor da TEXTURA e o campo mostrava a cor guardada (#b0b0b0 de fábrica). Agora:
       • o campo "Preenchimento" mostra a cor média do desenho enquanto ninguém escolheu uma cor (MEDIA355: medida da textura de verdade quando o
         3D já a montou; antes disso, a cor-base conhecida do desenho);
       • escolher uma cor no campo (qualquer uma, inclusive a de fábrica) marca obj.corEscolhida355 e o desenho passa a ter ESSA cor média no 3D
         (a cor do material = escolhida ÷ média da textura, então o desenho e o rejunte continuam, só que no tom escolhido). */
  const MEDIA355 = { lajota30: '#a3a5a4', lajota60: '#a3a5a4', lajota394: '#b8baba', ceramica41: '#f1f1ef' };
  function media(tex) {
    if (!tex || !tex.image) return null; const ud = tex.userData || (tex.userData = {}); if (ud.media355) return ud.media355;
    try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; ud.media355 = [r / n, gg / n, b / n]; return ud.media355; } catch (e) { return null; }
  }
  const hex355 = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  /** aplica deslocamento/escala/giro/skew/espelho numa CÓPIA da textura (só texturas repetidas) */
  /* [356ª] "Sobre os Pisos vizinhos, não deve ser todos os pisos do mapa. Deve ser possível definir o que será vizinho, definindo um grupo de
     atuação, uma lista. Não dependendo assim de ter mesmo ângulo nem aplicar a todos os pisos do mapa." — texTransf354.grupo355 = nome do grupo.
     O 1º piso do grupo (na ordem do mapa) é a referência: os outros do grupo levam o desenho no sistema dele (posição E giro), então o desenho
     continua entre eles mesmo com ângulos diferentes; pisos de outros grupos ou sem grupo não são afetados. */
  function mapasCom(obj) { return [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].filter((m) => m && (m.objects || []).some((o) => o && o.id === obj.id)); }
  function grupoRef(obj) {
    const g = obj && obj.texTransf354 && obj.texTransf354.grupo355; if (!g) return null; const m = mapasCom(obj)[0]; if (!m) return null;
    const a = (m.objects || []).find((o) => o && (o.tipo === obj.tipo) && o.texTransf354 && o.texTransf354.grupo355 === g); if (!a) return null;
    return { O: { x: +a.x || 0, y: +a.y || 0 }, a0: +a.angulo || 0, w0: +a.largura || 0, d0: +a.profundidade || 0, ref: a, grupo: g };
  }
  function membrosGrupo(m, g, tipo) { return (m.objects || []).filter((o) => o && (!tipo || o.tipo === tipo) && o.texTransf354 && o.texTransf354.grupo355 === g); }
  function ajustar(T, tex, tr, obj) {
    if (!tex || !tex.isTexture || tex.wrapS !== T.RepeatWrapping) return tex;
    const G356 = tr.grupo355 ? grupoRef(obj) : null;
    if (G356) {   /* pattern = R(θ)·l + o, θ = ângulo do piso − ângulo da referência, o = R(−a0)·(C − O) (l = coordenadas locais do piso, em metros) */
      const t = tex.clone(); t.needsUpdate = true; t.userData = Object.assign({}, tex.userData || {}, { compartilhado: false, ajuste354: true });
      const esc0 = +tr.escala > 0 ? +tr.escala : 1, rx = tex.repeat.x / esc0 * (tr.espelharX ? -1 : 1), ry = tex.repeat.y / esc0 * (tr.espelharY ? -1 : 1);
      const ox = tex.offset.x - (+tr.offX || 0) / 100 * Math.abs(rx), oy = tex.offset.y - (+tr.offY || 0) / 100 * Math.abs(ry);
      const a = +obj.angulo || 0, th = a - G356.a0, ct = Math.cos(th), st = Math.sin(th), c0 = Math.cos(-G356.a0), s0 = Math.sin(-G356.a0), dx = (+obj.x || 0) - G356.O.x, dy = (+obj.y || 0) - G356.O.y;
      const o = { x: c0 * dx - s0 * dy, y: s0 * dx + c0 * dy };
      const giro = ((+tr.giro || 0) % 360) * Math.PI / 180, sk = Math.tan(((+tr.skew || 0) % 89) * Math.PI / 180);
      const A = new T.Matrix3().set(rx, 0, ox, 0, ry, oy, 0, 0, 1), Sk = new T.Matrix3().set(1, sk, 0, 0, 1, 0, 0, 0, 1), Gr = new T.Matrix3().set(Math.cos(giro), -Math.sin(giro), 0, Math.sin(giro), Math.cos(giro), 0, 0, 0, 1), W = new T.Matrix3().set(ct, -st, o.x, st, ct, o.y, 0, 0, 1);
      t.matrixAutoUpdate = false; t.matrix.copy(A).multiply(Sk).multiply(Gr).multiply(W);
      return t;
    }
    const t = tex.clone(); t.needsUpdate = true; t.userData = Object.assign({}, tex.userData || {}, { compartilhado: false, ajuste354: true });
    const esc0 = +tr.escala > 0 ? +tr.escala : 1, rx = tex.repeat.x / esc0 * (tr.espelharX ? -1 : 1), ry = tex.repeat.y / esc0 * (tr.espelharY ? -1 : 1);
    let ox = tex.offset.x - (+tr.offX || 0) / 100 * Math.abs(rx), oy = tex.offset.y - (+tr.offY || 0) / 100 * Math.abs(ry);
    if (tr.mundo && obj) {   /* o UV do Piso está em metros, em volta do próprio piso: somar a posição no mapa deixa o desenho contínuo entre pisos */
      const a = ((+obj.angulo || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), q = Math.round(a / (Math.PI / 2)) % 4, px = +obj.x || 0, py = +obj.y || 0;
      const [wx, wy] = q === 0 ? [px, py] : q === 1 ? [py, -px] : q === 2 ? [-px, -py] : [-py, px]; ox += wx * rx; oy += wy * ry;
    }
    const giro = ((+tr.giro || 0) % 360) * Math.PI / 180, sk = Math.tan(((+tr.skew || 0) % 89) * Math.PI / 180);
    if (!sk) { t.repeat.set(rx, ry); t.offset.set(ox, oy); t.rotation = giro; t.center.set(0, 0); }
    else { t.matrixAutoUpdate = false; const c = Math.cos(giro), s = Math.sin(giro); t.matrix.set(rx * c, -ry * s + rx * c * sk, ox, rx * s, ry * c + rx * s * sk, oy, 0, 0, 1); }
    return t;
  }
  function instalar() {
    const PC = window.PisoCustom; if (!PC || typeof PC.materialPadrao !== 'function') return false; if (PC._tex354) return true; PC._tex354 = true;
    const m0 = PC.materialPadrao;
    PC.materialPadrao = function (engine, obj, THREE, corPadrao, wireframe) {
      if (wireframe || !obj || !THREE) return m0.apply(this, arguments);
      const pad = this.padraoDe ? this.padraoDe(obj) : obj.padrao, T = THREE;
      let m = null;
      /* lajota 30/60 com material próprio — ou com a Cor de preenchimento */
      if (TAM[pad]) { let mat = obj.lajotaMat354 || 'padrao'; if (mat === 'padrao' && corPropria(obj)) mat = 'cor';
        if (mat !== 'padrao') { const tx = texLajota(T, mat, TAM[pad], obj.cor); const br = tx.brilho; m = br > 0 ? new T.MeshPhongMaterial({ map: tx.map, color: 0xffffff, shininess: br, specular: new T.Color(0.12, 0.12, 0.12).multiplyScalar(br / 60) }) : new T.MeshLambertMaterial({ map: tx.map, color: 0xffffff }); m.userData.lajota354 = mat; } }
      if (!m) m = m0.apply(this, arguments);
      /* [355ª] cor média do desenho (para o campo) e a cor escolhida tingindo o desenho */
      try { if (m && m.map && !(m.userData && m.userData.lajotaMat354)) { const a = media(m.map); if (a) { MEDIA355[pad] = hex355(a); if (obj.corEscolhida355 && corPropria(obj)) { const c = new T.Color(obj.cor), ca = new T.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, T.SRGBColorSpace); m.color.setRGB(c.r / Math.max(0.02, ca.r), c.g / Math.max(0.02, ca.g), c.b / Math.max(0.02, ca.b)); } } } } catch (e) { /* ignora */ }
      const tr = obj.texTransf354;
      if (m && tr && (tr.offX || tr.offY || tr.mundo || tr.grupo355 || tr.giro || tr.skew || tr.espelharX || tr.espelharY || (+tr.escala > 0 && +tr.escala !== 1))) {
        ['map', 'bumpMap', 'normalMap', 'roughnessMap'].forEach((k) => { if (m[k]) m[k] = ajustar(T, m[k], tr, obj); });
      }
      return m;
    };
    return true;
  }

  /* ───────── painel do Piso: material da lajota, ajuste da textura, desenho de referência, inverter ───────── */
  function desenho(obj, tr) {
    const w = Math.max(0.5, +obj.largura || 2), d = Math.max(0.5, +obj.profundidade || 2), k = Math.min(150 / w, 90 / d), W = w * k, D = d * k, x0 = (200 - W) / 2, y0 = (130 - D) / 2;
    const ex = tr.espelharX ? ' (invertido)' : '', ey = tr.espelharY ? ' (invertido)' : '';
    return '<svg viewBox="0 0 200 130" width="200" height="130" style="background:rgba(127,127,127,.08);border-radius:8px;display:block;margin:4px auto">'
      + '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + D + '" fill="rgba(148,163,184,.25)" stroke="currentColor" stroke-opacity=".7"/>'
      + '<text x="100" y="' + (y0 - 3) + '" font-size="9" text-anchor="middle" fill="currentColor">Cima (−Z)' + ey + '</text><text x="100" y="' + (y0 + D + 10) + '" font-size="9" text-anchor="middle" fill="currentColor">Baixo (+Z)' + ey + '</text>'
      + '<text x="' + (x0 - 3) + '" y="' + (y0 + D / 2) + '" font-size="9" text-anchor="end" fill="currentColor">Esq.' + ex + '</text><text x="' + (x0 + W + 3) + '" y="' + (y0 + D / 2) + '" font-size="9" fill="currentColor">Dir.' + ex + '</text>'
      + '<line x1="' + (x0 + 6) + '" y1="' + (y0 + D - 6) + '" x2="' + (x0 + 30) + '" y2="' + (y0 + D - 6) + '" stroke="#f97316" stroke-width="2" marker-end="url(#a354)"/><text x="' + (x0 + 33) + '" y="' + (y0 + D - 3) + '" font-size="8" fill="#f97316">X</text>'
      + '<line x1="' + (x0 + 6) + '" y1="' + (y0 + D - 6) + '" x2="' + (x0 + 6) + '" y2="' + (y0 + D - 28) + '" stroke="#22c55e" stroke-width="2" marker-end="url(#b354)"/><text x="' + (x0 + 9) + '" y="' + (y0 + D - 26) + '" font-size="8" fill="#22c55e">−Z</text>'
      + (w >= d ? '<line x1="' + (x0 + W * 0.25) + '" y1="' + (y0 + D / 2) + '" x2="' + (x0 + W * 0.75) + '" y2="' + (y0 + D / 2) + '" stroke="#38bdf8" stroke-dasharray="3 2" marker-end="url(#c354)"/>' : '<line x1="' + (x0 + W / 2) + '" y1="' + (y0 + D * 0.25) + '" x2="' + (x0 + W / 2) + '" y2="' + (y0 + D * 0.75) + '" stroke="#38bdf8" stroke-dasharray="3 2" marker-end="url(#c354)"/>')
      + '<text x="100" y="' + (y0 + D / 2 - 4) + '" font-size="8" text-anchor="middle" fill="#38bdf8">sequência das placas</text>'
      + '<defs><marker id="a354" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#f97316"/></marker><marker id="b354" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#22c55e"/></marker><marker id="c354" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#38bdf8"/></marker></defs></svg>';
  }
  function ctxDe(pn) { return pn.classList.contains('v3d-obj-props') || pn.closest('.view3d-wrap') ? (window.View3D || window.MapView) : window.MapView; }
  function gravar(pn, obj, patch) {
    const ids = obj.id, mapas = [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].filter(Boolean), vistos = new Set();
    mapas.forEach((m) => (m.objects || []).forEach((o) => { if (o.id === ids && !vistos.has(o)) { vistos.add(o); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(patch[k])); }); } }));
    try { const M = window.MapView; if (M && M._map) { M._saveMap && M._saveMap('🧭 textura do piso'); M._redrawDirty = true; } else if (window.DB && window.View3D && View3D._map) DB.saveMap(View3D._map); } catch (e) { /* ignora */ }
    try { const V = window.View3D, E = V && V._engine; if (E && E._ready && V._map) { const o = (E.mapData.objects || []).find((x) => x.id === ids); if (o && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } } catch (e) { /* ignora */ }
  }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      const sel = pn.querySelector('#obj-padrao'); if (!sel) return;
      const C = ctxDe(pn), m = C && C._map; const obj = m && (m.objects || []).find((o) => o && String(o.id) === pn.dataset.entityId); if (!obj || (obj.tipo !== 'piso' && obj.tipo !== 'teto')) return;
      const tr = obj.texTransf354 || {}, pad = sel.value, assin = [obj.id, pad, JSON.stringify(tr), obj.lajotaMat354 || '', obj.largura, obj.profundidade].join('|');
      /* [355ª] o campo Preenchimento mostra a cor que o piso tem (a média do desenho, se ninguém escolheu cor); escolher marca a cor como escolhida */
      const ic = pn.querySelector('#obj-cor');
      if (ic) {
        const texturado = pad && pad !== 'nenhum' && !(TAM[pad] && (obj.lajotaMat354 || 'padrao') !== 'padrao' && obj.lajotaMat354 !== 'cor');
        if (texturado && !corPropria(obj) && MEDIA355[pad] && document.activeElement !== ic && ic.value.toLowerCase() !== MEDIA355[pad]) { ic.value = MEDIA355[pad]; ic.title = 'Cor média do desenho "' + pad + '" (é a cor que o piso tem agora). Escolher outra cor tinge o desenho com ela.'; }
        if (!ic.dataset.c355) { ic.dataset.c355 = '1'; ic.addEventListener('change', () => { setTimeout(() => { const o2 = (m.objects || []).find((o) => o.id === obj.id) || obj; gravar(pn, o2, { corEscolhida355: true, cor: ic.value }); }, 60); }); }
      }
      let box = pn.querySelector('.tex354'); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return;   /* [360ª] campo em foco (setas ↑/↓ gravam a cada passo): não refaz a seção — antes o campo sumia, o foco se perdia e a rolagem pulava */ if (box) box.remove();
      box = document.createElement('div'); box.className = 'map-panel-section tex354'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0;border-left:3px solid #38bdf8;padding-left:6px';
      const n = (k, rot, st, tit) => '<label class="map-panel-field" style="flex:1;min-width:80px" title="' + esc(tit) + '"><span>' + rot + '</span><input type="number" data-t354="' + k + '" step="' + st + '" value="' + (tr[k] == null ? '' : tr[k]) + '"></label>';
      box.innerHTML = '<div class="map-panel-section-title">🧭 Ajuste da textura</div>'
        + (TAM[pad] ? '<label class="map-panel-field" title="Material da lajota (o desenho de 30 × 30 ou 60 × 60 cm continua): o vinílico preto é o da foto"><span>Material da lajota</span><select data-mat354>' + Object.keys(MATS).map((k) => '<option value="' + k + '"' + ((obj.lajotaMat354 || 'padrao') === k ? ' selected' : '') + '>' + esc(MATS[k].rot) + '</option>').join('') + '</select></label>' : '')
        + desenho(obj, tr)
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + n('offX', 'Deslocar X (cm)', 0.5, 'Desloca o desenho da textura para a direita (negativo: esquerda)') + n('offY', 'Deslocar Z (cm)', 0.5, 'Desloca o desenho para baixo na planta (negativo: para cima)') + n('escala', 'Escala', 0.05, '1 = tamanho real do desenho; 2 = o dobro') + '</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + n('giro', 'Girar (°)', 1, '[359ª] Gira o desenho da textura em qualquer ângulo (ex.: 45, 30, 12,5). Custa nada a mais: é só a conta das coordenadas da textura (a mesma imagem, sem gerar outra). No granilite, que é desenhado placa por placa no tamanho do piso, o giro não se aplica — use Inclinar para juntas em diagonal.') + n('skew', 'Inclinar (°)', 1, 'Inclina (cisalha) o desenho — paralelogramo') + '</div>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Soma a posição do piso no mapa: pisos encostados mostram o desenho contínuo, mesmo com medidas que não são múltiplas do desenho"><input type="checkbox" data-t354c="mundo" style="width:auto"' + (tr.mundo ? ' checked' : '') + '> Continuar o desenho entre pisos vizinhos</label>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn secondary sm" data-inv354="y" title="Troca a borda de cima com a de baixo, inverte a sequência das placas e espelha o desenho">⇅ Inverter cima ↔ baixo</button><button type="button" class="btn secondary sm" data-inv354="x" title="Troca a borda da esquerda com a da direita, inverte a sequência e espelha o desenho">⇆ Inverter esq. ↔ dir.</button><button type="button" class="btn secondary sm" data-zero354 title="Tira todos os ajustes desta seção">↺ Zerar</button></div>'
        + '<label class="map-panel-field" title="Pisos com o mesmo nome de grupo continuam o desenho entre si (o 1º do grupo é a referência), com qualquer ângulo. Vazio = sem grupo."><span>🔗 Grupo de continuidade</span><input type="text" data-grupo356 list="grupos356" value="' + esc(tr.grupo355 || '') + '" placeholder="(nenhum)" style="min-width:0"><datalist id="grupos356">' + [...new Set((m.objects || []).map((o) => o && o.texTransf354 && o.texTransf354.grupo355).filter(Boolean))].map((g) => '<option value="' + esc(g) + '">').join('') + '</datalist></label>'
        + (tr.grupo355 || tr.mundo ? '<div style="font-size:11.5px;margin:2px 0 4px;padding:4px 6px;border-radius:6px;background:rgba(56,189,248,.1)" data-viz355>' + vizinhosHtml(m, obj) + '</div>' : '')
        + '<div style="font-size:11px;opacity:.75">Os ajustes valem para as texturas repetidas (lajota, cesteiro, carpete, brita, vinílico, manta) e, no granilite, Deslocar X/Z movem as placas, Inclinar inclina as juntas do miolo (a borda fica reta) e "Continuar o desenho" alinha as juntas no mapa.</div>';
      const ref = pn.querySelector('#obj-pisoref-wrap') || (sel.closest('label') || sel); ref.after(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => {
        const el = e.target, o2 = (m.objects || []).find((o) => o.id === obj.id) || obj, t2 = Object.assign({}, o2.texTransf354 || {});
        if (el.dataset.mat354 != null) { gravar(pn, o2, { lajotaMat354: el.value === 'padrao' ? undefined : el.value }); return; }
        if (el.dataset.t354) { const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) t2[el.dataset.t354] = v; else delete t2[el.dataset.t354]; }
        if (el.dataset.t354c) t2[el.dataset.t354c] = el.checked;
        if (el.dataset.grupo356 != null) { const g = String(el.value || '').trim().slice(0, 40); if (g) t2.grupo355 = g; else delete t2.grupo355; gravar(pn, o2, { texTransf354: t2 }); refazerGrupo(m, g || (o2.texTransf354 || {}).grupo355); return; }
        gravar(pn, o2, { texTransf354: t2 });
      });
      box.addEventListener('click', (e) => {
        const sv = e.target.closest('[data-viz355sel]'); if (sv) { selecionarGrupo(m, obj); return; }
        const b = e.target.closest('[data-inv354],[data-zero354]'); if (!b) return; const o2 = (m.objects || []).find((o) => o.id === obj.id) || obj;
        if (b.dataset.zero354 != null) { gravar(pn, o2, { texTransf354: undefined }); return; }
        const eixo = b.dataset.inv354, t2 = Object.assign({}, o2.texTransf354 || {}), pr = JSON.parse(JSON.stringify(o2.pisoRef || {}));
        if (eixo === 'y') t2.espelharY = !t2.espelharY; else t2.espelharX = !t2.espelharX;
        const troca = (g, a, c) => { if (!pr[g]) return; const x = pr[g][a]; pr[g][a] = pr[g][c]; pr[g][c] = x; };
        if (eixo === 'y') { troca('granilite', 'bCima', 'bBaixo'); troca('cesteiro', 'cima', 'baixo'); } else { troca('granilite', 'bEsq', 'bDir'); troca('cesteiro', 'esq', 'dir'); }
        const w = +o2.largura || 0, d = +o2.profundidade || 0, seqNoEixo = (eixo === 'x') === (w >= d);
        if (pr.granilite && pr.granilite.seq && seqNoEixo) pr.granilite.seq = String(pr.granilite.seq).trim().split(/[\s,;+/]+/).filter(Boolean).reverse().join(' ');
        gravar(pn, o2, { texTransf354: t2, pisoRef: Object.keys(pr).length ? pr : undefined });
      });
    });
  }
  /* [355ª] "verifique se já há algum jeito de indicar o que é considerado como vizinho, qual o critério. Isso deve ficar claro para que [...] se
     evite que os pisos do cenário inteiro fiquem com as texturas deslocadas. Verifique quanto à variação de altura entre os pisos vizinhos."
     Critério (o que o código faz): "Continuar o desenho" não procura vizinhos — põe o desenho numa grade ÚNICA do mapa (a posição do piso é
     somada). Então TODOS os pisos com a opção ligada e com o mesmo giro (0/90/180/270°) e o mesmo desenho/escala ficam alinhados entre si,
     encostados ou não; os sem a opção não mudam. A altura não entra: a grade é em planta (X e Z), então pisos em alturas diferentes (degrau,
     rampa, desnível) mostram o desenho alinhado visto de cima, cada um na sua altura. Giro fora de múltiplos de 90° usa o múltiplo mais
     próximo (o desenho não fica contínuo). O painel agora diz isso, conta quantos pisos continuam junto (e quantos estão encostados) e
     seleciona esses pisos no 2D. */
  const quad = (o) => { const a = ((+o.angulo || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return Math.round(a / (Math.PI / 2)) % 4; };
  function grupo(m, obj) {
    const q = quad(obj), pad = (o) => (window.PisoCustom && PisoCustom.padraoDe ? PisoCustom.padraoDe(o) : o.padrao) || '', p0 = pad(obj), e0 = +((obj.texTransf354 || {}).escala) || 1;
    return (m.objects || []).filter((o) => o && o !== obj && (o.tipo === obj.tipo) && o.texTransf354 && o.texTransf354.mundo && !o.texTransf354.grupo355 && quad(o) === q && pad(o) === p0 && (+o.texTransf354.escala || 1) === e0);
  }
  const caixaDe = (o) => { const w = +o.largura || 0, d = +o.profundidade || 0, q = quad(o) % 2; const W = q ? d : w, D = q ? w : d; return { x0: (+o.x || 0) - W / 2, x1: (+o.x || 0) + W / 2, y0: (+o.y || 0) - D / 2, y1: (+o.y || 0) + D / 2 }; };
  function vizinhosHtml(m, obj) {
    const g356 = obj.texTransf354 && obj.texTransf354.grupo355;
    if (g356) {
      const L = membrosGrupo(m, g356, obj.tipo), ref = L[0];
      return '🔗 <b>Grupo «' + esc(g356) + '»: ' + L.length + ' piso' + (L.length === 1 ? '' : 's') + '</b>' + (ref ? ' · referência: ' + esc(ref.nome || ref.id) + (ref === obj ? ' (este)' : '') : '')
        + '<br><span style="opacity:.8">Só os pisos deste grupo continuam o desenho entre si, com qualquer ângulo (o desenho segue a posição e o giro da referência). Os outros pisos não mudam. A altura não muda o desenho.</span>'
        + ' <button type="button" class="btn secondary sm" data-viz355sel style="margin-top:3px">🔎 Selecionar o grupo no 2D</button>';
    }
    const G = grupo(m, obj), a = caixaDe(obj), tol = 0.02, y0 = (+obj.piso || 0) * ((m.alturaPiso) || 2.8) + (+obj.elevacao || 0);
    const enc = G.filter((o) => { const b = caixaDe(o); return b.x0 <= a.x1 + tol && b.x1 >= a.x0 - tol && b.y0 <= a.y1 + tol && b.y1 >= a.y0 - tol; });
    const alt = enc.filter((o) => Math.abs(((+o.piso || 0) * ((m.alturaPiso) || 2.8) + (+o.elevacao || 0)) - y0) > 0.005).length;
    return '🔗 <b>Continua o desenho com ' + G.length + ' piso' + (G.length === 1 ? '' : 's') + '</b> (' + enc.length + ' encostado' + (enc.length === 1 ? '' : 's') + ' a até 2 cm' + (alt ? ', ' + alt + ' em outra altura' : '') + ').'
      + '<br><span style="opacity:.8">Critério: todos os pisos com esta opção, o mesmo giro (0/90/180/270°), o mesmo desenho e a mesma escala seguem uma grade única do mapa, encostados ou não. A altura não muda o desenho (a grade é em planta): num desnível, o desenho fica alinhado visto de cima.</span>'
      + (G.length ? ' <button type="button" class="btn secondary sm" data-viz355sel style="margin-top:3px">🔎 Selecionar no 2D</button>' : '');
  }
  function selecionarGrupo(m, obj) {
    const M = window.MapView; if (!M || M._map !== m) { try { Utils.toast('Abra o Mapa 2D para ver a seleção.'); } catch (e) { /* ignora */ } return; }
    const g356 = obj.texTransf354 && obj.texTransf354.grupo355, ids = (g356 ? membrosGrupo(m, g356, obj.tipo) : [obj].concat(grupo(m, obj))).map((o) => 'object:' + o.id); M._toolSelection = new Set(ids); M._redrawDirty = true;
    try { Utils.toast('🔎 ' + ids.length + ' pisos com o desenho contínuo selecionados.', { duration: 2600 }); } catch (e) { /* ignora */ }
  }
  /* Configurações 2D › "Piso no 2D" (ver js/objecttypes/piso-custom.js) */
  function opcao2D() {
    const ref = document.getElementById('mc-colar-modo354'); if (!ref) return; const lb = ref.closest('label'); if (!lb || lb.parentNode.querySelector('#mc-pisocor354')) return;
    const v = ((window.MapConfig && MapConfig._cache) || {}).pisoCor2D354 || 'padrao';
    const d = document.createElement('label'); d.className = 'radio-opt';
    d.innerHTML = '<span style="flex:1"><span class="t">🧱 Piso no 2D</span><br><span class="d">Padrão: todos os pisos com a mesma cor de representação na planta. A "Cor de preenchimento" de cada piso continua valendo no 3D.</span><select id="mc-pisocor354" style="margin-top:4px;max-width:100%"><option value="padrao"' + (v === 'padrao' ? ' selected' : '') + '>Mesma representação para todos os pisos (padrão)</option><option value="cor"' + (v === 'cor' ? ' selected' : '') + '>Cor de preenchimento de cada piso</option></select></span>';
    lb.after(d); d.querySelector('select').addEventListener('change', async (e) => { await MapConfig.set({ pisoCor2D354: e.target.value }); try { if (window.MapView) MapView._redrawDirty = true; } catch (er) { /* ignora */ } });
  }
  function iniciar() { if (!instalar()) setTimeout(iniciar, 700); }
  iniciar(); setInterval(() => { try { painel(); opcao2D(); } catch (e) { /* ignora */ } }, 500);
  /* mudou o grupo (ou a referência): os pisos do grupo são refeitos no 3D */
  function refazerGrupo(m, g) {
    if (!g) return; try { const V = window.View3D, E = V && V._engine; if (!E || !E._ready || !E.rebuildObjectIncremental) return; membrosGrupo(E.mapData || {}, g).forEach((o) => { try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }); } catch (e) { /* ignora */ }
  }
  window.PisosTexturas354 = { MATS, texLajota, ajustar, desenho, grupoRef, membrosGrupo };
})();
