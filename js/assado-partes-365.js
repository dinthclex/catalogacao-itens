/* js/assado-partes-365.js — [365ª, lote 2] PARTES QUE GIRAM/ANDAM EM OBJETOS ASSADOS (window.AssadoPartes365).
 *
 * Pedidos (verbatim, resumidos): "Wimshurst […] as rodas param de girar mesmo ligada"; "Animais […] otimização para os objetos que se movem,
 * mesmo assados"; serra de fita: "o pistão hidráulico deve acompanhar a mesa".
 * CAUSA (medida): o "🔥 Assar automaticamente" (padrão ligado) funde os objetos parados por material. Os volantes da serra, os discos da
 * Wimshurst, a roda do dínamo, hélices e engrenagens são PARTES NOMEADAS (userData.parte / odGira / giro282 / giro363) que os scripts giram a
 * cada quadro — mas a cópia desenhada é a da malha fundida, congelada na pose do momento em que a célula foi assada: a parte de verdade girava
 * escondida. Só as folhas de porta/janela e as partes "móveis" (gavetas, tampas) eram vigiadas (Assador.vigiarPortas, assado-fantasmas-364d).
 * O QUE FAZ: 4×/s, para cada objeto ASSADO da cena, compara a pose de cada parte nomeada com a pose de montagem (userData._pose0, gravada por
 * ObjDet ao montar a parte — é a que a malha fundida congelou) e com a última vista; a parte que saiu dela sai da fusão na hora
 * (Assador.soltarNo354: apaga a cópia parada, devolve a parte ao desenho, marca semAssar para não ser fundida de novo) — o resto do objeto
 * continua assado (as peças paradas seguem juntas por material). Funciona para qualquer objeto, presente ou futuro, sem lista de tipos.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const est = { soltas: 0, varreduras: 0, ultimas: [] };
  const CACHE = new WeakMap();   /* top → [nós candidatos] */
  const anima = (u) => u && (u.parte || u.odGira || u.giro282 || u.giro363 || u.anima365);
  const pose = (n) => { const r = n.rotation, p = n.position, s = n.scale; return r.x.toFixed(4) + ',' + r.y.toFixed(4) + ',' + r.z.toFixed(4) + '|' + p.x.toFixed(4) + ',' + p.y.toFixed(4) + ',' + p.z.toFixed(4) + '|' + s.x.toFixed(3) + ',' + s.y.toFixed(3) + ',' + s.z.toFixed(3) + '|' + (n.visible ? 1 : 0); };
  function candidatos(top) {
    let L = CACHE.get(top); if (L) return L; L = [];
    top.traverse((n) => { if (n === top || n.isMesh && !n.children.length && !anima(n.userData)) return; if (anima(n.userData) && !n.userData.semAssar) L.push(n); });
    CACHE.set(top, L); return L;
  }
  function varrer(eng) {
    const A = window.Assador, st = eng && eng._as; if (!A || !A.soltarNo354 || !st || !st.celulas || !st.celulas.size) return 0;
    est.varreduras++; let n = 0; const vistos = new Set();
    st.celulas.forEach((C) => { if (!C.tops) return; C.tops.forEach((info, top) => {
      if (vistos.has(top) || !top.parent) return; vistos.add(top);
      const L = candidatos(top); if (!L.length) return;
      for (let i = L.length - 1; i >= 0; i--) {
        const no = L[i]; if (no.userData.semAssar) { L.splice(i, 1); continue; }
        const k = pose(no); if (no.userData._pose365 == null) { no.userData._pose365 = no.userData._pose0 || k; }   /* compara com a pose de MONTAGEM (a que a malha assada congelou), não só com a 1ª vista */
        if (no.userData._pose365 === k) continue;
        const id = top.userData && top.userData.odObjId, ref = id && eng.mapData && (eng.mapData.objects || []).find((o) => o.id === id);
        let ok = false; try { ok = A.soltarNo354(eng, no, ref || null); } catch (e) { ok = false; }
        no.traverse((c) => { c.userData.semAssar = true; });
        if (ref && A.marcarSujo) { try { A.marcarSujo(ref); } catch (e) { /* ignora */ } }
        L.splice(i, 1); n++; est.soltas++; est.ultimas.push((ref ? ref.tipo : '?') + ':' + (no.userData.parte || 'gira') + (ok ? '' : ' (já solta)')); if (est.ultimas.length > 30) est.ultimas.shift();
      }
    }); });
    return n;
  }
  let tU = 0;
  setInterval(() => {
    const V = window.View3D, E = V && V._engine; if (!E || !V._container || !V._container.isConnected) return;
    const ag = performance.now(); if (ag - tU < 240) return; tU = ag;
    try { varrer(E); } catch (e) { /* ignora */ }
  }, 250);
  window.AssadoPartes365 = { est, varrer };
})();
