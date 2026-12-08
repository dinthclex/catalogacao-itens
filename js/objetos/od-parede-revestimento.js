/* =====================================================================================================================
 * js/objetos/od-parede-revestimento.js — [266ª rodada, 20/10/2026] CARPETE NA PAREDE e BARRA com o detalhe entre as cores
 * (window.RevestimentoParede).
 *
 * Pedido (verbatim): "O objeto parede deve ter a opção de se colocar carpete também. Deve ser possível colocar aquele detalhe entre o azul e
 * o bege." (auditório das fotos: a parte de baixo da parede é forrada de carpete azul, mais grossa que o revestimento bege de cima — a borda
 * dela forma o degrau entre as duas cores —, e perto da arquibancada a barra azul sobe em diagonal e continua mais alta.)
 *   • Material da parede: novos "Carpete" e "Tecido / papel de parede texturizado" (a parede inteira).
 *   • Seção "Revestimento em faixas" (w.revestimento): BARRA (carpete, tecido, pintura ou nada) até uma altura; PARTE DE CIMA (idem); o
 *     DETALHE entre elas — a borda da barra (mais grossa que o revestimento de cima) e, opcional, um FILETE (perfil saliente de cor própria);
 *     SUBIDA EM DIAGONAL opcional (a barra muda de altura entre duas distâncias ao longo da parede, como nas fotos); em uma ou nas duas faces.
 *   • Os revestimentos são placas finas assentadas nas caixas da parede que o motor já desenha: cada trecho (entre portas e janelas) recebe as
 *     suas faixas, então os vãos continuam abertos; as faixas seguem a diagonal (trapézios).
 * Dados: w.revestimento = { ativo, faces: 'ambas' | 'a' | 'b', barra: { material, cor, altura }, superior: { material, cor },
 *        filete: { ativo, cor, altura, saliencia }, rampa: { ativo, inicio, fim, altura } }  (medidas em metros, ao longo da parede a partir
 *        do ponto inicial). Lado A = à esquerda de quem anda do ponto inicial para o final (vista de cima); lado B = o outro.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MATS = { nenhum: 'Nada (só a parede)', carpete: 'Carpete', tecido: 'Tecido / papel de parede texturizado', pintura: 'Pintura (cor lisa)' };
  const ESP = { carpete: 0.012, tecido: 0.004, pintura: 0.0012 };
  const PAD = { ativo: false, faces: 'ambas', barra: { material: 'carpete', cor: '#2c4f86', altura: 0.95 }, superior: { material: 'tecido', cor: '#b9a68e' }, filete: { ativo: false, cor: '#1a2f55', altura: 0.015, saliencia: 0.006 }, rampa: { ativo: false, inicio: 2.0, fim: 2.8, altura: 1.9 } };
  const cfg = (w) => { const r = (w && w.revestimento) || {}; return { degrau: r.degrau !== false, ativo: !!r.ativo, faces: r.faces || PAD.faces, barra: Object.assign({}, PAD.barra, r.barra || {}), superior: Object.assign({}, PAD.superior, r.superior || {}), filete: Object.assign({}, PAD.filete, r.filete || {}), rampa: Object.assign({}, PAD.rampa, r.rampa || {}) }; };
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  /* [270ª] RODAPÉ — pedido: "Sobre o objeto parede, deve ser possível colocar um rodapé de madeira ou outro material." (foto: rodapé de madeira
   *  envernizada de ~10 cm na base da parede, interrompido no batente da porta). w.rodape = { ativo, material, cor, altura, espessura, faces } (m). */
  const ROD_MATS = { madeira: 'Madeira', mdf: 'MDF branco', ceramica: 'Cerâmica / porcelanato', granito: 'Granito', pvc: 'PVC / poliestireno', aluminio: 'Alumínio', pintura: 'Pintura (faixa pintada)' };
  const ROD_COR = { madeira: '#8a4f24', mdf: '#f3f1ec', ceramica: '#b8b2a7', granito: '#5b5550', pvc: '#e7e5e0', aluminio: '#b7bcc2', pintura: '#5a4a3a' };
  const ROD_PAD = { ativo: false, material: 'madeira', cor: '', altura: 0.10, espessura: 0.015, faces: 'ambas' };
  const rodCfg = (w) => { const r = Object.assign({}, ROD_PAD, (w && w.rodape) || {}); r.cor = r.cor || ROD_COR[r.material] || '#8a4f24'; return r; };

  // ─────────────────────────── texturas (canvas, 1 ladrilho = 0,5 m) ───────────────────────────
  const _tex = {};
  function textura(T, tipo) {
    if (_tex[tipo]) return _tex[tipo];
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, N, N);
    if (tipo === 'carpete') {
      for (let i = 0; i < 11000; i++) { const k = 150 + (Math.random() * 105 | 0); g.fillStyle = 'rgba(' + k + ',' + k + ',' + k + ',0.6)'; g.fillRect(Math.random() * N, Math.random() * N, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6); }
      for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); const x = Math.random() * N, y = Math.random() * N; g.moveTo(x, y); g.bezierCurveTo(x + 6, y - 5, x + 10, y + 5, x + 16, y); g.stroke(); }
    } else if (tipo === 'rodMadeira') {   /* [270ª] veios de madeira (rodapé) — ao longo de u */
      for (let y = 0; y < N; y++) { const k = 190 + Math.sin(y * 0.21 + Math.sin(y * 0.031) * 4) * 22 + (Math.random() * 14 - 7); g.fillStyle = 'rgb(' + (k | 0) + ',' + (k | 0) + ',' + (k | 0) + ')'; g.fillRect(0, y, N, 1); }
      for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(60,40,20,' + (0.08 + Math.random() * 0.12) + ')'; g.lineWidth = 0.6 + Math.random(); g.beginPath(); const y = Math.random() * N; g.moveTo(0, y); for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3); g.stroke(); }
    } else if (tipo === 'rodGranito') {
      g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < 0.4 ? 'rgba(40,40,40,.55)' : v < 0.8 ? 'rgba(255,255,255,.5)' : 'rgba(150,110,90,.5)'; const r = 0.6 + Math.random() * 2.2; g.fillRect(Math.random() * N, Math.random() * N, r, r); }
    } else {
      /* tecido/papel texturizado: fibras curtas em todas as direções e um leve mosqueado */
      g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 5000; i++) { const k = 175 + (Math.random() * 80 | 0), x = Math.random() * N, y = Math.random() * N, a = Math.random() * Math.PI; g.strokeStyle = 'rgba(' + k + ',' + k + ',' + k + ',0.5)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.stroke(); }
    }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true };
    return (_tex[tipo] = t);
  }
  function material(T, wf, mat, cor) {
    if (wf) return new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true });
    const c = new T.Color(cor || '#888888');
    if (mat && mat.indexOf('rod:') === 0) {   /* [270ª] rodapé */
      const rm = mat.slice(4); if (rm === 'madeira') return new T.MeshStandardMaterial({ color: c, map: textura(T, 'rodMadeira'), roughness: 0.45, metalness: 0 });
      if (rm === 'granito') return new T.MeshStandardMaterial({ color: c, map: textura(T, 'rodGranito'), roughness: 0.25, metalness: 0 });
      if (rm === 'aluminio') return new T.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.8 });
      return new T.MeshStandardMaterial({ color: c, roughness: rm === 'ceramica' ? 0.3 : 0.6, metalness: 0 });
    }
    if (mat === 'pintura') return new T.MeshLambertMaterial({ color: c });
    return new T.MeshLambertMaterial({ color: c, map: textura(T, mat === 'carpete' ? 'carpete' : 'tecido') });
  }

  // ─────────────────────────── geometria ───────────────────────────
  /** placa fina de face trapezoidal: u (ao longo da parede, local z), v (altura, local y); espessura em x de xIn a xIn + s·esp */
  function placa(T, ua, ub, va0, va1, vb0, vb1, xIn, s, esp) {
    const sh = new T.Shape([new T.Vector2(ua, va0), new T.Vector2(ub, vb0), new T.Vector2(ub, vb1), new T.Vector2(ua, va1)]);
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), w = p.getZ(i); p.setXYZ(i, s * (xIn + w), v, u); if (uv) uv.setXY(i, u / 0.5, v / 0.5); }
    /* a troca x ↔ z inverte a orientação; com s = −1 inverte de novo */
    if (s > 0) { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } if (uv) { const b = uv.array; for (let i = 0; i < b.length; i += 6) for (let k = 0; k < 2; k++) { const t = b[i + 2 + k]; b[i + 2 + k] = b[i + 4 + k]; b[i + 4 + k] = t; } } }
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  /** junta geometrias não indexadas */
  function juntar(T, geos) {
    if (!geos.length) return null; let n = 0; geos.forEach((g) => { n += g.attributes.position.count; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    geos.forEach((g) => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; g.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2)); out.computeBoundingSphere(); return out;
  }

  /** altura da barra na distância t (m) ao longo da parede */
  function alturaBarra(c, t) {
    const h0 = Math.max(0, num(c.barra.altura, 0.95)); if (!c.rampa.ativo) return h0;
    const a = num(c.rampa.inicio, 2), b = Math.max(a + 0.001, num(c.rampa.fim, 2.8)), h1 = Math.max(0, num(c.rampa.altura, 1.9));
    return t <= a ? h0 : t >= b ? h1 : h0 + (h1 - h0) * (t - a) / (b - a);
  }
  /** revestimentos de UMA caixa de parede (trecho t0..t1, alturas y0..y1 a partir do piso da parede) → { chave: [geo] } por material */
  function faixasDaCaixa(T, c, t0, t1, y0, y1, espW, tc, yc, porMat) {
    const fh = c.filete.ativo ? Math.max(0.002, num(c.filete.altura, 0.015)) : 0;
    const quebras = new Set([t0, t1]);
    if (c.rampa.ativo) {
      const a = num(c.rampa.inicio, 2), b = Math.max(a + 0.001, num(c.rampa.fim, 2.8)), h0 = alturaBarra(c, a), h1 = alturaBarra(c, b);
      [a, b].forEach((t) => { if (t > t0 && t < t1) quebras.add(t); });
      [y0, y1, y0 - fh, y1 - fh].forEach((yy) => { if ((h0 - yy) * (h1 - yy) < 0) { const t = a + (b - a) * (yy - h0) / (h1 - h0); if (t > t0 && t < t1) quebras.add(t); } });   /* onde a diagonal cruza o topo/pé do trecho */
    }
    const ts = Array.from(quebras).sort((p, q) => p - q), faces = c.faces === 'a' ? [1] : c.faces === 'b' ? [-1] : [1, -1];
    /* [270ª] "Entre o carpete azul e o begé, aquela barra azul deve ser opcional, ficando apenas os carpetes": sem o DEGRAU, a barra fica com a
     *  mesma espessura da parte de cima (faces alinhadas, sem a borda azul aparente); o filete continua sendo outra opção (checkbox) */
    const eSup = ESP[c.superior.material] || ESP[c.barra.material] || 0.003, semDegrau = c.degrau === false;
    const add = (zona, mat, cor, ta, tb, ba, aa, bb, ab, extra) => {
      if (!mat || mat === 'nenhum') return; const e = (zona === 'barra' && semDegrau ? eSup : (ESP[mat] || 0.003)) + (extra || 0);
      const A0 = Math.max(y0, ba), A1 = Math.min(y1, aa), B0 = Math.max(y0, bb), B1 = Math.min(y1, ab);
      if (A1 - A0 < 1e-4 && B1 - B0 < 1e-4) return;
      faces.forEach((s) => { const k = zona + '|' + mat + '|' + cor; (porMat[k] = porMat[k] || { mat, cor, geos: [] }).geos.push(placa(T, ta - tc, tb - tc, A0 - yc, Math.max(A0, A1) - yc, B0 - yc, Math.max(B0, B1) - yc, espW / 2 + 0.0005, s, e)); });
    };
    for (let i = 0; i < ts.length - 1; i++) {
      const ta = ts[i], tb = ts[i + 1]; if (tb - ta < 1e-4) continue;
      const ha = alturaBarra(c, ta), hb = alturaBarra(c, tb), eB = ESP[c.barra.material] || 0;
      add('barra', c.barra.material, c.barra.cor, ta, tb, 0, ha, 0, hb);
      if (fh) add('filete', 'pintura', c.filete.cor, ta, tb, ha, ha + fh, hb, hb + fh, Math.max(eB, ESP[c.superior.material] || 0) + Math.max(0, num(c.filete.saliencia, 0.006)));
      add('sup', c.superior.material, c.superior.cor, ta, tb, ha + fh, 1e9, hb + fh, 1e9);
    }
  }

  // ─────────────────────────── aplicação no motor ───────────────────────────
  function paredesDe(engine) {
    return (engine._pickMeshes || []).filter((m) => m.isMesh && !m.isInstancedMesh && m.userData && !m.userData.revest266 && !m.userData.cobogoParede && !m.userData.divisoria && m.userData.pick && m.userData.pick.type === 'wall' && m.userData.pick.ref && m.userData.pick.half && m.parent);
  }
  function aplicar(engine) {
    if (!engine || !engine._group || !engine.THREE) return 0;
    const T = engine.THREE, wf = engine.mode === 'wireframe', map = engine.mapData || {}, aP = map.alturaPiso || 2.8;
    (engine._revest266 || []).forEach((g) => { if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material && !o.material.map) o.material.dispose(); else if (o.material) o.material.dispose(); } }); });
    engine._revest266 = [];
    let n = 0;
    paredesDe(engine).forEach((m) => {
      const w = m.userData.pick.ref, pk = m.userData.pick, half = pk.half;
      /* parede inteira de carpete / tecido */
      if ((w.material === 'carpete' || w.material === 'tecido') && !wf && !m.userData.revestMat266) {
        const cor = w.colorRGB ? new T.Color(w.colorRGB[0] / 255, w.colorRGB[1] / 255, w.colorRGB[2] / 255) : new T.Color(w.material === 'carpete' ? '#2c4f86' : '#b9a68e');
        const tx = textura(T, w.material).clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(0.1, half.z * 2 / 0.5), Math.max(0.1, half.y * 2 / 0.5)); tx.userData = { revest266: true };
        if (m.material && m.material.dispose) m.material.dispose();
        m.material = new T.MeshLambertMaterial({ color: cor, map: tx }); m.userData.revestMat266 = true;
      }
      const c = cfg(w), rd = rodCfg(w); if (!c.ativo && !rd.ativo) return;
      const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); if (L < 0.01) return;
      const dx = (w.x2 - w.x1) / L, dz = (w.y2 - w.y1) / L, tc = (m.position.x - w.x1) * dx + (m.position.z - w.y1) * dz;
      const pisoY = (w.piso || 0) * aP + (+w.elevacaoBase || 0), yc = m.position.y - pisoY;
      const porMat = {};
      if (c.ativo) faixasDaCaixa(T, c, tc - half.z, tc + half.z, yc - half.y, yc + half.y, half.x * 2, tc, yc, porMat);
      if (rd.ativo && yc - half.y < 0.02) {   /* [270ª] rodapé: só nas caixas que tocam o piso (os vãos das portas ficam livres); por fora do revestimento, se houver */
        const hR = Math.max(0.01, Math.min(half.y * 2, num(rd.altura, 0.1))), eR = Math.max(0.002, num(rd.espessura, 0.015)), y0R = yc - half.y, faces = rd.faces === 'a' ? [1] : rd.faces === 'b' ? [-1] : [1, -1];
        const fora = c.ativo ? Math.max(c.degrau === false ? (ESP[c.superior.material] || 0.003) : (ESP[c.barra.material] || 0.003), 0) : 0;
        const k = 'rodape|' + rd.material + '|' + rd.cor;
        faces.forEach((sg) => { if (c.ativo && !(c.faces === 'ambas' || (c.faces === 'a' && sg > 0) || (c.faces === 'b' && sg < 0))) { /* face sem revestimento */ }
          const off = c.ativo && (c.faces === 'ambas' || (c.faces === 'a' && sg > 0) || (c.faces === 'b' && sg < 0)) ? fora : 0;
          (porMat[k] = porMat[k] || { mat: 'rod:' + rd.material, cor: rd.cor, geos: [] }).geos.push(placa(T, -half.z, half.z, y0R - yc, y0R + hR - yc, y0R - yc, y0R + hR - yc, half.x + 0.0005 + off, sg, eR));
          if (rd.material !== 'pintura') (porMat[k + '|topo'] = porMat[k + '|topo'] || { mat: 'rod:' + rd.material, cor: rd.cor, geos: [] }).geos.push(placa(T, -half.z, half.z, y0R + hR - yc - 0.004, y0R + hR - yc, y0R + hR - yc - 0.004, y0R + hR - yc, half.x + 0.0005 + off + eR, sg, Math.min(0.004, eR * 0.3)));   /* frisinho no topo */
        });
      }
      const g = new T.Group(); g.position.copy(m.position); g.rotation.copy(m.rotation); g.userData.revest266 = true;
      Object.keys(porMat).forEach((k) => { const it = porMat[k], geo = juntar(T, it.geos); if (!geo) return; const mm = new T.Mesh(geo, material(T, wf, it.mat, it.cor)); mm.userData.revest266 = true; mm.userData.pick = pk; mm.receiveShadow = true; g.add(mm); });
      if (g.children.length) { engine._group.add(g); engine._revest266.push(g); n++; }
    });
    return n;
  }
  function refrescar() { try { const V = window.View3D, E = V && V._engine; if (E && E._group) aplicar(E); } catch (e) { /* ignora */ } }

  // ─────────────────────────── painel da parede ───────────────────────────
  function painelHtml(w) {
    if (!w || w.divisoria) return '<div id="rv-sec"></div>';
    const c = cfg(w), cm = (v) => +(num(v, 0) * 100).toFixed(1), sel = (id, v, ops) => '<select id="' + id + '">' + ops.map(([k, t]) => '<option value="' + k + '"' + (String(v) === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
    const matOps = Object.keys(MATS).map((k) => [k, MATS[k]]), cor = (id, v) => '<input type="color" id="' + id + '" value="' + v + '">';
    const fld = (rot, html, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span>' + html + '</label>';
    const n = (id, v, at) => '<input type="number" id="' + id + '" value="' + v + '" step="any"' + (at || '') + '>';
    let h = '<div class="map-panel-section" id="rv-sec"><div class="map-panel-section-title">🧶 Revestimento em faixas (barra / detalhe)</div>'
      + '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px" title="Barra embaixo, revestimento em cima e o detalhe entre eles (auditório das fotos: carpete azul embaixo, bege em cima)"><input type="checkbox" id="rv-on"' + (c.ativo ? ' checked' : '') + '> Revestir a parede em faixas</label>';
    if (c.ativo) {
      h += fld('Faces', sel('rv-faces', c.faces, [['ambas', 'As duas faces'], ['a', 'Lado A (esquerda de quem vai do início ao fim)'], ['b', 'Lado B']]))
        + fld('Barra (embaixo)', sel('rv-bm', c.barra.material, matOps)) + fld('Cor da barra', cor('rv-bc', c.barra.cor)) + fld('Altura da barra (cm)', n('rv-bh', cm(c.barra.altura), ' min="0"'))
        + fld('Parte de cima', sel('rv-sm', c.superior.material, matOps)) + fld('Cor da parte de cima', cor('rv-sc', c.superior.cor))
        + '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px" title="[270ª] Ligado: a barra é mais grossa que a parte de cima e a borda dela aparece como uma faixa entre as cores. Desligado: as duas ficam alinhadas, só os revestimentos."><input type="checkbox" id="rv-deg"' + (c.degrau ? ' checked' : '') + '> Degrau entre as cores (borda da barra aparente)</label>'
        + '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px" title="Perfil saliente na linha entre a barra e a parte de cima (além da borda da barra, que já é mais grossa que o revestimento de cima)"><input type="checkbox" id="rv-fon"' + (c.filete.ativo ? ' checked' : '') + '> Filete no detalhe entre as cores</label>';
      if (c.filete.ativo) h += fld('Cor do filete', cor('rv-fc', c.filete.cor)) + fld('Altura do filete (cm)', n('rv-fh', cm(c.filete.altura), ' min="0.2"')) + fld('Saliência do filete (cm)', n('rv-fs', cm(c.filete.saliencia), ' min="0"'));
      h += '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px" title="A barra muda de altura em diagonal entre duas distâncias ao longo da parede (a partir do ponto inicial), como perto da arquibancada das fotos"><input type="checkbox" id="rv-ron"' + (c.rampa.ativo ? ' checked' : '') + '> Subida em diagonal</label>';
      if (c.rampa.ativo) h += fld('Começa a subir em (cm)', n('rv-ri', cm(c.rampa.inicio), ' min="0"')) + fld('Termina em (cm)', n('rv-rf', cm(c.rampa.fim), ' min="0"')) + fld('Altura depois da subida (cm)', n('rv-rh', cm(c.rampa.altura), ' min="0"'));
      h += '<div style="font-size:11px;opacity:.75">Carpete 12 mm, tecido 4 mm, pintura 1 mm: a borda da barra mais grossa forma o degrau entre as cores. Portas e janelas continuam abertas.</div>';
    }
    /* [328ª] "o rodapé deve ser retirado do objeto parede e se tornar um objeto à parte. Deve ser possível colocar texturas de piso nele." —
       a seção agora cria objetos Rodapé (js/objetos/rodape-objeto.js); o rodapé antigo gravado na parede vira objeto sozinho */
    /* [330ª] "O rodapé de parede deve ser um objeto à parte, um objeto do catálogo. Ainda está aparecendo opções no objeto Parede, devem ser
       removidas." — a seção "🪵 Rodapé" saiu da janela da Parede; o rodapé é só o objeto do catálogo (Objetos › Rodapé). O rodapé antigo
       gravado na parede continua virando objeto sozinho (Rodape328.migrar). */
    return h + '</div>';
  }
  function wirePainel(panel, w, salvar) {
    const refazer = () => { const sec = panel.querySelector('#rv-sec'); if (sec) { const tmp = document.createElement('div'); tmp.innerHTML = painelHtml(w); sec.replaceWith(tmp.firstElementChild); wirePainel(panel, w, salvar); } };
    const up = (fn, re) => { const c = cfg(w); fn(c); w.revestimento = c; salvar(); refrescar(); if (re) refazer(); };
    const q = (id) => panel.querySelector('#' + id);
    q('rv-on')?.addEventListener('change', (e) => up((c) => { c.ativo = e.target.checked; }, true));
    q('rv-faces')?.addEventListener('change', (e) => up((c) => { c.faces = e.target.value; }));
    q('rv-bm')?.addEventListener('change', (e) => up((c) => { c.barra.material = e.target.value; }));
    q('rv-sm')?.addEventListener('change', (e) => up((c) => { c.superior.material = e.target.value; }));
    q('rv-bc')?.addEventListener('change', (e) => up((c) => { c.barra.cor = e.target.value; }));
    q('rv-sc')?.addEventListener('change', (e) => up((c) => { c.superior.cor = e.target.value; }));
    q('rv-fc')?.addEventListener('change', (e) => up((c) => { c.filete.cor = e.target.value; }));
    q('rv-fon')?.addEventListener('change', (e) => up((c) => { c.filete.ativo = e.target.checked; }, true));
    q('rv-deg')?.addEventListener('change', (e) => up((c) => { c.degrau = e.target.checked; }));   /* [270ª] */
    q('rv-ron')?.addEventListener('change', (e) => up((c) => { c.rampa.ativo = e.target.checked; }, true));
    const nm = (id, fn) => q(id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) up((c) => fn(c, Math.max(0, v) / 100)); });
    nm('rv-bh', (c, v) => { c.barra.altura = v; }); nm('rv-fh', (c, v) => { c.filete.altura = Math.max(0.002, v); }); nm('rv-fs', (c, v) => { c.filete.saliencia = v; });
    nm('rv-ri', (c, v) => { c.rampa.inicio = v; }); nm('rv-rf', (c, v) => { c.rampa.fim = v; }); nm('rv-rh', (c, v) => { c.rampa.altura = v; });
    /* material da parede inteira (carpete/tecido) muda no 3D na hora */
    const ms = q('wall-mat'); if (ms && !ms._rv266) { ms._rv266 = true; ms.addEventListener('change', () => setTimeout(() => { try { const V = window.View3D; if (V && V._engine && V._engine._group) { paredesDe(V._engine).forEach((m) => { if (m.userData.pick.ref === w) delete m.userData.revestMat266; }); } } catch (e) { /* ignora */ } refrescar(); }, 30)); }
  }

  // ─────────────────────────── ganchos ───────────────────────────
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._revest266Hook) {
    E.prototype._revest266Hook = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); try { aplicar(this); } catch (e) { console.warn('[Revestimento da parede]', e); } return r; };
    const a0 = E.prototype.rebuildAberturaIncremental;
    if (a0) E.prototype.rebuildAberturaIncremental = function () { const r = a0.apply(this, arguments); try { aplicar(this); } catch (e) { /* ignora */ } return r; };
  }
  window.RevestimentoParede = { MATS, PAD, cfg, aplicar, alturaBarra, painelHtml, wirePainel, ROD_MATS, ROD_PAD, rodCfg, textura, material };   /* [328ª] textura/material: a face B da parede usa os mesmos */
})();
