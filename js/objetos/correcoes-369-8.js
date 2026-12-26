/* js/objetos/correcoes-369-8.js — [369ª lote 8] correções gerais do Ver em 3D (window.Correcoes3698).
 *
 * 1) "Serra de fita horizontal: o raycaster deve atingir as peças depois do corte" — a mira (modo "caixa", o padrão) testa a CAIXA
 *    ORIENTADA de cada objeto. A barra presa na morsa (e as duas partes depois do corte) fica DENTRO da caixa da serra, que estava mais perto
 *    e ganhava sempre: mirar a barra selecionava a serra. Agora as máquinas que recebem peças por dentro (serra de fita, serra circular,
 *    bancadas de maquete/eletrônica, fábrica de placas…) são testadas pelas MALHAS de verdade, como as eletrocalhas: o raio que passa pelo vão
 *    da máquina segue até a peça. Quando a malha não está disponível (peça assada, sem malhas registradas), vale a caixa como antes.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Correcoes3698) return;
  const POR_MALHA = /^(serra-metais-363|serra-madeira-363|maquete366|bancada-eletronica368|bancada368|fonte-bancada)$/;
  function instalar(n) {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._rayPickableT || !E.prototype._rayMalhasT) { if ((n || 0) < 120) setTimeout(() => instalar((n || 0) + 1), 500); return; }
    if (E.prototype._rayPickableT._c3698) return;
    const orig = E.prototype._rayPickableT;
    const novo = function (p, origin, dir) {
      const t = orig.call(this, p, origin, dir);
      if (t == null || !p || p.pickPorMalha || p.type !== 'object' || !p.ref || !POR_MALHA.test(p.ref.tipo || '')) return t;
      try {
        const tem = (this._pickMeshes || []).some((m) => m.userData && m.userData.pick === p);
        if (!tem) return t;
        return this._rayMalhasT(p, origin, dir);   /* null quando o raio passa pelo vão: a peça de dentro (ou o que está atrás) responde */
      } catch (e) { return t; }
    };
    novo._c3698 = true; E.prototype._rayPickableT = novo;
  }
  instalar(0);
  window.Correcoes3698 = { POR_MALHA };
})();
