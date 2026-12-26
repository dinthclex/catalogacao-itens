/**
 * dg-ligacoes-377.js — [377ª] LIGAÇÕES DO DG (Distribuidor Geral de telefonia predial) — window.DG377
 *
 * Pedido (verbatim): "DG (Distribuidor Geral de telefonia predial): deve ser possível controlar as ligações do blocos por um painel. Liga-se no
 * painel, então, a ligação é feita no 3D. Deve ser possível ligar na central telefônica e nos aparelhso de telefone que são desse tipo."
 *
 * CAUSA: os fios do DG eram enfeite (saíam sempre do mesmo jeito, sem ligar nada) e a rede telefônica só conhecia "aparelho ↔ tomada ↔ central".
 *
 * COMO FUNCIONA
 *  • Dados: map.telefonia.fios ganhou o BORNE de cada ponta (pa / pb). DG: 'b.p' (bloco.par, contados do zero; na tela "B1‑4"). PABX: 'R1'… (ramal)
 *    e 'T1'… (tronco). Central pública: 'L1'… (linha de assinante). Tipos: 'par' = cabo do equipamento até um par do bloco; 'jumper' = fio FDG
 *    entre dois pares do mesmo DG. A continuidade é do TelecomManager (GT.linhaOk), que agora anda de borne em borne: um telefone só dá linha
 *    se o caminho telefone → tomada → par → jumper → par → central estiver inteiro.
 *  • Regras de verdade: 1 cabo por par; até 2 jumpers por par e 10 por bloco (o que cabe na canaleta ao lado dele); 1 cabo por porta da central;
 *    telefone IP e IP‑PBX ficam fora (usam rede, não par); o número do ramal acompanha a PORTA do PABX (R1 = 201…).
 *  • 3D: malhaFios() desenha, com a mesma planta dos blocos (ODInstalacoesPredio.layoutDG), a capa de cada cabo, o leque com o código de cores dos
 *    pares, a descida pela canaleta à esquerda do bloco e os jumpers pela direita e por baixo. Tudo numa malha só (cor por vértice).
 *    cabos3D() faz os cabos do DG até as tomadas e a central, pelo teto. Medidas e cores: nota de pesquisa 279.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const GT = () => window.GlobalTelecomAndRFGridEngine, T3 = () => window.Telefonia360, V3 = () => window.View3D, OD = () => window.ObjDet;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, k) => { try { Utils.toast(t, { type: k || 'info', duration: 3200 }); } catch (e) { /* ignora */ } };
  const porId = (id, m) => ((m || mapa() || {}).objects || []).find((o) => o.id === id) || null;
  const ehDG = (o) => !!(o && o.tipo === 'dg-telefonia');
  const rotTipo = (o) => { const d = OD() && OD().REG[o.tipo]; return (d && d.rotulo) || o.tipo; };
  const nomeDe = (o) => (o ? o.nome || rotTipo(o).split(' (')[0] : 'equipamento retirado');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ═════════════ dados: bornes e ligações ═════════════ */
  const fios = (m) => (m && m.telefonia && m.telefonia.fios) || [];
  const chave = (b, p) => b + '.' + p;
  const bp = (k) => { const [b, p] = String(k || '').split('.'); return [+b, +p]; };
  const nomePar = (k) => { const [b, p] = bp(k); return 'B' + (b + 1) + '‑' + (p + 1); };
  const temLigacao = (dg) => { const m = mapa(); return !!(dg && dg.id && fios(m).some((f) => (f.a === dg.id && f.pa) || (f.b === dg.id && f.pb))); };
  /** planta dos blocos deste DG (a mesma da peça 3D) */
  function layout(dg) {
    const I = window.ODInstalacoesPredio, d = OD(); if (!I || !d || !d.REG['dg-telefonia']) return null; const M = d.REG['dg-telefonia'].modelos[d.modeloDe(dg)]; if (!M) return null;
    const q = d.medidas(dg, null, M); return I.layoutDG(q.W, q.H, q.D, I.dgCfg(dg, M), M);
  }
  const nBlocos = (dg) => { const L = layout(dg); return L ? L.n : 0; };
  /** portas da central: PABX = ramais + troncos; central pública = linhas de assinante */
  function portas(c) {
    const t = T3(); if (t && t.ehPABX(c)) { if (t.ehIP(c)) return null; const M = t.PABX[OD().modeloDe(c)], n = (c.pabx360 && c.pabx360.ramais) || M.cap, tr = +(/(\d+) troncos/.exec(M.rot) || [0, 2])[1]; return { pabx: true, ramal0: (c.pabx360 && +c.pabx360.ramal0) || 201, ramais: Array.from({ length: n }, (_, i) => 'R' + (i + 1)), troncos: Array.from({ length: tr }, (_, i) => 'T' + (i + 1)) }; }
    return { pabx: false, ramais: Array.from({ length: (c.central && +c.central.linhas) || 40 }, (_, i) => 'L' + (i + 1)), troncos: [] };
  }
  const nomePorta = (p) => (p[0] === 'R' ? 'ramal ' : p[0] === 'T' ? 'tronco ' : 'linha ') + p.slice(1);
  const ehIPfone = (o) => o.tipo === 'telefone' && T3() && T3().IPT && !!T3().IPT[OD().modeloDe(o)];
  const equipamentos = (m, dg) => {
    const L = (m && m.objects) || [], G = GT(), dist = (o) => Math.hypot(o.x - dg.x, o.y - dg.y) + Math.abs((o.piso || 0) - (dg.piso || 0)) * 3, ord = (a, b) => dist(a) - dist(b);
    const cen = L.filter((o) => G.ehCentral(o) && portas(o)).sort(ord), fones = L.filter((o) => G.ehAparelhoFixo(o) && !ehIPfone(o)).sort(ord);
    const comFone = new Set(); fios(m).forEach((f) => { [[f.a, f.b], [f.b, f.a]].forEach(([x, y]) => { const o = porId(x, m), q = porId(y, m); if (o && q && G.ehJack(o) && G.ehAparelhoFixo(q)) comFone.add(o.id); }); });
    return { cen, fones, tomadas: L.filter((o) => G.ehJack(o) && !comFone.has(o.id)).sort(ord), dgs: L.filter((o) => ehDG(o) && o.id !== dg.id).sort(ord) };
  };
  /** fios de um borne: [{ f, ou (id), pou (borne da outra ponta) }] */
  const doBorne = (m, id, p) => fios(m).reduce((r, f) => { if (f.a === id && (p == null || f.pa === p)) r.push({ f, ou: f.b, pou: f.pb }); if (f.b === id && (p == null || f.pb === p)) r.push({ f, ou: f.a, pou: f.pa }); return r; }, []);
  const cabosDoPar = (m, dg, k) => doBorne(m, dg.id, k).filter((x) => x.f.tipo !== 'jumper'), jumpersDoPar = (m, dg, k) => doBorne(m, dg.id, k).filter((x) => x.f.tipo === 'jumper');
  const jumpersDoBloco = (m, dg, b) => fios(m).reduce((n, f) => n + (f.tipo === 'jumper' && f.a === dg.id ? (bp(f.pa)[0] === b) + (bp(f.pb)[0] === b) : 0), 0);
  /** tomada em que o telefone está (cordão) */
  const tomadaLigada = (m, id) => { const G = GT(), x = doBorne(m, id).find((q) => q.f.tipo === 'cordao' && G.ehJack(porId(q.ou, m))); return x ? x.ou : null; };
  /** par do DG a que um equipamento (telefone, tomada ou porta da central) está ligado, neste DG ou em outro */
  function parDe(m, o, porta) { const G = GT(), id = G.ehAparelhoFixo(o) ? tomadaLigada(m, o.id) || o.id : o.id, x = doBorne(m, id, porta || null).find((q) => ehDG(porId(q.ou, m)) && q.pou); return x ? { dg: x.ou, par: x.pou, f: x.f } : null; }
  const direta = (m, o) => { const j = tomadaLigada(m, o.id); return doBorne(m, j || o.id).some((q) => { const c = porId(q.ou, m); return c && GT().ehCentral(c); }); };
  /** o que há do outro lado de um cabo: "PABX, ramal 3" / "Telefone da sala" / "DG 2º andar, B1‑4" */
  function outroLado(m, x) { const o = porId(x.ou, m); if (!o) return 'equipamento retirado'; if (ehDG(o)) return nomeDe(o) + ', ' + nomePar(x.pou); if (GT().ehCentral(o)) return nomeDe(o) + (x.pou ? ', ' + nomePorta(x.pou) : ''); if (GT().ehJack(o)) { const t = doBorne(m, o.id).map((q) => porId(q.ou, m)).find((q) => q && GT().ehAparelhoFixo(q)); return t ? nomeDe(t) : nomeDe(o); } return nomeDe(o); }
  /** tudo que está no mesmo circuito do par (andando pelos fios) */
  function circuito(m, id, borne) {
    const G = GT(), ini = borne ? id + '#' + borne : id, vis = new Set([ini]), fila = [ini], usados = []; while (fila.length) { const n = fila.shift(), o = porId(n.split('#')[0], m); if (o && G.ehCentral(o)) continue; fios(m).forEach((f) => { const A = G.noFio(f, 'a'), B = G.noFio(f, 'b'); if (A !== n && B !== n) return; if (usados.indexOf(f) < 0) usados.push(f); const ou = A === n ? B : A; if (!vis.has(ou)) { vis.add(ou); fila.push(ou); } }); }
    const r = { nos: vis, fios: usados, fones: [], centrais: [], pares: [] }; vis.forEach((n) => { const [i, p] = n.split('#'), o = porId(i, m); if (!o) return; if (G.ehAparelhoFixo(o)) r.fones.push(o); else if (G.ehCentral(o)) r.centrais.push({ o, porta: p }); else if (ehDG(o) && p) r.pares.push({ dg: i, par: p }); }); return r;
  }
  const valido = (dg, k) => { const [b, p] = bp(k); return b >= 0 && b < nBlocos(dg) && p >= 0 && p < 10; };

  /* número do ramal acompanha a porta do PABX; sem caminho até a central o ramal volta a ficar livre */
  const fonesDoDG = (m) => new Set((m.objects || []).filter((o) => { const G = GT(); if (!G.ehAparelhoFixo(o)) return false; const p = parDe(m, o); return !!p; }).map((o) => o.id));
  function sincronizar(m, antes) {
    const G = GT(), t = T3(), T = G.dados(m), ids = new Set([...(antes || []), ...fonesDoDG(m)]); T.portas377 = T.portas377 || {};
    ids.forEach((id) => {
      const o = porId(id, m); if (!o) return; const r = G.linhaOk(m, id), c = r.centralObj, novo = c ? c.id + '#' + (r.porta || '') : null; if (novo && T.portas377[id] === novo) return;
      delete T.numeros[id]; if (T.ramais360) delete T.ramais360[id]; if (!c) { delete T.portas377[id]; return; } T.portas377[id] = novo;
      if (t && t.ehPABX(c)) { const k = r.porta && r.porta[0] === 'R' ? String(portas(c).ramal0 + (+r.porta.slice(1)) - 1) : null, usado = k && Object.keys(T.ramais360 || {}).some((q) => q !== id && T.ramais360[q] === k); t.atribuirRamal(m, o, c, usado ? null : k); }
      else if (r.porta) { const pre = (c.central && c.central.prefixo) || (G.numeroDe(m, id) || '3200-').split('-')[0], num = pre + '-' + String(+r.porta.slice(1)).padStart(4, '0'); if (!Object.keys(T.numeros).some((q) => q !== id && T.numeros[q] === num)) T.numeros[id] = num; }
    });
  }

  /* ═════════════ operações (o painel, a tecla E e os testes usam estas) ═════════════ */
  const erro = (motivo) => ({ ok: false, motivo });
  function mexer(m, fn) { const G = GT(), T = G.dados(m), antes = fonesDoDG(m), n0 = T.fios.length, r = fn(T) || { ok: true }; if (r.ok) { sincronizar(m, antes); G.salvar(m); depois(m, T.fios.length > n0 ? T.fios[T.fios.length - 1] : null); } return r; }
  let calado = 0;
  /** liga um par do DG a um equipamento: telefone (cria a tomada na parede, se faltar), tomada, porta da central ou par de outro DG */
  function ligarCabo(dgId, par, destId, borne) {
    const m = mapa(), dg = porId(dgId, m), d = porId(destId, m), G = GT(); if (!dg || !d) return erro('Equipamento não encontrado.'); if (!valido(dg, par)) return erro('Este par não existe no DG.');
    if (cabosDoPar(m, dg, par).length) return erro('O par ' + nomePar(par) + ' já tem um cabo (' + outroLado(m, cabosDoPar(m, dg, par)[0]) + '). Tire esse cabo ou escolha outro par.');
    if (G.ehCentral(d)) { const p = portas(d); if (!p) return erro('Central IP usa cabo de rede, não par telefônico.'); if (!borne) borne = p.ramais.find((q) => !doBorne(m, d.id, q).length); if (!borne) return erro(nomeDe(d) + ' não tem porta livre.'); if (p.ramais.concat(p.troncos).indexOf(borne) < 0) return erro('Esta porta não existe em ' + nomeDe(d) + '.'); if (doBorne(m, d.id, borne).length) return erro(nomeDe(d) + ': a porta ' + borne + ' já está em uso.'); }
    else if (ehDG(d)) { if (!borne || !valido(d, borne)) return erro('Escolha um par do outro DG.'); if (cabosDoPar(m, d, borne).length) return erro(nomeDe(d) + ': o par ' + nomePar(borne) + ' já tem cabo.'); }
    else if (ehIPfone(d)) return erro('Telefone IP usa cabo de rede (switch), não par telefônico.');
    else if (!G.ehAparelhoFixo(d) && !G.ehJack(d)) return erro('Este objeto não usa linha telefônica.');
    else { const ja = parDe(m, d); if (ja) return erro(nomeDe(d) + ' já está no par ' + nomePar(ja.par) + (ja.dg !== dgId ? ' de ' + nomeDe(porId(ja.dg, m)) : '') + '. Tire esse cabo antes.'); }
    return mexer(m, (T) => {
      let ponta = d; if (G.ehAparelhoFixo(d)) { const j0 = tomadaLigada(m, d.id); T.fios = T.fios.filter((f) => f.a !== d.id && f.b !== d.id); ponta = (j0 && porId(j0, m)) || G.tomadaDo(m, d); T.fios.push({ id: G.novoFio(), a: d.id, b: ponta.id, tipo: 'cordao', paredes: [] }); }
      if (G.ehJack(ponta)) T.fios = T.fios.filter((f) => !((f.a === ponta.id && G.ehCentral(porId(f.b, m))) || (f.b === ponta.id && G.ehCentral(porId(f.a, m)))));   /* sai da ligação direta à central: agora passa pelo DG */
      const f = { id: G.novoFio(), a: ponta.id, b: dgId, pb: par, tipo: 'par', paredes: G.paredesEntre(m, ponta, dg) }; if (borne) f.pa = borne; T.fios.push(f); return { ok: true, fio: f };
    });
  }
  /** jumper (fio FDG) entre dois pares do mesmo DG */
  function ligarJumper(dgId, p1, p2, cor) {
    const m = mapa(), dg = porId(dgId, m), G = GT(); if (!dg) return erro('DG não encontrado.'); if (p1 === p2) return erro('Escolha dois pares diferentes.'); if (!valido(dg, p1) || !valido(dg, p2)) return erro('Este par não existe no DG.');
    if (jumpersDoPar(m, dg, p1).some((x) => x.pou === p2)) return erro('Os pares ' + nomePar(p1) + ' e ' + nomePar(p2) + ' já estão ligados.');
    for (const p of [p1, p2]) { if (jumpersDoPar(m, dg, p).length >= 2) return erro('O par ' + nomePar(p) + ' já tem 2 jumpers (é o que cabe na fenda do bloco).'); if (jumpersDoBloco(m, dg, bp(p)[0]) + (bp(p1)[0] === bp(p2)[0] ? 2 : 1) > 10) return erro('A canaleta ao lado do bloco ' + (bp(p)[0] + 1) + ' já tem 10 jumpers. Use um par de outro bloco.'); }
    return mexer(m, (T) => { const f = { id: G.novoFio(), a: dgId, pa: p1, b: dgId, pb: p2, tipo: 'jumper', cor: cor || 'vermelho', paredes: [] }; T.fios.push(f); return { ok: true, fio: f }; });
  }
  function soltar(ids) { const m = mapa(), S = new Set([].concat(ids)); return mexer(m, (T) => { const n = T.fios.length; T.fios = T.fios.filter((f) => !S.has(f.id)); return { ok: T.fios.length < n, motivo: 'Fio não encontrado.', n: n - T.fios.length }; }); }
  /* [378ª] as mesmas ligações feitas arrastando os orbs no Modo Edição (js/cabos-orbes-378.js) */
  /** telefone numa tomada: tira o cordão que ele já tinha */
  function ligarCordao(foneId, jackId) {
    const m = mapa(), o = porId(foneId, m), j = porId(jackId, m), G = GT(); if (!o || !j) return erro('Equipamento não encontrado.'); if (!G.ehAparelhoFixo(o) || !G.ehJack(j)) return erro('O cordão vai do telefone à tomada.'); if (ehIPfone(o)) return erro('Telefone IP usa cabo de rede (switch), não tomada telefônica.');
    if (fios(m).some((f) => f.tipo === 'cordao' && (f.a === j.id || f.b === j.id) && f.a !== o.id && f.b !== o.id)) return erro('Esta tomada já tem telefone.');
    return mexer(m, (T) => { const velho = T.fios.find((f) => f.tipo === 'cordao' && (f.a === o.id || f.b === o.id)); T.fios = T.fios.filter((f) => !(f.tipo === 'cordao' && (f.a === o.id || f.b === o.id))); const f = { id: velho ? velho.id : G.novoFio(), a: o.id, b: j.id, tipo: 'cordao', paredes: [] }; T.fios.push(f); return { ok: true, fio: f }; });
  }
  function moverCordao(fioId, jackId) { const m = mapa(), f = fios(m).find((q) => q.id === fioId); return f ? ligarCordao(GT().ehJack(porId(f.a, m)) ? f.b : f.a, jackId) : erro('Fio não encontrado.'); }
  /** troca o par de um cabo neste DG ou em outro; a outra ponta continua onde está */
  function moverPar(fioId, dgId, novoDg, par) {
    const m = mapa(), f = fios(m).find((q) => q.id === fioId), dg = porId(novoDg, m), G = GT(); if (!f || !dg) return erro('Fio não encontrado.'); if (!valido(dg, par)) return erro('Este par não existe no DG.'); if (cabosDoPar(m, dg, par).some((x) => x.f !== f)) return erro('O par ' + nomePar(par) + ' já tem um cabo.');
    const k = f.a === dgId && f.pa ? 'a' : 'b', ou = porId(k === 'a' ? f.b : f.a, m); if (ou && ou.id === dg.id) return erro('Entre pares do mesmo DG use um jumper.'); return mexer(m, () => { f[k] = dg.id; f['p' + k] = par; f.paredes = ou ? G.paredesEntre(m, ou, dg) : []; return { ok: true, fio: f }; });
  }
  /** refaz os fios de dentro dos DGs e os cabos de fora (desfazer, refazer, nós) */
  function atualizar(m) { depois(m || mapa(), null, true); const G = GT(); if (G && G.refazer3D) G.refazer3D(); }
  const doDG = (m, id) => fios(m).filter((f) => (f.a === id && f.pa) || (f.b === id && f.pb));
  function limpar(dgId) { return soltar(doDG(mapa(), dgId).map((f) => f.id)); }
  /** cabo de 10 pares entre um bloco deste DG e um bloco de outro (prumada) */
  function ligarBloco(dgId, b, outroId, b2) { let n = 0, m1 = ''; calado++; try { for (let p = 0; p < 10; p++) { const r = ligarCabo(dgId, chave(b, p), outroId, chave(b2, p)); if (r.ok) n++; else m1 = m1 || r.motivo; } } finally { calado--; } depois(mapa(), null); return n ? { ok: true, n } : erro(m1); }
  /** distribuição automática: central nos primeiros blocos, telefones nos seguintes e um jumper para cada um */
  function ligarTudo(dgId) {
    const m = mapa(), dg = porId(dgId, m), nb = nBlocos(dg); if (!nb) return erro('O DG está sem blocos. Aumente "Blocos de 10 pares".');
    const E = equipamentos(m, dg), fones = E.fones.filter((o) => !GT().linhaOk(m, o.id).ok || direta(m, o)).filter((o) => o.tipo !== 'secretaria-eletronica' || !doBorne(m, o.id).some((q) => q.f.tipo === 'extensao'));
    if (!E.cen.length) return erro('Coloque uma central telefônica (PABX ou pública) no mapa primeiro.'); if (!fones.length) return erro('Todos os telefones do mapa já têm linha pelo DG.');
    const cen = E.cen.find((c) => portas(c).pabx) || E.cen[0], meio = nb > 1 ? Math.ceil(nb / 2) * 10 : 5, todos = Array.from({ length: nb * 10 }, (_, i) => chave(Math.floor(i / 10), i % 10)), livre = (k) => !doBorne(mapa(), dgId, k).length;
    let n = 0, motivo = ''; calado++;
    try {
      for (const o of fones) {
        const ja = parDe(m, o); let pf = ja && ja.dg === dgId ? ja.par : todos.slice(meio).find(livre); const pc = todos.slice(0, meio).find(livre); if (!pf || !pc) { motivo = 'Faltam pares livres: aumente os blocos do DG.'; break; }
        const livreC = portas(cen).ramais.find((q) => !doBorne(m, cen.id, q).length); if (!livreC) { motivo = nomeDe(cen) + ' não tem mais porta livre.'; break; }
        if (!ja) { const r = ligarCabo(dgId, pf, o.id); if (!r.ok) { motivo = r.motivo; continue; } } else if (ja.dg !== dgId) continue;
        const r2 = ligarCabo(dgId, pc, cen.id, livreC); if (!r2.ok) { motivo = r2.motivo; break; } const r3 = ligarJumper(dgId, pc, pf); if (r3.ok) n++; else motivo = r3.motivo;
      }
    } finally { calado--; }
    depois(m, null, true); return n ? { ok: true, n, falta: fones.length - n, motivo } : erro(motivo || 'Nada para ligar.');
  }

  /* ═════════════ geometria: tubos finos com cor por vértice ═════════════ */
  const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  const VEIA_A = [0xf2f2ee, 0xc4261d, 0x1c1c1e, 0xf0c419, 0x7a3fa0], VEIA_B = [0x2f6fd8, 0xf08a24, 0x2e9d3a, 0x7b4a24, 0x9aa0a6];   /* cabo CI: branco, encarnado, preto, amarelo, violeta × azul, laranja, verde, marrom, cinza */
  const JUMPER = { vermelho: { rot: 'Vermelho / branco (FDG)', c: [0xc81e1e, 0xf2f2ee], css: '#ef4444' }, preto: { rot: 'Preto / branco', c: [0x1c1c1e, 0xf2f2ee], css: '#a3a3a3' }, azul: { rot: 'Azul / amarelo', c: [0x1d4ed8, 0xf0c419], css: '#3b82f6' }, verde: { rot: 'Verde / branco', c: [0x15803d, 0xf2f2ee], css: '#22c55e' } };
  /** cantos arredondados: cada vértice de dentro vira um arco curto */
  function arredondar(p, r) {
    p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) > 1e-6); const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) {
      const a = p[i - 1], b = p[i], c = p[i + 1], d1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]); if (d1 < 1e-6 || d2 < 1e-6) continue; const q = Math.min(r, d1 * 0.49, d2 * 0.49), u = q / d1, v = q / d2;
      const s = [0, 1, 2].map((k) => b[k] + (a[k] - b[k]) * u), e = [0, 1, 2].map((k) => b[k] + (c[k] - b[k]) * v); o.push(s, [0, 1, 2].map((k) => (s[k] + 2 * b[k] + e[k]) / 4), e);
    } o.push(p[p.length - 1]); return o;
  }
  function novoBuf() { return { pos: [], nor: [], cor: [], idx: [] }; }
  function tubo(B, pts, r, cor, seg, raio, tampa) {
    const p = arredondar(pts, raio == null ? 0.0025 : raio), n = p.length, C = hex(cor), base = B.pos.length / 3, caps = []; if (n < 2) return; let u = null;
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...t) || 1; t = t.map((q) => q / L);
      if (!u) { const e = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; u = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]; }
      const k = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = u.map((q, j) => q - k * t[j]); const lu = Math.hypot(...u) || 1; u = u.map((q) => q / lu); const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      for (let s = 0; s < seg; s++) { const g = (s / seg) * Math.PI * 2, c = Math.cos(g), z = Math.sin(g), N = [0, 1, 2].map((j) => u[j] * c + v[j] * z); B.pos.push(p[i][0] + N[0] * r, p[i][1] + N[1] * r, p[i][2] + N[2] * r); B.nor.push(...N); B.cor.push(...C); }
      if (i) for (let s = 0; s < seg; s++) { const a0 = base + (i - 1) * seg + s, a1 = base + (i - 1) * seg + ((s + 1) % seg), b0 = a0 + seg, b1 = a1 + seg; B.idx.push(a0, a1, b0, a1, b1, b0); }
      if (tampa && (i === 0 || i === n - 1)) caps.push([p[i], t, u, v, i ? 1 : -1]);
    }
    caps.forEach(([q, t, a, b, sg]) => { const c0 = B.pos.length / 3, N = t.map((e) => e * sg); B.pos.push(...q); B.nor.push(...N); B.cor.push(...C); for (let s = 0; s < seg; s++) { const g = (s / seg) * Math.PI * 2, c = Math.cos(g), z = Math.sin(g); B.pos.push(...[0, 1, 2].map((j) => q[j] + (a[j] * c + b[j] * z) * r)); B.nor.push(...N); B.cor.push(...C); } for (let s = 0; s < seg; s++) { const x = c0 + 1 + s, y = c0 + 1 + ((s + 1) % seg); if (sg > 0) B.idx.push(c0, x, y); else B.idx.push(c0, y, x); } });
  }
  function geometria(T, B) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.cor, 3)); g.setIndex(B.idx); if (B.idx.length) g.computeBoundingSphere(); return g; }

  /* ═════════════ dentro do DG ═════════════ */
  /** Um cabo por equipamento de fora (todos os pares dele juntos), com a posição em que entra por cima da caixa */
  function cabosDe(m, dg, L) {
    const G = GT(), por = new Map(); doDG(m, dg.id).forEach((f) => { if (f.tipo === 'jumper') return; const meu = f.a === dg.id ? 'a' : 'b', ou = meu === 'a' ? f.b : f.a, par = meu === 'a' ? f.pa : f.pb, pou = meu === 'a' ? f.pb : f.pa; if (!valido(dg, par)) return; if (!por.has(ou)) por.set(ou, { ou, pares: [] }); por.get(ou).pares.push({ f, par, pou, ok: G.fioOk(m, f).ok }); });
    const num = (k) => { const [b, p] = bp(k); return b * 10 + p; }, C = [...por.values()]; C.forEach((c) => { const n = c.pares.length; c.pares.sort((x, y) => num(x.par) - num(y.par)); c.d = n <= 2 ? 0.0042 : n <= 6 ? 0.0055 : n <= 10 ? 0.0076 : n <= 20 ? 0.0094 : n <= 30 ? 0.0109 : 0.0135; });
    C.sort((x, y) => y.pares.length - x.pares.length || num(x.pares[0].par) - num(y.pares[0].par));
    const xm = -L.iw / 2 + 0.012, xf = Math.max(xm + 0.03, (L.blocos.length ? Math.min(...L.blocos.map((b) => b.x)) : 0) - 0.03), larg = C.reduce((t, c) => t + c.d + 0.0014, 0), xi = Math.max(xm, xf - larg); let x = xi, z = L.zb + 0.012, alt = 0;
    C.forEach((c) => { if (x + c.d > xf && x > xi) { x = xi; z += alt + 0.0015; alt = 0; } c.x = x + c.d / 2; c.z = z + c.d / 2; x += c.d + 0.0014; alt = Math.max(alt, c.d); });
    C.area = C.length ? { x0: Math.min(...C.map((c) => c.x - c.d / 2)), x1: Math.max(...C.map((c) => c.x + c.d / 2)), z0: Math.min(...C.map((c) => c.z - c.d / 2)), z1: Math.max(...C.map((c) => c.z + c.d / 2)) } : null; return C;
  }
  const R_FIO = 0.00042, CAPA = 0xaeb3b8;
  /** todos os fios de dentro da caixa → { buf, faixas: { fioId: [ini, fim] } } (o mais novo por último, para a animação) */
  function fiosDentro(m, dg, L, novo) {
    let porUltimo = null; const lados378 = window.Cabos378 && Cabos378.embutidos() ? 3 : 0;   /* [378ª] desenho simples dos cabos: fio de 3 faces */ const B = novoBuf(), faixas = {}, Cs = cabosDe(m, dg, L); if (!L.blocos.length) return { B, faixas, Cs }; const cyT = L.cy + L.ih / 2, yCapa = L.topo + 0.072 + Math.min(0.02, L.folga * 0.5), zF = L.zFace + 0.0011;
    const yPar = (b, p) => L.blocos[b].y + 0.038 - p * 0.0076, xCabo = (b) => L.blocos[b].x - 0.016, xJump = (b) => L.blocos[b].x + 0.016;
    /* ordem das descidas na coluna da esquerda: a fileira de cima e o bloco mais à direita viram primeiro (ficam mais perto dos blocos), assim os fios não se cruzam */
    const usados = [...new Set([].concat(...Cs.map((c) => c.pares.map((p) => bp(p.par)[0]))))].sort((a, b) => L.blocos[a].linha - L.blocos[b].linha || b - a), xCol0 = Math.min(...L.blocos.map((b) => b.x)) - 0.0205, dCol = Math.min(0.0017, (xCol0 + L.iw / 2 - 0.006) / Math.max(1, usados.length));
    const naFileira = L.blocos.map((b, i) => i - L.blocos.findIndex((q) => q.linha === b.linha)), nl = Math.min(L.porLinha, L.blocos.length), dLane = Math.min(0.0017, 0.0165 / Math.max(1, nl));
    Cs.forEach((c) => {
      tubo(B, [[c.x, cyT + 0.0012, c.z], [c.x, yCapa, c.z]], c.d / 2, CAPA, lados378 ? 6 : 12, 0, true); const n = c.pares.length;
      c.pares.forEach((q, i) => { const faz = () => {
        const ini = B.idx.length, [b, p] = bp(q.par), bl = L.blocos[b], y = yPar(b, p), xv = xCol0 - usados.indexOf(b) * dCol, yl = bl.y + 0.0525 + naFileira[b] * dLane, z0 = L.zb + 0.0024 + (9 - p) * 0.0026, g = (i / Math.max(1, n)) * Math.PI * 2, rr = n > 1 ? c.d * 0.28 : 0, k = i % 25, cor = [VEIA_A[Math.floor(k / 5)], VEIA_B[k % 5]];
        [0, 1].forEach((j) => { const z = z0 + j * 0.0013, x0 = c.x + Math.cos(g) * rr + (j - 0.5) * 0.0009, zc = c.z + Math.sin(g) * rr, cima = j ? 0.0024 : 0, dx = j ? 0.0055 : -0.0092;
          tubo(B, [[x0, yCapa + 0.002, zc], [x0, yCapa - 0.0035, zc], [xv, Math.max(yl + 0.004, yCapa - 0.012), z], [xv, yl, z], [xCabo(b), yl, z], [xCabo(b), y + cima, z], [xCabo(b), y + cima, zF], ...(j ? [[bl.x + 0.0026, y + cima, zF]] : []), [bl.x + dx, y, zF], [bl.x + dx, y, zF - 0.0022]], R_FIO, cor[j], lados378 || 5, 0.0016); });
        faixas[q.f.id] = [ini, B.idx.length]; }; if (q.f.id === novo) porUltimo = faz; else faz(); });
    });
    /* jumpers: saem pela direita do bloco, descem pela canaleta, correm por baixo da fileira e sobem no outro bloco */
    const J = fios(m).filter((f) => f.tipo === 'jumper' && f.a === dg.id && valido(dg, f.pa) && valido(dg, f.pb)).sort((a, b) => (a.id === novo) - (b.id === novo)), pontas = {};
    J.forEach((f) => [[f.pa, 0], [f.pb, 1]].forEach(([k, l]) => { const [b, p] = bp(k); (pontas[b] = pontas[b] || []).push({ f, p, l }); }));
    const ordem = {}; Object.keys(pontas).forEach((b) => { pontas[b].sort((x, y) => x.p - y.p || (x.f.id < y.f.id ? -1 : 1)); pontas[b].forEach((q, i) => { const seg = i && pontas[b][i - 1].p === q.p; ordem[q.f.id + ':' + q.l] = { i, seg }; }); });
    const oc = new Set(), cel = (x, y, z) => Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000), xDir0 = Math.max(...L.blocos.map((b) => b.x)) + 0.0215, xDir1 = L.iw / 2 - 0.0035;
    const passa = (pts, fn) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.001)); for (let k = 0; k <= n; k++) fn(cel(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n)); } };
    J.forEach((f) => {
      const ini = B.idx.length, pt = [f.pa, f.pb].map((k, l) => { const [b, p] = bp(k), o = ordem[f.id + ':' + l]; return { b, p, bl: L.blocos[b], y: yPar(b, p) - (o.seg ? 0.0009 : 0), z: L.zb + 0.0024 + Math.min(9, o.i) * 0.0026, x: xJump(b) }; });
      const [A, C] = pt, mesma = A.bl.linha === C.bl.linha, base = (q) => q.bl.y - 0.0535; let melhor = null;
      const mioloDe = (k, v) => { const yA = base(A) - k * 0.00115; if (mesma) return A.b === C.b ? null : [[A.x, yA, A.z], [C.x, yA, A.z], [C.x, yA, C.z]]; const xv = Math.min(xDir1, xDir0 + v * 0.00115), yC = base(C) - k * 0.00115; return [[A.x, yA, A.z], [xv, yA, A.z], [xv, yC, A.z], [C.x, yC, A.z], [C.x, yC, C.z]]; };
      for (let k = 0; k < 13 && !(melhor && !melhor.n); k++) for (let v = 0; v < (mesma ? 1 : 12); v++) { const mi = mioloDe(k, v); if (!mi) { melhor = { n: 0, mi: [[A.x + 0.0008, A.y, A.z], [A.x + 0.0008, C.y, C.z]], proprio: true }; break; } let n = 0; passa([[A.x, A.y, A.z], ...mi, [C.x, C.y, C.z]], (q) => { if (oc.has(q)) n++; }); if (!melhor || n < melhor.n) melhor = { n, mi }; if (!n) break; }
      if (!melhor.proprio) passa([[A.x, A.y, A.z], ...melhor.mi, [C.x, C.y, C.z]], (q) => oc.add(q));
      const cor = (JUMPER[f.cor] || JUMPER.vermelho).c;
      [0, 1].forEach((j) => { const dz = j ? 0 : 0.0012, ponta = (q) => { const y = q.y - (j ? 0 : 0.0023), dx = j ? 0.0092 : -0.0055, r = [[q.bl.x + dx, q.y, zF - 0.0022], [q.bl.x + dx, q.y, zF + 0.0001]]; if (!j) r.push([q.bl.x - 0.0026, y, zF + 0.0001]); r.push([q.x, y, zF + 0.0001], [q.x, y, q.z + dz]); return r; };
        tubo(B, [...ponta(A), ...melhor.mi.map(([x, y, z]) => [x, y, z + dz]), ...ponta(C).reverse()], R_FIO, cor[j], lados378 || 5, 0.0016); });
      faixas[f.id] = [ini, B.idx.length];
    });
    if (porUltimo) porUltimo(); return { B, faixas, Cs };
  }
  let matFio = null, matT = null; const material = (T) => { if (!matFio || matT !== T) { matT = T; matFio = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }); matFio.userData.manterTextura = true; } return matFio; };
  const Vivos = new Map();   /* dgId → { malha, marca, L } */
  /** chamado por construirDG: escrita dos blocos, pentes, fios de verdade e a marca do par escolhido */
  function desenhar(Q, c, obj, L) {
    const { T, K } = c, m = mapa(), meu = obj && obj.id && m && porId(obj.id, m); if (!L.blocos.length) return;
    /* escrita das etiquetas: "B1" e o nome dado no painel */
    const rot = (obj && obj.dg && obj.dg.rotulos) || {}, chaveT = 'dg377_' + L.blocos.length + JSON.stringify(rot), nT = L.blocos.length, tex = K.textura(chaveT, (g, w, h) => { const ch = h / nT; g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.textBaseline = 'middle'; for (let i = 0; i < nT; i++) { g.font = 'bold ' + ch * 0.8 + 'px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText('B' + (i + 1), w * 0.03, ch * (i + 0.55)); const t = String(rot[i] || '').slice(0, 12); if (t) { g.font = '600 ' + ch * 0.62 + 'px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(t, w * 0.98, ch * (i + 0.55), w * 0.4); } } }, 256, Math.max(32, Math.min(1024, nT * 64)));
    const ps = [], uv = [], ix = [], nr = []; L.blocos.forEach((b, i) => { const x0 = b.x - 0.0118, x1 = b.x + 0.0118, y0 = b.y + 0.0417, y1 = b.y + 0.0483, z = L.zb + 0.018 + 0.0118 + 0.0006 + 0.00025, k = ps.length / 3; ps.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); const v1 = 1 - i / nT, v0 = 1 - (i + 1) / nT; uv.push(0, v0, 1, v0, 1, v1, 0, v1); for (let q = 0; q < 4; q++) nr.push(0, 0, 1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const gE = new T.BufferGeometry(); gE.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); gE.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); gE.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gE.setIndex(ix); if (tex && tex.userData) tex.userData.manterTextura = true; Q.add(gE, tex, 0, 0, 0);
    if (!meu || !temLigacao(meu)) { if (meu) Vivos.delete(meu.id); }
    const x = meu ? { L, id: meu.id } : null;
    if (meu && temLigacao(meu)) {
      const R = fiosDentro(m, meu, L), malha = Q.add(geometria(T, R.B), material(T), 0, 0, 0, { solta: true }); malha.name = 'dg377-fios'; Object.assign(malha.userData, { semAssar: true, semLod372: true, dg377: meu.id }); x.malha = malha; x.faixas = R.faixas;
      if (R.Cs.area) { const a = R.Cs.area; Q.caixa(a.x1 - a.x0 + 0.008, 0.0036, a.z1 - a.z0 + 0.008, (a.x0 + a.x1) / 2, L.cy + L.bh / 2 - L.e / 2, (a.z0 + a.z1) / 2, K.plastico(0x1d1f22, 0.8)); }   /* passa-cabos de borracha no furo de cima */
      /* pentes (anéis guia): seguram os cabos por cima e os jumpers por baixo de cada fileira */
      const pente = K.plastico(0xe7e9eb, 0.5); [...new Set(L.blocos.map((b) => b.linha))].forEach((li) => { const F = L.blocos.filter((b) => b.linha === li); F.forEach((b, i) => { if (F.length > 3 && i % 2) return; [[0.0508, 0.0705], [-0.0705, -0.0518]].forEach(([y0, y1]) => { const h = y1 - y0, yc = b.y + (y0 + y1) / 2; [y0, y1].forEach((q) => Q.caixa(0.003, 0.0011, 0.0305, b.x, b.y + q, L.zb + 0.01525, pente)); Q.caixa(0.003, h, 0.0011, b.x, yc, L.zb + 0.031, pente); }); }); });
    }
    if (meu) {   /* marca do par escolhido (painel ou mira) */
      const g = new T.Mesh(new T.BoxGeometry(0.0285, 0.0074, 0.0012), new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, depthWrite: false })); const no = new T.Group(); g.castShadow = g.receiveShadow = false; [g, no].forEach((n) => Object.assign(n.userData, { semAssar: true, semLod372: true })); no.name = 'dg377-marca'; Q.soltas.push(no); x.marca = no; x.placa = g;   /* a placa amarela só entra na cena com um par escolhido */ Vivos.set(meu.id, x); marcar(meu.id);
    }
  }
  let escolhido = null;   /* { dg, par } — par marcado no 3D */
  function marcar(dgId) { Vivos.forEach((v, id) => { if (dgId && id !== dgId) return; if (!v.marca) return; const on = escolhido && escolhido.dg === id, k = on && bp(escolhido.par), b = on && v.L.blocos[k[0]]; if (!b) { if (v.placa.parent) v.placa.parent.remove(v.placa); } else { if (v.placa.parent !== v.marca) v.marca.add(v.placa); v.placa.position.set(b.x, b.y + 0.038 - k[1] * 0.0076, v.L.zFace + 0.0026); } }); }

  /* depois de mexer: troca só a malha dos fios (sem refazer a peça) e o fio novo "corre" até o lugar */
  const Anim = [];
  function depois(m, novo, tudo) {
    if (calado) return; const V = V3(), eng = V && V._engine, ids = new Set((m.objects || []).filter(ehDG).map((o) => o.id));
    if (eng && eng.scene) ids.forEach((id) => { const o = porId(id, m), v = Vivos.get(id), tem = temLigacao(o); if (!v) { if (tem) refazer(eng, o); return; } if (!!v.malha !== tem || !v.marca || !naCena(v.marca, eng)) { if (tem || v.malha) refazer(eng, o); const w = Vivos.get(id); if (w && w.malha && novo) animar(w, novo); return; } if (v.malha) trocar(eng.THREE, m, o, v, novo); });
    if (window.MapView) MapView._redrawDirty = true; pintarJanela();
  }
  const naCena = (n, eng) => { while (n) { if (n === eng.scene) return true; n = n.parent; } return false; };
  function refazer(eng, o) { try { eng.rebuildObjectIncremental(o); } catch (e) { console.warn('[DG]', e); } }
  function trocar(T, m, o, v, novo) { const n0 = cabosDe(m, o, v.L).length; if (v.nCabos != null && v.nCabos !== n0) { v.nCabos = n0; refazer(V3()._engine, o); const w = Vivos.get(o.id); if (w) { w.nCabos = n0; if (novo) animar(w, novo); } return; } v.nCabos = n0; const R = fiosDentro(m, o, v.L, novo && novo.id), g = v.malha.geometry; v.malha.geometry = geometria(T, R.B); v.faixas = R.faixas; g.dispose(); if (novo) animar(v, novo); }
  function animar(v, f) { const q = v.faixas && v.faixas[f.id]; if (!q || !v.malha) return; const total = v.malha.geometry.index.count; if (q[1] !== total) return; const meio = (q[0] + q[1]) / 2; Anim.push({ v, g: v.malha.geometry, a: q[0], b: q[1], meio: meio - (meio % 30), t: 0 }); v.malha.geometry.setDrawRange(0, q[0]); }
  function quadro(dt) { for (let i = Anim.length - 1; i >= 0; i--) { const A = Anim[i]; A.t += Math.min(0.15, dt || 0.016) / 0.8; if (A.t >= 1 || A.v.malha.geometry !== A.g) { A.g.setDrawRange(0, Infinity); Anim.splice(i, 1); continue; } const n = A.b - A.a; A.g.setDrawRange(0, A.a + Math.floor(n * A.t / 30) * 30); } }

  /* ═════════════ fora do DG: cabos até as tomadas, os aparelhos e a central ═════════════ */
  /** desenha TODA a fiação telefônica do mapa num só grupo, em tubos de verdade (antes eram linhas de 1 pixel) */
  const tuboCheio = tubo; let Rotas378 = [];
  function cabos3D(m, T, g, G) {
    /* [378ª] "deve ter um modo de muito mais simples para todos os cabos, um traço ou uma única superfície. Por padrão ativado": cada cabo era um tubo de 6 faces
       com cantos arredondados e uma abraçadeira de 5 faces por metro. No desenho simples o mesmo caminho vira uma fita, sem abraçadeiras (js/cabos-simples-378.js). */
    const C378 = window.Cabos378 && Cabos378.simples() ? Cabos378 : null, itens378 = []; let quem378 = null; Rotas378 = [];
    /* [378ª] cabo moldado no 3D pelos orbs do Modo Edição (js/cabos-orbes-378.js): map.telefonia.rotas378[cabo] = nós entre as duas pontas */
    const nos378 = () => { const R = m.telefonia && m.telefonia.rotas378, q = R && quem378 && R[quem378.dg ? quem378.dg + '>' + quem378.ou : 'f:' + quem378.fios[0]]; return Array.isArray(q) && q.length ? q.map((n) => [+n.x, +n.y, +n.z]) : null; };
    const moldado378 = (A, C, r, cor, lados) => { const N = nos378(); if (!N) return false; tubo(B, [A, [A[0], A[1] + 0.05, A[2]], ...N, [C[0], C[1] + 0.04, C[2]], C], r, cor, lados || 6, 0.03, true); return true; };
    const tubo = (Bf, pts, r, cor, seg, raio, tampa) => { const p = arredondar(pts, raio == null ? 0.0025 : raio); if (quem378) Rotas378.push(Object.assign({ p, r, cor }, quem378)); if (C378) itens378.push({ p: C378.simplificar(C378.corrida(p), r), r, cor }); else tuboCheio(Bf, pts, r, cor, seg, raio, tampa); };
    const F = fios(m); if (!F.length) return; const H = m.alturaPiso || 2.8, B = novoBuf(), objs = new Map((m.objects || []).map((o) => [o.id, o])), VERM = 0xdc2626, presilha = [];
    const med = (o) => { const d = OD().REG[o.tipo]; if (!d) return { W: +o.largura || 0.4, D: +o.profundidade || 0.4, H: +o.altura || 0.4, y0: 0 }; const M = d.modelos[OD().modeloDe(o)] || {}, q = OD().medidas(o, null, M); q.y0 = M.y0 || 0; if (G.ehCentral(o) && !(T3() && T3().ehPABX(o))) { q.H = Math.min(q.H, M.h || q.H); } return q; };
    const base = (o, q) => (o.piso || 0) * H + (typeof o.elevacao === 'number' ? o.elevacao : q.y0), mundo = (o, x, z) => { const a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return [o.x + x * c - z * s, o.y + x * s + z * c]; };
    /** onde o cabo entra em cada equipamento: { p: [x, y, z], cima: bool } */
    const entrada = (o, i) => { const q = med(o), y = base(o, q); if (G.ehJack(o)) { const [x, z] = mundo(o, 0.012 * (i % 5) - 0.02, -0.0072); return [x, y + 0.078, z]; } if (G.ehCentral(o)) { const t = T3(), px = t && t.ehPABX(o), [x, z] = mundo(o, clamp(-q.W / 2 + 0.04 + (i % 40) * 0.008, -q.W / 2 + 0.02, q.W / 2 - 0.02), px ? -q.D / 2 + 0.015 : 0); return [x, y + q.H, z]; } const [x, z] = mundo(o, 0, -q.D / 2); return [x, y + Math.min(0.03, q.H / 2), z]; };
    /** sobe até o teto, corre em L (paralelo ao DG / à parede) e desce no destino; i = lugar no feixe */
    const teto = (A, C, ang, i, r, cor, pisoA, pisoC) => {
      const c = Math.cos(ang), s = Math.sin(ang), loc = (p) => [(p[0] - A[0]) * c + (p[2] - A[2]) * s, -(p[0] - A[0]) * s + (p[2] - A[2]) * c], W = (x, y, z) => [A[0] + x * c - z * s, y, A[2] + x * s + z * c], [dx, dz] = loc(C), y1 = (pisoA + 1) * H - 0.012 - r, k = i % 14, folga = 0.012 + k * (r * 2 + 0.002), zr = dz >= -0.02 ? dz + folga * (dz > 0.2 ? -1 : 1) : dz + folga, y2 = y1 - r * 2 - 0.001;
      const P = [A, W(0, y1, 0), W(0, y1, zr), W(0, y2, zr), W(dx, y2, zr)]; if (Math.abs(zr - dz) > 0.001) P.push(W(dx, y2, dz)); P.push(C); tubo(B, P.filter((p, j) => !j || Math.hypot(p[0] - P[j - 1][0], p[1] - P[j - 1][1], p[2] - P[j - 1][2]) > 1e-4), r, cor, 6, 0.03, true);
      const pr = (x, y, z, ao) => presilha.push([...W(x, y, z), ang + (ao ? 0 : Math.PI / 2), r, (pisoA + 1) * H]); const n1 = Math.floor(Math.abs(zr) / 1.2), n2 = Math.floor(Math.abs(dx) / 1.2); for (let q = 1; q <= n1; q++) pr(0, y1, zr * q / (n1 + 1), false); for (let q = 1; q <= n2; q++) pr(dx * q / (n2 + 1), y2, zr, true);
    };
    /** corre pelas paredes, junto do teto (grafo das paredes do piso, menor caminho); sem parede que ligue as duas pontas, vai pelo teto */
    const grafos = {}, lugar = {};
    const grafo = (p) => { if (grafos[p]) return grafos[p]; const Wl = (m.walls || []).filter((w) => (w.piso || 0) === p && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > 0.05), N = [], no = (x, z) => { for (let i = 0; i < N.length; i++) if (Math.hypot(N[i].x - x, N[i].z - z) < 0.16) return i; N.push({ x, z, v: [] }); return N.length - 1; };
      const arestas = Wl.map((w) => { const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz, ts = [0, 1]; Wl.forEach((q) => { if (q === w) return; [[q.x1, q.y1], [q.x2, q.y2]].forEach(([x, z]) => { const t = ((x - w.x1) * dx + (z - w.y1) * dz) / L2; if (t > 0 && t < 1 && Math.hypot(w.x1 + dx * t - x, w.y1 + dz * t - z) < 0.16) ts.push(t); }); const ex = q.x2 - q.x1, ez = q.y2 - q.y1, det = dx * ez - dz * ex; if (Math.abs(det) > 1e-6) { const t = ((q.x1 - w.x1) * ez - (q.y1 - w.y1) * ex) / det, u = ((q.x1 - w.x1) * dz - (q.y1 - w.y1) * dx) / det; if (t > 0 && t < 1 && u > 0 && u < 1) ts.push(t); } });
        const ns = [...new Set(ts.sort((a, b) => a - b).map((t) => no(w.x1 + dx * t, w.y1 + dz * t)))]; for (let i = 1; i < ns.length; i++) { const a = ns[i - 1], b = ns[i], d = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); N[a].v.push([b, d]); N[b].v.push([a, d]); } return { w, ns }; }); return (grafos[p] = { N, arestas }); };
    const naParede = (g, x, z) => { let b = null; g.arestas.forEach((e) => { const w = e.w, dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz, t = clamp(((x - w.x1) * dx + (z - w.y1) * dz) / L2, 0, 1), px = w.x1 + dx * t, pz = w.y1 + dz * t, d = Math.hypot(px - x, pz - z); if (d < 0.35 && (!b || d < b.d)) b = { d, e, x: px, z: pz }; }); return b; };
    const caminho = (p, A, C) => {
      const g = grafo(p), a = naParede(g, A[0], A[2]), c = naParede(g, C[0], C[2]); if (!a || !c) return null; const N = g.N, entre = (q) => { let i0 = q.e.ns[0], i1 = q.e.ns[1]; for (let i = 1; i < q.e.ns.length; i++) { const u = N[q.e.ns[i - 1]], v = N[q.e.ns[i]]; if ((q.x - u.x) * (q.x - v.x) + (q.z - u.z) * (q.z - v.z) <= 1e-6) { i0 = q.e.ns[i - 1]; i1 = q.e.ns[i]; } } return [i0, i1].filter((i) => i != null); };
      const na = entre(a), nc = entre(c), mesmo = a.e === c.e; let melhor = mesmo ? { d: Math.hypot(a.x - c.x, a.z - c.z), P: [] } : null; const D = new Array(N.length).fill(Infinity), ant = new Array(N.length).fill(-1), feito = new Uint8Array(N.length); na.forEach((i) => { D[i] = Math.hypot(N[i].x - a.x, N[i].z - a.z); });
      if (!mesmo) for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!feito[i] && D[i] < Infinity && (u < 0 || D[i] < D[u])) u = i; if (u < 0) break; feito[u] = 1; if (nc.indexOf(u) >= 0) { const d = D[u] + Math.hypot(N[u].x - c.x, N[u].z - c.z); if (!melhor || d < melhor.d) { const P = []; for (let k = u; k >= 0; k = ant[k]) P.unshift([N[k].x, N[k].z]); melhor = { d, P }; } } if (melhor && D[u] > melhor.d) break; N[u].v.forEach(([v, d]) => { if (D[u] + d < D[v]) { D[v] = D[u] + d; ant[v] = u; } }); }
      if (!melhor || melhor.d > 3 * Math.hypot(A[0] - C[0], A[2] - C[2]) + 12) return null; const P = [[a.x, a.z], ...melhor.P, [c.x, c.z]].filter((q, i, L) => !i || Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > 0.02); return { P, a, c };
    };
    const passar = (A, C, ang, i, r, cor, pA, pC) => {
      if (moldado378(A, C, r, cor)) return;   /* [378ª] */
      const k = pA === pC && caminho(pA, A, C); if (!k || k.P.length < 2) return teto(A, C, ang, i, r, cor, pA, pC); const P = k.P, esp = ((k.a.e.w.espessura || 0.12) / 2) + r + 0.0008, d0 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], lado = (d0[0] * (A[2] - P[0][1]) - d0[1] * (A[0] - P[0][0])) >= 0 ? 1 : -1, n = P.map((q, j) => { const e = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [-z / l * lado, x / l * lado]; }, a = j ? e(P[j - 1], q) : null, b = j < P.length - 1 ? e(q, P[j + 1]) : null; if (!a || !b) return a || b; const s = [a[0] + b[0], a[1] + b[1]], q2 = s[0] * a[0] + s[1] * a[1]; return Math.abs(q2) < 0.05 ? a : [s[0] / q2, s[1] / q2]; });
      const alt = (w) => (+w.elevacaoBase || 0) + (w.height || 2.6), hP = Math.min(alt(k.a.e.w), alt(k.c.e.w)), vez = (lugar[pA] = (lugar[pA] == null ? -1 : lugar[pA]) + 1), y = pA * H + hP - 0.05 - (vez % 24) * (2 * r + 0.0022), S = P.map((q, j) => [q[0] + n[j][0] * esp, y, q[1] + n[j][1] * esp]);
      /* a ponta sobe no próprio x da entrada; a face da parede é a do lado do aparelho */
      const pA0 = [A[0], y, A[2]], pC0 = [C[0], y, C[2]], pts = [A, pA0, ...S, pC0, C]; tubo(B, pts, r, cor, 6, 0.02, true);
      for (let j = 1; j < S.length; j++) { const a = S[j - 1], b = S[j], l = Math.hypot(b[0] - a[0], b[2] - a[2]), q = Math.floor(l / 1); for (let t = 1; t <= q; t++) { const f = t / (q + 1), nx = -(b[2] - a[2]) / l * lado, nz = (b[0] - a[0]) / l * lado; presilha.push([a[0] + (b[0] - a[0]) * f, y, a[2] + (b[2] - a[2]) * f, Math.atan2(b[2] - a[2], b[0] - a[0]), r, null, nx, nz]); } }
    };
    const conta = {}; const prox = (id) => (conta[id] = (conta[id] == null ? -1 : conta[id]) + 1);
    /* 1) um cabo só por equipamento ligado ao DG, saindo do mesmo ponto em que entra na caixa */
    (m.objects || []).filter(ehDG).forEach((dg) => { const L = layout(dg); if (!L) return; const y0 = base(dg, med(dg)); cabosDe(m, dg, L).forEach((c, i) => {
      const o = objs.get(c.ou); if (!o) return; quem378 = { dg: dg.id, ou: o.id, fios: c.pares.map((q) => q.f.id) }; if (ehDG(o) && (dg.piso || 0) > (o.piso || 0)) return; if (ehDG(o) && (dg.piso || 0) === (o.piso || 0) && dg.id > o.id) return;
      const [x, z] = mundo(dg, c.x, c.z), A = [x, y0 + L.cy + L.ih / 2 + 0.001, z], ok = c.pares.every((p) => p.ok), r = c.d / 2; let C;
      if (ehDG(o)) { const L2 = layout(o), c2 = L2 && cabosDe(m, o, L2).find((q) => q.ou === dg.id); if (!c2) return; const [x2, z2] = mundo(o, c2.x, c2.z); C = [x2, base(o, med(o)) + L2.cy + L2.ih / 2 + 0.001, z2];
        if ((o.piso || 0) !== (dg.piso || 0)) { if (moldado378(A, C, r, ok ? CAPA : VERM, 8)) return;   /* prumada: sobe ao lado do DG de cima e entra por cima dele */
          const lado = mundo(o, -L2.W / 2 - 0.03 - i * 0.012, L2.sob ? L2.zFundo + 0.012 : L2.zw - 0.02), top = C[1] + 0.07, yT = ((dg.piso || 0) + 1) * H - 0.012 - r; tubo(B, [A, [A[0], yT, A[2]], [lado[0], yT, lado[1]], [lado[0], top, lado[1]], [C[0], top, C[2]], C], r, ok ? CAPA : VERM, 8, 0.03, true); return; } }
      else C = entrada(o, prox(o.id)); passar(A, C, +dg.angulo || 0, i, r, ok ? CAPA : VERM, dg.piso || 0, o.piso || 0);
    }); });
    /* 2) tomada direta na central, extensões e o cordão do aparelho */
    F.forEach((f, i) => {
      if (f.pa || f.pb) return; const a = objs.get(f.a), b = objs.get(f.b); if (!a || !b) return; const ok = G.fioOk(m, f).ok; quem378 = { a: a.id, b: b.id, fios: [f.id] };
      if (f.tipo === 'cordao' || f.tipo === 'extensao') { cordao(B, a, b, ok ? 0x2b2d31 : VERM); return; }
      const [j, c] = G.ehCentral(a) ? [b, a] : [a, b]; quem378 = { a: j.id, b: c.id, fios: [f.id] }; passar(entrada(j, prox(j.id)), entrada(c, prox(c.id)), +j.angulo || 0, i, 0.0021, ok ? CAPA : VERM, j.piso || 0, c.piso || 0);
    });
    /** cordão: sai de trás do aparelho, vai até a beira do móvel em que está, desce, corre rente ao piso e sobe na tomada */
    function cordao(Bf, a, b, cor) {
      const qa = med(a), A = (() => { const [x, z] = mundo(a, 0, -qa.D / 2 + 0.004); return [x, base(a, qa) + Math.min(0.012, qa.H / 2), z]; })(), qb = med(b), Z = G.ehJack(b) ? (() => { const [x, z] = mundo(b, 0, 0.016); return [x, base(b, qb) + 0.034, z]; })() : (() => { const [x, z] = mundo(b, 0, -qb.D / 2 + 0.004); return [x, base(b, qb) + 0.012, z]; })();
      const chao = (a.piso || 0) * H + 0.004, d = [Z[0] - A[0], Z[2] - A[2]], L = Math.hypot(...d) || 1, u = [d[0] / L, d[1] / L], P = [A]; let sai = 0.06;
      if (A[1] - chao > 0.15) {   /* móvel de apoio: anda por cima dele até a beira, na direção da tomada */
        const sup = (m.objects || []).find((o) => { if (o === a || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, a) : (o.piso || 0) === (a.piso || 0))) return false; const q = med(o), t = base(o, q) + q.H; if (Math.abs(t - base(a, qa)) > 0.06) return false; const an = +o.angulo || 0, c = Math.cos(an), s = Math.sin(an), x = (a.x - o.x) * c + (a.y - o.y) * s, z = -(a.x - o.x) * s + (a.y - o.y) * c; return Math.abs(x) <= q.W / 2 && Math.abs(z) <= q.D / 2; });
        if (sup) { const q = med(sup), an = +sup.angulo || 0, c = Math.cos(an), s = Math.sin(an); for (let k = 0; k < 400; k++) { const t = k * 0.01, px = A[0] + u[0] * t - sup.x, pz = A[2] + u[1] * t - sup.y, x = px * c + pz * s, z = -px * s + pz * c; sai = t + 0.012; if (Math.abs(x) > q.W / 2 || Math.abs(z) > q.D / 2) break; } }
        else if (qa.y0 > 0.5) sai = 0.02;
      }
      sai = Math.min(sai, L * 0.92); const B1 = [A[0] + u[0] * sai, A[1], A[2] + u[1] * sai], frente = G.ehJack(b) ? mundo(b, 0, 0.045) : [Z[0], Z[2]], Zf = [frente[0], Z[1], frente[1]];
      const N378 = nos378(); if (N378) { tubo(Bf, [A, B1, ...N378, Zf, Z], 0.0019, cor, 6, 0.03, true); return; }   /* [378ª] cordão moldado */
      P.push(B1); if (L > 0.25) { P.push([B1[0], chao, B1[2]], [Zf[0], chao, Zf[2]]); } else { const ym = Math.max(chao, Math.min(A[1], Z[1]) - 0.08); P.push([(B1[0] + Zf[0]) / 2, ym, (B1[2] + Zf[2]) / 2]); } P.push(Zf, Z); tubo(Bf, P, 0.0019, cor, 6, 0.03, true);
    }
    if (C378) { if (!itens378.length) return; const ms = C378.malha(T, itens378); ms.name = 'telecom:cabos377'; g.add(ms); return true; }   /* [378ª] */
    /* abraçadeiras: prendem o cabo no teto a cada 1,2 m */
    presilha.forEach(([x, y, z, a, r, t, nx, nz]) => { if (t == null) { const C = hex(0xe8eaec), ux = Math.cos(a), uz = Math.sin(a), f = r + 0.0012, V = (s, e, h) => { B.pos.push(x + ux * s * 0.004 + nx * e, y + h * (r + 0.0013), z + uz * s * 0.004 + nz * e); }, face = (n, L) => { const b0 = B.pos.length / 3; L.forEach((q) => { V(...q); B.nor.push(...n); B.cor.push(...C); }); const P = (i) => B.pos.slice((b0 + i) * 3, (b0 + i) * 3 + 3), [A1, B1, C1] = [P(0), P(1), P(2)], cr = [(B1[1] - A1[1]) * (C1[2] - A1[2]) - (B1[2] - A1[2]) * (C1[1] - A1[1]), (B1[2] - A1[2]) * (C1[0] - A1[0]) - (B1[0] - A1[0]) * (C1[2] - A1[2]), (B1[0] - A1[0]) * (C1[1] - A1[1]) - (B1[1] - A1[1]) * (C1[0] - A1[0])]; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) B.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); else B.idx.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); }; const e0 = -r - 0.0008;
      face([nx, 0, nz], [[-1, f, -1], [1, f, -1], [1, f, 1], [-1, f, 1]]); face([0, 1, 0], [[-1, e0, 1], [1, e0, 1], [1, f, 1], [-1, f, 1]]); face([0, -1, 0], [[-1, e0, -1], [1, e0, -1], [1, f, -1], [-1, f, -1]]); face([ux, 0, uz], [[1, e0, -1], [1, f, -1], [1, f, 1], [1, e0, 1]]); face([-ux, 0, -uz], [[-1, e0, -1], [-1, f, -1], [-1, f, 1], [-1, e0, 1]]); return; } const c = Math.cos(a), s = Math.sin(a), h = t - y + r + 0.0012, y0 = y - r - 0.0012, k = B.pos.length / 3, C = hex(0xe8eaec), hx = 0.004, hz = r + 0.0016, V = [], q = (n, vs) => { const b0 = B.pos.length / 3; vs.forEach(([a1, b1, c1]) => { const px = a1 * hx, pz = c1 * hz; B.pos.push(x + px * c - pz * s, y0 + (b1 ? h : 0), z + px * s + pz * c); B.nor.push(n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c); B.cor.push(...C); }); B.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };
      q([0, -1, 0], [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]); q([0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]); q([0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]); q([1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]); q([-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]); });
    if (!B.idx.length) return; const me = new T.Mesh(geometria(T, B), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 })); me.name = 'telecom:cabos377'; me.castShadow = false; me.receiveShadow = true; g.add(me); return true;
  }

  /* fio cuja ponta não existe mais (bloco tirado do DG, placa de ramais tirada do PABX) = rompido */
  (function ganchoFio(n) { const G = GT(); if (!G || !G.fioOk) { if (n < 300) setTimeout(() => ganchoFio(n + 1), 200); return; } if (G._dg377) return; G._dg377 = true; const f0 = G.fioOk.bind(G);
    G.fioOk = function (map, f) { const r = f0(map, f); if (!r.ok || (!f.pa && !f.pb)) return r; for (const [id, p] of [[f.a, f.pa], [f.b, f.pb]]) { if (!p) continue; const o = porId(id, map); if (ehDG(o)) { if (!valido(o, p)) return { ok: false, motivo: 'o bloco B' + (bp(p)[0] + 1) + ' foi retirado do DG' }; } else if (o && G.ehCentral(o)) { const q = portas(o); if (!q || q.ramais.concat(q.troncos).indexOf(p) < 0) return { ok: false, motivo: 'a porta ' + p + ' não existe mais em ' + nomeDe(o) }; } } return r; };
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  })(0);

  /* ═════════════ janela: painel de ligações ═════════════ */
  const CSS = `.dg377{position:fixed;right:18px;top:62px;bottom:18px;width:min(980px,calc(100vw - 36px));z-index:11900;display:flex;flex-direction:column;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.55);font:13px system-ui,sans-serif;overflow:hidden}
.dg377 header{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#334155);cursor:move;user-select:none}.dg377 header b{font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dg377 .barra{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--border,#334155)}.dg377 .barra label{display:flex;gap:5px;align-items:center;font-size:12px}
.dg377 .corpo{flex:1;display:flex;min-height:0}.dg377 .quadro{flex:1;overflow:auto;background:#8a6a45;padding:10px}.dg377 .quadro svg{display:block;margin:auto}
.dg377 .lista{width:300px;flex:none;overflow:auto;border-left:1px solid var(--border,#334155);padding:8px 10px}.dg377 .lista h4{margin:10px 0 4px;font-size:12px;opacity:.85}.dg377 .lista h4:first-child{margin-top:0}
.dg377 .eq{display:flex;gap:6px;align-items:center;width:100%;text-align:left;padding:5px 7px;margin:2px 0;border:1px solid var(--border,#334155);border-radius:7px;background:transparent;color:inherit;cursor:pointer;font:12px system-ui}.dg377 .eq:hover{background:rgba(96,165,250,.14)}.dg377 .eq.sel{outline:2px solid #facc15}.dg377 .eq span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dg377 .eq small{opacity:.75;white-space:nowrap}
.dg377 .pts{display:flex;flex-wrap:wrap;gap:3px;margin:3px 0 6px}.dg377 .pts button{min-width:30px;padding:3px 4px;border-radius:5px;border:1px solid var(--border,#475569);background:transparent;color:inherit;font:11px system-ui;cursor:pointer}.dg377 .pts button.uso{background:#166534;color:#fff;border-color:#22c55e}.dg377 .pts button.tr{border-style:dashed}.dg377 .pts button.sel{outline:2px solid #facc15}
.dg377 select{width:auto!important;min-width:66px;height:30px;padding:2px 24px 2px 8px;font-size:12px;border-radius:7px}.dg377 .btn{width:auto;padding:5px 11px;min-height:30px;font-size:12px;white-space:nowrap}
.dg377 .msg{padding:8px 12px;border-top:1px solid var(--border,#334155);min-height:34px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.dg377 .msg .t{flex:1;min-width:200px}
.dg377 .par{cursor:pointer}.dg377 .par:hover .fx{fill:#fff7cc}.dg377 .fio{cursor:pointer}.dg377 .fio:hover{filter:brightness(1.35)}.dg377 .nomeb{cursor:text}
@media (max-width:760px){.dg377{left:6px;right:6px;width:auto;top:50px;bottom:6px}.dg377 .corpo{flex-direction:column}.dg377 .lista{width:auto;max-height:42%;border-left:0;border-top:1px solid var(--border,#334155)}}`;
  let J = null;   /* { el, dg, sel: { tipo:'par'|'eq', … }, corJ, fio, teste } */
  const BW = 74, GAP = 98, PH = 17, CAB = 30, RH = CAB + PH * 10 + 54;
  const fechar = () => { if (J) { J.el.remove(); J = null; } escolhido = null; marcar(); };
  function dizer(t, ruim) { if (!J) return; J.txt = t; J.ruim = !!ruim; const q = J.el.querySelector('.msg .t'); if (q) { q.textContent = t; q.style.color = ruim ? '#fca5a5' : ''; } }
  function abrir(o, foco) {
    if (!ehDG(o)) return null; if (J && J.dg === o.id) { if (foco) escolher(foco); return J.el; } fechar(); try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ }
    if (!document.getElementById('dg377-css')) { const s = document.createElement('style'); s.id = 'dg377-css'; s.textContent = CSS; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'dg377'; el.setAttribute('data-janela374', 'temporaria'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ligações do DG');
    J = { el, dg: o.id, sel: null, fio: null, teste: null, cor: J_cor, txt: 'Clique em um par do bloco e depois em outro par (jumper) ou em um equipamento da lista (cabo).' };
    el.innerHTML = '<header><b></b><button type="button" class="btn sm" data-porta></button><button type="button" class="btn sm" data-x title="Fechar (Esc)" style="background:#dc2626;color:#fff">✕</button></header><div class="barra"></div><div class="corpo"><div class="quadro"></div><div class="lista"></div></div><div class="msg"></div>'; document.body.appendChild(el);
    ['pointerdown', 'mousedown', 'wheel', 'dblclick', 'contextmenu'].forEach((t) => el.addEventListener(t, (ev) => ev.stopPropagation())); el.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape') ev.stopPropagation(); });
    const h = el.querySelector('header'); h.addEventListener('pointerdown', (ev) => { if (ev.target.closest('button')) return; const r = el.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.right = el.style.bottom = 'auto'; const mv = (e) => { el.style.left = clamp(e.clientX - dx, 0, innerWidth - 120) + 'px'; el.style.top = clamp(e.clientY - dy, 0, innerHeight - 40) + 'px'; }, up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); }; mv(ev); addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); });
    el.addEventListener('click', clique); el.addEventListener('change', mudou); pintarJanela(); if (foco) escolher(foco); return el;
  }
  let J_cor = 'vermelho';
  const portaAberta = (o) => { const V = V3(), e = V && V._engine, v = Vivos.get(o.id); if (!e || !v || !v.marca) return null; let r = v.marca; while (r && !(r.userData && r.userData.odTipo)) r = r.parent; let g = null; if (r) r.traverse((n) => { if (n.userData && n.userData.odMovel && n.userData.odMovel.chave === 'porta') g = n; }); return g; };
  function escolher(par) { if (!J) return; J.fio = null; J.sel = par ? { tipo: 'par', par } : null; escolhido = par ? { dg: J.dg, par } : null; marcar(); pintarJanela(); }
  const curto = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const etiq = (t) => { const r = t.replace(/^(Telefone|Aparelho|Tomada telefônica)\s+(d[aeo]s?\s+)?/i, ''); return r.length > 2 ? r : t.replace(/^Telefone/i, 'Tel.'); };   /* "Telefone da recepção" → "recepção": cabe na etiqueta do cabo */
  function svgBlocos(m, dg, L) {
    const cols = Math.max(1, Math.min(L.porLinha, L.blocos.length)), W = cols * (BW + GAP) + GAP * 0.6, Hh = L.linhas * RH + 6, nome = (dg.dg && dg.dg.rotulos) || {}, pri = L.blocos.map((b) => L.blocos.findIndex((q) => q.linha === b.linha)), X = (i) => GAP + (i - pri[i]) * (BW + GAP), Y = (i) => L.blocos[i].linha * RH + 6, yp = (k) => { const [b, p] = bp(k); return Y(b) + CAB + PH * (p + 0.5); }, T = J.teste, luz = (f) => T && T.fios.indexOf(f) >= 0; let s = '';
    for (let li = 0; li < L.linhas; li++) s += '<rect x="' + (GAP - 12) + '" y="' + (li * RH + 14) + '" width="' + (W - GAP) + '" height="9" rx="2" fill="#aeb4ba"/><rect x="' + (GAP - 12) + '" y="' + (li * RH + 6 + CAB + PH * 10 - 2) + '" width="' + (W - GAP) + '" height="9" rx="2" fill="#aeb4ba"/>';
    L.blocos.forEach((b, i) => {
      const x = X(i), y = Y(i); s += '<g><rect x="' + x + '" y="' + y + '" width="' + BW + '" height="' + (CAB + PH * 10 + 6) + '" rx="4" fill="#dfe2e6" stroke="#8d949b"/><g class="nomeb" data-nome="' + i + '"><title>Clique para dar um nome ao bloco (sai na etiqueta do 3D)</title><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="' + (BW - 10) + '" height="19" rx="2" fill="#fffef5" stroke="#c9c4ad"/><text x="' + (x + 9) + '" y="' + (y + 18.5) + '" font-size="11.5" font-weight="700" fill="#111">B' + (i + 1) + '<tspan font-weight="500" font-size="9.5" dx="4">' + esc(curto(nome[i] || '', 9)) + '</tspan></text></g>';
      for (let p = 0; p < 10; p++) {
        const k = chave(i, p), yy = y + CAB + PH * p, c = cabosDoPar(m, dg, k)[0], sel = J.sel && J.sel.tipo === 'par' && J.sel.par === k, on = T && T.pares.some((q) => q.dg === dg.id && q.par === k);
        s += '<g class="par" data-par="' + k + '" tabindex="0" role="button" aria-label="Par ' + nomePar(k) + '"><title>' + esc(dica(m, dg, k)) + '</title><rect class="fx" x="' + (x + 3) + '" y="' + (yy + 1) + '" width="' + (BW - 6) + '" height="' + (PH - 2) + '" rx="2" fill="' + (sel ? '#fde047' : on ? '#bbf7d0' : '#eceef1') + '"/><rect x="' + (x + 8) + '" y="' + (yy + PH / 2 - 1.6) + '" width="20" height="3.2" fill="#24262a"/><rect x="' + (x + BW - 28) + '" y="' + (yy + PH / 2 - 1.6) + '" width="20" height="3.2" fill="#24262a"/><text x="' + (x + BW / 2) + '" y="' + (yy + PH / 2 + 3.6) + '" font-size="9.5" text-anchor="middle" fill="#374151">' + (p + 1) + '</text></g>';
        if (c) { const o = porId(c.ou, m), cen = o && GT().ehCentral(o), cor = !GT().fioOk(m, c.f).ok ? '#dc2626' : cen ? '#1d4ed8' : ehDG(o) ? '#7e22ce' : '#15803d', t = cen ? c.pou || '' : ehDG(o) ? nomePar(c.pou) : curto(etiq(outroLado(m, c)), 11); s += '<g class="fio" data-fio="' + esc(c.f.id) + '"><title>' + esc('Cabo: ' + outroLado(m, c) + ' (clique para escolher e tirar)') + '</title><rect x="' + (x - 60) + '" y="' + (yy + 2) + '" width="56" height="' + (PH - 4) + '" rx="3" fill="' + cor + '" stroke="' + (J.fio === c.f.id ? '#fde047' : luz(c.f) ? '#4ade80' : 'none') + '" stroke-width="2"/><text x="' + (x - 57) + '" y="' + (yy + PH / 2 + 3.2) + '" font-size="9" fill="#fff"' + (t.length > 9 ? ' textLength="50" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(t) + '</text><path d="M' + (x - 4) + ' ' + (yy + PH / 2) + 'h12" stroke="' + cor + '" stroke-width="2.4"/></g>'; }
      }
      s += '</g>';
    });
    const JJ = fios(m).filter((f) => f.tipo === 'jumper' && f.a === dg.id && valido(dg, f.pa) && valido(dg, f.pb)), nCh = {};
    JJ.forEach((f, n) => {
      const [a, b] = [f.pa, f.pb].sort((q, r) => bp(q)[0] - bp(r)[0]), ba = bp(a)[0], bb = bp(b)[0], xa = X(ba) + BW, xb = X(bb) + BW, ca = xa + 3 + (nCh[ba] = (nCh[ba] || 0) + 1) * 3.1, cb = ba === bb ? ca : xb + 3 + (nCh[bb] = (nCh[bb] || 0) + 1) * 3.1, cor = JUMPER[f.cor] || JUMPER.vermelho, h = (v) => '#' + v.toString(16).padStart(6, '0'), y1 = Y(ba) + CAB + PH * 10 + 11 + (n % 12) * 3.1; let d = 'M' + (xa - 10) + ' ' + yp(a) + 'H' + ca;
      if (ba === bb) d += 'V' + yp(b) + 'H' + (xb - 10); else if (L.blocos[ba].linha === L.blocos[bb].linha) d += 'V' + y1 + 'H' + cb + 'V' + yp(b) + 'H' + (xb - 10); else { const xd = W - 6 - (n % 12) * 2.2, y2 = Y(bb) + CAB + PH * 10 + 11 + (n % 12) * 3.1; d += 'V' + y1 + 'H' + xd + 'V' + y2 + 'H' + cb + 'V' + yp(b) + 'H' + (xb - 10); }
      const sel = J.fio === f.id, on = luz(f); s += '<g class="fio" data-fio="' + esc(f.id) + '"><title>' + esc('Jumper ' + nomePar(f.pa) + ' ↔ ' + nomePar(f.pb) + ' (clique para escolher e tirar)') + '</title><path d="' + d + '" fill="none" stroke="transparent" stroke-width="8"/>' + (sel || on ? '<path d="' + d + '" fill="none" stroke="' + (sel ? '#fde047' : '#4ade80') + '" stroke-width="6" stroke-linejoin="round"/>' : '') + '<path d="' + d + '" fill="none" stroke="' + h(cor.c[0]) + '" stroke-width="2.6" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + h(cor.c[1]) + '" stroke-width="2.6" stroke-dasharray="5 5" stroke-linejoin="round"/></g>';
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" font-family="system-ui,sans-serif">' + s + '</svg>';
  }
  function dica(m, dg, k) { const c = cabosDoPar(m, dg, k)[0], j = jumpersDoPar(m, dg, k), r = circuito(m, dg.id, k); return nomePar(k) + (c ? ' · cabo: ' + outroLado(m, c) : ' · sem cabo') + (j.length ? ' · jumper para ' + j.map((x) => nomePar(x.pou)).join(' e ') : '') + (r.centrais.length && r.fones.length ? ' · ' + r.centrais.map((x) => nomeDe(x.o) + (x.porta ? ' (' + nomePorta(x.porta) + ')' : '')).join(', ') + ' ⇄ ' + r.fones.map(nomeDe).join(', ') : ''); }
  const numero = (m, o) => { const T = m.telefonia || {}; return (T.ramais360 || {})[o.id] || GT().numeroDe(m, o.id); };
  function pintarJanela() {
    if (!J) return; const m = mapa(), dg = porId(J.dg, m); if (!m || !dg) { fechar(); return; } const L = layout(dg), E = equipamentos(m, dg), G = GT(), el = J.el, pt = portaAberta(dg), qd = el.querySelector('.quadro'), ls = el.querySelector('.lista'), rol = [qd.scrollLeft, qd.scrollTop, ls.scrollTop];
    if (J.teste) J.teste = Object.assign(circuito(m, J.teste.id), { id: J.teste.id });
    el.querySelector('header b').textContent = '☎️ Ligações: ' + nomeDe(dg); const bpt = el.querySelector('[data-porta]'); bpt.style.display = pt ? '' : 'none'; if (pt) bpt.textContent = ((porId(J.dg).abertos || {}).porta) ? '🚪 Fechar a porta' : '🚪 Abrir a porta';
    el.querySelector('.barra').innerHTML = '<button type="button" class="btn btn-primary btn-sm" data-tudo title="Central nos primeiros blocos, telefones nos seguintes e um jumper para cada telefone sem linha">⚡ Ligar tudo</button><button type="button" class="btn btn-sm" data-limpar title="Tira os cabos e os jumpers deste DG">🧹 Tirar tudo</button><label>Cor do jumper <select data-cor>' + Object.keys(JUMPER).map((k) => '<option value="' + k + '"' + (J.cor === k ? ' selected' : '') + '>' + JUMPER[k].rot + '</option>').join('') + '</select></label><label>Blocos <button type="button" class="btn btn-sm" data-bl="-1" aria-label="Tirar um bloco">−</button><b>' + L.n + '</b><button type="button" class="btn btn-sm" data-bl="1" aria-label="Pôr mais um bloco">+</button></label>';
    qd.innerHTML = L.n ? svgBlocos(m, dg, L) : '<p style="color:#fff">O DG está sem blocos. Use o + da barra de cima.</p>';
    const sel = J.sel && J.sel.tipo === 'eq' ? J.sel : null; let h = '';
    h += '<h4>🏢 Centrais</h4>'; if (!E.cen.length) h += '<div style="font-size:12px;opacity:.8">Nenhuma central telefônica no mapa.</div>';
    E.cen.forEach((c) => { const p = portas(c), b = (q) => { const u = doBorne(m, c.id, q)[0], d = u && ehDG(porId(u.ou, m)) ? (u.ou === dg.id ? '' : nomeDe(porId(u.ou, m)) + ' ') + nomePar(u.pou) : ''; return '<button type="button" class="' + (u ? 'uso ' : '') + (q[0] === 'T' ? 'tr ' : '') + (sel && sel.id === c.id && sel.borne === q ? 'sel' : '') + '" data-eq="' + esc(c.id) + '" data-borne="' + q + '" title="' + esc(nomePorta(q) + (q[0] === 'R' ? ' (número ' + (p.ramal0 + +q.slice(1) - 1) + ')' : q[0] === 'T' ? ': linha que vem da rua' : '') + (u ? ' → ' + d : ' — livre')) + '">' + q + '</button>'; }; const abertas = p.ramais.filter((q, i) => i < 16 || doBorne(m, c.id, q).length || (J.mais && J.mais[c.id]));
      h += '<div style="font-size:12px"><b>' + esc(nomeDe(c)) + '</b> <small style="opacity:.75">' + (p.pabx ? p.ramais.length + ' ramais' : 'pública') + '</small></div><div class="pts">' + abertas.map(b).join('') + (abertas.length < p.ramais.length ? '<button type="button" data-mais="' + esc(c.id) + '">…</button>' : '') + p.troncos.map(b).join('') + '</div>'; });
    h += '<h4>☎️ Telefones e tomadas</h4>'; if (!E.fones.length && !E.tomadas.length) h += '<div style="font-size:12px;opacity:.8">Nenhum telefone no mapa.</div>';
    E.fones.concat(E.tomadas).forEach((o) => { const p = parDe(m, o), jk = G.ehJack(o), r = jk ? null : G.linhaOk(m, o.id); h += '<button type="button" class="eq ' + (sel && sel.id === o.id ? 'sel' : '') + '" data-eq="' + esc(o.id) + '" title="' + esc(jk ? 'Tomada sem telefone' : r.ok ? 'Com linha' : 'Linha muda: ' + r.motivo) + '"><i style="font-style:normal">' + (jk ? '🔌' : r.ok ? '🟢' : '🔴') + '</i><span>' + esc(nomeDe(o)) + '</span><small>' + (r && r.ok ? 'nº ' + esc(numero(m, o)) + ' · ' : '') + (p ? (p.dg === dg.id ? '' : 'outro DG, ') + nomePar(p.par) : direta(m, o) ? 'direto na central' : 'sem cabo') + '</small></button>'; });
    if (E.dgs.length) { h += '<h4>🗄️ Outros DGs (prumada)</h4>'; E.dgs.forEach((o) => { const n = nBlocos(o), op = (q, k) => Array.from({ length: q }, (_, i) => '<option value="' + i + '">B' + (i + 1) + '</option>').join(''); h += '<div style="font-size:12px;margin:3px 0"><b>' + esc(nomeDe(o)) + '</b> <small style="opacity:.75">' + ((o.piso || 0) + 1) + 'º piso</small><div style="display:flex;gap:4px;align-items:center;margin-top:3px">Bloco <select data-de="' + esc(o.id) + '">' + op(L.n) + '</select> ↔ <select data-para="' + esc(o.id) + '">' + op(n) + '</select><button type="button" class="btn btn-sm" data-prumada="' + esc(o.id) + '" title="Cabo de 10 pares entre os dois blocos">Ligar 10 pares</button></div></div>'; }); }
    ls.innerHTML = h;
    const f = J.fio && fios(m).find((q) => q.id === J.fio); if (!f) J.fio = null;
    el.querySelector('.msg').innerHTML = '<span class="t" style="' + (J.ruim ? 'color:#fca5a5' : '') + '">' + esc(J.txt || '') + '</span>' + (f ? '<button type="button" class="btn btn-sm" data-tirar style="background:#dc2626;color:#fff">✂️ Tirar ' + (f.tipo === 'jumper' ? 'o jumper' : 'o cabo') + '</button>' : '') + (J.sel || J.fio || J.teste ? '<button type="button" class="btn btn-sm" data-nada>Desmarcar</button>' : '');
    [qd.scrollLeft, qd.scrollTop, ls.scrollTop] = rol;
  }
  function resposta(r, bom) { if (r.ok) { J.sel = null; escolhido = null; marcar(); dizer(bom); } else dizer(r.motivo, true); pintarJanela(); }
  function clique(ev) {
    const t = ev.target, m = mapa(), dg = J && porId(J.dg, m); if (!dg) return; const q = (s) => t.closest(s); let x;
    if (q('[data-x]')) return fechar();
    if (q('[data-porta]')) { const g = portaAberta(dg); if (g && window.Interacao) { Interacao.alternarMovel(g); setTimeout(pintarJanela, 60); } return; }
    if (q('[data-nada]')) { J.teste = null; escolher(null); return dizer('Clique em um par do bloco e depois em outro par (jumper) ou em um equipamento da lista (cabo).'); }
    if (q('[data-tudo]')) { const r = ligarTudo(dg.id); return resposta(r, r.ok ? r.n + ' telefone(s) ligado(s) pelo DG.' + (r.falta ? ' Ficaram ' + r.falta + ' de fora. ' + r.motivo : '') : ''); }
    if (q('[data-limpar]')) { const n = doDG(m, dg.id).length; if (!n) return dizer('Este DG não tem ligação nenhuma.'); if (!J.certeza) { J.certeza = true; setTimeout(() => { if (J) J.certeza = false; }, 5000); return dizer('Clique de novo em "Tirar tudo" para tirar ' + n + ' fio(s) deste DG.', true); } J.certeza = false; J.teste = null; return resposta(limpar(dg.id), 'Tudo retirado. Os telefones deste DG ficaram sem linha.'); }
    if ((x = q('[data-bl]'))) { const L = layout(dg), n = clamp(L.n + +x.dataset.bl, 0, L.porLinha * L.linhasMax); if (n === L.n) return dizer('Não cabe mais bloco nesta caixa (' + L.porLinha * L.linhasMax + '). Use uma caixa maior.', true); if (n < L.n && doDG(m, dg.id).some((f) => (f.a === dg.id && bp(f.pa)[0] >= n) || (f.b === dg.id && bp(f.pb)[0] >= n))) return dizer('O bloco B' + L.n + ' está em uso. Tire os fios dele antes.', true); gravar(dg, { blocos: n }); return pintarJanela(); }
    if ((x = q('[data-mais]'))) { (J.mais = J.mais || {})[x.dataset.mais] = true; return pintarJanela(); }
    if (q('[data-tirar]')) { const f = fios(m).find((y) => y.id === J.fio); J.fio = null; return resposta(soltar(f.id), f.tipo === 'jumper' ? 'Jumper ' + nomePar(f.pa) + ' ↔ ' + nomePar(f.pb) + ' retirado.' : 'Cabo retirado.'); }
    if ((x = q('[data-prumada]'))) { const id = x.dataset.prumada, a = +J.el.querySelector('[data-de="' + CSS_e(id) + '"]').value, b = +J.el.querySelector('[data-para="' + CSS_e(id) + '"]').value, r = ligarBloco(dg.id, a, id, b); return resposta(r, r.ok ? r.n + ' pares ligados: B' + (a + 1) + ' ↔ ' + nomeDe(porId(id, m)) + ' B' + (b + 1) + '.' : ''); }
    if ((x = q('[data-nome]'))) { const i = +x.dataset.nome, r = x.getBoundingClientRect(), inp = document.createElement('input'); inp.value = ((dg.dg || {}).rotulos || {})[i] || ''; inp.maxLength = 12; inp.placeholder = 'nome do bloco'; inp.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + Math.max(90, r.width) + 'px;z-index:11950;font:12px system-ui'; J.el.appendChild(inp); inp.focus(); inp.select(); let foi = false; const fim = (ok) => { if (foi) return; foi = true; const v = inp.value.trim(); inp.remove(); if (ok) { const R = Object.assign({}, (dg.dg || {}).rotulos || {}); if (v) R[i] = v; else delete R[i]; gravar(dg, { rotulos: R }); pintarJanela(); } }; inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') fim(true); if (e.key === 'Escape') fim(false); }); inp.addEventListener('blur', () => fim(true)); return; }
    if ((x = q('[data-fio]'))) { J.sel = null; escolhido = null; marcar(); J.fio = x.dataset.fio; const f = fios(m).find((y) => y.id === J.fio); if (f) dizer(f.tipo === 'jumper' ? 'Jumper entre ' + nomePar(f.pa) + ' e ' + nomePar(f.pb) + '.' : 'Cabo do par ' + nomePar(f.a === dg.id ? f.pa : f.pb) + ': ' + outroLado(m, { ou: f.a === dg.id ? f.b : f.a, pou: f.a === dg.id ? f.pb : f.pa }) + '.'); return pintarJanela(); }
    if ((x = q('[data-par]'))) {
      const k = x.dataset.par, s = J.sel; if (!s) { escolher(k); return dizer(dica(m, dg, k) + '. Agora clique no destino.'); }
      if (s.tipo === 'par') { if (s.par === k) { escolher(null); return dizer('Par desmarcado.'); } return resposta(ligarJumper(dg.id, s.par, k, J.cor), 'Jumper ligado: ' + nomePar(s.par) + ' ↔ ' + nomePar(k) + '.'); }
      return ligarEq(dg, k, s);
    }
    if ((x = q('[data-eq]'))) {
      const s = { tipo: 'eq', id: x.dataset.eq, borne: x.dataset.borne || null }, o = porId(s.id, m), p = parDe(m, o, s.borne);
      if (J.sel && J.sel.tipo === 'par' && !p) return ligarEq(dg, J.sel.par, s);
      if (p || (GT().ehAparelhoFixo(o) && GT().linhaOk(m, o.id).ok)) { J.sel = null; escolhido = p ? { dg: p.dg, par: p.par } : null; marcar(); J.fio = p && p.dg === dg.id ? p.f.id : null; const c = GT().ehAparelhoFixo(o); J.teste = c ? Object.assign(circuito(m, o.id), { id: o.id }) : null; dizer(caminhoTxt(m, o, s.borne)); return pintarJanela(); }
      J.fio = null; J.teste = null; J.sel = J.sel && J.sel.id === s.id && J.sel.borne === s.borne ? null : s; pintarJanela(); return dizer(J.sel ? nomeDe(o) + (s.borne ? ', ' + nomePorta(s.borne) : '') + ' escolhido. Clique no par do bloco em que o cabo vai entrar.' : 'Desmarcado.');
    }
  }
  const CSS_e = (s) => (window.CSS && window.CSS.escape ? window.CSS.escape(s) : s);
  function ligarEq(dg, par, s) { const m = mapa(), o = porId(s.id, m), r = ligarCabo(dg.id, par, s.id, s.borne || undefined); return resposta(r, r.ok ? 'Cabo ligado: ' + nomePar(par) + ' ↔ ' + nomeDe(o) + (r.fio.pa && r.fio.a === o.id ? ', ' + nomePorta(r.fio.pa) : '') + '.' : ''); }
  /** "Telefone da sala, ramal 203: B2‑1 → B1‑3 → PABX, ramal 3" */
  function caminhoTxt(m, o, borne) {
    const G = GT(); if (!G.ehAparelhoFixo(o)) { const p = parDe(m, o, borne), r = p && circuito(m, p.dg, p.par); return nomeDe(o) + (borne ? ', ' + nomePorta(borne) : '') + ': ' + (p ? 'par ' + nomePar(p.par) + (r.fones.length ? ' → ' + r.fones.map((q) => nomeDe(q) + ' (nº ' + numero(m, q) + ')').join(', ') : ', ainda sem telefone do outro lado (falta o jumper).') : 'livre'); }
    const r = G.linhaOk(m, o.id), nos = (r.nos || []).filter((n) => { const q = porId(n.split('#')[0], m); return q && ehDG(q); }).map((n) => nomePar(n.split('#')[1])); if (r.ok) return nomeDe(o) + ', nº ' + numero(m, o) + ': ' + (nos.length ? nos.join(' → ') + ' → ' : '') + nomeDe(r.centralObj) + (r.porta ? ', ' + nomePorta(r.porta) : '') + '. Linha OK.'; const p = parDe(m, o); return nomeDe(o) + ': linha muda. ' + (p && !jumpersDoPar(m, porId(p.dg, m), p.par).length ? 'O cabo chega ao par ' + nomePar(p.par) + ', mas falta o jumper até o par da central.' : r.motivo.charAt(0).toUpperCase() + r.motivo.slice(1));
  }
  function mudou(ev) { if (ev.target.matches('[data-cor]')) { J.cor = J_cor = ev.target.value; } }
  function gravar(dg, p) { const v = Object.assign({}, dg.dg || {}, p); if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(dg.id, { dg: v }); dg.dg = v; const o = porId(dg.id); if (o) o.dg = v; GT().salvar(mapa()); const e = V3() && V3()._engine; if (e && e.scene && V3()._map) refazer(e, o || dg); if (window.MapView) MapView._redrawDirty = true; }

  /* ═════════════ tecla E, painel de propriedades e botões nos telefones / centrais ═════════════ */
  let mao = null;   /* jumper começado pela mira: { dg, par } */
  function parMirado(m) {
    const o = m && m.obj; if (!ehDG(o) || !m.ponto || m.dist > 2.2 || !m.raiz) return null; const v = Vivos.get(o.id); if (!v || !v.marca || !v.marca.parent) return null; const p = v.marca.parent.worldToLocal(m.ponto.clone()); if (p.z < v.L.zb - 0.002 || p.z > v.L.zFace + 0.02) return null;
    for (let i = 0; i < v.L.blocos.length; i++) { const b = v.L.blocos[i]; if (Math.abs(p.x - b.x) > 0.0165) continue; const q = Math.round((b.y + 0.038 - p.y) / 0.0076); if (q >= 0 && q < 10 && Math.abs(b.y + 0.038 - q * 0.0076 - p.y) < 0.0042) return chave(i, q); } return null;
  }
  (function instalar(n) {
    const I = window.Interacao, d = OD(); if (!I || !I.registrar || !d || !d.REG || !d.REG['dg-telefonia'] || !d.REG['central-telefonica'] || !d.REG.telefone || !GT()) { if (n < 300) setTimeout(() => instalar(n + 1), 300); return; }
    I.registrar({ id: 'dg-par377', prioridade: 33, alvo(m) {
      const k = parMirado(m); if (!k) { if (!mao && escolhido && !J) { escolhido = null; marcar(); } return null; } const mp = mapa(), o = porId(m.obj.id, mp); if (!o) return null; if (!J && !mao) { escolhido = { dg: o.id, par: k }; marcar(); }
      if (mao && mao.dg === o.id) { if (mao.par === k) return { rotulo: 'largar o jumper começado em ' + nomePar(k), unica377: true, executar: () => { mao = null; toast('Jumper cancelado.'); } }; return { rotulo: 'ligar o jumper ' + nomePar(mao.par) + ' ↔ ' + nomePar(k), unica377: true, executar: () => { const a = mao.par; mao = null; escolhido = null; const r = ligarJumper(o.id, a, k, J_cor); toast(r.ok ? 'Jumper ligado: ' + nomePar(a) + ' ↔ ' + nomePar(k) + '.' : r.motivo, r.ok ? 'ok' : 'error'); marcar(); } }; }
      return { rotulo: 'começar um jumper no par ' + nomePar(k), executar: () => { mao = { dg: o.id, par: k }; escolhido = { dg: o.id, par: k }; marcar(); toast('Jumper no par ' + nomePar(k) + '. Mire no outro par e aperte E.'); } };
    } });
    I.registrar({ id: 'dg-tirar377', prioridade: 32, alvo(m) { const k = parMirado(m); if (!k || mao) return null; const mp = mapa(), o = porId(m.obj.id, mp), j = o && jumpersDoPar(mp, o, k); if (!j || !j.length) return null; return { rotulo: 'tirar o jumper ' + nomePar(k) + ' ↔ ' + j.map((x) => nomePar(x.pou)).join(' e '), executar: () => { const r = soltar(j.map((x) => x.f.id)); toast(r.ok ? 'Jumper retirado.' : r.motivo, r.ok ? 'ok' : 'error'); } }; } });
    I.registrar({ id: 'dg-painel377', prioridade: 18, alvo(m) { const o = m && m.obj; if (!ehDG(o) || m.dist > 3) return null; return { rotulo: 'ligações do DG (painel)', executar: () => abrir(porId(o.id) || o, parMirado(m)) }; } });
    const R = d.REG['dg-telefonia'], p0 = R.painelExtra, w0 = R.wireExtra;
    R.painelExtra = (o) => { const m = mapa(), n = m && porId(o.id, m) ? doDG(m, o.id) : [], j = n.filter((f) => f.tipo === 'jumper').length; return '<div class="map-panel-section" id="dg377-sec"><div class="map-panel-section-title">🔌 Ligações do DG</div><div style="font-size:12px;margin-bottom:5px">' + (n.length ? (n.length - j) + ' par(es) com cabo e ' + j + ' jumper(s).' : 'Nenhuma ligação ainda: os fios que aparecem são de enfeite.') + '</div><button type="button" class="btn btn-primary btn-sm" data-dg377>☎️ Abrir o painel de ligações</button></div>' + (p0 ? p0(o) || '' : ''); };
    R.wireExtra = (pn, o, c, s) => { if (w0) w0(pn, o, c, s); const b = pn.querySelector('[data-dg377]'); if (b) b.addEventListener('click', () => abrir(porId(o.id) || o)); };
    ['telefone', 'secretaria-eletronica', 'robo-secretaria', 'central-telefonica', 'tomada-telefone'].forEach((t) => { const q = d.REG[t]; if (!q) return; const a = q.painelExtra, b = q.wireExtra;
      const dgPerto = (o) => { const m = mapa(), eq = m && porId(o.id, m), p = eq && !GT().ehCentral(eq) && parDe(m, eq); if (p) return { dg: porId(p.dg, m), par: p.par }; const L = ((m && m.objects) || []).filter(ehDG).sort((x, y) => Math.hypot(x.x - o.x, x.y - o.y) + Math.abs((x.piso || 0) - (o.piso || 0)) * 3 - Math.hypot(y.x - o.x, y.y - o.y) - Math.abs((y.piso || 0) - (o.piso || 0)) * 3); return L.length ? { dg: L[0] } : null; };
      q.painelExtra = (o) => { const h = a ? a(o) || '' : ''; if ((t === 'telefone' && ehIPfone(o)) || (t === 'central-telefonica' && !portas(o))) return h; const x = dgPerto(o); return h + '<div class="map-panel-section" id="dg377-eq"><div class="map-panel-section-title">🗄️ Distribuidor geral (DG)</div><div style="font-size:12px;margin-bottom:5px">' + (!x ? 'Coloque um "DG de telefonia" no mapa para passar os pares por ele.' : x.par ? 'Ligado no par <b>' + nomePar(x.par) + '</b> de ' + esc(nomeDe(x.dg)) + '.' : 'DG mais perto: ' + esc(nomeDe(x.dg)) + '.') + '</div>' + (x ? '<button type="button" class="btn btn-sm" data-dg377="' + esc(x.dg.id) + '">☎️ Ligar pelo DG</button>' : '') + '</div>'; };
      q.wireExtra = (pn, o, c, s) => { if (b) b(pn, o, c, s); const e = pn.querySelector('#dg377-eq [data-dg377]'); if (e) e.addEventListener('click', () => { const m = mapa(), g = porId(e.dataset.dg377, m), eq = porId(o.id, m); if (!g) return; abrir(g); if (!J || !eq) return; const p = !GT().ehCentral(eq) && parDe(m, eq); if (p || GT().ehCentral(eq)) dizer(p ? caminhoTxt(m, eq) : 'Escolha a porta de ' + nomeDe(eq) + ' na lista e depois o par do bloco.'); else { J.sel = { tipo: 'eq', id: eq.id, borne: null }; pintarJanela(); dizer(nomeDe(eq) + ' escolhido. Clique no par do bloco em que o cabo vai entrar.'); } }); };
    });
  })(0);

  window.DG377 = { get rotas378() { return Rotas378; }, temLigacao, desenhar, cabos3D, layout, ligarCabo, ligarJumper, ligarBloco, ligarTudo, ligarCordao, moverCordao, moverPar, atualizar, soltar, limpar, circuito, parDe, portas, equipamentos, fiosDentro, abrir, fechar, nomePar, parMirado, Vivos, JUMPER };
})();
