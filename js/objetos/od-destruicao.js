/* =====================================================================================================================
 * [197ª] DestructionEngine — destruição paramétrica e desabamento de edificações (prompt 4 das cidades).
 *
 * • PerformanceConfigManager.flags.isDestructionEnabled: desligada → prédios, pilares e carros ficam indestrutíveis (o dano é descartado
 *   logo na entrada, sem cálculo nenhum). Ligada (padrão) → libera a recepção de dano.
 * • GRAFO DE INTEGRIDADE: cada edificação suportada tem nós estruturais (PillarNode { id, x, z, health: 100 }) em coordenadas locais:
 *   prédio comercial = 8 pilares de periferia (cantos + meio das fachadas), demais edificações = 4 cantos do bloco sólido principal.
 *   applyDamageToStructure(posição, dano) acha a edificação que contém o ponto, o pilar mais próximo recebe o dano inteiro e o vizinho a
 *   até 4 m recebe 40 %. Estado: INTACT → DAMAGED (algum pilar < 100) → DESTROYED (colapso). Colapso em cascata quando 3 pilares do
 *   prédio comercial (2 nas demais) chegam a 0.
 * • COLAPSO "INDOLOR": nada de quebrar vértices na CPU nem milhares de corpos físicos. O grupo inteiro do prédio (todos os andares acima
 *   dos pilares rompidos já são UM THREE.Group) é animado com Tween.js: desce e achata no eixo Y (escala → 4 %), tomba alguns graus para o
 *   lado dos pilares rompidos e trepida (oscilação que diminui). Ao tocar o chão, uma nuvem de poeira (THREE.Points, 1 draw call) sobe e
 *   se espalha; a malha some, a geometria é liberada (dispose) e o objeto passa a desenhar só um MONTE DE ENTULHO (lajes tombadas, vidro,
 *   vergalhões) com um colisor baixo.
 * • Carros: damageState INTACT / DAMAGED / DESTROYED derivado do dano (0–100) dos carros dirigíveis; DESTROYED para as rodas.
 * • PERSISTÊNCIA: obj.estrutura = { pilares: [vida…], estado, colapsadoEm } e obj.veiculo.dano ficam no próprio objeto do mapa, que o app
 *   grava no IndexedDB — reabrir o mapa (ou o bloco/chunk) mostra o mesmo rastro de destruição.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const PCM = () => window.PerformanceConfigManager;
  if (PCM()) { PCM().PADRAO.isDestructionEnabled = true; if (PCM().flags.isDestructionEnabled === undefined) PCM().flags.isDestructionEnabled = true; }
  const ativo = () => !PCM() || PCM().flags.isDestructionEnabled !== false;

  /** Tipos com grafo de integridade: limiar = pilares rompidos que derrubam a edificação. */
  const ESTRUTURAS = { 'predio-comercial': { limiar: 3 }, hospital: { limiar: 2 }, 'quartel-bombeiros': { limiar: 2 }, 'delegacia-policia': { limiar: 2 }, 'posto-combustivel': { limiar: 2 } };

  class PillarNode { constructor(id, x, z, health) { this.id = id; this.x = x; this.z = z; this.health = health == null ? 100 : health; } }

  function medidas(obj) { const d = OD.REG[obj.tipo], m = d && d.modelos[OD.modeloDe(obj)]; return { m, W: +obj.largura || (m && m.w) || 10, D: +obj.profundidade || (m && m.d) || 10, H: +obj.altura || (m && m.h) || 10 }; }
  /** Bloco sólido principal (o 1º colisor do modelo — o 2º do posto é a cobertura) em coordenadas locais. */
  function blocoDe(obj) {
    const { m, W, D, H } = medidas(obj);
    if (obj.tipo === 'predio-comercial') return { x: 0, z: 0, w: W, d: D, h: H };
    const cs = m && m._colOrig ? m._colOrig(W, D, H) : null; if (!cs || !cs.length) return { x: 0, z: 0, w: W * 0.8, d: D * 0.6, h: H };
    if (obj.tipo === 'posto-combustivel') { const p = cs.slice(0, 4), xs = p.map((c) => c[0]), zs = p.map((c) => c[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, w: Math.max(...xs) - Math.min(...xs) + 0.7, d: Math.max(...zs) - Math.min(...zs) + 0.7, h: 5.6, pilaresProprios: p.map((c) => [c[0], c[1]]) }; }
    const c0 = cs[0]; return { x: c0[0], z: c0[1], w: c0[2], d: c0[3], h: c0[4] };
  }
  function pilaresDe(obj) {
    const b = blocoDe(obj), e = obj.estrutura || {}, vida = Array.isArray(e.pilares) ? e.pilares : [];
    let pos;
    if (b.pilaresProprios) pos = b.pilaresProprios;
    else if (obj.tipo === 'predio-comercial') { const ax = b.w / 2 - 1.2, az = b.d / 2 - 1.2; pos = [[-ax, -az], [0, -az], [ax, -az], [ax, 0], [ax, az], [0, az], [-ax, az], [-ax, 0]]; }
    else { const ax = b.w / 2 - 0.4, az = b.d / 2 - 0.4; pos = [[b.x - ax, b.z - az], [b.x + ax, b.z - az], [b.x + ax, b.z + az], [b.x - ax, b.z + az]]; }
    return pos.map(([x, z], i) => new PillarNode('P' + (i + 1), x, z, vida[i] != null ? +vida[i] : 100));
  }
  function estadoDe(obj) { const e = obj.estrutura || {}; if (e.estado === 'DESTROYED') return 'DESTROYED'; return pilaresDe(obj).some((p) => p.health < 100) ? 'DAMAGED' : 'INTACT'; }
  const rompidos = (obj) => pilaresDe(obj).filter((p) => p.health <= 0);
  function gravar(obj, patch, refazer) { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(obj.id, 'estrutura', patch, { refazer: refazer !== false }); else obj.estrutura = Object.assign({}, obj.estrutura || {}, patch); }
  const toast = (t) => { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); };
  const mapaAtual = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const paraLocal = (obj, x, z) => { const a = obj.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = x - obj.x, dz = z - obj.y; return [dx * c + dz * s, -dx * s + dz * c]; };   /* inverso de rotation.y = −ângulo */

  /** Dano numa edificação a partir de um ponto do MUNDO (x, z = coordenada y do 2D). Devolve o resumo ou null (destruição desligada). */
  function danificarEstrutura(obj, x, z, dano, motivo) {
    if (!ativo() || !obj || !ESTRUTURAS[obj.tipo]) return null;
    if (estadoDe(obj) === 'DESTROYED' || obj._colapsando) return { estado: 'DESTROYED' };
    const [lx, lz] = paraLocal(obj, x, z), P = pilaresDe(obj).map((p) => Object.assign(p, { dist: Math.hypot(p.x - lx, p.z - lz) })).sort((a, b) => a.dist - b.dist);
    if (!P.length || P[0].dist > 12) return { estado: estadoDe(obj), longe: true };
    P[0].health = Math.max(0, P[0].health - dano); if (P[1] && P[1].dist - P[0].dist < 4) P[1].health = Math.max(0, P[1].health - dano * 0.4);
    const vida = pilaresDe(obj).map((p) => { const q = P.find((k) => k.id === p.id); return Math.round(q ? q.health : p.health); });
    const nRomp = vida.filter((v) => v <= 0).length, lim = ESTRUTURAS[obj.tipo].limiar;
    toast('🏚️ ' + (motivo || 'Impacto') + ' — ' + P[0].id + ' com ' + Math.round(P[0].health) + '% · ' + nRomp + '/' + lim + ' pilares rompidos');
    if (nRomp >= lim) { gravar(obj, { pilares: vida }, false); colapsar(obj); return { estado: 'COLAPSANDO', vida }; }
    gravar(obj, { pilares: vida, estado: 'DAMAGED' }, true);
    return { estado: 'DAMAGED', vida };
  }
  /** API do prompt: dano numa posição do mundo ({x, z} ou {x, y} do 2D) — acha a edificação que contém o ponto (com 2 m de folga). */
  function applyDamageToStructure(position, damage, motivo) {
    if (!ativo()) return null; const map = mapaAtual(); if (!map) return null;
    const x = position.x, z = position.z != null ? position.z : position.y;
    let alvo = null, melhor = 1e9;
    (map.objects || []).forEach((o) => { if (!ESTRUTURAS[o.tipo]) return; const b = blocoDe(o), [lx, lz] = paraLocal(o, x, z), dx = Math.max(0, Math.abs(lx - b.x) - b.w / 2), dz = Math.max(0, Math.abs(lz - b.z) - b.d / 2), d = Math.hypot(dx, dz); if (d < 2 && d < melhor) { melhor = d; alvo = o; } });
    return alvo ? danificarEstrutura(alvo, x, z, damage, motivo) : null;
  }

  // ─────────────────────────── colapso (Tween.js) + poeira ───────────────────────────
  const _grupos = new Map();   /* id do objeto → grupo 3D (registrado no "depois" de cada modelo) */
  window.addEventListener('od:motor-fechado', (e) => { if (!e.detail.eng._estudio3d) _grupos.clear(); });   /* [379ª] os prédios da cena que fechou */
  const _poeiras = new Set();
  function texPoeira(T) { if (texPoeira._t) return texPoeira._t; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); texPoeira._t = new T.CanvasTexture(cv); return texPoeira._t; }
  function poeira(eng, x, y, z, W, D, H) {
    const T = eng.THREE, n = 1400, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), R = Math.max(W, D) * 0.55;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R; pos[i * 3] = x + Math.cos(a) * r; pos[i * 3 + 1] = y + Math.random() * Math.min(H, 30) * 0.4; pos[i * 3 + 2] = z + Math.sin(a) * r; vel[i * 3] = Math.cos(a) * (2 + Math.random() * 6); vel[i * 3 + 1] = 1 + Math.random() * 6; vel[i * 3 + 2] = Math.sin(a) * (2 + Math.random() * 6); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xb9b0a3, size: Math.max(4, R * 0.35), map: texPoeira(T), transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true });
    const pts = new T.Points(geo, mat); pts.userData.semPick = true; pts.raycast = () => {}; eng.scene.add(pts);
    _poeiras.add({ pts, vel, vida: 0, dur: 9, eng }); return pts;
  }
  function colapsar(obj, opc) {
    if (obj._colapsando) return; const v = window.View3D, eng = v && v._engine, g = _grupos.get(obj.id);
    const fim = () => { obj._colapsando = false; gravar(obj, { estado: 'DESTROYED', colapsadoEm: Date.now() }, true); toast('🏚️ ' + (obj.nome || obj.tipo) + ' desabou.'); };
    if (!eng || !g || !g.parent || (opc && opc.semAnimacao)) { fim(); return; }
    obj._colapsando = true;
    const { H, W, D } = medidas(obj), R = rompidos(obj); let ax = 0, az = 0; R.forEach((p) => { ax += p.x; az += p.z; }); const n = Math.hypot(ax, az) || 1; ax /= n; az /= n;
    const y0 = g.position.y, rx0 = g.rotation.x, rz0 = g.rotation.z, dur = cl(2500 + H * 12, 3000, 7000), est = { s: 0 };
    const quadro = (s) => { const tr = Math.sin(performance.now() * 0.045) * 0.012 * (1 - s); g.scale.y = Math.max(0.04, 1 - 0.96 * s); g.position.y = y0 - s * 0.6; g.rotation.x = rx0 + az * 0.12 * s + tr; g.rotation.z = rz0 - ax * 0.12 * s - tr; };
    let poeiraFeita = false;
    const passo = (s) => { quadro(s); if (!poeiraFeita && s > 0.55) { poeiraFeita = true; poeira(eng, obj.x, 0.5, obj.y, W, D, H); if (window.ODFisica) ODFisica.entulho(eng, obj.x, obj.y, W, D, H); } };   /* [207ª] blocos caindo com gravidade (física ligada) */
    if (window.TWEEN && TWEEN.Tween) new TWEEN.Tween(est).to({ s: 1 }, dur).easing(TWEEN.Easing.Quadratic.In).onUpdate(() => passo(est.s)).onComplete(() => { passo(1); setTimeout(fim, 400); }).start();
    else { const t0 = performance.now(); _poeiras.add({ manual: (t) => { const s = cl((t - t0) / dur, 0, 1); passo(s * s); if (s >= 1) { setTimeout(fim, 400); return true; } return false; } }); }
  }
  function quadroDestruicao(dt) {
    if (!_poeiras.size) return; dt = Math.min(dt || 0.016, 0.1);
    _poeiras.forEach((P) => {
      if (P.manual) { if (P.manual(performance.now())) _poeiras.delete(P); return; }
      P.vida += dt; const a = P.pts.geometry.attributes.position, n = a.count, k = P.vida / P.dur;
      for (let i = 0; i < n; i++) { a.array[i * 3] += P.vel[i * 3] * dt; a.array[i * 3 + 1] += P.vel[i * 3 + 1] * dt * (1 - k); a.array[i * 3 + 2] += P.vel[i * 3 + 2] * dt; P.vel[i * 3] *= 0.985; P.vel[i * 3 + 2] *= 0.985; }
      a.needsUpdate = true; P.pts.material.opacity = 0.85 * (1 - k); P.pts.material.size *= 1 + dt * 0.12;
      if (P.vida >= P.dur) { P.pts.parent && P.pts.parent.remove(P.pts); P.pts.geometry.dispose(); P.pts.material.dispose(); _poeiras.delete(P); }
    });
  }

  // ─────────────────────────── visual: pilares danificados e entulho ───────────────────────────
  const texTrinca = (K) => K.textura('dest_trinca', (g, w, h) => { g.fillStyle = '#9a9ea3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 120 + Math.random() * 50 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.4)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = '#2b2b2b'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 18; y += 8 + Math.random() * 12; g.lineTo(x, y); } g.stroke(); } }, 64, 256);
  function rnd(sem) { let s = (sem >>> 0) || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function semente(obj) { let h = 7; String(obj.id || 'x').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); return h; }
  /** Pedaços de concreto ao redor de um ponto. */
  function cacos(P, K, x, z, n, r, ra) { const conc = K.pintado(0x8f9396); for (let i = 0; i < n; i++) { const a = ra() * TAU, d = ra() * r, s = 0.15 + ra() * 0.45; P.caixa(s * 1.4, s * 0.7, s, x + Math.cos(a) * d, s * 0.35, z + Math.sin(a) * d, conc, { rx: ra(), ry: ra() * 3, rz: ra() }); } }
  function pilaresVisuais(P, c, obj) {
    const { K } = c, ra = rnd(semente(obj) + 3), ehPredio = obj.tipo === 'predio-comercial', b = blocoDe(obj), alto = ehPredio ? (+obj.altura || b.h) - 1.2 : Math.min(b.h, 4.5);
    const conc = K.pintado(0xa3a6a8), trinca = texTrinca(K), ferro = K.metal(0x5b4a3a, 0.7);
    pilaresDe(obj).forEach((p) => {
      if (ehPredio && p.health > 0) P.caixa(0.8, alto, 0.8, p.x, alto / 2, p.z, p.health < 60 ? trinca : conc);   /* pilares da torre (vistos pelo vidro) */
      if (p.health >= 100) return;
      if (!ehPredio && p.health > 0) P.caixa(0.62, Math.min(b.h, 3.2), 0.62, p.x, Math.min(b.h, 3.2) / 2, p.z, trinca);
      if (p.health <= 0) {   /* pilar rompido: toco embaixo, vergalhões expostos, toco pendurado em cima */
        P.caixa(0.8, 0.7, 0.8, p.x, 0.35, p.z, conc, { rz: 0.08 }); for (let k = 0; k < 4; k++) P.cil(0.012, 0.012, 1.6, p.x + (k % 2 ? 0.25 : -0.25), 1.4, p.z + (k > 1 ? 0.25 : -0.25), ferro, { rz: (ra() - 0.5) * 0.5, seg: 4 });
        if (ehPredio) P.caixa(0.8, alto - 2.6, 0.8, p.x, 2.6 + (alto - 2.6) / 2, p.z, trinca);
      }
      cacos(P, K, p.x, p.z, Math.round((100 - p.health) / 7) + 2, 1.8, ra);
    });
  }
  /** Monte de entulho no lugar da edificação desabada (lajes tombadas, vidro, vergalhões, poeira assentada). */
  function entulho(P, c, obj) {
    const { K } = c, b = blocoDe(obj), ra = rnd(semente(obj)), ehPredio = obj.tipo === 'predio-comercial';
    const hP = ehPredio ? cl(3 + (((obj.predio && obj.predio.andares) || 40)) * 0.18, 4, 18) : cl(b.h * 0.25, 1.2, 4);
    const conc = K.pintado(0x8f9396), esc = K.pintado(0x5d6166), vid = K.vidro(0x6f8fa8, 0.55), ferro = K.metal(0x5b4a3a, 0.7), poe = K.pintado(0xa8a196);
    P.caixa(b.w + 8, 0.04, b.d + 8, b.x, 0.02, b.z, poe);   /* poeira assentada */
    for (let k = 0; k < 4; k++) { const f = 1 - k * 0.22; P.caixa(b.w * f, hP * 0.22, b.d * f, b.x + (ra() - 0.5) * 2, hP * 0.11 + k * hP * 0.2, b.z + (ra() - 0.5) * 2, k % 2 ? esc : conc, { ry: (ra() - 0.5) * 0.2 }); }
    const n = cl(Math.round(b.w * b.d / 10), 30, 200);
    for (let i = 0; i < n; i++) {
      const a = ra() * TAU, r = Math.sqrt(ra()), x = b.x + Math.cos(a) * r * b.w * 0.55, z = b.z + Math.sin(a) * r * b.d * 0.55, y = hP * (1 - r * 0.85) * ra() + 0.2;
      const t = ra(); if (t < 0.62) P.caixa(1.5 + ra() * 4, 0.25, 1.5 + ra() * 4, x, y, z, ra() < 0.7 ? conc : esc, { rx: (ra() - 0.5) * 1.4, ry: ra() * 3, rz: (ra() - 0.5) * 1.4 });
      else if (t < 0.8) P.caixa(0.8 + ra() * 1.6, 0.02, 0.6 + ra() * 1.2, x, y + 0.2, z, vid, { rx: (ra() - 0.5) * 2, ry: ra() * 3, rz: (ra() - 0.5) * 2 });
      else P.cil(0.014, 0.014, 2 + ra() * 3, x, y + 0.6, z, ferro, { rx: (ra() - 0.5) * 2.4, rz: (ra() - 0.5) * 2.4, seg: 4 });
    }
    if (ehPredio) { P.caixa(4, 0.3, 4, b.x + b.w * 0.3, hP + 0.2, b.z - b.d * 0.2, K.pintado(0xd6d3d1), { rx: 0.4, rz: 0.3 }); P.caixa(0.3, 7, 0.3, b.x - b.w * 0.25, hP * 0.6 + 2, b.z + b.d * 0.1, esc, { rz: 0.9 }); }   /* casa de máquinas e pilar tombados */
    return hP;
  }

  // ─────────────────────────── integração com os modelos (build / depois / colisores / painel) ───────────────────────────
  function envolver(tipo) {
    const d = OD.REG[tipo]; if (!d || d._odDestruicao) return; d._odDestruicao = true;
    Object.values(d.modelos).forEach((m) => {
      const b0 = m.build, dep0 = m.depois, col0 = m.colisores;
      m._colOrig = col0 || null;
      m.build = function (P, c) { if (estadoDe(c.obj) === 'DESTROYED') { c._entulho = entulho(P, c, c.obj); return; } b0.call(this, P, c); if (c.obj.estrutura || tipo === 'predio-comercial') pilaresVisuais(P, c, c.obj); };
      m.depois = function (g, c, malhas) { _grupos.set(c.obj.id, g); if (window.ODPredio && ODPredio.instalarDistanciaCidade) ODPredio.instalarDistanciaCidade(c.engine); if (estadoDe(c.obj) === 'DESTROYED') return; if (dep0) return dep0.call(this, g, c, malhas); };
      m.colisores = function (W, D, H, obj) { if (obj && estadoDe(obj) === 'DESTROYED') { const b = blocoDe(obj); return [[b.x, b.z, b.w * 0.9, b.d * 0.9, 2.5]]; } return col0 ? col0(W, D, H, obj) : [[0, 0, W, D, H]]; };
    });
    const pe = d.painelExtra, we = d.wireExtra;
    d.painelExtra = (obj) => (pe ? pe(obj) || '' : '') + painelEstrutura(obj);
    d.wireExtra = (panel, obj, ctx, salvarCampo) => { if (we) we(panel, obj, ctx, salvarCampo); wireEstrutura(panel, obj); };
  }
  const ROT = { INTACT: '🟢 Intacta', DAMAGED: '🟠 Danificada', DESTROYED: '🔴 Desabada' };
  function painelEstrutura(obj) {
    const e = estadoDe(obj), P = pilaresDe(obj), lim = ESTRUTURAS[obj.tipo].limiar, on = ativo();
    const barras = P.map((p) => '<div title="' + p.id + '" style="display:flex;align-items:center;gap:4px;font-size:10px"><span style="width:20px">' + p.id + '</span><div style="flex:1;height:6px;background:#3332;border-radius:3px"><div style="width:' + Math.max(0, p.health) + '%;height:6px;border-radius:3px;background:' + (p.health > 60 ? '#22c55e' : p.health > 0 ? '#f59e0b' : '#ef4444') + '"></div></div><span style="width:30px;text-align:right">' + Math.round(p.health) + '%</span></div>').join('');
    const ops = P.map((p, i) => '<option value="' + i + '">' + p.id + '</option>').join('');
    return '<div class="map-panel-section"><div class="map-panel-section-title">💥 Estrutura (destruição)</div>'
      + '<div style="font-size:12px;margin-bottom:4px">' + ROT[e] + ' · desaba com ' + lim + ' pilares rompidos</div>' + (e === 'DESTROYED' ? '' : barras)
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + (e === 'DESTROYED' ? '' : '<select id="obj-dest-pilar" style="width:auto">' + ops + '</select><button type="button" class="btn btn-sm" id="obj-dest-dano">Danificar 40%</button><button type="button" class="btn btn-sm" id="obj-dest-implodir">Implodir (demolição)</button>')
      + '<button type="button" class="btn btn-sm" id="obj-dest-reconstruir">Reconstruir</button></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" id="obj-dest-ativo"' + (on ? ' checked' : '') + ' style="width:auto"> <span>Destruição ativada (todos os prédios e carros)</span></label>'
      + '<div style="font-size:11px;opacity:.7">No 3D, bater com um carro num pilar também causa dano (proporcional à velocidade).</div></div>';
  }
  function posMundoPilar(obj, p) { const a = obj.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: obj.x + p.x * c - p.z * s, z: obj.y + p.x * s + p.z * c }; }
  function wireEstrutura(panel, obj) {
    const q = (s) => panel.querySelector(s), sel = q('#obj-dest-pilar');
    const dn = q('#obj-dest-dano'); if (dn) dn.addEventListener('click', () => { const p = pilaresDe(obj)[+sel.value || 0], w = posMundoPilar(obj, p); if (!ativo()) { toast('Destruição desligada.'); return; } danificarEstrutura(obj, w.x, w.z, 40, 'Dano manual'); });
    const im = q('#obj-dest-implodir'); if (im) im.addEventListener('click', () => { if (!ativo()) { toast('Destruição desligada.'); return; } gravar(obj, { pilares: pilaresDe(obj).map(() => 0) }, false); colapsar(obj, { semAnimacao: !(window.View3D && View3D._engine && _grupos.get(obj.id)) }); });
    const rc = q('#obj-dest-reconstruir'); if (rc) rc.addEventListener('click', () => { obj._colapsando = false; gravar(obj, { pilares: [], estado: 'INTACT', colapsadoEm: null }, true); });
    const at = q('#obj-dest-ativo'); if (at) at.addEventListener('change', () => { if (PCM()) PCM().set({ isDestructionEnabled: at.checked }); });
  }
  Object.keys(ESTRUTURAS).forEach(envolver);

  // ─────────────────────────── carros: damageState + impacto em prédios ───────────────────────────
  function damageState(o) { const V = window.ObjDetVeiculos; if (!V) return 'INTACT'; const e = V.estadoDe(o); return e.queimado || e.nivel >= 4 ? 'DESTROYED' : e.nivel >= 1 ? 'DAMAGED' : 'INTACT'; }
  /** Chamado pela direção do carro ao bater num objeto: dano estrutural proporcional à energia (½·m·v²) — 1,3 t a 50 km/h ≈ 31 % de um pilar; 70 km/h ≈ 60 %. */
  function impactoVeiculo(ref, x, z, kmh, espec) { if (!ativo() || !ref || !ESTRUTURAS[ref.tipo] || kmh < 12) return null; const v = kmh / 3.6, m = (espec && espec.massa) || 1200, kJ = 0.5 * m * v * v / 1000; return danificarEstrutura(ref, x, z, cl(kJ * 0.25, 0, 100), 'Carro a ' + Math.round(kmh) + ' km/h'); }

  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroDestruicao);
  window.DestructionEngine = { PillarNode, ESTRUTURAS, get ativo() { return ativo(); }, pilaresDe, estadoDe, applyDamageToStructure, danificarEstrutura, colapsar, damageState, impactoVeiculo, entulho, _grupos, _poeiras };
})();
