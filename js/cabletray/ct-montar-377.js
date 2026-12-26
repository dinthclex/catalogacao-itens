/* js/cabletray/ct-montar-377.js — [377ª rodada, lote 7] MONTAR ELETROCALHA PEÇA POR PEÇA (window.CTMontar377)
 *
 * Pedido (verbatim): "Sobre os objetos eletrocalha, faça uma montagem usando todas as peças de modo a construir um caminho completo com curvas, andares,
 * mudanças de nível. Será um teste para verificar os encaixes e a utilização do modo para se fazer isso."
 *
 * COMO ENTRAR
 *   Ver em 3D: olhe para uma eletrocalha, perfilado ou canaleta (peça ou rota) e aperte E → "🧩 montar peça por peça a partir daqui".
 *   Cabeçalho das peças (2D e 3D) e painel de propriedades: botão "🧩 Montar peça por peça". Sem nenhuma peça no mapa, o primeiro clique marca o começo.
 * O QUE DÁ PARA FAZER
 *   🧩 Encaixar: escolha a peça (aparece em fantasma na boca verde) e clique, ou Enter. Tab troca de boca; "," e "." trocam a peça; R troca o lado; + e − o comprimento.
 *   ⬆️⬇️ Um andar acima ou abaixo e "Mudar de nível": as duas curvas verticais e o reto entre elas saem com a altura exata.
 *   🔩 Suportes: automáticos em todos os trechos retos, ou o suporte escolhido no ponto apontado. 🗑️ Tirar: a peça apontada sai. Backspace desfaz.
 * Cada peça é um objeto do mapa (grupo 🔗), com as pontas retas de encaixe e a tala na junta. A geometria e as bocas ficam em ct-montar-nucleo-377.js.
 */
