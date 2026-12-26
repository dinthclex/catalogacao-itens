/* js/cabletray/ct-pieces.js — [147ª rodada] PEÇAS do sistema de Eletrocalhas, Perfilados e Canaletas: seções transversais, construtores de cada peça e
 * dos suportes, e os materiais (com as texturas de FURAÇÃO e RECORTE geradas por código).
 *
 * Cada construtor recebe um MeshBuilder (ct-kernel.js), a configuração resolvida da família (CTCatalog.resolver) e um QUADRO de entrada {p, t, n}
 * — p = ponto do eixo na FACE DE BAIXO da base, t = sentido do trecho, n = lado da abertura (para cima numa eletrocalha horizontal). Assim o MESMO código
 * serve à peça avulsa (quadro na origem) e à rota automática (quadro no ponto do trajeto). Cada construtor devolve as "portas" de saída ({p, t, n}).
 *
 * Seção transversal: u = lateral (eixo s = t × n), v = altura a partir da face de baixo da base.  O lado "direito" do trecho é +s.
 */
(function (raiz) {
  'use strict';
  const K = raiz.CTKernel, V = K.V, Fr = K.Frames;
  const MM = 0.001;

  // ─────────────────────────── SEÇÃO TRANSVERSAL ───────────────────────────
  /** Chaves de material de uma configuração (o THREE.Material de cada chave sai de `materiais()`). */
  function chavesMat(c) {
    const f = c.familia;
    return {
      corpo: f + ':corpo', perf: f + ':perf', tampa: f + ':tampa', perfLado: f + ':perfLado:' + c.Hmm,
      ladoRecorte: c.recorte ? 'cn:' + c.recorte + ':lado:' + c.Hmm : null, topoRecorte: c.recorte === 'aberto' ? 'cn:aberto:topo' : null,
    };
  }

  /** Chapas da seção. opc.semTampa / opc.soTampa / opc.soDivisor. Cada chapa leva uma etiqueta (`tag`) para que tês, cruzetas e saídas possam ABRIR janelas nas paredes. */
  function secao(c, opc = {}) {
    const W = c.W, H = c.H, t = c.t, h = W / 2, M = chavesMat(c), out = [];
    const add = (o) => out.push(o);
    if (!opc.soTampa && !opc.soDivisor) {
      if (c.familia === 'eletrocalha') {
        if (c.perfurada && W > 0.06) {   // base perfurada: faixa central com furos oblongos, margens lisas junto às paredes (como na chapa real)
          const mg = Math.min(0.018, W * 0.15);
          add({ tag: 'base', u0: -h, u1: -h + mg, v0: 0, v1: t, mat: M.corpo });
          add({ tag: 'base', u0: -h + mg, u1: h - mg, v0: 0, v1: t, mat: M.corpo, face: { topo: M.perf, base: M.perf } });
          add({ tag: 'base', u0: h - mg, u1: h, v0: 0, v1: t, mat: M.corpo });
        } else add({ tag: 'base', u0: -h, u1: h, v0: 0, v1: t, mat: M.corpo });
        add({ tag: 'paredeE', u0: -h, u1: -h + t, v0: t, v1: H, mat: M.corpo });
        add({ tag: 'paredeD', u0: h - t, u1: h, v0: t, v1: H, mat: M.corpo });
        if (c.aba === 'C') {
          add({ tag: 'abaE', u0: -h + t, u1: -h + c.abaM, v0: H - t, v1: H, mat: M.corpo });
          add({ tag: 'abaD', u0: h - c.abaM, u1: h - t, v0: H - t, v1: H, mat: M.corpo });
        } else {   // tipo U: borda superior dobrada para fora (reforço/virola curta)
          add({ tag: 'abaE', u0: -h - 0.006, u1: -h, v0: H - t, v1: H, mat: M.corpo });
          add({ tag: 'abaD', u0: h, u1: h + 0.006, v0: H - t, v1: H, mat: M.corpo });
        }
      } else if (c.familia === 'perfilado') {
        const lab = c.F.labioMm * MM, ret = c.F.retornoMm * MM, conj = c.Wmm >= 76 && c.Hmm <= 38;   // 76×38 conjugado = dois 38×38 lado a lado
        const um = (u0, w, tagS) => {
          const hw = w / 2, cx = u0 + hw;
          if (c.perfurada) {
            const fx = 0.008;
            add({ tag: 'base' + tagS, u0: cx - hw, u1: cx - fx, v0: 0, v1: t, mat: M.corpo });
            add({ tag: 'base' + tagS, u0: cx - fx, u1: cx + fx, v0: 0, v1: t, mat: M.corpo, face: { topo: M.perf, base: M.perf }, vNorm: true });
            add({ tag: 'base' + tagS, u0: cx + fx, u1: cx + hw, v0: 0, v1: t, mat: M.corpo });
          } else add({ tag: 'base' + tagS, u0: cx - hw, u1: cx + hw, v0: 0, v1: t, mat: M.corpo });
          const fl = c.perfurada ? { esq: M.perfLado, dir: M.perfLado } : null;
          add({ tag: 'paredeE', u0: cx - hw, u1: cx - hw + t, v0: t, v1: H, mat: M.corpo, face: fl, vNorm: !!c.perfurada });
          add({ tag: 'paredeD', u0: cx + hw - t, u1: cx + hw, v0: t, v1: H, mat: M.corpo, face: fl, vNorm: !!c.perfurada });
          add({ tag: 'abaE', u0: cx - hw + t, u1: cx - hw + lab, v0: H - t, v1: H, mat: M.corpo });
          add({ tag: 'abaD', u0: cx + hw - lab, u1: cx + hw - t, v0: H - t, v1: H, mat: M.corpo });
          add({ tag: 'abaE', u0: cx - hw + lab - t, u1: cx - hw + lab, v0: H - ret, v1: H - t, mat: M.corpo });
          add({ tag: 'abaD', u0: cx + hw - lab, u1: cx + hw - lab + t, v0: H - ret, v1: H - t, mat: M.corpo });
        };
        if (conj) { um(-h, W / 2, '1'); um(0, W / 2, '2'); } else um(-h, W, '');
      } else {   // canaleta (PVC)
        add({ tag: 'base', u0: -h, u1: h, v0: 0, v1: t, mat: M.corpo });
        const fl = M.ladoRecorte ? { esq: M.ladoRecorte, dir: M.ladoRecorte, topo: M.topoRecorte || undefined } : null;
        add({ tag: 'paredeE', u0: -h, u1: -h + t, v0: t, v1: H, mat: M.corpo, face: fl, vNorm: !!fl });
        add({ tag: 'paredeD', u0: h - t, u1: h, v0: t, v1: H, mat: M.corpo, face: fl, vNorm: !!fl });
        if (!c.recorte) {   // canaleta lisa: frisos internos de encaixe da tampa
          add({ tag: 'abaE', u0: -h + t, u1: -h + t + 0.0015, v0: H - 0.004, v1: H - 0.0025, mat: M.corpo });
          add({ tag: 'abaD', u0: h - t - 0.0015, u1: h - t, v0: H - 0.004, v1: H - 0.0025, mat: M.corpo });
        }
      }
    }
    if ((c.tampa && !opc.semTampa) || opc.soTampa) {
      if (c.familia === 'eletrocalha') {
        add({ tag: 'tampa', u0: -h - t - 0.006 * (c.aba === 'U' ? 1 : 0), u1: h + t + 0.006 * (c.aba === 'U' ? 1 : 0), v0: H, v1: H + t, mat: M.tampa });
        add({ tag: 'tampa', u0: -h - t, u1: -h, v0: H - 0.014, v1: H, mat: M.tampa, semPegada: true });
        add({ tag: 'tampa', u0: h, u1: h + t, v0: H - 0.014, v1: H, mat: M.tampa, semPegada: true });
      } else if (c.familia === 'perfilado') add({ tag: 'tampa', u0: -h, u1: h, v0: H, v1: H + t, mat: M.tampa });
      else {
        add({ tag: 'tampa', u0: -h, u1: h, v0: H, v1: H + t, mat: M.tampa });
        add({ tag: 'tampa', u0: -h, u1: -h + t * 0.8, v0: H - 0.003, v1: H, mat: M.tampa, semPegada: true });
        add({ tag: 'tampa', u0: h - t * 0.8, u1: h, v0: H - 0.003, v1: H, mat: M.tampa, semPegada: true });
      }
    }
    if ((c.divisor && !opc.soTampa) || opc.soDivisor) add({ tag: 'divisor', u0: -t / 2, u1: t / 2, v0: t, v1: H * 0.85, mat: M.corpo });
    return out;
  }

  /** Abre janelas (comprimento do eixo [de, ate]) nas chapas com as etiquetas pedidas — devolve a nova lista. */
  function abrir(chapas, tags, de, ate) {
    const out = [];
    chapas.forEach((ch) => {
      if (tags.indexOf(ch.tag) < 0) { out.push(ch); return; }
      const d0 = ch.de || 0, a0 = ch.ate == null ? Infinity : ch.ate;
      if (de > d0) out.push({ ...ch, de: d0, ate: Math.min(a0, de) });
      if (ate < a0) out.push({ ...ch, de: Math.max(d0, ate), ate: a0 === Infinity ? null : a0 });
    });
    return out;
  }

  const s_ = (f) => V.norm(V.cross(f.t, f.n));
  const P = (f, x, u, v) => { const s = s_(f); return V.add(f.p, V.add(V.mul(f.t, x), V.add(V.mul(s, u), V.mul(f.n, v)))); };
  const quadro = (p, t, n) => ({ p, t: V.norm(t), n: V.perp(n, V.norm(t)) });

  /** Placa a partir de polígono qualquer: corrige o sentido (anti-horário visto de `normal`). */
  function placa(mb, mat, poli, normal, esp) {
    let area = [0, 0, 0];
    for (let i = 0; i < poli.length; i++) area = V.add(area, V.cross(poli[i], poli[(i + 1) % poli.length]));
    if (V.dot(area, normal) < 0) poli = poli.slice().reverse();
    mb.placa(mat, poli, normal, esp);
  }

  // ─────────────────────────── CONSTRUTORES BÁSICOS ───────────────────────────
  /** Trecho reto de comprimento L. opc.chapas = seção já pronta (com janelas). */
  function reta(mb, c, f, L, opc = {}) {
    const q = Fr.reta(f.p, f.t, f.n, L);
    mb.varrer(opc.chapas || secao(c, opc), q);
    return [q[q.length - 1]];
  }

  /** Curva: gira `ang` (rad) em torno de `eixo` com raio R do EIXO da peça. Lateral (eixo ∥ n) = curva horizontal; eixo ∥ ±s = curva vertical. */
  function curva(mb, c, f, eixo, R, ang, opc = {}) {
    const q = Fr.arco(f.p, f.t, f.n, eixo, R, ang, opc.lowpoly || c.lowpoly ? 4 : opc.segs, opc.chanfro != null ? opc.chanfro : c.chanfro);   // [148ª] chanfro = recortes a 45°
    mb.varrer(opc.chapas || secao(c, opc), q);
    return [q[q.length - 1]];
  }

  /** Raio do eixo de uma curva lateral (horizontal) e vertical (interna/externa). */
  const raioLateral = (c) => c.raioInterno + c.W / 2;
  const raioVertical = (c, tipo) => (tipo === 'interna' ? c.raioInterno + c.H : c.raioInterno);   // eixo de referência = face de baixo da base. Interna: a base fica por FORA (raio interno medido na borda de cima); externa: a base fica por DENTRO

  /** Curva horizontal (no plano da base). sinal +1 = vira para a DIREITA (+s), −1 = esquerda. */
  function curvaH(mb, c, f, angGraus, sinal = 1, opc = {}) {
    const ang = angGraus * Math.PI / 180, eixo = V.mul(f.n, -sinal);   // rot(t, −n, +a) leva t para +s
    return curva(mb, c, f, eixo, opc.R || raioLateral(c), ang, opc);
  }

  /** Curva vertical. tipo 'interna' = dobra para o lado da abertura (subida numa calha horizontal); 'externa' = para o lado da base (descida). */
  function curvaV(mb, c, f, angGraus, tipo = 'interna', opc = {}) {
    const ang = angGraus * Math.PI / 180, s = s_(f), eixo = tipo === 'interna' ? s : V.mul(s, -1);   // rot(t, +s, +a) = t·cos a + (s × t)·sin a = t·cos a + n·sin a → sobe para o lado da abertura (centro do arco em +n)
    const R = opc.R || raioVertical(c, tipo);
    // O quadro de referência (base) percorre o raio do EIXO na altura v=0; deslocamos o centro para que a FACE da base faça o raio interno pedido.
    return curva(mb, c, f, eixo, R, ang, opc);
  }

  /** Torção pura (só para trechos oblíquos "sob medida" — ver ct-route). A CURVA DE INVERSÃO do catálogo NÃO é torcida: ver juncaoV/inversao abaixo. */
  function torcao(mb, c, f, angGraus = 90, opc = {}) {
    const L = opc.L || Math.max(0.25, c.W * 1.4), q = Fr.torcao(f.p, f.t, f.n, L, angGraus * Math.PI / 180, 16);
    mb.varrer(secao(c, opc), q);
    return [q[q.length - 1]];
  }

  /** [148ª rodada] JUNÇÃO VERTICAL SEM TORÇÃO (curva de inversão / tê vertical de ponta) — pedido: "Ao descer para um nível mais baixo e mudar de direção,
   *  a peça usada não deve ser retorcida. Há peça para isso: um Tê, uma curva vertical, uma curva de inversão (não é retorcida)". Onde a curva vertical
   *  não serve (a calha teria de girar em torno de si para seguir noutra direção, ou a abertura do trecho vertical ficaria virada para a parede), o trecho
   *  horizontal termina num TERMINAL logo depois do trecho vertical e ganha um VÃO: na BASE quando o vertical está do lado da base (desce dali / chega por
   *  baixo) ou na TAMPA/topo quando está do lado da abertura (sobe dali / chega por cima). O trecho vertical encosta no vão — nenhuma chapa é torcida.
   *    Pn = ponto do nó (eixo, face de baixo da base do trecho); e = direção HORIZONTAL que entra no trecho a partir do nó; n = normal (abertura) do trecho;
   *    nr = normal (abertura) do trecho vertical; ladoBase = o vertical fica do lado da base do trecho.
   *  Devolve { b } = quanto o trecho reto deve recuar a partir do nó (o resto é desta peça). */
  /** Medidas da junção (sem construir): a = início da peça (atrás do nó, antes do terminal), b = fim (onde o trecho reto continua), fmin/fmax = vão. */
  function juncaoVMedidas(c, e, n, nr, ladoBase) {
    e = V.norm(e); n = V.perp(n, e); nr = V.norm(nr);
    const tr = ladoBase ? V.mul(n, -1) : n, sr = V.norm(V.cross(tr, nr)), H = c.H, W = c.W;
    let fmin = Infinity, fmax = -Infinity;
    [[0, -W / 2], [0, W / 2], [H, -W / 2], [H, W / 2]].forEach(([v, u]) => { const d = V.dot(V.add(V.mul(nr, v), V.mul(sr, u)), e); fmin = Math.min(fmin, d); fmax = Math.max(fmax, d); });
    return { a: fmin - 0.03, b: fmax + 0.05, fmin, fmax, e, n };
  }
  function juncaoV(mb, c, Pn, e, n, nr, ladoBase, opc = {}) {
    const M = juncaoVMedidas(c, e, n, nr, ladoBase), fmin = M.fmin, fmax = M.fmax, a = M.a, b = M.b, L = b - a;
    e = M.e; n = M.n; const f0 = quadro(V.add(Pn, V.mul(e, a)), e, n);
    const ch = abrir(secao(c, opc), ladoBase ? ['base'] : ['tampa'], fmin - a, fmax - a);
    reta(mb, c, f0, L, { chapas: ch });
    terminal(mb, c, quadro(f0.p, V.mul(e, -1), n));
    return { a, b, L, frames: Fr.reta(f0.p, e, n, L) };
  }

  /** Peça avulsa "Curva de inversão 90°" (SEM torção): trecho horizontal → desce → segue noutra direção (90° em planta), montada como a rota faz:
   *  junção vertical no topo (vão na base + terminal) e curva vertical interna embaixo, com o trecho vertical virado para a nova direção. */
  function inversao(mb, c, f, angGraus = 90, opc = {}) {   // [377ª] opc.lado = -1: segue para a esquerda (antes só existia para a direita)
    const RT = raiz.CTRoute; if (!RT) return torcao(mb, c, f, angGraus, opc);
    const A = Math.max(0.3, c.W * 1.5), B = Math.max(0.35, c.H * 3 + 0.2), C = Math.max(0.3, c.W * 1.5);
    const s = V.mul(s_(f), opc.lado === -1 ? -1 : 1), pts = [V.sub(f.p, V.mul(f.t, A)), f.p, V.sub(f.p, V.mul(f.n, B)), V.add(V.sub(f.p, V.mul(f.n, B)), V.mul(s, C))];
    const r = new RT.InfrastructureRoute(null, { calha: Object.assign({}, c.calhaJSON || {}, { familia: c.familia, subtipo: c.subtipo, medida: c.medida, tampa: c.tampa, curvas: c.curvas }), pontos: pts, suportes: false, terminais: false, emendas: false, hintsV: [{ p: f.p, n: s }] });
    r.gerarGeometria(); mb.juntar(r.mbCalha);
    return [];
  }

  /** Base (e tampa) de uma região plana (polígono em coordenadas x,u do quadro f). */
  function regiao(mb, c, f, pts, opc = {}) {
    const M = chavesMat(c), poli = pts.map((q) => P(f, q[0], q[1], 0));
    placa(mb, M.corpo, poli, f.n, c.t);
    if (c.tampa && !opc.semTampa) placa(mb, M.tampa, pts.map((q) => P(f, q[0], q[1], c.H)), f.n, c.t);
  }

  /** Parede vertical ao longo de um ARCO de filete (tês/cruzetas), da base até H. A parede fica do lado de FORA da região útil. */
  function paredeArco(mb, c, f0arco, eixo, R, ang) {
    const q = Fr.arco(f0arco.p, f0arco.t, f0arco.n, eixo, R, ang, 8, c.chanfro), sA = V.cross(q[0].t, q[0].n), cen = V.cross(eixo, q[0].t);
    const fora = V.dot(cen, sA) > 0 ? [-c.t, 0] : [0, c.t];
    mb.varrer([{ tag: 'parede', u0: fora[0], u1: fora[1], v0: c.t, v1: c.H, mat: chavesMat(c).corpo }], q);
    return q;
  }

  /** [148ª] Medidas do tê/cruzeta (sem construir) — usadas pela rota para encaixar tês/cruzetas automáticos entre rotas: Lm = comprimento do corpo,
   *  alcance = distância do EIXO do corpo até a boca da derivação (onde a outra rota começa). */
  function teHMedidas(c, Wb) { const Rf = Math.min(0.1, Math.max(0.02, Wb * 0.35)), ext = 0.05; return { Rf, ext, Lm: ext * 2 + Wb + 2 * Rf, alcance: c.W / 2 + Rf + ext }; }
  /** TÊ / CRUZETA HORIZONTAL (lados = [+1] direita, [−1] esquerda ou [+1, −1] cruzeta). Wb = largura da derivação. Filetes de raio Rf nos cantos. */
  function teH(mb, c, f, opc = {}) {
    const lados = opc.lados || [1], cb = Object.assign({}, c, { W: opc.Wb || c.W }), Wb = cb.W, Rf = opc.Rf != null ? opc.Rf : Math.min(0.1, Math.max(0.02, Wb * 0.35));
    const ext = opc.ext != null ? opc.ext : 0.05, Lm = opc.Lm || (ext * 2 + Wb + 2 * Rf), xm = Lm / 2, a = xm - Wb / 2 - Rf, b = xm + Wb / 2 + Rf, h = c.W / 2;
    let ch = secao(c);
    lados.forEach((l) => { ch = abrir(ch, l > 0 ? ['paredeD', 'abaD'] : ['paredeE', 'abaE'], a, b); });
    // tampa do corpo principal: sobre a janela também (a tampa da derivação começa na linha da parede)
    reta(mb, c, f, Lm, { chapas: ch });
    const portas = [];
    lados.forEach((l) => {
      const s = V.mul(s_(f), l);
      // derivação: base desde a linha da parede principal; paredes começam depois do filete
      const Lb = opc.Lb || (Rf + ext);
      const pb = V.add(V.add(f.p, V.mul(f.t, xm)), V.mul(s, h - c.t)), fb = quadro(pb, s, f.n);
      let chb = secao(cb).map((x) => (/^(parede|aba)/.test(x.tag) ? { ...x, de: Rf + c.t } : x));
      reta(mb, cb, fb, Lb + c.t, { chapas: chb });
      portas.push(quadro(V.add(pb, V.mul(s, Lb + c.t)), s, f.n));
      // filetes (parede em arco + base/tampa da região entre o canto e o arco)
      [[a, 1], [b, -1]].forEach(([x0, dir]) => {
        const A = V.add(V.add(f.p, V.mul(f.t, x0)), V.mul(s, h)), tA = V.mul(f.t, dir), eixo = V.norm(V.cross(tA, s));
        const q = paredeArco(mb, c, quadro(A, tA, f.n), eixo, Rf, Math.PI / 2);
        const Kc = V.add(V.add(f.p, V.mul(f.t, x0 + dir * Rf)), V.mul(s, h)), poliB = [Kc].concat(q.map((x) => x.p));
        placa(mb, chavesMat(c).corpo, poliB, f.n, c.t);
        if (c.tampa) placa(mb, chavesMat(c).tampa, poliB.map((p) => V.add(p, V.mul(f.n, c.H))), f.n, c.t);
      });
    });
    return [quadro(V.add(f.p, V.mul(f.t, Lm)), f.t, f.n)].concat(portas);
  }

  /** TÊ VERTICAL: corpo reto + curva vertical saindo do meio.
   *  DESCIDA: a base do corpo é ABERTA e a curva externa desce a partir dela (os cabos "caem" pelo vão).
   *  SUBIDA [148ª rodada]: pedido — "deve ter um vão para que as fiações passem em baixo. Atualmente, só há uma rampa [...] É como a 'Tê vertical de descida'
   *  (a mesma abertura para a passagem dos fios)". Antes a curva interna nascia na BASE do corpo e virava uma rampa atravessando o canal (bloqueava quem
   *  passa reto). Agora a derivação nasce no TOPO das paredes do corpo (v = H): o canal principal fica livre por baixo, a tampa do corpo é aberta onde a
   *  derivação sai e os cabos sobem pelo vão de cima — o espelho exato do tê de descida. */
  function teV(mb, c, f, opc = {}) {
    const tipo = opc.tipo === 'descida' ? 'descida' : 'subida', R = raioVertical(c, tipo === 'subida' ? 'interna' : 'externa');
    // subida: a derivação começa H depois da boca do vão — os cabos saem do canal pelo vão de cima (tampa aberta de 0 até depois da curva) e entram na
    // derivação pelo lado aberto dela (a curva interna abre para cima/para trás)
    const ext = 0.06, sobe = tipo === 'subida' ? c.H : 0, Lm = opc.Lm || (2 * ext + sobe + R + c.W * 0.2), x0 = ext + sobe;
    let ch = secao(c);
    if (tipo === 'descida') ch = abrir(ch, ['base'], x0, x0 + R);
    else ch = abrir(ch, ['tampa'], ext * 0.5, x0 + R + c.H);   // vão de cima (sem tampa onde a derivação sobe)
    reta(mb, c, f, Lm, { chapas: ch });
    const f0 = quadro(P(f, x0, 0, tipo === 'subida' ? c.H : 0), f.t, f.n);
    const fim = curvaV(mb, c, f0, 90, tipo === 'subida' ? 'interna' : 'externa', { R });
    return [quadro(P(f, Lm, 0, 0), f.t, f.n)].concat(fim);
  }

  /** REDUÇÃO (concêntrica 'c', à direita 'd' — a parede da direita (+s) recua —, à esquerda 'e'). W2 = largura de saída. Também serve de expansão (W2 > W). */
  function reducao(mb, c, f, opc = {}) {
    const W1 = c.W, W2 = opc.W2 || Math.max(0.02, W1 / 2), lado = opc.lado || 'c', dW = W1 - W2, L = opc.L || Math.max(0.15, Math.abs(dW) * 1.2 + 0.12);
    const uE2 = lado === 'e' ? -W1 / 2 + dW : lado === 'd' ? -W1 / 2 : -W2 / 2, uD2 = uE2 + W2;
    const M = chavesMat(c), H = c.H, t = c.t;
    regiao(mb, c, f, [[0, -W1 / 2], [L, uE2], [L, uD2], [0, W1 / 2]]);
    // paredes inclinadas: placa vertical entre (0, ±W1/2) e (L, u2), espessura para dentro
    [[-W1 / 2, uE2, 1], [W1 / 2, uD2, -1]].forEach(([u1, u2, para]) => {
      const a = P(f, 0, u1, t), b = P(f, L, u2, t), cc = P(f, L, u2, H), d = P(f, 0, u1, H);
      const dentro = V.norm(V.cross(f.n, V.sub(b, a))), nrm = V.dot(dentro, s_(f)) * para > 0 ? dentro : V.mul(dentro, -1);
      placa(mb, M.corpo, [a, b, cc, d], nrm, t);
    });
    const centro2 = (uE2 + uD2) / 2;
    return [quadro(P(f, L, centro2, 0), f.t, f.n)];
  }

  /** DESVIO (deslocamento lateral em "S" com duas curvas de 45°) / DESNÍVEL (o mesmo na vertical). desloc = deslocamento (m). */
  function desvio(mb, c, f, opc = {}) {
    const vertical = !!opc.vertical, sinal = opc.lado === 'e' ? -1 : 1, desloc = opc.desloc || Math.max(0.1, c.W), a45 = Math.PI / 4;
    const R = vertical ? raioVertical(c, 'interna') + c.H / 2 : raioLateral(c), Lmeio = Math.max(0, (desloc - 2 * R * (1 - Math.cos(a45))) / Math.sin(a45)), ext = 0.05;
    const e1 = vertical ? V.mul(s_(f), -sinal) : V.mul(f.n, -sinal);
    let q = Fr.reta(f.p, f.t, f.n, ext);
    const q1 = Fr.arco(q[1].p, q[1].t, q[1].n, e1, R, a45, 8, c.chanfro), f1 = q1[q1.length - 1];
    const q2 = Fr.reta(f1.p, f1.t, f1.n, Lmeio), f2 = q2[1];
    const e2 = vertical ? V.mul(V.cross(f2.t, f2.n), sinal) : V.mul(f2.n, sinal);
    const q3 = Fr.arco(f2.p, f2.t, f2.n, e2, R, a45, 8, c.chanfro), f3 = q3[q3.length - 1], q4 = Fr.reta(f3.p, f3.t, f3.n, ext);
    const tudo = Fr.juntar(q, q1, q2, q3, q4);
    mb.varrer(secao(c), tudo);
    return [tudo[tudo.length - 1]];
  }

  /** JUNÇÃO 45° (derivação inclinada) — corpo reto com a parede aberta onde a derivação sai. */
  function juncao(mb, c, f, opc = {}) {
    const sinal = opc.lado === 'e' ? -1 : 1, Wb = opc.Wb || c.W, a = Math.PI / 4, h = c.W / 2, s = V.mul(s_(f), sinal);
    const Lb = opc.Lb || Math.max(0.25, Wb * 1.6), xs = opc.xs || (0.08 + Wb / Math.sin(a) / 2), tb = V.norm(V.add(V.mul(f.t, Math.cos(a)), V.mul(s, Math.sin(a)))), sb = V.norm(V.cross(tb, f.n));
    const p0 = V.add(f.p, V.mul(f.t, xs)), dirS = V.dot(sb, s);
    // onde cada parede da derivação cruza a face externa da parede principal (u = h)
    const corte = [-1, 1].map((k) => { const o = k * Wb / 2, d = (h - o * dirS) / Math.sin(a); return { o, d, x: xs + d * Math.cos(a) + o * V.dot(sb, f.t) }; });
    const xA = Math.min(corte[0].x, corte[1].x), xB = Math.max(corte[0].x, corte[1].x), Lm = opc.Lm || (xB + 0.08);
    let ch = abrir(secao(c), sinal > 0 ? ['paredeD', 'abaD'] : ['paredeE', 'abaE'], xA, xB);
    reta(mb, c, f, Lm, { chapas: ch });
    const cb = Object.assign({}, c, { W: Wb });
    const chb = secao(cb).map((x) => {
      if (x.tag === 'paredeE' || x.tag === 'abaE') return { ...x, de: Math.max(0, corte[0].d) };   // parede em −sb (offset −Wb/2)
      if (x.tag === 'paredeD' || x.tag === 'abaD') return { ...x, de: Math.max(0, corte[1].d) };
      return x;
    });
    mb.varrer(chb, Fr.reta(p0, tb, f.n, Lb));
    return [quadro(P(f, Lm, 0, 0), f.t, f.n), quadro(V.add(p0, V.mul(tb, Lb)), tb, f.n)];
  }

  /** TERMINAL (tampa final): chapa fechando a ponta, com aba de encaixe. */
  function terminal(mb, c, f, opc = {}) {
    const M = chavesMat(c), h = c.W / 2 + c.t, H = c.H + (c.tampa ? c.t : 0), e = Math.max(0.0012, c.t);
    const poli = [P(f, 0, -h, 0), P(f, 0, h, 0), P(f, 0, h, H), P(f, 0, -h, H)];
    placa(mb, M.corpo, poli, f.t, e);
    if (c.familia !== 'canaleta') { [[-1], [1]].forEach(([k]) => mb.caixa(M.corpo, P(f, -0.012, k * (h + e / 2), H / 2), f.t, s_(f), f.n, 0.012, e / 2, H * 0.4)); }
    return [quadro(P(f, e, 0, 0), f.t, f.n)];
  }

  function parafuso(mb, p, dir, r = 0.004) { mb.cilindro('ct:paraf', p, V.add(p, V.mul(dir, r * 1.4)), r, 6); }

  /** EMENDA / TALA (eletrocalha): par de talas externas nas paredes com 4 parafusos cada. Centro da emenda em x = 0 do quadro. */
  function emenda(mb, c, f, opc = {}) {
    const L = opc.L || 0.15, Ht = Math.max(0.03, c.H * 0.75), h = c.W / 2, e = 0.0025, M = chavesMat(c), s = s_(f);
    [-1, 1].forEach((k) => {
      const cc = P(f, 0, k * (h + e / 2), c.t + Ht / 2 + (c.H - c.t - Ht) * 0.3);
      mb.caixa(M.corpo, cc, f.t, s, f.n, L / 2, e / 2, Ht / 2);
      [[-0.045, -0.3], [-0.045, 0.3], [0.045, -0.3], [0.045, 0.3]].forEach(([dx, dy]) => parafuso(mb, V.add(V.add(cc, V.mul(f.t, dx)), V.add(V.mul(f.n, dy * Ht), V.mul(s, k * e / 2))), V.mul(s, k), 0.0035));
    });
    return [quadro(P(f, L / 2, 0, 0), f.t, f.n)];
  }

  /** EMENDA "I" EXTERNA do perfilado / LUVA da canaleta: um "U" um pouco maior abraçando a peça. */
  function emendaI(mb, c, f, opc = {}) {
    const L = opc.L || (c.familia === 'canaleta' ? 0.06 : 0.11), g = Math.max(0.0012, c.t), cg = Object.assign({}, c, { W: c.W + 2 * g, H: Math.min(c.H, c.familia === 'canaleta' ? c.H + g : c.H * 0.7), t: g, perfurada: false, aba: 'C', abaM: 0, tampa: false, divisor: false, recorte: null });
    const f0 = quadro(V.sub(P(f, -L / 2, 0, 0), V.mul(f.n, g)), f.t, f.n);
    mb.varrer(secao(cg).filter((x) => /^(base|parede)/.test(x.tag)), Fr.reta(f0.p, f0.t, f0.n, L));
    if (c.familia === 'perfilado') [-1, 1].forEach((k) => [-0.03, 0.03].forEach((dx) => parafuso(mb, P(f, dx, k * (c.W / 2 + g), c.H * 0.35), V.mul(s_(f), k), 0.004)));
    return [quadro(P(f, L / 2, 0, 0), f.t, f.n)];
  }

  /** EMENDA PLANA interna do perfilado em L / T / X (chapa de 38 mm com furos), apoiada no dorso. */
  function emendaPlana(mb, c, f, opc = {}) {
    const w = 0.036, b = (opc.forma === 'L' ? 0.152 : 0.19) / 2, M = chavesMat(c), e = 0.003, braços = { L: [[1, 0], [0, 1]], T: [[1, 0], [-1, 0], [0, 1]], X: [[1, 0], [-1, 0], [0, 1], [0, -1]] }[opc.forma || 'L'];
    mb.caixa(M.corpo, P(f, 0, 0, e / 2), f.t, s_(f), f.n, w / 2, w / 2, e / 2);
    braços.forEach(([dx, du]) => {
      const cc = P(f, dx * (w / 2 + (b - w / 2) / 2), du * (w / 2 + (b - w / 2) / 2), e / 2);
      mb.caixa(M.corpo, cc, f.t, s_(f), f.n, dx ? (b - w / 2) / 2 : w / 2, du ? (b - w / 2) / 2 : w / 2, e / 2);
      parafuso(mb, P(f, dx * (b - 0.02), du * (b - 0.02), e), f.n, 0.005);
    });
    return [];
  }

  /** CAIXA DE DERIVAÇÃO do perfilado (I / L / T / X): corpo quadrado com tampa e luvas de encaixe nas saídas. */
  function caixa(mb, c, f, opc = {}) {
    const L = 0.12, Hc = c.H + 0.012, M = chavesMat(c), forma = opc.forma || 'I', e = 0.0015;
    const cc = P(f, 0, 0, Hc / 2), s = s_(f);
    // corpo: 4 paredes + fundo + tampa (placas)
    mb.caixa(M.corpo, P(f, 0, 0, e / 2), f.t, s, f.n, L / 2, L / 2, e / 2);
    mb.caixa(M.tampa, P(f, 0, 0, Hc + e / 2), f.t, s, f.n, L / 2 + 0.003, L / 2 + 0.003, e / 2);
    const saidas = { I: [[1, 0], [-1, 0]], L: [[-1, 0], [0, 1]], T: [[1, 0], [-1, 0], [0, 1]], X: [[1, 0], [-1, 0], [0, 1], [0, -1]] }[forma];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, du]) => {
      const aberta = saidas.some((q) => q[0] === dx && q[1] === du), pc = V.add(cc, V.add(V.mul(f.t, dx * L / 2), V.mul(s, du * L / 2)));
      const ex = dx ? f.t : s, ey = dx ? s : f.t;
      if (!aberta) mb.caixa(M.corpo, pc, ex, ey, f.n, e / 2, L / 2, Hc / 2);
      else {   // laterais da abertura + luva de encaixe
        [-1, 1].forEach((k) => mb.caixa(M.corpo, V.add(pc, V.mul(ey, k * (L / 2 - (L - c.W) / 4))), ex, ey, f.n, e / 2, (L - c.W) / 4, Hc / 2));
        const dir = V.add(V.mul(f.t, dx), V.mul(s, du)), f0 = quadro(V.add(P(f, 0, 0, 0), V.mul(dir, L / 2 - 0.005)), dir, f.n);
        emendaI(mb, c, quadro(V.add(f0.p, V.mul(dir, 0.025)), dir, f.n), { L: 0.05 });
      }
    });
    return [];
  }

  /** SAÍDA PARA ELETRODUTO (final / lateral / superior): chapa + luva roscada + tubo curto. */
  function saida(mb, c, f, opc = {}) {
    const onde = opc.onde || 'final', D = (opc.diamPol || 0.75) * 0.0254 + 0.008, M = chavesMat(c), Ltubo = 0.15;
    let base, dir;
    if (onde === 'final') { terminal(mb, c, f); base = P(f, 0.002, 0, c.H / 2); dir = f.t; }
    else if (onde === 'lateral') { reta(mb, c, quadro(P(f, -0.08, 0, 0), f.t, f.n), 0.16, {}); const ld = opc.lado === -1 ? -1 : 1; base = P(f, 0, ld * (c.W / 2 + 0.001), c.H / 2); dir = V.mul(s_(f), ld); }   // [377ª] saída lateral também para a esquerda
    else { reta(mb, c, quadro(P(f, -0.08, 0, 0), f.t, f.n), 0.16, { semTampa: true }); mb.caixa(M.tampa, P(f, 0, 0, c.H + c.t / 2), f.t, s_(f), f.n, 0.08, c.W / 2 + c.t, c.t / 2); base = P(f, 0, 0, c.H + c.t); dir = f.n; }
    mb.cilindro('ct:paraf', base, V.add(base, V.mul(dir, 0.02)), D / 2 + 0.004, 6);   // luva/arruela sextavada
    mb.cilindro('ct:tubo', V.add(base, V.mul(dir, 0.02)), V.add(base, V.mul(dir, Ltubo)), D / 2, 14);
    return [quadro(V.add(base, V.mul(dir, Ltubo)), dir, Math.abs(V.dot(dir, f.n)) > 0.9 ? f.t : f.n)];
  }

  /** FLANGE DE LIGAÇÃO: trecho curto + moldura de chapa 25 mm maior que a seção, com furos de fixação (parafusos). */
  function flange(mb, c, f, opc = {}) {
    reta(mb, c, f, 0.06, { semTampa: false });
    const M = chavesMat(c), b = 0.025, h = c.W / 2 + b, Ht = c.H + b, p = P(f, 0.06, 0, -b * 0.4), s = s_(f), e = 0.0025;
    const poli = [V.add(p, V.mul(s, -h)), V.add(p, V.mul(s, h)), V.add(V.add(p, V.mul(s, h)), V.mul(f.n, Ht)), V.add(V.add(p, V.mul(s, -h)), V.mul(f.n, Ht))];
    // moldura = 4 tiras (deixa a passagem dos cabos aberta)
    const quad = (u0, u1, v0, v1) => placa(mb, M.corpo, [P(f, 0.06, u0, v0), P(f, 0.06, u1, v0), P(f, 0.06, u1, v1), P(f, 0.06, u0, v1)], f.t, e);
    quad(-h, h, -b * 0.4, c.t); quad(-h, h, c.H, c.H + b * 0.6); quad(-h, -c.W / 2, c.t, c.H); quad(c.W / 2, h, c.t, c.H);
    [[-h + 0.01, -b * 0.15], [h - 0.01, -b * 0.15], [-h + 0.01, c.H + b * 0.35], [h - 0.01, c.H + b * 0.35]].forEach(([u, v]) => parafuso(mb, P(f, 0.06 + e, u, v), f.t, 0.004));
    void poli;
    return [quadro(P(f, 0.06 + e, 0, 0), f.t, f.n)];
  }

  /** CAIXA DE SOBREPOR 4×2 sobre a canaleta (Sistema X). */
  function caixaTomada(mb, c, f, opc = {}) {
    reta(mb, c, quadro(P(f, -0.15, 0, 0), f.t, f.n), 0.3, {});
    const M = chavesMat(c), s = s_(f), Lc = 0.125, Wc = 0.078, Hc = c.H + 0.028;
    mb.caixa(M.tampa, P(f, 0, 0, Hc / 2), f.t, s, f.n, Lc / 2, Wc / 2, Hc / 2);
    mb.caixa('ct:espelho', P(f, 0, 0, Hc + 0.002), f.t, s, f.n, Lc / 2 - 0.004, Wc / 2 - 0.004, 0.002);
    [-1, 1].forEach((k) => mb.caixa('ct:paraf', P(f, 0, k * 0.012, Hc + 0.004), f.t, s, f.n, 0.011, 0.004, 0.001));
    return [];
  }

  /** SAPATA (perfilado): chapa de base com 4 furos + toco de perfilado vertical. */
  function sapata(mb, c, f, opc = {}) {
    const M = chavesMat(c), s = s_(f), e = 0.004;
    mb.caixa(M.corpo, P(f, 0, 0, e / 2), f.t, s, f.n, 0.05, 0.05, e / 2);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => parafuso(mb, P(f, a * 0.036, b * 0.036, e), f.n, 0.005));
    reta(mb, c, quadro(V.add(f.p, V.add(V.mul(f.n, e), V.mul(f.t, -c.H / 2))), f.n, f.t), opc.alt || 0.15, { semTampa: true });   // perfilado em pé (tangente = n do quadro)
    return [];
  }

  /** GANCHO para perfilado / luminária: haste + gancho em semicírculo (pendurado no perfilado). */
  function gancho(mb, c, f, opc = {}) {
    const r = 0.0025, L = opc.L || 0.12, top = P(f, 0, 0, c.H + 0.004);
    mb.caixa('ct:sup', top, f.t, s_(f), f.n, 0.012, c.W / 2 + 0.004, 0.002);   // trava sobre os lábios
    const baixo = V.sub(top, V.mul(f.n, L));
    mb.cilindro('ct:rod', top, baixo, r, 8);
    let ant = baixo; const R = 0.015;
    for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 8, p = V.add(baixo, V.add(V.mul(f.t, R * Math.sin(a)), V.mul(f.n, -R * (1 - Math.cos(a))))); mb.cilindro('ct:rod', ant, p, r, 8, false); ant = p; }
    return [];
  }

  /** TAMPA (peça avulsa) e DIVISOR / SEPTO (peça avulsa). */
  function tampa(mb, c, f, opc = {}) { mb.varrer(secao(Object.assign({}, c, { tampa: true }), { soTampa: true }), Fr.reta(f.p, f.t, f.n, opc.L || c.barra)); return []; }
  function divisor(mb, c, f, opc = {}) {
    const L = opc.L || c.barra;
    mb.varrer(secao(Object.assign({}, c, { divisor: true }), { soDivisor: true }), Fr.reta(f.p, f.t, f.n, L));
    mb.varrer([{ tag: 'divisor', u0: -0.012, u1: 0.012, v0: c.t, v1: c.t * 2, mat: chavesMat(c).corpo }], Fr.reta(f.p, f.t, f.n, L));   // pé do "L"
    return [];
  }

  // ─────────────────────────── SUPORTES / FIXAÇÃO ───────────────────────────
  /** Vergalhão rosca total com porca + arruela nas pontas (r = 1/4" ≈ 3,2 mm; 3/8" ≈ 4,8 mm). */
  function vergalhao(mb, a, b, r = 0.0032, porcas = []) {
    mb.cilindro('ct:rod', a, b, r, 8);
    const ax = V.norm(V.sub(b, a));
    porcas.forEach((p) => { mb.cilindro('ct:paraf', V.sub(p, V.mul(ax, 0.003)), V.add(p, V.mul(ax, 0.003)), r * 2.3, 6); mb.cilindro('ct:paraf', V.add(p, V.mul(ax, 0.003)), V.add(p, V.mul(ax, 0.0045)), r * 3.2, 12); });
  }
  /** Chumbador no teto/laje (ou no ar: tampa âmbar = "sem ancoragem"). */
  function chumbador(mb, p, dir, semAncora) {
    if (semAncora) { mb.cilindro('ct:semAnc', p, V.add(p, V.mul(dir, 0.006)), 0.012, 12); return; }
    mb.cilindro('ct:anc', V.add(p, V.mul(dir, -0.002)), V.add(p, V.mul(dir, 0.05)), 0.0055, 8);   // corpo embutido
    mb.cilindro('ct:paraf', V.add(p, V.mul(dir, -0.006)), V.add(p, V.mul(dir, -0.001)), 0.0085, 6);
    mb.cilindro('ct:paraf', V.add(p, V.mul(dir, -0.001)), p, 0.012, 12);
  }

  /** Base da fixação = quadro da calha na FACE DE BAIXO da base (p), com n para cima. alvoY = altura da ancoragem (teto/laje/viga) ou null (no ar). */
  function supSuspensao(mb, c, f, opc = {}) {
    const h = c.W / 2, H = c.H + (c.tampa ? c.t : 0), e = 0.003, larg = 0.03, M = 'ct:sup', s = s_(f), up = [0, 1, 0];
    const vt = H + 0.012, ux = h + 0.022;
    // suporte "C": tira sobre a calha, desce por fora da parede e volta por baixo da base
    mb.caixa(M, P(f, 0, (ux - 0.02) / 2, vt + e / 2), f.t, s, f.n, larg / 2, (ux + 0.02) / 2, e / 2);
    mb.caixa(M, P(f, 0, ux + e / 2, (vt - 0.006) / 2), f.t, s, f.n, larg / 2, e / 2, (vt + 0.006) / 2);
    mb.caixa(M, P(f, 0, (ux - h - 0.006) / 2, -0.006 + e / 2), f.t, s, f.n, larg / 2, (ux + h + 0.006) / 2, e / 2);
    const a = P(f, 0, 0, vt + e), topo = opc.alvoY != null ? [a[0], opc.alvoY, a[2]] : V.add(a, V.mul(up, opc.haste || 0.5));
    vergalhao(mb, a, topo, 0.0032, [V.add(a, V.mul(up, 0.004))]);
    chumbador(mb, topo, up, opc.alvoY == null);
    return { anc: topo };
  }
  function supTrapezio(mb, c, f, opc = {}) {
    const h = c.W / 2, s = s_(f), up = [0, 1, 0], uR = h + 0.045, Lt = 2 * (h + 0.075);
    // travessa de perfilado 38×38 (aberta para cima) sob a calha, no sentido lateral
    const pf = global().CTCatalog.resolver({ familia: 'perfilado', subtipo: 'perf', medida: '38x38' });
    mb.varrer(secao(pf).map((x) => ({ ...x, mat: x.mat.replace('perfilado:', 'sup:') })), Fr.reta(P(f, 0, -Lt / 2, -0.039), s, f.n, Lt));   // travessa aberta para cima
    [-1, 1].forEach((k) => {
      const a = P(f, 0, k * uR, -0.045), topo = opc.alvoY != null ? [a[0], opc.alvoY, a[2]] : V.add(a, V.mul(up, (opc.haste || 0.5) + c.H));
      vergalhao(mb, a, topo, 0.0048, [V.add(a, V.mul(up, 0.007)), P(f, 0, k * uR, -0.0385)]);
      chumbador(mb, topo, up, opc.alvoY == null);
    });
    return {};
  }
  /** Mão francesa: lado = +1 (parede do lado +s) ou −1; dist = distância da face externa da calha até a parede. */
  function supMaoFrancesa(mb, c, f, opc = {}) {
    const lado = opc.lado || 1, d = Math.max(0.005, opc.dist == null ? 0.05 : opc.dist), h = c.W / 2, s = V.mul(s_(f), lado), larg = 0.038;
    const uParede = h + d, L = uParede + h + 0.03, M = 'ct:sup';
    const ep = (u, v) => P(f, 0, lado * u, v);
    // braço (cantoneira 38×38) sob a calha, da parede até além da borda oposta
    const meio = ep(uParede - L / 2, -0.019);
    mb.caixa(M, meio, f.t, s, f.n, larg / 2, L / 2, 0.019);
    // mão francesa (diagonal) da parede ao braço
    const altD = Math.min(0.6, L * 0.75), pw = ep(uParede - 0.004, -0.038 - altD), pa = ep(uParede - L * 0.62, -0.04);
    const dir = V.norm(V.sub(pa, pw)), comp = V.dist(pa, pw), ey = V.norm(V.cross(f.t, dir));
    mb.caixa(M, V.lerp(pw, pa, 0.5), f.t, dir, ey, 0.016, comp / 2, 0.0035);
    // chapa de parede + chumbadores
    const pc = ep(uParede + 0.0025, -0.038 - altD / 2);
    mb.caixa(M, pc, f.t, s, f.n, 0.04, 0.0025, (altD + 0.06) / 2);
    [-1, 1].forEach((k) => chumbador(mb, V.add(pc, V.add(V.mul(f.n, k * (altD / 2 - 0.005)), V.mul(s, 0.0025))), s, false));
    return {};
  }
  /** [148ª rodada] SUPORTE BALANÇO: braço em balanço (perfil "U" 38×38 com aba de fixação) parafusado na parede/pilar, sem a diagonal da mão francesa —
   *  a calha apoia no braço. Pedido: "Deve ser possível selecionar qual o suporte usado, por exemplo o suporte balanço em vez da outra peça atual". */
  function supBalanco(mb, c, f, opc = {}) {
    const lado = opc.lado || 1, d = Math.max(0.005, opc.dist == null ? 0.05 : opc.dist), h = c.W / 2, s = V.mul(s_(f), lado), M = 'ct:sup';
    const uParede = h + d, L = uParede + h + 0.03, ep = (u, v) => P(f, 0, lado * u, v), e = 0.0025, a = 0.038;
    // braço em "U" (fundo para baixo, abas para cima — como um perfilado deitado), da parede até além da borda oposta
    const meio = ep(uParede - L / 2, -a);
    mb.caixa(M, V.add(meio, V.mul(f.n, -e / 2 + 0.0)), f.t, s, f.n, a / 2, L / 2, e / 2);                       // fundo
    [-1, 1].forEach((k) => mb.caixa(M, V.add(V.add(meio, V.mul(f.t, k * (a / 2 - e / 2))), V.mul(f.n, a / 2)), f.t, s, f.n, e / 2, L / 2, a / 2));   // abas
    // espelho (chapa de fixação) na parede + 2 chumbadores
    const pc = ep(uParede + e, -a / 2);
    mb.caixa(M, pc, f.t, s, f.n, 0.045, e, 0.06);
    [-1, 1].forEach((k) => chumbador(mb, V.add(pc, V.add(V.mul(f.t, k * 0.028), V.mul(s, e))), s, false));
    return {};
  }
  /** Ômega: lado 'piso' (abraça por cima e fixa embaixo) ou 'teto' (abraça por baixo e fixa em cima). */
  function supOmega(mb, c, f, opc = {}) {
    const h = c.W / 2 + 0.002, H = c.H + (c.tampa ? c.t : 0) + 0.002, e = 0.002, larg = 0.03, M = 'ct:sup', s = s_(f), teto = opc.lado === 'teto';
    const vP = teto ? -e : H + e, vF = teto ? H : 0;   // vP = tira que abraça; vF = abas de fixação
    mb.caixa(M, P(f, 0, 0, vP + (teto ? e / 2 : -e / 2)), f.t, s, f.n, larg / 2, h + e, e / 2);
    [-1, 1].forEach((k) => {
      mb.caixa(M, P(f, 0, k * (h + e / 2), (vP + vF) / 2), f.t, s, f.n, larg / 2, e / 2, Math.abs(vF - vP) / 2);
      const pa = P(f, 0, k * (h + 0.02), vF + (teto ? -e / 2 : e / 2));
      mb.caixa(M, pa, f.t, s, f.n, larg / 2, 0.02, e / 2);
      chumbador(mb, P(f, 0, k * (h + 0.025), vF), teto ? f.n : V.mul(f.n, -1), false);
    });
    return {};
  }
  /** Suporte vertical (trecho vertical junto a uma parede): duas cantoneiras da calha até a parede. paraParede = vetor unitário (mundo); dist = folga até ela. */
  function supVertical(mb, c, f, opc = {}) {
    const dir = opc.paraParede ? V.norm(opc.paraParede) : V.mul(f.n, -1), d = Math.max(0.01, opc.dist == null ? 0.03 : opc.dist), M = 'ct:sup';
    // ponto da calha mais próximo da parede: face da base (−n) ou parede lateral (±s)
    const s = s_(f), dn = V.dot(dir, f.n), ds = V.dot(dir, s);
    const base = Math.abs(ds) > Math.abs(dn) ? P(f, 0, Math.sign(ds) * c.W / 2, c.H / 2) : P(f, 0, 0, dn > 0 ? c.H : 0);
    const lat = Math.abs(ds) > Math.abs(dn) ? f.n : s, meia = Math.abs(ds) > Math.abs(dn) ? c.H / 2 : c.W / 2;
    [-1, 1].forEach((k) => {
      const a = V.add(base, V.mul(lat, k * (meia - 0.008))), b = V.add(a, V.mul(dir, d));
      mb.caixa(M, V.lerp(a, b, 0.5), f.t, dir, V.cross(f.t, dir), 0.019, d / 2 + 0.001, 0.0025);
      mb.caixa(M, V.add(b, V.mul(dir, 0.0025)), f.t, dir, V.cross(f.t, dir), 0.019, 0.0025, 0.02);
      chumbador(mb, V.add(b, V.mul(dir, 0.005)), dir, false);
    });
    return {};
  }
  /** Pedestal de piso: perfilado vertical com sapata no piso e travessa sob a calha. alt = altura da face de baixo da calha acima do piso. */
  function supPedestal(mb, c, f, opc = {}) {
    const alt = Math.max(0.05, opc.alt || 0.3), pf = global().CTCatalog.resolver({ familia: 'perfilado', subtipo: 'perf', medida: '38x38' }), s = s_(f), up = [0, 1, 0];
    const chP = secao(pf).map((x) => ({ ...x, mat: x.mat.replace('perfilado:', 'sup:') }));
    const pPiso = V.add(f.p, [0, -alt, 0]);
    mb.varrer(chP, Fr.reta(V.add(pPiso, V.mul(f.t, -0.019)), up, f.t, alt - 0.038));
    mb.caixa('ct:sup', V.add(pPiso, [0, 0.002, 0]), f.t, s, up, 0.05, 0.05, 0.002);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => chumbador(mb, V.add(pPiso, V.add(V.mul(f.t, a * 0.036), V.mul(s, b * 0.036))), [0, -1, 0], false));
    const Lt = c.W + 0.08;
    mb.varrer(chP, Fr.reta(V.add(f.p, V.add(V.mul(s, -Lt / 2), [0, -0.038, 0])), s, up, Lt));
    return {};
  }

  // ─────────────────────────── PEÇA AVULSA (catálogo) ───────────────────────────
  /** Constrói a peça avulsa `kind` com quadro de entrada na origem (t = +X, n = +Y) e devolve o MeshBuilder JÁ CENTRADO (centro da pegada em x=z=0, chão em y=0). */
  function construirAvulsa(kind, c, p = {}) {
    // [149ª rodada] eletrodutos/tubulações: peças avulsas do módulo de tubos (ct-tubos.js)
    if (global().CTTubos && (c.tubo || global().CTTubos.trata(kind))) return global().CTTubos.construirAvulsa(kind, c, p);
    const mb = new K.MeshBuilder(), f = { p: [0, 0, 0], t: [1, 0, 0], n: [0, 1, 0] };
    const W2menor = () => { const lista = global().CTCatalog.medidasDe(c.familia, c.subtipo).map(global().CTCatalog.MEDIDA).filter((m) => m.Hmm === c.Hmm && m.Wmm < c.Wmm).sort((a, b) => b.Wmm - a.Wmm); return lista.length ? lista[0].Wmm / 1000 : c.W * 0.5; };
    const cTipico = c;   // fixação avulsa: c já é a eletrocalha típica (CTCatalog.resolver cai em eletrocalha 100×50)
    switch (kind) {
      case 'reta': reta(mb, c, f, p.L || c.barra); break;
      case 'curvaH': curvaH(mb, c, f, p.ang || 90, 1); break;
      case 'curvaV': curvaV(mb, c, f, p.ang || 90, p.tipo || 'interna'); break;
      case 'inversao': inversao(mb, c, f, p.ang || 90); break;   // [148ª] sem torção (ver inversao/juncaoV)
      case 'teH': teH(mb, c, f, { lados: [1] }); break;
      case 'cruzeta': teH(mb, c, f, { lados: [1, -1] }); break;
      case 'teV': teV(mb, c, f, { tipo: p.tipo }); break;
      case 'reducao': reducao(mb, c, f, { lado: p.lado, W2: c.familia === 'perfilado' ? 0.076 : W2menor() }); break;
      case 'desvio': desvio(mb, c, f, { lado: p.lado }); break;
      case 'desnivel': desvio(mb, c, f, { vertical: true, desloc: 0.1 }); break;
      case 'juncao': juncao(mb, c, f, { lado: p.lado }); break;
      case 'terminal': terminal(mb, c, f); break;
      case 'emenda': emenda(mb, c, f); break;
      case 'emendaI': case 'luva': emendaI(mb, c, f); break;
      case 'emendaPlana': emendaPlana(mb, c, f, { forma: p.forma }); break;
      case 'caixa': caixa(mb, c, f, { forma: p.forma }); break;
      case 'saida': saida(mb, c, f, { onde: p.onde, diamPol: p.diamPol }); break;
      case 'flange': flange(mb, c, f); break;
      case 'tampa': tampa(mb, c, f, { L: p.L }); break;
      case 'divisor': divisor(mb, c, f, { L: p.L }); break;
      case 'caixaTomada': caixaTomada(mb, c, f); break;
      case 'sapata': sapata(mb, c, f); break;
      case 'gancho': gancho(mb, c, f); break;
      // fixação avulsa: desenhada em volta de uma eletrocalha típica (a calha NÃO faz parte da peça)
      case 'supSuspensao': supSuspensao(mb, cTipico, { ...f, p: [0, 0.4, 0] }, { haste: p.haste || 0.6 }); break;
      case 'supTrapezio': supTrapezio(mb, Object.assign({}, cTipico, { W: 0.3, H: 0.1 }), { ...f, p: [0, 0.4, 0] }, { haste: p.haste || 0.6 }); break;
      case 'supMaoFrancesa': supMaoFrancesa(mb, cTipico, { ...f, p: [0, 0.7, 0] }, { dist: p.dist || 0.05 }); break;
      case 'supBalanco': supBalanco(mb, cTipico, { ...f, p: [0, 0.2, 0] }, { dist: p.dist || 0.05 }); break;
      case 'supOmega': supOmega(mb, cTipico, f, { lado: p.lado || 'piso' }); break;
      case 'supVertical': supVertical(mb, cTipico, { p: [0, 0, 0], t: [0, 1, 0], n: [1, 0, 0] }, { paraParede: [-1, 0, 0], dist: p.dist || 0.03 }); break;
      case 'supPedestal': supPedestal(mb, cTipico, { ...f, p: [0, p.alt || 0.4, 0] }, { alt: p.alt || 0.4 }); break;
      case 'vergalhao': vergalhao(mb, [0, 0, 0], [0, p.L || 1, 0], 0.0032, [[0, 0.02, 0], [0, (p.L || 1) - 0.02, 0]]); break;
      case 'chumbador': chumbador(mb, [0, 0.06, 0], [0, -1, 0], false); break;
      default: reta(mb, c, f, 1);
    }
    // centraliza: centro da caixa em XZ na origem, chão (y mínimo) em 0
    const cx = (mb.min[0] + mb.max[0]) / 2, cz = (mb.min[2] + mb.max[2]) / 2, y0 = mb.min[1];
    if (isFinite(cx)) { mb.transformar([1, 0, 0], [0, 1, 0], [0, 0, 1], [-cx, -y0, -cz]); mb._desloc = [-cx, -y0, -cz]; }   // [377ª] _desloc: onde ficaram as bocas da peça (montagem peça por peça)
    return mb;
  }

  // ─────────────────────────── MATERIAIS (THREE) ───────────────────────────
  const _tex = {};
  /** Textura de transparência (alphaMap) desenhada num canvas. `desenha(ctx, w, h)` pinta de BRANCO o que é sólido. */
  function texAlpha(THREE, chave, w, h, desenha, rx, ry) {
    if (_tex[chave]) return _tex[chave];
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; desenha(g, w, h);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
    if ('colorSpace' in t && THREE.NoColorSpace) t.colorSpace = THREE.NoColorSpace;
    t.userData = Object.assign(t.userData || {}, { compartilhado: true });   // [147ª] cache global: limpezas do motor (engine3d) não a descartam
    _tex[chave] = t; return t;
  }
  const oblongo = (g, cx, cy, w, h) => { const r = Math.min(w, h) / 2; g.beginPath(); if (w >= h) { g.moveTo(cx - w / 2 + r, cy - r); g.lineTo(cx + w / 2 - r, cy - r); g.arc(cx + w / 2 - r, cy, r, -Math.PI / 2, Math.PI / 2); g.lineTo(cx - w / 2 + r, cy + r); g.arc(cx - w / 2 + r, cy, r, Math.PI / 2, Math.PI * 1.5); } else { g.moveTo(cx - r, cy - h / 2 + r); g.arc(cx, cy - h / 2 + r, r, Math.PI, 0); g.lineTo(cx + r, cy + h / 2 - r); g.arc(cx, cy + h / 2 - r, r, 0, Math.PI); } g.closePath(); g.fill(); };

  /** Materiais de UMA instância (rota/peça): o `dispose()` da rota descarta todos eles (as texturas, compartilhadas e baratas, ficam em cache). */
  function materiais(THREE, c, opc = {}) {
    if (c && c.tubo && global().CTTubos) return global().CTTubos.materiais(THREE, c, opc);   // [149ª] eletroduto/hidráulica: materiais próprios
    // [148ª rodada] otimizações (Configurações 3D › 📦 Objetos › Eletrocalhas/Perfilados/Canaletas): `barato` = MeshLambertMaterial (sem PBR: metal/rugosidade
    //   não entram no shader — bem mais leve); `semFuros` = sem as texturas de furação/recorte (chapa lisa: sem alphaTest, que também custa no fragment shader).
    const Base = opc.barato ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const limpa = (o) => { if (opc.barato) { delete o.metalness; delete o.roughness; } if (opc.semFuros) { delete o.alphaMap; delete o.alphaTest; } return o; };
    const metal = (cor, extra) => new Base(limpa(Object.assign({ color: cor, metalness: 0.28, roughness: 0.5, side: THREE.DoubleSide }, extra || {})));
    const pvc = (cor, extra) => new Base(limpa(Object.assign({ color: cor, metalness: 0.0, roughness: 0.62, side: THREE.DoubleSide }, extra || {})));
    const M = {}, F = c.F || {}, cor = c.cor;
    // eletrocalha: furos 25×7 a cada 50 mm × 30 mm (U em metros ao longo da barra, V = posição lateral em metros)
    const tEC = texAlpha(THREE, 'ec', 128, 76, (g, w, h) => oblongo(g, w / 2, h / 2, w * 0.5, h * 0.233), 1 / 0.05, 1 / 0.03);
    const tPF = texAlpha(THREE, 'pf', 128, 64, (g, w, h) => oblongo(g, w / 2, h / 2, w * 0.26, h * 0.62), 1 / 0.05, 1);
    if (c.familia === 'canaleta') {
      M['canaleta:corpo'] = pvc(cor); M['canaleta:tampa'] = pvc(cor); M['canaleta:perf'] = M['canaleta:corpo'];
      if (c.recorte) {
        const pitch = (F.ranhuraMm + F.dedoMm) / 1000, frR = F.ranhuraMm / (F.ranhuraMm + F.dedoMm), fundo = Math.min(0.6, F.fundoRanhuraMm / c.Hmm), ponte = c.recorte === 'fechado' ? F.ponteFechadoMm / c.Hmm : 0;
        const tl = texAlpha(THREE, 'cn:' + c.recorte + ':' + c.Hmm, 64, 256, (g, w, h) => g.fillRect(w * (0.5 - frR / 2), h * ponte, w * frR, h * (1 - fundo - ponte)), 1 / pitch, 1);
        tl.flipY = true;
        M['cn:' + c.recorte + ':lado:' + c.Hmm] = pvc(cor, { alphaMap: tl, alphaTest: 0.5, transparent: false });
        if (c.recorte === 'aberto') M['cn:aberto:topo'] = pvc(cor, { alphaMap: texAlpha(THREE, 'cn:topo', 64, 4, (g, w, h) => g.fillRect(w * (0.5 - frR / 2), 0, w * frR, h), 1 / pitch, 1), alphaTest: 0.5 });
      }
    } else {
      const k = c.familia;
      M[k + ':corpo'] = metal(cor); M[k + ':tampa'] = metal(cor, { roughness: 0.38 });
      M[k + ':perf'] = metal(cor, { alphaMap: k === 'perfilado' ? tPF : tEC, alphaTest: 0.5 });
      if (k === 'perfilado' && c.perfurada) {   // furos 10×13 nas laterais: a altura do furo é 10 mm em qualquer altura de perfilado
        const fr = Math.min(0.8, 10 / Math.max(12, c.Hmm - c.t * 1000));
        M[k + ':perfLado:' + c.Hmm] = metal(cor, { alphaMap: texAlpha(THREE, 'pf:lado:' + c.Hmm, 128, 64, (g, w, h) => oblongo(g, w / 2, h / 2, w * 0.26, h * fr), 1 / 0.05, 1), alphaTest: 0.5 });
      }
    }
    Object.keys(M).forEach((k) => { M[k].userData = Object.assign({}, M[k].userData, { ctCorpo: true }); });   // [150ª] corpo (recebe cor/rugosidade/... do painel)
    Object.assign(M, materiaisBase(THREE, opc, tPF));
    if (opc.wireframe) Object.values(M).forEach((m) => { m.wireframe = true; if (opc.corWire != null) m.color.setHex(opc.corWire); });
    return M;
  }

  /** [149ª rodada] Materiais de suporte/fixação comuns a TODAS as famílias (eletrocalha… e também eletroduto/tubulação: vergalhão, chumbador,
   *  parafusos, perfilado de suporte). Separado de `materiais()` para o módulo de tubos (ct-tubos.js) reaproveitar sem criar os da calha. */
  function materiaisBase(THREE, opc = {}, tPF) {
    const Base = opc.barato ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const limpa = (o) => { if (opc.barato) { delete o.metalness; delete o.roughness; } if (opc.semFuros) { delete o.alphaMap; delete o.alphaTest; } return o; };
    const metal = (cor, extra) => new Base(limpa(Object.assign({ color: cor, metalness: 0.28, roughness: 0.5, side: THREE.DoubleSide }, extra || {})));
    const pvc = (cor, extra) => new Base(limpa(Object.assign({ color: cor, metalness: 0.0, roughness: 0.62, side: THREE.DoubleSide }, extra || {})));
    if (tPF === undefined) tPF = texAlpha(THREE, 'pf', 128, 64, (g, w, h) => oblongo(g, w / 2, h / 2, w * 0.26, h * 0.62), 1 / 0.05, 1);
    const M = {};
    M['sup:corpo'] = metal(0xa3aab2); M['sup:perf'] = metal(0xa3aab2, { alphaMap: tPF, alphaTest: 0.5 }); M['sup:tampa'] = M['sup:corpo'];
    M['ct:sup'] = metal(0x9aa1a9, { roughness: 0.5 });
    M['ct:rod'] = metal(0x8b9199, { roughness: 0.35 });
    M['ct:paraf'] = metal(0x70777f, { roughness: 0.3 });
    M['ct:anc'] = metal(0x5d636a);
    M['ct:semAnc'] = new Base(limpa({ color: 0xffb300, emissive: 0x6a3d00, roughness: 0.5 }));
    M['ct:tubo'] = metal(0x7d848c, { roughness: 0.48 });
    M['ct:espelho'] = pvc(0xffffff);
    return M;
  }

  function global() { return raiz; }

  /** [150ª] Curva/curva de inversão de uma rota: a seção varrida pelos quadros (antes era `mb.varrer(secao(c), q)` direto na rota — virou peça
   *  nomeada para poder ser GRAVADA e reproduzida como peça solta quando o roteamento é desligado). */
  function varrerSecao(mb, c, q) { mb.varrer(secao(c), q); }

  // ─────────────────────────── [150ª rodada] GRAVAÇÃO DE PEÇAS ("Desligar roteamento") ───────────────────────────
  /* Pedido: "Pra todos os sistemas de roteamento implementados, deve haver uma opção para que deixe de ser um sistema roteado, ou seja, uma vez que
   * esteja já montado e se desligar o roteamento, ficam como peças postas do cenário (como se tivessem sido colocadas uma a uma)."
   * Cada construtor de peça chamado PELA ROTA (nível 0 — chamadas internas de uma peça dentro de outra não contam) é registrado como uma RECEITA
   * { f: nome, a: [argumentos depois do MeshBuilder] }. A receita é reproduzida depois (`reproduzir`) com o mesmo construtor e os mesmos
   * argumentos, então a peça solta é EXATAMENTE a peça que a rota tinha montado (mesmas medidas, mesmos recortes, mesma posição relativa).
   * O estado é compartilhado com ct-tubos.js (eletrodutos/tubulações gravam no mesmo lugar). */
  const GRAV = { lista: null, prof: 0, fns: {} };
  function gravavel(nome, fn) {
    GRAV.fns[nome] = fn;
    const w = function (mb, ...resto) {
      const gravar = GRAV.lista && GRAV.prof === 0 && mb && !(mb instanceof K.MeshBuilderNulo);
      GRAV.prof++;
      try { return fn.call(this, mb, ...resto); } finally { GRAV.prof--; if (gravar) GRAV.lista.push({ f: nome, a: resto }); }
    };
    w._cru = fn;
    return w;
  }
  /** Executa `exec()` gravando as peças construídas; devolve a lista de receitas (argumentos ainda como objetos vivos). */
  function gravar(exec) {
    const ant = GRAV.lista; GRAV.lista = [];
    try { exec(); return GRAV.lista; } finally { GRAV.lista = ant; }
  }
  /** Reproduz UMA receita num MeshBuilder (sem gravar). */
  function reproduzir(mb, f, args) {
    const fn = GRAV.fns[f]; if (!fn) throw new Error('peça desconhecida: ' + f);
    const ant = GRAV.lista; GRAV.lista = null;
    try { return fn(mb, ...args); } finally { GRAV.lista = ant; }
  }

  const API = {
    secao, abrir, chavesMat, raioLateral, raioVertical, quadro, placa,
    reta, curva, curvaH, curvaV, inversao, torcao, juncaoV, juncaoVMedidas, teH, teHMedidas, teV, reducao, desvio, juncao, terminal, emenda, emendaI, emendaPlana, caixa, saida, flange, caixaTomada, sapata, gancho, tampa, divisor,
    vergalhao, chumbador, supSuspensao, supTrapezio, supMaoFrancesa, supBalanco, supOmega, supVertical, supPedestal, varrerSecao,
    construirAvulsa, materiais, materiaisBase,
    gravavel, gravar, reproduzir, _grav: GRAV,
  };
  // construtores chamados pelas ROTAS (InfrastructureRoute / SupportPlanner): embrulhados para a gravação (sem custo quando não há gravação)
  ['reta', 'curva', 'curvaH', 'curvaV', 'inversao', 'torcao', 'juncaoV', 'teH', 'teV', 'reducao', 'desvio', 'juncao', 'terminal', 'emenda', 'emendaI', 'emendaPlana', 'caixa', 'saida', 'flange',
    'caixaTomada', 'sapata', 'gancho', 'tampa', 'divisor', 'vergalhao', 'chumbador', 'supSuspensao', 'supTrapezio', 'supMaoFrancesa', 'supBalanco', 'supOmega', 'supVertical', 'supPedestal', 'varrerSecao', 'placa']
    .forEach((k) => { API[k] = gravavel(k, API[k]); });
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CTPieces = API;
})(typeof window !== 'undefined' ? window : globalThis);
