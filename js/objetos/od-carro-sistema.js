/* =====================================================================================================================
 * [251ª] SISTEMA DO CARRO (window.CarroSistema) — tudo o que acontece com o carro além da forma: entrar e sair com E (porta animada),
 * dinâmica de direção, suspensão por roda, luzes, câmeras, painel, sons, sujeira, combustível, fogo e explosão.
 *
 * Pedido verbatim: "Deve-se poder entrar/sair nos carros com o 'E' também. As curvas devem ser realísticas, não retas. Devem considerar a
 * dinâmica do carro, sem gastar muito processamento. Animação de abrir e fechar da porta, arranque do carro, frenagem, subindo na calçada,
 * deve haver molejo dos amortecedores, piscas alertas, faróis e luzes traseiras, colisão, danificação (dependendo do dano, o carro ficar
 * inutilizado, começar a sair fumaça ou pegar fogo e, depois, explodir). [...] Toda a sistemática do carro. Deve ser possível colocar a
 * vista dentro do carro, fora atrás do carro (próximo), fora atrás do carro (longe) e fora do carro na frente."
 * + prompts "1a prompt-intermediário carros.txt" e "1b prompt-IA carros.txt".
 *
 * COMO FUNCIONA (sem motor de física de corpos rígidos):
 *  • DIREÇÃO — modelo de bicicleta (2 rodas equivalentes) com forças laterais dos pneus que saturam no atrito (Fy = μFz·tanh(Cα/μFz)):
 *    o carro sai de frente quando a curva passa do limite, derrapa de traseira com o freio de mão e perde aderência na chuva (μ 0,95 → 0,62).
 *    Abaixo de 2,5 m/s e em ré vale a geometria de Ackermann pura (sem deslizar). Sub-passos de 8 ms: ~40 operações por quadro.
 *  • SUSPENSÃO — a altura do piso é lida sob cada uma das 4 rodas (rua: asfalto 3 cm / calçada 15 cm pelo perfil da via; rampas e pisos
 *    baixos pelo topo do objeto). O plano das 4 rodas inclina o carro; a sobra de cada roda sobe/desce só aquela roda; a carroceria segue
 *    por molas amortecidas (altura, arfagem e rolagem), com arfagem pela aceleração (arranque e frenagem) e rolagem pela força centrípeta.
 *  • DANO — Intacto → Amassado → Muito danificado (fumaça, perde potência) → Inutilizável → Fogo (5 s) → EXPLOSÃO (clarão de 100 ms,
 *    bola de fogo, estilhaços, onda, som) → carcaça carbonizada + chamado de guincho para a Empresa de Serviços Urbanos.
 *  • Persistência: o.veiculo = { dano, combustivel (%), sujeira (%), fogoDesde, queimado } gravado no mapa (IndexedDB) junto da posição.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = () => window.View3D, VE = () => window.ObjDetVeiculos;
  const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, suave = (t) => t * t * (3 - 2 * t);
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2000 }); } catch (e) { /* ignora */ } };
  const CAMS = [{ id: 'dentro', rot: 'Dentro do carro' }, { id: 'perto', rot: 'Atrás (perto)' }, { id: 'longe', rot: 'Atrás (longe)' }, { id: 'frente', rot: 'Na frente' }];
  const lerLS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } };

  /** Estado do sistema (um só jogador dirigindo por vez). */
  const S = {
    cam: cl(lerLS('carroCamera', 1) | 0, 0, 3), trans: null, olhar: { yaw: 0, pitch: 0, t: 0 }, camAng: null, tremor: 0,
    farol: lerLS('carroFarol316', 'auto'), lanterna: lerLS('carroLanterna363', 'auto'), seta: 0, alerta: false, anim: null, ultimaGravacao: 0, abastecendo: false, vPorId: new Map(), spots: null, hud: null, tHud: 0,
    marcha: 1, rpm: 800, danoVisto: new Map(), trocaAte: 0, deriva: 0, som: null, buzina: false, explosoes: [], marcas: null,
  };

  // ─────────────────────────── utilidades do veículo ───────────────────────────
  const veic = (o) => (o && o.veiculo) || {};
  const especDe = (o) => { const x = o && o.tipo !== 'carro' && window.ODDirigir ? ODDirigir.espec(o) : null; if (x) return x;   /* [258ª] ônibus e máquinas também são dirigíveis */
    const d = window.ObjDet && ObjDet.REG.carro, m = d && d.modelos[ObjDet.modeloDe(o)]; return m || { L: 4.2, W: 1.75, H: 1.45, wb: 2.55, t100: 11, vmax: 170, massa: 1100 }; };
  const combustivelDe = (o) => { const v = veic(o).combustivel; return v == null ? 75 : cl(+v, 0, 100); };
  const sujeiraDe = (o) => cl(+veic(o).sujeira || 0, 0, 100);
  const chovendo = () => { const W = window.WeatherEnvironmentSystem; return !!W && (W.estado === 'RAIN' || W.estado === 'STORM'); };
  const noite = () => { const T = window.TimeManager; return !!(T && T.estado && T.estado.noite); };
  const alturaPiso = () => ((V3() && V3()._map && V3()._map.alturaPiso) || 2.8);
  /* [316ª] "Sobre os faróis dos veículos, devem ter 4 modos: farol alto (ligado, acaba ofuscando a visão dos outros motoristas na contramão);
     farol baixo (ligado, para quando tem neblina); farol automático; farol desligado." Modos: 'alto' | 'baixo' | 'auto' | 'off' ('on' antigo = baixo).
     Automático: acende o BAIXO à noite, na chuva e na neblina densa (o alto nunca acende sozinho). */
  const neblina = () => { try { const f = V3() && V3()._engine && V3()._engine.scene && V3()._engine.scene.fog; return !!(f && ((f.far && f.far < 160) || (f.density && f.density > 0.012))); } catch (e) { return false; } };
  const MODOS_FAROL = ['auto', 'baixo', 'alto', 'off'];
  const ROT_FAROL = { auto: 'automático (baixo à noite, na chuva e na neblina)', baixo: 'farol baixo', alto: 'farol alto (ofusca quem vem na contramão)', off: 'desligados', on: 'farol baixo' };
  /** modo → { aceso, alto } */
  function farolDe(modo) { const m = modo === 'on' || modo === 'ligados' ? 'baixo' : modo === 'desligados' ? 'off' : modo || 'auto'; if (m === 'alto') return { aceso: true, alto: true }; if (m === 'baixo') return { aceso: true, alto: false }; if (m === 'off') return { aceso: false, alto: false }; return { aceso: noite() || chovendo() || neblina(), alto: false }; }
  function gravarVeic(o, patch, refazer) {
    if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'veiculo', patch, { refazer: !!refazer });
    else o.veiculo = Object.assign({}, o.veiculo || {}, patch);
    o.veiculo = Object.assign({}, o.veiculo || {}, patch);
  }
  /** Distância horizontal do ponto (x, z) até a caixa do carro (0 = dentro). */
  function distCaixa(o, x, z) {
    const m = especDe(o), L = Math.max(+o.largura || 0, +o.profundidade || 0) || m.L, W = Math.min(+o.largura || m.L, +o.profundidade || m.W) || m.W;
    const a = o.angulo || 0, dx = x - o.x, dz = z - o.y, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a);
    return Math.hypot(Math.max(0, Math.abs(lx) - L / 2), Math.max(0, Math.abs(lz) - W / 2));
  }

  // ─────────────────────────── piso sob cada roda (meio-fio, rampas) ───────────────────────────
  const SW = { rua: 3, avenida: 3.5, cruzamento: 3 }, PULA = { carro: 1, onibus: 1, 'via-urbana': 1, 'vaga-estacionamento': 1, 'folha-papel': 1 };
  /** Altura do piso em (x, z) até `lim` (o que fica mais alto é parede/obstáculo, não piso). null = nada (vale o piso do carro). */
  function pisoEm(map, x, z, lim) {
    const M = window.Mapping; if (!M || !map) return null;
    const objs = M._candidatosPiso ? M._candidatosPiso(map, x, z, 0) : (map.objects || []); let h = null;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i]; if (!o || o.colisaoTopo === false) continue;
      if (o.tipo === 'via-urbana') {
        if (!M.pointInObjectFootprint(o, x, z)) continue;
        const md = (window.ObjDet && ObjDet.modeloDe(o)) || 'rua', D = +o.profundidade || 13, Wl = +o.largura || 30, sw = Math.min(SW[md] || 3, D * 0.3), a = o.angulo || 0, dx = x - o.x, dz = z - o.y;
        const lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a), base = (o.piso || 0) * alturaPiso() + (+o.elevacao || 0);
        let y = 0.03; if (md === 'cruzamento') { if (Math.abs(lx) > Wl / 2 - sw && Math.abs(lz) > D / 2 - sw) y = 0.15; } else { if (Math.abs(lz) > D / 2 - sw) y = 0.15; if (md === 'avenida' && Math.abs(lz) < 1.06) y = 0.15; }
        y += base; if (y <= lim && (h == null || y > h)) h = y; continue;
      }
      if (PULA[o.tipo] || !M.pointInObjectFootprint(o, x, z)) continue;
      let top = 0; try { if (M.applyDefaultShapeToObject) M.applyDefaultShapeToObject(o); top = M.objectTopHeightAt(o, x, z, map.alturaPiso, map); } catch (e) { continue; }
      if (!(top <= lim) || top < 0.005) continue; if (h == null || top > h) h = top;
    }
    return h;
  }

  // ─────────────────────────── por quadro, para cada carro (chamado por od-veiculos) ───────────────────────────
  function molas(s, alvo, dt, k, c) { for (const q of ['y', 'p', 'r']) { const a = k * (alvo[q] - s[q]) - c * s['v' + q]; s['v' + q] += a * dt; s[q] += s['v' + q] * dt; } }
  /** Devolve true (o sistema cuidou da carroceria, das luzes e das portas). */
  function quadroVeiculo(V, o, g, dt, eng, fis) {
    const cs = V.cs || (V.cs = { T: { h: 0, p: 0, r: 0 }, Tant: null, sp: { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }, rodas: [0, 0, 0, 0], porta: 0, portaAlvo: 0, tAmostra: 0, chave: '', sujAplicada: -1, tintas: null, acel: 0 });
    S.vPorId.set(o.id, V); if (!S.danoVisto.has(o.id)) S.danoVisto.set(o.id, +veic(o).dano || 0);
    const view = V3(), ctrl = view && view._carroControlado === o, est = VE().estadoDe(o);
    if (g.rotation.order !== 'YZX') g.rotation.order = 'YZX';
    const cam = view && view._camera, longe = cam ? Math.hypot(cam.x - o.x, cam.z - o.y) : 0;
    if (V.interior) { const ve = ctrl || longe < 35 || !!o._portaAberta; if (V.interior.visible !== ve) V.interior.visible = ve; }   /* [257ª] interior só perto da câmera (desempenho) */
    /* suspensão por roda: amostra as 4 rodas (o dirigido todo quadro; os outros a 10 Hz até 45 m; parados só quando mudam de lugar) */
    const baseY = (o.piso || 0) * alturaPiso() + (o.elevacao || 0);
    cs.tAmostra -= dt;
    const chave = Math.round(o.x * 20) + ',' + Math.round(o.y * 20) + ',' + Math.round((o.angulo || 0) * 100) + ',' + (o.elevacao || 0);
    /* o grupo do carro nunca fica com a matriz congelada perto da câmera ou depois de mudar de lugar (o corte por blocos congela o que acha estático) */
    if (!g.matrixWorldAutoUpdate && (ctrl || longe < 60 || chave !== cs.chaveMW)) { g.matrixWorldAutoUpdate = true; g.matrixWorldNeedsUpdate = true; }
    cs.chaveMW = chave;
    if (!o._noPredio && longe < 45 && V.base.length && (ctrl || (cs.tAmostra <= 0 && chave !== cs.chave))) {
      cs.tAmostra = 0.1; cs.chave = chave;
      const map = view && view._map, ca = Math.cos(o.angulo || 0), sa = Math.sin(o.angulo || 0), rr = cl(+(V.G && V.G.rr) || 0.31, 0.15, 0.9), sobe = Math.max(0.34, rr * 0.95), lim = baseY + sobe;
      /* [287ª] "subir por roda": cada roda lê o piso no ponto de contato E à frente/atrás dele (±0,7 r): o pneu redondo começa a subir o
         meio-fio/piso elevado antes de o centro chegar à borda (altura = h(s) − (r − √(r² − s²))) — a roda sobe sozinha, em rampa, e a
         suspensão (plano das rodas + molas da carroceria) acompanha. O carro dirigido usa 5 pontos por roda; os outros, só o contato. */
      const OFS = ctrl ? [-0.7, -0.35, 0, 0.35, 0.7] : [0];
      cs.amostras = V.base.map((b) => {
        const lx = b.g.position.x, lz = b.g.position.z; let best = null;
        for (let k = 0; k < OFS.length; k++) { const sv = OFS[k] * rr, X = lx + sv, h = pisoEm(map, o.x + X * ca - lz * sa, o.y + X * sa + lz * ca, lim); if (h == null) continue; const e = h - (rr - Math.sqrt(Math.max(0, rr * rr - sv * sv))); if (best == null || e > best) best = e; }
        return { lx, lz, d: best == null ? 0 : cl(best - baseY, -0.1, sobe) };
      });
    } else if (o._noPredio || longe >= 60) cs.amostras = null;
    const T = { h: 0, p: 0, r: 0 }, A = cs.amostras;
    if (A && A.length >= 3) {
      let hm = 0; A.forEach((a) => { hm += a.d; }); hm /= A.length;
      const fr = A.filter((a) => a.lx > 0), tr = A.filter((a) => a.lx <= 0), dir = A.filter((a) => a.lz > 0), esq = A.filter((a) => a.lz <= 0), med = (L) => L.reduce((s, a) => s + a.d, 0) / Math.max(1, L.length), mx = (L, k) => L.reduce((s, a) => s + a[k], 0) / Math.max(1, L.length);
      const wb = Math.max(0.5, mx(fr, 'lx') - mx(tr, 'lx')), bt = Math.max(0.5, mx(dir, 'lz') - mx(esq, 'lz'));
      T.p = Math.atan((med(fr) - med(tr)) / wb); T.r = -Math.atan((med(dir) - med(esq)) / bt); T.h = hm;
      A.forEach((a, i) => { const plano = T.h + Math.tan(T.p) * a.lx - Math.tan(T.r) * a.lz; cs.rodas[i] += (cl(a.d - plano, -0.08, Math.max(0.2, (+(V.G && V.G.rr) || 0.31) * 0.7)) - cs.rodas[i]) * Math.min(1, dt * 25); });   /* [287ª] curso da roda proporcional ao pneu */
    } else cs.rodas.fill(0);
    /* o plano das rodas acompanha o piso com um pequeno atraso (o pneu absorve o degrau); a carroceria leva o tranco */
    const k1 = Math.min(1, dt * 18); cs.T.h += (T.h - cs.T.h) * k1; cs.T.p += (T.p - cs.T.p) * k1; cs.T.r += (T.r - cs.T.r) * k1;
    if (cs.Tant) { cs.sp.y -= (cs.T.h - cs.Tant.h) * 0.9; cs.sp.p -= (cs.T.p - cs.Tant.p) * 0.9; cs.sp.r -= (cs.T.r - cs.Tant.r) * 0.9; }
    cs.Tant = { h: cs.T.h, p: cs.T.p, r: cs.T.r };
    g.position.y = baseY + cs.T.h + (o._ergue || 0);
    g.rotation.z = (o._arfagem || 0) + cs.T.p; g.rotation.x = cs.T.r;
    V.base.forEach((b, i) => { b.g.position.y = b.y + (cs.rodas[i] || 0); });
    /* carroceria: arfagem (arranque nariz para cima, frenagem nariz para baixo), rolagem para fora da curva, molejo */
    if (V.corpo) {
      if (fis) {
        cs.acel += ((o._acel || 0) - cs.acel) * Math.min(1, dt * 8);
        const alvo = { y: -Math.abs(cs.acel) * 0.0012, p: cl(cs.acel * 0.0045, -0.05, 0.045), r: cl(-(o._lateral || 0) * 0.0075, -0.065, 0.065) };
        if (Math.abs(o._velocidade || 0) > 3 && Math.random() < dt * 1.2) cs.sp.vy += (Math.random() - 0.5) * 0.06 * Math.min(1, Math.abs(o._velocidade) / 20);   /* irregularidades do asfalto */
        molas(cs.sp, alvo, Math.min(dt, 0.033), 95, 7.5);
        cs.sp.y = cl(cs.sp.y, -0.09, 0.09); cs.sp.p = cl(cs.sp.p, -0.09, 0.09); cs.sp.r = cl(cs.sp.r, -0.1, 0.1);
        V.corpo.position.y = cs.sp.y; V.corpo.rotation.z = cs.sp.p; V.corpo.rotation.x = cs.sp.r;
      } else { V.corpo.position.y = 0; V.corpo.rotation.z = 0; V.corpo.rotation.x = 0; }
    }
    /* portas */
    if (V.portas.length) {
      const alvoP = o._portaAberta ? 1 : 0; cs.porta += cl(alvoP - cs.porta, -dt * 2.6, dt * 2.6);
      const e = suave(cl(cs.porta, 0, 1)); V.portas.forEach((p) => { p.g.rotation.y = p.k < 0 ? p.k * e * 1.1 : (o._portaDireita ? p.k * e * 1.1 : 0); });
    }
    /* luzes */
    luzes(V, o, est, ctrl);
    /* sujeira */
    sujeira(V, g, o);
    /* fogo → explosão (5 s); carcaça muito danificada pode pegar fogo sozinha */
    const ve = veic(o);
    if (est.fogo && !V._explodiu) {
      const pass = Date.now() - (+ve.fogoDesde || Date.now());
      if (pass > 60000) { V._explodiu = true; setTimeout(() => gravarVeic(o, { queimado: true, fogoDesde: null }, true), 0); }
      else if (pass > 5000) { V._explodiu = true; explodir(eng, o, g); }
    } else if (!est.fogo && !est.queimado && est.dano >= 90 && (S.danoVisto.get(o.id) ?? 0) < 90) {   /* só o que chegou a 90 % nesta sessão (mapas de exemplo com carro avariado não pegam fogo sozinhos) */
      cs.ignicao = (cs.ignicao || 0) + dt; if (cs.ignicao > 12 && !V._acendeu) { V._acendeu = true; setTimeout(() => { gravarVeic(o, { fogoDesde: Date.now(), dano: 100 }, true); toast('🔥 O motor do carro pegou fogo — afaste-se!', 2600); }, 0); }
    } else cs.ignicao = 0;
    return true;
  }

  // ─────────────────────────── luzes ───────────────────────────
  function luzes(V, o, est, ctrl) {
    const lz = V.luzes, morto = est.nivel >= 4 || est.queimado, t = performance.now() / 1000, pisca = Math.floor(t * 2.6) % 2 === 0;
    let farol, seta, alerta;
    let alto = false;
    if (ctrl) { const f = farolDe(S.farol); farol = f.aceso; alto = f.alto; seta = S.seta; alerta = S.alerta; }
    else { farol = o._farol != null ? o._farol : noite() && !!(veic(o).autonomo || o.tipo === 'onibus'); alto = !!farol && !!o._farolAlto; seta = o._seta || 0; alerta = !!o._alerta || (est.nivel >= 2 && est.nivel < 4); }
    if (morto) { farol = false; alto = false; seta = 0; alerta = false; }
    o._farolAceso = farol; o._farolAltoAceso = alto;   /* [316ª] */
    if (lz) {
      lz.farol.emissiveIntensity = farol ? (alto ? 4.2 : 2.4) : 0.3;
      lz.setaE.emissiveIntensity = (alerta || seta < 0) && pisca ? 2.8 : 0;
      lz.setaD.emissiveIntensity = (alerta || seta > 0) && pisca ? 2.8 : 0;
      lz.re.emissiveIntensity = o._re && !morto ? 2.2 : 0;
    }
    /* [363ª G] lanternas traseiras com controle próprio (auto = acompanham os faróis; acesas; apagadas) — a luz de freio continua acendendo */
    const lant = ctrl && S.lanterna !== 'auto' ? S.lanterna === 'on' : farol;
    if (V.freio) V.freio.emissiveIntensity = morto || est.nivel >= 3 ? 0 : o._freando ? 3 : lant ? 1.1 : 0.35;
    try { fachos(V, farol, alto); } catch (e) { /* nunca derruba o quadro */ }
    if (ctrl) { holofotes(V, farol, alto); if ((alerta || seta) && pisca !== S._piscaAnt) clique(pisca ? 0.06 : 0.04); S._piscaAnt = pisca; }
  }
  /** Dois SpotLights só no carro dirigido (os outros acendem só o emissivo — custo zero). */
  /* [317ª] "deve ter um verdadeiro apontamento do farol para frente (farol alto) e um pouso para baixo (farol baixo)": em TODO veículo com o
     farol aceso, o facho é visível — cone de luz (aditivo, some no fim) saindo de cada farol e a mancha de luz no chão:
     · baixo: eixo inclinado ~1,5 % para baixo (o facho "pousa" no asfalto a ~30–40 m), abertura larga e curta, mancha de 4 a ~35 m;
     · alto: eixo na horizontal, facho estreito e longo (~110 m), mancha que vai até ~70 m.
     De dia só a mancha (fraca); à noite o cone também. Os dois SpotLights do carro dirigido seguem a mesma mira. */
  let _texMancha = null;
  function texMancha(T) {
    if (_texMancha) return _texMancha;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 64, 2, 32, 64, 64); gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.5, 'rgba(255,236,190,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128); _texMancha = new T.CanvasTexture(cv); return _texMancha;
  }
  function fachos(V, on, alto) {
    const corpo = V.corpo || null; if (!corpo || !V.G) return;
    const view = V3(), eng = view && view._engine, T = eng && eng.THREE; if (!T) return;
    let F = V._fachos317;
    if (!F) {
      if (!on) return;
      const G = V.G, hF = Math.max(0.45, (G.hf || 0.75) - 0.15), xF = (G.xf != null ? G.xf : 2) - 0.05, wL = (G.W || 1.75) * 0.33;
      const cor = (alt) => { const geo = new T.ConeGeometry(1, 1, 20, 6, true); geo.translate(0, -0.5, 0); geo.rotateZ(Math.PI / 2); /* ápice na origem, abre para +x */ const pa = geo.attributes.position, c = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const t = Math.min(1, Math.max(0, pa.getX(i))), v = Math.pow(1 - t, alt ? 2.4 : 2.2) * (alt ? 0.05 : 0.06) * (1 - Math.exp(-t * 18)); c[i * 3] = v; c[i * 3 + 1] = v * 0.96; c[i * 3 + 2] = v * 0.84; } geo.setAttribute('color', new T.BufferAttribute(c, 3)); return geo; };
      const matC = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
      const matM = new T.MeshBasicMaterial({ map: texMancha(T), color: 0x4a4436, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
      const g = new T.Group(); g.name = 'carro:fachos317'; corpo.add(g);
      const geoB = cor(false), geoA = cor(true), cones = [];
      [-1, 1].forEach((k) => { const cb = new T.Mesh(geoB, matC), ca = new T.Mesh(geoA, matC); [cb, ca].forEach((m) => { m.position.set(xF, hF, k * wL); m.renderOrder = 5; m.frustumCulled = false; g.add(m); }); cones.push({ b: cb, a: ca }); });
      const geoM = new T.PlaneGeometry(1, 1); geoM.rotateX(-Math.PI / 2); geoM.rotateY(-Math.PI / 2);
      const manB = new T.Mesh(geoM, matM), manA = new T.Mesh(geoM, matM.clone()); [manB, manA].forEach((m) => { m.renderOrder = 4; g.add(m); });
      F = V._fachos317 = { g, cones, manB, manA, hF, xF, k: 0, matC, matM, matA: manA.material };
            const D2R = Math.PI / 180;   /* baixo: meia-abertura vertical de 6°, girado para que a BORDA DE CIMA caia 1,5 % (a linha de corte) — a de baixo toca o chão a ~3 m */
      cones.forEach((c) => { c.b.scale.set(38, Math.tan(6 * D2R) * 38, Math.tan(16 * D2R) * 38); c.b.rotation.z = -(6 * D2R + Math.atan(0.015)); c.a.scale.set(110, Math.tan(5 * D2R) * 110, Math.tan(7 * D2R) * 110); });
      manB.scale.set(34, 1, 9); manB.position.set(xF + 4 + 17, 0.03, 0); manA.scale.set(70, 1, 10); manA.position.set(xF + 8 + 35, 0.03, 0);
    }
    const alvo = on ? 1 : 0; F.k += (alvo - F.k) * 0.25; const k = F.k, nt = noite(), al = !!alto && on;
    F.g.visible = k > 0.02;
    if (!F.g.visible) return;
    F.cones.forEach((c) => { c.b.visible = nt && !al; c.a.visible = nt && al; });
    F.manB.visible = !al; F.manA.visible = al;
    const dia = nt ? 1 : 0.18; F.matM.opacity = k * dia; F.matA.opacity = k * dia * 0.8; F.matC.opacity = k;
  }
  function holofotes(V, on, alto) {
    const g = V.cs && V.corpo ? V.corpo : null, view = V3(), eng = view && view._engine; if (!g || !eng || !eng.THREE) return;
    if (S.spots && S.spots.dono !== g) { S.spots.l.forEach((s) => { if (s.parent) s.parent.remove(s); if (s.target.parent) s.target.parent.remove(s.target); s.dispose && s.dispose(); }); S.spots = null; }
    if (!S.spots) {
      if (!on) return; const T = eng.THREE, G = V.G, l = [];
      [-1, 1].forEach((k) => { const s = new T.SpotLight(0xfff3dc, 0, 55, 0.42, 0.5, 1.3); s.position.set(G.xf - 0.1, G.hf - 0.12, k * G.W * 0.33); s.target.position.set(G.xf + 30, 0, k * G.W * 0.5); s.castShadow = false; s.name = 'carro:farol'; g.add(s); g.add(s.target); l.push(s); });
      S.spots = { dono: g, l };
    }
    /* [316ª] baixo: facho curto e inclinado para o chão (~40 m, corte para não ofuscar); alto: facho longo e reto (~120 m) */
    const G = V.G; S.spots.l.forEach((s, i) => { const k = i ? 1 : -1, aL = !!alto && on;
      s.intensity += ((on ? (aL ? 190 : 95) : 0) - s.intensity) * 0.3; s.distance = aL ? 140 : 60; s.angle = aL ? 0.17 : 0.36; s.penumbra = aL ? 0.35 : 0.55;
      /* [317ª] mira de verdade: alto = eixo na horizontal (alvo na altura do farol, 60 m à frente); baixo = eixo caindo 1,5 % (alvo a 30 m, 0,45 m mais baixo) */
      const hF = G.hf - 0.12; s.target.position.set(G.xf + (aL ? 60 : 30), aL ? hF : hF - 0.015 * 30 - 0.0, k * G.W * (aL ? 0.15 : 0.45)); });   /* sempre visível (só a intensidade muda): ligar/desligar uma luz recompila todos os materiais */
  }
  function soltarHolofotes() { if (!S.spots) return; S.spots.l.forEach((s) => { if (s.parent) s.parent.remove(s); if (s.target.parent) s.target.parent.remove(s.target); }); S.spots = null; }

  // ─────────────────────────── sujeira (tinta escurece e fica fosca) ───────────────────────────
  function sujeira(V, g, o) {
    const cs = V.cs, s = sujeiraDe(o); if (Math.abs(s - cs.sujAplicada) < 1) return; cs.sujAplicada = s;
    if (!cs.tintas) { const set = new Set(); g.traverse((x) => { const m = x.material; (Array.isArray(m) ? m : [m]).forEach((mt) => { if (mt && mt.userData && mt.userData.odCarro) set.add(mt); }); }); cs.tintas = [...set]; }
    const f = s / 100; cs.tintas.forEach((m) => {
      const b = m.userData.base || (m.userData.base = { c: m.color.getHex(), r: m.roughness, cc: m.clearcoat != null ? m.clearcoat : null });
      m.color.setHex(b.c); m.color.lerp(m.color.clone().setHex(0x6e5c45), f * 0.55); m.roughness = b.r + (0.92 - b.r) * f; if (b.cc != null) m.clearcoat = b.cc * (1 - f * 0.9);
    });
  }

  // ─────────────────────────── direção (modelo de bicicleta dinâmico) ───────────────────────────
  /** Chamado por od-veiculos `dirigir` (this = View3D). X = { estadoDe, colisao, danificar, pisoPredio }. */
  function dirigir(dt, X) {
    const o = this._carroControlado; if (!o) return;
    /* [378ª] abaixo de 20 quadros por segundo o carro andava em câmera lenta (o passo era cortado em 0,05 s): agora o tempo real do quadro é percorrido em passos de até 0,05 s, cada um com a sua colisão */
    if (dt > 0.051) { for (let q = Math.min(dt, 0.2); q > 0.001 && this._carroControlado === o; q -= 0.05) dirigir.call(this, Math.min(0.05, q), X); return; }
    dt = Math.min(dt || 0.016, 0.05);
    const m = especDe(o), est = X.estadoDe(o), k = S.anim ? {} : (this._keys || {});
    const comb = combustivelDe(o), morto = est.nivel >= 3, seco = comb <= 0, ele = !!m.eletrico;
    const fator = 1 - est.dano / 130, massa = m.massa || 1200;
    const vmax = (m.vmax || 170) / 3.6 * (1 - est.dano / 200), acel0 = morto || seco ? 0 : 27.78 / (m.t100 || 11) * 1.35 * fator;
    const Lc = Math.max(+o.largura || 0, +o.profundidade || 0) || m.L, Wc = Math.min(+o.largura || m.L, +o.profundidade || m.W) || m.W, wb = m.wb * (Lc / m.L);
    const a = wb * 0.46, b = wb - a, Iz = massa * (Lc * Lc + Wc * Wc) / 12 * 1.15, mu = chovendo() ? 0.62 : 0.95, g9 = 9.81;
    const W_ = k.KeyW || k.ArrowUp, S_ = k.KeyS || k.ArrowDown, A_ = k.KeyA || k.ArrowLeft, D_ = k.KeyD || k.ArrowRight, FM = !!k.Space;
    let vx = o._vx != null ? o._vx : (o._velocidade || 0), vy = o._vy || 0, r = o._r || 0;
    /* câmbio automático (só para o painel, o som e o "tranco" da troca) */
    S.relogio = (S.relogio || 0) + dt; const ag = S.relogio, faixas = [0, 0.15, 0.3, 0.47, 0.66, 0.85, 1.2];   /* relógio da simulação (troca de marcha não depende do quadro) */
    const tras = !!(m.motorTraseiro || ele || /esportivo|picape|caminhao|van/.test(m.estilo || ''));   /* tração traseira; senão dianteira */
    let freando = false, re = false, Fx = 0;
    if (W_ && !S_) { if (vx >= -0.3) { const troca = ag < S.trocaAte ? 0.35 : 1; Fx = massa * acel0 * Math.max(0.08, 1 - Math.pow(Math.max(0, vx) / vmax, 2)) * troca; } else { Fx = massa * 9 * mu; freando = true; } }
    else if (S_ && !W_) { if (vx > 0.3) { Fx = -massa * 9 * mu; freando = true; } else { Fx = morto || seco ? 0 : -massa * Math.min(2.6, acel0) * (vx < -7 ? 0 : 1); re = true; } }
    if (FM && Math.abs(vx) > 0.05) Fx -= Math.sign(vx) * massa * 3.5 * mu;
    Fx -= Math.sign(vx) * (massa * 0.13 + 0.42 * vx * vx); if (!W_ && !S_) Fx -= Math.sign(vx) * massa * (ele ? 0.9 : 0.55);   /* rolamento, ar e freio-motor */
    /* esterço gradual: máximo ~34° parado, menor com a velocidade; volta sozinho ao centro */
    const dMax = 0.6 / (1 + Math.pow(Math.abs(vx) / 8, 1.25)), alvoD = (D_ && !A_ ? 1 : A_ && !D_ ? -1 : 0) * dMax; let dlt = o._direcao || 0;
    dlt += cl(alvoD - dlt, -(alvoD ? 2.2 : 3.2) * dt, (alvoD ? 2.2 : 3.2) * dt);
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, Fzf = massa * g9 * b / wb, Fzr = massa * g9 * a / wb, Cf = Fzf * 13, Cr = Fzr * 14;
    let alfaF = 0, alfaR = 0; const vx0 = vx;
    for (let i = 0; i < n; i++) {
      if (vx < 2.5) {   /* devagar e em ré: geometria pura (Ackermann), sem deriva */
        const rk = vx / wb * Math.tan(dlt); r += (rk - r) * Math.min(1, h * 20); vy *= 1 - Math.min(1, h * 10); vx += Fx / massa * h;
      } else {
        /* círculo de atrito: a força de tração/frenagem consome parte da aderência lateral do eixo que a transmite */
        const Fmot = Fx > 0 ? Fx : 0, Ffre = Fx < 0 ? -Fx : 0;
        const usoR = Math.min(0.95, ((tras ? Fmot : 0) + Ffre * 0.35) / (mu * Fzr + 1)), usoF = Math.min(0.95, ((tras ? 0 : Fmot) + Ffre * 0.65) / (mu * Fzf + 1));
        let FmR = mu * Fzr * Math.sqrt(1 - usoR * usoR); if (FM) FmR *= 0.32;
        const FmF = mu * Fzf * Math.sqrt(1 - usoF * usoF);
        alfaF = dlt - Math.atan2(vy + a * r, vx); alfaR = -Math.atan2(vy - b * r, vx);
        const Fyf = FmF * Math.tanh(Cf * alfaF / FmF), Fyr = FmR * Math.tanh(Cr * alfaR / Math.max(1, FmR));
        const ax = (Fx - Fyf * Math.sin(dlt)) / massa + vy * r, ay = (Fyf * Math.cos(dlt) + Fyr) / massa - vx * r, az = (a * Fyf * Math.cos(dlt) - b * Fyr) / Iz;
        vx += ax * h; vy += ay * h; r += az * h;
      }
      if (freando && Math.sign(vx) !== Math.sign(vx0) && vx0 !== 0) { vx = 0; }
    }
    if (!W_ && !S_ && Math.abs(vx) < 0.05) vx = 0;
    if (Math.abs(vx) < 0.05 && Math.abs(r) < 0.02) { vy = 0; r = 0; }
    o._direcao = dlt;
    if (morto && !this._avisoMorto) { this._avisoMorto = true; toast('🛑 ' + (est.queimado ? 'Carro carbonizado' : est.fogo ? 'Carro pegando fogo — saia (E)!' : 'Motor inutilizado') + ' — o carro não anda (E para sair)', 2600); }
    if (!morto) this._avisoMorto = false;
    if (seco && W_ && !this._avisoSeco) { this._avisoSeco = true; toast(ele ? '🔋 Bateria descarregada — empurre até o posto para recarregar' : '⛽ Sem combustível — leve o carro até um posto', 2600); }
    if (!seco) this._avisoSeco = false;
    /* pose nova + colisão */
    const ang0 = o.angulo || 0, ang1 = ang0 + r * dt, ca = Math.cos(ang1), sa = Math.sin(ang1), wx = vx * ca - vy * sa, wz = vx * sa + vy * ca;
    const nx = (o.x || 0) + wx * dt, nz = (o.y || 0) + wz * dt, vel = Math.hypot(vx, vy);
    const hit = vel > 0.01 ? X.colisao(this, o, nx, nz, ang1, m) : null;
    if (hit) {
      const kmh = vel * 3.6;
      if (kmh > 7) {
        const qtd = (kmh - 7) * 1.15; X.danificar(o, qtd, 'Batida a ' + Math.round(kmh) + ' km/h' + (hit.tipo === 'parede' ? ' na parede' : ' em ' + ((hit.ref && (hit.ref.nome || hit.ref.tipo)) || 'objeto')));
        if (hit.ref && hit.ref.tipo === 'carro') X.danificar(hit.ref, (kmh - 7) * 0.8, 'Carro atingido');
        if (hit.ref && hit.ref._visitante && window.ODGaragem && ODGaragem.bater) ODGaragem.bater(hit.ref._visitante, kmh, o);
        if (hit.ref && hit.ref.id && window.DestructionEngine) DestructionEngine.impactoVeiculo(hit.ref, nx, nz, kmh, m);
        if (kmh > 75 && est.dano + qtd >= 100 && !veic(o).fogoDesde) gravarVeic(o, { fogoDesde: Date.now() - 2000 }, true);   /* batida muito forte: pega fogo na hora */
        S.tremor = Math.min(1, kmh / 60); batida(Math.min(1, kmh / 70));
      }
      vx = -vx * 0.22; vy *= 0.35; r *= 0.25;
    } else { o.angulo = ang1; o.x = nx; o.y = nz; }
    X.pisoPredio(o, m);
    const axL = (vx - vx0) / dt;
    o._vx = vx; o._vy = vy; o._r = r; o._velocidade = vx; o._acel = cl(axL, -14, 10); o._lateral = vx * r; o._freando = freando && !morto; o._re = re && vx < 0.5;
    /* câmbio e rotação */
    const fr = Math.abs(vx) / Math.max(1, vmax); let mh = S.marcha;
    if (re && vx < -0.1) mh = -1; else { if (mh < 1) mh = 1; while (mh < 6 && fr > faixas[mh]) { mh++; S.trocaAte = ag + 0.22; } while (mh > 1 && fr < faixas[mh - 1] - 0.04) mh--; }
    S.marcha = mh;
    const lo = mh > 0 ? faixas[mh - 1] : 0, hi = mh > 0 ? faixas[mh] : 0.12, fr2 = cl((fr - lo) / Math.max(0.05, hi - lo), 0, 1);
    const rpmAlvo = morto || est.queimado ? 0 : (ele ? Math.abs(vx) * 160 : 850 + fr2 * 5200 * (W_ ? 1 : 0.75) + (W_ && Math.abs(vx) < 0.5 ? 1300 : 0));
    S.rpm += (rpmAlvo - S.rpm) * Math.min(1, dt * (ag < S.trocaAte ? 14 : 6));
    S.deriva = vx > 4 ? Math.max(Math.abs(alfaR) > 0.1 ? (Math.abs(alfaR) - 0.1) * 6 : 0, Math.abs(alfaF) > 0.16 ? (Math.abs(alfaF) - 0.16) * 3 : 0, freando && vx > 14 && S_ ? 0.25 : 0, FM && vx > 6 ? 0.8 : 0) : 0;
    S.deriva = cl(S.deriva, 0, 1);
    if (S.deriva > 0.3) marcaPneu(this, o, m);
    /* combustível / bateria e sujeira por distância */
    const dist = vel * dt, autonomia = ele ? 90000 : 120000;   /* m com 100 % (escala de jogo) */
    const ve = Object.assign({}, veic(o)); let mud = false;
    if (dist > 0 && !morto) { ve.combustivel = Math.max(0, comb - dist / autonomia * 100 - (W_ ? 0 : 0)); mud = true; }
    if (dist > 0) { ve.sujeira = Math.min(100, sujeiraDe(o) + dist * (chovendo() ? 0.06 : 0.02)); mud = true; }
    /* posto: parado sobre o pátio do posto abastece (ou recarrega) */
    S.abastecendo = false;
    if (vel < 0.3 && combustivelDe(o) < 100) { const map = this._map, pst = ((map && map.objects) || []).find((q) => q.tipo === 'posto-combustivel' && window.Mapping && Mapping.pointInObjectFootprint(q, o.x, o.y)); if (pst) { ve.combustivel = Math.min(100, combustivelDe(o) + dt * 9); S.abastecendo = true; mud = true; } }
    if (mud) o.veiculo = ve;
    if (ag - S.ultimaGravacao > 15) { S.ultimaGravacao = ag; gravarVeic(o, { combustivel: +combustivelDe(o).toFixed(2), sujeira: +sujeiraDe(o).toFixed(1) }, false); }
    if (window.AudioFX && AudioFX.tocarSomMotorCarro) AudioFX.tocarSomMotorCarro(false, 0);
    somMotor(o, m, est, W_, ele);
  }

  // ─────────────────────────── marcas de pneu (InstancedMesh: 1 chamada de desenho) ───────────────────────────
  function marcaPneu(view, o, m) {
    const eng = view._engine; if (!eng || !eng.THREE || !eng.scene) return; const T = eng.THREE, N = 600;
    if (!S.marcas || S.marcas.eng !== eng) {
      const geo = new T.PlaneGeometry(0.2, 0.55); geo.rotateX(-Math.PI / 2);
      const mat = new T.MeshBasicMaterial({ color: 0x0b0b0b, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const im = new T.InstancedMesh(geo, mat, N); im.count = 0; im.frustumCulled = false; im.name = 'carro:marcas-pneu'; im.raycast = () => {}; im.userData.semPick = true; eng.scene.add(im);
      S.marcas = { eng, im, i: 0, mat: new T.Matrix4(), q: new T.Quaternion(), p: new T.Vector3(), s: new T.Vector3(1, 1, 1), e: new T.Euler(0, 0, 0, 'YXZ'), ult: null };
    }
    const M = S.marcas; if (M.ult && Math.hypot(M.ult[0] - o.x, M.ult[1] - o.y) < 0.45) return; M.ult = [o.x, o.y];
    const G = (S.vPorId.get(o.id) || {}).G, a = o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a), xr = G ? G.xr : -m.wb / 2, W = (G ? G.W : m.W) * 0.42, y = (o.piso || 0) * alturaPiso() + (o.elevacao || 0) + 0.035 + ((S.vPorId.get(o.id) || {}).cs ? S.vPorId.get(o.id).cs.T.h : 0);
    [-1, 1].forEach((kz) => { const px = o.x + xr * ca - kz * W * sa, pz = o.y + xr * sa + kz * W * ca; M.e.set(0, -a + Math.PI / 2, 0); M.q.setFromEuler(M.e); M.p.set(px, y, pz); M.mat.compose(M.p, M.q, M.s); M.im.setMatrixAt(M.i, M.mat); M.i = (M.i + 1) % N; M.im.count = Math.min(N, M.im.count + 1); });
    M.im.instanceMatrix.needsUpdate = true;
  }

  // ─────────────────────────── câmeras ───────────────────────────
  function olharPara(c, x, y, z, tx, ty, tz) { const dx = tx - x, dz = tz - z; c.x = x; c.y = y; c.z = z; c.yaw = Math.atan2(dz, dx) - Math.PI / 2; c.pitch = Math.atan2(y - ty, Math.hypot(dx, dz) || 1e-3); }
  function alvoCamera(view, o, dt) {
    const m = especDe(o), V = S.vPorId.get(o.id), G = V && V.G, L = G ? G.L : m.L, Hc = G ? G.H : m.H, by = V && V.cs ? (o.piso || 0) * alturaPiso() + (o.elevacao || 0) + V.cs.T.h + (o._ergue || 0) : (o.piso || 0) * alturaPiso() + (o.elevacao || 0);
    const ang = o.angulo || 0, vx = o._vx || 0, vy = o._vy || 0, beta = vx > 3 ? Math.atan2(vy, vx) : 0;
    if (S.camAng == null) S.camAng = ang;
    S.camAng += wrap(ang + beta * 0.6 - S.camAng) * (1 - Math.exp(-dt * 5));
    const ol = S.olhar, c = {}, modo = CAMS[S.cam].id;
    if (modo === 'dentro') {
      const pd = window.ODDirigir && ODDirigir.posMotorista ? ODDirigir.posMotorista(o) : null;   /* [258ª] ônibus/máquina: banco do motorista do próprio modelo */
      const ca = Math.cos(ang), sa = Math.sin(ang), ex = pd ? pd.x : G ? G.xb + 0.22 : 0, ez = pd ? pd.z : -(G ? G.W : m.W) * 0.21, ey = by + (pd ? pd.y : G ? G.yb + (G.hR - G.yb) * 0.78 : 1.15) + (V && V.cs ? V.cs.sp.y : 0);
      c.x = o.x + ex * ca - ez * sa; c.z = o.y + ex * sa + ez * ca; c.y = ey; c.yaw = ang - Math.PI / 2 + ol.yaw; c.pitch = 0.06 + ol.pitch - (V && V.cs ? V.cs.sp.p * 0.6 : 0); return c;
    }
    if (modo === 'frente') {
      const d = L / 2 + 3.4, aa = ang + ol.yaw; olharPara(c, o.x + Math.cos(aa) * d, by + 1.25, o.y + Math.sin(aa) * d, o.x, by + Hc * 0.55, o.y); c.pitch += ol.pitch * 0.5; return c;
    }
    const longe = modo === 'longe', d = (longe ? L * 2.1 + 4.5 : L * 1.05 + 1.6) + cl(-(o._acel || 0) * 0.035, -0.5, 0.6), up = longe ? Hc + 2.6 : Hc + 0.75, aa = S.camAng + ol.yaw;
    const cx = o.x - Math.cos(aa) * d, cz = o.y - Math.sin(aa) * d; olharPara(c, cx, by + up, cz, o.x + Math.cos(aa) * 2, by + Hc * (longe ? 0.5 : 0.75), o.y + Math.sin(aa) * 2); c.pitch += ol.pitch * 0.4;
    return c;
  }
  function atualizarCamera(view, dt) {
    const o = view._carroControlado; if (!o) return false; const cam = view._camera; if (!cam) return false;
    dt = Math.min(0.1, dt || 0.016);
    /* [287ª] a câmera só volta para trás do veículo sozinha acima de 20 km/h E com o mouse parado há 2,5 s (antes: 1,6 s em qualquer velocidade —
       parado ou manobrando, a vista escolhida com o mouse fica onde está) */
    const ag = performance.now(); if (Math.abs(o._velocidade || 0) * 3.6 > 20 && ag - S.olhar.t > 2500) { const f = Math.exp(-dt * (CAMS[S.cam].id === 'dentro' ? 1.2 : 2.5)); S.olhar.yaw *= f; S.olhar.pitch *= f; }
    const c = alvoCamera(view, o, dt);
    if (S.trans) {
      S.trans.t += dt; const f = suave(cl(S.trans.t / S.trans.dur, 0, 1)), A = S.trans.de;
      c.x = A.x + (c.x - A.x) * f; c.y = A.y + (c.y - A.y) * f; c.z = A.z + (c.z - A.z) * f; c.yaw = A.yaw + wrap(c.yaw - A.yaw) * f; c.pitch = A.pitch + (c.pitch - A.pitch) * f;
      if (S.trans.t >= S.trans.dur) S.trans = null;
    }
    if (S.tremor > 0.01) { const q = S.tremor * 0.12; c.x += (Math.random() - 0.5) * q; c.y += (Math.random() - 0.5) * q; c.z += (Math.random() - 0.5) * q; S.tremor *= Math.exp(-dt * 6); }
    cam.x = c.x; cam.y = c.y; cam.z = c.z; cam.yaw = c.yaw; cam.pitch = cl(c.pitch, -1.2, 1.3);
    return true;
  }
  function trocarCamera(view, i) { const cam = view._camera; S.trans = { de: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }, t: 0, dur: 0.55 }; S.cam = i == null ? (S.cam + 1) % CAMS.length : i; S.olhar.yaw = 0; S.olhar.pitch = 0; gravarLS('carroCamera', S.cam); toast('📷 Câmera: ' + CAMS[S.cam].rot, 1200); }

  // ─────────────────────────── entrar / sair (porta animada) ───────────────────────────
  function carroPerto(view) {
    const map = view._map, cam = view._camera; if (!map || !cam) return null; const pe = cam.y - (view.EYE_HEIGHT || 1.6);
    let melhor = null, bd = 1e9;
    const lista = window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(map, 'dirigiveis' + (window.ODDirigir ? 1 : 0), (t) => t === 'carro' || !!(window.ODDirigir && ODDirigir.DIRIGIVEIS[t])) : (map.objects || []);   /* [379ª] só o que se dirige (era o mapa inteiro) */
    lista.forEach((o) => { if ((o.tipo !== 'carro' && !(window.ODDirigir && ODDirigir.DIRIGIVEIS[o.tipo])) || o.oculto) return;   /* [258ª] + ônibus e máquinas */ const by = (o.piso || 0) * alturaPiso() + (o.elevacao || 0); if (pe < by - 0.8 || pe > by + 2.2) return; const d = distCaixa(o, cam.x, cam.z); if (d < 1.5 && d < bd) { bd = d; melhor = o; } });
    return melhor;
  }
  function embarcar(view, o) {
    if (!o || view._carroControlado) return;
    if ((PP() && PP().ativo)) return;
    view._entrarNoCarro(o);
  }
  /** Depois de `_entrarNoCarro`: abre a porta, leva a câmera para a posição de pilotagem e fecha a porta. */
  function aoEntrar(view, o) {
    const cam = view._camera; S.trans = { de: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }, t: -0.25, dur: 0.9 }; S.camAng = o.angulo || 0;
    S.seta = 0; S.alerta = false; S.marcha = 1; S.rpm = 0; S.olhar = { yaw: 0, pitch: 0, t: 0 }; o._vx = o._velocidade || 0; o._vy = 0; o._r = 0;
    S.anim = { tipo: 'entrar', t: 0, o }; o._portaAberta = true; porta(true);   /* a sequência segue pelo relógio do quadro (animarPorta) */
    garantirHud(view);
  }
  function desembarcar(view) {
    const o = view._carroControlado; if (!o) return;
    if (S.anim) { if (S.anim.tipo === 'entrar') S.anim.sairDepois = true; return; }   /* [378ª] "Além de como sair dele": E apertado com a porta ainda fechando (1 s) era engolido sem aviso; agora sai assim que ela fecha */
    if (Math.abs(o._vx || o._velocidade || 0) > 2) { toast('Pare o carro para sair (velocidade abaixo de 7 km/h).', 1600); return; }
    S.anim = { tipo: 'sair', t: 0, o }; o._portaAberta = true; porta(true); o._freando = false;
  }
  /** Sequências da porta no relógio do quadro (não em setTimeout: com o quadro lento a animação acompanha). */
  function animarPorta(view, dt) {
    const A = S.anim; if (!A) return; const o = A.o; A.t += dt;
    if (A.tipo === 'entrar') { if (A.t >= 0.65 && o._portaAberta) o._portaAberta = false; if (A.t >= 1.03) { porta(false); S.anim = null; if (A.sairDepois) desembarcar(view); else partida(o); } }
    else if (A.tipo === 'sair' && A.t >= 0.52) {
      S.anim = { tipo: 'fechar', t: 0, o }; pararSom(); soltarHolofotes(); gravarVeic(o, { combustivel: +combustivelDe(o).toFixed(2), sujeira: +sujeiraDe(o).toFixed(1) }, false); o._vx = 0; o._vy = 0; o._r = 0; o._acel = 0; o._lateral = 0; o._re = false;
      if (view._carroControlado === o) view._sairDoCarro(); esconderHud(view); S.anim = { tipo: 'fechar', t: 0, o };
    } else if (A.tipo === 'fechar') { if (A.t >= 0.5 && o._portaAberta) o._portaAberta = false; if (A.t >= 0.88) { porta(false); S.anim = null; } }
  }

  // ─────────────────────────── sons (WebAudio, sem arquivos) ───────────────────────────
  function ctxA() { const A = window.AudioFX; if (A && A._ensureUnlockListeners) A._ensureUnlockListeners(); const c = A && A._ctx; return c && c.state === 'running' ? c : null; }
  function destinoA(ctx) { const U = window.UnifiedAudioManager; const d = U && U.destino && U.destino('transporte'); return d || ctx.destination; }
  function ruido(ctx, seg) { const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seg)), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function estouro(seg, corte, vol, grave, freq) {
    const ctx = ctxA(); if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = ruido(ctx, seg); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, corte * 0.08), t + seg);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + seg); s.connect(f); f.connect(g); g.connect(destinoA(ctx)); s.start(t); s.stop(t + seg + 0.05);
    if (grave) { const o = ctx.createOscillator(), gg = ctx.createGain(); o.frequency.setValueAtTime(freq || 90, t); o.frequency.exponentialRampToValueAtTime((freq || 90) * 0.4, t + seg * 0.6); gg.gain.setValueAtTime(grave, t); gg.gain.exponentialRampToValueAtTime(0.0008, t + seg * 0.7); o.connect(gg); gg.connect(destinoA(ctx)); o.start(t); o.stop(t + seg); }
  }
  const porta = (abre) => (abre ? estouro(0.12, 3500, 0.25, 0.05, 220) : estouro(0.16, 700, 0.55, 0.5, 85));
  const clique = (v) => estouro(0.012, 6000, v, 0, 0);
  const batida = (f) => estouro(0.25 + f * 0.3, 2200, 0.5 + f * 0.5, 0.7 * f, 70);
  function partida(o) { const m = especDe(o); if (m.eletrico) { estouro(0.08, 5000, 0.08, 0, 0); return; } estouro(0.7, 900, 0.18, 0.15, 55); }
  function somMotor(o, m, est, acel, ele) {
    const ctx = ctxA(); if (!ctx) return; const t = ctx.currentTime;
    if (!S.som || S.som.ctx !== ctx) {
      const dest = destinoA(ctx), sai = ctx.createGain(); sai.gain.value = 0; sai.connect(dest);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 2; lp.connect(sai);
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; const o2 = ctx.createOscillator(); o2.type = 'square'; const g2 = ctx.createGain(); g2.gain.value = 0.35; o1.connect(lp); o2.connect(g2); g2.connect(lp);
      const ns = ctx.createBufferSource(); ns.buffer = ruido(ctx, 2); ns.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 7; const gp = ctx.createGain(); gp.gain.value = 0; ns.connect(bp); bp.connect(gp); gp.connect(dest);
      const bz1 = ctx.createOscillator(), bz2 = ctx.createOscillator(); bz1.type = bz2.type = 'square'; bz1.frequency.value = 415; bz2.frequency.value = 495; const gb = ctx.createGain(); gb.gain.value = 0; const lb = ctx.createBiquadFilter(); lb.type = 'lowpass'; lb.frequency.value = 2200; bz1.connect(lb); bz2.connect(lb); lb.connect(gb); gb.connect(dest);
      [o1, o2, ns, bz1, bz2].forEach((x) => x.start());
      S.som = { ctx, sai, lp, o1, o2, gp, gb, nodes: [o1, o2, ns, bz1, bz2] };
    }
    const Q = S.som, rpm = Math.max(0, S.rpm), vivo = !(est.nivel >= 3 || est.queimado) && combustivelDe(o) > 0;
    let f = ele ? 140 + Math.abs(o._vx || 0) * 22 : Math.max(20, rpm / 30 * ((m.motor && m.motor.cil) || 4) / 4), vol = vivo ? (ele ? 0.03 + Math.min(0.06, Math.abs(o._vx || 0) / 400) : 0.05 + (acel ? 0.09 : 0.03) * Math.min(1, rpm / 4000)) : 0;
    if (vivo && est.nivel >= 2 && Math.random() < 0.04) vol *= 0.15;   /* motor falhando (fumaça) */
    if (ele) { Q.o1.type = 'sine'; Q.o2.type = 'sine'; }
    Q.o1.frequency.setTargetAtTime(f, t, 0.03); Q.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03); Q.lp.frequency.setTargetAtTime(ele ? 3000 : 500 + (acel ? 1800 : 600) + rpm * 0.25, t, 0.05);
    Q.sai.gain.setTargetAtTime(vol, t, 0.06); Q.gp.gain.setTargetAtTime(S.deriva * 0.22, t, 0.05); Q.gb.gain.setTargetAtTime(S.buzina && vivo ? 0.07 : 0, t, 0.02);
  }
  function pararSom() { if (!S.som) return; const t = S.som.ctx.currentTime; try { S.som.sai.gain.setTargetAtTime(0, t, 0.08); S.som.gp.gain.setTargetAtTime(0, t, 0.05); S.som.gb.gain.setTargetAtTime(0, t, 0.02); const s = S.som; setTimeout(() => { s.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ignora */ } }); try { s.sai.disconnect(); } catch (e) { /* ignora */ } }, 400); } catch (e) { /* ignora */ } S.som = null; }

  // ─────────────────────────── explosão ───────────────────────────
  function explodir(eng, o, g) {
    const view = V3(); if (!eng || !eng.THREE || !eng.scene) return; const T = eng.THREE;
    const p = new T.Vector3(); g.getWorldPosition(p); p.y += 0.7;
    if (view && view._carroControlado === o) { try { S.anim = null; pararSom(); soltarHolofotes(); view._sairDoCarro(); esconderHud(view); } catch (e) { /* ignora */ } toast('💥 O carro explodiu com você perto — arremessado!', 2600); }
    const grupo = new T.Group(); grupo.name = 'carro:explosao'; grupo.position.copy(p); eng.scene.add(grupo);
    /* clarão (PointLight forte + luz ambiente ×4 por 100 ms) */
    const luz = new T.PointLight(0xffc27a, 900, 70, 1.6); luz.position.set(0, 1, 0); grupo.add(luz);
    const amb = []; eng.scene.traverse((x) => { if (x.isAmbientLight || x.isHemisphereLight) amb.push([x, x.intensity]); }); amb.forEach(([x, i]) => { x.intensity = i * 4; }); setTimeout(() => amb.forEach(([x, i]) => { x.intensity = i; }), 100);
    /* bola de fogo + núcleo */
    const bola = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); grupo.add(bola);
    const fumo = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: 0x2a2522, transparent: true, opacity: 0, roughness: 1, depthWrite: false })); grupo.add(fumo);
    const onda = new T.Mesh(new T.RingGeometry(0.8, 1, 48), new T.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.7, side: T.DoubleSide, depthWrite: false })); onda.rotation.x = -Math.PI / 2; onda.position.y = -0.6; grupo.add(onda);
    /* estilhaços (InstancedMesh) e brasas (Points) */
    const N = 46, est = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.05, 0.16), new T.MeshStandardMaterial({ color: 0x1d1b1a, roughness: 0.6, metalness: 0.6 }), N), vel = [], rot = [];
    for (let i = 0; i < N; i++) { const a = Math.random() * TAU, s = 4 + Math.random() * 11; vel.push([Math.cos(a) * s, 5 + Math.random() * 10, Math.sin(a) * s]); rot.push([Math.random() * 10, Math.random() * 10, [0, 0, 0]]); }
    grupo.add(est);
    const NB = 140, gb = new T.BufferGeometry(), pb = new Float32Array(NB * 3), vb = []; for (let i = 0; i < NB; i++) { const a = Math.random() * TAU, e = Math.random() * 1.3, s = 3 + Math.random() * 9; vb.push([Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 2, Math.sin(a) * Math.cos(e) * s]); }
    gb.setAttribute('position', new T.BufferAttribute(pb, 3)); const brasas = new T.Points(gb, new T.PointsMaterial({ color: 0xffb347, size: 0.18, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); brasas.frustumCulled = false; grupo.add(brasas);
    [bola, fumo, onda, est, brasas].forEach((x) => { x.raycast = () => {}; x.userData.semPick = true; });
    S.explosoes.push({ grupo, luz, bola, fumo, onda, est, vel, rot, brasas, vb, t: 0, chao: -0.68, m4: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), v3: new T.Vector3(), s3: new T.Vector3(1, 1, 1), eng });
    /* som com queda pela distância; tremor na câmera */
    const cam = view && view._camera, d = cam ? Math.hypot(cam.x - p.x, cam.z - p.z) : 20, f = cl(1 - d / 140, 0.08, 1);
    estouro(2.6, 3200, 1.1 * f, 1.0 * f, 48); S.tremor = Math.max(S.tremor, cl(1 - d / 40, 0, 1));
    /* dano nos carros em volta (podem pegar fogo e explodir em cadeia) */
    const map = view && view._map; ((map && map.objects) || []).forEach((q) => { if (q === o || q.tipo !== 'carro') return; const dq = Math.hypot(q.x - o.x, q.y - o.y); if (dq < 7.5) VE().danificar(q, 70 * (1 - dq / 7.5) + 10, 'Explosão próxima'); });
    setTimeout(() => { gravarVeic(o, { queimado: true, fogoDesde: null, explodiuEm: Date.now() }, true); chamarGuincho(o); }, 60);
    toast('💥 Explosão! O carro virou carcaça — guincho chamado (Empresa de Serviços Urbanos)', 3200);
  }
  function quadroExplosoes(dt) {
    for (let k = S.explosoes.length - 1; k >= 0; k--) {
      const X = S.explosoes[k]; X.t += dt; const t = X.t;
      X.luz.intensity = t < 0.1 ? 900 : 900 * Math.exp(-(t - 0.1) * 9) + (t < 3 ? 25 * Math.random() : 0);
      const sb = 0.6 + 4.2 * (1 - Math.exp(-t * 7)); X.bola.scale.setScalar(sb); X.bola.material.opacity = Math.max(0, 0.95 - t * 1.3); X.bola.material.color.setHSL(0.08 - Math.min(0.06, t * 0.08), 1, Math.max(0.3, 0.65 - t * 0.4));
      X.fumo.scale.setScalar(1.5 + t * 1.6); X.fumo.position.y = t * 2.2; X.fumo.material.opacity = t < 0.3 ? t * 2 : Math.max(0, 0.6 - (t - 0.3) * 0.12);
      X.onda.scale.setScalar(1 + t * 26); X.onda.material.opacity = Math.max(0, 0.7 - t * 1.6);
      for (let i = 0; i < X.vel.length; i++) {
        const v = X.vel[i], r = X.rot[i], P = r[2]; if (P.parado) { /* no chão */ } else { v[1] -= 9.81 * dt; P[0] += v[0] * dt; P[1] += v[1] * dt; P[2] += v[2] * dt; r[0] += dt * 9; r[1] += dt * 7; if (P[1] < X.chao) { P[1] = X.chao; v[1] *= -0.3; v[0] *= 0.55; v[2] *= 0.55; if (Math.abs(v[1]) < 0.8) P.parado = true; } }
        X.e.set(r[0], r[1], 0); X.q.setFromEuler(X.e); X.v3.set(P[0], P[1], P[2]); X.m4.compose(X.v3, X.q, X.s3); X.est.setMatrixAt(i, X.m4);
      }
      X.est.instanceMatrix.needsUpdate = true;
      const pa = X.brasas.geometry.attributes.position; for (let i = 0; i < X.vb.length; i++) { const v = X.vb[i]; v[1] -= 6 * dt; pa.setXYZ(i, pa.getX(i) + v[0] * dt, Math.max(X.chao, pa.getY(i) + v[1] * dt), pa.getZ(i) + v[2] * dt); } pa.needsUpdate = true; X.brasas.material.opacity = Math.max(0, 1 - t / 2.5);
      if (t > 4.5) X.est.material.opacity = 1;
      if (t > 9) { X.grupo.parent && X.grupo.parent.remove(X.grupo); X.grupo.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); S.explosoes.splice(k, 1); }
    }
  }
  /** Chamado do help desk "Guincho" — a Empresa de Serviços Urbanos manda um robô; o conserto leva a carcaça até a oficina (se houver). */
  function tipoGuincho() {
    const TE = window.TroubleshootingEngine; if (!TE || !TE.TIPOS || TE.TIPOS.guincho) return TE;
    TE.TIPOS.guincho = { rotulo: '🚛 Guincho — carro carbonizado na via', prazoH: 2, pontos: 15, bonus: 200, custoTerc: 350,
      dica: 'A Empresa de Serviços Urbanos manda um robô, que engata a carcaça e a leva até a oficina mecânica mais próxima (que a reconstrói).',
      detectar: (map) => (map.objects || []).filter((o) => o.tipo === 'carro' && o.veiculo && o.veiculo.queimado && !o.veiculo.guinchado && !o.veiculo.naOficina).map((o) => ({ alvoId: o.id, texto: 'Carcaça carbonizada de "' + (o.nome || 'carro') + '" bloqueando a via.' })),
      resolvido: (map, c) => { const o = (map.objects || []).find((x) => x.id === c.alvoId); return !o || !o.veiculo || !o.veiculo.queimado || !!o.veiculo.guinchado || !!o.veiculo.naOficina; },
      corrigir: (map, c) => { const o = (map.objects || []).find((x) => x.id === c.alvoId); if (o) guinchar(map, o); } };
    return TE;
  }
  function guinchar(map, o) {
    const vaga = window.ODOficina && ODOficina.vagaLivre ? ODOficina.vagaLivre(map, 'oficina-mecanica', o) : null;
    if (vaga && window.InfraTipos) { InfraTipos.paraTodos(o.id, (x) => { x.x = vaga.x; x.y = vaga.z; x.angulo = vaga.ang; x.elevacao = 0; }); o.x = vaga.x; o.y = vaga.z; o.angulo = vaga.ang; gravarVeic(o, { guinchado: true }, true); toast('🚛 Carcaça guinchada até a oficina "' + (vaga.nome || 'Oficina') + '"', 2600); }
    else { gravarVeic(o, { guinchado: true }, true); toast('🚛 Carcaça sinalizada e removida da faixa (sem oficina no mapa)', 2400); }
  }
  function chamarGuincho(o) { try { const TE = tipoGuincho(), map = V3() && V3()._map; if (TE && TE._abrir && map) TE._abrir(map, 'guincho', { alvoId: o.id, texto: 'Carcaça carbonizada de "' + (o.nome || 'carro') + '" bloqueando a via.' }); } catch (e) { console.warn('[Carro] guincho', e); } }

  // ─────────────────────────── painel de direção (HUD) e dica de entrar ───────────────────────────
  const CSS = '.carro-hud{position:absolute;left:14px;bottom:58px;z-index:30;min-width:250px;padding:10px 12px;border-radius:12px;background:rgba(10,14,20,.78);color:#e5e7eb;font:12px/1.35 system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.35)}'
    + '.carro-hud .vel{font:700 34px/1 system-ui,sans-serif;letter-spacing:-1px}.carro-hud .vel small{font-size:12px;font-weight:500;opacity:.7;margin-left:3px}.carro-hud .mar{float:right;font:700 22px/1.5 system-ui;color:#fbbf24}'
    + '.carro-hud .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;margin:2px 0 5px}.carro-hud .bar i{display:block;height:100%}.carro-hud .lin{display:flex;gap:8px;align-items:center}.carro-hud .lin span{flex:1}'
    + '.carro-hud .ic{display:flex;gap:6px;margin:4px 0;font-size:14px}.carro-hud .ic b{opacity:.22;font-weight:400}.carro-hud .ic b.on{opacity:1}.carro-hud .aj{opacity:.6;font-size:10.5px;margin-top:4px}'
    + '.carro-dica{position:absolute;z-index:30;transform:translate(-50%,-100%);padding:5px 10px;border-radius:8px;background:rgba(10,14,20,.82);color:#fff;font:600 13px system-ui,sans-serif;pointer-events:none;white-space:nowrap}.carro-dica kbd{display:inline-block;min-width:16px;padding:0 5px;margin-right:6px;border-radius:4px;background:#fbbf24;color:#111;text-align:center;font:700 12px/18px system-ui}';
  function garantirCss() { if (document.getElementById('carro-sistema-css')) return; const s = document.createElement('style'); s.id = 'carro-sistema-css'; s.textContent = CSS; document.head.appendChild(s); }
  const wrapDe = (view) => view && view._container && (view._container.querySelector('.view3d-wrap') || view._container);
  /* [363ª G] "Certifique-se de que tem controles para sirene, buzina, faróis dianteiros e traseiros, luzes [...] que ficam alternando [...]
     Deve aparecer na tela os controles não somente para a Ambulância, mas também para todos os veículos." — antes só havia a lista de
     teclas no rodapé do painel de direção. Agora há uma barra de BOTÕES na tela (clique; Esc solta o mouse preso) para qualquer veículo
     dirigido: buzina (segure), faróis (auto → baixo → alto → desligados), lanternas traseiras (auto/acesas/apagadas), pisca-alerta e, nos
     veículos com sinalizador, giroflex (luzes alternando, com luz real) e som da sirene separados. As teclas continuam (B, L, G, H). */
  function acaoHud(view, ac, solta) {
    const o = view._carroControlado; if (!o) return;
    if (ac === 'buzina') { S.buzina = !solta; return; } if (solta) return;
    if (ac === 'farol') { const i = MODOS_FAROL.indexOf(S.farol === 'on' ? 'baixo' : S.farol); S.farol = MODOS_FAROL[(i + 1) % MODOS_FAROL.length]; gravarLS('carroFarol316', S.farol); toast('💡 Faróis: ' + ROT_FAROL[S.farol], 1500); }
    else if (ac === 'lanterna') { const L3 = ['auto', 'on', 'off']; S.lanterna = L3[(L3.indexOf(S.lanterna) + 1) % 3]; gravarLS('carroLanterna363', S.lanterna); toast('🔴 Lanternas traseiras: ' + ({ auto: 'automáticas (com os faróis)', on: 'acesas', off: 'apagadas' })[S.lanterna], 1500); }
    else if (ac === 'alerta') S.alerta = !S.alerta;
    else if (ac === 'giro' && especDe(o).sirene) { const on = !veic(o).sirene; gravarVeic(o, { sirene: on }, false); toast(on ? '🚨 Giroflex ligado' : 'Giroflex desligado', 1200); }
    else if (ac === 'sirsom' && especDe(o).sirene) { const mu = !veic(o).sireneMuda; gravarVeic(o, { sireneMuda: mu }, false); toast(mu ? '🔇 Sirene sem som' : '🔊 Som da sirene ligado', 1200); }
    clique(0.08); atualizarHud(view);
  }
  function garantirHud(view) { garantirCss(); const w = wrapDe(view); if (!w) return null; let h = w.querySelector('.carro-hud'); if (!h) { h = document.createElement('div'); h.className = 'carro-hud'; w.appendChild(h);
      const alvo = (e) => e.target && e.target.closest && e.target.closest('[data-ac363]'); h.style.pointerEvents = 'auto';
      h.addEventListener('mousedown', (e) => { const b = alvo(e); if (!b) return; e.preventDefault(); e.stopPropagation(); acaoHud(V3(), b.getAttribute('data-ac363'), false); });
      ['mouseup', 'mouseleave'].forEach((ev) => h.addEventListener(ev, () => { if (S.buzina) S.buzina = false; }));
      h.addEventListener('click', (e) => { if (alvo(e)) { e.preventDefault(); e.stopPropagation(); } }); } h.style.display = ''; S.hud = h; return h; }
  function esconderHud(view) { const w = wrapDe(view), h = w && w.querySelector('.carro-hud'); if (h) h.style.display = 'none'; }
  const barra = (p, cor) => '<div class="bar"><i style="width:' + Math.round(cl(p, 0, 100)) + '%;background:' + cor + '"></i></div>';
  function atualizarHud(view) {
    const o = view._carroControlado, h = S.hud; if (!o || !h || !h.isConnected) { if (o) garantirHud(view); return; }
    const m = especDe(o), est = VE().estadoDe(o), kmh = Math.abs(o._vx || o._velocidade || 0) * 3.6, vida = 100 - est.dano, comb = combustivelDe(o), suj = sujeiraDe(o), ele = !!m.eletrico;
    const farol = !!o._farolAceso, srv = o._servico;
    const mar = est.nivel >= 3 ? '—' : (o._vx || 0) < -0.1 || o._re ? 'R' : Math.abs(o._vx || 0) < 0.1 && !(view._keys || {}).KeyW ? 'N' : 'D' + S.marcha;
    h.innerHTML = '<div class="mar">' + mar + '</div><div class="vel">' + Math.round(kmh) + '<small>km/h</small></div>'
      + (ele ? '' : '<div class="lin"><span>Rotação</span>' + Math.round(S.rpm / 100) * 100 + ' rpm</div>' + barra(S.rpm / 65, S.rpm > 5600 ? '#ef4444' : '#60a5fa'))
      + '<div class="lin"><span>' + (ele ? '🔋 Bateria' : '⛽ Combustível') + (S.abastecendo ? ' — ' + (ele ? 'recarregando' : 'abastecendo') + '…' : '') + '</span>' + Math.round(comb) + '%</div>' + barra(comb, comb < 15 ? '#ef4444' : '#22c55e')
      + '<div class="lin"><span>❤️ Estado: ' + VE().NIVEL[est.nivel] + '</span>' + Math.round(vida) + '%</div>' + barra(vida, vida < 30 ? '#ef4444' : vida < 60 ? '#f59e0b' : '#22c55e')
      + '<div class="lin"><span>🧽 Sujeira</span>' + Math.round(suj) + '%</div>' + barra(suj, '#a16207')
      + (srv ? '<div class="lin"><span>' + srv.rot + '</span>' + Math.round(srv.p * 100) + '%</div>' + barra(srv.p * 100, '#38bdf8') : '')
      + '<div class="ic"><b class="' + (farol ? 'on' : '') + '" title="Faróis (L): ' + S.farol + '">💡</b><b class="' + (S.seta < 0 || S.alerta ? 'on' : '') + '">⬅️</b><b class="' + (S.seta > 0 || S.alerta ? 'on' : '') + '">➡️</b><b class="' + (S.alerta ? 'on' : '') + '">⚠️</b><b class="' + ((view._keys || {}).Space ? 'on' : '') + '">🅿️</b><b class="' + (est.nivel >= 2 ? 'on' : '') + '">🔧</b><span style="flex:1"></span><span style="font-size:11px">📷 ' + CAMS[S.cam].rot + '</span></div>'
      + (window.ODPassageiro ? '<div class="lin"><span>💰 Carteira</span>' + ODPassageiro.Carteira.texto() + '</div>' : '')
      + (() => { const v = veic(o), bt = (ac, txt, on, tit) => '<button type="button" data-ac363="' + ac + '" title="' + tit + '" style="cursor:pointer;border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:3px 7px;font:12px system-ui;color:#e5e7eb;background:' + (on ? 'rgba(59,130,246,.55)' : 'rgba(255,255,255,.06)') + '">' + txt + '</button>';
          return '<div class="bt363" style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px">' + bt('buzina', '📯 Buzina', S.buzina, 'Segure (ou B)') + bt('farol', '💡 Faróis: ' + ({ auto: 'auto', on: 'baixo', baixo: 'baixo', alto: 'alto', off: 'desl.' })[S.farol], farol, 'Faróis dianteiros (L)') + bt('lanterna', '🔴 Lanternas: ' + ({ auto: 'auto', on: 'acesas', off: 'apag.' })[S.lanterna], S.lanterna === 'on' || (S.lanterna === 'auto' && farol), 'Lanternas traseiras') + bt('alerta', '⚠️ Alerta', S.alerta, 'Pisca-alerta (G)')
            + (m.sirene ? bt('giro', '🚨 Giroflex', !!v.sirene, 'Luzes do teto alternando (H liga giroflex e sirene)') + bt('sirsom', v.sireneMuda ? '🔇 Sirene' : '🔊 Sirene', !!v.sirene && !v.sireneMuda, 'Som da sirene') : '') + '</div>'; })()
      + '<div class="aj">E sair · C câmera ·' + (m.sirene ? ' H sirene ·' : '') + (o.tipo === 'onibus' ? ' F portas ·' : '') + ' L faróis (' + ({ auto: 'auto', on: 'baixo', baixo: 'baixo', alto: 'ALTO', off: 'desligados' })[S.farol] + ') · Z/X setas · G alerta · B buzina · Espaço freio de mão · mouse olha em volta</div>';
  }
  function dicaEntrar(view) {
    const w = wrapDe(view); if (!w) return; let d = w.querySelector('.carro-dica');
    /* [318ª] "acaba aparecendo as duas opções de pressionar o E ao mesmo tempo. Deve ser apenas uma opção por vez": se a mira está numa interação
       (tabuleiro, porta, gaveta…), ela é a opção do E — a dica do carro some e o E não entra no carro */
    const o = !view._carroControlado && !view._passageiro && !S.anim && !(PP() && PP().ativo) && view._dicaE318 !== 'interacao' ? carroPerto(view) : null;   /* [258ª] passageiro: sem dica de dirigir */
    if (!o) { if (d) d.style.display = 'none'; return; }
    garantirCss(); if (!d) { d = document.createElement('div'); d.className = 'carro-dica'; w.appendChild(d); }
    const est = VE().estadoDe(o), eng = view._engine, cam3 = eng && eng.camera3; let x = w.clientWidth / 2, y = w.clientHeight * 0.62;
    if (cam3 && eng.THREE) { const p = new eng.THREE.Vector3(o.x, (o.piso || 0) * alturaPiso() + (o.elevacao || 0) + (especDe(o).H || 1.5) + 0.25, o.y).project(cam3); if (p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1) { x = (p.x + 1) / 2 * w.clientWidth; y = (1 - p.y) / 2 * w.clientHeight; } }
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.display = '';
    if (window.ODPassageiro && ODPassageiro.dicaAtiva) { d.style.display = 'none'; return; }
    d.innerHTML = '<kbd>E</kbd>' + (o.tipo === 'onibus' ? 'Dirigir o ônibus' : o.tipo === 'maquina-obra' ? 'Operar a máquina' : 'Entrar') + (o.nome ? ' — ' + String(o.nome).replace(/[<>&]/g, '') : '') + (est.nivel >= 3 ? ' (' + VE().NIVEL[est.nivel].toLowerCase() + ')' : '');
  }

  // ─────────────────────────── teclado e mouse ───────────────────────────
  const PP = () => window.PerseguicaoPolicial;
  const naMissao = (v) => { const p = PP(); return !!(p && p.estado && v && v._carroControlado && v._carroControlado === p.estado.pol); };
  window.addEventListener('keydown', (e) => {
    const view = V3(); if (!view || !view._engine || e.ctrlKey || e.altKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    if (!view._container || !view._container.isConnected || view._container.offsetParent === null) return;
    if (naMissao(view)) return;   /* a perseguição policial cuida das teclas durante a missão */
    const o = view._carroControlado, para = () => { e.preventDefault(); e.stopPropagation(); };
    if (!o) {
      if (e.code === 'KeyE' && !e.repeat && !S.anim && !view._sentado && !view._passageiro && view._dicaE318 !== 'interacao') { if (window.ODPassageiro && ODPassageiro.tentarE(view)) { para(); return; }   /* [258ª] embarcar como passageiro (ônibus no ponto, táxi chamado) */
        const c = carroPerto(view); if (!c) return; const I = window.Interacao, r = I && I.resolver ? I.resolver(view) : null; if (r && r.m && r.m.obj && r.m.obj !== c) return; para(); embarcar(view, c); }
      return;
    }
    switch (e.code) {
      case 'KeyE': para(); if (!e.repeat) desembarcar(view); break;
      case 'KeyC': para(); if (!e.repeat) trocarCamera(view); break;
      case 'KeyL': para(); if (!e.repeat) { const i = MODOS_FAROL.indexOf(S.farol === 'on' ? 'baixo' : S.farol); S.farol = MODOS_FAROL[(i + 1) % MODOS_FAROL.length]; gravarLS('carroFarol316', S.farol); clique(0.08); toast('💡 Faróis: ' + ROT_FAROL[S.farol], 1500); } break;   /* [316ª] auto → baixo → alto → desligado
      case 'KeyZ': para(); if (!e.repeat) { S.seta = S.seta < 0 ? 0 : -1; clique(0.08); } break;
      case 'KeyX': para(); if (!e.repeat) { S.seta = S.seta > 0 ? 0 : 1; clique(0.08); } break;
      case 'KeyG': para(); if (!e.repeat) { S.alerta = !S.alerta; clique(0.08); } break;
      case 'KeyB': para(); S.buzina = true; break;
      case 'KeyH': para(); if (!e.repeat && especDe(o).sirene) { const on = !veic(o).sirene; gravarVeic(o, { sirene: on }, false); toast(on ? '🚨 Sinalizador e sirene ligados' : 'Sinalizador e sirene desligados', 1200); } break;   /* [258ª] */
      case 'KeyF': if (o.tipo === 'onibus') { para(); if (!e.repeat) { if (Math.abs(o._vx || o._velocidade || 0) > 1) toast('Pare o ônibus para abrir as portas.', 1400); else { o._portaAberta = !o._portaAberta; porta(o._portaAberta); } } } break;   /* [258ª] portas do ônibus */
      case 'Space': e.preventDefault(); if (view._keys) view._keys.Space = true; e.stopPropagation(); break;
      default: break;
    }
  }, true);
  window.addEventListener('keyup', (e) => { if (e.code === 'KeyB') S.buzina = false; if (e.code === 'Space') { const v = V3(); if (v && v._keys) v._keys.Space = false; } }, true);
  document.addEventListener('mousemove', (e) => { const v = V3(); if (!v || !v._carroControlado || !document.pointerLockElement || naMissao(v)) return; S.olhar.yaw += (e.movementX || 0) * 0.0025; S.olhar.pitch = cl(S.olhar.pitch + (e.movementY || 0) * 0.002, -0.6, 0.7); if (CAMS[S.cam].id === 'dentro') S.olhar.yaw = cl(S.olhar.yaw, -2.3, 2.3); S.olhar.t = performance.now(); }, true);

  /** [365ª] "Ao dirigir, fica tremendo o veículo, em vez de ser fluido": a câmera era posta com a posição NOVA do veículo (logo depois da
   *  física, em _update) e a malha só andava no quadro seguinte (od-veiculos › quadro, na fila porQuadro, que roda ANTES de _update). A
   *  malha ficava sempre v·dt atrás da câmera — e, como o dt varia de quadro a quadro, o veículo "tremia" para frente e para trás na tela
   *  (pior nos pesados e lentos de acelerar, como a ambulância, cujo quadro custa mais). Agora a malha do veículo dirigido é posta na
   *  mesma posição usada pela câmera, no mesmo quadro. */
  function sincronizarGrupo(view) {
    const o = view && view._carroControlado; if (!o) return; const V = S.vPorId.get(o.id), g = V && V._grupo; if (!g) return;
    const ang = o.angulo || 0; g.position.x = o.x; g.position.z = o.y; g.rotation.y = -ang; V._ux = o.x; V._uz = o.y; V._ua = ang;
    if (V.pick) { V.pick.pos.x = o.x; V.pick.pos.z = o.y; if (V.pick.center && V.pick.center !== V.pick.pos) { V.pick.center.x = o.x; V.pick.center.z = o.y; } if (V.pick.obb) V.pick.obb.rotY = -ang; }
  }
  // ─────────────────────────── ganchos no View3D ───────────────────────────
  function ganchos() {
    const V = V3(); if (!V || !V._updateCarroCamera || V._carroSistema) return !!(V && V._carroSistema); V._carroSistema = true;
    const c0 = V._updateCarroCamera; V._updateCarroCamera = function () { if (naMissao(this)) return c0.apply(this, arguments); const ag = performance.now(), dt = S._tCam ? (ag - S._tCam) / 1000 : 0.016; S._tCam = ag; sincronizarGrupo(this); if (!atualizarCamera(this, dt)) return c0.apply(this, arguments); };
    const e0 = V._entrarNoCarro; V._entrarNoCarro = function (o) { const antes = this._carroControlado; const r = e0.apply(this, arguments); if (!antes && o && this._carroControlado === o && !naMissao(this)) aoEntrar(this, o); return r; };
    const s0 = V._sairDoCarro; V._sairDoCarro = function () { const o = this._carroControlado; const r = s0.apply(this, arguments); if (o) { pararSom(); soltarHolofotes(); esconderHud(this); if (S.anim && S.anim.tipo !== 'fechar') S.anim = null; } return r; };
    return true;
  }
  function quadro(dt, view) {
    if (!view) return; ganchos();
    quadroExplosoes(Math.min(0.1, dt || 0.016)); animarPorta(view, Math.min(0.15, dt || 0.016));
    const ag = performance.now(); if (ag - S.tHud > 100) { S.tHud = ag; if (view._carroControlado && !naMissao(view)) atualizarHud(view); else esconderHud(view);   /* na perseguição vale o painel da missão */ dicaEntrar(view); }
    if (!view._carroControlado && S.som) pararSom();
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  else { const t = setInterval(() => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) { EnvironmentTimeSystem.porQuadro.push(quadro); clearInterval(t); } }, 500); }
  tipoGuincho();

  function pararTudo() { try { pararSom(); soltarHolofotes(); } catch (e) { /* ignora */ } S.anim = null; S.trans = null; S.buzina = false; S.hud = null; }   /* [259ª] ao sair do 3D/trocar de mapa */
  window.addEventListener('od:motor-fechado', (e) => { if (!e.detail.eng._estudio3d) S.vPorId.clear(); });   /* [379ª] os carros da cena que fechou (48 MB na cidade de exemplo); a próxima visita registra os dela */
  window.CarroSistema = { farolDe, MODOS_FAROL, ROT_FAROL, neblina, pararTudo, S, CAMS, quadroVeiculo, dirigir, pisoEm, carroPerto, embarcar, desembarcar, trocarCamera, explodir, chamarGuincho, guinchar, combustivelDe, sujeiraDe, gravarVeic, distCaixa, atualizarHud };
})();
