/* =====================================================================================================================
 * js/core/Foco3D.js — [233ª rodada, 12/10/2026] FOCO DE CÂMERA EM UM OBJETO (window.Foco3D).
 *
 * Usado pelo celular ("ao clicar nele, use o Tween.js para focar a câmera na tela"), pelo piano ("sentar e tocar": câmera em primeira pessoa
 * diante do teclado; Esc roda o tween reverso) e por outros aparelhos. Enquanto o foco está ativo:
 *   • a câmera do 3D é levada (Tween, Easing Cubic.InOut, 0,9 s) até a pose pedida e fica parada (View3D._update consulta Foco3D.ativo);
 *   • o mouse é liberado (sai do pointer lock) para clicar em teclas/telas;
 *   • o teclado vai primeiro para o dono do foco (teclas(e) → true consome); Esc sempre sai e devolve a câmera à pose de antes.
 * JavaScript global puro; sem dependências novas (TWEEN do projeto, com reserva por relógio); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const lerpAng = (a, b, t) => a + ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * t;
  const F = {
    ativo: null, _anim: null,
    /** opc: { pose: { x, y, z, yaw, pitch }, dur, teclas(e) → bool, aoSair(), aoQuadro(dt), id } */
    entrar(opc) {
      const V = window.View3D; if (!V || !V._camera) return false; if (F.ativo) F.sair(true);
      const c = V._camera; F.ativo = Object.assign({ antes: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, grav: V._gravityEnabled }, opc);
      V._gravityEnabled = false; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
      F._animar(F.ativo.antes, opc.pose, opc.dur || 0.9); return true;
    },
    sair(semAnim) {
      const a = F.ativo; if (!a) return; F.ativo = null; const V = window.View3D;
      const fim = () => { if (V) V._gravityEnabled = a.grav; F._saindo = false; };
      if (V && V._camera && !semAnim) { F._saindo = true; const c = V._camera; F._animar({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, a.antes, 0.7, fim); } else fim();
      try { if (a.aoSair) a.aoSair(); } catch (e) { console.warn('[Foco3D]', e); }
    },
    _animar(de, para, dur, fim) {
      const V = window.View3D, t0 = performance.now(); F._anim = { de, para, dur, t0, fim };
      const passo = () => { const A = F._anim; if (!A || !V || !V._camera) return; const u = Math.min(1, (performance.now() - A.t0) / 1000 / A.dur), e = ease(u), c = V._camera; c.x = A.de.x + (A.para.x - A.de.x) * e; c.y = A.de.y + (A.para.y - A.de.y) * e; c.z = A.de.z + (A.para.z - A.de.z) * e; c.yaw = lerpAng(A.de.yaw, A.para.yaw, e); c.pitch = A.de.pitch + (A.para.pitch - A.de.pitch) * e; if (V._vel) { V._vel.x = 0; V._vel.y = 0; V._vel.z = 0; } if (u < 1) requestAnimationFrame(passo); else { F._anim = null; if (A.fim) A.fim(); } };
      requestAnimationFrame(passo);
    },
    /** View3D._update: true = câmera sob controle do foco (sem física nem andar). */
    controla(dt) {
      if (!F.ativo && !F._saindo && !F._anim) return false;
      /* parado no foco: a câmera fica presa à pose (arrastar o mouse no canvas não a gira), a menos que o dono peça liberdade (livre) */
      if (F.ativo && !F._anim && F.ativo.pose && !F.ativo.livre) { const c = window.View3D && View3D._camera, p = F.ativo.pose; if (c) { c.x = p.x; c.y = p.y; c.z = p.z; c.yaw = p.yaw; c.pitch = p.pitch; } }
      if (F.ativo && F.ativo.aoQuadro && !F._anim) try { F.ativo.aoQuadro(dt); } catch (e) { /* ignora */ }
      return true;
    },
    /** muda a pose do foco ativo com um tween curto (piano: deslizar ao longo do teclado) */
    irPara(pose, dur) { if (!F.ativo) return; const c = window.View3D && View3D._camera; if (!c) return; F.ativo.pose = pose; F._animar({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, pose, dur || 0.35); },
  };
  window.addEventListener('keydown', (e) => {
    if (!F.ativo) return; const alvo = e.target, campo = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable);
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); F.sair(); return; }
    if (campo) { e.stopImmediatePropagation(); return; }   /* digitando num campo da tela (celular): nada vai para o 3D */
    let usou = false; try { usou = F.ativo.teclas ? !!F.ativo.teclas(e) : false; } catch (er) { usou = false; }
    e.stopImmediatePropagation(); if (usou) e.preventDefault();
  }, true);
  window.addEventListener('keyup', (e) => { if (!F.ativo) return; try { if (F.ativo.teclasUp) F.ativo.teclasUp(e); } catch (er) { /* ignora */ } e.stopImmediatePropagation(); }, true);
  /* [234ª] projeção "CSS3D" de um <div> W×H sobre um quadrilátero da cena (homografia matrix3d) — usada pelo painel do computador a relé
     (o SO do celular tem a sua cópia). cantos locais [[x,y,z]×4] (sup. esq., sup. dir., inf. esq., inf. dir.) no referencial de `malha`. */
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
  const mulv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const base = (p) => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1], v = mulv(adj(m), [p[6], p[7], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
  F.css3d = {
    matriz3d(W, H, d) { const t = mul(base(d), adj(base([0, 0, W, 0, 0, H, W, H]))), n = t[8] || 1; for (let i = 0; i < 9; i++) t[i] /= n; return 'matrix3d(' + [t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(',') + ')'; },
    /** posiciona `el` (W×H, transform-origin 0 0, position fixed em 0,0) sobre os 4 cantos; devolve false se algum canto está atrás da câmera */
    projetar(el, W, H, malha, cantos) {
      const V = window.View3D, eng = V && V._engine, cam = eng && eng.camera3, cv = (V && V._container && V._container.querySelector('#v3d-canvas')) || (eng && eng.renderer && eng.renderer.domElement); if (!cam || !cv || !malha) return false;
      const T = eng.THREE, r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(cv)) || cv.getBoundingClientRect()), v =   /* [329ª] caixa real da imagem */ new T.Vector3(), d = []; malha.updateWorldMatrix(true, false); cam.updateMatrixWorld(); let atras = false;
      for (let i = 0; i < 4; i++) { v.set(cantos[i][0], cantos[i][1], cantos[i][2]).applyMatrix4(malha.matrixWorld); const vc = v.clone().applyMatrix4(cam.matrixWorldInverse); if (vc.z > -0.001) atras = true; v.project(cam); d.push(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); }
      el.style.visibility = atras ? 'hidden' : 'visible'; if (!atras) el.style.transform = F.css3d.matriz3d(W, H, d); el._cantos = d; return !atras;
    },
  };
  window.Foco3D = F;
})();
