/* =====================================================================================================================
 * js/editor-texturas.js — [286ª rodada, 24/10/2026] EDITOR DE TEXTURAS PROCEDURAIS (window.EditorTexturas286).
 *
 * Pedido: "Deve ser possível editar e criar padrões de texturas em um editor. Efeitos de ruído, Perlin Noise, padrões, cores e efeitos de
 * vidro, sombras. Pesquise sobre em sites especializados, busque por ensinamentos, conceitos e documentos que falem sobre isto. Depois,
 * implemente no nosso projeto." (pesquisa: assets/pesquisas/pesquisa-286-*.md)
 *
 * O QUE É UMA TEXTURA DO EDITOR (definição JSON, guardada no aparelho e copiada para o mapa quando usada num objeto — vai junto na exportação):
 *   { id, nome, v (versão), tam (m por ladrilho), res (px), base (cor), camadas: [...], relevo: { on, forca, angulo }, vidro: { opacidade,
 *     rugosidade, metalico, transmissao } }
 *   Camadas (de baixo para cima, cada uma com opacidade e modo de mistura normal/multiplicar/clarear/sobrepor):
 *     • ruido    — grão (valor aleatório por pixel)                    • perlin  — ruído de gradiente de Perlin (1 oitava)
 *     • fbm      — "nuvem": soma de oitavas de Perlin (fBm: oitavas, persistência/ganho; lacunaridade 2) + distorção de domínio (warp)
 *     • marmore  — veios: seno deslocado por fBm (turbulência)        • madeira — anéis: fração da distância + fBm
 *     • celulas  — ruído celular de Worley (F1 ou bordas F2 − F1): pedras, escamas, rachaduras
 *     • manchas  — sujeira/limo: fBm com limiar e borda suave           • padrao  — tijolos, ladrilhos, xadrez, listras, pontos, hexágonos
 *                  (peças com cor 1/cor 2, junta com cor e largura, SOMBRA da junta — oclusão de ambiente nas bordas das peças)
 *     • gradiente — de cima para baixo (não repete sem emenda: para peças inteiras)
 *   SEM EMENDA: todo ruído é PERIÓDICO (a grade de gradientes/células "dá a volta" no período), então o ladrilho repete sem costura; os
 *   padrões usam quantidades inteiras de peças por ladrilho.
 *   SOMBRAS: sombra das juntas (padrões) + "relevo" (a imagem vira um mapa de altura e é iluminada por uma luz rasante no ângulo escolhido —
 *   o "emboss": os vales escurecem e as bordas viradas para a luz clareiam).
 *   VIDRO: opacidade (transparência), rugosidade (fosco × polido), metálico e, opcional, refração real (MeshPhysicalMaterial.transmission —
 *   custa um passe extra; desligado = transparência por opacidade, barata).
 * NO 3D: qualquer objeto escolhe a textura no campo "Material" (seção 🧪 Material 3D) — aplicada por PROJEÇÃO TRIPLANAR em metros (como o
 * concreto da 284ª): cobre todas as faces sem depender das UVs, no tamanho real do ladrilho.
 * Onde abrir: Configurações 3D › 🎨 Texturas (editor) · janela do objeto (botão ✏️ ao lado do Material).
 * [287ª] • só a coluna de propriedades (direita) rola; em telas menores as colunas encolhem e, no celular, empilham.
 *        • "Começar de um modelo" mantém o modelo escolhido marcado; os modelos são RECEITAS de camadas procedurais (editáveis), não imagens.
 *        • semente em todas as camadas de ruído + 🎲 (uma camada) e "🎲 Outra variação" (todas).
 *        • SISTEMA DE PLACAS (def.sistema, tipo granilite): sequência "125C 125C 250E 250E" (letra = peça, número = comprimento em cm,
 *          opcional), peças com cor e comprimento, largura das colunas, junta (mm e cor), meia junta nas pontas, adaptar ou recortar, bordas por
 *          lado (alinhadas com as placas), contar da borda ou da beirada; as camadas procedurais viram o acabamento (grão) por cima.
 *          Aplicação (def.aplicacao): 'repetir' (ladrilho triplanar) ou 'objeto' (o sistema é montado na medida de cada objeto, visto de
 *          cima, com as bordas nas beiradas — como o piso Granilite). Aparece no campo Material da janela do objeto, como as outras.
 *        • exportar/importar ARQUIVO .json (funciona em file:///); servido por http(s), "📁 Pasta do servidor" lê assets/texturas/indice.json.
 *        • onde fica salvo: IndexedDB deste navegador neste aparelho (configuração 'texturas286'); cópia no mapa de quem usa a textura.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CHAVE = 'texturas286';
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => 'tx_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hexRgb = (h) => { const s = String(h || '#808080').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

  /* ═════════════════════ RUÍDO PERIÓDICO (sem emenda) ═════════════════════ */
  function hash(i, j, s) { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);   /* curva de Perlin 2002: 6t⁵ − 15t⁴ + 10t³ */
  const wrap = (a, P) => ((a % P) + P) % P;
  function gradDot(i, j, P, s, x, y, Q) { const a = hash(wrap(i, P), wrap(j, Q || P), s) * Math.PI * 2; return Math.cos(a) * x + Math.sin(a) * y; }
  /** Perlin 2D periódico (período P inteiro, em células) → ~[-1, 1] */
  function perlin(x, y, P, s, Q) {   /* Q = período em y (padrão = P) */
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = fade(xf), v = fade(yf);
    const n00 = gradDot(xi, yi, P, s, xf, yf, Q), n10 = gradDot(xi + 1, yi, P, s, xf - 1, yf, Q), n01 = gradDot(xi, yi + 1, P, s, xf, yf - 1, Q), n11 = gradDot(xi + 1, yi + 1, P, s, xf - 1, yf - 1, Q);
    const a = n00 + (n10 - n00) * u, b = n01 + (n11 - n01) * u; return (a + (b - a) * v) * 1.414;
  }
  /** fBm: soma de oitavas (frequência ×2 = lacunaridade 2; amplitude × persistência) → ~[-1, 1] */
  function fbm(x, y, P, s, oct, pers, Q) { let soma = 0, amp = 1, norm = 0, f = 1; for (let o = 0; o < oct; o++) { soma += amp * perlin(x * f, y * f, P * f, s + o * 17, (Q || P) * f); norm += amp; amp *= pers; f *= 2; } return soma / norm; }
  /** Worley periódico: distâncias aos dois pontos de característica mais próximos (F1, F2), em unidades de célula */
  function worley(x, y, P, s) {
    const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ci = xi + di, cj = yi + dj, wi = wrap(ci, P), wj = wrap(cj, P), px = ci + hash(wi, wj, s), py = cj + hash(wi, wj, s + 99), d = Math.hypot(px - x, py - y);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return [f1, f2];
  }

  /* ═════════════════════ CAMADAS ═════════════════════ */
  const TIPOS = {
    ruido: 'Ruído (grão)', perlin: 'Perlin noise', fbm: 'Nuvem (fBm — oitavas de Perlin)', marmore: 'Mármore (veios)', madeira: 'Madeira (anéis)',
    celulas: 'Células (Worley — pedras, escamas)', manchas: 'Manchas (sujeira, limo)', padrao: 'Padrão (tijolos, ladrilhos, xadrez…)', gradiente: 'Gradiente (de cima para baixo)',
  };
  const PADROES = { tijolos: 'Tijolos (amarração)', ladrilhos: 'Ladrilhos (grade)', xadrez: 'Xadrez', listras: 'Listras', pontos: 'Pontos', hexagonos: 'Hexágonos' };
  const MODOS = { normal: 'Normal', multiplicar: 'Multiplicar (escurece)', clarear: 'Clarear (tela)', sobrepor: 'Sobrepor (contraste)' };
  const CAMADA0 = { tipo: 'fbm', on: true, opac: 1, modo: 'normal', cor1: '#6b6b6b', cor2: '#c9c9c9', escala: 4, oitavas: 4, pers: 0.5, contraste: 1, warp: 0, semente: 1, limiar: 0.55, f2: false,
    padrao: 'tijolos', repX: 4, repY: 8, junta: 0.06, corJunta: '#3a3632', sombra: 0.5 };
  /** valor da camada no pixel (u, v ∈ [0,1)) → [r, g, b, a] (0..255, a 0..1) */
  function amostra(c, u, v, cc) {
    const P = Math.max(1, Math.round(+c.escala || 4)), s = (+c.semente || 1) * 7919, x = u * P, y = v * P;
    let t = 0, a = 1;
    let wx = x, wy = y;
    if (+c.warp > 0 && c.tipo !== 'padrao' && c.tipo !== 'ruido') { const w = +c.warp; wx = x + w * fbm(x + 5.2, y + 1.3, P, s + 3, 3, 0.5); wy = y + w * fbm(x + 1.7, y + 9.2, P, s + 5, 3, 0.5); }   /* distorção de domínio (Quilez) — o deslocamento é periódico, então continua sem emenda */
    switch (c.tipo) {
      case 'ruido': t = hash(Math.floor(u * 4096), Math.floor(v * 4096), s); break;
      case 'perlin': t = perlin(wx, wy, P, s) * 0.5 + 0.5; break;
      case 'fbm': t = fbm(wx, wy, P, s, clamp(Math.round(+c.oitavas || 4), 1, 8), clamp(+c.pers || 0.5, 0.1, 0.95)) * 0.5 + 0.5; break;
      case 'marmore': { const n = fbm(wx, wy, P, s, 5, 0.55); t = Math.abs(Math.sin((u + n * 0.35 * (1 + (+c.warp || 0))) * Math.PI * 2 * Math.max(1, Math.round(+c.repX || 3)))); t = Math.pow(t, 0.35); break; }
      case 'madeira': { const Q = Math.max(1, Math.round(P / 4)), n = fbm(wx, v * Q, P, s, 3, 0.5, Q), n2 = fbm(u * P * 3, v * Q * 2, P * 3, s + 11, 2, 0.5, Q * 2); const r = u * Math.max(1, Math.round(+c.repX || 8)) + n * 0.9 + n2 * 0.15; t = r - Math.floor(r); t = Math.pow(t, 2.2); break; }   /* veios ao longo de v, periódicos (quantidade inteira de anéis por ladrilho) */
      case 'celulas': { const [f1, f2] = worley(wx, wy, P, s); t = c.f2 ? clamp((f2 - f1) * 2.2, 0, 1) : clamp(f1, 0, 1); break; }
      case 'manchas': { const n = fbm(wx, wy, P, s, clamp(Math.round(+c.oitavas || 4), 1, 8), 0.55) * 0.5 + 0.5, L = clamp(+c.limiar || 0.55, 0, 1); a = clamp((n - L) / 0.08, 0, 1); t = n; break; }
      case 'gradiente': t = v; break;
      case 'padrao': return padrao(c, u, v);
    }
    t = clamp((t - 0.5) * (+c.contraste || 1) + 0.5, 0, 1);
    const k1 = cc.k1, k2 = cc.k2;
    return [k1[0] + (k2[0] - k1[0]) * t, k1[1] + (k2[1] - k1[1]) * t, k1[2] + (k2[2] - k1[2]) * t, a];
  }
  /** padrões geométricos: peças (cor 1 / cor 2), junta e a sombra da junta (oclusão nas bordas das peças) */
  function padrao(c, u, v) {
    const nx = Math.max(1, Math.round(+c.repX || 4)), ny = Math.max(1, Math.round(+c.repY || 4)), J = clamp(+c.junta || 0, 0, 0.45), sh = clamp(+c.sombra || 0, 0, 1);
    const k1 = hexRgb(c.cor1), k2 = hexRgb(c.cor2), kj = hexRgb(c.corJunta);
    let px = u * nx, py = v * ny, alt = 0, d = 1;   /* d = distância à borda da peça (fração da peça, 0 na borda) */
    const tp = c.padrao || 'tijolos';
    if (tp === 'tijolos') { const lin = Math.floor(py); if (lin % 2) px += 0.5; const fx = px - Math.floor(px), fy = py - lin; d = Math.min(fx, 1 - fx, (fy) * nx / ny * 1, (1 - fy) * nx / ny); alt = (Math.floor(px) + lin) % 3 === 0 ? 1 : 0; }
    else if (tp === 'ladrilhos' || tp === 'xadrez') { const fx = px - Math.floor(px), fy = py - Math.floor(py); d = Math.min(fx, 1 - fx, fy, 1 - fy); alt = tp === 'xadrez' ? (Math.floor(px) + Math.floor(py)) % 2 : 0; }
    else if (tp === 'listras') { const fx = px - Math.floor(px); d = Math.min(fx, 1 - fx); alt = Math.floor(px) % 2; }
    else if (tp === 'pontos') { const fx = px - Math.floor(px) - 0.5, fy = py - Math.floor(py) - 0.5, r = Math.hypot(fx, fy); const R = 0.5 - J; if (r > R) return [k2[0], k2[1], k2[2], 1]; d = (R - r); alt = 0; const sb = 1 - sh * clamp(1 - d / 0.12, 0, 1) * 0.6; return [k1[0] * sb, k1[1] * sb, k1[2] * sb, 1]; }
    else if (tp === 'hexagonos') {
      /* colmeia: centros em linhas deslocadas meia peça (Voronoi da grade deslocada = hexágonos); nº de linhas par para repetir sem emenda */
      const nyp = ny % 2 ? ny + 1 : ny; py = v * nyp; let d1 = 9, d2 = 9, best = null;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const jj = Math.floor(py) + dj, ii = Math.floor(px - (jj % 2 ? 0.5 : 0)) + di, cx = ii + 0.5 + (jj % 2 ? 0.5 : 0), cy = jj + 0.5, dd = Math.hypot(px - cx, (py - cy) * 1.15); if (dd < d1) { d2 = d1; d1 = dd; best = [ii, jj]; } else if (dd < d2) d2 = dd; }
      d = (d2 - d1) / 2; alt = best ? (((best[0] + best[1] * 2) % 3) + 3) % 3 === 0 ? 1 : 0 : 0;
    }
    if (d < J / 2) return [kj[0], kj[1], kj[2], 1];
    const k = alt ? k2 : k1, sb = 1 - sh * clamp(1 - (d - J / 2) / 0.1, 0, 1) * 0.55;   /* sombra junto da junta */
    return [k[0] * sb, k[1] * sb, k[2] * sb, 1];
  }
  function misturar(dst, src, a, modo) {
    for (let i = 0; i < 3; i++) {
      const d = dst[i] / 255, s = src[i] / 255; let r;
      if (modo === 'multiplicar') r = d * s; else if (modo === 'clarear') r = 1 - (1 - d) * (1 - s); else if (modo === 'sobrepor') r = d < 0.5 ? 2 * d * s : 1 - 2 * (1 - d) * (1 - s); else r = s;
      dst[i] = (d + (r - d) * a) * 255;
    }
  }

  /* ═════════════════════ GERAÇÃO ═════════════════════ */
  const _cacheCv = new Map();
  /** canvas do ladrilho (res × res) */
  function gerar(def, res) {
    res = clamp(Math.round(res || +def.res || 256), 32, 1024);
    const ch = def.id + ':' + (def.v || 0) + ':' + res; if (_cacheCv.has(ch)) return _cacheCv.get(ch);
    const cv = document.createElement('canvas'); cv.width = cv.height = res; const g = cv.getContext('2d'), img = g.createImageData(res, res), D = img.data;
    const base = hexRgb(def.base || '#9a9a9a'), cams = (def.camadas || []).filter((c) => c && c.on !== false).map((c) => Object.assign({}, CAMADA0, c)), ccs = cams.map((c) => ({ k1: hexRgb(c.cor1), k2: hexRgb(c.cor2) }));
    const alt = new Float32Array(res * res), px = [0, 0, 0];
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const u = (i + 0.5) / res, v = (j + 0.5) / res; px[0] = base[0]; px[1] = base[1]; px[2] = base[2];
      for (let k = 0; k < cams.length; k++) { const c = cams[k], s = amostra(c, u, v, ccs[k]); misturar(px, s, clamp(+c.opac, 0, 1) * s[3], c.modo); }
      const o = (j * res + i) * 4; D[o] = px[0]; D[o + 1] = px[1]; D[o + 2] = px[2]; D[o + 3] = 255; alt[j * res + i] = (px[0] * 0.299 + px[1] * 0.587 + px[2] * 0.114) / 255;
    }
    /* relevo: a imagem vira um mapa de altura iluminado por uma luz rasante (vizinhos com volta — sem emenda) */
    const R = def.relevo || {};
    if (R.on && +R.forca > 0) {
      const ang = (+R.angulo || 135) * Math.PI / 180, lx = Math.cos(ang), ly = Math.sin(ang), F = +R.forca * 6;
      for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
        const h = (a, b) => alt[((b + res) % res) * res + ((a + res) % res)], dx = h(i + 1, j) - h(i - 1, j), dy = h(i, j + 1) - h(i, j - 1);
        const luz = clamp(1 - (dx * lx + dy * ly) * F, 0.35, 1.65), o = (j * res + i) * 4; D[o] = clamp(D[o] * luz, 0, 255); D[o + 1] = clamp(D[o + 1] * luz, 0, 255); D[o + 2] = clamp(D[o + 2] * luz, 0, 255);
      }
    }
    g.putImageData(img, 0, 0);
    if (_cacheCv.size > 40) _cacheCv.clear();
    _cacheCv.set(ch, cv); return cv;
  }

  /* ═════════════════════ [287ª] SISTEMA DE PLACAS (tipo granilite) ═════════════════════
     Pedido: "Deve ser possível construir sistemáticas como a do Granilite: padrão de sequência '125C 125C 250E 250E', bordas, juntas e
     configurações de aplicação, salvando como uma opção de textura que aparece na janela de propriedades do objeto." */
  function sistemaPadrao() {
    return { on: false, seq: '125C 125C 250E 250E', pecas: [{ l: 'C', cor: '#d6d0c3', comp: 125 }, { l: 'E', cor: '#8f8a82', comp: 250 }], larg: 203, colunas: 0, dir: 'longo', adaptar: false,
      contarDaBorda: true, meiaJunta: false, junta: 4, corJunta: '#2f2d2a', borda: { cima: 16.5, baixo: 16.5, esq: 16.5, dir: 16.5, cor: '' }, bordaAlinhada: true, acabamento: 0.6, amostra: { w: 4, d: 8.5 } };
  }
  /** sequência → [[comprimento m, letra, cor], …]; o número (cm) é opcional — sem ele vale o comprimento da peça */
  function seqSistema(S) {
    const pc = {}; (S.pecas || []).forEach((q) => { if (q && q.l) pc[String(q.l).toUpperCase()] = q; });
    const out = []; String(S.seq || '').replace(/(\d+(?:[.,]\d+)?)?\s*([A-Za-z])/g, (_, n, l) => { const L = l.toUpperCase(), q = pc[L]; const comp = n ? parseFloat(n.replace(',', '.')) / 100 : (q ? (+q.comp || 100) / 100 : 1); out.push([clamp(comp, 0.02, 50), L, q ? q.cor : '#' + Math.floor(hash(L.charCodeAt(0), 3, 7) * 0xffffff).toString(16).padStart(6, '0')]); });
    return out.length ? out : [[1.25, 'C', '#d6d0c3'], [1.25, 'C', '#d6d0c3'], [2.5, 'E', '#8f8a82'], [2.5, 'E', '#8f8a82']];
  }
  /** desenha o sistema numa área W × D (m), vista de cima: x → largura (W), y do canvas → profundidade (D; 0 = lado de cima no 2D) */
  function desenharSistema(def, W, D, kPx, semBorda) {
    const S = Object.assign(sistemaPadrao(), def.sistema || {}), B = Object.assign({}, sistemaPadrao().borda, S.borda || {});
    const k = clamp(kPx || 2048 / Math.max(W, D), 20, 260), cw = clamp(Math.round(W * k), 8, 2400), ch = clamp(Math.round(D * k), 8, 2400), kx = cw / W, ky = ch / D;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    const seq = seqSistema(S), corB = B.cor || (seq[0] && seq[0][2]) || '#d6d0c3', corJ = S.corJunta || '#2f2d2a', jm = Math.max(0.0005, (+S.junta || 4) / 1000), jp = Math.max(1, jm * Math.max(kx, ky));
    const bl = (v) => semBorda ? 0 : clamp((+v || 0) / 100, 0, Math.min(W, D) / 2.2);
    const bC = bl(B.cima), bB = bl(B.baixo), bE = bl(B.esq), bD = bl(B.dir);
    g.fillStyle = corB; g.fillRect(0, 0, cw, ch);
    const longoX = S.dir === 'x' ? true : S.dir === 'y' ? false : S.dir === 'curto' ? W < D : W >= D;
    const x0 = bE, x1 = W - bD, y0 = bC, y1 = D - bB, ini = longoX ? x0 : y0, fim = longoX ? x1 : y1, c0 = longoX ? y0 : x0, c1 = longoX ? y1 : x1, larg = c1 - c0;
    const R = (a0, a1, b0, b1, cor) => { g.fillStyle = cor; if (longoX) g.fillRect(a0 * kx, b0 * ky, (a1 - a0) * kx, (b1 - b0) * ky); else g.fillRect(b0 * kx, a0 * ky, (b1 - b0) * kx, (a1 - a0) * ky); };
    const JA = (a, b0, b1) => R(a - jp / 2 / (longoX ? kx : ky), a + jp / 2 / (longoX ? kx : ky), b0, b1, corJ);   /* junta transversal (posição a ao longo) */
    const JC = (b, a0, a1) => R(a0, a1, b - jp / 2 / (longoX ? ky : kx), b + jp / 2 / (longoX ? ky : kx), corJ);   /* junta longitudinal */
    const cortesA = [], cortesC = [];
    if (fim > ini && larg > 0) {
      const mj = S.meiaJunta ? jm / 2 : 0, origem = S.contarDaBorda === false ? mj : ini + (S.contarDaBorda === false ? 0 : 0);
      const pl = []; let tot = 0, i = 0; while (tot < (fim - origem) - 1e-4 && i < 4000) { const q = seq[i % seq.length]; pl.push([q[0], q[2]]); tot += q[0]; i++; }
      if (S.adaptar && pl.length) { const ult = pl[pl.length - 1][0]; if (tot - (fim - origem) > ult / 2 && pl.length > 1) { pl.pop(); tot -= ult; } const e = (fim - origem) / tot; pl.forEach((q) => { q[0] *= e; }); }
      const w = Math.max(0.05, (+S.larg || 203) / 100), nCol = +S.colunas > 0 ? Math.round(+S.colunas) : S.adaptar ? Math.max(1, Math.round(larg / w)) : Math.max(1, Math.ceil(larg / w - 0.02)), passo = (+S.colunas > 0 || S.adaptar) ? larg / nCol : Math.min(w, larg);
      let pos = origem;
      pl.forEach(([comp, cor]) => { const f = Math.min(fim, pos + comp); if (f <= pos + 1e-6) return; if (f <= ini + 1e-6) { pos = f; return; } const p0 = Math.max(pos, ini); R(p0, f, c0, c1, cor); if (f < fim - 1e-4) cortesA.push(f); pos = f; });
      for (let c = 1; c < nCol; c++) { const v = c0 + c * passo; if (v < c1 - 1e-4) cortesC.push(v); }
      /* acabamento: as camadas procedurais da textura por cima das placas (grão, manchas…) */
      const ac = clamp(+S.acabamento || 0, 0, 1);
      if (ac > 0 && (def.camadas || []).some((q) => q && q.on !== false)) {
        try { const tl = gerar(Object.assign({}, def, { sistema: null, id: (def.id || 'x') + ':ac', relevo: def.relevo }), 256), pat = g.createPattern(tl, 'repeat'), tam = Math.max(0.05, +def.tam || 1);
          if (pat && pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(tam * kx / 256, tam * ky / 256));
          g.save(); g.globalAlpha = ac; g.globalCompositeOperation = 'overlay'; g.fillStyle = pat; g.fillRect(0, 0, cw, ch); g.restore(); } catch (e) { /* ignora */ }
      }
      cortesA.forEach((a) => JA(a, c0, c1)); cortesC.forEach((b) => JC(b, ini, fim));
      if (S.meiaJunta) { const m = Math.max(0.7, jp / 2); g.fillStyle = corJ; if (longoX) { g.fillRect(0, 0, m, ch); g.fillRect(cw - m, 0, m, ch); } else { g.fillRect(0, 0, cw, m); g.fillRect(0, ch - m, cw, m); } }
      /* junta em volta do miolo nos lados com borda + juntas das peças da borda alinhadas com as placas */
      if (bC > 0) R2(x0, x1, y0); if (bB > 0) R2(x0, x1, y1); if (bE > 0) R3(x0, y0, y1); if (bD > 0) R3(x1, y0, y1);
      const segB = Math.max(0.1, (+S.larg || 203) / 100), alA = S.bordaAlinhada !== false ? cortesA.concat([ini, fim]) : [], alC = S.bordaAlinhada !== false ? cortesC.concat([c0, c1]) : [];
      const xs = S.bordaAlinhada !== false ? (longoX ? alA : alC) : faixa(W, segB), ys = S.bordaAlinhada !== false ? (longoX ? alC : alA) : faixa(D, segB);
      g.fillStyle = corJ;
      xs.forEach((x) => { if (x <= 1e-3 || x >= W - 1e-3) return; if (bC > 0) g.fillRect(x * kx - jp / 2, 0, jp, bC * ky); if (bB > 0) g.fillRect(x * kx - jp / 2, ch - bB * ky, jp, bB * ky); });
      ys.forEach((y) => { if (y <= 1e-3 || y >= D - 1e-3) return; if (bE > 0) g.fillRect(0, y * ky - jp / 2, bE * kx, jp); if (bD > 0) g.fillRect(cw - bD * kx, y * ky - jp / 2, bD * kx, jp); });
    }
    function R2(a, b, y) { g.fillStyle = corJ; g.fillRect(a * kx, y * ky - jp / 2, (b - a) * kx, jp); }
    function R3(x, a, b) { g.fillStyle = corJ; g.fillRect(x * kx - jp / 2, a * ky, jp, (b - a) * ky); }
    function faixa(L, sg) { const o = []; for (let v = sg; v < L - 1e-3; v += sg) o.push(v); return o; }
    return cv;
  }
  function infoSistema(def, W, D) {
    const S = Object.assign(sistemaPadrao(), def.sistema || {}), seq = seqSistema(S), L = seq.reduce((t, q) => t + q[0], 0);
    return 'Sequência: ' + seq.map((q) => Math.round(q[0] * 100) + q[1]).join(' ') + ' (' + L.toLocaleString('pt-BR') + ' m por volta) · colunas de ' + (+S.larg || 203) + ' cm · junta ' + (+S.junta || 4) + ' mm · ' + (S.adaptar ? 'placas adaptadas à área' : 'placas com medida fixa (a última é recortada)')
      + ' · aplicação: ' + (def.aplicacao === 'objeto' ? 'na medida de cada objeto (com bordas)' : 'ladrilho repetido de ' + (+def.tam || 1).toLocaleString('pt-BR') + ' m (sem bordas)') + '.';
  }
  function htmlSistema(d) {
    const S = Object.assign(sistemaPadrao(), d.sistema || {}), B = Object.assign({}, sistemaPadrao().borda, S.borda || {}), on = !!S.on;
    const ap = '<label class="map-panel-field" title="Como a textura entra no objeto"><span>Aplicação</span><select data-k="aplicacao"><option value="repetir"' + (d.aplicacao !== 'objeto' ? ' selected' : '') + '>Repetir (ladrilho triplanar, em metros)</option><option value="objeto"' + (d.aplicacao === 'objeto' ? ' selected' : '') + '>Na medida do objeto (vista de cima, com bordas)</option></select></label>';
    let h = '<div style="font-weight:600;margin:10px 0 2px">🧱 Sistema de placas (tipo Granilite)</div>' + campoB('Usar sistema de placas', 'sistema.on', on, 'Placas em sequência (letra = peça; número em cm opcional), colunas, juntas e bordas — as camadas abaixo viram o acabamento por cima') + ap;
    if (!on) return h + '<div class="et287-nota">Ligue para montar sequências como "125C 125C 250E 250E" com bordas e juntas. "Na medida do objeto" serve também para as camadas comuns: a textura cobre o objeto inteiro, de cima.</div>';
    h += '<label class="map-panel-field" title="Ordem das peças: letra de cada peça, com o comprimento em cm antes (opcional). Ex.: 125C 125C 250E 250E"><span>Sequência</span><input type="text" data-k="sistema.seq" value="' + esc(S.seq) + '"></label>'
      + S.pecas.map((q, i) => '<div style="display:flex;gap:4px;align-items:center;margin:2px 0"><span style="width:56px;font-size:12px">Peça</span><input type="text" maxlength="1" data-k="sistema.pecas.' + i + '.l" value="' + esc(q.l) + '" style="width:34px;text-align:center;text-transform:uppercase"><input type="color" data-k="sistema.pecas.' + i + '.cor" value="' + esc(q.cor) + '"><input type="number" data-k="sistema.pecas.' + i + '.comp" value="' + (+q.comp || 100) + '" min="2" max="5000" step="0.5" style="width:74px" title="Comprimento (cm) quando a sequência não traz o número"><span style="font-size:11px;opacity:.7">cm</span><button type="button" class="btn sm danger" data-sis="rmpeca' + i + '" title="Remover a peça">✕</button></div>').join('')
      + '<button type="button" class="btn sm secondary" data-sis="addpeca" style="margin:2px 0 4px">＋ Peça</button>'
      + campoN('Largura das colunas (cm)', 'sistema.larg', S.larg, 5, 2000, 0.5, 'Largura das placas na direção transversal (203 cm no granilite)') + campoN('Colunas (0 = pela largura)', 'sistema.colunas', S.colunas, 0, 200, 1)
      + campoS('Direção da sequência', 'sistema.dir', { longo: 'Ao longo do lado maior', curto: 'Ao longo do lado menor', x: 'Na largura (X)', y: 'Na profundidade (Z)' }, S.dir)
      + campoB('Adaptar as placas à área', 'sistema.adaptar', S.adaptar, 'Ligado: as placas esticam/encolhem para fechar inteiras. Desligado: medida fixa e a última placa é recortada')
      + campoB('Contar a partir da borda', 'sistema.contarDaBorda', S.contarDaBorda !== false, 'Ligado: a 1ª placa começa depois da borda. Desligado: a contagem começa na beirada (a borda cobre o começo da 1ª placa; juntas nas mesmas posições com ou sem borda)')
      + campoN('Junta (mm)', 'sistema.junta', S.junta, 0.5, 50, 0.5) + campoC('Cor da junta', 'sistema.corJunta', S.corJunta) + campoB('Meia junta nas pontas', 'sistema.meiaJunta', S.meiaJunta, 'Metade da junta nas duas pontas da sequência: pisos encostados somam uma junta inteira')
      + '<div style="font-weight:600;font-size:12px;margin:6px 0 2px">Bordas (cm) — só na aplicação "na medida do objeto"</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px">' + campoN('Cima', 'sistema.borda.cima', B.cima, 0, 500, 0.5) + campoN('Baixo', 'sistema.borda.baixo', B.baixo, 0, 500, 0.5) + campoN('Esquerda', 'sistema.borda.esq', B.esq, 0, 500, 0.5) + campoN('Direita', 'sistema.borda.dir', B.dir, 0, 500, 0.5) + '</div>'
      + campoC('Cor da borda (vazio = 1ª peça)', 'sistema.borda.cor', B.cor || (seqSistema(S)[0] || [0, 0, '#d6d0c3'])[2]) + campoB('Juntas da borda alinhadas com as placas', 'sistema.bordaAlinhada', S.bordaAlinhada !== false)
      + campoN('Acabamento das camadas (0–1)', 'sistema.acabamento', S.acabamento, 0, 1, 0.05, 'Quanto as camadas procedurais (grão, manchas…) aparecem por cima das placas')
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px">' + campoN('Prévia: largura (m)', 'sistema.amostra.w', (S.amostra || {}).w || 4, 0.3, 60, 0.1) + campoN('Prévia: profund. (m)', 'sistema.amostra.d', (S.amostra || {}).d || 8.5, 0.3, 60, 0.1) + '</div>'
      + (d.aplicacao !== 'objeto' ? '<button type="button" class="btn sm secondary" data-sis="ajtam" title="Faz o ladrilho ter exatamente o comprimento de uma volta da sequência (repete sem emenda)">📏 Ladrilho = 1 sequência</button>' : '');
    return h;
  }
  const _cacheObj = new Map();
  /** material "na medida do objeto": o sistema/textura desenhado na pegada W × D do objeto e projetado de cima (coordenadas do objeto) */
  function materialObjeto(T, id, obj, mapa) {
    const def = defDe(id, mapa); if (!def || !T || !obj) return null;
    const W = Math.max(0.05, +obj.largura || 1), D = Math.max(0.05, +obj.profundidade || 1), a = +obj.angulo || 0;
    const ch = id + ':' + (def.v || 0) + ':' + W.toFixed(3) + 'x' + D.toFixed(3) + '@' + (+obj.x).toFixed(3) + ',' + (+obj.y).toFixed(3) + ',' + a.toFixed(4); if (_cacheObj.has(ch)) return _cacheObj.get(ch);
    let cv; if (def.sistema && def.sistema.on) cv = desenharSistema(def, W, D);
    else { const tl = gerar(def, 256), k = clamp(1024 / Math.max(W, D), 20, 220); cv = document.createElement('canvas'); cv.width = Math.max(8, Math.round(W * k)); cv.height = Math.max(8, Math.round(D * k)); const g = cv.getContext('2d'), pat = g.createPattern(tl, 'repeat'), tam = Math.max(0.05, +def.tam || 1); if (pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(tam * k / 256, tam * k / 256)); g.fillStyle = pat; g.fillRect(0, 0, cv.width, cv.height); }
    const tex = new T.CanvasTexture(cv); tex.flipY = false; if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const vd = def.vidro || {}, op = clamp(vd.opacidade != null ? +vd.opacidade : 1, 0.05, 1);
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: clamp(vd.rugosidade != null ? +vd.rugosidade : 0.8, 0, 1), metalness: clamp(+vd.metalico || 0, 0, 1), transparent: op < 0.999, opacity: op, depthWrite: op >= 0.5 });
    m.side = T.DoubleSide; const U = { tObj287: { value: tex }, uO287: { value: new T.Vector2(+obj.x || 0, +obj.y || 0) }, uA287: { value: new T.Vector2(Math.cos(a), Math.sin(a)) }, uS287: { value: new T.Vector2(W, D) } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vPo287;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPo287 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D tObj287; uniform vec2 uO287; uniform vec2 uA287; uniform vec2 uS287; varying vec3 vPo287;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'
        + '  { vec2 d = vPo287.xz - uO287; vec2 l = vec2(d.x * uA287.x + d.y * uA287.y, -d.x * uA287.y + d.y * uA287.x);\n'
        + '    vec2 uv = clamp(l / uS287 + 0.5, 0.0, 1.0); diffuseColor.rgb *= texture2D(tObj287, uv).rgb; }');
    };
    m.customProgramCacheKey = () => 'obj287'; m.userData.mat284 = 'tex:' + id; m.userData.tex286 = id;
    if (_cacheObj.size > 80) _cacheObj.delete(_cacheObj.keys().next().value);
    _cacheObj.set(ch, m); return m;
  }

  /* ═════════════════════ BIBLIOTECA ═════════════════════ */
  let LIB = [];
  const PRESETS = [
    { nome: 'Concreto aparente', tam: 1, base: '#a9aaa6', camadas: [{ tipo: 'fbm', escala: 4, oitavas: 5, cor1: '#8e8f8b', cor2: '#c2c3bf', opac: 0.9 }, { tipo: 'ruido', cor1: '#6d6e6a', cor2: '#d2d3cf', opac: 0.25 }, { tipo: 'celulas', escala: 16, cor1: '#5c5d59', cor2: '#a9aaa6', opac: 0.12, modo: 'multiplicar' }], relevo: { on: true, forca: 0.5, angulo: 135 } },
    { nome: 'Mármore branco', tam: 1.2, base: '#eceae6', camadas: [{ tipo: 'fbm', escala: 3, oitavas: 4, cor1: '#dcd9d3', cor2: '#f6f5f2', opac: 1 }, { tipo: 'marmore', escala: 3, repX: 2, warp: 1.2, cor1: '#7e7a74', cor2: '#eceae6', opac: 0.8, modo: 'multiplicar' }], vidro: { rugosidade: 0.15 } },
    { nome: 'Madeira', tam: 0.8, base: '#8a5a32', camadas: [{ tipo: 'madeira', escala: 4, repX: 14, cor1: '#5c3a1e', cor2: '#a8723f', opac: 1 }, { tipo: 'ruido', cor1: '#3d2814', cor2: '#c48a50', opac: 0.15 }], relevo: { on: true, forca: 0.3, angulo: 90 } },
    { nome: 'Tijolo à vista', tam: 0.96, base: '#9b4a2a', camadas: [{ tipo: 'padrao', padrao: 'tijolos', repX: 4, repY: 12, junta: 0.12, cor1: '#a5512e', cor2: '#8c3f22', corJunta: '#cfc6b6', sombra: 0.6 }, { tipo: 'fbm', escala: 8, cor1: '#6b2c15', cor2: '#d07a4a', opac: 0.3, modo: 'sobrepor' }], relevo: { on: true, forca: 0.6, angulo: 135 } },
    { nome: 'Ladrilho hidráulico', tam: 0.6, base: '#d8d2c4', camadas: [{ tipo: 'padrao', padrao: 'xadrez', repX: 3, repY: 3, junta: 0.03, cor1: '#2f5d62', cor2: '#e9e3d5', corJunta: '#9b968c', sombra: 0.4 }, { tipo: 'ruido', cor1: '#888', cor2: '#fff', opac: 0.08 }] },
    { nome: 'Pedras (Worley)', tam: 1.5, base: '#7d7a72', camadas: [{ tipo: 'celulas', escala: 6, f2: true, cor1: '#3f3c36', cor2: '#9e9a90', contraste: 1.6 }, { tipo: 'fbm', escala: 6, cor1: '#5f5b53', cor2: '#b5b0a5', opac: 0.45, modo: 'sobrepor' }], relevo: { on: true, forca: 0.8, angulo: 120 } },
    { nome: 'Vidro jateado', tam: 0.5, base: '#dfeef3', camadas: [{ tipo: 'ruido', cor1: '#c9dde4', cor2: '#ffffff', opac: 0.5 }], vidro: { opacidade: 0.45, rugosidade: 0.6 } },
    { nome: 'Ferrugem', tam: 0.8, base: '#8a4a22', camadas: [{ tipo: 'fbm', escala: 5, oitavas: 6, warp: 0.8, cor1: '#5a2a10', cor2: '#c46a32', opac: 1 }, { tipo: 'manchas', escala: 4, limiar: 0.58, cor1: '#3a1c0c', cor2: '#2a1408', opac: 0.6 }], vidro: { rugosidade: 0.85, metalico: 0.3 } },
  ];
  async function carregar() { try { const v = (window.DB && DB.getSetting) ? await DB.getSetting(CHAVE, null) : null; LIB = Array.isArray(v) ? v : []; } catch (e) { LIB = []; } return LIB; }
  async function gravar() { try { if (window.DB && DB.setSetting) await DB.setSetting(CHAVE, LIB); } catch (e) { toast('Não foi possível gravar as texturas.', 'danger'); } }
  const mapaAtual = () => { try { const V = window.View3D, M = window.MapView; return (V && V._container && V._map) || (M && M._map) || null; } catch (e) { return null; } };
  /** definição pelo id: a do mapa (vai junto na exportação) e, se não houver, a da biblioteca do aparelho */
  function defDe(id, mapa) { const m = mapa || mapaAtual(); const dm = m && m.texturas286 && m.texturas286[id]; const dl = LIB.find((d) => d.id === id); if (dm && dl) return (dl.v || 0) >= (dm.v || 0) ? dl : dm; return dm || dl || null; }
  function lista(mapa) { const m = mapa || mapaAtual(), out = LIB.slice(); if (m && m.texturas286) Object.values(m.texturas286).forEach((d) => { if (d && !out.some((x) => x.id === d.id)) out.push(d); }); return out; }
  /** copia a definição para o mapa (exportar o mapa leva a textura junto) */
  function copiarParaMapa(id, mapa) { const m = mapa || mapaAtual(), d = defDe(id, m); if (!m || !d) return; m.texturas286 = m.texturas286 || {}; m.texturas286[id] = JSON.parse(JSON.stringify(d)); }

  /* ═════════════════════ MATERIAL (3D, triplanar) ═════════════════════ */
  const _cacheMat = new Map();
  function material(T, id, mapa, obj) {
    const def = defDe(id, mapa); if (!def || !T) return null;
    if (def.aplicacao === 'objeto' && obj) { const mo = materialObjeto(T, id, obj, mapa); if (mo) return mo; }   /* [287ª] na medida do objeto */
    const ch = id + ':' + (def.v || 0); if (_cacheMat.has(ch)) return _cacheMat.get(ch);
    /* [287ª] sistema de placas repetido: o ladrilho (tam × tam) recebe as placas sem bordas, com colunas inteiras */
    const cvT = def.sistema && def.sistema.on ? (() => { const tam = Math.max(0.05, +def.tam || 1), dd = JSON.parse(JSON.stringify(def)); dd.sistema.adaptar = true; dd.sistema.colunas = Math.max(1, Math.round(tam / Math.max(0.05, (+dd.sistema.larg || 203) / 100))); dd.sistema.meiaJunta = false; dd.sistema.contarDaBorda = true; return desenharSistema(dd, tam, tam, (+def.res || 512) / tam, true); })() : null;
    const tex = new T.CanvasTexture(cvT || gerar(def, +def.res || 512)); tex.wrapS = tex.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const vd = def.vidro || {}, op = clamp(vd.opacidade != null ? +vd.opacidade : 1, 0.05, 1), prm = { color: 0xffffff, roughness: clamp(vd.rugosidade != null ? +vd.rugosidade : 0.8, 0, 1), metalness: clamp(+vd.metalico || 0, 0, 1) };
    let m;
    if (vd.transmissao && T.MeshPhysicalMaterial) m = new T.MeshPhysicalMaterial(Object.assign(prm, { transmission: clamp(1 - op, 0, 1), ior: 1.5, thickness: 0.01, transparent: true }));
    else m = new T.MeshStandardMaterial(Object.assign(prm, { transparent: op < 0.999, opacity: op, depthWrite: op >= 0.5 }));
    m.side = T.DoubleSide;
    const k = 1 / Math.max(0.05, +def.tam || 1);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tTri286 = { value: tex }; sh.uniforms.kTri286 = { value: k };
      sh.vertexShader = 'varying vec3 vPo286; varying vec3 vNo286;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPo286 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNo286 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform sampler2D tTri286; uniform float kTri286; varying vec3 vPo286; varying vec3 vNo286;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'
        + '  { vec3 b = pow(abs(normalize(vNo286)), vec3(4.0)); b /= max(1e-4, b.x + b.y + b.z); vec3 p = vPo286 * kTri286;\n'
        + '    diffuseColor.rgb *= texture2D(tTri286, p.zy).rgb * b.x + texture2D(tTri286, p.xz).rgb * b.y + texture2D(tTri286, p.xy).rgb * b.z; }');
    };
    m.customProgramCacheKey = () => 'tri286' + (vd.transmissao ? 't' : '');
    m.userData.mat284 = 'tex:' + id; m.userData.tex286 = id;
    _cacheMat.set(ch, m); return m;
  }
  /** depois de salvar: remonta o 3D aberto (os objetos com essa textura pegam a versão nova) */
  function refrescar3D() { try { const V = window.View3D; if (V && V._container && V._engine && V._map) { if (typeof V._rebuildScene === 'function') V._rebuildScene(); else V._engine.setScene(V._map); } } catch (e) { /* ignora */ } try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }

  /* ═════════════════════ EDITOR (janela) ═════════════════════ */
  let ED = null;
  /* [287ª] "rolagem só no painel de propriedades à direita" + ajustes para telas menores */
  (function css287() {
    if (document.getElementById('et287-css')) return; const st = document.createElement('style'); st.id = 'et287-css';
    st.textContent = '#editor-texturas286 .modal-sheet{display:flex;flex-direction:column;height:min(92vh,920px);overflow:hidden !important}'
      + '#editor-texturas286 .et286-grid{flex:1 1 auto;min-height:0;grid-template-rows:minmax(0,1fr)}'
      + '#editor-texturas286 .et286-lista{overflow-y:auto;max-height:100%;scrollbar-width:thin;padding-right:2px}'
      + '#editor-texturas286 .et286-prev{overflow:hidden;max-height:100%}'
      + '#editor-texturas286 .et286-prev canvas{max-height:calc(min(92vh,920px) - 160px);object-fit:contain}'
      + '#editor-texturas286 .et286-props{overflow-y:auto;max-height:100%;padding-right:6px;overscroll-behavior:contain}'
      + '#editor-texturas286 .et286-preset.escolhido{outline:2px solid var(--primary,#3b82f6);font-weight:600}'
      + '#editor-texturas286 .et287-sem{display:flex;gap:4px;align-items:center}#editor-texturas286 .et287-sem input{flex:1;min-width:0}'
      + '#editor-texturas286 .et287-nota{font-size:11.5px;opacity:.75;margin:4px 0}'
      + '@media (max-width:1000px){#editor-texturas286 .et286-grid{grid-template-columns:150px minmax(170px,1fr) minmax(250px,320px) !important;gap:8px !important}#editor-texturas286 .modal-sheet{padding:10px !important}}'
      + '@media (max-width:760px){#editor-texturas286 .modal-sheet{display:block;height:auto;max-height:94vh;overflow-y:auto !important;width:100vw !important}#editor-texturas286 .et286-grid{flex:none;grid-template-columns:1fr !important;grid-template-rows:none}'
      + '#editor-texturas286 .et286-lista{max-height:32vh}#editor-texturas286 .et286-props,#editor-texturas286 .et286-prev{max-height:none;overflow:visible}#editor-texturas286 .et286-prev canvas{max-width:360px !important}}'
      + '@media (max-height:560px){#editor-texturas286 .modal-sheet{height:96vh}}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function novaDef(base) { const d = JSON.parse(JSON.stringify(base || PRESETS[0])); d.id = uid(); d.v = 1; d.res = d.res || 512; d.nome = (base ? base.nome : 'Nova textura') + (base && base.id ? ' (cópia)' : ''); return d; }
  async function abrir(id, opc) {
    await carregar(); fechar();
    const modal = document.createElement('div'); modal.className = 'modal-backdrop'; modal.id = 'editor-texturas286'; modal.style.zIndex = '10004';
    modal.innerHTML = '<div class="modal-sheet" style="max-width:1100px;width:96vw;max-height:92vh;overflow:auto;padding:14px">'
      + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><b style="font-size:16px">🎨 Editor de texturas</b><span style="opacity:.7;font-size:12px">ruído, Perlin, padrões, cores, vidro e sombras — repete sem emenda</span><span style="flex:1"></span><button type="button" class="btn sm secondary" data-a="fechar">✕ Fechar</button></div>'
      + '<div style="display:grid;grid-template-columns:200px minmax(260px,1fr) minmax(300px,380px);gap:12px;align-items:start" class="et286-grid">'
      + '<div class="et286-lista"></div><div class="et286-prev"></div><div class="et286-props"></div></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('pointerdown', (e) => { if (e.target === modal) fechar(); });
    modal.querySelector('[data-a="fechar"]').onclick = fechar;
    const st = { modal, sel: null, opc: opc || {}, t: 0, preset: null };
    ED = st;
    const d = id ? defDe(id) : null;
    st.sel = d ? JSON.parse(JSON.stringify(d)) : (LIB[0] ? JSON.parse(JSON.stringify(LIB[0])) : novaDef(PRESETS[0]));
    desenharLista(); desenharProps(); prever();
    return modal;
  }
  function fechar() { if (ED && ED.modal) ED.modal.remove(); ED = null; }
  function desenharLista() {
    const el = ED.modal.querySelector('.et286-lista'), todas = lista();
    el.innerHTML = '<div style="font-weight:600;margin-bottom:6px">Minhas texturas</div>'
      + (todas.length ? todas.map((d) => '<button type="button" class="btn sm ' + (ED.sel && d.id === ED.sel.id ? '' : 'secondary') + '" data-id="' + d.id + '" style="display:flex;align-items:center;gap:6px;width:100%;margin:2px 0;text-align:left"><canvas width="28" height="28" data-mini="' + d.id + '" style="border-radius:4px;flex:0 0 28px"></canvas><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(d.nome) + '</span></button>').join('') : '<div style="opacity:.7;font-size:12px">Nenhuma ainda — comece por um modelo abaixo.</div>')
      + '<div style="font-weight:600;margin:10px 0 6px">Começar de um modelo</div><select class="et286-preset' + (ED.preset != null ? ' escolhido' : '') + '" style="width:100%"><option value="">— escolha —</option>' + PRESETS.map((p, i) => '<option value="' + i + '"' + (ED.preset === i ? ' selected' : '') + '>' + esc(p.nome) + '</option>').join('') + '</select>'
      + '<div class="et287-nota">Os modelos não são imagens: são <b>receitas de camadas procedurais</b> (ruído, Perlin, células, padrões…). Ao escolher um, as camadas aparecem à direita e tudo pode ser mudado — semente, cores, escala; 💾 salva como textura sua.</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px"><button type="button" class="btn sm secondary" data-a="nova">＋ Nova</button><button type="button" class="btn sm secondary" data-a="dup">⧉ Duplicar</button><button type="button" class="btn sm danger" data-a="del">🗑 Excluir</button></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px"><button type="button" class="btn sm secondary" data-a="expf" title="Baixa um arquivo .json com esta textura (funciona em file:///)">⇪ Exportar arquivo</button><button type="button" class="btn sm secondary" data-a="expall" title="Baixa um arquivo .json com todas as texturas da biblioteca">⇪ Todas</button><button type="button" class="btn sm secondary" data-a="impf" title="Lê um ou mais arquivos .json exportados (uma textura, uma lista ou um pacote)">⇩ Importar arquivo</button><input type="file" accept=".json,application/json" multiple data-a="impfile" hidden></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px"><button type="button" class="btn sm secondary" data-a="exp" title="Copia a definição (JSON) desta textura">⧉ Copiar JSON</button><button type="button" class="btn sm secondary" data-a="imp" title="Cola uma definição (JSON) copiada">⎘ Colar JSON</button>'
      + '<button type="button" class="btn sm secondary" data-a="pasta"' + (/^https?:/.test(location.protocol) ? '' : ' disabled style="opacity:.5"') + ' title="' + (/^https?:/.test(location.protocol) ? 'Lê as definições da pasta assets/texturas do servidor (lista em assets/texturas/indice.json)' : 'Só quando o app é servido por http(s): aberto como arquivo (file:///) o navegador não deixa ler uma pasta — use ⇩ Importar arquivo') + '">📁 Pasta do servidor</button></div>';
    el.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => { const d = defDe(b.dataset.id); if (d) { ED.sel = JSON.parse(JSON.stringify(d)); ED.preset = null; desenharLista(); desenharProps(); prever(); } });
    el.querySelectorAll('canvas[data-mini]').forEach((c) => { const d = defDe(c.dataset.mini); if (d) try { c.getContext('2d').drawImage(gerar(d, 64), 0, 0, 28, 28); } catch (e) { /* ignora */ } });
    el.querySelector('.et286-preset').onchange = (e) => { const p = PRESETS[+e.target.value]; if (!p || e.target.value === '') { ED.preset = null; desenharLista(); return; } ED.sel = novaDef(p); ED.preset = +e.target.value; desenharLista(); desenharProps(); prever(); };   /* [287ª] o modelo escolhido continua marcado */
    el.querySelector('[data-a="nova"]').onclick = () => { ED.preset = null; ED.sel = novaDef({ nome: 'Nova textura', tam: 1, base: '#9a9a9a', camadas: [Object.assign({}, CAMADA0)] }); desenharLista(); desenharProps(); prever(); };
    el.querySelector('[data-a="dup"]').onclick = () => { ED.sel = novaDef(ED.sel); desenharLista(); desenharProps(); prever(); };
    el.querySelector('[data-a="del"]').onclick = async () => { const i = LIB.findIndex((d) => d.id === ED.sel.id); if (i < 0) { toast('Esta textura ainda não foi salva.', 'warn'); return; } LIB.splice(i, 1); await gravar(); toast('Textura excluída da biblioteca (objetos que já a usam guardam uma cópia no mapa).'); ED.sel = LIB[0] ? JSON.parse(JSON.stringify(LIB[0])) : novaDef(PRESETS[0]); desenharLista(); desenharProps(); prever(); };
    el.querySelector('[data-a="exp"]').onclick = async () => { const txt = JSON.stringify(ED.sel); try { await navigator.clipboard.writeText(txt); toast('Definição copiada.'); } catch (e) { window.prompt('Copie a definição:', txt); } };
    /* [287ª] arquivo .json: baixar (Blob + <a download>) e ler (<input type=file>) — funcionam em file:/// */
    el.querySelector('[data-a="expf"]').onclick = () => baixar([ED.sel], (ED.sel.nome || 'textura'));
    el.querySelector('[data-a="expall"]').onclick = () => { if (!LIB.length) { toast('A biblioteca está vazia.', 'warn'); return; } baixar(LIB, 'texturas-' + LIB.length); };
    const inpF = el.querySelector('[data-a="impfile"]'); el.querySelector('[data-a="impf"]').onclick = () => inpF.click();
    inpF.onchange = async () => { let n = 0; for (const f of Array.from(inpF.files || [])) { try { n += await importarTexto(await f.text()); } catch (e) { toast('"' + f.name + '": arquivo inválido.', 'danger'); } } inpF.value = ''; if (n) { await gravar(); toast('⇩ ' + n + ' textura(s) importada(s) para a biblioteca.'); desenharLista(); desenharProps(); prever(); } };
    el.querySelector('[data-a="pasta"]').onclick = async () => {
      try { const r = await fetch('assets/texturas/indice.json', { cache: 'no-store' }); const ind = await r.json(); let n = 0; for (const a of (ind.arquivos || [])) { try { n += await importarTexto(await (await fetch('assets/texturas/' + a, { cache: 'no-store' })).text(), true); } catch (e) { /* ignora */ } } await gravar(); toast('📁 ' + n + ' textura(s) lida(s) da pasta do servidor.'); desenharLista(); desenharProps(); prever(); }
      catch (e) { toast('Não foi possível ler assets/texturas/indice.json no servidor.', 'danger'); }
    };
    el.querySelector('[data-a="imp"]').onclick = () => { const txt = window.prompt('Cole a definição (JSON) da textura:'); if (!txt) return; try { const d = JSON.parse(txt); if (!d || !Array.isArray(d.camadas)) throw new Error('formato'); d.id = uid(); d.v = 1; ED.sel = d; desenharLista(); desenharProps(); prever(); } catch (e) { toast('Definição inválida.', 'danger'); } };
  }
  /** [287ª] baixa um pacote .json { formato: 'texturas287', versao, exportadoEm, texturas: [...] } */
  function baixar(defs, nome) {
    const txt = JSON.stringify({ formato: 'texturas287', versao: 1, exportadoEm: new Date().toISOString(), texturas: defs.map((d) => JSON.parse(JSON.stringify(d))) }, null, 1);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = String(nome).replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('⇪ Arquivo "' + a.download + '" baixado.');
  }
  /** [287ª] aceita uma textura, uma lista ou o pacote; ids já existentes: substitui se `manterId` (pasta do servidor), senão vira cópia */
  async function importarTexto(txt, manterId) {
    const j = JSON.parse(txt), arr = Array.isArray(j) ? j : Array.isArray(j && j.texturas) ? j.texturas : [j]; let n = 0;
    arr.forEach((d) => { if (!d || !Array.isArray(d.camadas)) return; d = JSON.parse(JSON.stringify(d)); const i = LIB.findIndex((x) => x.id === d.id);
      if (!d.id || (i >= 0 && !manterId)) d.id = uid(); d.v = (d.v || 1); const k = LIB.findIndex((x) => x.id === d.id); if (k >= 0) LIB[k] = d; else LIB.push(d); n++; ED && (ED.sel = JSON.parse(JSON.stringify(d))); });
    return n;
  }
  function prever() {
    clearTimeout(ED.t); ED.t = setTimeout(() => {
      const el = ED.modal.querySelector('.et286-prev'), d = Object.assign({}, ED.sel, { id: 'prev286', v: Date.now() });
      if (d.sistema && d.sistema.on) {   /* [287ª] sistema de placas: prévia numa área de exemplo (W × D) */
        const A = d.sistema.amostra || {}, W = clamp(+A.w || 4, 0.3, 60), D = clamp(+A.d || 8.5, 0.3, 60), cvS = desenharSistema(d, W, D, 900 / Math.max(W, D)), info = infoSistema(d, W, D);
        el.innerHTML = '<div style="font-weight:600;margin-bottom:6px">Prévia — sistema de placas numa área de ' + W.toLocaleString('pt-BR') + ' × ' + D.toLocaleString('pt-BR') + ' m (vista de cima)</div>';
        cvS.style.cssText = 'width:100%;max-width:520px;border-radius:8px;border:1px solid var(--border,#333);display:block;margin:auto'; el.appendChild(cvS);
        el.insertAdjacentHTML('beforeend', '<div class="et287-nota">' + esc(info) + '</div>'); return;
      }
      const cv = gerar(d, 256), op = clamp(d.vidro && d.vidro.opacidade != null ? +d.vidro.opacidade : 1, 0.05, 1);
      el.innerHTML = '<div style="font-weight:600;margin-bottom:6px">Prévia — 2 × 2 ladrilhos (cada um com ' + (+d.tam || 1).toLocaleString('pt-BR') + ' m)</div><canvas width="512" height="512" style="width:100%;max-width:512px;border-radius:8px;border:1px solid var(--border,#333);background:repeating-conic-gradient(#888 0 25%, #ddd 0 50%) 0 0/24px 24px"></canvas>'
        + '<div style="font-size:11.5px;opacity:.75;margin-top:6px">A emenda entre os ladrilhos não deve aparecer (ruído periódico). O xadrez cinza ao fundo mostra a transparência do vidro.</div>';
      const g = el.querySelector('canvas').getContext('2d'); g.globalAlpha = op; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.drawImage(cv, i * 256, j * 256);
    }, 120);
  }
  function campoN(rot, k, v, min, max, step, tit) { return '<label class="map-panel-field" title="' + esc(tit || rot) + '"><span>' + rot + '</span><input type="number" data-k="' + k + '" value="' + v + '" min="' + min + '" max="' + max + '" step="' + step + '"></label>'; }
  function campoC(rot, k, v) { return '<label class="map-panel-field"><span>' + rot + '</span><input type="color" data-k="' + k + '" value="' + esc(v) + '"></label>'; }
  function campoS(rot, k, mapa, v, tit) { return '<label class="map-panel-field" title="' + esc(tit || rot) + '"><span>' + rot + '</span><select data-k="' + k + '">' + Object.keys(mapa).map((x) => '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + esc(mapa[x]) + '</option>').join('') + '</select></label>'; }
  /** [287ª] semente com botão 🎲 (sorteia outra) */
  function campoSem(k, v) { return '<label class="map-panel-field" title="Semente: o mesmo número gera sempre o mesmo desenho; outro número = outra variação com as mesmas regras"><span>Semente</span><span class="et287-sem"><input type="number" data-k="' + k + '" value="' + (v || 1) + '" min="1" max="99999" step="1"><button type="button" class="btn sm secondary" data-dado="' + k + '" title="Sortear outra semente">🎲</button></span></label>'; }
  function campoB(rot, k, v, tit) { return '<label class="map-panel-field" title="' + esc(tit || rot) + '"><span>' + rot + '</span><input type="checkbox" data-k="' + k + '"' + (v ? ' checked' : '') + '></label>'; }
  function htmlCamada(c, i) {
    c = Object.assign({}, CAMADA0, c); const p = 'c' + i + '.';
    const temCores = c.tipo !== 'padrao', oit = c.tipo === 'fbm' || c.tipo === 'manchas', esc2 = c.tipo !== 'padrao' && c.tipo !== 'ruido' && c.tipo !== 'gradiente';
    return '<div class="et286-cam" style="border:1px solid var(--border,#3a4250);border-radius:8px;padding:6px 8px;margin:6px 0">'
      + '<div style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="' + p + 'on"' + (c.on !== false ? ' checked' : '') + ' title="Liga/desliga a camada"><b style="flex:1;font-size:12.5px">' + (i + 1) + '. ' + esc(TIPOS[c.tipo] || c.tipo) + '</b><button type="button" class="btn sm secondary" data-up="' + i + '" title="Subir">↑</button><button type="button" class="btn sm secondary" data-dn="' + i + '" title="Descer">↓</button><button type="button" class="btn sm danger" data-rm="' + i + '" title="Remover">✕</button></div>'
      + campoS('Tipo', p + 'tipo', TIPOS, c.tipo) + campoN('Opacidade', p + 'opac', c.opac, 0, 1, 0.05) + campoS('Mistura', p + 'modo', MODOS, c.modo, 'Como a camada se combina com as de baixo')
      + (temCores ? campoC('Cor 1 (escuro)', p + 'cor1', c.cor1) + campoC('Cor 2 (claro)', p + 'cor2', c.cor2) + campoN('Contraste', p + 'contraste', c.contraste, 0.1, 5, 0.1) : '')
      + (esc2 ? campoN('Escala (células por ladrilho)', p + 'escala', c.escala, 1, 64, 1, 'Quantas células do ruído cabem num ladrilho (inteiro: repete sem emenda)') + campoN('Distorção (warp)', p + 'warp', c.warp, 0, 4, 0.1, 'Distorção de domínio: o ruído desloca as coordenadas dele mesmo (fumaça, mármore, madeira torta)') + campoSem(p + 'semente', c.semente) : '')
      + (c.tipo === 'ruido' ? campoSem(p + 'semente', c.semente) : '')
      + (oit ? campoN('Oitavas', p + 'oitavas', c.oitavas, 1, 8, 1, 'Quantas camadas de Perlin, cada uma com o dobro da frequência') + (c.tipo === 'fbm' ? campoN('Persistência (ganho)', p + 'pers', c.pers, 0.1, 0.95, 0.05, 'Quanto cada oitava contribui em relação à anterior: alto = mais áspero') : '') : '')
      + (c.tipo === 'manchas' ? campoN('Limiar (menos/mais manchas)', p + 'limiar', c.limiar, 0, 1, 0.01) : '')
      + (c.tipo === 'celulas' ? campoB('Bordas (F2 − F1)', p + 'f2', c.f2, 'Desligado: degradê a partir do centro de cada célula (F1). Ligado: linhas nas divisas entre as células (pedras, rachaduras)') : '')
      + (c.tipo === 'marmore' || c.tipo === 'madeira' ? campoN(c.tipo === 'madeira' ? 'Anéis' : 'Veios', p + 'repX', c.repX, 1, 40, 1) : '')
      + (c.tipo === 'padrao' ? campoS('Padrão', p + 'padrao', PADROES, c.padrao) + campoN('Peças na largura', p + 'repX', c.repX, 1, 64, 1) + campoN('Peças na altura', p + 'repY', c.repY, 1, 64, 1)
        + campoN('Junta (fração da peça)', p + 'junta', c.junta, 0, 0.45, 0.01) + campoC('Peça 1', p + 'cor1', c.cor1) + campoC('Peça 2 (alternada)', p + 'cor2', c.cor2) + campoC('Junta', p + 'corJunta', c.corJunta)
        + campoN('Sombra da junta', p + 'sombra', c.sombra, 0, 1, 0.05, 'Oclusão de ambiente: a peça escurece junto da junta (sensação de profundidade)') : '')
      + '</div>';
  }
  function desenharProps() {
    const el = ED.modal.querySelector('.et286-props'), d = ED.sel, R = d.relevo || {}, V = d.vidro || {};
    el.innerHTML = '<div style="font-weight:600;margin-bottom:4px">Propriedades</div>'
      + '<label class="map-panel-field"><span>Nome</span><input type="text" data-k="nome" value="' + esc(d.nome) + '"></label>'
      + campoN('Tamanho do ladrilho (m)', 'tam', d.tam || 1, 0.05, 20, 0.05, 'Medida real de um ladrilho no 3D (a textura é aplicada em metros)') + campoS('Resolução', 'res', { 128: '128 px', 256: '256 px', 512: '512 px (padrão)', 1024: '1024 px' }, String(d.res || 512)) + campoC('Cor de base', 'base', d.base || '#9a9a9a')
      + htmlSistema(d)
      + '<div style="display:flex;align-items:center;gap:6px;margin:8px 0 2px"><b style="flex:1">Camadas' + (d.sistema && d.sistema.on ? ' <span style="font-weight:400;opacity:.75">(acabamento por cima das placas)</span>' : '') + '</b><button type="button" class="btn sm secondary" data-a="dados" title="Sorteia outra semente em todas as camadas de ruído (mesmas regras, outro desenho)">🎲 Outra variação</button></div>' + (d.camadas || []).map(htmlCamada).join('')
      + '<div style="display:flex;gap:6px;align-items:center"><select class="et286-novacam">' + Object.keys(TIPOS).map((k) => '<option value="' + k + '">' + esc(TIPOS[k]) + '</option>').join('') + '</select><button type="button" class="btn sm secondary" data-a="addcam">＋ Camada</button></div>'
      + '<div style="font-weight:600;margin:10px 0 2px">🌗 Sombras e relevo</div>' + campoB('Relevo (luz rasante)', 'relevo.on', R.on, 'A imagem vira um mapa de altura iluminado de lado: vales escurecem, bordas viradas para a luz clareiam') + campoN('Força do relevo', 'relevo.forca', R.forca != null ? R.forca : 0.5, 0, 3, 0.05) + campoN('Ângulo da luz (°)', 'relevo.angulo', R.angulo != null ? R.angulo : 135, 0, 360, 5)
      + '<div style="font-weight:600;margin:10px 0 2px">🪟 Vidro e acabamento</div>' + campoN('Opacidade', 'vidro.opacidade', V.opacidade != null ? V.opacidade : 1, 0.05, 1, 0.01, '1 = opaco; menos = transparente (vidro)') + campoN('Rugosidade', 'vidro.rugosidade', V.rugosidade != null ? V.rugosidade : 0.8, 0, 1, 0.05, '0 = polido (reflexo nítido), 1 = fosco') + campoN('Metálico', 'vidro.metalico', V.metalico || 0, 0, 1, 0.05)
      + campoB('Refração real (transmissão)', 'vidro.transmissao', V.transmissao, 'MeshPhysicalMaterial.transmission: o vidro desvia a luz do que está atrás. Custa um passe extra de renderização; desligado = transparência por opacidade (leve)')
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px"><button type="button" class="btn" data-a="salvar">💾 Salvar na biblioteca</button>' + (ED.opc.aplicar ? '<button type="button" class="btn secondary" data-a="aplicar">✅ Salvar e aplicar ao objeto</button>' : '') + '</div>'
      + '<div class="et287-nota" style="margin-bottom:10px">💾 <b>Onde fica salvo:</b> no banco de dados do próprio navegador (IndexedDB), <b>neste aparelho e neste navegador</b> — configuração "texturas286" do app. Não vai sozinho para outro computador, celular ou navegador: para levar, use ⇪ Exportar arquivo e ⇩ Importar arquivo. Quando a textura é usada num objeto, uma cópia vai junto no mapa (exportar o mapa leva a textura).</div>';
    const set = (k, val) => { const ps = k.split('.'); let o = d; if (/^c\d+$/.test(ps[0])) { o = d.camadas[+ps[0].slice(1)]; ps.shift(); } else if (ps[0] === 'sistema') { d.sistema = Object.assign(sistemaPadrao(), d.sistema || {}); o = d.sistema; ps.shift(); while (ps.length > 1) { const q = ps.shift(); o = o[q] = (o[q] && typeof o[q] === 'object') ? o[q] : {}; } }   /* [287ª] sistema.borda.cima, sistema.pecas.0.cor */
      else if (ps.length > 1) { o = d[ps[0]] = d[ps[0]] || {}; ps.shift(); } o[ps[0]] = val; };
    el.querySelectorAll('[data-k]').forEach((inp) => {
      const ev = inp.type === 'text' ? 'input' : 'change', k = inp.dataset.k;
      inp.addEventListener(ev, () => { let val = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? parseFloat(inp.value) : inp.value; if (inp.type === 'number' && !Number.isFinite(val)) return; if (k === 'res') val = +val; set(k, val); if (/\.tipo$|\.padrao$|^sistema\.on$|^aplicacao$/.test(k)) desenharProps(); prever(); });
      if (inp.type === 'number' || inp.type === 'color') inp.addEventListener('input', () => { const val = inp.type === 'number' ? parseFloat(inp.value) : inp.value; if (inp.type === 'number' && !Number.isFinite(val)) return; set(k, val); prever(); });
    });
    el.querySelectorAll('[data-dado]').forEach((b) => b.onclick = () => { const k = b.dataset.dado, v = 1 + Math.floor(Math.random() * 99998); set(k, v); const inp = el.querySelector('[data-k="' + k + '"]'); if (inp) inp.value = v; prever(); });
    el.querySelector('[data-a="dados"]').onclick = () => { (d.camadas || []).forEach((c) => { c.semente = 1 + Math.floor(Math.random() * 99998); }); if (d.sistema) d.sistema.semente = 1 + Math.floor(Math.random() * 99998); desenharProps(); prever(); toast('🎲 Outra variação (sementes novas).'); };
    el.querySelectorAll('[data-sis]').forEach((b) => b.onclick = () => { const S = d.sistema = Object.assign(sistemaPadrao(), d.sistema || {}); const a = b.dataset.sis;
      if (a === 'addpeca') { const usadas = new Set(S.pecas.map((q) => q.l)), l = 'ABCDFGHIJKLMNOPQRSTUVWXYZ'.split('').find((x) => !usadas.has(x)) || 'X'; S.pecas.push({ l, cor: '#b8b2a6', comp: 100 }); }
      else if (/^rmpeca/.test(a)) S.pecas.splice(+a.slice(6), 1);
      else if (a === 'ajtam') { const L = seqSistema(S).reduce((t, q) => t + q[0], 0); d.tam = +L.toFixed(3); toast('📏 Ladrilho = uma sequência inteira (' + L.toLocaleString('pt-BR') + ' m).'); }
      desenharProps(); prever(); });
    el.querySelector('[data-a="addcam"]').onclick = () => { d.camadas = d.camadas || []; d.camadas.push(Object.assign({}, CAMADA0, { tipo: el.querySelector('.et286-novacam').value, semente: d.camadas.length + 1 })); desenharProps(); prever(); };
    el.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { d.camadas.splice(+b.dataset.rm, 1); desenharProps(); prever(); });
    el.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; if (i > 0) { const t = d.camadas[i]; d.camadas[i] = d.camadas[i - 1]; d.camadas[i - 1] = t; desenharProps(); prever(); } });
    el.querySelectorAll('[data-dn]').forEach((b) => b.onclick = () => { const i = +b.dataset.dn; if (i < d.camadas.length - 1) { const t = d.camadas[i]; d.camadas[i] = d.camadas[i + 1]; d.camadas[i + 1] = t; desenharProps(); prever(); } });
    el.querySelector('[data-a="salvar"]').onclick = () => salvar(false);
    el.querySelector('[data-a="aplicar"]')?.addEventListener('click', () => salvar(true));
  }
  async function salvar(aplicar) {
    const d = ED.sel; d.v = (d.v || 0) + 1; const i = LIB.findIndex((x) => x.id === d.id), copia = JSON.parse(JSON.stringify(d));
    if (i >= 0) LIB[i] = copia; else LIB.push(copia);
    await gravar();
    const m = mapaAtual(); if (m && m.texturas286 && m.texturas286[d.id]) { m.texturas286[d.id] = JSON.parse(JSON.stringify(d)); try { if (window.MapView && MapView._map === m) MapView._saveMap('textura do editor'); else if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ } }
    if (aplicar && ED.opc.aplicar) { try { ED.opc.aplicar(d.id); } catch (e) { console.warn('[Texturas 286] aplicar', e); } }
    toast('🎨 Textura "' + d.nome + '" salva' + (aplicar ? ' e aplicada' : '') + '.');
    desenharLista(); refrescar3D();
  }

  /* ═════════════════════ INTEGRAÇÃO: campo "Material" da janela do objeto + Configurações 3D ═════════════════════ */
  function instalarCampo() {
    const M = window.Materiais284; if (!M || !M.campoHtml || M.campoHtml._t286) return !!(M && M.campoHtml && M.campoHtml._t286);
    const c0 = M.campoHtml;
    M.campoHtml = function (obj) {
      let h = c0.apply(this, arguments); const v = (obj && obj.material284) || '', ts = lista();
      const opts = '<optgroup label="🎨 Texturas do editor">' + ts.map((d) => '<option value="tex:' + d.id + '"' + ('tex:' + d.id === v ? ' selected' : '') + '>' + esc(d.nome) + '</option>').join('') + (ts.length ? '' : '<option value="" disabled>(nenhuma — crie no ✏️)</option>') + '</optgroup>';
      h = h.replace('</select>', opts + '</select><button type="button" class="btn sm secondary" id="obj-tex286-editor" title="Editor de texturas: crie e edite padrões (ruído, Perlin, padrões, cores, vidro e sombras) e aplique neste objeto" style="margin-left:4px;padding:2px 8px">✏️</button>');
      return h;
    };
    M.campoHtml._t286 = true; return true;
  }
  if (!instalarCampo()) { const t = setInterval(() => { if (instalarCampo()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  /* escolher uma textura do editor no campo Material: copia a definição para o mapa ANTES do salvamento do painel */
  document.addEventListener('change', (e) => { const s = e.target; if (s && s.id === 'obj-mat284' && /^tex:/.test(s.value || '')) copiarParaMapa(s.value.slice(4)); }, true);
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#obj-tex286-editor'); if (!b) return;
    const sel = document.getElementById('obj-mat284'), atual = sel && /^tex:/.test(sel.value) ? sel.value.slice(4) : null;
    abrir(atual, { aplicar: (id) => { const s2 = document.getElementById('obj-mat284'); if (!s2) return; copiarParaMapa(id); if (![...s2.options].some((o) => o.value === 'tex:' + id)) { const o = document.createElement('option'); o.value = 'tex:' + id; o.textContent = (defDe(id) || {}).nome || id; s2.appendChild(o); } s2.value = 'tex:' + id; s2.dispatchEvent(new Event('change', { bubbles: true })); } });
  });
  carregar();
  window.EditorTexturas286 = { abrir, fechar, gerar, material, materialObjeto, desenharSistema, seqSistema, sistemaPadrao, importarTexto, defDe, lista, copiarParaMapa, carregar, perlin, fbm, worley, PRESETS, TIPOS, PADROES };
})();
