/* js/janela-bandeiras-360.js — [360ª, lote C] JANELA DE VÁRIAS BANDEIRAS COM AR-CONDICIONADO DE JANELA (window.JanelaBandeiras360)
 *
 * Pedido (verbatim): "Sobre um novo objeto Janela, foto: 'nova janela com várias bandeiras.jpg'. O recorte na parede para se colocar essa janela é
 * de 197,5cm x 89cm. Assim como na foto, deve ser possível se colocar essa parte de ar condicionado para fora da janela, através dela. Há hastes
 * de metas em triângulo na parte de baixo dessa peça de ar condicionado."
 *
 * A janela da foto: caixilho branco com uma grade de bandeiras de vidro (4 colunas × 4 linhas), larga e baixa (197,5 × 89 cm, perto do chão,
 * ventilando o subsolo). O aparelho de ar-condicionado de janela passa pela grade: as bandeiras onde ele está saem e o vão em volta dele é
 * fechado com chapa; a parte de trás (o condensador, com as aletas) fica para fora, apoiada em duas mãos-francesas de cantoneira (o triângulo:
 * montante na parede, braço embaixo do aparelho e a diagonal).
 * Janela de propriedades: colunas, linhas, ar-condicionado (sim/não), posição (do centro), altura do pé do aparelho, para que lado fica a rua e
 * as mãos-francesas. Aparelho: 56 × 40 × 58 cm (o tamanho de um de 7.500–10.000 BTU/h).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const TIPO = 'bandeiras_ac360';
  const PAD = { cols: 4, linhas: 4, ac: true, acX: -0.25, acY: 0.04, fora: 'frente', suporte: 'nenhum', acW: 0.56, acH: 0.40, acD: 0.58 };
  /* [362ª] "aquela parte cinza escuro de baixo deve ser removida do modelo [...] era um peitoril, mas não faz parte da janela": as mãos-francesas
     de cantoneira (cinza-escuro, penduradas sob a janela) saíram do padrão; o suporte do aparelho agora é escolhido: nenhum (padrão), laje de
     concreto (como na foto 'janela 21, ar condicionado.jpg') ou mãos-francesas. Mapas antigos com maos: true explícito continuam com elas. */
  function cfg(j) { const b = (j && j.band360) || {}, c = Object.assign({}, PAD, b); if (!b.suporte && b.maos === true) c.suporte = 'maos'; c.maos = c.suporte === 'maos'; c.cols = cl(Math.round(num(c.cols, 4)), 1, 8); c.linhas = cl(Math.round(num(c.linhas, 4)), 1, 6); return c; }
  /** retângulo do aparelho na janela (x do centro, y a partir da base) e a união das bandeiras que ele toca */
  function geometria(W, H, c) {
    const b = 0.04, mu = 0.025, wi = W - 2 * b, hi = H - 2 * b, cw = wi / c.cols, ch = hi / c.linhas;
    const acW = Math.min(c.acW, wi - 0.02), acH = Math.min(c.acH, hi - 0.02), ax = cl(c.acX, -wi / 2 + acW / 2, wi / 2 - acW / 2), ay = cl(c.acY, 0, hi - acH);
    const A = { x0: ax - acW / 2, x1: ax + acW / 2, y0: b + ay, y1: b + ay + acH };
    let R = null;
    if (c.ac) { const i0 = Math.floor((A.x0 + wi / 2) / cw), i1 = Math.ceil((A.x1 + wi / 2) / cw) - 1, j0 = Math.floor((A.y0 - b) / ch), j1 = Math.ceil((A.y1 - b) / ch) - 1; R = { i0, i1, j0, j1, x0: -wi / 2 + i0 * cw, x1: -wi / 2 + (i1 + 1) * cw, y0: b + j0 * ch, y1: b + (j1 + 1) * ch }; }
    return { b, mu, wi, hi, cw, ch, A, R, acW, acH };
  }
  function construir(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe';
    const { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1);
    const W = Math.max(0.4, +el.largura || 1.975), H = Math.max(0.3, +el.altura || 0.89), c = cfg(el), G = geometria(W, H, c);
    const cor = JF.corEsquadria(el), mat = JF.materialDe(T, wf, cor, 'aluminio');
    const chapa = wf ? mat : new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(0.93), roughness: 0.6, metalness: 0.2 });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const F = JF.fabrica(engine, T, mat), d = Math.min(esp, 0.05), { b, mu, wi, cw, ch, A, R } = G;
    F.anel(raiz, W, H, d, b, 0, H / 2, 0);
    const dentroR = (x, y) => R && x > R.x0 + 1e-4 && x < R.x1 - 1e-4 && y > R.y0 + 1e-4 && y < R.y1 - 1e-4;
    /* montantes e travessas da grade (os trechos dentro do vão do aparelho saem) */
    for (let i = 1; i < c.cols; i++) { const x = -wi / 2 + i * cw; for (let jj = 0; jj < c.linhas; jj++) { const y = b + (jj + 0.5) * ch; if (!dentroR(x, y)) F.caixa(raiz, mu, ch, d * 0.9, x, y, 0); } }
    for (let jj = 1; jj < c.linhas; jj++) { const y = b + jj * ch; for (let i = 0; i < c.cols; i++) { const x = -wi / 2 + (i + 0.5) * cw; if (!dentroR(x, y)) F.caixa(raiz, cw, mu, d * 0.9, x, y, 0); } }
    /* bandeiras de vidro (as que o aparelho não ocupa) */
    for (let i = 0; i < c.cols; i++) for (let jj = 0; jj < c.linhas; jj++) { const x = -wi / 2 + (i + 0.5) * cw, y = b + (jj + 0.5) * ch; if (R && i >= R.i0 && i <= R.i1 && jj >= R.j0 && jj <= R.j1) continue; F.vidro(raiz, cw - mu, ch - mu, x, y, 0); }
    if (c.ac && R) {
      /* chapa fechando o vão das bandeiras em volta do aparelho (até 4 retângulos) */
      const pl = (x0, x1, y0, y1) => { if (x1 - x0 > 0.005 && y1 - y0 > 0.005) F.caixa(raiz, x1 - x0, y1 - y0, 0.006, (x0 + x1) / 2, (y0 + y1) / 2, 0, chapa); };
      pl(R.x0, R.x1, A.y1, R.y1); pl(R.x0, R.x1, R.y0, A.y0); pl(R.x0, A.x0, A.y0, A.y1); pl(A.x1, R.x1, A.y0, A.y1);
      F.anel(raiz, A.x1 - A.x0 + 0.03, A.y1 - A.y0 + 0.03, d, 0.015, (A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2, 0);   /* requadro em volta do aparelho */
      aparelho(engine, T, raiz, wf, mat, c, A, esp);
    }
    engine._group.add(raiz);
    raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    JF.registrarPick(engine, el, raiz, W, H, baseY, pos);
    try { JF.desviarEntreFaces && JF.desviarEntreFaces(engine, el, mapData, [raiz]); } catch (e) { /* ignora */ }
    return raiz;
  }
  /* aparelho de janela: gabinete, grade de saída de ar (lado de dentro), condensador com aletas (lado de fora), entradas de ar laterais;
     mãos-francesas de cantoneira por baixo, do lado de fora */
  function aparelho(engine, T, raiz, wf, matF, c, A, esp) {
    const sF = c.fora === 'tras' ? -1 : 1, acW = A.x1 - A.x0, acH = A.y1 - A.y0, D = c.acD, dentro = 0.07;
    const zc = sF * (D / 2 - esp / 2 - dentro), xc = (A.x0 + A.x1) / 2, yc = (A.y0 + A.y1) / 2;
    const M = (cor, r, m) => (wf ? matF : new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m || 0 }));
    const gab = M(0xe6e1d3, 0.55, 0.15), grade = M(0xd9d4c6, 0.6), escuro = M(0x2b2d2e, 0.8), aleta = M(0x8f918c, 0.45, 0.5), cant = M(0x4c4f52, 0.6, 0.55);
    const cx = (w, h, dd, x, y, z, m, ry) => { const k = new T.Mesh(new T.BoxGeometry(w, h, dd), m); k.position.set(x, y, z); if (ry) k.rotation.y = ry; raiz.add(k); return k; };
    const g = new T.Group(); g.userData.ac360 = true; raiz.add(g);
    const add = (w, h, dd, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(w, h, dd), m); k.position.set(x, y, z); g.add(k); return k; };
    add(acW, acH, D, xc, yc, zc, gab);                                                                       /* gabinete */
    const zIn = zc - sF * (D / 2 + 0.004), zOut = zc + sF * (D / 2 + 0.002);
    add(acW - 0.04, acH - 0.06, 0.008, xc, yc, zIn, escuro);                                                  /* frente (dentro): fundo escuro */
    for (let i = 0; i < 9; i++) add(acW - 0.06, 0.008, 0.014, xc, yc - acH / 2 + 0.05 + i * (acH - 0.1) / 8, zIn - sF * 0.004, grade);   /* aletas da grade */
    add(0.08, 0.05, 0.01, xc + acW / 2 - 0.07, yc + acH / 2 - 0.06, zIn - sF * 0.01, M(0xbfb9aa, 0.5));     /* painel de comandos */
    add(acW - 0.03, acH - 0.03, 0.006, xc, yc, zOut, escuro);                                                 /* traseira (fora): condensador */
    for (let i = 0; i < 18; i++) add(0.004, acH - 0.05, 0.012, xc - (acW - 0.06) / 2 + i * (acW - 0.06) / 17, yc, zOut + sF * 0.004, aleta);
    [-1, 1].forEach((sx) => { for (let i = 0; i < 6; i++) add(0.004, 0.012, D * 0.35, xc + sx * (acW / 2 + 0.002), yc - acH / 2 + 0.08 + i * 0.045, zc + sF * D * 0.22, escuro); });   /* entradas de ar laterais (do lado de fora) */
    if (c.suporte === 'laje') {   /* [362ª] laje de concreto sob o aparelho, do lado de fora, com as abas laterais (foto 'janela 21, ar condicionado.jpg') */
      const conc = M(0xa8a59d, 0.92), zW = sF * (esp / 2), prof = Math.abs(zc + sF * D / 2 - zW) + 0.04, eL = 0.06;
      cx(acW + 0.12, eL, prof, xc, A.y0 - eL / 2 - 0.004, zW + sF * prof / 2, conc);
      [-1, 1].forEach((sx) => cx(0.04, acH + 0.02, prof, xc + sx * (acW / 2 + 0.04), A.y0 + (acH + 0.02) / 2 - 0.004, zW + sF * prof / 2, conc));
      return;
    }
    if (!c.maos) return;
    /* mãos-francesas (cantoneira 1" × 1/8"): montante na parede, braço embaixo do aparelho, diagonal */
    const zW = sF * (esp / 2), Lb = Math.max(0.1, zc + sF * D / 2 - zW) * sF, hM = 0.32, t = 0.025, y0 = A.y0 - 0.012;
    [xc - acW / 2 + 0.08, xc + acW / 2 - 0.08].forEach((x) => {
      cx(t, hM, t, x, y0 - hM / 2, zW + sF * t / 2, cant);                                              /* montante preso na parede */
      cx(t, t, Math.abs(Lb), x, y0 - t / 2, zW + sF * Math.abs(Lb) / 2, cant);             /* braço sob o aparelho */
      const L = Math.hypot(hM - t, Math.abs(Lb) - t), a = Math.atan2(hM - t, Math.abs(Lb) - t), dg = new T.Mesh(new T.BoxGeometry(t * 0.9, t * 0.9, L), cant);
      dg.position.set(x, y0 - hM / 2, zW + sF * Math.abs(Lb) / 2); dg.rotation.x = sF * -a; raiz.add(dg);   /* diagonal */
      [0.08, hM - 0.06].forEach((dy) => cx(0.01, 0.01, 0.012, x, y0 - dy, zW + sF * (t + 0.004), M(0x9aa0a4, 0.4, 0.7)));   /* parafusos/buchas */
    });
  }

  /* ─────────── janela de propriedades ─────────── */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const j = m && (m.janelas || []).find((x) => x && x.id === id); if (j) out.add(j); }); return [...out]; }
  const cmTxt = (v) => String(+(v * 100).toFixed(2)).replace('.', ',');
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return;
      let box = pn.querySelector('.jb360'); if (j.tipo !== TIPO) { if (box) box.remove(); return; }
      const c = cfg(j), assin = JSON.stringify([j.id, c]); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      box = document.createElement('div'); box.className = 'map-panel-section jb360'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      const campo = (rot, k, v, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="text" inputmode="decimal" data-jb="' + k + '" value="' + v + '"></label>';
      box.innerHTML = '<div class="map-panel-section-title">🪟 Bandeiras e ar-condicionado</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + campo('Colunas', 'cols', c.cols, 'Bandeiras na largura (1 a 8)') + campo('Linhas', 'linhas', c.linhas, 'Bandeiras na altura (1 a 6)') + '</div>'
        + '<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0"><input type="checkbox" data-jb="ac"' + (c.ac ? ' checked' : '') + '> Ar-condicionado de janela passando pela grade</label>'
        + (c.ac ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + campo('Posição (cm, do centro)', 'acX', cmTxt(c.acX), 'Centro do aparelho em relação ao centro da janela (+ = para a direita de quem olha a face da frente)') + campo('Altura do pé (cm)', 'acY', cmTxt(c.acY), 'Do pé do vão (por dentro do marco) até a base do aparelho') + '</div>'
          + '<label class="map-panel-field"><span>Lado de fora (rua)</span><select data-jb="fora"><option value="frente"' + (c.fora !== 'tras' ? ' selected' : '') + '>Face da frente</option><option value="tras"' + (c.fora === 'tras' ? ' selected' : '') + '>Face de trás</option></select></label>'
          + '<label class="map-panel-field"><span>Apoio do aparelho (fora)</span><select data-jb="suporte">' + [['nenhum', 'Nenhum (só a janela)'], ['laje', 'Laje de concreto com abas'], ['maos', 'Mãos-francesas de cantoneira']].map(([v, t]) => '<option value="' + v + '"' + (c.suporte === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
          + '<button type="button" class="btn sm" data-jbfoto style="margin-top:4px">🪟 Conjunto 4 × 2, aparelho no alto à direita, na laje</button>' : '')
        + '<div style="font-size:10.5px;opacity:.7;margin-top:3px">Recorte na parede: 197,5 × 89 cm. As bandeiras que o aparelho ocupa saem e o vão em volta é fechado com chapa.</div>';
      const ref = pn.querySelector('#janela-cor'), lr = ref && ref.closest('label'); if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch) => { const v = Object.assign({}, (j.band360 || {}), patch); copias(j.id).concat([j]).forEach((x) => { x.band360 = JSON.parse(JSON.stringify(v)); }); try { ctx._saveMap && ctx._saveMap('🪟 Bandeiras da janela'); } catch (e) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true;
        try { const E = window.View3D && View3D._engine; const je = E && ((E.mapData && E.mapData.janelas) || []).find((x) => x.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (e) { /* ignora */ } queueMicrotask(painel); };
      const bf = box.querySelector('[data-jbfoto]'); if (bf) bf.addEventListener('click', () => { const W = Math.max(0.4, +j.largura || 1.975), wi = W - 0.08, cw = wi / 4, H = Math.max(0.3, +j.altura || 0.89), acH = Math.min(0.36, H - 0.1); salvar({ cols: 4, linhas: 2, ac: true, acW: Math.min(0.48, cw - 0.01), acH, acX: wi / 2 - cw / 2, acY: H - 0.08 - acH - 0.01, suporte: 'laje', maos: false }); });
      box.addEventListener('change', (e) => { const k = e.target.dataset.jb; if (!k) return; if (e.target.type === 'checkbox') return salvar({ [k]: e.target.checked }); if (k === 'fora' || k === 'suporte') return salvar({ [k]: e.target.value });
        const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; salvar({ [k]: k === 'cols' || k === 'linhas' ? Math.round(v) : v / 100 }); });
    });
  }
  function instalar() {
    const WT = window.WINDOW_TYPES, E = window.Engine3D, JF = window.JanelasFolhas333; if (!WT || !E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF || !JF.registrarPick) return false; if (E.prototype._jb360) return true; E.prototype._jb360 = true;
    if (!WT[TIPO]) WT[TIPO] = { label: 'Várias bandeiras com ar-condicionado de janela (grade 4 × 4, mãos-francesas), 197,5 × 89 cm', color: '#bfe3ff', frameColor: '#f2f2ee', material: 'fixa', preset: { largura: 1.975, altura: 0.89 } };
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || el.tipo !== TIPO || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0;
      if (this._jf333) this._jf333.delete(el.id);
      try { construir(this, el, mapData); } catch (e) { console.warn('[Janela bandeiras 360]', e); return b0.apply(this, arguments); }
      try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.JanelaBandeiras360 = { TIPO, cfg, geometria, construir };
})();
