/* =====================================================================================================================
 * js/objetos/marco-comemorativo-364h.js — [364ª rodada, lote H, 13/12/2026] MARCO COMEMORATIVO E METAIS ENVELHECIDOS (window.Marco364).
 *
 * Pedido (verbatim): "Sobre um novo objeto, marco comemorativo. Uma pedra inclinada com seção transversal quadrada e com uma placa de metal com
 * uma inscrição em relevo editável. Deve ser possível modificar as dimensões, inclinação e a inscrição no metal. Deve haver efeito do tempo tanto
 * na pedra quanto no metal. Deve ser possível trocar o metal: bronze, latão, aço inox (304 ou 316) e alumínio fundido. Deve haver os efeitos
 * desses metais e a ação do tempo especificamente em cada um deles para a biblioteca de materiais. Para este objeto, já deve ficar como opções
 * de metal da placa. Aplique as propriedades: metalness, roughness, envMapIntensity, bumpScale. A espessura da placa."
 * + o prompt do anexo 'prompt-IA marco comemorativo.txt' (pedestal com topo cortado em ângulo 20–60°, chanfro, rodapé, nicho de 2–3 mm, placa
 *   com moldura elevada, fixadores ocultos ou parafusos com calota, intemperismo com escorrimento abaixo da placa e umidade na base, relevo em
 *   textura procedural (map + bumpMap + roughnessMap) OU em geometria 3D, presets de pedra e de metal, brasão/ícone ou imagem, alinhamento,
 *   tamanho/auto-ajuste da fonte, "Focar na placa (leitura)" a ~65 cm, 2D com a seta de caimento, tudo salvo no objeto).
 *
 * Objeto 'marco-comemorativo364' (ObjDet). Campos em obj.marco364 = { inc, chanfro, rodape, pedra, metal, tempoPedra, tempoMetal, relevo,
 *   fix, brasao, img, titulo, corpo, data, alinh, fonte, esp, met, rug, env, bump } — largura × profundidade × altura do objeto = base × base ×
 *   altura da aresta de trás. Pesquisa: assets/pesquisas/escadas-madeira-marco-metais-364.md (nota 233).
 * Envelhecimento por metal (o que acontece de verdade):
 *   bronze → escurece (óxido marrom) e ganha pátina verde-azulada (carbonatos/sulfatos de cobre) nos fundos; escorre VERDE na pedra;
 *   latão  → perde o dourado, fica marrom-oliva, com pontos de pátina; escorre esverdeado;
 *   inox 304 → "tea staining" (manchas cor de chá) em ambiente com cloretos; escorre levemente ferrugem;
 *   inox 316 (com molibdênio) → quase não mancha; só perde um pouco do brilho;
 *   alumínio fundido → opaco, com pó branco (óxido/hidróxido de alumínio) e pites; escorre esbranquiçado.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPO = 'marco-comemorativo364';
  const PEDRAS = {
    concreto: { rot: 'Concreto aparente', cor: '#9a9a95', rug: 0.85, grao: 'poros' },
    granito_cinza: { rot: 'Granito cinza', cor: '#8d8f91', rug: 0.45, grao: 'granito' },
    granito_preto: { rot: 'Granito preto (polido)', cor: '#2a2b2d', rug: 0.35, grao: 'granito' },
    pedra_rustica: { rot: 'Pedra rústica', cor: '#8a7f70', rug: 0.9, grao: 'rustica' },
  };
  /* fundo × relevo (valores do prompt) + como o tempo muda cada metal */
  const METAIS = {
    bronze: { rot: 'Bronze clássico', fundo: '#3b2818', rel: '#d68a47', metF: 0.85, rugF: 0.7, metR: 1, rugR: 0.22, env: 1.1, bump: 1.2, velhoF: '#2c2a1e', velhoR: '#9a7a4a', patina: '#4f9a86', escorre: 'rgba(60,140,120,', bib: 'bronze364' },
    latao: { rot: 'Latão dourado', fundo: '#4a3b18', rel: '#d4af37', metF: 0.85, rugF: 0.65, metR: 1, rugR: 0.2, env: 1.15, bump: 1.1, velhoF: '#3a3220', velhoR: '#8e7a3e', patina: '#6f8f62', escorre: 'rgba(110,140,90,', bib: 'latao364' },
    inox304: { rot: 'Aço inox 304 escovado', fundo: '#bdbdbd', rel: '#d8d8d8', metF: 1, rugF: 0.4, metR: 1, rugR: 0.32, env: 1.0, bump: 0.8, velhoF: '#b0a796', velhoR: '#c8c2b4', patina: '#9b6a3c', escorre: 'rgba(150,95,50,', bib: 'inox304_364' },
    inox316: { rot: 'Aço inox 316 escovado (marinho)', fundo: '#c4c4c4', rel: '#dcdcdc', metF: 1, rugF: 0.38, metR: 1, rugR: 0.3, env: 1.0, bump: 0.8, velhoF: '#bdbab3', velhoR: '#d2d0ca', patina: '#a58a6a', escorre: 'rgba(150,120,90,', bib: 'inox316_364' },
    aluminio: { rot: 'Alumínio fundido', fundo: '#1a1817', rel: '#d9dce0', metF: 0.6, rugF: 0.85, metR: 1, rugR: 0.28, env: 0.9, bump: 1.0, velhoF: '#3a3a38', velhoR: '#b9bcbd', patina: '#e8e8e2', escorre: 'rgba(235,235,228,', bib: 'aluminio_fundido364' },
  };
  const BRASOES = { nenhum: 'Nenhum', brasao: 'Brasão (escudo)', estrela: 'Estrela', engrenagem: 'Engrenagem / obra', imagem: 'Imagem própria…' };
  const PAD = { inc: 40, chanfro: 10, rodape: true, pedra: 'granito_cinza', metal: 'bronze', tempoPedra: 0.3, tempoMetal: 0.3, relevo: 'textura', fix: 'parafusos', brasao: 'brasao', titulo: 'INAUGURAÇÃO', corpo: 'Este marco celebra a conclusão da obra,\nentregue à comunidade.', data: '13 de dezembro de 2026', alinh: 'centro', fonte: 0, esp: 6 };
  const cfg = (o) => { const c = Object.assign({}, PAD, (o && o.marco364) || {}); c.inc = Math.max(20, Math.min(60, +c.inc || 40)); c.esp = Math.max(2, Math.min(25, +c.esp || 6)); c.chanfro = Math.max(0, Math.min(40, +c.chanfro || 0)); c.tempoPedra = Math.max(0, Math.min(1, +c.tempoPedra || 0)); c.tempoMetal = Math.max(0, Math.min(1, +c.tempoMetal || 0)); if (!METAIS[c.metal]) c.metal = 'bronze'; if (!PEDRAS[c.pedra]) c.pedra = 'granito_cinza'; return c; };
  const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
  /** parâmetros PBR efetivos (metal + tempo + ajustes do painel) */
  function pbr(c) {
    const M = METAIS[c.metal], t = c.tempoMetal, k = c.metal === 'inox316' ? 0.35 : c.metal === 'inox304' ? 0.7 : 1;   /* o 316 envelhece bem menos */
    const auto = { fundo: mix(M.fundo, M.velhoF, t * k), rel: mix(M.rel, M.velhoR, t * k * 0.8), metF: M.metF * (1 - 0.35 * t * k), rugF: Math.min(1, M.rugF + 0.25 * t * k), metR: M.metR * (1 - 0.2 * t * k), rugR: Math.min(1, M.rugR + 0.3 * t * k), env: M.env * (1 - 0.4 * t * k), bump: M.bump };
    const num = (v) => (v === '' || v == null || !Number.isFinite(+v) ? null : +v);
    if (num(c.met) != null) { auto.metF = auto.metR = Math.max(0, Math.min(1, +c.met)); }
    if (num(c.rug) != null) { const r = Math.max(0, Math.min(1, +c.rug)); auto.rugR = r; auto.rugF = Math.min(1, r + 0.35); }
    if (num(c.env) != null) auto.env = Math.max(0, Math.min(4, +c.env));
    if (num(c.bump) != null) auto.bump = Math.max(0, Math.min(5, +c.bump));
    return auto;
  }

  /* ─────────────── texturas ─────────────── */
  const CACHE = new Map(), lim = () => { if (CACHE.size > 40) { const k = CACHE.keys().next().value; const v = CACHE.get(k); CACHE.delete(k); try { (v.dispose ? [v] : Object.values(v)).forEach((x) => x && x.dispose && x.dispose()); } catch (e) { /* ignora */ } } };
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const tex = (T, cv) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const srgb = (T, t) => { if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; };
  function pedraTex(T, c) {
    const k = 'p|' + c.pedra + '|' + c.tempoPedra.toFixed(2); if (CACHE.has(k)) return CACHE.get(k);
    const P = PEDRAS[c.pedra], N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), r = rnd(c.pedra.length * 977);
    g.fillStyle = P.cor; g.fillRect(0, 0, N, N);
    if (P.grao === 'granito') for (let i = 0; i < 6000; i++) { const t = r(); g.fillStyle = t < 0.45 ? 'rgba(20,20,22,.55)' : t < 0.85 ? 'rgba(200,200,200,.45)' : 'rgba(150,110,100,.5)'; g.beginPath(); g.arc(r() * N, r() * N, 0.5 + r() * 2, 0, 6.283); g.fill(); }
    else if (P.grao === 'rustica') { for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (90 + r() * 60 | 0) + ',' + (80 + r() * 50 | 0) + ',' + (70 + r() * 40 | 0) + ',.35)'; g.beginPath(); g.ellipse(r() * N, r() * N, 8 + r() * 30, 6 + r() * 20, r() * 3, 0, 6.283); g.fill(); } }
    else for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(40,40,40,' + (0.15 + r() * 0.35) + ')'; g.beginPath(); g.arc(r() * N, r() * N, 0.4 + r() * 1.3, 0, 6.283); g.fill(); }
    /* tempo: manchas escuras (fungos/sujeira) e liquens claros */
    const tp = c.tempoPedra; for (let i = 0; i < 40 * tp; i++) { g.fillStyle = 'rgba(40,45,30,' + (0.08 + r() * 0.12) * tp + ')'; g.beginPath(); g.ellipse(r() * N, r() * N, 6 + r() * 22, 4 + r() * 14, r() * 3, 0, 6.283); g.fill(); }
    for (let i = 0; i < 25 * tp; i++) { g.fillStyle = 'rgba(200,205,170,' + 0.25 * tp + ')'; g.beginPath(); g.arc(r() * N, r() * N, 1 + r() * 4, 0, 6.283); g.fill(); }
    const map = srgb(T, tex(T, cv)), v = { map, bump: tex(T, cv) }; CACHE.set(k, v); lim(); return v;
  }
  /** escorrimento (alfa) e umidade na base */
  function escorreTex(T, cor, tempo, seed, base) {
    const k = 'e|' + cor + '|' + tempo.toFixed(2) + '|' + seed + '|' + (base ? 1 : 0); if (CACHE.has(k)) return CACHE.get(k);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d'), r = rnd(seed);
    if (base) { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(25,28,22,' + 0.55 * tempo + ')'); gr.addColorStop(1, 'rgba(25,28,22,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); }
    else for (let i = 0; i < 26; i++) { const x = r() * 128, w = 1 + r() * 5, comp = (0.3 + r() * 0.7) * 256, a = (0.15 + r() * 0.35) * tempo; const gr = g.createLinearGradient(0, 0, 0, comp); gr.addColorStop(0, cor + a + ')'); gr.addColorStop(1, cor + '0)'); g.fillStyle = gr; g.fillRect(x, 0, w, comp); }
    const t = srgb(T, tex(T, cv)); CACHE.set(k, t); lim(); return t;
  }
  /** placa: cor (map), relevo (bump) e rugosidade (roughnessMap: letras polidas, fundo fosco) */
  function placaCanvas(c, wp, hp, imgEl, soFundo) {
    const M = METAIS[c.metal], p = pbr(c), N = 1024, H = Math.max(128, Math.round(N * hp / wp)), mk = () => { const cv = document.createElement('canvas'); cv.width = N; cv.height = H; return cv; };
    const cor = mk(), bump = mk(), rug = mk(), gC = cor.getContext('2d'), gB = bump.getContext('2d'), gR = rug.getContext('2d'), r = rnd(c.metal.length * 31 + 7);
    gC.fillStyle = p.fundo; gC.fillRect(0, 0, N, H); gB.fillStyle = '#000'; gB.fillRect(0, 0, N, H); gR.fillStyle = 'rgb(' + Math.round(p.rugF * 255) + ',0,0)'; gR.fillStyle = '#' + Math.round(p.rugF * 255).toString(16).padStart(2, '0').repeat(3); gR.fillRect(0, 0, N, H);
    if (/inox/.test(c.metal)) { for (let i = 0; i < 2600; i++) { gC.fillStyle = 'rgba(255,255,255,' + (0.03 + r() * 0.06) + ')'; gC.fillRect(r() * N, r() * H, 30 + r() * 200, 1); } }   /* escovado */
    if (c.metal === 'aluminio') for (let i = 0; i < 3000; i++) { gC.fillStyle = 'rgba(255,255,255,' + 0.04 + ')'; gC.fillRect(r() * N, r() * H, 2, 2); }   /* areia da fundição */
    const relevo = (fn) => { [gC, gB, gR].forEach((g, i) => { g.save(); g.fillStyle = g.strokeStyle = i === 0 ? p.rel : i === 1 ? '#fff' : '#' + Math.round(p.rugR * 255).toString(16).padStart(2, '0').repeat(3); fn(g, i); g.restore(); }); };
    /* moldura elevada */
    const m = Math.round(Math.min(N, H) * 0.035), b = Math.max(6, Math.round(m * 0.6));
    if (!soFundo) relevo((g) => { g.lineWidth = b; g.strokeRect(m, m, N - 2 * m, H - 2 * m); });
    /* brasão / ícone */
    let topo = m + b + Math.round(H * 0.04);
    const ic = Math.round(Math.min(H * 0.2, N * 0.14));
    if (c.brasao && c.brasao !== 'nenhum') {
      const cx = N / 2, cy = topo + ic / 2;
      if (c.brasao === 'imagem' && imgEl) { const tmp = document.createElement('canvas'); tmp.width = tmp.height = ic; const gt = tmp.getContext('2d'); const s = Math.min(ic / imgEl.width, ic / imgEl.height); gt.drawImage(imgEl, (ic - imgEl.width * s) / 2, (ic - imgEl.height * s) / 2, imgEl.width * s, imgEl.height * s);
        [gC, gB].forEach((g, i) => { g.save(); if (i === 0) { g.globalAlpha = 0.9; g.globalCompositeOperation = 'luminosity'; } g.drawImage(tmp, cx - ic / 2, topo); g.restore(); }); }
      else if (!soFundo || c.relevo === 'geometria') relevo((g) => { g.beginPath();
        if (c.brasao === 'brasao') { const w = ic * 0.8; g.moveTo(cx - w / 2, topo); g.lineTo(cx + w / 2, topo); g.lineTo(cx + w / 2, topo + ic * 0.55); g.quadraticCurveTo(cx + w / 2, topo + ic * 0.9, cx, topo + ic); g.quadraticCurveTo(cx - w / 2, topo + ic * 0.9, cx - w / 2, topo + ic * 0.55); g.closePath(); g.lineWidth = Math.max(3, ic * 0.06); g.stroke(); g.beginPath(); g.moveTo(cx, topo + ic * 0.12); g.lineTo(cx, topo + ic * 0.85); g.moveTo(cx - w * 0.35, topo + ic * 0.38); g.lineTo(cx + w * 0.35, topo + ic * 0.38); g.stroke(); }
        else if (c.brasao === 'estrela') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ic * 0.22 : ic * 0.5; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fill(); }
        else { const n = 10; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? ic * 0.4 : ic * 0.5; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, cy, ic * 0.18, 0, 6.283); g.fill(); g.globalCompositeOperation = 'source-over'; }
      });
      topo += ic + Math.round(H * 0.03);
    }
    if (!soFundo) {
      /* textos com auto-ajuste: título, corpo (quebra por palavra) e data/assinatura */
      const larg = N - 2 * (m + b) - N * 0.06, x0 = (N - larg) / 2, base = H - m - b - Math.round(H * 0.04), alt = base - topo;
      const linhasDe = (g, txt, fs, bold) => { g.font = (bold ? 'bold ' : '') + fs + 'px Georgia, "Times New Roman", serif'; const out = []; String(txt || '').split('\n').forEach((par) => { let l = ''; par.split(' ').forEach((w) => { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > larg && l) { out.push(l); l = w; } else l = t; }); out.push(l); }); return out; };
      let fs = c.fonte > 0 ? Math.round(c.fonte * N / 600) : Math.round(H * 0.1);
      let ok = false, lay = null;
      for (let it = 0; it < 30 && !ok; it++) { const ft = Math.round(fs * 1.35), fd = Math.round(fs * 0.8), lt = c.titulo ? linhasDe(gC, c.titulo, ft, true) : [], lc = linhasDe(gC, c.corpo, fs), ld = c.data ? linhasDe(gC, c.data, fd) : [];
        const tot = lt.length * ft * 1.2 + lc.length * fs * 1.3 + ld.length * fd * 1.3 + (lt.length ? fs * 0.5 : 0) + (ld.length ? fs * 0.6 : 0);
        lay = { ft, fd, lt, lc, ld, tot }; if (tot <= alt || c.fonte > 0) ok = true; else fs = Math.max(8, Math.round(fs * 0.9)); }
      const alinha = (g, linha, y, f, bold, ultima) => { g.font = (bold ? 'bold ' : '') + f + 'px Georgia, "Times New Roman", serif';
        if (c.alinh === 'justificado' && !ultima && linha.indexOf(' ') > 0) { const ws = linha.split(' '), wTot = ws.reduce((s, w) => s + g.measureText(w).width, 0), esp = (larg - wTot) / (ws.length - 1); let x = x0; g.textAlign = 'left'; ws.forEach((w) => { g.fillText(w, x, y); x += g.measureText(w).width + esp; }); return; }
        g.textAlign = c.alinh === 'esquerda' || c.alinh === 'justificado' ? 'left' : 'center'; g.fillText(linha, g.textAlign === 'left' ? x0 : N / 2, y); };
      relevo((g) => { let y = topo + Math.max(0, (alt - lay.tot) / 2); g.textBaseline = 'top';
        lay.lt.forEach((l) => { g.font = 'bold ' + lay.ft + 'px Georgia, serif'; g.textAlign = 'center'; g.fillText(l, N / 2, y); y += lay.ft * 1.2; }); if (lay.lt.length) y += fs * 0.5;
        lay.lc.forEach((l, i) => { alinha(g, l, y, fs, false, i === lay.lc.length - 1); y += fs * 1.3; }); if (lay.ld.length) y += fs * 0.6;
        lay.ld.forEach((l) => { g.font = 'italic ' + lay.fd + 'px Georgia, serif'; g.textAlign = c.alinh === 'esquerda' ? 'left' : 'center'; g.fillText(l, g.textAlign === 'left' ? x0 : N / 2, y); y += lay.fd * 1.3; }); });
    }
    /* tempo: pátina nos fundos (perto do relevo), manchas e pites */
    const t = c.tempoMetal * (c.metal === 'inox316' ? 0.35 : 1), M2 = M.patina;
    if (t > 0.01) { const id = gB.getImageData(0, 0, N, H).data; gC.save(); for (let i = 0; i < 9000 * t; i++) { const x = r() * N | 0, y = r() * H | 0, alto = id[(y * N + x) * 4] > 128; if (alto && r() < 0.8) continue; gC.fillStyle = M2; gC.globalAlpha = (0.15 + r() * 0.35) * t; gC.beginPath(); gC.arc(x, y, 1 + r() * (c.metal === 'aluminio' ? 2.5 : 5), 0, 6.283); gC.fill(); } gC.restore();
      if (c.metal === 'aluminio') { gB.save(); gB.fillStyle = '#000'; for (let i = 0; i < 1500 * t; i++) { gB.globalAlpha = 0.6; gB.fillRect(r() * N, r() * H, 2, 2); } gB.restore(); } }   /* pites */
    return { cor, bump, rug };
  }

  /* ─────────────── materiais ─────────────── */
  const MATS = new Map();
  function envDe(engine) { try { const ML = window.MaterialLibrary; return ML && ML.envMap ? ML.envMap(engine) : null; } catch (e) { return null; } }
  function matPlaca(engine, c, wp, hp, imgEl, soFundo) {
    const T = engine.THREE, p = pbr(c), k = JSON.stringify(['pl', c, wp.toFixed(3), hp.toFixed(3), imgEl ? 1 : 0, soFundo ? 1 : 0]); if (MATS.has(k)) return MATS.get(k);
    const cv = placaCanvas(c, wp, hp, imgEl, soFundo), mapa = srgb(T, tex(T, cv.cor)), bm = tex(T, cv.bump), rm = tex(T, cv.rug);
    const m = new T.MeshStandardMaterial({ map: mapa, bumpMap: bm, bumpScale: p.bump * 0.02, roughnessMap: rm, roughness: 1, metalness: (p.metF + p.metR) / 2, envMapIntensity: p.env });
    const env = envDe(engine); if (env) m.envMap = env; m.userData = { manterTextura: true, manterPBR: true };
    MATS.set(k, m); if (MATS.size > 30) { const k0 = MATS.keys().next().value; const v = MATS.get(k0); MATS.delete(k0); try { ['map', 'bumpMap', 'roughnessMap'].forEach((q) => v[q] && v[q].dispose()); v.dispose(); } catch (e) { /* ignora */ } }
    return m;
  }
  function matRelevo(engine, c) { const T = engine.THREE, p = pbr(c), k = 'rel|' + c.metal + '|' + JSON.stringify(p); if (MATS.has(k)) return MATS.get(k); const m = new T.MeshStandardMaterial({ color: new T.Color(p.rel), metalness: p.metR, roughness: p.rugR, envMapIntensity: p.env }); const env = envDe(engine); if (env) m.envMap = env; m.userData = { manterPBR: true }; MATS.set(k, m); return m; }
  function matPedra(engine, c) { const T = engine.THREE, P = PEDRAS[c.pedra], k = 'ped|' + c.pedra + '|' + c.tempoPedra.toFixed(2); if (MATS.has(k)) return MATS.get(k); const tx = pedraTex(T, c); const m = new T.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: c.pedra === 'pedra_rustica' ? 0.04 : 0.01, roughness: Math.min(1, P.rug + c.tempoPedra * 0.2), metalness: 0 }); m.userData = { manterTextura: true }; MATS.set(k, m); return m; }
  function matDecal(engine, t) { const T = engine.THREE; const m = new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData = { manterTextura: true }; return m; }

  /* ─────────────── geometria ─────────────── */
  function uvPlanar(geo, esc) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; if (!uv) return geo;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ax >= ay && ax >= az) uv.setXY(i, z / esc, y / esc); else if (ay >= az) uv.setXY(i, x / esc, z / esc); else uv.setXY(i, x / esc, y / esc); }
    uv.needsUpdate = true; return geo;
  }
  /** geometria das letras (ModelerMesh.textoMesh: deitadas em XZ, extrusão em Y), ajustada para caber em w × h */
  function letras3D(T, c, w, h, prof) {
    const MM = window.ModelerMesh; if (!MM || !MM.textoMesh || !window.ModelerFont) return null;
    const txt = [c.titulo, c.corpo, c.data].filter((s) => String(s || '').trim()).join('\n');
    const r = MM.textoMesh({ texto: txt, size: 0.03, depth: prof, alignH: c.alinh === 'esquerda' ? 'left' : 'center', alignV: 'center', curveSegments: 4, lineHeight: 1.15 });
    if (!r || !r.vertices || !r.faces || !r.faces.length) return null;
    const pos = []; r.faces.forEach((f) => { for (let i = 1; i < f.length - 1; i++) [f[0], f[i], f[i + 1]].forEach((ix) => { const v = r.vertices[ix]; pos.push(v[0], v[1], v[2]); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.computeBoundingBox();
    const bb = g.boundingBox, sx = (bb.max.x - bb.min.x) || 1, sz = (bb.max.z - bb.min.z) || 1, s = Math.min(w / sx, h / sz);
    g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(s, 1, s); return g;
  }

  function build(P, ctx) {
    const { T, W, D, H, obj, engine } = ctx, c = cfg(obj), K = ctx.K;
    const a = c.inc * Math.PI / 180, ch = Math.min(c.chanfro / 1000, W / 6, D / 6), rod = c.rodape ? 0.08 : 0, rdx = c.rodape ? 0.02 : 0;
    const Hb = H - rod, Hf = Math.max(0.12, Hb - D * Math.tan(a)), aReal = Math.atan((Hb - Hf) / D);
    const mPedra = engine ? matPedra(engine, c) : K.plastico(0x8d8f91, 0.5);
    /* rodapé (base alargada +4 cm, 8 cm de altura) */
    if (c.rodape) { const g = uvPlanar(new T.BoxGeometry(W + 2 * rdx * 2, rod, D + 2 * rdx * 2), 0.6); P.add(g, mPedra, 0, rod / 2, 0); }
    /* corpo: perfil lateral (z, y) com chanfro nas quinas, extrudado em x; topo cai para a frente (+z) */
    const bev = Math.min(ch, 0.02), ch2 = Math.max(0, ch - bev), ka = bev / Math.cos(aReal);   /* o bisel do Extrude engorda o contorno em "bev": o perfil nasce encolhido e o bisel o devolve à medida exata */
    const yT = (z) => Hf + (D / 2 - z) * Math.tan(aReal) - ka + bev * Math.tan(aReal) * 0;   /* reta do topo, recuada "bev" na normal */
    const z0 = -D / 2 + bev, z1 = D / 2 - bev, sh = new T.Shape();
    const pts = [[z0, bev], [z1, bev], [z1, yT(z1) - ch2], [z1 - ch2, yT(z1 - ch2)], [z0 + ch2, yT(z0 + ch2)], [z0, yT(z0) - ch2]];
    pts.forEach(([z, y], i) => { if (i) sh.lineTo(z, y); else sh.moveTo(z, y); });
    const gC = new T.ExtrudeGeometry(sh, { depth: W - 2 * bev, bevelEnabled: bev > 0.0005, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
    gC.rotateY(-Math.PI / 2); gC.translate((W - 2 * bev) / 2, rod, 0); gC.computeVertexNormals(); P.add(uvPlanar(gC.index ? gC.toNonIndexed() : gC, 0.6), mPedra, 0, 0, 0);
    /* placa: no centro da face inclinada, inclinada como ela */
    const lf = Math.hypot(D, Hb - Hf), wp = Math.min(W * 0.72, W - 0.08), hp = Math.min(lf * 0.66, lf - 0.08), t = c.esp / 1000, rec = 0.0025;
    const yc = rod + (Hb + Hf) / 2, zc = 0, nrm = [0, Math.cos(aReal), Math.sin(aReal)];
    const imgEl = c.brasao === 'imagem' && c.img ? imagem(c.img, obj.id) : null;
    P.sub(0, yc, zc, { rx: aReal, parte: 'placa364' }, (Q) => {
      /* nicho (rebaixo de 2,5 mm, sombra escura em volta) */
      Q.caixa(wp + 0.012, 0.0008, hp + 0.012, 0, -rec + 0.0004 + 0.0002, 0, K.plastico(0x1c1c1c, 0.9), { semArred: true });
      if (engine) {
        if (c.relevo === 'geometria') {
          const base = matPlaca(engine, c, wp, hp, imgEl, true), rel = matRelevo(engine, c);
          Q.add(new T.BoxGeometry(wp, t, hp), base, 0, -rec + t / 2, 0);
          const fr = 0.008; [[wp, fr, 0, -hp / 2 + fr / 2 + 0.006], [wp, fr, 0, hp / 2 - fr / 2 - 0.006]].forEach(([w2, d2, x, z]) => Q.add(new T.BoxGeometry(w2 - 0.012, 0.0015, d2), rel, x, -rec + t + 0.00075, z));
          [-1, 1].forEach((s) => Q.add(new T.BoxGeometry(fr, 0.0015, hp - 0.012), rel, s * (wp / 2 - fr / 2 - 0.006), -rec + t + 0.00075, 0));
          const gl = letras3D(T, c, wp * 0.82, hp * (c.brasao !== 'nenhum' ? 0.62 : 0.8), 0.0015);
          if (gl) Q.add(gl, rel, 0, -rec + t, c.brasao !== 'nenhum' ? hp * 0.1 : 0);
        } else Q.add(new T.BoxGeometry(wp, t, hp), matPlaca(engine, c, wp, hp, imgEl, false), 0, -rec + t / 2, 0);
      } else Q.caixa(wp, t, hp, 0, -rec + t / 2, 0, K.metal(0xb08040, 0.4), { semArred: true });
      if (c.fix === 'parafusos') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => Q.add(new T.SphereGeometry(0.0065, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), engine ? matRelevo(engine, c) : K.metal(0xb08040, 0.3), sx * (wp / 2 - 0.018), -rec + t, sz * (hp / 2 - 0.018)));
    });
    /* intemperismo: escorrimento abaixo da placa (cor do metal) e umidade na base */
    if (engine && (c.tempoMetal > 0.02 || c.tempoPedra > 0.02)) {
      const M = METAIS[c.metal], tm = c.tempoMetal * (c.metal === 'inox316' ? 0.3 : 1);
      if (tm > 0.02) {
        const comp = Math.max(0.02, lf / 2 - hp / 2 - 0.005), e1 = matDecal(engine, escorreTex(T, M.escorre, tm, 11, false));
        P.sub(0, yc, zc, { rx: aReal }, (Q) => { const g = new T.PlaneGeometry(wp * 0.9, comp); g.rotateX(-Math.PI / 2); Q.add(g, e1, 0, 0.0007, hp / 2 + comp / 2 + 0.003); });   /* na face inclinada, abaixo da placa */
        const g2 = new T.PlaneGeometry(wp * 0.9, Hf * 0.9); P.add(g2, matDecal(engine, escorreTex(T, M.escorre, tm * 0.8, 23, false)), 0, rod + Hf - Hf * 0.45, D / 2 + 0.0012);   /* e continua pela frente */
      }
      if (c.tempoPedra > 0.02) { const mb = matDecal(engine, escorreTex(T, '', c.tempoPedra, 5, true)), hB = Math.min(0.3, Hf * 0.6);
        [[0, D / 2 + 0.0012, 0, W], [Math.PI, -D / 2 - 0.0012, 0, W], [Math.PI / 2, 0, W / 2 + 0.0012, D], [-Math.PI / 2, 0, -W / 2 - 0.0012, D]].forEach(([ry, z, x, w]) => { const g = new T.PlaneGeometry(w, hB); g.rotateY(ry); P.add(g, mb, x, rod + hB / 2, z); }); }
    }
    ctx.g.userData.marco364 = { yc, zc, nrm, a: aReal };
  }

  /* imagem do brasão (dataURL) */
  const IMG = new Map();
  function imagem(src, id) { let it = IMG.get(src); if (!it) { const im = new Image(); it = { im, ok: false, ids: new Set() }; IMG.set(src, it); im.onload = () => { it.ok = true; it.ids.forEach((x) => refazer(x)); }; im.src = src; } if (!it.ok) it.ids.add(id); return it.ok ? it.im : null; }
  function refazer(id) { try { const E = window.View3D && View3D._engine, o = E && E.mapData && (E.mapData.objects || []).find((x) => x.id === id); if (o) E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }

  /* ─────────────── câmera: focar na placa (~65 cm, perpendicular à face) ─────────────── */
  function focar(o) {
    const V = window.View3D, E = V && V._engine; if (!E || !V._camera || !document.body.classList.contains('view3d-aberto')) { try { Utils.toast('Abra o Ver em 3D para focar na placa.', { duration: 2200 }); } catch (e) { /* ignora */ } return false; }
    let g = null; E._group.children.forEach((n) => { if (n.userData && n.userData.odObjId === o.id) g = n; }); if (!g || !g.userData.marco364) return false;
    const T = E.THREE, M = g.userData.marco364; g.updateMatrixWorld(true);
    const alvo = g.localToWorld(new T.Vector3(0, M.yc, M.zc)), n = new T.Vector3(0, M.nrm[1], M.nrm[2]).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())).normalize();
    const olho = alvo.clone().addScaledVector(n, 0.65), c = V._camera, ini = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch };
    const fim = { x: olho.x, y: olho.y, z: olho.z, yaw: Math.atan2(-(alvo.x - olho.x), alvo.z - olho.z), pitch: Math.atan2(olho.y - alvo.y, Math.hypot(alvo.x - olho.x, alvo.z - olho.z)) };
    let dy = fim.yaw - ini.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    try { window.LeituraPlaca371 && LeituraPlaca371.sair(); } catch (e) { /* ignora */ }
    V._gravityEnabled = false; const t0 = performance.now(), dur = 900, ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    (function passo() { const k = Math.min(1, (performance.now() - t0) / dur), e = ease(k); c.x = ini.x + (fim.x - ini.x) * e; c.y = ini.y + (fim.y - ini.y) * e; c.z = ini.z + (fim.z - ini.z) * e; c.yaw = ini.yaw + dy * e; c.pitch = ini.pitch + (fim.pitch - ini.pitch) * e; try { E.requestRender && E.requestRender(); } catch (er) { /* ignora */ } if (k < 1) requestAnimationFrame(passo);
      else { try { window.LeituraPlaca371 && LeituraPlaca371.iniciar(alvo, n, 0.65); } catch (er) { /* ignora */ } } })();   /* [371ª] aproximar/afastar depois de chegar (js/objetos/leitura-placa-371.js) */
    return true;
  }

  /* ─────────────── painel ─────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function painelHtml(o) {
    const c = cfg(o), p = pbr(c), op = (v, t, s) => '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>', sel = (id, obj, v) => '<select data-m="' + id + '">' + Object.keys(obj).map((k) => op(k, obj[k].rot || obj[k], v === k)).join('') + '</select>';
    const campo = (rot, h) => '<label class="map-panel-field"><span>' + rot + '</span>' + h + '</label>', nm = (id, v, ex) => '<input type="number" data-m="' + id + '" value="' + v + '" ' + (ex || '') + '>';
    const pct = (id, v) => '<input type="range" min="0" max="100" step="5" data-m="' + id + '" value="' + Math.round(v * 100) + '">';
    return '<div class="map-panel-section" id="marco364"><div class="map-panel-section-title">🪨 Marco comemorativo</div>'
      + '<div style="font-size:11px;opacity:.75">Largura × Profundidade = seção da pedra; Altura = aresta de trás. A frente fica mais baixa pela inclinação.</div>'
      + campo('Inclinação do topo (20–60°)', nm('inc', c.inc, 'min="20" max="60" step="1"')) + campo('Chanfro das arestas (mm)', nm('chanfro', c.chanfro, 'min="0" max="40" step="1"'))
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-m="rodape"' + (c.rodape ? ' checked' : '') + '> Rodapé (base +4 cm, 8 cm de altura)</label>'
      + campo('Pedra', sel('pedra', PEDRAS, c.pedra)) + campo('Tempo na pedra: ' + Math.round(c.tempoPedra * 100) + '%', pct('tempoPedra', c.tempoPedra))
      + '<div class="map-panel-section-title" style="margin-top:6px">🔩 Placa de metal</div>'
      + campo('Metal', sel('metal', METAIS, c.metal)) + campo('Tempo no metal: ' + Math.round(c.tempoMetal * 100) + '%', pct('tempoMetal', c.tempoMetal))
      + campo('Espessura da placa (mm)', nm('esp', c.esp, 'min="2" max="25" step="0.5"'))
      + campo('Relevo', '<select data-m="relevo">' + op('textura', 'Textura procedural (leve)', c.relevo !== 'geometria') + op('geometria', 'Geometria 3D (letras em relevo)', c.relevo === 'geometria') + '</select>')
      + campo('Fixação', '<select data-m="fix">' + op('oculta', 'Oculta', c.fix === 'oculta') + op('parafusos', 'Parafusos com calota', c.fix === 'parafusos') + '</select>')
      + campo('Brasão / ícone', sel('brasao', BRASOES, c.brasao)) + (c.brasao === 'imagem' ? '<label class="btn sm" style="cursor:pointer">🖼 Escolher imagem…<input type="file" data-m="img" accept="image/*" style="display:none"></label>' : '')
      + '<div style="font-size:11px;margin:4px 0 2px">PBR (vazio = automático pelo metal e pelo tempo): metalness ' + p.metR.toFixed(2) + ', roughness ' + p.rugR.toFixed(2) + ', envMapIntensity ' + p.env.toFixed(2) + ', bumpScale ' + p.bump.toFixed(2) + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:3px">' + [['met', 'metalness', 0, 1, 0.05], ['rug', 'roughness', 0, 1, 0.05], ['env', 'envMapIntensity', 0, 4, 0.1], ['bump', 'bumpScale', 0, 5, 0.1]].map(([k, r, a, b, s]) => '<input type="number" data-m="' + k + '" placeholder="' + r + '" title="' + r + '" min="' + a + '" max="' + b + '" step="' + s + '" value="' + (c[k] === '' || c[k] == null ? '' : c[k]) + '">').join('') + '</div>'
      + '<div class="map-panel-section-title" style="margin-top:6px">✍️ Inscrição</div>'
      + campo('Título', '<input type="text" data-m="titulo" value="' + esc(c.titulo) + '">') + '<label class="map-panel-field" style="display:block"><span>Texto</span><textarea data-m="corpo" rows="3" style="width:100%;box-sizing:border-box">' + esc(c.corpo) + '</textarea></label>'
      + campo('Data / assinatura', '<input type="text" data-m="data" value="' + esc(c.data) + '">')
      + campo('Alinhamento', '<select data-m="alinh">' + op('esquerda', 'Esquerda', c.alinh === 'esquerda') + op('centro', 'Centro', c.alinh === 'centro') + op('justificado', 'Justificado', c.alinh === 'justificado') + '</select>')
      + campo('Tamanho da fonte (0 = auto)', nm('fonte', c.fonte, 'min="0" max="80" step="1"'))
      + '<button type="button" class="btn sm" data-m="focar">🔍 Focar na placa (leitura)</button></div>';
  }
  function wire(panel, o, salvar) {
    const box = panel.querySelector('#marco364'); if (!box) return; let tm = null;
    const up = (patch, ja) => { const cur = Object.assign({}, (o.marco364) || {}, patch); const doIt = () => salvar({ marco364: cur }); clearTimeout(tm); if (ja) doIt(); else tm = setTimeout(doIt, 350); };   /* debounce ao digitar */
    box.addEventListener('change', (e) => { const k = e.target.dataset.m; if (!k || k === 'focar') return;
      if (k === 'img') { const f = e.target.files && e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 256 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); up({ img: cv.toDataURL('image/png') }, true); }; im.src = fr.result; }; fr.readAsDataURL(f); return; }
      let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (['inc', 'chanfro', 'esp', 'fonte'].includes(k)) v = +String(v).replace(',', '.') || 0;
      if (['tempoPedra', 'tempoMetal'].includes(k)) v = (+v || 0) / 100;
      if (['met', 'rug', 'env', 'bump'].includes(k)) v = v === '' ? '' : +String(v).replace(',', '.');
      up({ [k]: v }, e.target.tagName !== 'TEXTAREA' && e.target.type !== 'text'); });
    box.addEventListener('click', (e) => { if (e.target.dataset && e.target.dataset.m === 'focar') focar(o); });
  }

  /* ─────────────── 2D: seta de caimento ───────────────
     [371ª] "a seta do objeto 'Marco comemorativo' está sendo desenhada independente de camada. Deve ser de acordo com o objeto e de acordo com
     a camada ativa." — CAUSA: a seta era desenhada DEPOIS do quadro inteiro (_renderFrame), percorrendo todos os marcos do mapa, sem olhar
     camada oculta, opacidade das outras camadas, piso, lote nem se o objeto estava sendo desenhado. Agora ela é desenhada junto com o próprio
     objeto (_drawFormaShape): só aparece quando o marco aparece, com a mesma opacidade/ordem da camada dele, e acompanha o arraste e a prévia.
     No modelo inclinado (368ª/371ª) a seta segue o lado para onde a placa está virada (some com o eixo em pé, ±90°). */
  function seta2D(rr, g, o, sx, sy) {
    let dir = 1; if (o.modelo === 'inclinado368') { const inc = +((o.marco364 || {}).inc != null ? o.marco364.inc : 35) * Math.PI / 180, c = Math.cos(inc); if (Math.abs(c) < 0.05) dir = 0; else dir = c > 0 ? 1 : -1; }
    const a = -(+o.angulo || 0), D = +o.profundidade || 0.5, W = +o.largura || 0.6, c0 = rr.worldToScreen(o.x, o.y), ox = sx - c0.x, oy = sy - c0.y;
    const P = (lx, lz) => { const q = rr.worldToScreen(o.x + lx * Math.cos(a) + lz * Math.sin(a), o.y - lx * Math.sin(a) + lz * Math.cos(a)); return { x: q.x + ox, y: q.y + oy }; };
    const q0 = P(-W * 0.3, 0), q1 = P(W * 0.3, 0);
    g.save(); g.strokeStyle = '#7c5a1e'; g.fillStyle = '#7c5a1e'; g.lineWidth = 1.5;
    if (dir) { const p0 = P(0, -D * 0.3 * dir), p1 = P(0, D * 0.35 * dir), pa = P(-W * 0.12, D * 0.2 * dir), pb = P(W * 0.12, D * 0.2 * dir);
      g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke(); g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(pa.x, pa.y); g.lineTo(pb.x, pb.y); g.closePath(); g.fill(); }
    g.setLineDash([3, 3]); g.beginPath(); g.moveTo(q0.x, q0.y); g.lineTo(q1.x, q1.y); g.stroke(); g.restore();
  }
  function instalar2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || !R.prototype._drawFormaShape) return false; if (R.prototype._marco371) return true; R.prototype._marco371 = true;
    const f0 = R.prototype._drawFormaShape;
    R.prototype._drawFormaShape = function (ctx, obj, sx, sy) { const r = f0.apply(this, arguments); if (obj && obj.tipo === TIPO && this.worldToScreen) { try { seta2D(this, ctx, obj, sx, sy); } catch (e) { /* ignora */ } } return r; };
    return true;
  }

  /* ─────────────── metais e pedras na biblioteca de materiais ─────────────── */
  function instalarBiblioteca() {
    const B = window.BibliotecaMateriais; if (!B || !B.adicionar || !B.materialDe) return false; if (B._m364) return true; B._m364 = true;
    const pat = (cor) => function (g, N, r) { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, N, N); for (let i = 0; i < 700; i++) { const v = 120 + r() * 80 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.25 + r() * 0.35) + ')'; g.beginPath(); g.ellipse(r() * N, r() * N, 2 + r() * 9, 1 + r() * 6, r() * 3, 0, 6.283); g.fill(); } void cor; };
    B.adicionar([
      ['bronze364', 'Bronze (novo, polido)', 'metal', 0xd68a47, 0.22, 1, null, 1, { envInt: 1.1, bump: 0 }],
      ['bronze364_velho', 'Bronze envelhecido (óxido + pátina verde)', 'metal', 0x5f6b4e, 0.7, 0.55, 'patina364', 0.35, { envInt: 0.6, bump: 0.02 }],
      ['latao364', 'Latão dourado (novo)', 'metal', 0xd4af37, 0.2, 1, null, 1, { envInt: 1.15, bump: 0 }],
      ['latao364_velho', 'Latão envelhecido (marrom-oliva)', 'metal', 0x7d6a3a, 0.6, 0.7, 'patina364', 0.4, { envInt: 0.7, bump: 0.015 }],
      ['inox304_364', 'Aço inox 304 escovado', 'metal', 0xcccccc, 0.32, 1, 'escovado', 0.25, { envInt: 1.0, bump: 0.005 }],
      ['inox304_364_velho', 'Aço inox 304 com manchas de chá (cloretos)', 'metal', 0xb8ad98, 0.45, 0.85, 'cha364', 0.3, { envInt: 0.8, bump: 0.005 }],
      ['inox316_364', 'Aço inox 316 escovado (marinho)', 'metal', 0xd2d2d2, 0.3, 1, 'escovado', 0.25, { envInt: 1.0, bump: 0.005 }],
      ['inox316_364_velho', 'Aço inox 316 envelhecido (quase sem manchas)', 'metal', 0xc6c3bc, 0.36, 0.95, 'escovado', 0.25, { envInt: 0.9, bump: 0.005 }],
      ['aluminio_fundido364', 'Alumínio fundido (areia)', 'metal', 0xb9bcbd, 0.55, 0.85, 'granulado', 0.2, { envInt: 0.9, bump: 0.02 }],
      ['aluminio_fundido364_velho', 'Alumínio fundido oxidado (pó branco, pites)', 'metal', 0xc9cac4, 0.8, 0.45, 'pites364', 0.2, { envInt: 0.5, bump: 0.03 }],
      ['granito_preto364', 'Granito preto polido', 'pedra', 0x2a2b2d, 0.35, 0, 'granito', 0.5, { bump: 0.005 }],
      ['pedra_rustica364', 'Pedra rústica', 'pedra', 0x8a7f70, 0.9, 0, 'granulado', 0.5, { bump: 0.04 }],
    ], {
      patina364: pat(),
      cha364(g, N, r) { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N); for (let i = 0; i < 1800; i++) { const v = 205 + r() * 50 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.3)'; g.fillRect(r() * N, r() * N, 20 + r() * 90, 1); } for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(120,100,80,' + (0.1 + r() * 0.3) + ')'; g.beginPath(); g.arc(r() * N, r() * N, 1 + r() * 5, 0, 6.283); g.fill(); } },
      pites364(g, N, r) { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.7 ? 'rgba(255,255,255,0.5)' : 'rgba(80,80,80,0.5)'; g.beginPath(); g.arc(r() * N, r() * N, 0.5 + r() * 1.8, 0, 6.283); g.fill(); } },
    });
    /* envMapIntensity (envInt) e bumpScale (bump) de cada material são aplicados em BibliotecaMateriais.materialDe ([364ª H]) */
    return true;
  }

  /* ─────────────── registro ─────────────── */
  function registrar() {
    const O = window.ObjDet; if (!O || !O.registrar) return false; if (O.REG[TIPO]) return true;
    O.registrar(TIPO, { rotulo: 'Marco comemorativo (pedra inclinada com placa de metal em relevo)', padrao: 'padrao', icone: '🪨', semProto353: true, semEmpilhar: true, modelos: {
      padrao: { rotulo: 'Marco 60 × 50 cm, 1 m (topo a 40°)', w: 0.6, d: 0.5, h: 1.0, semProto353: true, build, depois() {} },
      baixo: { rotulo: 'Marco baixo 50 × 50 cm, 70 cm (topo a 30°)', w: 0.5, d: 0.5, h: 0.7, semProto353: true, build, depois() {} },
      alto: { rotulo: 'Marco alto 70 × 60 cm, 1,4 m (topo a 50°)', w: 0.7, d: 0.6, h: 1.4, semProto353: true, build, depois() {} },
    }, painelExtra: painelHtml, wireExtra: (panel, o, ctx, salvar) => wire(panel, o, salvar) });
    const I = window.Interacao; if (I && I.registrar && !I._m364h) { I._m364h = true; I.registrar({ id: 'marco364-ler', prioridade: 22, alvo(m) { if (!m || !m.obj || m.obj.tipo !== TIPO || m.dist > 4) return null; return { rotulo: 'ler a placa (aproximar)', executar: () => focar(m.obj) }; } }); }
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'urbano'); } catch (e) { /* ignora */ }
    return true;
  }
  const passos = [registrar, instalarBiblioteca, instalar2D], feitos = passos.map(() => false);
  let n = 0; const tm = setInterval(() => { passos.forEach((f, i) => { if (!feitos[i]) try { feitos[i] = !!f(); } catch (e) { console.warn('[364H] marco', e); feitos[i] = true; } }); if (feitos.every(Boolean) || ++n > 120) clearInterval(tm); }, 250);
  window.Marco364 = { TIPO, METAIS, PEDRAS, cfg, pbr, focar, placaCanvas };
})();
