/* =====================================================================================================================
 * js/objetos/od-rede-passarinheiro.js — [253ª] REDE ANTI-PÁSSAROS (tela antipombos) com GANCHOS colocados no Ver em 3D + PASSARINHEIRO
 * (fechamento de beiral / bloqueador de pássaros) — objetos 'rede-antipassaros' e 'passarinheiro'.
 *
 * Pedido: "Sobre 'Redes de proteção', na seção '🛡️ Segurança eletrônica e infraestrutura' da 'configurações 3D', elimine tudo e vamos refazer.
 *   O objetivo é poder colocar ganchos na superfície de quaisquer objetos de modo que uma rede de cordas seja posta nesta região em que os
 *   ganchos foram colocados. O novo objeto que tratará disto é a 'rede anti-pássaros' (ou 'tela antipombos'). [...] Faça o objeto passarinheiro,
 *   também. Pesquise sobre modelos, tipos, formatos e medidas [...] de modo que seja possível colocar nos diversos tipos e formatos de telha e
 *   também viga-calha. Além de poder definir seu tamanho pela seção 'Forma', nas propriedades, deve ser possível selecionar o seu formato para
 *   adequar-se ao vão da telha."
 *   (foto 'rede anti-pássaros': rede preta de malha em losango presa por baixo da laje em balanço e descendo até o peitoril da varanda.)
 *
 * REDE ANTI-PÁSSAROS
 *   • Modo "colocar ganchos" no Ver em 3D (botão 🕊️ Rede do cabeçalho, botão do painel da rede ou Configurações 3D › Segurança eletrônica):
 *     cada clique faz um raio na cena e crava um gancho na superfície atingida (parede, teto, laje, viga, viga-calha, telhado, pilar, móvel…).
 *     O gancho guarda a posição no MUNDO e, quando o raio acerta um objeto/parede, também a posição RELATIVA a ele ("📌 Reancorar" refaz a rede
 *     se aquele objeto foi movido). Clicar perto de um gancho o seleciona: o próximo clique numa superfície o REPOSICIONA; Delete o remove;
 *     Backspace desfaz; Enter conclui; Esc cancela (com a mira travada, o clique usa o centro da tela).
 *   • A rede é o polígono dos ganchos: o pano (UM plano triangulado, com textura de fios com transparência — malha quadrada ou em losango) passa
 *     pelos olhais dos ganchos, empena se os ganchos não forem coplanares (como uma rede de verdade) e pode ter caimento (barriga) no meio; a
 *     borda é uma corda de PEAD (ou cabo de aço) esticada de gancho a gancho. Sem ganchos, a rede é um retângulo do tamanho da Forma
 *     (largura × altura) com 4 ganchos nos cantos. Com ganchos, mudar a Forma estica/encolhe a rede proporcionalmente.
 *   • DADOS: obj.redeAP = { ganchos:[{ p:[x,y,z] ponto na superfície (local do objeto), n:[x,y,z] normal (local), w:[x,y,z] posição no mundo
 *     quando foi cravado, ref?:{ id, tipo, p, n } relativo ao objeto/parede atingido }], base:{w,d,h} (caixa dos ganchos quando foram
 *     colocados), malha (cm), formato ('losango'|'quadrada'), espessura (mm), cor ('preta'|'branca'|'translucida'), caimento (cm),
 *     borda ('corda'|'cabo'|'nenhuma'), ganchosVisiveis }.
 *   • CUSTO: 1 malha do pano (até ~2 mil triângulos com caimento; 2 sem caimento por triângulo da região), 1 malha juntada de ganchos + corda.
 *     A textura dos fios é UMA por (formato, cor, espessura) e é compartilhada.
 * PASSARINHEIRO
 *   • Placa com o recorte do vão da telha (a borda de cima segue a onda), aba horizontal para parafusar na terça/parede, ou aba em "L" que abraça
 *     a borda da viga-calha, ou só a placa (colada/argamassada); ou o PENTE universal de dentes flexíveis. Modelos pelo formato do vão: ondulada
 *     de fibrocimento 6 mm, trapezoidal TP25 e TP40, cerâmica romana, portuguesa, francesa e colonial (capa e canal) e pente universal.
 *   • Largura (Forma) = comprimento; Altura = base + onda; Profundidade = aba. Passo, altura da onda e deslocamento ajustáveis no painel.
 *
 * MEDIDAS (pesquisa — fontes no relatório da rodada):
 *   Rede: PEAD anti-UV, malha quadrada 50 × 50 mm (pombos), fio Ø 1 mm torcido e com nós, ralinga (corda de borda) Ø 4 mm (ficha FVO-API-050
 *     La Fabrique à Filets); fio 0,85–0,9 mm (Globe Premium Bird Net 50 mm); malha 3 × 3 cm vendida como "tela passarinheiro" (Têxtil Sauter).
 *   Fibrocimento ondulada 6 mm: largura 1100 mm, útil 1050 mm, passo 177 mm, onda 51 mm (catálogo Eternit; mesma geometria usada em
 *     od-cobertura-translucida.js). TP40: passo 250 mm, altura 40 mm. Passarinheira pente (Tégula): polipropileno preto, 1 m, dentes de 7,5 cm,
 *     base de 2,7 cm, para ondas até 6,5 cm (todos os perfis menos telha plana). Telhas portuguesa/romana: 16 peças/m², galga 32,5–33 cm.
 *     Francesa ≈ 15 peças/m², colonial (canal) ≈ 50 cm de comprimento.
 *   ESTIMADO pela pesquisa/fotos: TP25 com passo de 205 mm (≈ 1025 mm úteis ÷ 5) e crista de 30 mm; romana e portuguesa com passo de 19 cm
 *     (1 m² ÷ 16 peças ÷ galga 0,33 m) e onda de 6–6,5 cm; francesa com passo de 20 cm e relevo de 3,5 cm; colonial com passo de 17 cm (boca
 *     do canal) e 10 cm do fundo do canal ao topo da capa; espessura da placa plástica 3 mm, da chapa 0,65 mm (desenhada com 1,2 mm); aba de 4 cm;
 *     parafusos a cada 25 cm; gancho com 3 cm da superfície ao olhal.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const TAU = Math.PI * 2;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, ms) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(m, t || 'ok', ms); else if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const r3 = (v) => Math.round(v * 1000) / 1000, r4 = (v) => Math.round(v * 10000) / 10000;
  const fmt = (v, c) => String(Math.round(v * Math.pow(10, c == null ? 2 : c)) / Math.pow(10, c == null ? 2 : c)).replace('.', ',');
  const TIPO_REDE = 'rede-antipassaros', TIPO_PASS = 'passarinheiro';
  const LG = 0.03;   /* gancho: da superfície ao centro do olhal (ESTIMADO) */

  // ═══════════════════════════════ REDE ANTI-PÁSSAROS ═══════════════════════════════
  const CORES_REDE = {
    preta: { rot: 'Preta (PEAD anti-UV)', c: 0x1c1d1f, corda: 0x161616, op: 1 },
    branca: { rot: 'Branca', c: 0xeeeeea, corda: 0xf2f2ee, op: 1 },
    translucida: { rot: 'Translúcida (cristal)', c: 0xe2eaee, corda: 0xe8eced, op: 0.5 },
  };
  const FORMATOS = { losango: 'Em losango (malha a 45°, como pendurada)', quadrada: 'Quadrada (fios na horizontal e na vertical)' };
  const BORDAS = { corda: 'Corda de PEAD Ø 4 mm (ralinga)', cabo: 'Cabo de aço galvanizado Ø 3 mm', nenhuma: 'Sem corda de borda' };
  const MALHA_MODELO = { malha5: 5, malha3: 3, malha2: 1.9 };
  const PAD_REDE = { malha: null, formato: 'losango', espessura: 1, cor: 'preta', caimento: 2, borda: 'corda', ganchosVisiveis: true, ganchos: [], base: null };
  const redeCfg = (o) => { const s = Object.assign({}, PAD_REDE, (o && o.redeAP) || {}); if (!(+s.malha > 0)) s.malha = MALHA_MODELO[(o && o.modelo)] || 5; if (!Array.isArray(s.ganchos)) s.ganchos = []; return s; };
  const temGanchos = (s) => Array.isArray(s.ganchos) && s.ganchos.length >= 3;

  /** Ganchos em coordenadas LOCAIS do objeto, já com a escala da Forma: [{ p, n, a (olhal) }]. Sem ganchos: retângulo W × H com 4 ganchos. */
  function ganchosLocais(s, W, H, D) {
    if (temGanchos(s)) {
      const b = s.base || {}, sx = b.w > 0.02 ? W / b.w : 1, sy = b.h > 0.02 ? H / b.h : 1, sz = b.d > 0.02 ? D / b.d : 1;
      return s.ganchos.map((g) => {
        const p = [num(g.p && g.p[0], 0) * sx, num(g.p && g.p[1], 0) * sy, num(g.p && g.p[2], 0) * sz];
        let n = [num(g.n && g.n[0], 0), num(g.n && g.n[1], 0), num(g.n && g.n[2], 1)]; const L = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((v) => v / L);
        return { p, n, a: [p[0] + n[0] * LG, p[1] + n[1] * LG, p[2] + n[2] * LG] };
      });
    }
    const z = -D / 2, n = [0, 0, 1];
    return [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(([x, y]) => ({ p: [x, y, z], n, a: [x, y, z + LG] }));
  }

  /** Plano médio de pontos 3D (normal de Newell), eixos u (horizontal) e v, coordenadas 2D e triângulos. */
  function poligono(T, P) {
    const c = [0, 0, 0]; P.forEach((p) => { c[0] += p[0] / P.length; c[1] += p[1] / P.length; c[2] += p[2] / P.length; });
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    let nl = Math.hypot(nx, ny, nz); if (nl < 1e-9) { nx = 0; ny = 0; nz = 1; nl = 1; } nx /= nl; ny /= nl; nz /= nl;
    let ux = -nz, uy = 0, uz = nx, ul = Math.hypot(ux, uy, uz); if (ul < 0.2) { ux = 1; uy = 0; uz = 0; ul = 1; } ux /= ul; uy /= ul; uz /= ul;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const p2 = P.map((p) => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return [d[0] * ux + d[1] * uy + d[2] * uz, d[0] * vx + d[1] * vy + d[2] * vz]; });
    let tri = [];
    try { tri = T.ShapeUtils.triangulateShape(p2.map((q) => new T.Vector2(q[0], q[1])), []); } catch (e) { tri = []; }
    let area = 0; tri.forEach(([a, b, d]) => { const A = P[a], B = P[b], C = P[d], ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; area += Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]) / 2; });
    let per = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; per += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    return { c, n: [nx, ny, nz], u: [ux, uy, uz], v: [vx, vy, vz], p2, tri, area, perimetro: per };
  }
  function distSeg(q, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12; let t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }

  /** Pano da rede: triângulos da região (subdivididos quando há caimento), UV em "ladrilhos" da malha, caimento para baixo no meio. */
  function geometriaPano(T, A, pol, s) {
    const lado = Math.max(0.005, (+s.malha || 5) / 100), ladr = s.formato === 'quadrada' ? lado : lado * Math.SQRT2, sag = Math.max(0, num(s.caimento, 0)) / 100;
    let maxE = 0; pol.tri.forEach((t) => { for (let k = 0; k < 3; k++) { const a = A[t[k]], b = A[t[(k + 1) % 3]]; maxE = Math.max(maxE, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); } });
    const sub = sag > 0 ? Math.max(1, Math.min(10, Math.ceil(maxE / 0.3))) : 1;
    const amostras = [];   // [pos3, q2] por vértice (não indexado)
    pol.tri.forEach(([ia, ib, ic]) => {
      const PA = A[ia], PB = A[ib], PC = A[ic], QA = pol.p2[ia], QB = pol.p2[ib], QC = pol.p2[ic];
      const vtx = (i, j) => { const b = i / sub, c = j / sub, a = 1 - b - c; return [[a * PA[0] + b * PB[0] + c * PC[0], a * PA[1] + b * PB[1] + c * PC[1], a * PA[2] + b * PB[2] + c * PC[2]], [a * QA[0] + b * QB[0] + c * QC[0], a * QA[1] + b * QB[1] + c * QC[1]]]; };
      for (let i = 0; i < sub; i++) for (let j = 0; j < sub - i; j++) {
        amostras.push(vtx(i, j), vtx(i + 1, j), vtx(i, j + 1));
        if (i + j < sub - 1) amostras.push(vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1));
      }
    });
    let ds = null, dmax = 0;
    if (sag > 0) {
      const ed = pol.p2.map((q, i) => [q, pol.p2[(i + 1) % pol.p2.length]]);
      ds = amostras.map(([, q]) => { let d = Infinity; ed.forEach(([a, b]) => { d = Math.min(d, distSeg(q, a, b)); }); return d; });
      ds.forEach((d) => { dmax = Math.max(dmax, d); });
    }
    const pos = new Float32Array(amostras.length * 3), uv = new Float32Array(amostras.length * 2);
    amostras.forEach(([p, q], i) => {
      const f = ds && dmax > 1e-6 ? Math.sin(Math.min(1, ds[i] / dmax) * Math.PI / 2) : 0;
      pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1] - sag * f; pos[i * 3 + 2] = p[2];
      uv[i * 2] = q[0] / ladr; uv[i * 2 + 1] = q[1] / ladr;
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals();
    return g;
  }
  /** Textura dos fios (RGBA, fundo transparente): um ladrilho da malha com os nós. Compartilhada por formato/cor/espessura.
   *  Os níveis de mipmap são desenhados à mão: com a média automática, o fio de 1 mm sumia a poucos metros (2–4 % de cobertura); aqui cada nível
   *  menor engrossa o fio aos poucos até ~28 % de cobertura — de longe a rede vira o "véu" acinzentado que se vê na foto. */
  const _texRede = new Map();
  function texRede(T, s, c, lw, N) {
    const chave = s.formato + '_' + c.c.toString(16) + '_' + lw.toFixed(1); if (_texRede.has(chave)) return _texRede.get(chave);
    const rgb = 'rgb(' + ((c.c >> 16) & 255) + ',' + ((c.c >> 8) & 255) + ',' + (c.c & 255) + ')', niveis = [];
    for (let S = N, k = 0; S >= 1; S = S / 2, k++) {
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
      const f = Math.min(0.14, Math.max(lw / N, 0.012 * Math.pow(2, k))), w = Math.max(1, f * S * (s.formato === 'quadrada' ? 1 : Math.SQRT1_2));   /* f = fração do espaço entre fios paralelos (S, ou S/√2 no losango) */
      g.clearRect(0, 0, S, S); g.strokeStyle = rgb; g.fillStyle = rgb; g.lineWidth = w;
      if (S <= 4) { g.globalAlpha = Math.min(0.32, 2 * f + 0.02); g.fillRect(0, 0, S, S); niveis.push(cv); continue; }
      let nos;
      if (s.formato === 'quadrada') {
        g.fillRect(0, 0, S, w / 2); g.fillRect(0, S - w / 2, S, w / 2); g.fillRect(0, 0, w / 2, S); g.fillRect(S - w / 2, 0, w / 2, S);
        nos = [[0, 0], [S, 0], [0, S], [S, S]];
      } else {   /* retas x − y = c e x + y = c (periódicas no ladrilho): o lado do quadrado da malha = N/√2 px */
        g.beginPath(); [-S, 0, S].forEach((cc) => { g.moveTo(cc - S, -S); g.lineTo(cc + 2 * S, 2 * S); }); [0, S, 2 * S].forEach((cc) => { g.moveTo(cc + S, -S); g.lineTo(cc - 2 * S, 2 * S); }); g.stroke();
        nos = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]];
      }
      nos.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, w * 0.95, 0, TAU); g.fill(); });   /* nós (rede com nós, como a das fotos) */
      niveis.push(cv);
    }
    const t = new T.CanvasTexture(niveis[0]); t.mipmaps = niveis; t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true, odCompartilhado: true }; t.needsUpdate = true;
    _texRede.set(chave, t); return t;
  }
  function matRede(K, s, engine) {
    const c = CORES_REDE[s.cor] || CORES_REDE.preta, lado = Math.max(0.005, (+s.malha || 5) / 100), ladr = s.formato === 'quadrada' ? lado : lado * Math.SQRT2, N = 128;
    if (K.wf) return K.plastico(c.c);   /* modo arame: o material de arame do kit */
    const lw = Math.max(1.5, Math.min(14, (Math.max(0.3, +s.espessura || 1) / 1000) / lado * N));
    const T = K.T, chave = 'redeAP_' + s.formato + '_' + c.c.toString(16) + '_' + lw.toFixed(1), cache = engine ? (engine._redeAPMats = engine._redeAPMats || new Map()) : new Map();
    if (cache.has(chave)) return cache.get(chave);
    const m = new T.MeshStandardMaterial({ map: texRede(T, s, c, lw, N), transparent: true, opacity: c.op, depthWrite: false, side: T.DoubleSide, roughness: 0.85, metalness: 0 });
    m.userData.odCompartilhado = true; m.userData.compartilhado = true; cache.set(chave, m); return m;
  }
  /** Peça orientada: geometria criada em +y (cilindro) girada para `dir`, centrada em `centro`. */
  function orientar(T, geo, de, dir, centro) { const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(de[0], de[1], de[2]).normalize(), new T.Vector3(dir[0], dir[1], dir[2]).normalize()); geo.applyQuaternion(q); geo.translate(centro[0], centro[1], centro[2]); return geo; }

  function construirRede(P, c) {
    const { T, K, W, H, D, obj } = c, s = redeCfg(obj), gs = ganchosLocais(s, W, H, D), A = gs.map((g) => g.a), cr = CORES_REDE[s.cor] || CORES_REDE.preta;
    const pol = poligono(T, A);
    c._redePano = pol.tri.length ? geometriaPano(T, A, pol, s) : null;
    c._redeMat = matRede(K, s, c.engine);
    /* ganchos: haste de aço galvanizado entrando 1 cm na superfície + olhal (toro) com o plano contendo a normal */
    const aco = K.metal(0xc6cacf, 0.35);
    if (s.ganchosVisiveis !== false) gs.forEach((g) => {
      const L = LG + 0.01 - 0.006, k = (LG - 0.006) / 2 - 0.005, cen = [g.p[0] + g.n[0] * k, g.p[1] + g.n[1] * k, g.p[2] + g.n[2] * k];   /* haste de −1 cm (dentro da bucha) até a base do olhal */
      P.add(orientar(T, new T.CylinderGeometry(0.0028, 0.0028, L, 6), [0, 1, 0], g.n, cen), aco, 0, 0, 0);
      let ax = [-g.n[2], 0, g.n[0]]; if (Math.hypot(ax[0], ax[1], ax[2]) < 0.2) ax = [1, 0, 0];   /* eixo do toro ⟂ normal (n × y): o olhal fica no plano que contém a normal */
      P.add(orientar(T, new T.TorusGeometry(0.009, 0.0024, 6, 14), [0, 0, 1], ax, g.a), aco, 0, 0, 0);
    });
    /* borda: corda (ou cabo) esticada de olhal a olhal — um cilindro por lado */
    if (s.borda !== 'nenhuma' && A.length >= 2) {
      const cabo = s.borda === 'cabo', r = cabo ? 0.0015 : 0.002, mat = cabo ? K.metal(0xaeb3b8, 0.4) : K.plastico(cr.corda, 0.85);
      for (let i = 0; i < A.length; i++) {
        const a = A[i], b = A[(i + 1) % A.length], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 0.005) continue;
        P.add(orientar(T, new T.CylinderGeometry(r, r, L, 6, 1, true), [0, 1, 0], d, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), mat, 0, 0, 0);
      }
    }
    if (!A.length) P.caixa(W, 0.01, D, 0, 0.005, 0, K.plastico(0x555555));
  }
  function depoisRede(g, c) {
    const T = c.T;
    if (c._redePano) { const m = new T.Mesh(c._redePano, c._redeMat); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.userData.redeAPPano = true; g.add(m); }
    g.userData.redeAPId = c.obj.id;
    if (c.engine) { if (!c.engine._redeAP) c.engine._redeAP = new Map(); c.engine._redeAP.set(c.obj.id, g); }
  }
  const medidasRede = (o) => { const s = o && o.redeAP; return s && s.base && Array.isArray(s.ganchos) && s.ganchos.length >= 3 ? { w: Math.max(0.02, +s.base.w || 0.02), d: Math.max(0.02, +s.base.d || 0.02), h: Math.max(0.02, +s.base.h || 0.02) } : null; };

  const modeloRede = (rot, info) => ({ rotulo: rot, info, w: 2, d: 0.06, h: 1.5, y0: 0, medidasPara: medidasRede, build: construirRede, depois: depoisRede });
  registrar(TIPO_REDE, {
    rotulo: 'Rede anti-pássaros (tela antipombos)', padrao: 'malha5', semEmpilhar: true,
    modelos: {
      malha5: modeloRede('Rede anti-pássaros — malha 5 × 5 cm (pombos), fio de PEAD Ø 1 mm', 'Polietileno de alta densidade anti-UV, com nós; borda com corda Ø 4 mm presa em ganchos'),
      malha3: modeloRede('Tela anti-pássaros — malha 3 × 3 cm (pássaros médios, estorninhos)', 'Mesma rede, malha menor'),
      malha2: modeloRede('Tela anti-pássaros — malha 1,9 × 1,9 cm (pardais e passarinhos)', 'Malha fina para pássaros pequenos'),
    },
    painelExtra: (obj) => {
      const s = redeCfg(obj), m = window.ObjDet.REG[TIPO_REDE].modelos[window.ObjDet.modeloDe(obj)], { W, H, D } = window.ObjDet.medidas(obj, null, window.ObjDet.medidaModelo(m, obj));
      const gs = ganchosLocais(s, W, H, D), pol = poligono(window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE), gs.map((g) => g.a));
      const sel = (id, rot, mapa, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + Object.keys(mapa).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(mapa[k].rot || mapa[k]) + '</option>').join('') + '</select></label>';
      const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      const refs = s.ganchos.filter((g) => g.ref && g.ref.id).length;
      return '<div class="map-panel-section"><div class="map-panel-section-title">🕊️ Rede anti-pássaros</div>'
        + '<div style="font-size:12px;margin-bottom:4px">' + (temGanchos(s) ? '<b>' + s.ganchos.length + '</b> ganchos' + (refs ? ' (' + refs + ' presos a objetos/paredes)' : '') : 'Sem ganchos: retângulo da Forma com 4 ganchos nos cantos') + ' · ' + fmt(pol.area) + ' m² de rede · ' + fmt(pol.perimetro) + ' m de corda de borda</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><button type="button" class="btn sm" id="rap-ganchos" title="No Ver em 3D: clique nas superfícies para cravar ganchos; clique num gancho para selecioná-lo e depois noutra superfície para reposicioná-lo; Delete remove; Enter conclui">🪝 ' + (temGanchos(s) ? 'Editar' : 'Colocar') + ' ganchos no 3D</button>'
        + (refs ? '<button type="button" class="btn sm secondary" id="rap-reancorar" title="Refaz a rede seguindo os objetos/paredes onde os ganchos foram cravados (se algum deles foi movido)">📌 Reancorar</button>' : '')
        + (temGanchos(s) ? '<button type="button" class="btn sm secondary" id="rap-limpar" title="Apaga os ganchos: a rede volta a ser o retângulo da Forma">✖ Apagar ganchos</button>' : '')
        + '<button type="button" class="btn sm danger" id="rap-apagar" title="Remove esta rede do mapa">🗑️ Apagar a rede</button></div>'
        + sel('rap-formato', 'Formato da malha', FORMATOS, s.formato, 'A mesma rede de malha quadrada, pendurada a 45° (losango, como na foto) ou alinhada')
        + campo('Malha (cm)', 'rap-malha', s.malha, ' min="1" max="15" step="0.1"', 'Lado do quadrado da malha: 5 cm para pombos, 3 cm para pássaros médios, 1,9 cm para pardais')
        + campo('Espessura do fio (mm)', 'rap-esp', s.espessura, ' min="0.3" max="4" step="0.1"', 'Fio de PEAD torcido: 0,9–1,5 mm é o comum')
        + sel('rap-cor', 'Cor', CORES_REDE, s.cor, 'Preta (a mais discreta na fachada), branca ou translúcida (cristal)')
        + campo('Caimento (cm)', 'rap-caim', s.caimento, ' min="0" max="40" step="0.5"', 'Barriga da rede no meio (0 = esticada)')
        + sel('rap-borda', 'Borda', BORDAS, s.borda, 'Corda (ralinga) ou cabo de aço passando pelos ganchos')
        + '<label class="map-panel-field"><input type="checkbox" id="rap-gvis"' + (s.ganchosVisiveis !== false ? ' checked' : '') + '> Mostrar os ganchos</label>'
        + '<div style="font-size:11px;opacity:.75">Com ganchos, a Forma (largura × altura × profundidade) estica a rede proporcionalmente. Para mover a rede junto com um objeto que mudou de lugar, use 📌 Reancorar.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p) => salvar({ redeAP: Object.assign({}, (obj && obj.redeAP) || {}, p) });
      const ligar = (id, fn, ev) => panel.querySelector('#' + id)?.addEventListener(ev || 'change', (e) => fn(e.target));
      ligar('rap-formato', (e) => up({ formato: e.value }));
      ligar('rap-cor', (e) => up({ cor: e.value }));
      ligar('rap-borda', (e) => up({ borda: e.value }));
      ligar('rap-gvis', (e) => up({ ganchosVisiveis: e.checked }));
      const n = (id, fn) => ligar(id, (e) => { const v = parseFloat(String(e.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); });
      n('rap-malha', (v) => up({ malha: Math.max(1, Math.min(15, v)) }));
      n('rap-esp', (v) => up({ espessura: Math.max(0.3, Math.min(4, v)) }));
      n('rap-caim', (v) => up({ caimento: Math.max(0, Math.min(40, v)) }));
      ligar('rap-ganchos', () => Modo.iniciar(obj.id), 'click');
      ligar('rap-reancorar', () => Modo.reancorar(obj.id), 'click');
      ligar('rap-limpar', () => { const b = (obj.redeAP && obj.redeAP.base) || {}; salvar({ redeAP: Object.assign({}, obj.redeAP || {}, { ganchos: [], base: null }), largura: Math.max(0.2, +b.w || 2), altura: Math.max(0.2, +b.h || 1.5), profundidade: 0.06 }); reabrir(panel, obj, ctx); }, 'click');
      ligar('rap-apagar', () => apagarObjeto(obj.id, ctx), 'click');
    },
  });
  function reabrir(panel, obj, ctx) {
    setTimeout(() => { if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj; try { ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined); } catch (e) { /* ignora */ } }, 0);
  }
  /** Remove o objeto do mapa (2D e 3D abertos) e da cena. */
  function apagarObjeto(id, ctx) {
    const V = window.View3D, eng = V && V._engine, mapas = window.InfraTipos ? InfraTipos.mapas() : [V && V._map].filter(Boolean);
    const o = mapas.map((m) => (m.objects || []).find((x) => x.id === id)).find(Boolean); if (!o) return;
    if (eng && eng.descarregarObjetos && V._map) { const o3 = (V._map.objects || []).find((x) => x.id === id); if (o3) try { eng.descarregarObjetos([o3]); } catch (e) { /* ignora */ } if (eng._redeAP) eng._redeAP.delete(id); }
    mapas.forEach((m) => { try { Mapping.removeObject(m, id); } catch (e) { /* ignora */ } });
    try { if (window.MapView && MapView._map && MapView._saveMap) MapView._saveMap('apagar rede'); else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
    try { if (window.MapView && MapView._map && MapView._map !== (V && V._map) && MapView._redrawDirty !== undefined) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
    try { if (ctx && typeof ctx._closePanel === 'function') ctx._closePanel(); } catch (e) { /* ignora */ }
    toast('🗑️ Rede anti-pássaros apagada.');
  }

  // ─────────────────────────── modo "colocar ganchos" no Ver em 3D ───────────────────────────
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const olhal = (h) => [h.w[0] + h.n[0] * LG, h.w[1] + h.n[1] * LG, h.w[2] + h.n[2] * LG];
  const Modo = {
    st: null,
    modoAtivo() { return !!this.st; },
    _v() { const v = window.View3D; return v && v._running && v._engine && v._engine.THREE ? v : null; },
    /** Grupo 3D da rede (montado no build). */
    _grupo(id) { const v = this._v(), eng = v && v._engine, g = eng && eng._redeAP && eng._redeAP.get(id); return g && g.parent ? g : null; },
    /** Ganchos atuais de uma rede, no mundo: [{ w, n, ref }]. */
    _ganchosMundo(id) {
      const v = this._v(), o = v && (v._map.objects || []).find((x) => x.id === id), g = this._grupo(id); if (!o || !g) return null;
      const T = v._engine.THREE, s = redeCfg(o), m = window.ObjDet.REG[TIPO_REDE].modelos[window.ObjDet.modeloDe(o)], { W, H, D } = window.ObjDet.medidas(o, null, window.ObjDet.medidaModelo(m, o));
      g.updateMatrixWorld(true); const q = new T.Quaternion(); g.getWorldQuaternion(q);
      return ganchosLocais(s, W, H, D).map((h, i) => {
        const w = g.localToWorld(new T.Vector3(h.p[0], h.p[1], h.p[2])), n = new T.Vector3(h.n[0], h.n[1], h.n[2]).applyQuaternion(q).normalize();
        return { w: [w.x, w.y, w.z], n: [n.x, n.y, n.z], ref: temGanchos(s) && s.ganchos[i] && s.ganchos[i].ref ? s.ganchos[i].ref : null };
      });
    },
    iniciar(id) {
      const v = this._v(); if (!v) { toast('Abra o "Ver em 3D" para colocar os ganchos da rede anti-pássaros.', 'error', 4000); return; }
      let pts = [];
      if (id) { pts = this._ganchosMundo(id); if (!pts) { toast('A rede ainda não está montada no 3D — tente de novo em instantes.', 'error'); return; } }
      this.st = { id: id || null, pts, sel: -1, hist: [] };
      this._ligar(v); this._barra(); this._previa();
      toast('🪝 Clique nas superfícies para cravar os ganchos (mín. 3). Clique num gancho para selecioná-lo e noutra superfície para movê-lo. Enter conclui · Backspace desfaz · Delete remove · Esc cancela.', 'ok', 6000);
    },
    cancelar() { this.st = null; this._previa(); const b = document.getElementById('rap-barra'); if (b) b.remove(); },
    _guardar() { const s = this.st; s.hist.push(JSON.stringify({ pts: s.pts, sel: s.sel })); if (s.hist.length > 80) s.hist.shift(); },
    desfazer() { const s = this.st; if (!s || !s.hist.length) return; const h = JSON.parse(s.hist.pop()); s.pts = h.pts; s.sel = -1; this._previa(); this._barra(); },
    removerSel() { const s = this.st; if (!s || s.sel < 0) return; this._guardar(); s.pts.splice(s.sel, 1); s.sel = -1; this._previa(); this._barra(); },
    async concluir() {
      const s = this.st; if (!s) return; if (s.pts.length < 3) { toast('Coloque pelo menos 3 ganchos.', 'error'); return; }
      const v = this._v(); if (!v) { this.cancelar(); return; }
      const pol = poligono(v._engine.THREE, s.pts.map(olhal)); if (!(pol.area > 0.005)) { toast('Os ganchos estão alinhados — espalhe-os para a rede ter área.', 'error'); return; }
      const id = s.id, pts = s.pts.slice(); this.cancelar();
      const o = await aplicarMundo(id, pts);
      if (o) toast('🕊️ Rede anti-pássaros ' + (id ? 'atualizada' : 'instalada') + ': ' + pts.length + ' ganchos, ' + fmt(pol.area) + ' m² de rede, ' + fmt(pol.perimetro) + ' m de corda.', 'ok', 4500);
    },
    async reancorar(id) {
      const v = this._v(); if (!v) { toast('Abra o "Ver em 3D" para reancorar a rede.', 'error'); return; }
      const pts = this._ganchosMundo(id); if (!pts) return;
      const eng = v._engine, T = eng.THREE; let n = 0;
      pts.forEach((h) => {
        if (!h.ref || !h.ref.id) return;
        const m = (eng._pickMeshes || []).find((x) => { const pk = x.userData && x.userData.pick; return pk && (pk.id === h.ref.id || (pk.ref && pk.ref.id === h.ref.id)); }); if (!m) return;
        const top = topo(eng, m); top.updateMatrixWorld(true); const w = top.localToWorld(new T.Vector3(h.ref.p[0], h.ref.p[1], h.ref.p[2])), q = new T.Quaternion(); top.getWorldQuaternion(q);
        const nn = new T.Vector3(h.ref.n[0], h.ref.n[1], h.ref.n[2]).applyQuaternion(q).normalize(); h.w = [w.x, w.y, w.z]; h.n = [nn.x, nn.y, nn.z]; n++;
      });
      await aplicarMundo(id, pts); toast('📌 Rede reancorada: ' + n + ' gancho(s) seguiram o objeto/parede onde estão presos.');
    },
    /** Raio do clique (ou da mira, com o mouse travado) contra as malhas visíveis da cena → { w, n, ref } */
    _acerto(v, ev) {
      const eng = v._engine, T = eng.THREE, rc0 = caixaTela(v); let ray = null, ndc = { x: 0, y: 0 };
      if (!document.pointerLockElement && ev && ev.clientX != null && eng.rayFromScreenPoint && rc0.width > 0) { ndc = { x: ((ev.clientX - rc0.left) / rc0.width) * 2 - 1, y: -((ev.clientY - rc0.top) / rc0.height) * 2 + 1 }; ray = eng.rayFromScreenPoint(ndc.x, ndc.y); }
      if (!ray) ray = eng.centerRay(v._camera);
      const rc = new T.Raycaster(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize(), 0.05, 80);
      const visivel = (o) => { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; };
      const idEd = this.st && this.st.id;
      const hits = rc.intersectObject(eng._group, true).filter((h) => {
        const o = h.object; if (!o.isMesh || !visivel(o) || o.userData.semPick) return false;
        const mt = o.material; if (mt && (mt.visible === false || (mt.transparent && mt.opacity < 0.05))) return false;
        if (idEd && o.userData.pick && o.userData.pick.id === idEd) return false;   /* a própria rede em edição */
        return true;
      });
      let h = hits[0], out = null;
      if (h) {
        const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize() : new T.Vector3(0, 1, 0); if (nrm.dot(rc.ray.direction) > 0) nrm.negate();
        out = { w: [h.point.x, h.point.y, h.point.z], n: [nrm.x, nrm.y, nrm.z], ref: null };
        const pk = h.object.userData.pick, rid = pk && (pk.id != null ? pk.id : pk.ref && pk.ref.id);
        if (rid != null) { const top = topo(eng, h.object); top.updateMatrixWorld(true); const lp = top.worldToLocal(h.point.clone()), q = new T.Quaternion(); top.getWorldQuaternion(q); const ln = nrm.clone().applyQuaternion(q.invert()); out.ref = { id: rid, tipo: pk.type || null, p: [r4(lp.x), r4(lp.y), r4(lp.z)], n: [r4(ln.x), r4(ln.y), r4(ln.z)] }; }
      } else if (eng.raycastMira) {   /* chão */
        const f = eng.raycastMira(ray.origin, ray.dir); if (f) out = { w: [f.x, f.y, f.z], n: f.normal ? [f.normal.x, f.normal.y, f.normal.z] : [0, 1, 0], ref: null };
      }
      if (out) out.w = out.w.map(r4);
      return { acerto: out, ndc, rect: rc0 };
    },
    /** Gancho perto do ponto da tela (≤ 14 px). */
    _ganchoNaTela(v, ndc, rect) {
      const cam = v._engine.camera3 || v._engine.camera; if (!cam || !this.st) return -1; const T = v._engine.THREE; let best = -1, bd = 14;
      this.st.pts.forEach((h, i) => { const p = new T.Vector3(...olhal(h)).project(cam); if (p.z > 1) return; const d = Math.hypot((p.x - ndc.x) * rect.width / 2, (p.y - ndc.y) * rect.height / 2); if (d < bd) { bd = d; best = i; } });
      return best;
    },
    _clique(v, ev) {
      const s = this.st, r = this._acerto(v, ev), k = this._ganchoNaTela(v, r.ndc, r.rect);
      if (k >= 0) { s.sel = s.sel === k ? -1 : k; this._previa(); this._barra(); return; }
      const a = r.acerto; if (!a) { toast('Nada sob a mira para cravar o gancho.', 'error'); return; }
      this._guardar();
      if (s.sel >= 0) { s.pts[s.sel] = a; s.sel = -1; }
      else if (s.pts.length >= 3) {   /* entra no lado do polígono que menos aumenta o contorno (dá para completar a rede em qualquer ordem) */
        const pa = olhal(a); let bi = 0, bc = Infinity;
        for (let i = 0; i < s.pts.length; i++) { const A = olhal(s.pts[i]), B = olhal(s.pts[(i + 1) % s.pts.length]), c = dist3(A, pa) + dist3(pa, B) - dist3(A, B); if (c < bc) { bc = c; bi = i; } }
        s.pts.splice(bi + 1, 0, a);
      } else s.pts.push(a);
      this._previa(); this._barra();
    },
    _ligar(v) {
      const c = v._container; if (!c || c._rapLigado) return; c._rapLigado = true;
      const ui = (t) => t && t.closest && t.closest('button,input,select,textarea,label,a,#rap-barra,.map-panel,.pc-flutuante,.modal,.toast');
      c.addEventListener('pointerdown', (ev) => {
        if (!this.st || ev.button !== 0 || ui(ev.target)) return;
        const vv = this._v(); if (!vv) { this.cancelar(); return; }
        ev.preventDefault(); ev.stopPropagation(); this._engolir = performance.now();
        try { this._clique(vv, ev); } catch (e) { console.warn('[Rede anti-pássaros] clique:', e); }
      }, true);
      ['click', 'mousedown', 'mouseup', 'pointerup', 'dblclick'].forEach((t) => c.addEventListener(t, (ev) => { if (this.st && this._engolir && performance.now() - this._engolir < 600 && !ui(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } }, true));
      document.addEventListener('keydown', (e) => {
        if (!this.st) return; const tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.concluir(); }
        else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); this.desfazer(); }
        else if (e.key === 'Delete') { e.preventDefault(); e.stopPropagation(); this.removerSel(); }
        else if (e.key === 'Escape' && !document.pointerLockElement) { e.stopPropagation(); this.cancelar(); }
      }, true);
    },
    _barra() {
      const v = this._v(); let o = document.getElementById('rap-barra'); if (!this.st || !v) { if (o) o.remove(); return; }
      if (!o) { o = document.createElement('div'); o.id = 'rap-barra'; o.style.cssText = 'position:absolute;left:50%;bottom:86px;transform:translateX(-50%);z-index:60;background:rgba(15,18,24,.92);color:#fff;border:1px solid #ffb300;border-radius:10px;padding:8px 12px;font:13px system-ui;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:calc(100% - 32px);justify-content:center'; (v._container || document.body).appendChild(o); }
      const s = this.st;
      o.innerHTML = '🕊️ Rede anti-pássaros: <b>' + s.pts.length + '</b> gancho(s)' + (s.sel >= 0 ? ' · gancho <b>' + (s.sel + 1) + '</b> selecionado — clique numa superfície para movê-lo' : '')
        + ' <button type="button" class="btn sm" data-r="ok"' + (s.pts.length < 3 ? ' disabled' : '') + '>✔ Concluir (Enter)</button>'
        + '<button type="button" class="btn sm secondary" data-r="desf"' + (s.hist.length ? '' : ' disabled') + '>↶ Desfazer</button>'
        + '<button type="button" class="btn sm secondary" data-r="rm"' + (s.sel >= 0 ? '' : ' disabled') + '>✖ Remover gancho</button>'
        + '<button type="button" class="btn sm secondary" data-r="mira" title="Trava o mouse: o clique usa a mira do centro da tela; Esc solta">🎯 Mira</button>'
        + '<button type="button" class="btn sm secondary" data-r="canc">✕ Cancelar</button>';
      o.querySelectorAll('[data-r]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.r; if (k === 'ok') this.concluir(); else if (k === 'desf') this.desfazer(); else if (k === 'rm') this.removerSel(); else if (k === 'mira') { const cv = (v._container && v._container.querySelector('#v3d-canvas')) || v._engine.renderer.domElement; try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) { /* ignora */ } } else this.cancelar(); }; });
    },
    /** Prévia: esferas nos olhais (a selecionada em vermelho), contorno e o pano translúcido (some ao concluir/cancelar). */
    _previa() {
      const v = window.View3D, eng = v && v._engine; if (!eng || !eng.THREE) return; const T = eng.THREE;
      if (eng._rapPrev) { eng._rapPrev.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); if (eng._rapPrev.parent) eng._rapPrev.parent.remove(eng._rapPrev); eng._rapPrev = null; }
      if (!this.st || !this.st.pts.length) return;
      const g = eng._rapPrev = new T.Group(); g.name = 'rede-antipassaros:previa'; const P = this.st.pts.map((h) => new T.Vector3(...olhal(h)));
      P.forEach((p, i) => { const sel = i === this.st.sel, m = new T.Mesh(new T.SphereGeometry(sel ? 0.035 : 0.022, 12, 8), new T.MeshBasicMaterial({ color: sel ? 0xff3b30 : 0xffb300, depthTest: false, transparent: true })); m.position.copy(p); g.add(m); });
      if (P.length > 1) g.add(new T.Line(new T.BufferGeometry().setFromPoints(P.length > 2 ? P.concat([P[0]]) : P), new T.LineBasicMaterial({ color: 0xffb300, depthTest: false, transparent: true })));
      if (P.length > 2) { const pol = poligono(T, this.st.pts.map(olhal)); if (pol.tri.length) { const pos = []; pol.tri.forEach((t) => t.forEach((k) => pos.push(P[k].x, P[k].y, P[k].z))); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false }))); } }
      g.traverse((n) => { n.raycast = () => {}; n.userData.semPick = true; n.userData.skip2D = true; n.renderOrder = 9; });
      eng.scene.add(g);
    },
  };
  /** Caixa da imagem 3D na tela (o canvas visível do Ver em 3D, descontando as barras do modo "Caber" da resolução personalizada). */
  function caixaTela(v) {
    const cv = (v._container && v._container.querySelector('#v3d-canvas')) || v._engine.renderer.domElement, r = cv.getBoundingClientRect();
    try { const cu = v._engine._customRes; if (v._computeContainRect) return v._computeContainRect(r, cv.width, cv.height, cu && cu.fit === 'original' ? 'original' : !!(cu && cu.fit === 'caber')); } catch (e) { /* ignora */ }
    return r;
  }
  /** Nó de topo (filho direto do _group do motor) de uma malha da cena. */
  function topo(eng, o) { let t = o; while (t.parent && t.parent !== eng._group && t.parent !== eng.scene) t = t.parent; return t; }

  /** Grava a rede a partir dos ganchos no MUNDO: escolhe o referencial do objeto (x local ao longo da rede, z = lado das normais), centraliza
   *  a caixa dos ganchos na origem (base em y = 0) e cria o objeto novo ou atualiza o existente (em todas as cópias abertas do mapa). */
  async function aplicarMundo(id, pts) {
    const v = window.View3D, map = v && v._map, eng = v && v._engine; if (!map || !eng) return null;
    const T = eng.THREE, A = pts.map(olhal), pol = poligono(T, A);
    let n = pol.n.slice(); const mn = pts.reduce((a, h) => [a[0] + h.n[0], a[1] + h.n[1], a[2] + h.n[2]], [0, 0, 0]); if (dot3(n, mn) < 0) n = n.map((x) => -x);
    const o0 = id ? (map.objects || []).find((x) => x.id === id) : null, nh = Math.hypot(n[0], n[2]);
    const rotY = Math.abs(n[1]) < 0.85 && nh > 0.2 ? Math.atan2(n[0], n[2]) : (o0 ? (window.objAnguloToRotY ? objAnguloToRotY(o0.angulo) : -(o0.angulo || 0)) : 0);
    const X = [Math.cos(rotY), 0, -Math.sin(rotY)], Z = [Math.sin(rotY), 0, Math.cos(rotY)];
    const O0 = pol.c, loc = (w) => { const d = sub3(w, O0); return [dot3(d, X), d[1], dot3(d, Z)]; };
    let mi = [Infinity, Infinity, Infinity], ma = [-Infinity, -Infinity, -Infinity];
    pts.forEach((h, i) => [loc(h.w), loc(A[i])].forEach((l) => { for (let k = 0; k < 3; k++) { mi[k] = Math.min(mi[k], l[k]); ma[k] = Math.max(ma[k], l[k]); } }));
    const cc = [(mi[0] + ma[0]) / 2, mi[1], (mi[2] + ma[2]) / 2], O = [O0[0] + X[0] * cc[0] + Z[0] * cc[2], O0[1] + cc[1], O0[2] + X[2] * cc[0] + Z[2] * cc[2]];
    const base = { w: r3(Math.max(0.02, ma[0] - mi[0])), d: r3(Math.max(0.02, ma[2] - mi[2])), h: r3(Math.max(0.02, ma[1] - mi[1])) };
    const ganchos = pts.map((h) => { const l = loc(h.w); const g = { p: [r4(l[0] - cc[0]), r4(l[1] - cc[1]), r4(l[2] - cc[2])], n: [r4(dot3(h.n, X)), r4(h.n[1]), r4(dot3(h.n, Z))], w: h.w.map(r4) }; if (h.ref) g.ref = h.ref; return g; });
    const alt = map.alturaPiso || 2.8, piso = o0 ? (o0.piso || 0) : Math.max(0, Math.floor((O[1] + 0.05) / alt));
    const campos = { x: r4(O[0]), y: r4(O[2]), angulo: r4(-rotY), piso, elevacao: r4(O[1] - piso * alt), semY0: true, largura: base.w, profundidade: base.d, altura: base.h };
    let alvo = o0;
    if (!o0) {
      if (!window.Mapping || !Mapping.addObject) return null;
      alvo = Mapping.addObject(map, campos.x, campos.y, TIPO_REDE, Object.assign({ modelo: 'malha5', layerId: v._layerIdParaNovosItens ? v._layerIdParaNovosItens() : undefined, redeAP: Object.assign({}, PAD_REDE, { ganchos, base }) }, campos));
      delete alvo._odElevPadrao;
      try { await v._afterObjectAddedIncremental(alvo); } catch (e) { console.warn('[Rede anti-pássaros] criar:', e); }
    } else {
      const fn = (o) => { Object.assign(o, campos); o.redeAP = Object.assign({}, o.redeAP || {}, { ganchos, base }); delete o._odElevPadrao; };
      if (window.InfraTipos) { InfraTipos.paraTodos(id, fn); InfraTipos.refazer(id); InfraTipos.salvar(map); } else { fn(o0); try { eng.rebuildObjectIncremental(o0); } catch (e) { /* ignora */ } }
    }
    /* acerto fino da altura: a base do objeto no motor pode não ser exatamente piso × pé-direito (terreno, subsolo…) */
    const g = Modo._grupo(alvo.id);
    if (g) { g.updateMatrixWorld(true); const wp = new T.Vector3(); g.getWorldPosition(wp); const dy = O[1] - wp.y;
      if (Math.abs(dy) > 0.004) { const fn = (o) => { o.elevacao = r4((+o.elevacao || 0) + dy); }; if (window.InfraTipos) { InfraTipos.paraTodos(alvo.id, fn); InfraTipos.refazer(alvo.id); InfraTipos.salvar(map); } else { fn(alvo); try { eng.rebuildObjectIncremental(alvo); } catch (e) { /* ignora */ } } } }
    return alvo;
  }

  // botão "🕊️ Rede" do cabeçalho do Ver em 3D
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-rede-antipassaros'); if (b) { e.stopPropagation(); if (Modo.st) Modo.cancelar(); else Modo.iniciar(null); } }, true);

  // ═══════════════════════════════ PASSARINHEIRO ═══════════════════════════════
  /* perfis do vão (fração da altura da onda, 0 = apoio, 1 = topo da onda) em função de u ∈ [0, 1) dentro de um passo */
  const sen = (u) => (1 - Math.cos(TAU * u)) / 2;
  const trapezio = (crista, rampa) => (u) => { const d = Math.abs(u - 0.5), ch = crista / 2; return d <= ch ? 1 : d <= ch + rampa ? 1 - (d - ch) / rampa : 0; };
  const romana = (u) => (u < 0.58 ? 0 : Math.pow(Math.sin(Math.PI * (u - 0.58) / 0.42), 0.75));
  const portuguesa = (u) => (u < 0.62 ? 0.12 * (1 - Math.sin(Math.PI * u / 0.62)) : 0.12 + 0.88 * Math.sin(Math.PI * (u - 0.62) / 0.38));
  const francesa = (u) => Math.max(0.15, u >= 0.6 ? Math.sin(Math.PI * (u - 0.6) / 0.4) : 0, u >= 0.2 && u <= 0.36 ? 0.45 * Math.sin(Math.PI * (u - 0.2) / 0.16) : 0);
  const colonial = (u) => (u < 0.42 ? 0.14 * (1 - Math.sin(Math.PI * u / 0.42)) : 0.14 + 0.86 * Math.pow(Math.sin(Math.PI * (u - 0.42) / 0.58), 0.8));
  const PERFIS = {
    ondulada6: { rot: 'Telha ondulada de fibrocimento 6 mm', passo: 0.177, onda: 0.051, f: sen, w: 1.10, mat: 'pvc', cor: 0xa7abae, info: 'Passo de 177 mm, onda de 51 mm; 1 telha = 1,10 m (útil 1,05 m)' },
    tp25: { rot: 'Telha trapezoidal metálica TP25', passo: 0.205, onda: 0.025, f: trapezio(0.03 / 0.205, 0.025 / 0.205), w: 1.025, mat: 'galvanizada', info: 'Altura de 25 mm, passo ≈ 205 mm (estimado), largura útil ≈ 1,02 m' },
    tp40: { rot: 'Telha trapezoidal metálica TP40', passo: 0.25, onda: 0.04, f: trapezio(0.06 / 0.25, 0.03 / 0.25), w: 1.0, mat: 'galvanizada', info: 'Altura de 40 mm, passo de 250 mm, crista de 60 mm' },
    romana: { rot: 'Telha cerâmica romana', passo: 0.19, onda: 0.065, f: romana, w: 1.0, mat: 'pvc', cor: 0xb5532f, info: 'Bica plana + capa redonda; passo ≈ 19 cm (16 peças/m²)' },
    portuguesa: { rot: 'Telha cerâmica portuguesa', passo: 0.19, onda: 0.06, f: portuguesa, w: 1.0, mat: 'pvc', cor: 0xb5532f, info: 'Bica côncava + capa (perfil em S); passo ≈ 19 cm (16 peças/m²)' },
    francesa: { rot: 'Telha cerâmica francesa (Marselha)', passo: 0.20, onda: 0.035, f: francesa, w: 1.0, mat: 'pvc', cor: 0xb5532f, info: 'Perfil baixo com nervuras; passo ≈ 20 cm (15 peças/m²)' },
    colonial: { rot: 'Telha cerâmica colonial (capa e canal)', passo: 0.17, onda: 0.10, f: colonial, w: 1.0, mat: 'pvc', cor: 0xb5532f, info: 'Fundo do canal até o topo da capa ≈ 10 cm; passo ≈ 17 cm' },
    pente: { rot: 'Pente universal (dentes flexíveis)', passo: 0.006, onda: 0.075, f: () => 1, w: 1.0, mat: 'pp', info: 'Polipropileno preto, 1 m, dentes de 7,5 cm e base de 2,7 cm — ondas até 6,5 cm (todos os perfis, menos telha plana)' },
  };
  const MATERIAIS_P = {
    pvc: { rot: 'PVC rígido', cor: 0xd8d8d2, esp: 0.003, metal: false },
    pead: { rot: 'Polietileno (PEAD)', cor: 0x26272a, esp: 0.003, metal: false },
    pp: { rot: 'Polipropileno', cor: 0x1f2022, esp: 0.0025, metal: false },
    galvanizada: { rot: 'Chapa de aço galvanizada (0,65 mm)', cor: 0xb9bec3, esp: 0.0012, metal: true },
    prepintada: { rot: 'Chapa de aço pré-pintada (0,65 mm)', cor: 0xeeeeea, esp: 0.0012, metal: true },
  };
  const ENCAIXES = { apoio: 'Sobre terça, parede ou laje (aba horizontal parafusada)', 'viga-calha': 'Na viga-calha (a placa desce 3 cm na frente da borda da aba e a aba horizontal apoia por cima)', placa: 'Só a placa (colada ou argamassada no vão)' };
  const passCfg = (o) => { const pf = PERFIS[(o && o.modelo)] || PERFIS.ondulada6; return Object.assign({ encaixe: 'apoio', material: pf.mat, passo: null, onda: null, fase: 0, aba: null }, (o && o.passarinheiro) || {}); };

  function construirPass(P, c, mid) {
    const { T, K, W, H, D, obj, cor } = c, pf = PERFIS[mid] || PERFIS.ondulada6, s = passCfg(Object.assign({}, obj, { modelo: mid })), mt = MATERIAIS_P[s.material] || MATERIAIS_P.pvc;
    const corBase = cor != null ? cor : (pf.cor != null && !mt.metal && s.material === 'pvc' ? pf.cor : mt.cor), mat = mt.metal ? K.pintado(corBase) : K.plastico(corBase, 0.6);   /* chapa: metálico moderado (o metálico cheio fica preto sem reflexo do ambiente) */
    const e = mt.esp, parafuso = K.metal(0x9aa0a6, 0.3);
    if (mid === 'pente') {   /* base com furos + dentes flexíveis (passarinheira tipo pente) */
      const hb = 0.008, ht = Math.max(0.01, H - hb), passoD = 0.006, nD = Math.max(1, Math.floor((W - 0.004) / passoD));
      P.caixa(W, hb, D, 0, hb / 2, 0, mat, { tinta: true });
      for (let i = 0; i < nD; i++) { const x = -W / 2 + 0.002 + passoD * (i + 0.5); P.caixa(0.0035, ht + 0.0005, 0.0012, x, hb - 0.0005 + (ht + 0.0005) / 2, D * 0.12, mat, { tinta: true }); }
      for (let x = -W / 2 + 0.1; x < W / 2 - 0.05; x += 0.25) P.cil(0.005, 0.005, 0.003, x, hb + 0.001, -D * 0.28, parafuso, { seg: 10 });
      return;
    }
    const passo = Math.max(0.03, num(s.passo, pf.passo)), A = Math.max(0.005, Math.min(H - 0.003, num(s.onda, pf.onda))), base = Math.max(0.003, H - A), fase = num(s.fase, 0);
    /* placa: borda de cima com o recorte da onda */
    const N = Math.max(8, Math.min(900, Math.ceil(W / passo * 32))), sh = new T.Shape();
    const yPe = s.encaixe === 'viga-calha' ? -0.03 : 0;   /* na viga-calha a placa desce 3 cm na frente da borda da aba (aba em "L" invertido que abraça a borda) */
    sh.moveTo(-W / 2, yPe); sh.lineTo(W / 2, yPe);
    for (let i = N; i >= 0; i--) { const x = -W / 2 + W * i / N, u = ((((x + W / 2 + fase) / passo) % 1) + 1) % 1; sh.lineTo(x, base + A * pf.f(u)); }
    sh.closePath();
    const zPl = s.encaixe === 'placa' ? 0 : D / 2 - e / 2;
    P.extrudar(sh, e, 0, 0, zPl, mat, { tinta: true, curva: 1 });
    if (s.encaixe === 'placa') return;
    /* aba horizontal atrás da placa (encostada, sem sobrepor) + parafusos */
    const dA = Math.max(0.01, D - e);
    P.caixa(W, e, dA, 0, e / 2, -e / 2, mat, { tinta: true });
    for (let x = -W / 2 + 0.08; x < W / 2 - 0.04; x += 0.25) P.cil(0.0055, 0.0055, 0.003, x, e + 0.0012, -D / 2 + dA * 0.45, parafuso, { seg: 10 });   /* [253ª] a base do parafuso fica dentro da aba (antes 0,2 mm acima da face de baixo da chapa fina: z-fighting visto de baixo) */
  }
  const modeloPass = (k) => { const pf = PERFIS[k]; return { rotulo: 'Passarinheiro para ' + pf.rot.replace(/^Telha /, 'telha ').replace(/^Pente/, 'qualquer telha — pente'), info: pf.info, w: pf.w, d: k === 'pente' ? 0.027 : 0.04, h: r3(pf.onda + (k === 'pente' ? 0.008 : 0.012)), y0: 0, build: (P, c) => construirPass(P, c, k) }; };
  const modelosPass = {}; Object.keys(PERFIS).forEach((k) => { modelosPass[k] = modeloPass(k); });
  registrar(TIPO_PASS, {
    rotulo: 'Passarinheiro (fechamento de beiral / bloqueador de pássaros)', padrao: 'ondulada6', semEmpilhar: true,
    modelos: modelosPass,
    painelExtra: (obj) => {
      const mid = window.ObjDet.modeloDe(obj), pf = PERFIS[mid] || PERFIS.ondulada6, s = passCfg(obj);
      const sel = (id, rot, mapa, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + Object.keys(mapa).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(mapa[k].rot || mapa[k]) + '</option>').join('') + '</select></label>';
      const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      const formatos = {}; Object.keys(PERFIS).forEach((k) => { formatos[k] = PERFIS[k].rot; });
      return '<div class="map-panel-section"><div class="map-panel-section-title">🐦 Passarinheiro</div>'
        + sel('pas-formato', 'Formato do vão (telha)', formatos, mid, 'Escolhe o recorte da placa pelo perfil da telha (o mesmo que o Modelo acima, mas mantendo o comprimento digitado em Forma)')
        + (mid !== 'pente' ? sel('pas-encaixe', 'Encaixe', ENCAIXES, s.encaixe, 'Como a peça é presa: aba parafusada, aba em L na viga-calha ou só a placa') : '')
        + sel('pas-mat', 'Material', MATERIAIS_P, s.material, 'Plástico (PVC, polietileno, polipropileno) ou chapa metálica')
        + (mid !== 'pente' ? campo('Passo da onda (cm)', 'pas-passo', +(num(s.passo, pf.passo) * 100).toFixed(1), ' min="3" max="60" step="0.1"', 'Distância de uma crista à próxima (ajuste ao vão da sua telha)')
          + campo('Altura da onda (cm)', 'pas-onda', +(num(s.onda, pf.onda) * 100).toFixed(1), ' min="0.5" max="20" step="0.1"', 'Do apoio ao topo da onda; o resto da Altura (Forma) é a base da placa')
          + campo('Deslocamento da onda (cm)', 'pas-fase', +(num(s.fase, 0) * 100).toFixed(1), ' min="-60" max="60" step="0.5"', 'Empurra o recorte para alinhar as cristas com as da telha') : '')
        + '<div style="font-size:11px;opacity:.75">' + esc(pf.info) + '. Largura (Forma) = comprimento da peça; Altura = base + onda; Profundidade = aba.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p) => salvar({ passarinheiro: Object.assign({}, (obj && obj.passarinheiro) || {}, p) });
      const ligar = (id, fn) => panel.querySelector('#' + id)?.addEventListener('change', (e) => fn(e.target));
      ligar('pas-formato', (e) => { const pf = PERFIS[e.value]; if (!pf) return; const p = Object.assign({}, (obj && obj.passarinheiro) || {}); delete p.passo; delete p.onda; if (!(obj.passarinheiro && obj.passarinheiro.material)) p.material = pf.mat; salvar({ modelo: e.value, passarinheiro: p, altura: r3(pf.onda + (e.value === 'pente' ? 0.008 : 0.012)), profundidade: e.value === 'pente' ? 0.027 : Math.max(0.02, +obj.profundidade || 0.04) }); reabrir(panel, obj, ctx); });
      ligar('pas-encaixe', (e) => up({ encaixe: e.value }));
      ligar('pas-mat', (e) => up({ material: e.value }));
      const n = (id, fn) => ligar(id, (e) => { const v = parseFloat(String(e.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); });
      n('pas-passo', (v) => up({ passo: Math.max(0.03, Math.min(0.6, v / 100)) }));
      n('pas-onda', (v) => { const a = Math.max(0.005, Math.min(0.2, v / 100)); const pf = PERFIS[window.ObjDet.modeloDe(obj)] || PERFIS.ondulada6, base = Math.max(0.003, num(obj.altura, pf.onda + 0.012) - num((obj.passarinheiro || {}).onda, pf.onda)); salvar({ passarinheiro: Object.assign({}, obj.passarinheiro || {}, { onda: a }), altura: r3(base + a) }); });
      n('pas-fase', (v) => up({ fase: Math.max(-0.6, Math.min(0.6, v / 100)) }));
    },
  });

  // ─────────────────────────── catálogo (ícone e categoria) ───────────────────────────
  const ICONES = {
    [TIPO_REDE]: { cor: 0x2b2d31, svg: '<path d="M4 4h16v16H4z"/><path d="M4 9l5-5M4 14l10-10M4 19l15-15M9 20l11-11M14 20l6-6M9 4l11 11M4 4l16 16M4 9l11 11M4 14l6 6M14 4l6 6"/>' },
    [TIPO_PASS]: { cor: 0xa7abae, svg: '<path d="M3 18h18v-5"/><path d="M3 18v-5c1.5-3 3-3 4.5 0s3 3 4.5 0 3-3 4.5 0 3 3 4.5 0"/><path d="M8 10l2-2 2 1"/>' },
  };
  [TIPO_REDE, TIPO_PASS].forEach((tipo) => {
    const def = window.ObjDet.REG[tipo], m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: 'estrutura', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: ICONES[tipo].cor }, icone: ICONES[tipo].svg, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'estrutura');
    registrar(tipo, def);
  });
  window.ODRedeAntipassaros = { iniciar: (id) => Modo.iniciar(id), cancelar: () => Modo.cancelar(), concluir: () => Modo.concluir(), reancorar: (id) => Modo.reancorar(id), modoAtivo: () => Modo.modoAtivo(), _modo: Modo, redeCfg, ganchosLocais, poligono, aplicarMundo };
  window.ODPassarinheiro = { PERFIS, MATERIAIS_P, ENCAIXES, passCfg };
})();
