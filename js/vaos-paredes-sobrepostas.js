/* =====================================================================================================================
 * js/vaos-paredes-sobrepostas.js — [341ª rodada, 11/11/2026] VÃO DE PORTA/JANELA EM PAREDES SOBREPOSTAS (window.VaosSobrepostos341)
 *
 * Pedido (verbatim): "Verifique o recorte da parede na 'Porta.032', parte da parede fica na passagem. Faça com que o 2D e o 3D correspondam
 * ao recorte que o marco precisa."
 *
 * CAUSA (IF-mapa): a Porta.032 está presa à Parede.021 (x −0,86 → 8,49 m), mas na MESMA linha há a Parede.023 (x 3,54 → 8,49 m, mesma base
 * 3,66 m e altura) sobreposta a ela. O vão só era recortado na parede-mãe: os 18 cm da Parede.023 que caem entre 3,54 e 3,73 m ficavam
 * inteiros dentro da passagem no 3D (no 2D o retângulo da porta é pintado por cima e escondia o pedaço — por isso não batiam).
 *
 * O QUE FAZ: para cada parede, lista as portas/janelas presas a OUTRAS paredes que estão na mesma linha que ela (paralelas, dentro da
 * espessura das duas) e cujo vão cai sobre ela (no comprimento e na altura). O 3D recorta o vão nelas também (malha, visão/oclusão, mira) e a
 * colisão libera a passagem quando a porta está aberta. Resultado guardado por mapa e refeito só quando paredes/aberturas mudam.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cache = new WeakMap();
  function assinatura(m) {
    let h = 0; const mix = (v) => { h = (Math.imul(h ^ Math.round((+v || 0) * 1000), 16777619)) | 0; };
    (m.walls || []).forEach((w) => { if (!w) return; mix(w.x1); mix(w.y1); mix(w.x2); mix(w.y2); mix(w.espessura); mix(w.elevacaoBase); mix(w.height); mix(w.piso); });
    [m.portas || [], m.janelas || []].forEach((L) => L.forEach((e) => { if (!e) return; mix(e.posAoLongoDaParede); mix(e.largura); mix(e.altura); mix(e.alturaPeitoril); mix(e.elevacaoBase); mix(e.parentWallId ? String(e.parentWallId).length : 0); }));
    return (m.walls || []).length + ':' + (m.portas || []).length + ':' + (m.janelas || []).length + ':' + h;
  }
  function calcular(m) {
    const out = new Map(), aP = m.alturaPiso || 2.8, walls = (m.walls || []).filter((w) => w && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > 1e-3);
    const porId = new Map(walls.map((w) => [w.id, w]));
    const info = walls.map((w) => { const dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz); return { w, ux: dx / len, uz: dz / len, len, esp: Math.max(0.005, +w.espessura || 0.15), b0: (w.piso || 0) * aP + (+w.elevacaoBase || 0), h: +w.height || 2.8 }; });
    const M = window.Mapping;
    [['porta', m.portas || []], ['janela', m.janelas || []]].forEach(([kind, L]) => L.forEach((el) => {
      if (!el || !el.parentWallId) return; const P = porId.get(el.parentWallId); if (!P) return;
      const q = M && M.resolveDoorWindowPos ? M.resolveDoorWindowPos(m, el) : { x: el.x, y: el.y };
      const pdx = P.x2 - P.x1, pdz = P.y2 - P.y1, pl = Math.hypot(pdx, pdz), pux = pdx / pl, puz = pdz / pl, pEsp = Math.max(0.005, +P.espessura || 0.15);
      const L2 = (+el.largura || (kind === 'porta' ? 0.8 : 1.2)) / 2;
      const y0 = (P.piso || 0) * aP + (+el.elevacaoBase || 0) + (+el.alturaPeitoril || 0);
      const y1 = y0 + (+el.altura || (kind === 'porta' ? 2.1 : 1.2)) + ((kind === 'porta' && el.bandeira === true && !(window.MetalDoors && MetalDoors.ehMetal(el))) ? (+el.alturaBandeira || 0.4) : 0);
      info.forEach((I) => {
        if (I.w === P) return;
        if (Math.abs(I.ux * puz - I.uz * pux) > 0.012) return;                             /* paralelas (≈ 0,7°) */
        const rx = q.x - I.w.x1, rz = q.y - I.w.y1, dist = Math.abs(rx * I.uz - rz * I.ux);
        if (dist > (I.esp + pEsp) / 2 - 0.002) return;                                       /* as espessuras se tocam */
        const tc = rx * I.ux + rz * I.uz; if (tc + L2 <= 1e-3 || tc - L2 >= I.len - 1e-3) return;
        if (y1 <= I.b0 + 1e-3 || y0 >= I.b0 + I.h - 1e-3) return;                           /* altura */
        let a = out.get(I.w.id); if (!a) out.set(I.w.id, (a = []));
        a.push({ el, kind, tc, y0: y0 - I.b0, y1: y1 - I.b0, largura: 2 * L2 });
      });
    }));
    return out;
  }
  /** aberturas de OUTRAS paredes que caem sobre a parede `w`: [{ el, kind, tc (m ao longo de w), y0, y1 (relativos à base de w), largura }] */
  function extras(m, w) {
    if (!m || !w) return null; let c = cache.get(m);
    if (!c || !c.fresco) {   /* a assinatura é conferida uma vez por tarefa (uma montagem inteira de paredes roda numa tarefa só) */
      const sig = assinatura(m); if (!c || c.sig !== sig) { c = { sig, map: calcular(m) }; cache.set(m, c); }
      c.fresco = true; const cc = c; Promise.resolve().then(() => { cc.fresco = false; });
    }
    return c.map.get(w.id) || null;
  }
  /** todas (para diagnóstico) */
  function todas(m) { extras(m, { id: '' }); const c = cache.get(m); return c ? c.map : new Map(); }
  window.VaosSobrepostos341 = { extras, todas };
})();
