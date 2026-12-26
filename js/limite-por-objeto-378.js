/* js/limite-por-objeto-378.js — [378ª rodada, lote 8] LIMITE DE TRIÂNGULOS POR OBJETO (window.LimiteObjeto378)
 *
 * Pedidos (verbatim): "Faça um projeto com todas as otimizações possíveis […] O objetivo é usar todos os itens do catálogo de objetos para testá-los
 * e verificar se estão funcionando." e, da 281ª, "As peças não podem desaparecer".
 *
 * DEFEITO ACHADO NO PROJETO: com o limite de triângulos do quadro ligado (200 mil), as esculturas do Apocalipse sumiam a poucos metros da câmera.
 * CAUSA (medida): uma só delas já gasta quase o quadro inteiro — trono 123 mil triângulos, dragão 68 mil, besta do mar 60 mil — e o que passa do limite
 * sai do quadro. O Low poly pouco ajuda (140 → 130 mil): ele tira lados de cilindros e esferas, e essas figuras são milhares de formas pequenas.
 *
 * O QUE FAZ: o objeto com mais triângulos do que o limite é montado já simplificado (meshoptimizer), com UM erro para o objeto todo: some primeiro o que
 * é menor do que o erro e a forma geral é a última a mudar. Cada malha continua sendo ela (material, textura, dobradiça, clique). Leva de 10 a 80 ms por
 * modelo, uma vez: os iguais usam a mesma malha, e a original pesada sai da memória.
 * Quem tem nível próprio no 🔻 Repoligonador (objeto, modelo ou tipo) não passa por aqui: vale o nível que a pessoa escolheu. Só no Ver em 3D: a Galeria e a
 * Apresentação mostram o modelo inteiro.
 * Chave: MapConfig.limiteObjeto378 = { ativo: false, tri: 12000 } (Configurações 3D › 🎯 Orçamento do quadro). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.LimiteObjeto378) return;
  const PADRAO = { ativo: false, tri: 12000 }, C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const cfg = () => { const c = Object.assign({}, PADRAO, C0().limiteObjeto378 || {}); c.tri = Math.max(500, Math.min(1000000, Math.round(+c.tri || PADRAO.tri))); return c; };
  const N = () => window.RepolNucleo375, est = { objetos: 0, ms: 0, reaproveitados: 0 }, INFO = new Map();
  let M = null; (function pronto(n) { const X = window.MeshoptSimplifier; if (X) X.ready.then(() => { M = X; }).catch(() => { /* sem WebAssembly: nada é simplificado */ }); else if (n < 100) setTimeout(() => pronto(n + 1), 200); })(0);
  const principal = (e) => !!(window.View3D && View3D._engine === e);
  /** o objeto entra na conta? Não, se a pessoa escolheu um nível para ele, para o modelo ou para o tipo */
  const livre = (o, kind) => { const R = window.Repol375; try { return !(R && R.nivelDe(o, kind).de); } catch (e) { return true; } };
  /** parte da chave dos protótipos (objetos iguais dividem a malha): muda com o limite e com o nível escolhido */
  const chave = (eng, o) => { const c = cfg(); return c.ativo && principal(eng) && livre(o) ? 'lim' + c.tri : ''; };
  const triDe = (m) => { const g = m.geometry; if (!m.isMesh || !g || !g.attributes || !g.attributes.position) return 0; return (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); };
  function conta(topos) { let s = 0; topos.forEach((t) => t.traverse((m) => { s += triDe(m); })); return Math.round(s); }

  /** a malha soldada p com erro de até `loc` metros (na escala dela); guarda cada tentativa na própria p */
  function reduz(p, loc) {
    const ch = 'l378|' + loc.toPrecision(5); let r = p.niveis378 && p.niveis378.get(ch); if (r) return r; if (!p.niveis378) p.niveis378 = new Map(); let ix = p.idx;
    if (ix.length > 36) try {
      const a = p.at ? M.simplifyWithAttributes(ix, p.wpos, 3, p.at, 5, p.pesos, loc < p.S * 0.04 ? p.trava : null, 0, loc, p.tex ? ['ErrorAbsolute', 'Prune', 'Permissive', 'ErrorClamped'] : ['ErrorAbsolute', 'Prune', 'ErrorClamped']) : M.simplify(ix, p.wpos, 3, 0, loc, ['ErrorAbsolute', 'Prune']); ix = a[0];
    } catch (e) { ix = p.idx; }
    r = { idx: ix, tris: ix.length / 3, caixas: null }; p.niveis378.set(ch, r); return r;
  }
  const soma = (O, erro) => { let s = 0; O.itens.forEach((i) => { const r = reduz(i.p, erro / i.esc); let d = r.tris; if (i.p.dupla.some((x) => x)) { d = 0; for (let t = 0; t < r.idx.length; t += 3) d += i.p.dupla[i.p.comp[r.idx[t]]] ? 2 : 1; } s += (d || (i.func ? 12 : 0)) * i.n; }); return s; };
  /** o menor erro que deixa o objeto dentro do limite: 7 tentativas, do milésimo a 3 % do tamanho dele. Acima de 3 % a figura perderia a forma: fica como está nele */
  function erroPara(O, alvo) {
    let a = O.S * 0.0002, b = O.S * 0.03, me = null; if (soma(O, b) > alvo) return b; me = b;
    for (let i = 0; i < 6; i++) { const e = Math.sqrt(a * b), t = soma(O, e); if (t <= alvo) { b = me = e; if (t > alvo * 0.88) break; } else a = e; } return me;
  }
  const PRONTAS = new WeakMap();   /* geometria original → geometria simplificada: cópias do mesmo protótipo não refazem a conta */
  /** simplifica as malhas de `topos` se passarem do limite. Devolve { antes, depois } ou null */
  function aplicar(eng, topos, kind, trocar) {
    const c = cfg(), n = N(), T = eng.THREE || window.THREE; if (!M || !n || !T) return null; const antes = conta(topos); if (antes <= c.tri) return null;
    const t0 = performance.now(); let todas = true; const pe = []; topos.forEach((t) => t.traverse((m) => { if (!m.isMesh || !n.serve(m)) return; const p = PRONTAS.get(m.geometry), q = p && p.get(c.tri); if (q) pe.push([m, q]); else todas = false; }));
    if (todas && pe.length) { pe.forEach(([m, q]) => { m.geometry = q; }); est.reaproveitados++; return { antes, depois: conta(topos) }; }
    const O = n.levantar(T, topos, null, kind ? 0.07 : 0); if (!O.itens.length) return null; const e = erroPara(O, Math.max(c.tri * 0.25, c.tri - O.fixos));
    O.itens.forEach((i) => {
      const g0 = i.m.geometry, r = reduz(i.p, e / i.esc); let P = PRONTAS.get(g0); if (!P) PRONTAS.set(g0, (P = new Map())); let g = P.get(c.tri);
      if (!g) { g = r.tris >= i.p.tris * 0.96 && i.p.trisOrig - i.p.tris < 12 ? g0 : n.montar(T, i.p, r, i.func); if (g !== g0) g.userData.limite378 = true; P.set(c.tri, g); const Q = new Map(); Q.set(c.tri, g); PRONTAS.set(g, Q); }
      if (g !== g0) { i.m.geometry = g; if (i.m.isInstancedMesh && i.m.computeBoundingSphere) i.m.boundingSphere = null; if (trocar) try { g0.dispose(); } catch (er) { /* ignora */ } }
    });
    O.itens.forEach((i) => { i.p.niveis378 = null; }); est.objetos++; est.ms += performance.now() - t0; return { antes, depois: conta(topos), erro: e };
  }
  /** chamado por ObjetosDetalhados.construir antes de guardar o protótipo: a cópia guardada já é a leve */
  function noPrototipo(eng, obj, g) { try { if (!chave(eng, obj)) return; const r = aplicar(eng, [g], null, true); if (r) g.userData.lim378 = [r.antes, r.depois]; } catch (e) { console.warn('[378ª] limite por objeto', obj && obj.tipo, e); } }
  /** chamado pelo Repoligonador depois que o motor monta o objeto (ou a porta/janela) */
  function montou(eng, el, kind, topos) {
    if (!el || !cfg().ativo || !principal(eng) || !livre(el, kind)) { if (el) INFO.delete(el.id); return; }
    if (topos.some((t) => t.userData && (t.userData.lod351 || t.userData.assadorRaiz))) { INFO.delete(el.id); return; }
    let r = aplicar(eng, topos, kind); const g = topos.find((t) => t.userData && t.userData.lim378); if (g) r = { antes: g.userData.lim378[0], depois: r ? r.depois : conta(topos) }; if (r) INFO.set(el.id, r); else INFO.delete(el.id);
  }
  /** texto do painel de propriedades (Repoligonador) */
  const fmt = (v) => Math.round(v).toLocaleString('pt-BR');
  function texto(o) { const i = o && INFO.get(o.id); return i ? 'O limite por objeto das Configurações 3D (🎯 Orçamento do quadro) está em ' + fmt(cfg().tri) + ' triângulos: este tem ' + fmt(i.antes) + ' e é desenhado com <b>' + fmt(i.depois) + '</b>.' : ''; }

  /* ───────── Configurações 3D: linha do 🎯 Orçamento do quadro ───────── */
  function linha() {
    const ref = document.querySelector('#mc-orc373 [data-orc373-w="tri"]'); if (!ref || document.getElementById('mc-limobj378')) return; const c = cfg(), d = document.createElement('div'); d.id = 'mc-limobj378'; d.style.cssText = 'margin-top:6px';
    d.innerHTML = '<label style="display:flex;gap:6px;align-items:center" title="O objeto com mais triângulos do que isto é montado já simplificado: some primeiro o que é miúdo, a forma geral fica, e portas, botões e cliques continuam. Assim um objeto muito detalhado não gasta sozinho o limite do quadro. Quem tem nível próprio no 🔻 Repoligonador fica com o nível escolhido."><input type="checkbox" data-l378="ativo"' + (c.ativo ? ' checked' : '') + '> Limitar também os triângulos de cada objeto</label>'
      + '<label data-l378-w style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin-top:4px' + (c.ativo ? '' : ';opacity:.45') + '" title="Referência: uma cadeira tem de 300 a 3.000 triângulos; uma escultura do Apocalipse, até 140 mil.">Máximo por objeto <input type="number" data-l378="tri" min="500" max="1000000" step="500" value="' + c.tri + '" style="width:120px"' + (c.ativo ? '' : ' disabled') + '></label>';
    ref.insertAdjacentElement('afterend', d);
    d.addEventListener('change', (e) => {
      const k = e.target.dataset.l378; if (!k) return; e.stopPropagation(); const v = k === 'ativo' ? e.target.checked : Math.max(500, Math.min(1000000, Math.round(+e.target.value || PADRAO.tri)));
      if (k === 'ativo') { const w = d.querySelector('[data-l378-w]'), i = w.querySelector('input'); w.style.opacity = v ? '' : '.45'; i.disabled = !v; } else e.target.value = v; MapConfig.set({ limiteObjeto378: Object.assign({}, C0().limiteObjeto378 || {}, { [k]: v }) });
    });
  }
  setInterval(() => { try { linha(); } catch (e) { /* ignora */ } }, 700);
  /* mudou o limite com o Ver em 3D aberto: a cena é montada de novo (os protótipos guardam a malha já simplificada) */
  (function ligar(n) {
    if (!window.MapConfig || !MapConfig.onChange) { if (n < 100) setTimeout(() => ligar(n + 1), 200); return; } const sig = () => { const c = cfg(); return c.ativo ? String(c.tri) : ''; }; let ult = null;
    MapConfig.onChange(() => { const s = sig(); if (ult === null) ult = s; if (s === ult) return; ult = s; const V = window.View3D; try { if (V && V._engine && V._engine._ready && V._container && V._container.isConnected && V._rebuildScene) V._rebuildScene({ completo: true }); } catch (e) { /* ignora */ } }); setTimeout(() => { if (ult === null) ult = sig(); }, 1500);
  })(0);
  window.LimiteObjeto378 = { cfg, PADRAO, est, INFO, chave, noPrototipo, montou, texto, aplicar, conta };
})();
