/* =====================================================================================================================
 * [251ª] OFICINA MECÂNICA E LAVA-JATO (categoria "🏙️ Objetos da cidade") — window.ODOficina.
 *
 * Pedido verbatim: "Deve ter uma oficina na cidade para reparar o carro, lavajato, também." + prompt: "Se o carro entrar nas coordenadas da
 * Oficina Mecânica ou Lava-Jato da cidade, ative uma rotina de robôs industriais de manutenção que reparam a lataria, restauram a vida para
 * 100 %, limpam as texturas de sujeira e redefinem o status de funcionalidade do veículo."
 *
 *  • 'oficina-mecanica' (20 × 16 m): galpão aberto com 2 boxes de serviço (7 m cada), elevador automotivo de 2 colunas no box 1, 2 braços
 *    robóticos industriais de 6 eixos por box (solda/funilaria e polimento), painel de LED por box, escritório com balcão, armário de
 *    ferramentas, rack de pneus, compressor e tambores de óleo. Carro PARADO sobre a faixa amarela de um box → os robôs trabalham (faíscas,
 *    elevador sobe) e o carro sai com dano 0 (também a carcaça carbonizada trazida pelo guincho — leva mais tempo).
 *  • 'lava-jato' (14 × 10 m): túnel de lavagem com pórtico móvel (2 escovas verticais + 1 horizontal que desce até o teto do carro, barra de
 *    espuma e de enxágue, secador), braço robótico com lança de alta pressão, aspirador e canaleta. Carro parado no centro → pré-lavagem →
 *    espuma → escovas → enxágue → secagem (14 s) → sujeira 0 %.
 *  • As duas: cada objeto é UM grupo; peças fixas juntadas por material (ObjDet); só braços, pórtico, escovas e partículas são malhas soltas.
 *    A rotina roda só a menos de 120 m da câmera.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (t) => t * t * (3 - 2 * t);
  const V3 = () => window.View3D, CS = () => window.CarroSistema;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };

  // ─────────────────────────── braço robótico industrial (6 eixos, 4 animados) ───────────────────────────
  /** Base em (x, z), girada ry; ferramenta: 'solda' | 'polir' | 'lanca'. Partes: robo_j1 (gira em y), robo_j2 (ombro), robo_j3 (cotovelo), robo_j5 (punho), robo_ponta. */
  function braco(P, c, x, z, ry, cor, ferramenta) {
    const { K } = c, lar = K.pintado(cor || 0xf97316), cinza = K.metal(0x4b5563, 0.45), preto = K.plastico(0x1f2937, 0.6), amar = K.pintado(0xfacc15);
    return P.sub(x, 0.1, z, { parte: 'robo', ry }, (B) => {
      B.cil(0.4, 0.42, 0.06, 0, 0.03, 0, amar, { seg: 24 });                                   /* chapa de piso com faixa de segurança */
      B.cil(0.3, 0.34, 0.14, 0, 0.13, 0, cinza, { seg: 24 });                                  /* flange */
      B.cil(0.25, 0.29, 0.26, 0, 0.33, 0, lar, { seg: 24 });                                   /* base */
      B.sub(0, 0.46, 0, { parte: 'robo_j1' }, (J1) => {
        J1.cil(0.25, 0.25, 0.12, 0, 0.06, 0, lar, { seg: 24 });
        J1.caixa(0.36, 0.34, 0.34, 0.05, 0.3, 0, lar, { r: 0.07 });                             /* carcaça do ombro */
        J1.cilDeitado(0.085, 0.16, 'x', -0.2, 0.3, 0.05, cinza, { seg: 14 });                   /* motor do eixo 1 */
        J1.cilDeitado(0.1, 0.46, 'z', 0.06, 0.44, 0, cinza, { seg: 18 });                       /* motor do ombro */
        J1.tubo([[-0.12, 0.12, 0.17], [-0.2, 0.35, 0.18], [-0.05, 0.62, 0.18]], 0.022, preto, { curvo: true });   /* cabo */
        J1.sub(0.06, 0.44, 0, { parte: 'robo_j2' }, (J2) => {
          J2.cilDeitado(0.13, 0.3, 'z', 0, 0, 0, lar, { seg: 20 });
          J2.caixa(0.2, 1.05, 0.22, 0, 0.53, 0, lar, { r: 0.07 });                              /* braço */
          J2.caixa(0.05, 0.7, 0.24, -0.11, 0.5, 0, K.pintado(0xea580c), { r: 0.02 });           /* nervura */
          J2.sub(0, 1.05, 0, { parte: 'robo_j3' }, (J3) => {
            J3.cilDeitado(0.11, 0.28, 'z', 0, 0, 0, lar, { seg: 20 });
            J3.caixa(0.32, 0.22, 0.2, -0.12, 0, 0, lar, { r: 0.06 });                           /* contrapeso */
            J3.cilDeitado(0.075, 0.18, 'x', -0.3, 0, 0, cinza, { seg: 14 });                    /* motores do punho */
            J3.cil(0.07, 0.065, 0.86, 0.46, 0, 0, lar, { rz: Math.PI / 2, seg: 18 });           /* antebraço */
            J3.sub(0.9, 0, 0, { parte: 'robo_j5' }, (J5) => {
              J5.cilDeitado(0.065, 0.17, 'z', 0, 0, 0, cinza, { seg: 16 });
              J5.cil(0.05, 0.05, 0.1, 0.07, 0, 0, cinza, { rz: Math.PI / 2, seg: 14 });
              if (ferramenta === 'polir') { J5.cil(0.05, 0.05, 0.12, 0.17, 0, 0, preto, { rz: Math.PI / 2 }); J5.cil(0.12, 0.12, 0.035, 0.25, 0, 0, K.tecido(0xe5e7eb), { rz: Math.PI / 2, seg: 24 }); }
              else if (ferramenta === 'lanca') { J5.cil(0.03, 0.03, 0.45, 0.32, 0, 0, K.cromo(), { rz: Math.PI / 2 }); J5.caixa(0.08, 0.1, 0.05, 0.14, -0.04, 0, K.pintado(0xdc2626)); J5.cil(0.02, 0.012, 0.05, 0.57, 0, 0, K.metal(0xd4a017, 0.3), { rz: Math.PI / 2 }); }
              else { J5.tubo([[0.12, 0, 0], [0.26, 0, 0], [0.34, -0.06, 0]], 0.03, K.metal(0x7c3f1d, 0.35), { curvo: true }); J5.cil(0.018, 0.012, 0.05, 0.36, -0.08, 0, K.cromo(), { rz: Math.PI / 2 + 0.6 }); }
              J5.sub(ferramenta === 'lanca' ? 0.6 : ferramenta === 'polir' ? 0.28 : 0.38, ferramenta === 'solda' ? -0.09 : 0, 0, { parte: 'robo_ponta' }, () => {});
            });
          });
        });
      });
    });
  }
  /** Pose (0 = descanso … 1 = trabalhando) com um balanço próprio para cada braço. */
  function poseBraco(R, f, t, fase) {
    const j = R.j; if (!j.j1) return;
    const k = suave(cl(f, 0, 1));
    j.j1.rotation.y = k * 0.5 * Math.sin(t * 0.85 + fase);
    j.j2.rotation.z = 0.2 + (-0.42 + 0.12 * Math.sin(t * 1.3 + fase) - 0.2) * k;
    j.j3.rotation.z = -1.45 + (1.08 + 0.22 * Math.sin(t * 1.7 + fase * 2)) * k;
    j.j5.rotation.z = -0.25 * k + 0.2 * k * Math.sin(t * 2.3 + fase);
  }
  function achaBracos(g) {
    const out = []; g.traverse((x) => { if (x.userData && x.userData.parte === 'robo') { const j = {}; x.traverse((y) => { const p = y.userData && y.userData.parte; if (p === 'robo_j1') j.j1 = y; else if (p === 'robo_j2') j.j2 = y; else if (p === 'robo_j3') j.j3 = y; else if (p === 'robo_j5') j.j5 = y; else if (p === 'robo_ponta') j.ponta = y; }); out.push({ g: x, j }); } });
    return out;
  }

  // ─────────────────────────── utilidades de cena ───────────────────────────
  function particulas(T, n, cor, tam, aditivo) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({ color: cor, size: tam, transparent: true, depthWrite: false, opacity: aditivo ? 0.95 : 0.7, blending: aditivo ? T.AdditiveBlending : T.NormalBlending });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.raycast = () => {}; pts.userData = { semPick: true, n, vel: new Float32Array(n * 3), vida: new Float32Array(n) }; return pts;
  }
  /** Painel de LED com texto (CanvasTexture própria — muda durante o serviço). */
  function painelLed(T, w, h) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map: tx }), mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); mesh.userData.semPick = true; mesh.raycast = () => {};
    const escrever = (l1, l2, cor) => { const g = cv.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 256, 64); g.fillStyle = cor || '#22c55e'; g.font = 'bold 24px monospace'; g.textAlign = 'center'; g.fillText(l1, 128, 27); g.font = 'bold 17px monospace'; g.fillStyle = '#e5e7eb'; g.fillText(l2 || '', 128, 52); tx.needsUpdate = true; };
    escrever('LIVRE', 'estacione no box'); return { mesh, escrever, ult: '' };
  }
  const letreiro = (c, chave, txt, fundo, cor) => c.K.textura('ofc_' + chave, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.font = 'bold ' + Math.floor(h * 0.5) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); }, 512, 96);
  const desEpoxi = (g, w, h) => { g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 140 + Math.random() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 6) + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } g.fillStyle = 'rgba(60,40,20,0.18)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 5 + Math.random() * 12, Math.random() * 3, 0, TAU); g.fill(); } };
  const desEnrolar = (g, w, h) => { g.fillStyle = '#b8bec6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1.5); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y + 2, w, 1); } };
  const desJanela = (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#334155'; g.fillRect(w * 0.08, h * 0.25, w * 0.84, h * 0.5); g.fillStyle = '#7dd3fc'; g.fillRect(w * 0.1, h * 0.27, w * 0.8, h * 0.46); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(w * 0.12, h * 0.29, w * 0.25, h * 0.42); };
  const desEscova = (cA, cB) => (g, w, h) => { g.fillStyle = cA; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = Math.random() < 0.5 ? cB : 'rgba(255,255,255,0.25)'; g.fillRect(x, 0, 1.5, h); } for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 3); } };

  // ─────────────────────────── OFICINA MECÂNICA ───────────────────────────
  /** Boxes em coordenadas locais (proporcionais ao tamanho do objeto). Carro entra de frente (+z → −z). */
  function boxesOficina(W, D) { const sx = W / 20, sz = D / 16; return [{ x: -6.5 * sx, z: -3.0 * sz, elevador: true }, { x: 0.5 * sx, z: -3.0 * sz }]; }
  function oficina(P, c) {
    const { K, W, D } = c, sx = W / 20, sz = D / 16, z0 = -8 * sz, z1 = 2 * sz, hT = 5.6, xo = 4 * sx;
    const conc = K.pintado(0x8f9399), parede = K.pintado(0xe7e5e4), laranja = K.pintado(0xea580c), cinza = K.metal(0x6b7280, 0.5), amar = K.pintado(0xfacc15), preto = K.plastico(0x1f2937, 0.7);
    P.caixa(W, 0.1, D, 0, 0.05, 0, conc);                                                                           /* pátio */
    P.caixa(xo + W / 2, 0.02, z1 - z0, (xo - W / 2) / 2, 0.11, (z0 + z1) / 2, K.textura('ofc_epoxi', desEpoxi, 256, 256));   /* piso epóxi da oficina */
    P.caixa(W, hT, 0.2, 0, hT / 2, z0 + 0.1, parede);                                                              /* fundo */
    [-W / 2 + 0.1, W / 2 - 0.1].forEach((x) => P.caixa(0.2, hT, z1 - z0, x, hT / 2, (z0 + z1) / 2, parede));        /* laterais */
    P.caixa(W + 0.3, 0.25, z1 - z0 + 0.6, 0, hT + 0.125, (z0 + z1) / 2 + 0.15, K.pintado(0xd6d3d1));               /* laje de cobertura */
    P.caixa(W + 0.4, 0.9, 0.12, 0, hT - 0.2, z1 + 0.42, laranja);                                                  /* testeira */
    if (!K.wf) P.caixa(W * 0.55, 0.62, 0.02, -W * 0.12, hT - 0.2, z1 + 0.49, letreiro(c, 'oficina', 'OFICINA MECÂNICA', '#ea580c', '#ffffff'));
    /* pilares da frente e enroladeiras abertas (tambor em cima) */
    [-W / 2 + 0.2, -3 * sx, xo].forEach((x) => P.caixa(0.4, hT, 0.4, x, hT / 2, z1 - 0.2, K.pintado(0xa8a29e)));
    boxesOficina(W, D).forEach((b, i) => {
      P.cilDeitado(0.32, 6.3 * sx, 'x', b.x, hT - 0.5, z1 - 0.15, K.pintado(0x9ca3af)); [-1, 1].forEach((k) => P.caixa(0.05, 0.75, 0.3, b.x + k * 3.14 * sx, hT - 0.375, z1 - 0.15, cinza));   /* [378ª] mancais do tambor, presos à laje */
      P.caixa(6.3 * sx, 0.5, 0.04, b.x, hT - 0.95, z1 - 0.1, K.textura('ofc_enrolar', desEnrolar, 128, 128));
      /* faixas amarelas do box e seta */
      [-1, 1].forEach((k) => P.caixa(0.12, 0.006, 6.2 * sz, b.x + k * 1.6, 0.125, b.z, amar));
      P.caixa(3.32, 0.006, 0.12, b.x, 0.125, b.z - 3.1 * sz, amar); P.caixa(3.32, 0.006, 0.12, b.x, 0.125, b.z + 3.1 * sz, amar);
      if (b.elevador) {   /* elevador automotivo de 2 colunas (4 t): colunas, carro (parte móvel) e braços */
        [-1, 1].forEach((k) => {
          P.caixa(0.36, 3.7, 0.32, b.x + k * 1.62, 1.95, b.z, K.pintado(0x2563eb), { r: 0.03 }); P.caixa(0.5, 0.06, 0.5, b.x + k * 1.62, 0.13, b.z, cinza);
          P.caixa(0.1, 0.5, 0.2, b.x + k * 1.48, 3.2, b.z, K.pintado(0x1e40af)); P.caixa(0.22, 0.4, 0.2, b.x + k * 1.62, 3.95, b.z, K.pintado(0x111827));   /* motor/bomba e chave */
        });
        P.caixa(3.6, 0.12, 0.2, b.x, 3.85, b.z, K.pintado(0x2563eb));                                                 /* travessa superior */
        P.sub(b.x, 0, b.z, { parte: 'elevador' }, (E) => { [-1, 1].forEach((k) => { E.caixa(0.22, 0.28, 0.34, k * 1.45, 0.4, 0, K.pintado(0x1d4ed8)); [-1, 1].forEach((s) => { E.caixa(0.09, 0.07, 0.96, k * 1.105, 0.33, s * 0.51, K.metal(0x9ca3af, 0.4), { ry: Math.atan2(-k * 0.51, s * 0.78) });   /* [378ª] do carro da coluna até a sapata (o braço apontava para o outro lado) */ E.cil(0.07, 0.07, 0.06, k * 0.85, 0.37, s * 0.9, preto); }); }); });
      }
      /* dois braços robóticos por box (funilaria/solda na frente, polimento atrás) */
      braco(P, c, b.x - 2.65 * sx, b.z + 1.9 * sz, 0, 0xf97316, 'solda');
      braco(P, c, b.x + 2.65 * sx, b.z - 1.9 * sz, Math.PI, 0xf97316, 'polir');
      /* bancada e carrinho de ferramentas */
      P.caixa(0.6, 0.85, 1.4, b.x + (i ? 3.1 : -3.1) * sx, 0.53, z0 + 1.0, K.pintado(0xb91c1c), { r: 0.02 });
      for (let g = 0; g < 5; g++) P.caixa(0.02, 0.12, 1.3, b.x + (i ? 3.1 : -3.1) * sx + (i ? -0.31 : 0.31), 0.25 + g * 0.15, z0 + 1.0, K.metal(0xd1d5db, 0.3));
    });
    /* armários, rack de pneus, compressor, tambores */
    P.caixa(W * 0.3, 2.0, 0.55, -W * 0.22, 1.1, z0 + 0.48, K.pintado(0x991b1b), { r: 0.02 });
    for (let i = 0; i < 6; i++) P.caixa(0.02, 1.7, 0.02, -W * 0.22 - W * 0.15 + 0.3 + i * W * 0.3 / 6, 1.1, z0 + 0.77, K.metal(0xd1d5db, 0.3));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.toro(0.31, 0.11, -3 * sx - 0.6 - j * 0.0, 0.42 + i * 0.25, z0 + 1.6 + j * 0.65, K.borracha(), { rx: Math.PI / 2, seg: 24, segT: 8 });
    P.cilDeitado(0.3, 1.2, 'x', xo - 0.9, 0.45, z0 + 0.8, K.pintado(0xdc2626)); P.caixa(0.5, 0.35, 0.4, xo - 0.9, 0.95, z0 + 0.8, preto);
    [0, 0.65].forEach((dx) => P.cil(0.29, 0.29, 0.88, xo - 1.2 - dx, 0.55, z1 - 1.0, K.pintado(0x1d4ed8), { seg: 18 }));
    /* escritório / recepção */
    const ow = W / 2 - xo, ocx = xo + ow / 2;
    P.caixa(0.15, hT, z1 - z0, xo + 0.075, hT / 2, (z0 + z1) / 2, parede);
    P.caixa(ow - 0.2, hT, 0.15, ocx, hT / 2, z1 - 0.1, K.textura('ofc_janela', desJanela, 128, 128));
    P.caixa(1.0, 2.2, 0.06, ocx + ow * 0.25, 1.2, z1 - 0.02, K.vidro(0x9bd2f0, 0.45));
    P.caixa(ow * 0.6, 1.05, 0.6, ocx - 0.4, 0.62, z1 - 2.0, K.madeira(0x8a5a33)); P.caixa(0.5, 0.3, 0.04, ocx - 0.6, 1.3, z1 - 2.1, K.tela());
    P.caixa(ow - 0.3, 3.0, 0.02, ocx, 1.6, z0 + 0.22, K.pintado(0xf1f5f9));
    /* placa de preços / horário */
    if (!K.wf) P.caixa(1.6, 1.0, 0.04, ocx, 3.4, z1 + 0.0, K.textura('ofc_horario', (g, w, h) => { g.fillStyle = '#111827'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbbf24'; g.font = 'bold 26px Arial'; g.fillText('FUNILARIA · PINTURA', 14, 40); g.fillStyle = '#e5e7eb'; g.font = '20px Arial'; g.fillText('Mecânica geral · Elétrica', 14, 80); g.fillText('Seg–Sáb  8h às 18h', 14, 115); }, 256, 128));
  }
  function depoisOficina(g, c) {
    if (c.wf) return; const T = c.T, W = c.W, D = c.D, B = boxesOficina(W, D), br = achaBracos(g);
    const el = []; g.traverse((x) => { if (x.userData && x.userData.parte === 'elevador') el.push(x); });
    const st = { tipo: 'oficina', obj: c.obj, g, boxes: B.map((b, i) => ({ b, robos: br.slice(i * 2, i * 2 + 2), elev: b.elevador ? el[0] : null, srv: null, f: 0 })), faiscas: particulas(T, 160, 0xffb347, 0.07, true), luz: new T.PointLight(0x9cc8ff, 0, 7, 2) };
    st.boxes.forEach((bx, i) => { const p = painelLed(T, 2.4, 0.6); p.mesh.position.set(bx.b.x, 4.6, 2 * D / 16 + 0.3); g.add(p.mesh); bx.painel = p; bx.robos.forEach((R, k) => { R.fase = i * 1.7 + k * 2.3; poseBraco(R, 0, 0, R.fase); }); });
    g.add(st.faiscas); g.add(st.luz);
    registrarPosto(c.engine, g, st);
  }

  // ─────────────────────────── LAVA-JATO ───────────────────────────
  function lavaJato(P, c) {
    const { K, W, D } = c, sx = W / 14, sz = D / 10, hT = 4.6, azul = K.pintado(0x0369a1), branco = K.pintado(0xf8fafc), conc = K.pintado(0x8f9399), cinza = K.metal(0x6b7280, 0.45);
    P.caixa(W, 0.1, D, 0, 0.05, 0, conc);
    P.caixa(9 * sx, 0.02, 4.4, 0, 0.11, 0, K.pintado(0x64748b));                                                  /* pista de lavagem */
    for (let i = 0; i < 18; i++) P.caixa(0.04, 0.008, 0.3, -4.2 * sx + i * 0.5 * sx, 0.125, 0, K.metal(0x1f2937, 0.5));   /* grelha da canaleta */
    [-1, 1].forEach((k) => { P.caixa(9 * sx, 0.006, 0.1, 0, 0.125, k * 2.15, K.pintado(0xfacc15)); P.caixa(9 * sx, 0.12, 0.12, 0, 0.16, k * 1.2, K.pintado(0xfde047)); });   /* faixas e guias das rodas */
    /* cobertura (4 colunas) com testeira azul */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.3, hT, 0.3, a * 4.7 * sx, hT / 2, b * 2.8 * sz, azul));
    P.caixa(10 * sx, 0.2, 6.2 * sz, 0, hT + 0.1, 0, K.pintado(0xe2e8f0)); [-1, 1].forEach((k) => P.caixa(10 * sx + 0.2, 0.72, 0.1, 0, hT - 0.14, k * (3.1 * sz + 0.05), azul));   /* [367ª] testeira 2 cm acima do telhado (o topo dos dois no mesmo plano dava z-fighting) */
    if (!K.wf) [-1, 1].forEach((k) => P.caixa(5.2 * sx, 0.5, 0.02, 0, hT - 0.15, k * (3.1 * sz + 0.11), letreiro(c, 'lavajato', 'LAVA-JATO  ·  LAVAGEM AUTOMÁTICA', '#0369a1', '#ffffff'), { ry: k > 0 ? 0 : Math.PI }));
    /* trilhos do pórtico */
    [-1, 1].forEach((k) => P.caixa(9 * sx, 0.08, 0.16, 0, 0.16, k * 2.45, cinza));
    /* pórtico móvel (parte 'portico'): colunas, viga, escovas verticais (giram), escova horizontal (sobe/desce), barras de espuma e enxágue, secador */
    P.sub(-3.4 * sx, 0, 0, { parte: 'portico' }, (Q) => {
      [-1, 1].forEach((k) => { Q.caixa(0.32, 3.0, 0.4, 0, 1.6, k * 2.45, branco, { r: 0.05 }); Q.caixa(0.5, 0.18, 0.5, 0, 0.2, k * 2.45, K.pintado(0x1e293b)); Q.caixa(0.34, 0.9, 0.06, 0, 1.9, k * 2.66, azul); });
      Q.caixa(0.5, 0.42, 5.3, 0, 3.15, 0, branco, { r: 0.06 }); Q.caixa(0.52, 0.12, 5.32, 0, 3.4, 0, azul);
      Q.caixa(0.06, 0.06, 4.6, 0.32, 2.915, 0, K.metal(0xcbd5e1, 0.3)); for (let i = 0; i < 12; i++) Q.cil(0.02, 0.014, 0.06, 0.32, 2.865, -2.1 + i * 0.38, K.metal(0x94a3b8, 0.3));   /* barra de enxágue */
      Q.caixa(0.06, 0.06, 4.6, -0.32, 2.915, 0, K.pintado(0xec4899));   /* [367ª] encostada na viga (ficava 1 cm abaixo, voando) */                                                 /* barra de espuma */
      Q.caixa(0.5, 0.25, 3.0, 0.45, 2.75, 0, K.pintado(0x334155), { r: 0.05 });                                      /* secador (bocal) */
      [-1, 1].forEach((k) => Q.sub(0, 0.25, k * 1.55, { parte: 'escova_v' }, (E) => { E.cil(0.04, 0.04, 2.7, 0, 1.35, 0, cinza); E.cil(0.48, 0.48, 2.2, 0, 1.25, 0, K.textura('ofc_escova_a', desEscova('#1d4ed8', '#93c5fd'), 128, 128), { seg: 20 }); E.cil(0.12, 0.12, 0.2, 0, 2.55, 0, K.pintado(0x1e293b)); }));
      Q.sub(0, 2.4, 0, { parte: 'escova_h' }, (E) => { E.cilDeitado(0.04, 4.6, 'z', 0, 0, 0, cinza); E.cilDeitado(0.45, 3.4, 'z', 0, 0, 0, K.textura('ofc_escova_b', desEscova('#dc2626', '#fca5a5'), 128, 128), { seg: 20 }); });
    });
    /* sala de máquinas e aspirador */
    P.caixa(2.6 * sx, 3.0, 1.4, 5.4 * sx, 1.55, -D / 2 + 0.8, K.pintado(0xe2e8f0)); P.caixa(0.9, 2.0, 0.04, 5.4 * sx, 1.1, -D / 2 + 1.52, K.pintado(0x64748b));
    [0, 1].forEach((i) => P.cil(0.32, 0.32, 1.5, 4.6 * sx + i * 0.8, 0.85, -D / 2 + 2.0, K.pintado(0x0ea5e9), { seg: 18 }));   /* reservatórios de água de reúso */
    P.caixa(0.5, 1.4, 0.5, -5.6 * sx, 0.8, D / 2 - 1.3, K.pintado(0xf59e0b), { r: 0.05 }); P.tubo([[-5.6 * sx, 1.4, D / 2 - 1.05], [-5.3 * sx, 1.9, D / 2 - 0.6], [-4.8 * sx, 0.3, D / 2 - 0.4]], 0.035, K.plastico(0x111827), { curvo: true });   /* aspirador */
    /* braço robótico de pré-lavagem (lança de alta pressão) */
    braco(P, c, -4.8 * sx, -2.0 * sz, Math.PI / 2 + 0.25, 0x0ea5e9, 'lanca');
  }
  function depoisLava(g, c) {
    if (c.wf) return; const T = c.T, br = achaBracos(g); let portico = null, escH = null; const escV = [];
    g.traverse((x) => { const p = x.userData && x.userData.parte; if (p === 'portico') portico = x; else if (p === 'escova_h') escH = x; else if (p === 'escova_v') escV.push(x); });
    const st = { tipo: 'lava', obj: c.obj, g, boxes: [{ b: { x: 0, z: 0, lava: true }, robos: br, srv: null, f: 0 }], portico, escH, escV, x0: -3.4 * c.W / 14, agua: particulas(T, 420, 0xbfe3ff, 0.06, false), espuma: particulas(T, 220, 0xffffff, 0.13, false) };
    const p = painelLed(T, 2.0, 0.5); p.mesh.position.set(0, 3.7, 3.1 * c.D / 10 + 0.12); g.add(p.mesh); { const cx = new T.Mesh(new T.BoxGeometry(2.06, 0.56, 0.05), c.K.pintado(0x1f2937)); cx.position.set(0, 3.7, 3.1 * c.D / 10 + 0.094); g.add(cx); [-0.8, 0.8].forEach((x) => { const h = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.05), c.K.pintado(0x1f2937)); h.position.set(x, 4.1, 3.1 * c.D / 10 + 0.094); g.add(h); }); }   /* [378ª] caixa do letreiro pendurada na viga */ st.boxes[0].painel = p; p.escrever('LIVRE', 'pare no centro');
    br.forEach((R, k) => { R.fase = k * 1.3; poseBraco(R, 0, 0, R.fase); });
    g.add(st.agua); g.add(st.espuma);
    registrarPosto(c.engine, g, st);
  }

  // ─────────────────────────── rotina de serviço (por quadro) ───────────────────────────
  function registrarPosto(eng, g, st) { g.userData.odPosto = st; (eng._odPostos = eng._odPostos || new Set()).add(g); }
  const localDe = (o, x, z) => { const a = o.angulo || 0, dx = x - o.x, dz = z - o.y; return { x: dx * Math.cos(a) + dz * Math.sin(a), z: -dx * Math.sin(a) + dz * Math.cos(a) }; };
  const mundoDe = (o, lx, lz) => { const a = o.angulo || 0; return { x: o.x + lx * Math.cos(a) - lz * Math.sin(a), z: o.y + lx * Math.sin(a) + lz * Math.cos(a) }; };
  function carroNoBox(map, st, bx) {
    const o = st.obj; let melhor = null;
    ((map && map.objects) || []).forEach((q) => {
      if (q.tipo !== 'carro' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(q, o) : (q.piso || 0) === (o.piso || 0))) return; if (Math.hypot(q.x - o.x, q.y - o.y) > 25) return;
      const l = localDe(o, q.x, q.y), dx = Math.abs(l.x - bx.b.x), dz = Math.abs(l.z - bx.b.z);
      const ok = st.tipo === 'lava' ? dx < 2.6 && dz < 0.9 : dx < 1.0 && dz < 2.4; if (ok) melhor = q;
    });
    return melhor;
  }
  function precisa(st, q) { const v = q.veiculo || {}; return st.tipo === 'lava' ? (+v.sujeira || 0) > 2 : (+v.dano || 0) > 0 || !!v.queimado; }
  function duracao(st, q) { const v = q.veiculo || {}; if (st.tipo === 'lava') return 14; return v.queimado ? 18 : 4 + cl(+v.dano || 0, 0, 100) * 0.1; }
  const FASES_LAVA = [[0, 2.5, 'PRÉ-LAVAGEM'], [2.5, 5, 'ESPUMA ATIVA'], [5, 10, 'ESCOVAS'], [10, 12.5, 'ENXÁGUE'], [12.5, 14, 'SECAGEM']];
  function quadroPostos(dt, view, eng) {
    if (!eng || !eng._odPostos || !eng._odPostos.size) return; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    const map = view && view._map, cam = view && view._camera, t = performance.now() / 1000;
    eng._odPostos.forEach((g) => {
      let p = g; while (p && p !== eng._group && p.parent) p = p.parent; if (p !== eng._group) { eng._odPostos.delete(g); return; }
      const st = g.userData.odPosto; if (!st) return; const o = st.obj;
      if (cam && Math.hypot(cam.x - o.x, cam.z - o.y) > 120) return;
      let ativo = false;
      st.boxes.forEach((bx) => {
        const real = carroNoBox(map, st, bx), q = real || bx.demo378, ctrl = view && view._carroControlado; if (real && bx.demo378) { bx.demo378 = null; if (bx.srv && bx.srv.o.demo378) parar378(bx); }
        const parado = q && Math.abs(q._vx != null ? q._vx : (q._velocidade || 0)) < 0.3;
        if (bx.srv && (!q || q.id !== bx.srv.id || !parado)) { cancelar(st, bx, bx.srv.o); }
        if (!bx.srv && q && parado && precisa(st, q) && bx.feito !== q.id) { bx.srv = { id: q.id, o: q, t: 0, dur: duracao(st, q) }; toast(st.tipo === 'lava' ? '🧽 Lava-jato: lavagem automática iniciada — fique parado' : '🔧 Oficina: robôs ' + (q.veiculo && q.veiculo.queimado ? 'reconstruindo a carcaça' : 'reparando a lataria e o motor') + ' — fique parado', 2400); }
        if (bx.feito && (!q || q.id !== bx.feito)) bx.feito = null;
        const alvo = bx.srv ? 1 : 0; bx.f += cl(alvo - bx.f, -dt * 1.5, dt * 1.5);
        if (bx.srv) {
          const s = bx.srv; s.t += dt; const pr = cl(s.t / s.dur, 0, 1); ativo = true;
          s.o._servico = { rot: st.tipo === 'lava' ? '🧽 Lavando' : '🔧 Reparando', p: pr };
          if (bx.elev) { const e = s.t < 1.6 ? suave(s.t / 1.6) : s.t > s.dur - 1.6 ? suave(cl((s.dur - s.t) / 1.6, 0, 1)) : 1; s.o._ergue = e * 1.1; bx.elev.position.y = e * 1.1; }
          const txt = st.tipo === 'lava' ? (FASES_LAVA.find((f) => s.t >= f[0] && s.t < f[1]) || FASES_LAVA[4])[2] : (s.o.veiculo && s.o.veiculo.queimado ? 'RECONSTRUÇÃO' : 'FUNILARIA');
          const l2 = Math.round(pr * 100) + '%  ' + '█'.repeat(Math.round(pr * 8)) + '░'.repeat(8 - Math.round(pr * 8));
          if (bx.painel && bx.painel.ult !== txt + l2) { bx.painel.ult = txt + l2; bx.painel.escrever(txt, l2, '#fbbf24'); }
          if (st.tipo === 'lava') animarLava(st, s, dt, t); else faiscas(st, bx, dt, t);
          if (s.t >= s.dur) concluir(st, bx, s.o, ctrl);
        } else if (bx.painel && bx.painel.ult !== 'LIVRE') { bx.painel.ult = 'LIVRE'; bx.painel.escrever(bx.feito ? 'PRONTO' : 'LIVRE', bx.feito ? 'pode sair' : (st.tipo === 'lava' ? 'pare no centro' : 'estacione no box'), bx.feito ? '#38bdf8' : '#22c55e'); }
        bx.robos.forEach((R) => poseBraco(R, bx.f, t, R.fase));
      });
      if (st.tipo === 'oficina' && !ativo) { st.luz.intensity = 0; esconder(st.faiscas); }
      if (st.tipo === 'lava' && !ativo) { esconder(st.agua); esconder(st.espuma); if (st.portico) st.portico.position.x += (st.x0 - st.portico.position.x) * Math.min(1, dt * 2); if (st.escH) st.escH.position.y += (2.4 - st.escH.position.y) * Math.min(1, dt * 2); st.escV.forEach((e) => { const k = e.position.z < 0 ? -1 : 1; e.position.z += (k * 1.55 - e.position.z) * Math.min(1, dt * 2); }); }
    });
  }
  function esconder(pts) { if (!pts || pts.userData.oculto) return; const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, -50); a.needsUpdate = true; pts.userData.oculto = true; }
  /** [378ª] demonstração sem carro (E no posto): "Para objetos que deveriam ter algum funcionamento mecânico ou outro tipo, porém não tem": pórtico, escovas,
   *  braços e elevador só trabalhavam com um carro parado no lugar certo. O "carro" da demonstração não existe no mapa e nada é gravado. */
  function parar378(bx) { bx.demo378 = null; bx.srv = null; bx.feito = null; if (bx.elev) bx.elev.position.y = 0; }
  function demonstrar(st, bx) { if (bx.srv) { if (bx.srv.o.demo378) parar378(bx); return; } const o = st.obj, p = mundoDe(o, bx.b.x, bx.b.z); bx.demo378 = { id: 'demo378', demo378: true, tipo: 'carro', x: p.x, y: p.z, veiculo: { dano: 60, sujeira: 100 }, largura: 4, profundidade: 1.8, altura: 1.5, _vx: 0 }; bx.srv = { id: 'demo378', o: bx.demo378, t: 0, dur: st.tipo === 'lava' ? 14 : 12 }; toast(st.tipo === 'lava' ? '🧽 Demonstração: o pórtico faz o ciclo de 14 s sem carro.' : '🔧 Demonstração: braços e elevador trabalham 12 s sem carro.', 2400); }
  (function interagir() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interagir, 400); return; }
    I.registrar({ id: 'posto378', prioridade: 7, alvo(m, view) { const o = m.obj; if (!o || !/^(lava-jato|oficina-mecanica)$/.test(o.tipo) || m.dist > 9) return null; const eng = view && view._engine, P = eng && eng._odPostos; if (!P) return null; let st = null; P.forEach((g) => { const s = g.userData.odPosto; if (s && s.obj.id === o.id) st = s; }); if (!st) return null;
      const l = m.ponto ? localDe(o, m.ponto.x, m.ponto.z) : { x: 0, z: 0 }, bx = st.boxes.slice().sort((a, b) => Math.hypot(a.b.x - l.x, a.b.z - l.z) - Math.hypot(b.b.x - l.x, b.b.z - l.z))[0]; if (!bx || (bx.srv && !bx.srv.o.demo378)) return null;
      return { rotulo: bx.srv ? 'parar a demonstração' : st.tipo === 'lava' ? 'ligar a lavagem (demonstração)' : 'ligar os robôs do box (demonstração)', executar: () => demonstrar(st, bx) }; } }); })();
  function cancelar(st, bx, q) { if (q && q.demo378) { parar378(bx); return; } if (q) { q._servico = null; if (bx.elev) { q._ergue = 0; bx.elev.position.y = 0; } } bx.srv = null; toast(st.tipo === 'lava' ? '🧽 Lavagem interrompida (o carro saiu do lugar)' : '🔧 Reparo interrompido (o carro saiu do box)', 1800); }
  function concluir(st, bx, q, ctrl) {
    if (q.demo378) { parar378(bx); return; }
    q._servico = null; if (bx.elev) { q._ergue = 0; bx.elev.position.y = 0; } bx.srv = null; bx.feito = q.id;
    const gv = (patch, refazer) => (CS() ? CS().gravarVeic(q, patch, refazer) : (q.veiculo = Object.assign({}, q.veiculo || {}, patch)));
    if (st.tipo === 'lava') { gv({ sujeira: 0, lavadoEm: Date.now() }, false); toast('✨ Lava-jato: carro limpo (sujeira 0 %)', 2400); }
    else { const v = q.veiculo || {}, custo = Math.round((v.queimado ? 9500 : 0) + (+v.dano || 0) * 38); gv({ dano: 0, queimado: false, fogoDesde: null, guinchado: false, explodiuEm: null, reparadoEm: Date.now() }, true); toast('🔧 Oficina: carro reparado — 100 % (orçamento R$ ' + custo.toLocaleString('pt-BR') + ')', 2800); }
    if (window.InfraTipos && InfraTipos.salvar) try { InfraTipos.salvar(); } catch (e) { /* ignora */ }
    void ctrl;
  }
  /** Faíscas de solda na ponta dos braços que trabalham + luz azulada piscando. */
  function faiscas(st, bx, dt, t) {
    const P = st.faiscas, a = P.geometry.attributes.position, u = P.userData, n = u.n; P.userData.oculto = false;
    const pontas = bx.robos.map((R) => R.j.ponta).filter(Boolean); if (!pontas.length) return;
    const tmp = st._v || (st._v = new st.g.position.constructor()), inv = st._inv || (st._inv = st.g.matrixWorld.clone());
    inv.copy(st.g.matrixWorld).invert();
    for (let i = 0; i < n; i++) {
      u.vida[i] -= dt; if (u.vida[i] <= 0) {
        const pt = pontas[i % pontas.length]; pt.getWorldPosition(tmp); tmp.applyMatrix4(inv);
        a.setXYZ(i, tmp.x, tmp.y, tmp.z); u.vel[i * 3] = (Math.random() - 0.5) * 3; u.vel[i * 3 + 1] = Math.random() * 2.5; u.vel[i * 3 + 2] = (Math.random() - 0.5) * 3; u.vida[i] = 0.25 + Math.random() * 0.5;
      } else { u.vel[i * 3 + 1] -= 9.8 * dt; a.setXYZ(i, a.getX(i) + u.vel[i * 3] * dt, Math.max(0.13, a.getY(i) + u.vel[i * 3 + 1] * dt), a.getZ(i) + u.vel[i * 3 + 2] * dt); }
    }
    a.needsUpdate = true;
    const pt = pontas[Math.floor(t * 3) % pontas.length]; pt.getWorldPosition(tmp); tmp.applyMatrix4(inv); st.luz.position.copy(tmp); st.luz.intensity = Math.random() < 0.6 ? 3 + Math.random() * 5 : 0.4;
  }
  /** Pórtico, escovas, água e espuma em cada fase da lavagem. */
  function animarLava(st, s, dt, t) {
    const q = s.o, m = window.ObjDetVeiculos ? ObjDetVeiculos.especDe(q) : { W: 1.8, H: 1.5 }, Wc = Math.min(+q.largura || m.L || 4, +q.profundidade || m.W) || m.W, Hc = +q.altura || m.H || 1.5, x0 = st.x0, x1 = -x0;
    const T = s.t, fase = (FASES_LAVA.findIndex((f) => T >= f[0] && T < f[1]) + 5) % 5 || (T >= 12.5 ? 4 : 0);
    let alvoX = x0; if (fase === 1) alvoX = x0 + (x1 - x0) * cl((T - 2.5) / 2.5, 0, 1); else if (fase === 2) { const f = (T - 5) / 5; alvoX = f < 0.5 ? x1 + (x0 - x1) * f * 2 : x0 + (x1 - x0) * (f - 0.5) * 2; } else if (fase === 3) alvoX = x1 + (x0 - x1) * cl((T - 10) / 2.5, 0, 1); else if (fase === 4) alvoX = x0 + (x1 - x0) * cl((T - 12.5) / 1.5, 0, 1);
    if (st.portico) st.portico.position.x += (alvoX - st.portico.position.x) * Math.min(1, dt * 6);
    const esc = fase === 2; st.escV.forEach((e) => { const k = e.position.z < 0 ? -1 : 1, z = esc ? k * (Wc / 2 + 0.42) : k * 1.55; e.position.z += (z - e.position.z) * Math.min(1, dt * 3); e.rotation.y += (esc ? 9 : 0) * dt * k; });
    if (st.escH) { st.escH.position.y += ((esc ? Hc + 0.47 : 2.4) - st.escH.position.y) * Math.min(1, dt * 3); if (esc) st.escH.rotation.z += 9 * dt; }
    /* água (pré-lavagem: da lança do robô; enxágue: da barra do pórtico) e espuma */
    const A = st.agua, a = A.geometry.attributes.position, u = A.userData, px = st.portico ? st.portico.position.x : 0; A.userData.oculto = false;
    const lanca = fase === 0 && st.boxes[0].robos[0] && st.boxes[0].robos[0].j.ponta, tmp = st._v || (st._v = new st.g.position.constructor()), inv = st._inv || (st._inv = st.g.matrixWorld.clone()); inv.copy(st.g.matrixWorld).invert();
    const jorra = fase === 0 || fase === 3 || fase === 2;
    for (let i = 0; i < u.n; i++) {
      u.vida[i] -= dt;
      if (u.vida[i] <= 0) {
        if (!jorra) { a.setY(i, -50); continue; }
        if (lanca) { lanca.getWorldPosition(tmp); tmp.applyMatrix4(inv); a.setXYZ(i, tmp.x, tmp.y, tmp.z); u.vel[i * 3] = 2.5 + Math.random() * 2; u.vel[i * 3 + 1] = -1 - Math.random(); u.vel[i * 3 + 2] = 2.2 + (Math.random() - 0.5) * 1.5; }
        else { a.setXYZ(i, px + 0.32, 2.85, -2.1 + Math.random() * 4.2); u.vel[i * 3] = (Math.random() - 0.5) * 0.6; u.vel[i * 3 + 1] = -2 - Math.random() * 2; u.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.8; }
        u.vida[i] = 0.6 + Math.random() * 0.5;
      } else { u.vel[i * 3 + 1] -= 9.8 * dt; let y = a.getY(i) + u.vel[i * 3 + 1] * dt; if (y < 0.13) { y = 0.13; u.vida[i] = 0; } a.setXYZ(i, a.getX(i) + u.vel[i * 3] * dt, y, a.getZ(i) + u.vel[i * 3 + 2] * dt); }
    }
    a.needsUpdate = true;
    const E = st.espuma, b = E.geometry.attributes.position, ue = E.userData; E.userData.oculto = false;
    for (let i = 0; i < ue.n; i++) {
      ue.vida[i] -= dt;
      if (ue.vida[i] <= 0) { if (fase !== 1) { b.setY(i, -50); continue; } b.setXYZ(i, px - 0.32, 2.85, -2 + Math.random() * 4); ue.vel[i * 3 + 1] = -1.2 - Math.random(); ue.vida[i] = 2.5; }
      else { ue.vel[i * 3 + 1] -= 3 * dt; const lim = Math.abs(b.getZ(i)) < Wc / 2 ? Hc + 0.05 : 0.14; b.setY(i, Math.max(lim, b.getY(i) + ue.vel[i * 3 + 1] * dt)); }
    }
    b.needsUpdate = true;
    if (window.CarroSistema && fase >= 2) { const v = q.veiculo || {}; const suj = Math.max(0, (+v.sujeira || 0) - dt * 14); q.veiculo = Object.assign({}, v, { sujeira: suj }); }
  }

  /** Vaga livre (mundo) da oficina mais próxima — usada pelo guincho. */
  function vagaLivre(map, tipo, alvo) {
    const objs = (map && map.objects) || []; let melhor = null, bd = 1e9;
    objs.filter((o) => o.tipo === (tipo || 'oficina-mecanica')).forEach((o) => {
      const W = +o.largura || 20, D = +o.profundidade || 16; boxesOficina(W, D).forEach((b) => {
        const p = mundoDe(o, b.x, b.z), ocupado = objs.some((q) => q !== alvo && q.tipo === 'carro' && Math.hypot(q.x - p.x, q.y - p.z) < 2.2); if (ocupado) return;
        const d = alvo ? Math.hypot(p.x - alvo.x, p.z - alvo.y) : 0; if (d < bd) { bd = d; melhor = { x: p.x, z: p.z, ang: (o.angulo || 0) - Math.PI / 2, nome: o.nome || 'Oficina mecânica', oficina: o }; }
      });
    });
    return melhor;
  }

  // ─────────────────────────── registro ───────────────────────────
  const ICONES = {
    'oficina-mecanica': '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-6h10v6"/><path d="M14.5 6.5l2 2-4 4-2-2z"/>',
    'lava-jato': '<path d="M4 20V8h16v12"/><path d="M4 8l2-4h12l2 4"/><path d="M9 12c0 1 1 2 1 3a1 1 0 0 1-2 0c0-1 1-2 1-3zM15 12c0 1 1 2 1 3a1 1 0 0 1-2 0c0-1 1-2 1-3z"/>',
  };
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  const colOficina = (W, D) => { const sx = W / 20, sz = D / 16, z0 = -8 * sz, z1 = 2 * sz, xo = 4 * sx; return [[0, z0 + 0.1, W, 0.3, 5.6], [-W / 2 + 0.1, (z0 + z1) / 2, 0.3, z1 - z0, 5.6], [W / 2 - 0.1, (z0 + z1) / 2, 0.3, z1 - z0, 5.6], [(xo + W / 2) / 2, (z0 + z1) / 2, W / 2 - xo, z1 - z0, 5.6], [-3 * sx, z1 - 0.2, 0.45, 0.45, 5.6], [-W / 2 + 0.2, z1 - 0.2, 0.45, 0.45, 5.6], [-6.5 * sx - 1.62, -3 * sz, 0.4, 0.36, 3.8], [-6.5 * sx + 1.62, -3 * sz, 0.4, 0.36, 3.8]]; };
  const colLava = (W, D) => { const sx = W / 14, sz = D / 10; return [[-4.7 * sx, -2.8 * sz, 0.35, 0.35, 4.6], [4.7 * sx, -2.8 * sz, 0.35, 0.35, 4.6], [-4.7 * sx, 2.8 * sz, 0.35, 0.35, 4.6], [4.7 * sx, 2.8 * sz, 0.35, 0.35, 4.6], [5.4 * sx, -D / 2 + 0.8, 2.6 * sx, 1.4, 3], [-4.8 * sx, -2.0 * sz, 0.8, 0.8, 1.5]]; };
  function painel(obj) {
    const lava = obj.tipo === 'lava-jato';
    return '<div class="map-panel-section"><div class="map-panel-section-title">' + (lava ? '🧽 Lava-jato automático' : '🔧 Oficina mecânica') + '</div><div style="font-size:12px;line-height:1.45">'
      + (lava ? 'Pare o carro no centro da pista (entre as guias amarelas). O pórtico faz pré-lavagem (robô com lança), espuma, escovas, enxágue e secagem em 14 s; a sujeira volta a 0 %.'
        : 'Estacione o carro dentro das faixas amarelas de um box e fique parado. Os braços robóticos fazem a funilaria (faíscas de solda) e o polimento; no box 1 o elevador sobe o carro. O carro sai com 100 % (a carcaça carbonizada trazida pelo guincho é reconstruída em 18 s).')
      + '</div></div>';
  }
  function reg(tipo, rotulo, cor, def) {
    garantirCategoria(); const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone: ICONES[tipo], build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade');
    registrar(tipo, Object.assign({ rotulo, painelExtra: painel, naoApoio: true }, def));
  }
  reg('oficina-mecanica', 'Oficina mecânica', 0xea580c, { padrao: 'dois_boxes', modelos: {
    dois_boxes: { rotulo: 'Oficina mecânica 20 × 16 m — 2 boxes, elevador de 2 colunas, 4 braços robóticos, escritório', info: 'Carro parado no box → reparo automático (dano 0)', w: 20, d: 16, h: 6.5, build: oficina, depois: depoisOficina, colisores: colOficina },
  } });
  reg('lava-jato', 'Lava-jato', 0x0369a1, { padrao: 'tunel', modelos: {
    tunel: { rotulo: 'Lava-jato automático 14 × 10 m — pórtico com escovas, robô de pré-lavagem, aspirador', info: 'Carro parado no centro → lavagem de 14 s (sujeira 0)', w: 14, d: 10, h: 5.2, build: lavaJato, depois: depoisLava, colisores: colLava },
  } });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroPostos);
  window.ODOficina = { boxesOficina, vagaLivre, quadroPostos, localDe, mundoDe };
})();
