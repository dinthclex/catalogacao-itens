/* ============================================================================================================================================
 * js/agua-porque-380.js — [380ª rodada, V8] POR QUE NÃO SAI ÁGUA (window.AguaPorque380)
 *
 * Pedido (verbatim): "Nesse mesmo exemplo, abri diversos registros e torneiras, porém não saiu água. Verifique o que está acontecendo, aplique a
 * correção e informe-me o que houve. Acho que tem alguma coisa a ver com a atualização e baking."
 *
 * CAUSA medida (abrindo peça por peça na Estação das águas, com a malha assada e sem assar: o desenho da água não dependia da fusão):
 *  1. os seis registros de limpeza tinham um tampão na ponta do cano, e a água não tinha por onde sair;
 *  2. a limpeza tinha dois registros em série, o do cano e o da própria caixa, e era preciso abrir os dois (js/agua-378.js, limpezaAberta);
 *  3. as torneiras de jardim com mangueira engatada mandam a água para a mangueira, que a segura até alguém apertar o esguicho;
 *  4. nos três casos nada na tela dizia o motivo: parecia defeito.
 *
 * O QUE FAZ:
 *  • porque(id): percorre os canos encaixados para os dois lados da peça aberta e devolve o primeiro impedimento (tampão, outro registro fechado,
 *    caixa vazia ou cheia, bomba desligada, ponto de água fechado, cano solto, saída mais alta que a água, simulação parada);
 *  • mostra esse motivo na etiqueta da mira, na janela "💧 Água e esgoto" e num aviso logo depois de abrir, e marca a peça culpada com um aro;
 *  • tecla E no tampão ou no plugue: tira (fica pendurado no cano pela cordinha) e põe de volta.
 *
 * DESEMPENHO: só calcula para a peça aberta que não passa água, guarda a resposta por 0,9 s. JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.AguaPorque380) return;
  const A = () => window.Agua378, V3 = () => window.View3D, perto = (v) => v > 1e-4;
  const ehTampao = (m) => m === 'tampao' || m === 'plug', ehValvula = (m) => /^registro|^ponto_agua$|^torneira$/.test(m) || ehTampao(m);
  const NOMES = { registro: 'registro', registro_gaveta: 'registro', registro_pressao: 'registro', ponto_agua: 'ponto de água', torneira: 'torneira', tampao: 'tampão', plug: 'plugue' };
  /** nome para mostrar: o que a pessoa deu; os nomes automáticos (Hidraulica364.104) viram o tipo da peça */
  function nome(o, padrao) { const n = String((o && o.nome) || '').trim(); return !n || /^[\wÀ-ÿ-]+\.\d+$/.test(n) ? padrao : '“' + n + '”'; }
  const chaveDe = (m) => (m === 'torneira' ? 'torneira' : ehTampao(m) ? 'tampao380' : 'registro364');
  function aberta(pc) { const a = A(), m = a.papel(pc); if (m === 'torneira') return a.API.aberto(pc.o, 'torneira', false); if (m === 'ponto_agua') return a.API.aberto(pc.o, 'registro364', false); return a.passa(pc); }

  /** Tudo o que se alcança a partir de uma ponta: fontes (S) e saídas (O), cada uma com o primeiro impedimento do caminho (bl). */
  function busca(ini, ent0) {
    const a = A(), R = a.rede(), S = [], O = [], visto = new Set([ini.id]), fila = [[ini, ent0, null]];
    for (let i = 0; i < fila.length && i < 1500; i++) {
      const [pc, ent, b0] = fila[i], ap = R.ap.get(pc.id); let bl = b0;
      if (ap) {
        const u = ent ? a.uDe(ent.pt) : 'fria', n = ap.def.tanque ? a.compTanque(ap) : null;
        if (ap.def.bomba) (u === 'descarga' ? S : O).push({ k: 'bomba', ap, bl, ok: !!ap.est.ligada && (u === 'descarga' || perto(+ap.est.vazao || 0)), y: u === 'descarga' ? ap.y + 200 : ap.y });
        else if (n && (u === 'sai' || u === 'limpeza')) { const morto = u === 'limpeza' ? 0 : (n.s.saida || 0.02) * n.V, tem = n.q - morto > 1e-3; S.push({ k: 'caixa', ap, bl, ok: tem && (u === 'sai' || a.limpezaAberta(ap)), vazia: !tem, u, y: a.mundo(ap, [0, (n.s.y0 || 0) + ((n.s.y1 || 1) - (n.s.y0 || 0)) * (n.q / n.V), 0])[1] }); }
        else if (u === 'dreno') S.push({ k: 'ladrao', ap, bl, ok: false, y: ap.y });
        else O.push({ k: u === 'recebe' ? 'recebe' : 'aparelho', ap, bl, ok: u === 'recebe' || ap.ped.some((p) => p.linha === u || (u === 'entra' && p.linha === 'fria')), y: ent ? ent.w[1] : ap.y, cheia: !!(n && n.q >= n.V * (n.s.nivel || 0.95) * 0.999) });
        continue;
      }
      const c = R.canos.get(pc.id); if (!c) continue; const m = a.papel(pc);
      if (m === 'ponto_agua') { const cfg = a.cfg(), ruaFechada = cfg.ruaAberta === false || (R.map.agua378 && R.map.agua378.rua === false); S.push({ k: 'ponto', pc, bl, ok: aberta(pc) && !ruaFechada, rua: ruaFechada, y: pc.ps.y + 25 }); continue; }
      if (m === 'torneira' || ehTampao(m)) { O.push({ k: ehTampao(m) ? 'tampao' : 'torneira', pc, bl, ok: aberta(pc), y: pc.portas[0] ? pc.portas[0].w[1] : pc.ps.y }); continue; }
      if (!a.passa(pc)) bl = bl || pc;
      pc.portas.forEach((p) => { if (p === ent) return; if (p.lig) { if (!visto.has(p.lig.peca.id)) { visto.add(p.lig.peca.id); fila.push([p.lig.peca, p.lig, bl]); } } else if (!p.pt.cap && !p.emb378) O.push({ k: 'livre', pc, bl, ok: true, y: p.w[1] }); });
      const emb = a.embutidos(); if (emb && emb.size) (emb.get(pc.id) || []).forEach((b) => { if (!visto.has(b.id)) { visto.add(b.id); fila.push([b.pc, null, bl]); } });
    }
    return { S, O };
  }
  const bloq = (pc) => { const m = A().papel(pc); return ehTampao(m) ? { t: 'há um ' + NOMES[m] + ' no caminho', c: 'tampão no caminho', id: pc.id } : { t: 'o registro ' + nome(pc.o, 'mais adiante') + ' está fechado', c: 'outro registro fechado', id: pc.id }; };
  const bomba = (ap) => (ap.est.ligada ? { t: 'a bomba ' + nome(ap.o, 'deste cano') + ' está ligada, à espera de alguém abrir a água adiante', c: 'bomba à espera de pedido', id: ap.id } : ap.o.bomba378 === 'desligada' ? { t: 'a bomba ' + nome(ap.o, 'deste cano') + ' está desligada', c: 'bomba desligada', id: ap.id } : { t: 'a bomba ' + nome(ap.o, 'deste cano') + ' está parada; no automático ela liga sozinha quando a caixa de cima baixar', c: 'bomba parada (automática)', id: ap.id });
  function semFonte(S) {
    if (!S.length) return { t: 'este cano não está ligado a nenhuma caixa, bomba ou ponto de água', c: 'sem ligação com a água' };
    const s = S.find((x) => x.ok) || S.find((x) => x.k !== 'ladrao') || S[0]; if (s.bl && (s.ok || s.u === 'limpeza')) return bloq(s.bl);   /* na limpeza, quem manda é o registro do cano */
    if (s.k === 'ponto') return s.rua ? { t: 'a água da rua está fechada na janela 💧 Água e esgoto', c: 'rua fechada' } : { t: 'o ponto de água ' + nome(s.pc.o, 'da parede') + ' está fechado', c: 'ponto de água fechado', id: s.pc.id };
    if (s.k === 'bomba') return bomba(s.ap);
    if (s.k === 'ladrao') return { t: 'este cano é o ladrão da caixa ' + nome(s.ap.o, '') + ': só corre água quando ela transborda', c: 'cano do ladrão', id: s.ap.id };
    if (s.vazia) return { t: 'a caixa ' + nome(s.ap.o, 'deste cano') + ' está vazia', c: 'caixa vazia', id: s.ap.id };
    return { t: 'o registro de limpeza da própria caixa ' + nome(s.ap.o, '') + ' está fechado', c: 'limpeza da caixa fechada', id: s.ap.id };
  }
  function semSaida(O) {
    if (!O.length) return { t: 'depois desta peça o cano não tem saída', c: 'sem saída' };
    const o = O.find((x) => x.ok && x.bl) || O.find((x) => !x.bl) || O[0]; if (o.bl) return bloq(o.bl);
    if (o.k === 'tampao') return { t: 'há um ' + NOMES[A().papel(o.pc)] + ' na ponta deste cano. Mire nele e aperte E para tirar', c: 'tampão na ponta', id: o.pc.id };
    if (o.k === 'torneira') return { t: 'a torneira ' + nome(o.pc.o, 'da ponta') + ' está fechada', c: 'torneira da ponta fechada', id: o.pc.id };
    if (o.k === 'bomba') return bomba(o.ap);
    return o.cheia ? { t: 'a caixa ' + nome(o.ap.o, 'adiante') + ' já está cheia; a boia só deixa entrar mais quando ela gastar', c: 'caixa cheia', id: o.ap.id } : { t: nome(o.ap.o, 'a peça adiante') + ' não está pedindo água agora', c: 'ninguém pedindo água', id: o.ap.id };
  }
  /** motivo entre um lado com fontes e outro com saídas; null = nada impede */
  function entre(X, Y) {
    const f = X.S.filter((s) => s.ok && !s.bl), o = Y.O.filter((x) => x.ok && !x.bl); if (!f.length) return semFonte(X.S); if (!o.length) return semSaida(Y.O);
    const alto = Math.max(...f.map((s) => s.y)), baixo = Math.min(...o.map((x) => x.y)); return baixo > alto + 0.02 ? { t: 'a saída está mais alta que o nível da água', c: 'saída acima da água' } : null;
  }

  const MEM = new Map();
  /** → { t: frase, c: resumo, id: peça culpada } ou null (passa água, está fechada ou não é peça de água) */
  function porque(id) {
    const a = A(), R = a && a.rede(); if (!R || R.vazia) return null; const g = MEM.get(id), ag = performance.now(); if (g && g.R === R && ag - g.t < 900) return g.r;
    let r = null; try { r = calcular(id, a, R); } catch (e) { r = null; } if (MEM.size > 400) MEM.clear(); MEM.set(id, { R, t: ag, r }); return r;
  }
  function parada(a) { const c = a.cfg(); return c.ativo === false ? { t: 'a simulação da água está desligada na janela 💧 Água e esgoto', c: 'simulação desligada' } : !(+c.vel > 0) ? { t: 'a simulação da água está parada (velocidade zero na janela 💧 Água e esgoto)', c: 'simulação parada' } : null; }
  function calcular(id, a, R) {
    const c = R.canos.get(id);
    if (c) {
      const pc = c.pc, m = a.papel(pc); if (!ehValvula(m) || !aberta(pc) || perto(c.vaz)) return null; const p0 = parada(a); if (p0) return p0;
      const lados = pc.portas.map((p) => (p.lig ? busca(p.lig.peca, p.lig) : { S: [], O: [{ k: 'livre', pc, bl: null, ok: true, y: p.w[1] }] }));
      if (m === 'ponto_agua') { const eu = busca(pc, null); return entre(eu, lados[0] || { S: [], O: [] }); }
      if (m === 'torneira' || ehTampao(m)) return entre(lados[0] || { S: [], O: [] }, { O: [{ k: 'livre', pc, bl: null, ok: true, y: pc.portas[0] ? pc.portas[0].w[1] : pc.ps.y }] });
      if (lados.length < 2) return null;
      const nota = (X, Y) => (X.S.some((s) => s.ok && !s.bl) ? 4 : X.S.some((s) => s.ok) ? 3 : X.S.length ? 1 : 0) + (Y.O.some((o) => o.ok && !o.bl) ? 1 : 0), ab = nota(lados[0], lados[1]), ba = nota(lados[1], lados[0]);
      return ab >= ba ? entre(lados[0], lados[1]) : entre(lados[1], lados[0]);
    }
    const ap = R.ap.get(id); if (!ap) return null; const t = ap.o.tipo;
    if (t === 'torneira-jardim' && ap.o.ligado && !perto(ap.est.jato)) { const p0 = parada(a); if (p0) return p0; const mg = ap.est.mangueira; if (mg && mg.est.tor === ap && R.ap.get(mg.id) === mg) return mg.est.segura ? { t: 'a água foi para a mangueira engatada aqui e está segura no esguicho. Mire na mangueira e aperte E para soltar o gatilho', c: 'segura no esguicho da mangueira', id: mg.id } : null; }
    if (ap.def.tanque && ap.regLimpeza && ap.regLimpeza.length && a.limpezaLigada(ap)) { const p = ap.pc && ap.pc.portas.find((x) => x.lig && a.uDe(x.pt) === 'limpeza'), k = p && R.canos.get(p.lig.peca.id); if (k && !perto(k.vaz)) { const L = busca(p.lig.peca, p.lig); return entre({ S: [{ k: 'caixa', ap, ok: a.compTanque(ap).q > 1e-3, vazia: true, y: 1e6 }] }, L); } }
    const linha = Object.keys(ap.seca).find((x) => ap.seca[x]); if (!linha) return null; const p0 = parada(a); if (p0) return p0;
    const p = ap.pc && ap.pc.portas.find((x) => x.lig && (a.uDe(x.pt) === linha || (linha === 'fria' && a.uDe(x.pt) === 'entra'))); if (p) { const S = busca(p.lig.peca, p.lig).S.filter((s) => !(s.ok && !s.bl && s.y > ap.y)); if (!S.length && ap.def.tanque) return null; const r = semFonte(S); return r && ap.def.tanque && /automática|à espera/.test(r.c) ? null : r && Object.assign(r, { chega: true }); }   /* caixa que espera a bomba automática está como deve */
    const T = a.origemDe(ap); if (T) return { t: 'a caixa ' + nome(T.o, 'que abastece esta peça') + ' está vazia ou com a saída fechada', c: 'caixa de origem vazia', id: T.id, chega: true }; return { t: 'a água da rua está fechada na janela 💧 Água e esgoto', c: 'rua fechada', chega: true };
  }

  /* ═════════════ aviso logo depois de abrir, com um aro na peça culpada ═════════════ */
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 5200 }); } catch (e) { /* ignora */ } };
  let tAv = 0; const ARO = { m: null, ate: 0, id: null };
  function mexeu(o, abriu) {
    clearTimeout(tAv); ARO.ate = 0; if (!abriu || !o) return; const id = o.id; tAv = setTimeout(() => { MEM.delete(id); const q = porque(id); if (!q) return; toast((q.chega ? '🚱 Não chega água: ' : '🚱 Aberto, mas não sai água: ') + q.t + '.'); if (q.id && q.id !== id) { ARO.id = q.id; ARO.ate = performance.now() + 6000; } }, 1500);
  }
  /** centro da peça no mundo */
  function centro(id) { const R = A() && A().rede(), c = R && R.canos.get(id), a = R && R.ap.get(id); if (c) { const L = c.pc.portas, k = L.length || 1; return L.length ? [0, 1, 2].map((i) => L.reduce((s, p) => s + p.w[i], 0) / k) : [c.pc.ps.x, c.pc.ps.y, c.pc.ps.z]; } return a ? [a.x, a.y + Math.min(a.d.H, 1.2) * 0.6, a.z] : null; }
  function quadro(eng) {
    const ag = performance.now(); if (ag > ARO.ate) { if (ARO.m) { if (ARO.m.parent) ARO.m.parent.remove(ARO.m); ARO.m.geometry.dispose(); ARO.m.material.dispose(); ARO.m = null; } return; }
    const p = centro(ARO.id), T = eng && eng.THREE, cam = V3() && V3()._camera; if (!p || !T || !cam) return;
    if (!ARO.m) { const m = ARO.m = new T.Mesh(new T.TorusGeometry(1, 0.075, 8, 40), new T.MeshBasicMaterial({ color: 0xffa726, transparent: true, opacity: 0.95, depthTest: false })); m.renderOrder = 40; m.raycast = () => {}; m.userData.semPick = true; m.userData.semAssar = true; m.name = 'agua380-aro'; }
    if (ARO.m.parent !== eng.scene) eng.scene.add(ARO.m); const d = Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z); ARO.m.position.set(p[0], p[1], p[2]); if (eng.camera) ARO.m.quaternion.copy(eng.camera.quaternion);
    ARO.m.scale.setScalar(Math.max(0.05, d * 0.045) * (1 + 0.16 * Math.sin(ag / 1000 * Math.PI * 2 * 0.9)));   /* pulsa menos de uma vez por segundo */
  }
  (function gancho(n) { const Q = window.EnvironmentTimeSystem; if (!Q || !Q.porQuadro) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } Q.porQuadro.push((dt, view, eng) => { if (ARO.ate) quadro(eng || (view && view._engine)); }); })(0);

  /* ═════════════ tecla E no tampão ═════════════ */
  const ehPecaTampao = (o) => !!o && ((o.tipo === 'hidraulica364' && ehTampao(o.modelo)) || /^ct-(af|aq|ha)-.*-?cap$/.test(o.tipo || ''));
  /** mirando na ponta do cano de onde o tampão foi tirado, o E também o põe de volta (ele fica pequeno, pendurado ao lado) */
  function bocaAberta(o, w) { const a = A(), R = a && a.rede(), c = R && w && R.canos.get(o.id); if (!c) return null; const p = c.pc.portas.find((x) => x.lig && ehPecaTampao(x.lig.peca.o) && a.API.aberto(x.lig.peca.o, 'tampao380', false) && Math.hypot(x.w[0] - w.x, x.w[1] - w.y, x.w[2] - w.z) < 0.35); return p ? p.lig.peca.o : null; }
  function alternarTampao(o) { const a = A(); if (!a || !a.alterna) return false; const tirou = a.alterna(o, 'tampao380'); if (a.refaz) a.refaz(o); mexeu(o, tirou); return tirou; }
  (function tentar(n) {
    if (!window.Interacao || !Interacao.registrar || !window.Agua378) { if (n < 200) setTimeout(() => tentar(n + 1), 300); return; }
    Interacao.registrar({ id: 'tampao380', prioridade: 19, alvo(m) { let o = m && m.obj; if (!o || m.dist > 3) return null; if (!ehPecaTampao(o)) o = bocaAberta(o, m.ponto); if (!o) return null; const fora = A().API.aberto(o, 'tampao380', false), q = o.modelo === 'plug' ? 'plugue' : 'tampão'; return { rotulo: fora ? 'pôr o ' + q + ' de volta' : 'tirar o ' + q, executar: () => alternarTampao(o) }; } });
  })(0);

  window.AguaPorque380 = { porque, mexeu, alternarTampao, ehPecaTampao, busca, centro, aro: ARO, esquecer: () => MEM.clear(),
    /** linha para a etiqueta da mira ('' quando não há o que dizer) */
    linha(id) { const q = porque(id); return q ? (q.chega ? '🚱 Não chega água: ' : '🚱 Aberto, mas não sai água: ') + q.t : ''; }, curto(id) { const q = porque(id); return q ? q.c : ''; } };
})();
