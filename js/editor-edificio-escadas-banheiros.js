/* =====================================================================================================================
 * js/editor-edificio-escadas-banheiros.js — [339ª] ESCADAS, RAMPAS, BANHEIROS E ÁGUA/ESGOTO DO EDITOR DE PRÉDIOS (window.EdificioEB339).
 * Chamado por js/editor-edificio-if.js (gerar) com um contexto { p, obj, parede, cam, P, Pinv, A, uid, out, H, laje, esp, L, W, nA, nomeNivel,
 * hid, avisos }; tudo em coordenadas locais do prédio (u ao longo do comprimento, v na largura, v = 0 na fachada A).
 *
 * Pedido (verbatim, 339ª): "Sobre as limitações da última rodada, o editor deve poder gerar escadas e banheiros. Sobre os banheiros, deve ter
 * vários tipos de configurações e todo o sistema de água e esgoto deve poder ser controlável. Deve ser possível definir se é banheiro feminino
 * o masculino, com pequeno cartaz na parede do lado da entrada ou na porta. Deve ser possível definir se vai ter box com chuveiro em vez de
 * vaso sanitário naquela parte, se vai ter armários e bancos (centrais ou encostados na parede) para que as pessoas aguardem. Sobre as escadas,
 * deve ter vários tipos de configurações. Alguma delas deve ser como na aba 'escadas' e na aba 'rampa' do mapa que te enviei. Deve ser
 * possível definir a quantidade de lances. No mapa que te enviei, tem dois lances (um para cada lado)."
 *
 * ESCADAS (st.esc): dentro do prédio, num vão marcado como "🪜 Escada" em dois andares seguidos (o de baixo sobe, o de cima recebe a chegada;
 * a laje desse vão é recortada), e/ou num bloco externo junto da ponta esquerda/direita, na linha do corredor (a porta da ponta vira saída).
 *   • 🏫 Como no IF (aba escadas) — as peças da aba "escadas" do IF-mapa (js/editor-edificio-modelos-if.js), uma cópia por andar.
 *   • ↩️ Vai e volta (U) — N lances por andar, alternando de lado, com patamar na largura toda a cada virada (o IF tem 2: um para cada lado).
 *   • ⬆️ Reta — N lances em linha com patamares entre eles; cada andar sobe no sentido contrário, por cima do anterior (pé-direito livre = H).
 *   • ↪️ Em L / quadrada — vira 90° a cada lance, com patamar no canto (2 lances = L; 4 = quadrada em volta do poço).
 *   • ♿ Rampa como no IF (aba rampa) e ♿ Rampa vai e volta (N lances, inclinação em %; NBR 9050: até 8,33 %).
 *   Degraus: espelho ≤ 18 cm e pisada (padrão 30 cm, como no IF: 11 degraus de 17 × 30 cm por lance); guarda-corpo/corrimão por dentro.
 * BANHEIROS (st.banh): vãos marcados como "🚺 Banheiro feminino" ou "🚹 Banheiro masculino". Disposição (cabines na fachada, na parede do
 * fundo ou dos dois lados), número de cabines, cabine PCD, BOX COM CHUVEIRO no lugar do vaso (quantos e de que lado: fundo ou entrada; TS,
 * vidro ou cortina), tipo de vaso, mictórios (louça ou coletivo), lavatórios (bancada com cubas ou suspensos), armários (roupeiros) e bancos
 * centrais ou encostados na parede, placa na parede ao lado da entrada e/ou na porta, acessórios, piso lajotado e acionamento (manual/sensor).
 * ÁGUA E ESGOTO (st.hid): cada peça tem o seu ramal (DN da peça) até o coletor DN 100 junto da fachada; no térreo o coletor é enterrado e sai
 * para uma caixa de inspeção do lado de fora; nos andares de cima corre sob a laje até o TUBO DE QUEDA no canto do banheiro (com ventilação
 * acima do telhado); as caixas se ligam ao destino (rede pública, fossa + filtro ou biodigestor) com 1 % de declividade. Água: reservatório na
 * cobertura, prumada com registro e ramais junto do teto. Tudo nas camadas da pasta "hidráulica" e com os tipos do app (esgoto_tubo,
 * caixa_inspecao, tubo-agua, reservatorio-agua…), então funciona com o resto do sistema (🚽 Esgoto, ligações das peças).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const r6 = (v) => +(+v).toFixed(6), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const ESC_TIPOS = [['if', '🏫 Como no IF (aba escadas): 2 lances em U, patamar com vigas e paredes, guarda-corpo amarelo'], ['u', '↩️ Vai e volta (U): N lances, um para cada lado'], ['reta', '⬆️ Reta: N lances em linha com patamares'], ['l', '↪️ Em L / quadrada: vira 90° a cada lance'], ['rampa_if', '♿ Rampa como no IF (aba rampa)'], ['rampa', '♿ Rampa vai e volta (N lances, inclinação)']];
  const ESC_PADRAO = { tipo: 'u', lances: 2, largura: 1.3, pisada: 0.3, espelho: 0.18, patamar: 1.3, inclinacao: 8.33, corrimao: true, corGC: '#f2c200', bocel: true, externa: 'nenhuma' };
  const BANH_PADRAO = { layout: 'fachada', cabines: 0, pcd: true, chuveiros: 0, chuvLado: 'fundo', chuvTipo: 'ts_chuveiro', vaso: 'vaso_valvula', mictorios: 'louca', lavatorio: 'bancada', armarios: 'nenhum', bancos: 'nenhum', placa: 'parede', corTS: 'azul', acionamento: 'manual', acessorios: true, piso: true };
  const HID_PADRAO = { esgoto: true, destino: 'rede_publica', material: 'pvc', ventilacao: true, agua: true, reservatorio: 'polietileno_1000', ramal: 'pvc25' };
  const GC = (cor, len, dz) => ({ cor, guardaCorpo: { formato: 'livre', desnivel: 0, espacamentoPostes: 1.31, perfil: 'redondo', espessura: 0.05, barras: 1, material: 'aluminio', modelo: 'amarelo', entradaPiso: true, entradaPisoCm: 10, chapaSolda: false, chapaCurva: false, projecaoMinCm: 0, postesAuto: false, postesModo: 'manual', semPostes: [], pontos: [[r6(-len / 2), 0, 0], [r6(len / 2), 0, r6(dz)]], ref: { l: r6(len), d: 0.3 } } });

  /* ═════════════════════════ planejamento de um andar de escada num retângulo (s ao longo do comprimento, t na largura) ═════════════════════════ */
  function plano(tipo, c, Ls, Lt, H, k, opt) {
    const N = cl(Math.round(c.lances || 2), 1, 8), out = { lances: [], pat: [], gc: [], ini: null, avisos: [] }, rampa = tipo === 'rampa';
    const rise = H / N, nDeg = Math.max(2, Math.ceil(rise / cl(c.espelho || 0.18, 0.12, 0.2) - 1e-9));
    let run = rampa ? rise / (cl(c.inclinacao || 8.33, 2, 20) / 100) : nDeg * cl(c.pisada || 0.3, 0.24, 0.36);
    const lanceDe = (s0, s1, t0, t1, dir, z0, eixo) => out.lances.push({ s0, s1, t0, t1, dir, eixo: eixo || 's', z0, rise, nDeg });
    const zb = opt.zb || 0, espP = 0.15, chegada = (i) => (i === N - 1 ? opt.laje : espP);
    if (tipo === 'u' || rampa) {
      const lw = Math.min(c.largura, Lt / 2); let pd = Math.max(lw, c.patamar || 1.2);
      if (run + 2 * pd > Ls) { pd = Math.max(0.9, (Ls - run) / 2); if (run + 2 * pd > Ls) { run = Ls - 2 * pd; out.avisos.push('lance mais curto que o necessário (' + (rampa ? 'rampa mais inclinada' : 'pisada de ' + Math.round(run / nDeg * 100) + ' cm') + ')'); } }
      const sA = (Ls - run - 2 * pd) / 2, z0n = [0, sA + pd], z1n = [sA + pd + run, Ls], sL = sA + pd;
      for (let i = 0; i < N; i++) {
        const g = k * N + i, st = g % 2, sg = st ? -1 : 1, t0 = st ? Lt - lw : 0, z0 = zb + i * rise;
        lanceDe(sL, sL + run, t0, t0 + lw, sg > 0 ? '+s' : '-s', z0);
        if (c.corrimao && Lt > lw * 2 + 0.02) { const tc = st ? Lt - lw : lw; out.gc.push(sg > 0 ? [[sL, tc, z0], [sL + run, tc, z0 + rise]] : [[sL + run, tc, z0], [sL, tc, z0 + rise]]); }
        const zn = sg > 0 ? z1n : z0n; out.pat.push({ s0: zn[0], s1: zn[1], t0: 0, t1: Lt, top: z0 + rise, esp: chegada(i) });
      }
      const st0 = (k * N) % 2; out.ini = [(st0 ? (z1n[0] + z1n[1]) : (z0n[0] + z0n[1])) / 2, Lt / 2];
    } else if (tipo === 'reta') {
      const lw = Math.min(c.largura, Lt); let pd = Math.max(lw, c.patamar || 1.2), tot = N * run + (N - 1) * pd;
      if (tot + 1.8 > Ls) { pd = 0.9; tot = N * run + (N - 1) * pd; if (tot + 1.8 > Ls) { run = Math.max(0.5, (Ls - 1.8 - (N - 1) * pd) / N); tot = N * run + (N - 1) * pd; out.avisos.push('escada reta não cabe: lances encurtados (pisada de ' + Math.round(run / nDeg * 100) + ' cm)'); } }
      const free = Ls - tot, sg = k % 2 ? -1 : 1, S = (s) => (sg > 0 ? s : Ls - s);
      let cur = free / 2;
      for (let i = 0; i < N; i++) {
        const z0 = zb + i * rise, a = S(cur), b = S(cur + run);
        lanceDe(Math.min(a, b), Math.max(a, b), 0, lw, sg > 0 ? '+s' : '-s', z0);
        if (c.corrimao && Lt > lw + 0.05) out.gc.push([[a, lw, z0], [b, lw, z0 + rise]]);
        cur += run;
        if (i < N - 1) { const p0 = S(cur), p1 = S(cur + pd); out.pat.push({ s0: Math.min(p0, p1), s1: Math.max(p0, p1), t0: 0, t1: lw, top: z0 + rise, esp: espP }); cur += pd; }
      }
      const e0 = S(Ls - free / 2), e1 = S(Ls); out.pat.push({ s0: Math.min(e0, e1), s1: Math.max(e0, e1), t0: 0, t1: Lt, top: zb + H, esp: opt.laje });
      if (opt.passarela && sg > 0 && Lt > lw + 0.5) out.pat.push({ s0: 0, s1: Ls - free / 2, t0: lw + 0.02, t1: Lt, top: zb + H, esp: opt.laje, passarela: true });
      out.ini = [sg > 0 ? free / 4 : Ls - free / 4, lw / 2];
    } else {   /* 'l' — em volta do poço, um lado por lance */
      const lw = Math.min(c.largura, Ls / 2.5, Lt / 2.5), fr = [Ls - 2 * lw, Lt - 2 * lw];
      for (let i = 0; i < N; i++) {
        const g = k * N + i, j = g % 4, z0 = zb + i * rise, top = z0 + rise, f = fr[j % 2]; let rj = run;
        if (rj > f) { rj = f; if (!out._av) { out._av = 1; out.avisos.push('escada em L: lados curtos para o lance (pisada de ' + Math.round(rj / nDeg * 100) + ' cm)'); } }
        if (j === 0) { lanceDe(lw, lw + rj, 0, lw, '+s', z0); out.pat.push({ s0: lw + rj, s1: Ls, t0: 0, t1: lw, top, esp: chegada(i) }); if (c.corrimao) out.gc.push([[lw, lw, z0], [lw + rj, lw, top]]); }
        else if (j === 1) { lanceDe(Ls - lw, Ls, lw, lw + rj, '+t', z0, 't'); out.pat.push({ s0: Ls - lw, s1: Ls, t0: lw + rj, t1: Lt, top, esp: chegada(i) }); if (c.corrimao) out.gc.push([[Ls - lw, lw, z0], [Ls - lw, lw + rj, top]]); }
        else if (j === 2) { lanceDe(Ls - lw - rj, Ls - lw, Lt - lw, Lt, '-s', z0); out.pat.push({ s0: 0, s1: Ls - lw - rj, t0: Lt - lw, t1: Lt, top, esp: chegada(i) }); if (c.corrimao) out.gc.push([[Ls - lw, Lt - lw, z0], [Ls - lw - rj, Lt - lw, top]]); }
        else { lanceDe(0, lw, Lt - lw - rj, Lt - lw, '-t', z0, 't'); out.pat.push({ s0: 0, s1: lw, t0: 0, t1: Lt - lw - rj, top, esp: chegada(i) }); if (c.corrimao) out.gc.push([[lw, Lt - lw, z0], [lw, Lt - lw - rj, top]]); }
      }
      const j0 = (k * N) % 4; out.ini = [[lw / 2, lw / 2], [Ls - lw / 2, lw / 2], [Ls - lw / 2, Lt - lw / 2], [lw / 2, Lt - lw / 2]][j0];
    }
    return out;
  }
  /** referencial: origem o=[u,v], es/et = vetores unitários (eixos alinhados ao prédio) */
  const frame = (o, es, et) => ({ o, es, et, P2: (s, t) => [o[0] + s * es[0] + t * et[0], o[1] + s * es[1] + t * et[1]] });
  function desenharPlano(ctx, F, pl, lay, opt) {
    const c = ctx.p.esc, rampa = opt.rampa, ifs = opt.estiloIF;
    pl.lances.forEach((l) => {
      const ax = l.eixo === 't' ? F.et : F.es, sg = l.dir[0] === '-' ? -1 : 1, du = ax[0] * sg, dv = ax[1] * sg, ang = Math.atan2(-du, dv);
      const a = F.P2(l.s0, l.t0), b = F.P2(l.s1, l.t1), uc = (a[0] + b[0]) / 2, vc = (a[1] + b[1]) / 2;
      const comp = l.eixo === 't' ? Math.abs(l.t1 - l.t0) : Math.abs(l.s1 - l.s0), larg = l.eixo === 't' ? Math.abs(l.s1 - l.s0) : Math.abs(l.t1 - l.t0);
      if (rampa) ctx.obj(lay.esc, 'rampa', uc, vc, larg, comp, l.rise, l.z0, ang, { nome: 'Rampa', cor: '#9c9d98', semY0: true, rampa: { grpOrdem: ['h', 'c'], guia: false, corrimao: c.corrimao ? 'duplo' : 'nenhum', vigasL: [], vigasT: [], pilaresL: [], recortes: [], espessura: 0.17, pontas: 'cortar' } });
      else ctx.obj(lay.esc, 'escada', uc, vc, larg, comp, l.rise, l.z0, ang, { nome: 'Escada (' + l.nDeg + ' degraus)', cor: '#8a92a3', escadaModelo: 'padrao', escadaDegraus: l.nDeg, alturaEscada: r6(l.rise), escadaBaixo: 'intradorso', escadaEspessura: 0.15, escadaBocel: !!(c.bocel || ifs), escadaPatamar: { ativo: false }, escadaSeta2D: false, ...(ifs ? { escadaAcab: { lados: 'lavado', cima: 'lavado', baixo: 'lavado', bocel: 'granilite' } } : {}) });
    });
    pl.pat.forEach((q) => {
      const a = F.P2(q.s0, q.t0), b = F.P2(q.s1, q.t1), w = Math.abs(b[0] - a[0]), d = Math.abs(b[1] - a[1]); if (w < 0.05 || d < 0.05) return;
      ctx.obj(lay.pat, 'piso', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, d, q.esp, q.top - q.esp, 0, { nome: q.passarela ? 'Passarela' : 'Patamar', cor: '#b0b0b0', padrao: ifs ? 'granilite' : undefined, acabamento: 'liso' });
    });
    if (lay.gc) pl.gc.forEach(([p0, p1]) => {
      const a = F.P2(p0[0], p0[1]), b = F.P2(p1[0], p1[1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.2) return;
      ctx.obj(lay.gc, 'guarda-corpo', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, 0.3, 0.92, p0[2], Math.atan2(b[1] - a[1], b[0] - a[0]), Object.assign({ nome: 'Guarda-corpo' }, GC(ifs ? '#f2c200' : (c.corGC || '#f2c200'), len, p1[2] - p0[2])));
    });
  }
  /** retângulo do vão → referencial com s no lado maior */
  function frameDoRet(R) { const du = R.u1 - R.u0, dv = R.v1 - R.v0; return du >= dv ? { F: frame([R.u0, R.v0], [1, 0], [0, 1]), Ls: du, Lt: dv } : { F: frame([R.u0, R.v0], [0, 1], [1, 0]), Ls: dv, Lt: du }; }
  const tipoInterno = (t) => (t === 'if' ? 'u' : t === 'rampa_if' ? 'rampa' : t);
  /** u da porta da escada no andar k (meio da zona de saída), para a porta do corredor cair no patamar certo */
  function portaEscadaU(ctx, R, k) { const { F, Ls, Lt } = frameDoRet(R), pl = plano(tipoInterno(ctx.p.esc.tipo), ctx.p.esc, Ls, Lt, ctx.H, k, { laje: ctx.laje }); return F.P2(pl.ini[0], pl.ini[1])[0]; }
  function escadaInterna(ctx, R, k) {
    const g = ctx.nomeNivel(k), tipo = tipoInterno(ctx.p.esc.tipo), { F, Ls, Lt } = frameDoRet(R);
    const pl = plano(tipo, ctx.p.esc, Ls, Lt, ctx.H, k, { laje: ctx.laje, zb: k * ctx.H });
    const lay = { esc: ctx.cam(g, tipo === 'rampa' ? 'rampa' : 'escadas'), pat: ctx.cam(g, 'escadas (patamares)'), gc: ctx.p.esc.corrimao ? ctx.cam(g, 'escadas (corrimão)') : null };
    desenharPlano(ctx, F, pl, lay, { rampa: tipo === 'rampa', estiloIF: ctx.p.esc.tipo === 'if' });
    pl.avisos.forEach((a) => ctx.avisos.push(g + ': ' + a));
  }

  /* ═════════════════════════ escada/rampa externa ═════════════════════════ */
  function instanciarModelo(ctx, aba, lado, grupoBase) {
    const M = window.EdificioModelosIF339 && window.EdificioModelosIF339[aba]; if (!M) { ctx.avisos.push('modelo "' + aba + '" do IF indisponível'); return; }
    const f = ctx.H / M.H0, a0 = ctx.p.and[0], vc = a0.corrA + a0.corrL / 2, esq = lado === 'esquerda', rot = esq ? 0 : Math.PI;
    const pos = (x, y) => (esq ? [-ctx.esp / 2 + x, vc + y] : [ctx.L + ctx.esp / 2 - x, vc - y]);
    const nCop = Math.max(1, ctx.nA - 1), COB = /^(abóbodas de berço|Cúpula de fechamento|Estrutura\/Estr\. vigas)$/, PIL = /pilares$/;
    for (let k = 0; k < nCop; k++) {
      const zk = k * ctx.H;
      M.itens.forEach((it) => {
        const ehPil = PIL.test(it.cam), ehCob = COB.test(it.cam);
        if ((ehPil || it.cam === 'canteiro') && k > 0) return; if (ehCob && k !== nCop - 1) return;
        const partes = it.cam.split('/'), nome = partes.pop(), grupo = [grupoBase].concat(partes).join('/'), lay = ctx.cam(grupo, nome), d = JSON.parse(JSON.stringify(it.o));
        if (it.col === 'walls') {
          const a = pos(d.x1, d.y1), b = pos(d.x2, d.y2), A = ctx.P(a[0], a[1]), B = ctx.P(b[0], b[1]);
          ctx.out.walls.push(Object.assign(d, { id: ctx.uid('wall'), x1: A[0], y1: A[1], x2: B[0], y2: B[1], height: r6(d.height * f), elevacaoBase: r6(zk + (+d.elevacaoBase || 0) * f), layerId: lay, piso: 0, components: [] }));
          return;
        }
        const q = pos(d.x, d.y), m = ctx.P(q[0], q[1]);
        let elev = zk + (+d.elevacao || 0) * f;
        if (d.tipo === 'escada' || d.tipo === 'rampa') { d.altura = r6(d.altura * f); if (d.alturaEscada) d.alturaEscada = r6(d.alturaEscada * f); if (d.tipo === 'escada' && d.altura / (d.escadaDegraus || 11) > 0.185) d.escadaDegraus = Math.ceil(d.altura / 0.18); }
        if (d.tipo === 'guarda-corpo' && d.guardaCorpo && Array.isArray(d.guardaCorpo.pontos)) { d.guardaCorpo.pontos = d.guardaCorpo.pontos.map((p) => [p[0], p[1], r6((p[2] || 0) * f)]); d.guardaCorpo.pisoAteCm = 40; }   /* o poste não sobe até a laje/escada do andar de cima */
        if (ehPil) { d.altura = r6(Math.max(ctx.H, (nCop - 1) * ctx.H + d.altura * f)); elev = 0; }
        if (ehCob) elev = zk + (+d.elevacao || 0) * f;
        ctx.out.objects.push(Object.assign(d, { id: ctx.uid('obj'), x: m[0], y: m[1], angulo: r6(ctx.A((d.angulo || 0) + rot)), elevacao: r6(elev), layerId: lay, piso: 0, itemIds: [], components: [] }));
      });
    }
  }
  function escadaExterna(ctx) {
    const c = ctx.p.esc, lados = c.externa === 'ambas' ? ['esquerda', 'direita'] : (c.externa === 'esquerda' || c.externa === 'direita') ? [c.externa] : [];
    if (!lados.length || ctx.nA < 2) { if (lados.length) ctx.avisos.push('escada externa: o prédio precisa de 2 andares ou mais'); return; }
    lados.forEach((lado) => {
      const base = (c.tipo === 'rampa' || c.tipo === 'rampa_if' ? 'rampa' : 'escadas') + (lados.length > 1 ? ' (' + lado + ')' : '');
      if (c.tipo === 'if' || c.tipo === 'rampa_if') { instanciarModelo(ctx, c.tipo === 'if' ? 'escadas' : 'rampa', lado, base); return; }
      const a0 = ctx.p.and[0], vc = a0.corrA + a0.corrL / 2, N = cl(Math.round(c.lances || 2), 1, 8), rise = ctx.H / N, nDeg = Math.max(2, Math.ceil(rise / (c.espelho || 0.18) - 1e-9));
      const run = c.tipo === 'rampa' ? rise / ((c.inclinacao || 8.33) / 100) : nDeg * (c.pisada || 0.3), lw = c.largura, pd = Math.max(lw, c.patamar || 1.2);
      let Ls, Lt;
      if (c.tipo === 'reta') { Ls = N * run + (N - 1) * pd + 2.4; Lt = 2 * lw + 0.05; }
      else if (c.tipo === 'l') { Ls = run + 2 * lw; Lt = Ls; }
      else { Ls = run + 2 * pd; Lt = 2 * lw + 0.1; }
      const esq = lado === 'esquerda', F = frame([esq ? -ctx.esp / 2 : ctx.L + ctx.esp / 2, vc - Lt / 2], [esq ? -1 : 1, 0], [0, 1]);
      const lay = { esc: ctx.cam(base, c.tipo === 'rampa' ? 'rampa' : 'escadas'), pat: ctx.cam(base, 'patamares'), gc: c.corrimao ? ctx.cam(base, 'corrimão') : null }, lPil = ctx.cam(base, 'pilares');
      for (let k = 0; k < ctx.nA - 1; k++) { const pl = plano(c.tipo, c, Ls, Lt, ctx.H, k, { laje: 0.15, zb: k * ctx.H, passarela: true }); desenharPlano(ctx, F, pl, lay, { rampa: c.tipo === 'rampa' }); pl.avisos.forEach((a) => ctx.avisos.push('escada externa (' + lado + '): ' + a)); }
      [[0.15, 0.15], [Ls - 0.15, 0.15], [0.15, Lt - 0.15], [Ls - 0.15, Lt - 0.15]].forEach(([s, t]) => { const q = F.P2(s, t); ctx.obj(lPil, 'pilar', q[0], q[1], 0.25, 0.25, (ctx.nA - 1) * ctx.H, 0, 0, { nome: 'Pilar (escada externa)', cor: '#9aa4b2' }); });
    });
  }

  /* ═════════════════════════ banheiros ═════════════════════════ */
  const BSS = () => window.BathroomSanitarySystem;
  const dimSanit = (tipo) => { const c = BSS() && BSS().CAT[tipo]; return c ? { w: c.w, d: c.d, h: c.h, y0: c.y0 || 0 } : { w: 0.4, d: 0.5, h: 0.5, y0: 0 }; };
  /** b: { sexo 'f'|'m', k, z, u1, u2 (faces internas), vF, vC (faces internas da fachada e do corredor), vPar (eixo da parede do corredor), sgn (fachada → corredor), portaU, portaL } */
  function banheiro(ctx, b) {
    const c = Object.assign({}, BANH_PADRAO, ctx.p.banh || {}), g = ctx.nomeNivel(b.k), z = b.z, sgn = b.sgn;
    const lL = ctx.cam(g, 'banheiros (louças)'), lCab = ctx.cam(g, 'banheiros (cabines)'), lAc = c.acessorios ? ctx.cam(g, 'banheiros (acessórios)') : null;
    const lMob = (c.armarios !== 'nenhum' || c.bancos !== 'nenhum') ? ctx.cam(g, 'banheiros (armários e bancos)') : null, lPl = c.placa !== 'nenhuma' ? ctx.cam(g, 'banheiros (placas)') : null, lPi = c.piso ? ctx.cam(g, 'banheiros (piso)') : null;
    const near = Math.abs(b.portaU - b.u2) < Math.abs(b.portaU - b.u1) ? b.u2 : b.u1, far = near === b.u2 ? b.u1 : b.u2, nF = Math.sign(near - far) || 1;
    const vMin = Math.min(b.vF, b.vC), vMax = Math.max(b.vF, b.vC), comp = Math.abs(b.u2 - b.u1), prof = vMax - vMin;
    const pecas = [], sanit = { acionamento: c.acionamento, nivel: r6(z) /* [340ª] cota do piso do andar: o sistema de esgoto liga a peça a partir dela */ };
    /* paredes: eixo ('u' = corre ao longo de u, numa linha v fixa) e normal para dentro */
    const PAR = { F: { ax: 'u', c: b.vF, n: sgn }, C: { ax: 'u', c: b.vC, n: -sgn }, Fd: { ax: 'v', c: far, n: nF }, Pt: { ax: 'v', c: near, n: -nF } };
    const pos = (w, s, d) => (w.ax === 'u' ? [s, w.c + w.n * d] : [w.c + w.n * d, s]);
    const angDe = (w) => (w.ax === 'u' ? Math.atan2(0, w.n) : Math.atan2(-w.n, 0));
    const put = (lay, tipo, w, s, d, larg, pf, alt, elev, extra) => { const q = pos(w, s, d), o = ctx.obj(lay, tipo, q[0], q[1], larg, pf, alt, elev, angDe(w), extra || {}); if (BSS() && BSS().CAT[tipo] && BSS().CAT[tipo].esgoto) pecas.push(o); return o; };
    const S = (w, x) => x;   /* coordenada ao longo da parede */
    void S;
    /* ── cabines (vaso / PCD / box com chuveiro) numa parede, a partir de uma ponta ── */
    const cabinesEm = (w, a0, a1, dirS) => {
      const len = Math.abs(a1 - a0), wC = 0.9, pcd = c.pcd && len >= 1.6 + wC ? 1 : 0;
      let n = Math.floor((len - (pcd ? 1.6 : 0) + 0.01) / wC); if (c.cabines > 0) n = Math.min(n, c.cabines); n = Math.max(0, n);
      const tot = n + pcd, nCh = c.chuveiros < 0 ? n : Math.min(n, c.chuveiros || 0);
      let acc = 0, dMax = 0, ant = null;
      for (let i = 0; i < tot; i++) {
        const ehPcd = pcd && i === tot - 1, idx = i, ch = !ehPcd && (c.chuvLado === 'entrada' ? idx >= n - nCh : idx < nCh), wi = ehPcd ? 1.6 : wC;
        const D = ehPcd ? 1.7 : ch ? (c.chuvTipo === 'vidro_correr' ? 0.9 : 1.0) : 1.5, s = a0 + dirS * (acc + wi / 2); acc += wi; dMax = Math.max(dMax, D);
        const ang = angDe(w), lx = [Math.cos(ang), Math.sin(ang)], dirAnt = w.ax === 'u' ? [-dirS, 0] : [0, -dirS], antLado = lx[0] * dirAnt[0] + lx[1] * dirAnt[1] > 0 ? 'dir' : 'esq';
        const cab = { esq: true, dir: true, abre: 'direita' }; if (ant) cab[antLado] = false;
        put(lCab, 'cabine-sanitaria', w, s, D / 2, wi, D, 1.95, z, { modelo: ehPcd ? 'ts_pcd' : ch ? c.chuvTipo : 'ts_vaso', nome: ehPcd ? 'Cabine PCD' : ch ? 'Box do chuveiro' : 'Cabine', cabine339: cab, cor: '' });
        ant = true;
        if (ch) {
          put(lL, 'chuveiro-eletrico', w, s, 0.2, 0.2, 0.4, 2.15, z, { modelo: 'eletrico', nome: 'Chuveiro' });
          put(lL, 'ralo_sifonado', w, s, D / 2, 0.15, 0.15, 0.01, z, { nome: 'Ralo do box', sanit });
        } else {
          const dv = dimSanit(c.vaso); put(lL, c.vaso, w, s, dv.d / 2, dv.w, dv.d, dv.h, z + (dv.y0 || 0), { nome: 'Vaso sanitário', sanit: Object.assign({}, sanit, { divisoria: false }) });
          if (lAc) { const dp = dimSanit('suporte_papel_higienico'); put(lAc, 'suporte_papel_higienico', w, s + dirS * (wi / 2 - 0.2), dp.d / 2, dp.w, dp.d, dp.h, z + dp.y0, { nome: 'Papel higiênico' }); }
          if (ehPcd) { const db = dimSanit('barra_apoio'); put(lL, 'barra_apoio', w, s - dirS * 0.1, db.d / 2, 0.8, db.d, db.h, z + db.y0, { largura: 0.8, nome: 'Barra de apoio (PCD)' }); }
        }
      }
      return { dMax, usado: acc, n: tot };
    };
    /* ── lavatórios e mictórios ao longo de uma parede (de a0 para a1) ── */
    const lavatoriosEm = (w, a0, a1) => {
      const len = Math.abs(a1 - a0), dir = Math.sign(a1 - a0) || 1; if (len < 0.8) return 0;
      if (c.lavatorio === 'bancada') {
        const L = Math.min(len - 0.1, Math.max(0.8, Math.min(3.6, len * 0.75))), cubas = cl(Math.round(L / 0.6), 1, 6), s = a0 + dir * (L / 2 + 0.05), db = dimSanit('bancada_cubas');
        put(lL, 'bancada_cubas', w, s, db.d / 2, L, db.d, db.h, z + db.y0, { largura: r6(L), nome: 'Bancada (' + cubas + ' cubas)', sanit: Object.assign({}, sanit, { cubas }) });
        if (lAc) {
          put(lAc, 'espelho_banheiro', w, s, 0.02, L, 0.035, 0.6, z + 1.05, { largura: r6(L), nome: 'Espelho' });
          const ds = dimSanit('dispenser_sabonete'); [-1, 1].forEach((sd) => put(lAc, 'dispenser_sabonete', w, s + sd * (L / 2 - 0.08), ds.d / 2, ds.w, ds.d, ds.h, z + 1.7, { nome: 'Saboneteira' }));
          if (len - L > 0.6) { const dt = dimSanit('dispenser_papel_toalha'), sl = a0 + dir * (L + 0.4); put(lAc, 'dispenser_papel_toalha', w, sl, dt.d / 2, dt.w, dt.d, dt.h, z + dt.y0, { nome: 'Papel toalha' }); put(lAc, 'lixeira_pedal', w, sl, 0.2, 0.3, 0.3, 0.36, z, { nome: 'Lixeira' }); }
        }
        return L + (len - L > 0.6 ? 0.8 : 0.1);
      }
      const n = cl(Math.floor(len / 0.8), 1, 6), dl = dimSanit('lavatorio_suspenso');
      for (let i = 0; i < n; i++) { const s = a0 + dir * (0.4 + i * 0.8); put(lL, 'lavatorio_suspenso', w, s, dl.d / 2, dl.w, dl.d, dl.h, z + dl.y0, { nome: 'Lavatório', sanit }); if (lAc) put(lAc, 'espelho_banheiro', w, s, 0.02, 0.6, 0.035, 0.8, z + 1.1, { largura: 0.6, altura: 0.8, nome: 'Espelho' }); }
      return n * 0.8;
    };
    const mictoriosEm = (w, a0, a1) => {
      if (b.sexo !== 'm' || c.mictorios === 'nenhum') return 0; const len = Math.abs(a1 - a0), dir = Math.sign(a1 - a0) || 1; if (len < 0.8) return 0;
      if (c.mictorios === 'coletivo') { const L = Math.min(2.5, len - 0.2), dm = dimSanit('mictorio_coletivo'); put(lL, 'mictorio_coletivo', w, a0 + dir * (L / 2 + 0.1), dm.d / 2, L, dm.d, dm.h, z + dm.y0, { largura: r6(L), nome: 'Mictório coletivo', sanit }); return L + 0.2; }
      const n = cl(Math.floor(len / 0.75), 1, 6), dm = dimSanit('mictorio_louca');
      for (let i = 0; i < n; i++) put(lL, 'mictorio_louca', w, a0 + dir * (0.375 + i * 0.75), dm.d / 2, dm.w, dm.d, dm.h, z + dm.y0, { nome: 'Mictório', sanit: Object.assign({}, sanit, { divisoria: true }) });
      return n * 0.75;
    };
    /* ── disposição ── */
    const folgaPorta = b.portaL / 2 + 0.45, uPortaLim = b.portaU - nF * folgaPorta;   /* nada encostado na parede do corredor perto da porta */
    let dF = 0, dC = 0, livres = [];
    const vIn = (w, d) => w.c + w.n * d;
    if (c.layout === 'lateral') {
      const r = cabinesEm(PAR.Fd, b.vF + sgn * 0.02, b.vC, sgn); dF = 0;
      const uIni = far + nF * (r.dMax + 0.9);
      lavatoriosEm(PAR.F, near - nF * 0.1, uIni);
      const lm = mictoriosEm(PAR.C, uIni, uPortaLim); dC = lm ? 0.45 : 0;
      livres.push({ w: PAR.Pt, a0: b.vF + sgn * 0.7, a1: b.vC - sgn * 1.1 });
      if (!lm) livres.push({ w: PAR.C, a0: uIni, a1: uPortaLim });
    } else if (c.layout === 'dois_lados') {
      const r1 = cabinesEm(PAR.F, far, near, nF), r2 = cabinesEm(PAR.C, far, uPortaLim, nF); dF = r1.dMax; dC = r2.dMax;
      const a0 = vIn(PAR.F, r1.dMax + 0.15), a1 = vIn(PAR.C, Math.max(1.1, r2.dMax + 0.15));
      const ll = lavatoriosEm(PAR.Pt, a0, a1); const lm = mictoriosEm(PAR.Fd, vIn(PAR.F, r1.dMax + 0.1), vIn(PAR.C, r2.dMax + 0.1));
      if (!ll) livres.push({ w: PAR.Pt, a0, a1 }); if (!lm && b.sexo !== 'm') livres.push({ w: PAR.Fd, a0: vIn(PAR.F, r1.dMax + 0.1), a1: vIn(PAR.C, r2.dMax + 0.1) });
    } else {   /* 'fachada' */
      const r = cabinesEm(PAR.F, far, near, nF); dF = r.dMax;
      const lm = mictoriosEm(PAR.C, far + nF * 0.1, far + nF * Math.max(0.1, Math.abs(uPortaLim - far) * 0.45));
      const ll = lavatoriosEm(PAR.C, uPortaLim, far + nF * (lm + 0.15)); dC = (lm || ll) ? 0.55 : 0;
      livres.push({ w: PAR.Pt, a0: vIn(PAR.F, dF + 0.15), a1: vIn(PAR.C, 1.1) });
      livres.push({ w: PAR.Fd, a0: vIn(PAR.F, dF + 0.15), a1: vIn(PAR.C, dC + 0.15) });
    }
    /* ── armários e bancos ── */
    const aisle0 = vIn(PAR.F, dF), aisle1 = vIn(PAR.C, dC), aw = Math.abs(aisle1 - aisle0), vMid = (aisle0 + aisle1) / 2;
    const extU0 = far + nF * (c.layout === 'lateral' ? 2.6 : 0.9), extU1 = near - nF * 1.3, extLen = Math.abs(extU1 - extU0), uMid = (extU0 + extU1) / 2;
    const usarLivre = (larg, cb) => { for (const L of livres) { const len = Math.abs(L.a1 - L.a0); if (len >= larg) { const dir = Math.sign(L.a1 - L.a0) || 1; cb(L.w, L.a0 + dir * 0.05, dir, len - 0.1); L.a0 = L.a0 + dir * (larg + 0.1); return true; } } return false; };
    if (lMob) {
      let centralUsado = 0;
      if (c.armarios === 'central') {
        if (aw >= 0.84 + 2.2 && extLen >= 1.2) { const n = Math.max(1, Math.floor(extLen / 1.18)); for (let i = 0; i < n; i++) { const uu = uMid + (i - (n - 1) / 2) * 1.18; [1, -1].forEach((sd) => ctx.obj(lMob, 'armario', uu, vMid + sd * sgn * 0.21, 1.18, 0.42, 1.94, z, Math.atan2(0, sd * sgn), { modelo: 'vestiario8', nome: 'Roupeiro', cor: '#8f959c' })); } centralUsado = 0.84; }
        else ctx.avisos.push(g + ': banheiro estreito para armários centrais (corredor de ' + Math.round(aw * 100) / 100 + ' m) — foram para a parede');
      }
      if (c.armarios === 'parede' || (c.armarios === 'central' && !centralUsado)) {
        if (!usarLivre(1.2, (w, a0, dir, len) => { const n = Math.max(1, Math.min(3, Math.floor(len / 1.18))); for (let i = 0; i < n; i++) put(lMob, 'armario', w, a0 + dir * (0.59 + i * 1.18), 0.21, 1.18, 0.42, 1.94, z, { modelo: 'vestiario8', nome: 'Roupeiro', cor: '#8f959c' }); })) ctx.avisos.push(g + ': sem parede livre para os armários do banheiro');
      }
      if (c.bancos === 'central') {
        const need = centralUsado ? centralUsado / 2 + 0.75 + 0.2 : 0;
        if (aw >= (centralUsado ? 0.84 + 2 * 1.1 + 0.4 : 0.4 + 2 * 1.0) && extLen >= 1.0) { const L = Math.min(2.4, extLen); ctx.obj(lMob, 'banco-vestiario', uMid, vMid + (centralUsado ? sgn * need : 0), L, 0.4, 0.45, z, 0, { modelo: 'central', nome: 'Banco central' }); }
        else if (!usarLivre(1.0, (w, a0, dir, len) => put(lMob, 'banco-vestiario', w, a0 + dir * Math.min(1.5, len) / 2, 0.2, Math.min(1.5, len), 0.35, 0.45, z, { modelo: 'parede', nome: 'Banco' }))) ctx.avisos.push(g + ': sem espaço para o banco do banheiro');
      } else if (c.bancos === 'parede') {
        if (!usarLivre(0.9, (w, a0, dir, len) => put(lMob, 'banco-vestiario', w, a0 + dir * Math.min(1.5, len) / 2, 0.2, Math.min(1.5, len), 0.35, 0.45, z, { modelo: c.armarios !== 'nenhum' ? 'parede' : 'parede_cabideiro', nome: 'Banco (encostado)' }))) ctx.avisos.push(g + ': sem parede livre para o banco do banheiro');
      }
    }
    /* ── ralo do piso, placa e piso lajotado ── */
    put(lL, 'ralo_sifonado', PAR.F, (far + near) / 2, Math.max(dF + 0.5, prof / 2), 0.15, 0.15, 0.01, z, { nome: 'Ralo do piso', sanit });
    if (lPl) {
      const temCh = (c.chuveiros || 0) !== 0, mod = b.sexo === 'f' ? (temCh ? 'vestiario_f' : 'feminino') : (temCh ? 'vestiario_m' : 'masculino'), ang = Math.atan2(0, sgn);
      if (c.placa === 'parede' || c.placa === 'ambas') { const u = b.portaU + nF * (b.portaL / 2 + 0.2); ctx.obj(lPl, 'placa-sanitario', u, b.vPar + sgn * (ctx.esp / 2 + 0.004), 0.15, 0.006, 0.2, z + 1.45, ang, { modelo: mod, nome: 'Placa (parede, ao lado da porta)' }); }
      if (c.placa === 'porta' || c.placa === 'ambas') ctx.obj(lPl, 'placa-sanitario', b.portaU, b.vPar + sgn * 0.024, 0.15, 0.006, 0.2, z + 1.45, ang, { modelo: mod, nome: 'Placa (na porta)' });
    }
    if (lPi) ctx.obj(lPi, 'piso_lajotado', (b.u1 + b.u2) / 2, (vMin + vMax) / 2, comp, prof, 0.006, z, 0, { nome: 'Piso do banheiro', largura: r6(comp), profundidade: r6(prof) });
    ctx.hid.banhs.push({ k: b.k, z, far, near, nF, vF: b.vF, vC: b.vC, sgn, pecas, sexo: b.sexo });
  }

  /* ═════════════════════════ água e esgoto ═════════════════════════ */
  function tuboEsgoto(ctx, lay, pts, dn, material, extra) {
    const M = pts.map(([u, v, y]) => { const q = ctx.P(u, v); return { x: q[0], z: q[1], y }; }), xs = M.map((p) => p.x), zs = M.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const pontos = M.map((p) => [r6(p.x - cx), r6(p.y), r6(p.z - cz)]), U = window.UndergroundSewageSystem;
    const e = Object.assign({ material: material || 'pvc', dn: dn || 100, pontos, conexoes: [], derivacoes: [] }, extra || {});
    try { if (U && U.classificarVertices) e.conexoes = U.classificarVertices(pontos, e.material); } catch (er) { /* ignora */ }
    const o = { id: ctx.uid('obj'), tipo: 'esgoto_tubo', x: r6(cx), y: r6(cz), piso: 0, angulo: 0, elevacao: 0, semY0: true, forma: 'retangulo', largura: r6(Math.max(0.15, Math.max(...xs) - Math.min(...xs))), profundidade: r6(Math.max(0.15, Math.max(...zs) - Math.min(...zs))), altura: 0.12, layerId: lay, nome: (extra && extra.nome) || 'Tubo de esgoto DN ' + (dn || 100), itemIds: [], components: [], esgoto: e };
    delete e.nome; ctx.out.objects.push(o); return o;
  }
  /** [340ª] diâmetro externo do tubo de esgoto (m) — o mesmo do sistema 🚽 Esgoto */
  const diamE = (dn, mat) => { const U = window.UndergroundSewageSystem; try { if (U && U.diamExt) return U.diamExt(dn, mat || 'pvc'); } catch (e) { /* ignora */ } return dn / 1000 * 1.016; };
  function hidraulica(ctx) {
    const B = ctx.hid.banhs; if (!B.length) return;
    const h = Object.assign({}, HID_PADRAO, ctx.p.hid || {}), G = 'hidráulica', laje = ctx.laje, H = ctx.H, zr = ctx.nA * H, telhado = !!(ctx.p.det && ctx.p.det.telhado);
    const pilhas = new Map();
    B.forEach((b) => { const uS = b.far + b.nF * 0.12, vS = b.vF + b.sgn * 0.12, key = Math.round(uS * 20) + '|' + Math.round(vS * 20); if (!pilhas.has(key)) pilhas.set(key, { uS, vS, vF: b.vF, sgn: b.sgn, nF: b.nF, ks: [] }); pilhas.get(key).ks.push(b.k); b.pilha = pilhas.get(key); });
    if (h.esgoto) {
      const lR = ctx.cam(G, 'esgoto — ramais'), lQ = ctx.cam(G, 'esgoto — tubos de queda e ventilação'), lE = ctx.cam(G, 'esgoto — enterrado'), lCx = ctx.cam(G, 'esgoto — caixas e destino'), U = window.BathroomSanitarySystem;
      const caixas = [];
      pilhas.forEach((pl) => { pl.vOut = pl.vF - pl.sgn * 1.5; pl.caixa = { u: pl.uS, v: pl.vOut }; caixas.push(pl); });
      B.forEach((b) => {
        const pl = b.pilha, vcol = b.vF + b.sgn * 0.25, ehT = b.k === 0, yb = ehT ? -0.35 : b.z - laje - 0.06;
        const sai = b.pecas.map((o) => { let q = null; try { q = U && U.saidaEsgoto(o); } catch (e) { /* ignora */ } if (!q) return null; const l = ctx.Pinv(q.x, q.z); return { o, u: l[0], v: l[1], y: q.y, parede: q.parede, dn: (U.CAT[o.tipo] || {}).esgoto || 50 }; }).filter(Boolean);
        if (!sai.length) return;
        const uIni = sai.reduce((m, s) => (Math.abs(s.u - pl.uS) > Math.abs(m - pl.uS) ? s.u : m), pl.uS), ycol = (u) => yb - 0.08 - 0.01 * Math.abs(u - uIni);
        sai.forEach((s) => {
          /* [340ª] "Quanto as limitações do sistema de esgoto dos banheiros ('Canos de esgoto dos andares de cima'), resolva para que haja ligação em todos os andares": o ramal de CADA andar nasce logo abaixo do piso da peça e leva `de.peca` (o sistema 🚽 Esgoto refaz a ligação quando a peça muda de lugar, em qualquer andar). Nos andares de cima ele desce na vertical até debaixo da laje (de.vertical: a descida acompanha a peça). Peça de parede ganha o ramal de descarga embutido, do sifão até o começo do tubo. */
          const yEnd = ycol(s.u) + 0.02, lb = Math.abs(s.v - vcol), dExt = diamE(s.dn, h.material), y1 = b.z - laje - 0.03, y0 = ehT ? -(dExt + 0.01) : Math.max(b.z - (dExt + 0.01), y1 + 0.001);
          const pts = ehT ? [[s.u, s.v, y0]] : [[s.u, s.v, y0], [s.u, s.v, y1]];
          if (lb > 0.03) pts.push([s.u, vcol, Math.min(pts[pts.length - 1][2] - 0.02 * lb - 0.005, yEnd)]); else pts.push([s.u + 0.05 * -b.nF, vcol, Math.min(pts[pts.length - 1][2] - 0.01, yEnd)]);
          const tr = tuboEsgoto(ctx, lR, pts, s.dn, h.material, { de: Object.assign({ peca: s.o.id, tipo: s.o.tipo }, ehT ? {} : { vertical: true }), nome: 'Ramal de esgoto DN ' + s.dn + ' (' + (s.o.nome || s.o.tipo) + (ehT ? ')' : ', sob a laje)') });
          if (s.parede && s.y - b.z > 0.05) { const rR = diamE(s.dn, 'pvc') / 2, rM = dExt / 2; tuboEsgoto(ctx, lR, [[s.u, s.v, r6(s.y - rR)], [s.u, s.v, r6(y0 + rM - rR)]], s.dn, 'pvc', { ramalDe: s.o.id, de: { peca: s.o.id, tipo: s.o.tipo }, para: { tubo: tr.id }, nome: 'Ramal de descarga DN ' + s.dn + ' (embutido na parede)' }); }
        });
        const yA = ycol(uIni), yS = ycol(pl.uS);
        if (ehT) tuboEsgoto(ctx, lE, [[uIni, vcol, yA], [pl.uS, vcol, yS], [pl.uS, pl.vOut, yS - 0.01 * Math.abs(pl.vOut - vcol) - 0.02]], 100, h.material, { nome: 'Coletor do banheiro (térreo, enterrado) → caixa de inspeção' });
        else tuboEsgoto(ctx, lR, [[uIni, vcol, yA], [pl.uS, vcol, yS], [pl.uS, pl.vS, yS - 0.01]], 100, h.material, { nome: 'Coletor do banheiro (' + ctx.nomeNivel(b.k) + ', sob a laje) → tubo de queda' });
      });
      pilhas.forEach((pl) => {
        const kmax = Math.max(...pl.ks);
        /* [340ª] o tubo de queda agora é um tubo do sistema 🚽 Esgoto (um só, do coletor do último andar até a caixa de inspeção): o coletor de cada andar chega nele, e a análise da rede segue de qualquer peça de qualquer andar até o destino. Antes eram trechos soltos de "tubo de água" por andar, fora da rede. */
        if (kmax > 0) { const yTopo = kmax * H - laje - 0.06 - 0.08 + 0.04; tuboEsgoto(ctx, lQ, [[pl.uS, pl.vS, r6(yTopo)], [pl.uS, pl.vS, -0.3], [pl.uS, pl.vOut, -0.3 - 0.01 * Math.abs(pl.vOut - pl.vS) - 0.02]], 100, h.material, { queda340: true, nome: 'Tubo de queda DN 100 (' + ctx.nomeNivel(kmax) + ' → caixa de inspeção)' }); }
        if (h.ventilacao) { const z0 = kmax > 0 ? kmax * H - laje - 0.1 : 0, z1 = zr + (telhado ? 1.5 : 0.4); ctx.obj(lQ, 'tubo-agua', pl.uS, pl.vS, 0.14, 0.14, z1 - z0, z0, 0, { modelo: 'queda_esgoto_100', nome: 'Tubo de ventilação DN 100 (acima do telhado)' }); }
      });
      /* caixas e coletor predial até o destino (1 % de declividade) */
      const linhas = new Map(); caixas.forEach((pl) => { const k = Math.round(pl.vOut * 20); if (!linhas.has(k)) linhas.set(k, []); linhas.get(k).push(pl); });
      const dU = ctx.L + 4.5, dV = ctx.W / 2;
      /* [340ª] o coletor predial termina na borda do destino (poço de visita Ø 1,10 m, fossa Ø 1,60 m, biodigestor Ø 1,20 m): antes parava a 0,90 m do centro e, com o poço da rede pública, a análise da rede dava "termina solto" */
      const rDest340 = ({ rede_publica: 0.5, fossa_filtro: 0.75, biodigestor: 0.55 })[h.destino] || 0.5;
      linhas.forEach((ls) => {
        ls.sort((a, b) => a.uS - b.uS); let y = -0.6;
        ls.forEach((pl, i) => {
          ctx.obj(lCx, 'caixa_inspecao', pl.uS, pl.vOut, 0.72, 0.72, 0.9, 0, 0, { nome: 'Caixa de inspeção', esgoto: { fundo: r6(y), profundidade: r6(-y + 0.3) } });
          const prox = ls[i + 1], uN = prox ? prox.uS : ctx.L + 1.5, lenS = Math.abs(uN - pl.uS), y2 = y - 0.01 * lenS - 0.03;
          if (prox) tuboEsgoto(ctx, lE, [[pl.uS, pl.vOut, y], [uN, pl.vOut, y2]], 100, h.material, { nome: 'Coletor predial (entre caixas)' });
          else { const y3 = y2 - 0.01 * Math.hypot(dU - uN, dV - pl.vOut); tuboEsgoto(ctx, lE, [[pl.uS, pl.vOut, y], [uN, pl.vOut, y2], [dU - rDest340, dV, y3]], 100, h.material, { nome: 'Coletor predial → ' + ({ rede_publica: 'rede pública', fossa_filtro: 'fossa séptica', biodigestor: 'biodigestor' }[h.destino] || 'destino') }); }
          y = y2;
        });
      });
      if (h.destino === 'fossa_filtro') { ctx.obj(lCx, 'fossa_septica', dU, dV, 1.6, 1.6, 2.0, 0, 0, { nome: 'Fossa séptica', esgoto: { fundo: -2.0, profundidade: 2.0 } }); ctx.obj(lCx, 'filtro_anaerobio', dU + 2.6, dV, 1.6, 1.6, 2.0, 0, 0, { nome: 'Filtro anaeróbio', esgoto: { fundo: -2.05, profundidade: 2.05 } }); tuboEsgoto(ctx, lE, [[dU + 0.8, dV, -0.9], [dU + 1.8, dV, -0.95]], 100, h.material, { nome: 'Fossa → filtro' }); }
      else if (h.destino === 'biodigestor') ctx.obj(lCx, 'biodigestor', dU, dV, 1.2, 1.2, 2.0, 0, 0, { nome: 'Biodigestor', esgoto: { fundo: -1.8, profundidade: 1.8 } });
      else ctx.obj(lCx, 'rede_publica', dU, dV, 1.1, 1.1, 1.8, 0, 0, { nome: 'Poço de visita da rede pública', esgoto: { fundo: -1.6, profundidade: 1.8 } });
    }
    if (h.agua) {
      const lRes = ctx.cam(G, 'água — reservatório'), lPr = ctx.cam(G, 'água — prumadas'), lRa = ctx.cam(G, 'água — ramais'), arr = [...pilhas.values()];
      const RES = { polietileno_1000: [1.45, 1.45, 0.97], polietileno_5000: [2.4, 2.4, 1.7], concreto_superior: [4, 3, 2] }[h.reservatorio] || [1.45, 1.45, 0.97], zRes = zr + (telhado ? 1.25 : 0.05);
      const p0 = arr[0], uR = p0.uS + p0.nF * (0.4 + RES[0] / 2), vR = p0.vF + p0.sgn * (0.3 + RES[1] / 2);
      ctx.obj(lRes, 'reservatorio-agua', uR, vR, RES[0], RES[1], RES[2], zRes, 0, { modelo: h.reservatorio, nome: 'Reservatório (' + ({ polietileno_1000: "caixa d'água 1000 L", polietileno_5000: "caixa d'água 5000 L", concreto_superior: 'concreto, 2 células' }[h.reservatorio] || '') + ')' });
      arr.forEach((pl, i) => {
        const uP = pl.uS + pl.nF * 0.3, vP = pl.vS, kmin = Math.min(...pl.ks);
        for (let k = kmin; k < ctx.nA; k++) ctx.obj(lPr, 'tubo-agua', uP, vP, 0.12, 0.12, H, k * H, 0, { modelo: 'prumada_pvc50', nome: 'Prumada de água fria DN 50 (' + ctx.nomeNivel(k) + ')' });
        ctx.obj(lPr, 'tubo-agua', uP, vP, 0.12, 0.12, zRes - zr + 0.1, zr, 0, { modelo: 'prumada_pvc50', nome: 'Prumada — saída do reservatório' });
        if (i > 0 || Math.abs(uP - uR) > 0.1) { const zB = zRes + 0.1; ctx.obj(lPr, 'tubo-agua', (uP + uR) / 2, vP, Math.abs(uP - uR) || 0.1, 0.06, 0.06, zB, 0, { modelo: 'pvc50', nome: 'Barrilete DN 50 (reservatório → prumada)' }); if (Math.abs(vR - vP) > 0.1) ctx.obj(lPr, 'tubo-agua', uR, (vP + vR) / 2, Math.abs(vR - vP), 0.06, 0.06, zB, Math.PI / 2, { modelo: 'pvc50', nome: 'Barrilete DN 50' }); }
      });
      B.forEach((b) => {
        const pl = b.pilha, uP = pl.uS + pl.nF * 0.3, zRa = b.z + H - laje - 0.35, len = Math.abs(b.near - uP) - 0.3, dim = h.ramal === 'pvc32' ? 0.04 : 0.03;
        if (len > 0.3) ctx.obj(lRa, 'tubo-agua', (uP + b.near - b.nF * 0.3) / 2, b.vF + b.sgn * 0.08, len, dim, dim, zRa, 0, { modelo: h.ramal, nome: 'Ramal de água fria (' + ctx.nomeNivel(b.k) + ', fachada)' });
        const lv = Math.abs(b.vC - b.vF) - 0.2; if (lv > 0.3) ctx.obj(lRa, 'tubo-agua', b.far + b.nF * 0.08, (b.vF + b.vC) / 2, lv, dim, dim, zRa, Math.PI / 2, { modelo: h.ramal, nome: 'Ramal de água fria (' + ctx.nomeNivel(b.k) + ', travessia)' });
        if (len > 0.3) ctx.obj(lRa, 'tubo-agua', (uP + b.near - b.nF * 0.3) / 2, b.vC - b.sgn * 0.08, len, dim, dim, zRa, 0, { modelo: h.ramal, nome: 'Ramal de água fria (' + ctx.nomeNivel(b.k) + ', corredor)' });
      });
    }
  }

  window.EdificioEB339 = { ESC_TIPOS, ESC_PADRAO, BANH_PADRAO, HID_PADRAO, plano, portaEscadaU, escadaInterna, escadaExterna, banheiro, hidraulica, instanciarModelo };
})();
