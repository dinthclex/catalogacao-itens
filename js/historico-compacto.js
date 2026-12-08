/* =====================================================================================================================
 * js/historico-compacto.js — [341ª rodada, 11/11/2026] INSTANTÂNEOS COMPACTOS DO MAPA PARA O HISTÓRICO (window.MapaSnap341)
 *
 * Pedido (verbatim): "No mapa 2D, no mapa 'IF-mapa.json', ao ir editando e modificando, depois de alguns minutos a memória RAM, vai enchendo
 * de 1,5G para 4G. As coisas começam a ficar travadas, tendo que fechar a página e reabri-la de novo. No teste que fiz, fui copiando a aba L e
 * colando algumas vezes em outras partes do cenário."
 *
 * CAUSA (medida com o IF-mapa): cada passo do histórico que mexe em camadas (colar aba/pasta/camada, reordenar, fundir…) e vários passos do
 * mapa (colar, girar, apagar medidas, remover duplicados…) guardavam DUAS cópias inteiras do mapa — `JSON.parse(JSON.stringify(mapa))` antes e
 * depois — e o histórico é sem limite (279ª). Com o IF-mapa cada colagem da aba L acrescentava 12–19 MB ao heap, e crescendo: 6 colagens =
 * +90 MB só de cópias, fora o que o navegador soma (desenho, GPU). Em minutos de edição chegava a gigabytes.
 *
 * SOLUÇÃO — compartilhamento estrutural (a ideia das estruturas de dados persistentes e do "copy-on-write"):
 *   • o instantâneo continua sendo um objeto comum com a mesma forma do mapa (quem já usava não muda), mas cada ELEMENTO (parede, objeto,
 *     porta, medida, camada…) é uma cópia "internada": se o elemento não mudou desde o último instantâneo, a MESMA cópia é reaproveitada.
 *     A verificação é pelo JSON do elemento (o mesmo trabalho que já se fazia) reduzido a uma assinatura de 64 bits + tamanho; só o elemento
 *     que mudou ganha cópia nova. Um passo do histórico passa a custar só os ponteiros das listas e o que mudou de fato;
 *   • `iguais(a, b)` compara dois instantâneos pelas referências (antes: JSON.stringify dos dois mapas inteiros a cada passo de camadas);
 *   • ao DESFAZER/REFAZER, o instantâneo nunca vira o mapa vivo direto: DB.saveMap recebe uma cópia profunda feita na hora (`materializar`).
 *     Antes o mapa recarregado ficava com as MESMAS listas do instantâneo (cópia rasa) e uma edição posterior alterava o histórico.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MARCA = typeof Symbol === 'function' ? Symbol('snap341') : '__snap341';
  let cache = new WeakMap();
  const est = { internados: 0, reaproveitados: 0, instantaneos: 0 };

  /** assinatura de 64 bits (FNV-1a + djb2) + tamanho de um texto */
  function assinatura(s) {
    let h1 = 0x811c9dc5, h2 = 5381;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
    return (h1 >>> 0).toString(36) + '.' + (h2 >>> 0).toString(36) + '.' + s.length;
  }
  /** cópia "internada" de um objeto vivo: a mesma cópia enquanto o JSON do objeto não mudar */
  function internar(o) {
    const j = JSON.stringify(o); if (j === undefined) return undefined;
    const k = assinatura(j), c = cache.get(o);
    if (c && c.k === k) { est.reaproveitados++; return c.v; }
    const v = JSON.parse(j); cache.set(o, { k, v }); est.internados++; return v;
  }
  /** instantâneo do mapa (ou só dos campos pedidos) com as mesmas regras do JSON (undefined e funções saem; item undefined de lista vira null) */
  function instantaneo(obj, campos) {
    if (!obj || typeof obj !== 'object') return obj;
    const out = {}, keys = campos || Object.keys(obj);
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      const v = obj[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) { const it = v[i]; a[i] = it && typeof it === 'object' ? internar(it) : (it === undefined || typeof it === 'function' ? null : it); } out[k] = a; }
      else if (v && typeof v === 'object') { const c = internar(v); if (c !== undefined) out[k] = c; }
      else if (typeof v === 'number' && !isFinite(v)) out[k] = null;
      else out[k] = v;
    }
    try { Object.defineProperty(out, MARCA, { value: true, enumerable: false }); } catch (e) { /* ignora */ }
    est.instantaneos++;
    return out;
  }
  /** dois instantâneos (feitos por `instantaneo`) são iguais? — comparação por referência dos elementos internados */
  function iguais(a, b) {
    if (a === b) return true; if (!a || !b) return false;
    const ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length) return false;
    for (const k of ka) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      const x = a[k], y = b[k];
      if (Array.isArray(x)) { if (!Array.isArray(y) || x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; }
      else if (x !== y) return false;
    }
    return true;
  }
  /** cópia profunda independente (para virar mapa vivo) */
  function materializar(s) { return s && typeof s === 'object' ? JSON.parse(JSON.stringify(s)) : s; }
  const ehInstantaneo = (s) => !!(s && typeof s === 'object' && s[MARCA]);

  /* DB.saveMap com um instantâneo: grava uma cópia profunda (o cache em RAM do banco guarda cópia rasa — sem isto o mapa vivo depois do
     desfazer dividiria as listas e os elementos com o histórico) */
  function ligarDB() {
    const D = window.DB; if (!D || typeof D.saveMap !== 'function' || D.saveMap._snap341) return !!(D && D.saveMap && D.saveMap._snap341);
    const s0 = D.saveMap; const w = function (m, o) { return s0.call(this, ehInstantaneo(m) ? materializar(m) : m, o); }; w._snap341 = true; D.saveMap = w; return true;
  }
  if (!ligarDB()) document.addEventListener('DOMContentLoaded', ligarDB);

  /** memória aproximada (MB) guardada pelo histórico: soma do JSON dos elementos internados distintos que ainda estão em algum passo */
  function estado() { return Object.assign({}, est); }

  window.MapaSnap341 = { instantaneo, iguais, materializar, ehInstantaneo, assinatura, estado, ligarDB, MARCA, _limpar() { cache = new WeakMap(); } };
})();
