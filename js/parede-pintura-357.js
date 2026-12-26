/* js/parede-pintura-357.js — [357ª] PAREDE: A COR ESCOLHIDA COMO PINTURA POR CIMA DA TEXTURA, OU SÓ A COR (window.ParedePintura357)
 *
 * Pedido (verbatim): "Sobre as texturas da parede, ao colocar uma cor de preenchimento, deve ser possível ficar como se fosse uma pintura por
 * cima do concreto, por exemplo. Ou apenas a cor sem considerar textura."
 *
 * Causa: com uma Cor escolhida, a textura da parede (tijolo laminado, cerâmica, grês, cobogó, carpete, tecido) era TINGIDA — a cor multiplica
 * o desenho, que continua com as cores dele por baixo; o concreto aparente nem tinha desenho (era só um cinza).
 * O que faz: janela da Parede › 🎨 Material e cor › "🖌️ A cor sobre a textura" (w.pintura357):
 *   • 'tingir' (era o padrão até a 362ª): a cor tinge o desenho;
 *   • 'pintura' (PADRÃO desde a 363ª — "Não somente a cor, certifique-se que seja como uma pintura sobre a textura aplicada."): PINTURA POR CIMA — a face fica com a cor escolhida e o desenho vira só relevo (tons de cinza em torno de 1, mais o mapa de
 *     relevo): juntas, poros e ranhuras continuam aparecendo, como tinta passada sobre o concreto/tijolo; o concreto ganha o desenho de
 *     concreto liso (Materiais284) para a tinta ter onde "assentar"; o brilho da cerâmica vira o de tinta fosca;
 *   • 'lisa': SÓ A COR — a textura sai e fica a cor lisa.
 *   Vale para cada face que tem cor própria: face A (Cor da parede), face B (cor da face B) e as outras faces (cor própria delas).
 * No 3D: engine3d.js › addWallBox chama ParedePintura357.aplicar(...) logo depois de montar os materiais da caixa (antes do 🔥 Assar).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  /* [359ª] "No campo 'A cor sobre a textura, deve ter alguma opção que desabilita a cor para ficar só o material da textura. Selecionando esta
     opção, o campo Cor deve ficar esmaecido e desativado." — 'semcor': a cor escolhida fica guardada (w.corGuardada359, com as das faces B e
     outras) e sai da parede: 2D, 3D e exportação mostram só o material; voltar a outra opção devolve a cor. O campo Cor fica esmaecido e travado. */
  const MODOS = [['pintura', 'Pintura por cima da textura (padrão: o desenho vira relevo)'], ['tingir', 'A cor tinge o desenho'], ['lisa', 'Só a cor, sem a textura'], ['semcor', 'Sem cor: só o material da textura (a cor fica desativada)']];
  const modo = (w) => { const v = w && w.pintura357; return v === 'tingir' || v === 'lisa' || v === 'semcor' ? v : 'pintura'; };   /* [363ª D] sem escolha = pintura por cima */
  function guardarCor(w) {
    const g = { a: w.colorRGB ? w.colorRGB.slice() : null, b: w.faceB326 && w.faceB326.cor ? w.faceB326.cor : null, o: w.faceOutras329 && w.faceOutras329.cor ? w.faceOutras329.cor : null };
    if (!g.a && !g.b && !g.o) return; w.corGuardada359 = g; delete w.colorRGB; if (g.b) delete w.faceB326.cor; if (g.o) delete w.faceOutras329.cor;
  }
  function devolverCor(w) {
    const g = w.corGuardada359; if (!g) return; delete w.corGuardada359;
    if (g.a && !w.colorRGB) w.colorRGB = g.a; if (g.b && w.faceB326 && !w.faceB326.cor) w.faceB326.cor = g.b; if (g.o && w.faceOutras329 && !w.faceOutras329.cor) w.faceOutras329.cor = g.o;
  }
  /* o campo Cor da parede esmaecido e travado no 'semcor' */
  function travarCor(pn, w) {
    const sem = modo(w) === 'semcor', inp = pn.querySelector('#wall-cor'); if (!inp) return; const f = inp.closest('.map-panel-field') || inp.parentElement;
    if (inp.disabled !== sem) { inp.disabled = sem; const r = pn.querySelector('#wall-cor-reset'); if (r && sem) r.disabled = true; }
    if (f) { f.style.opacity = sem ? '0.45' : ''; f.title = sem ? 'Desativada: "🖌️ A cor sobre a textura" está em "Sem cor" (só o material). Escolha outra opção lá para voltar a usar a cor.' : f.title; }
  }
  const hexRGB = (h) => (typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : null);
  /* imagem do desenho → tons de cinza normalizados (média ≈ 1, contraste reduzido): é o "relevo" que aparece por baixo da tinta */
  const _cinza = new WeakMap();
  function cinza(img) {
    if (!img) return null; if (_cinza.has(img)) return _cinza.get(img);
    const w0 = img.naturalWidth || img.videoWidth || img.width, h0 = img.naturalHeight || img.videoHeight || img.height; if (!w0 || !h0) return null;
    const k = Math.min(1, 512 / Math.max(w0, h0)), W = Math.max(8, Math.round(w0 * k)), H = Math.max(8, Math.round(h0 * k));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    try { g.drawImage(img, 0, 0, W, H); } catch (e) { return null; }
    let d; try { d = g.getImageData(0, 0, W, H); } catch (e) { return null; }   /* imagem de outra origem (file:///): sem leitura dos pixels */
    const a = d.data, n = W * H; let soma = 0; const L = new Float32Array(n);
    for (let i = 0; i < n; i++) { const l = 0.2126 * a[i * 4] + 0.7152 * a[i * 4 + 1] + 0.0722 * a[i * 4 + 2]; L[i] = l; soma += l; }
    const m = Math.max(1, soma / n);
    for (let i = 0; i < n; i++) { const v = Math.max(0.55, Math.min(1, 0.96 - 0.38 * (1 - L[i] / m))); const b = Math.round(v * 255); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); _cinza.set(img, cv); return cv;
  }
  function texRelevo(T, tx) {
    const img = tx && tx.image; const cv = cinza(img); if (!cv) return null;
    const t2 = tx.clone(); t2.image = cv; t2.needsUpdate = true; if (T.SRGBColorSpace) t2.colorSpace = T.SRGBColorSpace; t2.userData = Object.assign({}, t2.userData, { relevo357: true }); return t2;
  }
  /* espera a imagem da textura ficar pronta (até 15 s), olhando de 0,25 em 0,25 s — a textura do tijolo laminado troca a imagem ao carregar */
  const _fila = []; let _tm = 0;
  function esperar(tenta, feito) { _fila.push({ tenta, feito, ate: performance.now() + 15000 }); if (!_tm) _tm = setInterval(() => { for (let i = _fila.length - 1; i >= 0; i--) { const f = _fila[i]; let r = null; try { r = f.tenta(); } catch (e) { /* ignora */ } if (r) { try { f.feito(r); } catch (e) { /* ignora */ } _fila.splice(i, 1); } else if (performance.now() > f.ate) _fila.splice(i, 1); } if (!_fila.length) { clearInterval(_tm); _tm = 0; } }, 250); }
  let _conc = null;
  function texConcreto(T) {
    if (_conc) return _conc; const M = window.Materiais284; let base = null; try { base = M && M.texConcretoLiso && M.texConcretoLiso(T); } catch (e) { /* ignora */ }
    if (!base || !base.image) { /* desenho próprio: manchas e poros de concreto (canvas 256 px = 1 m) */
      const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.fillStyle = '#9b9ea1'; g.fillRect(0, 0, N, N);
      let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 900; i++) { const c = 120 + rnd() * 70 | 0; g.fillStyle = 'rgba(' + c + ',' + c + ',' + (c + 3) + ',' + (0.08 + rnd() * 0.15) + ')'; g.beginPath(); g.arc(rnd() * N, rnd() * N, 1 + rnd() * 9, 0, 7); g.fill(); }
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(60,60,62,' + (0.25 + rnd() * 0.4) + ')'; g.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 2, 1 + rnd() * 2); }
      base = new T.CanvasTexture(cv);
    }
    _conc = base; return _conc;
  }
  /* cor escolhida de cada material da caixa (null = a face não tem cor própria → nada muda nela) */
  function corDaFace(w, idx) {
    const A = w.colorRGB && w.colorRGB.length >= 3 ? w.colorRGB : null;
    const fb = w.faceB326 && w.faceB326.ativo ? w.faceB326 : null, fo = w.faceOutras329 && w.faceOutras329.modo && w.faceOutras329.modo !== 'a' ? w.faceOutras329 : null;
    if (idx === 1) return fb ? hexRGB(fb.cor) : A;
    if (idx >= 2) { if (fo && fo.modo === 'proprio') return hexRGB(fo.cor); if (fo && fo.modo === 'b') return fb ? hexRGB(fb.cor) : A; return A; }
    return A;
  }
  function matFace(w, idx) {
    const fb = w.faceB326 && w.faceB326.ativo ? w.faceB326 : null, fo = w.faceOutras329 && w.faceOutras329.modo && w.faceOutras329.modo !== 'a' ? w.faceOutras329 : null;
    if (idx === 1 && fb) return fb.material || 'padrao';
    if (idx >= 2 && fo) return fo.modo === 'proprio' ? (fo.material || 'concreto') : (fb ? fb.material || 'padrao' : w.material || 'padrao');
    return w.material || 'padrao';
  }
  function tratar(T, w, m, rgb, mat, segLen, segH, md) {
    if (!m || m.userData && (m.userData.paredeVidro || m.userData.pintura357)) return m;
    const nm = m.clone(); nm.userData = Object.assign({}, m.userData, { pintura357: md }); const cor = new T.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
    if (md === 'lisa') { nm.map = null; nm.bumpMap = null; nm.color.copy(cor); if (nm.shininess != null) nm.shininess = Math.min(nm.shininess, 12); nm.needsUpdate = true; return nm; }
    /* pintura por cima */
    let tx = m.map; let rel = null;
    if (tx) {
      const img = tx.image, pronta = img && (img.complete !== false) && (img.naturalWidth || img.width);
      if (pronta) rel = texRelevo(T, tx);
      else esperar(() => { const im = tx.image; return im && im.complete !== false && (im.naturalWidth || im.width) ? texRelevo(T, tx) : null; }, (r2) => { nm.map = r2; nm.bumpMap = r2; nm.bumpScale = 1.2; nm.needsUpdate = true; });   /* a imagem do desenho ainda carrega (ou é trocada depois) */
    } else if (mat === 'concreto' || mat === 'padrao' || mat === 'drywall' || mat === 'tijolo') {
      const base = texConcreto(T); rel = texRelevo(T, base);
      if (rel) { rel.wrapS = rel.wrapT = T.RepeatWrapping; const tile = mat === 'concreto' ? 1 : 0.6; rel.repeat.set(Math.max(0.05, segLen / tile), Math.max(0.05, segH / tile)); }
    }
    if (rel) { nm.map = rel; nm.bumpMap = rel; nm.bumpScale = mat === 'concreto' || !tx ? 0.6 : 1.2; }
    nm.color.copy(cor); if (nm.shininess != null) { nm.shininess = 6; if (nm.specular) nm.specular.setHex(0x111111); }
    nm.needsUpdate = true; return nm;
  }
  /** chamada por engine3d.js › addWallBox com a malha pronta (material único ou 6 materiais, um por face da BoxGeometry) */
  function aplicar(T, w, mesh, segLen, segH) {
    const md = modo(w); if (md === 'tingir' || md === 'semcor' || !mesh) return;   /* [359ª] 'semcor': a cor já saiu da parede (guardada em corGuardada359) */
    const arr = Array.isArray(mesh.material) ? mesh.material.slice() : [mesh.material, mesh.material, mesh.material, mesh.material, mesh.material, mesh.material];
    const feitos = new Map(); let mudou = false;
    for (let i = 0; i < arr.length; i++) {
      const idx = i === 0 ? 0 : i === 1 ? 1 : 2, rgb = corDaFace(w, idx); if (!rgb) continue;
      const chave = arr[i].uuid + '|' + rgb.join(','); if (!feitos.has(chave)) feitos.set(chave, tratar(T, w, arr[i], rgb, matFace(w, idx), segLen, segH, md));
      const nm = feitos.get(chave); if (nm !== arr[i]) { arr[i] = nm; mudou = true; }
    }
    if (!mudou) return;
    const unico = arr.every((x) => x === arr[0]); mesh.material = unico ? arr[0] : arr;
  }
  /* janela da Parede (2D e Ver em 3D) › 🎨 Material e cor */
  function html(w) {
    const v = modo(w), temCor = !!(w.colorRGB || (w.faceB326 && w.faceB326.ativo && w.faceB326.cor) || (w.faceOutras329 && w.faceOutras329.cor));
    return '<label class="map-panel-field" id="pp357" title="Como a cor escolhida fica sobre a textura do material (concreto, tijolo, cerâmica, grês…)"><span>🖌️ A cor sobre a textura' + (temCor || v === 'semcor' ? '' : ' <span style="opacity:.6;font-size:11px">(escolha uma Cor para ter efeito)</span>') + '</span><select id="pp357-modo">'
      + MODOS.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>';
  }
  const rodar = () => [window.MapView, window.View3D].forEach((M) => {
    try {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !pn.getClientRects().length || !M._map) return;
      const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w || w.divisoria) return;
      const sec = pn.querySelector('#wall-sec-mat'); if (!sec) return;
      travarCor(pn, w);   /* [359ª] */
      const h = html(w); let box = pn.querySelector('#pp357'); if (box && box.dataset.h === h) return; if (box && box.contains(document.activeElement)) return;
      const tmp = document.createElement('div'); tmp.innerHTML = h; const novo = tmp.firstChild; novo.dataset.h = h;
      const fb = pn.querySelector('#faceb326'); if (box) box.replaceWith(novo); else if (fb && fb.parentNode === sec) sec.insertBefore(novo, fb); else sec.appendChild(novo);
      novo.querySelector('select').addEventListener('change', (e) => {
        const antes = w.pintura357, depois = e.target.value === 'pintura' ? undefined : e.target.value;
        const porV = (v) => { if (v === 'semcor') guardarCor(w); else devolverCor(w); if (v) w.pintura357 = v; else delete w.pintura357; M._saveMap('Cor sobre a textura da parede'); M._redrawDirty = true;
          travarCor(pn, w); try { const E = window.View3D && View3D._engine; if (E && E.rebuildWallIncremental) E.rebuildWallIncremental(w); } catch (er) { /* ignora */ } };
        try { if (window.History && History.push) History.push({ label: 'Cor sobre a textura da parede', undo: () => porV(antes), redo: () => porV(depois) }); } catch (er) { /* ignora */ }
        porV(depois);
      });
    } catch (e) { /* ignora */ }
  });
  setInterval(rodar, 400); if (window.AoPainel332) try { AoPainel332(rodar); } catch (e) { /* ignora */ }
  window.ParedePintura357 = { aplicar, modo, MODOS, cinza, guardarCor, devolverCor };
})();
