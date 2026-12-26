/* =====================================================================================================================
 * js/objetos/od-veiculos-portamalas-farois.js — [315ª rodada, 01/11/2026] PORTA-MALAS QUE ABRE, FARÓIS CONTROLÁVEIS E DESTRUIÇÃO EM TODOS OS
 * VEÍCULOS
 *
 * Pedido verbatim: "Sobre o que ficou faltando da última rodada, todos os veículos que tem porta-malas deve poder serem abertos/fechados.
 * Destruição deve funcionar em todos os veículos, faróis devem ser controláveis em todos os veículos."
 *
 * 1. PORTA-MALAS (carros — tipo 'carro', todos os modelos, retos e arredondados): a tampa é montada sobre a carroceria do próprio carro,
 *    seguindo o contorno REAL dela (raios lançados contra a carroceria já montada: a tampa acompanha a curva do porta-malas/vidro traseiro).
 *    Por estilo: sedã → tampa do porta-malas (dobradiça junto ao vidro traseiro, abre para cima); hatch/SUV/monovolume/elétrico/perua de motor
 *    traseiro → tampa traseira com o vidro (dobradiça no teto); picape → tampa da caçamba (dobradiça embaixo, abaixa); furgão/van/furgoneta →
 *    duas portas traseiras (dobradiças nas laterais); motor traseiro ou central (esportivo, sedã de motor traseiro a ar) → porta-malas
 *    DIANTEIRO. Aberto, aparece o vão escuro do porta-malas. Controle: E na tampa (no 3D) ou "Porta-malas aberto" no painel.
 * 2. FARÓIS: carro estacionado — painel "Faróis (estacionado)": automático | ligados | desligados (dirigindo continua o L). Veículos novos
 *    (moto, trator, barco, canoa, navio): faróis/luzes de navegação de verdade (material próprio de cada veículo) — automático (noite ou
 *    dirigindo à noite), ligados, desligados; L também troca dirigindo.
 * 3. DESTRUIÇÃO nos veículos novos: o dano das batidas (o sistema dos carros já grava obj.veiculo.dano de qualquer veículo dirigido) agora
 *    aparece — a pintura escurece e amassa (peças tortas) conforme o nível, com fumaça a partir de 80 %, fogo em 100 % e carbonização depois
 *    de 1 min; o veículo inutilizado não anda (regra dos carros). Painel: dano, 🔧 reparar e 🔥 pôr fogo.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const est = (o) => { const v = (o && o.veiculo) || {}, d = cl(+v.dano || 0, 0, 100); return { dano: d, nivel: v.queimado ? 5 : d >= 100 ? 4 : d >= 80 ? 3 : d >= 50 ? 2 : d >= 20 ? 1 : 0, queimado: !!v.queimado, fogo: !!v.fogoDesde && !v.queimado, pm: !!v.portaMalasAberto, farois: v.farois || 'auto' }; };
  function gravarVeic(o, patch) {
    if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'veiculo', patch, { refazer: true });
    else { o.veiculo = Object.assign({}, o.veiculo || {}, patch); try { window.InfraTipos && InfraTipos.refazer && InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } }
  }
  const noite = () => { const T = window.TimeManager; return !!(T && T.estado && T.estado.noite); };

  /* ═════════ 1. PORTA-MALAS ═════════ */
  /** tipo de porta-malas pelo modelo */
  function tipoPM(m) {
    const est_ = m.base || m.estilo;
    if (m.estilo === 'caminhao') return null;
    if ((m.motorTraseiro || m.motorCentral) && m.estilo !== 'kombi') return 'frente';
    if (est_ === 'sedan' || (m.forma || {}).estufa === 'fastback') return 'deck';
    if (m.estilo === 'picape') return 'cacamba';
    if (m.estilo === 'van') return 'portas';
    return 'traseira';   /* hatch, popular, suv, monovolume, elétrico de base hatch, kombi */
  }
  /** raio local contra as malhas da carroceria (devolve o ponto local ou null) */
  function raioCorpo(T, g, malhas, o, d) {
    g.updateMatrixWorld(true);
    const O = g.localToWorld(new T.Vector3(o[0], o[1], o[2])), D = new T.Vector3(d[0], d[1], d[2]).transformDirection(g.matrixWorld).normalize();
    const h = new T.Raycaster(O, D, 0, 12).intersectObjects(malhas, false)[0];
    return h ? g.worldToLocal(h.point.clone()) : null;
  }
  /** faixa extrudada de espessura e ao longo de pts [[a, b]…] no plano (x, y); largura w no eixo z (centrada) */
  function faixa(T, pts, e, w) {
    if (pts.length < 2) return null;
    const ext = [], int = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      ext.push([pts[i][0], pts[i][1]]); int.push([pts[i][0] - nx * e, pts[i][1] - ny * e]);
    }
    const sh = new T.Shape(); ext.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); int.reverse().forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -w / 2); return g;
  }
  /** desloca o perfil pela normal "para fora" (sinal s escolhe o lado) */
  function deslocar(pts, d, s) {
    return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [p[0] + (-ty / l) * d * s, p[1] + (tx / l) * d * s]; });
  }
  /* [363ª G] recorte do vão das portas traseiras (ver o comentário em montarPM) */
  const RECORTES = new Set();
  function recortar(T, g, malhas, xr, y0, y1, zh, eng) {
    try { if (eng && eng.renderer) eng.renderer.localClippingEnabled = true; } catch (er) { /* ignora */ }
    const loc = [new T.Plane(new T.Vector3(1, 0, 0), -(xr + 0.25)), new T.Plane(new T.Vector3(0, -1, 0), y0), new T.Plane(new T.Vector3(0, 1, 0), -y1), new T.Plane(new T.Vector3(0, 0, -1), -zh), new T.Plane(new T.Vector3(0, 0, 1), -zh)];
    const mundo = loc.map((p) => p.clone()), mats = new Map();
    malhas.forEach((x) => { const mt = x.material; if (!mt || Array.isArray(mt) || mt.transparent) return; x.geometry.computeBoundingBox(); if (x.geometry.boundingBox.min.x > xr + 0.25) return;
      let nm = mats.get(mt); if (!nm) { nm = mt.clone(); nm.userData = Object.assign({}, mt.userData); nm.clippingPlanes = mundo; nm.clipIntersection = true; nm.side = T.DoubleSide; mats.set(mt, nm); } x.material = nm; });
    const R = { g, loc, mundo }; RECORTES.add(R); atualizarRecorte(R); ligarRecortes();
  }
  function atualizarRecorte(R) { R.g.updateWorldMatrix(true, false); R.loc.forEach((p, i) => R.mundo[i].copy(p).applyMatrix4(R.g.matrixWorld)); }
  function ligarRecortes() {
    if (ligarRecortes.feito) return; const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligarRecortes, 800); return; } ligarRecortes.feito = true;
    E.porQuadro.push(() => { RECORTES.forEach((R) => { let p = R.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { RECORTES.delete(R); return; } atualizarRecorte(R); }); });
  }
  function montarPM(g, c) {
    const T = c.T, G = c.G, m = c.m || {}, o = c.obj; if (!G || !o || c.wf) return;
    const tp = tipoPM(m); if (!tp) return;
    const malhas = []; g.traverse((x) => { if (!x.isMesh) return; let p = x; const mq = x.material; if (mq && !Array.isArray(mq) && (mq.map || mq === c.freio || (c.luzes && Object.keys(c.luzes).some((k) => c.luzes[k] === mq)))) return;   /* [378ª] placa, lanternas e grade não moldam a tampa (ela passava por cima delas) */
      while (p && p !== g) { if (p.userData && p.userData.parte === 'carroceria') { malhas.push(x); break; } p = p.parent; } });
    if (!malhas.length) return;
    const L = G.L, W = G.W, e = est(o);
    let tinta = null, vidro = null; malhas.forEach((x) => { const mt = x.material; if (!mt || Array.isArray(mt)) return; if (!tinta && (x.userData.tinta || (mt.userData && mt.userData.odCarro))) tinta = mt; if (!vidro && mt.transparent && mt.opacity < 0.7) vidro = mt; });
    tinta = tinta || new T.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.4, metalness: 0.4 });
    vidro = vidro || new T.MeshStandardMaterial({ color: 0x1b2632, roughness: 0.1, transparent: true, opacity: 0.45 });
    const vao = new T.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const PROUD = 0.012, N = 9, grp = new T.Group(); grp.userData.portamalas315 = true; let piv = null, ang = 0, eixo = 'z';
    const amostras = [];
    if (tp === 'deck' || tp === 'frente') {
      const xa = tp === 'deck' ? (G.xDeck != null ? G.xDeck : G.xrb + 0.02) : G.xw + 0.05, xb = tp === 'deck' ? -L / 2 + 0.05 : L / 2 - 0.1;
      for (let i = 0; i <= N; i++) { const x = xa + (xb - xa) * i / N, h = raioCorpo(T, g, malhas, [x, G.H + 1, 0], [0, -1, 0]); if (h) amostras.push([x, h.y]); }
      if (amostras.length < 3) return;
      const sup = amostras.map(([x, y]) => [x, y + PROUD]);
      piv = sup[0]; ang = tp === 'deck' ? -1.15 : 1.05;
      const larg = W * (tp === 'frente' ? 0.78 : 0.86);
      const tampa = faixa(T, sup.map(([x, y]) => [x - piv[0], y - piv[1]]), 0.016, larg);
      const fundo = faixa(T, amostras.map(([x, y]) => [x - piv[0], y + 0.004 - piv[1]]), 0.003, larg * 0.98);
      if (tampa) { const mt = new T.Mesh(tampa, tinta); mt.userData.parte = 'portamalas'; mt.castShadow = true; grp.add(mt); }
      if (fundo) { const mf = new T.Mesh(fundo, vao); mf.userData.parte = 'portamalas'; mf.position.set(0, 0, 0); grp.userData.fundo = mf; }
      if (fundo) { const base = new T.Group(); base.position.set(piv[0], piv[1], 0); base.add(grp.userData.fundo); g.add(base); }
    } else if (tp === 'traseira' || tp === 'cacamba' || tp === 'portas') {
      const ya = tp === 'cacamba' ? G.hb - 0.02 : tp === 'traseira' ? G.hR - 0.07 : G.hR - 0.1, yb = tp === 'traseira' ? (m.estilo === 'kombi' ? G.hb - 0.08 : G.yb + 0.36) : G.yb + 0.36, Nt = tp === 'traseira' ? 22 : N;
      for (let i = 0; i <= Nt; i++) { const y = ya + (yb - ya) * i / Nt, h = raioCorpo(T, g, malhas, [-L - 1, y, 0], [1, 0, 0]); if (h) amostras.push([h.x, y]); }
      /* [363ª G] "Sobre o objeto Ambulância, ao abrir o porta-malas, acaba aparecendo uma explosão de polígonos. Dentro do veículo na parte entre
         o motorista e o passageiro tem um triângulo branco que não deveria ter." — CAUSA (as duas coisas eram a mesma): nos furgões, alguns
         raios lançados de trás, no eixo central, passavam pela traseira (entre as peças dela) e só batiam lá na frente, no painel/para-brisa
         (x ≈ +1,85 m). O perfil das portas ganhava pontos a 4,7 m da traseira → cada folha virava uma lâmina branca do comprimento do carro:
         fechada, ficava em pé no meio da cabine (o "triângulo branco" entre os bancos); aberta, girava 97° e saía como uma explosão de
         polígonos. Agora só valem os pontos a até 30 cm da face traseira mais recuada (a porta real é quase plana). */
      if (amostras.length) { const xm = Math.min(...amostras.map(([x]) => x)); for (let i = amostras.length - 1; i >= 0; i--) if (amostras[i][0] > xm + 0.3) amostras.splice(i, 1); }
      if (amostras.length < 3) return;
      const sup = amostras.map(([x, y]) => [x - PROUD, y]);
      const larg = W * (tp === 'portas' ? 0.9 : 0.84);
      if (tp === 'portas') {
        /* duas folhas: cada uma gira no eixo vertical da sua lateral */
        [-1, 1].forEach((k) => {
          const zH = k * larg / 2, folha = new T.Group(); folha.position.set(0, 0, zH); folha.userData.parte = 'portamalas';
          const geo = faixa(T, sup, 0.03, larg / 2 - 0.006); if (!geo) return; geo.translate(0, 0, -k * (larg / 4));
          const mt = new T.Mesh(geo, tinta); mt.userData.parte = 'portamalas'; folha.add(mt);
          const vj = sup.filter(([, y]) => y > G.hb + 0.05); if (vj.length >= 2 && (m.janelas || /passag|executiva|kombi/.test(c.obj.modelo || ''))) { const gv = faixa(T, deslocar(vj, 0.002, -1), 0.006, larg / 2 - 0.12); if (gv) { gv.translate(0, 0, -k * (larg / 4)); const mv = new T.Mesh(gv, vidro); mv.userData.parte = 'portamalas'; folha.add(mv); } }
          folha.rotation.y = e.pm ? -k * 1.7 : 0;
          grp.add(folha);
        });
        /* [363ª G] "As portas de trás devem poder ser abertas também." / "Na parte de trás, dentro do veículo, deve ter um espaço para colocar a
           maca e o paciente." — antes, aberto, aparecia só uma chapa escura (o "vão") no lugar da traseira: a carroceria do furgão é uma peça
           única e fechada, então não havia como ver o baú por dentro. Agora, com as portas abertas e o interior ligado, a carroceria DESTE
           veículo recebe um material próprio com um recorte (planos de corte locais em interseção = uma caixa do tamanho do vão da porta): a
           chapa some só ali e aparece o baú revestido (paredes, piso, maca, banco do socorrista — od-veiculos.js). Os planos acompanham o
           veículo a cada quadro (ele pode andar com as portas abertas). Sem interior (opção de desempenho), continua a chapa escura. */
        const comInt = !(c.engine && c.engine._config && c.engine._config.veiculosSemInterior3D && !c.engine._estudio3d) && e.nivel < 3;
        if (e.pm && comInt) recortar(T, g, malhas, Math.min(...amostras.map(([x]) => x)), Math.min(...amostras.map(([, y]) => y)), Math.max(...amostras.map(([, y]) => y)), larg / 2, c.engine);
        else { const fundo = faixa(T, amostras.map(([x, y]) => [x - 0.004, y]), 0.003, larg * 0.98); if (fundo) { const mf = new T.Mesh(fundo, vao); mf.userData.parte = 'portamalas'; g.add(mf); } }
        g.add(grp); grp.userData.o = o; return;
      }
      piv = tp === 'cacamba' ? sup[sup.length - 1] : sup[0];
      ang = tp === 'cacamba' ? 1.57 : -1.85;   /* tampa traseira: gira para trás e para cima (dobradiça no teto) */
      const rel = sup.map(([x, y]) => [x - piv[0], y - piv[1]]);
      const geo = faixa(T, rel, 0.02, larg);
      if (geo) {
        /* tampa traseira: a parte de cima (acima da cintura) é o vidro, a de baixo a chapa pintada */
        const corte = G.hb + 0.04;
        if (tp === 'traseira' && rel.some(([, y]) => y + piv[1] > corte)) {
          const sv = rel.filter(([, y]) => y + piv[1] >= corte - 0.02), sp = rel.filter(([, y]) => y + piv[1] <= corte + 0.02);
          const gv = sv.length >= 2 ? faixa(T, sv, 0.012, larg * 0.92) : null, gp = sp.length >= 2 ? faixa(T, sp, 0.02, larg) : null;
          if (gv) { const mv = new T.Mesh(gv, vidro); mv.userData.parte = 'portamalas'; grp.add(mv); }
          if (gp) { const mp = new T.Mesh(gp, tinta); mp.userData.parte = 'portamalas'; grp.add(mp); }
          const mold = faixa(T, rel, 0.024, 0.03); if (mold) [-1, 1].forEach((k) => { const mm = new T.Mesh(mold.clone(), tinta); mm.position.z = k * (larg / 2 - 0.015); mm.userData.parte = 'portamalas'; grp.add(mm); });
        } else { const mt = new T.Mesh(geo, tinta); mt.userData.parte = 'portamalas'; grp.add(mt); }
      }
      const fundo = faixa(T, amostras.map(([x, y]) => [x - 0.004, y]), 0.003, larg * 0.98); if (fundo) { const mf = new T.Mesh(fundo, vao); mf.userData.parte = 'portamalas'; g.add(mf); }
    }
    if (!piv) return;
    grp.position.set(piv[0], piv[1], 0); grp.rotation[eixo] = e.pm ? ang : 0;
    grp.traverse((x) => { if (x.isMesh) x.userData.parte = 'portamalas'; });
    g.add(grp); grp.userData.o = o;
  }

  /* ═════════ 2. FARÓIS (carro estacionado) + painel do carro ═════════ */
  const CARROS = new Set();
  (function carro() {
    const d = OD.REG.carro; if (!d || !d.modelos.hatch || !d.modelos.besouro) { setTimeout(carro, 700); return; } if (d._pm315) return; d._pm315 = true;
    Object.values(d.modelos).forEach((md) => {
      const d0 = md.depois;
      md.depois = function (g, c) { if (d0) d0.apply(this, arguments); try { if (!c.wf && !(c.engine && c.engine._estudio3d && false)) montarPM(g, c); } catch (e) { console.warn('[315ª] porta-malas', e); } if (c.obj) CARROS.add(c.obj); };
    });
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => { const e = est(obj), tp = tipoPM(d.modelos[OD.modeloDe(obj)] || {}); return (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section"><div class="map-panel-section-title">🧳 Porta-malas e faróis</div>'
      + (tp ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="pm315"' + (e.pm ? ' checked' : '') + ' style="width:auto"> <span>' + ({ deck: 'Porta-malas aberto', frente: 'Porta-malas dianteiro aberto', traseira: 'Tampa traseira aberta', cacamba: 'Tampa da caçamba aberta', portas: 'Portas traseiras abertas' })[tp] + '</span></label>' : '')
      + '<label class="map-panel-field"><span>Faróis (estacionado)</span><select id="fa315">' + OPC_FAROL316.map(([v, t]) => '<option value="' + v + '"' + ((e.farois === 'ligados' ? 'baixo' : e.farois || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label><div style="font-size:11px;opacity:.75">Dirigindo: L troca os faróis. No 3D: E na tampa abre e fecha o porta-malas.</div></div>'; };
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const p = panel.querySelector('#pm315'); if (p) p.addEventListener('change', () => gravarVeic(obj, { portaMalasAberto: p.checked })); const f = panel.querySelector('#fa315'); if (f) f.addEventListener('change', () => gravarVeic(obj, { farois: f.value })); };
  })();

  /* ═════════ 3. VEÍCULOS NOVOS: faróis próprios, dano, fogo ═════════ */
  /* [316ª] 4 modos de farol: alto (ofusca quem vem na contramão), baixo (neblina), automático, desligado ('ligados' antigo = baixo) */
  const OPC_FAROL316 = [['auto', 'automático (baixo à noite/chuva/neblina)'], ['baixo', 'farol baixo'], ['alto', 'farol alto (ofusca a contramão)'], ['desligados', 'desligado']];
  const farolModo316 = (m) => { const CS = window.CarroSistema; if (CS && CS.farolDe) return CS.farolDe(m); const on = m === 'alto' || m === 'baixo' || m === 'ligados' || (m !== 'desligados' && noite()); return { aceso: on, alto: m === 'alto' }; };
  const TIPOS = ['motocicleta', 'trator', 'barco', 'canoa', 'navio', 'empilhadeira'];
  const VIVOS = new Map();   /* id → { g, o, farois: [mat], fx: {…} } */
  function depoisNovo(g, c) {
    const o = c.obj; if (!o || c.wf) return;
    const T = c.T, e = est(o), farois = [];
    g.traverse((x) => {
      if (!x.isMesh || !x.material || Array.isArray(x.material)) return;
      const mt = x.material;
      if (mt.emissive && mt.emissiveIntensity >= 1.1 && (mt.emissive.r + mt.emissive.g + mt.emissive.b) > 0.5) { x.material = mt.clone(); x.material.userData = Object.assign({}, mt.userData, { base315: mt.emissiveIntensity }); farois.push(x.material); }
    });
    /* dano: escurece e entorta conforme o nível */
    if (e.nivel >= 1) {
      const f = e.queimado ? 0.12 : [1, 0.86, 0.7, 0.55, 0.38][e.nivel] || 1;
      g.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material) || farois.includes(x.material)) return; const m2 = x.material.clone(); if (m2.color) m2.color.multiplyScalar(f); if (e.queimado) { m2.roughness = 1; m2.metalness = 0; if (m2.map) m2.map = null; } x.material = m2; });
      if (e.nivel >= 3) { let i = 0; g.traverse((x) => { if (x === g || !x.isGroup) return; i++; x.rotation.x += Math.sin(i * 12.9) * 0.08 * (e.nivel - 2); x.rotation.z += Math.cos(i * 7.3) * 0.06 * (e.nivel - 2); }); }
      if (e.nivel >= 4) { g.children.forEach((x, i) => { if (!x.isMesh) return; x.scale.y *= 0.96 - (i % 3) * 0.02; }); }
    }
    VIVOS.set(o.id, { g, o, farois, T, fx: null });
  }
  (function novos() {
    if (!TIPOS.every((t) => OD.REG[t])) { setTimeout(novos, 700); return; }
    TIPOS.forEach((t) => { const d = OD.REG[t]; if (d._dn315) return; d._dn315 = true;
      Object.values(d.modelos).forEach((md) => { const d0 = md.depois; md.depois = function (g, c) { if (d0) d0.apply(this, arguments); try { depoisNovo(g, c); } catch (e) { console.warn('[315ª] veículo', e); } }; });
      const h0 = d.painelExtra, w0 = d.wireExtra;
      d.painelExtra = (obj) => { const e = est(obj); return (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section"><div class="map-panel-section-title">💥 Estado e luzes</div>'
        + '<label class="map-panel-field"><span>Dano: <b id="dn315v">' + Math.round(e.dano) + '%</b>' + (e.queimado ? ' — carbonizado' : e.fogo ? ' — pegando fogo' : '') + '</span><input type="range" id="dn315" min="0" max="100" step="5" value="' + Math.round(e.dano) + '"></label>'
        + '<label class="map-panel-field"><span>Faróis / luzes de navegação</span><select id="fa315">' + OPC_FAROL316.map(([v, t]) => '<option value="' + v + '"' + ((e.farois === 'ligados' ? 'baixo' : e.farois || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + '<div style="display:flex;gap:6px"><button type="button" class="btn" id="rp315">🔧 Reparar</button><button type="button" class="btn" id="fg315">🔥 Pôr fogo</button></div><div style="font-size:11px;opacity:.75;margin-top:4px">Batidas dirigindo causam dano; com 80 % não anda mais; 100 % pega fogo e, depois de 1 min, fica carbonizado. Dirigindo: L faróis, B buzina.</div></div>'; };
      d.wireExtra = (panel, obj, ctx, salvar) => {
        if (w0) w0(panel, obj, ctx, salvar);
        const r = panel.querySelector('#dn315'), lv = panel.querySelector('#dn315v'); if (r) { r.addEventListener('input', () => { if (lv) lv.textContent = r.value + '%'; }); r.addEventListener('change', () => { const dd = +r.value; gravarVeic(obj, { dano: dd, fogoDesde: dd >= 100 ? Date.now() : null, queimado: false }); }); }
        const f = panel.querySelector('#fa315'); if (f) f.addEventListener('change', () => gravarVeic(obj, { farois: f.value }));
        const rp = panel.querySelector('#rp315'); if (rp) rp.addEventListener('click', () => gravarVeic(obj, { dano: 0, fogoDesde: null, queimado: false }));
        const fg = panel.querySelector('#fg315'); if (fg) fg.addEventListener('click', () => gravarVeic(obj, { dano: 100, fogoDesde: Date.now(), queimado: false }));
      };
    });
  })();
  /** fogo e fumaça simples (esferas aditivas e fumaça que sobe), por veículo */
  function efeitos(V, dt, e) {
    const T = V.T, g = V.g; if (!g.parent) return;
    if (!V.fx) { V.fx = { grupo: new T.Group(), parts: [], t: 0 }; g.add(V.fx.grupo); const bb = new T.Box3().setFromObject(g); V.fx.alt = Math.max(0.3, (bb.max.y - bb.min.y) * 0.6); V.fx.esc = Math.max(0.3, Math.min(6, (bb.max.x - bb.min.x) * 0.15)); }
    const F = V.fx; F.t += dt;
    const emite = e.fogo ? 0.05 : e.nivel >= 3 ? 0.18 : 0; if (!emite) { F.parts.forEach((p) => { p.m.visible = false; }); return; }
    if (F.t > emite && F.parts.filter((p) => p.m.visible).length < 24) {
      F.t = 0; let p = F.parts.find((q) => !q.m.visible);
      if (!p) { const fogo = e.fogo && Math.random() < 0.6, mt = new T.MeshBasicMaterial({ color: fogo ? 0xff7a1a : 0x2b2b2b, transparent: true, opacity: 0.7, depthWrite: false, blending: fogo ? T.AdditiveBlending : T.NormalBlending }); p = { m: new T.Mesh(new T.SphereGeometry(0.5, 8, 6), mt), fogo }; F.grupo.add(p.m); F.parts.push(p); }
      p.vida = 0; p.m.visible = true; p.m.position.set((Math.random() - 0.5) * F.esc, F.alt, (Math.random() - 0.5) * F.esc * 0.5); p.m.scale.setScalar(F.esc * (p.fogo ? 0.35 : 0.25));
    }
    F.parts.forEach((p) => { if (!p.m.visible) return; p.vida += dt; p.m.position.y += dt * (p.fogo ? 1.2 : 0.8) * F.esc; p.m.scale.multiplyScalar(1 + dt * (p.fogo ? -0.6 : 0.5)); p.m.material.opacity = Math.max(0, 0.7 - p.vida * (p.fogo ? 0.9 : 0.25)); if (p.m.material.opacity <= 0.01) p.m.visible = false; });
  }
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._pm315) return; E._pm315 = true;
    E.porQuadro.push((dt, view) => {
      try {
        const S = window.CarroSistema && CarroSistema.S, ctrl = view && view._carroControlado, nt = noite();
        /* carros estacionados: modo dos faróis do painel */
        CARROS.forEach((o) => { const v = o.veiculo || {}; if (!v.farois || v.farois === 'auto') { if (o._farol315) { o._farol = undefined; o._farolAlto = false; o._farol315 = false; } return; } if (ctrl === o) return; const f = farolModo316(v.farois); o._farol = f.aceso; o._farolAlto = f.alto; o._farol315 = true; });
        VIVOS.forEach((V, id) => {
          if (!V.g.parent) { VIVOS.delete(id); return; }
          const o = V.o, e = est(o), dirigindo = ctrl === o, modo = e.farois;
          const fm = farolModo316(dirigindo && S ? S.farol : modo); let on = fm.aceso, alto = fm.alto;
          if (e.nivel >= 4) { on = false; alto = false; }
          o._farolAceso = on; o._farolAltoAceso = on && alto;
          V.farois.forEach((m) => { m.emissiveIntensity = on ? (m.userData.base315 || 1.8) * (alto ? 1.8 : 1) : 0.05; });
          efeitos(V, Math.min(0.1, dt || 0.016), e);
          if (e.fogo && o.veiculo && Date.now() - o.veiculo.fogoDesde > 60000 && !V._carb) { V._carb = true; setTimeout(() => gravarVeic(o, { queimado: true }), 0); toast('🔥 ' + (o.nome || o.tipo) + ' ficou carbonizado(a).'); }
        });
      } catch (er) { /* ignora */ }
    });
  })();
  /* E na tampa do porta-malas */
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._pm315) return; I._pm315 = true;
    I.registrar({ id: 'portamalas-315', prioridade: 36, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'carro' || m.parte !== 'portamalas' || m.dist > 3.2) return null; const e = est(o);
      return { rotulo: e.pm ? 'fechar o porta-malas' : 'abrir o porta-malas', executar: () => gravarVeic(o, { portaMalasAberto: !e.pm }) };
    } });
  })();
  window.VeiculosPortaMalas = { tipoPM, montarPM, est, VIVOS, CARROS };
})();
