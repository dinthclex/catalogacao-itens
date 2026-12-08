/* js/numeracao-armarios-janelas.js — [334ª] armários e janelas numerados, como as portas e as mesas (window.Numeracao334).
 *
 * Pedidos (verbatim): "Sobre o objeto armário, os armários devem ser numerados também." · "As janelas devem ser numeradas também."
 *
 *   • Armário: cada modelo vira "Armário N — …" (a descrição de sempre continua depois do número: "Armário 6 — metálico 2 — estante de aço…").
 *   • Janela: cada tipo vira "Janela N — …", na ordem da lista do campo Tipo.
 *   Com "Nome N —" no começo, o campo Tipo/Modelo já sai em ordem crescente (regra da 332ª). Só o rótulo muda: a chave interna de cada
 *   modelo/tipo é a mesma (mapas e objetos já colocados continuam iguais). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const JA = /^(Armário|Janela)\s+\d+\s+—\s/;
  function armarios() {
    const D = window.ObjDet && ObjDet.REG && ObjDet.REG.armario; if (!D || !D.modelos) return false;
    let n = 0; Object.keys(D.modelos).forEach((k) => { const m = D.modelos[k]; n++; if (!m || !m.rotulo || JA.test(m.rotulo)) return; m.rotulo = 'Armário ' + n + ' — ' + m.rotulo.replace(/^Armário\s+/i, ''); });
    return true;
  }
  function janelas() {
    const W = window.WINDOW_TYPES; if (!W || !W.__t333) return false;   /* depois da ordem da 333ª (janelas-folhas-moveis.js) */
    let n = 0; Object.keys(W).forEach((k) => { const t = W[k]; n++; if (!t || !t.label || JA.test(t.label)) return; t.label = 'Janela ' + n + ' — ' + t.label; });
    return true;
  }
  /* os tipos de janela e os modelos de armário são registrados por vários arquivos: numera quando a página termina de carregar (e de novo
     algumas vezes, caso algum módulo registre depois); o que já tem número não muda */
  const rodar = () => { try { armarios(); janelas(); } catch (e) { /* ignora */ } };
  if (document.readyState === 'complete') setTimeout(rodar, 0); else window.addEventListener('load', () => setTimeout(rodar, 0));
  [1500, 4000, 9000].forEach((ms) => setTimeout(rodar, ms));
  window.Numeracao334 = { rodar };
})();
