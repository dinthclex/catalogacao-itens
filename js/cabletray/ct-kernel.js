/* js/cabletray/ct-kernel.js — [147ª rodada] NÚCLEO GEOMÉTRICO do sistema de Eletrocalhas, Perfilados e Canaletas (CableTraySystem).
 *
 * Pedido (resumo): "Implemente um sistema de eletrocalhas, perfilados, canaletas com peças separadas [...] Atue como Engenheiro de Software Gráfico Sênior
 * [...] estrutura de código limpa, desacoplada, focada em performance gráfica de alta fidelidade."
 *
 * Este arquivo é MATEMÁTICA PURA (não depende de THREE nem do DOM): gera vértices/normais/UVs em "baldes" por material e, junto, a PEGADA 2D (vista de cima)
 * de cada pedaço. Assim a MESMA descrição da peça alimenta:
 *   • o 3D (CTKernel.MeshBuilder.toThree → THREE.Group, uma malha por material — poucos draw calls);
 *   • o 2D (pegada em polígonos, desenhada no canvas do mapa — o que se vê de cima é exatamente a geometria 3D);
 *   • as dimensões do objeto (caixa largura × profundidade × altura, sem precisar do THREE carregado).
 *
 * CONVENÇÃO DE EIXOS (igual ao Engine3D): X e Z = plano do mapa (Z = "y" do mapa 2D), Y = altura.
 * SEÇÃO TRANSVERSAL: cada peça é descrita por "chapas" (retângulos u0..u1 × v0..v1) no plano da seção; u = lateral, v = "para cima" da peça (lado da abertura/tampa).
 * Uma seção é VARRIDA ao longo de quadros {p, t, n}: p = ponto do eixo, t = tangente, n = normal (lado da abertura); s = t × n é o eixo lateral (u).
 */
