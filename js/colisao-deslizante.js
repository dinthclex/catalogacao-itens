/* =====================================================================================================================
 * js/colisao-deslizante.js — [328ª rodada, 03/11/2026] COLIDIR E DESLIZAR (collide and slide) no andar do personagem — View3D._moverDeslizando
 *
 * Pedido verbatim: "Sobre a colisão lateral com os objetos do cenário, deve deslizar nas superfícies laterais. Atualmente, primeiro avança,
 * depois verifica se houve colisão e, depois, lança para fora. Isso acaba produzindo um tremido na câmera (vai e vem), se mantem apertado a
 * tecla para avança contra com objeto. Pesquise como é implementado para resolver essa situação e aplique no nosso projeto."
 *
 * Como os jogos fazem (Fauerby, "Improved Collision detection and Response"; a revisão de Nettle, arXiv 1211.0059; o move-and-slide do
 * Avian/Bevy; o "collide and slide" dos controladores de personagem): o movimento desejado NÃO é aplicado inteiro para depois ser empurrado
 * para fora. Ele é RECORTADO pelos planos de contato — a parte que entraria na superfície é removida (projeção do deslocamento no plano) e só
 * a parte paralela é aplicada; repete-se algumas vezes (3) juntando os planos encontrados; dois planos que formam um canto param o movimento;
 * no fim, uma correção pequena (depenetração) só para o resíduo numérico.
 *
 * Aqui: toda a colisão do app continua sendo a mesma cadeia View3D._resolveCollision(x, z, pés) (paredes, objetos, malhas, prédios, trens,
 * subsolo…), que devolve a posição corrigida. Ela vira a SONDA: testa-se o destino; o empurrão que ela daria revela a normal do plano de
 * contato; o deslocamento é projetado nesse plano e o destino é testado de novo. Parado encostado na parede e com a tecla apertada, o
 * deslocamento para dentro da parede é zerado já antes de mover — a câmera fica parada (ou desliza), sem o vai e vem.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const EPS = 1e-4, SEMELHANTE = 0.996, ITER = 3;
  function instalar() {
    const V = window.View3D; if (!V || typeof V._resolveCollision !== 'function') { setTimeout(instalar, 500); return; }
    if (V._moverDeslizando) return;
    /** cx, cz: posição atual · nx, nz: destino desejado · devolve { x, z } (já deslizado e sem atravessar) */
    V._moverDeslizando = function (cx, cz, nx, nz, feetY) {
      const sonda = (x, z) => { const r = this._resolveCollision(x, z, feetY); return r && Number.isFinite(r.x) && Number.isFinite(r.z) ? r : { x, z }; };
      let dx = nx - cx, dz = nz - cz;
      if (Math.hypot(dx, dz) < EPS) return sonda(cx, cz);   /* parado: só a depenetração (objeto que se moveu, porta que fechou) */
      const planos = [];
      for (let i = 0; i < ITER; i++) {
        const ax = cx + dx, az = cz + dz, r = sonda(ax, az), px = r.x - ax, pz = r.z - az, p = Math.hypot(px, pz);
        if (p < EPS) return r;   /* livre: anda tudo */
        const n = { x: px / p, z: pz / p };
        /* plano novo (ou quase igual a um já visto, que é trocado pelo que bloqueia mais) */
        const ig = planos.findIndex((q) => q.x * n.x + q.z * n.z >= SEMELHANTE); if (ig >= 0) planos[ig] = n; else planos.push(n);
        /* projeta o deslocamento em todos os planos: tira a parte que entra em cada um */
        for (let k = 0; k < 2; k++) planos.forEach((q) => { const dn = dx * q.x + dz * q.z; if (dn < 0) { dx -= q.x * dn; dz -= q.z * dn; } });
        /* canto (dois planos que ainda se contradizem): no plano do chão não sobra direção — para */
        if (planos.some((q) => dx * q.x + dz * q.z < -EPS)) { dx = 0; dz = 0; }
        if (Math.hypot(dx, dz) < EPS) break;
      }
      return sonda(cx + dx, cz + dz);   /* resíduo: depenetração final (centímetros, não o vai e vem) */
    };
  }
  instalar();
})();
