/* =====================================================================================================================
 * js/objetos/od-arranha-ceu-compacto.js — [238ª rodada, 13/10/2026] ARRANHA-CÉU COMO OBJETO ÚNICO (tipo 'arranha-ceu-compacto').
 *
 * Pedido: "faça a versão dos arranha-céus assim como no teatro, não com peças únicas, isto deve ser opcional. Assim o arranha céu pode ser com
 * peças únicas (milhares) ou não (podendo renderizar mais rápido)."
 *
 * DUAS VERSÕES, À ESCOLHA:
 *   • "Arranha-céu (agrupamento de peças)" — o de sempre (od-arranha-ceu.js): cada parede, móvel e equipamento é um objeto do mapa (~9 mil),
 *     editável um a um, com grafos elétrico/hidráulico/rede, construção por andar sob demanda e casca opaca vista de fora.
 *   • "Arranha-céu (objeto único — mais rápido)" — ESTE arquivo: um objeto só, montado como o teatro/ópera:
 *       – EXTERIOR fundido por material (pele de vidro com montantes e testeiras numa textura repetida por vão × andar — as 4 fachadas usam o
 *         MESMO material, então são 1 chamada de desenho; térreo envidraçado, marquise, coroamento, casa de máquinas, chillers, mastro):
 *         ~15 chamadas de desenho para o prédio inteiro, visto de fora. O vidro da pele só tem a face de fora (de dentro se vê a cidade).
 *       – INTERIOR por SETORES = ANDARES: nada do interior existe com a câmera longe. Chegando perto do térreo, só o térreo (lobby) é montado;
 *         dentro do prédio, só o andar da câmera e os vizinhos (±1) — e dos vizinhos só o núcleo (escadas, poços, paredes) fica visível.
 *         Um andar por quadro é construído; os que ficam a mais de 2 andares da câmera são descartados (dispose). Cada andar ainda passa
 *         pelo InteriorCulling (distância de renderização) e pelo ChunkCulling (malhas fundidas cortadas em blocos de 8 m para o frustum
 *         culling) — os mesmos do teatro.
 *       – NÚCLEO igual ao do prédio de peças (24 × 10 m): hall dos elevadores (4 cabines frente a frente), 2 escadas em "U" nas pontas (20
 *         espelhos de 18 cm, 2 lances + patamar), sanitários, copa, DML, shaft, sala elétrica e sala de telecom. Andares-tipo com estações de
 *         trabalho (mesa, cadeira e monitor em InstancedMesh: 3 chamadas de desenho por andar), salas de reunião de vidro nos cantos, forro
 *         com luminárias embutidas; térreo com recepção (robô recepcionista que fala), catracas, sofás e portas de vidro automáticas.
 *       – CIRCULAÇÃO: as escadas são andáveis (Estruturas: lances como rampas, patamares e lajes com os furos das escadas); o ELEVADOR é
 *         chamado com E no hall: painel com os andares, viagem com aceleração/freio (a cabine sobe no poço; durante a viagem nenhum andar fica
 *         montado), chegada com gongo.
 *   Conversão nos dois sentidos: no painel deste objeto, "🧩 Converter em peças individuais" gera o prédio de peças no mesmo lugar (e o
 *   totem dele ganha "🏢 Compactar em objeto único", que volta a esta versão). Configuração (nome, andares, cor da fachada) em obj.arranha.
 * Medidas: pé-direito 3,6 m (piso a piso), escada pela fórmula de Blondel (2e + p = 64 cm), núcleo e planta do od-arranha-ceu.js (pesquisa,
 * seção 26). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const PE = 3.6, FORRO = 0.6;   /* piso a piso; plenum do forro */
  const CU = 12, CV = 5, CC = 1.4, EU = 2.6;   /* núcleo: meia largura, meia profundidade, meia largura do hall, largura de um poço */
  const MODELOS = { torre_10: 10, torre_16: 16, torre_24: 24, torre_30: 30 };
  const FACHADAS = {
    azul: { rot: 'Azul (vidro refletivo)', c0: '#163a57', c1: '#5b8fb8', esp: '#1c2a38', perfil: 0x9aa4ae },
    verde: { rot: 'Verde', c0: '#12423a', c1: '#5fa597', esp: '#1a2f2a', perfil: 0xa4ada8 },
    bronze: { rot: 'Bronze', c0: '#3d2c1f', c1: '#a7835c', esp: '#2a2019', perfil: 0x6b5a48 },
    prata: { rot: 'Prata (espelhado)', c0: '#5d6974', c1: '#d7dee5', esp: '#3a424a', perfil: 0xc9ced3 },
  };
  const FRASES = ['Bom dia! Bem-vindo à torre. Os elevadores ficam logo atrás das catracas.', 'Para subir, chame o elevador com a tecla E no hall e escolha o andar.', 'As escadas de emergência ficam nas pontas do núcleo, atrás das portas corta-fogo.', 'Os sanitários e a copa ficam no núcleo de cada andar.', 'Tenha um ótimo dia!'];
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };

  function cfgDe(o) {
    const c = Object.assign({ andares: MODELOS[o && o.modelo] || 24, nome: 'TORRE CORPORATIVA', slogan: 'Centro Empresarial', fachada: 'azul' }, (o && o.arranha) || {});
    c.andares = Math.round(cl(+c.andares || 24, 6, 40)); if (!FACHADAS[c.fachada]) c.fachada = 'azul';
    c.W = cl(+(o && o.largura) || 46, 40, 60); c.D = cl(+(o && o.profundidade) || 32, 28, 45); c.H = c.andares * PE;
    return c;
  }

  /* ─────────────────────────── planta do núcleo (local: x na largura, z na profundidade; frente/entrada em +z) ─────────────────────────── */
  const _pl = new Map();
  function plano(c) {
    const k = c.W + 'x' + c.D; if (_pl.has(k)) return _pl.get(k);
    const W = c.W, D = c.D, esc = [];
    [{ n: 'A', sx: -1, sz: 1 }, { n: 'B', sx: 1, sz: -1 }].forEach((e) => {
      const sx = e.sx, sz = e.sz, z0 = sz > 0 ? CC + 0.1 : -CV, z1 = sz > 0 ? CV : -CC - 0.1;
      const land = sx < 0 ? [-CU, -CU + 1.4] : [CU - 1.4, CU], voo = sx < 0 ? [-CU + 1.4, -CU + 4.2] : [CU - 4.2, CU - 1.4], meio = sx < 0 ? [-CU + 4.2, -CU + 5.6] : [CU - 5.6, CU - 4.2];
      const b1 = sz > 0 ? [z0, z0 + 1.65] : [z1 - 1.65, z1], b2 = sz > 0 ? [z1 - 1.65, z1] : [z0, z0 + 1.65];
      esc.push(Object.assign(e, { z0, z1, x0: Math.min(land[0], meio[0]), x1: Math.max(land[1], meio[1]), land, voo, meio, b1, b2, porta: { x: (land[0] + land[1]) / 2, z: sz * CC } }));
    });
    const elev = []; [-1, 1].forEach((r) => [[-EU, 0], [0, EU]].forEach(([a, b], i) => elev.push({ r, x0: a, x1: b, z0: r > 0 ? CC : -CV, z1: r > 0 ? CV : -CC, porta: { x: (a + b) / 2, z: r * CC }, n: (r > 0 ? 'N' : 'S') + (i + 1) })));
    const salas = [
      { id: 'wcm', nome: 'Sanitário masculino', r: 1, x0: -6.4, x1: -EU }, { id: 'wcf', nome: 'Sanitário feminino', r: 1, x0: EU, x1: 6.6 }, { id: 'copa', nome: 'Copa', r: 1, x0: 6.6, x1: 10.4 }, { id: 'dml', nome: 'DML', r: 1, x0: 10.4, x1: CU },
      { id: 'shaft', nome: 'Shaft técnico', r: -1, x0: -CU, x1: -10.4 }, { id: 'eletrica', nome: 'Sala elétrica', r: -1, x0: -10.4, x1: -7.6 }, { id: 'telecom', nome: 'Telecom (rack)', r: -1, x0: -7.6, x1: -4.6 }, { id: 'deposito', nome: 'Depósito', r: -1, x0: -4.6, x1: -EU }, { id: 'wca', nome: 'Sanitário acessível', r: -1, x0: EU, x1: 6.4 },
    ];
    salas.forEach((s) => { s.z0 = s.r > 0 ? CC : -CV; s.z1 = s.r > 0 ? CV : -CC; s.porta = { x: (s.x0 + s.x1) / 2, z: s.r * CC, w: s.id === 'shaft' ? 0.7 : 0.9 }; });
    const furos = esc.map((e) => ({ x0: Math.min(e.voo[0], e.meio[0]), x1: Math.max(e.voo[1], e.meio[1]), z0: e.z0, z1: e.z1 }));
    /* [239ª] poços dos elevadores: furo em todas as lajes (o poço atravessa o prédio, como as escadas) */
    const furosElev = elev.map((e) => ({ x0: e.x0 + 0.1, x1: e.x1 - 0.1, z0: Math.min(e.z0, e.z1) + (e.r > 0 ? 0.12 : 0.1), z1: Math.max(e.z0, e.z1) - (e.r > 0 ? 0.1 : 0.12) }));
    const P = { W, D, esc, elev, salas, furos, furosElev, furosTodos: furos.concat(furosElev) };
    _pl.set(k, P); return P;
  }
  /** Retângulo menos furos (alinhados aos eixos): faixas em x, intervalos livres em z. → [{x0,x1,z0,z1}] */
  function retMenos(r, furos) {
    const xs = [r.x0, r.x1]; furos.forEach((f) => { if (f.x0 > r.x0 && f.x0 < r.x1) xs.push(f.x0); if (f.x1 > r.x0 && f.x1 < r.x1) xs.push(f.x1); });
    xs.sort((a, b) => a - b); const out = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1]; if (b - a < 1e-3) continue; const m = (a + b) / 2;
      const zs = furos.filter((f) => f.x0 < m && f.x1 > m).map((f) => [Math.max(r.z0, f.z0), Math.min(r.z1, f.z1)]).filter((q) => q[1] > q[0]).sort((p, q) => p[0] - q[0]);
      let z = r.z0; zs.forEach(([z0, z1]) => { if (z0 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: z0 }); z = Math.max(z, z1); }); if (r.z1 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: r.z1 });
    }
    return out;
  }
  /** Segmentos de parede ao longo de x (em z fixo) com vãos [{x, w}] → [[x0, x1]] */
  function trechos(a, b, vaos) {
    const v = (vaos || []).map((q) => [q.x - q.w / 2, q.x + q.w / 2]).filter((q) => q[1] > a && q[0] < b).sort((p, q) => p[0] - q[0]); const out = []; let x = a;
    v.forEach(([v0, v1]) => { if (v0 > x + 0.02) out.push([x, v0]); x = Math.max(x, v1); }); if (b > x + 0.02) out.push([x, b]); return out;
  }

  /* ─────────────────────────── texturas e materiais (compartilhados por motor) ─────────────────────────── */
  function texCanvas(T, w, h, desenhar) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true }; return t; }
  /** Um vão (1,5 m) × um andar (3,6 m) da pele de vidro: vidro com reflexo do céu, testeira opaca (0,9 m) e montantes. */
  function desenharVao(F) {
    return (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, F.c1); gr.addColorStop(0.45, F.c0); gr.addColorStop(0.7, F.c1); gr.addColorStop(1, F.c0); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.55, 0); g.lineTo(w * 0.2, h * 0.75); g.lineTo(0, h * 0.75); g.closePath(); g.fill();
      g.fillStyle = F.esp; g.fillRect(0, h * 0.75, w, h * 0.25);   /* testeira (spandrel) */
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h * 0.75, w, 3);
      g.fillStyle = '#c3cbd3'; g.fillRect(0, 0, 4, h); g.fillRect(0, h - 4, w, 4); g.fillRect(0, h * 0.75 - 2, w, 3);   /* montante e travessas */
    };
  }
  function mats(eng, c) {
    const T = eng.THREE, M = eng._arranhaCompacto || (eng._arranhaCompacto = {}), F = FACHADAS[c.fachada], kf = 'f_' + c.fachada;
    const std = (o) => { const m = new T.MeshStandardMaterial(o); m.userData.odCompartilhado = true; return m; };
    if (!M[kf]) M[kf] = std({ map: texCanvas(T, 128, 256, desenharVao(F)), roughness: 0.18, metalness: 0.55, side: T.FrontSide });
    if (!M.forro) { const t = texCanvas(T, 256, 256, (g, w, h) => { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } g.fillStyle = '#fffdf3'; g.fillRect(w * 0.31, h * 0.06, w * 0.38, h * 0.13); g.fillRect(w * 0.31, h * 0.56, w * 0.38, h * 0.13); }); const e = texCanvas(T, 256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6dc'; g.fillRect(w * 0.31, h * 0.06, w * 0.38, h * 0.13); g.fillRect(w * 0.31, h * 0.56, w * 0.38, h * 0.13); }); M.forro = std({ map: t, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0.9, roughness: 0.9, metalness: 0, side: T.DoubleSide }); }
    if (!M.carpete) M.carpete = std({ map: texCanvas(T, 128, 128, (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const k = Math.random() * 30 - 15; g.fillStyle = 'rgba(' + (75 + k | 0) + ',' + (85 + k | 0) + ',' + (99 + k | 0) + ',0.6)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(0,0,0,0.18)'; g.strokeRect(0, 0, w, h); }), roughness: 0.95, metalness: 0 });
    if (!M.porcelanato) M.porcelanato = std({ map: texCanvas(T, 256, 256, (g, w, h) => { g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(150,140,125,' + (0.05 + Math.random() * 0.08) + ')'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.bezierCurveTo(Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h); g.stroke(); } g.strokeStyle = 'rgba(90,85,78,0.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }), roughness: 0.25, metalness: 0.05 });
    if (!M.divisoria) { M.divisoria = new T.MeshLambertMaterial({ color: 0xd7e8f2, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }); M.divisoria.userData.odCompartilhado = true; }
    if (!M.escada) M.escada = std({ color: 0x9ca3af, roughness: 0.8, metalness: 0 });
    return M;
  }
  /** Escala as UVs de uma geometria plana (para a textura repetir por vão/andar sem material próprio por fachada). */
  function uvEscala(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return g; }

  /* ─────────────────────────── EXTERIOR (fundido por material) ─────────────────────────── */
  function construir(P, c) {
    const { T, K, obj, engine } = c, cf = cfgDe(obj), W = cf.W, D = cf.D, N = cf.andares, H = cf.H, F = FACHADAS[cf.fachada];
    const M = engine ? mats(engine, cf) : null, matPele = M ? M['f_' + cf.fachada] : K.vidro(0x335577, 0.9);
    const perfil = K.metal(F.perfil, 0.35), concreto = K.pintado(0xb8b4ab), escuro = K.pintado(0x30363d);
    /* pele de vidro do 1º andar à cobertura: 4 planos com o MESMO material (UV = vãos × andares) */
    const hP = H - PE, yP = PE + hP / 2;
    [[W, 0, D / 2, 0], [W, 0, -D / 2, Math.PI], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, -Math.PI / 2]].forEach(([w, x, z, ry]) => P.add(uvEscala(new T.PlaneGeometry(w, hP), w / 1.5, (N - 1)), matPele, x, yP, z, { ry }));
    /* testeiras salientes a cada andar e cantoneiras */
    for (let k = 1; k <= N; k++) { const y = k * PE; P.caixa(W + 0.16, 0.12, 0.08, 0, y, D / 2 + 0.04, perfil); P.caixa(W + 0.16, 0.12, 0.08, 0, y, -D / 2 - 0.04, perfil); P.caixa(0.08, 0.12, D, W / 2 + 0.04, y, 0, perfil); P.caixa(0.08, 0.12, D, -W / 2 - 0.04, y, 0, perfil); }
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => P.caixa(0.3, H, 0.3, sx * W / 2, H / 2, sz * D / 2, perfil));
    /* térreo envidraçado (vidro claro com caixilhos) — a porta de entrada (portas automáticas) fica na frente, no meio */
    const vT = K.vidro(0xa9c6d8, 0.32);
    [[W, 0, D / 2, 0], [W, 0, -D / 2, Math.PI], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, -Math.PI / 2]].forEach(([w, x, z, ry], i) => {
      if (i === 0) { [[-W / 2, -2.2], [2.2, W / 2]].forEach(([a, b]) => P.add(new T.PlaneGeometry(b - a, PE - 0.4), vT, (a + b) / 2, (PE - 0.4) / 2, z, { ry })); P.add(new T.PlaneGeometry(4.4, PE - 3.0), vT, 0, 2.6 + (PE - 3.0) / 2 - 0.2, z, { ry }); }
      else P.add(new T.PlaneGeometry(w, PE - 0.4), vT, x, (PE - 0.4) / 2, z, { ry });
      const n = Math.round(w / 1.5), lado = i >= 2; for (let j = 0; j <= n; j++) { const t = -w / 2 + w * j / n; if (i === 0 && Math.abs(t) < 2.1) continue; if (lado) P.caixa(0.08, PE - 0.4, 0.1, x, (PE - 0.4) / 2, t, perfil); else P.caixa(0.1, PE - 0.4, 0.08, t, (PE - 0.4) / 2, z, perfil); }
    });
    P.caixa(W + 0.2, 0.4, D + 0.2, 0, PE - 0.2, 0, escuro);   /* viga de borda do térreo */
    P.caixa(4.6, 0.12, 0.14, 0, 2.6, D / 2 + 0.02, perfil);   /* travessa da porta */
    /* portas automáticas (2 folhas que deslizam — animadas no quadro) */
    [-1, 1].forEach((s) => P.sub(s * 1.05, 0, D / 2 + 0.05, { parte: 'porta' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.caixa(2.1, 2.55, 0.03, 0, 1.3, 0, K.vidro(0xcfe3ef, 0.28)); Q.caixa(2.1, 0.06, 0.06, 0, 2.55, 0, perfil); Q.caixa(0.06, 2.55, 0.06, -s * 1.02, 1.3, 0, perfil); Q.caixa(0.04, 0.5, 0.05, -s * 0.9, 1.1, 0.04, K.cromo()); }));
    /* marquise com o nome e calçada */
    P.caixa(12, 0.35, 4.5, 0, 3.55, D / 2 + 2.25, concreto); [-5.4, 5.4].forEach((x) => P.cil(0.16, 0.16, 3.4, x, 1.7, D / 2 + 4.1, perfil, { seg: 12 }));
    const nome = String(cf.nome || 'TORRE').slice(0, 28), chave = ('arranhaCompacto_nome_' + nome + '_' + cf.fachada).replace(/[^\w]/g, '_');
    P.caixa(10, 0.6, 0.06, 0, 3.55, D / 2 + 4.52, K.textura(chave, (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2e8f0'; g.font = 'bold ' + Math.round(h * 0.62) + 'px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 2); }, 512, 32, { emissive: 0x333333 }));
    P.caixa(W + 8, 0.12, D + 8, 0, 0.06, 0, K.pintado(0x9a9a92));   /* calçada/pódio */
    /* coroamento: platibanda, laje de cobertura, casa de máquinas, casas de escada, chillers, reservatório, mastro com farol */
    P.caixa(W, 0.3, D, 0, H + 0.15, 0, concreto);
    [[W + 0.3, 0.25, 0, D / 2], [W + 0.3, 0.25, 0, -D / 2], [0.25, D, W / 2, 0], [0.25, D, -W / 2, 0]].forEach(([w, d, x, z]) => P.caixa(w, 1.3, d, x, H + 0.65, z, perfil));
    P.caixa(2 * EU + 1, 4.2, 2 * CV, 0, H + 2.1, 0, concreto); P.caixa(2 * EU + 1.2, 0.2, 2 * CV + 0.2, 0, H + 4.3, 0, escuro);
    plano(cf).esc.forEach((e) => { P.caixa(e.x1 - e.x0, 3.2, e.z1 - e.z0 + 0.2, (e.x0 + e.x1) / 2, H + 1.6, (e.z0 + e.z1) / 2, concreto); P.caixa(1.0, 2.1, 0.05, e.porta.x, H + 1.05, e.sz > 0 ? e.z0 - 0.08 : e.z1 + 0.08, K.pintado(0x7f1d1d)); });
    for (let i = 0; i < 3; i++) { const x = -W / 2 + 6 + i * 5.2, z = -D / 2 + 4; P.caixa(4.2, 2.0, 2.2, x, H + 1.0, z, K.pintado(0xd1d5db)); [-1, 1].forEach((s) => P.cil(0.8, 0.8, 0.25, x + s * 1.05, H + 2.1, z, escuro, { seg: 16 })); }
    P.cil(2.2, 2.2, 3.2, W / 2 - 5, H + 1.6, -D / 2 + 4.5, K.pintado(0xe5e7eb), { seg: 20 });
    P.cil(0.08, 0.14, 14, -W / 2 + 4, H + 7, D / 2 - 4, perfil, { seg: 8 });
    P.sub(-W / 2 + 4, H + 14.2, D / 2 - 4, { parte: 'farol' }, (Q) => Q.esfera(0.25, 0, 0, 0, K.emissor(0xff2020, 2.5), { seg: 10, segV: 8 }));
    /* totem com o nome, na calçada */
    P.caixa(1.6, 2.6, 0.5, -W / 2 + 4, 1.3, D / 2 + 6.5, K.textura(chave + '_t', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = F.c1; g.fillRect(0, 0, w, 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 22px system-ui,Arial'; String(nome).split(' ').slice(0, 4).forEach((l, i) => g.fillText(l, w / 2, 70 + i * 30)); g.font = '13px system-ui'; g.fillStyle = '#cbd5e1'; g.fillText(String(cf.slogan || '').slice(0, 22), w / 2, h - 40); g.fillText(N + ' andares', w / 2, h - 18); }, 192, 300));
  }

  /* ─────────────────────────── INTERIOR: um andar (setor) ─────────────────────────── */
  function geoJunta(T, partes) { const it = partes.map(([w, h, d, x, y, z, rx]) => ({ geo: new T.BoxGeometry(w, h, d), m: new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, 0)), new T.Vector3(1, 1, 1)) })); return OD.juntar ? OD.juntar(T, it) : null; }
  function instanciar(T, geo, mat, pos, nome) { if (!pos.length || !geo) return null; const im = new T.InstancedMesh(geo, mat, pos.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1); pos.forEach(([x, y, z, a], i) => { e.set(0, a || 0, 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, s); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); im.name = nome; im.castShadow = false; im.receiveShadow = true; return im; }
  function andar(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), cf = R.cf, PL = plano(cf), W = cf.W, D = cf.D, N = cf.andares, M = mats(eng, cf), y = k * PE;
    const g = new T.Group(); g.name = 'arranhaCompacto:andar:' + k; g.userData.setorInfo = { tipo: 'andar', nome: 'Andar ' + k };
    const nucleoG = new T.Group(); nucleoG.name = 'arranhaCompacto:nucleo:' + k; const salasG = new T.Group(); salasG.name = 'arranhaCompacto:salas:' + k; const salasWrap = new T.Group(); salasWrap.name = 'arranhaCompacto:salasWrap:' + k; g.add(nucleoG); g.add(salasWrap); salasWrap.add(salasG);
    const Pn = new OD.Pecas(T, K), Ps = new OD.Pecas(T, K);
    const parede = K.pintado(0xe7e3da), nucleoMat = K.pintado(0xcfc9bd), portaMadeira = K.madeira ? K.madeira(0x8a5a33) : K.pintado(0x8a5a33), corta = K.pintado(0x991b1b), inox = K.metal(0xc0c6cc, 0.25), preto = K.pintado(0x1f2937), branco = K.pintado(0xf3f4f6), loucas = K.brilho ? K.brilho(0xf8fafc) : branco;
    const terreo = k === 0, piso = terreo ? M.porcelanato : M.carpete;
    /* piso (com os furos das escadas, exceto no térreo), forro com luminárias, peitoril, montantes internos e vidro de dentro */
    const furos = k > 0 ? PL.furosTodos : PL.furosElev;
    retMenos({ x0: -W / 2 + 0.05, x1: W / 2 - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 }, furos).forEach((r) => { const pg = uvEscala(new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), (r.x1 - r.x0) / (terreo ? 1.2 : 0.8), (r.z1 - r.z0) / (terreo ? 1.2 : 0.8)); (terreo ? Ps : Pn).add(pg, piso, (r.x0 + r.x1) / 2, y + 0.012, (r.z0 + r.z1) / 2, { rx: -Math.PI / 2 }); });
    if (k > 0) retMenos({ x0: -W / 2 + 0.05, x1: W / 2 - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 }, furos).forEach((r) => Pn.caixa(r.x1 - r.x0, 0.22, r.z1 - r.z0, (r.x0 + r.x1) / 2, y - 0.11, (r.z0 + r.z1) / 2, K.pintado(0x9a958c)));   /* laje (visível de baixo) */
    retMenos({ x0: -W / 2 + 0.05, x1: W / 2 - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 }, PL.furosTodos).forEach((r) => { const pg = uvEscala(new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), (r.x1 - r.x0) / 2.5, (r.z1 - r.z0) / 2.5); Ps.add(pg, M.forro, (r.x0 + r.x1) / 2, y + PE - FORRO, (r.z0 + r.z1) / 2, { rx: Math.PI / 2 }); });
    const vI = K.vidro(0xbfd8e6, 0.16), mont = K.metal(FACHADAS[cf.fachada].perfil, 0.35);
    [[W, 0, D / 2 - 0.06, Math.PI], [W, 0, -D / 2 + 0.06, 0], [D, W / 2 - 0.06, 0, -Math.PI / 2], [D, -W / 2 + 0.06, 0, Math.PI / 2]].forEach(([w, x, z, ry], i) => {   /* normais para dentro: de dentro se vê o vidro, de fora não (a pele opaca cobre) */
      const lado = i >= 2, n = Math.round(w / 1.5);
      if (!terreo) { Ps.add(new T.PlaneGeometry(w, PE - 0.9), vI, x, y + 0.9 + (PE - 0.9) / 2, z, { ry }); Ps.caixa(lado ? 0.12 : w, 0.9, lado ? w : 0.12, x, y + 0.45, z, K.pintado(0x2b3036)); }
      for (let j = 0; j <= n; j++) { const t = -w / 2 + w * j / n; if (terreo) continue; Ps.caixa(lado ? 0.12 : 0.05, PE - FORRO, lado ? 0.05 : 0.12, lado ? x : t, y + (PE - FORRO) / 2, lado ? t : z, mont); }
    });
    /* pilares de periferia */
    for (let x = -W / 2 + 1.2; x <= W / 2 - 1.1; x += (W - 2.4) / 6) [-1, 1].forEach((s) => (terreo && s > 0 && Math.abs(x) < 3) ? null : Ps.caixa(0.6, PE - FORRO, 0.6, x, y + (PE - FORRO) / 2, s * (D / 2 - 1.2), K.pintado(0xdedad2)));
    /* NÚCLEO: paredes externas, hall, poços, salas e escadas */
    const hN = PE - 0.02, yN = y + hN / 2, t = 0.2;
    const parX = (z, a, b, vaos, mat, alt) => trechos(a, b, vaos).forEach(([x0, x1]) => { Pn.caixa(x1 - x0, alt || hN, t, (x0 + x1) / 2, y + (alt || hN) / 2, z, mat || nucleoMat); });
    const parZ = (x, a, b, vaos, mat) => trechos(a, b, vaos).forEach(([z0, z1]) => { Pn.caixa(t, hN, z1 - z0, x, yN, (z0 + z1) / 2, mat || nucleoMat); });
    const verga = (x, z, w, eixo) => { const h = hN - 2.15; if (eixo === 'z') Pn.caixa(t, h, w, x, y + 2.15 + h / 2, z, nucleoMat); else Pn.caixa(w, h, t, x, y + 2.15 + h / 2, z, nucleoMat); };
    parX(CV, -CU, CU); parX(-CV, -CU, CU); [-1, 1].forEach((sx) => { parZ(sx * CU, -CV, -CC); parZ(sx * CU, CC, CV); });
    [-1, 1].forEach((r) => {
      const vaos = [];
      PL.elev.filter((e) => e.r === r).forEach((e) => vaos.push({ x: e.porta.x, w: 1.1 }));
      PL.salas.filter((s) => s.r === r).forEach((s) => vaos.push({ x: s.porta.x, w: s.porta.w }));
      PL.esc.filter((e) => e.sz === r).forEach((e) => vaos.push({ x: e.porta.x, w: 1.0 }));
      parX(r * CC, -CU, CU, vaos);
      vaos.forEach((v) => verga(v.x, r * CC, v.w, 'x'));
    });
    const divisoes = new Set(); PL.salas.forEach((s) => { divisoes.add(s.r + ':' + s.x0); divisoes.add(s.r + ':' + s.x1); }); PL.elev.forEach((e) => { divisoes.add(e.r + ':' + e.x0); divisoes.add(e.r + ':' + e.x1); }); PL.esc.forEach((e) => { divisoes.add(e.sz + ':' + e.x0); divisoes.add(e.sz + ':' + e.x1); });
    divisoes.forEach((s) => { const [r, x] = s.split(':').map(Number); if (Math.abs(Math.abs(x) - CU) < 0.01) return; parZ(x, r > 0 ? CC : -CV, r > 0 ? CV : -CC); });
    /* portas dos elevadores (inox, fechadas), indicador de andar e botoeira */
    /* [239ª] folhas de abertura central (deslizam ao chegar o elevador); fundo do poço no térreo */
    const portasElev = {}, geoFolha = new T.BoxGeometry(0.55, 2.15, 0.04);
    PL.elev.forEach((e) => { const z = e.r * (CC - 0.11); Pn.caixa(1.24, 0.08, 0.08, e.porta.x, y + 2.19, z, preto); [-0.62, 0.62].forEach((dx) => Pn.caixa(0.08, 2.23, 0.08, e.porta.x + dx, y + 1.115, z, preto)); Pn.caixa(0.5, 0.14, 0.03, e.porta.x, y + 2.35, z, K.emissor(0xf59e0b, 1.2));
      portasElev[e.n] = [-1, 1].map((sd) => { const f = new T.Mesh(geoFolha, inox); f.position.set(e.porta.x + sd * 0.275, y + 1.075, z); f.userData.x0 = f.position.x; f.userData.lado = sd; f.name = 'arranhaPortas:folha:' + e.n; nucleoG.add(f); return f; });
      if (k === 0) Pn.caixa(e.x1 - e.x0 - 0.2, 0.05, Math.abs(e.z1 - e.z0) - 0.22, (e.x0 + e.x1) / 2, y - 1.2, (e.z0 + e.z1) / 2, preto); });
    [-1, 1].forEach((r) => Pn.caixa(0.12, 0.22, 0.04, 0, y + 1.2, r * (CC - 0.12), K.emissor(0x22d3ee, 0.8)));
    /* portas das salas do núcleo (folha aberta encostada) e corta-fogo das escadas */
    /* [239ª] folha aberta PARA DENTRO, encostada no batente do lado da dobradiça — a passagem fica livre */
    PL.salas.forEach((s) => { Pn.caixa(0.04, 2.1, s.porta.w - 0.05, s.porta.x - s.porta.w / 2 + 0.05, y + 1.05, s.r * (CC + 0.12 + (s.porta.w - 0.05) / 2), s.id.indexOf('wc') === 0 ? portaMadeira : K.pintado(0x6b7280)); });
    PL.esc.forEach((e) => { Pn.caixa(0.05, 2.1, 0.98, e.porta.x - 0.5, y + 1.05, e.sz * (CC + 0.5), corta); Pn.caixa(0.6, 0.18, 0.02, e.porta.x, y + 2.3, e.sz * (CC - 0.11), K.emissor(0x16a34a, 1.3)); });
    /* conteúdo das salas do núcleo */
    PL.salas.forEach((s) => {
      const cx = (s.x0 + s.x1) / 2, w = s.x1 - s.x0, zc = (s.z0 + s.z1) / 2, fundo = s.r * (CV - 0.35);
      if (s.id === 'wcm' || s.id === 'wcf') {   /* [239ª] porta no meio da parede do hall; cabines no fundo; bancada na parede lateral (nada na frente da entrada) */
        const n = 3, larg = (w - 0.2) / n;
        for (let i = 0; i < n; i++) { const x = s.x0 + 0.1 + larg * (i + 0.5); if (i > 0) Pn.caixa(0.04, 1.9, 1.35, x - larg / 2, y + 1.05, s.r * (CV - 0.78), K.pintado(0x64748b)); Pn.caixa(0.38, 0.4, 0.55, x, y + 0.2, fundo - s.r * 0.15, loucas); Pn.caixa(0.36, 0.42, 0.16, x, y + 0.6, fundo + s.r * 0.08, loucas); Pn.caixa(larg - 0.12, 1.9, 0.04, x, y + 1.05, s.r * (CV - 1.45), K.pintado(0x475569)); }
        const xb = s.x1 - 0.32, zb = s.r * (CC + 0.95);
        Pn.caixa(0.55, 0.06, 1.3, xb, y + 0.86, zb, K.pintado(0x1f2937)); [-0.35, 0.35].forEach((dz) => Pn.cil(0.17, 0.14, 0.12, xb, y + 0.92, zb + dz, loucas, { seg: 12 })); Pn.caixa(0.02, 0.9, 1.3, s.x1 - 0.13, y + 1.65, zb, K.metal(0xe5e7eb, 0.05));
      }
      else if (s.id === 'wca') { Pn.caixa(0.4, 0.4, 0.6, cx + 0.8, y + 0.2, fundo, loucas); Pn.cil(0.02, 0.02, 0.8, cx + 0.3, y + 0.8, s.r * (CV - 0.17), inox, { seg: 6, rz: Math.PI / 2 }); [-0.34, 0.34].forEach((d) => Pn.cil(0.015, 0.015, 0.1, cx + 0.3 + d, y + 0.8, s.r * (CV - 0.13), inox, { seg: 6, rx: Math.PI / 2 })); Pn.caixa(0.6, 0.06, 0.5, cx - 1, y + 0.8, s.r * (CC + 0.35), K.pintado(0x1f2937)); }
      else if (s.id === 'copa') { Pn.caixa(w - 0.3, 0.9, 0.6, cx, y + 0.45, fundo, K.pintado(0xe5e7eb)); Pn.caixa(w - 0.3, 0.04, 0.62, cx, y + 0.92, fundo, K.pintado(0x111827)); Pn.caixa(0.7, 1.8, 0.65, s.x1 - 0.5, y + 0.9, zc, K.metal(0xd1d5db, 0.3)); Pn.cil(0.5, 0.5, 0.04, cx - 0.4, y + 0.75, zc - s.r * 0.2, K.pintado(0xf5f5f4), { seg: 16 }); Pn.cil(0.05, 0.05, 0.72, cx - 0.4, y + 0.37, zc - s.r * 0.2, preto, { seg: 6 }); }
      else if (s.id === 'eletrica') { for (let i = 0; i < 2; i++) Pn.caixa(0.8, 1.8, 0.3, s.x0 + 0.7 + i * 1.2, y + 0.905, fundo, K.pintado(0x9ca3af)); Pn.caixa(0.4, 0.06, 0.02, s.x0 + 0.7, y + 1.5, fundo - s.r * 0.16, K.emissor(0x22c55e, 1)); }
      else if (s.id === 'telecom') { Pn.caixa(0.6, 2.0, 0.8, cx, y + 1.0, zc, preto); for (let i = 0; i < 6; i++) Pn.caixa(0.48, 0.04, 0.02, cx, y + 0.5 + i * 0.25, zc - s.r * 0.41, K.emissor(i % 2 ? 0x22c55e : 0x38bdf8, 1.2)); }
      else if (s.id === 'shaft') { [0.35, 0.75, 1.15].forEach((dx, i) => Pn.cil(0.08, 0.08, hN, s.x0 + dx, yN, zc, K.pintado([0x2563eb, 0x16a34a, 0xdc2626][i]), { seg: 8 })); }
      else { Pn.caixa(w - 0.4, 1.8, 0.45, cx, y + 0.9, fundo, K.pintado(0x94a3b8)); }
    });
    /* ESCADAS deste andar: lances de 10 degraus (de y até y + PE) + patamar intermediário + corrimãos */
    if (k < N) PL.esc.forEach((e) => {
      const nD = 10, eD = PE / 2 / nD, dir = -e.sx, xa = e.sx < 0 ? e.voo[0] : e.voo[1], comp = e.voo[1] - e.voo[0], pD = comp / nD;
      for (let i = 0; i < nD; i++) {
        const x1 = xa + dir * pD * (i + 0.5), h1 = eD * (i + 1);
        Pn.caixa(pD + 0.01, h1, e.b1[1] - e.b1[0], x1, y + h1 / 2, (e.b1[0] + e.b1[1]) / 2, M.escada);
        const x2 = xa + dir * (comp - pD * (i + 0.5)), h2 = PE / 2 + eD * (i + 1);
        Pn.caixa(pD + 0.01, eD + 0.15, e.b2[1] - e.b2[0], x2, y + h2 - (eD + 0.15) / 2, (e.b2[0] + e.b2[1]) / 2, M.escada);
      }
      Pn.caixa(e.meio[1] - e.meio[0], 0.2, e.z1 - e.z0, (e.meio[0] + e.meio[1]) / 2, y + PE / 2 - 0.1, (e.z0 + e.z1) / 2, M.escada);
      /* parede central entre os lances ("alma") e corrimãos dos dois lados dela */
      const g0 = e.sz > 0 ? e.b1[1] : e.b2[1], g1 = e.sz > 0 ? e.b2[0] : e.b1[0], zm = (g0 + g1) / 2, xb = xa + dir * comp;
      Pn.caixa(comp, PE, Math.max(0.08, g1 - g0), (e.voo[0] + e.voo[1]) / 2, y + PE / 2, zm, nucleoMat);
      const z1r = e.sz > 0 ? e.b1[1] - 0.05 : e.b1[0] + 0.05, z2r = e.sz > 0 ? e.b2[0] + 0.05 : e.b2[1] - 0.05;
      Pn.tubo([[xa, y + 0.95, z1r], [xb, y + PE / 2 + 0.95, z1r]], 0.025, inox, { seg: 6 });
      Pn.tubo([[xb, y + PE / 2 + 0.95, z2r], [xa, y + PE + 0.95, z2r]], 0.025, inox, { seg: 6 });
    });
    /* SALAS: térreo (lobby) ou andar-tipo (estações de trabalho e salas de reunião) */
    if (terreo) lobby(R, Ps, y, PL); else escritorio(R, Ps, salasG, y, PL, k);
    Pn.finalizar(nucleoG); Ps.finalizar(salasG);
    g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = true; } });
    return { g, nucleoG, salasG, salasWrap, k, portasElev };
  }
  function lobby(R, P, y, PL) {
    const T = R.T, K = OD.kit(R.eng, false), cf = R.cf, W = cf.W, D = cf.D;
    const balcao = K.pintado(0xe7e5e4), tampo = K.pintado(0x1c1917), sofa = K.tecido ? K.tecido(0x334155) : K.pintado(0x334155), planta = K.planta ? K.planta(0x2f7d32) : K.pintado(0x2f7d32), vaso = K.pintado(0x57534e), inox = K.metal(0xc0c6cc, 0.25);
    const rc = recepcao(cf), zr = rc.z + 0.9, xr = rc.x;
    P.caixa(5, 1.1, 0.7, xr, y + 0.55, zr, balcao); P.caixa(5.2, 0.05, 0.85, xr, y + 1.12, zr, tampo); [-1, 1].forEach((s) => { P.caixa(0.7, 1.1, 1.8, xr + s * 2.85, y + 0.55, zr - 0.55, balcao); P.caixa(0.85, 0.05, 1.9, xr + s * 2.85, y + 1.12, zr - 0.55, tampo); });
    P.caixa(0.5, 0.32, 0.03, xr - 1.0, y + 1.32, zr - 0.15, K.tela ? K.tela() : tampo); P.caixa(0.5, 0.32, 0.03, xr + 1.0, y + 1.32, zr - 0.15, K.tela ? K.tela() : tampo);
    /* parede de marca atrás do elevador (fachada do núcleo, lado da entrada) */
    const nome = String(cf.nome || 'TORRE').slice(0, 28), chave = ('arranhaCompacto_logo_' + nome).replace(/[^\w]/g, '_');
    P.caixa(9, 1.2, 0.04, 0, y + 2.4, CV + 0.13, K.textura(chave, (g, w, h) => { g.fillStyle = '#e7e3da'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e293b'; g.font = 'bold ' + Math.round(h * 0.5) + 'px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2); }, 512, 64));
    /* catracas */
    for (let i = 0; i < 6; i++) { const x = -4.5 + i * 1.8; P.caixa(0.25, 1.0, 1.2, x, y + 0.5, CV + 3.2, inox); P.caixa(0.04, 0.12, 0.08, x, y + 1.02, CV + 2.8, K.emissor(0x22c55e, 1.2)); if (i < 5) [0.42, 1.38].forEach((dx) => P.caixa(0.6, 0.75, 0.02, x + dx, y + 0.8, CV + 3.2, K.vidro(0xe0f2fe, 0.35))); }   /* [378ª] duas folhas presas aos postes da catraca (era uma placa solta no meio do vão) */
    /* sofás, mesas de centro e plantas nas laterais */
    [-1, 1].forEach((s) => { const x = s * (W / 2 - 7); if (s < 0 && Math.abs(x - xr) < 5) return; [-1.6, 1.6].forEach((dz) => { P.caixa(2.2, 0.42, 0.85, x, y + 0.21, zr + dz, sofa); P.caixa(2.2, 0.45, 0.2, x, y + 0.6, zr + dz + Math.sign(dz) * 0.35, sofa); }); P.caixa(1.0, 0.4, 0.6, x, y + 0.2, zr, tampo); [-2.8, 2.8].forEach((dz) => { P.cil(0.32, 0.26, 0.6, x + s * 2.0, y + 0.3, zr + dz, vaso, { seg: 12 }); P.esfera(0.55, x + s * 2.0, y + 1.05, zr + dz, planta, { seg: 10, segV: 8 }); }); });
    /* quadro de avisos/diretório dos andares */
    P.caixa(1.3, 2.32, 0.1, -W / 2 + 3, y + 1.16, CV + 0.075, K.pintado(0x334155));   /* [378ª] totem do diretório (a placa pairava no saguão) */
    P.caixa(1.2, 1.8, 0.06, -W / 2 + 3, y + 1.3, CV + 0.15, K.textura('arranhaCompacto_diretorio_' + cf.andares, (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#facc15'; g.font = 'bold 15px system-ui'; g.fillText('DIRETÓRIO', 10, 22); g.fillStyle = '#e2e8f0'; g.font = '11px system-ui'; for (let i = 1; i < Math.min(cf.andares, 20); i++) g.fillText(i + 'º andar — Escritórios', 10, 40 + (i - 1) * 12); }, 160, 260));
  }
  /** posição do robô recepcionista (atrás do balcão, à esquerda de quem entra) */
  function recepcao(cf) { return { x: -9, z: cf.D / 2 - 7.2 }; }
  const _geos = new WeakMap();
  function geosMobilia(T) {
    const r = _geos.get(T); if (r) return r;
    const mesa = geoJunta(T, [[1.6, 0.04, 0.8, 0, 0.74, 0], [0.04, 0.72, 0.7, -0.76, 0.36, 0], [0.04, 0.72, 0.7, 0.76, 0.36, 0], [1.5, 0.3, 0.02, 0, 0.55, -0.38], [0.45, 0.02, 0.15, 0, 0.77, 0.15]]);
    const cad = geoJunta(T, [[0.5, 0.08, 0.5, 0, 0.47, 0], [0.48, 0.55, 0.06, 0, 0.8, 0.25, -0.1], [0.06, 0.4, 0.06, 0, 0.22, 0], [0.55, 0.04, 0.06, 0, 0.04, 0], [0.06, 0.04, 0.55, 0, 0.04, 0]]);
    const mon = geoJunta(T, [[0.6, 0.36, 0.03, 0, 1.12, -0.25], [0.06, 0.2, 0.04, 0, 0.86, -0.27], [0.22, 0.02, 0.16, 0, 0.77, -0.27]]);
    const o = { mesa, cad, mon }; [mesa, cad, mon].forEach((g) => { if (g) g.userData.arranhaCompactoComp = true; }); _geos.set(T, o); return o;
  }
  function escritorio(R, P, salasG, y, PL, k) {
    const T = R.T, K = OD.kit(R.eng, false), cf = R.cf, W = cf.W, D = cf.D, G = geosMobilia(T);
    const madeira = K.madeira ? K.madeira(0xb08968, 'mdf') : K.pintado(0xb08968), estofado = K.tecido ? K.tecido(0x1f2937) : K.pintado(0x1f2937), tela = K.tela ? K.tela(0x0f172a) : K.pintado(0x0f172a);
    const mesas = [], cads = [];
    /* faixas norte e sul (11 m entre o núcleo e a fachada): 2 bancadas de mesas frente a frente; faixas leste e oeste: 1 bancada */
    const xA = -W / 2 + 7.5, xB = W / 2 - 7.5;
    [-1, 1].forEach((s) => {
      [CV + 3.2, CV + 7.2].forEach((dz) => { const zc = s * dz; for (let x = xA; x <= xB + 0.01; x += 1.7) { if (Math.abs(x) < 1.0) continue; mesas.push([x, y, zc - 0.42, Math.PI], [x, y, zc + 0.42, 0]); cads.push([x, y, zc - 1.0, Math.PI], [x, y, zc + 1.0, 0]);   /* [239ª] bancada frente a frente: monitores para o meio, cadeiras voltadas para a própria mesa */ } });
      const xc = s * (CU + 4.5); for (let z = -CV + 0.6; z <= CV - 0.6; z += 1.7) { mesas.push([xc - 0.42, y, z, -Math.PI / 2], [xc + 0.42, y, z, Math.PI / 2]); cads.push([xc - 1.0, y, z, -Math.PI / 2], [xc + 1.0, y, z, Math.PI / 2]); }
    });
    [['arranhaCompacto:mesas', G.mesa, madeira, mesas], ['arranhaCompacto:cadeiras', G.cad, estofado, cads], ['arranhaCompacto:monitores', G.mon, tela, mesas]].forEach(([nome, geo, mat, pos]) => { const im = instanciar(T, geo, mat, pos, nome); if (im) { im.userData.setorInfo = { tipo: 'mobilia', nome: nome.split(':')[1] + ' ' + pos.length }; salasG.add(im); } });
    /* salas de reunião de vidro nos 4 cantos (6 × 5 m) com mesa e cadeiras */
    const vidro = mats(R.eng, cf).divisoria, perfil = K.metal(0x9ca3af, 0.35), tampo = K.pintado(0x292524);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const x0 = sx * (W / 2 - 0.15), x1 = sx * (W / 2 - 6.2), z0 = sz * (D / 2 - 0.15), z1 = sz * (D / 2 - 5.2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = PE - FORRO;
      P.add(new T.PlaneGeometry(Math.abs(x1 - x0), h), vidro, cx, y + h / 2, z1, {}); P.add(new T.PlaneGeometry(Math.abs(z1 - z0) - 1.0, h), vidro, x1, y + h / 2, cz + sz * 0.5, { ry: Math.PI / 2 });
      P.caixa(Math.abs(x1 - x0), 0.06, 0.08, cx, y + h - 0.03, z1, perfil); P.caixa(0.08, 0.06, Math.abs(z1 - z0), x1, y + h - 0.03, cz, perfil);
      P.caixa(3.2, 0.05, 1.3, cx, y + 0.75, cz, tampo); P.cil(0.08, 0.2, 0.72, cx, y + 0.37, cz, perfil, { seg: 8 });
      for (let i = 0; i < 6; i++) { const ax = cx + (-1.2 + (i % 3) * 1.2), az = cz + (i < 3 ? -1 : 1); P.caixa(0.5, 0.45, 0.5, ax, y + 0.23, az, estofado); P.caixa(0.5, 0.5, 0.06, ax, y + 0.7, az + (i < 3 ? -0.25 : 0.25), estofado); }
      P.caixa(1.8, 1.0, 0.04, cx, y + 1.5, z0 - sz * 0.05, K.tela ? K.tela() : tampo);   /* TV de reunião */
    });
    /* impressoras, bebedouros e plantas */
    [-1, 1].forEach((s) => { P.caixa(0.6, 1.0, 0.6, s * (CU + 1.2), y + 0.5, s * (CV + 1.0), K.pintado(0xe5e7eb)); P.caixa(0.35, 1.1, 0.35, -s * (CU + 1.2), y + 0.55, s * (CV + 1.0), K.pintado(0xf3f4f6)); P.cil(0.3, 0.24, 0.55, s * (W / 2 - 7), y + 0.28, 0, K.pintado(0x57534e), { seg: 10 }); P.esfera(0.5, s * (W / 2 - 7), y + 1.0, 0, K.planta ? K.planta(0x2f7d32) : K.pintado(0x2f7d32), { seg: 10, segV: 8 }); });
    void k;
  }

  /* ─────────────────────────── RUNTIME (por objeto) ─────────────────────────── */
  const RT = new Map();
  function interiorPermitido() { const F = window.PerformanceConfigManager && PerformanceConfigManager.flags; return !(F && F.interiorLODLevel === 0); }
  function depois(g0, c) {
    const o = c.obj, ant = RT.get(o.id); if (ant) descartarTudo(ant); if (c.wf) return;
    const R = { id: o.id, obj: o, g: g0, T: c.T, eng: c.engine, cf: cfgDe(o), andares: new Map(), fila: [], tFora: 0, k: null, viagem: null, cabine: null, hud: null, portaK: 0, robo: null, frase: 0 };
    R.portas = ['portaE', 'portaD'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.portas.forEach((p) => { p.userData.x0 = p.position.x; });
    R.farol = g0.children.find((x) => x.userData && x.userData.parte === 'farol');
    RT.set(o.id, R);
  }
  function liberar(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.userData && x.userData.roboPredio) return; if (x.geometry && !(x.geometry.userData && x.geometry.userData.arranhaCompactoComp)) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m && !(m.userData && (m.userData.odCompartilhado || m.userData.compartilhado))) m.dispose(); }); }); }
  function soltarRobo(R) { if (R.robo) { try { R.robo.H.dispose(); } catch (e) { /* ignora */ } R.robo = null; } }
  function descartarAndar(R, k) { const A = R.andares.get(k); if (!A) return; if (k === 0) soltarRobo(R); liberar(A.g); R.andares.delete(k); if (A.cull && A.cull.zonas) A.cull.zonas.length = 0; }
  function descartarTudo(R) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarPocos(R); if (R.cabine) { liberar(R.cabine); R.cabine = null; } soltarRobo(R); hud(R, null); RT.delete(R.id); }
  function camLocal(R, cam) { R.g.updateWorldMatrix(true, false); const inv = R._inv || (R._inv = new R.T.Matrix4()); inv.copy(R.g.matrixWorld).invert(); return (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); }
  function relativo(R, view) {
    const p = camLocal(R, view._camera), cf = R.cf, pes = p.y - (view.EYE_HEIGHT || 1.65), k = cl(Math.floor((pes + 0.3) / PE), 0, cf.andares);
    const dentro = Math.abs(p.x) <= cf.W / 2 + 0.2 && Math.abs(p.z) <= cf.D / 2 + 0.2 && pes > -1 && pes < cf.H + 2;
    const dx = Math.max(0, Math.abs(p.x) - cf.W / 2), dz = Math.max(0, Math.abs(p.z) - cf.D / 2), dist = Math.hypot(dx, dz);
    return { p, pes, k, dentro, dist };
  }
  /** Setores (andares) desejados: { k: 'cheio' | 'nucleo' }. */
  function desejados(R, rel) {
    const d = new Map(), N = R.cf.andares; if (!interiorPermitido() || R.viagem) return d;
    if (rel.dentro) { const k = Math.min(rel.k, N - 1); d.set(k, 'cheio'); if (k - 1 >= 0) d.set(k - 1, 'nucleo'); if (k + 1 < N) d.set(k + 1, 'nucleo'); if (rel.k >= N) d.set(N - 1, 'nucleo'); }
    else if (rel.dist < 22 && rel.pes < PE * 1.5) d.set(0, 'cheio');   /* chegando: só o lobby (visto pelo vidro do térreo) */
    return d;
  }
  /** [239ª] Poços dos elevadores (atravessam o prédio): guias, contrapeso, cabos e uma cabine estacionada em cada poço. Montados com o
   *  interior (qualquer andar montado) e descartados ao sair do prédio. A cabine do poço usado é a mesma que viaja. */
  function montarPocos(R) {
    if (R.pocos) return R.pocos; const T = R.T, K = OD.kit(R.eng, false), PL = plano(R.cf), N = R.cf.andares, H = R.cf.H, g = new T.Group(); g.name = 'arranhaPortas:pocos'; g.userData.setorInfo = { tipo: 'poco', nome: 'Poços dos elevadores' };
    const P = new OD.Pecas(T, K), guia = K.metal(0x52525b, 0.4), cabo = K.pintado(0x18181b), cont = K.pintado(0x3f3f46), cabines = {};
    PL.elev.forEach((e, i) => {
      const cx = (e.x0 + e.x1) / 2, fz = e.r > 0 ? e.z1 - 0.18 : e.z0 + 0.18;
      [e.x0 + 0.18, e.x1 - 0.18].forEach((x) => P.caixa(0.06, H + 1.2, 0.1, x, (H - 1.2) / 2, (e.z0 + e.z1) / 2, guia));
      P.caixa(0.7, 1.6, 0.18, cx, H * 0.5, fz, cont); [-0.2, 0.2].forEach((dx) => P.caixa(0.012, H * 0.5 - 0.6, 0.012, cx + dx, H * 0.75 + 0.4, fz, cabo, { semArred: true }));   /* [378ª] cabos do contrapeso (estava solto no poço) */ [-0.1, 0, 0.1].forEach((dx) => P.caixa(0.012, H, 0.012, cx + dx, H / 2, (e.z0 + e.z1) / 2, cabo));
      const w = e.x1 - e.x0 - 0.5, d = Math.abs(e.z1 - e.z0) - 0.45, Q = new OD.Pecas(T, K), metal = K.metal(0xa8a29e, 0.3);
      Q.caixa(w, 0.08, d, 0, 0, 0, K.pintado(0x44403c)); Q.caixa(w, 0.06, d, 0, 2.6, 0, K.pintado(0xd6d3d1));
      [[w, 0.05, 0, -e.r * d / 2], [0.05, d, w / 2, 0], [0.05, d, -w / 2, 0]].forEach(([a, b, x, z]) => Q.caixa(a, 2.55, b, x, 1.3, z, metal));   /* frente (lado do hall) aberta: vê-se a cabine quando a porta abre */
      Q.caixa(0.8, 0.04, 0.4, 0, 2.56, 0, K.emissor(0xfffbeb, 1.4)); Q.caixa(0.18, 0.32, 0.02, w / 2 - 0.05, 1.2, e.r * d / 2 - e.r * 0.05, K.emissor(0xf59e0b, 0.8)); Q.caixa(w - 0.1, 0.05, 0.05, 0, 0.95, -e.r * (d / 2 - 0.06), K.cromo());
      const cg = new T.Group(); cg.name = 'arranhaPortas:cabine:' + e.n; Q.finalizar(cg); const kP = (i * 5 + 3) % N; cg.position.set(cx, kP * PE + 0.04, (e.z0 + e.z1) / 2 + e.r * 0.05); cg.userData.k = kP; g.add(cg); cabines[e.n] = cg;
    });
    P.finalizar(g); g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; } });
    R.g.add(g); R.pocos = g; R.cabines = cabines; return g;
  }
  function soltarPocos(R) { if (R.pocos) { liberar(R.pocos); R.pocos = null; R.cabines = null; } }
  function montarAndar(R, k) {
    montarPocos(R);
    const A = andar(R, k); R.g.add(A.g);
    /* [234ª/236ª] distância de renderização por zona + blocos de 8 m para o frustum culling (os mesmos do teatro) */
    A.cull = window.InteriorCulling ? InteriorCulling.criar([{ nome: 'nucleo:' + k, g: A.nucleoG }, { nome: 'salas:' + k, g: A.salasG }]) : null;
    if (k === 0 && !R.robo && window.Humanoide && Humanoide.criar) { try { const H = Humanoide.criar(R.T, { papel: 'artista', cor: 0x1e3a8a }); const rc = recepcao(R.cf); H.g.position.set(rc.x, 0, rc.z); H.g.rotation.y = -Math.PI / 2; H.g.traverse((x) => { x.userData.roboPredio = true; }); A.salasG.add(H.g); R.robo = { H, k: 0, t: 0 }; } catch (e) { console.warn('[Arranha-céu] recepcionista:', e); } }
    R.andares.set(k, A); return A;
  }
  let _tq = 0;
  /* arranha-céus (de peças e objeto único) vistos de longe: neblina/corte até a "distância da cidade" (ODPredio) */
  function distanciaCidade(eng) {
    if (!eng || eng._rdCidade || !window.ODPredio || !ODPredio.instalarDistanciaCidade) return; const agora = performance.now(); if (agora - (distanciaCidade._t || 0) < 2000) return; distanciaCidade._t = agora;
    const m = eng.mapData, PT = window.Desempenho && Desempenho.porTipo; if (m && (PT ? (PT(m, 'edificio-modular').length || PT(m, 'arranha-ceu-compacto').length) : (m.objects || []).some((o) => o.tipo === 'edificio-modular' || o.tipo === 'arranha-ceu-compacto'))) ODPredio.instalarDistanciaCidade(eng);   /* [242ª] índice por tipo */
  }
  function quadro(dt, view, eng) {
    distanciaCidade(eng);
    if (!RT.size || !view || !view._camera) return;
    const agora = performance.now(), dtR = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; _tq += dtR;
    RT.forEach((R, id) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { descartarTudo(R); RT.delete(id); return; }
      if (R.farol) R.farol.visible = Math.floor(agora / 800) % 2 === 0;
      if (R.viagem) { viajar(R, view, dtR); return; }
      const rel = relativo(R, view); R.rel = rel;
      /* portas automáticas do térreo */
      const dP = Math.hypot(rel.p.x, rel.p.z - R.cf.D / 2), alvoP = dP < 4 && rel.pes < 2 ? 1 : 0; R.portaK += (alvoP - R.portaK) * Math.min(1, dtR * 4);
      R.portas.forEach((pt) => { pt.position.x = pt.userData.x0 + Math.sign(pt.userData.x0) * 1.9 * R.portaK; });
      const quero = desejados(R, rel);
      /* descarta o que saiu (com histerese: fora → espera 1 s; dentro → andares a mais de 2 do atual) */
      if (!quero.size) { if (R.andares.size) { R.tFora += dtR; if (R.tFora > 1) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarPocos(R); } } }
      else { R.tFora = 0; R.andares.forEach((A, k) => { if (!quero.has(k) && (!rel.dentro || Math.abs(k - Math.min(rel.k, R.cf.andares - 1)) > 2)) descartarAndar(R, k); }); }
      /* monta UM andar por quadro (o mais perto primeiro) */
      const falta = [...quero.keys()].filter((k) => !R.andares.has(k)).sort((a, b) => Math.abs(a - rel.k) - Math.abs(b - rel.k));
      if (falta.length) { try { montarAndar(R, falta[0]); } catch (e) { console.warn('[Arranha-céu] andar ' + falta[0], e); } }
      /* vizinhos só com o núcleo; corte por distância dentro de cada andar */
      R.andares.forEach((A, k) => { const modo = quero.get(k); A.g.visible = !!modo; A.salasWrap.visible = modo === 'cheio'; if (modo && A.cull) A.cull.passo(view); A.modo = modo || null; });
      if (R.robo) { try { R.robo.H.mixer.update(dtR); } catch (e) { /* ignora */ } }
      /* [239ª] portas de pavimento do elevador que acabou de chegar: abrem (0,8 s), ficam abertas 3 s e fecham */
      if (R.abrir) { const A = R.andares.get(R.abrir.k), F = A && A.portasElev && A.portasElev[R.abrir.n]; if (A) R.abrir.t += dtR; const t = R.abrir.t, f = t < 0.8 ? t / 0.8 : t < 3.8 ? 1 : t < 4.6 ? 1 - (t - 3.8) / 0.8 : 0; if (F) F.forEach((m) => { m.position.x = m.userData.x0 + m.userData.lado * 0.52 * f; }); R.portaElevK = f; if (t >= 4.6 || (!A && t > 6)) R.abrir = null; }
      /* painel do elevador: some ao sair do hall */
      if (R.hud && !(rel.dentro && naHall(rel))) hud(R, null);
      void _tq;
    });
  }
  const naHall = (rel) => Math.abs(rel.p.x) < EU + 1.6 && Math.abs(rel.p.z) < CC + 0.2;

  /* ─────────────────────────── ELEVADOR ─────────────────────────── */
  function hud(R, rel) {
    if (!rel) { if (R.hud) { R.hud.remove(); R.hud = null; } return; }
    if (R.hud) return;
    const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = R.hud = document.createElement('div'), N = R.cf.andares;
    h.className = 'arranhaCompacto-elevador';
    h.innerHTML = '<div class="arranhaCompacto-el-cab">🛗 Elevador — você está no <b>' + (rel.k === 0 ? 'térreo' : rel.k + 'º andar') + '</b> <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div><div class="arranhaCompacto-el-bt">' + Array.from({ length: N }, (_, k) => '<button type="button" data-k="' + k + '"' + (k === Math.min(rel.k, N - 1) ? ' disabled' : '') + '>' + (k === 0 ? 'T' : k) + '</button>').join('') + '</div><div class="arranhaCompacto-el-dica">Clique no andar (ou digite o número e Enter).</div>';
    cont.appendChild(h);
    ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => h.addEventListener(ev, (e) => e.stopPropagation()));
    let dig = ''; h.tabIndex = -1; h.addEventListener('keydown', (e) => { e.stopPropagation(); if (/^\d$/.test(e.key)) dig += e.key; else if (e.key === 'Enter' && dig) { chamar(R, +dig); dig = ''; } else if (e.key === 'Escape') hud(R, null); });
    h.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.arranhaCompacto-x')) { hud(R, null); return; } const b = e.target.closest('button[data-k]'); if (b) chamar(R, +b.dataset.k); });
    try { h.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
  }
  function chamar(R, alvo) {
    const V = window.View3D; if (!V || !V._camera || !Number.isFinite(alvo)) return false; const N = R.cf.andares; alvo = Math.round(cl(alvo, 0, N - 1));
    const rel = relativo(R, V), de = Math.min(rel.k, N - 1); if (alvo === de) return false;
    const dur = cl(Math.abs(alvo - de) * PE / 4, 2.5, 14);   /* 4 m/s (elevador de escritório de alto padrão) */
    const poco = R.cf && plano(R.cf).elev.find((e) => e.r === (rel.p.z >= 0 ? 1 : -1) && (rel.p.x < 0 ? e.x1 <= 0 : e.x0 >= 0)) || plano(R.cf).elev[0];
    R.viagem = { de: de * PE, para: alvo * PE, t: 0, t0: performance.now(), dur, alvo, poco };
    [...R.andares.keys()].forEach((k) => descartarAndar(R, k));   /* durante a viagem nenhum andar fica montado */
    /* [239ª] a cabine que viaja é a do próprio poço (que atravessa todos os andares) */
    montarPocos(R); R.viagem.cab = R.cabines && R.cabines[poco.n]; R.abrir = null;
    hud(R, null); if (V._vel) V._vel.y = 0;
    toast('🛗 Subindo/descendo para o ' + (alvo === 0 ? 'térreo' : alvo + 'º andar') + ' (' + dur.toFixed(0) + ' s)');
    return true;
  }
  function viajar(R, view, dt) {
    const v = R.viagem; v.t = Math.min(v.dur, Math.max(v.t + (dt || 0), (performance.now() - v.t0) / 1000)); const u = v.t / v.dur, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const y = v.de + (v.para - v.de) * e, P = v.poco, lx = (P.x0 + P.x1) / 2, lz = (P.z0 + P.z1) / 2;
    if (v.cab) { v.cab.position.y = y + 0.04; v.cab.userData.k = Math.round(y / PE); }
    R.g.updateWorldMatrix(true, false); const w = (R._w || (R._w = new R.T.Vector3())).set(lx, y, lz).applyMatrix4(R.g.matrixWorld), c = view._camera;
    c.x = w.x; c.z = w.z; c.y = w.y + 0.08 + (view.EYE_HEIGHT || 1.65); if (view._vel) view._vel.y = 0; view._grounded = true;
    if (v.t >= v.dur) {
      R.viagem = null; R.abrir = { k: v.alvo, n: P.n, t: 0 };
      const s = (R._w2 || (R._w2 = new R.T.Vector3())).set(lx, v.para, P.r * (CC - 0.8)).applyMatrix4(R.g.matrixWorld); c.x = s.x; c.z = s.z; c.y = s.y + 0.02 + (view.EYE_HEIGHT || 1.65);
      gongo(R, s); toast('🛗 ' + (v.alvo === 0 ? 'Térreo' : v.alvo + 'º andar'));
    }
  }
  function gongo(R, pos) {
    try { const AM = window.UnifiedAudioManager || window.AudioManager; if (AM && AM.tocarEm) { AM.tocarEm('gongo', pos, { volume: 0.6 }); return; } } catch (e) { /* ignora */ }
    try { const A = window.__arranhaCompactoCtx || (window.__arranhaCompactoCtx = new (window.AudioContext || window.webkitAudioContext)()); const t = A.currentTime; [880, 659].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.35); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.35 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.35 + 1.4); o.connect(g).connect(A.destination); o.start(t + i * 0.35); o.stop(t + i * 0.35 + 1.5); }); } catch (e) { /* ignora */ }
  }
  function falarRecepcao(R) {
    const txt = FRASES[R.frase % FRASES.length]; R.frase++;
    try { if (window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.02; speechSynthesis.speak(u); } } catch (e) { /* ignora */ }
    toast('🤖 Recepcionista: ' + txt); if (R.robo) { try { R.robo.H.tocar('acenar', 0.25); setTimeout(() => { try { R.robo && R.robo.H.tocar('parado', 0.4); } catch (e) { /* ignora */ } }, 2500); } catch (e) { /* ignora */ } }
  }

  /* ─────────────────────────── ESTRUTURAS (piso, escadas, paredes) ─────────────────────────── */
  function estruturas(o) {
    const cf = cfgDe(o), PL = plano(cf), W = cf.W, D = cf.D, N = cf.andares, H = cf.H, out = { paredes: [], blocos: [], lajes: [], rampas: [], raio: Math.hypot(W, D) / 2 + 12 };
    const w = W / 2, d = D / 2, esp = 0.25;
    /* fachadas (porta de entrada: vão de 4,2 m no térreo) */
    out.paredes.push([-w, -d, w, -d, 0, H, esp], [-w, -d, -w, d, 0, H, esp], [w, -d, w, d, 0, H, esp], [-w, d, -2.1, d, 0, H, esp], [2.1, d, w, d, 0, H, esp], [-2.1, d, 2.1, d, 2.65, H, esp]);
    /* núcleo (mesmos vãos em todos os andares) */
    const pX = (z, a, b, vaos) => trechos(a, b, vaos).forEach(([x0, x1]) => out.paredes.push([x0, z, x1, z, 0, H, 0.2]));
    const pZ = (x, a, b) => out.paredes.push([x, a, x, b, 0, H, 0.2]);
    pX(CV, -CU, CU); pX(-CV, -CU, CU); [-1, 1].forEach((sx) => { pZ(sx * CU, -CV, -CC); pZ(sx * CU, CC, CV); });
    [-1, 1].forEach((r) => { const vaos = []; PL.salas.filter((s) => s.r === r).forEach((s) => vaos.push({ x: s.porta.x, w: s.porta.w })); PL.esc.filter((e) => e.sz === r).forEach((e) => vaos.push({ x: e.porta.x, w: 1.0 })); pX(r * CC, -CU, CU, vaos); });
    const div = new Set(); PL.salas.forEach((s) => { div.add(s.r + ':' + s.x0); div.add(s.r + ':' + s.x1); }); PL.esc.forEach((e) => { div.add(e.sz + ':' + e.x0); div.add(e.sz + ':' + e.x1); }); PL.elev.forEach((e) => { div.add(e.r + ':' + e.x0); div.add(e.r + ':' + e.x1); });
    div.forEach((s) => { const [r, x] = s.split(':').map(Number); if (Math.abs(Math.abs(x) - CU) < 0.01) return; pZ(x, r > 0 ? CC : -CV, r > 0 ? CV : -CC); });
    /* lajes dos andares (com os furos das escadas) e cobertura; patamares e lances das escadas */
    for (let k = 1; k <= N; k++) retMenos({ x0: -w + 0.1, x1: w - 0.1, z0: -d + 0.1, z1: d - 0.1 }, k < N ? PL.furosTodos : PL.furos).forEach((r) => out.lajes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, y: k * PE }));
    for (let k = 0; k < N; k++) PL.esc.forEach((e) => {
      const y = k * PE, cx = (e.voo[0] + e.voo[1]) / 2, comp = e.voo[1] - e.voo[0];
      out.rampas.push({ x: cx, z: (e.b1[0] + e.b1[1]) / 2, w: comp, d: e.b1[1] - e.b1[0], y0: y, y1: y + PE / 2, eixo: 'x', sobe: -e.sx });
      out.lajes.push({ x: (e.meio[0] + e.meio[1]) / 2, z: (e.z0 + e.z1) / 2, w: e.meio[1] - e.meio[0], d: e.z1 - e.z0, y: y + PE / 2 });
      out.rampas.push({ x: cx, z: (e.b2[0] + e.b2[1]) / 2, w: comp, d: e.b2[1] - e.b2[0], y0: y + PE / 2, y1: y + PE, eixo: 'x', sobe: e.sx });
    });
    out.lajes.push({ x: 0, z: d + 2.25, w: 12, d: 4.5, y: 3.72 });   /* marquise (pouso do gancho) */
    out.blocos.push({ x: 0, z: 0, w: 2 * EU + 1, d: 2 * CV, y0: H, y1: H + 4.4 });   /* casa de máquinas */
    for (let i = 0; i < 3; i++) out.blocos.push({ x: -w + 6 + i * 5.2, z: -d + 4, w: 4.2, d: 2.2, y0: H, y1: H + 2.0 });
    out.paredes.push([-w, -d, w, -d, H, H + 1.3, 0.25], [-w, d, w, d, H, H + 1.3, 0.25], [-w, -d, -w, d, H, H + 1.3, 0.25], [w, -d, w, d, H, H + 1.3, 0.25]);
    return out;
  }

  /* ─────────────────────────── conversão peças ↔ objeto único ─────────────────────────── */
  const MB = () => window.ModularBuildingEngine;
  function modeloPara(n) { let best = 'torre_24', dm = 1e9; Object.keys(MODELOS).forEach((m) => { const dd = Math.abs(MODELOS[m] - n); if (dd < dm) { dm = dd; best = m; } }); return best; }
  function converterEmPecas(map, o) {
    const M = MB(); if (!M || !M.converter || !M.CONVERTIVEIS) { toast('O motor de prédios de peças não está disponível.', 'aviso'); return 0; }
    const cf = cfgDe(o); M.CONVERTIVEIS['arranha-ceu-compacto'] = () => ({ uso: 'arranha-ceu', andares: cf.andares, subsolos: 3, nome: cf.nome, slogan: cf.slogan });
    try { return M.converter(map, o); } finally { delete M.CONVERTIVEIS['arranha-ceu-compacto']; }
  }
  /** Prédio de peças (totem) → objeto único no mesmo lugar (as peças saem do mapa). */
  function compactar(map, mk) {
    const M = MB(); if (!M || !M.voltarMonolitico || !mk || !mk.modular) return false; const b = M.norm ? M.norm(mk.modular) : mk.modular;
    const og = mk.modular.origem && mk.modular.origem.tipo === 'arranha-ceu-compacto' ? mk.modular.origem : null;
    mk.modular.origem = og || { tipo: 'arranha-ceu-compacto', modelo: modeloPara(b.andares), largura: cl(+b.largura || 46, 40, 60), profundidade: cl(+b.profundidade || 32, 28, 45), altura: +(b.andares * PE + 15).toFixed(1), angulo: b.ang || 0, piso: 0, layerId: mk.layerId, nome: b.nome || 'TORRE CORPORATIVA', classes: ['arranha-ceu-compacto'], arranha: { andares: b.andares, nome: b.nome || 'TORRE CORPORATIVA', slogan: b.slogan || '', fachada: 'azul' } };
    return M.voltarMonolitico(map, mk);
  }
  function ganchoTotem() {
    const d = OD.REG['edificio-modular']; if (!d || d._arranhaCompacto) return !!d; d._arranhaCompacto = true; const pe = d.painelExtra, we = d.wireExtra;
    d.painelExtra = (o) => (pe ? (pe(o) || '') : '') + (o.modular && /arranha-ceu|corporativo/.test(o.modular.uso || '') ? '<div class="map-panel-section"><button type="button" class="btn sm" data-arranha-compacto-compactar style="width:100%" title="Troca as milhares de peças deste prédio por um objeto único (como o teatro): renderiza mais rápido, mas paredes e móveis deixam de ser editáveis um a um. Volta com &quot;Converter em peças individuais&quot; no painel do objeto.">🏢 Compactar em objeto único (mais rápido)</button></div>' : '');
    d.wireExtra = (panel, o, ctx, salvar) => { if (we) we(panel, o, ctx, salvar); panel.querySelector('[data-arranha-compacto-compactar]')?.addEventListener('click', () => { const map = (ctx && (ctx.map || ctx.mapa)) || mapa(), live = (map && (map.objects || []).find((x) => x.id === o.id)) || o; if (compactar(map, live)) toast('🏢 Prédio compactado em objeto único.'); }); };
    /* "voltar ao monolítico" de um arranha-céu colocado pelo catálogo (origem = marcador 'arranha-ceu') passa a voltar para o objeto único */
    const M = MB(); if (M && M.voltarMonolitico && !M._arranhaCompacto) { M._arranhaCompacto = true; const v0 = M.voltarMonolitico; M.voltarMonolitico = function (map, mk) { const og = mk && mk.modular && mk.modular.origem; if (og && og.tipo === 'arranha-ceu') { const b = M.norm ? M.norm(mk.modular) : mk.modular; mk.modular.origem = { tipo: 'arranha-ceu-compacto', modelo: og.modelo || modeloPara(b.andares), largura: cl(+og.largura || 46, 40, 60), profundidade: cl(+og.profundidade || 32, 28, 45), altura: +(b.andares * PE + 15).toFixed(1), angulo: b.ang || 0, piso: 0, layerId: og.layerId, nome: b.nome, classes: ['arranha-ceu-compacto'], arranha: { andares: b.andares, nome: b.nome, slogan: b.slogan || '' } }; } return v0.apply(this, arguments); }; }
    return true;
  }

  /* ─────────────────────────── painel e registro ─────────────────────────── */
  function painel(obj) {
    const c = cfgDe(obj), R = RT.get(obj.id), mont = R ? [...R.andares.keys()].sort((a, b) => a - b) : [];
    return '<div class="map-panel-section arranhaCompacto"><div class="map-panel-section-title">🏢 Arranha-céu — objeto único (' + c.andares + ' andares, ' + c.H.toFixed(0) + ' m)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Nome</span><input data-ac="nome" value="' + esc(c.nome) + '" maxlength="28"></label><label class="map-panel-field"><span>Andares (6–40)</span><input data-ac="andares" type="number" min="6" max="40" value="' + c.andares + '"></label>'
      + '<label class="map-panel-field"><span>Subtítulo</span><input data-ac="slogan" value="' + esc(c.slogan) + '" maxlength="24"></label><label class="map-panel-field"><span>Fachada</span><select data-ac="fachada">' + Object.keys(FACHADAS).map((k) => '<option value="' + k + '"' + (k === c.fachada ? ' selected' : '') + '>' + FACHADAS[k].rot + '</option>').join('') + '</select></label></div>'
      + '<button type="button" class="btn sm primary" data-ac-ok style="width:100%;margin-top:4px">Aplicar</button>'
      + '<div style="font-size:11px;opacity:.85;margin-top:6px;line-height:1.45">De fora: só as superfícies externas (≈15 chamadas de desenho). Dentro: só o andar da câmera e os vizinhos (±1, destes só o núcleo) são montados — andares são os setores' + (mont.length ? ' (montados agora: ' + mont.map((k) => k === 0 ? 'T' : k).join(', ') + ')' : '') + '. Elevador: tecla E no hall. Escadas andáveis nas pontas do núcleo.</div>'
      + '<button type="button" class="btn sm" data-ac-pecas style="width:100%;margin-top:6px" title="Gera o prédio de peças no mesmo lugar: cada parede, móvel e equipamento vira um objeto do mapa (milhares), editável um a um, com rede, elétrica e hidráulica funcionais. Mais pesado para renderizar.">🧩 Converter em peças individuais (milhares, editáveis)</button></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.arranhaCompacto ' + s); if (!q('[data-ac-ok]')) return;
    q('[data-ac-ok]').addEventListener('click', () => { const v = (k) => q('[data-ac="' + k + '"]').value, n = Math.round(cl(+v('andares') || 24, 6, 40)); salvar({ arranha: Object.assign({}, obj.arranha || {}, { nome: v('nome').trim() || 'TORRE CORPORATIVA', slogan: v('slogan').trim(), andares: n, fachada: v('fachada') }), altura: +(n * PE + 15).toFixed(1) }); });
    q('[data-ac-pecas]').addEventListener('click', () => { const map = (ctx && (ctx.map || ctx.mapa)) || mapa(), live = (map && (map.objects || []).find((x) => x.id === obj.id)) || obj; const n = converterEmPecas(map, live); if (n) toast('🧩 Convertido: ' + n + ' peças individuais.'); });
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('arranha-ceu-compacto', { rotulo: 'Arranha-céu (objeto único — mais rápido)', categoria: 'cidade', especial: true, perfil: { w: 46, d: 32, h: 101, y0: 0, color: 0x163a57 }, icone: '<path d="M7 22V3h10v19"/><path d="M10 6h4M10 9h4M10 12h4M10 15h4M10 18h4"/><path d="M3 22h18"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('arranha-ceu-compacto', 'cidade');
  const md = (n, rot) => ({ rotulo: rot, info: 'Objeto único: exterior fundido por material; interior montado por andar (setor) só com a câmera dentro', w: 46, d: 32, h: n * PE + 15, build: construir, depois, colisores: () => [] });
  OD.registrar('arranha-ceu-compacto', { rotulo: 'Arranha-céu (objeto único — mais rápido)', padrao: 'torre_24', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    torre_24: md(24, 'Torre corporativa — 24 andares (objeto único)'), torre_16: md(16, 'Torre — 16 andares (objeto único)'), torre_10: md(10, 'Edifício — 10 andares (objeto único)'), torre_30: md(30, 'Torre alta — 30 andares (objeto único)'),
  } });
  if (window.Estruturas) Estruturas.registrar('arranha-ceu-compacto', estruturas);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  /* tecla E: elevador no hall; recepcionista no térreo */
  function registrarE() {
    const I = window.Interacao; if (!I || !I.resolver || registrarE.feito) return; registrarE.feito = true; const r0 = I.resolver;
    I.resolver = function (view) {
      const r = r0.call(this, view); if (r) return r;
      for (const R of RT.values()) {
        const rel = R.rel; if (!rel || !rel.dentro || R.viagem) continue;
        if (naHall(rel)) return { id: 'arranhaCompacto-elevador', m: null, rotulo: 'chamar o elevador', executar: () => hud(R, relativo(R, view)) };
        if (rel.k === 0 && R.robo && Math.hypot(rel.p.x - recepcao(R.cf).x, rel.p.z - recepcao(R.cf).z) < 3.8) return { id: 'arranhaCompacto-recepcao', m: null, rotulo: 'falar com a recepcionista', executar: () => falarRecepcao(R) };
      }
      return null;
    };
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1700);
  ganchoTotem() || setTimeout(ganchoTotem, 1500); setTimeout(ganchoTotem, 4000);
  const docs = { r: 'Arranha-céu corporativo como UM objeto (como o teatro): exterior com pele de vidro, marquise, coroamento e casa de máquinas fundidos por material; interior (lobby com recepção, catracas e robô recepcionista; andares-tipo com estações de trabalho, salas de reunião, núcleo com 4 elevadores, 2 escadas, sanitários, copa, shaft, sala elétrica e telecom) montado por andar só com a câmera dentro.', u: 'Coloque pelo catálogo (Cidade › Arranha-céu (objeto único)). No 3D: entre pelas portas automáticas; E no hall chama o elevador (painel com os andares); as escadas ficam nas pontas do núcleo. Painel: nome, andares (6–40), cor da fachada; "Converter em peças individuais" gera a versão de milhares de peças editáveis (e o totem dela tem "Compactar em objeto único").', m: 'Pé-direito 3,6 m; escada em U com 20 espelhos de 18 cm e piso de 28 cm (Blondel); núcleo 24 × 10 m igual ao do prédio de peças (pesquisa, seção 26). Pesquisa desta versão: assets/pesquisas/pesquisa-238-*.md.', f: 'Por que é tão rápido: não é um mapa convertido — é um objeto escrito em código (js/objetos/od-arranha-ceu-compacto.js) que monta o prédio sozinho. Por fora, fachadas, térreo, coroamento e máquinas são fundidos por material (as 4 fachadas usam o mesmo material): ~15 chamadas de desenho para o prédio inteiro. Por dentro, o interior é montado por andar (setor): de longe, nada do interior existe; perto do térreo, só o lobby; dentro do prédio, só o andar da câmera e os vizinhos (±1, e destes só o núcleo); um andar é montado por quadro e os que ficam a mais de 2 andares são descartados. Mesas, cadeiras e monitores das estações de trabalho são THREE.InstancedMesh (3 chamadas de desenho por andar, com centenas de móveis). Cada andar ainda passa pela distância de renderização (InteriorCulling) e pelo corte em blocos de 8 m (ChunkCulling). Para chegar perto disso num mapa de peças, veja a ajuda do 🔥 Assar › "🏙️ Passo a passo" (setores por andar, chunks, assar com instâncias).' };
  if (window.ODCivico && ODCivico.docs) ODCivico.docs('arranha-ceu-compacto', docs); else setTimeout(() => { if (window.ObjDocsDados && ObjDocsDados.D) ObjDocsDados.D['arranha-ceu-compacto'] = Object.assign({}, ObjDocsDados.D['arranha-ceu-compacto'] || {}, docs); }, 3000);
  void TAU;
  window.ODArranhaCompacto = { cfgDe, plano, retMenos, estruturas, RT, chamar: (id, k) => { const R = RT.get(id); return R ? chamar(R, k) : false; }, relativo: (id) => { const R = RT.get(id); return R && R.rel; }, converterEmPecas, compactar, FACHADAS, PE };
})();
