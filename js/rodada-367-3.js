/* js/rodada-367-3.js — [367ª rodada, lote 3] objetos com defeito (complementos que não cabem num arquivo de objeto só)
 *
 * A) Pedido (verbatim): "Na lista do catálogo, no modo Galeria, há objetos vazios: ct-af-peca, ct-aq-peca, ct-cn-peca, ct-ec-peca, ct-ed-peca,
 *    ct-pf-peca." Causa: esses tipos são as PEÇAS SOLTAS que nascem quando se desliga o roteamento de uma rota (eletrocalha, perfilado,
 *    canaleta, eletroduto, água fria/quente): cada uma guarda a receita exata da peça (obj.calha.receita). Sem receita (o caso da Galeria, que
 *    monta o objeto "cru"), a malha era vazia. Agora, sem receita, a peça ganha a de uma peça de exemplo da família — a curva de uma rota curta
 *    de demonstração (ou o primeiro trecho, se a família não tiver curva) —, com as medidas certas no objeto. Uma peça que já tem receita não muda.
 * B) Pedido (verbatim): "Sobre os objetos Monitor, na 'Apresentação' […] alguns aparecem como 6.x, 7.x, 8.x. […] quando clica-se em 6, 7 ou 8,
 *    a lista muda e aparece os 6.x, 7.x e 8.x, no topo da lista. […] deve aparecer tudo na mesma lista, ou seja, 1, 2, 3, 4, 5, 6.1, 6.2 etc".
 *    Causa: as VARIAÇÕES eram os modelos do tipo atual (6.1…6.5) seguidos dos outros tipos da família. Agora a lista é ordenada pelo número
 *    (1, 2, 3, 4, 5, 6.1 … 6.5, 7, 8) — vale para gabinetes, monitores, teclados e mouses.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  /* ─────────── A) peças soltas de rota sem receita ─────────── */
  const PREF = ['ec', 'pf', 'cn', 'ed', 'af', 'aq'];
  const DEMO = new Map();
  function demo(pre) {
    if (DEMO.has(pre)) return DEMO.get(pre);
    let r = null;
    try {
      const C = window.CableTraySystem, rota = 'ct-' + pre + '-rota', est = C.ESTADO[C.familiaDe(rota)] || {};
      const ps = C.pecasDaRota({ tipo: rota, x: 0, y: 0, calha: Object.assign({}, est, { pontos: [[0, 0, 0], [1.2, 0, 0], [1.2, 0.8, 0]], fixacao: 'nenhuma' }) }, null) || [];
      const pref = ['varrerSecao', 'tb.curvaEd', 'tb.joelho', 'reta', 'tb.tubo'];
      let p = null; for (const f of pref) { p = ps.find((q) => q.calha && q.calha.receita && q.calha.receita.f === f); if (p) break; }
      p = p || ps[0];
      if (p) { const cal = JSON.parse(JSON.stringify(p.calha)); delete cal.rotaOrigem; r = { calha: cal, largura: p.largura, profundidade: p.profundidade, altura: p.altura, nome: String(p.nome || '').replace(/\s*\(\d+\)$/, '') }; }
    } catch (e) { console.warn('[367-3] peça de exemplo', pre, e); }
    DEMO.set(pre, r); return r;
  }
  function garantirReceita(obj) {
    if (!obj || typeof obj.tipo !== 'string') return;
    const m = /^ct-(ec|pf|cn|ed|af|aq)-peca$/.exec(obj.tipo); if (!m) return;
    if (obj.calha && obj.calha.receita) return;
    const d = demo(m[1]); if (!d) return;
    obj.calha = Object.assign({}, d.calha, obj.calha || {}, { receita: d.calha.receita });
    if (!(obj.largura > 0)) obj.largura = d.largura; if (!(obj.profundidade > 0)) obj.profundidade = d.profundidade; if (!(obj.altura > 0)) obj.altura = d.altura;
    obj.forma = obj.forma || 'retangulo'; obj.semY0 = true;
  }
  function embrulharPecas() {
    const OT = window.ObjectTypes; if (!OT || !window.CableTraySystem) return false;
    let ok = true;
    PREF.forEach((pre) => {
      const d = OT.get('ct-' + pre + '-peca'); if (!d) { ok = false; return; } if (d._r367) return; d._r367 = true;
      ['buildMesh3D', 'draw2D', 'panelHtml'].forEach((fn) => {
        const f0 = d[fn]; if (typeof f0 !== 'function') return;
        d[fn] = function () { for (const a of arguments) if (a && typeof a === 'object' && typeof a.tipo === 'string' && /^ct-..-peca$/.test(a.tipo)) { garantirReceita(a); break; } return f0.apply(this, arguments); };
      });
    });
    return ok;
  }
  /* ─────────── B) variações numeradas numa lista só ─────────── */
  function chaveNum(rot) { const m = /^\s*\S+(?:\s\/\s\S+)?\s(\d+)(?:\.(\d+))?(?:[–-](\d+))?\b/.exec(String(rot || '')); return m ? [+m[1], m[2] ? +m[2] : 0] : null; }
  function embrulharApresentacao() {
    const A = window.ApresentacaoModelos; if (!A || typeof A._texto !== 'function') return false; if (A._texto._r367) return true;
    const t0 = A._texto;
    A._texto = function (tipo) {
      const r = t0.apply(this, arguments);
      try {
        const F = window.FamiliasObjetos350, L = r && r.d && r.d.modelos;
        if (F && F.famDe && F.famDe(tipo) && Array.isArray(L) && L.length > 1) {
          const com = L.map((x, i) => ({ x, i, k: chaveNum(x.rotulo) }));
          if (com.filter((q) => q.k).length >= 2) {
            com.sort((a, b) => { if (!a.k || !b.k) return (a.k ? -1 : b.k ? 1 : a.i - b.i); return a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.i - b.i; });
            r.d = Object.assign({}, r.d, { modelos: com.map((q) => q.x) });
          }
        }
      } catch (e) { /* lista como veio */ }
      return r;
    };
    A._texto._r367 = true; return true;
  }
  let n = 0; (function tentar() { const a = embrulharPecas(), b = embrulharApresentacao(); if ((!a || !b) && ++n < 200) setTimeout(tentar, 300); })();
  window.R367c = { demo, garantirReceita, chaveNum };
})();
