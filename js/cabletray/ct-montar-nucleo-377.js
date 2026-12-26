/* [377ª rodada] MONTAGEM PEÇA POR PEÇA (eletrocalha, perfilado e canaleta) — núcleo, sem tela.
 * Pedido: "Sobre os objetos eletrocalha, faça uma montagem usando todas as peças de modo a construir um caminho completo com curvas, andares, mudanças de
 * nível. Será um teste para verificar os encaixes e a utilização do modo para se fazer isso."
 * CAUSA: a rota automática desenha sozinha o caminho, mas as 26 peças do catálogo, soltas, só giravam em planta (e "em pé"): não havia como encaixar uma
 * curva vertical na ponta de uma prumada, nem saber onde ficava a boca de cada peça. Aqui cada peça tem BOCAS (posição, direção de saída, lado da abertura
 * e medida); a peça seguinte nasce exatamente no quadro da boca escolhida, em qualquer direção, e vira um objeto 'ct-<família>-peca' com a receita exata.
 * Boca = { p, t, n, m (medida 'LxA'), colo (trecho reto disponível para a tala), fl (termina em flange) } em coordenadas do MUNDO (y a partir do térreo). */
(function () {
  'use strict';
  const CAT = window.CTCatalog, P = window.CTPieces, K = window.CTKernel, V = K.V, CTS = () => window.CableTraySystem;
  const COLO = 0.08, r6 = (n) => Math.round(n * 1e6) / 1e6, r3 = (n) => Math.round(n * 1000) / 1000;
  const FAMILIAS = ['eletrocalha', 'perfilado', 'canaleta'];
  const pt = (f, x, u, v) => { const s = V.cross(f.t, f.n); return V.add(V.add(V.add(f.p, V.mul(f.t, x)), V.mul(s, u || 0)), V.mul(f.n, v || 0)); };
  const quadro = (p, t, n) => ({ p: p.slice(), t: V.norm(t), n: V.norm(V.sub(n, V.mul(V.norm(t), V.dot(n, V.norm(t))))) });
  const limpo = (f) => ({ p: f.p, t: f.t, n: f.n });
  const medTxt = (m) => String(m).replace('x', '×') + ' mm';
  /** Peças do catálogo que encaixam boca com boca (as demais, como caixas de derivação do perfilado e ganchos, continuam só avulsas). */
  const ENCAIXA = { reta: 1, curvaH: 1, curvaV: 1, inversao: 1, teH: 1, cruzeta: 1, teV: 1, reducao: 1, desvio: 1, desnivel: 1, juncao: 1, terminal: 1, saida: 1, flange: 1, emenda: 2, emendaI: 2, luva: 2, tampa: 3, divisor: 3 };   // 2 = na junta, 3 = sobre o último trecho reto
  const pecasDe = (fam) => (CAT.PECAS[fam] || []).filter((p) => ENCAIXA[p.kind]);
  const pecaPor = (fam, id) => pecasDe(fam).find((p) => p.id === id) || null;
  const temLado = (pc) => ['curvaH', 'inversao', 'teH'].includes(pc.kind) || (pc.kind === 'saida' && (pc.p || {}).onde === 'lateral');
  const mudaMedida = (pc) => pc.kind === 'reducao', temRamal = (pc) => pc.kind === 'teH' || pc.kind === 'cruzeta' || pc.kind === 'juncao';
  const cfg = (calha, m) => CAT.resolver(Object.assign({}, calha, m ? { medida: m } : {}));
  const nulo = () => new K.MeshBuilderNulo();
  /** Medida vizinha com a mesma altura (−1 = mais estreita, +1 = mais larga) — a redução só muda a largura. */
  function vizinha(calha, m, d) {
    const c = cfg(calha, m), L = CAT.medidasDe(c.familia, c.subtipo).map((x) => CAT.MEDIDA(x)).filter((x) => x.Hmm === c.Hmm && (d < 0 ? x.Wmm < c.Wmm : x.Wmm > c.Wmm)).sort((a, b) => (a.Wmm - b.Wmm) * d);
    return L.length ? L[0].Wmm + 'x' + L[0].Hmm : null;
  }
  const larguras = (calha, m) => { const c = cfg(calha, m); return CAT.medidasDe(c.familia, c.subtipo).filter((x) => CAT.MEDIDA(x).Hmm === c.Hmm); };

  /** Monta a peça `pc` na boca `f`. op = { L, lado: 1 (direita) | -1, m2 (medida do ramal ou da saída da redução), desloc, sobe, emenda, ult (receita reta do
   *  trecho anterior, para tampa e divisor) }. Devolve { rec: [{ f, a }], bocas, acessorio, motivo }. */
  function construir(pc, f, calha, op) {
    op = Object.assign({}, op); const c = cfg(calha, f.m), m = c.medida; if (op.m2 && !larguras(calha, m).includes(op.m2)) delete op.m2;   // só medidas de catálogo com a mesma altura
    const rec = [], bocas = [], F = P._grav.fns, e0 = limpo(f), lado = op.lado === -1 ? -1 : 1;
    const por = (nome, ...a) => { rec.push({ f: nome, a }); const r = F[nome](nulo(), ...a); return Array.isArray(r) ? r.map((q) => quadro(q.p, q.t, q.n)) : []; };
    const colo = (q, cc, L) => por('reta', cc || c, limpo(q), L || COLO, {})[0];
    const sai = (q, mm, cl, mais) => bocas.push(Object.assign({ p: q.p, t: q.t, n: q.n, m: mm || m, colo: cl }, mais || {}));
    let coloIni = COLO;
    if (pc.kind === 'reta') {
      const L = Math.max(0.05, op.L || (pc.p || {}).L || c.barra), nb = Math.max(1, Math.ceil(L / c.barra - 1e-6)); let q = e0;
      for (let b = 0; b < nb; b++) { const Lb = Math.min(c.barra, L - b * c.barra); if (b) talaEm(rec, c, q, 0.15); q = por('reta', c, limpo(q), r6(Lb), {})[0]; }
      coloIni = Math.min(L / 2, 0.08); sai(q, m, coloIni);
    } else if (pc.kind === 'curvaH') { const a = colo(e0), b = por('curvaH', c, limpo(a), pc.p.ang || 90, lado, {})[0]; sai(colo(b), m, COLO); }
    else if (pc.kind === 'curvaV') { const a = colo(e0), b = por('curvaV', c, limpo(a), pc.p.ang || 90, pc.p.tipo || 'interna', {})[0]; sai(colo(b), m, COLO); }
    else if (pc.kind === 'inversao') {
      if (e0.n[1] < 0.95) return { motivo: 'A curva de inversão só entra num trecho na horizontal, com a abertura para cima.' };
      const A = Math.max(0.3, c.W * 1.5), B = Math.max(0.35, c.H * 3 + 0.2), C = Math.max(0.3, c.W * 1.5), g = quadro(pt(e0, A), e0.t, e0.n), s = V.mul(V.cross(e0.t, e0.n), lado);
      por('inversao', c, limpo(g), 90, { lado }); sai(quadro(V.add(V.sub(g.p, V.mul(g.n, B)), V.mul(s, C)), s, e0.n), m, COLO);
    } else if (pc.kind === 'teH' || pc.kind === 'cruzeta') {
      const m2 = op.m2 || m, cb = cfg(calha, m2), r = por('teH', c, e0, { lados: pc.kind === 'cruzeta' ? [1, -1] : [lado], Wb: cb.W, ext: COLO }); sai(r[0], m, COLO); r.slice(1).forEach((q) => sai(q, m2, COLO, { ramal: true }));
    } else if (pc.kind === 'teV') { const r = por('teV', c, e0, { tipo: pc.p.tipo }); coloIni = 0.06; sai(r[0], m, 0.06); sai(colo(r[1]), m, COLO, { ramal: true }); }
    else if (pc.kind === 'reducao') {
      const m2 = op.m2 && op.m2 !== m ? op.m2 : (vizinha(calha, m, -1) || vizinha(calha, m, 1)); if (!m2) return { motivo: 'Não há outra largura com a mesma altura para reduzir.' };
      const c2 = cfg(calha, m2), a = colo(e0), b = por('reducao', c, limpo(a), { lado: pc.p.lado || 'c', W2: c2.W })[0]; sai(colo(b, c2), m2, COLO);
    } else if (pc.kind === 'desvio') { const a = colo(e0, c, 0.03), b = por('desvio', c, limpo(a), { lado: pc.p.lado, desloc: op.desloc || Math.max(0.1, c.W) })[0]; sai(colo(b, c, 0.03), m, COLO); }
    else if (pc.kind === 'desnivel') { const a = colo(e0, c, 0.03), b = por('desvio', c, limpo(a), { vertical: true, lado: op.sobe === -1 ? 'e' : 'd', desloc: op.desloc || 0.1 })[0]; sai(colo(b, c, 0.03), m, COLO); }
    else if (pc.kind === 'juncao') { const m2 = op.m2 || m, cb = cfg(calha, m2), r = por('juncao', c, e0, { lado: pc.p.lado, Wb: cb.W }); sai(r[0], m, COLO); sai(r[1], m2, COLO, { ramal: true }); }
    else if (pc.kind === 'terminal') { por('terminal', c, e0, {}); coloIni = 0; }
    else if (pc.kind === 'saida') {
      const o = pc.p || {}; if (o.onde === 'final') { por('saida', c, e0, { onde: 'final', diamPol: o.diamPol }); coloIni = 0; }
      else { const g = quadro(pt(e0, 0.08), e0.t, e0.n); por('saida', c, limpo(g), { onde: o.onde, diamPol: o.diamPol, lado }); sai(quadro(pt(e0, 0.16), e0.t, e0.n), m, COLO); }
    } else if (pc.kind === 'flange') {   /* duas flanges seguidas ficam face a face, parafusadas; a segunda é a mesma peça ao contrário */
      if (f.fl) { const g = quadro(pt(e0, 0.0625), V.mul(e0.t, -1), e0.n); por('flange', c, limpo(g), {}); sai(quadro(g.p, e0.t, e0.n), m, 0.05); coloIni = 0; }
      else { const b = por('flange', c, e0, {})[0]; coloIni = 0.03; sai(b, m, 0, { fl: true }); }
    } else if (ENCAIXA[pc.kind] === 2) { talaEm(rec, c, e0, Math.max(0.06, Math.min(0.15, 2 * (f.colo == null ? COLO : f.colo) - 0.01))); return { rec, bocas: [], acessorio: true }; }
    else if (ENCAIXA[pc.kind] === 3) {
      if (!op.ult) return { motivo: (pc.kind === 'tampa' ? 'A tampa' : 'O divisor') + ' vai sobre um trecho reto: encaixe um trecho reto antes.' };
      const q = op.ult.f, L = op.ult.L; por(pc.kind, cfg(calha, op.ult.m || m), limpo(q), { L }); return { rec, bocas: [], acessorio: true };
    }
    /* tala (emenda) na junta com a peça anterior: só onde os dois lados são retos; flange e terminal já se prendem sozinhos */
    if (op.emenda !== false && !f.fl && !f.livre && coloIni > 0.02 && (f.colo == null ? COLO : f.colo) > 0.02) talaEm(rec, c, e0, Math.min(0.15, 2 * Math.min(coloIni, f.colo == null ? COLO : f.colo) - 0.01));
    return { rec, bocas, entrada: { p: e0.p, t: V.mul(e0.t, -1), n: e0.n, m, colo: coloIni } };
  }
  function talaEm(rec, c, f, L) { const nome = c.familia === 'eletrocalha' ? 'emenda' : (c.familia === 'canaleta' && c.recorte) ? null : 'emendaI'; if (nome) rec.push({ f: nome, a: [c, limpo(f), { L: r6(L) }] }); }

  /** Receitas (mundo) → objeto do mapa: uma peça só, centrada, no andar onde começa. */
  function objeto(map, calha, r, nome, extra) {
    const S = CTS(), alt = (map && map.alturaPiso) || 2.8, base0 = Object.assign({}, S.calhaBaseDe(calha)), base = CAT.resolver(base0), mb = new K.MeshBuilder();
    const lista = r.rec.map((x) => ({ f: x.f, a: S.serArgs(x.a, base) })); lista.forEach((x) => { try { P.reproduzir(mb, x.f, S.desArgs(x.a, base)); } catch (e) { console.warn('[377ª] peça', x.f, e); } });
    if (!isFinite(mb.min[0])) return null;
    const cx = (mb.min[0] + mb.max[0]) / 2, cz = (mb.min[2] + mb.max[2]) / 2, y0 = mb.min[1], ref = r.entrada ? r.entrada.p[1] : y0, piso = Math.max(0, Math.floor((ref + 0.05) / alt));
    const loc = (b) => Object.assign({}, b, { p: [r6(b.p[0] - r3(cx)), r6(b.p[1] - y0), r6(b.p[2] - r3(cz))], t: b.t.map(r6), n: b.n.map(r6) });
    const bocas = (r.entrada ? [loc(r.entrada)] : []).concat((r.bocas || []).map(loc));
    return Object.assign({ tipo: 'ct-' + (CAT.FAMILIAS[calha.familia] || CAT.FAMILIAS.eletrocalha).prefixo + '-peca', x: r3(cx), y: r3(cz), piso, elevacao: r6(y0 - piso * alt), angulo: 0,
      largura: r3(mb.max[0] - mb.min[0]), profundidade: r3(mb.max[2] - mb.min[2]), altura: r3(mb.max[1] - mb.min[1]), forma: 'retangulo', semY0: true, nome,
      calha: Object.assign({}, base0, { mont: 1, receita: { f: lista[0].f, a: lista[0].a, t: [r6(-r3(cx)), r6(-y0), r6(-r3(cz))], mais: lista.slice(1) }, bocas }) }, extra || {});
  }
  /** Quadro local → mundo (o objeto pode ter sido movido e girado depois de montado). */
  function paraMundo(o, alt) { const a = o.angulo || 0, co = Math.cos(a), si = Math.sin(a), y = (o.piso || 0) * alt + (o.elevacao || 0), d = (v) => [v[0] * co - v[2] * si, v[1], v[0] * si + v[2] * co]; return (b) => { const q = d(b.p); return Object.assign({}, b, { p: [o.x + q[0], y + q[1], o.y + q[2]], t: d(b.t), n: d(b.n) }); }; }

  /** Bocas de QUALQUER objeto da família: peça montada (gravadas), peça de rota desligada (tiradas da receita), peça avulsa do catálogo e pontas de rota. */
  const CACHE = new WeakMap();
  function bocasLocais(o) {
    const S = CTS(), cal = o.calha || {}; if (Array.isArray(cal.bocas)) return cal.bocas; const c0 = CACHE.get(o), sig = JSON.stringify(cal) + '|' + o.tipo; if (c0 && c0.sig === sig) return c0.L; let L = [];
    try {
      const fam = S.familiaDe(o.tipo), c = CAT.resolver(S.cfgDe(o)), m = c.medida, B = (q, sent, mais) => Object.assign({ p: q.p.slice(), t: V.mul(q.t, sent), n: q.n.slice(), m, colo: COLO }, mais || {});
      if (FAMILIAS.includes(fam) && S.ehPecaFixa(o.tipo) && cal.receita) {
        const rc = cal.receita, a = S.desArgs(rc.a || [], c), t = rc.t || [0, 0, 0], mv = (b) => Object.assign(b, { p: V.add(b.p, t) }), cc = a[0] && a[0].medida ? a[0] : c;
        if (rc.f === 'varrerSecao' && Array.isArray(a[1])) { const q = a[1]; L = [B(q[0], -1), B(q[q.length - 1], 1)]; }
        else if (/^(reta|curva|curvaH|curvaV|teH|teV|reducao|desvio|juncao|flange)$/.test(rc.f)) { const r = P._grav.fns[rc.f](nulo(), ...a) || []; L = [B(a[1], -1)].concat(r.map((q, i) => B(q, 1, i ? { ramal: true } : null))); }
        else if (rc.f === 'terminal') L = [B(a[1], -1, { colo: 0, tampa: true })];
        L.forEach((b) => { mv(b); b.m = cc.medida || m; });
      } else if (FAMILIAS.includes(fam) && S.ehRota(o.tipo)) {
        const W = S.pontosLocais(o); if (W.length > 1) { const N = W.length, fim = (i, j) => { const d = V.sub(W[i], W[j]); if (V.len(d) < 0.02) return; const t = V.norm(d); if (Math.abs(t[1]) > 0.95) return; L.push({ p: W[i].slice(), t, n: quadro([0, 0, 0], t, [0, 1, 0]).n, m, colo: COLO, rota: true }); }; if ((cal.orientacao || 'teto') === 'teto') { fim(0, 1); fim(N - 1, N - 2); } }
      } else if (FAMILIAS.includes(fam)) {
        const e = CAT.porChave(o.tipo), pc = e && e.peca; if (pc && ENCAIXA[pc.kind] && !cal.emPe) {
          const f0 = { p: [0, 0, 0], t: [1, 0, 0], n: [0, 1, 0] }, p = Object.assign({}, pc.p || {}, cal.p || {}), F = P._grav.fns, n0 = nulo(); let r = null, ini = f0;
          if (pc.kind === 'reta') r = F.reta(n0, c, f0, p.L || c.barra); else if (pc.kind === 'curvaH') r = F.curvaH(n0, c, f0, p.ang || 90, 1); else if (pc.kind === 'curvaV') r = F.curvaV(n0, c, f0, p.ang || 90, p.tipo || 'interna'); else if (pc.kind === 'teH') r = F.teH(n0, c, f0, { lados: [1] }); else if (pc.kind === 'cruzeta') r = F.teH(n0, c, f0, { lados: [1, -1] });
          else if (pc.kind === 'teV') r = F.teV(n0, c, f0, { tipo: p.tipo }); else if (pc.kind === 'desvio') r = F.desvio(n0, c, f0, { lado: p.lado }); else if (pc.kind === 'juncao') r = F.juncao(n0, c, f0, { lado: p.lado }); else if (pc.kind === 'flange') r = F.flange(n0, c, f0); else if (pc.kind === 'saida' && p.onde !== 'final') { ini = quadro([-0.08, 0, 0], f0.t, f0.n); r = [quadro([0.08, 0, 0], f0.t, f0.n)]; }
          if (r) { const mb = S.mbPeca(o), d = (mb && mb._desloc) || [0, 0, 0]; L = [B(ini, -1)].concat(r.map((q) => B(q, 1))); L.forEach((b) => { b.p = V.add(b.p, d); }); }
        }
      }
    } catch (e) { L = []; }
    CACHE.set(o, { sig, L }); return L;
  }
  const altDe = (map) => (map && map.alturaPiso) || 2.8;
  function bocasDe(o, map) { const w = paraMundo(o, altDe(map)); return bocasLocais(o).map((b, i) => Object.assign(w(b), { o: o.id, b: i })); }
  const chave = (p) => p.map((v) => Math.round(v * 20)).join();
  /** Todas as bocas da família no mapa e quais estão ligadas a outra peça (mesmo ponto, direções opostas). */
  function rede(map, fam) {
    const S = CTS(), L = []; (map.objects || []).forEach((o) => { if (o && S.ehCT(o.tipo) && S.familiaDe(o.tipo) === fam) bocasDe(o, map).forEach((b) => L.push(b)); });
    const g = new Map(); L.forEach((b) => { const k = chave(b.p); if (!g.has(k)) g.set(k, []); g.get(k).push(b); });
    L.forEach((b) => { b.com = null; const c = b.p.map((v) => Math.round(v * 20)); for (let i = -1; i <= 1 && !b.com; i++) for (let j = -1; j <= 1 && !b.com; j++) for (let k = -1; k <= 1; k++) { const x = (g.get([c[0] + i, c[1] + j, c[2] + k].join()) || []).find((q) => q !== b && q.o !== b.o && V.dist(q.p, b.p) < 0.012 && V.dot(q.t, b.t) < -0.99); if (x) { b.com = x; break; } } });
    return L;
  }
  /** Bocas do conjunto ligado à peça `id` (anda de junta em junta). */
  function conjunto(L, ids) { const por = new Map(); L.forEach((b) => { if (!por.has(b.o)) por.set(b.o, []); por.get(b.o).push(b); }); const v = new Set(ids), fila = [...v]; while (fila.length) (por.get(fila.pop()) || []).forEach((b) => { if (b.com && !v.has(b.com.o)) { v.add(b.com.o); fila.push(b.com.o); } }); return v; }
  /** Trechos retos (mundo) de uma peça: { f, L, m, vertical } — onde vão os suportes, a tampa e o divisor. */
  function retosDe(o, map) {
    const S = CTS(), cal = o.calha || {}, rc = cal.receita; if (!rc) return []; const c = CAT.resolver(S.cfgDe(o)), t = rc.t || [0, 0, 0], w = paraMundo(o, altDe(map)), out = [];
    [rc].concat(rc.mais || []).forEach((x) => { const a = S.desArgs(x.a || [], c); if (x.f !== 'reta' || !a[1]) return; const f = w({ p: V.add(a[1].p, t), t: a[1].t, n: a[1].n }); out.push({ f, L: a[2], m: a[0].medida || c.medida, W: a[0].W, vertical: Math.abs(f.t[1]) > 0.9, incl: Math.abs(f.t[1]) > 0.1 && Math.abs(f.t[1]) <= 0.9 }); });
    return out;
  }
  /** Quanto o conjunto [curva, reto L, curva] sobe com L = 0 (as curvas têm raio): serve para calcular o reto da prumada ou da rampa. */
  function ganho(calha, f, a, b) { const A = construir(a, f, calha, {}), B = construir(b, A.bocas[0], calha, {}); return { dy: B.bocas[0].p[1] - f.p[1], t: A.bocas[0].t, q: B.bocas[0] }; }
  window.CTMontarN = { FAMILIAS, ENCAIXA, COLO, pecasDe, pecaPor, temLado, mudaMedida, temRamal, vizinha, larguras, cfg, construir, objeto, paraMundo, bocasLocais, bocasDe, rede, conjunto, retosDe, ganho, quadro, pt, medTxt, altDe };
})();
