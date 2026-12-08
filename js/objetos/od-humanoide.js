/* =====================================================================================================================
 * js/objetos/od-humanoide.js — [230ª rodada, 12/10/2026] ROBÔ HUMANOIDE ARTICULADO (window.Humanoide).
 *
 * Esqueleto montado em código (sem arquivo .gltf — o app funciona offline/file:///): cada articulação é um THREE.Group com nome único
 * (pelve, tronco, pescoco, cabeca, ombroE/D, cotoveloE/D, maoE/D com dedos, quadrilE/D, joelhoE/D, tornozeloE/D com pés) e as peças
 * presas nele. As animações são AnimationClips de verdade (NumberKeyframeTrack nas rotações/posições das articulações) tocadas por um
 * THREE.AnimationMixer por robô, com transição (crossFade) entre elas:
 *   andar (ciclo de 1 s: quadril ±0,45 rad, joelho dobra na fase de balanço, braços opostos, pelve sobe 2 cm), correr, parado (respiração),
 *   olhar (varredura da cabeça — o "cone de visão"), acenar (braço direito levantado, antebraço balançando), trabalhar (marteladas com o
 *   braço direito e tronco inclinado) e apontar (leitor de placas estendido).
 * Papéis: 'policia' (azul-marinho e branco, visor azul, sinalizador vermelho/azul na cabeça, "POLÍCIA" no peito) e 'operario' (amarelo e
 * cinza, capacete branco, colete laranja refletivo).
 * [233ª] papel 'artista' (atores e músicos do teatro/ópera: sem capacete, colete nem martelo) e opc.cor = cor do figurino.
 * Frente do robô = +x local; lado esquerdo = +z. Altura ≈ 1,85 m.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const _mats = new Map();
  function mats(T, papel, cor) {
    const chave = papel + (cor != null ? ':' + cor : ''); if (_mats.has(chave)) return _mats.get(chave);   /* [233ª] cor do figurino (atores/músicos) */
    const S = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.35 }, o || {}));
    const pol = papel === 'policia';
    const m = {
      corpo: S(cor != null ? cor : pol ? 0x1e293b : papel === 'artista' ? 0x1f2937 : 0xf2b705), painel: S(pol || papel === 'artista' ? 0xe5e7eb : 0x4b5563), junta: S(0x30343a, { metalness: 0.7, roughness: 0.3 }), escuro: S(0x111418),
      visor: new T.MeshStandardMaterial({ color: pol ? 0x60a5fa : 0x22d3ee, emissive: pol ? 0x3b82f6 : 0x06b6d4, emissiveIntensity: 1.4, roughness: 0.2 }),
      verm: new T.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.2 }), azul: new T.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.2 }),
      capacete: S(0xf8fafc, { metalness: 0.1 }), colete: S(0xf97316, { metalness: 0.05, roughness: 0.6 }), faixa: S(0xe5e7eb, { emissive: 0x777777, emissiveIntensity: 0.3 }),
    };
    if (pol && typeof document !== 'undefined') {   /* "POLÍCIA" no peito */
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1e3a8a'; g.font = 'bold 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLÍCIA', 128, 34);
      const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; m.crachá = new T.MeshStandardMaterial({ map: tx, roughness: 0.5 });
    }
    _mats.set(chave, m); return m;
  }
  const _geo = new Map();
  const caixa = (T, w, h, d) => { const k = 'b' + w + ',' + h + ',' + d; if (!_geo.has(k)) _geo.set(k, new T.BoxGeometry(w, h, d)); return _geo.get(k); };
  const cil = (T, r1, r2, h, s) => { const k = 'c' + r1 + ',' + r2 + ',' + h + ',' + (s || 12); if (!_geo.has(k)) _geo.set(k, new T.CylinderGeometry(r1, r2, h, s || 12)); return _geo.get(k); };
  const esf = (T, r) => { const k = 's' + r; if (!_geo.has(k)) _geo.set(k, new T.SphereGeometry(r, 14, 10)); return _geo.get(k); };

  /** Cria o robô. Devolve { g, mixer, acoes, tocar(nome, fade), juntas, malhas, sinalizador(on) }. */
  function criar(T, opc) {
    opc = opc || {}; const papel = opc.papel || 'policia', M = mats(T, papel, opc.cor), malhas = [], J = {};
    const no = (nome, pai, x, y, z) => { const g = new T.Group(); g.name = nome; g.position.set(x || 0, y || 0, z || 0); pai.add(g); J[nome] = g; return g; };
    const peca = (pai, geo, mat, x, y, z, rx, ry, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; pai.add(m); malhas.push(m); return m; };
    const raiz = new T.Group(); raiz.name = 'roboHumanoide';
    const pelve = no('pelve', raiz, 0, 0.95, 0);
    peca(pelve, caixa(T, 0.22, 0.14, 0.34), M.junta, 0, 0, 0);
    const tronco = no('tronco', pelve, 0, 0.1, 0);
    peca(tronco, caixa(T, 0.26, 0.52, 0.44), M.corpo, 0, 0.3, 0);
    peca(tronco, caixa(T, 0.05, 0.32, 0.34), M.painel, 0.13, 0.34, 0);   /* placa do peito */
    if (M['crachá']) peca(tronco, new T.PlaneGeometry(0.28, 0.07), M['crachá'], 0.157, 0.42, 0, 0, Math.PI / 2, 0);
    if (papel === 'operario') { peca(tronco, caixa(T, 0.28, 0.4, 0.46), M.colete, 0, 0.28, 0); [0.2, 0.36].forEach((y) => peca(tronco, caixa(T, 0.285, 0.035, 0.465), M.faixa, 0, y, 0)); }
    peca(tronco, caixa(T, 0.14, 0.3, 0.26), M.escuro, -0.17, 0.32, 0);   /* mochila de bateria */
    const pescoco = no('pescoco', tronco, 0, 0.58, 0);
    peca(pescoco, cil(T, 0.05, 0.06, 0.08, 10), M.junta, 0, 0.03, 0);
    const cabeca = no('cabeca', pescoco, 0, 0.08, 0);
    peca(cabeca, caixa(T, 0.24, 0.22, 0.22), M.corpo, 0, 0.11, 0);
    peca(cabeca, caixa(T, 0.03, 0.06, 0.2), M.visor, 0.122, 0.13, 0);   /* visor (olhos) */
    peca(cabeca, cil(T, 0.012, 0.012, 0.1, 6), M.junta, -0.04, 0.27, 0.07);
    if (papel === 'policia') { peca(cabeca, caixa(T, 0.06, 0.04, 0.07), M.verm, -0.02, 0.24, 0.045); peca(cabeca, caixa(T, 0.06, 0.04, 0.07), M.azul, -0.02, 0.24, -0.045); }
    else if (papel === 'operario') { const cp = peca(cabeca, new T.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.capacete, 0, 0.17, 0); cp.scale.set(1.05, 0.8, 1); peca(cabeca, caixa(T, 0.09, 0.015, 0.3), M.capacete, 0.13, 0.17, 0); }
    /* braços */
    ['E', 'D'].forEach((L) => {
      const sg = L === 'E' ? 1 : -1, ombro = no('ombro' + L, tronco, 0, 0.5, sg * 0.27);
      peca(ombro, esf(T, 0.07), M.junta, 0, 0, 0);
      peca(ombro, caixa(T, 0.1, 0.3, 0.1), M.corpo, 0, -0.17, 0);
      const cot = no('cotovelo' + L, ombro, 0, -0.33, 0);
      peca(cot, esf(T, 0.055), M.junta, 0, 0, 0);
      peca(cot, caixa(T, 0.09, 0.27, 0.09), M.painel, 0, -0.15, 0);
      const mao = no('mao' + L, cot, 0, -0.3, 0);
      peca(mao, caixa(T, 0.07, 0.08, 0.09), M.escuro, 0, -0.04, 0);
      for (let k = 0; k < 4; k++) peca(mao, caixa(T, 0.018, 0.06, 0.016), M.junta, 0.02, -0.11, -0.033 + k * 0.022);   /* dedos */
      peca(mao, caixa(T, 0.018, 0.045, 0.016), M.junta, 0.04, -0.07, sg * 0.045, 0, 0, -0.5);   /* polegar */
      if (L === 'D' && papel === 'policia') peca(mao, caixa(T, 0.05, 0.03, 0.12), M.escuro, 0.03, -0.09, 0);   /* leitor de placas na mão direita */
      if (L === 'D' && papel === 'operario') { peca(mao, cil(T, 0.012, 0.012, 0.32, 6), M.junta, 0.02, -0.12, 0, Math.PI / 2, 0, 0); peca(mao, caixa(T, 0.06, 0.05, 0.1), M.escuro, 0.02, -0.12, 0.17); }   /* martelo */
    });
    /* pernas */
    ['E', 'D'].forEach((L) => {
      const sg = L === 'E' ? 1 : -1, quad = no('quadril' + L, pelve, 0, -0.05, sg * 0.11);
      peca(quad, esf(T, 0.065), M.junta, 0, 0, 0);
      peca(quad, caixa(T, 0.13, 0.38, 0.13), M.corpo, 0, -0.21, 0);
      const joe = no('joelho' + L, quad, 0, -0.42, 0);
      peca(joe, esf(T, 0.06), M.junta, 0, 0, 0);
      peca(joe, caixa(T, 0.11, 0.36, 0.11), M.painel, 0, -0.2, 0);
      const tor = no('tornozelo' + L, joe, 0, -0.41, 0);
      peca(tor, esf(T, 0.045), M.junta, 0, 0, 0);
      peca(tor, caixa(T, 0.26, 0.07, 0.12), M.escuro, 0.05, -0.05, 0);   /* pé */
    });
    raiz.userData.roboHumanoide = true;
    /* clipes de animação (keyframes nas articulações) */
    const N = (alvo, prop, t, v) => new T.NumberKeyframeTrack(alvo + '.' + prop, t, v);
    const t5 = [0, 0.25, 0.5, 0.75, 1];
    const clipAndar = (dur, amp) => new T.AnimationClip('andar' + (amp > 0.5 ? '_rapido' : ''), dur, [
      N('quadrilE', 'rotation[z]', t5.map((x) => x * dur), [amp, 0, -amp, 0, amp]), N('quadrilD', 'rotation[z]', t5.map((x) => x * dur), [-amp, 0, amp, 0, -amp]),
      N('joelhoE', 'rotation[z]', t5.map((x) => x * dur), [-0.15, -0.1, -0.2, -0.75, -0.15]), N('joelhoD', 'rotation[z]', t5.map((x) => x * dur), [-0.2, -0.75, -0.15, -0.1, -0.2]),
      N('tornozeloE', 'rotation[z]', t5.map((x) => x * dur), [0.1, 0.05, -0.15, 0.2, 0.1]), N('tornozeloD', 'rotation[z]', t5.map((x) => x * dur), [-0.15, 0.2, 0.1, 0.05, -0.15]),
      N('ombroE', 'rotation[z]', t5.map((x) => x * dur), [-amp * 0.8, 0, amp * 0.8, 0, -amp * 0.8]), N('ombroD', 'rotation[z]', t5.map((x) => x * dur), [amp * 0.8, 0, -amp * 0.8, 0, amp * 0.8]),
      N('cotoveloE', 'rotation[z]', [0, dur], [0.3, 0.3]), N('cotoveloD', 'rotation[z]', [0, dur], [0.3, 0.3]),
      N('pelve', 'position[y]', t5.map((x) => x * dur), [0.95, 0.975, 0.95, 0.975, 0.95]), N('tronco', 'rotation[y]', t5.map((x) => x * dur), [0.06, 0, -0.06, 0, 0.06]),
    ]);
    const clips = {
      andar: clipAndar(1.0, 0.45), correr: clipAndar(0.6, 0.75),
      parado: new T.AnimationClip('parado', 4, [N('tronco', 'rotation[z]', [0, 2, 4], [0, 0.03, 0]), N('cabeca', 'rotation[y]', [0, 1.5, 2.5, 4], [0, 0.35, -0.2, 0]), N('ombroE', 'rotation[z]', [0, 4], [0.05, 0.05]), N('ombroD', 'rotation[z]', [0, 4], [-0.05, -0.05]), N('cotoveloE', 'rotation[z]', [0, 4], [0.15, 0.15]), N('cotoveloD', 'rotation[z]', [0, 4], [0.15, 0.15])]),
      olhar: new T.AnimationClip('olhar', 3, [N('cabeca', 'rotation[y]', [0, 0.75, 2.25, 3], [0, 0.9, -0.9, 0]), N('pescoco', 'rotation[z]', [0, 1.5, 3], [0, -0.12, 0]), N('ombroD', 'rotation[z]', [0, 3], [0.9, 0.9]), N('cotoveloD', 'rotation[z]', [0, 3], [0.6, 0.6])]),
      acenar: new T.AnimationClip('acenar', 1.6, [N('ombroD', 'rotation[x]', [0, 0.3, 1.3, 1.6], [0, -2.5, -2.5, 0]), N('cotoveloD', 'rotation[x]', [0, 0.4, 0.6, 0.8, 1.0, 1.2, 1.6], [0, -0.5, 0.2, -0.5, 0.2, -0.5, 0]), N('cabeca', 'rotation[z]', [0, 0.8, 1.6], [0, 0.1, 0])]),
      trabalhar: new T.AnimationClip('trabalhar', 0.8, [N('ombroD', 'rotation[z]', [0, 0.35, 0.5, 0.8], [0.4, 1.7, 0.5, 0.4]), N('cotoveloD', 'rotation[z]', [0, 0.35, 0.5, 0.8], [0.8, 1.2, 0.3, 0.8]), N('tronco', 'rotation[z]', [0, 0.8], [-0.25, -0.25]), N('joelhoE', 'rotation[z]', [0, 0.8], [-0.3, -0.3]), N('joelhoD', 'rotation[z]', [0, 0.8], [-0.3, -0.3]), N('quadrilE', 'rotation[z]', [0, 0.8], [0.2, 0.2]), N('quadrilD', 'rotation[z]', [0, 0.8], [0.2, 0.2])]),
      apontar: new T.AnimationClip('apontar', 2, [N('ombroD', 'rotation[z]', [0, 0.3, 2], [0, 1.45, 1.45]), N('cotoveloD', 'rotation[z]', [0, 2], [0.05, 0.05]), N('cabeca', 'rotation[y]', [0, 2], [-0.1, -0.1])]),
    };
    const mixer = new T.AnimationMixer(raiz), acoes = {};
    Object.keys(clips).forEach((k) => { acoes[k] = mixer.clipAction(clips[k]); if (k === 'acenar') { acoes[k].setLoop(T.LoopOnce, 1); acoes[k].clampWhenFinished = false; } });
    let atual = null;
    const tocar = (nome, fade) => { const a = acoes[nome]; if (!a || atual === a) return; a.reset().setEffectiveWeight(1).play(); if (atual) atual.crossFadeTo(a, fade == null ? 0.25 : fade, false); atual = a; R.animacao = nome; };
    const R = { g: raiz, mixer, acoes, tocar, juntas: J, malhas, animacao: null, papel,
      sinalizador(on, t) { if (papel !== 'policia') return; const f = on ? (Math.floor((t || performance.now() / 1000) * 4) % 2) : -1; M.verm.emissiveIntensity = f === 0 ? 2.6 : 0.2; M.azul.emissiveIntensity = f === 1 ? 2.6 : 0.2; },
      dispose() { raiz.parent && raiz.parent.remove(raiz); mixer.stopAllAction(); mixer.uncacheRoot(raiz); } };
    tocar('parado', 0);
    return R;
  }
  window.Humanoide = { criar };
})();
