/* =====================================================================================================================
 * js/objetos/kit-rede-real.js — [262ª rodada, 20/10/2026] RACK DE REDE COM OS OBJETOS DE VERDADE nos edifícios do kit (window.KitRedeReal).
 *
 * Pedido (verbatim): "o sistema com switch e patch panel que tem ali [na Lavanderia] deve ser com os objetos switch e patch panel que já tem
 * no app."
 *
 * Antes, o rack da lavanderia (e da lan house) era desenho do kit (KIT.rackEl: caixas + texturas de patch panel e switch). Agora o edifício
 * cria e mantém OBJETOS COMPANHEIROS no mapa — os mesmos do catálogo de Redes: 'rack' (19", 12U, de parede), 'patchpanel24' (Cat6),
 * 'switch24' (hostname, portas, PoE) e 'nobreak_1u', encaixados nas Us pelo RedeEquip.instalarNoRack, mais os PATCH CORDS (map.cabos) do
 * patch panel para o switch. Eles aparecem no 2D e no 3D com a malha, os LEDs, as portas, os cabos e o painel de rede do app.
 *   • Cada companheiro tem kitDono (id do edifício) e kitPapel ('rack' | 'pp' | 'sw' | 'nb'); a posição vem do plano do tipo (coordenadas
 *     locais do edifício) e é refeita quando o edifício é movido/girado; companheiros órfãos (edifício apagado) ou duplicados (cópia) somem.
 *   • Varredura a cada 1,5 s no mapa ativo (2D, ou o do 3D quando aberto). No 3D os objetos novos entram com addObjectIncremental e os cabos
 *     com rebuildCabos; o mapa é gravado.
 *   • A rede do edifício (telas "SEM REDE", TV, totem) passa a depender também do switch real: switch desligado (objeto ou rede) → sem rede.
 * Registro: KitRedeReal.registrar(tipo, (obj) => ({ rack: { lx, lz, yaw, elev, us, prof }, sw: { nome, hostname }, cordoes: n })).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PLANOS = new Map(), PAPEIS = ['rack', 'pp', 'sw', 'nb'];
  const V3 = () => window.View3D, MV = () => window.MapView;
  function registrar(tipo, fn) { PLANOS.set(tipo, fn); return true; }
  const r3 = (v) => Math.round(v * 1000) / 1000;
  /** pose (mapa) de um ponto local do edifício */
  function pose(o, lx, lz, yaw) { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: r3(o.x + lx * c - lz * s), y: r3(o.y + lx * s + lz * c), angulo: +(a - (yaw || 0)).toFixed(5) }; }
  function companheiros(map, id) { const out = {}; (map.objects || []).forEach((q) => { if (q.kitDono === id && q.kitPapel) (out[q.kitPapel] = out[q.kitPapel] || []).push(q); }); return out; }
  /** garante os companheiros de um edifício. Devolve { novos: [obj], movidos: [obj], cabos: bool } */
  function garantir(map, o) {
    const fn = PLANOS.get(o.tipo); if (!fn || !window.Mapping) return null; const pl = fn(o); if (!pl || !pl.rack) return null; const RE = window.RedeEquip;
    const C = companheiros(map, o.id), res = { novos: [], movidos: [], cabos: false, removidos: [] };
    PAPEIS.forEach((p) => { const L = C[p] || []; while (L.length > 1) { const x = L.pop(); Mapping.removeObject(map, x.id); res.removidos.push(x); } C[p] = L[0] || null; });   /* duplicados (cópia do edifício) */
    const rk = pl.rack, ps = pose(o, rk.lx, rk.lz, rk.yaw), piso = o.piso || 0, elev = r3((+o.elevacao || 0) + (rk.elev || 0)), nomeE = pl.nome || o.nome || o.tipo;
    let rack = C.rack;
    if (!rack) { rack = Mapping.addObject(map, ps.x, ps.y, 'rack', { angulo: ps.angulo, piso, elevacao: elev, rackUs: rk.us || 12, rackProfundidade: rk.prof || 450, rackCableEntry: 'top', rackCableExitAlignment: 'center', forma: 'retangulo', nome: 'Rack 19" ' + (rk.us || 12) + 'U de parede — ' + nomeE, kitDono: o.id, kitPapel: 'rack' }); res.novos.push(rack); }
    else if (Math.abs(rack.x - ps.x) > 0.002 || Math.abs(rack.y - ps.y) > 0.002 || Math.abs((rack.angulo || 0) - ps.angulo) > 0.002 || Math.abs((rack.elevacao || 0) - elev) > 0.002 || (rack.piso || 0) !== piso) { Object.assign(rack, { x: ps.x, y: ps.y, angulo: ps.angulo, elevacao: elev, piso }); res.movidos.push(rack); }
    const item = (papel, tipo, u, extra) => {
      let q = C[papel]; if (!q) { q = Mapping.addObject(map, ps.x, ps.y, tipo, Object.assign({ angulo: ps.angulo, piso, elevacao: elev, kitDono: o.id, kitPapel: papel }, extra)); res.novos.push(q); if (RE && RE.instalarNoRack) RE.instalarNoRack(map, q, rack, u); }
      else if (res.movidos.indexOf(rack) >= 0 || q.rackId !== rack.id) { if (q.rackId !== rack.id && RE && RE.instalarNoRack) RE.instalarNoRack(map, q, rack, u); else if (RE && RE.sincronizarUm) RE.sincronizarUm(map, q); res.movidos.push(q); }
      return q;
    };
    const sw0 = pl.sw || {};
    const pp = item('pp', 'patchpanel24', 2, { nome: 'Patch panel 24p Cat6 — ' + nomeE, rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } });
    const sw = item('sw', 'switch24', 4, { nome: (sw0.nome || 'Switch 24p') + ' — ' + nomeE, rede: { ligado: true, hostname: sw0.hostname || ('SW-' + String(o.id).slice(-4).toUpperCase()), portas: {}, poe: !!sw0.poe } });
    item('nb', 'nobreak_1u', 11, { nome: 'Nobreak 1U — ' + nomeE });
    /* patch cords patch panel (frente) → switch (frente) */
    if (!Array.isArray(map.cabos)) map.cabos = []; const n = pl.cordoes || 6, tem = map.cabos.filter((c) => c.kitDono === o.id).length;
    if (tem < n) { for (let i = tem + 1; i <= n; i++) map.cabos.push({ id: 'cabo_kit_' + String(o.id).slice(-5) + '_' + i + '_' + Math.random().toString(36).slice(2, 6), tipo: 'cat6', cor: ['#2563eb', '#2563eb', '#f59e0b', '#2563eb', '#dc2626', '#16a34a'][(i - 1) % 6], rotulo: 'P' + i, labelID: 'P' + i, length: 0.5, de: { obj: pp.id, porta: i, lado: 'frente' }, para: { obj: sw.id, porta: i, lado: 'frente' }, avisos: [], conector: 'RJ45', categoria: 'cat6', blindagem: 'U/UTP', padrao568A: 'B', padrao568B: 'B', linkType: 'straight', kitDono: o.id }); res.cabos = true; }
    return res;
  }
  /** remove órfãos (edifício apagado) — devolve a lista removida */
  function limparOrfaos(map) {
    const ids = new Set((map.objects || []).map((q) => q.id)), rem = [];
    (map.objects || []).filter((q) => q.kitDono && q.kitPapel && !ids.has(q.kitDono)).forEach((q) => { Mapping.removeObject(map, q.id); rem.push(q); });
    if (Array.isArray(map.cabos)) { const n0 = map.cabos.length; map.cabos = map.cabos.filter((c) => !c.kitDono || ids.has(c.kitDono)); if (map.cabos.length !== n0) rem.cabos = true; }
    return rem;
  }
  /** varredura do mapa ativo */
  function varrer() {
    if (!PLANOS.size || !window.Mapping) return; const V = V3(), E = V && V._engine, em3D = !!(V && V._map && E && E._ready !== false && V._container && V._container.isConnected);
    const map = em3D ? V._map : MV() && MV()._map; if (!map || !Array.isArray(map.objects)) return;
    let novos = [], movidos = [], cabos = false, removidos = [];
    map.objects.slice().forEach((o) => { if (!PLANOS.has(o.tipo)) return; try { const r = garantir(map, o); if (r) { novos = novos.concat(r.novos); movidos = movidos.concat(r.movidos); removidos = removidos.concat(r.removidos); cabos = cabos || r.cabos; } } catch (e) { if (!varrer._err) { varrer._err = true; console.warn('[KitRedeReal]', e); } } });
    const orf = limparOrfaos(map); removidos = removidos.concat(orf); cabos = cabos || !!orf.cabos;
    if (!novos.length && !movidos.length && !cabos && !removidos.length) return;
    if (em3D) {
      novos.forEach((q) => { try { E.addObjectIncremental(q); } catch (e) { /* ignora */ } }); movidos.forEach((q) => { try { E.rebuildObjectIncremental(q); } catch (e) { /* ignora */ } });
      removidos.forEach((q) => removerMalha(E, q));
      if (cabos || novos.length || movidos.length) { try { E.rebuildCabos && E.rebuildCabos(); } catch (e) { /* ignora */ } }
      try { if (window.DB && DB.saveMap) DB.saveMap(map); } catch (e) { /* ignora */ }
    } else { try { if (MV()._saveMap) MV()._saveMap(); MV()._redrawDirty = true; if (MV().render) MV().render(); } catch (e) { /* ignora */ } }
  }
  /** tira a malha de um objeto já removido do mapa (o motor não tem remoção incremental: reconstrói sem construir — mesmo truque do jornalismo) */
  function removerMalha(E, o) { if (!E || !o) return; const b = E._buildOneObjectMesh; E._buildOneObjectMesh = function () { /* só remove */ }; try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } finally { if (Object.prototype.hasOwnProperty.call(E, '_buildOneObjectMesh')) delete E._buildOneObjectMesh; if (E._buildOneObjectMesh !== b) E._buildOneObjectMesh = b; } }
  /* mudança no switch real (liga/desliga) → o kit reaplica telas e indicadores de rede */
  let _sigSw = '';
  function vigiarSwitch() { const m = (V3() && V3()._map) || (MV() && MV()._map); if (!m || !window.Kit) return; let s = ''; (m.objects || []).forEach((q) => { if (q.kitPapel === 'sw') s += q.id + (switchLigado2(q) ? 1 : 0); }); if (s !== _sigSw) { _sigSw = s; Kit._ver = (Kit._ver || 0) + 1; } }
  const switchLigado2 = (sw) => sw.ligado !== false && !(sw.rede && sw.rede.ligado === false);
  setInterval(varrer, 1500); setInterval(vigiarSwitch, 700);
  /** o switch real do edifício está ligado? (null = não tem) */
  function switchLigado(o) { const m = (V3() && V3()._map) || (MV() && MV()._map); if (!m || !o) return null; const sw = (m.objects || []).find((q) => q.kitDono === o.id && q.kitPapel === 'sw'); if (!sw) return null; return sw.ligado !== false && !(sw.rede && sw.rede.ligado === false); }
  /* a rede do edifício do kit depende do switch real */
  function ganchoKit() {
    const K = window.Kit; if (!K || !K.redeAndar || K._redeReal) return !!(K && K._redeReal); K._redeReal = true; const r0 = K.redeAndar;
    K.redeAndar = function (o, k) { const r = r0.apply(this, arguments); if (r !== 'ok' || !PLANOS.has(o.tipo)) return r; const sl = switchLigado(o); return sl === false ? 'switch ' + 'desligado (rack de rede)' : r; };
    return true;
  }
  if (!ganchoKit()) { const t = setInterval(() => { if (ganchoKit()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 15000); }
  window.KitRedeReal = { registrar, garantir, varrer, companheiros, switchLigado, PLANOS };
})();
