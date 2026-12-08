/* [317ª] "A sistemática de andar sobre as superfícies dos novos objetos (como chão) deve funcionar."
   window.Superficies317 — superfícies andáveis de objetos grandes, em vários níveis. Cada tipo registra
   fn(o, lx, lz, modelo) → [alturas] (em metros acima da elevação do objeto; lx/lz no referencial local do objeto: x = largura, z = profundidade).
   · Mapping.alturaDoPiso(…, { limite }) (gravidade do Ver em 3D: pés + degrau máximo): vale a MAIS ALTA superfície que não passa do limite
     — dá para subir degrau a degrau, ficar em cada andar e passar por baixo de lajes;
   · sem limite (2D, cliques): vale a mais baixa (o chão do objeto);
   · fora de todas as superfícies: o chão onde o objeto está (antes o volume inteiro do objeto valia como um bloco de 48–56 m que a
     gravidade ignorava: o personagem caía direto).
   Tipos: torre-pisa (praça, térreo, 6 andares — poço e galeria —, escada helicoidal de 294 degraus, cela dos sinos e terraço, com a
   inclinação), coliseu (arena ou hipogeu, pódio, 14 degraus da cávea, galerias dos 3 andares de arcadas) e estadio-futebol (fileiras das
   arquibancadas retas e da oval do olímpico). */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const SUP = {};
  let _lim = null;
  function registrar(tipo, fn) { SUP[tipo] = fn; }
  const modeloDe = (o) => { try { return window.ObjDet && ObjDet.modeloDe ? ObjDet.modeloDe(o) : o.modelo; } catch (e) { return o.modelo; } };

  /* ───── Torre de Pisa ───── */
  registrar('torre-pisa', (o, lx, lz, mod) => {
    const P = window.Monumentos316 && Monumentos316.PISA; if (!P || !P.pisos) return null;
    const inc = (P.INCL[mod] != null ? P.INCL[mod] : 3.97) * Math.PI / 180, th = -inc, sn = Math.sin(th), cs = Math.cos(th), out = [];
    const em = (h) => { const xp = (lx + h * sn) / cs; return { xp, r: Math.hypot(xp, lz), f: Math.atan2(lz, xp), y: xp * sn + h * cs }; };
    P.pisos().forEach(([h, ok]) => { const q = em(h); if (ok(q.r, q.f)) out.push(q.y); });
    /* escada helicoidal no corredor */
    const q0 = em(0.6); if (q0.r >= P.rI + P.sk - 0.08 && q0.r <= P.rE + 0.08) {
      for (let k = 0; k * P.porVolta < P.nDeg + P.porVolta; k++) {
        let h = 0.6 + k * P.porVolta * P.hs, i = -1;
        for (let it = 0; it < 2; it++) { const q = em(h); let rel = (q.f - P.a0) % TAU; if (rel < 0) rel += TAU; i = k * P.porVolta + Math.floor(rel / P.dA) + 1; h = 0.6 + i * P.hs; }
        if (i >= 1 && i <= P.nDeg) out.push(em(h).y);
      }
    }
    return out;
  });

  /* ───── Coliseu ───── */
  registrar('coliseu', (o, lx, lz, mod) => {
    const C = window.Monumentos316 && Monumentos316.COL; if (!C) return null;
    const ruina = mod === 'ruina', A = C.A, B = C.B, [ar, br] = C.arena, out = [0];
    const dentro = (a, b) => (lx / a) ** 2 + (lz / b) ** 2 <= 1;
    if (!dentro(A + 0.6, B + 0.6)) return out;
    if (dentro(ar, br)) { out.push(ruina ? -5.65 : 0.3); return out; }
    if (dentro(ar + 3.2, br + 3.2)) out.push(4.0);   /* pódio (muro da arena) */
    /* cávea: 14 degraus do pódio até o ático */
    const a0 = ar + 2, b0 = br + 2, a1 = A - C.prof, b1 = B - C.prof;
    if (!dentro(a0, b0) && dentro(a1, b1)) {
      let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const f = (lo + hi) / 2; if (dentro(a0 + (a1 - a0) * f, b0 + (b1 - b0) * f)) hi = f; else lo = f; }
      const k = Math.min(13, Math.floor(hi * 14)); if (!(ruina && k > 10)) out.push(4 + 34 * (k + 1) / 14);
    }
    /* galerias das arcadas (anel externo): piso de cada andar */
    if (!dentro(a1 - 0.3, b1 - 0.3)) C.andares.forEach(([y0], li) => { if (!(ruina && li >= 1 && lz > 0)) out.push(y0 + (li ? 0.4 : 0)); });
    return out;
  });

  /* ───── Estádio de futebol ───── */
  const EST = { estadio: { arq: true }, ferradura: { arq: true, ferr: true }, arena: { arq: true }, olimpico: { pista: true } };
  registrar('estadio-futebol', (o, lx, lz, mod) => {
    const LF = window.LogisticaFutebol, an = LF && (LF.ANEIS317 && LF.ANEIS317[mod] || (/^(maracana|wembley|san_siro)$/.test(mod) && LF.aneisDe ? LF.aneisDe(mod) : null));
    if (an) { const out = [0]; an.forEach((f) => { if (LF.dentroForma(f, lx, lz, 1) && !LF.dentroForma(f, lx, lz, 0)) out.push(f.y); }); return out; }   /* [317ª] estádios icônicos: cada anel de degraus */
    const s = EST[mod]; if (!s) return null; const out = [0];
    const L = 105, W = 68;
    if (s.pista) {
      const Lr = 84.39, R1 = 36.5 + 8 * 1.22, ax = Math.abs(lx), d = ax <= Lr / 2 ? Math.abs(lz) : Math.hypot(ax - Lr / 2, lz);
      const f = Math.floor((d - (R1 + 5)) / 0.8); if (f >= 0 && f < 20) out.push(1.0 + f * 0.4);
      return out;
    }
    const nF = 22, recuo = 8;
    const lados = [[L + 10, 0, W / 2 + recuo, 0], [L + 10, 0, -(W / 2 + recuo), Math.PI], [W + 4, L / 2 + recuo, 0, -Math.PI / 2]]; if (!s.ferr) lados.push([W + 4, -(L / 2 + recuo), 0, Math.PI / 2]);
    lados.forEach(([comp, x0, z0, ps]) => {
      const dx = lx - x0, dz = lz - z0, xl = dx * Math.cos(ps) - dz * Math.sin(ps), zl = dx * Math.sin(ps) + dz * Math.cos(ps);
      if (Math.abs(xl) > comp / 2) return;
      if (zl >= 0 && zl <= nF * 0.8) out.push(1.2 + Math.floor(zl / 0.8) * 0.4);
      else if (zl > -0.3 && zl < 0) out.push(1.2);
    });
    return out;
  });

  /* ───── ganchos no Mapping ───── */
  function ganchos() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || !M.alturaDoPiso) { setTimeout(ganchos, 500); return; }
    if (M._sup317) return; M._sup317 = true;
    const a0 = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) { const ant = _lim; _lim = opc && opc.limite != null ? opc.limite : null; try { return a0.call(this, map, x, z, opc); } finally { _lim = ant; } };
    const t0 = M.objectTopHeightAt.bind(M);
    M.objectTopHeightAt = function (o, x, y, alturaPiso, map) {
      const f = o && SUP[o.tipo]; if (!f) return t0(o, x, y, alturaPiso, map);
      try {
        const a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y, lx = dx * c - dy * sn, lz = dx * sn + dy * c, el = o.elevacao || 0;
        const cand = f(o, lx, lz, modeloDe(o)); if (cand == null) return t0(o, x, y, alturaPiso, map);
        if (!cand.length) return el;
        if (_lim == null) return el + Math.min.apply(null, cand);
        let best = null; for (const h of cand) { const v = el + h; if (v <= _lim + 1e-4 && (best == null || v > best)) best = v; }
        return best == null ? el + Math.min.apply(null, cand) : best;
      } catch (e) { return o.elevacao || 0; }
    };
  }
  ganchos();
  /* [317ª] "certifique-se de que os nomes e grupo de objetos estejam de acordo com os modelos que geram" — auditoria dos grupos do catálogo:
     veículos que estavam em "Área externa" (carro), "Ferramentas" (empilhadeira) e "Rural" (caminhão de lixo) vão para "Objetos da cidade"
     com os outros veículos; Coliseu, Torre de Pisa, estádio, xadrez e bola de futebol vão para "Cultura e Lazer". */
  const GRUPOS317 = { carro: 'cidade', empilhadeira: 'cidade', 'caminhao-lixo': 'cidade', coliseu: 'cultura', 'torre-pisa': 'cultura', 'estadio-futebol': 'cultura', xadrez: 'cultura', 'bola-futebol': 'cultura' };
  function grupos() { const C = window.ObjCategorias; if (!C || !C.definir) { setTimeout(grupos, 300); return; } Object.keys(GRUPOS317).forEach((t) => C.definir(t, GRUPOS317[t])); }
  if (document.readyState === 'complete') setTimeout(grupos, 0); else window.addEventListener('load', () => setTimeout(grupos, 0));
  window.Superficies317 = { GRUPOS317, registrar, SUP, alturas: (o, x, y) => { const f = SUP[o.tipo]; if (!f) return null; const a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y; return f(o, dx * c - dy * sn, dx * sn + dy * c, modeloDe(o)); } };
})();
