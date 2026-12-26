/* ============================================================================================================================================
 * js/objetos/mesa-plugue-374.js — [374ª rodada, lote G] MESAS 25/26: PLUGUE, CABO NO GANCHO E TOMADAS DA MESA PELA INTERAÇÃO (window.MesaPlugue374)
 *
 * Pedido (verbatim): "Sobre a mesa 25 e a mesa 26, deve ser possível interagir com elas, pegar a plugue e ligar em uma tomada compatível. Ao
 * pegar o plugue, desinrola-se (se estiver enrolado no gancho). Deve ser possível colocar no ganho (enrolar e colocar no gancho) e tirar do
 * gancho (desenrolar do gancho, podendo deixar solto no chão ou pegar para poder ligar em uma tomada). Deve ser possível ligar nela plugues de
 * outros objetos que usam energia. Pois ela tem tomadas. Deve ser possível configurar quantas tomadas tem em cada um dos 4 lados dela."
 *
 * O que já existia (264ª/265ª/369ª): tomadas de sobrepor em cada lado (painel "Tomadas na mesa": frente, trás, esquerda, direita — quantas
 * quiser), o plugue no padrão escolhido, o gancho na perna e o cabo enrolado (só pelo painel), e a mesa como RÉGUA no simulador de PC.
 * O que este módulo acrescenta, pelo E mirando embaixo da mesa (cabo, gancho, plugue) ou numa tomada da mesa:
 *   • "pegar o plugue e ligar na tomada compatível mais perto" — se estiver enrolado, desenrola antes; procura as tomadas de parede/pendentes
 *     ao alcance do cabo cujo padrão aceita o plugue (o simulador recusa as outras) e liga o cabo de força nela;
 *   • "tirar o plugue da tomada" (o cabo fica solto no chão);
 *   • "enrolar o cabo e pendurar no gancho" / "desenrolar o cabo do gancho (deixar no chão)";
 *   • mirando uma tomada da mesa: "ligar aqui o aparelho mais perto" — o plugue livre de um aparelho a até 3 m (PC, monitor, ventilador…)
 *     vai para esta tomada; com um aparelho já ligado nela, "tirar o plugue do aparelho desta tomada".
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MesaPlugue374) return;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };
  const OD = () => window.ObjDet, R6 = () => window.ODMobiliarioReal6, PL = () => window.Plugue369, S = () => window.PCSim;
  const ehMesa = (o) => !!o && o.tipo === 'mesa' && !!OD() && /^real_mesa2[56]$/.test(OD().modeloDe(o));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  /** posição no mundo (x, z do 3D = x, y do mapa) de uma porta local do objeto */
  function mundo(o, local) {
    const ry = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), lx = local[0], lz = local[2];
    return { x: o.x + lx * Math.cos(ry) + lz * Math.sin(ry), z: o.y - lx * Math.sin(ry) + lz * Math.cos(ry), y: local[1] };
  }
  function gravarMesa(o, patch) {
    const cur = Object.assign({}, o.tomadasMesa || {}, patch);
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { tomadasMesa: cur }); else o.tomadasMesa = cur;
    try { const V = window.View3D; if (V && V._engine) { const oo = (V._map.objects || []).find((x) => x.id === o.id) || o; V._engine.rebuildObjectIncremental(oo); } } catch (e) { /* ignora */ }
  }
  const caboLigado = (o) => { const s = S(), m = mapa(); return s && m ? s.caboNaPorta(m, o.id, 'ac') : null; };
  function ligarPlugue(o) {
    const s = S(), m = mapa(); if (!s || !m) return;
    const cf = PL() ? PL().cfgPlugue(o) : { enrolado: false };
    if (cf.enrolado) gravarMesa(o, { enrolado: false });   /* "Ao pegar o plugue, desenrola-se" */
    const porta = (R6().portasMesa(o) || []).find((p) => p.id === 'ac'), pp = porta ? mundo(o, porta.local) : { x: o.x, z: o.y };
    const op = (s.opcoesDeConexao(m, o, 'ac') || []).filter((q) => s.classeDe && s.classeDe(q.obj.tipo) === 'tomada' || q.obj.tipo === 'tomada369').map((q) => ({ q, d: Math.hypot(q.obj.x - pp.x, q.obj.y - pp.z) })).sort((a, b) => a.d - b.d);
    if (!op.length) { toast('🔌 Nenhuma tomada compatível ao alcance do cabo (plugue ' + (PL() ? PL().cfgPlugue(o).plugue : '') + '). Ponha uma pelo painel da mesa: "➕ Colocar a tomada deste plugue".', 'error'); return; }
    const r = s.conectar({ obj: o.id, porta: 'ac' }, { obj: op[0].q.obj.id, porta: op[0].q.porta.id }, { avisar: false });
    toast(r && r.ok ? '🔌 Plugue da mesa ligado na tomada ' + (op[0].q.obj.nome || op[0].q.obj.tipo) + ' (a ' + op[0].d.toFixed(1) + ' m).' : '🔌 Não ligou: ' + ((r && r.motivo) || 'tomada recusada'), r && r.ok ? 'ok' : 'error');
  }
  function tirarPlugue(o) { const c = caboLigado(o); if (c && S().desconectar(c.id)) toast('🔌 Plugue da mesa fora da tomada (o cabo ficou no chão).'); }
  /** tomada da mesa mais perto do ponto mirado (≤ 12 cm) */
  function tomadaMirada(o, ponto) {
    if (!ponto || !R6()) return null; let best = null, bd = 0.12;
    (R6().portasMesa(o) || []).forEach((p) => { if (!p.saida) return; const w = mundo(o, p.local), d = Math.hypot(w.x - ponto.x, w.z - ponto.z, (w.y + (+o.elevacao || 0)) - ponto.y); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function ligarAparelho(o, porta) {
    const s = S(), m = mapa(); if (!s || !m) return;
    const w = mundo(o, porta.local), cand = [];
    (m.objects || []).forEach((x) => { if (x.id === o.id || ehMesa(x) || (s.classeDe && s.classeDe(x.tipo) === 'tomada')) return; const d = Math.hypot(x.x - w.x, x.y - w.z); if (d > 3) return;
      let ps = []; try { ps = (s.opcoesDeConexao(m, x, 'ac') || []).filter((q) => q.obj.id === o.id && q.porta.id === porta.id); } catch (e) { /* ignora */ } if (ps.length && !s.caboNaPorta(m, x.id, 'ac')) cand.push({ x, d }); });
    cand.sort((a, b) => a.d - b.d);
    if (!cand.length) { toast('🔌 Nenhum aparelho com o plugue livre a até 3 m desta tomada.', 'error'); return; }
    const r = s.conectar({ obj: cand[0].x.id, porta: 'ac' }, { obj: o.id, porta: porta.id }, { avisar: false });
    toast(r && r.ok ? '🔌 ' + (cand[0].x.nome || cand[0].x.tipo) + ' ligado na ' + porta.rotulo.toLowerCase() + '.' : '🔌 Não ligou: ' + ((r && r.motivo) || ''), r && r.ok ? 'ok' : 'error');
  }
  function caboNaTomadaDaMesa(o, porta) { const s = S(), m = mapa(); return s && m ? s.caboNaPorta(m, o.id, porta.id) : null; }

  (function instalar(n) {
    const I = window.Interacao; if (!I || !I.registrar || !OD()) { if (n < 300) setTimeout(() => instalar(n + 1), 300); return; } if (I._mesa374) return; I._mesa374 = true;
    /* embaixo da mesa (abaixo da aba): cabo, gancho, plugue */
    const embaixo = (m) => { const o = m && m.obj; if (!ehMesa(o) || m.dist > 2.6 || !m.ponto) return null; const yAba = (+o.elevacao || 0) + (+o.altura || 0.78) - 0.18; return m.ponto.y < yAba ? o : null; };
    I.registrar({ id: 'mesa374-ligar', prioridade: 24, alvo(m) { const o = embaixo(m); if (!o || caboLigado(o)) return null; return { rotulo: 'pegar o plugue e ligar na tomada compatível mais perto' + (PL() && PL().cfgPlugue(o).enrolado ? ' (desenrola do gancho)' : ''), executar: () => ligarPlugue(o) }; } });
    I.registrar({ id: 'mesa374-tirar', prioridade: 24, alvo(m) { const o = embaixo(m); if (!o || !caboLigado(o)) return null; return { rotulo: 'tirar o plugue da mesa da tomada', executar: () => tirarPlugue(o) }; } });
    I.registrar({ id: 'mesa374-gancho', prioridade: 23, alvo(m) {
      const o = embaixo(m); if (!o || !PL()) return null; const cf = PL().cfgPlugue(o); if (!cf.gancho) return null;
      if (cf.enrolado) return { rotulo: 'desenrolar o cabo do gancho (deixar no chão)', executar: () => gravarMesa(o, { enrolado: false }) };
      return { rotulo: 'enrolar o cabo e pendurar no gancho', executar: () => { if (caboLigado(o)) tirarPlugue(o); gravarMesa(o, { enrolado: true }); toast('🧵 Cabo enrolado e pendurado no gancho da perna.'); } };
    } });
    /* numa tomada da mesa */
    I.registrar({ id: 'mesa374-tomada', prioridade: 26, alvo(m) {
      const o = m && m.obj; if (!ehMesa(o) || m.dist > 2.2) return null; const p = tomadaMirada(o, m.ponto); if (!p) return null; const c = caboNaTomadaDaMesa(o, p);
      if (c) return { rotulo: 'tirar o plugue do aparelho desta tomada', executar: () => { S().desconectar(c.id); toast('🔌 Aparelho desligado da ' + p.rotulo.toLowerCase() + '.'); } };
      return { rotulo: 'ligar nesta tomada o aparelho mais perto', executar: () => ligarAparelho(o, p) };
    } });
  })(0);
  window.MesaPlugue374 = { ligarPlugue, tirarPlugue, ligarAparelho, tomadaMirada, ehMesa, mundo };
})();
