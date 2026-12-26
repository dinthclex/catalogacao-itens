/* js/objetos/colmeia-formigueiro-361.js — [361ª, lote G] COLMEIA COM O "MUNDO POR DENTRO", FORMIGUEIRO COM TÚNEIS E CÂMARAS, ROBÔ ABELHA ESPIÃO E
 * ROBÔ FORMIGA ESPIÃO QUE PODEM SER ASSUMIDOS (VER PELOS OLHOS DELES) (window.Colmeia361).
 *
 * Pedido (verbatim): "As abelhas devem ter sua colmeia, junto com a abelha rainha. Deve ter um mundo à parte dentro da colmeia. Os favos de mel,
 * estruturas hexagonais, câmaras internas, cor característica. No cenário 3D, o 'observar abelhas' deverá ser como um pensamento tido ou com um
 * microrobô abelha espião. O robô abelha espião deve ser um objeto à parte no catálogo. Deve ter controles à parte e deve-se poder assumi-lo."
 * — "Sobre a formiga, devem ter a montanha de terra que forma a sua comunidade, corredores, túneis e outras estruturas internas na terra e em
 * florestas. Deve haver um robô formiga espião, com controles à parte e deve-se poder assumi-lo, podendo ver através de seus olhos. Deve ser um
 * objeto à parte no catálogo de objetos."
 *
 * COMO FUNCIONA
 *  • Colmeia (caixa Langstroth com ninho e melgueira, quadros com favos; colmeia natural pendurada num galho; caixa de abelha jataí com tubo de
 *    cera): as abelhas entram e saem pelo alvado e vão às flores do mapa (objeto Flor) e voltam. A tampa abre com E.
 *  • "💭 Observar por dentro (pensamento)": E na colmeia (ou o botão do painel) troca a imagem do 3D pelo MUNDO DA COLMEIA — um cenário à parte
 *    (mesmo renderizador, sem segundo contexto WebGL): favos hexagonais (células com mel, pólen, ovos, larvas, cria operculada, mel
 *    operculado), a RAINHA com a corte de operárias, operárias andando, zangões e uma operária fazendo a dança do requebrado; texto de
 *    estudo ao lado. WASD/setas movem o olhar; Esc sai.
 *  • Robô abelha espião (objeto): "🎮 Assumir" (E ou painel) — a imagem passa a ser a câmera do robô: W/S frente/trás, A/D girar, ↑/↓ olhar,
 *    R/F subir/descer, Shift mais rápido; o robô voa de verdade no cenário (dá para vê-lo ao sair). Perto do alvado de uma colmeia, E entra
 *    no mundo da colmeia com a câmera do robô; E de novo sai. Esc devolve o controle (a posição do robô fica gravada).
 *  • Formigueiro (monte de terra; sauveiro de saúva com vários olheiros e câmaras de fungo; ninho em tronco caído na floresta): os TÚNEIS,
 *    corredores e câmaras (rainha, ovos/larvas, fungo, lixo) existem de verdade embaixo do chão; formigas andam na superfície e nos túneis.
 *  • Robô formiga espião (objeto): "🎮 Assumir" — anda no chão (W/S, A/D, ↑/↓ olhar) na altura de uma formiga; perto de um olheiro, E desce
 *    pelos túneis (W/S seguem o túnel, A/D escolhem o ramo nas bifurcações); E na saída volta à superfície.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OD = () => window.ObjDet, toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2800 }); } catch (e) { /* ignora */ } };
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const _m = new Map(); function mat(T, k, f) { const kk = k + (T.REVISION || ''); if (!_m.has(kk)) { const m = f(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true }); _m.set(kk, m); } return _m.get(kk); }
  const texFavo = (K) => K.textura('favo361', (g, w, h) => { g.fillStyle = '#c8901a'; g.fillRect(0, 0, w, h); const r = 7, dx = r * Math.sqrt(3), R = rnd(3); for (let y = 0, j = 0; y < h + r; y += r * 1.5, j++) for (let x = (j % 2) * dx / 2; x < w + dx; x += dx) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); const q = R(); g.fillStyle = q < 0.5 ? '#e8a820' : q < 0.7 ? '#f2e2b0' : q < 0.85 ? '#d87a20' : '#5a3a10'; g.fill(); g.strokeStyle = '#f6d88a'; g.lineWidth = 1.5; g.stroke(); } }, 256, 256, { roughness: 0.5 });
  const abelhaSub = (P, K, T, x, y, z, t, dado) => { const g = P.sub(x, y, z, {}, (Q) => { Q.esfera(1, 0, 0, 0, K.plastico(0xe0a020, 0.5), { seg: 7, segV: 5, sx: t * 0.5, sy: t * 0.28, sz: t * 0.28 }); Q.caixa(t * 0.08, t * 0.57, t * 0.57, -t * 0.12, 0, 0, K.plastico(0x111111)); Q.caixa(t * 0.08, t * 0.55, t * 0.55, t * 0.08, 0, 0, K.plastico(0x111111)); Q.esfera(t * 0.22, t * 0.5, 0, 0, K.plastico(0x1a1a1a), { seg: 6, segV: 4 });
    [-1, 1].forEach((k) => { const a = Q.sub(0, t * 0.25, 0, {}, (A) => A.add(new T.PlaneGeometry(t * 0.35, t * 0.5), mat(T, 'asaAb361', () => new T.MeshStandardMaterial({ color: 0xdde8f0, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false })), 0, 0, k * t * 0.25, { rx: -Math.PI / 2 })); a.userData.asa361 = { lado: k }; }); }); g.userData.abelha361 = dado; return g; };

  /* ══════════════ COLMEIA ══════════════ */
  function colmeia(P, c, k) {
    const { K, T, W, D, H } = c, mad = K.madeira(0xd9b98a), r = rnd(9);
    let entrada = [W / 2, 0.3, 0];
    if (k === 'langstroth') {
      const pe = 0.3; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.04, pe, 0.04, a * (W / 2 - 0.04), pe / 2, b * (D / 2 - 0.04), K.pintado(0x3a3d41)));
      P.caixa(W + 0.06, 0.03, D, 0.03, pe + 0.015, 0, mad); P.caixa(0.1, 0.01, D * 0.9, W / 2 + 0.06, pe + 0.02, 0, mad, { rz: -0.25 });   /* fundo + tábua de pouso */
      const hN = 0.24, hM = 0.15, y0 = pe + 0.03, t = 0.02;
      [[y0, hN], [y0 + hN, hM]].forEach(([yy, hh]) => { [-1, 1].forEach((s) => { P.caixa(W, hh, t, 0, yy + hh / 2, s * (D / 2 - t / 2), mad); P.caixa(t, hh, D - 2 * t, s * (W / 2 - t / 2), yy + hh / 2 + (s > 0 && hh === hN ? 0.012 : 0), 0, mad); }); });
      P.caixa(t, 0.012, D * 0.7, W / 2 - t / 2, y0 + 0.006, 0, K.plastico(0x1a1208));   /* alvado */
      const fv = texFavo(K); for (let i = 0; i < 10; i++) { const z = -D / 2 + 0.035 + i * (D - 0.07) / 9; P.caixa(W - 0.06, hN - 0.03, 0.022, 0, y0 + hN / 2, z, fv); P.caixa(W - 0.02, 0.012, 0.025, 0, y0 + hN - 0.006, z, mad); P.caixa(W - 0.06, hM - 0.03, 0.022, 0, y0 + hN + hM / 2, z, fv); }
      P.sub(0, y0 + hN + hM, -D / 2, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.6, rotulos: ['abrir a tampa da colmeia', 'fechar a tampa'] } }, (Q) => { Q.caixa(W + 0.04, 0.05, D + 0.04, 0, 0.025, D / 2, mad); Q.caixa(W + 0.06, 0.008, D + 0.06, 0, 0.054, D / 2, K.metal(0xb9bec4, 0.4)); });
      entrada = [W / 2, y0 + 0.006, 0];
    } else if (k === 'natural') {
      P.cilDeitado(0.04, W, 'x', 0, H, 0, K.madeira(0x5a4030)); const fv = texFavo(K);
      for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.045; P.esfera(1, 0, H - 0.25, z, fv, { seg: 14, segV: 10, sx: W * 0.32 - Math.abs(i - 2) * 0.03, sy: 0.25, sz: 0.012 }); }
      for (let i = 0; i < 60; i++) { const a = r() * TAU, u = r(); P.esfera(0.007, Math.cos(a) * W * 0.3 * u, H - 0.25 + Math.sin(a) * 0.22 * u, (r() - 0.5) * 0.22, K.plastico(0x6b4a10), { seg: 4, segV: 3 }); }
      entrada = [0, H - 0.45, 0];
    } else {   /* jataí: caixa racional pequena + tubo de cera */
      P.caixa(W, H * 0.8, D, 0, H * 0.4, 0, mad); P.caixa(W + 0.03, 0.03, D + 0.03, 0, H * 0.8 + 0.015, 0, mad);
      P.cil(0.006, 0.01, 0.04, W / 2 + 0.02, H * 0.35, 0, K.plastico(0xe8d070, 0.5), { rz: -Math.PI / 2, seg: 10 }); entrada = [W / 2 + 0.04, H * 0.35, 0];
    }
    const nAb = k === 'jatai' ? 10 : 16, t = k === 'jatai' ? 0.005 : 0.013;
    for (let i = 0; i < nAb; i++) abelhaSub(P, K, T, entrada[0], entrada[1], entrada[2], t, { i, n: nAb, f: r() * TAU, a: 0.6 + r() * 0.8 });
    const marca = P.sub(entrada[0], entrada[1], entrada[2], {}, () => {}); marca.userData.alvado361 = 1;
  }

  /* ══════════════ FORMIGUEIRO ══════════════ (túneis em coordenadas locais; y < 0 = embaixo do chão) */
  const GAL = new Map();   /* [378ª] as galerias eram recalculadas a cada quadro para cada formigueiro */
  function tuneis(k, W) { const ch = k + '|' + W; let g = GAL.get(ch); if (!g) GAL.set(ch, g = tuneisDe(k, W)); return g; }
  function tuneisDe(k, W) {
    const r = rnd(k === 'sauveiro' ? 77 : 33), cam = [], tun = [], ent = [];
    if (k === 'sauveiro') {
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.4, d = W * (0.18 + r() * 0.25); ent.push([Math.cos(a) * d, 0, Math.sin(a) * d]); }
      const prof = [-0.6, -1.1, -1.6]; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * W * 0.35; cam.push([Math.cos(a) * d, prof[i % 3] - r() * 0.2, Math.sin(a) * d, 0.18 + r() * 0.12, ['fungo', 'fungo', 'rainha', 'cria', 'fungo', 'lixo', 'fungo', 'cria', 'fungo'][i]]); }
    } else {
      ent.push([0, 0, k === 'tronco' ? -0.2 : 0]); if (k === 'monte') ent.push([W * 0.2, 0, -W * 0.1]);
      for (let i = 0; i < 5; i++) { const a = r() * TAU, d = W * (0.1 + r() * 0.35); cam.push([Math.cos(a) * d, -0.15 - i * 0.12 - r() * 0.1, Math.sin(a) * d, 0.05 + r() * 0.04, ['rainha', 'cria', 'ovos', 'comida', 'lixo'][i]]); }
    }
    /* cada olheiro desce até a câmara mais próxima; câmaras ligadas em cadeia (corredores) */
    /* [378ª] o corredor começa na superfície do monte (começava no chão, 12 cm abaixo do olheiro) */
    const ySup = (e) => (k === 'sauveiro' ? 0.118 : hPerfil(perfil365(k, W, 0), Math.hypot(e[0], e[2])) || 0);
    ent.forEach((e) => { let best = cam[0], bd = 1e9; cam.forEach((q) => { const d = Math.hypot(q[0] - e[0], q[2] - e[2]) - q[1] * 0.3; if (d < bd) { bd = d; best = q; } }); tun.push([[e[0], ySup(e), e[2]], [e[0] * 0.9 + best[0] * 0.1, -0.06, e[2] * 0.9 + best[2] * 0.1], [(e[0] + best[0]) / 2, best[1] * 0.5, (e[2] + best[2]) / 2], [best[0], best[1], best[2]]]); });
    for (let i = 1; i < cam.length; i++) { const a = cam[i - 1], b = cam[i]; tun.push([[a[0], a[1], a[2]], [(a[0] + b[0]) / 2 + (r() - 0.5) * 0.1, (a[1] + b[1]) / 2 - 0.03, (a[2] + b[2]) / 2], [b[0], b[1], b[2]]]); }
    return { cam, tun, ent };
  }
  function formigueiro(P, c, k) {
    const { K, T, W } = c, terra = K.plastico(0x7a5a3a, 0.95), dentro = mat(T, 'terraD361', () => new T.MeshStandardMaterial({ color: 0x8a6a48, roughness: 1, side: T.DoubleSide, emissive: 0x2a1a0a, emissiveIntensity: 0.6 })), r = rnd(5);
    const G = tuneis(k, W), rt = k === 'sauveiro' ? 0.035 : 0.012;
    /* [363ª G] "o objeto formigueiro, acabou ficando com partes invisíveis" — causa: o perfil do torno ia de cima para baixo (do olheiro para a borda), o que vira as faces para DENTRO; vistas de fora eram descartadas (só se via o monte de baixo/por dentro). Perfil agora de baixo para cima. */
    if (k === 'monte') P.torno([[W * 0.5, 0], [0.06, 0.13], [0.03, 0.15], [0, 0.14]], 0, 0, 0, terra, { seg: 24 });
    if (k === 'tronco') { P.cilDeitado(0.18, W * 0.9, 'x', 0, 0.16, 0.1, K.madeira(0x5a4030)); P.torno([[W * 0.3, 0], [0, 0.05]], 0, 0, 0, terra, { seg: 16 }); }
    G.ent.forEach((e) => { if (k === 'sauveiro') P.torno([[0.3 + r() * 0.15, 0], [0.08, 0.13], [0.04, 0.12]], e[0], 0, e[2], terra, { seg: 16 });
      /* [378ª] "partes voando": o 2º olheiro do monte ficava 5 cm acima da terra e o do tronco, dentro da madeira. Agora cada um tem a sua borda de terra na superfície. */
      const lado = k !== 'sauveiro' && (e[0] || e[2]), h = k === 'sauveiro' ? 0.12 : lado ? hPerfil(perfil365(k, W, 0), Math.hypot(e[0], e[2])) + 0.009 : 0.142;
      if (lado) P.torno([[0.038, -0.024], [0.021, 0.013], [0.0145, 0.008]], e[0], h - 0.009, e[2], terra, { seg: 12 }); P.cil(rt * 1.2, rt * 1.2, 0.004, e[0], h, e[2], K.plastico(0x1a1208), { seg: 10 }); });
    G.tun.forEach((p) => P.tubo(p, rt, dentro, { curvo: true, seg: 8 }));
    G.cam.forEach(([x, y, z, rr, tipo]) => { P.esfera(1, x, y, z, dentro, { seg: 14, segV: 8, sx: rr, sy: rr * 0.45, sz: rr * 0.8 });
      const conteudo = tipo === 'fungo' ? K.plastico(0xece6d8, 0.95) : tipo === 'lixo' ? K.plastico(0x4a3a2a) : tipo === 'comida' ? K.plastico(0x5a8a3a) : K.plastico(0xf4f1e6, 0.6);
      if (tipo === 'fungo') P.esfera(1, x, y - rr * 0.2, z, conteudo, { seg: 10, segV: 6, sx: rr * 0.7, sy: rr * 0.3, sz: rr * 0.55 });
      else for (let i = 0; i < 10; i++) P.esfera(rr * 0.07, x + (r() - 0.5) * rr, y - rr * 0.35, z + (r() - 0.5) * rr * 0.8, conteudo, { seg: 5, segV: 4, sx: 1.4 });
      if (tipo === 'rainha') P.esfera(1, x, y - rr * 0.3, z, K.plastico(0x5a2a10), { seg: 8, segV: 5, sx: rr * 0.35, sy: rr * 0.12, sz: rr * 0.15 }); });
    const n = k === 'sauveiro' ? 40 : 24, ts = k === 'sauveiro' ? 0.012 : 0.006;
    for (let i = 0; i < n; i++) { const g = P.sub(0, 0, 0, {}, (Q) => { const m = K.plastico(k === 'sauveiro' ? 0x7a2a10 : 0x2a1408, 0.5); Q.esfera(1, -ts * 0.4, ts * 0.2, 0, m, { seg: 5, segV: 4, sx: ts * 0.35, sy: ts * 0.2, sz: ts * 0.2 }); Q.esfera(ts * 0.15, 0, ts * 0.2, 0, m, { seg: 4, segV: 3 }); Q.esfera(ts * 0.18, ts * 0.3, ts * 0.22, 0, m, { seg: 5, segV: 3 }); if (k === 'sauveiro' && i % 2) Q.caixa(ts * 0.6, ts * 0.04, ts * 0.5, ts * 0.3, ts * 0.6, 0, K.plastico(0x5a9a3a), { rz: 0.5 }); });
      g.userData.formiga361 = { i, n, f: r() * TAU, a: 0.6 + r() * 0.8, sub: i % 3 === 0 }; }
    const marca = P.sub(0, 0, 0, {}, () => {}); marca.userData.tuneis361 = { k, W };
  }
  /* ══════════════ ROBÔS ══════════════ */
  function roboAbelha(P, c) { const { K, T, W } = c, t = W, ac = K.metal(0x9aa1a8, 0.25), pr = K.plastico(0x1a1a1a);
    P.esfera(1, 0, t * 0.3, 0, ac, { seg: 12, segV: 8, sx: t * 0.45, sy: t * 0.22, sz: t * 0.22 }); for (let i = 0; i < 3; i++) P.toro(t * 0.22, t * 0.015, -t * 0.12 - i * t * 0.1, t * 0.3, 0, K.plastico(0xf2c400), { ry: Math.PI / 2, seg: 12, segT: 4 });
    P.esfera(t * 0.16, t * 0.42, t * 0.32, 0, pr, { seg: 10, segV: 6 }); P.esfera(t * 0.06, t * 0.55, t * 0.33, 0, mat(T, 'ledR361', () => new T.MeshBasicMaterial({ color: 0xff3030 })), { seg: 6, segV: 4 });
    [-1, 1].forEach((k) => { const a = P.sub(0, t * 0.45, 0, {}, (A) => A.add(new T.PlaneGeometry(t * 0.35, t * 0.55), mat(T, 'asaR361', () => new T.MeshStandardMaterial({ color: 0xbfdcf2, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false, metalness: 0.3 })), 0, 0, k * t * 0.28, { rx: -Math.PI / 2 })); a.userData.asa361 = { lado: k }; });
    [-1, 1].forEach((k) => P.tubo([[t * 0.5, t * 0.4, k * t * 0.05], [t * 0.65, t * 0.55, k * t * 0.12]], t * 0.01, pr)); }
  /* [365ª] robô formiga refeito com as articulações de uma formiga: cabeça (antenas cotoveladas e mandíbulas que abrem/fecham), tórax
     (mesossoma) com 3 pares de pernas — cada perna é um "osso" que balança para a frente/trás e levanta no passo (marcha em TRÍPODE:
     dianteira e traseira de um lado + a do meio do outro lado se movem juntas) — pecíolo e gáster (abdome) que balança ao andar. */
  function roboFormiga(P, c) { const { K, T, W } = c, t = W, ac = K.metal(0x8a9098, 0.25), es = K.metal(0x3a3f46, 0.35), pr = K.plastico(0x1a1a1a), led = mat(T, 'ledA361', () => new T.MeshBasicMaterial({ color: 0x30c0ff }));
    const gs = P.sub(-t * 0.08, t * 0.25, 0, { parte: 'gaster365' }, (Q) => { Q.esfera(1, -t * 0.2, 0, 0, ac, { seg: 12, segV: 8, sx: t * 0.24, sy: t * 0.15, sz: t * 0.15 }); for (let k = 0; k < 3; k++) Q.toro(t * (0.14 - k * 0.025), t * 0.008, -t * (0.12 + k * 0.08), 0, 0, es, { ry: Math.PI / 2, seg: 14, segT: 4 }); });
    gs.userData.gaster365 = 1;
    P.esfera(t * 0.055, -t * 0.03, t * 0.24, 0, es, { seg: 8, segV: 6 });   /* pecíolo (a "cintura") */
    P.esfera(1, t * 0.1, t * 0.26, 0, ac, { seg: 10, segV: 6, sx: t * 0.14, sy: t * 0.09, sz: t * 0.085 }); P.caixa(t * 0.12, t * 0.02, t * 0.1, t * 0.1, t * 0.34, 0, es, { r: t * 0.008 });   /* mesossoma + placa da bateria */
    const cab = P.sub(t * 0.27, t * 0.29, 0, { parte: 'cabeca365' }, (Q) => {
      Q.esfera(1, 0, 0, 0, ac, { seg: 12, segV: 8, sx: t * 0.1, sy: t * 0.085, sz: t * 0.1 }); Q.esfera(t * 0.035, t * 0.075, t * 0.02, 0, led, { seg: 8, segV: 6 }); [-1, 1].forEach((z) => Q.esfera(t * 0.022, t * 0.04, t * 0.03, z * t * 0.075, pr, { seg: 6, segV: 4 }));   /* câmera (olho central) e olhos compostos */
      [-1, 1].forEach((z) => { const m = Q.sub(t * 0.08, -t * 0.03, z * t * 0.035, {}, (M) => M.tubo([[0, 0, 0], [t * 0.06, -t * 0.005, z * t * 0.01], [t * 0.09, -t * 0.01, -z * t * 0.025]], t * 0.009, es, { curvo: true, seg: 4 })); m.userData.mand365 = z;
        const a = Q.sub(t * 0.05, t * 0.06, z * t * 0.04, {}, (A) => A.tubo([[0, 0, 0], [t * 0.06, t * 0.13, z * t * 0.05], [t * 0.2, t * 0.12, z * t * 0.1], [t * 0.28, t * 0.05, z * t * 0.12]], t * 0.006, pr, { seg: 3 })); a.userData.antena365 = z; });
    }); cab.userData.cabeca365 = 1;
    for (let i = -1; i <= 1; i++) [-1, 1].forEach((z) => { const g = P.sub(t * 0.1 + i * t * 0.07, t * 0.22, z * t * 0.06, {}, (Q) => { const dx = i * t * 0.09; Q.esfera(t * 0.022, 0, 0, 0, es, { seg: 6, segV: 4 }); Q.tubo([[0, 0, 0], [dx * 0.5, t * 0.1, z * t * 0.15]], t * 0.013, pr, { seg: 4 }); Q.esfera(t * 0.016, dx * 0.5, t * 0.1, z * t * 0.15, es, { seg: 6, segV: 4 }); Q.tubo([[dx * 0.5, t * 0.1, z * t * 0.15], [dx, -t * 0.2, z * t * 0.29]], t * 0.009, pr, { seg: 4 }); Q.esfera(t * 0.012, dx, -t * 0.21, z * t * 0.3, es, { seg: 5, segV: 3 }); });
      g.userData.perna361 = { fase: (i + (z > 0 ? 1 : 0)) % 2 ? Math.PI : 0, z: true, lado: z }; });
  }

  /* ══════════════ RUNTIME: abelhas, formigas e o "assumir" ══════════════ */
  const ST = { t: 0, ult: 0, nos: [], modo: null, teclas: {}, rob: null };
  const mapa = () => { const V = window.View3D; return (V && V._map) || (window.MapView && MapView._map) || null; };
  function scan(eng) {
    ST.nos = []; const m = mapa(); if (!m || !eng || !eng._group) return; const porId = new Map((m.objects || []).map((o) => [o.id, o]));
    eng._group.children.forEach((r) => { const id = r.userData && r.userData.odObjId, o = id && porId.get(id); if (!o || !/^(colmeia361|formigueiro361|robo-abelha361|robo-formiga361)$/.test(o.tipo)) return;
      const e = { root: r, obj: o, ab: [], fo: [], asas: [], pernas: [], alvado: null, tun: null }; r.traverse((x) => { const u = x.userData || {}; if (u.abelha361) e.ab.push(x); if (u.formiga361) e.fo.push(x); if (u.alvado361) e.alvado = x; if (u.tuneis361) e.tun = u.tuneis361; if (u.asa361 && !x.parent.userData.abelha361) e.asas.push(x); if (u.perna361) e.pernas.push(x); });
      partesRobo365(e); ST.nos.push(e); });
  }
  function partesRobo365(e) { e.ant = []; e.mand = []; e.gaster = null; e.cabeca = null; e.root.traverse((x) => { const u = x.userData || {}; if (u.antena365) e.ant.push(x); if (u.mand365) e.mand.push(x); if (u.gaster365) e.gaster = x; if (u.cabeca365) e.cabeca = x; }); return e; }
  /* [365ª] altura da superfície do formigueiro (monte de terra) sob (x, z) do mundo — o robô sobe o monte */
  function perfil365(k, W, rr) { return k === 'monte' ? [[W * 0.5, 0], [0.06, 0.13], [0.03, 0.15], [0, 0.14]] : k === 'tronco' ? [[W * 0.3, 0], [0, 0.05]] : [[rr, 0], [0.08, 0.13], [0.04, 0.12]]; }
  function hPerfil(p, r) { if (r >= p[0][0]) return null; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (r <= a[0] && r >= b[0]) { const f = (a[0] - r) / Math.max(1e-6, a[0] - b[0]); return a[1] + (b[1] - a[1]) * f; } } return p[p.length - 1][1]; }
  function alturaSup365(x, z) {
    const T = window.THREE; let best = 0; ST.nos.forEach((e) => { if (!e.tun || !e.root.parent) return; const L = e.root.worldToLocal(new T.Vector3(x, e.root.position.y, z)); if (Math.hypot(L.x, L.z) > e.tun.W * 1.2 + 0.5) return;
      const G = tuneis(e.tun.k, e.tun.W), r5 = rnd(5); G.ent.forEach((en) => { const rr = e.tun.k === 'sauveiro' ? 0.3 + r5() * 0.15 : 0; const h = hPerfil(perfil365(e.tun.k, e.tun.W, rr), Math.hypot(L.x - (e.tun.k === 'sauveiro' ? en[0] : 0), L.z - (e.tun.k === 'sauveiro' ? en[2] : 0))); if (h != null && e.root.position.y + h > best) best = e.root.position.y + h; }); });
    return best;
  }
  const floresPerto = (o) => { const m = mapa(); if (!m) return []; return (m.objects || []).filter((a) => a.tipo === 'flor361' && Math.hypot(num(a.x, 0) - num(o.x, 0), num(a.y, 0) - num(o.y, 0)) < 30).map((a) => [num(a.x, 0), num(a.elevacao, 0) + num(a.altura, 0.5) * 0.9, num(a.y, 0)]); };
  function animarColmeia(e, T) {
    const fl = e._fl || (e._fl = floresPerto(e.obj)), ent = e.alvado ? e.alvado.position : new T.Vector3();
    const inv = e.root.matrixWorld.clone().invert(), v = new T.Vector3();
    e.ab.forEach((g) => { const u = g.userData.abelha361, cyc = (ST.t * 0.08 * u.a + u.f) % 2, k = cyc < 1 ? cyc : 2 - cyc, kk = k * k * (3 - 2 * k);
      let alvo; if (fl.length) { const f = fl[u.i % fl.length]; v.set(f[0], f[1], f[2]).applyMatrix4(inv); alvo = v; } else { v.set(ent.x + Math.cos(u.f) * 1.5, ent.y + 0.6, ent.z + Math.sin(u.f) * 1.5); alvo = v; }
      const x = ent.x + (alvo.x - ent.x) * kk + Math.sin(ST.t * 3 + u.f) * 0.05, y = ent.y + (alvo.y - ent.y) * kk + Math.sin(kk * Math.PI) * 0.5, z = ent.z + (alvo.z - ent.z) * kk + Math.cos(ST.t * 2.6 + u.f) * 0.05;
      g.rotation.y = Math.atan2(-((alvo.z - ent.z) * (cyc < 1 ? 1 : -1)), (alvo.x - ent.x) * (cyc < 1 ? 1 : -1)); g.position.set(x, y, z); g.visible = kk > 0.02;
      g.children.forEach((ch) => { if (ch.userData.asa361) ch.rotation.x = ch.userData.asa361.lado * Math.sin(ST.t * 70 + u.f) * 0.6; }); });
  }
  function animarFormigas(e) {
    const k = e.tun.k, W = e.tun.W, G = tuneis(k, W); if (!e.rr361) { const r5 = rnd(5); e.rr361 = G.ent.map(() => 0.3 + r5() * 0.15); }
    e.fo.forEach((g) => { const u = g.userData.formiga361;
      if (u.sub && G.tun.length) { const p = G.tun[u.i % G.tun.length], s = ((ST.t * 0.05 * u.a + u.f) % 1), n = p.length - 1, i0 = Math.min(n - 1, Math.floor(s * n)), f = s * n - i0, a = p[i0], b = p[i0 + 1]; g.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); g.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); }
      else { const en = G.ent[u.i % G.ent.length], a = u.f + ST.t * 0.15 * u.a, R = e.tun.W * (0.4 + 0.3 * Math.sin(u.f * 3)), d = (Math.sin(a) * 0.5 + 0.5), sz = k === 'tronco' ? -Math.abs(Math.sin(u.f)) : Math.sin(u.f), x = en[0] + Math.cos(u.f) * R * d, z = en[2] + sz * R * d;
        /* [378ª] as formigas pisam no monte (no sauveiro e no tronco passavam por dentro da terra) */
        const h = hPerfil(perfil365(k, W, e.rr361[u.i % G.ent.length]), k === 'sauveiro' ? R * d : Math.hypot(x, z)); g.position.set(x, (h || 0) + 0.002, z); g.rotation.y = Math.atan2(-sz, Math.cos(u.f)) + (Math.cos(a) > 0 ? 0 : Math.PI); } });
  }
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; dt = Math.min(dt || 0.016, 0.1); ST.t += dt; const T = eng.THREE || window.THREE;
    if (!ST.modo && !ST.nos.length && window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(mapa(), /^(colmeia361|formigueiro361|robo-abelha361|robo-formiga361)$/)) return;
    if (ST.t - ST.ult > 0.6 || !ST.ult) { ST.ult = ST.t; scan(eng); }
    const cam = eng.camera3; ST.nos.forEach((e) => { if (!e.root.parent) return; if (cam && e.root.position.distanceTo(cam.position) > 40 && !(ST.rob && ST.rob.e === e)) return;
      if (e.ab.length) animarColmeia(e, T); if (e.fo.length && e.tun) animarFormigas(e); if (e.asas.length) e.asas.forEach((a) => { a.rotation.x = a.userData.asa361.lado * Math.sin(ST.t * 60) * 0.5; }); });
    if (ST.modo) { try { moverRobo(dt, eng); } catch (er) { console.warn('[Colmeia361]', er); } }
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._co361) return; E._co361 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* ignora */ } }); })(0);

  /* ── o MUNDO DA COLMEIA (cena à parte no mesmo renderizador) ── */
  const MUNDO = { cena: null, cam: null, abelhas: [], rainha: null, danca: null };
  function montarMundo(T) {
    if (MUNDO.cena) return MUNDO; const S = new T.Scene(); S.background = new T.Color(0x2a1804); S.fog = new T.Fog(0x2a1804, 0.05, 0.5);
    S.add(new T.HemisphereLight(0xffe2a0, 0x3a2008, 1.1)); const dl = new T.DirectionalLight(0xfff0d0, 1.0); dl.position.set(0.2, 0.5, 0.3); S.add(dl);
    const r = rnd(42), cw = 0.0027, dx = cw * Math.sqrt(3), nx = 36, ny = 30, n = nx * ny;
    const geoP = new T.CylinderGeometry(cw * 1.05, cw * 1.05, 0.011, 6, 1, true); geoP.rotateX(Math.PI / 2); geoP.rotateZ(Math.PI / 6);
    const parede = new T.InstancedMesh(geoP, new T.MeshStandardMaterial({ color: 0xe8b840, roughness: 0.45, side: T.DoubleSide }), n * 2);
    const geoF = new T.CircleGeometry(cw * 0.95, 6); geoF.rotateZ(Math.PI / 6); const fundo = new T.InstancedMesh(geoF, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, transparent: true, opacity: 0.92 }), n * 2);
    const larvaG = new T.TorusGeometry(cw * 0.45, cw * 0.22, 6, 10, Math.PI * 1.6), larva = new T.InstancedMesh(larvaG, new T.MeshStandardMaterial({ color: 0xf8f6ee, roughness: 0.4 }), n);
    const M = new T.Matrix4(), q = new T.Quaternion(), C = new T.Color(); let il = 0, k2 = 0;
    [-1, 1].forEach((lado) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i - nx / 2) * dx + (j % 2) * dx / 2, y = (j - ny / 2) * cw * 1.5, z = lado * 0.012;
      M.compose(new T.Vector3(x, y, z), q, new T.Vector3(1, 1, 1)); parede.setMatrixAt(k2, M);
      const d = Math.hypot(x, y * 1.2), zona = d < 0.025 ? 'cria' : d < 0.035 ? 'polen' : 'mel', s = r(); let cor = 0xd8a030, prof = 0.0055;
      if (zona === 'cria') { if (s < 0.45) { cor = 0xc8a070; prof = 0.0005; } else if (s < 0.85) { cor = 0xf0e6c8; prof = 0.004; if (il < n) { M.compose(new T.Vector3(x, y, z - lado * 0.0035), new T.Quaternion(), new T.Vector3(1, 1, 1)); larva.setMatrixAt(il++, M); } } else { cor = 0xf2eee0; prof = 0.005; } }
      else if (zona === 'polen') { cor = [0xe08a20, 0xd8c030, 0xb05a20, 0xe8d040][(s * 4) | 0]; prof = 0.003; }
      else { if (s < 0.5) { cor = 0xf4e0a0; prof = 0.0003; } else { cor = 0xd89018; prof = 0.002; } }
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), lado > 0 ? Math.PI : 0); M.compose(new T.Vector3(x, y, z - lado * prof), q, new T.Vector3(1, 1, 1)); fundo.setMatrixAt(k2, M); fundo.setColorAt(k2, C.setHex(cor)); k2++; } });
    larva.count = il; parede.instanceMatrix.needsUpdate = true; fundo.instanceMatrix.needsUpdate = true; if (fundo.instanceColor) fundo.instanceColor.needsUpdate = true; S.add(parede, fundo, larva);
    const abelha = (esc, cor, rainha) => { const g = new T.Group(), mb = new T.MeshStandardMaterial({ color: cor, roughness: 0.5 }), mp = new T.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
      const ab = new T.Mesh(new T.SphereGeometry(1, 10, 6), mb); ab.scale.set(0.0045 * esc * (rainha ? 1.6 : 1), 0.0022 * esc, 0.0022 * esc); ab.position.x = -0.003 * esc * (rainha ? 1.4 : 1); g.add(ab);
      for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.TorusGeometry(0.0021 * esc, 0.0004 * esc, 4, 10), mp); f.rotation.y = Math.PI / 2; f.position.x = -0.002 * esc - i * 0.0018 * esc * (rainha ? 1.4 : 1); g.add(f); }
      const to = new T.Mesh(new T.SphereGeometry(0.0021 * esc, 8, 6), new T.MeshStandardMaterial({ color: 0x6b4a10, roughness: 0.9 })); g.add(to); const ca = new T.Mesh(new T.SphereGeometry(0.0016 * esc, 8, 6), mp); ca.position.x = 0.003 * esc; g.add(ca);
      const asaM = new T.MeshStandardMaterial({ color: 0xdde8f0, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }); [-1, 1].forEach((k) => { const a = new T.Mesh(new T.PlaneGeometry(0.004 * esc, 0.0025 * esc), asaM); a.rotation.x = -Math.PI / 2; a.position.set(-0.002 * esc, 0.0016 * esc, k * 0.0014 * esc); g.add(a); });
      if (rainha) { const p = new T.Mesh(new T.SphereGeometry(0.0007, 6, 4), new T.MeshBasicMaterial({ color: 0x2a8aff })); p.position.y = 0.0021; g.add(p); } return g; };
    for (let i = 0; i < 46; i++) { const lado = i % 2 ? 1 : -1, zang = i < 3, a = abelha(zang ? 1.25 : 1, zang ? 0x6b4a20 : 0xd89a20, false); a.userData = { lado, x: (r() - 0.5) * 0.09, y: (r() - 0.5) * 0.07, h: r() * TAU, v: 0.002 + r() * 0.004, zang }; S.add(a); MUNDO.abelhas.push(a); }
    MUNDO.rainha = abelha(1, 0xb87a20, true); MUNDO.rainha.userData = { lado: -1, x: 0, y: 0, h: 0, v: 0.0012 }; S.add(MUNDO.rainha);
    MUNDO.danca = abelha(1, 0xd89a20, false); MUNDO.danca.userData = { lado: 1 }; S.add(MUNDO.danca);
    MUNDO.cena = S; MUNDO.cam = new T.PerspectiveCamera(65, 1, 0.0005, 2); MUNDO.cam.position.set(0, 0, 0.055); MUNDO.pose = { x: 0, y: 0, z: 0.055, yaw: 0, pitch: 0 };
    return MUNDO;
  }
  function animarMundo(dt) {
    const t = ST.t, sup = (a, lado, extra) => { a.position.set(a.userData.x, a.userData.y, lado * (0.012 + 0.0062 + (extra || 0))); a.rotation.set(0, lado > 0 ? 0 : Math.PI, 0); a.rotateZ(a.userData.h); };
    MUNDO.abelhas.forEach((a, i) => { const u = a.userData; u.h += (Math.sin(t * 0.7 + i) * 0.8) * dt; u.x += Math.cos(u.h) * u.v * dt * (Math.sin(t * 0.5 + i * 3) > -0.2 ? 1 : 0); u.y += Math.sin(u.h) * u.v * dt; if (Math.abs(u.x) > 0.045 || Math.abs(u.y) > 0.038) { u.h += Math.PI; u.x = cl(u.x, -0.045, 0.045); u.y = cl(u.y, -0.038, 0.038); } sup(a, u.lado); });
    const R = MUNDO.rainha.userData; R.h += Math.sin(t * 0.3) * 0.3 * dt; R.x = cl(R.x + Math.cos(R.h) * R.v * dt, -0.02, 0.02); R.y = cl(R.y + Math.sin(R.h) * R.v * dt, -0.02, 0.02); sup(MUNDO.rainha, -1);
    MUNDO.abelhas.slice(3, 11).forEach((a, i) => { const ang = i / 8 * TAU + t * 0.15; a.userData.x = R.x + Math.cos(ang) * 0.009; a.userData.y = R.y + Math.sin(ang) * 0.009; a.userData.h = ang + Math.PI; sup(a, -1); });   /* corte da rainha */
    const D = MUNDO.danca, ph = (t * 0.6) % 2, lado = ph < 1 ? 1 : -1, f = ph % 1, ang = 0.6;   /* dança do requebrado: reta abanando + volta alternada */
    if (f < 0.5) { const s = f / 0.5; D.userData.x = -0.006 * Math.cos(ang) + s * 0.012 * Math.cos(ang); D.userData.y = -0.006 * Math.sin(ang) + s * 0.012 * Math.sin(ang); D.userData.h = ang; sup(D, 1); D.rotateX(Math.sin(t * 40) * 0.35); }
    else { const s = (f - 0.5) / 0.5, a2 = ang + lado * (Math.PI / 2 + s * Math.PI); D.userData.x = 0.006 * Math.cos(ang) * (1 - s) + Math.cos(a2) * 0.004 - 0.006 * Math.cos(ang) * s; D.userData.y = 0.006 * Math.sin(ang) * (1 - s) + Math.sin(a2) * 0.004 - 0.006 * Math.sin(ang) * s; D.userData.h = a2 + lado * Math.PI / 2; sup(D, 1); }
  }
  /* ── assumir: troca a câmera (ou a cena) no render do 3D ── */
  function instalarRender(eng) {
    const R = eng.renderer; if (!R || R._co361) return; R._co361 = true; const r0 = R.render.bind(R);
    R.render = function (scene, cam) {
      if (ST.modo && cam && cam === (window.View3D && View3D._engine && View3D._engine.camera3)) {
        if (ST.modo === 'colmeia' && MUNDO.cena) { MUNDO.cam.aspect = cam.aspect; MUNDO.cam.updateProjectionMatrix(); return r0(MUNDO.cena, MUNDO.cam); }
        if (ST.rob && ST.rob.cam) { ST.rob.cam.aspect = cam.aspect; ST.rob.cam.updateProjectionMatrix(); return r0(scene, ST.rob.cam); }
      }
      return r0(scene, cam);
    };
  }
  const TECLAS = /^(KeyW|KeyA|KeyS|KeyD|KeyR|KeyF|KeyE|KeyV|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Space|ShiftLeft|ShiftRight|Escape|KeyQ)$/;
  function teclado(on) {
    if (on && !ST.kd) { ST.kd = (ev) => { if (!ST.modo || !TECLAS.test(ev.code)) return; if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return; ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.type === 'keydown') { if (ev.code === 'Escape') { sair(); return; } if (ev.code === 'KeyE' && !ev.repeat) { acaoE(); return; } if (ev.code === 'KeyV' && !ev.repeat) { ST.vista365 = ST.vista365 === '1a' ? '3a' : '1a'; hudRobo(); return; } ST.teclas[ev.code] = true; } else ST.teclas[ev.code] = false; };
      window.addEventListener('keydown', ST.kd, true); window.addEventListener('keyup', ST.kd, true); }
    if (!on && ST.kd) { window.removeEventListener('keydown', ST.kd, true); window.removeEventListener('keyup', ST.kd, true); ST.kd = null; ST.teclas = {}; }
  }
  function hud(html) {
    let h = document.getElementById('co361-hud'); if (!html) { if (h) h.remove(); return; }
    if (!h) { h = document.createElement('div'); h.id = 'co361-hud'; h.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:100001;background:rgba(15,23,42,.88);color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:8px 12px;font:12.5px system-ui,sans-serif;max-width:min(760px,94vw);line-height:1.45;box-shadow:0 8px 30px rgba(0,0,0,.5)'; document.body.appendChild(h); h.addEventListener('click', (e) => { if (e.target.closest('[data-co="sair"]')) sair(); if (e.target.closest('[data-co="e"]')) acaoE(); if (e.target.closest('[data-co="v"]')) { ST.vista365 = ST.vista365 === '1a' ? '3a' : '1a'; hudRobo(); } }); }
    h.innerHTML = html;
  }
  const TXT_COLMEIA = '<b>Rainha</b> (marcada de azul): a única fêmea fértil — põe ovos nas células do centro, cercada pela "corte" de operárias que a limpam e alimentam. <b>Operárias</b>: fêmeas que limpam, alimentam as larvas, constroem os favos, guardam a entrada e buscam néctar e pólen. <b>Zangões</b> (mais escuros e maiores): machos. <b>Favos hexagonais</b>: o hexágono divide o plano com o menor perímetro (a "conjectura do favo", provada por T. Hales em 1999) — menos cera para a mesma área. Do centro para fora: <b>cria</b> (ovos, larvas brancas e cria operculada), <b>pólen</b> (colorido) e <b>mel</b> (âmbar; operculado com cera clara quando maduro). A cria fica perto de 34–35 °C. Uma operária faz a <b>dança do requebrado</b>: a reta abanando aponta a direção da comida em relação ao Sol e a duração indica a distância (K. von Frisch, Nobel de 1973).';
  const TXT_FORMIGA = 'Formigueiro: <b>olheiros</b> (entradas) levam aos <b>túneis</b> e às <b>câmaras</b> — da rainha, das crias (ovos, larvas e pupas), de comida, de lixo. Nas <b>saúvas</b>, as folhas cortadas não são comidas: viram adubo para o <b>fungo</b> cultivado nas "panelas" (é dele que as formigas se alimentam). As operárias seguem <b>trilhas de feromônio</b> entre o ninho e a comida.';
  function assumir(o, tipo) {
    const V = window.View3D, eng = V && V._engine, T = window.THREE; if (!eng || !eng._ready || !T) { toast('Abra o "Ver em 3D" para assumir o robô / observar.', 'error'); return; }
    instalarRender(eng); scan(eng);
    if (tipo === 'pensamento') { montarMundo(T); ST.modo = 'colmeia'; ST.rob = { pens: true, o }; Object.assign(MUNDO.pose, { x: 0, y: 0, z: 0.055, yaw: 0, pitch: 0 });
      hud('💭 <b>Observando por dentro da colmeia (pensamento)</b> — W/S aproximar/afastar · A/D/←/→ andar de lado · ↑/↓ subir/descer · <b>Esc</b> sair <button data-co="sair" style="margin-left:6px">✕ Sair</button><div style="margin-top:4px;font-size:12px;opacity:.9">' + TXT_COLMEIA + '</div>'); teclado(true); return; }
    const e = ST.nos.find((x) => x.obj.id === o.id); if (!e) { toast('O robô ainda não está no 3D.', 'error'); return; }
    const cam = new T.PerspectiveCamera(72, 1, tipo === 'formiga' ? 0.0008 : 0.002, 400), b = e.root.position;
    ST.rob = { e, o, tipo, cam, x: b.x, y: b.y + (tipo === 'abelha' ? 0.25 : 0), z: b.z, yaw: e.root.rotation.y, pitch: 0, tunel: null };
    ST.modo = 'robo'; teclado(true); hudRobo();
  }
  /** [365ª] "deve ser possível interagir com o formigueiro, uma das opções deve ser usar a formiga robô" — usa um Robô formiga espião do
   *  mapa que esteja perto (até 15 m); se não houver, monta um robô na borda do formigueiro só para esta visita (some ao sair). */
  function usarFormigaRobo(fo) {
    const V = window.View3D, eng = V && V._engine, T = window.THREE, O = OD(); if (!eng || !eng._ready || !T) { toast('Abra o "Ver em 3D" para usar a formiga robô.', 'error'); return; }
    instalarRender(eng); scan(eng); const ef = ST.nos.find((x) => x.obj.id === fo.id); if (!ef) { toast('O formigueiro ainda não está no 3D.', 'error'); return; }
    const perto = ST.nos.filter((x) => x.obj.tipo === 'robo-formiga361').map((x) => [x, x.root.position.distanceTo(ef.root.position)]).filter((a) => a[1] < 15).sort((a, b) => a[1] - b[1])[0];
    let e = perto && perto[0];
    if (!e) { try { const K = O.kit(eng), P = new O.Pecas(T, K), g = new T.Group(); roboFormiga(P, { K, T, W: 0.015 }); P.finalizar(g); const L = new T.Vector3(ef.tun ? ef.tun.W * 0.62 : 0.4, 0, 0); ef.root.localToWorld(L); g.position.set(L.x, ef.root.position.y, L.z); g.rotation.y = ef.root.rotation.y + Math.PI; g.userData.semPick = true; (eng.scene || eng._group).add(g);
      e = partesRobo365({ root: g, obj: { id: 'robo-formiga-365', tipo: 'robo-formiga361', nome: 'Formiga robô' }, ab: [], fo: [], asas: [], pernas: [], alvado: null, tun: null, virtual365: true }); g.traverse((x) => { if (x.userData && x.userData.perna361) e.pernas.push(x); }); } catch (er) { console.warn('[365ª] formiga robô', er); toast('Não foi possível montar a formiga robô.', 'error'); return; } }
    const cam = new T.PerspectiveCamera(72, 1, 0.0008, 400), b = e.root.position;
    ST.rob = { e, o: e.obj, tipo: 'formiga', cam, x: b.x, y: b.y, z: b.z, yaw: e.root.rotation.y, pitch: 0, tunel: null }; if (!ST.vista365) ST.vista365 = '3a';
    ST.modo = 'robo'; teclado(true); hudRobo(); toast('🐜 Formiga robô: suba o monte e, perto de um olheiro, E desce pelos túneis. V troca 1ª/3ª pessoa.');
  }
  function hudRobo() {
    const R = ST.rob; if (!R) return; const ab = R.tipo === 'abelha';
    hud((ab ? '🐝 <b>Robô abelha espião</b>' : '🐜 <b>Robô formiga espião</b>') + (ST.modo === 'colmeia' ? ' — dentro da colmeia' : R.tunel ? ' — nos túneis' : '') + ' · W/S frente/trás · A/D girar · ↑/↓ olhar' + (ab ? ' · R/F subir/descer' : '') + ' · Shift rápido' + (ab ? '' : ' · <b>V</b> ' + (ST.vista365 === '1a' ? '3ª pessoa' : '1ª pessoa (olhos do robô)')) + ' · <b>E</b> ' + (ab ? (ST.modo === 'colmeia' ? 'sair da colmeia' : 'entrar na colmeia (perto do alvado)') : (R.tunel ? 'sair na superfície (no olheiro)' : 'descer pelo olheiro (perto da entrada)')) + ' · <b>Esc</b> devolver o controle <button data-co="e">E</button>' + (ab ? '' : ' <button data-co="v">V</button>') + ' <button data-co="sair">✕ Sair</button><div class="co361-info" style="margin-top:3px;font-size:12px;opacity:.85"></div>'
      + (ST.modo === 'colmeia' ? '<div style="margin-top:4px;font-size:12px;opacity:.9">' + TXT_COLMEIA + '</div>' : R.tunel ? '<div style="margin-top:4px;font-size:12px;opacity:.9">' + TXT_FORMIGA + '</div>' : ''));
  }
  function maisPerto(tipo, x, y, z, max) {
    let best = null, bd = max; ST.nos.forEach((e) => { if (e.obj.tipo !== tipo) return; let p;
      if (tipo === 'colmeia361' && e.alvado) { const v = e.alvado.getWorldPosition(new window.THREE.Vector3()); p = [v.x, v.y, v.z]; }
      else if (tipo === 'formigueiro361' && e.tun) { const G = tuneis(e.tun.k, e.tun.W); G.ent.forEach((en, i) => { const v = e.root.localToWorld(new window.THREE.Vector3(en[0], 0.01, en[2])); const d = Math.hypot(v.x - x, v.z - z); if (d < bd) { bd = d; best = { e, i, G }; } }); return; }
      if (!p) return; const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < bd) { bd = d; best = { e, p }; } }); return best; }
  function acaoE() {
    const R = ST.rob; if (!R || R.pens) { sair(); return; }
    if (R.tipo === 'abelha') { if (ST.modo === 'colmeia') { ST.modo = 'robo'; hudRobo(); return; } const c = maisPerto('colmeia361', R.x, R.y, R.z, 0.6); if (!c) { toast('Chegue a menos de 60 cm do alvado (entrada) de uma colmeia.', 'error'); return; } montarMundo(window.THREE); Object.assign(MUNDO.pose, { x: 0.04, y: 0, z: 0.03, yaw: 0, pitch: 0 }); ST.modo = 'colmeia'; hudRobo(); return; }
    if (R.tunel) { const tn = R.tunel; if (tn.s < 0.08 && tn.ramo === tn.ini) { const v = tn.e.root.localToWorld(new window.THREE.Vector3(tn.G.tun[tn.ramo][0][0], 0.003, tn.G.tun[tn.ramo][0][2])); R.x = v.x; R.y = v.y; R.z = v.z; R.tunel = null; hudRobo(); return; } toast('Volte até o olheiro (início do túnel) para sair.', 'error'); return; }
    const f = maisPerto('formigueiro361', R.x, R.y, R.z, 0.25); if (!f) { toast('Chegue a menos de 25 cm de um olheiro (entrada) do formigueiro.', 'error'); return; }
    R.tunel = { e: f.e, G: f.G, ramo: f.i, ini: f.i, s: 0 }; hudRobo();
  }
  function sair() {
    const R = ST.rob; ST.modo = null; teclado(false); hud(null);
    if (R && R.e && R.e.virtual365) { try { R.e.root.parent && R.e.root.parent.remove(R.e.root); } catch (e) { /* ignora */ } ST.rob = null; return; }   /* [365ª] robô "emprestado" pelo formigueiro: some ao sair */
    if (R && !R.pens && R.e) { try { const I = window.Interacao, patch = { x: +R.x.toFixed(3), y: +R.z.toFixed(3), elevacao: Math.max(0, +(R.y - (R.e.root.userData.base0 != null ? 0 : 0)).toFixed(3)), angulo: -R.yaw, semY0: true }; if (R.tipo === 'formiga') patch.elevacao = R.tunel ? 0 : Math.max(0, +(R.y - 0.0015).toFixed(4)); if (I && I.gravarObj) I.gravarObj(R.o.id, patch); else Object.assign(R.o, patch); } catch (e) { /* ignora */ } }
    ST.rob = null;
  }
  function moverRobo(dt, eng) {
    const R = ST.rob, K = ST.teclas, T = eng.THREE || window.THREE; if (!R) return; const rap = K.ShiftLeft || K.ShiftRight ? 3 : 1;
    if (ST.modo === 'colmeia') { animarMundo(dt); const P = MUNDO.pose, v = 0.02 * rap * dt;
      if (K.KeyW) P.z -= v; if (K.KeyS) P.z += v; if (K.KeyA || K.ArrowLeft) P.x -= v; if (K.KeyD || K.ArrowRight) P.x += v; if (K.ArrowUp || K.KeyR) P.y += v; if (K.ArrowDown || K.KeyF) P.y -= v;
      P.x = cl(P.x, -0.06, 0.06); P.y = cl(P.y, -0.05, 0.05); P.z = cl(P.z, -0.07, 0.07); const lado = P.z >= 0 ? 1 : -1; if (Math.abs(P.z) < 0.02) P.z = lado * 0.02;
      MUNDO.cam.position.set(P.x, P.y, P.z); MUNDO.cam.lookAt(P.x * 0.6, P.y * 0.6, lado * 0.012); return; }
    if (R.pens) return;
    const ab = R.tipo === 'abelha', vel = (ab ? 0.6 : 0.06) * rap, giro = 1.6 * dt;
    if (K.KeyA || K.ArrowLeft) R.yaw += giro; if (K.KeyD || K.ArrowRight) R.yaw -= giro; if (K.ArrowUp) R.pitch = cl(R.pitch + giro * 0.7, -1.2, 1.2); if (K.ArrowDown) R.pitch = cl(R.pitch - giro * 0.7, -1.2, 1.2);
    const fx = Math.cos(R.yaw), fz = -Math.sin(R.yaw); let andou = 0;
    if (R.tunel) { const tn = R.tunel, p = tn.G.tun[tn.ramo], n = p.length - 1; let ds = 0; if (K.KeyW) ds += 1; if (K.KeyS) ds -= 1; tn.s = cl(tn.s + ds * vel * dt * 2, 0, 1); andou = ds;
      if (tn.s >= 1) { const fim = p[n], prox = tn.G.tun.map((q, i) => [i, Math.hypot(q[0][0] - fim[0], q[0][1] - fim[1], q[0][2] - fim[2])]).filter(([i, d]) => i !== tn.ramo && d < 0.02); if (prox.length && (K.KeyA || K.KeyD || K.KeyW)) { tn.ramo = prox[(K.KeyA ? 0 : prox.length - 1)][0]; tn.s = 0.01; } }
      const i0 = Math.min(n - 1, Math.floor(tn.s * n)), f = tn.s * n - i0, a = p[i0], b = p[i0 + 1], lp = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.004, a[2] + (b[2] - a[2]) * f];
      const w = tn.e.root.localToWorld(new T.Vector3(lp[0], lp[1], lp[2])), w2 = tn.e.root.localToWorld(new T.Vector3(b[0], b[1] + 0.004, b[2])); R.x = w.x; R.y = w.y; R.z = w.z; R.yaw = Math.atan2(-(w2.z - w.z), w2.x - w.x); R.pitch = Math.atan2(w2.y - w.y, Math.hypot(w2.x - w.x, w2.z - w.z)) * 0.7; }
    else { let d = 0; if (K.KeyW) d += 1; if (K.KeyS) d -= 1; andou = d; R.x += fx * d * vel * dt * (ab ? Math.cos(R.pitch) : 1); R.z += fz * d * vel * dt * (ab ? Math.cos(R.pitch) : 1);
      if (ab) { R.y += (Math.sin(R.pitch) * d + ((K.KeyR || K.Space) ? 1 : 0) - (K.KeyF ? 1 : 0)) * vel * dt; R.y = Math.max(0.01, R.y); } else R.y = alturaSup365(R.x, R.z) + 0.0015; }   /* [365ª] anda sobre o monte de terra */
    const e = R.e; e.root.position.set(R.x, R.y - (ab ? 0.015 : 0), R.z); e.root.userData.base361 = { x: R.x, y: R.y, z: R.z, ry: R.yaw };
    let inc = 0, lat = 0; if (!ab && !R.tunel) { const dd = 0.006, gx = (alturaSup365(R.x + dd, R.z) - alturaSup365(R.x - dd, R.z)) / (2 * dd), gz = (alturaSup365(R.x, R.z + dd) - alturaSup365(R.x, R.z - dd)) / (2 * dd); inc = Math.atan(gx * fx + gz * fz); lat = -Math.atan(gx * Math.sin(R.yaw) + gz * Math.cos(R.yaw)); }
    else if (!ab && R.tunel) inc = R.pitch / 0.7;
    R.inc = (R.inc || 0) + (inc - (R.inc || 0)) * Math.min(1, dt * 10); R.lat = (R.lat || 0) + (lat - (R.lat || 0)) * Math.min(1, dt * 10);
    e.root.rotation.set(R.lat, R.yaw, R.inc, 'YZX');   /* a formiga acompanha a inclinação do monte e do túnel */
    if (!ab) {   /* [365ª] marcha em tripé, antenas que tateiam, mandíbulas e o gáster que balança */
      const pa = ST.t * 16; e.pernas.forEach((g) => { const u = g.userData.perna361, ph = pa + u.fase, lado = u.lado || (g.position.z > 0 ? 1 : -1); g.rotation.y = Math.sin(ph) * 0.35 * (andou ? 1 : 0); g.rotation.x = -lado * Math.max(0, Math.cos(ph)) * 0.35 * (andou ? 1 : 0); });
      (e.ant || []).forEach((a) => { const z = a.userData.antena365; a.rotation.y = Math.sin(ST.t * 3.1 + z) * 0.3 * z; a.rotation.z = Math.sin(ST.t * 2.3 + z * 1.7) * 0.18; });
      (e.mand || []).forEach((m) => { m.rotation.y = m.userData.mand365 * (andou ? 0.05 : 0.18 + 0.18 * Math.sin(ST.t * 4)); });
      if (e.gaster) e.gaster.rotation.z = (andou ? Math.sin(pa * 2) * 0.05 : Math.sin(ST.t * 1.3) * 0.03); if (e.cabeca) e.cabeca.rotation.y = andou ? Math.sin(pa) * 0.06 : Math.sin(ST.t * 0.7) * 0.25; }
    const terceira = !ab && ST.vista365 !== '1a';
    if (terceira) {   /* [365ª] 3ª pessoa (padrão): câmera atrás e um pouco acima; nos túneis, atrás no próprio túnel */
      let cx, cy, cz; if (R.tunel) { const tn = R.tunel, p = tn.G.tun[tn.ramo], n = p.length - 1, sc = Math.max(0, tn.s - 0.16), i0 = Math.min(n - 1, Math.floor(sc * n)), f = sc * n - i0, a = p[i0], b = p[i0 + 1], w = tn.e.root.localToWorld(new T.Vector3(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.007, a[2] + (b[2] - a[2]) * f)); cx = w.x; cy = w.y; cz = w.z; if (sc <= 0.001) cy = Math.max(cy, R.y + 0.02); }
      else { const d = 0.055; cx = R.x - fx * d; cz = R.z - fz * d; cy = Math.max(alturaSup365(cx, cz) + 0.012, R.y + 0.024 + Math.sin(R.pitch) * 0.04); }
      R.cam.position.set(cx, cy, cz); R.cam.lookAt(R.x + fx * 0.01, R.y + 0.005, R.z + fz * 0.01);
    } else { const olho = ab ? 0.01 : 0.004; R.cam.position.set(R.x + fx * olho, R.y + (ab ? 0 : 0.003), R.z + fz * olho); R.cam.rotation.set(0, 0, 0, 'YXZ'); R.cam.rotation.order = 'YXZ'; R.cam.rotation.y = R.yaw - Math.PI / 2; R.cam.rotation.x = R.pitch + (ab ? 0 : R.inc || 0); }
    const inf = document.querySelector('#co361-hud .co361-info'); if (inf && Math.floor(ST.t * 4) !== R._ti) { R._ti = Math.floor(ST.t * 4); inf.textContent = 'Posição: x ' + R.x.toFixed(2) + ' · z ' + R.z.toFixed(2) + ' · altura ' + (R.y * 100).toFixed(1) + ' cm' + (R.tunel ? ' · túnel ' + (R.tunel.ramo + 1) + '/' + R.tunel.G.tun.length + ' (' + Math.round(R.tunel.s * 100) + '%)' : ''); }
  }

  /* ══════════════ registro ══════════════ */
  (function registrar(n) {
    const O = OD(); if (!O || !O.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (O.REG.colmeia361) return;
    O.registrar('colmeia361', { rotulo: 'Colmeia (Langstroth, natural, jataí) — abelhas, rainha e o mundo por dentro', padrao: 'langstroth', icone: '🐝', modelos: {
      langstroth: { rotulo: 'Colmeia Langstroth (ninho + melgueira) no cavalete — 50 × 42 cm', w: 0.56, d: 0.42, h: 0.78, build: (P, c) => colmeia(P, c, 'langstroth') },
      natural: { rotulo: 'Colmeia natural pendurada num galho — favos expostos', w: 0.7, d: 0.3, h: 0.7, build: (P, c) => colmeia(P, c, 'natural') },
      jatai: { rotulo: 'Caixa de abelha jataí (sem ferrão) com tubo de cera', w: 0.2, d: 0.2, h: 0.25, build: (P, c) => colmeia(P, c, 'jatai') } },
      painelExtra: () => '<div class="map-panel-section co361"><button type="button" class="co361-pens">💭 Observar por dentro (pensamento)</button><div style="font-size:11px;opacity:.75;margin-top:3px">No 3D, E na colmeia também. As abelhas vão às Flores do mapa e voltam pelo alvado.</div></div>',
      wireExtra: (panel, obj) => { const b = panel.querySelector('.co361-pens'); if (b) b.onclick = () => assumir(obj, 'pensamento'); } });
    O.registrar('formigueiro361', { rotulo: 'Formigueiro (monte, sauveiro, tronco na floresta) — túneis e câmaras', padrao: 'monte', icone: '🐜', modelos: {
      monte: { rotulo: 'Formigueiro em monte de terra — Ø 60 cm, túneis até ~70 cm', w: 0.6, d: 0.6, h: 0.15, build: (P, c) => formigueiro(P, c, 'monte') },
      sauveiro: { rotulo: 'Sauveiro (saúva) — 3 × 3 m, 6 olheiros, câmaras de fungo até ~1,8 m', w: 3, d: 3, h: 0.14, build: (P, c) => formigueiro(P, c, 'sauveiro') },
      tronco: { rotulo: 'Ninho sob tronco caído (floresta)', w: 1.2, d: 0.6, h: 0.35, build: (P, c) => formigueiro(P, c, 'tronco') } },
      painelExtra: () => '<div class="map-panel-section co361"><button type="button" class="co365-formiga">🐜 Usar a formiga robô (no 3D)</button><div style="font-size:11px;opacity:.8;margin-top:3px">Os túneis e câmaras ficam embaixo do chão: a formiga robô sobe o monte e, perto de um olheiro, <b>E</b> desce pelos túneis para ver as formigas trabalhando. <b>V</b> troca entre 3ª pessoa e os olhos do robô. Também: E apontando para o formigueiro.</div></div>',
      wireExtra: (panel, obj) => { const b = panel.querySelector('.co365-formiga'); if (b) b.onclick = () => usarFormigaRobo(obj); } });
    const painelRobo = (tipo) => () => '<div class="map-panel-section co361"><button type="button" class="co361-assumir">🎮 Assumir o robô (ver pelos olhos dele)</button><div style="font-size:11px;opacity:.75;margin-top:3px">' + (tipo === 'abelha' ? 'Voa pelo cenário; perto do alvado de uma colmeia, E entra no mundo da colmeia.' : 'Anda no chão; perto de um olheiro de formigueiro, E desce pelos túneis.') + ' Esc devolve o controle.</div></div>';
    O.registrar('robo-abelha361', { rotulo: 'Robô abelha espião (assumível)', padrao: 'r', icone: '🤖', modelos: { r: { rotulo: 'Microrrobô abelha espião — 3 cm, câmera no olho', w: 0.03, d: 0.03, h: 0.025, build: (P, c) => roboAbelha(P, c) } },
      painelExtra: painelRobo('abelha'), wireExtra: (panel, obj) => { const b = panel.querySelector('.co361-assumir'); if (b) b.onclick = () => assumir(obj, 'abelha'); } });
    O.registrar('robo-formiga361', { rotulo: 'Robô formiga espião (assumível)', padrao: 'r', icone: '🤖', modelos: { r: { rotulo: 'Microrrobô formiga espião — 1,5 cm, câmera no olho', w: 0.015, d: 0.012, h: 0.008, semProto353: true, build: (P, c) => roboFormiga(P, c) } },
      painelExtra: painelRobo('formiga'), wireExtra: (panel, obj) => { const b = panel.querySelector('.co361-assumir'); if (b) b.onclick = () => assumir(obj, 'formiga'); } });
  })(0);
  (function interacoes(k) {
    const I = window.Interacao; if (!I || !I.registrar) { if (k < 200) setTimeout(() => interacoes(k + 1), 300); return; } if (I._co361) return; I._co361 = true;
    I.registrar({ id: 'colmeia361', prioridade: 17, alvo(m) { const o = m.obj; if (!o) return null;
      if (o.tipo === 'colmeia361') return { rotulo: '💭 observar a colmeia por dentro (pensamento)', executar: () => assumir(o, 'pensamento') };
      if (o.tipo === 'robo-abelha361') return { rotulo: '🎮 assumir o robô abelha', executar: () => assumir(o, 'abelha') };
      if (o.tipo === 'robo-formiga361') return { rotulo: '🎮 assumir o robô formiga', executar: () => assumir(o, 'formiga') };
      if (o.tipo === 'formigueiro361') return { rotulo: '🐜 usar a formiga robô (subir o monte, entrar nos túneis)', executar: () => usarFormigaRobo(o) };   /* [365ª] */
      return null; } });
  })(0);
  window.Colmeia361 = { ST, MUNDO, tuneis, assumir, sair, acaoE, montarMundo, scan, quadro, usarFormigaRobo, alturaSup365 };
})();