(function () {
  'use strict';
  const N = () => window.CTMontarN, S = () => window.CableTraySystem, CAT = window.CTCatalog, P = window.CTPieces, K = window.CTKernel, V = K.V, V3 = () => window.View3D, MV = () => window.MapView;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), f1 = (v, n) => String((+v).toFixed(n == null ? 2 : n)).replace('.', ',');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'info', duration: d || 2800 }); } catch (e) { /* ignora */ } };
  const lerN = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
  const UI = { modo: null, el: null, fam: 'eletrocalha', calha: null, ferr: 'peca', peca: 'reta', lado: 1, L: 0, m2: '', desloc: 0, emenda: true, nivel: 50, alt: 2.4, dir: 0, sup: 'auto', ponta: null, grupo: null, fecha: false, hist: [], refaz: [], meus: new Set(), nov: 0, ver: 0 };
  const mapa = () => (UI.modo === '2d' ? MV() && MV()._map : V3() && V3()._running && V3()._map) || (MV() && MV()._map) || null;
  const objDe = (id) => { const m = mapa(); return m && (m.objects || []).find((o) => o.id === id); };
  const altAndar = () => N().altDe(mapa());
  const nomeAndar = (k) => (k === 0 ? 'térreo' : k < 0 ? 'subsolo ' + (-k) : k + 'º andar');
  const daFamilia = (o) => !!(o && S() && S().ehCT(o.tipo) && N() && N().FAMILIAS.includes(S().familiaDe(o.tipo)));

  /* ═════════════ a rede de bocas (recalculada só quando algo muda) ═════════════ */
  let REDE = null;
  function rede() { const m = mapa(), k = m ? UI.ver + '|' + (m.objects || []).length + '|' + UI.fam + '|' + m.id : '', ag = performance.now(); if (REDE && REDE.k === k && ag - REDE.t < 1500) return REDE; const L = m ? N().rede(m, UI.fam) : []; const c = N().conjunto(L, [UI.ponta && UI.ponta.o, UI.raiz, ...UI.meus].filter((id) => id && objDe(id))); REDE = { k, t: ag, L, conj: c, abertas: L.filter((b) => !b.com && c.has(b.o) && !b.tampa && !fechada(b)) }; return REDE; }
  /** A peça final (terminal, saída) fecha a boca; a entrada dela não conta como boca aberta. */
  function fechada(b) { const o = objDe(b.o), rc = o && o.calha && o.calha.receita; return !!(rc && (rc.f === 'terminal' || (rc.f === 'saida' && !(o.calha.bocas || [])[1]))); }
  function mudou() { UI.ver++; REDE = null; FANT.sujo = true; }
  function pontaAtual() { const r = rede(); if (!UI.ponta) return null; return r.abertas.find((b) => b.o === UI.ponta.o && b.b === UI.ponta.b) || null; }
  function escolherPonta(b) { UI.ponta = b ? { o: b.o, b: b.b } : null; const o = b && objDe(b.o); if (o) { const c = S().calhaBaseDe(S().cfgDe(o)); UI.calha = Object.assign({}, c, { medida: b.m }); if (UI.m2 && !N().larguras(UI.calha, b.m).includes(UI.m2)) UI.m2 = ''; } REDE = null; FANT.sujo = true; }
  function trocarPonta(d) { const L = rede().abertas; if (!L.length) return; const p = pontaAtual(), k = p ? L.indexOf(p) : -1; escolherPonta(L[(k + d + L.length) % L.length]); atualizar(); seguir2D(); redesenhar(); }

  /* ═════════════ pôr e tirar objetos no mapa aberto (2D ou 3D) ═════════════ */
  function gravarMapa() { const m = mapa(); if (UI.modo === '3d') { try { Mapping.recalcBounds(m); DB.saveMap(m); } catch (e) { /* ignora */ } try { if (MV() && MV()._externoMudou) MV()._externoMudou(); } catch (e) { /* ignora */ } } else { const M = MV(); try { if (M && M._saveMap) M._saveMap('ct-montar'); if (M) M._redrawDirty = true; } catch (e) { /* ignora */ } } }
  function entrar(objs) { const m = mapa(), E = UI.modo === '3d' && V3() && V3()._engine; objs.forEach((o) => { if (!m.objects.includes(o)) m.objects.push(o); UI.meus.add(o.id); if (E) try { E.addObjectIncremental(o); } catch (e) { console.warn('[377ª] montar:', e); } }); editando(); }
  function sair(objs) { const m = mapa(), E = UI.modo === '3d' && V3() && V3()._engine; objs.forEach((o) => { const i = m.objects.findIndex((x) => x.id === o.id); if (i >= 0) m.objects.splice(i, 1); UI.meus.delete(o.id); }); if (E && E.descarregarObjetos) try { E.descarregarObjetos(objs); } catch (e) { console.warn('[377ª] tirar:', e); } editando(); }
  function editando() { if (UI.modo === '3d') try { if (window.Assador && Assador.definirEditando) Assador.definirEditando([...UI.meus]); } catch (e) { /* ignora */ } }
  function criar(spec) { const { x, y, tipo } = spec, ex = Object.assign({}, spec); delete ex.x; delete ex.y; delete ex.tipo; const m = mapa(), lay = UI.modo === '3d' ? (V3()._layerIdParaNovosItens ? V3()._layerIdParaNovosItens() : undefined) : MV() && MV()._activeLayerId; if (lay != null) ex.layerId = lay; const o = Mapping.addObject(m, x, y, tipo, ex); ['x', 'y', 'piso', 'elevacao', 'angulo', 'largura', 'profundidade', 'altura', 'grupoId', 'nome', 'calha'].forEach((k) => { if (spec[k] !== undefined) o[k] = spec[k]; }); return o; }
  function passo(rotulo, novos, fora, pontaDepois) { UI.hist.push({ rotulo, novos, fora, antes: UI.ponta, depois: pontaDepois }); UI.refaz.length = 0; UI.nov++; if (fora.length) sair(fora); if (novos.length) entrar(novos); mudou(); if (pontaDepois !== undefined) UI.ponta = pontaDepois; gravarMapa(); if (pontaDepois === null) proximaLivre(); else if (pontaDepois) { const b = rede().L.find((x) => x.o === UI.ponta.o && x.b === UI.ponta.b); if (b) escolherPonta(b); } atualizar(); seguir2D(); redesenhar(); }
  function proximaLivre() { UI.ponta = null; REDE = null; const L = rede().abertas; if (L.length) escolherPonta(L[L.length - 1]); }
  function desfazer() { const h = UI.hist.pop(); if (!h) { toast('Nada para desfazer nesta montagem.'); return false; } sair(h.novos); entrar(h.fora); UI.refaz.push(h); UI.ponta = h.antes; mudou(); if (!pontaAtual() && UI.ponta) proximaLivre(); gravarMapa(); atualizar(); redesenhar(); return true; }
  function refazer() { const h = UI.refaz.pop(); if (!h) return false; sair(h.fora); entrar(h.novos); UI.hist.push(h); mudou(); if (h.depois !== undefined) UI.ponta = h.depois; if (!pontaAtual()) proximaLivre(); gravarMapa(); atualizar(); redesenhar(); return true; }

  /* ═════════════ encaixar ═════════════ */
  const pecaAtual = () => N().pecaPor(UI.fam, UI.peca) || N().pecasDe(UI.fam)[0];
  function opDe(pc, b) { const o = { lado: UI.lado, emenda: UI.emenda, sobe: UI.lado }; if (UI.L > 0) o.L = UI.L; if (UI.m2) o.m2 = UI.m2; if (UI.desloc > 0) o.desloc = UI.desloc / 100; if (N().ENCAIXA[pc.kind] === 3 && b && b.o) { const x = objDe(b.o), L = x ? N().retosDe(x, mapa()).filter((r) => r.L >= 0.25) : [], r = L.sort((p, q) => q.L - p.L)[0]; if (r) o.ult = r; } return o; }
  /** Uma peça (ou várias em sequência) a partir da boca b. Devolve os objetos já criados. */
  function montar(lista, b) { const novos = [], r = montarEm(lista, b, novos); if (r.motivo) tirarDoMapa(novos); return r; }
  function montarEm(lista, b, novos) {
    let f = b, ultima = null;
    for (const it of lista) {
      const r = N().construir(it.pc, f, UI.calha, Object.assign({ emenda: UI.emenda }, it.op)); if (r.motivo || !r.rec.length) return { motivo: r.motivo || 'Esta família não usa esta peça.' };
      const c = N().cfg(UI.calha, f.m), sp = N().objeto(mapa(), Object.assign({}, UI.calha, { medida: c.medida }), r, (it.pc.kind === 'reta' ? CAT.FAMILIAS[UI.fam].rotulo + ' reta ' + f1((it.op && it.op.L) || it.pc.p.L) + ' m' : curto(it.pc.rotulo)) + ' · ' + N().medTxt(c.medida), { grupoId: grupo() }); if (!sp) return { motivo: 'Não consegui montar esta peça.' };
      const o = criar(sp); novos.push(o); if (r.acessorio) { ultima = undefined; continue; } const i = r.bocas.findIndex((x) => !x.ramal); ultima = i >= 0 ? { o: o.id, b: i + 1 } : null; f = i >= 0 ? r.bocas[i] : null; if (!f) break;
    }
    return { novos, ultima };
  }
  function grupo() { if (!UI.grupo) { const o = UI.ponta && objDe(UI.ponta.o); UI.grupo = (o && o.grupoId) || 'grp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); } return UI.grupo; }
  function tirarDoMapa(objs) { const m = mapa(); objs.forEach((o) => { const i = m.objects.indexOf(o); if (i >= 0) m.objects.splice(i, 1); }); }
  function aplicar(lista, b, rotulo) { const r = montar(lista, b); if (r.motivo) { toast(r.motivo, 'warn', 3600); return false; } tirarDoMapa(r.novos); passo(rotulo, r.novos, [], r.ultima); return true; }
  function encaixar(ini) {
    const pc = pecaAtual(); let b = pontaAtual(); if (!b && ini) b = Object.assign({ m: UI.calha.medida, livre: true }, ini); if (!b) { toast(rede().abertas.length ? 'Escolha uma boca (Tab).' : 'Aponte para onde a montagem começa e clique.', 'warn'); return false; }
    return aplicar([{ pc, op: opDe(pc, b) }], b, pc.rotulo);
  }
  const curva = (ang, tipo) => N().pecasDe(UI.fam).find((p) => p.kind === 'curvaV' && p.p.ang === ang && p.p.tipo === tipo), reto = () => N().pecasDe(UI.fam).find((p) => p.kind === 'reta');
  /** Sobe ou desce: curva vertical, reto na medida e curva de volta; a saída fica exatamente dy acima (ou abaixo) da boca. */
  function subir(dy, ang) {
    const b = pontaAtual(); if (!b) { toast('Escolha uma boca aberta (Tab).', 'warn'); return false; } const vert = Math.abs(b.t[1]) > 0.9;
    if (vert) return aplicar([{ pc: reto(), op: { L: Math.abs(dy) } }], b, 'Prumada'); if (Math.abs(b.t[1]) > 0.05 || b.n[1] < 0.95) { toast('Para mudar de nível a boca precisa estar na horizontal, com a abertura para cima.', 'warn', 3600); return false; }
    const A = curva(ang, dy > 0 ? 'interna' : 'externa'), C = curva(ang, dy > 0 ? 'externa' : 'interna'); if (!A || !C) { toast('Esta família não tem curva vertical de ' + ang + '°.', 'warn'); return false; }
    const g = N().ganho(UI.calha, b, A, C), k = ang === 90 ? 1 : Math.SQRT1_2, L = (Math.abs(dy) - Math.abs(g.dy)) / k; if (L < -0.002) { toast('Com estas curvas o menor desnível é de ' + f1(Math.abs(g.dy) * 100, 1) + ' cm.', 'warn', 4000); return false; }
    return aplicar([{ pc: A }].concat(L > 0.02 ? [{ pc: reto(), op: { L } }] : []).concat([{ pc: C }]), b, dy > 0 ? 'Subida' : 'Descida');
  }
  const mudarAndar = (d) => subir(d * altAndar(), 90), mudarNivel = (cm) => subir(cm / 100, UI.fam === 'eletrocalha' ? 45 : 90);

  /* ═════════════ suportes ═════════════ */
  function ambiente() { const E = UI.modo === '3d' && V3() && V3()._engine; if (E && E.THREE) return S().ambienteDoMotor(E, { piso: 0, id: '_ctm' }, new E.THREE.Group()); const a = altAndar(); return { andar(y) { const k = Math.floor((y + 1e-6) / a); return { pisoY: k * a, tetoY: (k + 1) * a }; } }; }
  function suporteEm(ret, s, pref, amb) {
    const c = CAT.resolver(Object.assign({}, UI.calha, { medida: ret.m })), RT = window.CTRoute, sp = { p: V.add(ret.f.p, V.mul(ret.f.t, s)), t: ret.f.t, n: ret.f.n, vertical: ret.vertical, s }, esc2 = RT.SupportPlanner.escolher(sp, c, amb, { suporte: pref || 'auto' });
    if (/^noAr/.test(esc2.tipo)) return { motivo: 'sem apoio' }; const rec = P.gravar(() => RT.SupportPlanner.construir(new K.MeshBuilder(), sp, esc2, c, {})); if (!rec.length) return { motivo: 'sem apoio' };
    const rot = (CAT.SUPORTES[esc2.tipo] || {}).rotulo || 'Suporte', o = N().objeto(mapa(), Object.assign({}, UI.calha, { medida: ret.m }), { rec, bocas: [], entrada: null }, rot, { grupoId: grupo() }); if (!o) return { motivo: 'sem apoio' }; o.calha.sup = [sp.p[0] - o.x, sp.p[1] - (o.piso * altAndar() + o.elevacao), sp.p[2] - o.y].map((v) => Math.round(v * 1000) / 1000); delete o.calha.bocas; return { spec: o, tipo: esc2.tipo };
  }
  const retosDoConjunto = () => { const c = rede().conj, m = mapa(), out = []; (m.objects || []).forEach((o) => { if (c.has(o.id) && S().ehPecaFixa(o.tipo) && !(o.calha || {}).sup) N().retosDe(o, m).forEach((r) => { if (!r.incl) { r.o = o.id; out.push(r); } }); }); return out; };
  const pontoSup = (o) => N().paraMundo(o, altAndar())({ p: o.calha.sup, t: [1, 0, 0], n: [0, 1, 0] }).p;
  const jaTem = (p, d, L) => L.some((o) => V.dist(pontoSup(o), p) < d);
  function suportesAuto() {
    const amb = ambiente(), novos = [], cont = {}, ja = (mapa().objects || []).filter((o) => o.calha && o.calha.sup); let sem = 0; UI.semSup = []; retosDoConjunto().filter((r) => r.L >= 0.4).forEach((r) => { const esp = UI.fam === 'canaleta' ? 0.6 : 1.5, mg = Math.min(UI.fam === 'canaleta' ? 0.1 : 0.3, r.L / 2), u = r.L - 2 * mg, n = u > 1e-6 ? Math.ceil(u / esp - 1e-6) : 0; (n ? Array.from({ length: n + 1 }, (_, k) => mg + u * k / n) : [r.L / 2]).forEach((s) => { const p = V.add(r.f.p, V.mul(r.f.t, s)); if (jaTem(p, 0.45, ja) || jaTem(p, 0.45, novos)) return; const x = suporteEm(r, s, UI.sup, amb); if (x.motivo) { sem++; UI.semSup.push(p); return; } cont[x.tipo] = (cont[x.tipo] || 0) + 1; novos.push(criar(x.spec)); }); });
    tirarDoMapa(novos); if (!novos.length) { toast(sem ? 'Nenhum teto, parede ou piso perto destes trechos: ficam sem suporte.' : 'Todos os trechos retos já têm suporte.', 'info', 3600); return 0; } passo('Suportes', novos, []); toast('🔩 ' + novos.length + ' suportes: ' + Object.keys(cont).map((k) => cont[k] + '× ' + ((CAT.SUPORTES[k] || {}).rotulo || k).replace(/ \(.*\)/, '').toLowerCase()).join(', ') + (sem ? '. ' + sem + ' pontos ficaram sem suporte: não há teto, parede ou piso perto.' : '.'), 'success', 5200); return novos.length;
  }
  function suporteNo(Q, dir) {
    let b = null; retosDoConjunto().forEach((r) => { const s = dir ? maisPerto(r, Q, dir) : cl(V.dot(V.sub(Q, r.f.p), r.f.t), 0, r.L), p = V.add(r.f.p, V.mul(r.f.t, s)), d = dir ? distRaio(p, Q, dir) : Math.hypot(p[0] - Q[0], p[2] - Q[2]) + (r.vertical ? 0.05 : 0); if (!b || d < b.d) b = { r, s, d }; }); if (!b || b.d > 0.45) { toast('Aponte para um trecho reto da montagem.', 'warn'); return false; }
    const x = suporteEm(b.r, cl(b.s, 0.05, Math.max(0.05, b.r.L - 0.05)), UI.sup, ambiente()); if (x.motivo || (UI.sup !== 'auto' && !b.r.vertical && !x.tipo.startsWith(UI.sup))) { toast(({ maoFrancesa: 'A mão francesa precisa de uma parede ou pilar a até 1,2 m.', balanco: 'O suporte balanço precisa de uma parede ou pilar a até 1,2 m.', pedestal: 'O pedestal precisa do piso a até 1,5 m.', omega: 'O ômega precisa da eletrocalha encostada no teto ou no piso.', suspensao: 'A suspensão precisa de um teto, laje ou viga acima.', trapezio: 'O trapézio precisa de um teto, laje ou viga acima.' }[UI.sup]) || 'Não há teto, parede nem piso perto deste ponto.', 'warn', 4200); return false; }
    const o = criar(x.spec); tirarDoMapa([o]); passo('Suporte', [o], []); return true;
  }
  const distRaio = (p, o, d) => { const w = V.sub(p, o), t = Math.max(0, V.dot(w, d)); return V.dist(p, V.add(o, V.mul(d, t))); };
  function maisPerto(r, o, d) { const a = r.f.t, w = V.sub(r.f.p, o), b = V.dot(a, d), D = V.dot(a, w), E = V.dot(d, w), den = 1 - b * b; return cl(den < 1e-6 ? r.L / 2 : (b * E - D) / den, 0, r.L); }
  function tirar(o) { if (!o || !daFamilia(o) || !S().ehPecaFixa(o.tipo)) { toast('Aponte para uma peça da montagem.', 'warn'); return false; } const viz = rede().L.find((b) => b.o === o.id && b.com); passo('Tirar peça', [], [o], viz ? { o: viz.com.o, b: viz.com.b } : undefined); if (!pontaAtual()) { proximaLivre(); atualizar(); } return true; }

  /* ═════════════ barra (a mesma no 3D e no mapa 2D) ═════════════ */
  const CSS = `.ctm377{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:100050;width:min(900px,calc(100vw - 16px));max-height:min(52vh,430px);overflow:auto;background:rgba(15,23,42,.95);color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px/1.35 system-ui,sans-serif;padding:8px 10px}
.ctm377 *{box-sizing:border-box}.ctm377 .l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.ctm377 .l:first-child{margin-top:0}.ctm377 button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer;transition:background .15s,transform .08s,border-color .15s}
.ctm377 button:hover{background:#334155}.ctm377 button:active{transform:scale(.96)}.ctm377 button:focus-visible,.ctm377 select:focus-visible,.ctm377 input:focus-visible{outline:2px solid #38bdf8;outline-offset:1px}.ctm377 button.on{background:#0369a1;border-color:#38bdf8;color:#fff}.ctm377 button.p{background:#15803d;border-color:#22c55e;color:#fff}.ctm377 button.x{margin-left:auto}.ctm377 button:disabled{opacity:.45;cursor:default}
.ctm377 select,.ctm377 input[type=number]{background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:7px;padding:5px 6px;font:inherit;width:auto;max-width:240px}.ctm377 input[type=number]{width:74px}.ctm377 label{display:inline-flex;gap:5px;align-items:center;margin:0}.ctm377 .d{color:#cbd5e1;font-size:12px}.ctm377 b{color:#fff}
.ctm377 .pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:5px;margin-top:6px}.ctm377 .pal button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 3px;font-size:11px;line-height:1.12;min-height:50px}.ctm377 .pal svg{width:22px;height:22px}
.ctm377.mini .c{display:none}@media (max-width:640px){.ctm377{bottom:6px;max-height:46vh}.ctm377 button{padding:8px 9px}.ctm377 .pal{grid-template-columns:repeat(auto-fill,minmax(72px,1fr))}}`;
  const FERR = { peca: ['🧩 Encaixar peças', 'Escolha a peça e encaixe na boca verde'], suporte: ['🔩 Suportes', 'Automáticos em tudo, ou um a um no ponto apontado'], tirar: ['🗑️ Tirar peça', 'Aponte para uma peça da montagem e clique'] };
  const op = (v, r, s) => '<option value="' + esc(v) + '"' + (v === s ? ' selected' : '') + '>' + esc(r) + '</option>', bt = (k, r, t, c, dis) => '<button type="button" data-d="' + k + '"' + (t ? ' title="' + esc(t) + '"' : '') + (c ? ' class="' + c + '"' : '') + (dis ? ' disabled' : '') + '>' + r + '</button>';
  const cmp = (k, r, v, min, max, passo2, t) => '<label' + (t ? ' title="' + esc(t) + '"' : '') + '>' + r + ' <input type="number" data-n="' + k + '" value="' + v + '" min="' + min + '" max="' + max + '" step="' + passo2 + '"></label>';
  const curto = (r) => r.replace(/^(Eletrocalha|Perfilado|Canaleta) — /, '').replace(/ \(perfilado\)| \(par\)| \(3 m\)| \(2 m\)| \(barra 3 m\)| de junção|, sem torção| \(tampa final\)| \(terminal\)| para eletroduto| \(parede\/painel\)/g, '').replace('Curva de inversão 90° (desce e muda de direção)', 'Curva de inversão').replace(/^Curva vertical (interna|externa) (\d+°).*/, (x, a, g) => 'Curva vertical ' + g + (a === 'interna' ? ' sobe' : ' desce')).replace(/^\w/, (x) => x.toUpperCase());
  function rumo(b) { if (b.t[1] > 0.9) return 'subindo'; if (b.t[1] < -0.9) return 'descendo'; if (Math.abs(b.t[1]) > 0.1) return b.t[1] > 0 ? 'em rampa, subindo' : 'em rampa, descendo'; return 'na horizontal'; }
  function montarUI() {
    if (!document.getElementById('ctm377-css')) { const st = document.createElement('style'); st.id = 'ctm377-css'; st.textContent = CSS; document.head.appendChild(st); }
    const pai = UI.modo === '3d' && V3() && V3()._container ? V3()._container : document.body; if (UI.el && UI.el.isConnected && UI.el.parentNode === pai) return; if (UI.el) UI.el.remove(); UI.el = document.createElement('div'); UI.el.className = 'ctm377'; UI.el.setAttribute('role', 'region'); UI.el.setAttribute('aria-label', 'Montagem peça por peça');
    ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'wheel', 'contextmenu'].forEach((t) => UI.el.addEventListener(t, (e) => e.stopPropagation())); UI.el.addEventListener('click', cliqueUI); UI.el.addEventListener('change', mudouUI); UI.el.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); pai.appendChild(UI.el);
  }
  function atualizar() {
    if (!UI.el) return; const nd = N(), r = rede(), p = pontaAtual(), F = CAT.FAMILIAS[UI.fam], nomeF = F.rotulo.toLowerCase(), pc = pecaAtual(), k = p ? r.abertas.indexOf(p) : -1, H = altAndar(), tresD = UI.modo === '3d', c = UI.calha;
    const sup = (mapa().objects || []).filter((o) => o.grupoId && o.grupoId === UI.grupo && o.calha && o.calha.sup).length; let h = '<div class="l"><b>🧩 Montagem de ' + nomeF + '</b><span class="d" data-r="resumo">' + (r.conj.size ? (r.conj.size - [...r.conj].filter((i) => { const o = objDe(i); return o && o.calha && o.calha.sup; }).length) + ' peças, ' + (r.abertas.length === 1 ? '1 boca aberta' : r.abertas.length + ' bocas abertas') + (sup ? ', ' + sup + ' suportes' : '') : 'nenhuma peça ainda') + '</span>' + bt('mini', UI.fecha ? '▴ Abrir' : '▾ Recolher', 'Recolher ou abrir esta barra', 'x') + bt('desf', '↶', 'Desfazer (Backspace)') + bt('refa', '↷', 'Refazer') + bt('sair', '✕ Sair', 'Sair da montagem (Esc)') + '</div><div class="c">';
    h += '<div class="l" role="toolbar">' + Object.keys(FERR).map((f) => '<button type="button" data-f="' + f + '" aria-pressed="' + (UI.ferr === f) + '" class="' + (UI.ferr === f ? 'on' : '') + '" title="' + esc(FERR[f][1]) + '">' + FERR[f][0] + '</button>').join('') + '</div>';
    if (UI.ferr === 'peca') {
      if (p) { const kA = Math.floor((p.p[1] + 0.05) / H); h += '<div class="l"><span class="d">Boca <b>' + (k + 1) + ' de ' + r.abertas.length + '</b> · ' + nd.medTxt(p.m) + ' · ' + nomeAndar(kA) + ', a ' + f1(p.p[1] - kA * H) + ' m do piso, ' + rumo(p) + '</span>' + (r.abertas.length > 1 ? bt('ant', '◀', 'Boca anterior') + bt('prox', '▶', 'Próxima boca (Tab)') : '') + bt('sobe', '⬆️ Um andar acima', 'Curva para cima, prumada na medida e curva de saída, na mesma altura do andar de cima') + bt('desce', '⬇️ Um andar abaixo', 'O mesmo, para baixo') + cmp('nivel', 'Mudar de nível (cm)', UI.nivel, 5, 400, 5, 'Diferença de altura entre a entrada e a saída') + bt('nsobe', '↗ Subir', 'Duas curvas verticais e o reto entre elas, na medida') + bt('ndesce', '↘ Descer', 'O mesmo, para baixo') + '</div>'; }
      else if (r.conj.size) h += '<div class="l"><span class="d">Todas as bocas estão fechadas. Tire um terminal ou aponte para outra ' + nomeF + ' e aperte E.</span></div>';
      else h += '<div class="l"><span class="d">' + (tresD ? 'Aponte para o piso, uma parede ou o teto' : 'Clique no mapa') + ' para começar. R gira a direção.</span><label>Tipo <select data-n="subtipo">' + Object.keys(F.subtipos).map((x) => op(x, F.subtipos[x].rotulo, c.subtipo)).join('') + '</select></label><label>Medida <select data-n="medida">' + CAT.medidasDe(UI.fam, c.subtipo).map((x) => op(x, nd.medTxt(x), c.medida)).join('') + '</select></label>' + cmp('alt', 'Altura do piso (m)', UI.alt, 0, 12, 0.05) + '</div>';
      h += '<div class="l">';
      if (pc.kind === 'reta') h += cmp('L', 'Comprimento (m)', UI.L || pc.p.L, 0.05, 30, 0.05, 'Mais longo que a barra comercial: as barras entram emendadas'); const m0 = p ? p.m : c.medida;
      if (nd.temLado(pc)) h += '<label>Lado <select data-n="lado">' + op('1', 'direita', String(UI.lado)) + op('-1', 'esquerda', String(UI.lado)) + '</select></label>'; if (pc.kind === 'desnivel') h += '<label>Sentido <select data-n="lado">' + op('1', 'sobe', String(UI.lado)) + op('-1', 'desce', String(UI.lado)) + '</select></label>';
      if (nd.temRamal(pc)) h += '<label>Largura do ramal <select data-n="m2">' + op('', 'a mesma', UI.m2) + nd.larguras(c, m0).filter((x) => x !== m0).map((x) => op(x, nd.medTxt(x), UI.m2)).join('') + '</select></label>'; if (nd.mudaMedida(pc)) h += '<label>Medida de saída <select data-n="m2">' + op('', 'a vizinha', UI.m2) + nd.larguras(c, m0).filter((x) => x !== m0).map((x) => op(x, nd.medTxt(x), UI.m2)).join('') + '</select></label>';
      if (pc.kind === 'desvio' || pc.kind === 'desnivel') h += cmp('desloc', 'Deslocamento (cm)', UI.desloc || (pc.kind === 'desvio' ? Math.round(Math.max(0.1, nd.cfg(c, m0).W) * 100) : 10), 5, 300, 1);
      h += '<label title="Vale para as próximas peças"><input type="checkbox" data-n="tampa"' + (c.tampa ? ' checked' : '') + '> com tampa</label><label title="Põe as talas (emendas) em cada junta entre dois trechos retos"><input type="checkbox" data-n="emenda"' + (UI.emenda ? ' checked' : '') + '> talas nas juntas</label>' + bt('enc', '🧩 Encaixar', 'Atalho: clique ou Enter', 'p', !p && !(tresD && !r.conj.size)) + '</div>';
      h += '<div class="pal" role="listbox" aria-label="Peças">' + nd.pecasDe(UI.fam).map((x) => '<button type="button" role="option" data-pc="' + x.id + '" aria-selected="' + (x.id === pc.id) + '" class="' + (x.id === pc.id ? 'on' : '') + '" title="' + esc(x.rotulo) + '">' + S().iconePara(UI.fam, x.kind, x.p) + '<span>' + esc(curto(x.rotulo)) + '</span></button>').join('') + '</div>';
    }
    if (UI.ferr === 'suporte') h += '<div class="l"><label>Suporte <select data-n="sup">' + CAT.PREFERENCIAS_SUPORTE.map(([v, x]) => op(v, x, UI.sup)).join('') + '</select></label>' + bt('auto', '🔩 Pôr em todos os trechos retos', 'A cada 1,5 m no máximo, preso no teto, na parede ou no piso que houver perto', 'p') + '<span class="d">' + (tresD ? 'Ou aponte para um trecho e clique para pôr só um.' : 'Ou clique num trecho para pôr só um. Aberto pelo mapa, o suporte vai até o teto do andar; pelo 3D, ele procura parede, teto e piso de verdade.') + '</span></div>';
    if (UI.ferr === 'tirar') h += '<div class="l"><span class="d">' + (tresD ? 'Aponte para uma peça ou suporte e clique (ou Delete).' : 'Clique na peça ou no suporte.') + ' O resto fica no lugar e a boca reabre.</span></div>';
    h += '</div>'; const fo = document.activeElement && UI.el.contains(document.activeElement) ? document.activeElement.dataset : null, sel = fo && (fo.n ? '[data-n="' + fo.n + '"]' : fo.d ? '[data-d="' + fo.d + '"]' : fo.pc ? '[data-pc="' + fo.pc + '"]' : null), rol = UI.el.scrollTop; UI.el.innerHTML = h; UI.el.classList.toggle('mini', !!UI.fecha); UI.el.scrollTop = rol; if (sel) { const e = UI.el.querySelector(sel); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* ignora */ } } FANT.sujo = true;
  }
  function cliqueUI(e) {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { UI.ferr = b.dataset.f; return atualizar(); } if (b.dataset.pc) { UI.peca = b.dataset.pc; UI.L = 0; UI.desloc = 0; atualizar(); redesenhar(); return; } const k = b.dataset.d;
    if (k === 'sair') return fechar(); if (k === 'mini') { UI.fecha = !UI.fecha; return atualizar(); } if (k === 'desf') return void desfazer(); if (k === 'refa') return void refazer(); if (k === 'ant' || k === 'prox') return trocarPonta(k === 'prox' ? 1 : -1); if (k === 'sobe') return void mudarAndar(1); if (k === 'desce') return void mudarAndar(-1); if (k === 'nsobe') return void mudarNivel(UI.nivel); if (k === 'ndesce') return void mudarNivel(-UI.nivel); if (k === 'enc') return void agir(); if (k === 'auto') return void suportesAuto();
  }
  function mudouUI(e) {
    const t = e.target, k = t.dataset.n; if (!k) return; if (k === 'tampa') UI.calha = Object.assign({}, UI.calha, { tampa: t.checked }); else if (k === 'emenda') UI.emenda = t.checked; else if (k === 'L') UI.L = cl(lerN(t.value, 3), 0.05, 30); else if (k === 'lado') UI.lado = +t.value; else if (k === 'm2' || k === 'sup') UI[k] = t.value; else if (k === 'desloc') UI.desloc = cl(lerN(t.value, 20), 2, 300); else if (k === 'nivel') UI.nivel = cl(Math.abs(lerN(t.value, 50)), 1, 1000); else if (k === 'alt') UI.alt = cl(lerN(t.value, 2.4), 0, 12);
    else if (k === 'medida') UI.calha = Object.assign({}, UI.calha, { medida: t.value }); else if (k === 'subtipo') { const L = CAT.medidasDe(UI.fam, t.value); UI.calha = Object.assign({}, UI.calha, { subtipo: t.value, medida: L.includes(UI.calha.medida) ? UI.calha.medida : L[0] }); } atualizar(); redesenhar();
  }

  /* ═════════════ entrar e sair do modo ═════════════ */
  function abrir(id, modo, fam) {
    if (UI.modo) fechar(); if (window.Dutos377 && Dutos377.UI && Dutos377.UI.modo) Dutos377.fechar(); Object.assign(UI, { modo, ferr: 'peca', hist: [], refaz: [], meus: new Set(), ponta: null, grupo: null, raiz: null, nov: 0, fecha: false }); REDE = null; const o = id && objDe(id);
    if (o && daFamilia(o)) { UI.fam = S().familiaDe(o.tipo); UI.calha = S().calhaBaseDe(S().cfgDe(o)); if (S().ehPecaFixa(o.tipo) && o.grupoId) UI.grupo = o.grupoId; UI.raiz = o.id; UI.ponta = { o: o.id, b: -1 }; REDE = null; const L = rede().abertas, d = L.filter((b) => b.o === o.id); escolherPonta(d[d.length - 1] || L[L.length - 1] || null); }
    else { UI.fam = N().FAMILIAS.includes(fam) ? fam : 'eletrocalha'; UI.calha = Object.assign({}, S().ESTADO[UI.fam]); UI.alt = S().ESTADO.rota.altura[UI.fam]; }
    if (!N().pecaPor(UI.fam, UI.peca)) UI.peca = 'reta'; montarUI(); atualizar(); redesenhar(); return true;
  }
  function abrir3D(id, fam) { const v = V3(); if (!v || !v._running) { toast('Abra o "Ver em 3D" deste mapa para montar no 3D.', 'info', 4000); return false; } try { const D = window.CableTrayDraw; if (D && D.sessao.ativa) D.sessao.cancelar(true); if (v._buildTool && v._selectBuildTool) v._selectBuildTool(null); } catch (e) { /* ignora */ } const ok = abrir(id, '3d', fam); if (ok) toast('🧩 Montagem: ande normalmente, escolha a peça na barra e clique para encaixar. Esc solta o mouse; Esc de novo sai.', 'info', 5200); return ok; }
  function abrir2D(id, fam) { const M = MV(); if (!M || !M._map || !canvas2()) { toast('Abra o mapa (Planta baixa) para montar no 2D.'); return false; } try { if (window.CableTrayDraw && CableTrayDraw.sessao.ativa) CableTrayDraw.sessao.cancelar(true); if (M._ptool === 'objects') { if (M._setPTool) M._setPTool('select'); else M._ptool = 'select'; } if (M._closePanel) M._closePanel(); } catch (e) { /* ignora */ } const ok = abrir(id, '2d', fam), o = id && objDe(id), R = M._renderer, w = R && R.view; if (ok && o && w && isFinite(w.cx) && UI.el) { const c = canvas2(), k = c.width / (c.clientWidth || c.width), s = R.worldToScreen(o.x, o.y), hb = (UI.el.offsetHeight + 24) * k; if (s.x < 60 || s.y < 60 || s.x > c.width - 60 || s.y > c.height - hb - 40) { w.cx = o.x; w.cy = o.y + hb / 2 / (w.zoom || 32); redesenhar(); } } return ok; }
  function fechar() {
    const era = UI.modo, map = mapa(), ctx = era === '3d' ? V3() : MV(), n = UI.hist.length; if (n && window.History && map) { const novos = new Map(), fora = new Map(); UI.hist.forEach((h) => { h.novos.forEach((o) => { if (fora.has(o.id)) fora.delete(o.id); else novos.set(o.id, o); }); h.fora.forEach((o) => { if (novos.has(o.id)) novos.delete(o.id); else fora.set(o.id, o); }); }); const A = [...novos.values()], B = [...fora.values()], troca = (tira, poe) => { const ids = new Set(tira.map((o) => o.id)); for (let i = map.objects.length - 1; i >= 0; i--) if (ids.has(map.objects[i].id)) map.objects.splice(i, 1); poe.forEach((o) => { if (!map.objects.includes(o)) map.objects.push(o); }); return S().mapaMudou(ctx); }; if (A.length || B.length) window.History.push({ label: 'Montagem de ' + CAT.FAMILIAS[UI.fam].rotulo.toLowerCase() + ' (' + A.length + ' peças)', undo: () => troca(A, B), redo: () => troca(B, A) }); }
    if (UI.el) UI.el.remove(); UI.el = null; UI.modo = null; UI.ponta = null; UI.meus = new Set(); UI.hist = []; UI.refaz = []; REDE = null; FANT.limpar(); if (era === '3d') try { if (window.Assador && Assador.definirEditando) Assador.definirEditando([]); } catch (e) { /* ignora */ } M2.mouse = null; redesenhar();
  }
  /** Mapa 2D: a boca ativa nunca fica escondida atrás da barra ou fora da tela. */
  function seguir2D() { if (UI.modo !== '2d') return; const M = MV(), R = M && M._renderer, w = R && R.view, b = pontaAtual(), c = canvas2(); if (!w || !b || !c || !UI.el) return; const k = c.width / (c.clientWidth || c.width), s = R.worldToScreen(b.p[0], b.p[2]), e = R.worldToScreen(b.p[0] + b.t[0], b.p[2] + b.t[2]), q = c.getBoundingClientRect(), fundo = (UI.el.getBoundingClientRect().top - q.top) * k - 30, m = 70, px = s.x + (e.x - s.x) * 0.6, py = s.y + (e.y - s.y) * 0.6; if (px > m && px < c.width - m && py > m && py < fundo) return; const a = R.screenToWorld(px, py), d = R.screenToWorld(cl(px, c.width * 0.3, c.width * 0.7), cl(py, fundo * 0.3, fundo * 0.65)); w.cx += a.x - d.x; w.cy += a.y - d.y; redesenhar(); }
  function redesenhar() { const M = MV(); if (M) M._redrawDirty = true; }

  /* ═════════════ Ver em 3D ═════════════ */
  function raio() { const v = V3(), r = v && v._engine && v._engine.centerRay && v._engine.centerRay(v._camera); return r ? { o: [r.origin.x, r.origin.y, r.origin.z], d: V.norm([r.dir.x, r.dir.y, r.dir.z]) } : null; }
  function bocaMirada() { const r = raio(); if (!r) return null; let b = null, bd = 1e9; rede().abertas.forEach((x) => { const c = V.add(x.p, V.mul(x.t, 0.12)), d = distRaio(c, r.o, r.d), z = V.dist(c, r.o), lim = 0.1 + z * 0.018; if (z < 25 && d < lim && d / lim < bd) { bd = d / lim; b = x; } }); return b; }
  function inicio3D() { const D = window.CableTrayDraw, v = V3(); if (!D) return null; const s = D.sessao, a = [s.altura, s.chave]; s.altura = UI.alt; s.chave = 'ct-' + CAT.FAMILIAS[UI.fam].prefixo + '-rota'; let p = null; try { p = D.pontoDaMira(v); } catch (e) { p = null; } s.altura = a[0]; s.chave = a[1]; if (!p) return null; const yw = v._camera.yaw || 0; let t = [-Math.sin(yw), 0, Math.cos(yw)]; if (p.nw) { const u = [-p.nw[1], 0, p.nw[0]]; t = V.dot(u, t) >= 0 ? u : V.mul(u, -1); } else { const g = Math.round(Math.atan2(t[2], t[0]) / (Math.PI / 2)) * Math.PI / 2; t = [Math.cos(g), 0, Math.sin(g)]; } const g = Math.atan2(t[2], t[0]) + UI.dir * Math.PI / 4; return { p: [p.x, p.y, p.z], t: [Math.cos(g), 0, Math.sin(g)], n: [0, 1, 0] }; }
  function objMirado() { try { const m = window.Interacao && Interacao.mira(V3(), 40); return m && m.obj ? objDe(m.obj.id) || m.obj : null; } catch (e) { return null; } }
  function agir() {
    if (UI.modo === '3d') { if (UI.ferr === 'tirar') return tirar(objMirado()); const r = raio(); if (UI.ferr === 'suporte') return r ? suporteNo(r.o, r.d) : false; const b = bocaMirada(), p = pontaAtual(); if (b && (!p || b.o !== p.o || b.b !== p.b)) { escolherPonta(b); atualizar(); return true; } if (!p && !rede().conj.size) return encaixar(inicio3D()); }
    return encaixar();
  }
  function clique3D() { if (UI.modo !== '3d') return false; agir(); return true; }
  document.addEventListener('keydown', (e) => {
    if (!UI.modo) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && e.key !== 'Escape') return; if (e.ctrlKey || e.metaKey || e.altKey) { if (/^[zy]$/i.test(e.key) && e.ctrlKey) { if (/z/i.test(e.key) && !e.shiftKey) desfazer(); else refazer(); e.preventDefault(); e.stopImmediatePropagation(); } return; }
    const k = e.key, ps = N().pecasDe(UI.fam).map((p) => p.id); let ok = true;
    if (k === 'Escape') { if (document.pointerLockElement) ok = false; else fechar(); } else if (k === 'Tab') trocarPonta(e.shiftKey ? -1 : 1); else if (k === 'Backspace') desfazer(); else if (k === 'Enter') { if (t && t.closest && t.closest('.ctm377') && t.tagName === 'BUTTON') ok = false; else agir(); } else if (k === 'Delete') { if (UI.modo === '3d') tirar(objMirado()); else if (M2.mouse) tirar(pecaEm2D(M2.mouse)); }
    else if (UI.ferr === 'peca' && (k === ',' || k === '.')) { UI.peca = ps[(ps.indexOf(pecaAtual().id) + (k === '.' ? 1 : ps.length - 1)) % ps.length]; UI.L = 0; UI.desloc = 0; atualizar(); redesenhar(); } else if (UI.ferr === 'peca' && /^r$/i.test(k)) { if (!pontaAtual()) UI.dir = (UI.dir + 1) % 8; else UI.lado = -UI.lado; atualizar(); redesenhar(); }
    else if (UI.ferr === 'peca' && (k === '+' || k === '=' || k === '-')) { const pc = pecaAtual(); if (pc.kind === 'reta') UI.L = Math.round(cl((UI.L || pc.p.L) + (k === '-' ? -0.1 : 0.1) * (e.shiftKey ? 5 : 1), 0.05, 30) * 100) / 100; else ok = false; if (ok) { atualizar(); redesenhar(); } } else ok = false;
    if (ok) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* a próxima peça em fantasma e as setas das bocas */
  let ULT = null;   /* última prévia calculada: { sig, r, mb } */
  function previa(b, ini) { const pc = pecaAtual(), f = b || ini; if (!f) return null; const g = b ? b : Object.assign({ m: UI.calha.medida, livre: true }, ini), o = opDe(pc, b), sig = JSON.stringify([pc.id, g.p, g.t, g.n, g.m, g.fl, o, UI.calha]); if (ULT && ULT.sig === sig) return ULT; const r = N().construir(pc, g, UI.calha, o); if (r.motivo || !r.rec.length) return (ULT = { sig, r, mb: null }); const mb = new K.MeshBuilder(); r.rec.forEach((x) => { try { P.reproduzir(mb, x.f, x.a); } catch (e) { /* ignora */ } }); return (ULT = { sig, r, mb: isFinite(mb.min[0]) ? mb : null }); }
  const FANT = { g: null, t: 0, ch: '', sujo: true, mats: null, msig: '',
    limpar() { if (this.g) { this.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (this.g.parent) this.g.parent.remove(this.g); } this.g = null; this.ch = ''; if (!UI.modo && this.mats) { Object.values(this.mats).forEach((m) => m.dispose && m.dispose()); this.mats = null; this.msig = ''; } },
    materiais(T) { const s = JSON.stringify(UI.calha); if (this.mats && s === this.msig) return this.mats; if (this.mats) Object.values(this.mats).forEach((m) => m.dispose && m.dispose()); this.mats = P.materiais(T, CAT.resolver(UI.calha), { barato: true }); Object.values(this.mats).forEach((m) => { m.transparent = true; m.opacity = 0.62; m.depthWrite = false; if (m.emissive) { m.emissive.setHex(0x16a34a); m.emissiveIntensity = 0.45; } else if (m.color) m.color.setHex(0x4ade80); }); this.msig = s; return this.mats; },
    quadro(view, eng) {
      if (!eng || !eng.THREE) return this.limpar(); const ag = performance.now(); if (this.seta) this.seta.scale.setScalar(1 + 0.12 * Math.sin(ag / 180)); if (ag - this.t < 110) return; this.t = ag; const r = rede(), p = pontaAtual(), ini = !p && !r.conj.size && UI.ferr === 'peca' ? inicio3D() : null, pv = UI.ferr === 'peca' ? previa(p, ini) : null, ch = [UI.ferr, pv && pv.sig, UI.ponta && UI.ponta.o + ':' + UI.ponta.b, UI.ver].join('|'); if (!this.sujo && ch === this.ch && this.g && this.g.parent === eng.scene) return; this.sujo = false; this.limpar(); this.ch = ch;
      const T = eng.THREE, g = (this.g = new T.Group()); g.userData.semAssar = true; g.userData.fantasma = true; this.seta = null;
      r.abertas.forEach((b) => { const at = p && b.o === p.o && b.b === p.b, geo = new T.ConeGeometry(0.055, 0.17, 12); geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(b.t[0], b.t[1], b.t[2]))); const x = new T.Mesh(geo, new T.MeshBasicMaterial({ color: at ? 0x22c55e : 0x38bdf8, transparent: true, opacity: at ? 0.95 : 0.6, depthTest: false, depthWrite: false })), c = V.add(V.add(b.p, V.mul(b.t, 0.12)), V.mul(b.n, 0.05)); x.position.set(c[0], c[1], c[2]); x.renderOrder = 1000; x.raycast = () => {}; g.add(x); if (at) this.seta = x; });
      if (pv && pv.mb) { const f = pv.mb.toThree(T, this.materiais(T)); f.traverse((m) => { if (m.isMesh) { m.renderOrder = 998; m.raycast = () => {}; m.castShadow = m.receiveShadow = false; } }); g.add(f); } eng.scene.add(g);
    } };
  function porQuadro(dt, view, eng) { if (UI.modo !== '3d') return; if (!view || !view._running) { fechar(); return; } FANT.quadro(view, eng); }
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._ctm377) { E._ctm377 = true; E.porQuadro.push(porQuadro); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);

  /* ═════════════ mapa 2D ═════════════ */
  const M2 = { mouse: null }, canvas2 = () => document.querySelector('#map-canvas');
  const doEvento = (ev) => { const c = canvas2(), M = MV(); if (!c || !M || !M._renderer || ev.target !== c) return null; const q = c.getBoundingClientRect(), x = (ev.clientX - q.left) * (c.width / q.width), y = (ev.clientY - q.top) * (c.height / q.height); if (x < 0 || y < 0 || x > c.width || y > c.height) return null; return { x, y, w: M._renderer.screenToWorld(x, y) }; };
  function inicio2D(w) { const g = UI.dir * Math.PI / 4; return { p: [w.x, UI.alt, w.y], t: [Math.cos(g), 0, Math.sin(g)], n: [0, 1, 0] }; }
  function pecaEm2D(w) { const m = mapa(), L = (m.objects || []).filter((o) => daFamilia(o) && S().ehPecaFixa(o.tipo) && S().contem2D(o, w.x, w.y, 0.03)); return L.sort((a, b) => (b.piso * 100 + b.elevacao) - (a.piso * 100 + a.elevacao))[0] || null; }
  document.addEventListener('pointermove', (ev) => { if (UI.modo !== '2d') return; const s = doEvento(ev); M2.mouse = s ? s.w : null; if (!pontaAtual()) redesenhar(); }, true);
  const no2D = (ev) => UI.modo === '2d' && ev.button === 0 && !ev.shiftKey && doEvento(ev);
  ['mousedown', 'click', 'dblclick', 'mouseup'].forEach((t) => document.addEventListener(t, (ev) => { if (no2D(ev)) { ev.stopPropagation(); ev.stopImmediatePropagation(); ev.preventDefault(); } }, true));
  document.addEventListener('pointerdown', (ev) => {
    const s = no2D(ev); if (!s) return; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); const R = MV()._renderer; if (UI.ferr === 'tirar') return void tirar(pecaEm2D(s.w)); if (UI.ferr === 'suporte') return void suporteNo([s.w.x, 0, s.w.y], null);
    const p = pontaAtual(); let b = null, bd = 16; rede().abertas.forEach((x) => { const q = R.worldToScreen(x.p[0] + x.t[0] * 0.05, x.p[2] + x.t[2] * 0.05), d = Math.hypot(q.x - s.x, q.y - s.y) + (p && x.o === p.o && x.b === p.b ? 3 : 0); if (d < bd) { bd = d; b = x; } }); if (b && !(p && b.o === p.o && b.b === p.b)) { escolherPonta(b); atualizar(); redesenhar(); return; }
    if (!p && !rede().conj.size) return void encaixar(inicio2D(s.w)); encaixar();
  }, true);
  function desenhar2D(ctx, R) {
    if (UI.modo !== '2d' || !N()) return; const m = mapa(); if (R && R.map && m && R.map.id !== m.id) return; const W = (p) => R.worldToScreen(p[0], p[2]), r = rede(), p = pontaAtual(), pv = UI.ferr === 'peca' ? previa(p, !p && !r.conj.size && M2.mouse ? inicio2D(M2.mouse) : null) : null;
    if (pv && pv.mb) { ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = 'rgba(74,222,128,.5)'; ctx.strokeStyle = '#15803d'; ctx.lineWidth = 1; pv.mb.pegada.forEach((pl) => { ctx.beginPath(); pl.forEach((q, i) => { const s = R.worldToScreen(q[0], q[1]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.closePath(); ctx.fill(); ctx.stroke(); }); ctx.restore(); }
    r.abertas.forEach((b) => { const at = p && b.o === p.o && b.b === p.b, s = W(b.p), v = Math.abs(b.t[1]) > 0.7, e = W(V.add(b.p, b.t)); ctx.save(); ctx.translate(s.x, s.y); if (!v) ctx.rotate(Math.atan2(e.y - s.y, e.x - s.x)); ctx.fillStyle = at ? '#16a34a' : '#0ea5e9'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); if (v) ctx.arc(0, 0, 8, 0, Math.PI * 2); else { ctx.moveTo(15, 0); ctx.lineTo(0, -8); ctx.lineTo(0, 8); ctx.closePath(); } ctx.fill(); ctx.stroke(); if (v) { ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.t[1] > 0 ? '↑' : '↓', 0, 0.5); } ctx.restore(); });
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push(desenhar2D);

  /* ═════════════ E no 3D ═════════════ */
  (function reg(n) { if (window.Interacao && Interacao.registrar) Interacao.registrar({ id: 'ct-montar377', prioridade: 12, alvo(m) { const o = m && m.obj; if (!daFamilia(o) || UI.modo) return null; return { rotulo: '🧩 montar peça por peça a partir daqui', executar: () => abrir3D(o.id) }; } }); else if (n < 160) setTimeout(() => reg(n + 1), 250); })(0);

  window.CTMontar377 = { abrir, abrir2D, abrir3D, fechar, encaixar, agir, clique3D, modo3D: () => UI.modo === '3d', mudarAndar, mudarNivel, suportesAuto, suporteNo, tirar, desfazer, refazer, trocarPonta, escolherPonta, pontaAtual, rede, atualizar, daFamilia, UI, FANT };
})();
