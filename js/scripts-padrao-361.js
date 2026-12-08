/* js/scripts-padrao-361.js — [361ª, lote A] EVITAR A AÇÃO PADRÃO NOS SCRIPTS DOS OBJETOS (Scripting.evitarAcaoPadrao / preventDefault)
 * e o gatilho "Ao interagir (tecla E)" (window.ScriptsPadrao361).
 *
 * Pedido (verbatim): "Deve ter alguma função para evitar a ação padrão (como o event.preventDefault() do JvaScript), por exemplo das portas.
 * Adicionando esta função, a porta, por exemplo, não executa a sua ação padrão e faz o restante programado no script."
 *
 * Como funciona:
 *  • Gatilho novo no componente EventTrigger: "Ao interagir (tecla E)" (onInteract). Num objeto, porta, janela ou parede com esse gatilho, o E
 *    PRIMEIRO roda os scripts ligados a ele; a ação padrão daquele alvo (abrir a porta, ligar o aparelho, sentar…) só acontece depois, se
 *    nenhum script pedir para evitá-la. O texto da ação no centro da tela continua o da ação padrão.
 *  • Dentro do script: Scripting.evitarAcaoPadrao() (ou Scripting.preventDefault()) — como o event.preventDefault() do navegador. O evento
 *    em andamento também chega em ctx.evento (ctx.evento.preventDefault(), ctx.evento.defaultPrevented).
 *  • Vale também para os outros gatilhos (Ao Clicar, Ao Clicar Duas Vezes…): SceneEventBus.emit devolve true quando algum script evitou a
 *    ação padrão, e quem dispara pode consultar.
 * Exemplo (porta que só abre com a chave):
 *   function Interagir() { if (!temChave) { Scripting.evitarAcaoPadrao(); Utils.toast('🔒 Trancada — falta a chave'); } }
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  let atual = null;   /* evento em andamento */
  function evento(extra) { const ev = Object.assign({ defaultPrevented: false }, extra || {}); ev.preventDefault = function () { ev.defaultPrevented = true; }; ev.evitarAcaoPadrao = ev.preventDefault; return ev; }
  function instalarScripting() {
    const S = window.Scripting; if (!S) return false; if (S.evitarAcaoPadrao) return true;
    S.evitarAcaoPadrao = function () { if (atual) { atual.defaultPrevented = true; return true; } return false; };
    S.preventDefault = S.evitarAcaoPadrao;
    S.eventoAtual = () => atual;
    return true;
  }
  function instalarBus() {
    const B = window.SceneEventBus, C = window.Components; if (!B || !B.emit || !C) return false; if (B._p361) return true; B._p361 = true;
    const e0 = B.emit.bind(B);
    B.emit = function (nome, obj, payload, ctx) {
      const ev = payload && typeof payload === 'object' ? payload : {}; if (!ev.preventDefault) { ev.defaultPrevented = !!ev.defaultPrevented; ev.preventDefault = function () { ev.defaultPrevented = true; }; ev.evitarAcaoPadrao = ev.preventDefault; }
      const c2 = Object.assign({}, ctx || {}, { evento: ev }), ant = atual; atual = ev;
      try { e0(nome, obj, ev, c2); } finally { atual = ant; }
      return !!ev.defaultPrevented;
    };
    const cat = C.EVENT_CATALOG; if (Array.isArray(cat) && !cat.some((e) => e.id === 'onInteract')) cat.push({ id: 'onInteract', label: 'Ao interagir (tecla E)' });
    return true;
  }
  const temInteragir = (ref) => { try { const cs = window.Components.ensureComponents(ref) || []; return cs.some((c) => c && c.type === 'EventTrigger' && c.enabled !== false && (c.events || []).some((ev) => ev.event === 'onInteract')); } catch (e) { return false; } };
  function instalarE() {
    const I = window.Interacao; if (!I || !I.registrar || !Array.isArray(I.handlers)) return false; if (I._p361) return true; I._p361 = true;
    const meu = { id: 'script-interagir-361', prioridade: 100000, alvo(m, view) {
      const pk = m.malha && m.malha.userData && m.malha.userData.pick, ref = m.obj || (pk && pk.ref); if (!ref || !temInteragir(ref)) return null;
      /* a ação padrão é a do próximo tratador que aceitar este alvo */
      let pad = null; for (const h of I.handlers) { if (h === meu) continue; let r = null; try { r = h.alvo(m, view); } catch (e) { r = null; } if (r) { pad = r; break; } }
      return { rotulo: pad ? pad.rotulo : 'interagir', executar: () => {
        const V = view || window.View3D, ev = evento({ tecla: 'E', alvo: pk ? pk.type : 'object' });
        const evitou = window.SceneEventBus.emit('onInteract', ref, ev, { map: V && V._map, view3d: V });
        if (!evitou && pad && pad.executar) pad.executar();
      } };
    } };
    I.registrar(meu);
    return true;
  }
  (function tentar(n) { const r = [instalarScripting(), instalarBus(), instalarE()]; if (r.some((x) => !x) && n < 150) setTimeout(() => tentar(n + 1), 400); })(0);
  window.ScriptsPadrao361 = { evento, temInteragir };
})();
