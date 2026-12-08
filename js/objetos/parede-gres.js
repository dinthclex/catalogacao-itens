/* =====================================================================================================================
 * js/objetos/parede-gres.js — [282ª rodada, 23/10/2026] PAREDE DE PEDRA GRÊS (material da parede) — window.ParedeGres282.
 *
 * Pedido: "Sobre o objeto 'Parede': Deve ser possível colocar a textura de pedra grês e as opções de modificação, juntas, limo, coloração."
 *   • Material "Pedra grês (blocos de arenito)" na lista de materiais da parede (painel 📏 Parede › 🎨 Material e cor).
 *   • Seção "🪨 Pedra grês" (aparece com esse material): comprimento e altura do bloco (fiada), junta (largura e cor), acabamento rústico
 *     (picotado) ou serrado, tom (natural, rosado, acinzentado, amarelado), limo (ligado/desligado, até que altura e intensidade). A cor da
 *     parede, se escolhida, tinge a textura (como no tijolo laminado e na cerâmica).
 *   • Mesma textura das pedras do canteiro (js/objetos/rampa-canteiro.js › desenharPedras), repetida pelo tamanho real de cada trecho da
 *     parede (o módulo = 2 blocos × 2 fiadas, aparelho corrido); o limo é uma mancha esverdeada que sobe da base (cor por vértice, sem textura
 *     extra), mais forte junto do chão.
 * Dados: w.material = 'gres'; w.gres = { blocoC, blocoA, junta, corJunta, acabamento, tom, limo, limoAlt, limoInt } (metros).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PAD = { blocoC: 0.30, blocoA: 0.15, junta: 0.012, corJunta: '#d9d2c3', acabamento: 'rustico', tom: 'natural', limo: true, limoAlt: 0.6, limoInt: 0.6 };
  const TONS = { natural: 'Natural (bege)', rosado: 'Rosado', cinza: 'Acinzentado', amarelado: 'Amarelado' };
  const cfg = (w) => Object.assign({}, PAD, (w && w.gres) || {});
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const _tex = new Map();
  function textura(THREE, s) {
    const C = window.ODCanteiro282; if (!C || !C.desenharPedras) return null;
    const cb = cl(num(s.blocoC, 0.3), 0.05, 3), hc = cl(num(s.blocoA, 0.15), 0.03, 2), j = cl(num(s.junta, 0.012), 0.001, 0.06);
    const tons = (C.TONS && C.TONS[s.tom]) || (C.TONS && C.TONS.natural) || ['#b9a48e'], chave = 'paredeGres282_' + [cb, hc, j].map((v) => v.toFixed(3)).join('x') + s.tom + s.acabamento + s.corJunta;
    if (_tex.has(chave)) return { tx: _tex.get(chave), cb, hc };
    const W = 512, H = cl(Math.round(W * hc / cb), 64, 1024), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    C.desenharPedras(cv.getContext('2d'), W, H, { cb, hc, j, tons, rust: s.acabamento !== 'serrado', limo: false, corJunta: s.corJunta || '#d9d2c3' }, chave);
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    _tex.set(chave, tx); return { tx, cb, hc };
  }
  /** [284ª] "tijolo/pedra grês com ALINHAMENTO entre as faces laterais e as faces de cima/baixo": as UVs da caixa do trecho saem da POSIÇÃO de
   *  cada vértice (não das UVs 0…1 de cada face, que nas duas faces compridas correm em sentidos opostos — as juntas de uma face não batiam com as
   *  da outra nem com as do topo). s = distância ao longo do trecho (a mesma nas duas faces compridas, no topo e na base), contínua de um trecho
   *  para o outro (t0); nas cabeceiras a contagem continua dobrando a quina (as juntas verticais "viram" a esquina); topo e base usam a mesma
   *  posição ao longo e, na largura, a faixa `banda(frac)` (metros na altura da textura — ex.: dentro de um bloco da fiada de cima), então as
   *  juntas de topo do tijolo/pedra de cima ficam exatamente sobre as juntas da face. mu × mv = tamanho do módulo da textura (m). */
  function uvParedePorPosicao(geo, segLen, segH, t0, y0, mu, mv, banda) {
    const uv = geo.attributes.uv, nr = geo.attributes.normal, ps = geo.attributes.position; geo.computeBoundingBox();
    const bb = geo.boundingBox, zmax = bb.max.z, zmin = bb.min.z, xmax = bb.max.x, xmin = bb.min.x, ymin = bb.min.y, esp = Math.max(1e-4, xmax - xmin), L = Math.max(1e-4, zmax - zmin);
    const sAl = (z) => t0 + (zmax - z) * segLen / L, hY = (y) => y0 + (y - ymin);
    const bandaF = banda || ((frac) => y0 + segH - 0.02 - frac * Math.min(0.08, segH * 0.1));
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i)), x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i);
      if (ax >= ay && ax >= az) uv.setXY(i, sAl(z) / mu, hY(y) / mv);
      else if (az >= ay) { const naPonta0 = nr.getZ(i) > 0, d = (xmax - x); uv.setXY(i, (naPonta0 ? t0 - d : t0 + segLen + d) / mu, hY(y) / mv); }
      else uv.setXY(i, sAl(z) / mu, bandaF((xmax - x) / esp) / mv);
    }
    uv.needsUpdate = true;
  }
  /** Material de um trecho da parede (segLen × segH, começando em t0 ao longo e y0 de altura) + limo por cor de vértice na geometria. */
  function material(THREE, w, segLen, segH, t0, y0, cor, geo) {
    const s = cfg(w), T = textura(THREE, s); if (!T) return null;
    const tx = T.tx.clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(0.02, segLen / (2 * T.cb)), Math.max(0.02, segH / (2 * T.hc))); tx.offset.set((t0 / (2 * T.cb)) % 1, (y0 / (2 * T.hc)) % 1);
    const m = new THREE.MeshLambertMaterial({ color: w.colorRGB ? cor : new THREE.Color(0xffffff), map: tx }); m.userData.texTijoloClone = true;
    /* [283ª] "as laterais da parede devem ficar com a textura da pedra grês também (como no topo do Canteiro de caixa simples)": a caixa
       tinha UV 0…1 em cada face e a repetição era a da face comprida — nas cabeceiras e no topo (com só a espessura de largura) a textura
       ficava espremida/esticada. Agora as UVs são refeitas por face, em unidades do módulo da textura (2 blocos × 2 fiadas), e a repetição
       vai para 1: faces compridas como antes (ao longo × altura, continuando de um trecho para o outro), cabeceiras (espessura × altura, com
       as fiadas nas mesmas alturas) e topo/base (ao longo × espessura, dentro da faixa de UM bloco da fiada de cima: só as juntas de topo). */
    const refazerUV = () => {
      const pr = geo && geo.parameters; if (!(geo && geo.type === 'BoxGeometry' && pr && geo.attributes.uv && geo.attributes.normal)) return false;
      const jj = cl(num(s.junta, 0.012), 0.001, 0.06), yTopo = y0 + segH, fTopo = Math.floor((yTopo - 1e-6) / T.hc);
      const banda = (frac) => (fTopo * T.hc + jj / 2 + 0.02 + frac * Math.max(0.01, T.hc - jj - 0.04));
      uvParedePorPosicao(geo, segLen, segH, t0, y0, 2 * T.cb, 2 * T.hc, banda);
      tx.repeat.set(1, 1); tx.offset.set(0, 0); return true;
    };
    if (s.limo && geo && geo.attributes && geo.attributes.position) {
      /* a caixa da parede tem só 2 vértices na altura → o degradê do limo se espalharia pela parede inteira: subdivide a caixa na vertical
         (mesmas medidas, UVs e posição; só mais faixas) para o limo ficar na altura escolhida */
      try { const pr = geo.parameters; if (geo.type === 'BoxGeometry' && pr && !(pr.heightSegments > 1)) { geo.computeBoundingBox(); const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
        const nb = new THREE.BoxGeometry(pr.width, pr.height, pr.depth, 1, Math.max(2, Math.min(48, Math.ceil(pr.height / 0.08))), 1); nb.translate(c.x, c.y, c.z);
        geo.setIndex(nb.index); ['position', 'normal', 'uv'].forEach((k) => geo.setAttribute(k, nb.attributes[k])); geo.clearGroups(); nb.groups.forEach((g) => geo.addGroup(g.start, g.count, g.materialIndex)); } } catch (e) { /* ignora */ }
      const p = geo.attributes.position, hl = Math.max(0.05, num(s.limoAlt, 0.6)), k = cl(num(s.limoInt, 0.6), 0, 1), cols = new Float32Array(p.count * 3);
      geo.computeBoundingBox(); const ymin = geo.boundingBox.min.y;
      for (let i = 0; i < p.count; i++) { const hgt = y0 + (p.getY(i) - ymin), f = k * Math.pow(cl(1 - hgt / hl, 0, 1), 1.2); cols[i * 3] = 1 - f * 0.55; cols[i * 3 + 1] = 1 - f * 0.32; cols[i * 3 + 2] = 1 - f * 0.7; }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); m.vertexColors = true;
    }
    try { refazerUV(); } catch (e) { /* ignora */ }
    return m;
  }
  function painelHtml(w) {
    const s = cfg(w), on = w && w.material === 'gres', cm = (v) => Math.round(v * 1000) / 10;
    const n = (id, rot, v, ex, tit) => '<label class="map-panel-field" style="flex:1;min-width:100px" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + v + '"' + (ex || '') + '></label>';
    return '<div id="wall-gres282" style="display:' + (on ? 'block' : 'none') + ';border-left:3px solid #b9a48e;padding-left:6px;margin:4px 0">'
      + '<div style="font-size:12px;font-weight:600;margin:2px 0">🪨 Pedra grês</div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + n('wg-c', 'Bloco — comprimento (cm)', cm(s.blocoC), ' min="5" max="300"') + n('wg-a', 'Bloco — altura da fiada (cm)', cm(s.blocoA), ' min="3" max="200"') + n('wg-j', 'Junta (cm)', cm(s.junta), ' min="0.1" max="6"') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><label class="map-panel-field" style="flex:1"><span>Acabamento</span><select id="wg-acab"><option value="rustico"' + (s.acabamento !== 'serrado' ? ' selected' : '') + '>Rústico (face picotada)</option><option value="serrado"' + (s.acabamento === 'serrado' ? ' selected' : '') + '>Serrado (face lisa)</option></select></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Coloração (tom)</span><select id="wg-tom">' + Object.keys(TONS).map((k) => '<option value="' + k + '"' + (k === s.tom ? ' selected' : '') + '>' + TONS[k] + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex:0 0 90px"><span>Cor da junta</span><input type="color" id="wg-cj" value="' + s.corJunta + '"></label></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end"><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;flex:1"><input type="checkbox" id="wg-limo" style="width:auto"' + (s.limo ? ' checked' : '') + '><span>Limo (umidade subindo da base)</span></label>'
      + n('wg-la', 'Limo até (cm)', cm(s.limoAlt), ' min="5" max="500"') + n('wg-li', 'Intensidade do limo (%)', Math.round(s.limoInt * 100), ' min="0" max="100"') + '</div>'
      + '<div style="font-size:11px;opacity:.75">A cor da parede (abaixo), se escolhida, tinge as pedras.</div></div>';
  }
  function wirePainel(panel, w, salvar) {
    const box = panel && panel.querySelector('#wall-gres282'); if (!box) return;
    panel.querySelector('#wall-mat')?.addEventListener('change', (e) => { box.style.display = e.target.value === 'gres' ? 'block' : 'none'; });
    const up = (p) => { w.gres = Object.assign({}, cfg(w), p); salvar(); };
    const nm = (id, k, f) => box.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) up({ [k]: f(v) }); });
    nm('wg-c', 'blocoC', (v) => cl(v / 100, 0.05, 3)); nm('wg-a', 'blocoA', (v) => cl(v / 100, 0.03, 2)); nm('wg-j', 'junta', (v) => cl(v / 100, 0.001, 0.06));
    nm('wg-la', 'limoAlt', (v) => cl(v / 100, 0.05, 5)); nm('wg-li', 'limoInt', (v) => cl(v / 100, 0, 1));
    box.querySelector('#wg-acab')?.addEventListener('change', (e) => up({ acabamento: e.target.value })); box.querySelector('#wg-tom')?.addEventListener('change', (e) => up({ tom: e.target.value }));
    box.querySelector('#wg-cj')?.addEventListener('change', (e) => up({ corJunta: e.target.value })); box.querySelector('#wg-limo')?.addEventListener('change', (e) => up({ limo: e.target.checked }));
  }
  window.ParedeGres282 = { PAD, cfg, textura, material, painelHtml, wirePainel, uvParedePorPosicao };
})();
