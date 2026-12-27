/* =====================================================================================================================
 * js/objetos/veiculos-rodas.js — [316ª rodada, 01/11/2026] RODAS, ESTERÇO, SUSPENSÃO POR RODA, INCLINAÇÃO DA MOTO E OFUSCAMENTO DO FAROL ALTO
 * (window.VeiculosRodas).
 *
 * Pedidos:
 *   • "Todos os veículos devem ter amortecedores independentes nas 4 rodas e virar as rodas de acordo e também não patinar."
 *   • "A motocicleta deve girar a roda e se inclinar levemente nas curvas. Os pneus devem girar."
 *   • "farol alto (ligado, acaba ofuscando a visão dos outros motoristas na contramão)".
 *
 * O carro (od-veiculos.js + od-carro-sistema.js), o caminhão de lixo (od-caminhao-lixo.js) e o ônibus (giro dos pneus em od-onibus.js) já
 * tinham parte disso. Este arquivo completa, sem mexer na física de cada um (que continua escrevendo o._velocidade / o._direcao):
 *   • GIRO SEM PATINAR — cada pneu gira θ = distância / raio (o raio é medido na própria malha do pneu), na moto, trator, empilhadeira
 *     (e qualquer tipo novo com partes 'roda' listado em TIPOS);
 *   • ESTERÇO DE ACKERMANN — as rodas que esterçam giram em ângulos diferentes (a de dentro mais: tg δi = L / (Rc − b/2), tg δo = L / (Rc + b/2),
 *     Rc = L / tg δ). Vale também nos carros (antes as duas dianteiras giravam igual) e no ônibus (antes não esterçava). A empilhadeira
 *     esterça pelas rodas de TRÁS (como as de verdade); a moto esterça o conjunto da frente (garfo, guidão, farol, roda);
 *   • SUSPENSÃO POR RODA — o piso é lido sob cada pneu (meio-fio, calçada, rampa, objetos): o veículo inclina pelo plano das rodas (arfagem e
 *     rolagem) e cada roda sobe/desce o que sobra (amortecedor independente), com um pequeno atraso de mola;
 *   • INCLINAÇÃO DA MOTO — φ = atan(v·ω / g) (ω = velocidade de giro), até ±35°, suavizada;
 *   • OFUSCAMENTO — um veículo com farol ALTO apontado para a câmera (à frente dele, até ~90 m, dentro do facho) acende um clarão na tela
 *     proporcional à proximidade e ao alinhamento; dirigindo com o alto e vindo alguém na contramão, um aviso lembra de baixar o farol.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  /* tipos tratados aqui: giro = gira os pneus aqui; tras = esterça pelo eixo de trás; grupo = inclina o grupo inteiro (arfagem/rolagem) */
  const TIPOS = {
    motocicleta: { giro: true, grupo: true, moto: true },
    trator: { giro: true, grupo: true },
    empilhadeira: { giro: true, grupo: true, tras: true },
    paleteira: { giro: true, grupo: false, semEsterco: true },
    onibus: { giro: false, grupo: false },
  };
  const RE_TIPOS = new RegExp('^(' + Object.keys(TIPOS).join('|') + ')$');
  const ESTADO = new Map();   /* id → estado */
  let tScan = 0, ofusc = null, tAviso = 0;

  /** monta o estado de um veículo: insere pivô (esterço + amortecedor) e giro em cada roda */
  function montar(g, o, cfg, T) {
    const rodas = [];
    g.traverse((n) => { if (n.userData && n.userData.parte === 'roda' && !n.userData._r316) rodas.push(n); });
    if (!rodas.length) return null;
    /* medidas no referencial do veículo (zera a pose um instante) */
    const p0 = g.position.clone(), r0 = g.rotation.clone(), s0 = g.scale.clone();
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const info = rodas.map((n) => { const b = new T.Box3().setFromObject(n), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()); return { n, c, s }; });
    g.position.copy(p0); g.rotation.copy(r0); g.scale.copy(s0); g.updateMatrixWorld(true);
    const guidao = (() => { let q = null; g.traverse((n) => { if (!q && n.userData && n.userData.parte === 'guidao316') q = n; }); return q; })();
    const xs = info.map((i) => i.c.x), xMax = Math.max(...xs), xMin = Math.min(...xs), wb = Math.max(0.3, xMax - xMin);
    const R = [];
    info.forEach(({ n, c, s }) => {
      n.userData._r316 = true;
      const eixo = s.z <= s.x ? 'z' : 'x', raio = Math.max(0.05, (eixo === 'z' ? Math.max(s.x, s.y) : Math.max(s.z, s.y)) / 2);
      const naFrente = Math.abs(c.x - xMax) < 0.2, atras = Math.abs(c.x - xMin) < 0.2;
      const dentroGuidao = (() => { let p = n.parent; while (p && p !== g) { if (p === guidao) return true; p = p.parent; } return false; })();
      const esterca = !cfg.semEsterco && !dentroGuidao && (cfg.tras ? atras : naFrente) && info.length > 2;
      /* pivô (esterço + curso do amortecedor) → giro → roda */
      const pai = n.parent, piv = new T.Group(), giro = new T.Group();
      piv.position.copy(n.position); piv.userData.semPick = true; pai.add(piv); piv.add(giro);
      const q = n.quaternion.clone(), sc = n.scale.clone(); giro.add(n); n.position.set(0, 0, 0); n.quaternion.copy(q); n.scale.copy(sc);
      R.push({ n, piv, giro, y0: piv.position.y, x: c.x, z: c.z, raio, eixo, esterca, d: 0 });
    });
    const zs = R.map((r) => r.z), bitola = Math.max(0.3, Math.max(...zs) - Math.min(...zs));
    return { g, o, cfg, R, wb, bitola, guidao, ang: o.angulo || 0, x: o.x, y: o.y, lean: 0, tAm: 0, h: 0, p: 0, r: 0, vAnt: 0, ac: 0 };
  }

  /** ângulos de Ackermann (δ > 0 vira para +z local) → [δ do lado +z, δ do lado −z] */
  function ackermann(delta, L, b) {
    if (Math.abs(delta) < 1e-4) return [0, 0];
    const Rc = L / Math.tan(Math.abs(delta)), di = Math.atan(L / Math.max(0.3, Rc - b / 2)), de = Math.atan(L / (Rc + b / 2));
    return delta > 0 ? [di, de] : [-de, -di];
  }

  function pisoEm(map, x, z, lim) {
    try { const CS = window.CarroSistema; if (CS && CS.pisoEm) return CS.pisoEm(map, x, z, lim); if (window.Mapping && Mapping.alturaDoPiso) return Mapping.alturaDoPiso(map, x, z, { limite: lim }); } catch (e) { /* ignora */ }
    return null;
  }

  function quadroVeiculo(E, dt, view, ctrl) {
    const o = E.o, g = E.g, cfg = E.cfg, map = view && view._map, alt = (map && map.alturaPiso) || 2.8;
    const v = +o._velocidade || 0, dA = wrap((o.angulo || 0) - E.ang), dx = o.x - E.x, dz = o.y - E.y; E.ang = o.angulo || 0; E.x = o.x; E.y = o.y;
    const dist = Math.hypot(dx, dz) > 5 ? 0 : (Math.abs(v) > 0.01 ? v * dt : Math.sign(dx * Math.cos(E.ang) + dz * Math.sin(E.ang)) * Math.hypot(dx, dz));   /* teletransporte não gira */
    const ativo = ctrl || Math.abs(v) > 0.02 || Math.abs(dist) > 1e-4 || Math.abs(dA) > 1e-4 || E.lean !== 0;
    /* 1. pneus girando pela distância (sem patinar) */
    if (cfg.giro && Math.abs(dist) > 1e-6) E.R.forEach((r) => { if (r.eixo === 'z') r.giro.rotation.z -= dist / r.raio; else r.giro.rotation.x += dist / r.raio; });
    /* 2. esterço */
    const delta = cl(+o._direcao || 0, -0.7, 0.7);
    if (E.guidao) E.guidao.rotation.y = -delta * 0.55;
    else { const [dP, dN] = ackermann(delta, E.wb, E.bitola), s = cfg.tras ? -1 : 1; E.R.forEach((r) => { if (r.esterca) r.piv.rotation.y = -s * (r.z > 0 ? dP : dN); }); }
    if (!ativo && !E.assentar) return;
    E.assentar = false;
    /* 3. suspensão por roda (10 Hz; o dirigido a cada quadro) */
    const baseY = (o.piso || 0) * alt + (o.elevacao || 0);
    E.tAm -= dt;
    if (map && (ctrl || E.tAm <= 0)) {
      E.tAm = 0.1;
      const ca = Math.cos(E.ang), sa = Math.sin(E.ang), lim = baseY + 0.4;
      E.R.forEach((r) => { const h = pisoEm(map, o.x + r.x * ca - r.z * sa, o.y + r.x * sa + r.z * ca, lim); r.d = h == null ? 0 : cl(h - baseY, -0.06, 0.4); });
    }
    const fr = E.R.filter((r) => r.x > 0.01), tr = E.R.filter((r) => r.x <= 0.01), dir = E.R.filter((r) => r.z > 0.01), esq = E.R.filter((r) => r.z < -0.01);
    const med = (L) => L.length ? L.reduce((s, r) => s + r.d, 0) / L.length : 0, mx = (L, k) => L.length ? L.reduce((s, r) => s + r[k], 0) / L.length : 0;
    const hm = med(E.R), p = fr.length && tr.length ? Math.atan((med(fr) - med(tr)) / Math.max(0.3, mx(fr, 'x') - mx(tr, 'x'))) : 0;
    const rl = !cfg.moto && dir.length && esq.length ? -Math.atan((med(dir) - med(esq)) / Math.max(0.3, mx(dir, 'z') - mx(esq, 'z'))) : 0;
    const k = Math.min(1, dt * 14); E.h += (hm - E.h) * k; E.p += (p - E.p) * k; E.r += (rl - E.r) * k;
    /* arfagem pela aceleração (arranque levanta a frente, freada afunda) */
    const acc = (v - E.vAnt) / Math.max(dt, 1e-3); E.vAnt = v; E.ac += (cl(acc, -12, 12) - E.ac) * Math.min(1, dt * 5);
    E.R.forEach((r) => { const plano = E.h + Math.tan(E.p) * r.x - Math.tan(E.r) * r.z; r.piv.position.y = r.y0 + cl(r.d - plano, -0.05, Math.max(0.08, r.raio * 0.6)); });
    if (cfg.grupo) {
      /* 4. inclinação da moto na curva: tg φ = v·ω / g */
      if (cfg.moto) { const w = dA / Math.max(dt, 1e-3), alvo = Math.abs(v) > 0.5 ? cl(Math.atan(v * w / 9.81), -0.61, 0.61) : 0; E.lean += (alvo - E.lean) * Math.min(1, dt * 4); if (Math.abs(E.lean) < 1e-4 && !alvo) E.lean = 0; }
      if (g.rotation.order !== 'YXZ') g.rotation.order = 'YXZ';
      g.position.y = baseY + E.h;
      g.rotation.z = E.p + cl(E.ac * 0.004, -0.04, 0.04);
      g.rotation.x = cfg.moto ? E.lean : E.r;
      g.matrixWorldNeedsUpdate = true;
    }
  }

  /** carros: Ackermann nas dianteiras (o od-veiculos.js gira as duas iguais; aqui cada uma ganha o seu ângulo) */
  function ackermannCarros(eng) {
    if (!eng || !eng._odVeiculos) return;
    eng._odVeiculos.forEach((g) => {
      const V = g.userData.veiculo; if (!V || !V.pivos || V.pivos.length < 2) return; const o = V.obj, d = +o._direcao || 0;
      const zs = V.pivos.map((pv) => pv.position.z), b = Math.max(1, Math.max(...zs) - Math.min(...zs));
      const [dP, dN] = ackermann(d, V.wb316 || (V.wb316 = medirEntreEixos(V) || 2.5), b);
      V.pivos.forEach((pv) => { pv.rotation.y = -(pv.position.z > 0 ? dP : dN); });
    });
  }
  function medirEntreEixos(V) {
    const xs = []; (V.base || []).forEach((b) => xs.push(b.g.position.x)); if (xs.length < 2) return 0;
    return Math.max(0.5, Math.max(...xs) - Math.min(...xs));
  }

  /* ─────────── ofuscamento pelo farol alto ─────────── */
  function ofuscamento(view, eng, dt) {
    const cam = view && view._camera, map = view && view._map; if (!cam || !map || !eng) return;
    const ctrl = view._carroControlado; let forca = 0, ponto = null;
    const objs = window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(map, 'com-farol' + (window.ODDirigir ? 1 : 0), (t) => !!TIPOS[t] || /^(carro|onibus|maquina-obra|motocicleta|trator|barco|canoa|navio|empilhadeira)$/.test(t) || !!(window.ODDirigir && ODDirigir.DIRIGIVEIS[t])) : (map.objects || []);   /* [379ª] só os veículos (era o mapa inteiro, a cada quadro) */
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i]; if (!o || !o._farolAltoAceso || o === ctrl) continue;
      const a = o.angulo || 0, fx = Math.cos(a), fz = Math.sin(a), L = Math.max(+o.largura || 4, +o.profundidade || 1.8);
      const hx = o.x + fx * L / 2, hz = o.y + fz * L / 2, vx = cam.x - hx, vz = cam.z - hz, ao = vx * fx + vz * fz; if (ao < 1.5 || ao > 95) continue;
      const lat = Math.abs(-vx * fz + vz * fx), larg = ao * Math.tan(0.16) + 1.2; if (lat > larg) continue;
      /* a câmera precisa estar olhando para o farol */
      const yaw = cam.yaw || 0, cfx = -Math.sin(yaw), cfz = Math.cos(yaw), olha = -(cfx * vx + cfz * vz) / Math.hypot(vx, vz); if (olha < 0.55) continue;
      const f = (1 - ao / 95) * (1 - lat / larg) * Math.min(1, (olha - 0.55) / 0.3);
      if (f > forca) { forca = f; ponto = { x: hx, z: hz, y: (o.piso || 0) * ((map.alturaPiso) || 2.8) + (o.elevacao || 0) + 0.7 }; }
    }
    /* o jogador dirigindo com o farol alto e vindo alguém na contramão */
    if (ctrl && ctrl._farolAltoAceso && performance.now() - tAviso > 15000) {
      const a = ctrl.angulo || 0, fx = Math.cos(a), fz = Math.sin(a);
      const vem = objs.some((o) => { if (!o || o === ctrl || o.tipo !== 'carro' || !(Math.abs(+o._velocidade || 0) > 1)) return false; const vx = o.x - ctrl.x, vz = o.y - ctrl.y, ao = vx * fx + vz * fz; if (ao < 5 || ao > 80) return false; const oa = o.angulo || 0; return Math.cos(oa - a) < -0.7 && Math.abs(-vx * fz + vz * fx) < 9; });
      if (vem) { tAviso = performance.now(); try { Utils.toast('🔆 Farol alto com carro na contramão: ele fica ofuscado — L muda para o baixo.', { type: 'warn', duration: 3200 }); } catch (e) { /* ignora */ } }
    }
    const box = view._container && (view._container.querySelector('.view3d-wrap') || view._container); if (!box) return;
    if (!ofusc || !ofusc.isConnected) { ofusc = document.createElement('div'); ofusc.className = 'v3d-ofuscamento316'; ofusc.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:40;opacity:0;mix-blend-mode:screen;transition:opacity .12s;display:none'; box.appendChild(ofusc); }   /* [379ª] sem farol contra a câmera, fora da página: a mistura "screen" obrigava o navegador a compor a tela inteira do 3D à parte, em todos os quadros, mesmo com opacidade 0 (1 a 2 ms por quadro sem placa de vídeo) */
    let px = 50, py = 50;
    if (ponto && eng.camera3 && eng.THREE) { const p = new eng.THREE.Vector3(ponto.x, ponto.y, ponto.z).project(eng.camera3); px = cl((p.x + 1) * 50, -20, 120); py = cl((1 - p.y) * 50, -20, 120); }
    /* [374ª A] escrevia data-v e a opacidade a CADA quadro mesmo sem farol nenhum (0.000 → 0.000): cada escrita acordava os ~10 vigias de
       mudanças da página e invalidava o estilo — com uma janela grande aberta, ~45 % do tempo da página ia em recalcular estilos. Agora o
       valor fica numa variável e o DOM só é tocado quando muda de verdade. */
    const atual = ofusc._v374 || 0, alvo = cl(forca * 1.15, 0, 0.95);
    let nv = atual + (alvo - atual) * Math.min(1, dt * 8); if (nv < 0.005 && alvo === 0) nv = 0;
    if (nv === atual && nv === 0) return;
    ofusc._v374 = nv; const op = nv < 0.01 ? '0' : nv.toFixed(3); if (ofusc._op374 !== op) { ofusc._op374 = op; ofusc.style.opacity = op; const dp = op === '0' ? 'none' : ''; if (ofusc.style.display !== dp) ofusc.style.display = dp; }
    if (nv >= 0.01) ofusc.style.background = 'radial-gradient(circle at ' + px.toFixed(1) + '% ' + py.toFixed(1) + '%, rgba(255,255,245,1) 0%, rgba(255,250,225,.85) ' + (6 + nv * 10).toFixed(1) + '%, rgba(255,245,210,.35) ' + (18 + nv * 22).toFixed(1) + '%, rgba(255,240,200,0) ' + (45 + nv * 30).toFixed(1) + '%)';
  }

  function quadro(dt, view) {
    const eng = view && view._engine; if (!eng || !eng._group || !eng.THREE) return;
    dt = Math.min(0.1, dt || 0.016);
    const ctrl = view._carroControlado;
    /* acha (a cada 1 s) os grupos 3D dos veículos tratados aqui */
    tScan -= dt;
    if (tScan <= 0) {
      tScan = 1;
      const vistos = new Set();
      if (!(window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, RE_TIPOS))) eng._group.children.forEach((g) => {
        const o = g.userData && g.userData.objRef; if (!o || !TIPOS[o.tipo]) return; vistos.add(o.id);
        const E = ESTADO.get(o.id); if (E && E.g === g) return;
        try { const N = montar(g, o, TIPOS[o.tipo], eng.THREE); if (N) { N.assentar = true; ESTADO.set(o.id, N); } } catch (e) { console.warn('[316ª] rodas', e); }
      });
      /* ônibus: o grupo é o do sistema dos ônibus (sem objRef) */
      try { if (window.ODOnibus && ODOnibus.onibus) ODOnibus.onibus.forEach((B, id) => { if (!B || !B.g || !B.o) return; vistos.add(id); const E = ESTADO.get(id); if (E && E.g === B.g) return; const N = montar(B.g, B.o, TIPOS.onibus, eng.THREE); if (N) ESTADO.set(id, N); }); } catch (e) { /* ignora */ }
      ESTADO.forEach((E, id) => { if (!vistos.has(id) || !E.g.parent) ESTADO.delete(id); });
    }
    ESTADO.forEach((E) => { if (!E.g.parent) return; try { quadroVeiculo(E, dt, view, ctrl === E.o); } catch (e) { /* nunca derruba o laço */ } });
    try { ackermannCarros(eng); } catch (e) { /* ignora */ }
    try { ofuscamento(view, eng, dt); } catch (e) { /* ignora */ }
  }
  (function ligar() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligar, 500); return; } if (E._rodas316) return; E._rodas316 = true;
    E.porQuadro.push(quadro);
  })();
  window.VeiculosRodas = { TIPOS, ESTADO, ackermann, montar, quadro };
})();
