/* =====================================================================================================================
 * js/objetos/crt-estudo-extras.js — [323ª rodada, 02/11/2026] MODO ESTUDO DA TV DE TUBO: A TELA INTEIRA COM AS TRÍADES (2D E 3D) E A REDE
 * ELÉTRICA DOS 50/60 Hz (2D E 3D) — window.CRTEstudoExtras (usado por js/objetos/crt-sistemas-tv.js)
 *
 * Pedidos verbatim:
 *  • "Nesta mesma aba ('Por dentro'), tem no canto inferior direito o texto 'máscara de sombra e tríades (zoom)'. Deve ser possível ter uma
 *    aba (ou um segundo jeito de observação na aba varredura) para olhar a tela inteira com todo o visor com esses detalhes dos 'pixels'
 *    dessa tecnologia sendo 'acesos' pelo feixe de elétros. Atualmente, tem o esquemático 2D, deve ter o 3D, podendo ver a impressão de
 *    varredura ponto a ponto e linha a linha na tela (arredondada ou plana) da televisão de tubo. Para a tela arredondada, o 3D deve ter esse
 *    arredondamento da tela e a impressão deve ser de acordo."
 *  • "Na aba '50/60 Hz', deve ter esquemáticos da rede elétrica, e uma 'visão dos elétrons' de modo que seja possível ver a tendência para um
 *    lado e a tendência para o outro lado da corrente alternada. O contrle de velocidade deve ser usado para esta apresentação. Um gerador na
 *    geração da energia elétrica deve ser esquematizado, linhas de transmissão, estações elevadoras e transformador rebaixador (poste de luz da
 *    rua) e chegada a residência também. Deev haver um 3D para isso também. O fluxo magnético e a interação dos elétrons deve ser mostrada."
 *
 * TELA E TRÍADES: a mesma simulação da aba Varredura (o fósforo em câmera lenta, na velocidade escolhida) vista através da MÁSCARA: tríades em
 *   delta (máscara de sombra), grade de abertura (faixas verticais, "Trinitron") ou máscara de fendas. No 2D, a ampliação vai da tela inteira
 *   (~530 tríades na largura de uma TV de 20") até poucos pontos, seguindo o feixe ou não. No 3D: o tubo em corte (pescoço com o canhão,
 *   jugo, funil, máscara e a tela de fósforo — ARREDONDADA, calota esférica, ou PLANA), os três feixes saindo dos catodos, convergindo na
 *   máscara e acendendo o ponto da tela; a imagem que se forma na tela 3D é a mesma do fósforo simulado, com as tríades.
 * 50/60 Hz: usina (gerador síncrono: rotor = eletroímã girando, estator com as bobinas; o fluxo magnético cortando as espiras empurra os
 *   elétrons ora para um lado, ora para o outro), transformador ELEVADOR (13,8 → 500 kV), linhas de transmissão nas torres, subestação
 *   ABAIXADORA (500 → 138 → 13,8 kV), rede de distribuição, TRANSFORMADOR DO POSTE (13,8 kV → 127/220 V), o ramal de entrada, o medidor e a
 *   tomada da TV. "Visão dos elétrons": um trecho do fio de cobre ampliado — os íons da rede cristalina parados e os elétrons livres vibrando
 *   (agitação térmica) com um pequeno "vai e vem" na frequência da rede, no ritmo do controle de velocidade. No 3D, a mesma cadeia com o
 *   rotor girando, as linhas de fluxo, os elétrons (pontos) indo e voltando nos fios e o fluxo pulsando no núcleo dos transformadores.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const MASCARAS = { delta: 'Máscara de sombra (tríades em delta)', grade: 'Grade de abertura (faixas, "Trinitron")', fendas: 'Máscara de fendas (slot mask)' };

  /* ═══════════════════════════════ TELA E TRÍADES — 2D ═══════════════════════════════ */
  const _cel = {};
  /** célula da máscara (canvas pequeno) — repetida como padrão */
  function celula(tipo) {
    if (_cel[tipo]) return _cel[tipo];
    const k = 24, cv = document.createElement('canvas'), g = cv.getContext('2d');
    if (tipo === 'delta') {   /* 1 tríade de largura × 2 fileiras (a de baixo deslocada meia tríade) */
      cv.width = k * 3; cv.height = Math.round(k * 3 * 0.866 * 2 / 3 * 1.5);
      g.fillStyle = '#060606'; g.fillRect(0, 0, cv.width, cv.height);
      const H = cv.height / 2, pts = (x0, y0) => [['#ff2a2a', x0 + k * 0.5, y0 + H * 0.68], ['#2aff4a', x0 + k * 1.5, y0 + H * 0.32], ['#3a6bff', x0 + k * 2.5, y0 + H * 0.68]];
      [[0, 0], [k * 1.5, H], [-k * 1.5, H]].forEach(([x0, y0]) => pts(x0, y0).forEach(([c, x, y]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, k * 0.46, 0, TAU); g.fill(); }));
    } else if (tipo === 'grade') {
      cv.width = k * 3; cv.height = k; g.fillStyle = '#050505'; g.fillRect(0, 0, cv.width, cv.height);
      ['#ff2a2a', '#2aff4a', '#3a6bff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * k + k * 0.12, 0, k * 0.76, k); });
    } else {
      cv.width = k * 3; cv.height = k * 3; g.fillStyle = '#050505'; g.fillRect(0, 0, cv.width, cv.height);
      ['#ff2a2a', '#2aff4a', '#3a6bff'].forEach((c, i) => { const dy = i === 1 ? k * 1.5 : 0; g.fillStyle = c; for (let j = -1; j < 2; j++) g.fillRect(i * k + k * 0.15, dy + j * k * 3 + k * 0.2, k * 0.7, k * 2.6); });
    }
    return (_cel[tipo] = cv);
  }
  let _tmp = null;
  /**
   * Desenha a tela inteira (ou a ampliação) com a máscara. g/W/H: o canvas do estudo; fos: canvas 640 × 480 do fósforo; fe: { x (0…1), y (px
   * no fos) | null }; op: { zoom, mascara, seguir, triades (na largura), linhas (ativas) }
   */
  function tela2D(g, W, H, fos, fe, op) {
    const z = Math.max(1, op.zoom || 1), vw = 640 / z, vh = 480 / z;
    let cx = 320, cy = 240; if (op.seguir && fe && fe.y != null) { cx = fe.x * 640; cy = fe.y; }
    const x0 = Math.max(0, Math.min(640 - vw, cx - vw / 2)), y0 = Math.max(0, Math.min(480 - vh, cy - vh / 2));
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    /* moldura do vidro (cantos arredondados) só na tela inteira */
    g.save();
    if (z < 1.3) { const r = 26; g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath(); g.clip(); }
    g.imageSmoothingEnabled = z < 3; g.drawImage(fos, x0, y0, vw, vh, 0, 0, W, H);
    /* máscara: passo da tríade em px do canvas */
    const passo = (W / vw) * (640 / (op.triades || 530));
    if (!_tmp || _tmp.width !== W || _tmp.height !== H) { _tmp = document.createElement('canvas'); _tmp.width = W; _tmp.height = H; }
    const forca = Math.max(0, Math.min(1, (passo - 1.2) / 3));
    if (forca > 0.02) {
      const cel = celula(op.mascara || 'delta'), pt = g.createPattern(cel, 'repeat'), esc = passo / (cel.width);
      const ox = -((x0 * W / vw) % (cel.width * esc)), oy = -((y0 * H / vh) % (cel.height * esc));
      if (pt.setTransform) pt.setTransform(new DOMMatrix([esc, 0, 0, esc, ox, oy]));
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = forca; g.fillStyle = pt; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.85 * forca; const t = _tmp.getContext('2d'); t.clearRect(0, 0, W, H); t.drawImage(g.canvas, 0, 0, W, H); g.drawImage(_tmp, 0, 0);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    /* linhas (de perto) */
    if (op.linhas && H / (vh * op.linhas / 480) > 5) { g.fillStyle = 'rgba(0,0,0,.18)'; const lp = (H / vh) * (480 / op.linhas); const l0 = Math.floor(y0 * op.linhas / 480); for (let i = l0; i < l0 + op.linhas / z + 2; i++) { const yy = (i * 480 / op.linhas - y0) * H / vh; g.fillRect(0, yy + lp * 0.82, W, lp * 0.18); } }
    g.restore();
    /* o feixe */
    if (fe && fe.y != null) {
      const bx = (fe.x * 640 - x0) * W / vw, by = (fe.y - y0) * H / vh;
      if (bx > -20 && bx < W + 20 && by > -20 && by < H + 20) {
        const rg = g.createRadialGradient(bx, by, 0, bx, by, Math.max(6, passo * 1.8)); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(0.4, 'rgba(160,255,255,.5)'); rg.addColorStop(1, 'rgba(160,255,255,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(bx, by, Math.max(6, passo * 1.8), 0, TAU); g.fill();
        if (z >= 6) { [['#ff4d4d', -1], ['#4dff6a', 0], ['#5b8cff', 1]].forEach(([c, k]) => { g.strokeStyle = c; g.globalAlpha = 0.7; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx + k * passo * 0.33, by); g.lineTo(bx + k * passo * 3 - 30, by - 60); g.stroke(); }); g.globalAlpha = 1; g.fillStyle = '#e2e8f0'; g.font = '11px system-ui'; g.fillText('3 feixes (R, G, B) → cada um só alcança o fósforo da sua cor', Math.max(6, bx - 260), Math.max(14, by - 66)); }
      }
    }
    /* minimapa (onde está a ampliação) */
    if (z > 1.3) { const mw = 112, mh = 84, mx = W - mw - 8, my = H - mh - 8; g.globalAlpha = 0.85; g.drawImage(fos, mx, my, mw, mh); g.globalAlpha = 1; g.strokeStyle = '#facc15'; g.lineWidth = 1.5; g.strokeRect(mx + x0 / 640 * mw, my + y0 / 480 * mh, vw / 640 * mw, vh / 480 * mh); g.strokeStyle = '#475569'; g.strokeRect(mx, my, mw, mh); }
    return { x0, y0, vw, vh, passo };
  }

  /* ═══════════════════════════════ TELA E TRÍADES — 3D ═══════════════════════════════ */
  const FS_TELA3D = `
    uniform sampler2D uFos; uniform float uTri, uMasc; uniform vec2 uFeixe; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(uFos, vUv).rgb;
      vec2 mp = vec2(vUv.x * uTri, (1.0 - vUv.y) * uTri * 0.75);
      vec3 m;
      if (uMasc < 0.5) { float lin = floor(mp.y / 0.866), xo = mp.x + mod(lin, 2.0) * 0.5, sub = floor(fract(xo) * 3.0); vec2 f = vec2(fract(xo), fract(mp.y / 0.866)), cc = vec2((sub + 0.5) / 3.0, sub == 1.0 ? 0.3 : 0.7); float pt = smoothstep(0.62, 0.3, length((f - cc) * vec2(3.0, 1.9))); m = vec3(sub == 0.0 ? 1.0 : 0.0, sub == 1.0 ? 1.0 : 0.0, sub == 2.0 ? 1.0 : 0.0) * pt * 3.2 + 0.04; }
      else { float sub = floor(fract(mp.x) * 3.0), e = abs(fract(mp.x * 3.0) - 0.5), fx = smoothstep(0.5, 0.32, e); if (uMasc > 1.5) { float fy = fract(mp.y * 0.55 + (sub == 1.0 ? 0.5 : 0.0)); fx *= smoothstep(0.0, 0.1, fy) * smoothstep(1.0, 0.9, fy); } m = vec3(sub == 0.0 ? 1.0 : 0.0, sub == 1.0 ? 1.0 : 0.0, sub == 2.0 ? 1.0 : 0.0) * fx * 3.0 + 0.03; }
      float km = 1.0 - smoothstep(0.33, 0.9, fwidth(mp.x * 3.0)); m = mix(vec3(1.0), m, km);
      vec3 col = c * m + vec3(0.02, 0.025, 0.024);
      float d = length((vUv - uFeixe) * vec2(1.0, 0.75)); col += vec3(0.7, 1.0, 1.0) * exp(-d * d / 0.00006) * step(0.0, uFeixe.y);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`;
  /** o tubo em corte com a tela curva ou plana; fos = canvas do fósforo; retorna { atualizar(fe), curva(b), mascara(k), destruir() } */
  function tela3D(palco, fos, op) {
    const MM = window.Mini3D; if (!MM) return null;
    const W = 0.4, H = 0.3, L = 0.42;
    const P = MM.criar(palco, { fundo: 0x05080f, alvo: [0, 0, -0.1], dist: 0.85, yaw: 0.55, pitch: 0.16 }); if (!P) return null;
    const T = P.T, M = MM.M, tex = new T.CanvasTexture(fos); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const st = { curva: op.curva !== false, masc: op.mascara || 'delta', grupo: null, telaM: null, feixes: [], ponto: null };
    const telaMat = new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: FS_TELA3D, side: T.DoubleSide,
      uniforms: { uFos: { value: tex }, uTri: { value: 140 }, uMasc: { value: 0 }, uFeixe: { value: new T.Vector2(-1, -1) } } });
    if (telaMat.extensions) telaMat.extensions.derivatives = true;
    const R = 0.75;   /* raio da calota (tela arredondada) */
    const zDe = (x, y) => (st.curva ? Math.sqrt(Math.max(0, R * R - x * x - y * y)) - R : 0);
    function montar() {
      if (st.grupo) { P.cena.remove(st.grupo); st.grupo.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
      P.limparRotulos(); const g = new T.Group(); st.grupo = g; P.cena.add(g);
      /* tela de fósforo */
      const geo = new T.PlaneGeometry(W, H, 48, 36), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, zDe(p.getX(i), p.getY(i))); geo.computeVertexNormals();
      const tela = new T.Mesh(geo, telaMat); g.add(tela);
      /* vidro da frente (fino, transparente) e máscara logo atrás */
      const gv = geo.clone(); const vidro = new T.Mesh(gv, new T.MeshPhysicalMaterial({ color: 0x9fb6c2, transparent: true, opacity: 0.12, roughness: 0.05, side: T.DoubleSide, depthWrite: false })); vidro.position.z = 0.012; g.add(vidro);
      const gm = geo.clone(); const masc = new T.Mesh(gm, new T.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.8, roughness: 0.4, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })); masc.position.z = -0.012; g.add(masc);
      /* funil (corte: só a metade de baixo/atrás, para ver dentro) */
      const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, r = 0.03 + (0.25 - 0.03) * (1 - Math.pow(t, 0.55)); pts.push(new T.Vector2(r, -t * (L - 0.12) - 0.01)); }
      const fun = new T.Mesh(new T.LatheGeometry(pts, 40, 0, Math.PI * 1.25), new T.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })); fun.rotation.x = Math.PI / 2; fun.rotation.y = 0; fun.position.z = zDe(0, 0) - 0.005; g.add(fun);
      const zN = zDe(0, 0) - (L - 0.12) - 0.01;
      const pesc = M.cil(T, 0.016, 0.016, 0.13, new T.MeshPhysicalMaterial({ color: 0xbfd2da, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }), 0, 0, zN - 0.065, 18); pesc.rotation.x = Math.PI / 2; g.add(pesc);
      /* canhão: 3 catodos + grades + filamento */
      const canhao = new T.Group(); canhao.position.z = zN - 0.1; g.add(canhao);
      [0xff4d4d, 0x4dff6a, 0x5b8cff].forEach((c, i) => { const k = M.cil(T, 0.0025, 0.0025, 0.012, M.mat(T, c, { emissive: c, emissiveIntensity: 0.6 }), (i - 1) * 0.006, 0, 0, 10); k.rotation.x = Math.PI / 2; canhao.add(k); });
      [0.012, 0.022, 0.034, 0.048].forEach((dz) => { const gr = M.cil(T, 0.011, 0.011, 0.007, M.mat(T, 0x9ca3af, { metalness: 0.8 }), 0, 0, dz, 16); gr.rotation.x = Math.PI / 2; canhao.add(gr); });
      const fil = M.cil(T, 0.004, 0.004, 0.006, M.basico(T, 0xff8a2a), 0, 0, -0.012, 8); fil.rotation.x = Math.PI / 2; canhao.add(fil);
      /* jugo */
      const jugo = new T.Mesh(new T.CylinderGeometry(0.03, 0.055, 0.06, 24, 1, true), new T.MeshStandardMaterial({ color: 0xb45309, metalness: 0.5, roughness: 0.4, side: T.DoubleSide })); jugo.rotation.x = -Math.PI / 2; jugo.position.z = zN + 0.035; g.add(jugo);
      /* feixes */
      st.feixes = [0xff4d4d, 0x4dff6a, 0x5b8cff].map((c) => { const l = M.linha(T, [[0, 0, 0], [0, 0, 0], [0, 0, 0]], c, { transparent: true, opacity: 0.9 }); g.add(l); return l; });
      st.zGun = zN - 0.1 + 0.05; st.zJugo = zN + 0.035;
      st.ponto = new T.Mesh(new T.SphereGeometry(0.004, 12, 8), M.basico(T, 0xffffff)); g.add(st.ponto);
      P.rotulo(tela, st.curva ? 'tela de fósforo (arredondada)' : 'tela de fósforo (plana)'); P.rotulo(masc, MASCARAS[st.masc].split(' (')[0], 'rgba(148,163,184,.92)'); P.rotulo(canhao, 'canhão (3 catodos R, G, B)', 'rgba(252,165,165,.95)'); P.rotulo(jugo, 'jugo (deflexão H e V)', 'rgba(253,186,116,.95)'); P.rotulo(st.ponto, 'feixe', 'rgba(165,243,252,.95)');
      telaMat.uniforms.uMasc.value = st.masc === 'delta' ? 0 : st.masc === 'grade' ? 1 : 2;
    }
    montar();
    const api = {
      P,
      atualizar(fe) {
        tex.needsUpdate = true;
        if (!fe || fe.y == null) { telaMat.uniforms.uFeixe.value.set(-1, -1); st.feixes.forEach((l) => { l.visible = false; }); st.ponto.visible = false; return; }
        const u = fe.x, v = 1 - fe.y / 480, x = (u - 0.5) * W, y = (v - 0.5) * H, z = zDe(x, y) - 0.012;
        telaMat.uniforms.uFeixe.value.set(u, v); st.ponto.visible = true; st.ponto.position.set(x, y, zDe(x, y) + 0.001);
        st.feixes.forEach((l, i) => { l.visible = true; const p = l.geometry.attributes.position; p.setXYZ(0, (i - 1) * 0.006, 0, st.zGun); p.setXYZ(1, (i - 1) * 0.003 + x * 0.06, y * 0.06, st.zJugo); p.setXYZ(2, x + (i - 1) * 0.0008, y, z); p.needsUpdate = true; l.geometry.computeBoundingSphere(); });
      },
      curva(b) { st.curva = !!b; montar(); },
      mascara(k) { st.masc = k; montar(); },
      triades(n) { telaMat.uniforms.uTri.value = n; },
      destruir() { try { tex.dispose(); telaMat.dispose(); } catch (e) { /* ignora */ } P.destruir(); },
    };
    return api;
  }

  /* ═══════════════════════════════ 50/60 Hz — A REDE ELÉTRICA (2D) ═══════════════════════════════ */
  /** t: tempo simulado (s); f: Hz da rede; op: { eletrons (bool) } */
  /* [375ª I] GIRO RÁPIDO — "deve ter um botão para controlar se o efeito de giro rápido deve ser aplicado ou não, estando o campo 'Vista' no 2D
     ou no 3D. Pois, quando gira muito rápido, dependendo da velocidade pode parecer que o que está girando está parado, tremendo ou girando em
     uma velocidade diferente." CAUSA: cada quadro desenhava UMA posição do rotor; a 60 Hz em tempo real ele dá ~1 volta por quadro e as
     posições repetidas parecem um rotor parado (amostragem no tempo, o efeito da roda da carroça; nota de pesquisa 268).
     O que faz: média das posições ocupadas desde o quadro anterior (como um obturador aberto o quadro todo). passo = ângulo girado no quadro;
     abaixo de ~3° não há borrão a fazer. Soma aditiva de n cópias com peso 1/n = média exata das posições. */
  const MIN_BORRAO = 0.05, borrar = (op) => !!op && op.giro !== false && op.passo > MIN_BORRAO;
  const nAmostras = (arco, raio) => Math.max(2, Math.min(72, Math.ceil(arco * raio / 4)));
  let cvGiro = null;
  /** desenha em g a média de desenhar(gx) girado de fase−passo até fase, em torno de (0, 0) e até o raio R */
  function borraoGiro(g, R, fase, passo, desenhar) {
    const L = Math.ceil(R * 2 + 4) * 2; if (!cvGiro) cvGiro = document.createElement('canvas'); if (cvGiro.width !== L) cvGiro.width = cvGiro.height = L; const c = cvGiro.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, L, L); c.globalCompositeOperation = 'lighter';
    const arco = Math.min(TAU, passo), n = nAmostras(arco, R); c.globalAlpha = 1 / n;
    for (let i = 0; i < n; i++) { c.setTransform(2, 0, 0, 2, L / 2, L / 2); c.rotate(fase - arco * (i + 0.5) / n); desenhar(c); }
    c.globalAlpha = 1; g.drawImage(cvGiro, -L / 4, -L / 4, L / 2, L / 2);
  }
  /** seno visto no quadro: mínimo, máximo e média do módulo entre fase−passo e fase */
  function senoNoQuadro(fase, passo) { const a = Math.min(TAU, passo); let mn = 1, mx = -1, m = 0; for (let i = 0; i <= 16; i++) { const v = Math.sin(fase - a * i / 16); mn = Math.min(mn, v); mx = Math.max(mx, v); m += Math.abs(v); } return { mn, mx, m: m / 17 }; }
  const rotorPeq = (c) => { c.fillStyle = '#dc2626'; c.fillRect(-4, -22, 8, 22); c.fillStyle = '#2563eb'; c.fillRect(-4, 0, 8, 22); };
  const rotorGde = (c, dash) => {
    c.fillStyle = '#dc2626'; c.fillRect(-12, -46, 24, 46); c.fillStyle = '#2563eb'; c.fillRect(-12, 0, 24, 46); c.fillStyle = '#fff'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText('N', 0, -30); c.fillText('S', 0, 38); c.textAlign = 'left';
    /* linhas de fluxo N → S por fora */
    c.strokeStyle = 'rgba(250,204,21,.55)'; c.lineWidth = 1; c.setLineDash([4, 4]); c.lineDashOffset = dash;
    for (let k = -1; k <= 1; k += 2) for (let j = 1; j <= 3; j++) { c.beginPath(); c.moveTo(0, -46); c.bezierCurveTo(k * (30 + j * 14), -60, k * (30 + j * 14), 60, 0, 46); c.stroke(); }
    c.setLineDash([]);
  };
  const girado = (g, x, y, R, fase, op, des) => { g.save(); g.translate(x, y); if (borrar(op)) borraoGiro(g, R, fase, op.passo, des); else { g.rotate(fase); des(g); } g.restore(); };
  function rede2D(g, W, H, t, f, op) {
    const fase = TAU * f * t, bor = borrar(op), sq = bor ? senoNoQuadro(fase, op.passo) : null, muito = bor && op.passo > Math.PI, s = muito ? 0 : Math.sin(fase), brilho = sq ? sq.m : Math.abs(s);
    g.fillStyle = '#060b16'; g.fillRect(0, 0, W, H);
    const rot = (txt, x, y, cor, tam, al) => { g.fillStyle = cor || '#e2e8f0'; g.font = (tam || 11) + 'px system-ui'; g.textAlign = al || 'center'; g.fillText(txt, x, y); g.textAlign = 'left'; };
    /* ── cadeia (faixa de cima) ── */
    const yC = 120;
    /* gerador */
    g.fillStyle = '#1e293b'; g.beginPath(); g.arc(46, yC, 30, 0, TAU); g.fill(); g.strokeStyle = '#64748b'; g.lineWidth = 2; g.stroke();
    girado(g, 46, yC, 23, fase, op, rotorPeq);
    rot('gerador', 46, yC + 46, '#cbd5e1'); rot('13,8 kV', 46, yC + 58, '#94a3b8', 10);
    /* transformador elevador */
    const trafo = (x, y, rot1, rot2, k) => { g.fillStyle = '#334155'; g.fillRect(x - 16, y - 22, 32, 44); g.strokeStyle = '#94a3b8'; g.strokeRect(x - 16, y - 22, 32, 44); g.strokeStyle = 'rgba(250,204,21,' + (0.25 + 0.6 * brilho) + ')'; g.lineWidth = 2; g.strokeRect(x - 10, y - 16, 20, 32); g.lineWidth = 1; for (let i = 0; i < k; i++) { g.strokeStyle = '#d97706'; g.beginPath(); g.arc(x - 10, y - 12 + i * 6, 3, 0, TAU); g.stroke(); } for (let i = 0; i < 4; i++) { g.strokeStyle = '#d97706'; g.beginPath(); g.arc(x + 10, y - 10 + i * 6, 3, 0, TAU); g.stroke(); } rot(rot1, x, y + 36, '#cbd5e1', 10); rot(rot2, x, y + 48, '#94a3b8', 9.5); };
    trafo(118, yC, 'elevador', '13,8 → 500 kV', 3);
    /* torres e linha */
    const torre = (x, y) => { g.strokeStyle = '#94a3b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 10, y + 40); g.lineTo(x, y - 30); g.lineTo(x + 10, y + 40); g.moveTo(x - 14, y - 18); g.lineTo(x + 14, y - 18); g.moveTo(x - 10, y - 8); g.lineTo(x + 10, y - 8); g.stroke(); };
    [190, 260, 330].forEach((x) => torre(x, yC));
    g.strokeStyle = '#cbd5e1'; [-18, -8].forEach((dy) => { g.beginPath(); g.moveTo(134, yC - 10); for (let x = 176; x <= 344; x += 70) g.quadraticCurveTo(x - 35, yC + dy + 14, x + 14, yC + dy); g.stroke(); });
    rot('linhas de transmissão (500 kV)', 260, yC - 40, '#cbd5e1', 10);
    trafo(380, yC, 'abaixadora', '500 → 13,8 kV', 4);
    /* distribuição + poste */
    g.strokeStyle = '#cbd5e1'; g.beginPath(); g.moveTo(396, yC - 10); g.lineTo(470, yC - 24); g.stroke();
    g.fillStyle = '#78716c'; g.fillRect(478, yC - 34, 6, 80); g.fillStyle = '#6b7280'; g.fillRect(470, yC - 34, 22, 4);
    g.fillStyle = '#475569'; g.beginPath(); g.ellipse(472, yC - 8, 9, 14, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(250,204,21,' + (0.25 + 0.6 * brilho) + ')'; g.stroke();
    rot('transformador do poste', 480, yC + 58, '#cbd5e1', 9.5); rot('13,8 kV → 127/220 V', 480, yC + 70, '#94a3b8', 9.5);
    /* casa com a TV */
    g.strokeStyle = '#cbd5e1'; g.beginPath(); g.moveTo(482, yC - 30); g.quadraticCurveTo(520, yC - 22, 546, yC - 18); g.stroke();
    g.fillStyle = '#1f2937'; g.fillRect(546, yC - 30, 88, 76); g.fillStyle = '#7f1d1d'; g.beginPath(); g.moveTo(540, yC - 30); g.lineTo(590, yC - 62); g.lineTo(640, yC - 30); g.fill();
    /* [375ª I] "A televisão, que é representada nessa aba, deve apresentar o mesmo que é apresentado na aba 'Varredura'" (era um retângulo azul) */
    g.fillStyle = '#3f2d20'; g.fillRect(550, yC - 25, 80, 63); g.fillStyle = '#0f172a'; g.fillRect(553, yC - 22, 74, 57); if (op.tv) g.drawImage(op.tv, 554, yC - 21, 72, 54); g.fillStyle = '#292018'; g.fillRect(562, yC + 38, 6, 6); g.fillRect(612, yC + 38, 6, 6);
    rot('casa: tomada → TV', 590, yC + 58, '#cbd5e1', 10);
    /* elétrons indo e voltando nos fios (pontos) */
    const desloc = s * 9;
    const caminho = [[76, yC], [102, yC], [134, yC - 10], [176, yC - 4], [246, yC - 4], [316, yC - 4], [364, yC - 10], [396, yC - 10], [470, yC - 24], [482, yC - 30], [530, yC - 21], [546, yC - 18]];
    let tot = 0; const seg = []; for (let i = 1; i < caminho.length; i++) { const a = caminho[i - 1], b = caminho[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, tot, L]); tot += L; }
    g.fillStyle = '#7dd3fc'; for (let d = 6; d < tot; d += 14) { const dd = d + desloc; const sg = seg.find((x) => dd >= x[2] && dd <= x[2] + x[3]); if (!sg) continue; const k = (dd - sg[2]) / sg[3]; const px = sg[0][0] + (sg[1][0] - sg[0][0]) * k, py = sg[0][1] + (sg[1][1] - sg[0][1]) * k;
      if (sq) { const ux = (sg[1][0] - sg[0][0]) / sg[3], uy = (sg[1][1] - sg[0][1]) / sg[3], a = 9 * sq.mn - desloc, b = 9 * sq.mx - desloc; g.strokeStyle = 'rgba(125,211,252,' + Math.max(0.35, 1 - (b - a) / 24) + ')'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + ux * a, py + uy * a); g.lineTo(px + ux * b, py + uy * b); g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1; continue; }
      g.beginPath(); g.arc(px, py, 1.8, 0, TAU); g.fill(); }
    if (muito) rot('⇄ corrente indo e voltando: troca de sentido ' + (2 * f) + ' vezes por segundo (depressa demais para ver)', W / 2, 58, '#fde68a', 12.5);
    else rot('⇄ corrente ' + (s >= 0 ? 'para a casa →' : '← para a usina') + '  (troca de sentido ' + (2 * f) + ' vezes por segundo)', W / 2, 58, s >= 0 ? '#86efac' : '#fca5a5', 12.5);
    /* ── gerador ampliado (embaixo à esquerda) ── */
    const gx = 120, gy = 330, gr = 82;
    g.strokeStyle = '#475569'; g.lineWidth = 10; g.beginPath(); g.arc(gx, gy, gr, 0, TAU); g.stroke(); g.lineWidth = 1;
    /* bobinas do estator (em cima e embaixo) */
    [[0, -1], [0, 1]].forEach(([, k]) => { g.fillStyle = '#b45309'; g.fillRect(gx - 26, gy + k * (gr - 18) - 9, 52, 18); g.fillStyle = '#fde68a'; for (let i = 0; i < 6; i++) g.fillRect(gx - 24 + i * 9, gy + k * (gr - 18) - 9, 2, 18); });
    /* rotor */
    g.save(); g.beginPath(); g.arc(gx, gy, gr - 6, 0, TAU); g.clip(); girado(g, gx, gy, 62, fase, op, (c) => rotorGde(c, -t * 30 * f)); g.restore();
    /* fem induzida na bobina de cima: proporcional a sen(fase) — os elétrons na bobina vão para um lado e para o outro */
    g.fillStyle = muito ? '#fde68a' : s >= 0 ? '#86efac' : '#fca5a5'; const ex = s * 18; if (sq) { g.globalAlpha = 0.7; g.fillRect(gx - 22 + sq.mn * 10.8, gy - gr + 16, 44 + (sq.mx - sq.mn) * 10.8, 4); g.globalAlpha = 1; } else for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(gx - 20 + i * 10 + ex * 0.6, gy - gr + 18, 2.2, 0, TAU); g.fill(); }
    D_seta(g, gx - 30, gy - gr - 6, gx - 30 + 60 * s, gy - gr - 6, s >= 0 ? '#86efac' : '#fca5a5');
    rot('Gerador: o rotor (eletroímã) gira ' + (f === 60 ? '3600' : '3000') + ' rpm (2 polos) — o fluxo corta as espiras', 8, gy + gr + 22, '#cbd5e1', 10, 'left');
    rot('e empurra os elétrons ora para um lado, ora para o outro', 8, gy + gr + 36, '#94a3b8', 10, 'left');
    /* onda */
    const ox = 230, oy = 300, ow = 150, oh = 40;
    g.strokeStyle = '#334155'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + ow, oy); g.stroke();
    g.strokeStyle = '#facc15'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= ow; i++) { const ph = (i / ow) * TAU * 2; g.lineTo(ox + i, oy - Math.sin(ph) * oh); } g.stroke(); g.lineWidth = 1;
    const mx = ox + ((fase % (TAU * 2)) / (TAU * 2)) * ow; if (muito) { g.fillStyle = 'rgba(248,113,113,.18)'; g.fillRect(ox, oy - oh, ow, oh * 2); } else { g.fillStyle = '#f87171'; g.beginPath(); g.arc(mx, oy - Math.sin(fase) * oh, 4, 0, TAU); g.fill(); }
    rot('tensão: ' + (f === 60 ? '60' : '50') + ' ciclos por segundo', ox + ow / 2, oy + oh + 18, '#cbd5e1', 10.5); rot(muito ? (op.passo / TAU).toFixed(1).replace('.', ',') + ' ciclo por quadro da tela' : 'agora: ' + Math.round(s * 100) + '% (' + (s >= 0 ? '+' : '−') + ')', ox + ow / 2, oy + oh + 32, '#94a3b8', 10);
    /* ── visão dos elétrons (embaixo à direita) ── */
    if (op.eletrons !== false) {
      const vx = 400, vy = 236, vw = 228, vh = 150;
      g.fillStyle = '#0b1324'; g.fillRect(vx, vy, vw, vh); g.strokeStyle = '#334155'; g.strokeRect(vx, vy, vw, vh);
      g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip();
      for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) { const x = vx + 14 + i * 22, y = vy + 18 + j * 23; g.fillStyle = '#b45309'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = '#fde68a'; g.font = '8px system-ui'; g.fillText('+', x - 2.5, y + 3); }
      for (let n = 0; n < 34; n++) { const bx = (n * 53.7) % vw, by = (n * 37.3) % vh, jx = Math.sin(t * 7 * 60 + n * 1.7) * 3 * Math.min(1, f * 0.05 + 0.5) , jy = Math.cos(t * 9 * 60 + n * 2.3) * 3; const x = vx + ((bx + s * 16 + jx + vw) % vw), y = vy + ((by + jy + vh) % vh); if (sq) { const a = (sq.mn - s) * 16, b = (sq.mx - s) * 16; g.strokeStyle = 'rgba(125,211,252,.45)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + b, y); g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1; continue; } g.fillStyle = '#7dd3fc'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }
      g.restore();
      D_seta(g, vx + vw / 2, vy - 10, vx + vw / 2 + s * 70, vy - 10, s >= 0 ? '#86efac' : '#fca5a5');
      rot('Visão dos elétrons (fio de cobre ampliado ~10 milhões ×)', W - 6, vy + vh + 14, '#cbd5e1', 9, 'right');
      rot('íons ⊕ parados; elétrons livres vibrando e indo/voltando', W - 6, vy + vh + 28, '#94a3b8', 9, 'right');
      rot('(o "vai e vem" é de micrômetros — a energia viaja pelo campo)', W - 6, vy + vh + 41, '#94a3b8', 9, 'right');
    }
    rot('A TV usa a mesma frequência: ' + f + ' campos por segundo = ' + f + ' Hz da tomada', W / 2, H - 10, '#fde68a', 11.5);
  }
  function D_seta(g, x0, y0, x1, y1, cor) { if (Math.abs(x1 - x0) < 3) return; const a = Math.atan2(y1 - y0, x1 - x0); g.strokeStyle = g.fillStyle = cor; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 8 * Math.cos(a - 0.45), y1 - 8 * Math.sin(a - 0.45)); g.lineTo(x1 - 8 * Math.cos(a + 0.45), y1 - 8 * Math.sin(a + 0.45)); g.fill(); g.lineWidth = 1; }

  /* ═══════════════════════════════ 50/60 Hz — 3D ═══════════════════════════════ */
  function rede3D(palco, st0) {
    const MM = window.Mini3D; if (!MM) return null;
    const P = MM.criar(palco, { fundo: 0x0a1222, alvo: [0, 3, 0], dist: 64 * Math.max(1, 1.75 * (palco.clientHeight || 1) / (palco.clientWidth || 1)), yaw: 0.12, pitch: 0.34 }); if (!P) return null;
    const T = P.T, M = MM.M, g = new T.Group(); P.cena.add(g);
    const chao = new T.Mesh(new T.PlaneGeometry(90, 30), M.mat(T, 0x1f3b26, { roughness: 1 })); chao.rotation.x = -Math.PI / 2; g.add(chao);
    /* usina: gerador (estator com 2 bobinas, rotor = ímã girando) */
    const ger = new T.Group(); ger.position.set(-30, 2.2, 0); g.add(ger);
    const est = new T.Mesh(new T.TorusGeometry(2, 0.35, 12, 40), M.mat(T, 0x475569, { metalness: 0.7 })); ger.add(est);
    [1, -1].forEach((k) => { const b = M.caixa(T, 1.4, 0.5, 0.9, M.mat(T, 0xb45309, { metalness: 0.6 }), 0, k * 1.55, 0); ger.add(b); });
    const rotor = new T.Group(); ger.add(rotor);
    rotor.add(M.caixa(T, 0.6, 1.4, 0.6, M.mat(T, 0xdc2626), 0, 0.7, 0)); rotor.add(M.caixa(T, 0.6, 1.4, 0.6, M.mat(T, 0x2563eb), 0, -0.7, 0));
    const fluxo = new T.Group(); rotor.add(fluxo);
    for (let k = -1; k <= 1; k += 2) for (let j = 1; j <= 3; j++) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; pts.push(new T.Vector3(k * Math.sin(a) * (0.6 + j * 0.35), Math.cos(a) * 1.4, 0)); } fluxo.add(M.linha(T, pts, 0xfacc15, { transparent: true, opacity: 0.7 })); }
    /* [375ª I] giro rápido no 3D: o volume varrido pelo rotor (um tambor) com o borrão do 2D nas duas faces; o ímã some enquanto isso */
    const cvB = document.createElement('canvas'); cvB.width = cvB.height = 256; const gB = cvB.getContext('2d'), texB = new T.CanvasTexture(cvB); if (T.SRGBColorSpace) texB.colorSpace = T.SRGBColorSpace;
    const tambor = new T.Group(); tambor.visible = false; ger.add(tambor); const matB = new T.MeshBasicMaterial({ map: texB, transparent: true, depthWrite: false, side: T.DoubleSide });
    [-0.3, 0.3].forEach((z) => { const d = new T.Mesh(new T.CircleGeometry(1.62, 48), matB); d.position.z = z; tambor.add(d); });
    const lat = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 0.6, 48, 1, true), new T.MeshBasicMaterial({ color: 0x8b3a8f, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide })); lat.rotation.x = Math.PI / 2; tambor.add(lat);
    const casaG = M.caixa(T, 6, 4, 4, M.mat(T, 0x334155), -30, 2, -4.5); g.add(casaG);
    P.rotulo(ger, 'gerador (rotor = eletroímã; o fluxo corta as bobinas)'); P.rotulo(fluxo.children[0], 'fluxo magnético', 'rgba(250,204,21,.9)');
    /* transformador (núcleo em anel + duas bobinas) */
    const trafo = (x, nome) => { const t = new T.Group(); t.position.set(x, 1.6, 0); g.add(t); const nuc = new T.Mesh(new T.TorusGeometry(1.1, 0.22, 8, 4), M.mat(T, 0x64748b, { metalness: 0.7, emissive: 0xfacc15, emissiveIntensity: 0 })); nuc.rotation.z = Math.PI / 4; t.add(nuc); [-1, 1].forEach((k) => { const b = M.cil(T, 0.45, 0.45, 1, M.mat(T, 0xb45309, { metalness: 0.5 }), k * 0.78, 0, 0, 20); t.add(b); }); P.rotulo(t, nome); t.userData.nuc = nuc; return t; };
    const tE = trafo(-22, 'transformador ELEVADOR 13,8 → 500 kV'), tA = trafo(12, 'subestação ABAIXADORA 500 → 13,8 kV');
    /* torres de transmissão + cabos em catenária */
    const torres = [-15, -6, 3].map((x) => { const t = new T.Group(); t.position.set(x, 0, 0); g.add(t); const mt = M.mat(T, 0x94a3b8, { metalness: 0.6 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = M.tubo(T, [[a * 1.2, 0, b * 0.8], [a * 0.3, 9, b * 0.25]], 0.06, mt, 2); t.add(p); }); t.add(M.caixa(T, 5, 0.18, 0.2, mt, 0, 8.4, 0)); t.add(M.caixa(T, 3.4, 0.18, 0.2, mt, 0, 9.6, 0)); return t; });
    P.rotulo(torres[1], 'linhas de transmissão (500 kV)');
    const fios = [];
    const fio = (pts, cor) => { const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))); const l = new T.Mesh(new T.TubeGeometry(curva, 120, 0.05, 6, false), M.mat(T, cor || 0xcbd5e1, { metalness: 0.8 })); g.add(l); fios.push(curva); return curva; };
    [-2.2, 0, 2.2].forEach((dz, i) => { const y = i === 1 ? 9.6 : 8.4, xs = [-22, -15, -6, 3, 12]; const pts = []; xs.forEach((x, j) => { if (j) { const xm = (xs[j - 1] + x) / 2; pts.push([xm, y - 1.2 + (j === 1 || j === 4 ? 1.5 : 0), dz * 0.5]); } pts.push([x, j === 0 || j === 4 ? 2.6 : y, j === 0 || j === 4 ? dz * 0.2 : dz * 0.5]); }); fio(pts); });
    /* distribuição: postes, transformador do poste, ramal até a casa */
    const poste = (x) => { const p = M.cil(T, 0.18, 0.22, 9, M.mat(T, 0x9ca3af, { roughness: 0.9 }), x, 4.5, 2.5, 10); g.add(p); g.add(M.caixa(T, 2.2, 0.15, 0.15, M.mat(T, 0x6b7280), x, 8.6, 2.5)); return p; };
    poste(18); const pT = poste(24);
    const latao = M.cil(T, 0.55, 0.55, 1.4, M.mat(T, 0x475569, { metalness: 0.6, emissive: 0xfacc15, emissiveIntensity: 0 }), 24, 7.4, 3.2, 18); g.add(latao); P.rotulo(latao, 'transformador do poste 13,8 kV → 127/220 V');
    fio([[13, 2.6, 0], [15.5, 7.6, 1.6], [18, 8.6, 2.5], [21, 8.2, 2.5], [24, 8.6, 2.5]]);
    const casa = new T.Group(); casa.position.set(31, 0, 4); g.add(casa);
    casa.add(M.caixa(T, 5, 3.2, 4, M.mat(T, 0xe5e7eb), 0, 1.6, 0)); const tel = new T.Mesh(new T.ConeGeometry(3.8, 1.8, 4), M.mat(T, 0x991b1b)); tel.rotation.y = Math.PI / 4; tel.position.y = 4.1; casa.add(tel);
    /* [375ª I] a TV mostra a mesma imagem da aba Varredura; fica na frente da casa e maior que o real, para dar para ver */
    const tvM = new T.Group(); tvM.position.set(0, 1.55, 2.3); casa.add(tvM); tvM.add(M.caixa(T, 2.9, 2.3, 0.5, M.mat(T, 0x5b4030, { roughness: 0.6 }), 0, 0, 0)); tvM.add(M.caixa(T, 2.5, 1.9, 0.06, M.mat(T, 0x0f172a), 0, 0, 0.26));
    const cvTV = document.createElement('canvas'); cvTV.width = 320; cvTV.height = 240; const texTV = new T.CanvasTexture(cvTV); if (T.SRGBColorSpace) texTV.colorSpace = T.SRGBColorSpace;
    const telaT = new T.Mesh(new T.PlaneGeometry(2.36, 1.77), new T.MeshBasicMaterial({ map: texTV, toneMapped: false })); telaT.position.z = 0.3; tvM.add(telaT); P.rotulo(tel, 'casa: medidor → tomada → TV');
    fio([[24, 7.2, 3.2], [27, 6.0, 3.6], [29, 3.2, 4]]);
    /* elétrons (pontos) indo e voltando ao longo de cada fio */
    const elet = []; fios.forEach((c) => { const L = c.getLength(); for (let d = 0.6; d < L; d += 1.6) { const m = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), M.basico(T, 0x7dd3fc)); g.add(m); m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), c.getTangentAt(d / L)); elet.push({ m, c, u0: d / L, L }); } });
    const api = {
      P,
      atualizar(t, f, op) {
        const fase = TAU * f * t, bor = borrar(op), sq = bor ? senoNoQuadro(fase, op.passo) : null, muito = bor && op.passo > Math.PI, s = muito ? 0 : Math.sin(fase), brilho = sq ? sq.m : Math.abs(s);
        rotor.rotation.z = fase; rotor.visible = !bor; tambor.visible = bor;
        if (bor) { gB.setTransform(1, 0, 0, 1, 0, 0); gB.clearRect(0, 0, 256, 256); gB.setTransform(1.62, 0, 0, 1.62, 128, 128); borraoGiro(gB, 78, -fase + op.passo, op.passo, (c) => { c.save(); c.scale(48.8, 48.8); c.fillStyle = '#dc2626'; c.fillRect(-0.3, -1.4, 0.6, 1.4); c.fillStyle = '#2563eb'; c.fillRect(-0.3, 0, 0.6, 1.4); c.strokeStyle = 'rgba(250,204,21,.7)'; c.lineWidth = 0.03; for (let k = -1; k <= 1; k += 2) for (let j = 1; j <= 3; j++) { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; c.lineTo(k * Math.sin(a) * (0.6 + j * 0.35), -Math.cos(a) * 1.4); } c.stroke(); } c.restore(); }); texB.needsUpdate = true; }
        if (op && op.tv) { cvTV.getContext('2d').drawImage(op.tv, 0, 0); texTV.needsUpdate = true; }
        elet.forEach((e) => { const c0 = sq ? (sq.mn + sq.mx) / 2 : s, u = Math.max(0, Math.min(1, e.u0 + c0 * 0.55 / e.L)); e.c.getPointAt(u, e.m.position); e.m.scale.z = sq ? 1 + (sq.mx - sq.mn) * 0.55 / 0.18 : 1; e.m.material.color.setHex(muito ? 0x7dd3fc : s >= 0 ? 0x86efac : 0xfca5a5); });
        [tE, tA].forEach((x) => { x.userData.nuc.material.emissiveIntensity = 0.15 + 0.6 * brilho; });
        latao.material.emissiveIntensity = 0.1 + 0.5 * brilho;
      },
      destruir() { [texB, texTV].forEach((x) => { try { x.dispose(); } catch (e) { /* ignora */ } }); P.destruir(); },
    };
    void st0; return api;
  }
  window.CRTEstudoExtras = { MASCARAS, tela2D, tela3D, rede2D, rede3D };
})();
