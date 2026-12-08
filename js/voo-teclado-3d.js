/* =====================================================================================================================
 * js/voo-teclado-3d.js — [343ª rodada, 13/11/2026] VOO PELO TECLADO NO VER EM 3D, COMO NO VISUALIZADOR LEVE — window.VooTeclado343
 *
 * Pedido: "O botão de seta para cima e de seta para baixo deve servir para subir e descer a câmera do personagem quando o botão Voar (da
 * extensão do navegador) estiver ativo. Esse jeito de vavegar com os botões do teclado, deve ter uma opção, nas 'configurações 3D', para
 * poder navegar desse jeito (como no botão 'Voar' da extensão para o navegador) quando se está com a gravidade desligada, por padrão
 * desligado."
 *
 * Causa: no Ver em 3D, sem gravidade, W/S só andam na horizontal (para subir é preciso ↑/↓) e as setas ←/→ não fazem nada; no visualizador
 * leve o Voar segue o olhar, gira pelas setas e acelera com a altura.
 *
 * O que faz: embrulha View3D._update. Com a opção ligada (Configurações 3D › 🕊️ Voo pelo teclado; chave vooTeclado343, padrão desligado) E a
 * gravidade desligada: W/S ganham a componente vertical do olhar; ←/→ giram a câmera; PageUp/PageDown sobem e descem (↑/↓ já faziam isso);
 * a velocidade cresce com a altura (como no visualizador). Com a gravidade ligada, dentro de um carro ou usando um PC, nada muda.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ligado = () => { try { return !!(window.MapConfig && MapConfig._cache && MapConfig._cache.vooTeclado343 === true); } catch (e) { return false; } };
  function instalar() {
    const V = window.View3D; if (!V || typeof V._update !== 'function') return false;
    if (V._update._voo343) return true;
    const orig = V._update;
    V._update = function (delta) {
      const cam = this._camera, voando = cam && !this._gravityEnabled && ligado() && !this._carroControlado && !this._computadorAcessado, K = this._keys || {};
      const antes = voando ? { x: cam.x, z: cam.z } : null;
      const r = orig.apply(this, arguments);
      if (!voando || !this._camera) return r;
      try {
        const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return r;
        const dt = Math.min(0.1, Math.max(0, delta || 0)), rapido = (K.ShiftLeft || K.ShiftRight) ? 2.0 : 1.0, lento = this._middleButtonHeld ? 0.1 : 1.0;
        /* quanto mais alto, mais rápido: o deslocamento horizontal que o app acabou de fazer é esticado pelo mesmo fator do visualizador leve */
        const fator = Math.max(1, (cam.y * 0.9) / 2.6 / 3);
        if (fator > 1) { cam.x = antes.x + (cam.x - antes.x) * fator; cam.z = antes.z + (cam.z - antes.z) * fator; }
        const vel = 2.6 * rapido * lento * fator;
        const f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
        if (f) cam.y += -Math.sin(cam.pitch || 0) * vel * dt * f;                     /* segue o olhar: pitch positivo = olhando para baixo */
        const g = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); if (g) cam.yaw += g * 1.6 * dt;
        const s = (K.PageUp ? 1 : 0) - (K.PageDown ? 1 : 0); if (s) cam.y += s * 2.0 * rapido * lento * Math.max(1, fator) * dt;
        if (cam.y < 0.3) cam.y = 0.3;
      } catch (e) { /* o voo nunca derruba o quadro */ }
      return r;
    };
    V._update._voo343 = true; return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 60000); }
  window.VooTeclado343 = { ligado, instalar };
})();
