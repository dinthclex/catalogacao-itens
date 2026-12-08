/* js/mascote-358.js — [358ª, lote D] MASCOTE QUE NÃO FICA "PRESO" GIRANDO NO LUGAR (window.Mascote358).
 *
 * Pedido (verbatim): "Teve um momento em que a ovelha ficou em um canto e fica girando de um lado para o outro (em arcos de alguns graus, não
 * volta completa) e depois, parava. Além de mexer as patas e não sair do lugar. Deve haver algum jeito para evitar isso na sua lógica de
 * decisões." (a colisão — voar e subir demais na escada — está em js/mascote-superficies-ia.js, [358ª])
 *
 * Causas (js/core/FriendlyCompanionNPC.js › Tarefas.irPara):
 *  1. ÓRBITA: perto do alvo e desalinhado, ele andava devagar (0,05 m/s) enquanto virava — com o alvo a poucos centímetros, o giro nunca
 *     alinhava: ficava virando de um lado para o outro em volta do ponto, "andando" sem chegar, até o tempo da tarefa (40 s) acabar.
 *  2. PRESO: num canto (parede + móvel alto, ou um ponto atrás de um obstáculo que o teste das paredes não vê), cada passo era desfeito pela
 *     colisão (js/mascote-superficies-ia.js) e a caminhada só acabava depois de vários quadros bloqueados seguidos — com o passo às vezes
 *     liberado, a contagem zerava e ele ficava marchando no lugar.
 * O que faz:
 *  • a menos de 45 cm do alvo e desalinhado: PARA e gira no lugar até alinhar (sem orbitar); a menos de 18 cm, chegou;
 *  • vigia de progresso: numa caminhada, a cada 2 s, se ele não chegou 8 cm mais perto do alvo — ou se o giro trocou de sentido 3 vezes ou
 *    mais andando menos de 15 cm (o "vaivém") — a caminhada termina, ele fica parado um instante e a próxima decisão evita aquele ponto (3 m em volta, por 30 s).
 *    Se a caminhada fazia parte de uma rotina (ida ao banheiro), a rotina é cancelada com uma fala, e tudo é arrumado.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const M = () => window.FriendlyCompanionNPC;
  const angDif = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const VIG = { janela: 2.0, minProgresso: 0.08, deslocMin: 0.15 };
  function instalar() {
    const Ma = M(), T = Ma && Ma.Tarefas, C = Ma && Ma.FriendlyCompanionNPC; if (!T || !C || !C.prototype) return false; if (T._358) return true; T._358 = true;
    /* 1) sem órbita perto do alvo */
    const ir0 = T.irPara;
    T.irPara = function () {
      const t = ir0.apply(this, arguments), p0 = t.passo;
      t.passo = function (n, dt) {
        const a = this.alvo; if (a) { const dx = a.x - n.pos.x, dz = a.z - n.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.18) return true;
          if (d < 0.45) { const df = angDif(n.rumo, Math.atan2(dx, dz)); if (Math.abs(df) > 0.5) { n.rumo += df * Math.min(1, dt * 6); n.vel = 0; return false; } } }
        return p0.call(this, n, dt);
      };
      return t;
    };
    /* 2) vigia de progresso / vaivém */
    const q0 = C.prototype.quadro;
    C.prototype.quadro = function (dt) {
      const r = q0.apply(this, arguments);
      try { vigiar(this, Math.min(0.1, dt || 0.016)); } catch (e) { /* ignora */ }
      return r;
    };
    /* a próxima decisão evita o ponto onde ficou preso */
    const pp0 = C.prototype.pontoDoPiso;
    C.prototype.pontoDoPiso = function () {
      const ev = this._evitar358; if (!ev || performance.now() > ev.ate) return pp0.apply(this, arguments);
      for (let i = 0; i < 6; i++) { const p = pp0.apply(this, arguments); if (!p || Math.hypot(p.x - ev.x, p.z - ev.z) > 3) return p; }
      return null;
    };
    return true;
  }
  function vigiar(n, dt) {
    const at = n.tarefas && n.tarefas.atual, Ma = M();
    if (!at || at.tipo !== 'ir' || !at.alvo || n.estado === 'INTERACTING' || n._naEscada) { n._vig358 = null; return; }
    let V = n._vig358; const d = Math.hypot(at.alvo.x - n.pos.x, at.alvo.z - n.pos.z);
    if (!V || V.tarefa !== at) V = n._vig358 = { tarefa: at, t: 0, d0: d, x0: n.pos.x, z0: n.pos.z, giro: 0, inv: 0, sg: 0, r0: n.rumo };
    const dr = angDif(V.r0, n.rumo); V.t += dt; V.giro += Math.abs(dr); V.r0 = n.rumo;
    if (Math.abs(dr) > 0.004) { const sg = Math.sign(dr); if (V.sg && sg !== V.sg) V.inv++; V.sg = sg; }   /* vaivém = o giro troca de sentido (virar uma vez, para alinhar, não conta) */
    if (V.t < VIG.janela) return;
    const andou = Math.hypot(n.pos.x - V.x0, n.pos.z - V.z0), chegouPerto = V.d0 - d >= VIG.minProgresso, vaivem = V.inv >= 3 && V.giro > 0.35 && andou < VIG.deslocMin;
    if (chegouPerto && !vaivem) { Object.assign(V, { t: 0, d0: d, x0: n.pos.x, z0: n.pos.z, giro: 0, inv: 0 }); return; }
    /* preso: termina a caminhada */
    n._evitar358 = { x: at.alvo.x, z: at.alvo.z, ate: performance.now() + 30000 }; n._presos358 = (n._presos358 || 0) + 1; n._ultimoPreso358 = { em: Date.now(), motivo: vaivem ? 'vaivem' : 'sem-progresso', x: +n.pos.x.toFixed(2), z: +n.pos.z.toFixed(2) };
    n.vel = 0; n._vig358 = null;
    if (at.banho357 || n.tarefas.fila.some((t) => t.banho357)) { n.tarefas.interromper(Ma.Tarefas.falar(n.tipo === 'ovelha' ? 'Não consegui passar por aqui… deixo para depois. 🐑' : 'Caminho bloqueado. Fica para depois.', 3)); return; }
    at.limite = 1e-4;   /* a fila encerra esta caminhada no próximo passo (com o fim() dela) */
    n.tarefas.fila.unshift(Ma.Tarefas.ocioso(1 + Math.random()));
  }
  let k = 0; const iv = setInterval(() => { if (instalar() || ++k > 200) clearInterval(iv); }, 300);
  window.Mascote358 = { VIG, instalar };
})();
