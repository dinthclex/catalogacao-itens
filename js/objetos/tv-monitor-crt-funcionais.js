/* =====================================================================================================================
 * js/objetos/tv-monitor-crt-funcionais.js — [297ª rodada, 28/10/2026] TV E MONITOR DE TUBO FUNCIONAIS, COM O INTERIOR (window.CRTFuncional)
 *
 * Pedido (verbatim): "O chiado do TV deve existir, aquele som de ruído branco. Dentro da TV de tubo e do monitor de tubo, deve ter o tubo de
 * raios catódicos e todo o interior. Pesquise por modelos, formatos, medidas, estruturação destes dispositivos e aquela luz dentro. Entenda e
 * refine os modelos do nosso projeto. Tanto a TV quanto o monitor de tubo devem poder ser utilizáveis, ou seja, devem ser funcionais. A TV deve
 * ter uma antena interna ou externa para pegar o sinal de radiofrequência das emissoras."
 *
 * INTERIOR (aparece ao tirar a tampa de trás: E na tampa de trás; ela fica deitada atrás do aparelho e E nela recoloca):
 *   • TUBO (CRT): tela de vidro grossa (face plate) presa pela CINTA DE TENSÃO (aro de aço com as 4 orelhas aparafusadas na moldura), o FUNIL
 *     revestido de grafite (aquadag, preto fosco) e o PESCOÇO de vidro (Ø 29 mm) com o CANHÃO de elétrons dentro: 3 catodos (R, G, B), as
 *     grades G1–G4 em cilindros de aço, o anel do "getter" e o FILAMENTO aquecido — a luz laranja que se vê pelas frestas com o aparelho
 *     ligado ("aquela luz dentro").
 *   • JUGO de deflexão (bobinas de cobre em sela no cone plástico) no começo do pescoço, os ANÉIS DE CONVERGÊNCIA/PUREZA (ímãs) atrás dele e
 *     a PLACA DO PESCOÇO (soquete do tubo, amplificadores de vídeo) na ponta.
 *   • VENTOSA DO ANODO (borracha preta) no alto do funil com o fio vermelho grosso de alta tensão (~25 kV) até o FLYBACK (bloco preto com os
 *     potenciômetros de foco e "screen"); BOBINA DESMAGNETIZADORA (laço com fita preta em volta do funil).
 *   • PLACA PRINCIPAL embaixo: dissipadores, capacitores, transformador, o SINTONIZADOR (caixa metálica com a entrada da antena) na TV e o
 *     alto-falante oval atrás da grade.
 * FUNCIONAMENTO:
 *   • TV: E nos botões CH▲/CH▼ troca o canal (2, 4, 7, 11 — emissoras fictícias) e VOL▲/VOL▼ o volume. O SINAL depende da antena: sem antena
 *     só chuvisco; antena interna (orelha de coelho) pega com chuvisco e fantasmas, conforme a distância às emissoras (objetos "Emissora" do
 *     mapa) e se as hastes estão abertas; antena EXTERNA (objeto 'antena-tv-externa' a até 40 m: Yagi VHF/UHF no mastro, ligada por cabo
 *     coaxial) pega limpo. Fraco → imagem com chuvisco proporcional e o CHIADO (ruído branco) no volume da TV, mais alto perto dela.
 *   • MONITOR: mostra a tela de um PC do mapa (o mais próximo, até 2,5 m, ou o escolhido no painel — boot, menu e área de trabalho do
 *     simulador de PC) ou "SEM SINAL"; botões de brilho e DEGAUSS (estalo + a imagem ondula por 1,5 s).
 * Medidas: tubo de 14" com 30 cm de profundidade, 20" ≈ 38 cm, 29" ≈ 45 cm; pescoço Ø 29 mm; ângulo de deflexão 90–110°. Marcas fictícias.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;
  const OD = () => window.ObjDet;

  /* ═════════════════════════ geometria ═════════════════════════ */
  /** funil/tronco de pirâmide: frente (z = 0, wf × hf) → fundo (z = −len, wb × hb); fundo deslocado dy */
  function tronco(T, wf, hf, wb, hb, len, dy) {
    const g = new T.BoxGeometry(wf, hf, len, 1, 1, 1); g.translate(0, 0, -len / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) < -len / 2) { p.setX(i, p.getX(i) * wb / wf); p.setY(i, p.getY(i) * hb / hf + (dy || 0)); }
    g.computeVertexNormals(); return g;
  }
  /** funil do tubo (perfil "barriga": retângulo arredondado → círculo do pescoço), em anéis — eixo em −z a partir de z = 0 */
  function funil(T, w, h, rN, len) {
    const anel = 24, n = 10, pos = [], idx = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n, k = 1 - Math.pow(t, 0.6), rr = rN + (Math.max(w, h) / 2 - rN) * k, zz = -len * t;   /* encolhe rápido no começo (bojo) */
      for (let i = 0; i < anel; i++) {
        const a = (i / anel) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        /* superelipse (quase retângulo) na frente → círculo no pescoço */
        const ex = 2 + 8 * k, sx = Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), sy = Math.sign(s) * Math.pow(Math.abs(s), 2 / ex);
        const ax = rN + (w / 2 - rN) * k, ay = rN + (h / 2 - rN) * k; pos.push(sx * ax, sy * ay, zz); void rr;
      }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < anel; i++) { const a = j * anel + i, b = j * anel + (i + 1) % anel, c2 = (j + 1) * anel + i, d = (j + 1) * anel + (i + 1) % anel; idx.push(a, c2, b, b, c2, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  /**
   * Interior completo dentro do sistema de coordenadas do modelo (CC.escalado): s = { W, H, D, zf (frente), ys (centro da tela), sw, sh,
   * yBase (piso interno), tv (bool), lig (bool) }.
   */
  function interior(Q, c, s) {
    const { K, T } = c, zF = s.zf - 0.035, len = Math.max(0.2, s.D - 0.12), rN = 0.0145, lenN = 0.1, lenF = len - lenN - 0.02;
    const aqua = K.plastico(0x3b3e42, 0.92), vidro = K.vidro(0xcfd9dd, 0.3), aco = K.metal(0x8f969e, 0.4), cobre = K.metal(0xb4632e, 0.35), preto = K.plastico(0x0e0e10, 0.7), verde = K.plastico(0x1f5a35, 0.75);
    const o = { semArred: true };
    /* tela de vidro grossa (face plate) + cinta de tensão com as 4 orelhas */
    Q.caixa(s.sw * 1.06, s.sh * 1.06, 0.03, 0, s.ys, zF + 0.015, K.plastico(0x1d2321, 0.3), o);
    [[0, 1], [0, -1]].forEach(([, k]) => Q.caixa(s.sw * 1.08, 0.008, 0.022, 0, s.ys + k * s.sh * 0.535, zF + 0.004, aco, o));
    [-1, 1].forEach((k) => Q.caixa(0.008, s.sh * 1.08, 0.022, k * s.sw * 0.545, s.ys, zF + 0.004, aco, o));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { Q.caixa(0.03, 0.03, 0.002, a * (s.sw * 0.56 + 0.008), s.ys + b * (s.sh * 0.55 + 0.008), zF + 0.012, aco, o); Q.cil(0.004, 0.004, 0.012, a * (s.sw * 0.56 + 0.012), s.ys + b * (s.sh * 0.55 + 0.012), zF + 0.018, aco, { rx: Math.PI / 2, seg: 6 }); });
    /* funil (aquadag) e pescoço de vidro */
    Q.add(funil(T, s.sw * 1.04, s.sh * 1.04, rN + 0.004, lenF), aqua, 0, s.ys, zF);
    const zN = zF - lenF;
    Q.cil(rN, rN, lenN, 0, s.ys, zN - lenN / 2, vidro, { rx: Math.PI / 2, seg: 18, aberto: true });
    /* canhão de elétrons: grades G1–G4 (cilindros de aço), 3 catodos, anel do getter */
    [0.012, 0.024, 0.04, 0.058].forEach((dz, i) => Q.cil(rN * 0.62, rN * 0.62, 0.01 + i * 0.002, 0, s.ys, zN - dz, aco, { rx: Math.PI / 2, seg: 12 }));
    [-1, 0, 1].forEach((k) => Q.cil(0.0018, 0.0018, 0.012, k * 0.0045, s.ys, zN - 0.074, K.metal(0xb9bec4, 0.3), { rx: Math.PI / 2, seg: 8 }));
    Q.toro(rN * 0.85, 0.0012, 0, s.ys, zN - 0.002, K.metal(0xc9b37a, 0.3), { segT: 6, seg: 16 });
    /* filamento aquecido: brilho laranja com o aparelho ligado ("aquela luz dentro") */
    Q.cil(0.004, 0.004, 0.006, 0, s.ys, zN - 0.084, s.lig ? K.emissor(0xff7a1a, 2.5) : K.plastico(0x3a2a20, 0.6), { rx: Math.PI / 2, seg: 10 });
    if (s.lig) Q.esfera(0.009, 0, s.ys, zN - 0.084, K.emissor(0xff9a3c, 0.8), { seg: 10, segV: 8 });
    /* soquete e placa do pescoço (amplificadores de vídeo) */
    Q.cil(rN * 1.2, rN * 1.2, 0.014, 0, s.ys, zN - lenN - 0.004, preto, { rx: Math.PI / 2, seg: 16 });
    Q.caixa(0.11, 0.07, 0.0016, 0, s.ys - 0.005, zN - lenN - 0.013, verde, o);
    [[-0.03, 0.012], [0.03, 0.012], [0.0, -0.02]].forEach(([x, y]) => Q.caixa(0.012, 0.01, 0.006, x, s.ys + y, zN - lenN - 0.017, preto, o));
    /* jugo de deflexão (cone plástico + bobinas de cobre em sela) e anéis de convergência/pureza */
    Q.add(tronco(T, 0.09, 0.09, 0.045, 0.045, 0.05, 0), preto, 0, s.ys, zN + 0.03);
    [-1, 1].forEach((k) => Q.caixa(0.012, 0.075, 0.045, k * 0.034, s.ys, zN + 0.005, cobre, o));
    [-1, 1].forEach((k) => Q.caixa(0.075, 0.012, 0.045, 0, s.ys + k * 0.034, zN + 0.005, cobre, o));
    [0.026, 0.034, 0.042].forEach((dz, i) => Q.toro(rN + 0.003, 0.0022, 0, s.ys, zN - dz, K.plastico([0x7a3b5f, 0x5b4a8a, 0x6b5b2a][i], 0.5), { segT: 6, seg: 18 }));
    /* bobina desmagnetizadora (laço com fita preta em volta do funil, perto da frente) */
    const yD = s.ys, dw = s.sw * 0.56, dh = s.sh * 0.5, zD = zF - 0.04;
    Q.tubo([[-dw, yD - dh, zD], [dw, yD - dh, zD], [dw, yD + dh, zD], [-dw, yD + dh, zD], [-dw, yD - dh, zD]], 0.006, K.plastico(0x111111, 0.85), { seg: 6 });
    /* ventosa do anodo (alto do funil) com o fio vermelho grosso até o flyback */
    const zA = zF - lenF * 0.35, yA = s.ys + s.sh * 0.36;
    Q.esfera(0.018, 0, yA, zA, preto, { seg: 14, segV: 6, thetaL: Math.PI / 2 });
    const yB = s.yBase, xFb = s.W * 0.22, zFb = zF - lenF * 0.55;
    Q.tubo([[0, yA + 0.012, zA], [0.05, yA + 0.02, zA - 0.04], [xFb, yA - 0.04, zFb], [xFb, yB + 0.06, zFb]], 0.004, K.plastico(0xb91c1c, 0.5), { cabo: 1, curvo: true, seg: 8 });
    /* placa principal (chassi) embaixo, com o flyback, dissipadores, capacitores, transformador e o sintonizador (TV) */
    const pW = s.W * 0.82, pD = Math.min(s.D * 0.55, lenF), zP = zF - 0.01 - pD / 2;
    Q.caixa(pW, 0.0016, pD, 0, yB + 0.008, zP, K.plastico(0x7a5c3a, 0.8), o);   /* fenolite marrom */
    Q.caixa(0.05, 0.045, 0.045, xFb, yB + 0.032, zFb, preto, o); [-0.012, 0.012].forEach((dx) => Q.cil(0.006, 0.006, 0.008, xFb + dx, yB + 0.058, zFb, K.plastico(0xd4d4d4, 0.5), { seg: 10 }));   /* flyback + potenciômetros */
    for (let i = 0; i < 5; i++) Q.caixa(0.002, 0.035, 0.05, -pW * 0.3 + i * 0.006, yB + 0.026, zP + pD * 0.2, K.metal(0xc0c5cb, 0.4), o);   /* dissipador */
    [[-0.08, 0.05, 0.012, 0.03], [-0.05, 0.03, 0.009, 0.022], [0.0, -0.04, 0.008, 0.02], [0.05, 0.04, 0.006, 0.016], [-0.12, -0.03, 0.011, 0.026]].forEach(([x, z, r, h]) => Q.cil(r, r, h, x * s.W / 0.4, yB + 0.008 + h / 2, zP + z, K.plastico(0x1d3f8a, 0.4), { seg: 12 }));   /* eletrolíticos */
    Q.caixa(0.035, 0.03, 0.03, -pW * 0.32, yB + 0.023, zP - pD * 0.25, K.metal(0x6b6f74, 0.5), o);   /* transformador */
    Q.caixa(0.018, 0.018, 0.018, pW * 0.05, yB + 0.017, zP - pD * 0.1, preto, o);   /* CI */
    if (s.tv) {
      Q.caixa(0.075, 0.02, 0.045, pW * 0.38, yB + 0.019, zP - pD * 0.3, K.metal(0xb8bdc4, 0.35), o);   /* sintonizador (caixa metálica) */
      Q.cil(0.0045, 0.0045, 0.03, pW * 0.38 + 0.01, yB + 0.019, -s.D / 2 + 0.01, K.metal(0xc9b37a, 0.3), { rx: Math.PI / 2, seg: 10 });   /* entrada da antena (conector F/IEC) */
      Q.caixa(0.075, 0.05, 0.018, -s.W * 0.26, yB + 0.035, s.zf - 0.11, K.plastico(0x15161a, 0.6), o);   /* alto-falante oval (ímã) */
    }
    /* cabo de força saindo por trás */
    Q.tubo([[-pW * 0.4, yB + 0.012, zP - pD * 0.4], [-pW * 0.42, yB + 0.012, -s.D / 2 + 0.005]], 0.0035, preto, { cabo: 1, seg: 6 });
  }
  /** casca da tampa de trás (tronco SEM a face da frente — a boca aberta), material dos dois lados */
  const _mtT = {};
  function cascaTampa(T, wf, hf, wb, hb, len, dy) {
    const g0 = tronco(T, wf, hf, wb, hb, len, dy), idx = g0.index.array, grp = g0.groups.find((q) => q.materialIndex === 4), novo = [];
    for (let i = 0; i < idx.length; i++) if (!grp || i < grp.start || i >= grp.start + grp.count) novo.push(idx[i]);
    g0.setIndex(novo); g0.clearGroups(); return g0;
  }
  function matDuplo(T, cor) { const k = cor + ''; if (_mtT[k] && _mtT[k]._T === T) return _mtT[k]; const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0.02, side: T.DoubleSide }); m.userData.odCompartilhado = true; m._T = T; _mtT[k] = m; return m; }
  /** tampa de trás SOLTA, deitada atrás do aparelho com a boca para cima — parte 'tampaTrasSolta' (E recoloca) */
  function tampaSolta(Q, c, wf, hf, wb, hb, len, D, cor) {
    const { T } = c;
    Q.sub(0, 0, -D / 2 - hf / 2 - 0.1, { parte: 'tampaTrasSolta' }, (R) => { const g = cascaTampa(T, wf, hf, wb, hb, len, 0); g.translate(0, 0, len / 2); g.rotateX(-Math.PI / 2); R.add(g, matDuplo(T, cor), 0, len / 2, 0); });
  }

  /* ═════════════════════════ sinal (antena × emissoras) ═════════════════════════ */
  const CANAIS = [{ n: 2, nome: 'TV Alvorada', mhz: 55.25, prog: 'jornal' }, { n: 4, nome: 'Rede Horizonte', mhz: 67.25, prog: 'barras' }, { n: 7, nome: 'Canal Sereno', mhz: 175.25, prog: 'desenho' }, { n: 11, nome: 'TV Cidade', mhz: 199.25, prog: 'novela' }];
  function mapa() { const v = V3(); return (v && v._map) || (window.MapView && MapView._map) || null; }
  /** qualidade do sinal 0 (só chuvisco) … 1 (imagem limpa) para a TV o no canal c */
  function sinal(o, c) {
    const m = mapa(), ant = o.antenaTipo || (o.antena === false || o.canal === 'chuvisco' ? 'nenhuma' : 'interna'); if (ant === 'nenhuma') return 0.02;   /* 'chuvisco' (293ª) = sem antena */
    let q = ant === 'externa' ? 0 : 0.62;
    if (ant === 'externa') { const ext = (m && m.objects || []).filter((x) => x.tipo === 'antena-tv-externa'); let d = Infinity; ext.forEach((x) => { d = Math.min(d, Math.hypot(x.x - o.x, x.y - o.y)); }); q = d <= 40 ? 0.97 : 0.02; }
    else if (o.antenaAbertura === 'fechada') q -= 0.25;
    /* emissoras do mapa: perto, o sinal melhora (VHF baixo atravessa melhor) */
    const em = (m && m.objects || []).filter((x) => x.tipo === 'emissora-tv' || x.tipo === 'emissora-jornalismo'); if (em.length) { let d = Infinity; em.forEach((x) => { d = Math.min(d, Math.hypot(x.x - o.x, x.y - o.y)); }); q += Math.max(0, 0.25 - d / 4000); }
    q -= (c.mhz > 150 ? 0.08 : 0);   /* VHF alto (7 e 11) chega mais fraco na antena interna */
    return Math.max(0, Math.min(1, q));
  }

  /* ═════════════════════════ telas (canvas por aparelho) ═════════════════════════ */
  const TELAS = new Map();   /* id → { T, cv, ctx, tex, mat, t, base: canvas da programação } */
  function telaDe(T, id, w, h) {
    let e = TELAS.get(id); if (e && e.T === T) return e;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map: tex }); mat.userData.crt297 = id;
    e = { T, cv, ctx: cv.getContext('2d'), tex, mat, t: 0 }; TELAS.set(id, e); return e;
  }
  const varredura = (g, w, h, k) => { g.fillStyle = 'rgba(0,0,0,' + (0.16 * (k || 1)) + ')'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.32)'); g.fillStyle = v; g.fillRect(0, 0, w, h); };
  let _tvAtual = null;   /* [322ª] a TV que está sendo pintada (o Canal Saber usa o volume e a distância dela) */
  function programa(g, w, h, prog, t) {
    if (prog === 'educativo') { if (window.CanalEducativo) { window.CanalEducativo.pintarTv(g, w, h, t, _tvAtual); return; } prog = 'barras'; }   /* [322ª] canal 9: Canal Saber (js/objetos/tv-canal-educativo.js) */
    if (prog === 'barras') { const c = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; c.forEach((x, i) => { g.fillStyle = x; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.75); }); g.fillStyle = '#101010'; g.fillRect(0, h * 0.75, w, h * 0.25); g.fillStyle = '#fff'; g.font = 'bold 16px Arial'; g.fillText('REDE HORIZONTE · CANAL 4', w * 0.18, h * 0.9); return; }
    if (prog === 'jornal' && window.Noticias360) { window.Noticias360.pintarTv(g, w, h, t, _tvAtual); return; }   /* [360ª] "deve ter um canal de notícias que fala sobre os últimos acontecimentos e notícias rotineiras": canal 2 = TV Alvorada Notícias (js/noticias-360.js) */
    if (prog === 'jornal') { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d2b5c'); gr.addColorStop(1, '#1d5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c9a8'; g.beginPath(); g.ellipse(w * 0.5, h * 0.42 + Math.sin(t / 400) * 1.5, 30, 38, 0, 0, 7); g.fill(); g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(w * 0.5, h * 0.33, 32, 22, 0, Math.PI, 0); g.fill(); g.fillStyle = '#222b3a'; g.fillRect(w * 0.33, h * 0.58, w * 0.34, h * 0.3); g.fillStyle = '#c62828'; g.fillRect(0, h * 0.78, w * 0.28, h * 0.08); g.fillStyle = '#fff'; g.font = 'bold 12px Arial'; g.fillText('AO VIVO', 8, h * 0.84); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, h * 0.86, w, h * 0.1); g.fillStyle = '#0d2b5c'; const tx = 'JORNAL DA ALVORADA — previsão: sol entre nuvens, 27 °C — trânsito livre na avenida central — '; g.fillText(tx, w - ((t / 25) % (w + 700)), h * 0.93); return; }
    if (prog === 'desenho') { g.fillStyle = '#7dd3fc'; g.fillRect(0, 0, w, h); g.fillStyle = '#4ade80'; g.fillRect(0, h * 0.7, w, h * 0.3); const x = (t / 12) % (w + 60) - 30, y = h * 0.62 + Math.abs(Math.sin(t / 260)) * -30; g.fillStyle = '#f97316'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, y - 5, 4, 0, 7); g.fill(); g.fillStyle = '#facc15'; g.beginPath(); g.arc(w * 0.85, h * 0.18, 18, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 13px Arial'; g.fillText('CANAL SERENO — DESENHOS', 8, 18); return; }
    /* novela */ g.fillStyle = '#5b3a29'; g.fillRect(0, 0, w, h); g.fillStyle = '#a16207'; g.fillRect(w * 0.6, h * 0.1, w * 0.3, h * 0.5); g.fillStyle = '#e8c9a8'; [[0.32, 0.45], [0.55, 0.47]].forEach(([fx, fy], i) => { g.beginPath(); g.ellipse(w * fx + Math.sin(t / 700 + i) * 2, h * fy, 20, 26, 0, 0, 7); g.fill(); }); g.fillStyle = '#7f1d1d'; g.fillRect(w * 0.24, h * 0.62, w * 0.16, h * 0.3); g.fillStyle = '#1e3a8a'; g.fillRect(w * 0.47, h * 0.64, w * 0.16, h * 0.3); g.fillStyle = '#fde68a'; g.font = 'italic 13px Arial'; g.fillText('— Você nunca me disse a verdade!', 10, h - 12);
  }
  /** pinta a TV: programa do canal + chuvisco/fantasma conforme o sinal; desligada = preta; ligando = ponto branco que se abre */
  /** [323ª] interferência: "Real (pela antena)" (padrão) ou fixa, escolhida no painel da TV (📶 Interferência) */
  const INTERF = { nenhuma: 1, leve: 0.82, moderada: 0.6, forte: 0.36, chiado: 0 };
  function sinalEfetivo(o, c) { const m = o.tvInterferencia; return m && INTERF[m] != null ? INTERF[m] : sinal(o, c); }
  /** [323ª] só a imagem "de estúdio" (programa + números na tela), sem efeito — a tela na placa de vídeo (tv-tela-crt-gpu.js) faz o resto */
  function conteudoTv(g, w, h, o, t, e) {
    const can = canalDe(o); _tvAtual = o;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); programa(g, w, h, can.prog, t);
    osdTv(g, w, h, o, e, can);
  }
  function osdTv(g, w, h, o, e, can) {
    g.fillStyle = 'rgba(80,255,120,' + (performance.now() - (e.tOsd || 0) < 2200 ? 0.95 : 0) + ')'; g.font = 'bold 20px monospace'; g.fillText(String(can.n).padStart(2, '0'), w - 46, 26);
    if (performance.now() - (e.tVol || 0) < 1800) { g.fillStyle = 'rgba(80,255,120,.95)'; g.font = 'bold 13px monospace'; g.fillText('VOL', 10, h - 14); for (let i = 0; i < 20; i++) g.fillRect(44 + i * 7, h - 24, 5, (i < (o.volume != null ? o.volume : 12) ? 12 : 2)); }
    if (performance.now() - (o._tvSeloT || 0) < 3000 && window.CRTSistemas) { const c = CRTSistemas.cfgDe(o), D = CRTSistemas.decodificacao(o, o.tipo !== 'tv-crt'); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(6, 6, 150, 32); g.fillStyle = '#7CFC9A'; g.font = 'bold 11px monospace'; g.fillText(CRTSistemas.SIS[c.sis].nome + ' ' + c.lin + (c.prog ? 'p' : 'i') + ' ' + c.rede + 'Hz', 12, 19); g.fillStyle = D.rola || !D.cor ? '#fbbf24' : '#7CFC9A'; g.fillText(D.rola ? 'SEM TRAVA V' : !D.cor ? 'P&B' : 'OK', 12, 32); }
  }
  function pintarTv(e, o, t) {
    const g = e.ctx, w = e.cv.width, h = e.cv.height, can = canalDe(o), q = sinalEfetivo(o, can);
    _tvAtual = o;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (q > 0.08) { programa(g, w, h, can.prog, t); if (q < 0.9) { g.globalAlpha = (1 - q) * 0.35; g.drawImage(e.cv, 6 + (1 - q) * 10, 0); g.globalAlpha = 1; } }   /* fantasma (eco) com sinal fraco */
    const ruido = 1 - q; if (ruido > 0.04) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i] * (1 - ruido) + v * ruido; d[i + 1] = d[i + 1] * (1 - ruido) + v * ruido; d[i + 2] = d[i + 2] * (1 - ruido) + v * ruido; } g.putImageData(im, 0, 0); }
    if (ruido > 0.5) { const off = (Math.random() - 0.5) * 10 * ruido, y0 = Math.random() * h; g.drawImage(e.cv, 0, y0, w, 12, off, y0, w, 12); }   /* perda de sincronismo */
    g.fillStyle = 'rgba(80,255,120,' + (performance.now() - (e.tOsd || 0) < 2200 ? 0.95 : 0) + ')'; g.font = 'bold 20px monospace'; g.fillText(String(can.n).padStart(2, '0'), w - 46, 26);
    if (performance.now() - (e.tVol || 0) < 1800) { g.fillStyle = 'rgba(80,255,120,.95)'; g.font = 'bold 13px monospace'; g.fillText('VOL', 10, h - 14); for (let i = 0; i < 20; i++) g.fillRect(44 + i * 7, h - 24, 5, (i < (o.volume != null ? o.volume : 12) ? 12 : 2)); }
    if (window.CRTSistemas) { try { CRTSistemas.processar(e, o, t, false); } catch (er) { /* ignora */ } }   /* [314ª] linhas, varredura, sistema de cor, 50/60 Hz */
    varredura(g, w, h, window.CRTSistemas ? 0.3 : 1);
    e.tex.needsUpdate = true; return q;
  }
  function canalDe(o) { const n = o.canalNum != null ? +o.canalNum : (o.canal === 'barras' ? 4 : 2); return CANAIS.find((c) => c.n === n) || CANAIS[0]; }
  /** monitor: tela do PC escolhido (simulador de PC) ou "SEM SINAL"; degauss ondula a imagem */
  function pcDoMonitor(o) {
    const m = mapa(); if (!m || !window.PCSim) return null; const lst = (m.objects || []).filter((x) => PCSim.HOSTS && PCSim.HOSTS[PCSim.classeObj ? PCSim.classeObj(x) : null] && x.tipo !== 'notebook');
    if (o.entradaPc && o.entradaPc !== 'auto') return lst.find((x) => x.id === o.entradaPc) || null;
    let best = null; lst.forEach((x) => { if (!(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, o) : (x.piso || 0) === (o.piso || 0))) return; const d = Math.hypot(x.x - o.x, x.y - o.y); if (d <= 2.5 && (!best || d < best.d)) best = { x, d }; }); return best && best.x;
  }
  function pintarMonitor(e, o, t) {
    const g = e.ctx, w = e.cv.width, h = e.cv.height, pc = pcDoMonitor(o), S = window.PCSim, P3 = window.PCSim3D;
    let info = null;
    if (pc && S && S.rt) { const r = S.rt[pc.id] || {}; if (r.fase && r.fase !== 'desligado') info = { modo: 'pc', pc, fase: r.fase, so: r.so, dt: performance.now() - r.t0, t, motivos: [], durMenu: S.DUR && S.DUR.menu, rt: r }; }
    if (info && P3 && P3.pintarTela) { try { P3.pintarTela({ ctx: g, cv: e.cv }, info); } catch (er) { info = null; } }
    if (!info) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const bx = w * 0.3 + Math.sin(t / 2400) * w * 0.15, by = h * 0.42 + Math.cos(t / 3100) * h * 0.2; g.fillStyle = '#1e293b'; g.fillRect(bx - 4, by - 26, w * 0.4 + 8, 44); g.fillStyle = '#f8fafc'; g.font = 'bold 18px Arial'; g.fillText(pc ? 'PC DESLIGADO' : 'SEM SINAL', bx + 10, by + 2); g.font = '11px Arial'; g.fillText(pc ? 'Ligue o PC "' + (pc.nome || 'PC') + '"' : 'Entrada VGA', bx + 10, by + 15); }
    /* brilho (botões) e degauss: a imagem ondula e muda de cor por 1,5 s */
    const br = o.brilho != null ? +o.brilho : 0; if (br) { g.fillStyle = br > 0 ? 'rgba(255,255,255,' + br * 0.05 + ')' : 'rgba(0,0,0,' + (-br) * 0.08 + ')'; g.fillRect(0, 0, w, h); }
    const dg = performance.now() - (e.tDegauss || -1e9); if (dg < 1500) { const k = 1 - dg / 1500; for (let y = 0; y < h; y += 6) { const off = Math.sin(y / 18 + dg / 40) * 14 * k; g.drawImage(e.cv, 0, y, w, 6, off, y, w, 6); } g.fillStyle = 'hsla(' + ((dg / 3) % 360) + ',90%,50%,' + 0.35 * k + ')'; g.fillRect(0, 0, w, h); }
    if (e.soConteudo) return;   /* [323ª] tela na placa de vídeo: os efeitos do tubo ficam com ela */
    if (window.CRTSistemas) { try { CRTSistemas.processar(e, o, t, true); } catch (er) { /* ignora */ } }   /* [314ª] */
    varredura(g, w, h, window.CRTSistemas ? 0.25 : 0.8); e.tex.needsUpdate = true;
  }
  /** material da tela para o build (ligado) — por aparelho */
  function telaMat(T, o, tipo, c) {
    const e = telaDe(T, o.id || '_mao', tipo === 'tv' ? 256 : 320, tipo === 'tv' ? 192 : 240); e.tipo = tipo;
    /* [323ª] no 3D principal, a tela simulada na placa de vídeo (linhas, entrelaçado, fósforo, máscara, interferência) — tv-tela-crt-gpu.js */
    const G = window.TelaCRTGPU; e.gpu = false;
    if (G && c && G.pode(c)) { try { e.gpu = true; return G.material(T, o, tipo, c); } catch (er) { e.gpu = false; G.desligar(er && er.message); } }
    return e.mat;
  }
  /** [323ª] um quadro da tela na placa de vídeo: conteúdo (~30/s) + passo do fósforo (todo quadro) */
  function quadroGpu(e, o, agora, ren, d) {
    const G = window.TelaCRTGPU, ge = G && G.LISTA.get(o.id); if (!ge) return 1;
    const tv = o.tipo === 'tv-crt', CS = window.CRTSistemas, D = CS ? CS.decodificacao(o, !tv) : { cor: true, rola: false, zumbido: false, c: { lin: 525, camp: 60, prog: false, ativas: 480, sis: 'palm', rede: 60, sinal: 'palm' } }, c = D.c;
    const can = tv ? canalDe(o) : null, q = tv ? sinalEfetivo(o, can) : 1;
    if (!e._ligPrev) { e._ligPrev = true; e._ligEm = agora; ge.tSim = null; }
    let apagar = false, rola = D.rola;
    if (tv) { const ch = o.canalNum != null ? +o.canalNum : null; if (e._canal323 !== undefined && e._canal323 !== ch) e._troca323 = agora; e._canal323 = ch; const dtc = agora - (e._troca323 || -1e9); if (dtc < 260) apagar = true; else if (dtc < 900) rola = true; }
    if (agora - (ge.tCont || 0) > 33) {
      ge.tCont = agora; const g = ge.ctx;
      if (tv) { g.setTransform(2, 0, 0, 2, 0, 0); conteudoTv(g, 256, 192, o, agora, e); }
      else { const f = { ctx: g, cv: { width: 320, height: 240 }, tDegauss: e.tDegauss, soConteudo: true }; g.setTransform(1.6, 0, 0, 1.6, 0, 0); pintarMonitor(f, o, agora); }
      g.setTransform(1, 0, 0, 1, 0, 0); ge.src.needsUpdate = true;
    }
    const bw = G.BW[tv ? c.sis : 'pb'] || [4.2, 1.3], larg = (o.largura || (tv ? 0.49 : 0.4)) * 0.8;
    const f = Math.abs((tv ? ((CS && CS.SIS[c.sinal] && CS.SIS[c.sinal].hz) || 60) : c.camp) - c.rede) || 0.5;
    G.passo(ren, ge, { lin: c.lin, ativas: c.ativas, campos: c.camp, prog: c.prog, q: q, cor: D.cor, rola, zumbido: D.zumbido ? f : 0, fantasma: tv && q < 0.9 ? (1 - q) * 0.35 : 0,
      bwY: tv ? G.larguraUv(bw[0]) : 0.0004, bwC: tv ? G.larguraUv(bw[1]) : 0.0004, lig: Math.min(1, (agora - e._ligEm) / 1500), apagar, rolaVel: D.rola && D.rolaVel ? D.rolaVel : 0.35, rasgo: D.rasgo || 0, triades: larg / (tv ? 0.00075 : 0.00027), masc: tv ? 0 : (o.modelo && /17|plano/.test(o.modelo) ? 1 : 0), ruidoExtra: tv && q <= 0.08 ? 0.4 : 0 });
    void d; return q;
  }

  /* ═════════════════════════ som: chiado (ruído branco) e estalo do degauss ═════════════════════════ */
  let AC = null, ruidoNo = null, ganho = null, filtro = null;
  function audio() {
    if (AC) return AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    const n = AC.sampleRate * 2, buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ruidoNo = AC.createBufferSource(); ruidoNo.buffer = buf; ruidoNo.loop = true;
    filtro = AC.createBiquadFilter(); filtro.type = 'highpass'; filtro.frequency.value = 900;   /* o chiado da TV é "agudo" (o grave fica na caixa) */
    ganho = AC.createGain(); ganho.gain.value = 0; ruidoNo.connect(filtro).connect(ganho).connect(AC.destination); ruidoNo.start();
    return AC;
  }
  let _desbloqueio = false;
  function desbloquear() { if (_desbloqueio) return; _desbloqueio = true; const f = () => { const a = audio(); if (a && a.state === 'suspended') a.resume(); }; ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, f, { once: false, passive: true })); }
  function estalo() { const a = audio(); if (!a) return; const t0 = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(60, t0); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 1.35); }

  /* ═════════════════════════ por quadro: telas vivas e o chiado ═════════════════════════ */
  function quadro(dt, view, eng) {
    if (!eng || !view || !view._map || (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, /^(tv|monitor)-crt$/))) return;
    const agora = performance.now(), cam = view._camera; let chiado = 0;
    (view._map.objects || []).forEach((o) => {
      if (o.tipo !== 'tv-crt' && o.tipo !== 'monitor-crt') return; const e = TELAS.get(o.id); if (!e) return; if (!o.ligado) { e._ligPrev = false; return; }
      const d = cam ? Math.hypot(o.x - cam.x, o.y - cam.z) : 99; if (d > 14) return;
      if (e.gpu && eng.renderer) { try { const q = quadroGpu(e, o, agora, eng.renderer, d); if (o.tipo === 'tv-crt') { const vol = (o.volume != null ? +o.volume : 12) / 20; chiado = Math.max(chiado, (1 - q) * vol * Math.max(0, 1 - d / 7)); if ((1 - q) * vol > 0.05 && window.Acess376) Acess376.cont('tv:' + o.id, o, { rotulo: 'chiado da TV', cat: 'telecom', forca: 0.5 }); } } catch (er) { if (window.TelaCRTGPU) TelaCRTGPU.desligar(er && er.message); e.gpu = false; try { eng.rebuildObjectIncremental(o); } catch (er2) { /* ignora */ } } return; }
      if (agora - e.t < 66) return; e.t = agora;   /* ~15 quadros/s */
      if (o.tipo === 'tv-crt') { const q = pintarTv(e, o, agora); const vol = (o.volume != null ? +o.volume : 12) / 20; chiado = Math.max(chiado, (1 - q) * vol * Math.max(0, 1 - d / 7)); if ((1 - q) * vol > 0.05 && window.Acess376) Acess376.cont('tv:' + o.id, o, { rotulo: 'chiado da TV', cat: 'telecom', forca: 0.5 }); }
      else pintarMonitor(e, o, agora);
    });
    if (chiado > 0.005 || (ganho && ganho.gain.value > 0.001)) { const a = audio(); if (a && ganho) { if (a.state === 'suspended') { a.resume().catch(() => {}); } ganho.gain.setTargetAtTime(Math.min(0.22, chiado * 0.22), a.currentTime, 0.08); } }
    void dt;
  }

  /* ═════════════════════════ interações (E) ═════════════════════════ */
  function gravar(o, patch) { const fn = (x) => Object.assign(x, patch); if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, fn); else fn(o); if (window.InfraTipos) { InfraTipos.refazer(o.id); InfraTipos.salvar(); } }
  function gravarSemRefazer(o, patch) { const fn = (x) => Object.assign(x, patch); if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, fn); else fn(o); if (window.InfraTipos) InfraTipos.salvar(); }
  function regInteracao() {
    const I = window.Interacao; if (!I || !I.registrar || I._crt297) return !!(I && I._crt297); I._crt297 = true;
    I.registrar({ id: 'crt-partes', prioridade: 33, alvo(m) {
      const o = m.obj; if (!o || (o.tipo !== 'tv-crt' && o.tipo !== 'monitor-crt') || m.dist > 3) return null; const p = m.parte;
      if (p === 'tampaTras') return { rotulo: 'tirar a tampa de trás (ver o tubo e a placa)', executar: () => { gravar(o, { tampaTrasFora: true }); toast('⚠ Por dentro há alta tensão (o tubo guarda ~25 kV mesmo desligado) — aqui é só para ver: tubo, jugo, flyback, placa' + (o.tipo === 'tv-crt' ? ', sintonizador' : '') + '.'); } };
      if (p === 'tampaTrasSolta') return { rotulo: 'recolocar a tampa de trás', executar: () => gravar(o, { tampaTrasFora: false }) };
      if (o.tipo === 'tv-crt' && (p === 'chMais' || p === 'chMenos')) return { rotulo: p === 'chMais' ? 'canal ▲' : 'canal ▼', executar: () => { const i = CANAIS.indexOf(canalDe(o)), n = CANAIS[(i + (p === 'chMais' ? 1 : CANAIS.length - 1)) % CANAIS.length]; gravarSemRefazer(o, { canalNum: n.n }); const e = TELAS.get(o.id); if (e) { e.tOsd = performance.now(); e.t = 0; } if (!o.ligado) toast('A TV está desligada.'); else toast('📺 Canal ' + n.n + ' — ' + n.nome + ' (' + n.mhz.toFixed(2) + ' MHz) · sinal ' + Math.round(sinal(o, n) * 100) + ' %'); } };
      if (o.tipo === 'tv-crt' && (p === 'volMais' || p === 'volMenos')) return { rotulo: p === 'volMais' ? 'volume ▲' : 'volume ▼', executar: () => { const v = Math.max(0, Math.min(20, (o.volume != null ? +o.volume : 12) + (p === 'volMais' ? 2 : -2))); gravarSemRefazer(o, { volume: v }); const e = TELAS.get(o.id); if (e) { e.tVol = performance.now(); e.t = 0; } } };
      if (o.tipo === 'tv-crt' && p === 'antenaV') return { rotulo: o.antenaAbertura === 'fechada' ? 'abrir as hastes da antena' : 'fechar as hastes da antena', executar: () => gravar(o, { antenaAbertura: o.antenaAbertura === 'fechada' ? 'aberta' : 'fechada' }) };
      if (o.tipo === 'monitor-crt' && p === 'degauss') return { rotulo: 'desmagnetizar (degauss)', executar: () => { const e = TELAS.get(o.id); if (e) e.tDegauss = performance.now(); if (o.ligado) estalo(); } };
      if (o.tipo === 'monitor-crt' && (p === 'brilhoMais' || p === 'brilhoMenos')) return { rotulo: p === 'brilhoMais' ? 'brilho ▲' : 'brilho ▼', executar: () => gravarSemRefazer(o, { brilho: Math.max(-5, Math.min(5, (o.brilho || 0) + (p === 'brilhoMais' ? 1 : -1))) }) };
      return null;
    } });
    return true;
  }
  /* antena externa (objeto do catálogo): Yagi VHF/UHF no mastro — liga as TVs com "antena externa" a até 40 m */
  function antenaExterna(P, c) {
    const { K } = c, al = K.metal(0xc9cdd2, 0.35), preto = K.plastico(0x111111, 0.7);
    P.cil(0.02, 0.02, 2.6, 0, 1.3, 0, K.metal(0x9aa0a6, 0.4), { seg: 12 });                          /* mastro de 2,6 m */
    P.caixa(0.3, 0.3, 0.006, 0, 0.003, 0, K.metal(0x6b6f74, 0.5), { semArred: true });                    /* base */
    P.cil(0.012, 0.012, 1.6, 0, 2.6, 0, al, { rz: Math.PI / 2, seg: 10 });                               /* gôndola (boom) */
    for (let i = 0; i < 9; i++) { const x = -0.75 + i * 0.18, L = 0.62 - i * 0.04; P.cil(0.005, 0.005, L, x, 2.6, 0, al, { rx: Math.PI / 2, seg: 6 }); }   /* elementos (diretores, dipolo, refletor) */
    P.caixa(0.06, 0.04, 0.03, 0.03, 2.57, 0, preto, { semArred: true });                                 /* caixinha do balun */
    P.tubo([[0.03, 2.55, 0], [0.03, 2.4, 0.02], [0.02, 0.2, 0.02], [0.2, 0.01, 0.05]], 0.0035, preto, { cabo: 1, curvo: true });   /* cabo coaxial descendo */
  }
  function registrar() {
    const O = OD(); if (!O || !O.registrar || (O.REG && O.REG['antena-tv-externa'])) return !!(O && O.REG && O.REG['antena-tv-externa']);
    const reg = window.CatalogoCasa ? CatalogoCasa.reg : (t, d) => O.registrar(t, Object.assign({ padrao: Object.keys(d.modelos)[0] }, d));
    reg('antena-tv-externa', { rotulo: 'Antena externa de TV (Yagi VHF/UHF no mastro, cabo coaxial)', icone: '📡', cat: 'eletronica',
      modelos: { yagi: { rotulo: 'Antena Yagi VHF/UHF de 9 elementos no mastro de 2,6 m', info: 'TVs com "antena externa" a até 40 m pegam o sinal limpo.', w: 1.6, d: 0.62, h: 2.65, build: (P, c) => antenaExterna(P, c) } } });
    return true;
  }
  function instalar() {
    desbloquear(); const a = regInteracao(), b = registrar();
    let c = false; const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._crt297) { E._crt297 = true; E.porQuadro.push((dt, v, eng) => { try { quadro(dt, v || V3(), eng || (V3() && V3()._engine)); } catch (er) { /* nunca derruba o laço */ } }); } c = true; }
    return a && b && c;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); setTimeout(instalar, 4000); }
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; D_['antena-tv-externa'] = { r: 'Antena externa de TV (Yagi VHF/UHF de 9 elementos no mastro).', u: 'Ponha a até 40 m de uma TV de tubo com "Antena: externa" no painel — a TV pega o sinal limpo (sem chiado).', m: 'Mastro 2,6 m; gôndola 1,6 m; elementos de 30 a 62 cm.', faz: 'Mastro, base, gôndola, 9 elementos (diretores, dipolo, refletor), balun e o cabo coaxial.' }; return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }
  window.CRTFuncional = { interior, tampaSolta, tronco, cascaTampa, matDuplo, telaMat, sinal, sinalEfetivo, INTERF, CANAIS, canalDe, pintarTv, pintarMonitor, conteudoTv, TELAS };
})();
