/* js/assado-vivo-359.js — [359ª, lote B] PEÇA REFEITA OU ANIMADA SAI DO "ASSADO" NA HORA: SEM DUPLICATA E SEM OBJETO PARADO (window.AssadoVivo359)
 *
 * Pedidos (verbatim): "Ainda está ficando duplicado, ao trocar o lado de abertura da porta (no campo 'Abertura (lado da dobradiça)').
 * Acredito que é por causa da transição. Sendo necessário sair do 'Ver em 3D' e depois entrar novamente para que seja atualizado. Implemente
 * algum jeito para que este fenômeno (de duplicação por causa da mudança de estado) não ocorra." · "Sobre as duplicatas, ao atualizar um
 * objeto, ainda não atualiza ao abrir e fechar a janela, em algumas sistuações, por exemplo. Portas e atualização de campos, nas
 * propriedades do objeto, acabam produzindo esse efeito ainda também. Deve haver alguma prioridade ou sistemática à parte para produzir a
 * animação daquele objeto especificamente para que esse efeito de duplicata ou de ficar parado [...] acabe."
 *
 * CAUSA (medida no teste): o 🔥 Assar automático (341ª) funde batentes, paredes, janelas e objetos parados em poucas malhas por célula. Ao
 * mudar um campo, o 3D refaz SÓ aquela peça (rebuildAberturaIncremental / rebuildObjectIncremental): tira o nó antigo da cena e põe o novo.
 * Mas a cópia antiga continuava DENTRO da malha fundida — e a malha só era refeita quando o nº de filhos da cena mudava (tirou 1, pôs 1:
 * nada mudou) ou num momento futuro. Resultado: a peça nova + a antiga fundida (porta dupla; a janela que "não abre" é a nova abrindo por
 * trás da antiga fechada, fundida). Saindo e entrando no 3D, tudo era fundido de novo, sem a antiga.
 * SISTEMÁTICA (vale para QUALQUER peça, não só portas): todo nó que sai da cena (refazer, apagar, descarregar por distância) e estava
 * fundido tem os triângulos dele tirados da malha fundida NA HORA (Assador.soltarNo354 → colapsar: viram triângulos degenerados) e a célula
 * é marcada para ser fundida de novo sem ele. A animação de quem se mexe (folhas de portas e janelas) já saía da fusão ao se mexer (354ª/355ª).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const est = { soltos: 0, ultimos: [] };
  function refDe(no) { let r = no.userData && no.userData.pick && no.userData.pick.ref; if (!r) no.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; }); return r || null; }
  function fundido(no) { let f = !!(no.userData && (no.userData.assadorUiFora || no.userData.asOrc)); if (!f) no.traverse((x) => { if (!f && x.userData && (x.userData.assadorUiFolha || x.userData.asOrc)) f = true; }); return f; }
  function ligar(eng) {
    const g = eng && eng._group; if (!g || g._r359) return; g._r359 = true;
    const r0 = g.remove;
    g.remove = function () {
      try {
        const A = window.Assador;
        if (A && A.soltarNo354 && eng._as && eng._as.celulas && eng._as.celulas.size) {
          for (let i = 0; i < arguments.length; i++) { const no = arguments[i]; if (!no || no.parent !== g || (no.userData && no.userData.assadorRaiz) || !fundido(no)) continue;
            const ref = refDe(no); if (A.soltarNo354(eng, no, ref)) { est.soltos++; if (ref) { est.ultimos.push(ref.id); if (est.ultimos.length > 20) est.ultimos.shift(); } } }
        }
      } catch (e) { /* ignora: a célula é refeita do jeito de sempre */ }
      return r0.apply(this, arguments);
    };
  }
  function tick() { try { const E = window.View3D && View3D._engine; if (E) ligar(E); } catch (e) { /* ignora */ } }
  setInterval(tick, 300);
  /* também na hora em que o motor (re)monta o grupo da cena */
  (function instalar(n) {
    const E = window.Engine3D; if (!E || !E.prototype) { if (n < 100) setTimeout(() => instalar(n + 1), 200); return; } if (E.prototype._av359) return; E.prototype._av359 = true;
    ['rebuildAberturaIncremental', 'rebuildObjectIncremental'].forEach((f) => { const f0 = E.prototype[f]; if (typeof f0 === 'function') E.prototype[f] = function () { try { ligar(this); } catch (e) { /* ignora */ } return f0.apply(this, arguments); }; });
  })(0);
  window.AssadoVivo359 = { est, ligar };
})();
