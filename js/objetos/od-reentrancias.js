/* =====================================================================================================================
 * js/objetos/od-reentrancias.js — PILAR E VIGA: reentrâncias por lado, volumes de contorno, aberturas e o SÓLIDO ÚNICO (window.ODReentrancias).
 *
 * Histórico: [235ª] reentrâncias por lado e abertura para viga; [243ª] destaque e faces coplanares; [252ª] trapézio, viga; [253ª] sólido por
 * recorte (od-reentrancias-solido.js), volumes com posição.
 * [255ª] Pedido (resumido): volumes acrescentados por face com nome ('Volume de cima', 'Volume do meio', 'Volume de baixo', depois 'Volume
 * extra N'; na viga: esquerda / meio / direita), 2 botões de snap no lugar do "volta à posição automática" (extremidade ou abertura mais
 * próxima de cada lado), várias aberturas com giro opcional (yaw/pitch) e "Direção" como snap, várias projeções por face, volumes e projeções
 * presos a extremidade/abertura (seguem a altura do pilar e a posição da abertura), orientação das posições (base/topo; esquerda/direita) para
 * tudo da peça, "Base" em todos os modelos, sem o chanfro fixo de 1,2 cm com "Cantos arredondados" desligado, cantos arredondados também nos
 * volumes, nada de z-fighting entre reentrância, volume, abertura e projeção, e a viga com as mesmas opções.
 *
 * Como fica: o corpo inteiro (seção do modelo: retângulo com as quinas, cilindro ou perfil H/I) é UM sólido — corpo − entalhes das reentrâncias
 * (as pontas que encostam num volume ganham o arredondamento) ∪ projeções − aberturas (caixas orientadas) —, montado pela árvore BSP do
 * ODSolidoRe. Onde uma parte acaba começa a outra: não sobra face dupla em plano nenhum. Dados e âncoras: ver od-pilar-viga-itens.js.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura (viga: x = comprimento).
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.PecaItens) return;
  const OD = window.ObjDet, REG = OD.REG, PI = window.PecaItens;
  const LADOS = ['frente', 'tras', 'esq', 'dir'];
  const PRE_PAD = { reLarg: 0.20, reProf: 0.14 };
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const numN = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
  const cm = (v) => +(v * 100).toFixed(1);
  const r5 = (x) => Math.round(x * 1e5) / 1e5;
  const lowPoly = () => !!(window.LowPoly && window.LowPoly.ativo);
  const GRIS_RODAPE = 0x6f7377;

  // ─────────────────────────── configuração ───────────────────────────
  /** Reentrâncias: { ativo, desligadas, reLarg, reLargFundo, reProf, inclContornos, lados: { lado: { re, vols: [volume…] } } }. */
  function cfgRe(base, padLados, tipo) {
    base = base || {};
    const s = { ativo: !!base.ativo, desligadas: !!base.desligadas, reLarg: Math.max(0.02, num(base.reLarg, PRE_PAD.reLarg)), reLargFundo: numN(base.reLargFundo), reProf: Math.max(0.005, num(base.reProf, PRE_PAD.reProf)), inclContornos: !!base.inclContornos };
    const lb = base.lados || {}, L = {};
    LADOS.forEach((k) => { const raw = lb[k] || {}; L[k] = { re: raw.re != null ? !!raw.re : !!padLados[k], vols: PI.volsDe(raw, base, tipo) }; });
    s.lados = L; s.incl = s.inclContornos; return s;
  }
  const preCfg = (o) => cfgRe(o && o.pilarRe, { frente: 1, tras: 1 }, 'pilar');
  const vigaCfg = (o) => cfgRe(o && o.vigaRe, { frente: 1, tras: 1 }, 'viga');
  const fundoDe = (s) => (s.reLargFundo != null && +s.reLargFundo > 0 ? +s.reLargFundo : s.reLarg);
  const naoRetangular = (s) => Math.abs(fundoDe(s) - s.reLarg) > 1e-4;
  const SEM_RE = /^metalico/;
  const ehRedondo = (obj) => /^redondo/.test(OD.modeloDe(obj) || '');
  function reAtivo(obj) {
    const d = REG.pilar, chave = OD.modeloDe(obj) || '', m = d && d.modelos[chave]; if (!m || SEM_RE.test(chave)) return false;
    if (m.reentrancia) return !(obj.pilarRe && obj.pilarRe.desligadas);
    return !!(obj.pilarRe && obj.pilarRe.ativo && !obj.pilarRe.desligadas);
  }
  const vigaAceitaRe = (obj) => /^(concreto|madeira)$/.test(OD.modeloDe(obj) || '');
  const reAtivoViga = (obj) => vigaAceitaRe(obj) && !!(obj.vigaRe && obj.vigaRe.ativo && !obj.vigaRe.desligadas);
  /** Base (rodapé / chapa com chumbadores): presente em todos os modelos; nos que nasceram sem ela, desligada por padrão. */
  const temBase = (obj, m) => (obj && obj.pilarBase === true) || (!(obj && obj.pilarBase === false) && !(m && m.semBase));

  /** Intervalos [s0, s1] dos volumes ligados de um lado (âncoras resolvidas). */
  function intervalos(s, L, lado, abs) {
    const c = s.lados[lado]; if (!c) return [];
    return c.vols.filter((v) => v.on).map((v) => PI.faixaItem(v, v.esp, L, abs));
  }
  /** Trechos abertos de um lado: [p0, p1, ponta0, ponta1, esp0, esp1] (ponta = encosta num volume; esp = comprimento desse volume). */
  function trechos(s, L, lado, abs) {
    const iv = intervalos(s, L, lado, abs).sort((a, b) => a[0] - b[0]), uni = [];
    iv.forEach(([a, b]) => { const u = uni[uni.length - 1]; if (u && a <= u[1] + 1e-6) u[1] = Math.max(u[1], b); else uni.push([a, b]); });
    const out = []; let c = 0, ant = 0;
    uni.forEach(([a, b]) => { if (a - c > 1e-4) out.push([c, a, c > 1e-6, true, ant, b - a]); c = Math.max(c, b); ant = b - a; });
    if (L - c > 1e-4) out.push([c, L, c > 1e-6, false, ant, 0]);
    return out.map(([a, b, pa, pb, ea, eb]) => [a > 1e-6 ? a : -0.05, b < L - 1e-6 ? b : L + 0.05, pa, pb, ea, eb]);
  }
  /** Opções das reentrâncias para o ODSolidoRe. troca = viga (lado 'esq' = baixo vai para o lado canônico 'dir'). */
  function opcRe(s, L, abs, troca, arred) {
    const lados = {};
    LADOS.forEach((k) => {
      if (!s.lados[k].re) return; const kk = troca && (k === 'esq' || k === 'dir') ? (k === 'esq' ? 'dir' : 'esq') : k;
      lados[kk] = trechos(s, L, k, abs).map((t) => [r5(t[0]), r5(t[1]), !!(s.incl && t[2]), !!(s.incl && t[3]), arred > 0 && t[2] ? r5(0.45 * t[4]) : 0, arred > 0 && t[3] ? r5(0.45 * t[5]) : 0]);
    });
    return { w0: Math.max(0.02, s.reLarg), w1: Math.max(0.005, fundoDe(s)), d: Math.max(0.005, s.reProf), lados };
  }
  /** Material principal do build original (o mais usado entre as peças "corpo"), sem gerar a malha. */
  function materialDe(build, P, c) {
    if (!build) return null;
    const usos = new Map(), Pf = Object.create(P);
    Pf.add = function (geo, mat, x, y, z, opc) { const e = usos.get(mat) || { n: 0, t: 0 }; e.n++; if (opc && opc.tinta) e.t++; usos.set(mat, e); try { geo.dispose(); } catch (e2) { /* ignora */ } return null; };
    Pf.sub = function () { return null; };
    const limpo = Object.assign({}, c.obj, { pilarRe: null, pilarAbertura: null, pilarProj: null, vigaRe: null, vigaAbertura: null, vigaProj: null, pilarBase: false });
    try { build(Pf, Object.assign({}, c, { obj: limpo })); } catch (e) { /* ignora */ }
    let mat = null, best = -1; usos.forEach((e, k) => { const v = e.t * 1000 + e.n; if (v > best) { best = v; mat = k; } }); return mat;
  }
  const desConcreto = (g, w, h) => { g.fillStyle = '#9ea2a6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 140 + Math.random() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  const matConcreto = (c) => (c.cor != null ? c.K.pintado(c.cor) : OD.texMetro ? OD.texMetro(c, 'concretoReentrancia', desConcreto, 0.5, 0.5, { roughness: 0.9 }, 256) : c.K.textura('concretoReentrancia', desConcreto, 256, 256, { roughness: 0.9 }));   /* [305ª] em metros (antes um desenho de 256 px esticado na peça inteira → embaçado nas peças grandes) */

  // ─────────────────────────── perfis metálicos ───────────────────────────
  /** Perfil H do pilar (u = x, v = z): mesas na frente e atrás (largura 0,9·W) e alma no meio. */
  function secaoH(W, D) {
    const fw = 0.45 * W, fz = 0.45 * D, ab = Math.min(0.02, W * 0.08), al = Math.min(0.012, W * 0.05) / 2;
    return [[-fw, -fz], [fw, -fz], [fw, -fz + ab], [al, -fz + ab], [al, fz - ab], [fw, fz - ab], [fw, fz], [-fw, fz], [-fw, fz - ab], [-al, fz - ab], [-al, -fz + ab], [-fw, -fz + ab]].map((p) => p.map(r5));
  }
  /** Perfil I da viga (u = altura, v = profundidade): mesas em cima e embaixo (largura total) e alma no meio. */
  function secaoI(U, V) {
    const ab = Math.min(0.016, U * 0.06), al = Math.min(0.01, V * 0.08) / 2, u2 = U / 2, v2 = V / 2;
    return [[-u2, -v2], [-u2 + ab, -v2], [-u2 + ab, -al], [u2 - ab, -al], [u2 - ab, -v2], [u2, -v2], [u2, v2], [u2 - ab, v2], [u2 - ab, al], [-u2 + ab, al], [-u2 + ab, v2], [-u2, v2]].map((p) => p.map(r5));
  }

  // ─────────────────────────── projeções (caixas canônicas) ───────────────────────────
  /** Caixas das projeções ligadas: [{ id, face, c, h, r, chanfro }] no espaço canônico. forma = 'ret'|'redondo'|'H'|'I'. */
  function caixasProj(obj, tipo, Dm, forma, abs, s, reLig, arred, chanfro) {
    const C = PI.projecoes(obj); if (C.desligadas) return [];
    const { U, V, L } = Dm, out = [], N = lowPoly() ? 6 : 32;
    PI.FACES[tipo].forEach((k) => (C.lados[k] || []).forEach((p) => {
      if (!p.on) return;
      const fx = PI.faixaItem(p, p.comp, L, abs), sm = (fx[0] + fx[1]) / 2, hc = (fx[1] - fx[0]) / 2, larg = p.larg, prof = p.prof;
      const frontal = k === 'frente' || k === 'tras';
      const a = tipo === 'pilar' ? (k === 'frente' || k === 'esq' ? p.desl : -p.desl) : (frontal ? -p.desl : p.desl);
      const ladoCfg = tipo === 'pilar' || frontal ? k : (k === 'baixo' ? 'esq' : 'dir');
      let fundo = 0;
      if (reLig && s && s.lados[ladoCfg] && s.lados[ladoCfg].re) {
        const face = frontal ? U : V, pr = frontal ? V : U, rw = Math.min(Math.max(s.reLarg, fundoDe(s)), face - 0.02), rd = Math.min(s.reProf, pr / 2 - 0.01);
        if (Math.min(a + larg / 2, rw / 2) - Math.max(a - larg / 2, -rw / 2) > 1e-4) fundo = rd;
      }
      const rr = arred > 0 ? Math.min(arred, larg / 2.2, hc / 1.1, prof / 2.2) : 0;
      let dentro;
      if (forma === 'redondo' && window.ODSolidoRe) { const tSup = window.ODSolidoRe.fundoRedondo(U / 2, N, k, p.desl - larg / 2, p.desl + larg / 2); dentro = Math.max(tSup, fundo) + 0.003 + rr; }
      else {
        let extra = 0;
        if (forma === 'H') extra = frontal ? V / 2 - 0.45 * V : U / 2 - Math.min(0.012, U * 0.05) / 2;
        if (forma === 'I') extra = frontal ? V / 2 - Math.min(0.01, V * 0.08) / 2 : 0;
        dentro = fundo + extra + 0.002 + rr;
      }
      const t = prof + dentro, off = prof / 2 - dentro / 2;
      let c, h;
      if (tipo === 'pilar') {
        if (k === 'frente') { c = [a, sm, V / 2 + off]; h = [larg / 2, hc, t / 2]; } else if (k === 'tras') { c = [a, sm, -V / 2 - off]; h = [larg / 2, hc, t / 2]; }
        else if (k === 'dir') { c = [U / 2 + off, sm, a]; h = [t / 2, hc, larg / 2]; } else { c = [-U / 2 - off, sm, a]; h = [t / 2, hc, larg / 2]; }
      } else if (k === 'frente') { c = [a, sm, V / 2 + off]; h = [larg / 2, hc, t / 2]; } else if (k === 'tras') { c = [a, sm, -V / 2 - off]; h = [larg / 2, hc, t / 2]; }
      else if (k === 'baixo') { c = [U / 2 + off, sm, a]; h = [t / 2, hc, larg / 2]; } else { c = [-U / 2 - off, sm, a]; h = [t / 2, hc, larg / 2]; }
      out.push({ id: p.id, face: k, c: c.map(r5), h: h.map(r5), r: r5(rr), chanfro: !!chanfro });
    }));
    return out;
  }
  /** Caixas das projeções de um objeto (local da peça; no pilar o canônico já é o local) — para o destaque no 3D. */
  function caixasProjObj(obj) {
    const tipo = PI.tipoDe(obj), Dm = PI.dims(obj), chave = OD.modeloDe(obj) || '', abs = PI.aberturasRes(obj), arredO = OD.arredDe ? OD.arredDe(obj) : 0;
    if (tipo === 'viga') { const metal = /^metalica/.test(chave); return caixasProj(obj, 'viga', Dm, metal ? 'I' : 'ret', abs, vigaCfg(obj), !metal && reAtivoViga(obj), metal ? 0 : arredO, !!obj.cantosChanfro); }
    const metal = /^metalico/.test(chave), red = /^redondo/.test(chave);
    return caixasProj(obj, 'pilar', Dm, metal ? 'H' : red ? 'redondo' : 'ret', abs, preCfg(obj), !metal && reAtivo(obj), metal ? 0 : arredO, !!obj.cantosChanfro);
  }
  const abOpc = (abs) => abs.filter((a) => a.on).map((a) => ({ c: a.caixa.c.map(r5), e: a.caixa.e.map((v) => v.map((x) => Math.round(x * 1e6) / 1e6)), h: a.caixa.h.map(r5) }));

  // ─────────────────────────── construção ───────────────────────────
  /** Pilar (todos os modelos). */
  function construirPilar(P, c) {
    const { W, H, D, obj, T } = c, chave = OD.modeloDe(obj) || '', m = REG.pilar.modelos[chave] || {};
    const metal = /^metalico/.test(chave), red = /^redondo/.test(chave), base = temBase(obj, m), lp = lowPoly();
    const U = red ? Math.min(W, D) : W, V = red ? Math.min(W, D) : D, Dm = { U, V, L: H };
    const abs = PI.aberturasRes(obj), absOn = abs.filter((a) => a.on), s = preCfg(obj), reLig = !metal && reAtivo(obj);
    const arred = !metal && P.arred > 0 ? P.arred : 0, chanfro = !!P.chanfroCantos;
    const pps = caixasProj(obj, 'pilar', Dm, metal ? 'H' : red ? 'redondo' : 'ret', abs, s, reLig, arred, chanfro);
    const b0 = m._buildBase;
    if ((metal && !absOn.length && !pps.length) || !window.ODSolidoRe || !T.ShapeUtils) return b0 ? b0(P, c) : null;
    const mat = materialDe(b0, P, c) || matConcreto(c);
    const o = { forma: metal ? 'poli' : red ? 'redondo' : 'ret', U: r5(U), V: r5(V), L: r5(H), N: lp ? 6 : 32, arred: r5(arred), chanfro, segArco: lp ? 2 : 6, uv: red ? 'cilindro' : 'caixa',
      re: reLig ? opcRe(s, H, abs, false, arred) : null, uniao: pps.map((b) => ({ c: b.c, h: b.h, r: b.r, chanfro: b.chanfro })), aberturas: abOpc(abs) };
    if (metal) { o.secao = secaoH(W, D); o.sIni = base ? 0.025 : 0.02; o.sFim = r5(H - 0.02); }
    P.add(window.ODSolidoRe.geometria(T, o), mat, 0, 0, 0, { tinta: true });
    if (metal) { if (m.placas) m.placas(P, c, base); return; }
    if (!base) return;
    /* rodapé de proteção: começa 1 mm acima do chão (a face de baixo não fica no mesmo plano da do pilar) */
    const mb = matBase(obj, c);
    /* [363ª D] "deve ter a opção de a base seguir o contorno da forma que o pilar ficou [...] Por padrão, deve seguir o contorno" — o rodapé é
     * o MESMO sólido do corpo (reentrâncias, volumes, projeções), 1 cm maior para fora e só na altura do rodapé. */
    if (obj.pilarBaseContorno363 !== false && (o.re || o.uniao.length)) {
      try {
        const z0 = 0.001, z1 = 0.06, Lb = z1 - z0, cl = (t) => [t[0] <= z0 + 1e-6 ? -0.05 : r5(t[0] - z0), t[1] >= z1 - 1e-6 ? r5(Lb + 0.05) : r5(t[1] - z0), false, false, 0, 0];
        let re = null;
        if (o.re) { const lados = {}; Object.keys(o.re.lados).forEach((k) => { const l = o.re.lados[k].filter((t) => t[1] > z0 && t[0] < z1).map(cl); if (l.length) lados[k] = l; }); if (Object.keys(lados).length) re = { w0: Math.max(0.006, o.re.w0 - 0.02), w1: Math.max(0.004, o.re.w1 - 0.02), d: o.re.d, lados }; }
        const uniao = o.uniao.filter((u) => u.c[1] + u.h[1] > z0 && u.c[1] - u.h[1] < z1).map((u) => { const s0 = Math.max(z0, u.c[1] - u.h[1]), s1 = Math.min(z1, u.c[1] + u.h[1]); return { c: [u.c[0], r5((s0 + s1) / 2 - z0), u.c[2]], h: [r5(u.h[0] + 0.01), r5((s1 - s0) / 2), r5(u.h[2] + 0.01)], r: u.r ? r5(u.r + 0.01) : u.r, chanfro: u.chanfro }; });
        const ob = Object.assign({}, o, { U: r5(U + 0.02), V: r5(V + 0.02), L: r5(Lb), arred: arred > 0 ? r5(arred + 0.01) : 0, re, uniao, aberturas: [] });
        const g = window.ODSolidoRe.geometria(T, ob); g.translate(0, z0, 0); P.add(g, mb, 0, 0, 0, {}); return;
      } catch (e) { console.warn('[363] rodapé pelo contorno', e); }
    }
    if (red) { const r = U / 2 + 0.01; P.cil(r, r, 0.059, 0, 0.0305, 0, mb, { seg: lp ? 6 : 32 }); }
    else P.caixa(W + 0.02, 0.059, D + 0.02, 0, 0.0305, 0, mb);
  }
  /* [363ª D] material do rodapé: "Deve ser possível colocar outros materiais como madeira, por exemplo, para fazer esse contorno." */
  const MATS_BASE = [['cinza', 'Pintura cinza (padrão)'], ['madeira', 'Madeira'], ['aluminio', 'Alumínio'], ['inox', 'Aço inox'], ['borracha', 'Borracha'], ['concreto', 'Concreto'], ['ceramica', 'Cerâmica'], ['branco', 'Pintura branca']];
  function matBase(obj, c) {
    switch (obj && obj.pilarBaseMat363) {
      case 'madeira': return c.K.madeira(0x8a5f35);
      case 'aluminio': return c.K.metal(0xc4c8cc, 0.35);
      case 'inox': return c.K.metal(0xdadde0, 0.2);
      case 'borracha': return c.K.borracha(0x202124);
      case 'concreto': return matConcreto(c);
      case 'ceramica': return c.K.plastico(0xa65a3a, 0.7);
      case 'branco': return c.K.pintado(0xf1f1ef);
      default: return c.K.pintado(GRIS_RODAPE);
    }
  }
  /** Viga (todos os modelos). Canônico: u = H/2 − y, s = x + W/2, v = z (rotateZ(−90°) leva ao local da viga). */
  function construirViga(P, c) {
    const { W, H, D, obj, T } = c, chave = OD.modeloDe(obj) || '', m = REG.viga.modelos[chave] || {};
    const metal = /^metalica/.test(chave), madeira = chave === 'madeira', lp = lowPoly();
    const U = H, V = D, Dm = { U, V, L: W };
    const abs = PI.aberturasRes(obj), absOn = abs.filter((a) => a.on), s = vigaCfg(obj), reLig = !metal && reAtivoViga(obj);
    const arred = metal ? 0 : P.arred > 0 ? P.arred : madeira ? 0.006 : 0, chanfro = !!P.chanfroCantos;
    const pps = caixasProj(obj, 'viga', Dm, metal ? 'I' : 'ret', abs, s, reLig, arred, chanfro);
    const b0 = m._buildBase;
    const nada = !absOn.length && !pps.length && !reLig;
    if (((metal || madeira) && nada) || !window.ODSolidoRe || !T.ShapeUtils) return b0 ? b0(P, c) : null;
    const mat = materialDe(b0, P, c) || matConcreto(c);
    const o = { forma: metal ? 'poli' : 'ret', U: r5(U), V: r5(V), L: r5(W), arred: r5(arred), chanfro, segArco: lp ? 2 : 6, uv: 'caixa', uvTroca: true,
      re: reLig ? opcRe(s, W, abs, true, arred) : null, uniao: pps.map((b) => ({ c: b.c, h: b.h, r: b.r, chanfro: b.chanfro })), aberturas: abOpc(abs) };
    if (metal) o.secao = secaoI(U, V);
    const paraLocal = (g) => { g.rotateZ(-Math.PI / 2); g.translate(-W / 2, H / 2, 0); return g; };
    P.add(paraLocal(window.ODSolidoRe.geometria(T, o)), mat, 0, 0, 0, { tinta: true });
    const livre = (x0, x1) => !absOn.some((a) => Math.min(x1, a.e1) - Math.max(x0, a.e0) > -0.01) && !pps.some((b) => Math.min(x1, b.c[1] + b.h[1]) - Math.max(x0, b.c[1] - b.h[1]) > -0.01);
    if (metal) {   /* enrijecedores (os que ficariam no furo ou dentro de uma projeção saem) */
      const ab = Math.min(0.016, H * 0.06);
      for (let x = -W / 2 + 0.5; x < W / 2; x += 1) { const sx = x + W / 2; if (livre(sx - 0.004, sx + 0.004)) [-1, 1].forEach((k) => P.caixa(0.008, H - ab * 2, D / 2 - 0.01, x, H / 2, k * D / 4, mat)); }
    }
    if (madeira) {   /* lamelas: frisos de 1,5 mm salientes 0,5 mm, recortados pelos mesmos entalhes e furos */
      const mf = c.K.madeira(0x8a5f35);
      for (let i = 1; i < 5; i++) {
        /* entalhes e furos 0,5 mm maiores para os frisos: as pontas cortadas ficam escondidas dentro da viga (sem face no plano da parede do furo) */
        const reL = o.re ? { w0: o.re.w0 + 0.001, w1: o.re.w1 + 0.001, d: o.re.d + 0.0005, lados: Object.fromEntries(Object.entries(o.re.lados).map(([k, l]) => [k, l.map((t) => [r5(t[0] - 0.0005), r5(t[1] + 0.0005), t[2], t[3], 0, 0])])) } : null;
        const abL = o.aberturas.map((a) => ({ c: a.c, e: a.e, h: [r5(a.h[0] + 0.0005), r5(a.h[1] + 0.0005), a.h[2]] }));
        const u = H / 2 - i * H / 5, ol = Object.assign({}, o, { re: reL, aberturas: abL, forma: 'poli', secao: [[u - 0.00075, -V / 2 - 0.0005], [u + 0.00075, -V / 2 - 0.0005], [u + 0.00075, V / 2 + 0.0005], [u - 0.00075, V / 2 + 0.0005]].map((p) => p.map(r5)), arred: 0, uniao: [], sIni: -0.0005, sFim: r5(W + 0.0005) });
        P.add(paraLocal(window.ODSolidoRe.geometria(T, ol)), mf, 0, 0, 0, {});
      }
    }
  }

  /** Objeto vivo (mapa do 2D ou do 3D; com o gizmo ativo o próprio objeto do painel). */
  function achar(obj, ctx) {
    const lst = ctx && ctx._map && ctx._map.objects; const o0 = lst && lst.find((x) => x.id === obj.id); if (o0) return o0;
    const fd = ctx && ctx._formaDraft; if (fd && fd.reedit && fd.reedit.id === obj.id && fd.reedit.ref) return fd.reedit.ref;
    for (const v of [window.MapView, window.View3D]) { const o = v && v._map && (v._map.objects || []).find((x) => x.id === obj.id); if (o) return o; }
    return obj;
  }

  // ─────────────────────────── painel ───────────────────────────
  const ladoSel = {};   /* lado escolhido por objeto (sobrevive à remontagem do painel) */
  const ROT_PILAR = { frente: 'Frente', tras: 'Trás', esq: 'Esquerda', dir: 'Direita' };
  const ROT_VIGA = { frente: 'Frente', tras: 'Trás', esq: 'Baixo', dir: 'Cima' };
  const campoN = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + PI.esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const cbN = (rot, id, on, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + PI.esc(tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (on ? ' checked' : '') + '><span>' + rot + '</span></label>';
  const TIT_FUNDO = 'Largura do rebaixo no fundo. Igual à largura da face = reentrância retangular; menor = trapézio (o fundo mais estreito); maior = cauda de andorinha (o fundo mais largo que a boca)';
  const TIT_INCL = 'Ligado: as faces de dentro dos volumes de contorno também ficam inclinadas, como as laterais do trapézio (o rebaixo vira um cocho com as 4 paredes inclinadas). Só faz diferença quando a largura no fundo é diferente da largura da face.';
  function camposSecao(pref, s) {
    return campoN('Largura da reentrância (cm)', pref + '-larg', cm(s.reLarg), ' min="2" max="300"', 'Largura do rebaixo na face (igual nos lados com reentrância)')
      + campoN('Largura no fundo (cm)', pref + '-largf', cm(fundoDe(s)), ' min="0.5" max="300"', TIT_FUNDO)
      + campoN('Profundidade da reentrância (cm)', pref + '-prof', cm(s.reProf), ' min="1" max="100"', 'Quanto o rebaixo entra na peça, em cada lado')
      + cbN('Inclinação também nos contornos (faces de dentro)', pref + '-incl', s.incl, TIT_INCL);
  }
  const prefDe = (tipo) => (tipo === 'viga' ? 'vre' : 'pre');
  const cfgDe = (tipo) => (tipo === 'viga' ? vigaCfg : preCfg);
  /** Linhas dos volumes do lado escolhido. */
  function linhasVol(obj, lado) {
    const tipo = PI.tipoDe(obj), s = cfgDe(tipo)(obj), abs = PI.aberturasRes(obj);
    return (s.lados[lado] || s.lados.frente).vols.map((v) => PI.linha('vol', tipo, obj, v, abs, prefDe(tipo), true)).join('');
  }
  /** Controle dos 4 lados (vista de cima / corte) + volumes do lado escolhido. */
  function controle4(obj, tipo) {
    const pref = prefDe(tipo), s = cfgDe(tipo)(obj), rot = tipo === 'viga' ? ROT_VIGA : ROT_PILAR, sel = ladoSel[pref + obj.id] || 'frente', Ld = s.lados[sel];
    const bt = (k, area) => '<button type="button" class="re4-lado' + (s.lados[k].re ? ' re4-on' : '') + (k === sel ? ' re4-sel' : '') + '" data-re4="' + k + '" style="grid-area:' + area + '" title="' + rot[k] + ': ' + (s.lados[k].re ? 'com reentrância' : 'sem reentrância') + ' — clique para editar este lado">' + rot[k] + '</button>';
    return '<div class="re4-wrap" data-re4-pref="' + pref + '">'
      + '<div class="re4-grade" title="' + (tipo === 'viga' ? 'Corte da viga' : 'Vista de cima') + ' — cada botão é um lado. Cheio = lado com reentrância. Clique para escolher o lado que os campos abaixo editam.">'
      + bt('tras', 'n') + bt('esq', 'w') + '<div class="re4-centro" style="grid-area:c">✎ ' + rot[sel] + '</div>' + bt('dir', 'e') + bt('frente', 's') + '</div>'
      + cbN('Reentrância neste lado (' + rot[sel] + ')', pref + '-re', Ld.re, 'Liga/desliga o rebaixo neste lado')
      + '<div style="font-size:11.5px;opacity:.85;margin:4px 0 0">Volumes de contorno deste lado (fecham a reentrância nos trechos onde estão):</div>'
      + '<div class="pvi-host' + (Ld.re ? '' : ' pvi363-off') + '" data-pvi-host="vol" data-lado="' + sel + '" title="' + (Ld.re ? '' : 'Ligue “Reentrância neste lado” para editar os volumes e copiar para os 4 lados') + '">' + linhasVol(obj, sel)
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px"><button type="button" class="btn secondary sm" data-pvi-add="vol" title="Acrescenta um volume de contorno neste lado (os 3 primeiros já vêm com o nome e a posição de cima, do meio e de baixo; depois, Volume extra 1, 2…)">＋ Volume</button>'
      + '<button type="button" class="btn secondary sm" id="' + pref + '-todos" title="Copia a configuração deste lado (reentrância e volumes) para os 4 lados">⧉ Copiar para os 4 lados</button></div></div>'
      + '</div>';
  }
  /** Seção das reentrâncias (pilar e viga). */
  function painelReentrancia(obj) {
    const tipo = PI.tipoDe(obj), pref = prefDe(tipo), s = cfgDe(tipo)(obj), chave = OD.modeloDe(obj) || '';
    if (tipo === 'pilar' && SEM_RE.test(chave)) return '<div class="map-panel-section reentrPainel"><div class="map-panel-section-title">🏛️ Reentrâncias</div><div style="font-size:11px;opacity:.75">O pilar de perfil H não tem faces planas para o rebaixo — use um pilar de concreto (30 × 30, 41 × 41, redondo ou Personalizado).</div></div>';
    if (tipo === 'viga' && !vigaAceitaRe(obj)) return '<div class="map-panel-section reentrPainel"><div class="map-panel-section-title">🏛️ Reentrâncias da viga</div><div style="font-size:11px;opacity:.75">A viga metálica (perfil I) não tem faces cheias para o rebaixo — use a de concreto ou a de madeira.</div></div>';
    const m = tipo === 'pilar' ? REG.pilar.modelos[chave] : null, opcional = !(m && m.reentrancia);
    const on = tipo === 'viga' ? reAtivoViga(obj) : opcional ? !!s.ativo && !s.desligadas : !s.desligadas;
    return '<div class="map-panel-section reentrPainel" data-re-opcional="' + (opcional ? 1 : 0) + '" data-re-tipo="' + tipo + '"><div class="map-panel-section-title">🏛️ ' + (tipo === 'viga' ? 'Reentrâncias da viga' : opcional ? 'Reentrâncias' : 'Pilar com reentrâncias') + '</div>'
      + cbN(tipo === 'viga' ? 'Reentrâncias ao longo da viga' : 'Reentrâncias ligadas', pref + '-ligadas', on, 'Rebaixos ao longo da peça, nos lados escolhidos. Desligado: a configuração fica guardada e volta ao religar.')
      + (tipo === 'pilar' && ehRedondo(obj) ? '<div style="font-size:11px;opacity:.8;margin:2px 0 4px">Pilar redondo: a reentrância é medida como num pilar quadrado de lado igual ao diâmetro e só aparece onde passa da borda do cilindro.</div>' : '')
      + '<div class="reentrPainel-corpo' + (on ? '' : ' pvi363-off') + '">' + controle4(obj, tipo) + camposSecao(pref, s)
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D, o lado escolhido fica marcado em azul-claro (e a reentrância dele em contorno) enquanto você edita esta seção.</div></div></div>';
  }
  /** Seção das aberturas (lista). */
  function linhasAb(obj) { const tipo = PI.tipoDe(obj), abs = PI.aberturasRes(obj); return abs.map((a) => PI.linha('ab', tipo, obj, a, abs, PI.PECA[tipo].prefAb, true)).join(''); }
  function painelAberturas(obj) {
    const tipo = PI.tipoDe(obj);
    return '<div class="map-panel-section pvi-abs"><div class="map-panel-section-title">🕳️ ' + (tipo === 'viga' ? 'Aberturas na viga' : 'Aberturas para passagem de viga') + '</div>'
      + '<div class="pvi-host" data-pvi-host="ab">' + linhasAb(obj)
      + '<button type="button" class="btn secondary sm" data-pvi-add="ab" style="margin-top:2px" title="' + (tipo === 'viga' ? 'Acrescenta um furo atravessando a viga (passagem de tubo, duto ou prumada)' : 'Acrescenta um furo que atravessa o pilar para uma viga passar (padrão: 16 × 41 cm, junto ao topo)') + '">＋ Abertura</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">“Direção” coloca o furo reto (snap). Com “Girar” ligado, yaw gira em volta do eixo vertical e pitch inclina. Volumes e projeções podem ficar rentes a cada abertura pelos botões de snap.</div></div>';
  }
  function painelBase(obj) {
    const m = REG.pilar.modelos[OD.modeloDe(obj)] || {}, chave = OD.modeloDe(obj) || '';
    const txt = /^metalico/.test(chave) ? 'Base (chapa de base maior, com 4 chumbadores)' : 'Base (rodapé de proteção)';
    return '<div class="map-panel-section pvi-base"><div class="map-panel-section-title">🏛️ Pilar</div>' + cbN(txt, 'obj-pilar-base', temBase(obj, m), 'Desmarcada, a parte de baixo fica igual à de cima.') + (/^metalico/.test(chave) ? '' : '<div class="pvi363-base' + (temBase(obj, m) ? '' : ' pvi363-off') + '">' + cbN('Rodapé segue o contorno do pilar (reentrâncias, volumes, projeções)', 'obj-pilar-base-contorno', obj.pilarBaseContorno363 !== false, 'Ligado (padrão): o rodapé contorna a forma que o pilar ficou. Desligado: rodapé retangular/redondo simples.') + '<label class="map-panel-field" title="Material do rodapé"><span>Material do rodapé</span><select id="obj-pilar-base-mat">' + MATS_BASE.map(([v, t]) => '<option value="' + v + '"' + ((obj.pilarBaseMat363 || 'cinza') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>') + '<div style="font-size:11px;opacity:.75">Desmarcada, a parte de baixo fica igual à de cima.</div></div>';
  }
  PI.registrarSecao('[data-pvi-host="vol"]', (obj, host) => linhasVol(obj, host.dataset.lado || 'frente'));
  PI.registrarSecao('[data-pvi-host="ab"]', (obj) => linhasAb(obj));

  /** Liga a seção das reentrâncias. */
  function wireRe(panel, obj, ctx, salvarCampo) {
    const sec = panel.querySelector('.reentrPainel[data-re-tipo]'); if (!sec) return;
    const tipo = sec.dataset.reTipo, pref = prefDe(tipo), chave = tipo === 'viga' ? 'vigaRe' : 'pilarRe', vivo = () => achar(obj, ctx);
    const bruto = () => { const b = Object.assign({}, vivo()[chave] || {}); return b; };
    const upRe = (p) => salvarCampo({ [chave]: Object.assign(bruto(), p) });
    const salvarLados = (fn) => { const o = vivo(), s = cfgDe(tipo)(o), L = JSON.parse(JSON.stringify(s.lados)); fn(L); const b = bruto(); ['cima', 'baixo', 'meio', 'borda', 'meioPos', 'meioEsp'].forEach((x) => { delete b[x]; }); salvarCampo({ [chave]: Object.assign(b, { lados: L }) }); };
    const nm = (id, fn) => sec.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) { fn(v); setTimeout(() => PI.refrescar(panel, vivo()), 0); } });
    nm(pref + '-larg', (v) => upRe({ reLarg: Math.max(0.02, v / 100) })); nm(pref + '-prof', (v) => upRe({ reProf: Math.max(0.01, v / 100) })); nm(pref + '-largf', (v) => upRe({ reLargFundo: Math.max(0.005, v / 100) }));
    sec.querySelector('#' + pref + '-incl')?.addEventListener('change', (e) => upRe({ inclContornos: e.target.checked }));
    sec.querySelector('#' + pref + '-ligadas')?.addEventListener('change', (e) => {
      const corpo = sec.querySelector('.reentrPainel-corpo'); if (corpo) corpo.classList.toggle('pvi363-off', !e.target.checked);
      if (tipo === 'viga') upRe({ ativo: e.target.checked, desligadas: false }); else upRe(sec.dataset.reOpcional === '1' ? { ativo: e.target.checked, desligadas: false } : { desligadas: !e.target.checked });
    });
    const remontar = () => remontarSecao(panel, '.reentrPainel', painelReentrancia(vivo()), () => wireRe(panel, obj, ctx, salvarCampo), vivo());
    sec.querySelectorAll('[data-re4]').forEach((b) => b.addEventListener('click', () => { ladoSel[pref + obj.id] = b.getAttribute('data-re4'); remontar(); }));
    sec.querySelector('#' + pref + '-re')?.addEventListener('change', (e) => { const l = ladoSel[pref + obj.id] || 'frente'; salvarLados((L) => { L[l].re = e.target.checked; }); setTimeout(remontar, 0); });
    sec.querySelector('#' + pref + '-todos')?.addEventListener('click', () => { const l = ladoSel[pref + obj.id] || 'frente'; salvarLados((L) => { const m = L[l]; LADOS.forEach((k) => { L[k] = JSON.parse(JSON.stringify(m)); }); }); setTimeout(remontar, 0); });
    PI.ligarLista(sec.querySelector('[data-pvi-host="vol"]'), { k: 'vol', vivo, sel: () => ladoSel[pref + obj.id] || 'frente', salvar: salvarCampo, redesenhar: remontar, raiz: () => panel });
  }
  function wireAb(panel, obj, ctx, salvarCampo) {
    const sec = panel.querySelector('.pvi-abs'); if (!sec) return; const vivo = () => achar(obj, ctx);
    const remontar = () => remontarSecao(panel, '.pvi-abs', painelAberturas(vivo()), () => wireAb(panel, obj, ctx, salvarCampo), vivo());
    PI.ligarLista(sec.querySelector('[data-pvi-host="ab"]'), { k: 'ab', vivo, sel: () => null, salvar: salvarCampo, redesenhar: remontar, raiz: () => panel });
  }
  /** Troca uma seção do painel pelo HTML novo, religa e atualiza o que depende dela nas outras seções. */
  function remontarSecao(panel, sel, html, religar, vivo) {
    const velho = panel.querySelector(sel); if (!velho) return;
    const tmp = document.createElement('div'); tmp.innerHTML = html; const novo = tmp.firstElementChild; if (!novo) return;
    velho.replaceWith(novo); try { religar(); } catch (e) { console.warn('[Pilar/Viga] painel', e); }
    PI.refrescar(panel, vivo);
  }
  /** "📏 Posições": muda a referência e remonta o painel (os rótulos das posições mudam). */
  function wireOrigem(panel, obj, ctx, salvarCampo) {
    const tipo = PI.tipoDe(obj), el = panel.querySelector('#' + PI.PECA[tipo].prefVol + '-origem'); if (!el) return;
    el.addEventListener('change', () => {
      salvarCampo({ [PI.PECA[tipo].origem]: el.value === 'fim' ? 'fim' : 'inicio' });
      setTimeout(() => {
        if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return;
        const st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(achar(obj, ctx), ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
      }, 0);
    });
  }

  function instalarPilar() {
    const d = REG.pilar; if (!d || d._re) return false;
    d._re = true;
    d.painelExtra = (obj) => painelBase(obj) + PI.secaoOrigem(obj) + painelReentrancia(obj) + painelAberturas(obj);
    d.wireExtra = (panel, obj, ctx, salvarCampo) => {
      const base = panel.querySelector('#obj-pilar-base'); if (base) base.addEventListener('change', () => { salvarCampo({ pilarBase: base.checked }); const sub = panel.querySelector('.pvi363-base'); if (sub) sub.classList.toggle('pvi363-off', !base.checked); });
      const bc = panel.querySelector('#obj-pilar-base-contorno'); if (bc) bc.addEventListener('change', () => salvarCampo({ pilarBaseContorno363: bc.checked }));
      const bm = panel.querySelector('#obj-pilar-base-mat'); if (bm) bm.addEventListener('change', () => salvarCampo({ pilarBaseMat363: bm.value === 'cinza' ? undefined : bm.value }));
      wireOrigem(panel, obj, ctx, salvarCampo); wireRe(panel, obj, ctx, salvarCampo); wireAb(panel, obj, ctx, salvarCampo);
      vigiarDestaque(panel, obj, ctx);
    };
    Object.keys(d.modelos).forEach((k) => {
      const m = d.modelos[k]; if (!m._buildBase) m._buildBase = m.build;
      const f = function (P, c) { return construirPilar(P, c); }; f._re252 = true; f._comAbertura = true; f._proj = true; m.build = f;
    });
    return true;
  }
  function instalarViga() {
    const d = REG.viga; if (!d || d._re) return false;
    d._re = true;
    d.painelExtra = (obj) => PI.secaoOrigem(obj) + painelReentrancia(obj) + painelAberturas(obj);
    d.wireExtra = (panel, obj, ctx, salvarCampo) => { wireOrigem(panel, obj, ctx, salvarCampo); wireRe(panel, obj, ctx, salvarCampo); wireAb(panel, obj, ctx, salvarCampo); vigiarDestaque(panel, obj, ctx); };
    Object.keys(d.modelos).forEach((k) => {
      const m = d.modelos[k]; if (!m._buildBase) m._buildBase = m.build;
      const f = function (P, c) { return construirViga(P, c); }; f._vigaExtras = true; f._vigaAb = true; m.build = f; m._re = true;
    });
    return true;
  }

  // ─────────────────────────── destaque da reentrância no 3D + setinha atualiza na hora ───────────────────────────
  /* [252ª] Enquanto se edita a seção de reentrâncias, o lado escolhido fica em AZUL-CLARO e a faixa rebaixada em contorno; o destaque das
     projeções (amarelo/laranja) e o das reentrâncias nunca aparecem juntos (window.DestaquePilar.ativo = 're' | 'pp'). */
  const DestaquePilar = window.DestaquePilar || (window.DestaquePilar = { ativo: 'pp' });
  document.addEventListener('pointerdown', (e) => { const t = e.target; if (!t || !t.closest) return; if (t.closest('.reentrPainel, [data-re4-pref]')) DestaquePilar.ativo = 're'; else if (t.closest('.projecoesPainel, .vigaProjPainel')) DestaquePilar.ativo = 'pp'; }, true);
  document.addEventListener('focusin', (e) => { const t = e.target; if (!t || !t.closest) return; if (t.closest('.reentrPainel, [data-re4-pref]')) DestaquePilar.ativo = 're'; else if (t.closest('.projecoesPainel, .vigaProjPainel')) DestaquePilar.ativo = 'pp'; }, true);
  const DestaqueRe = {
    _t: 0, _alvo: null,
    vigiar(panel, obj, ctx, pref) { if (!ctx || !ctx._engine) return; this._alvo = { panel, id: obj.id, ctx, pref }; if (!this._t) this._t = setInterval(() => this._passo(), 300); this._passo(); },
    _limpar(eng) { const G = eng && eng._group; if (!G) return; const fora = []; G.traverse((o) => { if (o.userData && o.userData.reMarca) fora.push(o); }); fora.forEach((o) => { o.parent && o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    _passo() {
      const a = this._alvo, eng = a && a.ctx && a.ctx._engine;
      const aberto = a && a.panel.isConnected && a.panel.style.display !== 'none' && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id)) && !!a.panel.querySelector('[data-re4-pref="' + a.pref + '"]');
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this._t); this._t = 0; this._alvo = null; } return; }
      const obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!obj) return;
      const ehViga = a.pref === 'vre', s = ehViga ? vigaCfg(obj) : preCfg(obj), lig = ehViga ? reAtivoViga(obj) : reAtivo(obj), sel = ladoSel[a.pref + obj.id] || 'frente';
      if (DestaquePilar.ativo !== 're' || !lig) { this._limpar(eng); return; }
      const chave = JSON.stringify([sel, s, obj.largura, obj.profundidade, obj.altura]);
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      if (!g) return; const ja = g.children.find((x) => x.userData && x.userData.reMarca); if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      const T = eng.THREE, dd = REG[obj.tipo], m = (dd && dd.modelos[OD.modeloDe(obj)]) || {}, W = +obj.largura || m.w || 0.3, D = +obj.profundidade || m.d || 0.3, H = +obj.altura || m.h || 2.8, E = 0.004;
      const grp = new T.Group(); grp.userData = { reMarca: true, chave, semPick: true };
      const faceM = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const linM = new T.LineBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.95 });
      const rw = Math.max(0.02, s.reLarg), rd = Math.max(0.005, s.reProf);
      let fw, fh, pos, rot = [0, 0, 0], caixa;
      if (!ehViga) {
        if (sel === 'frente' || sel === 'tras') { const k = sel === 'frente' ? 1 : -1; fw = W; fh = H; pos = [0, H / 2, k * (D / 2 + E)]; rot = [0, k > 0 ? 0 : Math.PI, 0]; caixa = [Math.min(rw, W - 0.04), H, Math.min(rd, D / 2 - 0.01), 0, H / 2, k * (D / 2 - Math.min(rd, D / 2 - 0.01) / 2)]; }
        else { const k = sel === 'dir' ? 1 : -1; fw = D; fh = H; pos = [k * (W / 2 + E), H / 2, 0]; rot = [0, k * Math.PI / 2, 0]; caixa = [Math.min(rd, W / 2 - 0.01), H, Math.min(rw, D - 0.04), k * (W / 2 - Math.min(rd, W / 2 - 0.01) / 2), H / 2, 0]; }
      } else if (sel === 'frente' || sel === 'tras') { const k = sel === 'frente' ? 1 : -1; fw = W; fh = H; pos = [0, H / 2, k * (D / 2 + E)]; rot = [0, k > 0 ? 0 : Math.PI, 0]; caixa = [W, Math.min(rw, H - 0.04), Math.min(rd, D / 2 - 0.01), 0, H / 2, k * (D / 2 - Math.min(rd, D / 2 - 0.01) / 2)]; }
      else { const cima = sel === 'dir'; fw = W; fh = D; pos = [0, cima ? H + E : -E, 0]; rot = [cima ? -Math.PI / 2 : Math.PI / 2, 0, 0]; const r2 = Math.min(rd, H / 2 - 0.01); caixa = [W, r2, Math.min(rw, D - 0.04), 0, cima ? H - r2 / 2 : r2 / 2, 0]; }
      const pl = new T.Mesh(new T.PlaneGeometry(fw, fh), faceM); pl.position.set(pos[0], pos[1], pos[2]); pl.rotation.set(rot[0], rot[1], rot[2]); grp.add(pl);
      const lf = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(fw, fh)), linM); lf.position.copy(pl.position); lf.rotation.copy(pl.rotation); lf.renderOrder = 999; grp.add(lf);
      if (s.lados[sel] && s.lados[sel].re) { const lc = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(caixa[0] + 0.006, caixa[1] + 0.006, caixa[2] + 0.006)), linM.clone()); lc.position.set(caixa[3], caixa[4], caixa[5]); lc.renderOrder = 1000; grp.add(lc); }
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      g.add(grp); if (eng.requestRender) try { eng.requestRender(); } catch (e) { /* ignora */ }
    },
  };
  function vigiarDestaque(panel, obj, ctx) { const w = panel.querySelector('[data-re4-pref]'); if (w) DestaqueRe.vigiar(panel, obj, ctx, w.getAttribute('data-re4-pref')); }
  /* [252ª] Segurar a setinha de um campo numérico do pilar/viga atualiza o 3D na hora: cada passo (input) vira um 'change', no máximo a cada 90 ms. */
  const VIVO = /^(pre|pab|pp|vre|vpp|vab|ct|vp)-|^obj-od-arred-r$/;   /* [279ª] + vp- (viga-parapeito) */
  const ultimo = new WeakMap();
  document.addEventListener('keydown', (e) => { const el = e.target; if (el && el.tagName === 'INPUT' && el.type === 'number' && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete')) el._digitando282 = performance.now(); }, true);
  document.addEventListener('input', (e) => {
    const el = e.target; if (!el || el.tagName !== 'INPUT' || el.type !== 'number' || !VIVO.test(el.id || '')) return;
    if (performance.now() - (el._digitando282 || 0) < 400) return;   /* [282ª] digitando o número: aplica com Enter / ao sair do campo (ver object-panel-card.js) */
    if (!Number.isFinite(parseFloat(String(el.value).replace(',', '.')))) return;
    const agora = performance.now(), t0 = ultimo.get(el) || 0;
    const disparar = () => { ultimo.set(el, performance.now()); el.dispatchEvent(new Event('change', { bubbles: true })); };
    clearTimeout(el._vivoT); if (agora - t0 >= 90) disparar(); else el._vivoT = setTimeout(disparar, 90 - (agora - t0));
  }, true);

  function instalar() { instalarPilar(); instalarViga(); }
  instalar();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar);
  window.ODReentrancias = { preCfg, vigaCfg, PRE_PAD, instalar, reAtivo, reAtivoViga, temBase, ladoSel, intervalos, trechos, fundoDe, naoRetangular, ehRedondo, caixasProj, caixasProjObj, achar, remontarSecao, construirPilar, construirViga };
})();
