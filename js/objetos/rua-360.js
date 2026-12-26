/* js/objetos/rua-360.js — [360ª, lote D] PLACAS DE TRÂNSITO (circulares, octogonal, losango, retangulares de cantos arredondados; haste
 * simples, haste dupla, semipórtico e pórtico) e GRAMA EM ROLO / EM PLACAS (window.Rua360).
 *
 * Pedidos (verbatim):
 *  • "Sobre novos objetos, placas de trânsito. Pesquise sobre as placas usadas nas estradas para a sinalização de trânsito. Placas circulares,
 *    retangulares com cantos arredondados, com hastes verticais simples e com estruturas que se iniciam em uma ou nas duas laterais de uma rua
 *    e suspendem a(s) placa(s) sobre a via."
 *  • "Deve ter como aqueles rolos de terra com grama que se colocam em estádios de futebol. Monte uma sistemática para poder estender em cima de
 *    pisos, no chão, de modo geral, em superfícies."
 *
 * PLACAS (padrão brasileiro, CTB / Manual Brasileiro de Sinalização de Trânsito — Contran): regulamentação = círculo branco com orla vermelha
 *   (R-19 velocidade máxima, R-6a proibido estacionar), exceto R-1 "PARE" (octógono vermelho) e R-2 "dê a preferência" (triângulo invertido);
 *   advertência = losango amarelo com orla preta (curva, lombada); indicação = retângulo verde (rodovia) com orla branca e cantos arredondados.
 *   O desenho vai numa textura de canvas sobre uma malha COM A FORMA da placa (sem transparência); o verso é a chapa cinza.
 *   Sustentação: haste simples (tubo galvanizado Ø 2,5"), duas hastes (placa larga), SEMIPÓRTICO (coluna num lado da via e braço por cima dela
 *   — a Largura do objeto é o vão do braço) e PÓRTICO (colunas nos dois lados e viga treliçada atravessando a via).
 * GRAMA: em placas (40 × 62,5 cm, juntas aparentes) ou em rolo de estádio ("big roll", 1,2 m de largura): "% desenrolado" estende o tapete e o
 *   resto continua enrolado na ponta (o raio do rolo sai da área que falta); "⬇ Assentar na superfície" põe o objeto no topo do que está
 *   embaixo dele (piso, laje, terreno, outro objeto) — é assim que se estende por cima de pisos e superfícies.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const OD = () => window.ObjDet;
  const toast = (t, k) => { try { Utils.toast(t, { type: k || 'info', duration: 2800 }); } catch (e) { /* ignora */ } };
  const vivoDe = (ctx, obj) => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;

  /* ═════════════════════════ PLACAS ═════════════════════════ */
  /** malha plana com a forma (pontos no plano XY), UV normalizado 0..1 na caixa da forma */
  function formaGeo(T, pts) {
    const sh = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); const g = new T.ShapeGeometry(sh, 12); g.computeBoundingBox(); const b = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); uv.needsUpdate = true; return g;
  }
  const poli = (n, r, a0) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + i * TAU / n), r * Math.sin(a0 + i * TAU / n)]);
  function retArred(w, h, r) { const out = [], seg = 6; [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]].forEach(([cx, cy, a0]) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } }); return out; }
  const FORMAS = { octogono: (s) => poli(8, s / 2 / Math.cos(Math.PI / 8), Math.PI / 8), circulo: (s) => poli(48, s / 2, 0), losango: (s) => { const d = s * Math.SQRT2 / 2; return [[0, d], [-d, 0], [0, -d], [d, 0]]; }, triangulo: (s) => [[0, -s * 0.5], [s * 0.577, s * 0.5], [-s * 0.577, s * 0.5]] };
  function desenho(g, w, h, tipo, d) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (tipo === 'pare') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.beginPath(); poli(8, R * 0.93 / Math.cos(Math.PI / 8), Math.PI / 8).forEach(([x, y], i) => (i ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y))); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(R * 0.52) + 'px Arial, sans-serif'; g.fillText('PARE', cx, cy + R * 0.03); return; }
    if (tipo === 'velocidade' || tipo === 'estacionar') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8102e'; g.lineWidth = R * 0.2; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, TAU); g.stroke();
      if (tipo === 'velocidade') { g.fillStyle = '#111'; g.font = 'bold ' + Math.round(R * (String(d.numero).length > 2 ? 0.62 : 0.8)) + 'px Arial, sans-serif'; g.fillText(String(d.numero || 60), cx, cy + R * 0.04); g.font = 'bold ' + Math.round(R * 0.2) + 'px Arial'; g.fillText('km/h', cx, cy + R * 0.5); }
      else { g.fillStyle = '#111'; g.font = 'bold ' + Math.round(R * 0.95) + 'px Arial, sans-serif'; g.fillText('E', cx, cy + R * 0.05); g.strokeStyle = '#c8102e'; g.lineWidth = R * 0.16; g.beginPath(); g.moveTo(cx - R * 0.6, cy - R * 0.6); g.lineTo(cx + R * 0.6, cy + R * 0.6); g.stroke(); } return; }
    if (tipo === 'preferencia') { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx, h * 0.78); g.lineTo(w * 0.2, h * 0.17); g.lineTo(w * 0.8, h * 0.17); g.closePath(); g.fill(); return; }
    if (tipo === 'curva' || tipo === 'lombada' || tipo === 'pedestre') { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7c600'; g.beginPath(); g.moveTo(cx, h * 0.05); g.lineTo(w * 0.95, cy); g.lineTo(cx, h * 0.95); g.lineTo(w * 0.05, cy); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = R * 0.1;
      if (tipo === 'curva') { g.beginPath(); g.moveTo(cx - R * 0.1, cy + R * 0.45); g.lineTo(cx - R * 0.1, cy); g.quadraticCurveTo(cx - R * 0.1, cy - R * 0.25, cx + R * 0.2, cy - R * 0.28); g.stroke(); g.beginPath(); g.moveTo(cx + R * 0.34, cy - R * 0.28); g.lineTo(cx + R * 0.12, cy - R * 0.43); g.lineTo(cx + R * 0.12, cy - R * 0.13); g.closePath(); g.fill(); }
      else if (tipo === 'lombada') { g.beginPath(); g.moveTo(cx - R * 0.45, cy + R * 0.2); g.lineTo(cx - R * 0.2, cy + R * 0.2); g.quadraticCurveTo(cx, cy - R * 0.25, cx + R * 0.2, cy + R * 0.2); g.lineTo(cx + R * 0.45, cy + R * 0.2); g.stroke(); }
      else { g.beginPath(); g.arc(cx, cy - R * 0.32, R * 0.08, 0, TAU); g.fill(); g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(cx, cy - R * 0.22); g.lineTo(cx, cy + R * 0.05); g.lineTo(cx - R * 0.15, cy + R * 0.35); g.moveTo(cx, cy + R * 0.05); g.lineTo(cx + R * 0.15, cy + R * 0.35); g.moveTo(cx - R * 0.15, cy - R * 0.1); g.lineTo(cx + R * 0.15, cy - R * 0.1); g.stroke(); }
      return; }
    /* indicação: verde, orla branca, até 3 linhas + seta */
    g.fillStyle = d.cor || '#0f6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = Math.min(w, h) * 0.035; const m = g.lineWidth * 1.2; g.beginPath(); g.roundRect ? g.roundRect(m, m, w - 2 * m, h - 2 * m, h * 0.06) : g.rect(m, m, w - 2 * m, h - 2 * m); g.stroke();
    const L = [d.texto1, d.texto2, d.texto3].filter((x) => x); g.fillStyle = '#fff'; const fs = Math.round(h * (L.length > 2 ? 0.17 : 0.22)); g.font = 'bold ' + fs + 'px Arial, sans-serif'; g.textAlign = 'left';
    L.forEach((t, i) => g.fillText(String(t).slice(0, 26), w * 0.08, h * (0.5 + (i - (L.length - 1) / 2) * 0.27)));
    const seta = d.seta || 'cima'; if (seta !== 'nenhuma') { g.save(); g.translate(w * 0.88, h * 0.5); g.rotate({ cima: 0, direita: Math.PI / 2, esquerda: -Math.PI / 2, diagonal: Math.PI / 4 }[seta] || 0); g.beginPath(); g.moveTo(0, -h * 0.28); g.lineTo(h * 0.12, -h * 0.08); g.lineTo(h * 0.04, -h * 0.08); g.lineTo(h * 0.04, h * 0.28); g.lineTo(-h * 0.04, h * 0.28); g.lineTo(-h * 0.04, -h * 0.08); g.lineTo(-h * 0.12, -h * 0.08); g.closePath(); g.fill(); g.restore(); }
  }
  /** face + verso de uma placa centrada em (x, y, z), virada para +z */
  function placa(P, c, x, y, z, forma, w, h, tipo, dados) {
    const { K, T } = c, pts = forma === 'ret' ? retArred(w, h, Math.min(w, h) * 0.08) : FORMAS[forma](Math.max(w, h)), chave = 'placa360_' + tipo + '_' + JSON.stringify(dados || {}), px = forma === 'ret' ? [Math.round(512 * Math.min(1, w / h)), Math.round(512 * Math.min(1, h / w))] : [256, 256];
    const tx = K.textura(chave, (g, cw, ch) => desenho(g, cw, ch, tipo, dados || {}), Math.max(64, px[0]), Math.max(64, px[1]), { roughness: 0.45, metalness: 0.05 });
    /* [363ª D] "Sobre as placas de trânsito, estão com z-fighting." — o verso era um plano no MESMO plano da face de trás da chapa (z − 0,5 mm) e a
     * face pintada ficava só 1,5 mm à frente da chapa: de longe a precisão da profundidade não separa. Agora o verso é a própria face de trás da
     * chapa (sem plano extra) e a face pintada fica 2 mm à frente com polygonOffset (puxada para a câmera). */
    try { if (!tx.polygonOffset) { tx.polygonOffset = true; tx.polygonOffsetFactor = -2; tx.polygonOffsetUnits = -4; tx.needsUpdate = true; } } catch (e) { /* ignora */ }
    P.add(formaGeo(T, pts), tx, x, y, z + 0.0045, {});
    P.add(new T.ExtrudeGeometry(new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b))), { depth: 0.003, bevelEnabled: false }), K.metal(0xa9aeb2, 0.45), x, y, z - 0.0005, {});
  }
  const galv = (K) => K.metal(0xb8bdc2, 0.35);
  function haste(P, K, x, z, h, r) { P.cil(r || 0.032, r || 0.032, h, x, h / 2, z, galv(K), { seg: 14 }); P.cil((r || 0.032) + 0.004, (r || 0.032) + 0.004, 0.02, x, h - 0.01, z, galv(K), { seg: 14 }); }
  function abracadeira(P, K, x, y, z) { P.caixa(0.08, 0.03, 0.02, x, y, z - 0.012, galv(K)); }
  function buildPlaca(P, c, def) {
    const { K, W, H, obj } = c, d = Object.assign({}, def.dados || {}, (obj && obj.placa360) || {});
    if (def.sup === 'haste') { const s = def.tam, yc = H - s / 2; haste(P, K, 0, -0.04, H - 0.02); placa(P, c, 0, yc, 0, def.forma, s, s, def.tipo, d); abracadeira(P, K, 0, yc + s * 0.25, 0); abracadeira(P, K, 0, yc - s * 0.25, 0); return; }
    if (def.sup === 'duas') { const w = W, h = def.h, yc = H - h / 2; [-1, 1].forEach((k) => haste(P, K, k * w * 0.3, -0.05, H - 0.02, 0.038)); placa(P, c, 0, yc, 0, 'ret', w, h, def.tipo, d); return; }
    const hl = H, vao = W, aco = K.metal(0x9ea4a9, 0.4), pw = Math.min(def.pw || 3.0, vao * 0.8), ph = def.h || 1.5;
    if (def.sup === 'semi') {   /* coluna na lateral (x = −W/2) e braço sobre a via */
      const x0 = -W / 2; P.cil(0.16, 0.18, hl, x0, hl / 2, -0.25, aco, { seg: 20 }); P.cil(0.3, 0.3, 0.05, x0, 0.025, -0.25, K.pintado(0x8a8f94), { seg: 20 });
      [hl - 0.15, hl - 0.85].forEach((y) => P.caixa(vao, 0.12, 0.12, x0 + vao / 2, y, -0.25, aco)); for (let i = 0; i < Math.round(vao / 0.7); i++) { const xa = x0 + 0.3 + i * 0.7; P.tubo([[xa, hl - 0.15, -0.25], [xa + 0.35, hl - 0.85, -0.25], [xa + 0.7, hl - 0.15, -0.25]], 0.025, aco); }   /* treliça do braço */
      P.tubo([[x0, hl - 1.8, -0.25], [x0 + 1.2, hl - 0.85, -0.25]], 0.05, aco);   /* mão-francesa */
      { const xp = x0 + vao - pw / 2 - 0.2, yp = hl - 0.5 - ph / 2 + 0.1; [-0.3, 0.3].forEach((k) => P.caixa(0.06, ph * 0.94, 0.1, xp + k * pw, yp, -0.15, aco)); }   /* [378ª] montantes que prendem a placa nos dois banzos do braço */
      placa(P, c, x0 + vao - pw / 2 - 0.2, hl - 0.5 - ph / 2 + 0.1, -0.1, 'ret', pw, ph, def.tipo, d); return;
    }
    /* pórtico: colunas nos dois lados e viga treliçada atravessando a via; 2 placas */
    [-1, 1].forEach((k) => { P.cil(0.16, 0.18, hl, k * W / 2, hl / 2, -0.25, aco, { seg: 20 }); P.cil(0.3, 0.3, 0.05, k * W / 2, 0.025, -0.25, K.pintado(0x8a8f94), { seg: 20 }); });
    [hl - 0.1, hl - 0.9].forEach((y) => P.caixa(W, 0.12, 0.12, 0, y, -0.25, aco)); for (let i = 0; i < Math.round(W / 0.8); i++) { const xa = -W / 2 + i * 0.8; P.tubo([[xa, hl - 0.1, -0.25], [xa + 0.4, hl - 0.9, -0.25], [xa + 0.8, hl - 0.1, -0.25]], 0.025, aco); }
    const pw2 = Math.min(pw, W / 2 - 0.4); [-1, 1].forEach((s) => [-0.3, 0.3].forEach((k) => P.caixa(0.06, ph * 0.94, 0.1, s * W / 4 + k * pw2, hl - 0.5 - ph / 2 + 0.1, -0.15, aco))); placa(P, c, -W / 4, hl - 0.5 - ph / 2 + 0.1, -0.1, 'ret', pw2, ph, def.tipo, d); placa(P, c, W / 4, hl - 0.5 - ph / 2 + 0.1, -0.1, 'ret', pw2, ph, def.tipo, Object.assign({}, d, { texto1: d.texto1b || 'Centro', texto2: d.texto2b || '', seta: d.setab || 'direita' }));
  }
  const PLACAS = {
    pare: { rotulo: 'R-1 Parada obrigatória "PARE" (octógono 75 cm) — haste', forma: 'octogono', tipo: 'pare', sup: 'haste', tam: 0.75, w: 0.8, d: 0.1, h: 2.85 },
    preferencia: { rotulo: 'R-2 Dê a preferência (triângulo 90 cm) — haste', forma: 'triangulo', tipo: 'preferencia', sup: 'haste', tam: 0.9, w: 1.0, d: 0.1, h: 2.95 },
    velocidade: { rotulo: 'R-19 Velocidade máxima (círculo Ø 75 cm, número configurável) — haste', forma: 'circulo', tipo: 'velocidade', sup: 'haste', tam: 0.75, w: 0.8, d: 0.1, h: 2.85, dados: { numero: 60 } },
    estacionar: { rotulo: 'R-6a Proibido estacionar (círculo Ø 50 cm) — haste', forma: 'circulo', tipo: 'estacionar', sup: 'haste', tam: 0.5, w: 0.55, d: 0.1, h: 2.6 },
    curva: { rotulo: 'A-2a Curva acentuada (losango 60 cm) — haste', forma: 'losango', tipo: 'curva', sup: 'haste', tam: 0.6, w: 0.9, d: 0.1, h: 2.95 },
    lombada: { rotulo: 'A-18 Saliência ou lombada (losango 60 cm) — haste', forma: 'losango', tipo: 'lombada', sup: 'haste', tam: 0.6, w: 0.9, d: 0.1, h: 2.95 },
    pedestre: { rotulo: 'A-32b Passagem de pedestres (losango 60 cm) — haste', forma: 'losango', tipo: 'pedestre', sup: 'haste', tam: 0.6, w: 0.9, d: 0.1, h: 2.95 },
    indicacao: { rotulo: 'Indicação de destino (retângulo verde 200 × 100 cm, cantos arredondados) — duas hastes', tipo: 'indicacao', sup: 'duas', h: 1.0, w: 2.0, d: 0.12, hh: 3.2, dados: { texto1: 'Litoral', texto2: 'BR-000', seta: 'cima' } },
    semiportico: { rotulo: 'Semipórtico (coluna numa lateral, braço sobre a via) com placa de indicação 300 × 150 cm — vão 7 m', tipo: 'indicacao', sup: 'semi', h: 1.5, pw: 3.0, w: 7.0, d: 0.6, hh: 7.0, dados: { texto1: 'Aeroporto', texto2: 'Rodoviária', seta: 'diagonal' } },
    portico: { rotulo: 'Pórtico (colunas nos dois lados, viga sobre a via) com 2 placas — vão 14 m', tipo: 'indicacao', sup: 'portico', h: 1.5, pw: 4.0, w: 14.0, d: 0.6, hh: 7.0, dados: { texto1: 'Rodovia Norte', texto2: 'BR-000', seta: 'cima' } },
  };
  function regPlacas() {
    if (!OD() || !OD().registrar) return false; if (OD().REG && OD().REG['placa-transito']) return true;
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('placa-transito', { rotulo: 'Placa de trânsito (regulamentação, advertência, indicação, pórticos)', categoria: 'cidade', especial: false, perfil: { w: 0.8, d: 0.1, h: 2.85, y0: 0, color: 0xc8102e }, icone: '<circle cx="12" cy="8" r="6"/><path d="M12 14v8"/>', build: () => true }); } catch (e) { /* ignora */ }
    const mods = {}; Object.keys(PLACAS).forEach((k) => { const p = PLACAS[k]; mods[k] = { rotulo: p.rotulo, w: p.w, d: p.d, h: p.hh || p.h, build: (P, c) => buildPlaca(P, c, p) }; });
    OD().registrar('placa-transito', { rotulo: 'Placa de trânsito (regulamentação, advertência, indicação, semipórtico e pórtico)', padrao: 'pare', icone: '🛑', modelos: mods,
      painelExtra: (obj) => { const p = PLACAS[obj.modelo || 'pare'] || PLACAS.pare, d = Object.assign({}, p.dados || {}, obj.placa360 || {}), cmp = (rot, k, v) => '<label class="map-panel-field"><span>' + rot + '</span><input type="text" data-p360="' + k + '" value="' + String(v == null ? '' : v).replace(/"/g, '&quot;') + '"></label>';
        let h = '<div class="map-panel-section p360"><div class="map-panel-section-title">🛑 Placa</div>';
        if (p.tipo === 'velocidade') h += cmp('Velocidade (km/h)', 'numero', d.numero);
        if (p.tipo === 'indicacao') { h += cmp('Linha 1', 'texto1', d.texto1) + cmp('Linha 2', 'texto2', d.texto2) + cmp('Linha 3', 'texto3', d.texto3) + '<label class="map-panel-field"><span>Seta</span><select data-p360="seta">' + ['cima', 'direita', 'esquerda', 'diagonal', 'nenhuma'].map((s) => '<option' + (d.seta === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label><label class="map-panel-field"><span>Cor do fundo</span><select data-p360="cor"><option value="#0f6b3a"' + (d.cor !== '#1f4fa0' && d.cor !== '#7a4a1e' ? ' selected' : '') + '>Verde (rodovia/destino)</option><option value="#1f4fa0"' + (d.cor === '#1f4fa0' ? ' selected' : '') + '>Azul (serviços)</option><option value="#7a4a1e"' + (d.cor === '#7a4a1e' ? ' selected' : '') + '>Marrom (turismo)</option></select></label>';
          if (p.sup === 'portico') h += cmp('2ª placa — linha 1', 'texto1b', d.texto1b || 'Centro') + cmp('2ª placa — linha 2', 'texto2b', d.texto2b || ''); }
        return h + '<div style="font-size:11px;opacity:.75">' + (p.sup === 'semi' || p.sup === 'portico' ? 'A Largura é o vão sobre a via; a Altura, a altura livre da estrutura.' : 'A placa fica no alto da haste (a Altura do objeto).') + '</div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { panel.querySelector('.p360')?.addEventListener('change', (e) => { const k = e.target.dataset.p360; if (!k) return; const v = Object.assign({}, vivoDe(ctx, obj).placa360 || {}); v[k] = k === 'numero' ? Math.max(5, Math.min(200, Math.round(+e.target.value || 60))) : e.target.value; salvar({ placa360: v }); }); } });
    return true;
  }

  /* ═════════════════════════ GRAMA EM ROLO / PLACAS ═════════════════════════ */
  function texGrama(K) { return K.textura('gramaRolo360', (g, w, h) => { g.fillStyle = '#4e8a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = Math.random(); g.strokeStyle = v < 0.35 ? 'rgba(34,86,24,.85)' : v < 0.8 ? 'rgba(104,164,58,.8)' : 'rgba(156,196,84,.7)'; g.lineWidth = 1; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 6); g.stroke(); } }, 256, 256, { roughness: 0.96 }); }
  function texTerraRolo(K) { return K.textura('terraRolo360', (g, w, h) => { g.fillStyle = '#5a3f2b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(40,26,16,.5)' : 'rgba(130,100,70,.4)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 120; i++) { g.strokeStyle = 'rgba(220,200,160,.5)'; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10); g.stroke(); } }, 128, 128, { roughness: 0.98 }); }
  function buildGrama(P, c, modo) {
    const { K, W, D, obj } = c, t = 0.03, gr = texGrama(K), te = texTerraRolo(K);
    if (modo === 'placas') {   /* placas de 40 × 62,5 cm em amarração, junta de 4 mm */
      const pw = 0.4, pl = 0.625, nx = Math.max(1, Math.ceil(W / pw)), nz = Math.max(1, Math.ceil(D / pl));
      for (let j = 0; j < nz; j++) { const off = j % 2 ? pw / 2 : 0; for (let i = -1; i <= nx; i++) { let x0 = -W / 2 + i * pw + off, x1 = x0 + pw; x0 = Math.max(x0, -W / 2); x1 = Math.min(x1, W / 2); if (x1 - x0 < 0.02) continue; const z0 = -D / 2 + j * pl, z1 = Math.min(z0 + pl, D / 2);
        P.caixa(x1 - x0 - 0.004, t, z1 - z0 - 0.004, (x0 + x1) / 2, t / 2, (z0 + z1) / 2, te); P.caixa(x1 - x0 - 0.004, 0.004, z1 - z0 - 0.004, (x0 + x1) / 2, t + 0.002, (z0 + z1) / 2, gr); } }
      return;
    }
    const fr = modo === 'fechado' ? 0 : cl(num(obj && obj.desenrolado360, 70), 0, 100) / 100, Lf = D * fr, Lr = D - Lf, r0 = 0.06, R = Math.sqrt(Lr * t / Math.PI + r0 * r0);
    const faixas = Math.max(1, Math.round(W / 1.2)), wf = W / faixas;
    for (let i = 0; i < faixas; i++) { const x = -W / 2 + wf * (i + 0.5);   /* cada rolo de 1,2 m é uma faixa */
      if (Lf > 0.01) { P.caixa(wf - 0.006, t, Lf, x, t / 2, -D / 2 + Lf / 2, te); P.caixa(wf - 0.006, 0.005, Lf, x, t + 0.0025, -D / 2 + Lf / 2, gr); }
      if (Lr > 0.02) { const zc = -D / 2 + Lf + R; P.cilDeitado(R, wf - 0.006, 'x', x, R, zc, gr, { seg: 28 }); [-1, 1].forEach((k) => P.cil(R - 0.002, R - 0.002, 0.004, x + k * (wf / 2 - 0.004), R, zc, te, { rz: Math.PI / 2, seg: 28 })); P.cilDeitado(r0 * 0.6, wf + 0.02, 'x', x, R, zc, K.plastico(0x9a7a4a, 0.8), { seg: 12 }); }
    }
  }
  function assentar(obj, map) {
    try { const Mp = window.Mapping; if (!Mp || !Mp.alturasDoPiso) return null; const outros = Object.assign({}, map, { objects: (map.objects || []).filter((o) => o.id !== obj.id) });
      const tops = Mp.alturasDoPiso(outros, +obj.x || 0, +obj.y || 0, { piso: obj.piso || 0 }); return tops && tops.length ? Math.max(0, tops[0]) : 0; } catch (e) { return null; }
  }
  function regGrama() {
    if (!OD() || !OD().registrar) return false; if (OD().REG && OD().REG['grama-rolo']) return true;
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('grama-rolo', { rotulo: 'Grama em rolo ou em placas (estende sobre pisos e superfícies)', categoria: 'jardim', especial: false, perfil: { w: 1.2, d: 4, h: 0.03, y0: 0, color: 0x4e8a2c }, icone: '<path d="M3 18h12"/><circle cx="18" cy="15" r="3"/><path d="M4 18v-3M7 18v-4M10 18v-3M13 18v-4" opacity=".7"/>', build: () => true }); } catch (e) { /* ignora */ }
    OD().registrar('grama-rolo', { rotulo: 'Grama em rolo (estádio) ou em placas — estende sobre pisos e superfícies', padrao: 'rolo', icone: '🌱', naoApoio: false, modelos: {
      rolo: { rotulo: 'Rolo de grama de estádio ("big roll") 1,2 m de largura — desenrolando', info: '% desenrolado no painel; a Largura soma rolos de 1,2 m', w: 1.2, d: 6, h: 0.03, build: (P, c) => buildGrama(P, c, 'rolo') },
      fechado: { rotulo: 'Rolo de grama fechado (1,2 × 15 m enrolado)', w: 1.2, d: 15, h: 0.03, build: (P, c) => buildGrama(P, c, 'fechado') },
      placas: { rotulo: 'Grama em placas 40 × 62,5 cm (esmeralda), juntas aparentes', w: 2.0, d: 2.5, h: 0.03, build: (P, c) => buildGrama(P, c, 'placas') },
    },
      painelExtra: (obj) => '<div class="map-panel-section gr360"><div class="map-panel-section-title">🌱 Grama</div>' + ((obj.modelo || 'rolo') === 'rolo' ? '<label class="map-panel-field"><span>Desenrolado (%)</span><input type="range" min="0" max="100" step="5" id="gr360-d" value="' + num(obj.desenrolado360, 70) + '"></label><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-gr360="0">Enrolar</button><button type="button" class="btn secondary sm" data-gr360="100">Desenrolar tudo</button></div>' : '')
        + '<button type="button" class="btn secondary sm" data-gr360="assentar" style="margin-top:4px" title="Põe a grama no topo do que está embaixo dela (piso, laje, terreno, outro objeto)">⬇ Assentar na superfície de baixo</button><div style="font-size:11px;opacity:.75;margin-top:3px">Para estender sobre um piso ou outra superfície: coloque a grama em cima dele no mapa e use "Assentar". A grama serve de piso (dá para andar e apoiar objetos nela).</div></div>',
      wireExtra: (panel, obj, ctx, salvar) => {
        panel.querySelector('#gr360-d')?.addEventListener('change', (e) => salvar({ desenrolado360: +e.target.value }));
        panel.querySelector('.gr360')?.addEventListener('click', (e) => { const b = e.target.closest('[data-gr360]'); if (!b) return; const k = b.dataset.gr360; if (k === 'assentar') { const o = vivoDe(ctx, obj), y = assentar(o, (ctx && ctx._map) || {}); if (y == null) return; salvar({ elevacao: +y.toFixed(4) }); toast('⬇ Grama assentada a ' + (y * 100).toFixed(1).replace('.', ',') + ' cm.'); return; }
          const alvo = +k, o = vivoDe(ctx, obj), ini = num(o.desenrolado360, 70); if (!(ctx && ctx._engine)) { salvar({ desenrolado360: alvo }); return; } let i = 0; const passos = 8, t = setInterval(() => { i++; salvar({ desenrolado360: Math.round(ini + (alvo - ini) * i / passos) }); if (i >= passos) clearInterval(t); }, 120); });
      } });
    try { if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('grama-rolo', 'jardim'); ObjCategorias.definir('placa-transito', 'externa'); } } catch (e) { /* ignora */ }
    return true;
  }

  (function tentar(n) { const r = [regPlacas(), regGrama()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  window.Rua360 = { PLACAS, buildPlaca, desenho, buildGrama, assentar };
})();
