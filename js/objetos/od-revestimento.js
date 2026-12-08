/* =====================================================================================================================
 * js/objetos/od-revestimento.js — [239ª rodada, 13/10/2026] LAJOTA / AZULEJO NAS SUPERFÍCIES DE CONCRETO (obj.revestimento).
 *
 * Pedido: "Deve ser possível lajotar/azulejar as superfícies de concreto. Para não pesar na renderização, apenas ganham um pouco de volume
 * (equivalente a lajota ou ao azulejo) e uma textura de acordo."
 *
 * Peças de concreto que aceitam revestimento: pilar, viga, viga-calha, viga-parapeito, abóbada de berço, cúpula de fechamento e o piso/laje
 * ('piso'). No painel do objeto, seção "🧱 Revestimento": tipo (lajota cerâmica 30 × 30, porcelanato 60 × 60, azulejo 15 × 15, azulejo
 * metrô 20 × 10, pastilha de vidro 2,5 × 2,5, pedra/ardósia 40 × 40), cor da peça, cor do rejunte e espessura (padrão do tipo: lajota
 * 1,5 cm, porcelanato 1,2 cm, azulejo 0,8 cm, pastilha 0,6 cm, pedra 2 cm).
 * Custo zero de desenho: nenhuma peça a mais — a MESMA malha do objeto:
 *   • ganha a espessura do revestimento: cada malha cresce `espessura` para cada lado a partir do centro da caixa dela (sem frestas nas
 *     quinas, ao contrário de empurrar cada face pela normal);
 *   • troca o material por um de textura (canvas) com a peça e o rejunte, e as UVs são refeitas por projeção de caixa (a face usa os dois
 *     eixos que não são o da normal, divididos pelo tamanho da peça) — 1 repetição da textura = 1 peça, em qualquer forma (pilar com
 *     reentrâncias, viga-calha em V, abóbada curva). Brilho por tipo (azulejo e porcelanato refletem mais que a lajota).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS_OBJ = ['pilar', 'viga', 'viga-calha', 'viga-parapeito', 'abobada-berco', 'cupula-fechamento', 'piso'];
  const REV = {
    lajota: { rot: 'Lajota cerâmica 30 × 30 cm', w: 0.30, h: 0.30, esp: 0.015, cor: '#b45f3c', rej: '#d6cfc4', rough: 0.85, sub: 1 },
    porcelanato: { rot: 'Porcelanato polido 60 × 60 cm', w: 0.60, h: 0.60, esp: 0.012, cor: '#d9d4cb', rej: '#bfb8ad', rough: 0.18, sub: 1, veios: true },
    azulejo: { rot: 'Azulejo 15 × 15 cm', w: 0.15, h: 0.15, esp: 0.008, cor: '#f5f5f2', rej: '#9ca3af', rough: 0.22, sub: 1 },
    metro: { rot: 'Azulejo metrô 20 × 10 cm', w: 0.20, h: 0.10, esp: 0.008, cor: '#e8eef2', rej: '#7b8794', rough: 0.2, sub: 1, deslocado: true },
    pastilha: { rot: 'Pastilha de vidro 2,5 × 2,5 cm', w: 0.10, h: 0.10, esp: 0.006, cor: '#2f8fb5', rej: '#e5e7eb', rough: 0.15, sub: 4 },
    /* [252ª] Pedido: "tirar o 'Pilar de tijolo aparente' e colocar 'tijolo' no campo 'Tipo'" — plaqueta de tijolo à vista (tijolo maciço
       cortado, 23 × 7 cm, 2 cm de espessura), assentada em amarração (fiadas deslocadas meia peça) com junta de argamassa de 1 cm. */
    tijolo: { rot: 'Tijolo aparente (plaqueta 23 × 7 cm)', w: 0.24, h: 0.08, esp: 0.02, cor: '#a8532f', rej: '#c9c1b2', rough: 0.88, sub: 1, deslocado: true, junta: 0.01, tijolo: true },
    /* [360ª] "pilar de tijolos [...] com os furos de tijolo nas extremidades": tijolo cerâmico de 6 furos (9 × 14 × 19 cm) assentado em
       amarração — numa fiada aparece o lado comprido (19 × 9) e a ponta com os 6 furos (14 × 9); na fiada de cima a ordem inverte. A
       textura começa na quina esquerda de cada face, então nas quinas do pilar aparecem as pontas furadas (use "Deslocar" para ajustar). */
    tijolo6: { rot: 'Tijolo de 6 furos (pilar de tijolos, furos nas quinas)', w: 0.35, h: 0.10, esp: 0.0, cor: '#c0643a', rej: '#cfc6b6', rough: 0.9, sub: 1, junta: 0.01, tijolo: true, furos6: true, porFace: true },
    pedra: { rot: 'Pedra/ardósia 40 × 40 cm', w: 0.40, h: 0.40, esp: 0.02, cor: '#5b6168', rej: '#3f4449', rough: 0.9, sub: 1, rustico: true },
  };
  const cfgDe = (o) => { const r = o && o.revestimento; if (!r || !REV[r.tipo]) return null; const B = REV[r.tipo]; return { tipo: r.tipo, cor: r.cor || B.cor, rej: r.rej || B.rej, esp: Math.max(0, Math.min(0.06, Number.isFinite(+r.esp) && r.esp !== '' && r.esp != null ? +r.esp : B.esp)), B,
    /* [360ª] "escolher qual das faces deve ter o revestimento", "início e fim (em altura)" e "deslocar" a textura */
    faces: Object.assign({ frente: true, tras: true, esq: true, dir: true, topo: true }, r.faces360 || {}), y0: Number.isFinite(+r.y0360) ? Math.max(0, +r.y0360) : 0, y1: (r.y1360 != null && r.y1360 !== '' && Number.isFinite(+r.y1360)) ? +r.y1360 : null,
    du: Number.isFinite(+r.du360) ? +r.du360 : 0, dv: Number.isFinite(+r.dv360) ? +r.dv360 : 0 }; };
  /* [360ª] parcial = alguma face desligada ou faixa de altura definida → o revestimento vira placas por cima das faces escolhidas (a peça de
     concreto continua igual); total = o comportamento de antes (a própria malha cresce a espessura e troca o material) */
  const parcial = (c) => !!c && (['frente', 'tras', 'esq', 'dir', 'topo'].some((f) => c.faces[f] === false) || c.y0 > 0 || c.y1 != null);

  /* ── material (cache por motor e combinação) ── */
  function material(eng, c) {
    const T = eng.THREE, M = eng._rev || (eng._rev = new Map()), k = c.tipo + c.cor + c.rej; if (M.has(k)) return M.get(k);
    const B = c.B, px = 256, py = Math.round(256 * B.h / B.w) || 256, cv = document.createElement('canvas'); cv.width = px; cv.height = py; const g = cv.getContext('2d');
    g.fillStyle = c.rej; g.fillRect(0, 0, px, py);
    const n = B.sub, cw = px / n, ch = py / n, junta = B.junta ? Math.max(2, Math.round(px * B.junta / B.w)) : Math.max(2, Math.round(px / n * (B.sub > 1 ? 0.08 : 0.025)));   /* [252ª] B.junta: junta em metros */
    const hex = c.cor.replace('#', ''), r0 = parseInt(hex.slice(0, 2), 16), g0 = parseInt(hex.slice(2, 4), 16), b0 = parseInt(hex.slice(4, 6), 16);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = (Math.random() - 0.5) * (B.rustico ? 34 : B.tijolo ? 30 : B.sub > 1 ? 26 : 10), x = i * cw + junta / 2, y = j * ch + junta / 2;
      g.fillStyle = 'rgb(' + Math.max(0, Math.min(255, r0 + v)) + ',' + Math.max(0, Math.min(255, g0 + v)) + ',' + Math.max(0, Math.min(255, b0 + v)) + ')'; g.fillRect(x, y, cw - junta, ch - junta);
      if (B.veios) { g.strokeStyle = 'rgba(120,110,95,0.18)'; g.lineWidth = 1.5; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(x + Math.random() * cw, y); g.bezierCurveTo(x + Math.random() * cw, y + ch * 0.3, x + Math.random() * cw, y + ch * 0.7, x + Math.random() * cw, y + ch - junta); g.stroke(); } }
      if (B.tijolo) { for (let q = 0; q < 70; q++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '60,20,10' : '230,170,130') + ',' + (Math.random() * 0.14) + ')'; g.fillRect(x + Math.random() * (cw - junta), y + Math.random() * (ch - junta), 1 + Math.random() * 3, 1 + Math.random() * 2); } }   /* [252ª] queima irregular do tijolo */
      if (B.rustico) { for (let q = 0; q < 160; q++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.12) + ')'; g.fillRect(x + Math.random() * (cw - junta), y + Math.random() * (ch - junta), 2, 2); } }
      g.fillStyle = 'rgba(255,255,255,' + (B.rough < 0.3 ? 0.10 : 0.04) + ')'; g.fillRect(x, y, cw - junta, (ch - junta) * 0.18);   /* brilho da borda */
    }
    if (B.furos6) {   /* [360ª] 2 fiadas: [lado comprido 19][ponta 14 com 6 furos] / [ponta][lado comprido] */
      cv.height = py * 2; g.fillStyle = c.rej; g.fillRect(0, 0, px, py * 2); const m = px / B.w, jt = Math.max(2, Math.round(B.junta * m));
      const tijolo = (x, y, w, h, ponta) => { const v = (Math.random() - 0.5) * 26; g.fillStyle = 'rgb(' + Math.max(0, Math.min(255, r0 + v)) + ',' + Math.max(0, Math.min(255, g0 + v)) + ',' + Math.max(0, Math.min(255, b0 + v)) + ')'; g.fillRect(x, y, w, h);
        for (let q = 0; q < 40; q++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '60,20,10' : '230,170,130') + ',' + (Math.random() * 0.14) + ')'; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
        if (ponta) { const pw = w * 0.13, ph = h * 0.32, gx = (w - 3 * pw) / 4, gy = (h - 2 * ph) / 3; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const hx = x + gx + i * (pw + gx), hy = y + gy + j * (ph + gy); g.fillStyle = '#3a1c10'; g.fillRect(hx, hy, pw, ph); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(hx, hy, pw, ph * 0.3); } }
        else { g.fillStyle = 'rgba(0,0,0,.10)'; for (let k = 1; k < 4; k++) g.fillRect(x, y + h * k / 4, w, 1); } };   /* lado comprido: as ranhuras rasas do tijolo */
      const L = Math.round(0.19 * m), Pt = px - L, h = py - jt;
      tijolo(jt / 2, jt / 2, L - jt, h, false); tijolo(L + jt / 2, jt / 2, Pt - jt, h, true);
      tijolo(jt / 2, py + jt / 2, Pt - jt, h, true); tijolo(Pt + jt / 2, py + jt / 2, L - jt, h, false);
    }
    if (B.deslocado) { const cv2 = document.createElement('canvas'); cv2.width = px; cv2.height = py * 2; const g2 = cv2.getContext('2d'); g2.drawImage(cv, 0, 0); g2.drawImage(cv, -px / 2, py); g2.drawImage(cv, px / 2, py); cv.width = px; cv.height = py * 2; cv.getContext('2d').drawImage(cv2, 0, 0); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true };
    const m = new T.MeshStandardMaterial({ map: t, roughness: B.rough, metalness: 0.02 }); m.userData.odCompartilhado = true; m.userData.revestTipo = c.tipo; M.set(k, m); return m;
  }
  /* ── aplica numa malha: espessura (escala a partir do centro) + UV por projeção de caixa + material ── */
  function revestirMalha(eng, mesh, c) {
    const T = eng.THREE; if (!mesh.geometry || !mesh.geometry.attributes || !mesh.geometry.attributes.position || mesh.userData.jaRevestida) return false;
    const g = mesh.geometry.clone(); g.userData = Object.assign({}, mesh.geometry.userData || {}); if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = Math.max(1e-4, (bb.max.x - bb.min.x) / 2), hy = Math.max(1e-4, (bb.max.y - bb.min.y) / 2), hz = Math.max(1e-4, (bb.max.z - bb.min.z) / 2);
    const fx = (hx + c.esp) / hx, fy = (hy + c.esp) / hy, fz = (hz + c.esp) / hz, pos = g.attributes.position, nor = g.attributes.normal, B = c.B;
    const per = (B.deslocado || B.furos6 ? 2 : 1), tw = B.w * B.sub / (B.sub > 1 ? B.sub : 1), th = B.h * per;
    const ox = (B.porFace ? -(cx - hx * fx) : 0) + (c.du || 0), oy = (B.porFace ? -(cy - hy * fy) : 0) + (c.dv || 0), oz = (B.porFace ? -(cz - hz * fz) : 0);   /* [360ª] deslocar e começo na quina */
    let uv = g.attributes.uv; if (!uv) { uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2); g.setAttribute('uv', uv); }
    for (let i = 0; i < pos.count; i++) {
      const x = cx + (pos.getX(i) - cx) * fx, y = cy + (pos.getY(i) - cy) * fy, z = cz + (pos.getZ(i) - cz) * fz; pos.setXYZ(i, x, y, z);
      const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
      if (ay >= ax && ay >= az) uv.setXY(i, (x + ox) / tw, (z + oz) / th); else if (ax >= az) uv.setXY(i, (z + oz + (c.du || 0)) / tw, (y + oy) / th); else uv.setXY(i, (x + ox) / tw, (y + oy) / th);
    }
    pos.needsUpdate = true; uv.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
    mesh.geometry = g; mesh.material = Array.isArray(mesh.material) ? mesh.material.map(() => material(eng, c)) : material(eng, c); mesh.userData.jaRevestida = true;
    return true;
  }
  /** [360ª] Placas do revestimento só nas faces escolhidas e na faixa de altura (a malha original fica como está). yMin = o pé da peça. */
  function placas(eng, mesh, c, yMin) {
    const T = eng.THREE, g = mesh.geometry; if (!g || !g.attributes || !g.attributes.position || mesh.userData.jaRevestida) return 0; g.computeBoundingBox(); const bb = g.boundingBox.clone();
    const ya = Math.max(bb.min.y, yMin + c.y0), yb = Math.min(bb.max.y, c.y1 != null ? yMin + c.y1 : bb.max.y); if (!(yb - ya > 1e-3)) return 0;
    const e = Math.max(0.001, c.esp), F = c.faces, B = c.B, per = (B.deslocado || B.furos6 ? 2 : 1), tw = B.w, th = B.h * per, mat = material(eng, c), grp = new T.Group(); let n = 0;
    grp.position.copy(mesh.position); grp.quaternion.copy(mesh.quaternion); grp.scale.copy(mesh.scale);
    const lx = bb.max.x - bb.min.x, lz = bb.max.z - bb.min.z, ex0 = F.esq ? e : 0, ex1 = F.dir ? e : 0, ez0 = F.tras ? e : 0, ez1 = F.frente ? e : 0;
    const add = (w, h, d, x, y, z, eixo, u0) => {
      const geo = new T.BoxGeometry(w, h, d), pos = geo.attributes.position, uv = geo.attributes.uv, nor = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) { const X = pos.getX(i) + x, Y = pos.getY(i) + y, Z = pos.getZ(i) + z, ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
        const yy = Y - yMin + c.dv;
        if (ay >= ax && ay >= az) uv.setXY(i, (X - bb.min.x + c.du) / tw, (Z - bb.min.z) / th); else if (eixo === 'x' || (ax >= az && eixo !== 'z')) uv.setXY(i, (Z - u0 + c.du) / tw, yy / th); else uv.setXY(i, (X - u0 + c.du) / tw, yy / th); }
      uv.needsUpdate = true; const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.userData.jaRevestida = true; m.userData.revest360 = true; m.castShadow = mesh.castShadow; m.receiveShadow = true; grp.add(m); n++; };
    const yc = (ya + yb) / 2, hy = yb - ya;
    if (F.frente) add(lx + ex0 + ex1, hy, e, (bb.min.x + bb.max.x) / 2 + (ex1 - ex0) / 2, yc, bb.max.z + e / 2, 'z', bb.min.x - ex0);
    if (F.tras) add(lx + ex0 + ex1, hy, e, (bb.min.x + bb.max.x) / 2 + (ex1 - ex0) / 2, yc, bb.min.z - e / 2, 'z', bb.min.x - ex0);
    if (F.dir) add(e, hy, lz, bb.max.x + e / 2, yc, (bb.min.z + bb.max.z) / 2, 'x', bb.min.z);
    if (F.esq) add(e, hy, lz, bb.min.x - e / 2, yc, (bb.min.z + bb.max.z) / 2, 'x', bb.min.z);
    if (F.topo && yb >= bb.max.y - 1e-4) add(lx + ex0 + ex1, e, lz + ez0 + ez1, (bb.min.x + bb.max.x) / 2 + (ex1 - ex0) / 2, bb.max.y + e / 2, (bb.min.z + bb.max.z) / 2 + (ez1 - ez0) / 2, 'y', 0);
    if (n && mesh.parent) { grp.userData.revest360 = true; mesh.parent.add(grp); mesh.userData.jaRevestida = true; }
    return n;
  }
  function revestirGrupo(eng, raiz, obj) {
    const c = cfgDe(obj); if (!c || !raiz) return 0; let n = 0;
    if (parcial(c)) {   /* [360ª] */
      const ms = []; raiz.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || (m.userData && (m.userData.semRevestir || m.userData.odLampada || m.userData.selo || m.userData.revest360))) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.transparent || mat.isMeshBasicMaterial)) return; ms.push(m); });
      let yMin = Infinity; ms.forEach((m) => { m.geometry.computeBoundingBox(); yMin = Math.min(yMin, m.geometry.boundingBox.min.y + m.position.y); });
      ms.forEach((m) => { n += placas(eng, m, c, yMin - m.position.y); }); return n;
    }
    raiz.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || (m.userData && (m.userData.semRevestir || m.userData.odLampada || m.userData.selo))) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && (mat.transparent || mat.isMeshBasicMaterial)) return; if (revestirMalha(eng, m, c)) n++; });
    return n;
  }
  /* ── ganchos: construção 3D e painel de cada tipo ── */
  const carpeteOk = (obj) => !!(obj && window.RevestimentoCarpete && RevestimentoCarpete.TIPOS[obj.tipo]);   /* [286ª] */
  function painel(obj) {
    const c = cfgDe(obj), t = (obj.revestimento && obj.revestimento.tipo) || '', B = REV[t] || null;
    return '<div class="map-panel-section revestPainel"><div class="map-panel-section-title">🧱 Revestimento (lajota / azulejo)</div>'
      /* [286ª] "No objeto pilar, há duas seções seguidas de revestimento, deve ser apenas uma. A outra só tem o 'carpete'." — o carpete (278ª,
         js/objetos/revestimento-carpete.js, pilar e viga) virou uma opção deste mesmo campo "Tipo"; as opções dele aparecem logo abaixo. */
      + '<label class="map-panel-field"><span>Tipo</span><select id="revestPainel-tipo"><option value="">Sem revestimento (concreto aparente)</option>' + Object.keys(REV).map((k) => '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + REV[k].rot + '</option>').join('')
      + (carpeteOk(obj) ? '<option value="carpete"' + (obj.revestimento === 'carpete' ? ' selected' : '') + '>Carpete (o mesmo do piso)</option>' : '') + '</select></label>'
      + (carpeteOk(obj) ? '<div id="revest286-carp" style="display:' + (obj.revestimento === 'carpete' ? 'flex' : 'none') + ';gap:6px"><label class="map-panel-field" style="flex:1"><span>Cor do carpete</span><input type="color" id="obj-revest-cor" value="' + (obj.revestCor || '#2d4a7c') + '"></label><label class="map-panel-field" style="flex:1"><span>Mescla (%)</span><input type="number" id="obj-revest-mescla" min="0" max="100" step="5" value="' + (obj.revestMescla != null ? obj.revestMescla : 55) + '"></label></div>' : '')
      + (B ? '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px"><label class="map-panel-field"><span>Peça</span><input type="color" id="revestPainel-cor" value="' + c.cor + '"></label><label class="map-panel-field"><span>Rejunte</span><input type="color" id="revestPainel-rej" value="' + c.rej + '"></label><label class="map-panel-field" title="Espessura do revestimento: o objeto cresce essa medida em cada face"><span>Espessura (cm)</span><input type="number" step="0.1" min="0" max="6" id="revestPainel-esp" value="' + +(c.esp * 100).toFixed(1) + '"></label></div>' + extra360(obj, c) : '')
      + '<div style="font-size:11px;opacity:.75">Só textura + espessura na mesma malha do objeto (não acrescenta peças nem chamadas de desenho).</div></div>';
  }
  /** [360ª] faces, faixa de altura e deslocamento da textura (pilar e viga). */
  function extra360(obj, c) {
    if (!obj || (obj.tipo !== 'pilar' && obj.tipo !== 'viga')) return '';
    const F = c.faces, nomes = obj.tipo === 'viga' ? [['frente', 'Frente'], ['tras', 'Trás'], ['esq', 'Ponta esq.'], ['dir', 'Ponta dir.'], ['topo', 'Topo']] : [['frente', 'Frente'], ['tras', 'Trás'], ['esq', 'Esquerda'], ['dir', 'Direita'], ['topo', 'Topo']];
    const cm = (v) => (v == null ? '' : String(+(v * 100).toFixed(2)).replace('.', ','));
    return '<div class="rev360" style="margin-top:4px"><div style="font-size:11px;font-weight:600;margin:2px 0">Faces com revestimento</div><div style="display:flex;flex-wrap:wrap;gap:4px 10px">'
      + nomes.map(([k, r]) => '<label style="display:inline-flex;gap:3px;align-items:center;font-size:11.5px"><input type="checkbox" data-rf360="' + k + '" style="width:auto"' + (F[k] !== false ? ' checked' : '') + '>' + r + '</label>').join('') + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:3px"><label class="map-panel-field" title="' + (obj.tipo === 'viga' ? 'A partir do fundo da viga' : 'A partir do pé do pilar') + ' (0 = desde a base)"><span>Começa em (cm)</span><input type="text" inputmode="decimal" id="rev360-y0" value="' + cm(c.y0) + '"></label>'
      + '<label class="map-panel-field" title="Altura em que o revestimento termina, medida a partir da base (vazio = até o topo)"><span>Termina em (cm)</span><input type="text" inputmode="decimal" id="rev360-y1" placeholder="até o topo" value="' + cm(c.y1) + '"></label>'
      + '<label class="map-panel-field" title="Desloca o desenho das peças na horizontal (ajusta onde caem as juntas e as pontas do tijolo nas quinas)"><span>Deslocar ↔ (cm)</span><input type="text" inputmode="decimal" id="rev360-du" value="' + cm(c.du) + '"></label>'
      + '<label class="map-panel-field" title="Desloca o desenho das peças na vertical (onde cai a primeira fiada)"><span>Deslocar ↕ (cm)</span><input type="text" inputmode="decimal" id="rev360-dv" value="' + cm(c.dv) + '"></label></div>'
      + '<div style="font-size:10.5px;opacity:.7">Faces desligadas ou faixa de altura: o revestimento vira placas por cima das faces escolhidas. Espessura 0 = só a textura (placa de 1 mm).</div></div>';
  }
  function wire(panel, obj, ctx, salvarCampo) {
    const box = panel.querySelector('.revestPainel'); if (!box) return;
    const gravar = (p) => { const cur = (typeof obj.revestimento === 'object' && obj.revestimento) || {};   /* [286ª] 'carpete' é texto: não espalhar as letras */ const novo = Object.assign({}, cur, p); if (!novo.tipo) { salvarCampo({ revestimento: null }); return; } salvarCampo({ revestimento: novo }); };
    box.querySelector('#revestPainel-tipo').addEventListener('change', (e) => { if (e.target.value === 'carpete') { e.stopImmediatePropagation(); obj.revestimento = 'carpete'; salvarCampo({ revestimento: 'carpete' }); const cp = box.querySelector('#revest286-carp'); if (cp) cp.style.display = 'flex'; return; } const cp = box.querySelector('#revest286-carp'); if (cp) cp.style.display = 'none'; });   /* [286ª] carpete na mesma lista */
    box.querySelector('#obj-revest-cor')?.addEventListener('change', (e) => salvarCampo({ revestCor: e.target.value }));
    box.querySelector('#obj-revest-mescla')?.addEventListener('change', (e) => salvarCampo({ revestMescla: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) }));
    box.querySelector('#revestPainel-tipo').addEventListener('change', (e) => { const t = e.target.value; gravar(t ? { tipo: t, cor: REV[t].cor, rej: REV[t].rej, esp: REV[t].esp } : { tipo: '' }); obj.revestimento = t ? Object.assign({}, (typeof obj.revestimento === 'object' && obj.revestimento) || {}, { tipo: t, cor: REV[t].cor, rej: REV[t].rej, esp: REV[t].esp }) : null; const n = document.createElement('div'); n.innerHTML = painel(obj); box.replaceWith(n.firstElementChild); wire(panel, obj, ctx, salvarCampo); });
    box.querySelector('#revestPainel-cor')?.addEventListener('change', (e) => gravar({ cor: e.target.value }));
    box.querySelector('#revestPainel-rej')?.addEventListener('change', (e) => gravar({ rej: e.target.value }));
    box.querySelector('#revestPainel-esp')?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) gravar({ esp: Math.max(0, Math.min(0.06, v / 100)) }); });   /* [360ª] "pode ser 0" */
    box.querySelectorAll('[data-rf360]').forEach((cb) => cb.addEventListener('change', () => { const f = {}; box.querySelectorAll('[data-rf360]').forEach((x) => { f[x.dataset.rf360] = x.checked; }); gravar({ faces360: f }); }));
    const pcm = (v) => { const t = String(v).trim(); if (t === '') return null; const n = parseFloat(t.replace(',', '.')); return Number.isFinite(n) ? n / 100 : undefined; };
    [['rev360-y0', 'y0360'], ['rev360-y1', 'y1360'], ['rev360-du', 'du360'], ['rev360-dv', 'dv360']].forEach(([id, k]) => box.querySelector('#' + id)?.addEventListener('change', (e) => { const v = pcm(e.target.value); if (v === undefined) return; gravar({ [k]: v == null ? (k === 'y1360' ? null : 0) : v }); }));
  }
  function instalar() {
    const OT = window.ObjectTypes; if (!OT || !OT.get) return false; let ok = 0;
    TIPOS_OBJ.forEach((tipo) => {
      const d = OT.get(tipo); if (!d) return; ok++;
      if (typeof d.buildMesh3D === 'function' && !d.buildMesh3D._rev) {
        const b0 = d.buildMesh3D; d.buildMesh3D = function (engine, obj) { const g = engine && engine._group, n0 = g ? g.children.length : 0; const r = b0.apply(this, arguments); try { if (g && cfgDe(obj)) for (let i = n0; i < g.children.length; i++) revestirGrupo(engine, g.children[i], obj); } catch (e) { console.warn('[Revestimento]', tipo, e); } return r; };
        d.buildMesh3D._rev = true;
      }
      if (!d.panelHtml || !d.panelHtml._rev) { const p0 = d.panelHtml, w0 = d.wirePanel; d.panelHtml = function (obj, ctx) { return (p0 ? (p0.call(this, obj, ctx) || '') : '') + painel(obj); }; d.panelHtml._rev = true; d.wirePanel = function (panel, obj, ctx, salvar) { if (w0) w0.call(this, panel, obj, ctx, salvar); wire(panel, obj, ctx, salvar); }; }
    });
    return ok === TIPOS_OBJ.length;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); [1500, 4000].forEach((t) => setTimeout(instalar, t)); }
  window.RevestimentoObj = { REV, TIPOS_OBJ, cfgDe, revestirGrupo, revestirMalha, material, instalar, parcial, placas };
})();
