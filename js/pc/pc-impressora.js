/* js/pc/pc-impressora.js — [155ª rodada, 05/10/2026] Impressoras no mapa: malha 3D, LEDs, visor LCD (firmware), folha animada, painel (window.PrinterUI).
 *
 * Lógica em js/core/PrinterEngine.js (estados, fila, consumíveis, falhas) e js/core/PrintServerManager.js (servidor/filas). Aqui:
 *   - malha por família (laser, laser colorida, tanque de tinta, matricial, térmica de cupom, plotter), com gaveta de papel, tampa, visor e LEDs
 *     (verde = pronta; laranja piscando = imprimindo/aquecendo; vermelho = erro: sem papel, sem toner, atolamento, sem rede);
 *   - visor LCD = CanvasTexture desenhada pelo firmware (js/os-simulators/system-printer/script.js); clique no visor troca de tela;
 *   - a folha sai da impressora numa animação (textura de canvas sendo "impressa" à medida que sai) e, ao terminar, vira um objeto "Folha de papel"
 *     de verdade na bandeja de saída, com o texto impresso (dá para pegar, ler e editar como qualquer folha do app);
 *   - atolamento: a folha fica presa no meio, LED vermelho piscando; "Remover papel atolado" (painel, clique na tampa ou script) libera a fila.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, PE = () => window.PrinterEngine;
  const mkF = (T, wf, cw) => (cor, ex) => { if (wf) return new T.MeshBasicMaterial({ color: cw, wireframe: true }); const e = Object.assign({ color: cor }, ex || {}); return new T.MeshLambertMaterial(e); };
  const cx = (T, mk, w, h, d, cor, ex) => new T.Mesh(new T.BoxGeometry(w, h, d), mk(cor, ex));
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Caminho da folha (local): entrada (escondida dentro do corpo) → saída (bandeja). Também a posição de repouso das folhas impressas. */
  function caminho(f) {
    const [W, D, H] = f.dim;
    // [160ª] saída "interna" (multifuncionais laser: a folha sai no vão entre o motor e o scanner) e saída frontal baixa das jato de tinta/tanque
    if (f.saida === 'interna') { const yI = H * (f.forma === 'mfp_piso' ? 0.745 : f.forma === 'laser_mfp' ? 0.615 : 0.592); return { a: [0, yI, -D * 0.28], b: [0, yI + 0.004, D * 0.14], deita: true, w: 0.21, l: 0.297, bandeja: [0, yI + 0.002, D * 0.02] }; }
    if (f.saida === 'frente' && (f.forma === 'jato' || f.forma === 'tanque')) { const yO = H * 0.3; return { a: [0, yO, -D * 0.1], b: [0, yO + 0.004, D / 2 + 0.12], deita: true, w: 0.21, l: 0.297, bandeja: [0, yO, D / 2 + 0.1] }; }
    if (f.saida === 'frente') return { a: [0, H * 0.32, -D * 0.1], b: [0, H * 0.32 + 0.004, D / 2 + (f.plotter ? 0.25 : 0.12)], deita: true, w: f.plotter ? 0.61 : 0.21, l: f.plotter ? 0.84 : 0.297, bandeja: [0, H * 0.32, D / 2 + 0.1] };
    if (f.saida === 'traseira') return { a: [0, H * 0.7, D * 0.1], b: [0, H + 0.12, -D * 0.4], deita: false, w: 0.24, l: 0.28, bandeja: null };
    if (f.saida === 'cupom') return { a: [0, H - 0.04, D * 0.15], b: [0, H + 0.07, D * 0.28], deita: false, w: 0.08, l: 0.12, bandeja: null };
    return { a: [0, H - 0.03, -D * 0.32], b: [0, H + 0.006, D * 0.12], deita: true, w: 0.21, l: 0.297, bandeja: [0, H + 0.004, -D * 0.02] };
  }

  /** [160ª] Corpo das impressoras por FORMA (modelos reais). Origem no centro da base; frente = +z. Devolve a pose do painel. */
  function corpoForma(T, mk, f, add, g, wf) {
    const [W, D, H] = f.dim, cor = f.cor, topo = f.corTopo != null ? f.corTopo : 0x34373c, escuro = 0x1c1e22, cinza = 0x4a4e55;
    const B = (w, h, d, c, x, y, z, parte, ex) => add(at(cx(T, mk, w, h, d, c, ex), x, y, z), parte);
    const vidroScanner = (y, w, d) => B(w, 0.002, d, 0x2a3440, 0, y, 0, null, { transparent: true, opacity: 0.85 });
    const gaveta = (y0, h, w) => { B(w || W * 0.9, h, 0.018, cor, 0, y0 + h / 2, D / 2 + 0.002, 'bandeja'); B((w || W * 0.9) * 0.3, 0.008, 0.012, 0x6b7078, 0, y0 + h * 0.6, D / 2 + 0.016, 'bandeja'); B((w || W * 0.9) * 0.08, h * 0.5, 0.003, 0x9aa0a8, (w || W * 0.9) * 0.4, y0 + h * 0.5, D / 2 + 0.012); };   // gaveta + puxador + indicador de papel
    const adf = (y0, prof, alturaAdf) => {   // alimentador automático de originais: corpo atrás + bandeja de entrada inclinada com papel
      B(W * 0.94, alturaAdf * 0.55, prof, topo, 0, y0 + alturaAdf * 0.275, -D / 2 + prof / 2 + 0.005, 'tampa');
      const tr = add(at(cx(T, mk, W * 0.62, 0.004, D * 0.42, topo), -W * 0.05, y0 + alturaAdf * 0.62, D * 0.02), 'tampa'); tr.rotation.x = 0.12;
      const pp = add(at(cx(T, mk, W * 0.5, 0.006, D * 0.3, 0xf7f7f4), -W * 0.05, y0 + alturaAdf * 0.66, D * 0.0)); pp.rotation.x = 0.12;
      B(W * 0.6, 0.003, D * 0.36, 0x2b2e33, -W * 0.05, y0 + 0.004, D * 0.06);   // saída de originais
    };
    const painelToque = (pol) => { const dg = (pol || 4.3) * 0.0254; return { pw: dg * 0.87, ph: dg * 0.49, toque: true, moldura: 0.014 }; };
    if (f.forma === 'mfp' || f.forma === 'mfp_piso') {
      const piso = f.forma === 'mfp_piso', yM = piso ? H * 0.4 : 0, yE = piso ? H * 0.74 : H * 0.58, yS = piso ? H * 0.82 : H * 0.7, yS2 = piso ? H * 0.9 : H * 0.86;
      if (piso) {   // gabinete/estante de piso com gavetas (e rodízios)
        if (f.rodizios) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const r = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.018, 14), mk(0x1a1a1a)); r.rotation.z = Math.PI / 2; r.position.set(sx * (W / 2 - 0.05), 0.022, sz * (D / 2 - 0.06)); add(r); });
        const y0 = f.rodizios ? 0.045 : 0.01;
        B(W, yM - y0, D * 0.96, f.estante ? 0x55595f : cor, 0, y0 + (yM - y0) / 2, -D * 0.02, 'corpo');
        const nG = Math.max(1, f.gavetas || 2), hG = Math.min(0.13, (yM - y0) / (nG + (f.estante ? 1.6 : 0.2)));
        for (let i = 0; i < nG; i++) gaveta(yM - (i + 1) * (hG + 0.006), hG, W * 0.92);
        if (f.estante) B(W * 0.86, 0.012, D * 0.8, 0x3a3d42, 0, y0 + 0.08, 0);   // prateleira da estante
      }
      B(W, yE - yM, D, cor, 0, (yE + yM) / 2, 0, 'corpo');   // motor (toner, fusor, cilindros)
      if (!piso) { gaveta(H * 0.03, H * 0.17); if (f.mp) B(W * 0.7, H * 0.16, 0.006, cor === 0x3a3c40 ? 0x2c2f35 : 0xf7f7f6, 0, H * 0.32, D / 2 + 0.002, 'tampa'); }
      else B(W * 0.75, (yE - yM) * 0.55, 0.006, 0xf6f6f4, -W * 0.05, yM + (yE - yM) * 0.5, D / 2 + 0.002, 'tampa');   // porta frontal (toners)
      B(W * 0.012, (yE - yM) * 0.5, 0.004, 0x9aa0a8, W * 0.4, yM + (yE - yM) * 0.5, D / 2 + 0.006);
      // vão de saída (folhas impressas): coluna à esquerda + parede do fundo + bandeja escura
      B(W * 0.16, yS - yE, D, cor, -W / 2 + W * 0.08, (yE + yS) / 2, 0, 'corpo');
      B(W * 0.84, yS - yE, D * 0.32, cor, W * 0.08, (yE + yS) / 2, -D / 2 + D * 0.16, 'corpo');
      B(W * 0.8, 0.004, D * 0.66, 0x2a2c31, W * 0.06, yE + 0.003, D * 0.16, 'bandeja');
      // scanner (vidro) + ADF
      B(W, yS2 - yS, D, topo === 0x34373c || topo === 0x2a2c30 ? cor : cor, 0, (yS + yS2) / 2, 0, 'corpo');
      B(W + 0.002, 0.008, D * 0.995, topo, 0, yS2 - 0.0035, 0);   // faixa escura do scanner — [252ª] 1 mm mais larga e 0,5 mm mais alta que o scanner (antes: topo e laterais no mesmo plano → z-fighting)
      if (f.adf) adf(yS2, D * 0.55, H - yS2); else B(W * 0.98, 0.02, D * 0.98, topo, 0, yS2 + 0.01, 0, 'tampa');
      if (piso) {   // bandeja manual (bypass) dobrada na lateral direita + bandeja offset à esquerda
        B(0.006, 0.08, D * 0.5, 0xe2e3e4, W / 2 + 0.004, yM + (yE - yM) * 0.55, 0, 'bandeja');
        const of = add(at(cx(T, mk, 0.16, 0.004, D * 0.5, 0x3a3d42), -W / 2 - 0.08, yE - 0.04, 0), 'bandeja'); of.rotation.z = -0.18;
      }
      if (f.colorida) ['#0f9bd7', '#d12d8f', '#f2d21a', '#111111'].forEach((c, i) => B(0.012, 0.012, 0.002, parseInt(c.slice(1), 16), -W * 0.38 + i * 0.018, yM + (yE - yM) * 0.85, D / 2 + 0.003));
      // painel de toque à frente (inclinado). Piso: num braço saindo da frente, do lado direito
      const tp = f.painel && f.painel.tipo === 'toque' ? painelToque(f.painel.pol) : { pw: 0.07, ph: 0.03 };
      if (piso) { B(0.03, 0.03, 0.12, cinza, W * 0.28, yS - 0.01, D / 2 + 0.04); return Object.assign(tp, { x: W * 0.28, y: yS + 0.02, z: D / 2 + 0.11, rx: -0.95 }); }
      return Object.assign(tp, { x: W * (tp.pw > 0.14 ? 0 : 0.22), y: (yE + yS) / 2 + 0.01, z: D / 2 + 0.03, rx: -1.0 });
    }
    if (f.forma === 'jato' || f.forma === 'tanque') {
      const tanque = f.forma === 'tanque', yC = H * (f.adf ? 0.6 : 0.72), yAdf = H * 0.8;
      B(W, yC, D, cor, 0, yC / 2, 0, 'corpo');
      B(W * 0.99, (f.adf ? yAdf : H) - yC, D * 0.99, f.adf ? cor : topo, 0, yC + ((f.adf ? yAdf : H) - yC) / 2, 0, f.adf ? 'corpo' : 'tampa');   // scanner (tampa)
      if (f.adf) adf(yAdf, D * 0.6, H - yAdf);
      // fenda de saída na frente + bandeja/extensor
      B(W * 0.62, H * 0.06, 0.006, 0x0e0f11, 0, H * 0.3, D / 2 + 0.001);
      B(W * 0.6, 0.004, 0.16, 0x2b2e33, 0, H * 0.3 - 0.012, D / 2 + 0.08, 'bandeja');
      B(W * 0.62, H * 0.22, 0.004, cor === 0x1f2125 || cor === 0x1c1d20 ? 0x2a2c31 : 0xf3f4f5, 0, H * 0.5, D / 2 + 0.002, 'tampa');   // porta de acesso aos cartuchos/cabeça
      if (f.entrada === 'gaveta') gaveta(H * 0.02, H * 0.18);
      else {   // bandeja de entrada traseira (vertical, inclinada para trás) com papel
        const bt = add(at(cx(T, mk, W * 0.6, 0.12, 0.004, topo), 0, H + 0.04, -D / 2 + 0.02), 'bandeja'); bt.rotation.x = -0.25;
        const pp = add(at(cx(T, mk, W * 0.5, 0.1, 0.004, 0xf7f7f4), 0, H + 0.035, -D / 2 + 0.027)); pp.rotation.x = -0.25;
      }
      if (tanque) {   // tanques de tinta com janela de nível (K, C, M, Y)
        const cores = [0x111111, 0x0f9bd7, 0xd12d8f, 0xf2d21a];
        if (f.tanquesPos === 'direita') {   // bloco de tanques integrado na frente, à direita 
          B(W * 0.2, H * 0.62, 0.012, 0x15171a, W / 2 - W * 0.1, H * 0.31, D / 2 + 0.004);
          cores.forEach((c, i) => { B(W * 0.035, H * 0.42, 0.004, 0xd8e4ee, W / 2 - W * 0.18 + i * W * 0.045, H * 0.32, D / 2 + 0.011, null, { transparent: true, opacity: 0.55 }); B(W * 0.028, H * 0.28, 0.002, c, W / 2 - W * 0.18 + i * W * 0.045, H * 0.25, D / 2 + 0.0105); });   /* [252ª] tinta por TRÁS da janela (antes as frentes ficavam a 0,5 mm → z-fighting de longe) */
        } else {   // preto à esquerda, cores à direita (janelas na frente)
          cores.forEach((c, i) => { const x = i === 0 ? -W * 0.38 : W * 0.24 + (i - 1) * W * 0.07; B(W * 0.05, H * 0.28, 0.004, 0xd8e4ee, x, H * 0.24, D / 2 + 0.004, null, { transparent: true, opacity: 0.55 }); B(W * 0.04, H * 0.18, 0.002, c, x, H * 0.2, D / 2 + 0.0035); });   /* [252ª] tinta por trás da janela */
        }
      }
      const pt = f.painel || {};
      if (pt.tipo === 'toque') return Object.assign(painelToque(pt.pol), { x: W * 0.28, y: yC - 0.012, z: D / 2 + 0.02, rx: -0.9 });
      if (pt.tipo === 'botoes') return { pw: 0.08, ph: 0.02, semVisor: true, x: -W * 0.22, y: yC - 0.005, z: D / 2 + 0.006, rx: -1.35 };
      return { pw: pt.tipo === 'lcd' ? 0.03 : 0.04, ph: pt.tipo === 'lcd' ? 0.022 : 0.02, x: -W * 0.28, y: yC - 0.008, z: D / 2 + 0.008, rx: -1.2, moldura: 0.008 };
    }
    if (f.forma === 'laser_mfp') {   // laser compacta com scanner (modelo M14)
      const yE = H * 0.6, yS = H * 0.72;
      B(W, yE, D, cor, 0, yE / 2, 0, 'corpo');
      B(W * 0.86, H * 0.36, 0.008, cor === 0xf1f1f0 ? 0xe6e6e5 : cor, 0, H * 0.22, D / 2 + 0.003, 'bandeja');   // tampa da bandeja de entrada
      B(W * 0.14, yS - yE, D, cor, -W / 2 + W * 0.07, (yE + yS) / 2, 0, 'corpo'); B(W * 0.86, yS - yE, D * 0.35, cor, W * 0.07, (yE + yS) / 2, -D / 2 + D * 0.175, 'corpo');
      B(W * 0.8, 0.004, D * 0.62, 0x2a2c31, W * 0.06, yE + 0.003, D * 0.18, 'bandeja');
      B(W, H - yS, D, topo, 0, (yS + H) / 2, 0, 'tampa');   // scanner escuro
      return { pw: 0.09, ph: 0.02, semVisor: true, x: W * 0.2, y: H - 0.004, z: D / 2 - 0.015, rx: -0.2 };
    }
    // laser_simples: só imprime (modelo L23): topo com bandeja de saída rebaixada, gaveta frontal, fenda manual, visor de 1 linha
    B(W, H * 0.94, D, cor, 0, H * 0.47, 0, 'corpo');
    const rb = add(at(cx(T, mk, W * 0.66, 0.004, D * 0.62, 0x1e2024), 0, H * 0.9, -D * 0.06), 'bandeja'); rb.rotation.x = 0.06;
    B(W, H * 0.06, D * 0.25, cor, 0, H * 0.97, D / 2 - D * 0.125, 'corpo');
    gaveta(H * 0.03, H * 0.3, W * 0.88); B(W * 0.5, 0.004, 0.006, 0x0e0f11, 0, H * 0.4, D / 2 + 0.001);
    return { pw: 0.045, ph: 0.012, linha: true, x: W * 0.3, y: H + 0.001, z: D / 2 - 0.035, rx: -0.15, moldura: 0.01 };
  }

  function construir(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw), f = PE().familia(obj), [W, D, H] = f.dim;
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = objAnguloToRotY(obj.angulo);
    const add = (m, parte) => { if (parte) m.userData.impParte = parte; g.add(m); return m; };
    const cor = f.cor, escuro = 0x1f2125;
    const rt = { obj, grupo: g, leds: {}, lcd: null, folha: null, tela: 0 };
    let pcfg = null;
    if (f.forma) pcfg = corpoForma(T, mk, f, add, g, wf);   // [160ª] modelos do catálogo
    else if (f.plotter) {   // pés + corpo alongado + rolo + cesto
      [-1, 1].forEach((s) => { add(at(cx(T, mk, 0.05, 0.62, 0.05, escuro), s * (W / 2 - 0.06), 0.31, 0)); add(at(cx(T, mk, 0.05, 0.03, D, escuro), s * (W / 2 - 0.06), 0.03, 0)); });
      const corpo = add(at(cx(T, mk, W, 0.25, D * 0.55, cor), 0, 0.62 + 0.125, 0), 'corpo');
      const rolo = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, W * 0.62, 20), mk(0xf2f2f2)); rolo.rotation.z = Math.PI / 2; rolo.position.set(0, 0.62 + 0.2, -D * 0.2); add(rolo, 'bandeja');
      add(at(cx(T, mk, W * 0.8, 0.004, 0.3, 0x111111, { transparent: true, opacity: 0.6 }), 0, 0.35, D * 0.32));
      void corpo;
    } else {
      add(at(cx(T, mk, W, H * 0.92, D, cor), 0, H * 0.46, 0), 'corpo');
      add(at(cx(T, mk, W * 0.98, H * 0.08, D * 0.98, f.tanques ? 0x3a3d44 : cor), 0, H * 0.96, 0), f.tanques ? 'tampa' : 'corpo');   // tampa do scanner / topo
      // gaveta (cassete) de papel na frente embaixo
      if (!f.termica && f.saida !== 'traseira') { add(at(cx(T, mk, W * 0.86, H * 0.18, 0.02, cor === 0xe8e9eb || cor === 0xf1f2f4 ? 0xdcdee2 : 0x34373e), 0, H * 0.12, D / 2 + 0.008), 'bandeja'); add(at(cx(T, mk, W * 0.25, 0.012, 0.012, 0x777c85), 0, H * 0.12, D / 2 + 0.022), 'bandeja'); }
      // tampa frontal de acesso (atolamento)
      if (!f.termica) add(at(cx(T, mk, W * 0.7, H * 0.4, 0.006, cor === escuro ? 0x2c2f35 : 0xf6f7f8), -W * 0.05, H * 0.55, D / 2 + 0.003), 'tampa');
      if (f.saida === 'topo') add(at(cx(T, mk, W * 0.62, 0.004, D * 0.5, 0x2a2c31), 0, H + 0.001, -D * 0.06));   // bandeja de saída no topo
      if (f.saida === 'frente') add(at(cx(T, mk, W * 0.7, 0.004, 0.2, 0x2a2c31), 0, H * 0.32 - 0.004, D / 2 + 0.1), 'bandeja');
      if (f.tanques) ['#0f9bd7', '#d12d8f', '#f2d21a', '#111111'].forEach((c, i) => { add(at(cx(T, mk, 0.022, H * 0.62, 0.06, 0xdfe6ee, { transparent: true, opacity: 0.35 }), W / 2 + 0.012, H * 0.42, -D * 0.3 + i * 0.065)); const lv = cx(T, mk, 0.016, H * 0.5, 0.05, parseInt(c.slice(1), 16)); lv.position.set(W / 2 + 0.012, H * 0.12 + H * 0.25, -D * 0.3 + i * 0.065); lv.userData.tinta = i; add(lv); });
      if (f.saida === 'traseira') { add(at(cx(T, mk, W * 0.85, 0.12, 0.2, 0xf4f1e6), 0, 0.06, -D / 2 - 0.12)); for (let i = 0; i < 8; i++) add(at(cx(T, mk, W * 0.85 + 0.002, 0.0015, 0.202, 0x9fd5a0), 0, 0.012 + i * 0.015, -D / 2 - 0.12));   /* [252ª] listras 1 mm para fora da pilha (antes: laterais no mesmo plano → z-fighting) */ [-1, 1].forEach((s) => { const kb = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.02, 16), mk(0x222222)); kb.rotation.z = Math.PI / 2; kb.position.set(s * (W / 2 + 0.01), H * 0.6, 0); add(kb); }); }
      if (f.termica) { add(at(cx(T, mk, W * 0.9, 0.006, D * 0.5, 0x2c2f35), 0, H + 0.001, D * 0.1), 'tampa'); add(at(cx(T, mk, W * 0.7, 0.004, 0.006, 0x888888), 0, H + 0.004, D * 0.3)); }
      if (f.colorida && !f.tanques) ['#0f9bd7', '#d12d8f', '#f2d21a', '#111111'].forEach((c, i) => add(at(cx(T, mk, 0.012, 0.012, 0.002, parseInt(c.slice(1), 16)), -W * 0.35 + i * 0.018, H * 0.83, D / 2 + 0.002)));
    }
    // painel: visor LCD (CanvasTexture do firmware), LEDs e botão POWER
    const yP = f.plotter ? 0.62 + 0.25 : H, painel = new T.Group(); g.add(painel);
    if (pcfg) { painel.position.set(pcfg.x, pcfg.y, pcfg.z); painel.rotation.x = pcfg.rx; } else { painel.position.set(f.termica ? 0 : W * 0.3, yP + 0.002, f.plotter ? D * 0.12 : D * 0.36); painel.rotation.x = f.termica ? 0 : -0.35; }
    const pw = pcfg ? pcfg.pw : f.termica ? 0.05 : 0.09, ph = pcfg ? pcfg.ph : f.termica ? 0.025 : 0.045, semVisor = f.termica || (pcfg && pcfg.semVisor);
    if (pcfg && pcfg.moldura) painel.add(at(cx(T, mk, pw + pcfg.moldura + 0.002, 0.006, ph + pcfg.moldura + 0.002, 0x1a1c20), 0, -0.0035, 0));   // [252ª] moldura abaixo do fundo do visor (antes: topos no mesmo plano e, com moldura de 1 cm, as laterais também → z-fighting)
    if (pcfg && pcfg.semVisor) {   // só botões e LEDs (modelos T32 e M14): fileira de botões
      for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.003, 12), mk(0x55595f)); b.position.set(-pw / 2 + 0.012 + i * 0.016, 0.0015, 0.004); painel.add(b); }
    }
    if (!semVisor) { const cv = document.createElement('canvas'); cv.width = pcfg && pcfg.toque && pw > 0.09 ? 512 : 256; cv.height = Math.round(cv.width * Math.min(0.6, ph / pw)); if (pcfg && pcfg.linha) cv.height = Math.round(cv.width * 0.25); const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; const lcd = new T.Mesh(new T.PlaneGeometry(pw, ph), wf ? mk(0) : new T.MeshBasicMaterial({ map: tex, toneMapped: false })); lcd.rotation.x = -Math.PI / 2; lcd.position.set(0, 0.0018, 0);   /* [252ª] 0,8 mm acima do fundo (antes 0,2 mm: o visor piscava com o fundo) */ lcd.userData.impParte = 'lcd'; painel.add(lcd); rt.lcdMesh = lcd; rt.lcd = { cv, ctx: cv.getContext('2d'), tex, sig: '' }; painel.add(at(cx(T, mk, pw + 0.01, 0.002, ph + 0.01, 0x15171a), 0, 0, 0)); }
    if (!rt.lcdMesh) { const pl = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ visible: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.001, 0); painel.add(pl); rt.lcdMesh = pl; }   // [156ª] térmica: "tela" virtual para o Acessar a impressora
    [['verde', 0x1db954], ['laranja', 0xff9800], ['vermelho', 0xff2a2a]].forEach(([k, c], i) => { const l = new T.Mesh(new T.SphereGeometry(0.0035, 10, 8), mk(0x222222, { emissive: 0x000000 })); l.position.set((f.termica ? -0.02 : -pw / 2 - 0.012) + (f.termica ? i * 0.01 : 0), 0.003, f.termica ? 0.02 : -ph / 2 + i * 0.012); if (pcfg && pcfg.semVisor) l.position.set(pw / 2 - 0.03 + i * 0.01, 0.003, -0.006); l.userData.cor = c; l.userData.impParte = 'lcd'; painel.add(l); rt.leds[k] = l; });
    const bt = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.004, 16), mk(0x30343a)); bt.position.set(f.termica ? 0.02 : pw / 2 + 0.012, 0.002, f.termica ? 0.02 : ph / 2 - 0.004); bt.userData.impParte = 'power'; painel.add(bt);
    // portas traseiras
    PE().portas(obj).forEach((pt) => { const m = cx(T, mk, pt.tipo === 'ac' ? 0.026 : pt.tipo === 'rj45' ? 0.016 : 0.012, pt.tipo === 'ac' ? 0.02 : pt.tipo === 'rj45' ? 0.014 : 0.011, 0.006, pt.tipo === 'rj45' ? 0xb0b4ba : 0x111111); m.position.set(pt.local[0], pt.local[1] + (f.plotter ? 0.62 : 0), pt.local[2] + 0.002); m.userData.impParte = 'porta:' + pt.id; g.add(m); });
    // folha em movimento (escondida até imprimir)
    const cam = caminho(f), cvF = document.createElement('canvas'); cvF.width = 256; cvF.height = Math.round(256 * cam.l / cam.w); const texF = new T.CanvasTexture(cvF);
    const folha = new T.Mesh(new T.PlaneGeometry(cam.w, cam.l), wf ? mk(0) : new T.MeshLambertMaterial({ map: texF, side: T.DoubleSide })); folha.visible = false; g.add(folha);
    rt.folha = { mesh: folha, cv: cvF, ctx: cvF.getContext('2d'), tex: texF, cam, sig: '' }; rt.yBase = f.plotter ? 0 : 0;
    engine._group.add(g);
    const hT = f.plotter ? 0.9 : H + (pcfg && pcfg.extraTopo ? pcfg.extraTopo : 0), pos = { x: obj.x, y: g.position.y + hT / 2, z: obj.y };
    const pick = { id: obj.id, type: 'object', pos, center: pos, radius: Math.max(W, D, hT) * 0.6, ref: obj, obb: { half: { x: W / 2, y: hT / 2, z: D / 2 }, rotY: g.rotation.y, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; if (m !== folha) engine._pickMeshes.push(m); } });
    if (!engine._impRT) engine._impRT = new Map(); engine._impRT.set(obj.id, rt);
    return rt;
  }

  function pintarFolha(rt, texto, prog, atolada) {
    const F = rt.folha, c = F.ctx, W = F.cv.width, H = F.cv.height;
    c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#16181c'; c.font = '9px monospace';
    const linhas = String(texto || '').split('\n').slice(0, 60), lim = Math.floor(H * prog);
    linhas.forEach((l, i) => { const y = 14 + i * 11; if (y < lim) c.fillText(l.slice(0, 42), 12, y); });
    if (atolada) { c.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, H * 0.4 + i * 9); c.lineTo(W, H * 0.45 + i * 7); c.stroke(); } }
    F.tex.needsUpdate = true;
  }

  const PrinterUI = {
    construir,
    rtDe(id) { const e = window.View3D && View3D._engine; return e && e._impRT ? e._impRT.get(id) : null; },
    /** Por quadro: LEDs (laranja pisca imprimindo/aquecendo; vermelho pisca no atolamento), visor e folha animada. */
    tick(view) {
      const eng = view && view._engine; if (!eng || !eng._impRT) return;
      const t = performance.now();
      eng._impRT.forEach((rt, id) => {
        if (!rt.grupo.parent) { eng._impRT.delete(id); return; }
        const o = rt.obj, r = PE().rt[o.id] || {}, d = PE().dados(o), f = PE().familia(o), led = PE().led(o), pisca = ((t / 380) | 0) % 2 === 0;
        Object.keys(rt.leds).forEach((k) => { const m = rt.leds[k], e = m.material && m.material.emissive; if (!e) return; const on = led === k && (k === 'verde' || pisca || (k === 'vermelho' && !d.atolada)); e.setHex(on ? m.userData.cor : 0x000000); });
        // visor (≈4×/s)
        if (rt.lcd && window.PrinterFirmware) {
          const pend = d.fila.filter((j) => j.status === 'na fila' || j.status === 'retido' || j.status === 'imprimindo').length, job = r.pag && d.fila.find((j) => j.id === r.pag.jobId);
          const info = { fase: r.fase, erro: r.erro, status: PE().status(o), ip: d.ip, mascara: d.mascara, gateway: d.gateway, conexao: d.conexao, papel: d.papel, bandeja: f.bandeja, toner: d.toner, consumivel: f.consumivel, contador: d.contador, fila: pend, nome: o.nome || f.rotulo, tela: PrinterFirmware.TELAS[rt.tela % PrinterFirmware.TELAS.length], dt: t - (r.t0 || t), aquecMs: f.aquecimentoS * 1000, link: d.conexao === 'usb' || (window.NetworkManager && NetworkManager.estado(view._map, o).link), servidor: ((view._map.impressao && view._map.impressao.filas) || []).filter((q) => q.impressoras.indexOf(o.id) >= 0).map((q) => q.nome).join(', '), pagina: r.pag ? { n: r.pag.n, de: job ? job.paginas : r.pag.n, prog: (t - r.pag.t0) / r.pag.dur } : null };
          const sig = [info.fase, info.erro, info.status, info.tela, info.papel, info.toner, pend, Math.floor(t / 250)].join('|');
          if (sig !== rt.lcd.sig) { rt.lcd.sig = sig; PrinterFirmware.pintar(rt.lcd.ctx, rt.lcd.cv.width, rt.lcd.cv.height, info); rt.lcd.tex.needsUpdate = true; }
        }
        // folha em movimento / presa
        const F = rt.folha, cam = F.cam; let prog = null, atol = false, job = null;
        if (r.fase === 'imprimindo' && r.pag) { prog = Math.min(1, (t - r.pag.t0) / r.pag.dur); job = d.fila.find((j) => j.id === r.pag.jobId); }
        else if (d.atolada) { prog = d.atolada.prog || 0.45; atol = true; job = d.fila.find((j) => j.id === d.atolada.jobId); }
        if (prog == null) { F.mesh.visible = false; return; }
        F.mesh.visible = true;
        const a = cam.a, b = cam.b, p = Math.min(1, prog * 1.05), yb = f.plotter ? 0.62 : 0;
        F.mesh.position.set(a[0] + (b[0] - a[0]) * p, yb + a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p);
        if (cam.deita) { F.mesh.rotation.set(-Math.PI / 2 + (1 - p) * 0.25, 0, 0); } else F.mesh.rotation.set(f.saida === 'traseira' ? 0.35 : -0.2, 0, 0);
        if (atol) { F.mesh.rotation.z = 0.18; F.mesh.rotation.x += 0.12; }
        const pg = job ? String(job.texto || '').split('\n').slice(((r.pag ? r.pag.n : (d.atolada && d.atolada.pagina) || 1) - 1) * 50).slice(0, 50).join('\n') : '';
        const sig = (job ? job.id : '') + '|' + Math.floor(prog * 20) + '|' + atol;
        if (sig !== F.sig) { F.sig = sig; pintarFolha(rt, (job ? '[' + job.titulo + ']\n\n' : '') + pg, prog, atol); }
      });
    },
    /** Página concluída: vira um objeto "Folha de papel" na bandeja de saída (impressoras A4). */
    saidaFolha(o, job, n) {
      const f = PE().familia(o), cam = caminho(f); if (!cam.bandeja) return;
      const linhas = String(job.texto || '').split('\n'), pagina = linhas.slice((n - 1) * 50, n * 50).join('\n');
      const a = -(o.angulo || 0), c = Math.cos(a), s = Math.sin(a), [lx, ly, lz] = cam.bandeja;
      const map = (window.View3D && View3D._map && View3D._container && View3D._container.offsetParent) ? View3D._map : S().mapaAtivo();
      const x = o.x + lx * c + lz * s, z = o.y - lx * s + lz * c, alt = map.alturaPiso || 2.8;
      const pilha = (map.objects || []).filter((q) => q.tipo === 'folha-papel' && Math.hypot(q.x - x, q.y - z) < 0.06).length;
      const dados = { tipo: 'folha-papel', x, y: z, piso: o.piso || 0, elevacao: (+o.elevacao || 0) + ly + 0.001 + pilha * 0.0022, angulo: o.angulo || 0, texto: (n === 1 ? job.titulo.toUpperCase() + '\n\n' : '') + pagina, cor: '#ffffff', papelFonte: "'Courier New', monospace", papelFonteTam: 18, papelLinhas: false, papelMargem: false, papelCorTexto: '#111111', nome: 'Impresso: ' + job.titulo + (job.paginas > 1 ? ' (pág. ' + n + ')' : '') };
      void alt;
      if (map === (window.View3D && View3D._map) && window.PCSim3D && View3D._engine) PCSim3D._recriarObjeto(View3D, dados);
      else if (window.Mapping) { const { tipo, x: X, y: Y, ...ex } = dados; const nv = Mapping.addObject(map, X, Y, tipo, ex); Object.assign(nv, { elevacao: dados.elevacao, semY0: true }); if (window.MapView && MapView._map === map) { MapView._saveMap && MapView._saveMap('impressao'); MapView._redrawDirty = true; } }
    },
    /** Clique (Modo Edição) numa parte da impressora. */
    clique3D(entity, ctx) {
      const view = (ctx && ctx.view3d) || window.View3D; if (!view || !view._engine) return false;
      const rt = this.rtDe(entity.id); let parte = null;
      if (rt && window.PCSim3D) { const r = PCSim3D.raioDaView(view), T = view._engine.THREE, rc = new T.Raycaster(new T.Vector3(r.origin.x, r.origin.y, r.origin.z), new T.Vector3(r.dir.x, r.dir.y, r.dir.z)); const h = rc.intersectObject(rt.grupo, true).find((x) => x.object.userData.impParte); parte = h && h.object.userData.impParte; }
      const d = PE().dados(entity), toast = (m, t) => window.Utils && Utils.toast(m, { type: t || 'ok', duration: 1800 });
      if (parte === 'power') { const on = PE().alternarEnergia(entity.id); toast(on ? '🖨️ Impressora ligada (iniciando…)' : '🖨️ Impressora desligada'); return true; }
      if (parte === 'lcd' && rt) { rt.tela++; rt.lcd && (rt.lcd.sig = ''); return true; }
      if (parte === 'tampa' && d.atolada) { PE().removerAtolamento(entity.id); return true; }
      if (parte === 'bandeja') { PE().reporPapel(entity.id); toast('📄 Bandeja abastecida (' + PE().familia(entity).bandeja + ' folhas).'); return true; }
      if (parte && parte.indexOf('porta:') === 0 && window.PCSim3D) { PCSim3D.iniciarCabo(view, entity.id, parte.slice(6)); return true; }
      this.abrirPainel(entity.id); return true;
    },

    // ───────────────────────── painel da impressora (janela flutuante) ─────────────────────────
    _id: null,
    abrirPainel(id) {
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
      if (window.PCSimUI && PCSimUI._css) PCSimUI._css();
      this._id = id; let el = document.getElementById('imp-painel');
      if (!el) { el = document.createElement('div'); el.id = 'imp-painel'; el.className = 'pc-flutuante'; document.body.appendChild(el); if (window.PCSimUI && PCSimUI._arrastavel) PCSimUI._arrastavel(el); }
      this.render();
    },
    fechar() { const el = document.getElementById('imp-painel'); if (el) el.remove(); this._id = null; },
    atualizarPainel(id) { if (this._id === id && document.getElementById('imp-painel')) { clearTimeout(this._tR); this._tR = setTimeout(() => this.render(true), 120); } },
    render(soEstado) {
      const el = document.getElementById('imp-painel'); if (!el) return; const o = S().obj(this._id); if (!o) return this.fechar();
      const d = PE().dados(o), f = PE().familia(o), r = PE().rt[o.id] || {}, map = S().mapaAtivo(), net = window.NetworkManager ? NetworkManager.estado(map, o) : {};
      /* [378ª] o cabo USB aparece mesmo com a conexão em "rede" (os dois funcionam ao mesmo tempo), e o aviso de duas impressoras com o mesmo IP */
      const cUsb = S().cabosDe(map, o.id).find((k) => k.tipo === 'usb'), pUsb = cUsb && S().obj(cUsb.a.obj === o.id ? cUsb.b.obj : cUsb.a.obj, map), igual = d.conexao !== 'usb' && (map.objects || []).find((q) => q.id !== o.id && PE().ehImpressora(q) && PE().dados(q).conexao !== 'usb' && PE().dados(q).ip === d.ip);
      const ledCor = { verde: '#1db954', laranja: '#ff9800', vermelho: '#ff2a2a', off: '#444' }[PE().led(o)];
      const estado = `<div class="pcb-msg"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${ledCor};margin-right:6px"></span><b>${esc(PE().status(o))}</b> · ${esc(f.consumivel)} ${Math.round(d.toner)} % · papel ${d.papel}/${f.bandeja} · ${d.contador} páginas</div>
        <div class="pcb-msg">${pUsb ? '🟢 USB em ' + esc(pUsb.nome || 'computador') + ' · ' : ''}${d.conexao === 'usb' ? (pUsb ? '' : '⚫ cabo USB solto') : 'Rede (IP estático) ' + esc(d.ip) + ' · ' + (net.link ? '🟢 link ' + (net.canalM ? net.canalM + ' m' : '') : '⚫ sem link (cabo/switch)')} · energia: ${PE().energizada(map, o) ? '🟢' : '⚫ ' + esc((S().fonteDeEnergia(map, o) || {}).motivo || '')}</div>`;
      if (soEstado && el.querySelector('#imp-estado')) { el.querySelector('#imp-estado').innerHTML = estado; const fl = el.querySelector('#imp-fila'); if (fl) fl.innerHTML = this._filaHtml(o); return; }
      const filas = PrintServerManager.dados(map).filas;
      el.innerHTML = `<div class="pcb-cab">🖨️ ${esc(o.nome || f.rotulo)}<span style="flex:1"></span><button type="button" class="btn sm secondary" id="imp-x">✕</button></div><div class="pcb-corpo">
        <div class="pcb-msg" style="color:var(--text-dim)">${esc(f.rotulo)} — ${f.ppm} ppm, bandeja de ${f.bandeja} (${esc(f.papel)}), aquecimento ${f.aquecimentoS} s${f.adf ? ', ADF ' + f.adf + ' folhas' : ''}${f.funcoes ? ' · ' + esc(f.funcoes.join(', ')) : ''}${f.consumivel ? ' · ' + esc(f.consumivel) : ''}</div>
        ${PE().modelosDo(o.tipo).length ? `<label class="pcb-slot" title="Modelo de mercado (medidas, velocidade, bandejas, painel, consumo e consumível da ficha oficial)"><span>Modelo</span><select id="imp-mod">${PE().FAMILIAS[o.tipo].modeloPadrao ? '' : `<option value=""${!f.modelo ? ' selected' : ''}>Genérica</option>`}${PE().modelosDo(o.tipo).map((k) => `<option value="${k}"${k === f.modelo ? ' selected' : ''}>${esc(PE().MODELOS[k].rotulo)}</option>`).join('')}</select><i></i></label>` : ''}
        <div id="imp-estado">${estado}</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">
          <button class="btn sm" id="imp-pw">⏻ ${d.ligado ? 'Desligar' : 'Ligar'}</button><button class="btn sm secondary" id="imp-papel">📄 Repor papel</button><button class="btn sm secondary" id="imp-toner">🧴 ${f.consumivel === 'toner' || /toner/.test(f.consumivel) ? 'Trocar toner' : 'Reabastecer'}</button>
          <button class="btn sm secondary" id="imp-atol" ${d.atolada ? '' : 'disabled'} title="Abre a tampa e tira a folha presa nos roletes">🧻 Remover papel atolado</button><button class="btn sm secondary" id="imp-teste">🧾 Página de teste</button><button class="btn sm secondary" id="imp-ews" title="Página web embutida da impressora (EWS)">🌐 Página web</button></div>
        <div class="pcb-sec">Conexão</div>
        <label class="pcb-slot"><span>Tipo</span><select id="imp-con">${[['rede', 'Rede cabeada (RJ45)'], ['wifi', 'Wi-Fi'], ['usb', 'USB direto no computador']].filter(([v]) => v !== 'rede' || f.rj45).filter(([v]) => v !== 'wifi' || f.wifi).map(([v, t]) => `<option value="${v}"${v === d.conexao ? ' selected' : ''}>${t}</option>`).join('')}</select><i></i></label>
        <label class="pcb-slot" title="Impressora de rede usa IP ESTÁTICO (prática de mercado: sem DHCP para não mudar de endereço e sumir das filas)."><span>IP estático</span><input id="imp-ip" value="${esc(d.ip)}" style="min-width:0"><i></i></label>
        ${igual ? `<div class="pcb-msg" style="color:#f59e0b">⚠️ O mesmo IP está em "${esc(igual.nome || PE().familia(igual).rotulo)}": os computadores só acham uma das duas. <button type="button" class="btn sm secondary" id="imp-iplivre">Usar ${esc(PE().ipLivre378())}</button></div>` : ''}
        <label class="pcb-slot"><span>Máscara</span><input id="imp-msk" value="${esc(d.mascara)}" style="min-width:0"><i></i></label>
        <label class="pcb-slot"><span>Gateway</span><input id="imp-gw" value="${esc(d.gateway)}" style="min-width:0"><i></i></label>
        <label class="pcb-slot" title="Chance de a folha atolar nos roletes a cada página (0 = nunca)."><span>Atolamento</span><select id="imp-jam">${[0, 0.01, 0.03, 0.1, 0.3].map((v) => `<option value="${v}"${+d.chanceAtolamento === v ? ' selected' : ''}>${v ? Math.round(v * 100) + ' % por página' : 'nunca'}</option>`).join('')}</select><i></i></label>
        <div class="pcb-sec">Servidor de impressão</div>
        <div class="pcb-msg">${filas.filter((q) => q.impressoras.indexOf(o.id) >= 0).map((q) => '\\\\SERVIDOR\\' + esc(q.nome)).join(', ') || 'Fora das filas compartilhadas.'}</div>
        <div style="display:flex;gap:4px"><select id="imp-fsel" style="flex:1"><option value="">＋ Entrar numa fila…</option>${filas.map((q) => `<option value="${q.id}">${esc(q.nome)} (${q.impressoras.length})</option>`).join('')}<option value="__nova">Criar fila nova…</option></select></div>
        <div class="pcb-sec">Fila de impressão</div><div id="imp-fila">${this._filaHtml(o)}</div></div>`;
      const q = (s) => el.querySelector(s), id = o.id;
      q('#imp-x').onclick = () => this.fechar();
      q('#imp-pw').onclick = () => { PE().alternarEnergia(id); this.render(); };
      q('#imp-papel').onclick = () => { PE().reporPapel(id); this.render(); };
      q('#imp-toner').onclick = () => { PE().trocarToner(id); this.render(); };
      q('#imp-atol').onclick = () => { PE().removerAtolamento(id); this.render(); };
      q('#imp-teste').onclick = () => PE().paginaDeTeste(id);
      q('#imp-ews').onclick = () => this.abrirEws(id);
      if (q('#imp-mod')) q('#imp-mod').onchange = (e) => PrinterUI.trocarModelo(id, e.target.value);
      q('#imp-con').onchange = (e) => { PE().gravar(id, { conexao: e.target.value }); this.render(); };
      [['#imp-ip', 'ip'], ['#imp-msk', 'mascara'], ['#imp-gw', 'gateway']].forEach(([s, k]) => { q(s).onchange = (e) => { const v = e.target.value.trim(); if (!window.NetworkManager || NetworkManager.ipValido(v)) PE().gravar(id, { [k]: v }); else if (window.Utils) Utils.toast('Endereço inválido.', { type: 'error' }); }; });
      if (q('#imp-iplivre')) q('#imp-iplivre').onclick = () => { PE().gravar(id, { ip: PE().ipLivre378() }); this.render(); };
      q('#imp-jam').onchange = (e) => PE().gravar(id, { chanceAtolamento: +e.target.value });
      q('#imp-fsel').onchange = (e) => { let fid = e.target.value; if (!fid) return; if (fid === '__nova') { const nome = prompt('Nome da fila compartilhada no servidor:', 'Fila-' + (filas.length + 1)); if (!nome) return; fid = PrintServerManager.criarFila(map, nome, []).id; } const fl = PrintServerManager.dados(map).filas.find((x) => x.id === fid); if (fl && fl.impressoras.indexOf(id) < 0) fl.impressoras.push(id); S().salvar(map); this.render(); };
      el.querySelectorAll('[data-imp-canc]').forEach((b) => { b.onclick = () => { PE().cancelar(id, b.getAttribute('data-imp-canc')); this.render(); }; });
    },
    /** [160ª] Troca o modelo (refaz a malha, ajusta a bandeja ao novo limite e o nome se ainda era o padrão). */
    trocarModelo(id, mod) {
      const o = S().obj(id); if (!o) return; const antes = PE().familia(o).rotulo;
      PE().gravar(id, { modelo: mod || '' });
      const f = PE().familia(S().obj(id)), d = PE().dados(S().obj(id));
      if (d.papel > f.bandeja) PE().gravar(id, { papel: f.bandeja });
      if (!f.rj45 && d.conexao === 'rede') PE().gravar(id, { conexao: f.wifi ? 'wifi' : 'usb' });
      S().paraTodos(id, (x) => { if (!x.nome || x.nome === antes) x.nome = f.rotulo; });
      S().reconstruir3D(id); S().salvar(); if (window.MapView) MapView._redrawDirty = true;
      if (this._id === id) this.render();
    },
    _filaHtml(o) {
      const d = PE().dados(o), r = PE().rt[o.id] || {}; if (!d.fila.length) return '<div class="pcb-msg" style="color:var(--text-dim)">Vazia.</div>';
      return d.fila.slice(-12).reverse().map((j) => { const st = r.pag && r.pag.jobId === j.id ? 'imprimindo' : j.status; return `<div class="pcb-msg" style="display:flex;gap:6px;align-items:center"><span style="flex:1">${esc(j.titulo)} <span style="color:var(--text-dim)">— ${esc(j.origemNome || j.origem || '')} · ${j.feitas || 0}/${j.paginas} pág.</span></span><b style="color:${st === 'concluido' ? '#4ade80' : st === 'corrompido' || st === 'cancelado' ? '#ff6b6b' : st === 'retido' ? '#ffb300' : '#9cc3ff'}">${esc(st)}</b>${['na fila', 'retido'].indexOf(st) >= 0 ? `<button class="btn sm secondary" data-imp-canc="${j.id}" title="Cancelar">✖</button>` : ''}</div>`; }).join('');
    },
    abrirEws(id) {
      // [156ª] sem <iframe> (no file:/// o arquivo da página ficava isolado do app): a página web é desenhada aqui mesmo (PrinterFirmware.montarEws)
      let el = document.getElementById('imp-ews'); if (el) el.remove();
      el = document.createElement('div'); el.id = 'imp-ews'; el.style.cssText = 'position:fixed;inset:0;z-index:99940;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
      el.innerHTML = `<div style="width:min(760px,100%);height:min(560px,100%);background:#fff;border-radius:10px;overflow:hidden;display:flex;flex-direction:column"><div style="display:flex;align-items:center;padding:6px 10px;background:#e9edf2;font:13px system-ui;color:#1d2330"><b>🌐 http://${esc(PE().dados(S().obj(id)).ip)}/ — página da impressora</b><span style="flex:1"></span><button class="btn sm secondary" id="imp-ews-x">✕</button></div><div id="imp-ews-host" style="flex:1;min-height:0"></div></div>`;
      document.body.appendChild(el);
      const inst = window.PrinterFirmware && PrinterFirmware.montarEws ? PrinterFirmware.montarEws(el.querySelector('#imp-ews-host'), id) : null;
      const fechar = () => { if (inst) inst.destruir(); el.remove(); };
      el.querySelector('#imp-ews-x').onclick = fechar; el.addEventListener('click', (e) => { if (e.target === el) fechar(); });
    },
  };
  window.PrinterUI = PrinterUI;

  // [160ª] a cor do painel de propriedades só tinge o CORPO (antes tingia tudo: tanques, visor, gavetas e bandejas ficavam da mesma cor — por isso
  // as impressoras pareciam todas iguais). Sem cor escolhida pelo usuário (= cor padrão do perfil), mantém a cor de fábrica do modelo.
  function aplicarCorImp(engine, obj, nodes) {
    const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[obj.tipo]) || {}, padrao = '#' + ((pf.color || 0) >>> 0).toString(16).padStart(6, '0');
    if (typeof obj.cor !== 'string' || !/^#[0-9a-f]{6}$/i.test(obj.cor) || obj.cor.toLowerCase() === padrao.toLowerCase()) return;
    (nodes || []).forEach((n) => n && n.traverse && n.traverse((m) => { if (m.isMesh && m.userData.impParte === 'corpo' && m.material && m.material.color) m.material.color.set(obj.cor); }));
  }
  // [160ª] impressora nova nasce com o nome do modelo (ex.: "Cópia Torre C81") em vez do nome automático do tipo
  function ganchoNome() {
    if (!window.Mapping || !Mapping.addObject || Mapping._impNome) return; Mapping._impNome = true;
    const ao = Mapping.addObject.bind(Mapping);
    Mapping.addObject = function (...a) { const o = ao(...a); try { if (o && PE().ehImpressora(o) && (!o.nome || /^impressora_/i.test(o.nome))) o.nome = PE().familia(o).rotulo; } catch (e) { /* ignora */ } return o; };
  }
  ganchoNome(); document.addEventListener('DOMContentLoaded', ganchoNome);
  // ───────────────────────── registro dos tipos ─────────────────────────
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const ICON = { impressora_mfp_a4: '<rect x="3" y="11" width="18" height="9" rx="1"/><path d="M3 11l2-4h14l2 4M6 7V4h12v3M7 14h10M15 17h3"/>', impressora_mfp_a3: '<rect x="5" y="2" width="14" height="6" rx="1"/><rect x="4" y="8" width="16" height="13" rx="1"/><path d="M7 12h10M7 15h10M7 18h10M17 4h1"/>', impressora_jato: '<rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 9l1-3h10l1 3M7 17v2h10v-2M17 12h1"/>', impressora_laser: '<rect x="3" y="8" width="18" height="10" rx="1.5"/><path d="M6 8V4h12v4M7 18v2h10v-2M15 11h3"/>', impressora_laser_cor: '<rect x="3" y="7" width="18" height="11" rx="1.5"/><path d="M6 7V3h12v4M7 18v3h10v-3"/><circle cx="7" cy="14" r=".8"/><circle cx="9.5" cy="14" r=".8"/><circle cx="12" cy="14" r=".8"/>', impressora_tanque: '<rect x="2" y="8" width="17" height="9" rx="1.5"/><rect x="19" y="9" width="3" height="7"/><path d="M5 8V5h11v3M6 17v2h9v-2"/>', impressora_matricial: '<rect x="2" y="9" width="20" height="8" rx="1"/><path d="M5 9V4h14v5M6 13h12"/><path d="M4 4l1 1M20 4l-1 1"/>', impressora_termica: '<rect x="6" y="9" width="12" height="11" rx="1.5"/><path d="M9 9V3h6v6M10 5h4M10 7h3"/>', impressora_plotter: '<rect x="2" y="5" width="20" height="7" rx="1"/><path d="M5 12v9M19 12v9M3 21h4M17 21h4M6 9h12"/>' };
  Object.keys(PE().FAMILIAS).forEach((k) => {
    const f = PE().FAMILIAS[k];
    const fm = PE().familia({ tipo: k });   // dimensões do modelo padrão do tipo
    if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[k] = { shape: 'box', w: fm.dim[0], d: fm.dim[1], h: f.plotter ? 0.92 : fm.dim[2], y0: f.plotter || f.piso ? 0 : 0.75, color: fm.cor };
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[k] = { label: f.rotulo, svg: svg(ICON[k] || ICON.impressora_laser) };
    if (window.ObjCategorias) ObjCategorias.definir(k, 'escritorio');
    if (window.ObjectTypes) { const def = ObjectTypes.get(k) || {}; Object.assign(def, { malhaPropria: () => true, matchesMesh3D: (o) => o.tipo === k, buildMesh3D: construir, aplicarMaterial: aplicarCorImp }); if (!ObjectTypes.get(k)) ObjectTypes.register(k, def); }
  });
})();
