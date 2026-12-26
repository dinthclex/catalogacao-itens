/* =====================================================================================================================
 * js/objetos/od-pilar-viga-itens.js — [255ª] ITENS DO PILAR E DA VIGA: volumes de contorno, aberturas e projeções individuais, com âncora
 * (snap) em extremidade ou abertura — window.PecaItens.
 *
 * Pedido (resumido): "em vez de 'Volume da esquerda', 'Volume da direita' e 'Volume do meio', um botão para adicionar um volume naquela face
 * [...] podendo colocar um nome como rótulo [...] os 3 primeiros nomes já vêm com 'Volume de cima', 'Volume do meio' e 'Volume de baixo', os
 * demais 'Volume extra 1', 'Volume extra 2' [...] Em vez do botão 'Volta à posição automática', 2 botões pequenos de snap [...] snap para o
 * que estiver mais próximo (extremidade do pilar ou abertura) [...] várias aberturas, cada uma podendo girar (pitch e yaw, opcional — caixa
 * desligada por padrão); o campo 'Direção' serve de snap [...] várias projeções na mesma face [...] volumes e projeções com snap de extremidade
 * ou abertura: ao mudar a altura do pilar ou a posição da abertura, seguem junto [...] definir a orientação (posição a partir do topo ou de
 * baixo) para tudo naquele pilar [...] na viga, as mesmas opções, com 'esquerda'/'direita' em vez de 'cima'/'baixo'."
 *
 * Formato dos dados (o mesmo no pilar e na viga; "comp" é sempre a medida AO LONGO da peça — altura no pilar, comprimento na viga):
 *   âncora  anc = { ref: 'inicio' | 'fim' | 'meio' | 'abertura:<id>:antes' | 'abertura:<id>:depois', dist }   (m)
 *           inicio = base do pilar / ponta esquerda da viga; fim = topo / ponta direita; 'antes' = encostado do lado do início da abertura,
 *           'depois' = do lado do fim; dist = folga até a referência (no 'meio', deslocamento do centro).
 *   volume  { id, nome, on, esp, anc }                                   → obj.pilarRe.lados[lado].vols / obj.vigaRe.lados[lado].vols
 *   abertura{ id, nome, on, dir: 'ft'|'ll' (pilar) | 'ft'|'cb' (viga), larg, comp, desl, anc, girar, yaw, pitch (graus) }
 *                                                                        → obj.pilarAbertura.lista / obj.vigaAbertura.lista
 *   projeção{ id, nome, on, comp, larg, prof, desl, anc }                → obj.pilarProj.lados[face] / obj.vigaProj.lados[face] (listas)
 *   origem das posições digitadas: obj.pilarOrigem / obj.vigaOrigem = 'inicio' | 'fim' (base/topo; esquerda/direita).
 * Configurações antigas (volumes sem nome com pos/auto; pilarAbertura única; até 2 projeções por face com y0/x0) são convertidas na leitura.
 * Coordenadas canônicas do sólido (ODSolidoRe): u, s (ao longo da peça, 0..L), v. Pilar: u = x, s = y, v = z. Viga: u = H/2 − y, s = x + W/2, v = z.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const numN = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
  const cm = (v) => +(v * 100).toFixed(1);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let _n = 0; const novoId = (p) => (p || 'i') + Date.now().toString(36).slice(-4) + (++_n).toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const REFS = ['inicio', 'fim', 'meio'];

  /* ── descrição de cada peça ── */
  const PECA = {
    pilar: {
      origem: 'pilarOrigem', ini: 'base', fim: 'topo', iniDe: 'da base', fimDe: 'do topo', setaIni: 'baixo', setaFim: 'cima',
      nomesVol: [['Volume de cima', 'fim'], ['Volume do meio', 'meio'], ['Volume de baixo', 'inicio']],
      antes: 'abaixo de', depois: 'acima de', compRot: 'Altura (cm)', dirs: [['ft', 'Frente ↔ trás'], ['ll', 'Lado ↔ lado']],
      ancIni: 'preso na base', ancFim: 'preso no topo', prefVol: 'pre', prefAb: 'pab', prefPp: 'pp', abRot: 'Abertura para passagem de viga',
    },
    viga: {
      origem: 'vigaOrigem', ini: 'esquerda', fim: 'direita', iniDe: 'da esquerda', fimDe: 'da direita', setaIni: 'esq', setaFim: 'dir',
      nomesVol: [['Volume da esquerda', 'inicio'], ['Volume do meio', 'meio'], ['Volume da direita', 'fim']],
      antes: 'à esquerda de', depois: 'à direita de', compRot: 'Comprimento (cm)', dirs: [['ft', 'Frente ↔ trás'], ['cb', 'Cima ↔ baixo']],
      ancIni: 'preso na ponta esquerda', ancFim: 'preso na ponta direita', prefVol: 'vre', prefAb: 'vab', prefPp: 'vpp', abRot: 'Abertura atravessando a viga',
    },
  };
  const tipoDe = (obj) => (obj && obj.tipo === 'viga' ? 'viga' : 'pilar');
  function modeloDims(obj) { const OD = window.ObjDet, d = OD && OD.REG[obj.tipo], m = d && d.modelos[OD.modeloDe(obj)]; return m || { w: 0.3, d: 0.3, h: 2.8 }; }
  /** Medidas reais e canônicas (U × V de seção, L de comprimento). */
  function dims(obj) {
    const m = modeloDims(obj), W = num(obj.largura, 0) > 0.001 ? +obj.largura : m.w, D = num(obj.profundidade, 0) > 0.001 ? +obj.profundidade : m.d, H = num(obj.altura, 0) > 0.001 ? +obj.altura : m.h;
    if (tipoDe(obj) === 'viga') return { W, H, D, U: H, V: D, L: W };
    const red = /^redondo/.test((window.ObjDet && ObjDet.modeloDe(obj)) || '');
    return { W, H, D, U: red ? Math.min(W, D) : W, V: red ? Math.min(W, D) : D, L: H };
  }
  const comprimento = (obj) => dims(obj).L;
  const origemDe = (obj) => (obj && obj[PECA[tipoDe(obj)].origem] === 'fim' ? 'fim' : 'inicio');
  const ancN = (a, d) => { const r = a && typeof a.ref === 'string' ? a.ref : null; if (!r || (!REFS.includes(r) && !/^abertura:[^:]+:(antes|depois)$/.test(r))) return d; return { ref: r, dist: num(a.dist, 0) }; };

  // ─────────────────────────── conversão / normalização ───────────────────────────
  /** Volumes de um lado (lista nova). raw = lado gravado; s = config gravada inteira (campos globais antigos); tipo = 'pilar'|'viga'. */
  function volsDe(raw, s, tipo) {
    raw = raw || {}; s = s || {}; const N = PECA[tipo].nomesVol, nIni = N.find((x) => x[1] === 'inicio')[0], nFim = N.find((x) => x[1] === 'fim')[0], nMeio = 'Volume do meio';
    const ordenar = (l) => { const ord = [N[0][0], N[1][0], N[2][0]]; return l.slice().sort((a, b) => { const ia = ord.indexOf(a.nome), ib = ord.indexOf(b.nome); return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib); }); };
    if (Array.isArray(raw.vols)) {
      if (raw.vols.some((v) => v && v.anc)) return raw.vols.map((v, i) => ({ id: v.id || ('v' + i), nome: v.nome != null ? String(v.nome) : 'Volume ' + (i + 1), on: v.on !== false, esp: Math.max(0.005, num(v.esp, 0.105)), anc: ancN(v.anc, { ref: 'inicio', dist: 0 }) }));
      /* [253ª] formato da rodada anterior: [0] começo, [1] fim, [2] meio, [3…] extras; pos = do começo ao começo do volume (null = automático) */
      let extra = 0;
      return ordenar(raw.vols.map((v, i) => {
        const esp = Math.max(0.005, num(v.esp, 0.105)), pos = numN(v.pos);
        const auto = i === 0 ? { ref: 'inicio', dist: 0 } : i === 1 ? { ref: 'fim', dist: 0 } : { ref: 'meio', dist: 0 };
        const nome = i === 0 ? nIni : i === 1 ? nFim : i === 2 ? nMeio : 'Volume extra ' + (++extra);
        return { id: 'v' + i, nome, on: v.on !== false, esp, anc: pos == null ? auto : { ref: 'inicio', dist: Math.max(0, pos) } };
      }));
    }
    const antigo = ['cima', 'baixo', 'meio'].some((k) => raw[k] != null || s[k] != null) || s.borda != null || s.meioPos != null;
    if (antigo) {   /* contornos cima/baixo/meio por lado (rodadas 226ª–252ª) */
      const b = Math.max(0.005, num(s.borda, 0.105)), me = Math.max(0.005, num(s.meioEsp, 0.105)), mp = numN(s.meioPos);
      const lig = (k, pad) => (raw[k] != null ? raw[k] !== false : s[k] != null ? s[k] !== false : pad);
      return ordenar([{ id: 'v0', nome: nIni, on: lig('baixo', true), esp: b, anc: { ref: 'inicio', dist: 0 } }, { id: 'v1', nome: nFim, on: lig('cima', true), esp: b, anc: { ref: 'fim', dist: 0 } },
        { id: 'v2', nome: nMeio, on: !!(raw.meio != null ? raw.meio : s.meio), esp: me, anc: mp == null ? { ref: 'meio', dist: 0 } : { ref: 'inicio', dist: Math.max(0, mp - me / 2) } }]);
    }
    return padraoVols(tipo);
  }
  /** Padrão: os 3 volumes ligados, nas posições correspondentes. */
  function padraoVols(tipo) { return PECA[tipo].nomesVol.map(([nome, ref], i) => ({ id: 'v' + i, nome, on: true, esp: 0.105, anc: { ref, dist: 0 } })); }

  /** Aberturas (lista). Pilar antigo: { ativo, dir, larg, alt, topo }; viga antiga: { ativo, dir, comp, alt, pos (centro), desl }. */
  const AB_PAD = { pilar: { dir: 'ft', larg: 0.16, comp: 0.41, desl: 0 }, viga: { dir: 'ft', larg: 0.15, comp: 0.16, desl: 0 } };
  function aberturas(obj) {
    const tipo = tipoDe(obj), raw = obj && (tipo === 'viga' ? obj.vigaAbertura : obj.pilarAbertura); if (!raw) return [];
    const P = AB_PAD[tipo], dirs = PECA[tipo].dirs.map((d) => d[0]);
    const um = (a, i) => ({ id: a.id || ('a' + i), nome: a.nome != null ? String(a.nome) : 'Abertura ' + (i + 1), on: a.on !== false, dir: dirs.includes(a.dir) ? a.dir : 'ft',
      larg: Math.max(0.01, num(a.larg, P.larg)), comp: Math.max(0.01, num(a.comp, P.comp)), desl: num(a.desl, 0), anc: ancN(a.anc, { ref: tipo === 'viga' ? 'meio' : 'fim', dist: 0 }),
      girar: !!a.girar, yaw: num(a.yaw, 0), pitch: num(a.pitch, 0) });
    if (Array.isArray(raw.lista)) return raw.lista.map(um);
    if (tipo === 'pilar') return [um({ id: 'a0', on: !!raw.ativo, dir: raw.dir === 'll' ? 'll' : 'ft', larg: num(raw.larg, 0.16), comp: num(raw.alt, 0.41), anc: { ref: 'fim', dist: Math.max(0, num(raw.topo, 0)) } }, 0)];
    const comp = Math.max(0.01, num(raw.comp, 0.16)), pos = numN(raw.pos);
    return [um({ id: 'a0', on: !!raw.ativo, dir: raw.dir === 'cb' ? 'cb' : 'ft', larg: num(raw.alt, 0.15), comp, desl: num(raw.desl, 0), anc: pos == null ? { ref: 'meio', dist: 0 } : { ref: 'inicio', dist: Math.max(0, pos - comp / 2) } }, 0)];
  }
  /** Projeções: { desligadas, sel, selId, lados: { face: [ … ] } }. Antigas: 2 por face com { ativo, y0 | x0, alt | comp, larg, prof, desl }. */
  const FACES = { pilar: ['frente', 'tras', 'esq', 'dir'], viga: ['frente', 'tras', 'baixo', 'cima'] };
  const PP_PAD = { pilar: { comp: 0.3, larg: 0.3, prof: 0.2, desl: 0, ini: 1.2 }, viga: { comp: 0.3, larg: 0.2, prof: 0.15, desl: 0, ini: 0.5 } };
  function projecoes(obj) {
    const tipo = tipoDe(obj), raw = (obj && (tipo === 'viga' ? obj.vigaProj : obj.pilarProj)) || {}, F = FACES[tipo], P = PP_PAD[tipo], L = {};
    let n = 0;
    F.forEach((k) => {
      const a = (raw.lados && raw.lados[k]) || [];
      L[k] = (Array.isArray(a) ? a : []).map((p, i) => {
        if (!p) return null;
        if (p.anc || p.on != null) return { id: p.id || (k[0] + i), nome: p.nome != null ? String(p.nome) : 'Projeção ' + (i + 1), on: p.on !== false, comp: Math.max(0.005, num(p.comp, P.comp)), larg: Math.max(0.005, num(p.larg, P.larg)), prof: Math.max(0.005, num(p.prof, P.prof)), desl: num(p.desl, 0), anc: ancN(p.anc, { ref: 'inicio', dist: P.ini }) };
        /* formato antigo (2 por face): só entra o que foi usado — ligado ou com alguma medida diferente do padrão */
        const ini = tipo === 'viga' ? num(p.x0, 0.5) : num(p.y0, 1.2), comp = tipo === 'viga' ? num(p.comp, 0.3) : num(p.alt, 0.3);
        const usado = !!p.ativo || Math.abs(ini - P.ini) > 1e-6 || Math.abs(comp - P.comp) > 1e-6 || Math.abs(num(p.larg, P.larg) - P.larg) > 1e-6 || Math.abs(num(p.prof, P.prof) - P.prof) > 1e-6 || Math.abs(num(p.desl, 0)) > 1e-6;
        if (!usado) return null;
        return { id: k[0] + i, nome: 'Projeção ' + (i + 1), on: !!p.ativo, comp: Math.max(0.005, comp), larg: Math.max(0.005, num(p.larg, P.larg)), prof: Math.max(0.005, num(p.prof, P.prof)), desl: num(p.desl, 0), anc: { ref: 'inicio', dist: Math.max(0, ini) } };
      }).filter(Boolean);
      n += L[k].length;
    });
    void n;
    return { desligadas: !!raw.desligadas, sel: F.includes(raw.sel) ? raw.sel : 'frente', selId: raw.selId || null, lados: L };
  }

  // ─────────────────────────── geometria das aberturas (canônica) ───────────────────────────
  const rot = (v, ax, a) => {   /* Rodrigues: gira v em torno do eixo unitário ax pelo ângulo a */
    const c = Math.cos(a), s = Math.sin(a), d = v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2];
    const cr = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0] - ax[0] * v[2], ax[0] * v[1] - ax[1] * v[0]];
    return [0, 1, 2].map((i) => v[i] * c + cr[i] * s + ax[i] * d * (1 - c));
  };
  /** Caixa canônica da abertura (centro, eixos [comp, larg, passagem], meias) e a faixa EFETIVA [e0, e1] ao longo da peça (com o giro). */
  function caixaAbertura(a, tipo, D, s0) {
    const { U, V } = D, comp = a.comp, U2 = U / 2, V2 = V / 2;
    let eC = [0, 1, 0], eL, eD, eP, c = [0, s0 + comp / 2, 0];
    if (tipo === 'pilar') {
      if (a.dir === 'll') { eD = [1, 0, 0]; eL = [0, 0, 1]; c[2] = -a.desl; } else { eD = [0, 0, 1]; eL = [1, 0, 0]; c[0] = a.desl; }
      eP = eL;
    } else if (a.dir === 'cb') { eD = [1, 0, 0]; eL = [0, 0, 1]; c[2] = a.desl; eP = [0, 0, 1]; }
    else { eD = [0, 0, 1]; eL = [1, 0, 0]; c[0] = -a.desl; eP = [0, 1, 0]; }
    if (a.girar) {
      const p = (num(a.pitch, 0) * Math.PI) / 180, y = (num(a.yaw, 0) * Math.PI) / 180, vert = tipo === 'pilar' ? [0, 1, 0] : [-1, 0, 0];
      if (Math.abs(p) > 1e-6) { eC = rot(eC, eP, p); eL = rot(eL, eP, p); eD = rot(eD, eP, p); }
      if (Math.abs(y) > 1e-6) { eC = rot(eC, vert, y); eL = rot(eL, vert, y); eD = rot(eD, vert, y); }
    }
    const h = [comp / 2, Math.max(0.005, a.larg) / 2, (U + V) * 1.2 + 0.2];
    return { c, e: [eC, eL, eD], h, faixa: faixaS(c, [eC, eL, eD], h, U2, V2) };
  }
  /** Faixa [min, max] em s da caixa orientada recortada pelo prisma da seção (|u| ≤ U/2, |v| ≤ V/2). */
  function faixaS(c, e, h, U2, V2) {
    const P = (a, b, d) => [0, 1, 2].map((i) => c[i] + e[0][i] * a * h[0] + e[1][i] * b * h[1] + e[2][i] * d * h[2]);
    const faces = [];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([i, j, k]) => [-1, 1].forEach((sg) => { const q = (a, b) => { const t = [0, 0, 0]; t[i] = sg; t[j] = a; t[k] = b; return P(t[0], t[1], t[2]); }; faces.push([q(1, 1), q(-1, 1), q(-1, -1), q(1, -1)]); }));
    const corta = (pol, eixo, lim, sg) => { const out = []; for (let i = 0; i < pol.length; i++) { const A = pol[i], B = pol[(i + 1) % pol.length], da = sg * (lim - A[eixo]) >= -1e-9, db = sg * (lim - B[eixo]) >= -1e-9; if (da) out.push(A); if (da !== db) { const t = (lim - A[eixo]) / (B[eixo] - A[eixo]); out.push([0, 1, 2].map((m) => A[m] + (B[m] - A[m]) * t)); } } return out; };
    let lo = Infinity, hi = -Infinity;
    faces.forEach((f) => { let p = f; [[0, U2, 1], [0, -U2, -1], [2, V2, 1], [2, -V2, -1]].forEach(([ax, lim, sg]) => { if (p.length) p = corta(p, ax, lim, sg); }); p.forEach((q) => { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }); });
    if (!(hi > lo)) return [c[1] - h[0], c[1] + h[0]];
    return [lo, hi];
  }
  /** Aberturas resolvidas: { …a, s0, s1 (faixa nominal), e0, e1 (faixa efetiva), cx } — na ordem da lista. */
  function aberturasRes(obj) {
    const tipo = tipoDe(obj), D = dims(obj), L = D.L;
    return aberturas(obj).map((a) => {
      const comp = Math.max(0.01, Math.min(a.comp, L - 0.01));
      const s0 = Math.max(0, Math.min(L - comp, inicioPorAncora(a.anc, comp, L, null)));
      const cx = caixaAbertura(Object.assign({}, a, { comp }), tipo, D, s0);
      return Object.assign({}, a, { comp, s0, s1: s0 + comp, e0: cx.faixa[0], e1: cx.faixa[1], caixa: cx });
    });
  }
  /** Começo (s0) de um item de comprimento `comp` pela âncora. abs = aberturas resolvidas (null: só extremidades/meio). */
  function inicioPorAncora(anc, comp, L, abs) {
    const a = anc || { ref: 'inicio', dist: 0 }, d = num(a.dist, 0);
    if (a.ref === 'fim') return L - d - comp;
    if (a.ref === 'meio') return L / 2 - comp / 2 + d;
    const m = /^abertura:([^:]+):(antes|depois)$/.exec(a.ref || '');
    if (m) { const ab = (abs || []).find((x) => x.id === m[1]); if (ab) return m[2] === 'antes' ? ab.e0 - d - comp : ab.e1 + d; }
    return d;
  }
  /** Faixa [s0, s1] de um item (volume: comp = esp; projeção: comp). */
  function faixaItem(it, comp, L, abs) { const c = Math.max(0.005, Math.min(comp, L)); const s0 = Math.max(0, Math.min(L - c, inicioPorAncora(it.anc, c, L, abs))); return [s0, s0 + c]; }
  /** Snaps possíveis de um item na faixa [a, b]: o mais perto de cada lado (abertura ligada ou extremidade). */
  function snapsDe(a, b, abs) {
    let ini = { ref: 'inicio', ab: null }, fim = { ref: 'fim', ab: null }, bi = -Infinity, bf = Infinity;
    (abs || []).forEach((x) => {
      if (!x.on) return;
      if (x.e1 <= a + 1e-4 && x.e1 > bi) { bi = x.e1; ini = { ref: 'abertura:' + x.id + ':depois', ab: x }; }
      if (x.e0 >= b - 1e-4 && x.e0 < bf) { bf = x.e0; fim = { ref: 'abertura:' + x.id + ':antes', ab: x }; }
    });
    return { ini, fim };
  }

  // ─────────────────────────── ícones (SVG) ───────────────────────────
  /** Ícone do snap: seta para a referência; extremidade = barra cheia, abertura = retângulo vazado. dirSeta: cima|baixo|esq|dir. */
  function icone(dirSeta, ab) {
    const g = { cima: 0, dir: 90, baixo: 180, esq: 270 }[dirSeta] || 0;
    const alvo = ab ? '<rect x="3.5" y="1.2" width="9" height="4.2" rx=".6" fill="none" stroke="currentColor" stroke-width="1.4"/>' : '<rect x="2.5" y="1.2" width="11" height="2.6" rx=".5" fill="currentColor"/>';
    return '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="display:block"><g transform="rotate(' + g + ' 8 8)">' + alvo + '<path d="M8 14.6V7.2M5.2 9.8 8 7l2.8 2.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
  }
  const ancTxt = (tipo, anc, abs) => {
    const P = PECA[tipo], r = (anc && anc.ref) || 'inicio', m = /^abertura:([^:]+):(antes|depois)$/.exec(r);
    if (m) { const ab = (abs || []).find((x) => x.id === m[1]); return '⚓ ' + 'preso ' + (m[2] === 'antes' ? P.antes : P.depois) + ' “' + esc(ab ? ab.nome : 'abertura') + '”'; }
    return '⚓ ' + (r === 'fim' ? P.ancFim : r === 'meio' ? 'no meio' : P.ancIni) + (anc && !zero(anc) ? ' (' + (r === 'meio' ? 'desvio ' : 'folga ') + cm(num(anc.dist, 0)).toString().replace('.', ',') + ' cm)' : '');
  };
  const zero = (anc) => Math.abs(num(anc && anc.dist, 0)) < 5e-4;
  function botoesSnap(tipo, it, fx, abs) {
    const P = PECA[tipo], sn = snapsDe(fx[0], fx[1], abs), b = (lado, s) => {
      const on = it.anc && it.anc.ref === s.ref && zero(it.anc), dirSeta = lado === 'ini' ? P.setaIni : P.setaFim;
      const t = s.ab ? 'Encostar ' + (lado === 'ini' ? P.depois : P.antes).replace(/ de$/, '') + ' da abertura “' + s.ab.nome + '” (rente a ela; acompanha a abertura)' : 'Encostar na extremidade ' + (lado === 'ini' ? P.iniDe : P.fimDe) + ' (' + (lado === 'ini' ? P.ini : P.fim) + ' — acompanha ' + (tipo === 'pilar' ? 'a altura do pilar' : 'o comprimento da viga') + ')';
      return '<button type="button" class="btn secondary sm pvi-snap' + (on ? ' pvi-snap-on' : '') + '" data-snap="' + lado + '" data-ref="' + esc(s.ref) + '" title="' + esc(t) + (on ? ' — ativo' : '') + '" style="padding:2px 4px;min-width:0;line-height:0' + (on ? ';outline:2px solid #facc15;outline-offset:0' : '') + '">' + icone(dirSeta, !!s.ab) + '</button>';
    };
    /* [363ª D] "além dos botões que tem para encostar nas extremidades, deve ter um botão para posicionar bem no meio" */
    const onM = it.anc && it.anc.ref === 'meio' && zero(it.anc);
    const meio = '<button type="button" class="btn secondary sm pvi-snap' + (onM ? ' pvi-snap-on' : '') + '" data-snap="meio" data-ref="meio" title="Centralizar: bem no meio ' + (tipo === 'pilar' ? 'da altura do pilar' : 'do comprimento da viga') + (onM ? ' — ativo' : '') + '" style="padding:2px 4px;min-width:0;line-height:0' + (onM ? ';outline:2px solid #facc15;outline-offset:0' : '') + '"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="display:block"><path d="M8 1.5v13" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 1.6"/><rect x="4" y="5" width="8" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>';
    return tipo === 'pilar' ? b('fim', sn.fim) + meio + b('ini', sn.ini) : b('ini', sn.ini) + meio + b('fim', sn.fim);
  }

  // ─────────────────────────── linhas do painel ───────────────────────────
  const CAMPOS = {   /* [chave, rótulo, título, mínimo (cm), sinal livre] */
    vol: (tipo) => [['esp', 'Espessura (cm)', 'Espessura do volume ao longo ' + (tipo === 'pilar' ? 'do pilar' : 'da viga'), 0.5]],
    pp: (tipo) => [['comp', PECA[tipo].compRot, 'Medida ao longo ' + (tipo === 'pilar' ? 'do pilar' : 'da viga'), 0.5], ['larg', 'Largura (cm)', 'Medida atravessada, na face', 0.5], ['prof', 'Saliência (cm)', 'Quanto sai para fora da face', 0.5], ['desl', 'Deslocamento lateral (cm)', '0 = no meio da face; positivo para a direita de quem olha a face' + (tipo === 'viga' ? ' (nas faces da frente/trás: para cima)' : ''), null]],
    ab: (tipo) => [['larg', tipo === 'pilar' ? 'Largura (cm)' : 'Altura / largura do furo (cm)', tipo === 'pilar' ? 'Largura do furo (padrão 16 cm)' : 'Medida do furo atravessada na viga (altura no furo de frente a trás; largura no de cima a baixo)', 1], ['comp', PECA[tipo].compRot, tipo === 'pilar' ? 'Altura do furo (padrão 41 cm)' : 'Medida do furo ao longo da viga', 1], ['desl', 'Deslocamento lateral (cm)', '0 = no meio; desloca o furo de lado na face em que ele aparece', null]],
  };
  /** HTML de uma linha (volume, abertura ou projeção). k = 'vol'|'ab'|'pp'; comp = medida ao longo; pref = prefixo dos ids. */
  function linha(k, tipo, obj, it, abs, pref, podeApagar) {
    const P = PECA[tipo], L = comprimento(obj), o = origemDe(obj), comp = k === 'vol' ? it.esp : it.comp;
    const fx = faixaItem(it, comp, L, k === 'ab' ? null : abs), pos = o === 'fim' ? L - fx[1] : fx[0], idb = pref + '-' + it.id, dis = it.on ? '' : ' disabled';
    const campo = (f, rotu, tit, min) => '<label class="map-panel-field" style="flex:1 1 30%;min-width:84px" title="' + esc(tit) + '"><span>' + rotu + '</span><input type="number" step="1" id="' + idb + '-' + f + '" data-f="' + f + '"' + (min != null ? ' min="' + min + '"' : '') + ' value="' + cm(it[f]) + '"' + dis + '></label>';
    let extra = '';
    if (k === 'ab') {
      const g = !!it.girar;
      extra = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end"><label class="map-panel-field" style="flex:1 1 40%" title="Snap da direção do furo: escolher uma direção coloca a abertura reta nela (zera o giro)"><span>Direção</span><select id="' + idb + '-dir" data-f="dir"' + dis + '>' + P.dirs.map(([v, t]) => '<option value="' + v + '"' + (it.dir === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;flex:1 1 40%" title="Girar a abertura (opcional): yaw gira o furo em volta do eixo vertical; pitch inclina o furo para cima/para baixo"><input type="checkbox" data-f="girar" id="' + idb + '-girar" style="width:auto"' + (g ? ' checked' : '') + dis + '><span>Girar (yaw / pitch)</span></label></div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap' + (g ? '' : ';opacity:.55') + '"><label class="map-panel-field" style="flex:1" title="Yaw: giro em volta do eixo vertical, em graus"><span>Yaw (°)</span><input type="number" step="1" id="' + idb + '-yaw" data-f="yaw" value="' + num(it.yaw, 0) + '"' + (g && it.on ? '' : ' disabled') + '></label>'
        + '<label class="map-panel-field" style="flex:1" title="Pitch: inclinação do furo (para cima/para baixo), em graus"><span>Pitch (°)</span><input type="number" step="1" id="' + idb + '-pitch" data-f="pitch" value="' + num(it.pitch, 0) + '"' + (g && it.on ? '' : ' disabled') + '></label></div>';
    }
    return '<div class="pvi-item" data-pvi="' + k + '" data-id="' + esc(it.id) + '" style="border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 6px;margin:4px 0;' + (it.on ? '' : 'opacity:.7') + '">'
      + '<div style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-f="on" id="' + idb + '-on" style="width:auto;flex:none" title="Ligado / desligado (a configuração fica guardada)"' + (it.on ? ' checked' : '') + '>'
      + '<input type="text" data-f="nome" id="' + idb + '-nome" value="' + esc(it.nome) + '" title="Nome (rótulo) deste item" style="flex:1;min-width:60px;font-weight:600;font-size:12px;padding:2px 4px">'
      + '<span class="pvi-snaps" style="display:inline-flex;gap:2px">' + botoesSnap(tipo, it, fx, k === 'ab' ? [] : abs) + '</span>'
      + (podeApagar !== false ? '<button type="button" class="btn secondary sm pvi-del" title="Excluir “' + esc(it.nome) + '”" style="padding:2px 6px">✕</button>' : '') + '</div>'
      + '<div class="pvi-anc" style="font-size:10.5px;opacity:.75;margin:1px 0 0 22px">' + ancTxt(tipo, it.anc, abs) + '</div>'
      + extra
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><label class="map-panel-field" style="flex:1 1 30%;min-width:84px" title="Distância ' + (o === 'fim' ? P.fimDe : P.iniDe) + ' (' + (tipo === 'pilar' ? 'veja 📏 Posições' : 'veja 📏 Posições') + ') até o começo deste item. Digitar fixa a posição nessa referência; os botões de snap prendem numa extremidade ou numa abertura."><span>Posição (cm, ' + (o === 'fim' ? P.fimDe : P.iniDe) + ')</span><input type="number" step="1" min="0" id="' + idb + '-pos" data-f="pos" class="pvi-pos" value="' + cm(Math.max(0, pos)) + '"' + dis + '></label>'
      + CAMPOS[k](tipo).map((c) => campo(c[0], c[1], c[2], c[3])).join('') + '</div></div>';
  }
  /** Seção "📏 Posições": de onde se medem as posições de volumes, aberturas e projeções (vale para tudo nesta peça). */
  function secaoOrigem(obj) {
    const tipo = tipoDe(obj), P = PECA[tipo], o = origemDe(obj);
    return '<div class="map-panel-section pvi-origem"><div class="map-panel-section-title">📏 Posições</div>'
      + '<label class="map-panel-field" title="Referência das posições digitadas em todos os volumes, aberturas e projeções ' + (tipo === 'pilar' ? 'deste pilar' : 'desta viga') + '. Os itens presos por snap (extremidade ou abertura) continuam presos; só muda como a posição é mostrada e digitada."><span>Medir as posições a partir ' + (tipo === 'pilar' ? 'da' : 'da') + '</span><select id="' + P.prefVol + '-origem">'
      + '<option value="inicio"' + (o === 'inicio' ? ' selected' : '') + '>' + (tipo === 'pilar' ? 'Base (de baixo para cima)' : 'Esquerda (da esquerda para a direita, vista de frente)') + '</option>'
      + '<option value="fim"' + (o === 'fim' ? ' selected' : '') + '>' + (tipo === 'pilar' ? 'Topo (de cima para baixo)' : 'Direita (da direita para a esquerda, vista de frente)') + '</option></select></label></div>';
  }

  // ─────────────────────────── edição (fontes de dados) ───────────────────────────
  /** Fonte de uma lista: { lista, gravar(lista) } para o tipo de item `k`. sel = lado/face escolhido. */
  function fonte(k, obj, sel) {
    const tipo = tipoDe(obj);
    if (k === 'ab') return { lista: aberturas(obj), patch: (lista) => ({ [tipo === 'viga' ? 'vigaAbertura' : 'pilarAbertura']: { lista } }) };
    if (k === 'pp') { const C = projecoes(obj), face = sel || C.sel; return { lista: C.lados[face] || [], patch: (lista) => { const lados = Object.assign({}, C.lados, { [face]: lista }); return { [tipo === 'viga' ? 'vigaProj' : 'pilarProj']: { desligadas: C.desligadas, sel: C.sel, selId: C.selId, lados } }; } }; }
    const R = window.ODReentrancias, s = tipo === 'viga' ? R.vigaCfg(obj) : R.preCfg(obj), lado = sel || 'frente', lados = JSON.parse(JSON.stringify(s.lados));
    const chave = tipo === 'viga' ? 'vigaRe' : 'pilarRe', bruto = Object.assign({}, (obj && obj[chave]) || {});
    ['cima', 'baixo', 'meio', 'borda', 'meioPos', 'meioEsp'].forEach((x) => { delete bruto[x]; });
    return { lista: lados[lado].vols, patch: (lista) => { lados[lado].vols = lista; return { [chave]: Object.assign(bruto, { lados }) }; } };
  }
  /** Nome sugerido para um volume novo: os 3 primeiros com os nomes das posições, depois "Volume extra N". */
  function novoVolume(tipo, lista) {
    const usados = new Set(lista.map((v) => v.nome)), N = PECA[tipo].nomesVol.find(([nome]) => !usados.has(nome));
    if (N) return { id: novoId('v'), nome: N[0], on: true, esp: 0.105, anc: { ref: N[1], dist: 0 } };
    let mx = 0; lista.forEach((v) => { const m = /^Volume extra (\d+)$/.exec(v.nome || ''); if (m) mx = Math.max(mx, +m[1]); });
    return { id: novoId('v'), nome: 'Volume extra ' + (mx + 1), on: true, esp: 0.105, anc: { ref: 'meio', dist: 0 } };
  }
  function novaAbertura(tipo, lista) {
    const n = lista.length, P = AB_PAD[tipo];
    let mx = 0; lista.forEach((a) => { const m = /^Abertura (\d+)$/.exec(a.nome || ''); if (m) mx = Math.max(mx, +m[1]); });
    return { id: novoId('a'), nome: 'Abertura ' + Math.max(n + 1, mx + 1), on: true, dir: P.dir, larg: P.larg, comp: P.comp, desl: 0, anc: tipo === 'pilar' ? { ref: 'fim', dist: n * 0.6 } : { ref: 'meio', dist: n * 0.5 }, girar: false, yaw: 0, pitch: 0 };
  }
  function novaProjecao(tipo, lista) {
    const P = PP_PAD[tipo], n = lista.length; let mx = 0; lista.forEach((a) => { const m = /^Projeção (\d+)$/.exec(a.nome || ''); if (m) mx = Math.max(mx, +m[1]); });
    return { id: novoId('p'), nome: 'Projeção ' + Math.max(n + 1, mx + 1), on: true, comp: P.comp, larg: P.larg, prof: P.prof, desl: 0, anc: { ref: 'inicio', dist: P.ini + n * 0.5 } };
  }
  /** Ao apagar uma abertura, quem estava preso nela fica na posição em que está (âncora na origem). */
  function soltarDeAbertura(obj, id) {
    const tipo = tipoDe(obj), L = comprimento(obj), abs = aberturasRes(obj), patch = {}, o = 'inicio', preso = (it) => it.anc && new RegExp('^abertura:' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':').test(it.anc.ref);
    const solta = (it, comp) => { const fx = faixaItem(it, comp, L, abs); return Object.assign({}, it, { anc: { ref: o, dist: +fx[0].toFixed(4) } }); };
    const R = window.ODReentrancias, chaveRe = tipo === 'viga' ? 'vigaRe' : 'pilarRe';
    if (R && obj[chaveRe]) {
      const s = tipo === 'viga' ? R.vigaCfg(obj) : R.preCfg(obj), lados = JSON.parse(JSON.stringify(s.lados)); let mud = false;
      Object.keys(lados).forEach((k) => { lados[k].vols = lados[k].vols.map((v) => { if (!preso(v)) return v; mud = true; return solta(v, v.esp); }); });
      if (mud) { const b = Object.assign({}, obj[chaveRe]); ['cima', 'baixo', 'meio', 'borda', 'meioPos', 'meioEsp'].forEach((x) => { delete b[x]; }); patch[chaveRe] = Object.assign(b, { lados }); }
    }
    const C = projecoes(obj); let mudP = false; const ladosP = {};
    Object.keys(C.lados).forEach((k) => { ladosP[k] = C.lados[k].map((p) => { if (!preso(p)) return p; mudP = true; return solta(p, p.comp); }); });
    if (mudP) patch[tipo === 'viga' ? 'vigaProj' : 'pilarProj'] = { desligadas: C.desligadas, sel: C.sel, selId: C.selId, lados: ladosP };
    return patch;
  }

  /**
   * Liga a edição de uma lista no painel. host = elemento que contém as linhas (.pvi-item) e o botão de acrescentar (data-pvi-add).
   * opc = { k, obj (objeto do painel), vivo() (objeto vivo), sel() (lado/face), salvar(patch), redesenhar() }.
   */
  function ligarLista(host, opc) {
    if (!host || host._pviLigado) return; host._pviLigado = true;
    const { k } = opc;
    const linhaDe = (el) => el && el.closest && el.closest('.pvi-item[data-pvi="' + k + '"]');
    const mexer = (fn, refaz) => {
      const o = opc.vivo(), F = fonte(k, o, opc.sel()), lista = JSON.parse(JSON.stringify(F.lista));
      const extra = fn(lista, o) || null; opc.salvar(Object.assign({}, F.patch(lista), extra || {}));
      if (refaz) setTimeout(opc.redesenhar, 0); else setTimeout(() => refrescar(opc.raiz ? opc.raiz() : document.body, opc.vivo()), 0);
    };
    host.addEventListener('click', (e) => {
      const t = e.target, add = t.closest && t.closest('[data-pvi-add="' + k + '"]');
      if (add) {
        let novoId = null;
        mexer((lista, o) => { const tipo = tipoDe(o); const n = k === 'vol' ? novoVolume(tipo, lista) : k === 'ab' ? novaAbertura(tipo, lista) : novaProjecao(tipo, lista); novoId = n && n.id; lista.push(n); if (k === 'pp') return null; }, true);
        /* [363ª D] destaque temporário na seção que acabou de entrar */
        if (window.Destaque363 && novoId) Destaque363.marcar(() => (opc.raiz ? opc.raiz() : document).querySelector('.pvi-item[data-pvi="' + k + '"][data-id="' + novoId + '"]'));
        return;
      }
      const ln = linhaDe(t); if (!ln) return; const id = ln.dataset.id;
      if (t.closest('.pvi-del')) {
        if (k === 'ab') { const o = opc.vivo(), solto = soltarDeAbertura(o, id); mexer((lista) => { const i = lista.findIndex((x) => x.id === id); if (i >= 0) lista.splice(i, 1); return solto; }, true); return; }
        mexer((lista) => { const i = lista.findIndex((x) => x.id === id); if (i >= 0) lista.splice(i, 1); }, true); return;
      }
      const sb = t.closest('.pvi-snap');
      if (sb) { const ref = sb.dataset.ref; mexer((lista) => { const it = lista.find((x) => x.id === id); if (it) it.anc = { ref, dist: 0 }; }, true); }
    });
    host.addEventListener('change', (e) => {
      const t = e.target, ln = linhaDe(t); if (!ln || !t.dataset || !t.dataset.f) return; const id = ln.dataset.id, f = t.dataset.f;
      if (f === 'on' || f === 'girar') { mexer((lista) => { const it = lista.find((x) => x.id === id); if (it) it[f] = t.checked; }, true); return; }
      if (f === 'nome') { const v = String(t.value || '').trim(); mexer((lista) => { const it = lista.find((x) => x.id === id); if (it && v) it.nome = v.slice(0, 60); }, false); return; }
      if (f === 'dir') { mexer((lista) => { const it = lista.find((x) => x.id === id); if (it) { it.dir = t.value; it.yaw = 0; it.pitch = 0; } }, true); return; }   /* a direção é um snap: reta, sem giro */
      const v = parseFloat(String(t.value).replace(',', '.')); if (!Number.isFinite(v)) return;
      mexer((lista, o) => {
        const it = lista.find((x) => x.id === id); if (!it) return;
        if (f === 'yaw' || f === 'pitch') { it[f] = Math.max(-180, Math.min(180, v)); return; }
        if (f === 'pos') { const L = comprimento(o); it.anc = { ref: origemDe(o), dist: Math.max(0, Math.min(L, v / 100)) }; return; }
        if (f === 'desl') { it.desl = v / 100; return; }
        it[f] = Math.max(0.005, v / 100);
      }, false);
    });
  }
  /** Atualiza, sem refazer os campos, o que depende das outras peças: posições mostradas, âncoras e ícones de snap (todas as listas). */
  const RENDER = [];   /* { sel: seletor do host, html(obj) } — registrados pelos módulos de cada seção */
  function registrarSecao(sel, html) { if (!RENDER.some((r) => r.sel === sel)) RENDER.push({ sel, html }); }
  function refrescar(raiz, obj) {
    if (!raiz || !obj) return;
    RENDER.forEach((r) => {
      raiz.querySelectorAll(r.sel).forEach((host) => {
        let html; try { html = r.html(obj, host); } catch (e) { return; } if (html == null) return;
        const tmp = document.createElement('div'); tmp.innerHTML = html;
        host.querySelectorAll('.pvi-item').forEach((ln) => {
          const nv = tmp.querySelector('.pvi-item[data-pvi="' + ln.dataset.pvi + '"][data-id="' + CSS.escape(ln.dataset.id) + '"]'); if (!nv) return;
          const a = ln.querySelector('.pvi-snaps'), b = nv.querySelector('.pvi-snaps'); if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
          const c = ln.querySelector('.pvi-anc'), d = nv.querySelector('.pvi-anc'); if (c && d && c.innerHTML !== d.innerHTML) c.innerHTML = d.innerHTML;
          const p = ln.querySelector('.pvi-pos'), q = nv.querySelector('.pvi-pos'); if (p && q && document.activeElement !== p && p.value !== q.value) p.value = q.value;
        });
      });
    });
  }

  window.PecaItens = { PECA, FACES, tipoDe, dims, comprimento, origemDe, volsDe, padraoVols, aberturas, aberturasRes, projecoes, caixaAbertura, faixaItem, inicioPorAncora, snapsDe, icone, linha, secaoOrigem, ligarLista, refrescar, registrarSecao, fonte, novoId, soltarDeAbertura, cm, esc };
})();
