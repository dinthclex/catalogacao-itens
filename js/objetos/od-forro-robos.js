/* =====================================================================================================================
 * js/objetos/od-forro-robos.js — [220ª rodada, 09/10/2026] TETO MODULAR REMOVÍVEL (ForroModular / ModularCeilingSystem) + ROBÔS OPERÁRIOS.
 *
 * Pedidos: "Tetos modulares e robôs operários" + '2 prompt-IA divisórias de escritório.txt' (forro de isopor/EPS de 120 × 49 cm por placa,
 * perfil T, placas em InstancedMesh, equipamentos embutidos, placas removíveis com o instanceId, robôs de manutenção que empurram a placa
 * para cima para reparar o entreforro, teto no parser ASCII) e a foto 'Teto-modular' (placas longas brancas, perfis bege entre elas,
 * trilho metálico atravessando, caixa de som redonda e luminárias).
 *
 * forro-modular (Objetos › Estrutura): um retângulo de forro (Largura × Profundidade do objeto, Elevação = altura do forro).
 *   • placas 120 × 49 × 2 cm (EPS fosco, roughness 0,9) numa ÚNICA THREE.InstancedMesh — as das bordas são cortadas (escala da instância);
 *   • perfis T: abas de 24 mm (bege, como na foto) ao longo do lado comprido a cada 49 cm e travessas a cada 120 cm (pesquisa seção 33:
 *     perfis T clicados 24 × 32 mm, travessas de 625/1250 mm) + cantoneira no perímetro; tudo mesclado numa malha por material;
 *   • entreforro ilustrativo (opcional): duto flexível do ar-condicionado e eletrocalha correndo por cima das placas;
 *   • EMBUTIDOS: luminárias (e cassete de ar) postas na altura do forro tomam o lugar das placas que cobrem (≥ 40 % da placa) — continuam
 *     objetos de verdade, então seguem ligadas ao grafo elétrico/disjuntores; caixa de som, sensor de presença e detector de fumaça ficam
 *     ancorados na grelha (a placa continua);
 *   • estados por placa: obj.forro.removidas = [índices] (índice = linha × colunas + coluna). Duplo clique numa placa no Ver em 3D (raio →
 *     instanceId) ou "Remover/repor placa" no painel: a placa sobe, desliza por cima da vizinha e o vão fica aberto para ver o entreforro;
 *   • "Ajustar ao cômodo": estica o forro até as paredes em volta; "Embutir luminárias": leva as luminárias de dentro do forro para a altura dele.
 * robo-operario (Objetos › Automação e Robótica): base de recarga + robô de manutenção com mastro telescópico. A cada "intervalo" (ou com
 *   "Gerar chamado agora") ele detecta uma pane no entreforro do forro mais perto (mesmo andar), anda até a placa por um caminho que desvia
 *   das paredes (A* numa grade de 30 cm; portas contam como passagem), estica o mastro, EMPURRA A PLACA PARA CIMA (animação com easing,
 *   sem bibliotecas), faz o reparo (faísca/luz), devolve a placa, recolhe o mastro e volta para a base.
 * ASCII: "teto modular_isopor_120x49" no bloco → forro ajustado às paredes do bloco (js/divisorias.js chama ForroModular.doASCII).
 * Também aqui: luminária de embutir 120 × 49 (uma placa), caixa de som redonda de teto (a da foto) e detector de fumaça.
 * LIMITAÇÕES: o robô não abre portas fechadas (atravessa o vão) nem desvia de pessoas/robôs; o "bake" do forro é o próprio InstancedMesh +
 *   perfis mesclados (a fusão dos prédios não mexe nele porque as placas precisam continuar endereçáveis).
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);   /* easeInOutQuad (no lugar do Tween.js — sem dependências) */
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };
  const mapaAtivo = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;

  // ═══════════════════════════════════════════ FORRO ═══════════════════════════════════════════
  const MODELOS_FORRO = {
    isopor_120x49: { rotulo: 'Forro modular de isopor (EPS) — placas 120 × 49 cm, perfil T', pl: 1.20, pw: 0.49 },
    isopor_125x625: { rotulo: 'Forro modular de isopor (EPS) — placas 125 × 62,5 cm, perfil T 24 mm', pl: 1.25, pw: 0.625 },
    mineral_625: { rotulo: 'Forro mineral removível — placas 62,5 × 62,5 cm, perfil T 24 mm', pl: 0.625, pw: 0.625, mineral: true },
  };
  /* [330ª] novos campos: modulo [comprimento, largura] em m ENTRE EIXOS dos perfis (null = o do modelo), divisaoIgual (ajusta o módulo para
     dividir o vão por igual quando a diferença é pequena), folgaPlaca (o módulo menos a placa), entreforro true|'ilustrativo'|'tirantes'|
     false, trilho (o trilho metálico aparente por baixo — agora desligado: a suspensão é só por cima) */
  const cfgForro = (o) => Object.assign({ removidas: [], entreforro: true, girado: false, modulo: null, divisaoIgual: true, folgaPlaca: 0.01, trilho: false }, o.forro || {});
  const tipoEntre = (f, obj) => (f.entreforro === true || f.entreforro === 'ilustrativo') ? 'ilustrativo' : f.entreforro === 'tirantes' ? 'tirantes' : (f.entreforro === undefined && obj && +obj.altura > 0.1) ? 'tirantes' : 'nenhum';   /* [348ª] altura de entreforro sem escolha feita: mostra a suspensão */
  const moduloDe = (f, m) => { const L = Array.isArray(f.modulo) && +f.modulo[0] > 0.05 ? +f.modulo[0] : m.pl, Lw = Array.isArray(f.modulo) && +f.modulo[1] > 0.05 ? +f.modulo[1] : m.pw; return [L, Lw]; };
  /** Grade de placas do objeto (coordenadas locais: x = largura, z = profundidade, origem no centro). */
  function gradeDe(obj, m, W, D) {
    /* [330ª] "O forro que é 120cm x 49cm foi de uma medida que fiz de uma sala que tinha 7 (343,5cm aproximadamente) x 4 forros (480cm). [...]
       ao colocar um forro com múltiplos desses valores (49cm e 120cm) não dá os valores reais. A placa em si acaba sendo menor, os valores
       são das distâncias entre os pontos médios entre uma haste e outra." — o módulo é ENTRE EIXOS dos perfis (a placa é o módulo menos a
       folga, ver matrizPlaca). Com "dividir por igual" (padrão), se o vão dá um número quase inteiro de módulos (até 12 % de um módulo de
       diferença), o módulo se ajusta para dividir o vão por igual: 343,5 cm / 49 = 7,01 → 7 módulos de 49,07 cm (antes: 8, o último com
       meio centímetro). Fora disso, a última fileira é cortada (como na obra). */
    const f = cfgForro(obj), md = moduloDe(f, m); let pl = f.girado ? md[1] : md[0], pw = f.girado ? md[0] : md[1];
    const divide = (V, mod) => { const n = Math.max(1, Math.round(V / mod)); return (f.divisaoIgual !== false && Math.abs(V - n * mod) <= 0.12 * mod) ? [n, V / n] : [Math.max(1, Math.ceil(V / mod - 1e-6)), mod]; };
    const dx = divide(W, pl), dz = divide(D, pw); pl = dx[1]; pw = dz[1];
    const nx = dx[0], nz = dz[0], placas = [];
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x0 = -W / 2 + ix * pl, x1 = Math.min(W / 2, x0 + pl), z0 = -D / 2 + iz * pw, z1 = Math.min(D / 2, z0 + pw);
      placas.push({ i: iz * nx + ix, ix, iz, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
    }
    return { pl, pw, nx, nz, placas };
  }
  /** Índices das placas tomadas por luminárias/cassetes na altura do forro (≥ 40 % da área da placa). */
  function embutidas(map, obj, grade, yForro) {
    const out = new Set(); if (!map) return out;
    const a = obj.angulo || 0, cs = Math.cos(a), sn = Math.sin(a);
    (map.objects || []).forEach((o) => {
      if (o === obj || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, obj) : (o.piso || 0) === (obj.piso || 0))) return;   /* [378ª] andar de verdade */
      const ehLum = o.tipo === 'luminaria' || (o.tipo === 'ar-condicionado' && /cassete/.test(o.modelo || '')); if (!ehLum) return;
      if (Math.abs((+o.elevacao || 0) - yForro) > 0.45) return;
      const W = +o.largura || 0.6, D = +o.profundidade || 0.6, b = o.angulo || 0;
      /* cantos da luminária no local do forro (aproximado pela caixa alinhada) */
      const dx = o.x - obj.x, dz = o.y - obj.y, lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs, rel = b - a, cr = Math.abs(Math.cos(rel)), sr = Math.abs(Math.sin(rel));
      const hw = (W * cr + D * sr) / 2, hd = (W * sr + D * cr) / 2;
      grade.placas.forEach((p) => {
        const ox = Math.max(0, Math.min(lx + hw, p.cx + p.w / 2) - Math.max(lx - hw, p.cx - p.w / 2)), oz = Math.max(0, Math.min(lz + hd, p.cz + p.d / 2) - Math.max(lz - hd, p.cz - p.d / 2));
        if (ox * oz >= 0.4 * p.w * p.d) out.add(p.i);
      });
    });
    return out;
  }
  /** [330ª] altura (m, a partir da base do forro) do teto/laje em cima: o objeto de teto/laje/piso mais baixo acima do forro que cobre o centro
     dele; sem nenhum, o teto do andar (Configurações 2D › altura do andar, 2,8 m por padrão). */
  function alturaDoTeto(map, obj) {
    /* [348ª] "A altura do forro acaba não surtindo efeito, deve fazer." — Altura maior que 10 cm = altura do ENTREFORRO (das placas até o teto/
       laje: o comprimento dos arames e da suspensão); até 10 cm continua sendo a espessura da placa (padrão 4 cm). */
    if (+obj.altura > 0.1) return +obj.altura;
    const aP = +(map && map.alturaPiso) || +((window.MapConfig && MapConfig._cache && MapConfig._cache.alturaAndarM)) || 2.8, piso = obj.piso || 0;
    const base = piso * aP + (+obj.elevacao || 0), topoForro = base + 0.05; let melhor = (piso + 1) * aP;
    ((map && map.objects) || []).forEach((q) => {
      if (!q || q === obj || !/^(teto|teto-modular|teto-gesso|laje|piso|piso-custom)$/.test(q.tipo || '')) return;
      const yq = (q.piso || 0) * aP + (+q.elevacao || 0); if (!(yq > topoForro) || yq >= melhor) return;
      const a = q.angulo || 0, dx = obj.x - q.x, dz = obj.y - q.y, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a);
      if (Math.abs(lx) > (+q.largura || 1) / 2 || Math.abs(lz) > (+q.profundidade || 1) / 2) return;
      melhor = yq;
    });
    return melhor - base;
  }
  /** [330ª] seção do perfil de alumínio (T invertido com SULCO central na face de baixo — "efeito linha de sombra"), no plano XY:
     x = através do perfil, y = para cima; aba de baixo tf × et com o sulco g × gd, alma de 4 mm até ha e o bulbo de cima. */
  function secaoAluminio(T, tf, et, ha) {
    const g = 0.006, gd = 0.0028, a = 0.002, bb = 0.0045, bh = 0.007, P = [[-tf / 2, 0], [-g / 2, 0], [-g / 2, gd], [g / 2, gd], [g / 2, 0], [tf / 2, 0], [tf / 2, et], [a, et], [a, et + ha], [bb, et + ha], [bb, et + ha + bh], [-bb, et + ha + bh], [-bb, et + ha], [-a, et + ha], [-a, et], [-tf / 2, et]];
    return new T.Shape(P.map(([x, y]) => new T.Vector2(x, y)));
  }
  function construirForro(P, c) {
    const { K, W, D, obj, m, T } = c, f = cfgForro(obj), G = gradeDe(obj, m, W, D), ent = tipoEntre(f, obj);
    const aba = K.pintado(m.mineral ? 0xeeeeea : 0xd8c690), tf = 0.024, et = 0.004, ha = 0.03;
    /* [330ª] "Na direção leste-oeste (dimensão de medida menor), ficam as hastes de alumínio (onde se prendem os arames pelo parte de cima do
       forro. Uma sistemática de tirantes). Na direção norte-sul (dimensão de medida maior), é o PVC. O perfil de alumínio tem uma
       reentrância (sulco central) na parte de baixo." — os perfis paralelos ao lado MENOR do módulo (a cada módulo maior) são de ALUMÍNIO
       (T invertido extrudado, com o sulco central embaixo; metal 0,8 / rugosidade 0,3) e levam os arames; os paralelos ao lado MAIOR (a
       cada módulo menor) são de PVC (T branco, aba lisa), 0,5 mm acima, passando por cima das abas de alumínio nos cruzamentos. */
    const alu = K.metal(m.mineral ? 0xe3e1d8 : 0xd9d6cb, 0.3), pvc = K.plastico(0xf2f1ec, 0.55);
    const aluEmX = G.pl >= G.pw;   /* módulo maior ao longo de x → os perfis de alumínio correm em z (a cada pl) */
    const sec = secaoAluminio(T, tf, et, ha), nAlu = aluEmX ? G.nx : G.nz, passoAlu = aluEmX ? G.pl : G.pw, compAlu = aluEmX ? D : W;
    const posAlu = []; for (let k = 1; k < nAlu; k++) posAlu.push((aluEmX ? -W / 2 : -D / 2) + k * passoAlu);
    posAlu.forEach((v) => {
      const g = new T.ExtrudeGeometry(sec, { depth: compAlu, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -compAlu / 2);
      if (aluEmX) P.add(g, alu, v, 0, 0); else P.add(g, alu, 0, 0, v, { ry: Math.PI / 2 });
    });
    const nPvc = aluEmX ? G.nz : G.nx, passoPvc = aluEmX ? G.pw : G.pl, compPvc = aluEmX ? W : D;
    for (let k = 1; k < nPvc; k++) {
      const v = (aluEmX ? -D / 2 : -W / 2) + k * passoPvc;
      if (aluEmX) { P.caixa(compPvc, et, tf, 0, et / 2 + 0.0005, v, pvc); P.caixa(compPvc, 0.016, 0.003, 0, et + 0.008, v, pvc); }
      else { P.caixa(tf, et, compPvc, v, et / 2 + 0.0005, 0, pvc); P.caixa(0.003, 0.016, compPvc, v, et + 0.008, 0, pvc); }
    }
    /* cantoneira do perímetro (L 25 × 25), onde as placas da borda se apoiam */
    [[-1, 0], [1, 0]].forEach(([s]) => P.caixa(0.025, 0.025, D, s * (W / 2 + 0.0125), 0.0125, 0, aba));
    [[0, -1], [0, 1]].forEach(([, s]) => P.caixa(W, 0.025, 0.025, 0, 0.0125, s * (D / 2 + 0.0125), aba));
    /* [330ª] "Fiz um teste, coloquei um forro com 43,2m x 16,66m e surgiu um haste de metal embaixo do forro. Isso não deve acontecer. A
       sistemática de suspensão é só por cima." — era o trilho metálico aparente da foto (para a caixa de som), sempre por baixo das placas:
       agora só com a opção "Trilho aparente" ligada. */
    if (f.trilho === true) P.caixa(0.035, 0.02, D, -W / 2 + Math.min(W * 0.3, 1.2), -0.01, 0, K.metal(0xa7abb0, 0.4));
    if (ent === 'nenhum') return;
    /* [330ª] SUSPENSÃO (tirantes): em cada perfil de alumínio, presilhas na alma a cada ≤ 1,2 m (a 30 cm das pontas) e o arame galvanizado
       (Ø 2,1 mm) subindo na vertical até o teto/laje de cima — sem teto, até o teto do andar (altura do andar das Configurações 2D) —, onde
       fica o chumbador. Um único material para todos: cabe tudo numa malha só. */
    const hT = alturaDoTeto(c.engine && c.engine.mapData, obj), yAlma = et + ha + 0.007;
    if (hT > yAlma + 0.05) {
      const arame = K.metal(0x8d9196, 0.45), presilha = K.metal(0xb4b8bd, 0.35), L = hT - yAlma - 0.012;
      posAlu.forEach((v) => {
        const n = Math.max(1, Math.ceil((compAlu - 0.6) / 1.2)), passo = (compAlu - 0.6) / Math.max(1, n);
        for (let k = 0; k <= n; k++) {
          const u = -compAlu / 2 + 0.3 + k * passo, x = aluEmX ? v : u, z = aluEmX ? u : v;
          P.caixa(aluEmX ? 0.012 : 0.02, 0.02, aluEmX ? 0.02 : 0.012, x, et + ha - 0.004, z, presilha);   /* presilha no furo da alma */
          P.add(new T.CylinderGeometry(0.00105, 0.00105, L, 4, 1, true), arame, x, yAlma + 0.012 + L / 2, z);   /* arame */
          P.caixa(0.03, 0.004, 0.03, x, hT - 0.002, z, presilha);   /* chumbador no teto */
        }
      });
    }
    if (ent === 'ilustrativo') {   /* entreforro ilustrativo (como antes): duto flexível do ar e eletrocalha, 30–45 cm acima das placas */
      const yD = Math.min(0.36, hT - 0.13), yE = Math.min(0.42, hT - 0.04);   /* cabem entre as placas e o teto */
      if (yD > 0.14) P.cilDeitado(0.12, Math.max(0.3, W - 0.4), 'x', 0, yD, -D * 0.18, K.metal(0xc7cbd0, 0.35));
      if (yE > 0.06) P.caixa(0.3, 0.06, Math.max(0.3, D - 0.4), W * 0.22, yE, 0, K.metal(0x9aa0a6, 0.4));
      if (hT > 0.5) for (let z = -D / 2 + 0.6; z < D / 2 - 0.4; z += 1.0) P.cil(0.005, 0.005, hT - 0.45, W * 0.22, 0.45 + (hT - 0.45) / 2, z, K.metal(0x707479));   /* tirantes da eletrocalha até o teto */
    }
  }
  /** Matrizes das placas (InstancedMesh): normal / removida (levantada e deslizada por cima da vizinha) / embutida (escala 0). */
  function matrizPlaca(T, rt, p, estado, k) {
    const M = new T.Matrix4(), q = new T.Quaternion(), e = rt.esp, ySub = 0.006 + e / 2;
    let x = p.cx, y = ySub, z = p.cz;
    if (estado === 'emb') return M.compose(new T.Vector3(x, y, z), q, new T.Vector3(1e-4, 1e-4, 1e-4));
    if (k > 0) {   /* 0 → fechada; 1 → aberta: sobe 6 cm (0–0,35), desliza 1 placa (0,35–0,8), pousa em cima da vizinha (0,8–1) */
      const viz = p.cz + rt.pw <= rt.D / 2 + 1e-6 ? 1 : -1, sobe = 0.06 + e;
      const k1 = ease(cl(k / 0.35, 0, 1)), k2 = ease(cl((k - 0.35) / 0.45, 0, 1)), k3 = ease(cl((k - 0.8) / 0.2, 0, 1));
      y = ySub + sobe * k1 - (sobe - e - 0.002) * k3; z = p.cz + viz * rt.pw * k2;
    }
    const fo = Math.max(0, Math.min(0.05, +rt.folga || 0.01));   /* [330ª] a placa é o módulo menos a folga (1 cm: assenta 7 mm em cada aba de 24 mm) */
    return M.compose(new T.Vector3(x, y, z), q, new T.Vector3(Math.max(0.02, p.w - fo), e, Math.max(0.02, p.d - fo)));
  }
  const _forros = new Map();   /* obj.id → rt (runtime de cada forro montado) */
  function depoisForro(g, c) {
    const antigo = _forros.get(c.obj.id); if (antigo && antigo.inst && antigo.inst.parent && antigo.inst.parent !== g) { /* cena refeita: o grupo antigo já foi descartado */ }
    const T = c.T, f = cfgForro(c.obj), G = gradeDe(c.obj, c.m, c.W, c.D), map = c.engine.mapData;
    const yForro = +c.obj.elevacao || 0, emb = embutidas(map, c.obj, G, yForro), rem = new Set((f.removidas || []).map(Number));
    const mat = c.wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: c.m.mineral ? 0xf4f3ef : 0xf3f2ec, roughness: 0.9, metalness: 0, emissive: 0x3c3b38 });   /* emissivo leve: a face de baixo, sem luz direta, continua branca como o isopor */
    const inst = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, G.placas.length);
    const rt = { obj: c.obj, g, inst, placas: G.placas, nx: G.nx, nz: G.nz, pl: G.pl, pw: G.pw, W: c.W, D: c.D, esp: 0.02, folga: +f.folgaPlaca >= 0 ? +f.folgaPlaca : 0.01, emb, k: new Float32Array(G.placas.length), anim: new Map(), eng: c.engine, yForro };
    G.placas.forEach((p) => { const r = rem.has(p.i) && !emb.has(p.i); rt.k[p.i] = r ? 1 : 0; inst.setMatrixAt(p.i, matrizPlaca(T, rt, p, emb.has(p.i) ? 'emb' : 'n', rt.k[p.i])); });
    inst.instanceMatrix.needsUpdate = true; inst.userData.forroPlacas = true; inst.castShadow = false; inst.receiveShadow = true;
    if (inst.computeBoundingSphere) inst.computeBoundingSphere();
    g.add(inst);
    _forros.set(c.obj.id, rt);
  }
  /** Anima a placa i do forro (aberta = true → levanta e desliza). dur em s. */
  function placa(rt, i, aberta, dur) {
    if (!rt || rt.emb.has(i) || !rt.placas[i]) return false;
    rt.anim.set(i, { de: rt.k[i], para: aberta ? 1 : 0, t: 0, dur: dur || 0.9 }); return true;
  }
  function quadroForros(dt) {
    _forros.forEach((rt, id) => {
      if (!rt.inst.parent || !rt.g.parent) { _forros.delete(id); return; }
      if (!rt.anim.size) return;
      const T = rt.eng.THREE;
      rt.anim.forEach((a, i) => { a.t += dt; const u = cl(a.t / a.dur, 0, 1); rt.k[i] = a.de + (a.para - a.de) * u; rt.inst.setMatrixAt(i, matrizPlaca(T, rt, rt.placas[i], 'n', rt.k[i])); if (u >= 1) rt.anim.delete(i); });
      rt.inst.instanceMatrix.needsUpdate = true;
    });
  }
  /** Grava a lista de placas removidas em todas as cópias abertas do mapa (sem refazer a malha: a animação já mostra). */
  function gravarRemovidas(rt) {
    const lista = []; rt.k.forEach((v, i) => { if (v > 0.5 && !rt.emb.has(i)) lista.push(i); });
    const id = rt.obj.id;
    [window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData, window.MapView && MapView._map].filter(Boolean).forEach((m) => (m.objects || []).forEach((o) => { if (o.id === id) o.forro = Object.assign({}, o.forro || {}, { removidas: lista.slice() }); }));
    try { const m = mapaAtivo(); if (m && window.DB) DB.saveMap(m); } catch (e) { /* ignora */ }
  }
  function alternarPlaca(rt, i) {
    const aberta = rt.k[i] < 0.5; if (!placa(rt, i, aberta)) return false;
    setTimeout(() => gravarRemovidas(rt), 950);
    toast(aberta ? '🔲 Placa ' + (i + 1) + ' removida — dá para ver o entreforro (duplo clique de novo repõe)' : '⬜ Placa ' + (i + 1) + ' reposta');
    return true;
  }
  /** Placa sob a mira (raio central): { rt, i, t } */
  function placaNaMira(view) {
    const eng = view && view._engine; if (!eng || !_forros.size) return null;
    const ray = eng.centerRay(view._camera), T = eng.THREE, rc = new T.Raycaster(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize(), 0.05, 12);
    let melhor = null;
    _forros.forEach((rt) => { if (!rt.inst.parent) return; const h = rc.intersectObject(rt.inst, false)[0]; if (h && h.instanceId != null && (!melhor || h.distance < melhor.t)) melhor = { rt, i: h.instanceId, t: h.distance }; });
    return melhor;
  }
  (function ganchoClique() {
    const V = window.View3D; if (!V) { document.addEventListener('DOMContentLoaded', ganchoClique); return; } if (V._forroClique) return;
    V._forroClique = true; const d0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) {
      if (evento === 'DoubleClick') { try { const h = placaNaMira(this); if (h) { const g = this._engine.raycastMira ? this._engine.raycastMira(this._engine.centerRay(this._camera).origin, this._engine.centerRay(this._camera).dir) : null; if (!g || g.t >= h.t - 0.05 || (g.ref && g.ref.id === h.rt.obj.id)) { if (alternarPlaca(h.rt, h.i)) return; } } } catch (e) { console.warn('[Forro] clique', e); } }
      return d0.apply(this, arguments);
    };
  })();

  /** Estica o forro até as paredes em volta do centro (raios nas 4 direções, mesmo andar). */
  function ajustarAoComodo(map, obj) {
    const walls = (map.walls || []).filter((w) => (w.piso || 0) === andarR(obj)), a = obj.angulo || 0, ux = [Math.cos(a), Math.sin(a)], uz = [-Math.sin(a), Math.cos(a)];
    const raio = (dx, dz) => { let best = 30; walls.forEach((w) => { const ex = w.x2 - w.x1, ez = w.y2 - w.y1, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return; const t = ((w.x1 - obj.x) * ez - (w.y1 - obj.y) * ex) / den, s = ((w.x1 - obj.x) * dz - (w.y1 - obj.y) * dx) / den; if (t > 0.05 && s >= -0.001 && s <= 1.001) best = Math.min(best, t - (w.espessura || 0.12) / 2); }); return best; };
    const xp = raio(ux[0], ux[1]), xn = raio(-ux[0], -ux[1]), zp = raio(uz[0], uz[1]), zn = raio(-uz[0], -uz[1]);
    if (xp >= 30 || xn >= 30 || zp >= 30 || zn >= 30) return null;
    const W = xp + xn, D = zp + zn, cx = obj.x + ux[0] * (xp - xn) / 2 + uz[0] * (zp - zn) / 2, cz = obj.y + ux[1] * (xp - xn) / 2 + uz[1] * (zp - zn) / 2;
    return { x: cx, y: cz, largura: Math.max(0.5, W), profundidade: Math.max(0.5, D) };
  }
  function painelForro(obj) {
    const f = cfgForro(obj);
    return '<div class="map-panel-section"><div class="map-panel-section-title">▦ Forro modular</div>'
      + '<button type="button" class="btn secondary sm block" id="fm-ajustar" title="Estica o forro até as paredes em volta do centro dele">📐 Ajustar ao cômodo</button>'
      + '<button type="button" class="btn secondary sm block" id="fm-embutir" title="Leva as luminárias de dentro do forro para a altura dele: elas tomam o lugar das placas (continuam ligadas aos circuitos)">💡 Embutir luminárias</button>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="fm-girado" style="width:auto"' + (f.girado ? ' checked' : '') + '><span>Placas giradas 90°</span></label>'
      /* [330ª] "o entreforro deve ter mais tipos. Um dos tipos deve ser apenas arames que se prendem as partes de alumínio do forro e se ligam
         ao teto. [...] Mantenha otimizado e continuar opcional aparecer o entreforro. Deve ter como definir o tamanho das placas" */
      + (() => { const vg = (v) => String(+(v * 100).toFixed(2)).replace('.', ','), mm = ((OD.REG['forro-modular'] || {}).modelos || {})[OD.modeloDe(obj)] || { pl: 1.2, pw: 0.49 }, md = moduloDe(f, mm), fo = +f.folgaPlaca >= 0 ? +f.folgaPlaca : 0.01, cm = (v) => +(v * 100).toFixed(2), te = tipoEntre(f, obj);
          const G = gradeDe(obj, mm, +obj.largura || 4, +obj.profundidade || 4), real = 'Grade: ' + G.nx + ' × ' + G.nz + ' módulos de ' + vg(G.pl) + ' × ' + vg(G.pw) + ' cm entre eixos → placas de ' + vg(G.pl - fo) + ' × ' + vg(G.pw - fo) + ' cm';
          const num = (id, v, rot, tit, ex) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + v + '"' + (ex || ' min="5" max="300"') + '></label>';
          return '<label class="map-panel-field" title="O que aparece acima das placas"><span>Entreforro</span><select id="fm-entre-tipo">'
            + [['nenhum', 'Não mostrar'], ['tirantes', 'Só a suspensão (arames até o teto)'], ['ilustrativo', 'Suspensão + duto do ar e eletrocalha']].map(([k, r]) => '<option value="' + k + '"' + (k === te ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
            + '<div class="map-panel-section-title" style="margin-top:6px">▦ Módulo e placas</div>'
            /* [348ª] "deve ser possível defini-lo em quantidade de módulos, por exemplo 7 x 4, na seção '▦ Módulo e placas'. As medidas devem se ajustar." */
            + '<div class="map-panel-field" title="Quantos módulos em cada direção: a Largura e a Profundidade do forro passam a ser a quantidade × o módulo entre eixos"><span>Quantidade de módulos (largura × profundidade)</span><div style="display:flex;gap:4px;align-items:center"><input type="number" min="1" max="400" step="1" id="fm-qtd-x" value="' + G.nx + '" style="width:70px"> × <input type="number" min="1" max="400" step="1" id="fm-qtd-z" value="' + G.nz + '" style="width:70px"></div></div>'
            + num('fm-mod-c', cm(md[0]), 'Módulo — comprimento entre eixos (cm)', 'Distância entre os meios de dois perfis seguidos, no lado maior (ex.: 120). A placa é este valor menos a folga.')
            + num('fm-mod-l', cm(md[1]), 'Módulo — largura entre eixos (cm)', 'Distância entre os meios de dois perfis seguidos, no lado menor (ex.: 49).')
            + num('fm-pl-c', cm(md[0] - fo), 'Placa — comprimento (cm)', 'Tamanho real da placa (o módulo menos a folga): mudar aqui muda o módulo junto.')
            + num('fm-pl-l', cm(md[1] - fo), 'Placa — largura (cm)', 'Tamanho real da placa (o módulo menos a folga).')
            + num('fm-folga', cm(fo), 'Folga (módulo − placa, cm)', 'Perfil de 2,4 cm com a placa apoiada ~7 mm em cada aba: 1 cm.', ' min="0" max="5"')
            + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Se o vão dá quase um número inteiro de módulos (até 12 % de um módulo), o módulo se ajusta para dividir por igual (ex.: 343,5 cm com módulo de 49 → 7 de 49,07). Desligado: a última fileira é cortada."><input type="checkbox" id="fm-igual" style="width:auto"' + (f.divisaoIgual !== false ? ' checked' : '') + '><span>Dividir o vão por igual</span></label>'
            + '<div class="map-panel-hint" style="font-size:11px;color:var(--text-dim)" id="fm-grade-txt">' + real + '. Alumínio (com o sulco embaixo e os arames) paralelo ao lado menor do módulo; PVC paralelo ao lado maior.</div>'
            + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="O trilho metálico aparente por baixo das placas (da foto, onde se prende a caixa de som de teto). Desligado por padrão: a suspensão é só por cima."><input type="checkbox" id="fm-trilho" style="width:auto"' + (f.trilho === true ? ' checked' : '') + '><span>Trilho metálico aparente (embaixo)</span></label>';
        })()
      + '<div style="display:flex;gap:4px"><button type="button" class="btn secondary sm" id="fm-repor" style="flex:1" title="Repõe todas as placas removidas">⬜ Repor todas (' + (f.removidas || []).length + ')</button></div>'
      + '<div class="map-panel-hint" style="font-size:11.5px;color:var(--text-dim)">No Ver em 3D: duplo clique numa placa remove/repõe só ela.</div></div>';
  }
  function wireForro(panel, obj, ctx, salvar) {
    const q = (id) => panel.querySelector('#' + id);
    q('fm-ajustar') && q('fm-ajustar').addEventListener('click', () => { const m = ctx && ctx.map || mapaAtivo(); const r = m && ajustarAoComodo(m, obj); if (!r) { toast('Não achei paredes nos 4 lados do centro do forro (mesmo andar).'); return; } salvar(r); toast('📐 Forro ajustado: ' + r.largura.toFixed(2) + ' × ' + r.profundidade.toFixed(2) + ' m'); });
    q('fm-embutir') && q('fm-embutir').addEventListener('click', () => {
      const m = ctx && ctx.map || mapaAtivo(); if (!m) return; const a = obj.angulo || 0, cs = Math.cos(a), sn = Math.sin(a), W = +obj.largura || 4, D = +obj.profundidade || 4; let n = 0;
      const mf = (OD.REG['forro-modular'] || {}).modelos || {}, mm = mf[OD.modeloDe(obj)] || { pl: 1.2, pw: 0.49 }, G = gradeDe(obj, mm, W, D);
      (m.objects || []).forEach((o) => {
        if (o.tipo !== 'luminaria' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, obj) : (o.piso || 0) === (obj.piso || 0))) return; const dx = o.x - obj.x, dz = o.y - obj.y, lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs; if (Math.abs(lx) > W / 2 || Math.abs(lz) > D / 2) return;
        o.elevacao = +obj.elevacao || 2.6; o._odElevPadrao = false; n++;
        /* luminária do tamanho de uma placa (ou menor): centraliza na placa mais perto e alinha ao forro */
        if ((+o.largura || 0) <= G.pl + 0.02 && (+o.profundidade || 0) <= G.pw + 0.02 || (+o.largura || 0) <= G.pw + 0.02 && (+o.profundidade || 0) <= G.pl + 0.02) {
          let best = null; G.placas.forEach((p) => { const d = Math.hypot(p.cx - lx, p.cz - lz); if (!best || d < best.d) best = { p, d }; });
          if (best) { o.x = obj.x + best.p.cx * cs - best.p.cz * sn; o.y = obj.y + best.p.cx * sn + best.p.cz * cs; o.angulo = (obj.angulo || 0) + ((+o.largura || 0) > G.pw + 0.02 ? 0 : Math.PI / 2); }
        }
      });
      salvar({ forro: Object.assign({}, cfgForro(obj)) }); toast('💡 ' + n + ' luminária(s) levada(s) para a altura do forro');
    });
    q('fm-girado') && q('fm-girado').addEventListener('change', (e) => salvar({ forro: Object.assign({}, cfgForro(obj), { girado: e.target.checked, removidas: [] }) }));
    q('fm-entre-tipo') && q('fm-entre-tipo').addEventListener('change', (e) => { const v = e.target.value; salvar({ forro: Object.assign({}, cfgForro(obj), { entreforro: v === 'nenhum' ? false : v === 'ilustrativo' ? true : 'tirantes' }) }); });   /* [330ª] */
    /* [330ª] módulo / placa / folga: um campo muda o par (módulo = placa + folga) e a linha da grade; o campo em edição não é refeito */
    const mmF = () => ((OD.REG['forro-modular'] || {}).modelos || {})[OD.modeloDe(obj)] || { pl: 1.2, pw: 0.49 };
    const lerCm = (id) => { const el = q(id); const v = el ? parseFloat(String(el.value).replace(',', '.')) : NaN; return Number.isFinite(v) ? v / 100 : null; };
    const gravarMod = (ed) => {
      const f = cfgForro(obj), md = moduloDe(f, mmF()); let fo = +f.folgaPlaca >= 0 ? +f.folgaPlaca : 0.01, c0 = md[0], l0 = md[1];
      if (ed === 'fm-folga') { const v = lerCm('fm-folga'); if (v != null) fo = Math.max(0, Math.min(0.05, v)); }
      if (ed === 'fm-mod-c') { const v = lerCm('fm-mod-c'); if (v != null) c0 = v; } if (ed === 'fm-mod-l') { const v = lerCm('fm-mod-l'); if (v != null) l0 = v; }
      if (ed === 'fm-pl-c') { const v = lerCm('fm-pl-c'); if (v != null) c0 = v + fo; } if (ed === 'fm-pl-l') { const v = lerCm('fm-pl-l'); if (v != null) l0 = v + fo; }
      c0 = Math.max(0.1, Math.min(3, c0)); l0 = Math.max(0.1, Math.min(3, l0));
      const nf = Object.assign({}, f, { modulo: [+c0.toFixed(4), +l0.toFixed(4)], folgaPlaca: +fo.toFixed(4), removidas: [] }); obj.forro = nf; salvar({ forro: nf });
      const cm = (v) => +(v * 100).toFixed(2), vg = (v) => String(cm(v)).replace('.', ','), set = (id, v) => { const el = q(id); if (el && id !== ed && document.activeElement !== el) el.value = cm(v); };
      set('fm-mod-c', c0); set('fm-mod-l', l0); set('fm-pl-c', c0 - fo); set('fm-pl-l', l0 - fo); set('fm-folga', fo);
      const G = gradeDe(obj, mmF(), +obj.largura || 4, +obj.profundidade || 4), tx = q('fm-grade-txt'); if (tx) tx.textContent = 'Grade: ' + G.nx + ' × ' + G.nz + ' módulos de ' + vg(G.pl) + ' × ' + vg(G.pw) + ' cm entre eixos → placas de ' + vg(G.pl - fo) + ' × ' + vg(G.pw - fo) + ' cm. Alumínio (com o sulco embaixo e os arames) paralelo ao lado menor do módulo; PVC paralelo ao lado maior.';
    };
    ['fm-mod-c', 'fm-mod-l', 'fm-pl-c', 'fm-pl-l', 'fm-folga'].forEach((id) => q(id) && q(id).addEventListener('change', () => gravarMod(id)));
    /* [348ª] quantidade de módulos → Largura/Profundidade (= quantidade × módulo entre eixos, no lado de cada direção) */
    const gravarQtd = () => {
      const nx = Math.max(1, Math.round(+(q('fm-qtd-x') || {}).value || 1)), nz = Math.max(1, Math.round(+(q('fm-qtd-z') || {}).value || 1));
      const f = cfgForro(obj), md = moduloDe(f, mmF()), px = f.girado ? md[1] : md[0], pz = f.girado ? md[0] : md[1];
      const W = +(nx * px).toFixed(4), D = +(nz * pz).toFixed(4); obj.largura = W; obj.profundidade = D;
      salvar({ largura: W, profundidade: D, forro: Object.assign({}, f, { removidas: [] }) });
      const tx = q('fm-grade-txt'), vg = (v) => String(+(v * 100).toFixed(2)).replace('.', ','), fo = +f.folgaPlaca >= 0 ? +f.folgaPlaca : 0.01;
      if (tx) tx.textContent = 'Grade: ' + nx + ' × ' + nz + ' módulos de ' + vg(px) + ' × ' + vg(pz) + ' cm entre eixos → placas de ' + vg(px - fo) + ' × ' + vg(pz - fo) + ' cm (forro de ' + vg(W) + ' × ' + vg(D) + ' cm). Alumínio (com o sulco embaixo e os arames) paralelo ao lado menor do módulo; PVC paralelo ao lado maior.';
      ['largura', 'profundidade'].forEach((k) => { const el = panel.querySelector('#obj-' + k + ', [data-campo="' + k + '"]'); if (el && document.activeElement !== el) el.value = k === 'largura' ? W : D; });
    };
    ['fm-qtd-x', 'fm-qtd-z'].forEach((id) => q(id) && q(id).addEventListener('change', gravarQtd));
    q('fm-igual') && q('fm-igual').addEventListener('change', (e) => salvar({ forro: Object.assign({}, cfgForro(obj), { divisaoIgual: e.target.checked, removidas: [] }) }));
    q('fm-trilho') && q('fm-trilho').addEventListener('change', (e) => salvar({ forro: Object.assign({}, cfgForro(obj), { trilho: e.target.checked }) }));
    q('fm-repor') && q('fm-repor').addEventListener('click', () => salvar({ forro: Object.assign({}, cfgForro(obj), { removidas: [] }) }));
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('forro-modular', { rotulo: 'Forro modular removível (placas de isopor, perfil T)', categoria: 'estrutura', especial: true, perfil: { w: 4.8, d: 3.92, h: 0.04, y0: 2.6, color: 0xf1efe8 }, icone: '<rect x="3" y="5" width="18" height="14"/><path d="M3 9.7h18M3 14.3h18M9 5v14M15 5v14"/>', build: () => true });
  const fmModelos = {};
  Object.keys(MODELOS_FORRO).forEach((k) => { const mf = MODELOS_FORRO[k]; fmModelos[k] = { rotulo: mf.rotulo, info: 'Estique Largura × Profundidade até as paredes (ou "Ajustar ao cômodo"); Elevação = altura do forro', w: mf.pl * 4, d: mf.pw * 8, h: 0.04, y0: 2.6, pl: mf.pl, pw: mf.pw, mineral: !!mf.mineral, build: construirForro, depois: depoisForro }; });
  OD.registrar('forro-modular', { rotulo: 'Forro modular removível', padrao: 'isopor_120x49', semEmpilhar: true, naoApoio: true, painelExtra: painelForro, wireExtra: wireForro, modelos: fmModelos });

  /* [330ª] "O objeto deve se comportar bem na visualização ortogonal de topo (2D), exibindo apenas as linhas do grid clássico de forro" — no
     mapa 2D o forro mostra a grade (perfis de alumínio mais marcados, os de PVC mais finos) no lugar do ícone; só as linhas que cruzam a
     tela são traçadas e, com o módulo menor que 4 px na tela, só o contorno. */
  (function ganchoForro2D() {
    const OT = window.ObjectTypes; if (!OT || !OT.tryDraw2D) { setTimeout(ganchoForro2D, 400); return; } if (OT._forro330) return; OT._forro330 = true;
    const orig = OT.tryDraw2D.bind(OT);
    OT.tryDraw2D = function (renderer, ctx, obj, iconBoxPx, strokeColor, strokeW) {
      if (!obj || obj.tipo !== 'forro-modular') return orig(renderer, ctx, obj, iconBoxPx, strokeColor, strokeW);
      try {
        const z = (renderer && renderer.view && renderer.view.zoom) || 1, W = +obj.largura || 4, D = +obj.profundidade || 4, mm = ((OD.REG['forro-modular'] || {}).modelos || {})[OD.modeloDe(obj)] || { pl: 1.2, pw: 0.49 }, G = gradeDe(obj, mm, W, D);
        const aluEmX = G.pl >= G.pw;
        ctx.save(); ctx.setLineDash([]);
        /* [332ª] "Detalhe mais o desenho vetorial (2D) das portas e do forro, as partes que ficam fora da área de seleção também [...] as
           hastes de contorno dos forros" — a cantoneira do perímetro (L 25 × 25 mm), que fica FORA do retângulo do forro, desenhada em
           escala (faixa de 2,5 cm em volta) */
        { const c = Math.max(1, 0.025 * z); ctx.fillStyle = 'rgba(216,198,144,.85)'; ctx.fillRect(-W / 2 * z - c, -D / 2 * z - c, W * z + 2 * c, c); ctx.fillRect(-W / 2 * z - c, D / 2 * z, W * z + 2 * c, c); ctx.fillRect(-W / 2 * z - c, -D / 2 * z, c, D * z); ctx.fillRect(W / 2 * z, -D / 2 * z, c, D * z); ctx.strokeStyle = 'rgba(92,96,104,.8)'; ctx.lineWidth = 1; ctx.strokeRect(-W / 2 * z - c, -D / 2 * z - c, W * z + 2 * c, D * z + 2 * c); }
        if (Math.min(G.pl, G.pw) * z < 4) { ctx.restore(); return true; }
        const linhas = (n, passo, emX, cor, lw) => { ctx.strokeStyle = cor; ctx.lineWidth = lw; ctx.beginPath(); for (let k = 1; k < n; k++) { const v = ((emX ? -W / 2 : -D / 2) + k * passo) * z; if (emX) { ctx.moveTo(v, -D / 2 * z); ctx.lineTo(v, D / 2 * z); } else { ctx.moveTo(-W / 2 * z, v); ctx.lineTo(W / 2 * z, v); } } ctx.stroke(); };
        linhas(aluEmX ? G.nz : G.nx, aluEmX ? G.pw : G.pl, !aluEmX, 'rgba(120,116,104,.55)', 1);   /* PVC */
        linhas(aluEmX ? G.nx : G.nz, aluEmX ? G.pl : G.pw, aluEmX, 'rgba(92,96,104,.9)', Math.max(1.2, Math.min(3, 0.024 * z)));   /* alumínio */
        ctx.restore();
      } catch (e) { /* ignora */ }
      return true;
    };
  })();
  /** ASCII: "teto modular_isopor_120x49" num bloco → forro do tamanho das paredes do bloco. */
  function doASCII(map, b, ctx, paredes) {
    const ws = (paredes && paredes.length ? paredes : (map.walls || []).filter((w) => w._bloco === b)); if (!ws.length) return null;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, esp = 0.12;
    ws.forEach((w) => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); z0 = Math.min(z0, w.y1, w.y2); z1 = Math.max(z1, w.y1, w.y2); esp = Math.max(esp, w.espessura || 0.12); });
    const val = String(b.teto.valor || '').toLowerCase(), mm = /(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/.exec(val);
    let modelo = 'isopor_120x49'; if (mm) { const a = parseFloat(mm[1].replace(',', '.')), c = parseFloat(mm[2].replace(',', '.')); modelo = Object.keys(MODELOS_FORRO).find((k) => Math.abs(MODELOS_FORRO[k].pl * 100 - a) < 1 && Math.abs(MODELOS_FORRO[k].pw * 100 - c) < 1) || (/mineral/.test(val) ? 'mineral_625' : modelo); }
    const hP = ctx.bloco.hP || 2.8, alt = b.teto.altura > 0 ? b.teto.altura : (hP >= 2.8 ? hP - 0.3 : Math.max(2.2, hP - 0.05));
    const W = x1 - x0 - esp, D = z1 - z0 - esp;
    if (!(W > 0.5 && D > 0.5)) return null;
    return Mapping.addObject(map, (x0 + x1) / 2, (z0 + z1) / 2, 'forro-modular', { modelo, largura: W, profundidade: D, altura: 0.04, elevacao: alt, piso: ctx.bloco.piso || 0, semY0: true, _naoEmpilhar: true });
  }

  // ═══════════════════════════════════════════ ROBÔ OPERÁRIO ═══════════════════════════════════════════
  /* [221ª] pendência da 220ª: "robô operário abrindo portas e desviando de outros agentes".
   *  • Portas: o A* continua passando pelos vãos; portasNoCaminho() descobre por quais portas o trajeto atravessa. A 1,15 m de uma porta
   *    fechada o robô para, abre a folha (anguloAbertura 90 — a mesma animação do duplo clique; portas de metal pelo MetalDoors.gravarPorta),
   *    espera ela passar de 70°, atravessa e, a 55 cm do outro lado, fecha a porta que ELE abriu. Porta trancada (ou de metal com a trava
   *    no chão) = desiste do chamado e volta para a base, com aviso.
   *  • Agentes: a cada passo, quem está à frente num raio de ~1,4 m (outros robôs operários, o personagem, o mascote, os robôs de serviço)
   *    empurra o robô para o lado (contorno pela direita) e reduz a velocidade; colado de frente, ele espera até 3 s e depois segue. */
  const _robos = new Map();
  const cfgRobo = (o) => Object.assign({ intervalo: 45, ativo: true }, o.operario || {});
  function malhaRobo(T, K) {
    const P = new OD.Pecas(T, K), amarelo = K.pintado(0xf2b705), grafite = K.pintado(0x2b2f35), preto = K.borracha();
    P.caixa(0.6, 0.16, 0.5, 0, 0.14, 0, amarelo, { r: 0.03 });                                   /* chassi */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.cil(0.075, 0.075, 0.06, sx * 0.2, 0.075, sz * 0.25, preto, { rx: Math.PI / 2, seg: 14 })));
    for (let i = 0; i < 6; i++) P.caixa(0.6, 0.02, 0.035, 0, 0.225, -0.21 + i * 0.084, i % 2 ? grafite : amarelo);   /* faixa zebrada */
    P.caixa(0.34, 0.68, 0.34, -0.04, 0.56, 0, grafite, { r: 0.03 });                             /* corpo */
    P.caixa(0.3, 0.2, 0.28, -0.04, 0.99, 0, K.pintado(0xe5e7eb), { r: 0.04 });                  /* cabeça */
    P.caixa(0.02, 0.06, 0.2, 0.115, 1.0, 0, K.emissor(0x22d3ee, 1.2));                            /* visor */
    const g = new T.Group(); P.finalizar(g);
    /* mastro telescópico (3 estágios) + empurrador com ventosas */
    const mastro = new T.Group(); mastro.position.set(-0.04, 1.09, 0); g.add(mastro);
    const est = [0.1, 0.08, 0.06].map((w, i) => { const m = new T.Mesh(new T.BoxGeometry(w, 1, w), K.metal(i % 2 ? 0xc0c4c9 : 0x9aa0a6, 0.35)); m.scale.y = 0.16; m.position.y = 0.08; mastro.add(m); return m; });
    const topo = new T.Group(); mastro.add(topo);
    const placaE = new T.Mesh(new T.BoxGeometry(0.42, 0.02, 0.3), K.pintado(0xf97316)); placaE.position.y = 0.01; topo.add(placaE);
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const v = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, 0.02, 12), preto); v.position.set(sx * 0.14, 0.03, sz * 0.09); topo.add(v); }));
    /* braço de reparo com ponteira (faísca) */
    const braco = new T.Group(); braco.position.set(0.05, 1.0, 0.16); g.add(braco);
    const b1 = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.3), K.metal(0x9aa0a6)); b1.position.z = 0.15; braco.add(b1);
    const ponta = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), new T.MeshBasicMaterial({ color: 0x331a00 })); ponta.position.z = 0.32; braco.add(ponta);
    g.userData = { mastro, est, topo, braco, ponta, parte: 'robo_operario' };
    return g;
  }
  /** Altura do mastro: 0 (recolhido, topo a 1,25 m) até `ext` metros acima disso. */
  function mastroAltura(m, ext) {
    const U = m.userData, n = U.est.length, alturaTot = 0.16 + Math.max(0, ext);
    U.est.forEach((s, i) => { const h = Math.max(0.16, alturaTot / n + 0.06); s.scale.y = h; s.position.y = (alturaTot - h) * (i / Math.max(1, n - 1)) + h / 2; });
    U.topo.position.y = alturaTot;
  }

  /** [378ª] andar onde a peça está (nos prédios de peças o objeto tem piso 0 e o andar em `edificio`; o robô do 5º andar desviava das paredes do térreo) */
  function andarR(o) { return window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0); }
  /** A* numa grade de 30 cm: desvia das paredes do andar (portas = passagem) e dos móveis no chão. Pontos do mundo [{x,z}]. */
  function rota(map, piso, x0, z0, x1, z1, ignorar) {
    const cel = 0.3, mg = 4, ax = Math.min(x0, x1) - mg, az = Math.min(z0, z1) - mg, nx = Math.ceil((Math.abs(x1 - x0) + 2 * mg) / cel), nz = Math.ceil((Math.abs(z1 - z0) + 2 * mg) / cel);
    const reto = [{ x: x0, z: z0 }, { x: x1, z: z1 }];
    if (nx * nz > 90000) return reto;
    const bloq = new Uint8Array(nx * nz), id = (i, k) => k * nx + i, cx = (i) => ax + (i + 0.5) * cel, cz = (k) => az + (k + 0.5) * cel, R = 0.34;
    (map.walls || []).forEach((w) => {
      if ((w.piso || 0) !== piso || w.visibility === false || (+w.elevacaoBase || 0) > 1.6) return;
      const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
      const vaos = (map.portas || []).filter((d) => d.parentWallId === w.id).map((d) => [(d.posAoLongoDaParede || 0) - (d.largura || 0.8) / 2 + 0.08, (d.posAoLongoDaParede || 0) + (d.largura || 0.8) / 2 - 0.08]);
      const i0 = Math.max(0, Math.floor((Math.min(w.x1, w.x2) - R - ax) / cel)), i1 = Math.min(nx - 1, Math.ceil((Math.max(w.x1, w.x2) + R - ax) / cel)), k0 = Math.max(0, Math.floor((Math.min(w.y1, w.y2) - R - az) / cel)), k1 = Math.min(nz - 1, Math.ceil((Math.max(w.y1, w.y2) + R - az) / cel));
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
        const px = cx(i), pz = cz(k), t = cl(((px - w.x1) * dx + (pz - w.y1) * dz) / L2, 0, 1), d = Math.hypot(px - (w.x1 + t * dx), pz - (w.y1 + t * dz));
        if (d > R + (w.espessura || 0.12) / 2) continue;
        const tm = t * L; if (vaos.some(([a, b]) => tm > a && tm < b)) continue;
        bloq[id(i, k)] = 1;
      }
    });
    (map.objects || []).forEach((o) => {
      if (andarR(o) !== piso || ignorar.has(o.id) || (window.Mapping && Mapping.alturaNoAndar ? Mapping.alturaNoAndar(map, o) : +o.elevacao || 0) > 0.4 || !(+o.altura > 0.25) || /forro|robo|piso|tapete|tijolo|telha|laje|pintura|vaga/.test(o.tipo)) return;
      const W = (+o.largura || (o.raio || 0.25) * 2) / 2 + 0.25, D = (+o.profundidade || (o.raio || 0.25) * 2) / 2 + 0.25, a = o.angulo || 0, cs = Math.cos(a), sn = Math.sin(a), rr = Math.hypot(W, D);
      const i0 = Math.max(0, Math.floor((o.x - rr - ax) / cel)), i1 = Math.min(nx - 1, Math.ceil((o.x + rr - ax) / cel)), k0 = Math.max(0, Math.floor((o.y - rr - az) / cel)), k1 = Math.min(nz - 1, Math.ceil((o.y + rr - az) / cel));
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const dx = cx(i) - o.x, dz = cz(k) - o.y, lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs; if (Math.abs(lx) < W && Math.abs(lz) < D) bloq[id(i, k)] = 1; }
    });
    const si = cl(Math.floor((x0 - ax) / cel), 0, nx - 1), sk = cl(Math.floor((z0 - az) / cel), 0, nz - 1), ti = cl(Math.floor((x1 - ax) / cel), 0, nx - 1), tk = cl(Math.floor((z1 - az) / cel), 0, nz - 1);
    bloq[id(si, sk)] = 0; bloq[id(ti, tk)] = 0;
    const g = new Float32Array(nx * nz).fill(Infinity), pai = new Int32Array(nx * nz).fill(-1), fech = new Uint8Array(nx * nz), aberto = [id(si, sk)];
    g[id(si, sk)] = 0; const hh = (i, k) => Math.hypot(i - ti, k - tk);
    let it = 0;
    while (aberto.length && it++ < 60000) {
      let bi = 0; for (let q = 1; q < aberto.length; q++) { const a = aberto[q], b = aberto[bi]; if (g[a] + hh(a % nx, (a / nx) | 0) < g[b] + hh(b % nx, (b / nx) | 0)) bi = q; }
      const u = aberto.splice(bi, 1)[0]; if (fech[u]) continue; fech[u] = 1;
      const ui = u % nx, uk = (u / nx) | 0; if (ui === ti && uk === tk) break;
      for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) {
        if (!di && !dk) continue; const vi = ui + di, vk = uk + dk; if (vi < 0 || vk < 0 || vi >= nx || vk >= nz) continue; const v = id(vi, vk);
        if (bloq[v] || fech[v] || (di && dk && (bloq[id(ui + di, uk)] || bloq[id(ui, uk + dk)]))) continue;
        const c = g[u] + (di && dk ? 1.4142 : 1); if (c < g[v]) { g[v] = c; pai[v] = u; aberto.push(v); }
      }
    }
    const fim = id(ti, tk); if (pai[fim] < 0 && fim !== id(si, sk)) return null;
    const pts = []; for (let v = fim; v >= 0; v = pai[v]) { pts.unshift({ x: cx(v % nx), z: cz((v / nx) | 0) }); if (v === id(si, sk)) break; }
    pts[0] = { x: x0, z: z0 }; pts.push({ x: x1, z: z1 });
    /* tira pontos colineares */
    const out = [pts[0]]; for (let q = 1; q < pts.length - 1; q++) { const a = out[out.length - 1], b = pts[q], c = pts[q + 1]; if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 1e-4) out.push(b); } out.push(pts[pts.length - 1]);
    return out;
  }

  function construirBaseRobo(P, c) {
    const { K } = c;
    P.cil(0.42, 0.44, 0.03, 0, 0.015, 0, K.pintado(0x374151), { seg: 28 });                       /* plataforma de recarga */
    P.toro(0.36, 0.012, 0, 0.032, 0, K.emissor(0x22c55e, 1), { rx: Math.PI / 2, seg: 28 });
    P.caixa(0.14, 0.9, 0.1, -0.42, 0.45, 0, K.pintado(0xf2b705), { r: 0.02 });                    /* totem com o conector */
    P.caixa(0.1, 0.1, 0.02, -0.42, 0.75, 0.055, K.tela(0x0b1220));
  }
  function depoisRobo(g, c) {
    const antigo = _robos.get(c.obj.id); if (antigo) descartarRobo(antigo); if (c.wf) return;
    const T = c.T, K = OD.kit(c.engine, false, 0), m = malhaRobo(T, K), aP = (c.engine.mapData && c.engine.mapData.alturaPiso) || 2.8;
    const y0 = (c.obj.piso || 0) * aP + (+c.obj.elevacao || 0) + (c.engine._liftLaje ? c.engine._liftLaje(c.obj) : 0);   /* [312ª] anda sobre o topo da laje */
    m.position.set(c.obj.x, y0, c.obj.y); m.rotation.y = -(c.obj.angulo || 0); m.userData.idDono = c.obj.id; c.engine._group.add(m);   /* [310ª] idDono: o Outliner e o filme da construção acham o robô andando pelo id do objeto */
    mastroAltura(m, 0);
    const R = { obj: c.obj, g, eng: c.engine, m, x: c.obj.x, z: c.obj.y, y0, ang: c.obj.angulo || 0, estado: 'base', espera: 6 + Math.random() * 6, t: 0, ext: 0, log: [] };
    _robos.set(c.obj.id, R);
  }
  function descartarRobo(R) { if (R.m.parent) R.m.parent.remove(R.m); R.m.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (R.alvo && R.alvo.rt) placa(R.alvo.rt, R.alvo.i, false, 0.6); _robos.delete(R.obj.id); }
  function escolherChamado(R) {
    let melhor = null;
    _forros.forEach((rt) => {
      if (!rt.inst.parent || andarR(rt.obj) !== andarR(R.obj)) return;
      const d = Math.hypot(rt.obj.x - R.x, rt.obj.y - R.z); if (d > 40) return;
      const livres = rt.placas.filter((p) => !rt.emb.has(p.i) && rt.k[p.i] < 0.01 && !rt.anim.has(p.i) && ![..._robos.values()].some((o) => o.alvo && o.alvo.rt === rt && o.alvo.i === p.i));
      if (!livres.length) return;
      if (!melhor || d < melhor.d) melhor = { rt, d, livres };
    });
    if (!melhor) return null;
    const p = melhor.livres[Math.floor(Math.random() * melhor.livres.length)], rt = melhor.rt, a = rt.obj.angulo || 0;
    return { rt, i: p.i, x: rt.obj.x + p.cx * Math.cos(a) - p.cz * Math.sin(a), z: rt.obj.y + p.cx * Math.sin(a) + p.cz * Math.cos(a) };
  }
  // ── [221ª] pendências da 220ª: "robô operário abrindo portas e desviando de outros agentes" ──
  /** Portas fechadas que o caminho atravessa (na ordem do trajeto): o caminho do A* passa pelos vãos; aqui se descobre por quais portas. */
  function portasNoCaminho(map, piso, cam) {
    const out = [];
    (map.portas || []).forEach((d) => {
      const w = d.parentWallId ? (map.walls || []).find((x) => x.id === d.parentWallId) : null; if (!w || (w.piso || 0) !== piso) return;
      const pos = window.Mapping && Mapping.resolveDoorWindowPos ? Mapping.resolveDoorWindowPos(map, d) : null; if (!pos) return;
      const wx = w.x2 - w.x1, wz = w.y2 - w.y1, L = Math.hypot(wx, wz) || 1, nx = -wz / L, nz = wx / L;   /* normal da parede */
      for (let q = 0; q < cam.length - 1; q++) {
        const a = cam[q], b = cam[q + 1], sa = (a.x - pos.x) * nx + (a.z - pos.y) * nz, sb = (b.x - pos.x) * nx + (b.z - pos.y) * nz;
        if (sa * sb > 0 || sa === sb) continue;
        const t = sa / (sa - sb), px = a.x + (b.x - a.x) * t, pz = a.z + (b.z - a.z) * t;
        if (Math.hypot(px - pos.x, pz - pos.y) <= (d.largura || 0.8) / 2 + 0.15) { out.push({ id: d.id, seg: q, x: pos.x, z: pos.y, nx, nz, lado: Math.sign(sa) || 1, abriu: false, passou: false }); break; }
      }
    });
    out.sort((u, v) => u.seg - v.seg);
    return out;
  }
  function portaPorId(R, id) { const m = R.eng.mapData || mapaAtivo(); return m && (m.portas || []).find((d) => d.id === id); }
  function anguloPorta(R, d) {
    const rt = R.eng._doorRuntime && R.eng._doorRuntime.get(d.id);
    if (rt && Number.isFinite(rt.anguloAtualAnim)) return rt.anguloAtualAnim;
    return d.anguloAbertura != null && d.anguloAbertura !== '' ? +d.anguloAbertura : (d.aberta ? 90 : 0);
  }
  function portaTrancada(d) { if (d.trancada) return true; if (window.MetalDoors && MetalDoors.ehMetal && MetalDoors.ehMetal(d) && MetalDoors.travas(d).f1) return true; return false; }
  function gravarPortaRobo(d, patch) {
    if (window.MetalDoors && MetalDoors.gravarPorta) { MetalDoors.gravarPorta(d.id, patch); return; }
    Object.assign(d, patch);
  }
  /** Posições (mundo) de quem anda pela cena no mesmo andar: outros robôs operários, o personagem, o mascote e os robôs de serviço. */
  function agentes(R) {
    const out = [], piso = andarR(R.obj), aP = (R.eng.mapData && R.eng.mapData.alturaPiso) || 2.8;
    _robos.forEach((o) => { if (o !== R && andarR(o.obj) === piso) out.push({ x: o.x, z: o.z, r: 0.42 }); });
    const V = window.View3D, c = V && V._camera;
    if (c && V._engine === R.eng && Math.abs((c.y - (V.EYE_HEIGHT || 1.65)) - piso * aP) < 1.2) out.push({ x: c.x, z: c.z, r: 0.3, pessoa: true });
    const M = window.FriendlyCompanionNPC, n = M && M.npc; if (n && n.pos && (n.piso || 0) === piso) out.push({ x: n.pos.x, z: n.pos.z, r: 0.35 });
    const S = window.ODServicos; if (S && S.hubs && piso === 0) S.hubs.forEach((H) => (H.robos || []).forEach((rb) => out.push({ x: rb.x, z: rb.z, r: 0.35 })));
    return out;
  }
  /** Antes de cada passo: abre a porta fechada logo à frente (espera abrir), fecha depois de passar; desvia/espera por agentes. */
  function cuidarPortas(R, dt) {
    const P = R.portas; if (!P || !P.length) return true;
    for (const pt of P) {
      if (pt.passou) continue;
      const d = portaPorId(R, pt.id); if (!d) { pt.passou = true; continue; }
      const s = (R.x - pt.x) * pt.nx + (R.z - pt.z) * pt.nz, dist = Math.hypot(R.x - pt.x, R.z - pt.z);
      if (Math.sign(s) !== pt.lado && Math.abs(s) > 0.55) {   /* atravessou: fecha se foi ele quem abriu */
        pt.passou = true;
        if (pt.abriu) { gravarPortaRobo(d, { anguloAbertura: 0, aberta: false }); R.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · fechou a porta ' + (d.nome || '')); R.log.length = Math.min(R.log.length, 6); }
        continue;
      }
      if (dist > 1.15) return true;   /* a próxima porta ainda está longe */
      const ang = anguloPorta(R, d);
      if (ang >= 70) return true;     /* aberta: pode passar */
      if (portaTrancada(d)) {
        if (!pt.avisou) { pt.avisou = true; R.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · porta trancada no caminho — voltando'); toast('🤖 Robô operário: porta trancada no caminho — voltou para a base'); }
        R.portaTrancada = true; return false;
      }
      if (!pt.abriu) { pt.abriu = true; gravarPortaRobo(d, { anguloAbertura: 90, aberta: true }); R.estadoExtra = 'abrindo-porta'; }
      return false;                   /* espera a folha abrir */
    }
    return true;
  }
  function iniciarChamado(R, manual) {
    const c = escolherChamado(R); if (!c) { if (manual) toast('🤖 Nenhum forro modular livre perto deste robô (mesmo andar, até 40 m).'); return false; }
    const map = R.eng.mapData || mapaAtivo(); const cam = rota(map, andarR(R.obj), R.x, R.z, c.x, c.z, new Set([R.obj.id, c.rt.obj.id]));
    if (!cam) { if (manual) toast('🤖 Sem caminho até a placa (paredes sem porta no caminho).'); return false; }
    R.alvo = c; R.caminho = cam; R.k = 0; R.estado = 'indo'; R.t = 0; R.portas = portasNoCaminho(map, andarR(R.obj), cam); R.portaTrancada = false;   /* [221ª] */
    R.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · pane no entreforro — placa ' + (c.i + 1)); R.log.length = Math.min(R.log.length, 6);
    if (manual) toast('🤖 Robô operário: indo até a placa ' + (c.i + 1) + ' do forro');
    return true;
  }
  function andar(R, dt) {
    const a = R.caminho[R.k], b = R.caminho[R.k + 1]; if (!b) return true;
    if (!cuidarPortas(R, dt)) return false;   /* [221ª] parado esperando a porta abrir */
    const dx = b.x - R.x, dz = b.z - R.z, d = Math.hypot(dx, dz);
    let v = 0.85 * dt;
    /* [221ª] desvio de agentes: empurrão lateral para longe de quem está perto à frente; muito perto = espera */
    let ux = d > 1e-6 ? dx / d : 0, uz = d > 1e-6 ? dz / d : 0, sx = 0, sz = 0, parar = false;
    agentes(R).forEach((ag) => {
      const ax = ag.x - R.x, az = ag.z - R.z, dd = Math.hypot(ax, az), lim = 0.42 + ag.r + 0.55; if (dd > lim || dd < 1e-6) return;
      const frente = (ax * ux + az * uz) / dd; if (frente < -0.2) return;
      if (dd < 0.42 + ag.r + 0.08 && frente > 0.3) parar = true;
      const k = (lim - dd) / lim; sx -= ax / dd * k; sz -= az / dd * k;
      /* contorna pela direita de quem vem de frente (lateral à direção de marcha) */
      sx += -uz * k * 0.8; sz += ux * k * 0.8;
    });
    if (parar) { R.esperaAgente = (R.esperaAgente || 0) + dt; if (R.esperaAgente < 3) { R.estadoExtra = 'esperando-passagem'; return false; } }
    else R.esperaAgente = 0;
    R.estadoExtra = null;
    const mx = ux + sx * 1.2, mz = uz + sz * 1.2, ml = Math.hypot(mx, mz) || 1;
    const alvoAng = Math.atan2(mz, mx); let da = alvoAng - R.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    R.ang += cl(da, -3 * dt, 3 * dt);
    if (Math.abs(da) > 0.6) return false;   /* gira no lugar antes de andar */
    if (sx || sz) { const desv = Math.min(1, Math.hypot(sx, sz)); v *= 1 - 0.4 * desv; R.x += mx / ml * v; R.z += mz / ml * v; if (Math.hypot(b.x - R.x, b.z - R.z) <= v) { R.x = b.x; R.z = b.z; R.k++; } }
    else if (d <= v) { R.x = b.x; R.z = b.z; R.k++; } else { R.x += dx / d * v; R.z += dz / d * v; }
    void a; return R.k >= R.caminho.length - 1;
  }
  function quadroRobos(dt) {
    _robos.forEach((R) => {
      if (!R.g.parent) { descartarRobo(R); return; }
      const cfg = cfgRobo(R.obj), U = R.m.userData; R.t += dt;
      if (R.estado === 'base') { if (cfg.ativo !== false) { R.espera -= dt; if (R.espera <= 0) { R.espera = Math.max(10, +cfg.intervalo || 45); iniciarChamado(R, false); } } }
      else if (R.estado === 'indo' && R.portaTrancada) { R.portaTrancada = false; R.alvo = null; R.estado = 'voltando'; const map = R.eng.mapData || mapaAtivo(); R.caminho = rota(map, andarR(R.obj), R.x, R.z, R.obj.x, R.obj.y, new Set([R.obj.id])) || [{ x: R.x, z: R.z }, { x: R.obj.x, z: R.obj.y }]; R.k = 0; R.portas = portasNoCaminho(map, R.obj.piso || 0, R.caminho); }   /* [221ª] */
      else if (R.estado === 'indo') { if (andar(R, dt)) { R.estado = 'subindo'; R.t = 0; R.extAlvo = Math.max(0, (R.alvo.rt.yForro - (R.y0 - (R.obj.piso || 0) * ((R.eng.mapData && R.eng.mapData.alturaPiso) || 2.8))) - 1.25 - 0.045); } }
      else if (R.estado === 'subindo') { const u = ease(cl(R.t / 1.8, 0, 1)); R.ext = R.extAlvo * u; if (u >= 1) { R.estado = 'abrindo'; R.t = 0; placa(R.alvo.rt, R.alvo.i, true, 1.3); } }
      else if (R.estado === 'abrindo') { R.ext = R.extAlvo + 0.06 * ease(cl(R.t / 0.45, 0, 1)) - 0.06 * ease(cl((R.t - 0.6) / 0.5, 0, 1)); if (R.t > 1.3) { R.estado = 'reparando'; R.t = 0; } }
      else if (R.estado === 'reparando') { U.braco.rotation.x = -0.9 - Math.sin(R.t * 5) * 0.25; U.ponta.material.color.setHex(Math.floor(R.t * 12) % 2 ? 0xfff2a8 : 0xff8a00); if (R.t > 5) { U.braco.rotation.x = 0; U.ponta.material.color.setHex(0x331a00); R.estado = 'fechando'; R.t = 0; placa(R.alvo.rt, R.alvo.i, false, 1.3); } }
      else if (R.estado === 'fechando') { R.ext = R.extAlvo + 0.06 * ease(cl((R.t - 0.75) / 0.45, 0, 1)) * (R.t < 1.25 ? 1 : 0); if (R.t > 1.35) { R.estado = 'descendo'; R.t = 0; R.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · reparo concluído — placa ' + (R.alvo.i + 1)); toast('🤖 Robô operário: reparo no entreforro concluído (placa ' + (R.alvo.i + 1) + ')'); } }
      else if (R.estado === 'descendo') { const u = ease(cl(R.t / 1.5, 0, 1)); R.ext = R.extAlvo * (1 - u); if (u >= 1) { R.estado = 'voltando'; R.alvo = null; const map = R.eng.mapData || mapaAtivo(); R.caminho = rota(map, andarR(R.obj), R.x, R.z, R.obj.x, R.obj.y, new Set([R.obj.id])) || [{ x: R.x, z: R.z }, { x: R.obj.x, z: R.obj.y }]; R.k = 0; R.portas = portasNoCaminho(map, R.obj.piso || 0, R.caminho); } }
      else if (R.estado === 'voltando') { if (andar(R, dt)) { R.estado = 'base'; R.espera = Math.max(10, +cfg.intervalo || 45); } }
      mastroAltura(R.m, R.ext);
      R.m.position.set(R.x, R.y0, R.z); R.m.rotation.y = -R.ang;
    });
  }
  function painelRobo(obj) {
    const c = cfgRobo(obj), R = _robos.get(obj.id);
    const est = { base: 'na base (aguardando)', indo: R && R.estadoExtra === 'abrindo-porta' ? 'abrindo uma porta no caminho' : R && R.estadoExtra === 'esperando-passagem' ? 'esperando alguém passar' : 'indo até a placa', subindo: 'esticando o mastro', abrindo: 'empurrando a placa', reparando: 'reparando o entreforro', fechando: 'repondo a placa', descendo: 'recolhendo o mastro', voltando: 'voltando para a base' };
    return '<div class="map-panel-section"><div class="map-panel-section-title">🤖 Robô operário</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="ro-ativo" style="width:auto"' + (c.ativo !== false ? ' checked' : '') + '><span>Ronda automática</span></label>'
      + '<label class="map-panel-field" title="De quanto em quanto tempo uma pane é detectada no entreforro"><span>Intervalo (s)</span><input type="number" id="ro-int" min="10" max="3600" step="5" value="' + (+c.intervalo || 45) + '"></label>'
      + '<button type="button" class="btn secondary sm block" id="ro-agora">🔧 Gerar chamado agora</button>'
      + '<div class="map-panel-hint" style="font-size:11.5px;color:var(--text-dim)">' + (R ? 'Estado: ' + (est[R.estado] || R.estado) + (R.log.length ? '<br>' + R.log.slice(0, 3).join('<br>') : '') : 'Abra o Ver em 3D para o robô trabalhar.') + '</div></div>';
  }
  function wireRobo(panel, obj, ctx, salvar) {
    const a = panel.querySelector('#ro-ativo'), i = panel.querySelector('#ro-int'), b = panel.querySelector('#ro-agora');
    if (a) a.addEventListener('change', () => salvar({ operario: Object.assign({}, cfgRobo(obj), { ativo: a.checked }) }));
    if (i) i.addEventListener('change', () => salvar({ operario: Object.assign({}, cfgRobo(obj), { intervalo: cl(+i.value || 45, 10, 3600) }) }));
    if (b) b.addEventListener('click', () => { const R = _robos.get(obj.id); if (!R) { toast('Abra o Ver em 3D: o robô trabalha na cena 3D.'); return; } if (R.estado !== 'base') { toast('🤖 O robô já está atendendo um chamado.'); return; } iniciarChamado(R, true); });
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('robo-operario', { rotulo: 'Robô operário de manutenção (mastro telescópico, abre o forro)', categoria: 'robotica', especial: true, perfil: { w: 0.9, d: 0.9, h: 1.3, y0: 0, color: 0xf2b705 }, icone: '<rect x="7" y="9" width="10" height="9" rx="1"/><path d="M12 9V3M9 3h6M5 20h14"/><circle cx="10" cy="13" r="1"/><circle cx="14" cy="13" r="1"/>', build: () => true });
  OD.registrar('robo-operario', { rotulo: 'Robô operário de manutenção', padrao: 'telescopico', semEmpilhar: true, painelExtra: painelRobo, wireExtra: wireRobo, modelos: {
    telescopico: { rotulo: 'Robô operário com mastro telescópico — base de recarga Ø 88 cm', info: 'Abre placas do forro modular para reparar o entreforro', w: 0.9, d: 0.9, h: 0.9, build: construirBaseRobo, depois: depoisRobo },
  } });

  // ═══════════════════════════════════════════ EMBUTIDOS / EQUIPAMENTOS DE TETO ═══════════════════════════════════════════
  /* luminária de embutir que ocupa UMA placa de 120 × 49 (2 × T8 com aletas) */
  function lumEmbutir(P, c) {
    const { K, W, H, D } = c, branco = K.pintado(0xf2f3f1), alu = K.metal(0xd6d9dc, 0.25), tubo = K.emissor(0xfffbf0, 1.6);
    P.caixa(W, 0.012, D, 0, 0.006, 0, branco);                                                   /* moldura (fica abaixo do forro) */
    P.caixa(W - 0.04, H - 0.01, D - 0.04, 0, 0.012 + (H - 0.01) / 2, 0, branco);                 /* corpo embutido */
    [-1, 1].forEach((s) => P.cilDeitado(0.013, W - 0.12, 'x', 0, 0.035, s * D * 0.22, tubo));
    for (let x = -W / 2 + 0.08; x < W / 2 - 0.05; x += 0.08) P.caixa(0.004, 0.025, D - 0.06, x, 0.026, 0, alu);   /* aletas */
    [-1, 1].forEach((s) => P.caixa(W - 0.06, 0.03, 0.01, 0, 0.03, s * (D / 2 - 0.035), alu, { rx: s * 0.5 }));
  }
  const RL = OD.REG && OD.REG.luminaria;
  if (RL) RL.modelos.embutir_forro_120x49 = { rotulo: 'Luminária de embutir 2 × T8 com aletas — ocupa uma placa 120 × 49 do forro modular', info: 'Posta na altura do forro, substitui a placa (continua no circuito)', w: 1.19, d: 0.48, h: 0.08, y0: 2.6, pendura: 0.012, base: 't8', n: 2, lamp: 'fl_t8', build: lumEmbutir };
  /* caixa de som redonda de teto (a da foto: grade metálica, carcaça bege, presa no trilho) */
  function somTeto(P, c) {
    const { K, H } = c, bege = K.pintado(0xd9c8a0), grade = K.metal(0x6b6f74, 0.5);
    P.cil(0.1, 0.1, H - 0.034, 0, 0.03 + (H - 0.034) / 2, 0, bege, { seg: 24 });
    P.cil(0.088, 0.088, 0.006, 0, 0.026, 0, grade, { seg: 24 });
    P.toro(0.094, 0.006, 0, 0.03, 0, bege, { rx: Math.PI / 2, seg: 24 });
    P.caixa(0.04, 0.03, 0.06, 0, H - 0.015, 0, K.metal(0xa7abb0, 0.4));   /* suporte no trilho */
  }
  const RS = OD.REG && OD.REG['caixa-som'];
  if (RS) RS.modelos.teto_redonda = { rotulo: 'Caixa de som redonda de teto Ø 20 cm (grade metálica), presa no trilho do forro', w: 0.2, d: 0.2, h: 0.14, y0: 2.6, pendura: true, build: somTeto };
  /* detector de fumaça óptico (teto) */
  function detector(P, c) {
    const { K, W, H } = c, branco = K.plastico(0xf4f5f6, 0.5);
    P.cil(W / 2, W / 2 * 0.92, H * 0.7, 0, H * 0.35, 0, branco, { seg: 24 });
    P.cil(W / 2 * 0.6, W / 2 * 0.6, H * 0.3, 0, H * 0.85 - H * 0.7, 0, branco, { seg: 24 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.caixa(0.012, H * 0.25, 0.004, Math.cos(a) * W * 0.32, H * 0.2, Math.sin(a) * W * 0.32, K.plastico(0xdcdde0), { ry: -a }); }
    P.cil(0.004, 0.004, 0.003, W * 0.25, 0.0015, 0, K.plastico(0x7f1d1d, 0.4), { seg: 8 }); P.sub(W * 0.25, 0, 0, { parte: 'f378:led' }, (Q) => Q.cil(0.0042, 0.0042, 0.002, 0, 0, 0, K.led(0xef4444), { seg: 8 })).visible = false;   /* [378ª] pisca no teste e no alarme */
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('detector-fumaca', { rotulo: 'Detector de fumaça óptico (teto)', categoria: 'eletrica', especial: false, perfil: { w: 0.1, d: 0.1, h: 0.05, y0: 2.6, color: 0xf4f5f6 }, icone: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2"/>', build: () => true });
  OD.registrar('detector-fumaca', { rotulo: 'Detector de fumaça', padrao: 'optico', semEmpilhar: true, modelos: {
    optico: { rotulo: 'Detector de fumaça óptico Ø 10 cm (endereçável, ancorado na grelha do forro)', w: 0.1, d: 0.1, h: 0.05, y0: 2.6, pendura: true, build: detector },
  } });

  // ═══════════════════════════════════════════ por quadro ═══════════════════════════════════════════
  function quadro(dt) { dt = Math.min(dt || 0.016, 0.25);   /* até 4 quadros/s o robô ainda anda na velocidade real */ try { quadroForros(dt); } catch (e) { /* ignora */ } try { quadroRobos(dt); } catch (e) { console.warn('[Robô operário]', e); } }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* luminária mexida/criada dentro de um forro: refaz o forro também (a placa que ela toma muda) */
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._forroLumHook && E.prototype.rebuildObjectIncremental) {
    E.prototype._forroLumHook = true;
    const r0 = E.prototype.rebuildObjectIncremental;
    E.prototype.rebuildObjectIncremental = function (obj) {
      const r = r0.apply(this, arguments);
      try {
        if (obj && (obj.tipo === 'luminaria' || obj.tipo === 'ar-condicionado') && !this._forroRefazendo) {
          this._forroRefazendo = true;
          _forros.forEach((rt) => { const f = rt.obj; if (!(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(f, obj) : (f.piso || 0) === (obj.piso || 0)) || Math.hypot(obj.x - f.x, obj.y - f.y) > Math.hypot(rt.W, rt.D) / 2 + 1.5) return; const vivo = (this.mapData && (this.mapData.objects || []).find((o) => o.id === f.id)) || f; r0.call(this, vivo); });
          this._forroRefazendo = false;
        }
      } catch (e) { this._forroRefazendo = false; }
      return r;
    };
  }

  window.ForroModular = { MODELOS: MODELOS_FORRO, forros: _forros, gradeDe, embutidas, placa, alternarPlaca, placaNaMira, ajustarAoComodo, doASCII, gravarRemovidas };
  window.ModularCeilingSystem = window.ForroModular;   /* nome do prompt */
  window.RobosOperarios = { robos: _robos, rota, iniciarChamado, escolherChamado, mastroAltura, quadroRobos, portasNoCaminho, agentes };
})();
