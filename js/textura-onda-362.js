/* js/textura-onda-362.js — [362ª, lote C] TEXTURA "MODELO ONDA" (PISO INTERTRAVADO DE 16 FACES, TAMBÉM CHAMADO DENTADO) (window.TexturaOnda362).
 *
 * Pedido (verbatim): "Uma nova textura, modelo onda ou dentado. Foto: 'modelo onda.jpg'. Pesquise sobre este tipo de pedra, medidas, disposição.
 * Faça um padrão de textura para esse tipo de chão. Deve ser possível colocar essa textura nos objetos Piso, Viga, Pilar, Escada, Patamar."
 *
 * Pesquisa (assets/pesquisas/textura-modelo-onda-362.md): bloco de concreto intertravado "onda" / "16 faces" — peça de 22 × 11 cm (há também
 * 24 × 11 cm), espessuras usuais de 6, 8 e 10 cm conforme o tráfego (100/140/180 kg/m²), lados compridos ondulados (dentes que se encaixam no
 * vizinho), juntas de poucos milímetros preenchidas com areia fina. Na foto: fileiras corridas com cada fileira deslocada meia peça (amarração
 * "em fileira"), concreto cinza com agregado aparente e musgo nas juntas.
 *
 * Como fica no app:
 *  • Piso (e Patamar, e o piso da Rampa): "Desenho de referência" → "Piso intertravado — modelo onda (16 faces, 22 × 11 cm)" (com a mesma
 *    escala real em metros dos outros desenhos de piso).
 *  • Viga, Pilar, Escada e qualquer objeto: 📚 Biblioteca de materiais › Pedras e cerâmicas › "Intertravado modelo onda".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const L = 22, W = 11, J = 0.45, TILE = 44;   /* cm: peça, junta, ladrilho da textura (2 peças × 4 fileiras) */
  /** contorno de uma peça de 16 faces (cm, origem no canto de cima à esquerda): lados compridos com 3 "ondas", lados curtos com um bico */
  function peca(x0, y0, r) {
    const d = 1.1, n = 3, P = [];
    const j = () => (r ? (r() - 0.5) * 0.5 : 0);
    for (let i = 0; i <= 2 * n; i++) P.push([x0 + L * i / (2 * n) + j(), y0 + (i % 2 ? d : 0) + j()]);
    P.push([x0 + L + d * 0.6, y0 + W / 2]);
    for (let i = 2 * n; i >= 0; i--) P.push([x0 + L * i / (2 * n) + j(), y0 + W - (i % 2 ? 0 : d) + j()]);
    P.push([x0 - d * 0.6, y0 + W / 2]);
    return P;
  }
  function desenhar(g, N, r, cores) {
    const k = N / TILE; g.fillStyle = cores.junta; g.fillRect(0, 0, N, N);
    for (let row = -1; row <= TILE / W; row++) {
      const off = (row % 2 ? L / 2 : 0);
      for (let col = -1; col <= TILE / L; col++) {
        const P = peca(col * L + off + J / 2, row * W + J / 2, r);
        const tom = cores.base(r ? r() : 0.5);
        [[0, 0], [TILE, 0], [-TILE, 0], [0, TILE], [0, -TILE]].forEach(([dx, dy]) => {
          g.beginPath(); P.forEach(([x, y], i) => { const X = (x + dx) * k, Y = (y + dy) * k; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath();
          g.fillStyle = tom; g.fill(); g.strokeStyle = cores.junta; g.lineWidth = J * k; g.stroke();
        });
      }
    }
    /* agregado aparente (pontinhos claros e escuros) */
    for (let i = 0; i < N * N / 28; i++) { const v = r ? r() : 0.5; g.fillStyle = v < 0.5 ? cores.claro : cores.escuro; g.fillRect((r ? r() : 0.5) * N, (r ? r() : 0.5) * N, 1 + (r ? r() : 0) * 1.4, 1 + (r ? r() : 0) * 1.4); }
    /* reforça as juntas por cima do pontilhado */
    for (let row = -1; row <= TILE / W; row++) { const off = (row % 2 ? L / 2 : 0); for (let col = -1; col <= TILE / L; col++) { const P = peca(col * L + off + J / 2, row * W + J / 2, null); g.beginPath(); P.forEach(([x, y], i) => { if (i) g.lineTo(x * k, y * k); else g.moveTo(x * k, y * k); }); g.closePath(); g.strokeStyle = cores.junta; g.lineWidth = J * k * 1.1; g.stroke(); } }
  }
  const CINZA = { junta: '#46493f', base: (t) => { const v = 120 + t * 26 | 0; return 'rgb(' + v + ',' + (v + 1) + ',' + (v - 2) + ')'; }, claro: 'rgba(205,200,192,.55)', escuro: 'rgba(55,55,52,.45)' };
  const NEUTRO = { junta: '#4a4a4a', base: (t) => { const v = 205 + t * 30 | 0; return 'rgb(' + v + ',' + v + ',' + v + ')'; }, claro: 'rgba(255,255,255,.45)', escuro: 'rgba(120,120,120,.4)' };
  const semente = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ── 1. Biblioteca de materiais (Viga, Pilar, Escada e qualquer objeto) ── */
  (function bib(n) {
    const B = window.BibliotecaMateriais; if (!B || !B.adicionar) { if (n < 100) setTimeout(() => bib(n + 1), 200); return; }
    if (B.MAT.intertravado_onda) return;
    B.adicionar([['intertravado_onda', 'Intertravado modelo onda (16 faces, 22 × 11 cm)', 'pedra', '#8d8f88', 0.92, 0, 'onda362', TILE / 100]], { onda362: (g, N, r) => desenhar(g, N, r, NEUTRO) });
  })(0);

  /* ── 2. Desenho de referência do Piso (Piso, Patamar, piso da Rampa) ── */
  let texCor = null;
  function texturaPiso(T) {
    if (texCor && texCor._T === T) return texCor;
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; desenhar(cv.getContext('2d'), N, semente(362), CINZA);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(100 / TILE, 100 / TILE); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true, odCompartilhado: true }; t._T = T; texCor = t; return t;
  }
  (function piso(n) {
    const PC = window.PisoCustom, E = window.Engine3D; if (!PC || !PC.PADROES || !E || !E.prototype || !E.prototype._getProceduralFloorTexture) { if (n < 150) setTimeout(() => piso(n + 1), 200); return; }
    if (PC.PADROES.onda362) return;
    PC.PADROES.onda362 = 'Piso intertravado — modelo onda (16 faces, 22 × 11 cm)';
    const k0 = PC.kindDe; PC.kindDe = function (pad, obj) { if (pad === 'onda362') return 'onda362'; return k0.apply(this, arguments); };
    /* mesmo contrato do motor: repeat = (largura ÷ ladrilho, profundidade ÷ ladrilho) — com (1, 1) o UV é em metros */
    const cache = new Map();
    const f0 = E.prototype._getProceduralFloorTexture; E.prototype._getProceduralFloorTexture = function (kind, lw, ld) {
      if (kind !== 'onda362') return f0.apply(this, arguments);
      const base = texturaPiso(this.THREE), rw = Math.max(0.01, +lw || 1), rd = Math.max(0.01, +ld || 1), ch = rw.toFixed(3) + 'x' + rd.toFixed(3);
      let t = cache.get(ch); if (!t || t._T !== this.THREE) { t = base.clone(); t.needsUpdate = true; t.repeat.set(rw * 100 / TILE, rd * 100 / TILE); t._T = this.THREE; t.userData = { compartilhado: true, odCompartilhado: true }; cache.set(ch, t); }
      return t;
    };
  })(0);
  /* ── 3. o mesmo desenho no 2D (planta), quando o piso usa o modelo onda ── */
  let pad2D = null;
  window.TexturaOnda362 = { desenhar, texturaPiso, TILE, peca, padrao2D(ctx) { if (!pad2D) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; desenhar(cv.getContext('2d'), 128, semente(7), CINZA); pad2D = cv; } return ctx.createPattern(pad2D, 'repeat'); } };
})();
