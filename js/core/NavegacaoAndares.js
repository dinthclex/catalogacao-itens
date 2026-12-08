/* js/core/NavegacaoAndares.js — [172ª rodada, 06/10/2026] GRAFO DE NAVEGAÇÃO ENTRE ANDARES (window.NavegacaoAndares).
 *
 * Pedido (3 prompt-IA mapas em texto.txt): "Adicione a escada como uma aresta de transição vertical estável no grafo de navegação do cenário.
 * Os personagens autômatos (Ovelha e Urso de Pelúcia) devem reconhecer o objeto eee como o único caminho válido para transitar entre andares."
 *
 * Nós = andares (o `piso` numérico dos objetos/paredes; Y do andar = piso × map.alturaPiso). Arestas = escadas que vencem um pé-direito:
 *   escada (objeto 'escada') com altura ≥ 60 % do pé-direito liga o andar dela (obj.piso + elevação) ao andar onde o último degrau chega.
 *   Cada aresta guarda o PÉ (ponto no andar de baixo, 45 cm antes do 1º degrau) e o TOPO (45 cm depois do último degrau, no andar de cima),
 *   além do sentido da subida — o personagem anda até o pé, sobe pelos degraus (Y acompanha o plano da escada) e só então troca de andar.
 * Não há outro jeito de mudar de andar: rota(map, a, b) faz busca em largura só por essas arestas; sem escada ligando, devolve null.
 */
(function () {
  'use strict';
  const NavegacaoAndares = {
    FOLGA: 0.45,
    H(map) { return (map && map.alturaPiso) || 2.8; },
    /** Escadas que ligam andares: [{ escada, de, para, pe:{x,z}, topo:{x,z}, g:{x,z} (sentido da subida), prof, alt }]. */
    arestas(map) {
      const H = this.H(map), out = [];
      ((map && map.objects) || []).forEach((o) => {
        if (o.tipo !== 'escada') return;
        const alt = Math.max(0.05, o.alturaEscada || o.altura || 2.0); if (alt < H * 0.6) return;
        const base = (o.piso || 0) + Math.round((o.elevacao || 0) / H), para = base + Math.max(1, Math.round(alt / H));
        const a = o.angulo || 0, gx = -Math.sin(a), gz = Math.cos(a), prof = Math.max(0.05, o.profundidade || 3.0);
        /* folga além do 1º/último degrau: 45 cm, ou menos se houver parede logo ali (a escada encostada numa parede) */
        const folga = (sx, sz, sinal, piso) => { for (const f of [this.FOLGA, 0.25, 0.12]) { const ex = o.x + sinal * gx * (prof / 2), ez = o.y + sinal * gz * (prof / 2); if (this.livre(map, piso, ex, ez, ex + sinal * gx * (f + 0.1), ez + sinal * gz * (f + 0.1))) return f; } return 0.08; };
        const kPe = prof / 2 + folga(0, 0, -1, base), kTopo = prof / 2 + folga(0, 0, 1, para);
        out.push({ escada: o, de: base, para, pe: { x: o.x - gx * kPe, z: o.y - gz * kPe }, topo: { x: o.x + gx * kTopo, z: o.y + gz * kTopo }, g: { x: gx, z: gz }, prof, alt });
      });
      return out;
    },
    /** Segmento (x0,z0)→(x1,z1) sem atravessar parede do andar `piso`? */
    livre(map, piso, x0, z0, x1, z1) {
      const d = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), A = [x0, z0], B = [x1, z1];
      return !((map && map.walls) || []).some((w) => (w.piso || 0) === piso && (() => { const C = [w.x1, w.y1], D = [w.x2, w.y2]; return d(A, B, C) * d(A, B, D) < 0 && d(C, D, A) * d(C, D, B) < 0; })());
    },
    /** Grafo: { andares: [n…], arestas (com o sentido de volta também: subir = true/false) }. */
    grafo(map) {
      const ar = this.arestas(map), andares = new Set([0]);
      ((map && map.walls) || []).forEach((w) => andares.add(w.piso || 0)); ((map && map.objects) || []).forEach((o) => andares.add(o.piso || 0));
      const lig = [];
      ar.forEach((e) => { andares.add(e.de); andares.add(e.para); lig.push(Object.assign({ subir: true, origem: e.de, destino: e.para }, e)); lig.push(Object.assign({ subir: false, origem: e.para, destino: e.de }, e)); });
      return { andares: [...andares].sort((a, b) => a - b), arestas: lig };
    },
    /** Sequência de arestas (escadas) do andar `a` ao `b` (busca em largura), [] se a = b, null se não há escada que ligue. */
    rota(map, a, b) {
      if (a === b) return [];
      const G = this.grafo(map), ant = new Map([[a, null]]), fila = [a];
      while (fila.length) {
        const n = fila.shift(); if (n === b) break;
        G.arestas.filter((e) => e.origem === n).forEach((e) => { if (!ant.has(e.destino)) { ant.set(e.destino, e); fila.push(e.destino); } });
      }
      if (!ant.has(b)) return null;
      const r = []; let n = b; while (n !== a) { const e = ant.get(n); r.unshift(e); n = e.origem; }
      return r;
    },
    /** Andares alcançáveis a partir de `a` (inclui `a`). */
    alcancaveis(map, a) { return this.grafo(map).andares.filter((n) => this.rota(map, a, n)); },
  };
  window.NavegacaoAndares = NavegacaoAndares;
})();
