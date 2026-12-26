/* js/objetos/lab-moveis-357.js — [357ª, lote B] MÓVEIS DO LABORATÓRIO DE FÍSICA (fotos do usuário) e ESTANTES CONFIGURÁVEIS NOS ARMÁRIOS
 * (window.LabMoveis357, window.Estantes357).
 *
 * Pedido (resumo; o texto completo está em assets/pesquisas/moveis-laboratorio-357.md):
 *  • "um novo armário azul" — 50 × 44,7 × 181,7 cm, 2 folhas de chapa 45,5 × 82,2 × 1,5 cm (superfície por fora, aba dobrada para dentro, sem a
 *    tampa de trás), recorte de 82,6 cm, contorno da frente 2 / 2 / 5,4 / 8,5 cm, travessa de 1,5 cm, pezinhos de 1 cm, 11 recortes de 4 mm
 *    (pontas em semicírculo) numa caixa de 12,4 × 3,5 cm, fechadura com inscrição (marca fictícia), sulcos nas laterais e no rodapé, logo
 *    fictícia opcional, haste lateral para pendurar opcional;
 *  • "um novo armário marrom" — 150,5 × 40,1 × 219,4 cm, faixas 3,4 / 3,2 cm, caixa de baixo 149,6 × 39,9 × 9,5 a 0,5 cm do chão, montantes de
 *    4,3 cm, laterais em "8", 2 folhas de correr 73,4 × 202,8 × 2,5 com 4 travessas de 3,5 cm (vãos iguais), puxadores embutidos de latão
 *    (4 parafusos de fenda), trilhos de alumínio 6 × 6 mm a 2,3 cm um do outro na faixa de 7 cm, 4 estantes sobre sarrafos;
 *  • "as estantes ... deve ser possível definir a posição delas (de cada uma) ... servir para os outros armários também, tanto a posição das
 *    estantes quanto a quantidade ... As estantes devem ser objetos do catálogo";
 *  • "uma nova pia com parte de baixo marrom" — inox 120,5 × 57,2 × 3,2, cuba 40 × 34,2 × 13 (a 12,5 da esquerda e 11,5 da frente), tampo a
 *    77 cm, travessa 10,2, montantes 8,9, folhas 48,9 × 54,7 (montantes 5,9, travessas 4,8, 15 palhetas), caixa de baixo de 114,5, puxadores
 *    de 7,2 cm a 8,8 cm do topo da folha;
 *  • "um novo carrinho auxiliar" — 100,1 × 60,2 × 90 cm, cantoneiras 31 × 3 mm em "L", travessas do meio de 3,8 cm a 28,8 cm do topo, tábuas de
 *    1,2 cm, mãos-francesas na frente e atrás, tomadas na lateral (opcional) e outros tipos de carrinho;
 *  • "Escada de Jacó" — caixa de madeira com vidro (tampo 42,7 × 23,3 × 2,3 cm com 2 contornos de 4,7 e 1 cm, laterais de 2,1 cm projetadas
 *    para a frente, 4 pés brancos, 3 cm do chão, pegadores 12,9 × 3,2 a 6,2 cm da frente e 55,5 cm do chão);
 *  • "uma nova mesa marrom" — 383,1 × 71,5 × 88,8 cm, abas de 6 cm removíveis, tampo branco de 2,5 cm, vigas 8 × 3 e 3,5 × 3, cavaletes em
 *    "H" com mãos-francesas triangulares e pés de 49,4 × 5,9 cm arredondados.
 * O que faz: 7 tipos novos no catálogo (categoria Mobiliário, Copa e Ensino de Física); portas, folhas de correr e o interruptor da Escada de
 * Jacó com E ou 2 cliques (partes móveis do ObjDet); objetos podem ser postos nas estantes (apoios). Estantes357: quantidade, altura de cada
 * estante e material, no painel dos armários (estes e o armário de MDF / de fundo alto do catálogo) e como objeto avulso do catálogo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa;
  const RAD = Math.PI / 180, cm = (v) => v / 100;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* reabre o painel do objeto no mesmo lugar (as listas mudam de tamanho) */
  function reabrir(panel, obj, ctx) {
    setTimeout(() => { try { if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj; const st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); } catch (e) { /* ignora */ } }, 30);
  }

  /* ═══════════════════════ ESTANTES (prateleiras) — objeto do catálogo e configuração nos armários ═══════════════════════ */
  const MATS_EST = [['madeira', 'Madeira maciça (2 cm)'], ['mdf', 'MDF (1,8 cm)'], ['vidro', 'Vidro temperado (6 mm)'], ['aco', 'Chapa de aço dobrada (2 cm)']];
  /** desenha UMA estante com a face de cima em yTop (é o mesmo desenho do objeto avulso do catálogo) */
  function tabua(P, K, mat, cor, w, d, x, yTop, z, opc) {
    opc = opc || {};
    if (mat === 'vidro') { P.caixa(w, 0.006, d, x, yTop - 0.003, z, K.vidro(0xcfe6e2, 0.38)); return 0.006; }
    if (mat === 'aco') { const m = K.pintado(cor || 0xd9dcd8); P.caixa(w, 0.0012, d, x, yTop - 0.0006, z, m); P.caixa(w, 0.02, 0.0012, x, yTop - 0.01, z + d / 2 - 0.0006, m); P.caixa(w, 0.02, 0.0012, x, yTop - 0.01, z - d / 2 + 0.0006, m); P.caixa(w, 0.0012, 0.012, x, yTop - 0.0194, z + d / 2 - 0.006, m); return 0.02; }
    const t = mat === 'mdf' ? 0.018 : 0.02, m = mat === 'mdf' ? K.madeira(cor || 0xc9b08a, 'mdf') : K.madeira(cor || 0x7a4a2a);
    P.caixa(w, t, d, x, yTop - t / 2, z, m);
    if (opc.sarrafos) { const ms = K.madeira(opc.corSarrafo || cor || 0x6b3f24); [-1, 1].forEach((s) => P.caixa(0.02, 0.02, d, x + s * (w / 2 - 0.01), yTop - t - 0.01, z, ms)); }   /* sarrafos presos nas laterais */
    return t;
  }
  /** alturas (cm, da base de dentro até a face de cima) das estantes de um objeto — obj.estantes357 = { y: [...], mat } ou o padrão do modelo */
  function config(obj, def) {
    const e = obj && obj.estantes357, util = def.util(obj);
    let y = e && Array.isArray(e.y) ? e.y.map((v) => num(v, NaN)).filter(Number.isFinite) : def.padrao(obj);
    y = y.map((v) => cl(v, 2, Math.max(2, util - 2))).sort((a, b) => a - b);
    return { y, mat: (e && e.mat) || def.mat || 'madeira', util };
  }
  const DEFS = {};   /* tipo|modelo → { util(obj) cm, padrao(obj) [cm], mat, rotulo } */
  const defDe = (obj) => obj && (DEFS[obj.tipo + '|' + (obj.modelo || '')] || DEFS[obj.tipo + '|*']);
  function painel(obj) {
    const def = defDe(obj); if (!def) return '';
    const c = config(obj, def), pr = obj.estantes357 ? '' : ' <span style="opacity:.6;font-size:11px">(de fábrica)</span>';
    return '<div class="map-panel-section est357"><div class="map-panel-section-title">📚 Estantes (prateleiras)' + pr + '</div>'
      + '<label class="map-panel-field"><span>Quantidade</span><input type="number" min="0" max="12" step="1" data-e="n" value="' + c.y.length + '"></label>'
      + '<label class="map-panel-field"><span>Material</span><select data-e="mat">' + MATS_EST.map(([k, r]) => '<option value="' + k + '"' + (k === c.mat ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + c.y.map((v, i) => '<label class="map-panel-field"><span>Estante ' + (i + 1) + ' — altura (cm)</span><input type="number" min="2" max="' + Math.round(c.util - 2) + '" step="0.5" data-e="y" data-i="' + i + '" value="' + (Math.round(v * 10) / 10) + '"></label>').join('')
      + '<div style="display:flex;gap:6px;margin:4px 0"><button type="button" class="btn secondary sm" data-e="igual" style="flex:1">↕ Distribuir por igual</button><button type="button" class="btn secondary sm" data-e="fab" style="flex:1">↺ De fábrica</button></div>'
      + '<div style="font-size:11px;opacity:.75">Altura = da base de dentro (' + esc(def.base || 'fundo do armário') + ') até a face de cima da estante; vão útil: ' + (Math.round(c.util * 10) / 10).toString().replace('.', ',') + ' cm. As estantes são o objeto "Estante (prateleira) avulsa" do catálogo; objetos postos no armário podem ficar apoiados nelas.</div></div>';
  }
  function ligar(panel, obj, ctx, salvar) {
    const def = defDe(obj); if (!def) return; const box = panel.querySelector('.est357'); if (!box) return;
    const gravar = (y, mat, re) => { salvar({ estantes357: { y: y.map((v) => Math.round(v * 10) / 10), mat } }); if (re) reabrir(panel, obj, ctx); };
    const atual = () => config(obj, def);
    box.querySelector('[data-e="n"]').addEventListener('change', (e) => { const c = atual(), n = cl(Math.round(num(e.target.value, c.y.length)), 0, 12), y = []; for (let i = 1; i <= n; i++) y.push(c.util * i / (n + 1)); gravar(y, c.mat, true); });
    box.querySelector('[data-e="mat"]').addEventListener('change', (e) => { const c = atual(); gravar(c.y, e.target.value, false); });
    box.querySelectorAll('[data-e="y"]').forEach((inp) => inp.addEventListener('change', () => { const c = atual(), y = c.y.slice(); y[+inp.dataset.i] = num(inp.value, y[+inp.dataset.i]); gravar(y, c.mat, true); }));
    box.querySelector('[data-e="igual"]').addEventListener('click', () => { const c = atual(), n = c.y.length, y = []; for (let i = 1; i <= n; i++) y.push(c.util * i / (n + 1)); gravar(y, c.mat, true); });
    box.querySelector('[data-e="fab"]').addEventListener('click', () => { salvar({ estantes357: undefined }); reabrir(panel, obj, ctx); });
  }
  /** acrescenta a seção das estantes ao painel de um tipo já registrado (encadeia o painel/ligação que ele já tinha) */
  function noPainelDo(tipo) {
    const d = OD() && OD().REG && OD().REG[tipo]; if (!d || d._est357) return !!d; d._est357 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + painel(obj);
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); ligar(panel, obj, ctx, salvar); };
    return true;
  }
  /** desenha as estantes de um armário dentro da caixa interna (x0..x1, z0..z1) a partir do piso de dentro yB (m) */
  function desenhar(P, K, obj, def, yB, x0, x1, z0, z1, opc) {
    const c = config(obj, def), out = [];
    c.y.forEach((v) => { const yy = yB + cm(v); tabua(P, K, c.mat, opc && opc.cor, x1 - x0 - 0.004, z1 - z0, (x0 + x1) / 2, yy, (z0 + z1) / 2, opc); out.push(yy); });
    return out;
  }
  /** apoios (para pôr objetos dentro): o piso de dentro + cada estante */
  function apoios(obj, def, yB, x0, x1, z0, z1, extra) {
    const c = config(obj, def), L = [{ k: 'piso', rotulo: 'Piso de dentro', y: yB, x0, x1, z0, z1 }];
    (extra || []).forEach((q) => L.push(q));
    c.y.forEach((v, i) => L.push({ k: 'est' + i, rotulo: 'Estante ' + (i + 1), y: yB + cm(v), x0, x1, z0, z1 }));
    return L;
  }
  window.Estantes357 = { MATS: MATS_EST, tabua, config, DEFS, painel, ligar, noPainelDo, desenhar, apoios, defDe };

  /* ═══════════════════════ helpers de desenho ═══════════════════════ */
  /** chapa com SULCO perto das bordas (lateral do armário de aço): borda cheia, sulco rebaixado, campo cheio. ax = 'x' (chapa com a face para ±x)
   *  ou 'z' (face para ±z); face = coordenada da face de fora; s = +1/−1 (para onde a face de fora olha); u = z (ax x) ou x (ax z); v = y. */
  function chapaSulco(P, mat, matS, ax, face, s, t, u0, u1, v0, v1, b, g, p) {
    const bx = (a0, a1, c0, c1, th, m) => { const cu = (a0 + a1) / 2, cv = (c0 + c1) / 2, du = a1 - a0, dv = c1 - c0, cn = face - s * (t - th) - s * th / 2;
      if (du <= 1e-5 || dv <= 1e-5) return; if (ax === 'x') P.caixa(th, dv, du, cn, cv, cu, m, { tinta: true }); else P.caixa(du, dv, th, cu, cv, cn, m, { tinta: true }); };
    /* cheio = t (de face−s·t a face); rebaixado = t − p (a face de fora recua p) */
    const cheio = (a0, a1, c0, c1) => bx(a0, a1, c0, c1, t, mat), sulco = (a0, a1, c0, c1) => { const th = t - p, cu = (a0 + a1) / 2, cv = (c0 + c1) / 2, du = a1 - a0, dv = c1 - c0, cn = face - s * p - s * th / 2; if (du <= 1e-5 || dv <= 1e-5) return; if (ax === 'x') P.caixa(th, dv, du, cn, cv, cu, matS, { tinta: true }); else P.caixa(du, dv, th, cu, cv, cn, matS, { tinta: true }); };
    cheio(u0, u1, v1 - b, v1); cheio(u0, u1, v0, v0 + b); cheio(u0, u0 + b, v0 + b, v1 - b); cheio(u1 - b, u1, v0 + b, v1 - b);
    sulco(u0 + b, u1 - b, v1 - b - g, v1 - b); sulco(u0 + b, u1 - b, v0 + b, v0 + b + g); sulco(u0 + b, u0 + b + g, v0 + b + g, v1 - b - g); sulco(u1 - b - g, u1 - b, v0 + b + g, v1 - b - g);
    cheio(u0 + b + g, u1 - b - g, v0 + b + g, v1 - b - g);
  }
  /** retângulo de pontas redondas (estádio) no plano XY, centrado na origem: w × h */
  function estadio(T, w, h) { const r = Math.min(w, h) / 2, s = new T.Shape(); if (h >= w) { s.moveTo(-r, -h / 2 + r); s.lineTo(-r, h / 2 - r); s.absarc(0, h / 2 - r, r, Math.PI, 0, true); s.lineTo(r, -h / 2 + r); s.absarc(0, -h / 2 + r, r, 0, Math.PI, true); } else { s.moveTo(-w / 2 + r, -r); s.lineTo(w / 2 - r, -r); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-w / 2 + r, r); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false); } return s; }
  /** material de textura com fundo transparente (inscrições, logo) */
  const texT = (K, chave, desenhar, w, h) => K.textura(chave, desenhar, w || 256, h || 256, { transparent: true, alphaTest: 0.05, roughness: 0.5, metalness: 0 });
  /** parafuso de fenda (cabeça redonda + fenda) com a face para +z */
  function parafusoFenda(Q, K, x, y, z, r, rot) { Q.cilDeitado(r, 0.0015, 'z', x, y, z + 0.00075, K.metal(0xb89a52, 0.35), { seg: 10 }); Q.caixa(r * 1.7, r * 0.28, 0.0006, x, y, z + 0.0016, K.plastico(0x3b2c10, 0.6), { rz: rot || 0 }); }

  /* ═══════════════════════ ARMÁRIO AZUL (aço, 2 folhas de chapa, laboratório) ═══════════════════════ */
  const LOGO = (K) => texT(K, 'logo357fisilab', (g, w, h) => {
    g.clearRect(0, 0, w, h); const ouro = '#d9b44a'; g.strokeStyle = ouro; g.fillStyle = ouro; g.lineWidth = w * 0.022; g.lineJoin = 'round';
    /* emblema fictício: moldura em "Λ" com uma barra, um pêndulo (fio + esfera) e um "V" de apoio */
    const cx = w / 2, top = h * 0.07; g.beginPath(); g.moveTo(cx - w * 0.2, h * 0.34); g.lineTo(cx, top); g.lineTo(cx + w * 0.2, h * 0.34); g.stroke();
    g.beginPath(); g.moveTo(cx - w * 0.26, h * 0.34); g.lineTo(cx + w * 0.26, h * 0.34); g.stroke();
    g.beginPath(); g.moveTo(cx, h * 0.12); g.lineTo(cx + w * 0.05, h * 0.27); g.stroke(); g.beginPath(); g.arc(cx + w * 0.055, h * 0.29, w * 0.035, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - w * 0.12, h * 0.4); g.lineTo(cx, h * 0.52); g.lineTo(cx + w * 0.12, h * 0.4); g.stroke();
    g.font = 'italic 900 ' + Math.round(h * 0.17) + 'px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Fisilab', cx, h * 0.7);
    g.font = '700 ' + Math.round(h * 0.045) + 'px Arial, sans-serif'; g.fillText('EQUIPAMENTOS DIDÁTICOS DE FÍSICA — MARCA FICTÍCIA', cx, h * 0.84);
  }, 512, 512);
  const INSCR = (K) => texT(K, 'inscr357travex', (g, w, h) => { g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.font = '900 ' + Math.round(w * 0.62) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(205,205,200,1)'; g.fillText('TRAVEX', 0, 0); g.fillStyle = 'rgba(150,150,145,0.9)'; g.fillText('TRAVEX', 1.5, 1.5); g.restore(); }, 64, 256);
  function fechadura(Q, K, T, x, y, z, chave) {
    const br = K.plastico(0xeeeeea, 0.45), s = new T.Shape(), u = 0.01;
    s.moveTo(-2.6 * u, -6.0 * u); s.lineTo(-2.6 * u, 4.2 * u); s.quadraticCurveTo(-2.6 * u, 4.8 * u, -2.0 * u, 4.8 * u); s.lineTo(3.0 * u, 4.8 * u); s.quadraticCurveTo(3.6 * u, 4.8 * u, 3.6 * u, 4.2 * u); s.lineTo(3.6 * u, 1.8 * u);
    s.bezierCurveTo(3.6 * u, -0.5 * u, 1.6 * u, -1.5 * u, 0.6 * u, -3.2 * u); s.quadraticCurveTo(-0.6 * u, -5.4 * u, -1.8 * u, -6.3 * u); s.quadraticCurveTo(-2.6 * u, -6.7 * u, -2.6 * u, -6.0 * u);
    Q.extrudar(s, 0.008, x, y, z + 0.0055, br, { bisel: 0.0012 });                                                   /* z = face da porta; a peça vai de z+0,3 mm a z+10,7 mm */
    Q.caixa(0.046, 0.011, 0.001, x + 0.005, y + 0.036, z + 0.0112, K.plastico(0xf6f6f2, 0.35));                    /* plaquinha para o número */
    Q.plano(0.016, 0.06, x - 0.017, y - 0.028, z + 0.0111, INSCR(K));                                                /* inscrição vertical (de baixo para cima) */
    Q.cilDeitado(0.011, 0.004, 'z', x, y, z + 0.012, K.cromo(), { seg: 20 }); Q.caixa(0.0025, 0.012, 0.0008, x, y, z + 0.0142, K.plastico(0x2a2a2a, 0.5));   /* cilindro + rasgo da chave */
    if (chave) { Q.toro(0.011, 0.0011, x - 0.002, y - 0.012, z + 0.016, K.cromo(), { seg: 20, segT: 6 }); Q.caixa(0.004, 0.06, 0.0012, x + 0.004, y - 0.045, z + 0.0165, K.metal(0xc8ccd0, 0.3)); Q.caixa(0.014, 0.013, 0.0015, x + 0.001, y + 0.002, z + 0.0165, K.metal(0xc8ccd0, 0.3)); }
  }
  /** folha de chapa: superfície de fora + aba dobrada para dentro (caixa sem a tampa de trás); origem = canto da dobradiça (direita), face de fora em z=0 */
  function folhaChapa(Q, K, mat, w, h, prof, xc, yc) {
    const e = 0.0012; Q.caixa(w, h, e, xc, yc, -e / 2, mat, { tinta: true });
    Q.caixa(w, e, prof, xc, yc + h / 2 - e / 2, -prof / 2, mat, { tinta: true }); Q.caixa(w, e, prof, xc, yc - h / 2 + e / 2, -prof / 2, mat, { tinta: true });
    Q.caixa(e, h - 2 * e, prof, xc - w / 2 + e / 2, yc, -prof / 2, mat, { tinta: true }); Q.caixa(e, h - 2 * e, prof, xc + w / 2 - e / 2, yc, -prof / 2, mat, { tinta: true });
  }
  const DEF_AZUL = { util: (o) => 166.7, padrao: () => [41, 124], mat: 'aco', base: 'chapa de baixo, a 9,5 cm do chão' };
  function armarioAzul(P, c) {
    const { K, T, W, H, D, obj } = c, o = obj || {}, corpo = K.pintado(0xe4e6e2), sulcoM = K.pintado(0xcfd2cd), azul = K.pintado(c.cor || 0x2459c4);
    const pe = 0.01, fS = 0.02, fT = 0.054, fB = 0.085, fM = 0.015, hOp = (H - pe - fB - fT - fM) / 2, wOp = W - 2 * fS, t = 0.0012;
    const yA = pe + fB, yM = yA + hOp, yB = yM + fM, yT = yB + hOp;   /* abertura de baixo [yA, yM], travessa [yM, yB], abertura de cima [yB, yT] */
    /* pezinhos */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.03, pe, 0.03, sx * (W / 2 - 0.03), pe / 2, sz * (D / 2 - 0.03), K.plastico(0x1b1c1e, 0.8)));
    /* laterais com sulco perto das bordas */
    [-1, 1].forEach((s) => chapaSulco(P, corpo, sulcoM, 'x', s * W / 2, s, 0.012, -D / 2, D / 2, pe, H, 0.012, 0.005, 0.0025));
    P.caixa(W - 0.024, t, D - 0.002, 0, H - t / 2, 0, corpo, { tinta: true });   /* tampo */
    P.caixa(W - 0.024, H - pe, t, 0, pe + (H - pe) / 2, -D / 2 + t / 2, corpo, { tinta: true });   /* fundo (costas) */
    /* frente: montantes, travessa de cima (com os recortes), travessa do meio e rodapé com sulco */
    const zf = D / 2;
    [-1, 1].forEach((s) => P.caixa(fS, H - pe, 0.012, s * (W / 2 - fS / 2), pe + (H - pe) / 2, zf - 0.006, corpo, { tinta: true }));
    P.caixa(wOp, fT, 0.012, 0, yT + fT / 2, zf - 0.006, corpo, { tinta: true }); P.caixa(wOp, fM, 0.02, 0, yM + fM / 2, zf - 0.01, corpo, { tinta: true });
    chapaSulco(P, corpo, sulcoM, 'z', zf, 1, 0.012, -W / 2 + fS, W / 2 - fS, pe, yA, 0.012, 0.005, 0.0025);
    /* 11 recortes de 4 mm (pontas em semicírculo) numa caixa de 12,4 × 3,5 cm, à esquerda na travessa de cima */
    { const sh = estadio(T, 0.004, 0.035), x0 = -W / 2 + fS + 0.045, passo = (0.124 - 0.004) / 10; for (let i = 0; i < 11; i++) P.extrudar(sh, 0.0012, x0 + 0.002 + i * passo, yT + fT / 2, zf - 0.0004, K.plastico(0x0c0d0f, 0.9)); }
    /* chapa de dentro: base e divisão na travessa do meio */
    P.caixa(wOp, t, D - 0.03, 0, yA - t / 2, -0.01, corpo, { tinta: true }); P.caixa(wOp, t, D - 0.03, 0, yB - t / 2, -0.01, corpo, { tinta: true });
    /* estantes (configuráveis) — chapa de aço por padrão */
    desenhar(P, K, o, DEF_AZUL, yA, -wOp / 2, wOp / 2, -D / 2 + 0.01, D / 2 - 0.035, { cor: 0xe4e6e2 });
    /* folhas: 45,5 × 82,2 × 1,5 cm, dobradiça à direita (a fechadura fica à esquerda), vão igual dos dois lados */
    const wF = Math.min(wOp - 0.004, 0.455 * (W / 0.5)), hF = Math.min(hOp - 0.003, 0.822 * (hOp / 0.826)), gx = (wOp - wF) / 2;
    [[yA, 0], [yB, 1]].forEach(([y0, i]) => {
      const xh = W / 2 - fS, yc = y0 + hOp / 2;
      P.sub(xh, 0, zf, { movel: { chave: 'porta:' + i, tipo: 'porta', eixo: 'y', angulo: 100 * RAD, rotulos: ['abrir a porta ' + (i ? 'de cima' : 'de baixo'), 'fechar a porta'] } }, (Q) => {
        const xc = -gx - wF / 2; folhaChapa(Q, K, azul, wF, hF, 0.015, xc, yc);
        fechadura(Q, K, T, -gx - wF + 0.03, y0 + hOp * 0.78, 0, i === 1 && o.chave357 !== false);
        if (i === 1 && o.logo357 !== false) Q.plano(Math.min(0.2, wF * 0.45), Math.min(0.2, wF * 0.45), xc, yc + hOp * 0.08, 0.0008, LOGO(K));
        [0.15, 0.85].forEach((f) => Q.cil(0.005, 0.005, 0.05, 0.002, y0 + hOp * f, -0.006, K.metal(0x9ea3a8, 0.4), { seg: 8 }));   /* dobradiças */
      });
    });
    /* haste lateral para pendurar (opcional): direita | esquerda | ambas | nenhuma; com 2 fios de bornes pendurados (opcional) */
    const hs = o.haste357 || 'direita', lados = hs === 'ambas' ? [-1, 1] : hs === 'esquerda' ? [-1] : hs === 'nenhuma' ? [] : [1];
    lados.forEach((s) => {
      const x = s * (W / 2 + 0.022), y = H - 0.07, cromo = K.cromo();
      P.tubo([[s * W / 2, y, -0.02], [x, y, -0.02], [x, y, 0.16], [s * W / 2, y, 0.16]], 0.003, cromo);
      if (o.fios357 !== false) [[0x0f9d58, 0.03, 0.28], [0xd32f2f, 0.07, 0.24]].forEach(([corF, zz, L]) => {
        const f = K.plastico(corF, 0.5); P.tubo([[x, y + 0.004, zz - 0.012], [x + s * 0.004, y - L * 0.5, zz - 0.02], [x + s * 0.002, y - L, zz - 0.01]], 0.0016, f, { cabo: 1, curvo: true });
        P.tubo([[x, y + 0.004, zz + 0.012], [x + s * 0.004, y - L * 0.55, zz + 0.02], [x + s * 0.002, y - L - 0.02, zz + 0.012]], 0.0016, f, { cabo: 1, curvo: true });
        [[zz - 0.01, L], [zz + 0.012, L + 0.02]].forEach(([z2, l2]) => { P.caixa(0.008, 0.028, 0.006, x + s * 0.002, y - l2 - 0.014, z2, K.metal(0xb7bcc2, 0.3)); P.caixa(0.01, 0.018, 0.008, x + s * 0.002, y - l2 + 0.004, z2, f); });   /* jacarés */
      });
    });
    void c.g;
  }

  /* ═══════════════════════ ARMÁRIO MARROM (madeira, 2 folhas de vidro de correr) ═══════════════════════ */
  const DEF_MARROM = { util: () => 200.8, padrao: () => [40, 80, 120, 160], mat: 'madeira', base: 'piso de dentro, no nível dos trilhos' };
  function folhaCorrer(Q, K, mad, w, h, t) {
    const sw = 0.05, rw = 0.05, mw = 0.035, hp = (h - 2 * rw - 4 * mw) / 5, vidro = K.vidro(0xd8ece8, 0.22), baguete = K.madeira(0x5a3420);
    [-1, 1].forEach((s) => Q.caixa(sw, h, t, s * (w / 2 - sw / 2), h / 2, 0, mad));
    Q.caixa(w - 2 * sw, rw, t, 0, rw / 2, 0, mad); Q.caixa(w - 2 * sw, rw, t, 0, h - rw / 2, 0, mad);
    for (let i = 1; i <= 4; i++) { const y = rw + i * hp + (i - 1) * mw + mw / 2; Q.caixa(w - 2 * sw, mw, t, 0, y, 0, mad); }
    /* vidro fino recuado (num rebaixo do quadro, do lado de dentro) preso por baguetes */
    for (let i = 0; i < 5; i++) { const y = rw + i * (hp + mw) + hp / 2; Q.caixa(w - 2 * sw + 0.012, hp + 0.012, 0.003, 0, y, -t / 2 + 0.008, vidro);
      [[w - 2 * sw, 0.008, 0, y + hp / 2 - 0.004], [w - 2 * sw, 0.008, 0, y - hp / 2 + 0.004]].forEach(([bw, bh, bx, by]) => Q.caixa(bw, bh, 0.006, bx, by, -t / 2 + 0.003, baguete));
      [-1, 1].forEach((s) => Q.caixa(0.008, hp, 0.006, s * ((w - 2 * sw) / 2 - 0.004), y, -t / 2 + 0.003, baguete)); }
    /* puxadores embutidos de latão (concha para dentro), 4 parafusos de fenda, um em cada montante */
    const lat = K.metal(0xb08a3e, 0.35), concha = K.metal(0x6e5524, 0.5), yP = h * 0.5;
    [-1, 1].forEach((s) => { const x = s * (w / 2 - sw / 2); Q.caixa(0.03, 0.085, 0.0015, x, yP, t / 2 + 0.0007, lat); Q.caixa(0.018, 0.064, 0.0012, x, yP, t / 2 + 0.0011, concha, { r: 0.0005 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => parafusoFenda(Q, K, x + a * 0.0105, yP + b * 0.0355, t / 2 + 0.0014, 0.0022, (a * b) * 0.6)); });
  }
  function armarioMarrom(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, mad = K.madeira(c.cor || 0x5b3320), madC = K.madeira(0x8a6a4a), alu = K.metal(0xcfd3d6, 0.3);
    const y0 = 0.005, hBox = 0.095, yBand = y0 + hBox, hBand = 0.032, yOp = yBand + hBand, hTop = 0.034, hOp = H - yOp - hTop, ms = 0.043, t = 0.025;
    /* caixa de baixo (menor que o armário) sobre calços escondidos */
    P.caixa(W - 0.009, hBox, D - 0.002, 0, y0 + hBox / 2, -0.001, mad); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.04, y0, 0.04, sx * (W / 2 - 0.05), y0 / 2, sz * (D / 2 - 0.05), K.plastico(0x1d1d1d, 0.8)));
    /* faixa de baixo (3,2 cm, frente e laterais; em cima dela, na frente, a faixa de 7 cm com os 2 trilhos) e faixa de cima (3,4 cm) */
    P.caixa(W, hBand, 0.07, 0, yBand + hBand / 2, D / 2 - 0.035, mad); [-1, 1].forEach((s) => P.caixa(t, hBand, D - 0.07, s * (W / 2 - t / 2), yBand + hBand / 2, -0.035, mad));
    P.caixa(W, hTop, D, 0, H - hTop / 2, 0, mad);
    const zT1 = D / 2 - 0.016, zT2 = zT1 - 0.006 - 0.023;   /* trilhos de 6 × 6 mm, 2,3 cm entre eles */
    [zT1, zT2].forEach((zz) => P.caixa(W - 2 * ms, 0.006, 0.006, 0, yOp + 0.003, zz, alu));
    P.caixa(W - 2 * t, 0.012, D - 0.07 - 0.012, 0, yOp - 0.006, -0.035 - 0.006, madC);   /* piso de dentro (outra madeira) */
    P.caixa(W - 2 * t, H - yBand - hTop, 0.012, 0, yBand + (H - yBand - hTop) / 2, -D / 2 + 0.006, madC);   /* fundo */
    /* montantes da frente (4,3 cm) e laterais em "8" (montantes, travessas de cima, do meio e de baixo, almofadas rebaixadas) */
    [-1, 1].forEach((s) => {
      P.caixa(ms, hOp, t, s * (W / 2 - ms / 2), yOp + hOp / 2, D / 2 - t / 2, mad);
      const xL = s * (W / 2 - t / 2), sw2 = 0.05, rw2 = 0.06, zA = -D / 2 + sw2 / 2, zB = D / 2 - t - sw2 / 2;
      P.caixa(t, hOp, sw2, xL, yOp + hOp / 2, zA, mad); P.caixa(t, hOp, sw2, xL, yOp + hOp / 2, zB, mad);
      const zc = (zA + zB) / 2, lz = zB - zA - sw2, yMid = yOp + hOp / 2;
      [yOp + rw2 / 2, yMid, H - hTop - rw2 / 2].forEach((yy) => P.caixa(t, rw2, lz, xL, yy, zc, mad));
      [[yOp + rw2, yMid - rw2 / 2], [yMid + rw2 / 2, H - hTop - rw2]].forEach(([a, b]) => P.caixa(0.012, b - a, lz, s * (W / 2 - 0.006 - 0.008), (a + b) / 2, zc, mad));   /* almofadas */
    });
    /* estantes sobre sarrafos presos nas laterais de dentro */
    const xi0 = -W / 2 + t, xi1 = W / 2 - t, zi0 = -D / 2 + 0.012, zi1 = zT2 - 0.02;
    desenhar(P, K, o, DEF_MARROM, yOp, xi0, xi1, zi0, zi1, { cor: 0x6b4128, sarrafos: true });
    /* 2 folhas de correr: a da esquerda no trilho da frente, a da direita no de trás (sobrepõem no meio) */
    const wOp = W - 2 * ms, wF = Math.min(0.734, wOp / 2 + 0.03), hF = hOp - 0.004, curso = wOp - wF;
    [[zT1, -1, 0], [zT2, 1, 1]].forEach(([zz, lado, i]) => {
      const cx = lado * (wOp / 2 - wF / 2);
      P.sub(cx, yOp + 0.002, zz, { movel: { chave: 'folha:' + i, tipo: 'gaveta', curso: [-lado * curso, 0, 0], rotulos: ['correr a folha ' + (i ? 'da direita' : 'da esquerda'), 'fechar a folha'] } }, (Q) => folhaCorrer(Q, K, mad, wF, hF, t));
    });
  }

  /* ═══════════════════════ PIA DE INOX COM GABINETE DE MADEIRA (portas de veneziana) ═══════════════════════ */
  const DEF_PIA = { util: () => 60, padrao: () => [], mat: 'madeira', base: 'tábua de baixo do gabinete' };
  function folhaVeneziana(Q, K, mad, w, h, t, n, xc, yc) {
    const sw = 0.059, rw = 0.048; [-1, 1].forEach((s) => Q.caixa(sw, h, t, xc + s * (w / 2 - sw / 2), yc, 0, mad));
    Q.caixa(w - 2 * sw, rw, t, xc, yc + h / 2 - rw / 2, 0, mad); Q.caixa(w - 2 * sw, rw, t, xc, yc - h / 2 + rw / 2, 0, mad);
    const hv = h - 2 * rw, passo = hv / n; for (let i = 0; i < n; i++) Q.caixa(w - 2 * sw, 0.006, 0.038, xc, yc - hv / 2 + passo * (i + 0.5), 0, mad, { rx: 45 * RAD });   /* [363ª E] palhetas inclinadas para a FRENTE (a borda da frente mais baixa) */
  }
  function puxadorD(Q, K, x, y, z, alt) { const m = K.brilho(0x123a33); Q.tubo([[x, y + alt / 2 - 0.004, z], [x, y + alt / 2 - 0.004, z + 0.024], [x, y - alt / 2 + 0.004, z + 0.024], [x, y - alt / 2 + 0.004, z]], 0.0045, m); }
  function pia(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, inox = K.metal(0xcfd3d6, 0.24), inoxF = K.metal(0xb8bdc2, 0.3), mad = K.madeira(c.cor || 0x4a2c1d), madI = K.madeira(0x6a4a33, 'mdf');
    const e = 0.032, yTop = H, Wc = Math.min(W - 0.03, 1.164), Dc = Math.min(D - 0.02, 0.55), zc = -D / 2 + Dc / 2, zfC = zc + Dc / 2, hC = yTop - e;
    const tr = 0.102, ms = 0.089, hF = 0.547, yF1 = hC - tr, yF0 = yF1 - hF, rb = 0.039, yPl = yF0 - rb;
    /* gabinete: laterais, fundo, base, prateleira de baixo, travessa de cima, montantes e rodapé recuado (caixa de 114,5 cm) */
    [-1, 1].forEach((s) => P.caixa(0.02, hC - yPl, Dc, s * (Wc / 2 - 0.01), yPl + (hC - yPl) / 2, zc, mad));
    if (c.T && window.PiaKit363 && (c.obj || {}).sifao357 !== false) {   /* [363ª E] fundo com a abertura do sifão */
      const T = c.T, cxF = -W / 2 + 0.125 + 0.2 + 0.03, yF = (yTop - 0.13) - 0.045 - 0.2, shF = new T.Shape(); shF.moveTo(-(Wc - 0.04) / 2, yPl); shF.lineTo((Wc - 0.04) / 2, yPl); shF.lineTo((Wc - 0.04) / 2, hC); shF.lineTo(-(Wc - 0.04) / 2, hC); shF.closePath();
      const f = new T.Path(); f.absarc(cxF, yF, 0.045, 0, Math.PI * 2, true); shF.holes.push(f); P.extrudar(shF, 0.012, 0, 0, -D / 2 + 0.006, madI);
    } else P.caixa(Wc - 0.04, hC - yPl, 0.012, 0, yPl + (hC - yPl) / 2, -D / 2 + 0.006, madI); P.caixa(Wc - 0.04, 0.018, Dc - 0.02, 0, yF0 - 0.009, zc - 0.01, madI);
    P.caixa(Wc, tr, 0.022, 0, yF1 + tr / 2, zfC - 0.011, mad); [-1, 1].forEach((s) => P.caixa(ms, hF + rb, 0.022, s * (Wc / 2 - ms / 2), yPl + (hF + rb) / 2, zfC - 0.011, mad));
    P.caixa(Wc, rb, 0.022, 0, yPl + rb / 2, zfC - 0.011, mad); P.caixa(Math.min(1.145, Wc - 0.02), yPl, Dc - 0.03, 0, yPl / 2, zc - 0.01, mad);
    desenhar(P, K, o, DEF_PIA, yF0, -Wc / 2 + 0.02, Wc / 2 - 0.02, -D / 2 + 0.012, zfC - 0.03, { cor: 0x6a4a33 });
    /* [363ª E] "A cuba da pia tem quinas arredondadas. A parte de inox tem saliências nas extremidades […]. A parte atrás […] tem, após
       isso, uma parte que se projeta para trás (como uma dobra no metal) […]. Na parte de trás deve ter uma abertura para o sifão sanfonado
       (quando estiver habilitado), água deve poder correr de verdade, abrir e fechar a torneira. O 'ralo' da pia deve ter uma abertura
       verdadeira para a passagem da água." — tampo de inox com o recorte arredondado, cuba do kit (js/objetos/pias-363.js) com furo e
       válvula vazada, frisos nas bordas, espelho com a dobra para trás, torneira de parede com alavanca e água, sifão sanfonado oco. */
    const KIT = window.PiaKit363, T = c.T;
    const cw = 0.40, cd = 0.342, cp = 0.13, cx0 = -W / 2 + 0.125, cz1 = D / 2 - 0.115, cx = cx0 + cw / 2, cz = cz1 - cd / 2, t = 0.0012, zEsp = -D / 2 + 0.012;
    if (KIT && T) {
      const sh = new T.Shape(); sh.moveTo(-W / 2, zEsp); sh.lineTo(W / 2, zEsp); sh.lineTo(W / 2, D / 2); sh.lineTo(-W / 2, D / 2); sh.closePath();
      const fu = new T.Path(); KIT.perimetroRet(cw, cd, 0.04, 6).forEach((q, i) => (i ? fu.lineTo(cx + q.x, cz + q.z) : fu.moveTo(cx + q.x, cz + q.z))); fu.closePath(); sh.holes.push(fu);
      const gT = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 10 }); gT.rotateX(Math.PI / 2); P.add(gT, inox, 0, yTop, 0);
      P.caixa(W, e, t, 0, yTop - e / 2, D / 2 - t / 2, inox); [-1, 1].forEach((s) => P.caixa(t, e, D - 0.012, s * (W / 2 - t / 2), yTop - e / 2, 0.006, inox));   /* abas */
      [[0, D / 2 - 0.012, W - 0.03, 0], [-W / 2 + 0.012, 0.006 + 0.006, D - 0.04, Math.PI / 2], [W / 2 - 0.012, 0.012, D - 0.04, Math.PI / 2]].forEach(([x, z, L, ry]) => {
        const g = new T.CylinderGeometry(0.004, 0.004, L, 10, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); P.add(g, inox, x, yTop, z, { ry });   /* frisos (saliências) */
      });
      /* [378ª] quadro de madeira entre o gabinete e o inox (o tampo ficava 3 cm acima do móvel, sem apoio) */
      P.caixa(Wc, e - t, 0.022, 0, hC + (e - t) / 2, zfC - 0.011, madI, { semArred: true }); P.caixa(Wc, e - t, 0.022, 0, hC + (e - t) / 2, -D / 2 + 0.024, madI, { semArred: true }); [-1, 1].forEach((s) => P.caixa(0.022, e - t, Dc - 0.058, s * (Wc / 2 - 0.011), hC + (e - t) / 2, zc + 0.006, madI, { semArred: true }));
      P.caixa(W, 0.04, t, 0, yTop + 0.02, zEsp + t / 2, inox); P.caixa(W, t, 0.012, 0, yTop + 0.04 - t / 2, zEsp - 0.006, inox);   /* espelho + dobra para trás */
      const cb = KIT.cubaRet(P, { cx, cz, w: cw, d: cd, r: 0.04, prof: cp, rb: 0.025, rF: 0.021, esp: 0.0012, yTopo: yTop }, inoxF);
      const yV = KIT.valvula(P, K, cx, cb.yFundo, cz, cb.rF, { hCorpo: 0.045 });
      let rota = null;
      if (o.sifao357 !== false) {   /* sanfonado da válvula até a abertura do fundo do gabinete e dali para o esgoto da parede */
        rota = [[cx, yV + 0.003, cz], [cx, yV - 0.09, cz + 0.01], [cx + 0.02, yV - 0.2, cz - 0.06], [cx + 0.03, yV - 0.2, -D / 2 + 0.09], [cx + 0.03, yV - 0.2, -D / 2 + 0.01], [cx + 0.03, yV - 0.2, -D / 2 - 0.03]];
        P.add(KIT.sanfonado(T, rota, 0.019, 0.011), KIT.matSanfona(T), 0, 0, 0);
      }
      if (o.torneira357 !== false) {
        const boca = KIT.torneira(P, K, { x: cx, y: yTop + 0.22, z: -D / 2, tipo: 'parede', dirZ: 1, alcance: cz - (-D / 2) - 0.02 });
        KIT.agua(P, { boca, yFundo: cb.yFundo, cx, cz, rx: cw / 2 - 0.03, rz: cd / 2 - 0.03, rF: cb.rF, cano: rota, rCano: 0.01 });
      }
      P._fundoFuro357 = o.sifao357 !== false ? { x: cx + 0.03, y: yV - 0.2, r: 0.045 } : null;
    }
    /* 2 folhas de veneziana (15 palhetas), dobradiças contínuas de latão nas bordas de fora, puxadores "D" junto do meio */
    const wOp = Wc - 2 * ms, wF = Math.min(0.489, wOp / 2 - 0.003), n = Math.max(4, Math.round(o.palhetas357 || 15)), lat = K.metal(0xb08a3e, 0.35);
    [-1, 1].forEach((s) => {
      const xh = s * (wOp / 2), ang = s < 0 ? -100 * RAD : 100 * RAD;
      P.sub(xh, 0, zfC, { movel: { chave: 'porta:' + (s < 0 ? 0 : 1), tipo: 'porta', eixo: 'y', angulo: ang, rotulos: ['abrir a porta', 'fechar a porta'] } }, (Q) => {
        const xc = -s * (wF / 2 + 0.002), yc = yF0 + hF / 2; folhaVeneziana(Q, K, mad, wF, hF, 0.022, n, xc, yc);
        Q.cil(0.003, 0.003, hF, 0, yc, 0.011, lat, { seg: 8 });
        puxadorD(Q, K, -s * (wF - 0.03), yF1 - 0.088 - 0.036, 0.011, 0.072);
      });
    });
  }

  /* ═══════════════════════ CARRINHO AUXILIAR (bancada móvel) — laboratório e outros tipos ═══════════════════════ */
  /** cantoneira "L" (abas a × a, espessura e) ao longo de um eixo; cantos = de que lado ficam as duas abas (sinais) */
  function cantoneira(P, mat, eixo, comp, x, y, z, sa, sb, a, e) {
    a = a || 0.031; e = e || 0.003;
    if (eixo === 'y') { P.caixa(a, comp, e, x + sa * a / 2, y, z + sb * e / 2, mat); P.caixa(e, comp, a, x + sa * e / 2, y, z + sb * a / 2, mat); }
    else if (eixo === 'x') { P.caixa(comp, a, e, x, y + sa * a / 2, z + sb * e / 2, mat); P.caixa(comp, e, a, x, y + sa * e / 2, z + sb * a / 2, mat); }
    else { P.caixa(e, a, comp, x + sb * e / 2, y + sa * a / 2, z, mat); P.caixa(a, e, comp, x + sb * a / 2, y + sa * e / 2, z, mat); }
  }
  function parafusoSext(P, K, x, y, z, eixo, s) { const m = K.metal(0x8f9499, 0.35), o = { seg: 6 }; if (eixo === 'z') P.cilDeitado(0.0065, 0.005, 'z', x, y, z + s * 0.0025, m, o); else P.cilDeitado(0.0065, 0.005, 'x', x + s * 0.0025, y, z, m, o); }
  /* [376ª] rodízio com o garfo giratório (eixo atrás do pino) e a roda soltos, para girarem de verdade: js/objetos/carrinhos-376.js */
  const rodizio = (P, K, x, z, h, giratorio, i) => window.Carrinhos376.rodizio(P, K, x, z, h, giratorio, i);
  function tomadaPlaca(P, K, x, y, z, s) {   /* placa 2P+T no lado (face para s·x) */
    const mf = K.plastico(0xe9e4cf, 0.55), esc = K.plastico(0x2c2a26, 0.8);
    P.caixa(0.002, 0.07, 0.11, x + s * 0.001, y, z, mf, { r: 0.0008 }); P.cilDeitado(0.019, 0.004, 'x', x + s * 0.003, y, z, mf, { seg: 20 });
    [-1, 1].forEach((k) => P.caixa(0.001, 0.009, 0.0025, x + s * 0.0052, y + 0.002, z + k * 0.0065, esc)); P.cilDeitado(0.0022, 0.001, 'x', x + s * 0.0052, y - 0.009, z, esc, { seg: 8 });
  }
  function carrinhoLab(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, aco = K.pintado(c.cor || 0x97a39a), tab = K.madeira(0xc28a52), tabE = K.madeira(0x7a4b26, 'mdf'), hr = 0.125;
    const x1 = W / 2, z1 = D / 2, yB = hr + 0.004, yT = H, yMeio = H - 0.288;
    /* 4 montantes em "L" (abas para fora) */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cantoneira(P, aco, 'y', yT - yB, sx * x1 - sx * 0.0, (yT + yB) / 2, sz * z1, -sx, -sz));
    /* quadro de cima: cantoneiras com a aba de pé para fora e a de deitar para dentro (a tábua de 1,2 cm assenta nelas, rente ao topo) */
    [-1, 1].forEach((sz) => cantoneira(P, aco, 'x', W, 0, yT, sz * z1, -1, -sz)); [-1, 1].forEach((sx) => cantoneira(P, aco, 'z', D - 0.006, sx * x1, yT, 0, -1, -sx));
    P.caixa(W - 0.012, 0.012, D - 0.012, 0, yT - 0.009, 0, tab);
    /* travessas do meio nas laterais (3,8 cm, a 28,8 cm do topo) + tábua do meio */
    [-1, 1].forEach((sx) => cantoneira(P, aco, 'z', D - 0.006, sx * x1, yMeio, 0, -1, -sx, 0.038)); P.caixa(W - 0.012, 0.012, D - 0.03, 0, yMeio + 0.006 - 0.003, 0.0, tab);
    /* quadro de baixo + travessa do meio (frente-trás) + tábua de baixo */
    [-1, 1].forEach((sz) => cantoneira(P, aco, 'x', W, 0, yB + 0.031, sz * z1, -1, -sz)); [-1, 1].forEach((sx) => cantoneira(P, aco, 'z', D - 0.006, sx * x1, yB + 0.031, 0, -1, -sx)); cantoneira(P, aco, 'z', D - 0.006, 0, yB + 0.031, 0, -1, 1);
    P.caixa(W - 0.012, 0.012, D - 0.012, 0, yB + 0.031 - 0.003 + 0.006, 0, tabE);
    /* mãos-francesas: 4 (2 na frente, 2 atrás), em triângulo com o topo e os montantes; parafusos sextavados */
    [-1, 1].forEach((sz) => [-1, 1].forEach((sx) => { const a = [sx * (x1 - 0.004), yT - 0.2, sz * (z1 + 0.0015)], b = [sx * (x1 - 0.2), yT - 0.012, sz * (z1 + 0.0015)], L = Math.hypot(a[0] - b[0], a[1] - b[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      P.caixa(L, 0.031, 0.003, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], aco, { rz: ang }); parafusoSext(P, K, a[0] - sx * 0.012, a[1] + 0.01, a[2], 'z', sz); parafusoSext(P, K, b[0] + sx * 0.012, b[1] - 0.008, a[2], 'z', sz);
      parafusoSext(P, K, sx * (x1 - 0.015), yT - 0.015, sz * (z1 + 0.0015), 'z', sz); parafusoSext(P, K, sx * (x1 - 0.015), yMeio - 0.02, sz * (z1 + 0.0015), 'z', sz); parafusoSext(P, K, sx * (x1 - 0.015), yB + 0.016, sz * (z1 + 0.0015), 'z', sz); }));
    /* rodízios (2 fixos + 2 giratórios) */
    [[-1, -1, true], [1, -1, true], [-1, 1, false], [1, 1, false]].forEach(([sx, sz, g], i) => rodizio(P, K, sx * (x1 - 0.045), sz * (z1 - 0.04), hr, g, i));
    /* tomadas na lateral (opcional): tábua de 9,8 cm, caixa de aço de 2 cm atrás, 4 tomadas, disjuntor, cabo e o gancho de 6 mm */
    if (o.tomadas357 !== false) {
      const s = 1, xL = x1 + 0.0035, yc = yT - 0.03 - 0.049, mb = K.madeira(0x8b4f22);
      P.caixa(0.02, 0.09, D - 0.06, x1 - 0.012, yc, 0, aco); P.caixa(0.016, 0.098, D - 0.03, xL + 0.008, yc, 0, mb);
      [-0.2, -0.07, 0.07, 0.2].map((f) => f * (D / 0.602)).forEach((zz) => tomadaPlaca(P, K, xL + 0.016, yc, zz, s));
      P.caixa(0.04, 0.05, 0.02, x1 - 0.01, yc - 0.075, -z1 + 0.06, K.plastico(0x202225, 0.5)); P.caixa(0.012, 0.012, 0.006, x1 + 0.006, yc - 0.075, -z1 + 0.06, K.plastico(0x111111, 0.4));   /* disjuntor (liga/desliga) */
      P.tubo([[xL + 0.016, yc + 0.03, 0], [xL + 0.05, yc + 0.03, 0], [xL + 0.05, yc - 0.01, 0]], 0.003, K.metal(0x9ea3a8, 0.4));   /* gancho */
      const cab = K.plastico(0x111111, 0.6); for (let k = 0; k < 4; k++) P.toro(0.075 + k * 0.004, 0.0035, xL + 0.052, yc - 0.085 + k * 0.003, 0.0, cab, { seg: 24, segT: 6, ry: Math.PI / 2 });
      P.tubo([[x1 - 0.01, yc - 0.075, -z1 + 0.06], [x1 + 0.03, yc - 0.12, -z1 + 0.1], [xL + 0.05, yc - 0.15, -0.05]], 0.0035, cab, { cabo: 1, curvo: true });
    }
  }
  function carrinhoInox(P, c) {   /* carrinho auxiliar de inox 2 bandejas (cozinha/hospital): tubos redondos, bandejas com borda, rodízios giratórios */
    const { K, W, H, D } = c, inox = K.metal(0xcfd3d6, 0.22), hr = 0.1, r = 0.0125;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => { P.cil(r, r, H - hr, sx * (W / 2 - r), hr + (H - hr) / 2, sz * (D / 2 - r), inox); rodizio(P, K, sx * (W / 2 - r), sz * (D / 2 - r), hr, true, i); });
    [H - 0.02, hr + 0.2].forEach((y) => { P.caixa(W - 0.01, 0.0012, D - 0.01, 0, y, 0, inox); [-1, 1].forEach((s) => { P.caixa(W - 0.01, 0.025, 0.0012, 0, y + 0.0125, s * (D / 2 - 0.005), inox); P.caixa(0.0012, 0.025, D - 0.01, s * (W / 2 - 0.005), y + 0.0125, 0, inox); }); });
    P.tubo([[-W / 2 + 0.03, H - 0.05, -D / 2 + 0.05], [-W / 2 - 0.05, H - 0.05, -D / 2 + 0.05], [-W / 2 - 0.05, H - 0.05, D / 2 - 0.05], [-W / 2 + 0.03, H - 0.05, D / 2 - 0.05]], 0.011, inox);   /* alça */
  }
  function carrinhoUtilitario(P, c) {   /* carrinho utilitário de plástico 3 bandejas fundas (oficina/limpeza) */
    const { K, W, H, D } = c, pl = K.plastico(c.cor || 0x1f2a36, 0.7), hr = 0.1;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => { P.cil(0.018, 0.018, H - hr, sx * (W / 2 - 0.03), hr + (H - hr) / 2, sz * (D / 2 - 0.03), pl, { seg: 10 }); rodizio(P, K, sx * (W / 2 - 0.03), sz * (D / 2 - 0.03), hr, true, i); });
    [hr + 0.05, hr + (H - hr) * 0.48, H - 0.05].forEach((y) => { P.caixa(W, 0.01, D, 0, y - 0.045, 0, pl); [-1, 1].forEach((s) => { P.caixa(W, 0.05, 0.01, 0, y - 0.02, s * (D / 2 - 0.005), pl); P.caixa(0.01, 0.05, D, s * (W / 2 - 0.005), y - 0.02, 0, pl); }); });
    P.caixa(0.03, 0.03, D * 0.8, -W / 2 - 0.02, H - 0.03, 0, pl);   /* pega */
  }
  function carrinhoFerramentas(P, c) {   /* carrinho de ferramentas com 3 gavetas e tampo com borda (oficina) */
    const { K, W, H, D } = c, ch = K.pintado(c.cor || 0xc62828), esc = K.plastico(0x1d1e20, 0.6), hr = 0.11, hc = H - hr - 0.03;
    P.caixa(W, hc, D, 0, hr + hc / 2, 0, ch, { r: 0.004 }); P.caixa(W, 0.03, D, 0, H - 0.015, 0, esc); [-1, 1].forEach((s) => P.caixa(W, 0.025, 0.004, 0, H + 0.0125, s * (D / 2 - 0.002), ch));
    for (let i = 0; i < 3; i++) { const hg = hc / 3, y = hr + hg * (i + 0.5); P.sub(0, 0, 0, { movel: { chave: 'gaveta:' + i, tipo: 'gaveta', curso: [0, 0, D * 0.7], rotulos: ['abrir a gaveta', 'fechar a gaveta'] } }, (Q) => { Q.caixa(W - 0.02, hg - 0.008, 0.01, 0, y, D / 2 + 0.005, ch); Q.caixa(W * 0.6, 0.012, 0.016, 0, y + hg * 0.25, D / 2 + 0.016, K.cromo()); const gv = K.pintado(0x4a4d52), pg = D - 0.02, zg = 0.01, hb = hg - 0.03, yb = y - hb / 2; Q.caixa(W - 0.04, 0.004, pg, 0, yb + 0.002, zg, gv); [-1, 1].forEach((s) => Q.caixa(0.004, hb, pg, s * (W / 2 - 0.022), y, zg, gv)); Q.caixa(W - 0.04, hb, 0.004, 0, y, zg - pg / 2 + 0.002, gv); [[-0.24, 0xc62828], [-0.12, 0xf59e0b], [0, 0x1d4ed8], [0.13, 0x9ca3af], [0.24, 0x16a34a]].forEach(([fx, cr], k) => { Q.cilDeitado(0.011, 0.1, 'z', fx * W, yb + 0.016, 0.03 + (k % 2) * 0.05, K.plastico(cr, 0.4), { seg: 8 }); Q.cilDeitado(0.004, 0.12, 'z', fx * W, yb + 0.016, -0.08 + (k % 2) * 0.05, K.cromo(), { seg: 6 }); }); }); }   /* [378ª] gaveta aberta em cima, presa na frente e com ferramentas (era um bloco solto dentro do carrinho) */
    [[-1, -1, false], [1, -1, false], [-1, 1, true], [1, 1, true]].forEach(([sx, sz, g], i) => rodizio(P, K, sx * (W / 2 - 0.05), sz * (D / 2 - 0.05), hr, g, i));
  }
  function carrinhoAudiovisual(P, c) {   /* carrinho de audiovisual (escolar): aço, 3 prateleiras de bordas viradas, alça e régua de tomadas */
    const { K, W, H, D } = c, ac = K.pintado(c.cor || 0x2f3338), hr = 0.1;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => { P.caixa(0.025, H - hr, 0.025, sx * (W / 2 - 0.0125), hr + (H - hr) / 2, sz * (D / 2 - 0.0125), ac); rodizio(P, K, sx * (W / 2 - 0.04), sz * (D / 2 - 0.04), hr, true, i); });
    [hr + 0.06, hr + (H - hr) * 0.5, H - 0.012].forEach((y) => { P.caixa(W, 0.0015, D, 0, y, 0, ac); [-1, 1].forEach((s) => P.caixa(W, 0.03, 0.0015, 0, y - 0.015, s * D / 2, ac)); });
    P.caixa(0.05, 0.35, 0.03, W / 2 - 0.02, H - 0.25, -D / 2 + 0.03, K.plastico(0x18191b)); for (let i = 0; i < 4; i++) P.caixa(0.002, 0.03, 0.02, W / 2 + 0.006, H - 0.12 - i * 0.07, -D / 2 + 0.03, K.plastico(0xeeeeee));
  }

  /* ═══════════════════════ ESCADA DE JACÓ (caixa de madeira com vidros; arco que sobe entre os 2 fios) ═══════════════════════ */
  function escadaJaco(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, mad = K.madeira(c.cor || 0xb46a2c), madF = K.madeira(0xd6a26a, 'mdf'), vidro = K.vidro(0xe2f0f0, 0.18), pe = 0.03, et = 0.023, el = 0.021;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.016, 0.016, pe, sx * (W / 2 - 0.035), pe / 2, sz * (D / 2 - 0.035), K.plastico(0xf0eee6, 0.6), { seg: 14 }));
    P.caixa(W, el, D, 0, pe + el / 2, 0, mad);   /* tábua de baixo */
    const ys0 = pe + el, ys1 = H - et; [-1, 1].forEach((s) => P.caixa(el, ys1 - ys0, D, s * (W / 2 - el / 2), (ys0 + ys1) / 2, 0, mad));   /* laterais (alinhadas atrás, projetadas para a frente) */
    P.caixa(W - 2 * el, ys1 - ys0, 0.006, 0, (ys0 + ys1) / 2, -D / 2 + 0.003, madF);   /* fundo */
    P.caixa(W - 2 * el + 0.012, ys1 - ys0 - 0.004, 0.004, 0, (ys0 + ys1) / 2, D / 2 - 0.014, vidro);   /* vidro da frente nos rasgos das laterais */
    /* tampo: contorno de fora (4,7 cm) + de dentro (1 cm) rentes, vidro no meio */
    const zt = 0, b1 = 0.047, b2 = 0.01, yt = H - et / 2;
    P.caixa(W, et, b1, 0, yt, D / 2 - b1 / 2, mad); P.caixa(W, et, b1, 0, yt, -D / 2 + b1 / 2, mad); [-1, 1].forEach((s) => P.caixa(b1, et, D - 2 * b1, s * (W / 2 - b1 / 2), yt, zt, mad));
    const wi = W - 2 * b1, di = D - 2 * b1; P.caixa(wi, et * 0.8, b2, 0, yt - et * 0.1, di / 2 - b2 / 2, madF); P.caixa(wi, et * 0.8, b2, 0, yt - et * 0.1, -di / 2 + b2 / 2, madF); [-1, 1].forEach((s) => P.caixa(b2, et * 0.8, di - 2 * b2, s * (wi / 2 - b2 / 2), yt - et * 0.1, 0, madF));
    P.caixa(wi - 2 * b2 + 0.006, 0.004, di - 2 * b2 + 0.006, 0, H - et + 0.006, 0, vidro);
    /* pegadores nas laterais: 12,9 × 3,2 cm, a 6,2 cm da frente e 55,5 cm do chão */
    const al = K.metal(0x9aa3a8, 0.45); [-1, 1].forEach((s) => { const x = s * W / 2, zc = D / 2 - 0.062 - 0.0645, y = Math.min(H - 0.1, 0.555); P.tubo([[x, y, zc - 0.058], [x + s * 0.032, y - 0.006, zc - 0.045], [x + s * 0.032, y - 0.006, zc + 0.045], [x, y, zc + 0.058]], 0.005, al, { curvo: true }); [-1, 1].forEach((k) => P.caixa(0.003, 0.022, 0.018, x + s * 0.0015, y, zc + k * 0.056, al)); });
    /* dentro: transformador de alta tensão (caixa cinza com fitas), isoladores de porcelana nas pontas e os 2 fios (eletrodos) em "V" */
    const yb = ys0, tr = K.pintado(0x9fb3ad), por = K.brilho(0x3a2418);
    P.caixa(W * 0.72, 0.008, D * 0.7, 0, yb + 0.004, 0, K.pintado(0x5b4a3a));
    P.caixa(0.22, 0.1, 0.12, 0, yb + 0.058, 0, tr, { r: 0.006 }); [-0.06, 0.06].forEach((xx) => P.caixa(0.022, 0.102, 0.122, xx, yb + 0.058, 0, K.plastico(0xc8a24a, 0.6)));
    [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) P.cilDeitado(0.022 - (i % 2) * 0.004, 0.009, 'x', s * (0.115 + i * 0.01), yb + 0.07, 0, por, { seg: 14 }); P.cilDeitado(0.004, 0.02, 'x', s * 0.165, yb + 0.07, 0, K.metal(0xc9ced3, 0.3)); });
    const fio = K.metal(0xd8dde2, 0.28), yE0 = yb + 0.16, yE1 = H - et - 0.06, g0 = 0.012, g1 = Math.min(W / 2 - el - 0.04, 0.09);
    [-1, 1].forEach((s) => P.tubo([[s * 0.175, yb + 0.07, 0], [s * 0.19, yb + 0.1, 0], [s * g0, yE0 - 0.02, 0], [s * g0, yE0, 0], [s * g1, yE1, 0]], 0.0018, fio, { cabo: 1 }));
    /* interruptor (frente da tábua de baixo) — E ou 2 cliques liga/desliga */
    P.sub(W / 2 - 0.06, pe + el / 2, D / 2 + 0.002, { movel: { chave: 'liga', tipo: 'porta', eixo: 'x', angulo: 30 * RAD, rotulos: ['ligar a Escada de Jacó', 'desligar a Escada de Jacó'] } }, (Q) => { Q.caixa(0.02, 0.012, 0.008, 0, 0, 0.002, K.plastico(0xc62828, 0.4)); });
    P.caixa(0.03, 0.02, 0.003, W / 2 - 0.06, pe + el / 2, D / 2 + 0.0005, K.plastico(0x1a1a1a, 0.6));
    /* o arco (montado em depoisJaco) */
    c.jaco357 = { yE0, yE1, g0, g1 };
  }
  const JACOS = new Set();
  function depoisJaco(g, ctx) {
    const T = (ctx && ctx.T) || (window.View3D && View3D._engine && View3D._engine.THREE) || window.THREE; if (!T) return;
    let liga = null; g.traverse((x) => { if (x.userData && x.userData.odMovel && x.userData.odMovel.chave === 'liga') liga = x; });
    const j = (ctx && ctx.jaco357) || { yE0: 0.21, yE1: 1.0, g0: 0.012, g1: 0.09 }; if (!liga) return;
    const N = 14, pos = new Float32Array(N * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.LineBasicMaterial({ color: 0xd9c8ff, transparent: true, opacity: 0.95, depthWrite: false }); const lin = new T.Line(geo, mat); lin.frustumCulled = false; lin.visible = false; lin.userData.semColisao = true; lin.userData.parte = 'arco357';
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const gg = cv.getContext('2d'); const rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(235,225,255,1)'); rg.addColorStop(0.3, 'rgba(160,130,255,0.6)'); rg.addColorStop(1, 'rgba(120,90,255,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.visible = false; sp.userData.semColisao = true;
    g.add(lin); g.add(sp); JACOS.add({ g, liga, lin, sp, pos, j, h: 0, pausa: 0 }); gancho();
  }
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._jaco357) { if (!E || !E.porQuadro) setTimeout(gancho, 500); return; } E._jaco357 = true;
    E.porQuadro.push((dt) => {
      if (!JACOS.size) return; dt = Math.min(dt || 0.016, 0.1);
      JACOS.forEach((A) => {
        let p = A.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { JACOS.delete(A); return; }
        const on = (A.liga.userData.odMovel.k || 0) > 0.5; A.lin.visible = A.sp.visible = false; if (!on) { A.h = 0; return; }
        if (A.pausa > 0) { A.pausa -= dt; return; }
        A.h += dt * (0.45 + A.h * 0.9); if (A.h >= 1) { A.h = 0; A.pausa = 0.12; return; }   /* sobe acelerando (o ar quente sobe e o arco alonga) e rompe no topo */
        const j = A.j, y = j.yE0 + (j.yE1 - j.yE0) * A.h, gx = j.g0 + (j.g1 - j.g0) * A.h, N = A.pos.length / 3;
        for (let i = 0; i < N; i++) { const f = i / (N - 1), x = -gx + 2 * gx * f, cur = Math.sin(f * Math.PI) * (0.012 + 0.05 * A.h); A.pos[i * 3] = x; A.pos[i * 3 + 1] = y + cur + (i > 0 && i < N - 1 ? (Math.random() - 0.5) * 0.006 : 0); A.pos[i * 3 + 2] = (i > 0 && i < N - 1 ? (Math.random() - 0.5) * 0.008 : 0); }
        A.lin.geometry.attributes.position.needsUpdate = true; A.lin.visible = true; A.sp.visible = true; A.sp.position.set(0, y + 0.01 + 0.04 * A.h, 0); const s = 0.06 + 0.1 * A.h + Math.random() * 0.02; A.sp.scale.set(s * 2, s, 1); A.lin.material.opacity = 0.75 + Math.random() * 0.25;
      });
    });
  }

  /* ═══════════════════════ MESA MARROM DE LABORATÓRIO (383,1 × 71,5 cm, cavaletes em "H") ═══════════════════════ */
  function mesaLab(P, c) {
    const { K, T, W, H, D, obj } = c, o = obj || {}, mad = K.madeira(c.cor || 0x3b2418), tampo = K.plastico(0xefeee9, 0.45), ab = Object.assign({ frente: true, tras: false, esquerda: true, direita: true }, o.abas357 || {});
    const ha = 0.06, ea = 0.025, et = 0.025, yT = H, yU = H - et;
    /* abas (hastes de borda de 6 cm) removíveis; o tampo branco de 2,5 cm fica rente a elas por cima */
    const zF = D / 2 - (ab.frente ? ea : 0), zB = -D / 2 + (ab.tras ? ea : 0), xE = -W / 2 + (ab.esquerda ? ea : 0), xD = W / 2 - (ab.direita ? ea : 0);
    P.caixa(xD - xE, et, zF - zB, (xE + xD) / 2, yT - et / 2, (zF + zB) / 2, tampo);
    if (ab.frente) P.caixa(W, ha, ea, 0, yT - ha / 2, D / 2 - ea / 2, mad); if (ab.tras) P.caixa(W, ha, ea, 0, yT - ha / 2, -D / 2 + ea / 2, mad);
    if (ab.esquerda) P.caixa(ea, ha, zF - zB, -W / 2 + ea / 2, yT - ha / 2, (zF + zB) / 2, mad); if (ab.direita) P.caixa(ea, ha, zF - zB, W / 2 - ea / 2, yT - ha / 2, (zF + zB) / 2, mad);
    /* vigas por baixo: 2 de 8 × 3 cm (simétricas ao centro), 1 de 3,5 × 3 cm encostada na aba da frente, 6,8 cm entre elas */
    const zfi = D / 2 - ea, z35 = zfi - 0.0175, z8 = zfi - 0.035 - 0.068 - 0.04;
    P.caixa(xD - xE, 0.03, 0.035, (xE + xD) / 2, yU - 0.015, z35, mad); [z8, -z8].forEach((zz) => P.caixa(xD - xE, 0.03, 0.08, (xE + xD) / 2, yU - 0.015, zz, mad));
    /* cavaletes em "H": travessa de cima (65 cm), 2 pernas (74 cm, 49,3 cm de vão), travessa do "H" (topo a 31,9 cm), mãos-francesas triangulares e pés de 49,4 cm */
    const n = cl(Math.round(o.cavaletes357 || 3), 2, 6), xs = []; for (let i = 0; i < n; i++) xs.push(-W / 2 + 0.45 + (W - 0.9) * i / (n - 1));
    const yC1 = yU - 0.03, yC0 = yC1 - 0.029, hp = 0.059, zp = 0.493 / 2 + 0.0145, yH1 = 0.319, yH0 = yH1 - 0.058;
    const tri = new T.Shape(); tri.moveTo(0, 0); tri.lineTo(0.105, 0); tri.lineTo(0, 0.093); tri.lineTo(0, 0);
    const peSh = new T.Shape(), Lp = 0.494, rr = 0.03; peSh.moveTo(-Lp / 2, 0); peSh.lineTo(Lp / 2, 0); peSh.lineTo(Lp / 2, hp - rr); peSh.quadraticCurveTo(Lp / 2, hp, Lp / 2 - rr, hp); peSh.lineTo(-Lp / 2 + rr, hp); peSh.quadraticCurveTo(-Lp / 2, hp, -Lp / 2, hp - rr); peSh.lineTo(-Lp / 2, 0);
    xs.forEach((x) => {
      P.caixa(0.058, 0.029, 0.65, x, (yC0 + yC1) / 2, 0, mad);
      [-1, 1].forEach((s) => { P.caixa(0.058, yC0 - hp, 0.029, x, (hp + yC0) / 2, s * zp, mad); P.extrudar(peSh, 0.045, x, 0, s * zp, mad); });
      P.caixa(0.029, yH1 - yH0, 2 * zp - 0.029, x, (yH0 + yH1) / 2, 0, mad);
      [-1, 1].forEach((s) => P.extrudar(tri, 0.029, x, yH1, s * (zp - 0.0145), mad, { ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 }));
    });
  }

  /* ═══════════════════════ painéis próprios ═══════════════════════ */
  const sec = (t, h) => '<div class="map-panel-section lm357"><div class="map-panel-section-title">' + t + '</div>' + h + '</div>';
  const chk = (k, rot, on) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-lm="' + k + '" style="width:auto"' + (on ? ' checked' : '') + '><span>' + rot + '</span></label>';
  const sel = (k, rot, v, ops) => '<label class="map-panel-field"><span>' + rot + '</span><select data-lm="' + k + '">' + ops.map(([a, b]) => '<option value="' + a + '"' + (a === v ? ' selected' : '') + '>' + b + '</option>').join('') + '</select></label>';
  const nume = (k, rot, v, a, b) => '<label class="map-panel-field"><span>' + rot + '</span><input type="number" data-lm="' + k + '" min="' + a + '" max="' + b + '" step="1" value="' + v + '"></label>';
  function ligarLm(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.lm357 [data-lm]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.lm;
      if (k.indexOf('aba:') === 0) { const a = Object.assign({ frente: true, tras: false, esquerda: true, direita: true }, obj.abas357 || {}); a[k.slice(4)] = el.checked; salvar({ abas357: a }); return; }
      if (el.type === 'checkbox') salvar({ [k]: el.checked ? undefined : false }); else if (el.type === 'number') salvar({ [k]: num(el.value, undefined) }); else salvar({ [k]: el.value });
    }));
  }
  const H_E = '<div style="font-size:11.5px;opacity:.75">No Ver em 3D: E ou 2 cliques abre/fecha (ou corre) a parte que está na mira.</div>';
  const painelAzul = (o) => sec('🗄️ Armário azul', chk('logo357', 'Logo (marca fictícia) na porta de cima', o.logo357 !== false) + chk('chave357', 'Chave na fechadura de cima', o.chave357 !== false)
    + sel('haste357', 'Haste lateral para pendurar', o.haste357 || 'direita', [['direita', 'À direita'], ['esquerda', 'À esquerda'], ['ambas', 'Nas duas laterais'], ['nenhuma', 'Sem haste']]) + chk('fios357', 'Fios com jacarés pendurados na haste', o.fios357 !== false) + H_E);
  const painelPia = (o) => sec('🚰 Pia', chk('torneira357', 'Torneira de parede', o.torneira357 !== false) + chk('sifao357', 'Sifão embaixo da cuba', o.sifao357 !== false) + nume('palhetas357', 'Palhetas de veneziana por folha', o.palhetas357 || 15, 4, 30) + H_E);
  const painelCarrinho = (o) => (o.modelo || 'laboratorio') === 'laboratorio' ? sec('🛒 Carrinho', chk('tomadas357', 'Tomadas na lateral (com o cabo e o gancho)', o.tomadas357 !== false)) : '';
  const painelJaco = () => sec('⚡ Escada de Jacó', '<div style="font-size:11.5px;opacity:.8">No Ver em 3D: E ou 2 cliques no interruptor vermelho liga/desliga; o arco sobe entre os 2 fios e rompe no topo. </div><button type="button" class="btn secondary sm" data-estudo357="escada-jaco-357" style="width:100%;margin-top:6px">🔬 Modo estudo</button>');
  const painelMesa = (o) => { const a = Object.assign({ frente: true, tras: false, esquerda: true, direita: true }, o.abas357 || {}); return sec('🪵 Mesa de laboratório', '<div style="font-size:12px;margin-bottom:2px">Abas (hastes de borda de 6 cm):</div>' + chk('aba:frente', 'Frente', a.frente) + chk('aba:tras', 'Atrás', a.tras) + chk('aba:esquerda', 'Esquerda', a.esquerda) + chk('aba:direita', 'Direita', a.direita) + nume('cavaletes357', 'Cavaletes em "H"', o.cavaletes357 || 3, 2, 6)); };
  const comEst = (f) => (o) => (f ? f(o) : '') + painel(o);
  const ligaEst = (panel, obj, ctx, salvar) => { ligarLm(panel, obj, ctx, salvar); ligar(panel, obj, ctx, salvar); };

  /** [376ª] "colocar/retirar objetos das suas estantes": alturas de apoio de cada carrinho (proporcionais à altura do objeto) */
  const apCar = (L) => (o) => { const w = (+o.largura || 0.8) / 2 - 0.02, d = (+o.profundidade || 0.5) / 2 - 0.02, m = window.ObjDet && ObjDet.REG['carrinho-auxiliar-357'], h0 = (m && (m.modelos[ObjDet.modeloDe(o)] || {}).h) || 0.9, k = (+o.altura || h0) / h0; return L.map(([a, r, y]) => ({ k: a, rotulo: r, y: y * k, x0: -w, x1: w, z0: -d, z1: d })); };

  /* ═══════════════════════ registro ═══════════════════════ */
  function registrar() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['armario-azul-357']) return true;
    DEFS['armario-azul-357|*'] = DEF_AZUL; DEFS['armario-vitrine-357|*'] = DEF_MARROM; DEFS['pia-gabinete-357|*'] = DEF_PIA;
    R.reg('armario-azul-357', { rotulo: 'Armário de aço azul de laboratório — 2 portas de chapa, 50 × 44,7 × 181,7 cm', icone: '🗄️', cat: 'mobiliario', painelExtra: comEst(painelAzul), wireExtra: ligaEst, modelos: {
      lab: { rotulo: 'Armário de aço 2 portas (azul e branco), fechaduras, respiros e haste lateral — 50 × 44,7 × 181,7 cm', w: 0.5, d: 0.447, h: 1.817, build: armarioAzul, cor: 0x2459c4,
        apoios: (obj) => apoios(obj, DEF_AZUL, 0.095, -0.23, 0.23, -0.2, 0.18, [{ k: 'div', rotulo: 'Divisão do meio', y: 0.095 + 0.826 + 0.0, x0: -0.23, x1: 0.23, z0: -0.2, z1: 0.18 }]) } } });
    R.reg('armario-vitrine-357', { rotulo: 'Armário de madeira com 2 portas de correr de vidro — 150,5 × 40,1 × 219,4 cm', icone: '🪟', cat: 'mobiliario', painelExtra: comEst(null), wireExtra: ligaEst, modelos: {
      lab: { rotulo: 'Armário-vitrine de madeira, folhas de vidro de correr em trilhos de alumínio, 4 estantes — 150,5 × 40,1 × 219,4 cm', w: 1.505, d: 0.401, h: 2.194, build: armarioMarrom, cor: 0x5b3320,
        apoios: (obj) => apoios(obj, DEF_MARROM, 0.132, -0.72, 0.72, -0.19, 0.13) } } });
    R.reg('pia-gabinete-357', { rotulo: 'Pia de inox com gabinete de madeira (portas de veneziana) — 120,5 × 57,2 cm, tampo a 77 cm', icone: '🚰', cat: 'copa', painelExtra: comEst(painelPia), wireExtra: ligaEst, modelos: {
      lab: { rotulo: 'Pia de inox (cuba 40 × 34,2 × 13 cm) sobre gabinete de madeira escura, 2 folhas de veneziana — 120,5 × 57,2 × 77 cm', w: 1.205, d: 0.572, h: 0.77, build: pia, cor: 0x4a2c1d, depois: (g) => { if (window.PiaKit363) PiaKit363.ligar(g); } } } });
    R.reg('carrinho-auxiliar-357', { rotulo: 'Carrinho auxiliar / bancada móvel (laboratório, inox, utilitário, ferramentas, audiovisual)', icone: '🛒', cat: 'mobiliario', painelExtra: painelCarrinho, wireExtra: ligarLm, padrao: 'laboratorio', modelos: {
      laboratorio: { rotulo: 'Bancada móvel de laboratório — cantoneiras 31 × 3 mm, 3 tábuas, tomadas na lateral — 100,1 × 60,2 × 90 cm', w: 1.001, d: 0.602, h: 0.9, build: carrinhoLab, apoios: apCar([['baixo', 'Tábua de baixo', 0.169], ['meio', 'Tábua do meio', 0.621], ['topo', 'Tampo', 0.897]]), cor: 0x97a39a },
      inox2: { rotulo: 'Carrinho auxiliar de inox 2 bandejas (cozinha/hospital) — 80 × 50 × 85 cm', w: 0.8, d: 0.5, h: 0.85, build: carrinhoInox, apoios: apCar([['baixo', 'Bandeja de baixo', 0.301], ['topo', 'Bandeja de cima', 0.831]]) },
      utilitario3: { rotulo: 'Carrinho utilitário de plástico 3 bandejas — 85 × 45 × 95 cm', w: 0.85, d: 0.45, h: 0.95, build: carrinhoUtilitario, apoios: apCar([['baixo', 'Bandeja de baixo', 0.11], ['meio', 'Bandeja do meio', 0.468], ['topo', 'Bandeja de cima', 0.86]]), cor: 0x1f2a36 },
      ferramentas: { rotulo: 'Carrinho de ferramentas com 3 gavetas — 70 × 45 × 95 cm', w: 0.7, d: 0.45, h: 0.95, build: carrinhoFerramentas, apoios: apCar([['topo', 'Tampo', 0.95]]), cor: 0xc62828 },
      audiovisual: { rotulo: 'Carrinho de audiovisual (escolar), aço, 3 prateleiras — 61 × 46 × 107 cm', w: 0.61, d: 0.46, h: 1.07, build: carrinhoAudiovisual, apoios: apCar([['baixo', 'Prateleira de baixo', 0.161], ['meio', 'Prateleira do meio', 0.586], ['topo', 'Prateleira de cima', 1.059]]), cor: 0x2f3338 } } });
    R.reg('escada-jaco-357', { rotulo: 'Escada de Jacó — caixa de madeira com vidros, transformador e arco que sobe (física)', icone: '⚡', cat: 'fisica', painelExtra: painelJaco, wireExtra: ligarLm, modelos: {
      vitrine: { rotulo: 'Escada de Jacó em caixa de madeira com vidro na frente e em cima — 42,7 × 23,3 × 110 cm', w: 0.427, d: 0.233, h: 1.1, build: escadaJaco, cor: 0xb46a2c, depois: depoisJaco } } });
    R.reg('mesa-laboratorio-357', { rotulo: 'Mesa de laboratório marrom de tampo branco — 383,1 × 71,5 × 88,8 cm, cavaletes em "H"', icone: '🪵', cat: 'mobiliario', painelExtra: painelMesa, wireExtra: ligarLm, modelos: {
      lab: { rotulo: 'Mesa de laboratório (bancada de parede), abas removíveis, cavaletes em "H" — 383,1 × 71,5 × 88,8 cm', w: 3.831, d: 0.715, h: 0.888, build: mesaLab, cor: 0x3b2418,
        apoios: (obj) => [{ k: 'topo', rotulo: 'Tampo', y: 0.888, x0: -1.9, x1: 1.9, z0: -0.35, z1: 0.33 }] } } });
    R.reg('estante-avulsa-357', { rotulo: 'Estante (prateleira) avulsa — madeira, MDF, vidro ou aço; vai dentro de armários', icone: '📚', cat: 'mobiliario', modelos: {
      madeira: { rotulo: 'Estante de madeira maciça 2 cm — 80 × 30 cm', w: 0.8, d: 0.3, h: 0.02, build: (P, c) => tabua(P, c.K, 'madeira', c.cor || 0x7a4a2a, c.W, c.D, 0, c.H, 0), cor: 0x7a4a2a },
      madeira_sarrafos: { rotulo: 'Estante de madeira sobre 2 sarrafos — 145 × 31 cm (a do armário de correr)', w: 1.45, d: 0.31, h: 0.04, build: (P, c) => tabua(P, c.K, 'madeira', c.cor || 0x6b4128, c.W, c.D, 0, c.H, 0, { sarrafos: true }), cor: 0x6b4128 },
      mdf: { rotulo: 'Estante de MDF 1,8 cm — 80 × 40 cm', w: 0.8, d: 0.4, h: 0.018, build: (P, c) => tabua(P, c.K, 'mdf', c.cor || 0xc9b08a, c.W, c.D, 0, c.H, 0), cor: 0xc9b08a },
      vidro: { rotulo: 'Estante de vidro temperado 6 mm — 60 × 30 cm', w: 0.6, d: 0.3, h: 0.006, build: (P, c) => tabua(P, c.K, 'vidro', 0, c.W, c.D, 0, c.H, 0) },
      aco: { rotulo: 'Estante de chapa de aço dobrada — 46 × 40 cm (a do armário azul)', w: 0.46, d: 0.4, h: 0.02, build: (P, c) => tabua(P, c.K, 'aco', c.cor || 0xe4e6e2, c.W, c.D, 0, c.H, 0), cor: 0xe4e6e2 } } });
    /* estantes no armário de MDF e no de fundo alto do catálogo (os de aço fechados já têm as cremalheiras furadas da 339ª) */
    DEFS['armario|mdf_2p'] = { util: () => 160 - 6 - 3.6, padrao: () => [38.6, 77.2, 115.8].map((v) => v), mat: 'mdf', base: 'base de dentro' };
    DEFS['armario|aco2p_fundo'] = { util: (o) => (200.7 - 5 - (+(o && o.alturaFundo354) > 0 ? +o.alturaFundo354 * 100 : 20) - 1.6), padrao: (o) => { const u = DEFS['armario|aco2p_fundo'].util(o); return [u / 4, u / 2, 3 * u / 4]; }, mat: 'aco', base: 'piso de dentro (em cima da caixa oca)' };
    noPainelDo('armario');
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.LabMoveis357 = { registrar, armarioAzul, armarioMarrom, pia, carrinhoLab, escadaJaco, mesaLab, JACOS };
})();