(function (raiz) {
  'use strict';

  // ───────────── vetores 3D como arrays [x, y, z] ─────────────
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    /** Rotação de Rodrigues: gira v em torno do eixo unitário k pelo ângulo a (rad).  v' = v·cos a + (k × v)·sin a + k (k·v)(1 − cos a) */
    rot(v, k, a) {
      const c = Math.cos(a), s = Math.sin(a), kv = V.cross(k, v), d = V.dot(k, v) * (1 - c);
      return [v[0] * c + kv[0] * s + k[0] * d, v[1] * c + kv[1] * s + k[1] * d, v[2] * c + kv[2] * s + k[2] * d];
    },
    /** Componente de v perpendicular ao unitário k, normalizada (ou `fallback` se degenerar). */
    perp(v, k, fallback) { const d = V.dot(v, k), p = [v[0] - k[0] * d, v[1] - k[1] * d, v[2] - k[2] * d], l = V.len(p); return l < 1e-9 ? (fallback || [0, 1, 0]) : V.mul(p, 1 / l); },
  };

  // ───────────── quadros ao longo de um caminho ─────────────
  const Frames = {
    /** Trecho reto: 2 quadros (início e fim). */
    reta(p0, t, n, L) { t = V.norm(t); n = V.perp(n, t); return [{ p: p0.slice(), t, n }, { p: V.add(p0, V.mul(t, L)), t, n }]; },
    /** Arco: começa em p0 com tangente t e normal n; gira `ang` (rad) em torno do eixo unitário `eixo` com raio R (raio do EIXO da peça).
     *  O centro do arco fica em p0 + R·c, com c = eixo × t (direção para dentro da curva). Cada quadro gira p, t e n pelo mesmo ângulo — transporte paralelo exato. */
    arco(p0, t, n, eixo, R, ang, segs, chanfro) {
      if (chanfro) return Frames.arcoChanfrado(p0, t, n, eixo, R, ang);
      t = V.norm(t); eixo = V.norm(eixo); n = V.perp(n, t);
      const c = V.norm(V.cross(eixo, t)), centro = V.add(p0, V.mul(c, R)), r0 = V.sub(p0, centro), out = [];
      const N = Math.max(1, segs || Math.ceil(Math.abs(ang) / (Math.PI / 24)));
      for (let i = 0; i <= N; i++) { const a = ang * i / N; out.push({ p: V.add(centro, V.rot(r0, eixo, a)), t: V.rot(t, eixo, a), n: V.rot(n, eixo, a) }); }
      return out;
    },
    /** [148ª rodada] CURVA COM RECORTES A 45° (padrão das eletrocalhas): em vez do arco liso, trechos RETOS unidos por cortes em meia-esquadria.
     *  k = round(|ang| / 45°) dobras de β = ang/k cada (90° → 2 dobras de 45°, com um trecho do meio a 45°; 45° → 1 dobra). O polígono é CIRCUNSCRITO ao
     *  arco de raio R: mesmos pontos de tangência (T = R·tan(ang/2)) e mesmas tangentes de entrada/saída — a curva chanfrada encaixa onde a lisa encaixava.
     *  Trigonometria da meia-esquadria: cada trecho reto tem meio-comprimento a = R·tan(β/2) junto de cada canto; no CANTO a seção fica no plano
     *  BISSETOR (normal t_b = t girado de β/2) e o eixo da seção perpendicular ao eixo da dobra é ESTICADO por 1/cos(β/2) (o corte inclinado é mais
     *  largo que a chapa) — por isso o quadro do canto leva `su`/`nv` (vetores de POSIÇÃO de u e v), enquanto t/n (normais de sombreamento) são os do
     *  trecho: cada canto vira DOIS quadros no mesmo lugar (fim de um trecho, começo do outro) → aresta viva, sem sombreado "arredondado". */
    arcoChanfrado(p0, t, n, eixo, R, ang) {
      t = V.norm(t); eixo = V.norm(eixo); n = V.perp(n, t);
      const k = Math.max(1, Math.round(Math.abs(ang) / (Math.PI / 4))), b = ang / k, a = R * Math.tan(Math.abs(b) / 2), out = [{ p: p0.slice(), t, n }];
      const esticar = (e) => { const par = V.mul(eixo, V.dot(e, eixo)), per = V.sub(e, par); return V.add(par, V.mul(per, 1 / Math.cos(b / 2))); };
      let pos = p0.slice();
      for (let j = 0; j < k; j++) {
        const tj = V.rot(t, eixo, b * j), nj = V.rot(n, eixo, b * j), tj1 = V.rot(t, eixo, b * (j + 1)), nj1 = V.rot(n, eixo, b * (j + 1));
        pos = V.add(pos, V.mul(tj, j === 0 ? a : 2 * a));
        const tb = V.rot(t, eixo, b * (j + 0.5)), nb = V.rot(n, eixo, b * (j + 0.5)), sb = V.cross(tb, nb), su = esticar(sb), nv = esticar(nb);
        out.push({ p: pos.slice(), t: tj, n: nj, su, nv, canto: true }, { p: pos.slice(), t: tj1, n: nj1, su, nv, canto: true });
      }
      const tf = V.rot(t, eixo, ang), nf = V.rot(n, eixo, ang);
      out.push({ p: V.add(pos, V.mul(tf, a)), t: tf, n: nf });
      return out;
    },
    /** Torção (curva de inversão): o eixo da peça é reto, mas a normal gira `ang` em torno da tangente ao longo do comprimento L. */
    torcao(p0, t, n, L, ang, segs) {
      t = V.norm(t); n = V.perp(n, t); const N = Math.max(2, segs || 12), out = [];
      for (let i = 0; i <= N; i++) { const f = i / N; out.push({ p: V.add(p0, V.mul(t, L * f)), t, n: V.rot(n, t, ang * f) }); }
      return out;
    },
    /** Concatena listas de quadros, sem duplicar o quadro de emenda. */
    juntar(...listas) { const out = []; listas.forEach((l) => l.forEach((f, i) => { if (i === 0 && out.length && V.dist(out[out.length - 1].p, f.p) < 1e-7 && !f.canto) return; out.push(f); })); return out; },
  };

  // ───────────── construtor de malhas ─────────────
  class MeshBuilder {
    constructor() { this.baldes = {}; this.pegada = []; this.min = [Infinity, Infinity, Infinity]; this.max = [-Infinity, -Infinity, -Infinity]; this.semPegada = false; }

    _balde(mat) { return this.baldes[mat] || (this.baldes[mat] = { pos: [], nor: [], uv: [], idx: [] }); }
    _expande(p) { for (let i = 0; i < 3; i++) { if (p[i] < this.min[i]) this.min[i] = p[i]; if (p[i] > this.max[i]) this.max[i] = p[i]; } }

    /** Quadrilátero a-b-c-d (anti-horário visto pelo lado da normal). Normais por vértice opcionais (sombreamento suave em curvas). */
    quad(mat, a, b, c, d, uv, nrm) {
      const B = this._balde(mat), i0 = B.pos.length / 3;
      const fn = nrm ? null : V.norm(V.cross(V.sub(b, a), V.sub(d, a)));
      [a, b, c, d].forEach((p, k) => { B.pos.push(p[0], p[1], p[2]); const n = nrm ? nrm[k] : fn; B.nor.push(n[0], n[1], n[2]); const u = uv ? uv[k] : [0, 0]; B.uv.push(u[0], u[1]); this._expande(p); });
      B.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
    tri(mat, a, b, c, uv) {
      const B = this._balde(mat), i0 = B.pos.length / 3, fn = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
      [a, b, c].forEach((p, k) => { B.pos.push(p[0], p[1], p[2]); B.nor.push(fn[0], fn[1], fn[2]); const u = uv ? uv[k] : [0, 0]; B.uv.push(u[0], u[1]); this._expande(p); });
      B.idx.push(i0, i0 + 1, i0 + 2);
    }

    /** PEGADA 2D: casca convexa dos pontos projetados em XZ. */
    _pegada(pts) {
      if (this.semPegada) return;
      const P = pts.map((p) => [p[0], p[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (P.length < 3) return;
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
      for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 1e-12) lo.pop(); lo.push(p); }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 1e-12) hi.pop(); hi.push(p); }
      const h = lo.slice(0, -1).concat(hi.slice(0, -1));
      if (h.length >= 3) this.pegada.push(h);
    }

    /** VARREDURA: cada chapa {u0,u1,v0,v1, mat, face:{topo,base,esq,dir,tampas}, padrao} é extrudada ao longo dos quadros.
     *  UV: U = comprimento real percorrido por aquela aresta (m); V = coordenada transversal (m) — ou normalizada 0..1 se `chapa.vNorm`. */
    varrer(chapas, quadros, opc = {}) {
      if (!quadros || quadros.length < 2) return;
      // posição de (u, v) no quadro: eixos s = t × n e n — ou, num CANTO de meia-esquadria (arcoChanfrado), os vetores esticados su/nv do plano bissetor
      const ponto = (f, u, v) => { const s = f.su || V.cross(f.t, f.n), nn = f.nv || f.n; return [f.p[0] + s[0] * u + nn[0] * v, f.p[1] + s[1] * u + nn[1] * v, f.p[2] + s[2] * u + nn[2] * v]; };
      for (const ch of chapas) {
        if (ch.ate != null || ch.de != null) { this.varrer([{ ...ch, de: null, ate: null }], Frames.recortar(quadros, ch.de || 0, ch.ate == null ? Infinity : ch.ate), opc); continue; }
        const m = ch.mat, fm = ch.face || {}, cantos = [[ch.u0, ch.v0], [ch.u1, ch.v0], [ch.u1, ch.v1], [ch.u0, ch.v1]];
        // comprimento acumulado de cada canto (UV U real em curvas: a aresta de fora é mais longa que a de dentro)
        const acc = cantos.map(() => [0]);
        for (let k = 1; k < quadros.length; k++) cantos.forEach((c, j) => acc[j].push(acc[j][k - 1] + V.dist(ponto(quadros[k - 1], c[0], c[1]), ponto(quadros[k], c[0], c[1]))));
        const du = ch.u1 - ch.u0 || 1, dv = ch.v1 - ch.v0 || 1;
        const vu = (u) => (ch.vNorm ? (u - ch.u0) / du : u), vv = (v) => (ch.vNorm ? (v - ch.v0) / dv : v);
        for (let k = 0; k < quadros.length - 1; k++) {
          const f0 = quadros[k], f1 = quadros[k + 1], s0 = V.cross(f0.t, f0.n), s1 = V.cross(f1.t, f1.n);
          const P = (f, j) => ponto(f, cantos[j][0], cantos[j][1]);
          const a0 = P(f0, 0), b0 = P(f0, 1), c0 = P(f0, 2), d0 = P(f0, 3), a1 = P(f1, 0), b1 = P(f1, 1), c1 = P(f1, 2), d1 = P(f1, 3);
          const neg = (v) => [-v[0], -v[1], -v[2]];
          // face de baixo (v0): normal −n ; de cima (v1): +n ; esquerda (u0): −s ; direita (u1): +s
          if (fm.base !== false) this.quad(fm.base || m, a0, a1, b1, b0, [[acc[0][k], vu(ch.u0)], [acc[0][k + 1], vu(ch.u0)], [acc[1][k + 1], vu(ch.u1)], [acc[1][k], vu(ch.u1)]], [neg(f0.n), neg(f1.n), neg(f1.n), neg(f0.n)]);
          if (fm.topo !== false) this.quad(fm.topo || m, d0, c0, c1, d1, [[acc[3][k], vu(ch.u0)], [acc[2][k], vu(ch.u1)], [acc[2][k + 1], vu(ch.u1)], [acc[3][k + 1], vu(ch.u0)]], [f0.n, f0.n, f1.n, f1.n]);
          if (fm.esq !== false) this.quad(fm.esq || m, a0, d0, d1, a1, [[acc[0][k], vv(ch.v0)], [acc[3][k], vv(ch.v1)], [acc[3][k + 1], vv(ch.v1)], [acc[0][k + 1], vv(ch.v0)]], [neg(s0), neg(s0), neg(s1), neg(s1)]);
          if (fm.dir !== false) this.quad(fm.dir || m, b0, b1, c1, c0, [[acc[1][k], vv(ch.v0)], [acc[1][k + 1], vv(ch.v0)], [acc[2][k + 1], vv(ch.v1)], [acc[2][k], vv(ch.v1)]], [s0, s1, s1, s0]);
          if (!opc.semPegada && !ch.semPegada) this._pegada([a0, b0, c0, d0, a1, b1, c1, d1]);
        }
        if (fm.tampas !== false && !opc.semTampas) {
          const f0 = quadros[0], fN = quadros[quadros.length - 1];
          const p0 = cantos.map((c) => ponto(f0, c[0], c[1])), pN = cantos.map((c) => ponto(fN, c[0], c[1]));
          this.quad(m, p0[0], p0[1], p0[2], p0[3], null); this.quad(m, pN[0], pN[3], pN[2], pN[1], null);   // início olha para −t, fim para +t
        }
      }
    }

    /** Placa grossa a partir de um polígono PLANO (pontos 3D, anti-horário visto de `normal`): extrude `esp` no sentido da normal. Polígono em leque (estrelado no 1º ponto). */
    placa(mat, poli, normal, esp, uvFn) {
      const n = V.norm(normal), top = poli.map((p) => V.add(p, V.mul(n, esp)));
      const uv = uvFn || ((p) => [p[0] + p[2], p[1]]);
      for (let i = 1; i < poli.length - 1; i++) { this.tri(mat, top[0], top[i], top[i + 1], [uv(top[0]), uv(top[i]), uv(top[i + 1])]); this.tri(mat, poli[0], poli[i + 1], poli[i], [uv(poli[0]), uv(poli[i + 1]), uv(poli[i])]); }
      for (let i = 0; i < poli.length; i++) { const j = (i + 1) % poli.length; this.quad(mat, poli[i], poli[j], top[j], top[i], null); }
      this._pegada(poli.concat(top));
    }

    /** Caixa orientada: centro + 3 eixos unitários (ex, ey, ez) + meias-medidas. */
    caixa(mat, c, ex, ey, ez, hx, hy, hz) {
      const P = (sx, sy, sz) => [c[0] + ex[0] * hx * sx + ey[0] * hy * sy + ez[0] * hz * sz, c[1] + ex[1] * hx * sx + ey[1] * hy * sy + ez[1] * hz * sz, c[2] + ex[2] * hx * sx + ey[2] * hy * sy + ez[2] * hz * sz];
      const v = [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
      const f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]];
      f.forEach((q) => this.quad(mat, v[q[0]], v[q[1]], v[q[2]], v[q[3]], [[0, 0], [hx * 2, 0], [hx * 2, hy * 2], [0, hy * 2]]));
      this._pegada(v);
    }

    /** Cilindro de p0 a p1 (vergalhão, tubo de saída, parafuso). Normais suaves. */
    cilindro(mat, p0, p1, r, segs = 10, tampas = true) {
      const ax = V.norm(V.sub(p1, p0)), a = V.perp(Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax), b = V.cross(ax, a), L = V.dist(p0, p1), ring = [];
      for (let i = 0; i <= segs; i++) { const g = i / segs * Math.PI * 2, d = V.add(V.mul(a, Math.cos(g)), V.mul(b, Math.sin(g))); ring.push(d); }
      for (let i = 0; i < segs; i++) {
        const d0 = ring[i], d1 = ring[i + 1];
        this.quad(mat, V.add(p0, V.mul(d0, r)), V.add(p0, V.mul(d1, r)), V.add(p1, V.mul(d1, r)), V.add(p1, V.mul(d0, r)), [[i / segs, 0], [(i + 1) / segs, 0], [(i + 1) / segs, L], [i / segs, L]], [d0, d1, d1, d0]);
        if (tampas) { this.tri(mat, p1, V.add(p1, V.mul(d0, r)), V.add(p1, V.mul(d1, r))); this.tri(mat, p0, V.add(p0, V.mul(d1, r)), V.add(p0, V.mul(d0, r))); }
      }
      this._pegada(ring.map((d) => V.add(p0, V.mul(d, r))).concat(ring.map((d) => V.add(p1, V.mul(d, r)))));
    }

    /** Mescla outro builder (já em coordenadas finais). */
    juntar(o) {
      Object.keys(o.baldes).forEach((m) => { const A = this._balde(m), B = o.baldes[m], off = A.pos.length / 3; A.pos.push(...B.pos); A.nor.push(...B.nor); A.uv.push(...B.uv); B.idx.forEach((i) => A.idx.push(i + off)); });
      this.pegada.push(...o.pegada); this._expande(o.min); this._expande(o.max); if (o.partes377) (this.partes377 = this.partes377 || []).push(...o.partes377);
    }

    /** Aplica uma transformação afim (matriz 3×3 em colunas ex,ey,ez + translação) a tudo — usado para posicionar peças avulsas/reaproveitar construtores. */
    transformar(ex, ey, ez, t) {
      const T = (p) => [t[0] + ex[0] * p[0] + ey[0] * p[1] + ez[0] * p[2], t[1] + ex[1] * p[0] + ey[1] * p[1] + ez[1] * p[2], t[2] + ex[2] * p[0] + ey[2] * p[1] + ez[2] * p[2]];
      const R = (p) => [ex[0] * p[0] + ey[0] * p[1] + ez[0] * p[2], ex[1] * p[0] + ey[1] * p[1] + ez[1] * p[2], ex[2] * p[0] + ey[2] * p[1] + ez[2] * p[2]];
      this.min = [Infinity, Infinity, Infinity]; this.max = [-Infinity, -Infinity, -Infinity];
      Object.values(this.baldes).forEach((B) => {
        for (let i = 0; i < B.pos.length; i += 3) { const p = T([B.pos[i], B.pos[i + 1], B.pos[i + 2]]), n = R([B.nor[i], B.nor[i + 1], B.nor[i + 2]]); B.pos[i] = p[0]; B.pos[i + 1] = p[1]; B.pos[i + 2] = p[2]; B.nor[i] = n[0]; B.nor[i + 1] = n[1]; B.nor[i + 2] = n[2]; this._expande(p); }
      });
      if (this.partes377) this.partes377 = this.partes377.map((q) => Object.assign({}, q, { p: T(q.p), a: R(q.a), s: R(q.s), m: R(q.m) }));   // [377ª] partes soltas (tampa do condulete)
      if (this.portas378) this.portas378 = this.portas378.map((q) => Object.assign({}, q, { p: T(q.p), n: R(q.n) }));   // [378ª] bocas por onde a água entra e sai (js/agua-378-tipos.js)
      // pegada: os polígonos 2D são refeitos a partir dos pontos 3D? Não temos a altura — guardamos só XZ; aplicamos a parte XZ da transformação (válida para rotações em torno de Y).
      this.pegada = this.pegada.map((poli) => poli.map((q) => { const p = T([q[0], 0, q[1]]); return [p[0], p[2]]; }));
    }

    caixaLimite() { return { min: this.min.slice(), max: this.max.slice() }; }

    /** Converte em THREE.Group: UMA malha por material (BufferGeometry indexada). `mats` = { chave: THREE.Material }. */
    toThree(THREE, mats) {
      const g = new THREE.Group();
      Object.keys(this.baldes).forEach((k) => {
        const B = this.baldes[k]; if (!B.idx.length) return;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
        geo.setIndex(B.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.idx, 1) : new THREE.Uint16BufferAttribute(B.idx, 1));
        geo.computeBoundingSphere(); geo.computeBoundingBox();
        const mesh = new THREE.Mesh(geo, (mats && mats[k]) || (mats && mats._padrao) || new THREE.MeshStandardMaterial({ color: 0xb9c0c8 }));
        mesh.name = 'ct:' + k; mesh.userData.ctMat = k;
        g.add(mesh);
      });
      /* [377ª] partes que se mexem (tampa e parafusos dos conduletes): um grupo por peça, com eixos x = comprimento, y = largura, z = para fora */
      (this.partes377 || []).forEach((q, i) => {
        const TB = window.CTTubos; if (!TB || !TB.tampaCondulete) return; const f = new THREE.Group(), r = TB.tampaCondulete(q); f.matrix.makeBasis(new THREE.Vector3(...q.a), new THREE.Vector3(...q.s), new THREE.Vector3(...q.m)); f.matrix.decompose(f.position, f.quaternion, f.scale); f.position.set(...q.p); f.name = 'ct:condulete377'; f.userData.condulete377 = Object.assign({ i }, q);
        const t = r.tampa.toThree(THREE, mats); t.position.set(0, 0, q.ht); t.userData.parte = 'tampa377'; f.add(t); r.parafusos.forEach((b, k) => { const n = b.toThree(THREE, mats); n.position.set((k ? 1 : -1) * q.xf, 0, q.ht + 0.0026); n.userData.parte = 'parafuso377:' + k; f.add(n); }); g.add(f);
      });
      return g;
    }
  }

  /** [148ª rodada] Construtor NULO: mesma interface, não gera vértices — a ANÁLISE da rota (2D, lista de peças) roda os mesmos construtores sem pagar a
   *  malha (o 2D só precisa de trechos, nós, quadros e posições; antes cada redesenho da prévia montava a malha 3D inteira à toa). */
  class MeshBuilderNulo extends MeshBuilder {
    quad() {} tri() {} _pegada() {} varrer() {} placa() {} caixa() {} cilindro() {} juntar() {} transformar() {}
    toThree(THREE) { return new THREE.Group(); }
  }

  /** Recorta uma lista de quadros pelo comprimento do eixo [de, ate] (m), interpolando nas pontas — usado para abrir janelas em paredes (tês, cruzetas, saídas). */
  Frames.recortar = function (quadros, de, ate) {
    const acc = [0]; for (let i = 1; i < quadros.length; i++) acc.push(acc[i - 1] + V.dist(quadros[i - 1].p, quadros[i].p));
    const total = acc[acc.length - 1]; de = Math.max(0, de); ate = Math.min(total, ate);
    if (ate - de < 1e-6) return [];
    const em = (s) => { for (let i = 1; i < quadros.length; i++) if (s <= acc[i] + 1e-9) { const f = (s - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1), a = quadros[i - 1], b = quadros[i]; return { p: V.lerp(a.p, b.p, f), t: V.norm(V.lerp(a.t, b.t, f)), n: V.norm(V.lerp(a.n, b.n, f)) }; } return quadros[quadros.length - 1]; };
    const out = [em(de)]; for (let i = 0; i < quadros.length; i++) if (acc[i] > de + 1e-9 && acc[i] < ate - 1e-9) out.push(quadros[i]); out.push(em(ate));
    return out;
  };
  Frames.comprimento = (quadros) => { let s = 0; for (let i = 1; i < quadros.length; i++) s += V.dist(quadros[i - 1].p, quadros[i].p); return s; };

  const API = { V, Frames, MeshBuilder, MeshBuilderNulo };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CTKernel = API;
})(typeof window !== 'undefined' ? window : globalThis);
