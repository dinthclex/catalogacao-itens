/* js/objetos/dutos-377-nucleo.js — [377ª rodada, lote 7] REDE DE DUTOS DO AR CENTRAL: o modelo (window.Dutos377N)
 *
 * Pedido (verbatim): "Sobre os objetos 'Ar central' e os dutos de ar, certifique-se de que é possível ir ligando várias partes para se construir uma
 * sistematica em um andar inteior com várias salas e entre vários andares de um prédio, por exemplo. Há uma sistemática para isso, use-a. Se
 * encontrar alguma dificuldade implemente recursos novos."
 *
 * Dificuldades encontradas na sistemática da 362ª (peças encaixadas numa ponta só):
 *   1) a obra era uma FILA: uma única ponta aberta. Sem um ramal aberto não dá para servir várias salas;
 *   2) todas as peças ficavam na mesma altura: nenhuma subia ou descia, então não havia como passar de um andar para outro;
 *   3) os retos só tinham 1,2 m e 0,6 m: 20 m de corredor eram 17 cliques, sem jeito de parar no eixo da sala;
 *   4) o eixo do duto ficava a 2,72 m do piso e o teto a 3,0 m, fixos: num mapa com andar de 2,8 m o duto entrava na laje de cima.
 * Solução: a obra virou uma ÁRVORE. Cada peça tem uma mãe e uma "boca" da mãe; cada peça nova pode abrir mais de uma ponta (derivação, tê), virar
 * para cima e para baixo e ter o comprimento que se quiser. As obras antigas (lista de peças) continuam abrindo: são convertidas na leitura.
 *
 * Quadro de cada ponta: { p: posição, t: para onde o ar vai, n: "cima" da seção, w: largura (no eixo s = t × n), h: altura (no eixo n) }.
 * Coordenadas locais do objeto (x = frente do plenum, y = altura a partir do piso do objeto, z = direita). Metros. Só matemática, sem three.js.
 */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => { const n = +v; return isFinite(n) ? n : d; }, r3 = (v) => Math.round(v * 1000) / 1000;
  const soma = (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k), a[2] + b[2] * (k == null ? 1 : k)];
  const esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const limpa = (a) => a.map((v) => (Math.abs(v) < 1e-9 ? 0 : v)), mod = (a) => Math.hypot(a[0], a[1], a[2]);

  /* ── catálogo das peças ── */
  const LADOS = { E: 'à esquerda', D: 'à direita', S: 'para cima', B: 'para baixo' };
  const PECAS = {
    reto: { rot: 'Duto reto', ico: '▬', L: 1.2, dica: 'Chapa galvanizada com flange a cada 1,20 m e suporte (cantoneira + 2 tirantes) a cada 2,40 m' },
    curva: { rot: 'Curva 90°', ico: '↱', lado: 'E', dica: 'Raio do eixo = largura do duto (curva de raio longo). Vira para os lados, para cima ou para baixo' },
    curva45: { rot: 'Curva 45°', ico: '⤴', lado: 'E', dica: 'Duas curvas de 45° em sentidos contrários desviam o duto de uma viga' },
    deriv: { rot: 'Derivação (abre um ramal)', ico: '┬', lado: 'D', dica: 'Boca com sapata de 45°: o tronco continua reto e nasce uma ponta nova' },
    derivDupla: { rot: 'Derivação dupla (dois ramais)', ico: '╋', lado: 'ED', dica: 'Abre um ramal para cada lado no mesmo ponto; o tronco continua' },
    te: { rot: 'Tê (divide em dois)', ico: '┳', lado: 'ED', dica: 'Fim de tronco: o ar se divide para os dois lados' },
    reducao: { rot: 'Redução', ico: '⫘', L: 0.35, dica: 'Diminui (ou aumenta) a seção. Inclinação de no máximo 1:4' },
    registro: { rot: 'Registro (damper) de regulagem', ico: '⊘', L: 0.3, dica: 'Lâminas com alavanca do lado de fora: equilibra a vazão entre os ramais' },
    fogo: { rot: 'Damper corta-fogo', ico: '🔥', L: 0.35, dica: 'Fecha sozinho com o calor (fusível de 72 °C). Usado ao atravessar laje ou parede corta-fogo' },
    lona: { rot: 'Junta flexível (lona)', ico: '≋', L: 0.15, dica: 'Corta a vibração entre a máquina e o duto' },
    difBaixo: { rot: 'Difusor embaixo do duto', ico: '⊡', L: 0.6, dica: 'O duto continua e um colarinho desce até o difusor do forro' },
    difLat: { rot: 'Difusor lateral com flexível', ico: '⤷', L: 0.5, lado: 'D', dica: 'Colarinho com registro, duto flexível Ø 20 cm e difusor de 4 vias' },
    difusor: { rot: 'Ponta: difusor de teto', ico: '⊞', fim: true, dica: 'Termina a ponta num difusor quadrado de 4 vias, 60 × 60 cm' },
    grelha: { rot: 'Ponta: grelha', ico: '▤', fim: true, dica: 'Termina a ponta numa grelha de parede' },
    tampa: { rot: 'Ponta: tampa cega', ico: '▮', fim: true, dica: 'Fecha a ponta (dá para abrir depois, tirando a tampa)' },
  };
  const FINAIS = new Set(['difusor', 'grelha', 'tampa']), SAEM = new Set(['difusor', 'grelha', 'difBaixo', 'difLat']);

  /* ── quadros ── */
  const lado = (f) => cruz(f.t, f.n);
  /** Deixa a seção "de pé": num trecho horizontal o n sempre aponta para cima (se a curva deixou a largura na vertical, troca largura e altura). */
  function endireitar(f) {
    if (Math.abs(f.t[1]) < 0.35) {
      if (Math.abs(f.n[1]) < 0.6) { const w = f.w; f.w = f.h; f.h = w; }
      const up = [0, 1, 0], k = dot(up, f.t), n = soma(up, f.t, -k), m = mod(n); f.n = limpa(esc(n, 1 / m));
    }
    f.t = limpa(f.t); return f;
  }
  const versor = (f, l) => (l === 'E' ? esc(lado(f), -1) : l === 'D' ? lado(f) : l === 'S' ? f.n.slice() : esc(f.n, -1));
  /** Medida da seção na direção para onde a curva vira, e o raio do eixo (raio longo: R = medida, mínimo 30 cm). */
  const raioDe = (f, l) => Math.max(l === 'S' || l === 'B' ? f.h : f.w, 0.3);
  /** Quadro depois de girar `g` radianos para o lado `l`. */
  function girar(f, l, g, R) {
    const u = versor(f, l), c = Math.cos(g), s = Math.sin(g), t = limpa(soma(esc(f.t, c), u, s));
    let n = f.n; if (l === 'S') n = limpa(soma(esc(f.n, c), f.t, -s)); else if (l === 'B') n = limpa(soma(esc(f.n, c), f.t, s));
    return { p: soma(soma(f.p, f.t, R * s), u, R * (1 - c)), t, n, w: f.w, h: f.h, raiz: f.raiz };
  }
  /** Boca lateral: quadro de saída a `dist` do eixo, com a seção pedida (w na horizontal, h na vertical quando o ramal é horizontal). */
  function boca(f, l, a, dist, wo, ho) {
    const g = girar(Object.assign({}, f, { p: soma(f.p, f.t, a), w: 1, h: 2 }), l, Math.PI / 2, 0), u = g.t; g.p = soma(g.p, u, dist); g.w = wo; g.h = ho;
    const g2 = endireitar(Object.assign({}, g, { w: 1, h: 2 })), trocou = g2.w === 2; return { fora: Object.assign(g2, { w: wo, h: ho }), bruto: Object.assign(g, trocou ? { w: ho, h: wo } : {}) };
  }
  const secRamal = (c, f) => [cl(num(c.w, Math.min(f.w, 0.4)), 0.1, 1.5), cl(num(c.h, Math.min(f.h, 0.25)), 0.1, 0.8)];

  /** Dada a peça e o quadro de entrada → { bocas: [quadros de saída], dados para o desenho }. */
  function saidas(c, f) {
    const P = PECAS[c.p]; if (!P) return { bocas: [] };
    const L = cl(num(c.L, P.L || 0.3), 0.05, 60), reto = (LL, w, h) => ({ p: soma(f.p, f.t, LL), t: f.t, n: f.n, w: w || f.w, h: h || f.h, raiz: f.raiz });
    if (P.fim) return { bocas: [], f };
    if (c.p === 'curva' || c.p === 'curva45') { const l = LADOS[c.lado] ? c.lado : 'E', R = raioDe(f, l), g = c.p === 'curva' ? Math.PI / 2 : Math.PI / 4; return { bocas: [endireitar(girar(f, l, g, R))], f, R, l, g }; }
    if (c.p === 'reducao') { const w = c.f ? f.w * c.f : cl(num(c.w, f.w * 0.75), 0.1, 1.5), h = c.f ? f.h : cl(num(c.h, f.h), 0.1, 0.8), LL = c.L ? L : r3(cl(Math.max(Math.abs(w - f.w), Math.abs(h - f.h)) * 2, 0.35, 1.2)); return { bocas: [reto(LL, w, h)], f, L: LL, w, h }; }
    if (c.p === 'deriv' || c.p === 'derivDupla') {
      const ls = c.p === 'deriv' ? [LADOS[c.lado] ? c.lado : 'D'] : (c.lado === 'SB' ? ['S', 'B'] : ['E', 'D']), [wo, ho] = secRamal(c, f), bs = ls.map((l) => { const m = (l === 'S' || l === 'B' ? f.h : f.w) / 2; const x = boca(f, l, 0, m + 0.16, wo, ho); return Object.assign(x, { l, m }); });
      const comp = Math.max(...bs.map((b) => Math.abs(dot(lado(b.bruto), f.t)) > 0.5 ? b.bruto.w : b.bruto.h)), LL = r3(comp + 0.26);
      bs.forEach((b) => { b.fora.p = soma(b.fora.p, f.t, LL / 2 + 0.02); b.bruto.p = b.fora.p; b.fora.raiz = f.raiz; });
      return { bocas: [reto(LL)].concat(bs.map((b) => b.fora)), f, L: LL, ramais: bs, comp };
    }
    if (c.p === 'te') {
      const ls = c.lado === 'SB' ? ['S', 'B'] : ['E', 'D'], [wo, ho] = secRamal(Object.assign({ w: Math.max(0.2, r3(f.w * 0.7)), h: f.h }, c), f);
      const bs = ls.map((l) => { const m = (l === 'S' || l === 'B' ? f.h : f.w) / 2, x = boca(f, l, 0, m, wo, ho); return Object.assign(x, { l, m }); });
      const comp = Math.max(...bs.map((b) => Math.abs(dot(lado(b.bruto), f.t)) > 0.5 ? b.bruto.w : b.bruto.h)), LL = r3(comp + 0.08); bs.forEach((b) => { b.fora.p = soma(b.fora.p, f.t, LL / 2); b.bruto.p = b.fora.p; b.fora.raiz = f.raiz; });
      return { bocas: bs.map((b) => b.fora), f, L: LL, ramais: bs, comp };
    }
    return { bocas: [reto(L)], f, L };
  }

  /* ── a obra ── */
  let _n = 0; const novoId = (usados) => { let i; do { i = 'd' + (++_n).toString(36); } while (usados && usados.has(i)); return i; };
  /** Converte a lista antiga (362ª) em árvore. As derivações antigas eram "derivação → flexível → difusor". */
  const DE_ANTIGA = { reto: { p: 'reto', L: 1.2 }, reto6: { p: 'reto', L: 0.6 }, curvaE: { p: 'curva', lado: 'E' }, curvaD: { p: 'curva', lado: 'D' }, reducao: { p: 'reducao', f: 0.75, L: 0.35 }, derivE: { p: 'difLat', lado: 'E' }, derivD: { p: 'difLat', lado: 'D' }, registro: { p: 'registro' }, difusor: { p: 'difusor' }, grelha: { p: 'grelha' }, tampa: { p: 'tampa' } };
  function deAntiga(pecas) { let pai = null; return (pecas || []).filter((k) => DE_ANTIGA[k]).map((k, i) => { const c = Object.assign({ i: 'v' + i, pai, b: 0 }, DE_ANTIGA[k]); pai = c.i; return c; }); }

  /** Percorre a árvore a partir das raízes (0 = insuflamento, 1 = retorno): peças com quadro de entrada e saídas, e a lista das pontas abertas. */
  function percorrer(raizes, pecas) {
    const por = new Map(), out = [], usadas = new Set(), chave = (pai, b) => (pai == null ? '@' : pai) + ':' + (b || 0);
    (pecas || []).forEach((c, k) => {
      if (!c || !PECAS[c.p]) return; const ch = chave(c.pai, c.b); if (usadas.has(ch)) return;
      const f0 = c.pai == null ? raizes[c.b || 0] : (por.get(c.pai) || { S: { bocas: [] } }).S.bocas[c.b || 0]; if (!f0) return;
      const f = Object.assign({}, f0, { raiz: c.pai == null ? (c.b || 0) : f0.raiz }), S = saidas(c, f), it = { c, k, f, S, pai: c.pai == null ? null : por.get(c.pai) }; usadas.add(ch); por.set(c.i, it); out.push(it);
    });
    const pontas = []; raizes.forEach((r, b) => { if (r && !usadas.has(chave(null, b))) pontas.push({ pai: null, b, f: Object.assign({ raiz: b }, r) }); });
    out.forEach((it) => it.S.bocas.forEach((f, b) => { if (!usadas.has(chave(it.c.i, b))) pontas.push({ pai: it.c.i, b, f }); }));
    return { itens: out, por, pontas };
  }

  /** Vazão (m³/h) que passa em cada peça: soma do que sai depois dela. */
  function vazoes(perc, porSaida) {
    const Q = new Map(); let ins = 0, ret = 0, nIns = 0, nRet = 0;
    for (let k = perc.itens.length - 1; k >= 0; k--) { const it = perc.itens[k], c = it.c; let q = Q.get(c.i) || 0; if (SAEM.has(c.p)) { const v = num(c.q, porSaida); q += v; if (it.f.raiz === 1) { ret += v; nRet++; } else { ins += v; nIns++; } } Q.set(c.i, q); if (c.pai != null) Q.set(c.pai, (Q.get(c.pai) || 0) + q); }
    return { Q, ins, ret, nIns, nRet };
  }
  /** Largura (de 5 em 5 cm) para a vazão passar na velocidade pedida, com a altura dada. */
  const largura = (q, h, v) => cl(Math.ceil((q / 3600) / (v * h) / 0.05 - 1e-6) * 0.05, 0.2, 1.5);
  const secao = (q, hMax) => { const v = q > 6000 ? 7 : q > 2500 ? 6 : q > 1000 ? 5 : 4, h = q > 2500 ? hMax : Math.min(hMax, q > 1000 ? 0.25 : 0.2); return [r3(largura(q, h, v)), h]; };

  /* ── levar o duto até um ponto ── */
  /** Do quadro f até o ponto Q (local), só com ângulos retos. Devolve a lista de peças (sem ids) ou null. */
  function rotaAte(f, Q, op) {
    op = op || {}; const s = lado(f), d = sub(Q, f.p); let a = dot(d, f.t), b = dot(d, s), c = dot(d, f.n); const T = f.t, tol = op.tol == null ? 0.12 : op.tol;
    if (Math.abs(b) < tol) b = 0; if (Math.abs(c) < tol) c = 0;
    const cand = [], pt = (x, y, z) => [x, y, z], R1b = raioDe(f, 'E'), R1c = raioDe(f, 'S');
    if (!b && !c) { if (a > 0.05) cand.push([pt(a, 0, 0)]); }
    else {
      if (b && !c) { cand.push([pt(a, 0, 0), pt(a, b, 0)]); [R1b, a / 2, a - R1b, R1b + 0.3].forEach((x) => { if (x > 0 && Math.abs(a - x) > 0.02) cand.push([pt(x, 0, 0), pt(x, b, 0), pt(a, b, 0)]); }); }
      if (c && !b) { cand.push([pt(a, 0, 0), pt(a, 0, c)]); [R1c, a / 2, a - R1c, R1c + 0.3].forEach((x) => { if (x > 0 && Math.abs(a - x) > 0.02) cand.push([pt(x, 0, 0), pt(x, 0, c), pt(a, 0, c)]); }); }
      if (b && c) { [a, R1b, R1c].forEach((x) => { if (x <= 0) return; if (Math.abs(x - a) < 0.02) { cand.push([pt(a, 0, 0), pt(a, b, 0), pt(a, b, c)]); cand.push([pt(a, 0, 0), pt(a, 0, c), pt(a, b, c)]); } else { cand.push([pt(x, 0, 0), pt(x, 0, c), pt(a, 0, c), pt(a, b, c)]); cand.push([pt(x, 0, 0), pt(x, b, 0), pt(x, b, c), pt(a, b, c)]); cand.push([pt(x, 0, 0), pt(x, b, 0), pt(a, b, 0), pt(a, b, c)]); cand.push([pt(x, 0, 0), pt(x, 0, c), pt(x, b, c), pt(a, b, c)]); } }); }
      if (!b && !c && a < 0) cand.push(null);
    }
    let melhor = null, mv = 1e9;
    cand.forEach((V) => { if (!V) return; const r = montar(f, V.map((v) => soma(soma(soma(f.p, T, v[0]), s, v[1]), f.n, v[2]))); if (r && r.custo < mv && (!op.vale || op.vale(r))) { mv = r.custo; melhor = r; } });
    return melhor;
  }
  /** Poligonal de vértices ortogonais → retos e curvas. null se algum trecho não couber entre as curvas. */
  function montar(f0, V) {
    let f = Object.assign({}, f0), ant = f0.p, sobra = 0, custo = 0; const out = [];
    const vs = []; V.forEach((v) => { if (mod(sub(v, ant)) > 0.02) { vs.push(v); ant = v; } }); ant = f0.p;
    for (let i = 0; i < vs.length; i++) {
      const dir = sub(vs[i], ant), len = mod(dir); if (len < 1e-6) continue; const u = esc(dir, 1 / len); if (dot(u, f.t) < 0.99) return null;
      let R = 0, l = null; if (i < vs.length - 1) { const d2 = sub(vs[i + 1], vs[i]), u2 = esc(d2, 1 / mod(d2)); l = ['E', 'D', 'S', 'B'].find((k) => dot(versor(f, k), u2) > 0.99); if (!l) return null; R = raioDe(f, l); }
      const L = len - sobra - R; if (L < -0.03) return null; if (L > 0.05) { out.push({ p: 'reto', L: r3(L) }); f.p = soma(f.p, f.t, L); }
      custo += len; if (l) { out.push({ p: 'curva', lado: l }); f = endireitar(girar(f, l, Math.PI / 2, R)); custo += 1.2; } sobra = R; ant = vs[i];
    }
    return out.length ? { pecas: out, fim: f, custo } : null;
  }

  /** Uma obra em edição: guarda a lista e sabe pôr, tirar, dividir. */
  class Obra {
    constructor(raizes, pecas) { this.raizes = raizes; this.pecas = (pecas || []).map((c) => Object.assign({}, c)); this.ids = new Set(this.pecas.map((c) => c.i)); }
    perc() { return percorrer(this.raizes, this.pecas); }
    por(c, pai, b) { const n = Object.assign({ i: novoId(this.ids), pai: pai == null ? null : pai, b: b || 0 }, c); this.ids.add(n.i); this.pecas.push(n); return n; }
    /** Põe uma sequência a partir da ponta; devolve a nova ponta { pai, b } (boca 0 da última). */
    seguir(ponta, lista) { let p = ponta; lista.forEach((c) => { const n = this.por(c, p.pai, p.b); p = { pai: n.i, b: 0 }; }); return p; }
    quadro(ponta) { if (ponta.pai == null) return Object.assign({ raiz: ponta.b || 0 }, this.raizes[ponta.b || 0]); const it = this.perc().por.get(ponta.pai); return it && it.S.bocas[ponta.b || 0]; }
    filhas(i) { return this.pecas.filter((c) => c.pai === i); }
    depois(i) { const s = new Set([i]); let mudou = true; while (mudou) { mudou = false; this.pecas.forEach((c) => { if (c.pai != null && s.has(c.pai) && !s.has(c.i)) { s.add(c.i); mudou = true; } }); } return s; }
    /** Tira a peça e tudo o que vem depois. */
    cortar(i) { const s = this.depois(i); this.pecas = this.pecas.filter((c) => !s.has(c.i)); s.forEach((x) => this.ids.delete(x)); return s.size; }
    /** Tira só esta peça e emenda o que vinha na boca principal (as outras bocas saem). */
    emendar(i) { const c = this.pecas.find((x) => x.i === i); if (!c) return false; this.filhas(i).filter((x) => (x.b || 0) !== 0).forEach((x) => this.cortar(x.i)); this.filhas(i).forEach((x) => { x.pai = c.pai; x.b = c.b; }); this.pecas = this.pecas.filter((x) => x.i !== i); this.ids.delete(i); return this.ordenar(); }
    /** Mães antes das filhas (o percurso lê a lista na ordem). */
    ordenar() { const fila = this.pecas.filter((c) => c.pai == null), out = []; while (fila.length) { const c = fila.shift(); out.push(c); this.pecas.forEach((x) => { if (x.pai === c.i) fila.push(x); }); } this.pecas = out; return true; }
    /** Abre um reto em dois, pondo `nova` no meio, com o eixo dela a `a` metros do começo. Devolve a peça nova. */
    inserir(i, a, nova) {
      const c = this.pecas.find((x) => x.i === i); if (!c || c.p !== 'reto') return null; const it = this.perc().por.get(i), Ln = saidas(nova, it.f).L || 0.3, L = num(c.L, 1.2), a0 = cl(a - Ln / 2, 0, Math.max(0, L - Ln)); if (L < Ln + 0.02) return null;
      const filhas = this.filhas(i), resto = r3(L - a0 - Ln); let pai = c.i, b = 0;
      if (a0 > 0.05) c.L = r3(a0); else { pai = c.pai; b = c.b; this.pecas = this.pecas.filter((x) => x.i !== i); }
      const n = this.por(nova, pai, b); let ult = n.i; if (resto > 0.05) ult = this.por({ p: 'reto', L: resto }, n.i, 0).i;
      filhas.forEach((x) => { x.pai = ult; x.b = 0; }); this.ordenar(); return n;
    }
  }

  /** "Difusor aqui": acha o trecho reto (ou a ponta aberta) mais perto do ponto, abre um ramal e leva até ele. op: { secao: [w, h], y } */
  function ramalAte(obra, Q, op) {
    op = op || {}; const perc = obra.perc(), sec = op.secao || [0.3, 0.2], fim = op.fim || { p: 'difusor' }; let best = null;
    const tenta = (custo, fn) => { if (!best || custo < best.custo) best = { custo, fn }; };
    perc.itens.forEach((it) => {
      if (it.c.p !== 'reto' || Math.abs(it.f.t[1]) > 0.3 || (op.raiz != null && (it.f.raiz || 0) !== op.raiz)) return; const dy = Q[1] - it.f.p[1]; if (Math.abs(dy) > 0.6) return;
      const L = it.S.L, d = sub(Q, it.f.p), a = dot(d, it.f.t), s = lado(it.f), b = dot(d, s); if (a < 0.25 || a > L - 0.25) return;
      if (Math.abs(b) < Math.max(0.35, it.f.w / 2 + 0.1)) { if (L > 0.7) tenta(Math.abs(b), () => obra.inserir(it.c.i, a, { p: 'difBaixo' })); return; }
      const m = it.f.w / 2 + 0.16; if (Math.abs(b) < m + 0.3) { if (L > 0.6) tenta(Math.abs(b), () => obra.inserir(it.c.i, a, { p: 'difLat', lado: b < 0 ? 'E' : 'D' })); return; }
      if (L < sec[0] + 0.3) return;
      tenta(Math.abs(b), () => { const n = obra.inserir(it.c.i, cl(a, sec[0] / 2 + 0.13, L - sec[0] / 2 - 0.13), { p: 'deriv', lado: b < 0 ? 'E' : 'D', w: sec[0], h: sec[1] }); if (!n) return null; const f = obra.quadro({ pai: n.i, b: 1 }), r = rotaAte(f, [Q[0], f.p[1], Q[2]], { tol: 0.4 }); if (!r) return n; const p = obra.seguir({ pai: n.i, b: 1 }, r.pecas); obra.por(fim, p.pai, p.b); return n; });
    });
    perc.pontas.forEach((po) => { if (op.raiz != null && (po.f.raiz || 0) !== op.raiz) return; if (Math.abs(Q[1] - po.f.p[1]) > 0.6 || Math.abs(po.f.t[1]) > 0.3) return;
      /* sala adiante da ponta: o tronco estica até ela, abre o ramal e continua aberto para a próxima sala */
      const d = sub(Q, po.f.p), a = dot(d, po.f.t), b = dot(d, lado(po.f)), Ld = sec[0] + 0.26, m = po.f.w / 2 + 0.16; if (a > Ld / 2 && Math.abs(b) > m + 0.3) { tenta(Math.abs(b) + 0.2, () => { const L = a - Ld / 2, p = L > 0.05 ? obra.seguir(po, [{ p: 'reto', L: r3(L) }]) : po, n = obra.por({ p: 'deriv', lado: b < 0 ? 'E' : 'D', w: sec[0], h: Math.min(sec[1], po.f.h) }, p.pai, p.b), f = obra.quadro({ pai: n.i, b: 1 }), r = rotaAte(f, [Q[0], f.p[1], Q[2]], { tol: 0.4 }); if (!r) return n; const u = obra.seguir({ pai: n.i, b: 1 }, r.pecas); obra.por(fim, u.pai, u.b); return n; }); return; }
      if (a > 0.35 && Math.abs(b) < Math.max(0.35, po.f.w / 2 + 0.1)) { tenta(Math.abs(b), () => { const L = a - 0.3, p = L > 0.05 ? obra.seguir(po, [{ p: 'reto', L: r3(L) }]) : po; return obra.por({ p: 'difBaixo' }, p.pai, p.b); }); return; } const r = rotaAte(po.f, [Q[0], po.f.p[1], Q[2]], { tol: 0.3 }); if (!r) return; tenta(r.custo + 0.5, () => { const p = obra.seguir(po, r.pecas); return obra.por(fim, p.pai, p.b); }); });
    return best ? best.fn() : null;
  }

  /* ── projeto automático ── */
  /** Espinha de peixe: um tronco na direção da ponta e um ramal por coluna de difusores. pts = [[x, z]…] (locais), com a altura da ponta. */
  function espinha(obra, ponta, pts, op) {
    if (!pts.length) return 0; const f = obra.quadro(ponta); if (!f) return 0; const s = lado(f), q1 = op.vazao || 600, hM = op.h || 0.3, fim = op.fim || { p: 'difusor' };
    let P = pts.map(([x, z]) => { const d = [x - f.p[0], 0, z - f.p[2]]; return { a: dot(d, f.t), b: dot(d, s) }; });
    const frente = P.filter((p) => p.a >= (op.min || 1.0)), tras = P.filter((p) => p.a < (op.min || 1.0)); let feitos = 0, cur = ponta;
    const sec = (n) => secao(n * q1, hM), mudaSec = (p, n) => { const g = obra.quadro(p), [w, h] = sec(n); if (w < g.w * 0.86 || w > g.w + 0.001 || h > g.h + 0.001) return obra.seguir(p, [{ p: 'reducao', w, h }]); return p; };
    cur = mudaSec(cur, P.length);
    if (tras.length) {   /* salas atrás da máquina: um segundo tronco sai de lado e volta */
      const [w, h] = sec(tras.length), mediaB = tras.reduce((x, p) => x + p.b, 0) / tras.length, l = mediaB < 0 ? 'E' : 'D', g = obra.quadro(cur), so = !frente.length;
      if (so) { const r = [{ p: 'reto', L: 0.3 }, { p: 'curva', lado: l }, { p: 'reto', L: 0.4 }, { p: 'curva', lado: l }]; const p2 = obra.seguir(cur, r); return espinha(obra, p2, tras.map((p) => { const q = soma(soma(f.p, f.t, p.a), s, p.b); return [q[0], q[2]]; }), Object.assign({}, op, { min: 0.2 })); }
      const d = obra.por({ p: 'deriv', lado: l, w, h }, cur.pai, cur.b); cur = { pai: d.i, b: 0 }; const R = Math.max(w, 0.3), p2 = obra.seguir({ pai: d.i, b: 1 }, [{ p: 'reto', L: r3(Math.max(0.2, 0.9 - R)) }, { p: 'curva', lado: l }]);
      feitos += espinha(obra, p2, tras.map((p) => { const q = soma(soma(f.p, f.t, p.a), s, p.b); return [q[0], q[2]]; }), Object.assign({}, op, { min: 0.2 })); void g;
    }
    if (!frente.length) return feitos;
    /* colunas: difusores a menos de 70 cm no sentido do tronco dividem a mesma derivação */
    const ord = frente.slice().sort((x, y) => x.a - y.a), cols = []; ord.forEach((p) => { const c = cols[cols.length - 1]; if (c && p.a - c.a0 < 0.7) { c.ps.push(p); c.a = c.ps.reduce((x, y) => x + y.a, 0) / c.ps.length; } else cols.push({ a0: p.a, a: p.a, ps: [p] }); });
    let resta = frente.length; const pos = () => dot(sub(obra.quadro(cur).p, f.p), f.t);
    cols.forEach((c, k) => {
      const ult = k === cols.length - 1, g0 = obra.quadro(cur), meia = g0.w / 2 + 0.3, no = c.ps.filter((p) => Math.abs(p.b) < meia), esq = c.ps.filter((p) => p.b <= -meia).sort((x, y) => y.b - x.b), dir = c.ps.filter((p) => p.b >= meia).sort((x, y) => x.b - y.b);
      const ramal = (de, lista) => {   /* do mais perto ao mais longe: difusores do caminho pendurados no ramal, o último na ponta */
        let p = de; lista.forEach((q, j) => { const fr = obra.quadro(p), dist = Math.abs(dot(sub(soma(soma(f.p, f.t, 0), s, q.b), fr.p), fr.t)); if (j < lista.length - 1) { if (dist > 0.36) p = obra.seguir(p, [{ p: 'reto', L: r3(dist - 0.3) }, { p: 'difBaixo' }]); else p = obra.seguir(p, [{ p: 'difBaixo' }]); feitos++; const n = lista.length - 1 - j, [w2, h2] = sec(n), g = obra.quadro(p); if (w2 < g.w * 0.8) p = obra.seguir(p, [{ p: 'reducao', w: w2, h: Math.min(h2, g.h) }]); } else { const L = dist - 0.25; if (L > 0.06) p = obra.seguir(p, [{ p: 'reto', L: r3(L) }]); obra.por(fim, p.pai, p.b); feitos++; } });
      };
      const nl = (esq.length ? 1 : 0) + (dir.length ? 1 : 0), maior = Math.max(esq.length, dir.length), [wr, hr] = sec(Math.max(1, maior));
      if (ult && !no.length && nl === 1) {   /* fim do tronco: curva */
        const l = esq.length ? 'E' : 'D'; cur = mudaSec(cur, maior); const g = obra.quadro(cur), R = raioDe(g, l), L = c.a - pos() - R; if (L > 0.06) cur = obra.seguir(cur, [{ p: 'reto', L: r3(L) }]); cur = obra.seguir(cur, [{ p: 'curva', lado: l }]); ramal(cur, esq.length ? esq : dir); return;
      }
      if (ult && !no.length && nl === 2) { const L = c.a - pos() - (wr + 0.08) / 2; if (L > 0.06) cur = obra.seguir(cur, [{ p: 'reto', L: r3(L) }]); const t = obra.por({ p: 'te', lado: 'ED', w: wr, h: Math.min(hr, obra.quadro(cur).h) }, cur.pai, cur.b); ramal({ pai: t.i, b: 0 }, esq); ramal({ pai: t.i, b: 1 }, dir); return; }
      if (nl) {
        const Lp = wr + 0.26, L = c.a - pos() - Lp / 2; if (L > 0.06) cur = obra.seguir(cur, [{ p: 'reto', L: r3(L) }]);
        const d = obra.por(nl === 2 ? { p: 'derivDupla', lado: 'ED', w: wr, h: hr } : { p: 'deriv', lado: esq.length ? 'E' : 'D', w: wr, h: hr }, cur.pai, cur.b); cur = { pai: d.i, b: 0 }; ramal({ pai: d.i, b: 1 }, esq.length ? esq : dir); if (nl === 2) ramal({ pai: d.i, b: 2 }, dir); resta -= esq.length + dir.length;
      }
      no.forEach(() => { resta--; feitos++; if (ult && resta === 0) { const L = c.a - pos() - 0.25; if (L > 0.06) cur = obra.seguir(cur, [{ p: 'reto', L: r3(L) }]); obra.por(fim, cur.pai, cur.b); } else { const L = c.a - pos() - 0.3; if (L > 0.06) cur = obra.seguir(cur, [{ p: 'reto', L: r3(L) }]); cur = obra.seguir(cur, [{ p: 'difBaixo' }]); } });
      if (resta > 0) cur = mudaSec(cur, resta);
    });
    return feitos;
  }

  /** Duas camadas de dutos: o colarinho de um difusor de cima não pode descer dentro do duto de retorno que passa embaixo. Quando desceria, o reto que
   *  leva até ele é encurtado ou esticado até o difusor sair de cima do duto. Devolve quantos continuaram em conflito. */
  function desviar(raizes, pecas, folga) {
    const obra = new Obra(raizes, pecas); let resta = 0; folga = folga || 0.36;
    for (let v = 0; v < 6; v++) {
      const P = obra.perc(), ret = P.itens.filter((it) => it.f.raiz === 1 && Math.abs(it.f.t[1]) < 0.3 && ['reto', 'deriv', 'derivDupla', 'reducao', 'difBaixo', 'te'].includes(it.c.p)); let mexeu = 0; resta = 0;
      P.itens.forEach((it) => {
        if ((it.f.raiz || 0) !== 0 || !['difusor', 'difBaixo'].includes(it.c.p) || Math.abs(it.f.t[1]) > 0.3) return; const q = soma(it.f.p, it.f.t, it.c.p === 'difusor' ? 0.25 : it.S.L / 2);
        const c = ret.find((r) => { const d = sub(q, r.f.p), a = dot(d, r.f.t), b = dot(d, lado(r.f)); return d[1] > 0 && d[1] < 1.2 && a > -folga && a < r.S.L + folga && Math.abs(b) < r.f.w / 2 + folga; }); if (!c) return; resta++;
        const m = it.pai && it.pai.c; if (!m || m.p !== 'reto') return; const d = sub(q, c.f.p), paral = Math.abs(dot(it.f.t, c.f.t)) > 0.7; let mais, menos;
        if (paral) { const a = dot(d, c.f.t), sg = Math.sign(dot(it.f.t, c.f.t)); mais = sg > 0 ? c.S.L + folga - a : a + folga; menos = sg > 0 ? a + folga : c.S.L + folga - a; } else { const s = lado(c.f), b = dot(d, s), sg = Math.sign(dot(it.f.t, s)), k = c.f.w / 2 + folga; mais = sg > 0 ? k - b : k + b; menos = sg > 0 ? k + b : k - b; }
        const L = num(m.L, 1.2), dl = L - menos > 0.15 && menos <= mais * 1.4 ? -(menos + 0.02) : mais + 0.02; if (Math.abs(dl) > 2.5) return; const pc = obra.pecas.find((x) => x.i === m.i); pc.L = r3(L + dl);
        if (it.c.p === 'difBaixo') { const f = obra.pecas.find((x) => x.pai === it.c.i && x.p === 'reto'); if (f && f.L - dl > 0.1) f.L = r3(f.L - dl); else { pc.L = L; return; } } mexeu++; });
      if (!mexeu) break;
    }
    return { pecas: obra.pecas, resta };
  }

  /** Pontos dos difusores de uma sala (polígono [[x, z]…] já em coordenadas locais): grade regular, um a cada `area` m². */
  function pontosDaSala(pol, area) {
    let xs = pol.map((p) => p[0]), zs = pol.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), A = 0; pol.forEach((p, i) => { const q = pol[(i + 1) % pol.length]; A += p[0] * q[1] - q[0] * p[1]; }); A = Math.abs(A) / 2; if (A < 2) return { A, pts: [] };
    const dentro = (x, z) => { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
    const n = Math.max(1, Math.round(A / area)), W = x1 - x0, D = z1 - z0; let nx = Math.max(1, Math.round(Math.sqrt(n * W / D))), nz = Math.max(1, Math.ceil(n / nx - 0.2)); if (W / nx < 1.5) nx = Math.max(1, Math.floor(W / 1.5)); if (D / nz < 1.5) nz = Math.max(1, Math.floor(D / 1.5));
    const pts = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + 0.5) * W / nx, z = z0 + (j + 0.5) * D / nz; if (dentro(x, z)) pts.push([x, z]); }
    if (!pts.length) { const c = pol.reduce((s, p) => [s[0] + p[0] / pol.length, s[1] + p[1] / pol.length], [0, 0]); pts.push(c); } return { A, pts };
  }

  /** Projeto do prédio: andares = [{ dy, pts }] (dy = diferença de altura para o andar da máquina; pts em coordenadas locais). */
  function projeto(raiz, andares, op) {
    const obra = new Obra(op.raizes || [raiz], op.pecas || []), rb = op.raiz || 0; let cur = op.ponta || { pai: null, b: rb }, total = 0; const aqui = andares.find((a) => Math.abs(a.dy) < 0.05), sobe = andares.filter((a) => a.dy >= 0.05).sort((x, y) => x.dy - y.dy), desce = andares.filter((a) => a.dy <= -0.05).sort((x, y) => y.dy - x.dy);
    const q = op.vazao || 600, nTot = andares.reduce((s, a) => s + a.pts.length, 0), h = op.h || 0.3, sec0 = secao(nTot * q, h), f0 = obra.quadro(cur);
    if (rb === 0 && op.lona !== false) cur = obra.seguir(cur, [{ p: 'lona' }]);
    if (sec0[0] > f0.w + 0.001 || sec0[0] < f0.w * 0.86 || sec0[1] > f0.h) cur = obra.seguir(cur, [{ p: 'reducao', w: sec0[0], h: sec0[1] }]);
    const coluna = (lista, l) => {   /* prumada: sobe (ou desce) e abre uma boca em cada andar */
      if (!lista.length) return; const nc = lista.reduce((s, a) => s + a.pts.length, 0); if (!nc) return; const so = !(aqui && aqui.pts.length) && !(l === 'S' ? desce.length : sobe.length), hP = Math.max(0.3, h), wP = secao(nc * q, hP)[0]; let p;
      cur = obra.seguir(cur, [{ p: 'reto', L: 0.3 }]);
      if (so) p = obra.seguir(cur, [{ p: 'curva', lado: l }]); else { const d = obra.por({ p: 'deriv', lado: l, w: wP, h: hP }, cur.pai, cur.b); cur = { pai: d.i, b: 0 }; p = { pai: d.i, b: 1 }; }
      let rest = nc; const y0 = f0.p[1], vol = l === 'S' ? 'B' : 'S';
      lista.forEach((a, k) => {
        if (!a.pts.length) return; const alvo = y0 + a.dy, g = obra.quadro(p), falta = Math.abs(alvo - g.p[1]), ult = rest === a.pts.length, [wa, ha] = secao(a.pts.length * q, h);
        if (ult) { const R = raioDe(g, vol), L = falta - R; if (L > 0.06) p = obra.seguir(p, [{ p: 'reto', L: r3(L) }]); p = obra.seguir(p, [{ p: 'curva', lado: vol }]); total += espinha(obra, p, a.pts, op); }
        else { const Ld = ha + 0.26, L = falta - Ld / 2; if (L > 0.06) p = obra.seguir(p, [{ p: 'reto', L: r3(L) }]); const d = obra.por({ p: 'deriv', lado: vol, w: wa, h: ha }, p.pai, p.b); total += espinha(obra, { pai: d.i, b: 1 }, a.pts, op); p = { pai: d.i, b: 0 }; rest -= a.pts.length; const w2 = secao(rest * q, hP)[0], g2 = obra.quadro(p); if (w2 < g2.w * 0.8) p = obra.seguir(p, [{ p: 'reducao', w: w2, h: g2.h }]); } void k;
      });
    };
    coluna(sobe, 'S'); coluna(desce, 'B');
    if (aqui && aqui.pts.length) total += espinha(obra, cur, aqui.pts, op);
    obra.ordenar(); return { pecas: obra.pecas, total, vazao: nTot * q };
  }

  window.Dutos377N = { PECAS, LADOS, FINAIS, SAEM, lado, versor, raioDe, girar, endireitar, saidas, deAntiga, percorrer, vazoes, secao, largura, rotaAte, montar, Obra, ramalAte, espinha, pontosDaSala, projeto, desviar, soma, esc, dot, sub, cruz, mod, r3, cl, num };
})();
