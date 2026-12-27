/* js/cabos-orbes-378.js — [378ª rodada, lote 5] ORBS DO CABO NO MODO EDIÇÃO (window.CabosOrbes378).
 *
 * Pedido (verbatim): "Sobre qualquer coisa que se possa ligar cabos, uma boa sistemática é usar os orbs que aparecem no objeto parede para
 * modificá-lo." e "A ligação por orbs, nos cabos do cenário 3D, é no 'Modo Edição', quando aquele cabo estiver selecionado."
 *
 * CAUSA: trocar a ponta de um cabo pedia sair do que se estava fazendo e usar outro modo (tecla L para rede, painel "Conexões" para o
 * computador, painel do DG para a telefonia, lista de bornes nas Propriedades para o laboratório), cada um com botões diferentes; e só o cabo
 * de rede podia ser moldado (tecla M).
 *
 * Como funciona (Ver em 3D › Modo Edição): clique no cabo para selecioná-lo. Aparecem os orbs, como nos vértices da parede:
 *  • BRANCO nas pontas: segure e leve até outra porta. As portas que servem ficam verdes, as ocupadas amarelas; a que não combina fica vermelha
 *    com o motivo escrito. Solte na verde: o cabo troca de porta. Solte no ar: volta para onde estava.
 *  • AZUL nos nós (laranja = trecho reto depois dele): segure e mova para moldar. Segurar e mover em qualquer ponto do cabo cria um nó ali.
 *    Alt + clique ou X tira o nó, B deixa o trecho reto ou curvo, T encosta na superfície, Ctrl só sobe e desce, Shift alinha com o nó anterior.
 *  • Del apaga o cabo; Esc desfaz a seleção; Ctrl+Z desfaz.
 *  • "🔌 Portas" (barra do objeto, ou a janela de Propriedades aberta): um orb em cada porta do aparelho; arraste de uma porta livre até outra e o
 *    cabo é criado.
 * Vale para cabos de rede (map.cabos), computadores (map.pcCabos), telefonia (map.telefonia) e cabos de laboratório ('cabo-lab-357'). Linhas de
 * transmissão são ligadas sozinhas pela posição das torres (js/objetos/od-rede-eletrica.js): não têm ponta para arrastar.
 *
 * O cabo escolhido sai da malha da região (js/cabos-simples-378.js) e aparece inteiro. Nada é recalculado por quadro para quem não está no Modo
 * Edição; a busca do cabo na mira usa esferas de cada cabo antes dos trechos. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.CabosOrbes378) return;
  const PADRAO = { ligado: true, mira: true, portas: true, tam: 1, alcance: 8, grudar: true };
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let _c = null, _de = 0;
  function cfg() { const o = C0().orbes378 || null; if (_c && _de === o) return _c; _de = o; _c = Object.assign({}, PADRAO, o || {}); _c.tam = cl(+_c.tam || 1, 0.5, 2.5); _c.alcance = cl(+_c.alcance || 8, 2, 30); return _c; }
  async function gravar(p) { await MapConfig.set({ orbes378: Object.assign({}, cfg(), p) }); if (!cfg().ligado) limpar(); }
  const V3 = () => window.View3D, RE = () => window.RedeEquip, PC = () => window.PCSim, P3 = () => window.PCSim3D, LF = () => window.LabFisica357, DG = () => window.DG377, GT = () => window.GlobalTelecomAndRFGridEngine, C3 = () => window.Cabos378, OD = () => window.ObjDet, SEL = () => window.Edicao3DSelecao329;
  const toast = (t, tp, ms) => { try { Utils.toast(t, { type: tp || 'info', duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), arr4 = (v) => Math.round(v * 1e4) / 1e4;
  const mapa = () => { const v = V3(); return v && v._map; }, altPiso = (m) => (m && +m.alturaPiso) || 2.8;
  const porId = (m, id) => ((m && m.objects) || []).find((o) => o.id === id) || null;
  const nomeObj = (o) => { if (!o) return 'aparelho retirado'; const R = OD() && OD().REG[o.tipo]; return String(o.nome || (R && R.rotulo) || o.tipo).split(' (')[0]; };

  /* ═════════ posições ═════════ */
  const y0De = (o) => { const R = OD() && OD().REG[o.tipo], M = R && R.modelos && R.modelos[OD().modeloDe(o)], pf = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]; return (M && M.y0) || (pf && pf.y0) || 0; };
  function medidas(o) { try { const R = OD() && OD().REG[o.tipo]; if (R) return OD().medidas(o, null, R.modelos[OD().modeloDe(o)]); } catch (e) { /* ignora */ } return { W: +o.largura || 0.3, D: +o.profundidade || 0.3, H: +o.altura || 0.3 }; }
  /** ponto local (x largura, y altura, z para a frente) → mundo */
  function mundo(m, o, x, y, z) { const a = -(+o.angulo || 0), c = Math.cos(a), s = Math.sin(a); return { x: o.x + x * c + z * s, y: (o.piso || 0) * altPiso(m) + (typeof o.elevacao === 'number' ? o.elevacao : y0De(o)) + y, z: o.y - x * s + z * c }; }
  function rumo(o, x, y, z) { const a = -(+o.angulo || 0), c = Math.cos(a), s = Math.sin(a); return { x: x * c + z * s, y, z: -x * s + z * c }; }

  /* ═════════ portas dos aparelhos ═════════ */
  const DADOS = (t) => t !== 'tomada_energia' && t !== 'console';
  const ehTel = (o) => { const G = GT(); return !!(G && o && (o.tipo === 'dg-telefonia' || G.ehJack(o) || G.ehCentral(o) || G.ehAparelhoFixo(o))); };
  /** portas de um aparelho: [{ fam, obj (id), o, porta, lado, tipo, rot, p, n, ocupada (id do cabo), fixo }] */
  function portasDe(m, o, energia) {
    const out = [], eng = V3() && V3()._engine, R = RE(), S = PC(); if (!o || !eng) return out;
    const rede = !!(R && R.ehEquipRede(o.tipo));
    if (rede) {
      const sp = R.especificar(o.tipo);
      ((sp && sp.portas) || []).forEach((q) => {
        if (!DADOS(q.tipo) && !energia) return; const lados = q.tipo === 'keystone' ? ['frente', 'tras'] : ['frente'];
        lados.forEach((lado) => {
          let w = null; try { w = eng._redePortaMundoLado(o, q.n, lado); } catch (e) { w = null; } if (!w || !Number.isFinite(w.x) || !Number.isFinite(w.y) || !Number.isFinite(w.z)) return;
          const c = R.caboDaPorta(m, o.id, q.n, lado), cp = !c && lado === 'frente' && S ? S.caboNaPorta(m, o.id, 'p' + q.n) : null;
          out.push({ fam: 'rede', obj: o.id, o, porta: q.n, lado, tipo: q.tipo, rot: (q.tipo === 'sfp' || q.tipo === 'lc' ? 'porta óptica ' : q.tipo === 'console' ? 'console ' : q.tipo === 'tomada_energia' ? 'tomada ' : 'porta ') + q.n + (lado === 'tras' ? ' (atrás)' : ''), p: { x: w.x, y: w.y, z: w.z }, n: { x: w.nx || 0, y: 0, z: w.nz || 0 }, ocupada: c ? c.id : cp ? cp.id : null });
        });
      });
    }
    if (S && S.classeObj(o) && S.classeObj(o) !== 'rede') {
      S.portas(o).forEach((q) => {
        if (q.ativa === false || (rede && q.tipo === 'rj45')) return; const w = S.posPorta(m, o, q.id); if (!w || !Number.isFinite(w.x)) return; const c = S.caboNaPorta(m, o.id, q.id);
        out.push({ fam: 'pc', obj: o.id, o, porta: q.id, lado: 'frente', tipo: q.tipo, rot: q.rotulo, p: { x: w.x, y: w.y, z: w.z }, n: { x: w.nx || 0, y: w.ny || 0, z: w.nz || 0 }, ocupada: c ? c.id : null, fixo: !!q.fixo });
      });
    }
    const L = LF(), bs = L ? L.bornesDe(o) : [];
    if (bs.length) { const y0 = (o.piso || 0) * altPiso(m); bs.forEach((b) => { const w = L.mundo(o, b.local); out.push({ fam: 'lab', obj: o.id, o, porta: b.id, lado: 'frente', tipo: 'borne', rot: b.rot, p: { x: w[0], y: w[1] + y0, z: w[2] }, n: b.cima ? { x: 0, y: 1, z: 0 } : rumo(o, 0, 0, 1), ocupada: null }); }); }
    if (ehTel(o)) portasTel(m, o).forEach((q) => out.push(q));
    return out;
  }
  function portasTel(m, o) {
    const out = [], G = GT(), D = DG(), F = (m.telefonia && m.telefonia.fios) || []; if (!D) return out; const usa = (p) => F.find((f) => (f.a === o.id && (p == null || f.pa === p)) || (f.b === o.id && (p == null || f.pb === p)));
    const por = (porta, rot, x, y, z, extra) => out.push(Object.assign({ fam: 'tel', obj: o.id, o, porta, lado: 'frente', tipo: 'par', rot, p: mundo(m, o, x, y, z), n: rumo(o, 0, 0, 1), ocupada: null }, extra));
    if (o.tipo === 'dg-telefonia') {
      const L = D.layout(o); if (!L) return out; const comCabo = new Map(), comJ = new Map();
      F.forEach((f) => { [[f.a, f.pa], [f.b, f.pb]].forEach(([id, k]) => { if (id !== o.id || !k) return; (f.tipo === 'jumper' ? comJ : comCabo).set(k, f); }); });
      L.blocos.forEach((b, i) => { for (let p = 0; p < 10; p++) { const k = i + '.' + p, c = comCabo.get(k); por(k, 'par ' + D.nomePar(k), b.x, b.y + 0.038 - p * 0.0076, L.zFace + 0.003, { ocupada: c ? chaveFio(m, c) : null, fio: c ? c.id : null, jumper: comJ.has(k) }); } });
    } else if (G.ehCentral(o)) {
      const q = D.portas(o); if (!q) return out; const md = medidas(o), T = q.ramais.concat(q.troncos), nc = 10, hh = Math.min(0.024, (md.H * 0.7) / Math.ceil(T.length / nc));
      T.forEach((k, i) => { const c = F.find((f) => (f.a === o.id && f.pa === k) || (f.b === o.id && f.pb === k)); por(k, (k[0] === 'R' ? 'ramal ' : k[0] === 'T' ? 'tronco ' : 'linha ') + k.slice(1), -md.W * 0.42 + md.W * 0.84 * ((i % nc) + 0.5) / nc, md.H * 0.88 - Math.floor(i / nc) * hh, md.D / 2 + 0.006, { central: true, ocupada: c ? chaveFio(m, c) : null, fio: c ? c.id : null }); });
    } else if (G.ehJack(o)) { const c = F.find((f) => f.tipo === 'cordao' && (f.a === o.id || f.b === o.id)), par = F.find((f) => f.tipo !== 'cordao' && (f.a === o.id || f.b === o.id)); por('tomada', 'tomada', 0, 0.034, 0.016, { jack: true, ocupada: c ? chaveFio(m, c) : null, par: par ? par.id : null }); }
    else { const md = medidas(o), c = usa(); por('linha', 'entrada da linha', 0, Math.min(0.012, md.H / 2), -md.D / 2 + 0.004, { fone: true, ocupada: c ? chaveFio(m, c) : null }); }
    return out;
  }
  const temPortas = (o) => { if (!o) return false; const R = RE(), S = PC(), L = LF(); try { if (R && R.ehEquipRede(o.tipo)) { const sp = R.especificar(o.tipo); if (((sp && sp.portas) || []).some((q) => DADOS(q.tipo))) return true; } if (S && S.classeObj(o) && S.classeObj(o) !== 'rede' && S.portas(o).length) return true; if (L && L.BORNES[o.tipo]) return true; return ehTel(o) && !!DG(); } catch (e) { return false; } };
  /** afastamento entre portas vizinhas do mesmo aparelho (o orb nunca cobre o do lado) */
  const _passo = new Map();
  function comPasso(P) {
    const g = new Map(); P.forEach((q) => { let a = g.get(q.obj); if (!a) g.set(q.obj, a = []); a.push(q); });
    g.forEach((L, id) => { const ch = id + '|' + L.length; let t = _passo.get(ch); if (!t) { t = {}; for (let i = 0; i < L.length; i++) { let d = 1; for (let j = 0; j < L.length; j++) if (j !== i) d = Math.min(d, d3(L[i].p, L[j].p) || 1); t[L[i].porta + '|' + L[i].lado] = d; } if (_passo.size > 200) _passo.clear(); _passo.set(ch, t); } L.forEach((q) => { q.passo = t[q.porta + '|' + q.lado] || 1; }); }); return P;
  }
  function portasPerto(m, c, raio, energia) { const y = c.y, H = altPiso(m), out = []; ((m && m.objects) || []).forEach((o) => { if (o.visibility === false || Math.hypot(o.x - c.x, o.y - c.z) > raio + 1.5 || !temPortas(o)) return; const y0 = (o.piso || 0) * H; if (y < y0 - 0.6 || y > y0 + H + 0.6) return; portasDe(m, o, energia).forEach((q) => { if (d3(q.p, c) <= raio) out.push(q); }); }); return comPasso(out); }

  /* ═════════ os quatro tipos de cabo ═════════ */
  const chaveFio = (m, f) => { const D = DG(), r = D && (D.rotas378 || []).find((q) => q.fios.indexOf(f.id) >= 0); return r ? chaveRota(r) : 'f:' + f.id; };
  const chaveRota = (r) => (r.dg ? r.dg + '>' + r.ou : 'f:' + r.fios[0]);
  const rotaTel = (id) => { const D = DG(); return D && (D.rotas378 || []).find((q) => chaveRota(q) === id); };
  const _ptsTel = new WeakMap();
  const ptsTel = (r) => { let q = _ptsTel.get(r.p); if (!q) { q = r.p.map((a) => ({ x: a[0], y: a[1], z: a[2] })); _ptsTel.set(r.p, q); } return q; };
  function getCabo(m, f, id) { if (!m || id == null) return null; if (f === 'rede') return (m.cabos || []).find((c) => c.id === id) || null; if (f === 'pc') return (m.pcCabos || []).find((c) => c.id === id) || null; if (f === 'lab') { const o = porId(m, id); return o && o.tipo === 'cabo-lab-357' && o.a357 && o.b357 ? o : null; } if (f === 'tel') { const r = rotaTel(id); return r && r.fios.some((x) => ((m.telefonia && m.telefonia.fios) || []).some((q) => q.id === x)) ? r : null; } return null; }
  /** caminho desenhado agora: [{x,y,z}] */
  function pontos(m, f, id) {
    const E = V3() && V3()._engine; if (!E) return null; if (f === 'rede') { const i = E._cabosInfo && E._cabosInfo.get(id); return i && i.pts; } if (f === 'pc') { const i = E._pcCabosInfo && E._pcCabosInfo.get(id); return i && i.pts; }
    if (f === 'tel') { const r = rotaTel(id); return r && ptsTel(r); } const o = porId(m, id), L = LF(); return o && L && L.rotaCabo ? L.rotaCabo(o).map((w) => ({ x: w[0], y: w[1] + (o.piso || 0) * altPiso(m), z: w[2] })) : null;
  }
  function raioCabo(m, f, c) { try { if (f === 'rede') return Math.max(0.0012, RE().diametroCabo(c) / 2000); if (f === 'pc') return PC().CONECTORES[c.tipo].raio; if (f === 'tel') return c.r; } catch (e) { /* ignora */ } return 0.0018; }
  function rotuloCabo(m, f, c) {
    if (f === 'rede') { const k = RE().REDE_CATALOGO.CABOS[c.tipo]; return (c.labelID ? c.labelID + ' · ' : '') + 'cabo ' + ((k && k.rotulo) || c.tipo); } if (f === 'pc') return 'cabo ' + PC().CONECTORES[c.tipo].rotulo.split(' (')[0];
    if (f === 'lab') return nomeObj(c); return c.dg ? 'cabo telefônico de ' + c.fios.length + (c.fios.length > 1 ? ' pares' : ' par') : 'fio telefônico';
  }
  /** pontas do cabo: [{ l: 'a' | 'b' | fioId, obj, porta, lado, p, n, rot, fixo, motivo }] */
  function pontasDe(m, f, c) {
    const S = PC(), out = []; if (f === 'rede') {
      const E = V3()._engine; [['a', c.de], ['b', c.para]].forEach(([l, q]) => {
        const o = porId(m, q.obj); if (!o) return; let w = null; try { w = E._redePortaMundoLado(o, q.porta, q.lado); } catch (e) { w = null; } if (!w) return; const sp = RE().especificar(o.tipo), pt = sp && sp.portaPorN[q.porta], energia = c.tipo === 'energia' && pt && pt.tipo !== 'tomada_energia';
        out.push({ l, fam: 'rede', obj: o.id, o, porta: q.porta, lado: q.lado || 'frente', tipo: pt ? pt.tipo : 'rj45', p: { x: w.x, y: w.y, z: w.z }, n: { x: w.nx || 0, y: 0, z: w.nz || 0 }, rot: nomeObj(o) + ', porta ' + q.porta + (q.lado === 'tras' ? ' (atrás)' : ''), fixo: energia, motivo: energia ? 'A entrada de força deste aparelho não muda de lugar.' : '' });
      });
    } else if (f === 'pc') {
      [['a', c.a], ['b', c.b]].forEach(([l, q]) => { const o = porId(m, q.obj); if (!o) return; const w = S.posPorta(m, o, q.porta), pt = S.portas(o).find((x) => x.id === q.porta); if (!w) return; out.push({ l, fam: S.classeObj(o) === 'rede' ? 'rede' : 'pc', obj: o.id, o, porta: S.classeObj(o) === 'rede' ? +String(q.porta).replace(/^p/, '') : q.porta, lado: 'frente', tipo: c.tipo, p: { x: w.x, y: w.y, z: w.z }, n: { x: w.nx || 0, y: w.ny || 0, z: w.nz || 0 }, rot: nomeObj(o) + ', ' + (pt ? pt.rotulo : q.porta), fixo: !!(pt && pt.fixo), motivo: pt && pt.fixo ? 'O cabo sai do próprio aparelho: mova o aparelho ou arraste a outra ponta.' : '' }); });
    } else if (f === 'lab') { const L = LF(); [['a', c.a357], ['b', c.b357]].forEach(([l, q]) => { const o = porId(m, q.obj); if (!o) return; const b = L.bornesDe(o).find((x) => x.id === q.borne) || L.bornesDe(o)[0]; if (!b) return; const w = L.mundo(o, b.local); out.push({ l, fam: 'lab', obj: o.id, o, porta: b.id, lado: 'frente', tipo: 'borne', p: { x: w[0], y: w[1] + (o.piso || 0) * altPiso(m), z: w[2] }, n: b.cima ? { x: 0, y: 1, z: 0 } : rumo(o, 0, 0, 1), rot: nomeObj(o) + ', borne ' + b.rot }); }); }
    else {
      const P = ptsTel(c), F = (m.telefonia && m.telefonia.fios) || [];
      if (c.dg) {   /* um orb em cada par do DG (até 40) e um na outra ponta do cabo */
        const dg = porId(m, c.dg), ou = porId(m, c.ou), G = GT(); [dg, ou].forEach((o) => { if (!o || o.tipo !== 'dg-telefonia') return; const T = portasTel(m, o); c.fios.slice(0, 40).forEach((id) => { const q = T.find((x) => x.fio === id); if (q) out.push(Object.assign({}, q, { l: id, dgLado: o.id, rot: nomeObj(o) + ', ' + q.rot })); }); });
        if (ou && ou.tipo !== 'dg-telefonia') { const central = G.ehCentral(ou); out.push({ l: 'ou', fam: 'tel', obj: ou.id, o: ou, porta: 'linha', lado: 'frente', tipo: 'par', p: P[P.length - 1], n: { x: 0, y: 1, z: 0 }, rot: nomeObj(ou), fixo: central, painel: central ? c.dg : null, motivo: central ? 'As portas da central trocam no painel de ligações (clique aqui para abrir).' : '' }); }
      } else { const a = porId(m, c.a), b = porId(m, c.b), fio = F.find((q) => q.id === c.fios[0]), cord = fio && fio.tipo === 'cordao', G = GT(); [[a, P[0], 'fa'], [b, P[P.length - 1], 'fb']].forEach(([o, p, l]) => { if (!o) return; const mexe = cord && G.ehJack(o); out.push({ l, fam: 'tel', obj: o.id, o, porta: G.ehJack(o) ? 'tomada' : 'linha', lado: 'frente', tipo: 'par', p, n: { x: 0, y: 1, z: 0 }, rot: nomeObj(o), fixo: !mexe, motivo: mexe ? '' : cord ? 'O cordão sai do próprio aparelho: arraste a outra ponta.' : 'Este fio vai direto até a central: apague-o (Del) e ligue pelo DG para poder trocar de porta.' }); }); }
    }
    comPasso(out); return out;
  }

  /* ═════════ nós (moldar) ═════════ */
  const nosTel = (m, id) => { const R = m.telefonia && m.telefonia.rotas378; return R && Array.isArray(R[id]) && R[id].length ? R[id] : null; };
  const moldavel = (f) => f !== 'lab';
  const manuais = (m, f, id, c) => { const N = f === 'tel' ? nosTel(m, id) : f === 'lab' ? null : c.pontosExtras; return Array.isArray(N) && N.length ? N : null; };
  /** guia de cabos ou saída de rack no caminho do cabo de rede: essa parte continua automática */
  function comGuias(m, c) { try { const E = V3()._engine, A = porId(m, c.de.obj), B = porId(m, c.para.obj); if (E._rackRotaExtremidade(c, c.de, A) || E._rackRotaExtremidade(c, c.para, B)) return true; const a = E._redePortaMundoLado(A, c.de.porta, c.de.lado), b = E._redePortaMundoLado(B, c.para.porta, c.para.lado); return E._redeZonasGuia(A, a, B, b, a, b, c.de.lado, c.para.lado).length > 0; } catch (e) { return false; } }
  /** nós tirados do caminho automático (o traçado de agora, com poucos pontos): viram manuais na primeira mudança */
  function autoNos(m, f, id, c) {
    if (!moldavel(f) || (f === 'rede' && comGuias(m, c))) return []; const P = pontos(m, f, id), C = C3(); if (!P || P.length < 3 || !C) return []; let tol = 0.015, S = null;
    for (let i = 0; i < 8; i++) { S = C.simplificar(C.corrida(P), tol); if (S.length / 3 <= 12) break; tol *= 1.6; }
    const out = [], A = P[0], B = P[P.length - 1]; for (let i = 3; i < S.length - 3; i += 3) { const q = { x: S[i], y: S[i + 1], z: S[i + 2] }; if (d3(q, A) > 0.035 && d3(q, B) > 0.035 && (!out.length || d3(q, out[out.length - 1]) > 0.02)) out.push(q); } return out;
  }
  const limpo = (N) => N.map((q) => Object.assign({ x: arr4(q.x), y: arr4(q.y), z: arr4(q.z) }, q.reto ? { reto: true } : {}));
  function gravarNos(m, f, id, c, N) {
    const L = limpo(N); if (f === 'tel') { const T = GT().dados(m); T.rotas378 = T.rotas378 || {}; if (L.length) T.rotas378[id] = L; else delete T.rotas378[id]; return; } if (L.length) c.pontosExtras = L; else delete c.pontosExtras;
  }

  /* ═════════ a ligação serve? ═════════ */
  const paraPC = (x) => (x.fam === 'pc' ? { obj: x.obj, porta: x.porta } : x.fam === 'rede' && x.lado !== 'tras' && (x.tipo === 'rj45' || x.tipo === 'keystone') ? { obj: x.obj, porta: 'p' + x.porta } : null);
  function calar(fn) { const R = RE(), a = R && R.aoMudar; if (R) R.aoMudar = () => {}; try { return fn(); } finally { if (R) R.aoMudar = a; } }
  function avaliar(m, O, P, opt) {
    const nao = (motivo) => ({ ok: false, motivo }); if (O.obj === P.obj && String(O.porta) === String(P.porta) && (O.lado || 'frente') === (P.lado || 'frente')) return nao('É a porta da outra ponta.');
    if (O.fam === 'lab' || P.fam === 'lab') return O.fam !== P.fam ? nao('Cabo de laboratório só entra em borne.') : d3(O.p, P.p) > 2.8 ? nao('Longe demais: o maior cabo de laboratório tem 3 m.') : { ok: true, fam: 'lab' }; if (O.fam === 'tel' || P.fam === 'tel') return O.fam === P.fam ? avaliarTel(m, O, P) : nao('Par telefônico não encaixa nesta porta.');
    if (O.fam === 'rede' && P.fam === 'rede') { const r = calar(() => RE().conectar({ objects: [], cabos: [] }, O.o, O.porta, P.o, P.porta, Object.assign({}, opt, { ladoA: O.lado, ladoB: P.lado }))); return r.ok ? { ok: true, fam: 'rede', aviso: (r.avisos || [])[0] || '' } : nao(r.erro); }
    const a = paraPC(O), b = paraPC(P); if (!a || !b) return nao('Computador liga na porta RJ45 da frente do switch ou da tomada.'); const mot = PC().validarCabo(m, a, b); return mot ? nao(mot) : { ok: true, fam: 'pc' };
  }
  function avaliarTel(m, O, P) {
    const nao = (motivo) => ({ ok: false, motivo }), G = GT(), par = (x) => x.o.tipo === 'dg-telefonia', A = par(O) ? O : P, B = par(O) ? P : O;
    if (par(A)) { if (par(B)) { if (A.obj === B.obj) return { ok: true, fam: 'tel', jumper: true }; return A.ocupada || B.ocupada ? nao('Este par já tem cabo.') : { ok: true, fam: 'tel' }; } if (A.ocupada && A !== O) return nao('Este par já tem cabo.'); if (B.central) return B.ocupada ? nao('Esta porta da central já está em uso.') : { ok: true, fam: 'tel' }; const ja = DG().parDe(m, B.o); return ja ? nao(nomeObj(B.o) + ' já está no par ' + DG().nomePar(ja.par) + '.') : { ok: true, fam: 'tel' }; }
    if ((A.jack && B.fone) || (A.fone && B.jack)) { const j = A.jack ? A : B; return j.ocupada ? nao('Esta tomada já tem telefone.') : { ok: true, fam: 'tel', cordao: true }; }
    return nao(G && (A.central || B.central) ? 'A central liga nos telefones pelo DG: arraste de um par do DG.' : 'Ligue o telefone numa tomada, ou a tomada num par do DG.');
  }
  /** opções do cabo de rede para o RedeEquip.conectar (mesmo tipo, etiqueta, cor e pinagem) */
  const optDe = (c) => ({ tipo: c.tipo, conector: c.conector !== 'RJ45' ? c.conector : undefined, length: c.length, labelID: c.labelID, rotulo: c.rotulo, cor: c.cor, padrao568A: c.padrao568A, padrao568B: c.padrao568B });
  /** portas para onde a ponta `q` do cabo pode ir: [{ ...porta, av: { ok, motivo, aviso } }] */
  function destinos(m, f, id, c, q, raio) {
    if (q.fixo) return []; const cent = q.p, todos = portasPerto(m, cent, raio || cfg().alcance, f === 'rede' && c.tipo === 'energia'), propria = (x) => x.obj === q.obj && String(x.porta) === String(q.porta) && x.lado === q.lado; let sai = null;
    const L = f === 'rede' ? m.cabos : f === 'pc' ? m.pcCabos : null, i = L ? L.indexOf(c) : -1; if (i >= 0) { L.splice(i, 1); sai = () => L.splice(i, 0, c); }
    try {
      const ou = pontasDe(m, f, c).find((x) => x.l !== q.l); return todos.map((x) => { const o2 = Object.assign({}, x); if (propria(x)) { o2.av = { ok: true, mesma: true }; return o2; } o2.av = avaliarDestino(m, f, id, c, q, ou, x); if (o2.av.ok && x.ocupada && x.ocupada !== id) o2.av = { ok: false, ocupada: true, motivo: 'Esta porta já tem um cabo.' }; return o2; });
    } finally { if (sai) sai(); }
  }
  function avaliarDestino(m, f, id, c, q, ou, x) {
    const nao = (motivo) => ({ ok: false, motivo });
    if (f === 'rede' || f === 'pc') {
      if (!ou) return nao('A outra ponta deste cabo não tem aparelho.'); if (x.fam === 'tel' || x.fam === 'lab') return nao('Este conector não encaixa aqui.'); if (f === 'rede') { const esp = (t) => (DADOS(t) ? 'dados' : t); if (esp(x.tipo) !== esp(q.tipo)) return nao(q.tipo === 'tomada_energia' ? 'O cabo de força vai numa tomada.' : 'Este cabo é de dados.'); }
      const O = Object.assign({}, ou, { ocupada: null }); return avaliar(m, q.l === 'a' ? x : O, q.l === 'a' ? O : x, f === 'rede' ? optDe(c) : {});
    }
    if (f === 'lab') return x.fam !== 'lab' ? nao('Cabo de laboratório só entra em borne.') : ou && ou.obj === x.obj && ou.porta === x.porta ? nao('É o borne da outra ponta.') : ou && d3(ou.p, x.p) > 2.8 ? nao('Longe demais: o maior cabo de laboratório tem 3 m.') : { ok: true };
    if (x.fam !== 'tel') return nao('Par telefônico não encaixa nesta porta.');
    if (q.dgLado) return x.o.tipo !== 'dg-telefonia' ? nao('Esta ponta vai num par do DG.') : x.ocupada ? { ok: false, ocupada: true, motivo: 'Este par já tem cabo.' } : { ok: true };
    if (q.l === 'ou') { if (x.o.tipo === 'dg-telefonia' || x.central) return nao('Esta ponta vai numa tomada ou num telefone.'); const ja = DG().parDe(m, x.o); return ja ? { ok: false, ocupada: true, motivo: nomeObj(x.o) + ' já está no par ' + DG().nomePar(ja.par) + '.' } : { ok: true }; }
    return !x.jack ? nao('O cordão do telefone vai numa tomada.') : x.ocupada ? { ok: false, ocupada: true, motivo: 'Esta tomada já tem telefone.' } : { ok: true };
  }

  /* ═════════ gravar com desfazer ═════════ */
  const sinc = (m) => { const M = window.MapView && MapView._map; if (M && M !== m && M.id === m.id) ['cabos', 'pcCabos', 'telefonia'].forEach((k) => { if (m[k] && M[k] !== m[k]) M[k] = m[k]; }); };
  const labFoto = (m) => JSON.stringify(((m && m.objects) || []).filter((o) => o.tipo === 'cabo-lab-357').map((o) => [o.id, o.a357 || null, o.b357 || null, o.comp357 || null]));
  const foto = (m) => ({ rede: JSON.stringify(m.cabos || []), pc: JSON.stringify(m.pcCabos || []), tel: JSON.stringify(m.telefonia || null), lab: labFoto(m) });
  function refazer(m, q) {
    sinc(m); if (q.rede && RE()) RE().notificarMudanca(m, { cabos: true }); if (q.pc && PC()) { if (P3()) P3().marcarCabos(); PC().salvar(m); PC().atualizar(m, { forcar: true }); } if (q.tel && DG() && DG().atualizar) { DG().atualizar(m); if (GT()) GT().salvar(m); }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } St.lido = 0;
  }
  function aplicar(f, de) {
    const m = mapa(); if (!m) return; const q = { rede: f.rede !== de.rede, pc: f.pc !== de.pc, tel: f.tel !== de.tel };
    if (q.rede) { m.cabos = m.cabos || []; m.cabos.splice(0, m.cabos.length, ...JSON.parse(f.rede)); } if (q.pc) { const L = PC().cabos(m); L.splice(0, L.length, ...JSON.parse(f.pc)); } if (q.tel) { const t = JSON.parse(f.tel), T = GT().dados(m); Object.keys(T).forEach((k) => delete T[k]); Object.assign(T, t || { fios: [], numeros: {} }); }
    if (f.lab !== de.lab) { const D = new Map(JSON.parse(de.lab).map((x) => [x[0], JSON.stringify(x)])); JSON.parse(f.lab).forEach((x) => { if (D.get(x[0]) !== JSON.stringify(x) && Interacao.gravarObj) Interacao.gravarObj(x[0], { a357: x[1] || undefined, b357: x[2] || undefined, comp357: x[3] || undefined }); }); }
    refazer(m, q);
  }
  /** executa fn(m) e, se mudou algum cabo, registra um passo no histórico; fn devolve { ok, motivo } */
  function comHist(rot, fn) {
    const m = mapa(); if (!m) return { ok: false, motivo: 'Abra um mapa.' }; const a = foto(m), H = window.History, p0 = H && H.push; let r; if (H) H.push = () => {}; try { r = fn(m) || { ok: true }; } finally { if (H) H.push = p0; }
    const b = foto(m), q = { rede: a.rede !== b.rede, pc: a.pc !== b.pc, tel: a.tel !== b.tel }; if (r.ok === false) { if (q.rede || q.pc || q.tel) aplicar(a, b); return r; }
    if (r.extra) { const o = r.extra, V = V3(), copia = JSON.parse(JSON.stringify(o)), redes = async () => { try { DB.saveMap(m); } catch (e) { /* ignora */ } if (V && V._afterMapMutated) await V._afterMapMutated(); }; try { H.push({ label: rot, undo: async () => { if (St.sel && St.sel.id === o.id) soltar(); Mapping.removeObject(m, o.id); await redes(); }, redo: async () => { if (!m.objects.some((x) => x.id === o.id)) m.objects.push(JSON.parse(JSON.stringify(copia))); await redes(); } }); } catch (e) { /* ignora */ } return r; }
    if (q.rede || q.pc || q.tel) refazer(m, q); if (q.rede || q.pc || q.tel || a.lab !== b.lab) { try { if (H && H.push) H.push({ label: rot, undo: async () => { aplicar(a, b); }, redo: async () => { aplicar(b, a); } }); } catch (e) { /* ignora */ } } return r;
  }
  /** troca a porta de uma ponta */
  function mover(f, id, q, x) {
    let novo = id; const r = comHist('🔌 Cabo em outra porta', (m) => {
      const c = getCabo(m, f, id); if (!c) return { ok: false, motivo: 'O cabo não existe mais.' };
      if (f === 'lab') { const ou = pontasDe(m, f, c).find((y) => y.l !== q.l), campos = { [q.l + '357']: { obj: x.obj, borne: x.porta } }, L = ou ? d3(ou.p, x.p) * 1.08 : 0; if (L > (c.comp357 || 1)) campos.comp357 = cl(Math.ceil(L * 20) / 20, 0.25, 3); /* cabo curto demais para o borne novo: pega um mais comprido */ Interacao.gravarObj(id, campos); return { ok: true }; }
      if (f === 'tel') { if (q.dgLado) return DG().moverPar(q.l, q.dgLado, x.obj, x.porta); if (q.l === 'ou') { const L = c.fios.map((fid) => { const y = (m.telefonia.fios || []).find((z) => z.id === fid); return y && [y.a === c.dg ? y.pa : y.pb]; }).filter(Boolean); DG().soltar(c.fios); let ult = null; for (const [par] of L) { ult = DG().ligarCabo(c.dg, par, x.obj); if (!ult.ok) return ult; } return ult || { ok: false, motivo: 'Fio não encontrado.' }; } return DG().moverCordao(c.fios[0], x.obj); }
      const ou = pontasDe(m, f, c).find((y) => y.l !== q.l), A = q.l === 'a' ? x : ou, B = q.l === 'a' ? ou : x, L0 = f === 'rede' ? m.cabos : m.pcCabos, i = L0.indexOf(c); L0.splice(i, 1);
      if (A.fam === 'rede' && B.fam === 'rede') { m.cabos = m.cabos || []; const res = calar(() => RE().conectar(m, A.o, A.porta, B.o, B.porta, Object.assign(optDe(f === 'rede' ? c : { tipo: undefined, cor: undefined }), { ladoA: A.lado, ladoB: B.lado }))); if (!res.ok) { L0.splice(i, 0, c); return { ok: false, motivo: res.erro }; }
        const cb = res.cabo, k = m.cabos.indexOf(cb); if (f === 'rede') { const o2 = Object.assign({}, c, cb, { id: c.id }); if (c.pontosExtras) o2.pontosExtras = c.pontosExtras; m.cabos.splice(k, 1); m.cabos.splice(Math.min(i, m.cabos.length), 0, o2); } else { if (c.pontosExtras) cb.pontosExtras = c.pontosExtras; novo = cb.id; St.sel = { f: 'rede', id: novo }; } return { ok: true, aviso: (res.avisos || [])[0] }; }
      const a = paraPC(A), b = paraPC(B), mot = a && b ? PC().validarCabo(m, a, b) : 'Estas portas não se ligam.'; if (mot) { L0.splice(i, 0, c); return { ok: false, motivo: mot }; } const c2 = f === 'pc' ? Object.assign({}, c, { a, b }) : { id: 'cabo_' + Math.random().toString(36).slice(2, 10), tipo: 'rj45', a, b }; delete c2._comprimento; if (f === 'rede' && c.pontosExtras) c2.pontosExtras = c.pontosExtras;
      const L1 = PC().cabos(m); L1.splice(f === 'pc' ? Math.min(i, L1.length) : L1.length, 0, c2); if (f === 'rede') { novo = c2.id; St.sel = { f: 'pc', id: novo }; } return { ok: true };
    }); if (r.ok && f === 'tel' && r.fio) { novo = chaveFio(mapa(), r.fio); if (St.sel && !rotaTel(id)) St.sel = { f, id: novo }; } if (r.ok && St.sel) { const s = St.sel; if (C3()) C3().escolher(s.f, s.id); } if (r.ok) toast('🔌 Ligado em ' + x.rot + ' de ' + nomeObj(x.o) + (r.aviso ? '. ⚠ ' + r.aviso : '.'), r.aviso ? 'warn' : 'ok'); else toast(r.motivo || 'Não deu para ligar.', 'error'); return r;
  }
  /** cria um cabo novo entre duas portas */
  function criar(A, B) {
    let sel = null; const r = comHist('🔌 Cabo novo', (m) => {
      const av = avaliar(m, A, B); if (!av.ok) return av;
      if (av.fam === 'lab') { const L = LF(), dist = d3(A.p, B.p), bn = /bnc/i, a = bn.test(A.rot) || bn.test(A.porta) ? 'bnc' : 'banana', b = bn.test(B.rot) || bn.test(B.porta) ? 'bnc' : 'banana', md = a === 'bnc' && b === 'bnc' ? 'bnc_bnc' : a === 'bnc' || b === 'bnc' ? 'bnc_banana' : 'banana_banana', inv = a !== 'bnc' && b === 'bnc'; const X = inv ? B : A, Y = inv ? A : B; const obj = Mapping.addObject(m, (A.p.x + B.p.x) / 2, (A.p.z + B.p.z) / 2, 'cabo-lab-357', { modelo: md, piso: A.o.piso || 0, elevacao: 0, a357: { obj: X.obj, borne: X.porta }, b357: { obj: Y.obj, borne: Y.porta }, comp357: cl(Math.round(dist * 1.35 * 20) / 20, 0.25, 3) }); sel = { f: 'lab', id: obj.id, obj }; return { ok: true, extra: obj }; }
      if (av.fam === 'tel') { const D = DG(), dgA = A.o.tipo === 'dg-telefonia', dgB = B.o.tipo === 'dg-telefonia'; const X = dgA ? A : B, Y = dgA ? B : A; if (dgA && dgB && A.obj === B.obj) return D.ligarJumper(A.obj, A.porta, B.porta); if (dgA || dgB) return D.ligarCabo(X.obj, X.porta, Y.obj, Y.o.tipo === 'dg-telefonia' ? Y.porta : Y.central ? Y.porta : undefined); return D.ligarCordao(Y.fone ? Y.obj : X.obj, Y.fone ? X.obj : Y.obj); }
      if (av.fam === 'rede') { m.cabos = m.cabos || []; const res = calar(() => RE().conectar(m, A.o, A.porta, B.o, B.porta, { ladoA: A.lado, ladoB: B.lado })); if (!res.ok) return { ok: false, motivo: res.erro }; sel = { f: 'rede', id: res.cabo.id }; return { ok: true, aviso: (res.avisos || [])[0] }; }
      const a = paraPC(A), b = paraPC(B), c = { id: 'cabo_' + Math.random().toString(36).slice(2, 10), tipo: (PC().portas(A.o).find((q) => q.id === a.porta) || {}).tipo || 'rj45', a, b }; PC().cabos(m).push(c); sel = { f: 'pc', id: c.id }; return { ok: true };
    });
    if (r.ok && r.extra) { const v = V3(); try { if (v && v._afterObjectAddedIncremental) v._afterObjectAddedIncremental(r.extra); DB.saveMap(mapa()); } catch (e) { /* ignora */ } }
    /* [379ª] o traçado do fio de telefone é refeito no quadro seguinte. CAUSA de o cordão recém-ligado não sair selecionado: procurava-se o traçado na mesma hora, antes
       de ele existir. Agora a seleção espera por ele (até 4 s). */
    if (r.ok && r.fio && r.fio.tipo !== 'jumper') { const k = chaveFio(mapa(), r.fio); if (rotaTel(k)) sel = { f: 'tel', id: k }; else St.espera = { fio: r.fio, ate: performance.now() + 4000 }; }
    if (r.ok) { toast('🔌 Cabo ligado: ' + nomeObj(A.o) + ' ↔ ' + nomeObj(B.o) + (r.aviso ? '. ⚠ ' + r.aviso : '.'), r.aviso ? 'warn' : 'ok'); if (sel && sel.f !== 'lab') selecionar(sel.f, sel.id); } else toast(r.motivo || 'Não deu para ligar.', 'error'); return r;
  }
  function apagar() {
    const s = St.sel; if (!s) return; if (s.f === 'lab') { const X = SEL(); soltar(); if (X) { X.limpar(); X.alternar('object', s.id); try { X.excluir3D(); } catch (e) { console.warn('[orbs]', e); } } return; }
    const r = comHist('🔌 Apagar cabo', (m) => { if (s.f === 'tel') { const c = getCabo(m, 'tel', s.id); if (!c) return { ok: false }; if (m.telefonia.rotas378) delete m.telefonia.rotas378[s.id]; return DG().soltar(c.fios); } const L = s.f === 'rede' ? m.cabos : PC().cabos(m), i = L.findIndex((c) => c.id === s.id); if (i < 0) return { ok: false }; L.splice(i, 1); return { ok: true }; });
    if (r.ok) { toast('🔌 Cabo apagado (Ctrl+Z desfaz).', 'ok'); soltar(); }
  }
  /** grava os nós de um cabo (N vazio = traçado automático) */
  function moldar(f, id, N, rot) { return comHist(rot || '🔵 Moldar cabo', (m) => { const c = getCabo(m, f, id); if (!c) return { ok: false }; gravarNos(m, f, id, c, N); return { ok: true }; }); }

  /* ═════════ estado ═════════ */
  const St = { sel: null, pts: null, pontas: [], nos: [], auto: false, lido: 0, quente: null, mira: null, tMira: 0, D: null, portasDe: null, portas: [], tPortas: 0, grudar: null, usar: true, mods: { shift: false, ctrl: false, alt: false } };
  const grudar = () => (St.grudar == null ? cfg().grudar !== false : St.grudar);
  const Dedo = { on: false, x: 0, y: 0, t: 0 };
  /** o Modo Edição está livre para os orbs? */
  function livre(V) {
    if (!V || !cfg().ligado || !V._modelarObjetosHabilitado || !V._engine || !V._engine.scene || !V._camera || !V._container || !V._container.isConnected) return false; if (V._buildTool || V._redeCargaSt || V._caboLigSt || V._caboMoldarSt || V._carroControlado || V._passageiro || V._fotoCamMode || V._sentado || V._faces375 || V._paredeVerts375 != null || V._pisoEditId) return false;
    if (P3() && P3()._mao) return false; try { if (window.Modeler3D && Modeler3D.isActive && Modeler3D.isActive()) return false; if (window.Ferramentas3D362 && Ferramentas3D362.A.dividir) return false; if (window.Medir375 && Medir375.S) return false; if (window.Dutos377 && Dutos377.UI && Dutos377.UI.modo) return false; if (window.CTMontar377 && CTMontar377.UI && CTMontar377.UI.modo) return false; } catch (e) { /* ignora */ } return true;
  }
  const noSel = () => { const X = SEL(); return !!(X && X.SEL && X.SEL.ativo); };
  /** raio da mira: centro da tela com o mouse preso; do cursor (ou do dedo) quando ele está solto */
  function raio(V) {
    const E = V._engine; let r = null; if (Dedo.on && !St.centro && !document.pointerLockElement && performance.now() - Dedo.t < 30000) { const b = V._caixaImagem3D329 && V._caixaImagem3D329(); if (b && b.width && Dedo.x >= b.left && Dedo.x <= b.left + b.width && Dedo.y >= b.top && Dedo.y <= b.top + b.height) r = E.rayFromScreenPoint(((Dedo.x - b.left) / b.width) * 2 - 1, -(((Dedo.y - b.top) / b.height) * 2 - 1)); }
    r = r || E.centerRay(V._camera); const l = Math.hypot(r.dir.x, r.dir.y, r.dir.z) || 1; return { o: { x: r.origin.x, y: r.origin.y, z: r.origin.z }, d: { x: r.dir.x / l, y: r.dir.y / l, z: r.dir.z / l } };
  }
  /** distância do ponto p ao raio; t = distância ao longo dele */
  function aoRaio(R, p) { const x = p.x - R.o.x, y = p.y - R.o.y, z = p.z - R.o.z, t = x * R.d.x + y * R.d.y + z * R.d.z; return { t, d: Math.hypot(x - R.d.x * t, y - R.d.y * t, z - R.d.z * t) }; }

  /* ═════════ cabo na mira ═════════ */
  const _bolas = new WeakMap();
  function bola(P) { let b = _bolas.get(P); if (b) return b; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of P) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z; } b = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 }; _bolas.set(P, b); return b; }
  /** percorre todos os cabos do mapa: fn(f, id, pts, raio) */
  function cadaCabo(m, fn) {
    const E = V3()._engine; if (E._cabosInfo) E._cabosInfo.forEach((i, id) => { if (i.pts && i.pts.length > 1) fn('rede', id, i.pts, Math.max(0.0012, (i.diametroMm || 5) / 2000)); }); if (E._pcCabosInfo) E._pcCabosInfo.forEach((i, id) => { if (i.pts && i.pts.length > 1) fn('pc', id, i.pts, i.raio || 0.003); });
    const D = DG(); if (D) (D.rotas378 || []).forEach((r) => { if (r.p.length > 1) fn('tel', chaveRota(r), ptsTel(r), r.r || 0.002); });
    if (LF() && LF().rotaCabo) (m.objects || []).forEach((o) => { if (o.tipo === 'cabo-lab-357' && o.a357 && o.b357) { const P = rotaLab(m, o); if (P && P.length > 1) fn('lab', o.id, P, 0.0018); } });
  }
  const _lab = new Map();
  function rotaLab(m, o) { const L = LF(), A = porId(m, o.a357.obj), B = porId(m, o.b357.obj), sg = [o.a357.borne, o.b357.borne, o.comp357, o.modelo].concat([A, B].map((q) => (q ? [q.x, q.y, q.elevacao, q.angulo, q.piso, q.pe357 ? 1 : 0].join(',') : '-'))).join('|'), v = _lab.get(o.id); if (v && v.sg === sg) return v.P; let P = null; try { P = L.rotaCabo(o).map((w) => ({ x: w[0], y: w[1] + (o.piso || 0) * altPiso(m), z: w[2] })); } catch (e) { P = null; } _lab.set(o.id, { sg, P }); return P; }
  /** cabo mais próximo da mira: { f, id, dist, p, i, s } ; forte = confere com raio de verdade se algo tampa */
  function miraCabo(V, R, max, forte) {
    const m = V._map; if (!m) return null; let best = null; cadaCabo(m, (f, id, P, r) => {
      const b = bola(P), x = b.x - R.o.x, y = b.y - R.o.y, z = b.z - R.o.z, t = x * R.d.x + y * R.d.y + z * R.d.z; if (t + b.r < 0.1 || t - b.r > max) return; const folga = Math.max(0.012, 0.008 * Math.max(0, t + b.r)), dd = Math.hypot(x - R.d.x * t, y - R.d.y * t, z - R.d.z * t); if (dd > b.r + folga) return;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], c = P[i + 1], ux = c.x - a.x, uy = c.y - a.y, uz = c.z - a.z, wx = a.x - R.o.x, wy = a.y - R.o.y, wz = a.z - R.o.z, uu = ux * ux + uy * uy + uz * uz, ud = ux * R.d.x + uy * R.d.y + uz * R.d.z, uw = ux * wx + uy * wy + uz * wz, dw = R.d.x * wx + R.d.y * wy + R.d.z * wz, den = uu - ud * ud; let s = den > 1e-12 ? (ud * dw - uw) / den : 0; s = !(s >= 0) ? 0 : s > 1 ? 1 : s;
        const q = { x: a.x + ux * s, y: a.y + uy * s, z: a.z + uz * s }, h = aoRaio(R, q); if (h.t < 0.1 || h.t > max) continue; const tol = Math.max(1.5 * r, 0.012, 0.008 * h.t); if (h.d > tol || (best && h.d / tol >= best.k)) continue; const da = d3(q, P[0]), db = d3(q, P[P.length - 1]); if (Math.min(da, db) < 0.03) continue; best = { f, id, dist: h.t, p: q, i, s, k: h.d / tol, r };
      }
    });
    if (!best) return null; if (forte) { try { if (V._engine._caboOcluido({ x: R.o.x, y: R.o.y, z: R.o.z }, R.d, best.dist - best.r)) return null; } catch (e) { /* ignora */ } } else { let q = null; try { q = Interacao.mira(V, max); } catch (e) { q = null; } if (q && q.dist < best.dist - Math.max(0.03, 2 * best.r)) return null; } return best;
  }

  /* ═════════ o que aparece ═════════ */
  const Cn = { cena: null, g: null, orbes: null, portas: null, faixa: null, mira: null, prev: null };
  const _q = { m: null, c: null };
  function material(T, cor, op) { return C3().novoMaterial(T, { cor, min: 1.2, some: 0, opacidade: op, porCima: true }); }
  function cena(V) {
    const E = V._engine, T = E.THREE; if (Cn.g && Cn.cena === E.scene && Cn.g.parent === E.scene) return Cn; tirarCena(); const g = new T.Group(); g.name = 'orbes-378'; g.userData = { semPick: true, semAssar: true, semOrcamento: true, semLod372: true, lod375Fora: true }; g.matrixAutoUpdate = false;
    const geo = new T.SphereGeometry(1, 14, 10), mk = (n) => { const i = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 }), n); i.renderOrder = 999; i.raycast = () => {}; i.frustumCulled = false; i.count = 0; i.userData = Object.assign({}, g.userData); g.add(i); return i; };
    Object.assign(Cn, { cena: E.scene, g, orbes: mk(96), portas: mk(1200), T, matSel: material(T, 0x22d3ee, 0.5), matMira: material(T, 0xffffff, 0.45), matPrev: material(T, 0x4ade80, 0.9), matRuim: material(T, 0xef4444, 0.9), faixa: null, mira: null, prev: null, _kfaixa: '', _kmira: '', _kprev: '' });
    _q.m = new T.Matrix4(); _q.c = new T.Color(); E.scene.add(g); return Cn;
  }
  function tirarCena() { if (!Cn.g) return; if (Cn.g.parent) Cn.g.parent.remove(Cn.g); Cn.g.traverse((x) => { if (x.geometry && x.geometry !== (Cn.orbes && Cn.orbes.geometry)) x.geometry.dispose(); }); if (Cn.orbes) { Cn.orbes.geometry.dispose(); Cn.orbes.material.dispose(); Cn.portas.material.dispose(); } ['matSel', 'matMira', 'matPrev', 'matRuim'].forEach((k) => { if (Cn[k]) Cn[k].dispose(); }); Cn.g = null; Cn.cena = null; }
  function faixa(campo, chave, P, r, mat) {
    const k = campo + ':' + chave; if (Cn['_k' + campo] === k) return; Cn['_k' + campo] = k; if (Cn[campo]) { Cn.g.remove(Cn[campo]); Cn[campo].geometry.dispose(); Cn[campo] = null; } if (!P || P.length < 2) return; const C = C3(); if (!C) return;
    const m = C.malha(Cn.T, [{ p: C.simplificar(C.corrida(P), 0.0008), r, cor: 0xffffff }], { material: mat, aspecto: 'fita' }); m.renderOrder = 998; m.userData.cabos378 = false; Cn.g.add(m); m.updateMatrixWorld(true); Cn[campo] = m;
  }
  const COR = { ponta: 0xffffff, no: 0x38bdf8, reto: 0xff8c1a, quente: 0xffe066, ok: 0x22c55e, ocupada: 0xf59e0b, ruim: 0xef4444, fixa: 0x9ca3af };
  function por(inst, i, p, r, cor) { _q.m.makeScale(r, r, r); _q.m.setPosition(p.x, p.y, p.z); inst.setMatrixAt(i, _q.m); inst.setColorAt(i, _q.c.setHex(cor)); }
  function fecharInst(inst, n) { inst.count = n; inst.visible = n > 0; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; }
  const raioOrb = (olho, p, passo) => { const d = d3(olho, p), t = cfg().tam; let r = cl(d * 0.012, 0.004, 0.12) * t; if (passo && passo < 1) r = Math.min(r, passo * 0.42); return Math.max(r, d * 0.0022); };

  /* ═════════ selecionar ═════════ */
  function selecionar(f, id) {
    const V = V3(), m = V && V._map, c = getCabo(m, f, id); if (!c) return false; const X = SEL(); if (X && X.SEL && X.SEL.itens && X.SEL.itens.size) X.limpar(); if (St.sel && St.sel.f === f && St.sel.id === id) return true;
    const ant = St.sel; St.sel = { f, id }; St.lido = 0; St.D = null; St.quente = null; redesenhar(ant && ant.f, f, id); dizerUmaVez(); return true;
  }
  function soltar() { const a = St.sel; St.sel = null; St.pontas = []; St.nos = []; St.pts = null; St.D = null; if (a) redesenhar(a.f, null, null); }
  function redesenhar(ant, f, id) { const C = C3(); if (!C) return; C.escolher(f, id); const V = V3(), E = V && V._engine; [ant, f].filter((x, i, L) => x && L.indexOf(x) === i).forEach((x) => { try { if (x === 'rede') E.rebuildCabos(); else if (x === 'pc') { if (P3()) P3().marcarCabos(); } } catch (e) { console.warn('[orbs]', e); } }); }
  function limpar() { if (St.sel) soltar(); St.D = null; St.portasDe = null; St.portas = []; St.mira = null; if (Cn.g) { Cn.g.visible = false; } esconderDica(); }
  function ler(m) {
    const s = St.sel; if (!s) return false; const c = getCabo(m, s.f, s.id); if (!c) return false; St.pts = pontos(m, s.f, s.id); St.pontas = pontasDe(m, s.f, c); const M = manuais(m, s.f, s.id, c); St.auto = !M; St.nos = M ? M.map((q) => ({ x: +q.x, y: +q.y, z: +q.z, reto: !!q.reto })) : autoNos(m, s.f, s.id, c); St.r = raioCabo(m, s.f, c); let h = 0; if (St.pts) for (const p of St.pts) h = (h * 31 + p.x * 7 + p.y * 13 + p.z * 17) % 1e9; St.sig = s.f + s.id + '|' + Math.round(h * 1e4); return true;
  }

  /* ═════════ quadro a quadro ═════════ */
  let _avisou = false; const dizerUmaVez = () => { if (_avisou) return; _avisou = true; toast('🔌 Cabo selecionado: segure uma ponta branca e leve até outra porta, ou segure o cabo e mova para moldar.', 'info', 4200); };
  function quadro(V) {
    if (St.espera) { const e = St.espera, k = chaveFio(mapa(), e.fio); if (rotaTel(k)) { St.espera = null; if (livre(V)) selecionar('tel', k); } else if (performance.now() > e.ate) St.espera = null; }
    const m = V._map; if (!livre(V) || !m) { if (St.sel || St.portasDe || St.mira || (Cn.g && Cn.g.visible)) limpar(); return; } const agora = performance.now(), R = raio(V); St.R = R;
    portasSelecionadas(V, m, agora); if (St.sel && !St.D && agora - St.lido > 200) { St.lido = agora; if (!ler(m)) soltar(); }
    if (!St.sel && !St.portasDe && !St.D) {   /* só procura o cabo embaixo da mira */
      if (cfg().mira && !noSel() && agora - St.tMira > 110) { St.tMira = agora; const h = miraCabo(V, R, cfg().alcance + 4, false); St.mira = h; if (h) { cena(V); Cn.g.visible = true; const P = pontos(m, h.f, h.id); faixa('mira', h.f + h.id + '|' + (P ? P.length : 0), P, h.r * 1.5, Cn.matMira); faixa('faixa', '', null); faixa('prev', '', null); fecharInst(Cn.orbes, 0); fecharInst(Cn.portas, 0); dica(V, '🔌 ' + rotuloCabo(m, h.f, getCabo(m, h.f, h.id)) + ' · clique para selecionar'); } else { if (Cn.g) Cn.g.visible = false; esconderDica(); } } else if (!cfg().mira || noSel()) { if (Cn.g && Cn.g.visible) Cn.g.visible = false; esconderDica(); } return;
    }
    cena(V); Cn.g.visible = true; faixa('mira', '', null); if (St.D) arrastar(V, m, R, agora); else mirarOrbes(V, R); desenhar(V, m, R); texto(V, m); try { if (V._engine.requestRender) V._engine.requestRender(); } catch (e) { /* ignora */ }
  }
  /** portas do aparelho escolhido: botão 🔌 Portas, janela de propriedades aberta ou a única peça selecionada */
  function portasSelecionadas(V, m, agora) {
    let id = V._portas378 || null; if (!id && cfg().portas && !St.sel) { const pn = window.Guias375 && Guias375.janela && Guias375.janela(); if (pn && pn.dataset.panelType === 'object') id = pn.dataset.entityId; else { const X = SEL(), it = X && X.SEL && X.SEL.itens; if (it && it.size === 1) { const s = String([...it.keys()][0]), i = s.indexOf(':'); if (/^obj/.test(s.slice(0, i))) id = s.slice(i + 1); } } }
    const o = id && (St.portasDe && String(St.portasDe.id) === String(id) ? St.portasDe : (m.objects || []).find((x) => String(x.id) === String(id))); if (!o || !temPortas(o)) { if (V._portas378 && !o) V._portas378 = null; St.portasDe = null; St.portas = []; return; }
    if (St.portasDe !== o || agora - St.tPortas > 700) { St.portasDe = o; St.tPortas = agora; const vivo = (m.objects || []).find((x) => String(x.id) === String(id)) || o; St.portasDe = vivo; St.portas = comPasso(portasDe(m, vivo)); }
  }
  /** listas de orbs: pontas + nós do cabo e portas do aparelho */
  function lista() { const L = []; if (St.sel) { St.pontas.forEach((q) => L.push({ k: 'ponta', q, p: q.p, passo: q.passo })); if (moldavel(St.sel.f)) St.nos.forEach((q, i) => L.push({ k: 'no', q, i, p: q })); } if (St.portasDe && !St.D) St.portas.forEach((q) => L.push({ k: 'porta', q, p: q.p, passo: q.passo })); return L; }
  function mirarOrbes(V, R) {
    const olho = R.o; let b = null; lista().forEach((x) => { const h = aoRaio(R, x.p), r = raioOrb(olho, x.p, x.passo); if (h.t <= 0 || h.d > r * 2.2) return; const k = h.d / r + (x.k === 'no' ? 0.4 : 0); if (!b || k < b.k2) b = Object.assign(x, { k2: k, r }); }); St.quente = b;
    St.corpo = null; if (!b && St.sel && St.pts) { const h = miraNoCabo(R); if (h) St.corpo = h; }
  }
  function miraNoCabo(R) { const P = St.pts; let best = null; for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], ux = c.x - a.x, uy = c.y - a.y, uz = c.z - a.z, wx = a.x - R.o.x, wy = a.y - R.o.y, wz = a.z - R.o.z, uu = ux * ux + uy * uy + uz * uz, ud = ux * R.d.x + uy * R.d.y + uz * R.d.z, uw = ux * wx + uy * wy + uz * wz, dw = R.d.x * wx + R.d.y * wy + R.d.z * wz, den = uu - ud * ud; let s = den > 1e-12 ? (ud * dw - uw) / den : 0; s = !(s >= 0) ? 0 : s > 1 ? 1 : s; const q = { x: a.x + ux * s, y: a.y + uy * s, z: a.z + uz * s }, h = aoRaio(R, q), tol = Math.max(0.014, 0.012 * h.t); if (h.t < 0.1 || h.d > tol || (best && h.d >= best.d)) continue; best = { d: h.d, t: h.t, p: q, i, s }; } return best; }
  function desenhar(V, m, R) {
    const olho = V._engine.camera3 ? V._engine.camera3.position : R.o, D = St.D, L = lista(), O = Cn.orbes; let n = 0;
    L.forEach((x) => { if (n >= 96 || x.k === 'porta' || (x.k === 'no' && St.auto && D && D.k === 'ponta')) return; const hot = St.quente && St.quente.k === x.k && (x.k === 'ponta' ? St.quente.q.l === x.q.l && St.quente.q.obj === x.q.obj : St.quente.i === x.i), seg = D && ((D.k === 'ponta' && x.k === 'ponta' && D.l === x.q.l && D.obj === x.q.obj) || (D.k === 'no' && x.k === 'no' && D.i === x.i)), p = seg ? D.pos : x.p; let r = raioOrb(olho, p, x.passo) * (x.k === 'no' ? (St.auto && !seg ? 0.72 : 0.9) : 1); const cor = seg ? (D.alvo ? (D.alvo.av.mesma ? COR.ponta : D.alvo.av.ok ? COR.ok : D.alvo.av.ocupada ? COR.ocupada : COR.ruim) : COR.quente) : hot ? COR.quente : x.k === 'no' ? (x.q.reto ? COR.reto : COR.no) : x.q.fixo ? COR.fixa : COR.ponta; if (hot || seg) r *= 1.4; por(O, n++, p, r, cor); });
    fecharInst(O, n); let k = 0; const Q = Cn.portas; if (D && D.cands) D.cands.forEach((x) => { if (k >= 1200 || (!x.av.ok && !x.av.ocupada && x !== D.alvo)) return; const r = raioOrb(olho, x.p, x.passo) * (x === D.alvo ? 1.5 : 0.85); por(Q, k++, x.p, r, x === D.alvo && !x.av.ok ? COR.ruim : x.av.mesma ? COR.ponta : x.av.ok ? COR.ok : COR.ocupada); });
    else if (St.portasDe) St.portas.forEach((x) => { if (k >= 1200) return; const hot = St.quente && St.quente.k === 'porta' && St.quente.q === x, r = raioOrb(olho, x.p, x.passo) * (hot ? 1.45 : 0.85); por(Q, k++, x.p, r, hot ? COR.quente : x.fixo ? COR.fixa : x.ocupada ? COR.ocupada : COR.ok); }); fecharInst(Q, k);
    if (St.sel && St.pts && !D) faixa('faixa', St.sig, St.pts, St.r * 1.9, Cn.matSel); else faixa('faixa', '', null); if (!D) faixa('prev', '', null);
  }

  /* ═════════ arrastar ═════════ */
  const pontoLivre = (R, dist) => ({ x: R.o.x + R.d.x * dist, y: R.o.y + R.d.y * dist, z: R.o.z + R.d.z * dist });
  function pegar(V, x, e) {
    const m = V._map, R = St.R || raio(V); if (!x) return false;
    if (x.k === 'porta') { const q = x.q; if (q.ocupada) { const f = tipoDoId(m, q.ocupada); if (f) selecionar(f, q.ocupada); return true; } if (q.fixo) { toast('O cabo sai do próprio aparelho: arraste a ponta dele.'); return true; } const c = portasPerto(m, q.p, cfg().alcance).filter((y) => !(y.obj === q.obj && String(y.porta) === String(q.porta) && y.lado === q.lado)).map((y) => Object.assign({}, y, { av: avaliarNovo(m, q, y) })); St.D = { k: 'nova', de: q, l: null, obj: q.obj, pos: q.p, dist: aoRaio(R, q.p).t, cands: comPasso(c), alvo: null, t0: performance.now() }; return true; }
    const s = St.sel; if (!s) return false; const c = getCabo(m, s.f, s.id); if (!c) return false;
    if (x.k === 'ponta') { const q = x.q; if (q.painel) { DG().abrir(porId(m, q.painel)); return true; } if (q.fixo) { toast(q.motivo); return true; } const ds = destinos(m, s.f, s.id, c, q); St.D = { k: 'ponta', l: q.l, obj: q.obj, q, pos: Object.assign({}, q.p), dist: aoRaio(R, q.p).t, cands: comPasso(ds), alvo: null, t0: performance.now() }; return true; }
    if (x.k === 'no') { const i = x.i; if (e && e.altKey) { tirarNo(i); return true; } iniciarNo(i, x.p, R); return true; }
    if (x.k === 'corpo') { St.D = { k: 'corpo', p0: x.p, i: null, pos: Object.assign({}, x.p), dist: x.t, t0: performance.now(), seg: x.i, R0: R }; return true; } return false;
  }
  const tipoDoId = (m, id) => ((m.cabos || []).some((c) => c.id === id) ? 'rede' : (m.pcCabos || []).some((c) => c.id === id) ? 'pc' : rotaTel(id) ? 'tel' : null);
  function avaliarNovo(m, A, B) { if (B.ocupada) return { ok: false, ocupada: true, motivo: 'Esta porta já tem um cabo.' }; if (B.fixo) return { ok: false, motivo: 'O cabo sai do próprio aparelho.' }; try { return avaliar(m, A, B); } catch (e) { return { ok: false, motivo: 'Não liga.' }; } }
  function iniciarNo(i, p, R) { St.D = { k: 'no', i, nos: St.nos.map((q) => Object.assign({}, q)), pos: Object.assign({}, p), dist: aoRaio(R, p).t, t0: performance.now(), mexeu: false, tM: 0 }; }
  function tirarNo(i) { const N = St.nos.slice(); N.splice(i, 1); const s = St.sel; St.lido = 0; moldar(s.f, s.id, N, '🔵 Tirar nó do cabo'); }
  function alternarReto(i) { const s = St.sel; if (!s || s.f === 'tel') { toast('O fio telefônico corre reto entre os nós.'); return; } const N = St.nos.map((q) => Object.assign({}, q)); N[i].reto = !N[i].reto; St.lido = 0; moldar(s.f, s.id, N, N[i].reto ? '🔵 Trecho reto' : '🔵 Trecho curvo'); }
  /** onde o nó novo entra na lista, pelo trecho do desenho em que se clicou */
  function posicaoNo(seg) { const P = St.pts, L = []; St.nos.forEach((q, i) => { let b = 0, bd = Infinity; for (let j = 0; j < P.length; j++) { const d = d3(P[j], q); if (d < bd) { bd = d; b = j; } } L.push([b, i]); }); L.sort((a, b) => a[0] - b[0]); const k = L.findIndex(([j]) => j > seg); return k < 0 ? St.nos.length : k; }
  function arrastar(V, m, R, agora) {
    const D = St.D, olho = R.o;
    if (D.k === 'corpo') { const g = Math.acos(cl(R.d.x * D.R0.d.x + R.d.y * D.R0.d.y + R.d.z * D.R0.d.z, -1, 1)), dm = Math.hypot(R.o.x - D.R0.o.x, R.o.y - D.R0.o.y, R.o.z - D.R0.o.z); if (g > 0.012 || dm > 0.03) { const i = posicaoNo(D.seg), p = D.p0; St.nos = St.nos.map((q) => Object.assign({}, q)); St.nos.splice(i, 0, { x: p.x, y: p.y, z: p.z }); iniciarNo(i, p, D.R0); St.D.novo = true; St.D.nos = St.nos.map((q) => Object.assign({}, q)); arrastar(V, m, R, agora); } return; }
    if (D.k === 'ponta' || D.k === 'nova') {
      let b = null; D.cands.forEach((x) => { const h = aoRaio(R, x.p); if (h.t <= 0.05) return; const r = raioOrb(olho, x.p, x.passo) * 1.5; if (h.d > Math.max(r * 2, 0.02 * h.t)) return; const k = h.d / r - (x.av.ok ? 0.6 : 0); if (!b || k < b.k) b = { x, k }; }); D.alvo = b ? b.x : null; D.pos = D.alvo ? D.alvo.p : pontoLivre(R, D.dist); D.mexeu = D.mexeu || agora - D.t0 > 150; previaPonta(V, m, D); return;
    }
    /* nó */
    const M = St.mods, antes = D.pos; let p = null; if (M.ctrl) { const h = Math.hypot(antes.x - R.o.x, antes.z - R.o.z), hd = Math.hypot(R.d.x, R.d.z); if (hd > 0.02) p = { x: antes.x, y: R.o.y + R.d.y * (h / hd), z: antes.z }; } if (!p) {
      p = pontoLivre(R, D.dist); if (grudar() && agora - (D.tM || 0) > 33) { D.tM = agora; let q = null; try { q = Interacao.mira(V, D.dist + 3); } catch (e) { q = null; } D.sup = null; if (q && q.ponto && Math.abs(q.dist - D.dist) < Math.max(0.35, D.dist * 0.25)) { const n = normalDe(q, R); D.sup = { x: q.ponto.x + n.x * (St.r + 0.002), y: q.ponto.y + n.y * (St.r + 0.002), z: q.ponto.z + n.z * (St.r + 0.002) }; D.dist = q.dist; } } if (grudar() && D.sup) p = D.sup; }
    if (M.shift) { const A = D.i > 0 ? D.nos[D.i - 1] : St.pontas[0] && St.pontas[0].p; if (A) { const dx = Math.abs(p.x - A.x), dy = Math.abs(p.y - A.y), dz = Math.abs(p.z - A.z); if (dy > Math.max(dx, dz)) { p = { x: A.x, y: p.y, z: A.z }; } else if (dx >= dz) p = { x: p.x, y: A.y, z: A.z }; else p = { x: A.x, y: A.y, z: p.z }; } }
    if (St.pontas.length) { const y0 = Math.min(...St.pontas.map((q) => (q.o.piso || 0) * altPiso(m))) + St.r; if (p.y < y0) p = { x: p.x, y: y0, z: p.z }; }   /* não passa por baixo do chão */
    if (d3(p, antes) > 1e-5) { D.pos = p; D.nos[D.i].x = p.x; D.nos[D.i].y = p.y; D.nos[D.i].z = p.z; D.mexeu = true; St.nos = D.nos; previaNos(V, m, D); }
  }
  /** normal da superfície na mira (sem ela, o contrário do raio) */
  function normalDe(q, R) { try { const T = Cn.T, f = q.malha && q.face; if (f) { const n = f.normal.clone().transformDirection(q.malha.matrixWorld); if (n.x * R.d.x + n.y * R.d.y + n.z * R.d.z > 0) n.negate(); return n; } void T; } catch (e) { /* ignora */ } return { x: -R.d.x, y: -R.d.y, z: -R.d.z }; }
  const corCabo = (m, s) => { const c = getCabo(m, s.f, s.id); if (!c) return 0x4ade80; try { if (s.f === 'rede') return c.cor ? parseInt(String(c.cor).replace('#', ''), 16) || 0x4ade80 : 0x4ade80; if (s.f === 'pc') return PC().CONECTORES[c.tipo].cor; } catch (e) { /* ignora */ } return 0x4ade80; };
  /** caminho do cabo com os nós dados, igual ao que será desenhado depois de soltar */
  function rotaCom(V, m, f, id, N) {
    const E = V._engine; if (f === 'rede') { const c = getCabo(m, f, id), c2 = Object.assign({}, c, { pontosExtras: N }), r = E._caboRota(c2, new Map((m.objects || []).map((o) => [o.id, o])), altPiso(m)); const cv = r && r.ctrl && E._curvaDeRotaCabo(r.ctrl, 0); return cv ? cv.getPoints(Math.min(160, r.ctrl.length * 12)) : null; }
    if (f === 'pc') { const [A, B] = St.pontas, P = P3(); if (!A || !B || !P || !P.rotaManual378) return null; const c = getCabo(m, f, id), q = (x) => ({ x: x.p.x, y: x.p.y, z: x.p.z, nx: x.n.x, ny: x.n.y, nz: x.n.z }), cv = P.rotaManual378(E, Object.assign({}, c, { pontosExtras: N }), q(A), q(B)); return cv ? P.amostra378(cv) : null; }
    const P = St.pts; if (!P) return null; return [P[0]].concat(N, [P[P.length - 1]]);
  }
  function previaNos(V, m, D) { const s = St.sel, k = '' + performance.now(); let P = null; try { P = rotaCom(V, m, s.f, s.id, D.nos); } catch (e) { P = null; } esconderCabo(V, s); faixa('prev', k, P, St.r * 1.15, Cn.matPrev); }
  function previaPonta(V, m, D) {
    const s = St.sel; let P = null, r = 0.003; if (D.k === 'nova') { P = curvaLivre(D.de.p, D.de.n, [], D.pos, D.alvo ? D.alvo.n : null); } else { const ou = St.pontas.find((q) => q.l !== D.l), N = St.auto ? [] : (s.f === 'tel' ? St.nos : St.nos), noFim = D.l === 'b' || D.l === 'fb' || D.l === 'ou'; r = St.r; if (!ou) return; P = noFim ? curvaLivre(ou.p, ou.n, N, D.pos, D.alvo ? D.alvo.n : null) : curvaLivre(ou.p, ou.n, N.slice().reverse(), D.pos, D.alvo ? D.alvo.n : null); esconderCabo(V, s); }
    faixa('prev', '' + performance.now(), P, r * 1.15, D.alvo && !D.alvo.av.ok ? Cn.matRuim : D.alvo && !D.alvo.av.mesma ? Cn.matPrev : Cn.matSel);
  }
  function curvaLivre(A, na, N, B, nb) { const T = Cn.T, d = Math.min(0.12, d3(A, B) * 0.3 + 0.01), sai = (p, n, k) => new T.Vector3(p.x + n.x * k, p.y + n.y * k, p.z + n.z * k); const L = [new T.Vector3(A.x, A.y, A.z), sai(A, na, d)].concat(N.map((q) => new T.Vector3(q.x, q.y, q.z)), nb ? [sai(B, nb, d)] : [], [new T.Vector3(B.x, B.y, B.z)]); if (!N.length) { const a = L[1], b = nb ? L[L.length - 2] : L[L.length - 1], q = d3(a, b); L.splice(2, 0, new T.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - Math.min(0.25, q * 0.18), (a.z + b.z) / 2)); } return new T.CatmullRomCurve3(L, false, 'centripetal').getPoints(48); }
  let _esc = null;
  /** durante o arraste o desenho antigo do cabo some (o traço de prévia ocupa o lugar) */
  function esconderCabo(V, s) { if (_esc && _esc.f === s.f && _esc.id === s.id) return; _esc = { f: s.f, id: s.id }; const E = V._engine, C = C3(); try { if (s.f === 'rede') { if (E._cabosGroup) E._cabosGroup.traverse((n) => { if (n.userData && n.userData.caboId === s.id) n.visible = false; }); if (C.tirar(E, 'rede', s.id)) C.fechar(E); } else if (s.f === 'pc') { (E._pcCabosMeshes || []).forEach((g) => { if (g.userData.pcCabo === s.id) g.visible = false; }); if (C.tirar(E, 'pc', s.id)) C.fechar(E); } } catch (e) { /* ignora */ } }
  function mostrarCabo() { const s = _esc; _esc = null; if (!s) return; const V = V3(), E = V && V._engine; try { if (s.f === 'rede') E.rebuildCabos(); else if (s.f === 'pc' && P3()) P3().marcarCabos(); } catch (e) { /* ignora */ } }
  function soltarArraste(cancelar) {
    const D = St.D, s = St.sel; if (!D) return; St.D = null; St.centro = false; St.lido = 0; faixa('prev', '', null);
    if (D.k === 'corpo') return; if (D.k === 'no') { if (cancelar || !D.mexeu) { _esc = null; St.nos = []; if (D.mexeu || D.novo) mostrarCabo(); return; } _esc = null; moldar(s.f, s.id, D.nos, D.novo ? '🔵 Nó novo no cabo' : '🔵 Mover nó do cabo'); return; }
    if (D.k === 'nova') { if (cancelar) return; if (!D.alvo) { if (D.mexeu) toast('Solte em cima de uma porta verde para ligar.'); return; } if (!D.alvo.av.ok) { toast(D.alvo.av.motivo, 'error'); return; } criar(D.de, D.alvo); return; }
    if (cancelar || !D.alvo) { mostrarCabo(); if (!cancelar && D.mexeu) toast('Solte em cima de uma porta verde: a ponta voltou para ' + (D.q ? D.q.rot : 'a porta') + '.'); return; } if (D.alvo.av.mesma) { mostrarCabo(); return; } if (!D.alvo.av.ok) { mostrarCabo(); toast(D.alvo.av.motivo, 'error'); return; } _esc = null; const r = mover(s.f, s.id, D.q, D.alvo); if (!r.ok) mostrarCabo();
  }

  /* ═════════ textos na tela ═════════ */
  let _el = null, _txt = '';
  function dica(V, t, erro) { if (!_el) { _el = document.createElement('div'); _el.className = 'orb378-dica'; _el.style.cssText = 'position:absolute;z-index:62;pointer-events:none;max-width:min(420px,70%);padding:5px 9px;border-radius:8px;background:rgba(13,18,26,.88);color:#e8eef7;font:12.5px system-ui,sans-serif;border:1px solid #334155;transform:translate(18px,16px);white-space:pre-line'; } if (_el.parentElement !== V._container) V._container.appendChild(_el); const k = (erro ? '!' : '') + t; if (k !== _txt) { _txt = k; _el.textContent = t; _el.style.borderColor = erro ? '#ef4444' : '#334155'; } if (_el.style.display !== 'block') _el.style.display = 'block'; const r = V._container.getBoundingClientRect(), livreM = !document.pointerLockElement && Dedo.on, x = livreM ? Dedo.x - r.left : r.width / 2, y = livreM ? Dedo.y - r.top : r.height / 2; const l = Math.min(x, r.width - 30) + 'px', tp = Math.min(y, r.height - 40) + 'px'; if (_el.style.left !== l) _el.style.left = l; if (_el.style.top !== tp) _el.style.top = tp; }
  function esconderDica() { if (_el && _el.style.display !== 'none') { _el.style.display = 'none'; _txt = ''; } }
  function texto(V, m) {
    const D = St.D; if (D) { if (D.k === 'ponta' || D.k === 'nova') { const a = D.alvo; dica(V, a ? nomeObj(a.o) + ' · ' + a.rot + (a.av.mesma ? '\nsoltar aqui deixa onde está: leve até uma porta verde' + (D.cands.some((x) => x.av.ok && !x.av.mesma) ? '' : ' (nenhuma que sirva está perto)') : a.av.ok ? '\n✔ solte aqui para ligar' + (a.av.aviso ? '. ⚠ ' + a.av.aviso : '') : '\n✖ ' + a.av.motivo) : 'Leve até uma porta verde.' + (D.cands.some((x) => x.av.ok && !x.av.mesma) ? '' : ' Nenhuma porta que sirva está perto: aproxime o aparelho.'), a && !a.av.ok); return; }
      if (D.k === 'no') { const q = D.pos; dica(V, 'Nó ' + (D.i + 1) + (D.novo ? ' (novo)' : '') + ' · altura ' + String(Math.round((q.y - Math.floor((q.y - 0.05) / altPiso(m)) * altPiso(m)) * 100) / 100).replace('.', ',') + ' m' + (St.mods.ctrl ? ' · só a altura' : grudar() && D.sup ? ' · encostado na superfície' : '')); return; } }
    const h = St.quente; if (h) { if (h.k === 'ponta') { dica(V, h.q.rot + '\n' + (h.q.fixo ? h.q.motivo : 'segure e leve até outra porta')); return; } if (h.k === 'no') { dica(V, (St.auto ? 'Nó do traçado automático' : 'Nó ' + (h.i + 1)) + (h.q.reto ? ' · trecho reto depois dele' : '') + '\nsegure e mova · Alt + clique tira'); return; } if (h.k === 'porta') { dica(V, nomeObj(h.q.o) + ' · ' + h.q.rot + '\n' + (h.q.fixo ? 'o cabo sai do próprio aparelho' : h.q.ocupada ? 'ocupada: clique seleciona o cabo' : 'livre: segure e leve até outra porta')); return; } }
    if (St.corpo) { dica(V, rotuloCabo(m, St.sel.f, getCabo(m, St.sel.f, St.sel.id)) + (moldavel(St.sel.f) ? '\nsegure e mova para criar um nó aqui' : '')); return; } esconderDica();
  }

  /* ═════════ mouse, toque e teclado ═════════ */
  const mods = (e) => { St.mods.shift = !!e.shiftKey; St.mods.ctrl = !!(e.ctrlKey || e.metaKey); St.mods.alt = !!e.altKey; };
  function apertar(V, e) {
    if (!livre(V)) return false; mods(e || {}); St.R = raio(V); if (St.D) return true; const agora = performance.now(); if (St.sel && agora - St.lido > 30) { St.lido = agora; ler(V._map); }
    mirarOrbes(V, St.R); if (St.quente) { return pegar(V, St.quente, e); } if (St.sel && St.corpo && moldavel(St.sel.f)) { const c = St.corpo; if (e && e.shiftKey) { const i = posicaoNo(c.i), N = St.nos.map((q) => Object.assign({}, q)); N.splice(i, 0, { x: c.p.x, y: c.p.y, z: c.p.z }); moldar(St.sel.f, St.sel.id, N, '🔵 Nó novo no cabo'); return true; } return pegar(V, { k: 'corpo', p: c.p, t: c.t, i: c.i }, e); } return false;
  }
  function cliqueEdicao(V) {
    if (!livre(V) || noSel()) return false; const R = raio(V), h = miraCabo(V, R, cfg().alcance + 4, true); if (h) { if (St.sel && St.sel.f === h.f && St.sel.id === h.id) return h.f !== 'lab'; selecionar(h.f, h.id); return h.f !== 'lab'; } if (St.sel) soltar(); return false;
  }
  window.addEventListener('mousemove', (e) => { Dedo.on = !document.pointerLockElement; Dedo.x = e.clientX; Dedo.y = e.clientY; Dedo.t = performance.now(); mods(e); if (St.D && Dedo.on) { e.preventDefault(); } }, true);
  let supr = false; const cvDe = (V) => V && V._container && V._container.querySelector('#v3d-canvas');
  window.addEventListener('mousedown', (e) => { if (e.button !== 0 || document.pointerLockElement) return; const V = V3(), cv = cvDe(V); if (!cv || e.target !== cv || !(St.sel || St.portasDe)) return; Dedo.on = true; Dedo.x = e.clientX; Dedo.y = e.clientY; Dedo.t = performance.now(); if (apertar(V, e)) { supr = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('mouseup', (e) => { if (e.button !== 0 || document.pointerLockElement || !St.D) return; Dedo.t = performance.now(); mods(e); const V = V3(); if (V && St.D && St.D.k !== 'corpo') { St.R = raio(V); arrastar(V, V._map, St.R, performance.now()); } soltarArraste(false); }, true);
  window.addEventListener('click', (e) => { if (supr) { supr = false; const cv = cvDe(V3()); if (cv && e.target === cv) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
  const toque = (e) => { const t = e.changedTouches && e.changedTouches[0]; if (!t) return null; Dedo.on = true; Dedo.x = t.clientX; Dedo.y = t.clientY; Dedo.t = performance.now(); return t; };
  window.addEventListener('touchstart', (e) => { const V = V3(), cv = cvDe(V); if (!cv || e.target !== cv || !(St.sel || St.portasDe) || !toque(e)) return; if (apertar(V, { altKey: false })) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  window.addEventListener('touchmove', (e) => { if (St.D && toque(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  window.addEventListener('touchend', (e) => { if (!St.D || !toque(e)) return; const V = V3(); St.R = raio(V); if (St.D.k !== 'corpo') arrastar(V, V._map, St.R, performance.now()); soltarArraste(false); e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, passive: false });
  window.addEventListener('wheel', (e) => { if (!St.D || St.D.k !== 'no') return; const V = V3(); if (!cvDe(V) || !V._container.contains(e.target)) return; St.D.dist = cl(St.D.dist * (e.deltaY > 0 ? 1.06 : 0.94), 0.1, cfg().alcance + 6); St.D.sup = null; St.grudar = false; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, passive: false });
  const editavel = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
  const janela = () => !!(window.JanelasEsc374 && JanelasEsc374.topo && JanelasEsc374.topo());
  function tecla(e) {
    const V = V3(); if (!V || !(St.sel || St.portasDe || V._portas378) || editavel(e.target) || !livre(V)) return; mods(e); if (e.code === 'ControlLeft' || e.code === 'ControlRight') St.mods.ctrl = e.type === 'keydown'; if (/^Shift/.test(e.code)) St.mods.shift = e.type === 'keydown'; if (e.type === 'keyup') return; if (e.ctrlKey || e.metaKey || e.repeat && e.code !== 'KeyT') { return; }
    const come = () => { e.preventDefault(); e.stopImmediatePropagation(); }, D = St.D;
    if (D) { if (e.code === 'KeyQ' || e.code === 'Escape') { come(); soltarArraste(true); } else if (e.code === 'KeyT' && D.k === 'no') { come(); St.grudar = !grudar(); toast('🧲 Encostar na superfície: ' + (grudar() ? 'ligado' : 'desligado') + '.'); } else if (e.code === 'KeyX' || e.code === 'KeyB' || e.code === 'Delete') come(); return; }
    if (e.code === 'Escape') { if (janela()) return; if (St.sel) { come(); soltar(); } else if (V._portas378) { come(); V._portas378 = null; } return; }
    if (!St.sel) return; if (document.pointerLockElement && !St.D) { St.R = raio(V); mirarOrbes(V, St.R); } if (e.code === 'Delete') { come(); apagar(); return; } const h2 = St.quente; if (h2 && h2.k === 'no') { if (e.code === 'KeyX') { come(); tirarNo(h2.i); return; } if (e.code === 'KeyB') { come(); alternarReto(h2.i); return; } }
  }
  window.addEventListener('keydown', tecla, true); window.addEventListener('keyup', tecla, true);

  /** pega o que está no centro da tela (botão ✊ da barra: toque e teclado) */
  function pegarDaMira() { const V = V3(); if (!V || !livre(V)) return; if (St.D) { soltarArraste(false); return; } St.centro = true; if (!apertar(V, {})) { St.centro = false; toast('Aponte o centro da tela para uma ponta, um nó ou o cabo.'); } else if (!St.D) St.centro = false; }

  /* ═════════ janela: portas que servem ═════════ */
  let _jan = null;
  /** as mesmas ligações dos orbs numa lista (teclado, toque, cabo longe): cada ponta e as portas para onde ela pode ir */
  function janelaPortas() {
    const m = mapa(), s = St.sel, F = window.Ferr344; if (!m || !s || !F) return; const c = getCabo(m, s.f, s.id); if (!c) return; if (_jan) { try { _jan.fechar(); } catch (e) { /* ignora */ } }
    try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ }
    const J = _jan = F.janela({ classe: 'orb378-lista', titulo: '🔌 Portas que servem', sub: rotuloCabo(m, s.f, c), largura: 620, aoFechar: () => { _jan = null; } }), raioB = cfg().alcance * 1.5; let h = '';
    const P = pontasDe(m, s.f, c), itens = []; P.forEach((q, k) => {
      const D = destinos(m, s.f, s.id, c, q, raioB), ok = D.filter((x) => x.av.ok && !x.av.mesma).map((x) => ({ x, d: d3(x.p, q.p) })).sort((a, b) => a.d - b.d).slice(0, 60), oc = D.filter((x) => x.av.ocupada).length;
      h += '<h4>' + (q.l === 'b' || q.l === 'fb' || q.l === 'ou' ? 'Ponta 2' : s.f === 'tel' ? 'Ponta no DG' : 'Ponta 1') + ': ' + esc(q.rot) + '</h4>'; if (q.fixo) { h += '<div class="jDica">' + esc(q.motivo) + '</div>'; return; }
      h += ok.length ? '<table><thead><tr><th>Aparelho</th><th>Porta</th><th class="n">Distância</th><th></th></tr></thead><tbody>' + ok.map(({ x, d }) => { itens.push({ q, x }); return '<tr><td>' + esc(nomeObj(x.o)) + '</td><td>' + esc(x.rot) + (x.av.aviso ? ' <span title="' + esc(x.av.aviso) + '">⚠</span>' : '') + '</td><td class="n">' + d.toFixed(2).replace('.', ',') + ' m</td><td><button type="button" class="btn sm" data-i="' + (itens.length - 1) + '">Ligar aqui</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="jDica">Nenhuma porta livre que sirva a até ' + raioB + ' m.</div>'; if (oc) h += '<div class="jDica">' + oc + (oc > 1 ? ' portas ocupadas' : ' porta ocupada') + ' por perto.</div>';
    });
    J.corpo.innerHTML = h; J.rod.innerHTML = '<span class="jDica">Procura a até ' + raioB + ' m do cabo (alcance em Configurações 3D › 🔌 Cabos no 3D).</span>';
    J.corpo.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; const it = itens[+b.dataset.i]; if (!it || !St.sel) return; const r = mover(St.sel.f, St.sel.id, it.q, it.x); if (r.ok) janelaPortas(); });
  }

  /* ═════════ ganchos no 3D ═════════ */
  let _tErro = 0; const falha = (e) => { if (performance.now() - _tErro > 5000) { _tErro = performance.now(); console.warn('[CabosOrbes378]', e); } };
  function embrulharClique(V) {
    const f = V._cliqueEdicao3D; if (!f || f._orb378) return; const nova = function () { try { if (cliqueEdicao(this)) return undefined; } catch (e) { falha(e); } return f.apply(this, arguments); }; nova._orb378 = true; V._cliqueEdicao3D = nova;
  }
  (function gancho(n) {
    const P = window.PisoCustomEdit, V = V3(); if (!P || !P.update3D || !V || typeof V._cliqueEdicao3D !== 'function' || typeof V._tryPick !== 'function') { if (n < 400) setTimeout(() => gancho(n + 1), 300); return; } if (P._orb378) return; P._orb378 = true;
    const u0 = P.update3D, b0 = P.mouseDown3D, s0 = P.mouseUp3D, t0 = V._tryPick;
    P.update3D = function (v) { const r = u0.apply(this, arguments); try { quadro(v); } catch (e) { falha(e); } return r; };
    P.mouseDown3D = function (v, e) { try { if ((St.sel || St.portasDe) && apertar(v, e)) return true; } catch (er) { falha(er); } return b0.apply(this, arguments); };
    P.mouseUp3D = function () { try { if (St.D) soltarArraste(false); } catch (er) { falha(er); } return s0.apply(this, arguments); };
    /* toque (celular): o toque curto escolhe o que está no centro da tela */
    V._tryPick = function () { if (!arguments.length && !document.pointerLockElement && this._modelarObjetosHabilitado) { try { Dedo.on = false; if (cliqueEdicao(this)) return undefined; } catch (e) { falha(e); } } return t0.apply(this, arguments); };
    embrulharClique(V); let k = 0; const id = setInterval(() => { embrulharClique(V3()); if (++k > 20) clearInterval(id); }, 1500);
  })(0);
  (function barra(n) {
    const M = window.Modos378; if (!M || !M.registrar) { if (n < 200) setTimeout(() => barra(n + 1), 300); return; } const C = M.C;
    M.registrar({ id: 'cabo-orbes', garante: 'Escape', onde: '3d', rot: '🔌 Cabo selecionado ou portas do aparelho no Modo Edição (orbs)', ativo: () => (St.sel || St.D || (St.portasDe && St.portas.length) ? St : null),
      nome: () => { const m = mapa(); if (St.D && St.D.k === 'nova') return '🔌 Cabo novo'; if (!St.sel) return '🔌 Portas: ' + nomeObj(St.portasDe); const c = getCabo(m, St.sel.f, St.sel.id), t = c ? rotuloCabo(m, St.sel.f, c) : 'cabo'; return '🔌 ' + t.charAt(0).toUpperCase() + t.slice(1); },
      itens: () => {
        const D = St.D; if (D && (D.k === 'ponta' || D.k === 'nova')) return [C('solte', 'na porta verde para ligar'), C('✋', 'solta aqui', () => soltarArraste(false)), C('Q', 'desiste', 'KeyQ')];
        if (D) return [C('Ctrl', 'só sobe e desce', 'ControlLeft', 1), C('Shift', 'alinha com o nó anterior', 'ShiftLeft', 1), C('T', 'encosta na superfície: ' + (grudar() ? 'ligado' : 'desligado'), 'KeyT'), C('roda', 'mais perto ou mais longe'), C('✋', 'solta aqui', () => soltarArraste(false)), C('Q', 'desiste', 'KeyQ')];
        if (!St.sel) return [C('segurar', 'numa porta verde e levar até outra: cria o cabo'), C('clique', 'numa porta amarela: seleciona o cabo dela'), C('✊', 'pega a porta da mira', pegarDaMira)];
        const L = [C('segurar', 'na ponta branca: leva para outra porta')]; if (moldavel(St.sel.f)) L.push(C('segurar', 'no cabo ou num nó azul: molda'), C('X', 'tira o nó da mira', 'KeyX'), C('B', 'trecho reto ou curvo', 'KeyB')); L.push(C('✊', 'pega o que está na mira', pegarDaMira), C('🔎', 'lista de portas que servem', janelaPortas)); if (moldavel(St.sel.f) && !St.auto) L.push(C('⟲', 'traçado automático', () => { if (St.sel) moldar(St.sel.f, St.sel.id, [], '⟲ Traçado automático do cabo'); })); L.push(C('Del', 'apaga o cabo', 'Delete')); return L;
      },
      sair: () => C('Esc', St.D ? 'larga sem mudar' : St.sel ? 'desfaz a seleção' : 'fecha as portas', () => { if (St.D) soltarArraste(true); else if (St.sel) soltar(); else { const V = V3(); if (V) V._portas378 = null; if (St.portasDe && window.Guias375 && Guias375.janela && Guias375.janela()) toast('As portas aparecem enquanto a janela de Propriedades está aberta (Configurações 3D › 🔌 Cabos no 3D).'); St.portasDe = null; } }) });
  })(0);

  /* ═════════ configurações (seção "🔌 Cabos no 3D", js/cabos-simples-378.js) ═════════ */
  function html() {
    const c = cfg(), cx = (k, t, tit) => '<label class="radio-opt" style="margin-top:6px" title="' + esc(tit) + '"><input type="checkbox" id="mc-orbes378-' + k + '"' + (c[k] !== false ? ' checked' : '') + '><span><span class="t">' + t + '</span></span></label>', op = (v, r) => '<option value="' + v + '"' + (+c.tam === v ? ' selected' : '') + '>' + r + '</option>';
    return '<div style="margin-top:12px;font-weight:600" title="Clique num cabo com o Modo Edição ligado: aparecem os orbs, como nos vértices da parede.">🔵 Orbs para ligar e moldar</div>'
      + cx('ligado', 'Orbs no cabo selecionado', 'Modo Edição: clique num cabo. Ponta branca: segure e leve até outra porta. Nó azul: segure e mova. Segurar no cabo cria um nó.')
      + cx('mira', 'Destacar o cabo embaixo da mira', 'Uma faixa clara mostra qual cabo o clique vai selecionar.') + cx('portas', 'Mostrar as portas do aparelho selecionado', 'Com a janela de Propriedades aberta, ou com uma só peça selecionada, cada porta ganha um orb: arraste de uma porta livre até outra para criar o cabo. O botão 🔌 Portas da barra do objeto mostra mesmo com esta opção desligada.')
      + cx('grudar', 'Nós encostam na superfície ao mover', 'O nó corre pelas mesas, paredes e pelo chão que estão na mira. A tecla T liga e desliga enquanto se move.')
      + '<label class="field" style="margin-top:8px"><span class="lbl">Tamanho dos orbs</span><select id="mc-orbes378-tam">' + op(0.7, 'Pequeno') + op(1, 'Normal (padrão)') + op(1.5, 'Grande') + op(2.2, 'Muito grande') + '</select></label>'
      + '<label class="field" style="margin-top:8px" title="Raio em volta da ponta em que as portas que servem aparecem."><span class="lbl">Procurar portas até (m)</span><input type="number" id="mc-orbes378-alcance" min="2" max="30" step="1" value="' + c.alcance + '"></label>';
  }
  function wire(m) { const g = (id) => m.querySelector('#mc-orbes378-' + id); ['ligado', 'mira', 'portas', 'grudar'].forEach((k) => { const i = g(k); if (i) i.addEventListener('change', () => { if (k === 'grudar') St.grudar = null; gravar({ [k]: i.checked }); }); }); const t = g('tam'); if (t) t.addEventListener('change', () => gravar({ tam: +t.value })); const a = g('alcance'); if (a) a.addEventListener('change', () => { const v = cl(Math.round(+a.value) || 8, 2, 30); a.value = v; gravar({ alcance: v }); }); }

  window.CabosOrbes378 = { PADRAO, cfg, gravar, html, wire, St, Cn, livre, selecionar, soltar, limpar, mover, criar, moldar, apagar, destinos, portasDe, portasPerto, temPortas, pontasDe, pontos, manuais, avaliar, miraCabo, raio, quadro, pegarDaMira, janelaPortas, apertar, soltarArraste, comHist, getCabo, cliqueEdicao };
})();
