/* js/objecttypes/banco-praca.js — [174ª rodada, 06/10/2026] BANCO DE PRAÇA (tipo 'banco_praca'), medidas da foto do usuário.
 *
 * Pedido: "3 novos objetos: 2 portas e um banco de praça" — banco com tábuas de madeira pintadas de verde sobre 2 pés de concreto:
 *   tábuas: 149 cm × 3,5 cm × 14 cm; assento = 2 tábuas com 6 cm entre elas; encosto = 2 tábuas com 3 cm entre elas;
 *   pés de concreto: seção 10 × 10 cm, 110 cm de ponta a ponta; tábuas do assento a 44 cm do chão (parte de baixo);
 *   altura total 76,5 cm; parte de concreto de trás (o pé inclinado que segura o encosto) com 75 cm.
 * Cada pé (das fotos): perna da frente reta até o assento, travessa de apoio do assento e o pé de trás inclinado (~12°) que sobe atrás e
 * segura as 2 tábuas do encosto; a parte de baixo dos pés é caiada (branca) e o resto tem o tom do concreto/madeira tratada das fotos.
 * Low-poly: 2 malhas mescladas (concreto e cal) + 4 tábuas com a textura de tinta gasta (canvas pequeno, compartilhado).
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos;
  const M = { tabua: { L: 1.49, e: 0.035, p: 0.14 }, vaoAssento: 0.06, vaoEncosto: 0.03, pes: 1.10, pe: 0.10, alturaAssento: 0.44, alturaTotal: 0.765, alturaTras: 0.75, incl: 12 * Math.PI / 180 };

  let _tex = null;
  /** Tinta verde gasta: base verde + riscos claros + lascas mostrando a madeira/branco (canvas 256 × 64, desenhado uma vez). */
  function texturaTinta(T) {
    if (_tex) return _tex;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = '#2f9a3a'; g.fillRect(0, 0, 512, 64);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 140; i++) { g.strokeStyle = 'rgba(235,245,230,' + (0.08 + rnd() * 0.25) + ')'; g.lineWidth = 0.6 + rnd(); g.beginPath(); const x = rnd() * 512, y = rnd() * 64; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.3) * 40, y + (rnd() - 0.5) * 6); g.stroke(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(240,240,232,0.7)' : 'rgba(120,90,60,0.55)'; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 64, 1 + rnd() * 4, 0.6 + rnd() * 1.6, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 6; i++) g.fillRect(0, rnd() * 64, 512, 0.6);   // veios da madeira por baixo da tinta
    _tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) _tex.colorSpace = T.SRGBColorSpace; return _tex;
  }

  function construir(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, g = new T.Group(), mesclar = window.MetalDoors && MetalDoors.mesclar;
    const tg = Math.tan(M.incl), pe = M.pe, xPe = M.pes / 2 - pe / 2;
    // geometria em coordenadas do banco: frente = +z, base no chão; depois centraliza a pegada
    const zPoste = (y) => -0.10 - y * tg;            // eixo do pé inclinado de trás
    const conc = [], cal = [];
    [-xPe, xPe].forEach((x) => {
      conc.push({ w: pe, h: M.alturaAssento - 0.06, d: pe, x, y: (M.alturaAssento - 0.06) / 2, z: 0.14 });   // perna da frente
      conc.push({ w: pe, h: 0.06, d: 0.36, x, y: M.alturaAssento - 0.03, z: 0.04 });                         // travessa do assento
      cal.push({ w: pe + 0.003, h: 0.16, d: pe + 0.003, x, y: 0.08, z: 0.14 });                                // caiação embaixo
    });
    const geoConc = mesclar ? mesclar(T, conc) : new T.BoxGeometry(0.1, 0.1, 0.1), geoCal = mesclar ? mesclar(T, cal) : new T.BoxGeometry(0.1, 0.1, 0.1);
    const matConc = wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: 0xa47b5c });
    const matCal = wf ? matConc : new T.MeshLambertMaterial({ color: 0xe4e0d6 });
    const mC = new T.Mesh(geoConc, matConc), mK = new T.Mesh(geoCal, matCal); mC.userData.parte = 'concreto'; g.add(mC, mK);
    // pés de trás inclinados (75 cm de altura vertical): caixa rotacionada em X
    const Lp = M.alturaTras / Math.cos(M.incl);
    [-xPe, xPe].forEach((x) => {
      const p = new T.Mesh(new T.BoxGeometry(pe, Lp, pe), matConc); p.position.set(x, M.alturaTras / 2, zPoste(M.alturaTras / 2)); p.rotation.x = -M.incl; g.add(p);
      const k = new T.Mesh(new T.BoxGeometry(pe + 0.003, 0.18, pe + 0.003), matCal); k.position.set(x, 0.09 * Math.cos(M.incl), zPoste(0.09)); k.rotation.x = -M.incl; g.add(k);
    });
    // tábuas (madeira pintada de verde)
    const matT = wf ? matConc : new T.MeshLambertMaterial({ map: texturaTinta(T) });
    const t = M.tabua, yA = M.alturaAssento + t.e / 2;
    [0.16, 0.16 - t.p - M.vaoAssento].forEach((z) => { const m = new T.Mesh(new T.BoxGeometry(t.L, t.e, t.p), matT); m.position.set(0, yA, z); m.userData.parte = 'assento'; g.add(m); });
    // encosto: 2 tábuas na face da frente dos pés inclinados, a de cima chegando a 76,5 cm
    const hv = t.p * Math.cos(M.incl), yTopo = M.alturaTotal - hv / 2, yBaixo = yTopo - (t.p + M.vaoEncosto) * Math.cos(M.incl);
    [yTopo, yBaixo].forEach((y) => { const m = new T.Mesh(new T.BoxGeometry(t.L, t.p, t.e), matT); m.position.set(0, y, zPoste(y) + (pe / 2 + t.e / 2) / Math.cos(M.incl)); m.rotation.x = -M.incl; m.userData.parte = 'encosto'; g.add(m); });
    // centraliza a pegada (de trás do encosto até a frente do assento)
    const zMin = zPoste(M.alturaTotal) - pe / 2, zMax = 0.16 + t.p / 2, dz = -(zMin + zMax) / 2;
    g.children.forEach((c) => { c.position.z += dz; c.castShadow = true; c.receiveShadow = true; });
    g.position.set(obj.x, baseY, obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
    engine._group.add(g);
    if (IT() && IT().pick) IT().pick(engine, obj, g, t.L, M.alturaTotal, zMax - zMin, baseY + M.alturaTotal / 2);
    return g;
  }

  function registrar() {
    const I = IT(); if (!I || !I.registrar || registrar._ok) return; registrar._ok = true;
    I.registrar('banco_praca', {
      rotulo: 'Banco de praça (tábuas verdes, pés de concreto) — 149 × 76,5 cm', categoria: 'externa', especial: false,
      perfil: { w: 1.49, d: 0.54, h: 0.765, y0: 0, color: 0x2f9a3a },
      icone: '<path d="M3 13h18M3 16h18M5 8h14M5 10.5h14"/><path d="M6 16v4M18 16v4M7 8l-1 8M17 8l1 8"/>',
      build: (engine, obj, baseY, wf, cw) => construir(engine, obj, baseY, wf, cw),
      /* a cor do objeto pinta só as tábuas (o concreto e a caiação ficam); a cor padrão do catálogo deixa a tinta gasta da textura */
      aplicarMaterial(engine, obj, nodes) {
        if (typeof obj.cor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(obj.cor) || obj.cor.toLowerCase() === '#2f9a3a') return;
        (nodes || []).forEach((n) => n && n.traverse && n.traverse((m) => { if (m.isMesh && (m.userData.parte === 'assento' || m.userData.parte === 'encosto') && m.material && m.material.color) { m.material.map = null; m.material.color.set(obj.cor); m.material.needsUpdate = true; } }));
      },
    });
    if (window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso('banco_praca', 'basico');
    if (window.TextMapas) Object.assign(TextMapas.APELIDOS, { banco: 'banco_praca', banco_praca: 'banco_praca', banco_de_praca: 'banco_praca', banco_madeira: 'banco_praca' });
  }
  registrar(); document.addEventListener('DOMContentLoaded', registrar);
  window.BancoPraca = { M };
})();
