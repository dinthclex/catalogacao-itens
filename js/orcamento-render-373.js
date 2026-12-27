/* =====================================================================================================================
 * js/orcamento-render-373.js — [373ª rodada] ORÇAMENTO UNIFICADO DO QUADRO: OBJETOS, CHAMADAS DE DESENHO E TRIÂNGULOS
 * (window.RenderBudget373)
 *
 * Pedidos (verbatim):
 *  • "Nas 'configurações 3D', os limites colocados pelos campos 'Limite de objetos por quadro' (estando 'Limitar objetos renderizados por
 *    quadro' habilitado) e 'Limite de chamadas de desenho por quadro' (estando 'Limitar chamadas de desenho por quadro' habilitado) não estão
 *    sendo aplicados. Coloquei 1200 (como limite de objetos) e 300 (como limite de chamadas de desenho). Porém, ambos foram acima desses
 *    valores, como visto nas informações (F8)."
 *  • "Implemente um controle por quantidade de triângulos, assim como os limites de objetos e draw calls. Muitas vezes o limite não será
 *    60fps, pois em algumas máquinas não passa de 20fps, por exemplo, mesmo sem objetos no cenário. O ideal seria fazer uma métrica de
 *    cenário vazio para aquele dispositivo por alguma porção de tempo, podendo refazer em algum outro momento, clicando em um botão, nas
 *    'configurações 3D', em uma seção para isso." + o prompt 'prompt-IA limite por triângulos.txt' (RenderBudgetManager: "o que for atingido
 *    primeiro", pressão = máx(objetos/limite, chamadas/limite, triângulos/limite); lodScale com descida rápida (×0,92, mín. 0,15) e subida
 *    lenta (×1,02, máx. 1,5); corte por distância/importância para chamadas e objetos; sem alocar no laço; indicador do gargalo).
 *
 * CAUSA (medida no IF-mapa e vista no print do F8 do pedido — "Draw calls: 803" e, logo abaixo, "Chamadas dos objetos: ~0 de 300 (limite)"):
 *  os dois limites antigos (Engine3D._updateFrameBudgetCulling, 216ª/244ª) só contavam e cortavam as PEÇAS SOLTAS do mapa. Tudo o que o
 *  🔥 Assar funde (células de 40 m), o HLOD, as instâncias, os pedaços das malhas longas e o compilado ficavam FORA da conta — eram
 *  "descontados do quadro anterior". No IF-mapa quase tudo está assado: as peças soltas eram ~0, o limite "estava cumprido" e as 803
 *  chamadas vinham das malhas fundidas, que nenhum limite podia esconder. E o "Objetos: 2281" do F8 é o que está CARREGADO na cena, não o
 *  que foi desenhado.
 *
 * O QUE FAZ: no momento do desenho principal (renderer.render da cena e da câmera do Ver em 3D) olha TUDO o que vai ser desenhado — peças,
 *  malhas assadas (cada uma pesa as peças que funde), instâncias, HLOD, compilado — e aplica os três limites juntos ("o que chegar primeiro"):
 *   1. TRIÂNGULOS → primeiro o LOD (LodMalhas372.escala = lodScale: desce ×0,92 por quadro quando passa do limite ou o quadro passa do alvo,
 *      sobe ×1,02 quando sobra folga); só se o LOD já está no mínimo e ainda passa, entra no corte;
 *   2. CHAMADAS e OBJETOS (e triângulos no fim) → corte por IMPORTÂNCIA: tamanho na tela (raio ÷ distância), do maior ao menor; o que fica
 *      abaixo do limiar some NESTE desenho e volta logo depois (nada é tirado da cena). O limiar sobe na hora e desce devagar (sem piscar);
 *      o que está em volta da câmera (ela dentro da esfera) nunca sai.
 *   3. [379ª] QUEM NÃO CABE VIRA CAIXA, NÃO SOME: quando o corte entra, js/longe-375.js passa a desenhar como caixa simples o que está mais longe, e a
 *      distância se ajusta sozinha até caber (modo automático dos "Elementos longe da câmera"). Na ordem do corte, parede, piso, porta, janela,
 *      telhado e escada pesam seis vezes o tamanho deles na tela; malha com muitas cópias entra cópia por cópia (js/instancias-379.js).
 *  A estimativa de chamadas por malha é corrigida pelo que o renderer contou de verdade no quadro anterior (sombras, passes extras).
 *  "A distância de renderização manda" (299ª) continua suspendendo o corte (só o LOD age) — como os limites antigos; ligar um limite nas
 *  Configurações 3D já desliga essa opção (354ª).
 *  MÉTRICA DO DISPOSITIVO: "📏 Medir este dispositivo" mede (1) o quadro do app com o cenário vazio (tudo escondido) por N segundos, (2) o
 *  custo de cada chamada de desenho e (3) o de cada triângulo (cenas de teste num alvo fora da tela) e sugere os limites para um fps alvo
 *  possível naquele aparelho; mostra também a placa de vídeo que o navegador está usando (avisa se o desenho é por software: SwiftShader /
 *  WARP / "Microsoft Basic Render" — aí o problema é a aceleração de hardware desligada no navegador, não o mapa).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.RenderBudget373) return;
  const PADRAO = { ativo: true, triAtivo: true, triMax: 500000, fpsAlvo: 0, intervaloMs: 200, lodMin: 0.15, lodMax: 1.5, duracaoMedida: 3,
    distSuspende375: false, protegerM375: 0 };
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const cfg = () => Object.assign({}, PADRAO, C0().orcamento373 || {});
  const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i;
  const st = {
    lodScale: 1, tau: 0, folgaDc: 1, folgaTri: 1, tFolga: 0, frameMs: 0, tQ: 0, kCalls: 1, gargalo: 'OK', suspenso: false,
    ocultos: [], ocultosSet: new Set(), tAval: 0, camK: '', estDesenhado: 0,
    medido: { calls: 0, tris: 0, objs: 0 }, lim: { obj: Infinity, dc: Infinity, tri: Infinity }, unidades: 0, cortadas: 0,
    calib: null, medindo: false,
  };
  const API = window.RenderBudget373 = { st, cfg, PADRAO, fpsAlvo: () => fpsAlvo() };

  /* ───────── pré-alocados (nada de new no laço) ───────── */
  let T = null, FR = null, PM = null, SP = null, V1 = null;
  const prep = () => { if (T) return true; T = window.THREE; if (!T) return false; FR = new T.Frustum(); PM = new T.Matrix4(); SP = new T.Sphere(); V1 = new T.Vector3(); return true; };
  const UN = [];   /* reuso das unidades */
  let nUN = 0;
  const porTopo = new Map();
  window.addEventListener('od:motor-fechado', () => { porTopo.clear(); nUN = 0; UN.length = 0; });   /* [379ª] as unidades guardavam as malhas da cena que fechou */
  function unidade(chave) { let u = porTopo.get(chave); if (u) return u; u = UN[nUN] || (UN[nUN] = { p: 0, dc: 0, tri: 0, w: 0, pri: 0, d: 0, ms: [] }); nUN++; u.p = 0; u.dc = 0; u.tri = 0; u.w = 0; u.pri = 0; u.e = false; u.d = Infinity; u.ms.length = 0; porTopo.set(chave, u); return u; }

  const fpsAlvo = () => { const c = cfg(); if (+c.fpsAlvo > 0) return +c.fpsAlvo; const k = C0().calib373; if (k && k.fpsVazio) return Math.max(10, Math.min(60, Math.round(k.fpsVazio * 0.75))); return 30; };

  function limites(E) {
    const ec = E._config || {}, c = cfg();
    /* [375ª C] "A conferência de limite deve ser feita observando os 3 limites (conforme estiverem habilitados) [...] o que bater primeiro faz não
       desenhar mais nada naquele quadro. Sobre estar acima do limite estabelecido, verifique se é porque estava marcado 'A distância de
       renderização manda'." — era isso: com ela marcada (padrão) os três limites ficavam SUSPENSOS (F8 dos prints: "gargalo: Suspenso (a distância
       de renderização manda)" com 10.485 chamadas para um limite de 600). Agora limite habilitado vale sempre; a suspensão virou opção à parte. */
    const manda = c.distSuspende375 === true && !!(E._distObrigatoria299 && E._distObrigatoria299() > 0);
    st.lim.obj = ec.objetoLimitePorFrameAtivo !== false ? Math.max(1, Math.round(+ec.objetoLimitePorFrame || 1200)) : Infinity;
    st.lim.dc = ec.limiteChamadasAtivo === true ? Math.max(10, Math.round(+ec.limiteChamadas || 600)) : Infinity;
    st.lim.tri = c.triAtivo ? Math.max(20000, Math.round(Math.max(50000, +c.triMax || 500000) * (window.AdaptTriFator374 || 1))) : Infinity;   /* [374ª B] campo adaptativo "Limite de triângulos" */
    st.suspenso = manda;
    return manda;
  }

  /* ───────── avaliação: o que vai ser desenhado, quanto custa e o que cortar ───────── */
  const raizEspecial = (u) => u && (u.assadorRaiz || u.hlodRaiz || u.comp354 || u.mundo372);
  /* "objeto" = o que o renderer percorre como um objeto: cada peça (nó de topo do mapa) conta 1 e cada malha que não é de uma peça (célula
     do 🔥 Assar, instância, HLOD, compilado) conta 1. Medido no IF-mapa: pesar a malha assada pelas peças que ela funde (centenas cada)
     tornava o limite impossível — só as células em volta da câmera já passavam de 1.200 e TODO o resto era cortado (17 chamadas). */
  function pesoObj() { return 0; }
  const ehChao = (o) => { const u = o.userData, k = u && u.pick; return !!(k && k.type === 'floor') || (o.frustumCulled === false && !(u && u.pick)); };   /* chão e céu: nunca saem do quadro */
  /* [375ª C] ordem de desenho sob limite: 1º chão/céu, 2º o que está em volta da câmera (dentro da esfera da malha), 3º o maior na tela.
     'coerência' (prioridade375): o que está a menos de protegerM metros passa na frente de tudo o que está mais longe. */
  function protegerM() { const P = window.Prioridade375; return P ? P.protegerM() : 0; }
  /* [378ª] triângulos que o buffer único (js/superficie-375.js) vai desenhar neste quadro. DEFEITO: eles contavam no total medido, mas o corte só age nas
     peças soltas: com o buffer sozinho já acima do limite, a folga caía até 5 % e 48 de 49 peças soltas sumiam ("As peças não podem desaparecer").
     Agora as soltas disputam o que sobra depois do buffer, e ele deixa lugar para elas (até 35 % do limite). */
  const triBuffer = () => { const Q = window.Superficie375; return Q && Q.estado && Q.estado() && Q.est.membros ? Q.est.triQuadro || 0 : 0; };
  /* [379ª] parede, piso, porta, janela, telhado e escada seguram a cena: sem eles aparece o que devia estar escondido, e quase não custam triângulos.
     Medido na sala de 216 mesas com o limite de 500 mil: a malha das paredes (36 triângulos) saía junto com tudo o que vinha depois do primeiro item
     que não coube. A malha fundida do 🔥 Assar conta como estrutura se tiver ao menos uma dessas peças. */
  const ESTR = new WeakMap(), PICK_ESTR = /^(floor|wall|porta|janela|subsolo)$/;
  function pecaEstrutural(n) { for (let p = n; p; p = p.parent) { const k = p.userData && p.userData.pick; if (k) return PICK_ESTR.test(k.type) || (k.type === 'object' && !!window.Longe375 && Longe375.ehEstrutura(k.ref && k.ref.tipo)); } return false; }
  function estrutural(o) {
    const m = o.userData.inst379 || o; let r = ESTR.get(m); if (r !== undefined) return r; r = false;
    const g = m.geometry && (m.geometry._orig372 || m.geometry), f = (g && g.userData && g.userData.faixas354) || m.userData.inst354;
    if (f && f.size) { let n = 0; for (const no of f.keys()) { if (pecaEstrutural(no)) { r = true; break; } if (++n > 600) break; } } else r = pecaEstrutural(m) || !!m.userData.mundo372;
    ESTR.set(m, r); return r;
  }
  function avaliar(E, cam) {
    if (!prep()) return;
    const c3 = E.camera3; c3.updateMatrixWorld(); PM.multiplyMatrices(c3.projectionMatrix, c3.matrixWorldInverse); FR.setFromProjectionMatrix(PM);
    const cx = cam.x, cy = cam.y, cz = cam.z, G = E._group;
    porTopo.clear(); nUN = 0;
    const mk = c3.layers.mask;   /* [378ª] peça que já está na malha da célula fica fora da camada da câmera: não é desenhada, não conta no limite (contava: 1.200 objetos "gastos" com peças escondidas) */
    const visitar = (o, topo) => {
      if (!o.visible) return;
      if (o.parent === G && !raizEspecial(o.userData)) topo = o;
      /* [378ª] material invisível = o renderer não desenha (peça já desenhada pela malha unificada do prédio): contava como objeto, enchia o limite de
         1.200 e tirava do quadro as peças pequenas de verdade ("As peças não podem desaparecer") */
      const M0 = o.material, semDesenho = !!M0 && (Array.isArray(M0) ? !M0.some((x) => x && x.visible !== false) : M0.visible === false);
      if (!semDesenho && (o.layers.mask & mk) !== 0 && (o.isMesh || o.isLine || o.isPoints) && o.geometry && o.geometry.attributes && o.geometry.attributes.position && !(o.userData && o.userData.orcamento373Fora)) {
        const g = o.geometry; let bs = o.isInstancedMesh && o.boundingSphere ? o.boundingSphere : (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere));
        if (bs && Number.isFinite(bs.radius)) {
          const e = o.matrixWorld.elements, s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
          SP.center.copy(bs.center).applyMatrix4(o.matrixWorld); SP.radius = bs.radius * s;
          if (SP.radius < 5000 && (o.frustumCulled === false || FR.intersectsSphere(SP))) {
            let p1; const ax = o.userData.inst379 ? o.userData : null;   /* [379ª] cópias escolhidas: valem a mais próxima e a maior na tela, não a esfera em volta de todas */
            const d = ax ? ax.d379 : Math.hypot(SP.center.x - cx, SP.center.y - cy, SP.center.z - cz) - SP.radius, p = ax ? Math.max(1e-6, ax.p379) : d <= 0.05 ? Infinity : SP.radius / d;
            const I = g.index, cnt = I ? I.count : g.attributes.position.count, dr = g.drawRange, n = Math.min(cnt, dr && Number.isFinite(dr.count) ? dr.count : cnt);
            const tri = o.isMesh ? (n / 3) * (o.isInstancedMesh ? (o.count || 1) : 1) : 0, dc = n < 1 ? 0 /* [378ª] malha sem nenhuma face não é chamada de desenho */ : Array.isArray(o.material) ? Math.max(1, (g.groups && g.groups.length) || o.material.length) : 1;
            if (ehChao(o)) p1 = 2; else if (p === Infinity) p1 = 1; else p1 = 0;
            const w = pesoObj(o), chave = w || !topo ? o : topo, u = unidade(chave);
            if (p > u.p) u.p = p; if (p1 > u.pri) u.pri = p1; if (d < u.d) u.d = d; u.dc += dc; u.tri += tri; u.w = w || 1; u.ms.push(o); if (!u.e && estrutural(o)) u.e = true;
          }
        }
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) visitar(ch[i], topo);
    };
    visitar(E.scene, null);
    st.unidades = nUN;
    const pm = protegerM(); let maiorK = 0;
    for (let i = 0; i < nUN; i++) { const u = UN[i]; if (u.pri === 0 && pm > 0 && u.d < pm) u.pri = 1; if (u.pri === 2) u.k = Infinity; else if (u.pri === 1) u.k = 1e6 - Math.max(0, u.d) * 1000 - Math.min(900, u.dc); else { u.k = Math.min(9e4, u.e ? u.p * 6 : u.p); if (u.k > maiorK) maiorK = u.k; } }
    const L = UN.slice(0, nUN).sort((a, b) => b.k - a.k);
    /* os três limites, somados na mesma passada: o primeiro que estourar encerra o quadro (nada menor/mais longe entra). `folga` corrige a
       estimativa pelo que a placa realmente desenhou no quadro anterior (sombras, passes extras, malhas de vários materiais). */
    let aO = 0, aD = 0, aT = 0, i0 = L.length; const k = st.kCalls, lO = st.lim.obj, lD = st.lim.dc * st.folgaDc, bf = triBuffer(), lT = st.lim.tri === Infinity ? Infinity : Math.max(st.lim.tri * 0.05, st.lim.tri - bf) * st.folgaTri;
    let tO = 0, tD = 0; st.triSoltas = 0; for (let i = 0; i < L.length; i++) { st.triSoltas += L[i].tri; tO += L[i].w; tD += L[i].dc * k; }
    st.pedido = Math.max(lO === Infinity ? 0 : tO / lO, lD === Infinity ? 0 : tD / lD, lT === Infinity ? 0 : st.triSoltas / lT);   /* [379ª] quanto do limite a cena inteira pediria */
    for (let i = 0; i < L.length; i++) {
      const u = L[i];
      if (u.pri !== 2 && ((aO + u.w > lO) || (aD + u.dc * k > lD) || (aT + u.tri > lT))) { i0 = i; break; }
      aO += u.w; aD += u.dc * k; aT += u.tri;
    }
    const alvo = i0 < L.length ? L[i0].k * 1.0000001 : 0;
    st.gargalo = 'OK';
    if (i0 < L.length) { const u = L[i0]; st.gargalo = aO + u.w > lO ? 'Corte por objetos' : aD + u.dc * k > lD ? 'Corte por chamadas de desenho' : 'Corte por triângulos'; }
    /* limiar: sobe na hora (corta já), desce devagar (volta aos poucos). [379ª] DEFEITO: um corte passageiro entre as peças em volta da câmera (valor da
       ordem de 1 milhão) virava o limiar de todas as outras (valores de 0,01 a 50), e descendo 15 % por vez elas demoravam até 17 s para voltar. Agora o
       limiar nunca passa do maior valor que existe entre as outras. */
    const alvoT = Math.min(alvo, maiorK * 1.01);
    st.tau = alvoT > st.tau ? alvoT : Math.min(st.tau, maiorK * 1.01) * 0.8 + alvoT * 0.2; if (st.tau < 1e-6) st.tau = 0;
    const tau = st.tau, antes = st.ocultosSet, novos = new Set(); let oO = 0, oD = 0, oT = 0, cort = 0;
    for (let i = 0; i < L.length; i++) {
      const u = L[i], volta = antes.has(u.ms[0]) ? tau * 1.05 : tau, fora = u.pri !== 2 && (i >= i0 || (u.pri === 0 && u.k < volta));   /* histerese: quem estava fora precisa de 5 % a mais para voltar */
      if (fora) { for (let j = 0; j < u.ms.length; j++) novos.add(u.ms[j]); cort++; }
      else { oO += u.w; oD += u.dc; oT += u.tri; }
    }
    st.ocultosSet = novos; st.ocultos = Array.from(novos); st.cortadas = cort; st.estDesenhado = oD; st.medido.objs = oO; st.triEst = oT;
    if (!cort && st.lodScale < 0.99 && st.lim.tri !== Infinity) st.gargalo = 'LOD ativo';
    /* [379ª] em vez de sumir, o que está mais longe vira caixa simples; a distância se ajusta até caber e volta quando sobra */
    st.caixasDe = window.Longe375 && Longe375.limite379 ? Longe375.limite379(cort > 0 && i0 < L.length, st.pedido, E._renderDistance ? E._renderDistance() : 150) : null;
  }

  /* ───────── antes / depois do desenho principal ───────── */
  const ocultadosAgora = [];
  const semCaixas = () => { if (st.caixasDe != null) st.caixasDe = window.Longe375 && Longe375.limite379 ? Longe375.limite379(false, 0, 0) : null; };   /* [379ª] sem limite não há por que trocar nada por caixa */
  function antes(E) {
    const c = cfg(); ocultadosAgora.length = 0;
    if (!c.ativo || st.medindo) { semCaixas(); if (st.lodScale !== 1) { st.lodScale = 1; if (window.LodMalhas372) LodMalhas372.escala = 1; } st.ocultos = []; st.ocultosSet = new Set(); st.tau = 0; st.cortadas = 0; st.gargalo = c.ativo ? 'Medindo' : 'Desligado'; return null; }
    const agora = performance.now(); st.mesmoQuadro = !!st.tQ && agora - st.tQ < 3;   /* outro passe do mesmo quadro (vidro, silhueta…) */
    if (!st.mesmoQuadro) { if (st.tQ) { const dt = Math.min(2000, agora - st.tQ); st.frameMs = st.frameMs ? st.frameMs * 0.9 + dt * 0.1 : dt; } st.tQ = agora; }
    const manda = limites(E);
    /* LOD pelos triângulos (e pelo tempo do quadro) — descida rápida, subida lenta */
    const alvoMs = 1000 / fpsAlvo(), m = st.medido;
    const rT = st.lim.tri !== Infinity ? m.tris / st.lim.tri : 0, rD = st.lim.dc !== Infinity ? m.calls / st.lim.dc : 0, rO = st.lim.obj !== Infinity ? m.objs / st.lim.obj : 0;
    const pressao = Math.max(rT, rD, rO);
    if (st.mesmoQuadro) { /* LOD já ajustado neste quadro */ }
    else if (st.lim.tri !== Infinity) {
      if (rT > 1 || st.frameMs > alvoMs * 1.1) st.lodScale = Math.max(c.lodMin, st.lodScale * 0.92);
      else if (pressao < 0.8 && st.frameMs < alvoMs * 0.9) st.lodScale = Math.min(c.lodMax, st.lodScale * 1.02);
    } else st.lodScale = Math.min(1, st.lodScale * 1.02 + 0.001);
    if (window.LodMalhas372) LodMalhas372.escala = st.lodScale;
    const cortar = !manda && (st.lim.obj !== Infinity || st.lim.dc !== Infinity || st.lim.tri !== Infinity);
    if (!cortar) { semCaixas(); if (st.ocultos.length) { st.ocultos = []; st.ocultosSet = new Set(); } st.tau = 0; st.cortadas = 0; st.gargalo = manda ? 'Suspenso (a distância de renderização manda)' : (st.lodScale < 0.99 && st.lim.tri !== Infinity ? 'LOD ativo' : 'OK'); return null; }
    /* folga grande e nada cortado: não precisa nem olhar a cena */
    if (!st.ocultos.length && st.tau === 0 && pressao < 0.75 && agora - st.tAval < 1500) return null;
    const cam = E.camera3.position, ck = Math.round(cam.x) + ',' + Math.round(cam.y) + ',' + Math.round(cam.z) + ',' + Math.round(E.camera3.rotation.y * 12) + ',' + Math.round(E.camera3.rotation.x * 12);
    if (agora - st.tAval > c.intervaloMs || (st.apertou && agora - st.tAval > 30) || (ck !== st.camK && agora - st.tAval > 60)) { st.tAval = agora; st.apertou = false; st.camK = ck; avaliar(E, cam); }
    const L = st.ocultos; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.visible) { o.visible = false; ocultadosAgora.push(o); } }
    return ocultadosAgora;
  }
  /* [375ª C] realimentação: se o quadro real passou do limite, a próxima avaliação usa um limite menor (e volta devagar quando sobra) */
  function corrigirFolga() {
    if (!st.tAval) return; const m = st.medido, f = (real, lim, at) => { if (lim === Infinity || !(real > 0)) return 1; const r = real / lim; return r > 1 ? Math.max(0.05, at / Math.min(4, r)) : (r < 0.9 ? Math.min(1, at * 1.03) : at); };
    if (st.tAval === st.tFolga) return; st.tFolga = st.tAval;
    const a = st.folgaDc, b = st.folgaTri; st.folgaDc = f(m.calls, st.lim.dc, a); const bf = st.lim.tri === Infinity ? 0 : triBuffer(); st.folgaTri = f(Math.max(0, m.tris - bf), st.lim.tri === Infinity ? Infinity : Math.max(st.lim.tri * 0.05, st.lim.tri - bf), b); if (st.folgaDc < a || st.folgaTri < b) st.apertou = true;
  }
  function depois(info) {
    const m = st.medido; if (!st.mesmoQuadro) corrigirFolga(); if (st.mesmoQuadro) { m.calls += info.calls || 0; m.tris += info.triangles || 0; } else { m.calls = info.calls || 0; m.tris = info.triangles || 0; }
    if (st.estDesenhado > 0 && m.calls > 0) { const k = Math.max(0.5, Math.min(4, m.calls / st.estDesenhado)); st.kCalls = st.kCalls * 0.9 + k * 0.1; }
  }

  /* ───────── o desenho principal (renderer compartilhado: só a cena e a câmera do Ver em 3D) ───────── */
  function instalarRenderer(E) {
    const R = E && E.renderer; if (!R || R.__rb373) return; R.__rb373 = true;
    const r0 = R.render;
    R.render = function (scene, camera) {
      const V = window.View3D, Ev = V && V._engine;
      if (!Ev || scene !== Ev.scene || camera !== Ev.camera3) return r0.apply(this, arguments);
      let oc = null, cp = null; try { if (window.Instancias379 && !st.medindo && !scene.overrideMaterial) cp = Instancias379.antes(Ev); } catch (e) { cp = null; if (!st.erroCopias) { st.erroCopias = true; console.warn('[379ª] cópias iguais', e); } }   /* [379ª] js/instancias-379.js */
      try { oc = antes(Ev); } catch (e) { oc = null; }
      try { return r0.apply(this, arguments); }
      finally { if (oc) for (let i = 0; i < oc.length; i++) oc[i].visible = true; if (cp) try { Instancias379.depois(cp); } catch (e) { /* ignora */ } try { depois(this.info.render); } catch (e) { /* ignora */ } }
    };
  }
  /* os limites antigos (só peças soltas) ficam desligados enquanto o orçamento unificado está ativo: senão as peças seriam cortadas duas vezes */
  function instalarMotor() {
    const E3 = window.Engine3D; if (!E3 || !E3.prototype || E3.prototype._rb373) return !!(E3 && E3.prototype && E3.prototype._rb373); E3.prototype._rb373 = true;
    const f0 = E3.prototype._updateFrameBudgetCulling;
    if (typeof f0 === 'function') E3.prototype._updateFrameBudgetCulling = function () {
      const c = this._config; if (!c || !cfg().ativo) return f0.apply(this, arguments);
      const a = c.objetoLimitePorFrameAtivo, b = c.limiteChamadasAtivo; c.objetoLimitePorFrameAtivo = false; c.limiteChamadasAtivo = false; this._cfgMemo = null;
      try { return f0.apply(this, arguments); } finally { c.objetoLimitePorFrameAtivo = a; c.limiteChamadasAtivo = b; this._cfgMemo = null; }
    };
    return true;
  }
  /* F8: a linha antiga "Chamadas dos objetos: ~0 de 300 (limite)" dá lugar ao orçamento real */
  function instalarF8() {
    const V = window.View3D; if (!V || V._rb373f8 || typeof V._txtChunk !== 'function') return; V._rb373f8 = true;
    const f0 = V._txtChunk;
    V._txtChunk = function () {
      let t = f0.apply(this, arguments) || ''; const c = cfg(); if (!c.ativo) return t;
      t = t.replace(/\nChamadas dos objetos:[^\n]*/, '');
      return t + '\n' + resumoTexto();
    };
  }
  const k = (n) => n >= 1e6 ? (n / 1e6).toFixed(2).replace('.', ',') + ' mi' : n >= 10000 ? Math.round(n / 1000) + 'k' : Math.round(n).toLocaleString('pt-BR');
  const lim = (v) => v === Infinity ? 'sem limite' : k(v);
  function resumoTexto() {
    const m = st.medido;
    return '🎯 Orçamento do quadro: objetos ' + (st.tAval && !st.suspenso ? k(m.objs) : '—') + ' / ' + lim(st.lim.obj) + ' · chamadas ' + m.calls + ' / ' + lim(st.lim.dc) + ' · triângulos ' + k(m.tris) + ' / ' + lim(st.lim.tri)
      + '\n   gargalo: ' + st.gargalo + (st.cortadas ? ' (' + st.cortadas + ' de ' + st.unidades + ' fora neste quadro)' : '') + (st.caixasDe ? ' · caixas a partir de ' + String(st.caixasDe).replace('.', ',') + ' m' : '') + ' · LOD ×' + st.lodScale.toFixed(2).replace('.', ',') + ' · alvo ' + fpsAlvo() + ' fps';
  }
  API.resumoTexto = resumoTexto;
  API.resumo = () => ({ objetos: st.medido.objs, chamadas: st.medido.calls, triangulos: st.medido.tris, limites: { objetos: st.lim.obj === Infinity ? null : st.lim.obj, chamadas: st.lim.dc === Infinity ? null : st.lim.dc, triangulos: st.lim.tri === Infinity ? null : st.lim.tri }, gargalo: st.gargalo, lodScale: +st.lodScale.toFixed(3), cortadas: st.cortadas, unidades: st.unidades, fpsAlvo: fpsAlvo(), quadroMs: Math.round(st.frameMs) });

  /* ───────── placa de vídeo ───────── */
  function placa(R) {
    try {
      const gl = R.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const ren = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), ven = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      return { placa: String(ren || ''), fabricante: String(ven || ''), software: SOFT.test(String(ren || '')) };
    } catch (e) { return { placa: '', fabricante: '', software: false }; }
  }
  /* [375ª A] "Não deveria dar essas travadas" (cenário vazio, só andando): o nome da placa era perguntado ao navegador A CADA QUADRO (pela espera das
     Configurações 3D da 374ª). gl.getParameter obriga a página a parar até a placa terminar tudo o que está na fila; no desenho por software isso dava
     as travadinhas. A placa não muda: pergunta-se uma vez por renderizador. */
  const placas = new WeakMap();
  API.placa = () => { const V = window.View3D, E = V && V._engine, R = E && E.renderer; if (!R) return null; let p = placas.get(R); if (!p) { p = placa(R); if (p.placa) placas.set(R, p); } return p; };

  /* ───────── 📏 métrica do dispositivo (cenário vazio + custo por chamada e por triângulo) ───────── */
  const pausa = () => new Promise((r) => setTimeout(r, 0));
  const mediana = (a) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  async function quadrosDoApp(ms) {
    const tempos = []; let t0 = 0; const fim = performance.now() + ms;
    await new Promise((ok) => { const f = (t) => { if (t0) tempos.push(t - t0); t0 = t; if (performance.now() < fim) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    return mediana(tempos);
  }
  async function medirCena(R, rt, sc, cam, ms) {
    const buf = new Uint8Array(4), tempos = [], fim = performance.now() + ms;
    while (performance.now() < fim) {
      const t = performance.now(); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, 1, 1, buf); tempos.push(performance.now() - t);
      await pausa();
    }
    return mediana(tempos);
  }
  API.medir = async function (aoProgresso) {
    const V = window.View3D, E = V && V._engine; if (!E || !E.renderer || !E.scene || !prep()) throw new Error('Abra o "Ver em 3D" primeiro.');
    if (st.medindo) throw new Error('Já está medindo.');
    const c = cfg(), dur = Math.max(1, Math.min(30, +c.duracaoMedida || 3)) * 1000, R = E.renderer, prog = (t) => { try { aoProgresso && aoProgresso(t); } catch (e) { /* ignora */ } };
    st.medindo = true; const res = { data: new Date().toISOString() };
    const escondidos = [];
    try {
      Object.assign(res, placa(R));
      /* [374ª A] 0. o app SEM desenhar o 3D: separa o custo da página (scripts, janelas abertas, temporizadores) do custo do desenho — no PC do
         usuário o "cenário vazio" dava 216 ms por quadro, e a bancada mostrou que quase todo esse tempo era da página (estilos recalculados
         por causa de regras :has() e de vigias da interface), não da placa de vídeo. */
      prog('0/3 · Sem desenhar o 3D por ' + (dur / 1000) + ' s…');
      { const ant = E._pularDesenho; E._pularDesenho = () => true; try { const ms0 = await quadrosDoApp(dur); res.msSemDesenho = +ms0.toFixed(2); res.fpsSemDesenho = ms0 > 0 ? +(1000 / ms0).toFixed(1) : 0; } finally { E._pularDesenho = ant; } }
      /* 1. o app com o cenário vazio (tudo escondido; luzes ficam): o quadro mais rápido possível NESTE aparelho, com tudo o que o app roda */
      prog('1/3 · Cenário vazio por ' + (dur / 1000) + ' s…');
      E.scene.children.forEach((o) => { if (!o.isLight && !o.isCamera && o.visible) { o.visible = false; escondidos.push(o); } });
      const msVazio = await quadrosDoApp(dur);
      escondidos.forEach((o) => { o.visible = true; }); escondidos.length = 0;
      res.msVazio = +msVazio.toFixed(2); res.fpsVazio = msVazio > 0 ? +(1000 / msVazio).toFixed(1) : 0;
      /* 2 e 3. custo por chamada e por triângulo, numa cena de teste fora da tela, do tamanho da imagem do 3D */
      const w = Math.max(64, E._rtPixelW || 500), h = Math.max(64, E._rtPixelH || 300), rt = new T.WebGLRenderTarget(w, h);
      const cam = new T.PerspectiveCamera(60, w / h, 0.1, 200); cam.position.set(0, 0, 30); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      const luz = () => { const s = new T.Scene(); s.add(new T.AmbientLight(0xffffff, 0.6)); const d = new T.DirectionalLight(0xffffff, 1); d.position.set(5, 10, 7); s.add(d); return s; };
      const vazia = luz(), mat = new T.MeshStandardMaterial({ color: 0x8899aa, roughness: 0.8 });
      const NC = 400, cx = new T.BoxGeometry(0.4, 0.4, 0.4), sc = luz();
      for (let i = 0; i < NC; i++) { const m = new T.Mesh(cx, mat); m.position.set((i % 20) - 9.5, Math.floor(i / 20) - 9.5, 0); m.matrixAutoUpdate = false; m.updateMatrix(); sc.add(m); }
      const esf = new T.SphereGeometry(6, 500, 500), st2 = luz(), me = new T.Mesh(esf, mat); st2.add(me);
      const NT = (esf.index ? esf.index.count : esf.attributes.position.count) / 3;
      prog('2/3 · Custo de cada chamada de desenho…');
      R.compile(sc, cam); R.compile(st2, cam);
      const m0 = await medirCena(R, rt, vazia, cam, Math.min(dur, 2000)), m1 = await medirCena(R, rt, sc, cam, Math.min(dur, 3000));
      prog('3/3 · Custo dos triângulos…');
      const m2 = await medirCena(R, rt, st2, cam, Math.min(dur, 3000));
      R.setRenderTarget(null); rt.dispose(); cx.dispose(); esf.dispose(); mat.dispose();
      res.msCenaVaziaGPU = +m0.toFixed(3); res.msPorChamada = Math.max(0.0005, (m1 - m0) / NC); res.msPorMilTri = Math.max(0.0001, (m2 - m0) / NT * 1000);
      res.msPorChamada = +res.msPorChamada.toFixed(4); res.msPorMilTri = +res.msPorMilTri.toFixed(4);
      /* sugestão: fps alvo possível (até 75 % do fps vazio, entre 10 e 60) e metade do que sobra para chamadas, metade para triângulos */
      const alvo = +c.fpsAlvo > 0 ? +c.fpsAlvo : Math.max(10, Math.min(60, Math.round(res.fpsVazio * 0.75)));
      const sobra = Math.max(2, 1000 / alvo - res.msVazio);
      res.fpsAlvo = alvo; res.sobraMs = +sobra.toFixed(1);
      res.sugChamadas = Math.max(50, Math.min(5000, Math.round(sobra * 0.5 / res.msPorChamada / 10) * 10));
      res.sugTriangulos = Math.max(50000, Math.min(5000000, Math.round(sobra * 0.5 / res.msPorMilTri * 1000 / 50000) * 50000));
      res.res = w + '×' + h;
      st.calib = res;
      try { await MapConfig.set({ calib373: res }); } catch (e) { /* ignora */ }
      prog('Pronto.');
      return res;
    } finally { escondidos.forEach((o) => { o.visible = true; }); st.medindo = false; try { R.setRenderTarget(null); } catch (e) { /* ignora */ } }
  };
  API.aplicarSugestao = async function () {
    const k3 = C0().calib373; if (!k3) throw new Error('Meça o dispositivo primeiro.');
    const o = Object.assign({}, C0().orcamento373 || {}, { triAtivo: true, triMax: k3.sugTriangulos });
    await MapConfig.set({ limiteChamadasAtivo: true, limiteChamadas: k3.sugChamadas, orcamento373: o });
  };

  /* ───────── Configurações 3D ───────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function textoCalib(r) {
    if (!r) return 'Ainda não medido neste navegador.';
    const d = new Date(r.data);
    return 'Medido em ' + (isNaN(d) ? '?' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })) + ' (' + esc(r.res || '') + '): cenário vazio <b>' + String(r.fpsVazio).replace('.', ',') + ' fps</b> (' + String(r.msVazio).replace('.', ',') + ' ms por quadro) · cada chamada ≈ ' + String(r.msPorChamada).replace('.', ',') + ' ms · cada mil triângulos ≈ ' + String(r.msPorMilTri).replace('.', ',') + ' ms'
      + '<br>Sugestão para <b>' + r.fpsAlvo + ' fps</b>: até <b>' + r.sugChamadas + '</b> chamadas e <b>' + k(r.sugTriangulos) + '</b> triângulos por quadro.'
      + (r.placa ? '<br>Placa de vídeo usada pelo navegador: <code>' + esc(r.placa) + '</code>' : '')
      + (r.msSemDesenho != null ? '<br>Sem desenhar o 3D (só a página, os scripts e as janelas abertas): <b>' + String(r.fpsSemDesenho).replace('.', ',') + ' fps</b> (' + String(r.msSemDesenho).replace('.', ',') + ' ms por quadro)' + (r.msSemDesenho > r.msVazio * 0.6 ? ' — <b>a maior parte do tempo do quadro vazio é da página, não do desenho</b> (feche as janelas que não estiver usando).' : '.') : '')
      /* [374ª A] o aviso antigo mandava ligar "Usar aceleração de hardware" — no PC do usuário ela já estava ligada: "Microsoft Basic Render Driver"
         é o WARP do Windows, usado quando o Windows não oferece uma placa de vídeo utilizável (driver ausente, lista de bloqueio, travamentos). */
      + (r.software ? '<br><b style="color:#f87171">⚠️ O 3D está sendo desenhado SEM a placa de vídeo (por software' + (/basic render|warp/i.test(r.placa || '') ? ': o WARP do Windows' : '') + '). Ligar a aceleração no navegador não resolve se ela já está ligada: o Windows está sem um vídeo utilizável (driver ausente, bloqueio ou travamentos da placa).</b> <button type="button" class="btn secondary sm" data-orc374-soft>❓ Por quê e como resolver</button> <button type="button" class="btn secondary sm" data-orc374-perfil>⚡ Perfil para desenho por software</button>' : '');
  }
  function secao() {
    const ref = document.getElementById('mc-limite-dc-wrap'); if (!ref || document.getElementById('mc-orc373')) return;
    const c = cfg(), d = document.createElement('div'); d.id = 'mc-orc373'; d.style.cssText = 'margin-top:10px;padding:8px;border:1px solid rgba(96,165,250,.55);border-radius:8px;font-size:13px';
    const des = c.triAtivo ? '' : ' disabled';
    d.innerHTML = '<div style="font-weight:600;margin-bottom:4px" title="Os limites de objetos, de chamadas de desenho e de triângulos valem para TUDO o que é desenhado (peças, malhas do 🔥 Assar, instâncias, HLOD, compilado) — o que chegar primeiro.">🎯 Orçamento do quadro (objetos, chamadas e triângulos)</div>'
      + '<label style="display:flex;gap:6px;align-items:center" title="Desligado: os limites contam só as peças soltas do mapa (comportamento da 372ª) e o limite de triângulos não age."><input type="checkbox" data-orc373="ativo"' + (c.ativo ? ' checked' : '') + '> Os limites valem para tudo o que é desenhado</label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:4px" title="Desligado (padrão): limite habilitado vale sempre — o primeiro dos três que for atingido encerra o quadro. Ligado: enquanto &quot;A distância de renderização manda&quot; estiver marcada, os limites não cortam nada (só a simplificação das malhas age)."><input type="checkbox" data-orc373="distSuspende375"' + (c.distSuspende375 ? ' checked' : '') + '> “A distância de renderização manda” suspende os limites</label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-orc373="triAtivo"' + (c.triAtivo ? ' checked' : '') + '> Habilitar limite de triângulos</label>'
      + '<label data-orc373-w="tri" style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin-top:4px' + (c.triAtivo ? '' : ';opacity:.45') + '" title="Acima disto, primeiro as malhas pesadas passam para os níveis simplificados (LOD); se ainda passar, o que é menor na tela sai do desenho.">Máximo de triângulos <input type="number" data-orc373="triMax" min="50000" max="5000000" step="50000" value="' + c.triMax + '" style="width:120px"' + des + '></label>'
      + '<div data-orc373-vivo style="margin-top:6px;font-family:ui-monospace,monospace;font-size:12px;opacity:.9;white-space:pre-wrap"></div>'
      /* [375ª D] "No texto, informa que o alvo é '30 fps', deve ser possível definir esse alvo por meio de um campo" — o campo existia, mas
         acima do texto e chamado de outro jeito; agora fica logo abaixo do texto, com o mesmo nome e dizendo de onde vem o valor em uso */
      + '<label style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px" title="O “alvo” do texto acima: o tempo de quadro que o LOD do orçamento tenta manter. 0 = automático: 75 % do fps do cenário vazio medido neste aparelho (entre 10 e 60); sem medida, 30.">🎯 Alvo (fps) <input type="number" data-orc373="fpsAlvo" min="0" max="240" step="1" value="' + (+c.fpsAlvo || 0) + '" style="width:80px"> <span data-orc375-alvo style="opacity:.8;font-size:12px"></span></label>'
      + '<div style="margin-top:8px;padding-top:6px;border-top:1px dashed rgba(148,163,184,.5)"><div style="font-weight:600">📏 Métrica deste dispositivo</div>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn secondary" data-orc373-medir title="Mede o quadro do app com o cenário vazio (tudo escondido) e o custo de cada chamada de desenho e de cada triângulo nesta placa de vídeo, nesta resolução. A tela do 3D fica vazia durante a medida.">📏 Medir este dispositivo</button>'
      + '<label style="display:flex;gap:4px;align-items:center">por <input type="number" data-orc373="duracaoMedida" min="1" max="30" step="1" value="' + c.duracaoMedida + '" style="width:56px"> s</label>'
      + '<button type="button" class="btn secondary" data-orc373-aplicar title="Liga os limites de chamadas e de triângulos com os valores sugeridos.">Aplicar os limites sugeridos</button></div>'
      + '<div data-orc373-calib style="margin-top:6px;font-size:12px;line-height:1.45">' + textoCalib(C0().calib373) + '</div></div>';
    d.addEventListener('change', (e) => {
      const kk = e.target.dataset.orc373; if (!kk) return; const v = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
      if (kk === 'triAtivo') { const w = d.querySelector('[data-orc373-w="tri"]'); if (w) { w.style.opacity = v ? '' : '.45'; const i = w.querySelector('input'); if (i) i.disabled = !v; } }
      MapConfig.set({ orcamento373: Object.assign({}, C0().orcamento373 || {}, { [kk]: v }) });
    });
    d.querySelector('[data-orc373-medir]').addEventListener('click', async (e) => {
      const b = e.currentTarget, out = d.querySelector('[data-orc373-calib]'); b.disabled = true;
      try { const r = await API.medir((t) => { out.textContent = t; }); out.innerHTML = textoCalib(r); }
      catch (er) { out.textContent = '⚠️ ' + ((er && er.message) || er); }
      finally { b.disabled = false; }
    });
    d.querySelector('[data-orc373-aplicar]').addEventListener('click', async () => {
      const out = d.querySelector('[data-orc373-calib]');
      try { await API.aplicarSugestao(); const k3 = C0().calib373; out.innerHTML = textoCalib(k3) + '<br>✅ Aplicado: ' + k3.sugChamadas + ' chamadas e ' + k(k3.sugTriangulos) + ' triângulos por quadro.'; const cb = document.getElementById('mc-limite-dc-ativo'), nv = document.getElementById('mc-limite-dc'); if (cb) cb.checked = true; if (nv) { nv.disabled = false; nv.value = k3.sugChamadas; } const w = document.getElementById('mc-limite-dc-wrap'); if (w) w.classList.remove('mc-desabilitado'); const tm = d.querySelector('[data-orc373="triMax"]'); if (tm) { tm.value = k3.sugTriangulos; tm.disabled = false; } const ta = d.querySelector('[data-orc373="triAtivo"]'); if (ta) ta.checked = true; }
      catch (er) { out.textContent = '⚠️ ' + ((er && er.message) || er); }
    });
    /* [374ª B] "ao clicar na região de 'Medir este dispositivo', acaba rolando involuntariamente para a região de informações (F8)" — CAUSA: o
       #mc-limite-dc-wrap fica DENTRO de um <label> (o do "Pixel ratio do 3D"); esta seção entrava junto dentro dele e qualquer clique nela era
       um clique no rótulo, que leva o foco para o seletor do pixel ratio e faz a janela rolar até ele (e às vezes abria/fechava o seletor).
       Agora a seção entra DEPOIS do rótulo. */
    const ancora = ref.closest('label') || ref; ancora.parentNode.insertBefore(d, ancora.nextSibling);
    let ult = '';
    const vivo = setInterval(() => { const el = d.querySelector('[data-orc373-vivo]'); if (!el || !el.isConnected) { clearInterval(vivo); return; } const V = window.View3D; const t = V && V._engine && V._engine._ready ? resumoTexto() : 'Abra o Ver em 3D para ver o consumo do quadro.'; if (t !== ult) { ult = t; el.textContent = t; } }, 500);
  }

  /* [374ª A] botões do aviso de desenho por software (o texto do resultado é refeito a cada medida: escuta delegada) */
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest && e.target.closest('[data-orc374-soft],[data-orc374-perfil]'); if (!t || !window.App374 || !App374.perfilSoftware) return;
    e.preventDefault(); if (t.hasAttribute('data-orc374-soft')) App374.perfilSoftware.explicar(); else App374.perfilSoftware.aplicar();
  });
  /* ───────── instalação ───────── */
  (function gancho(n) {
    try {
      instalarMotor(); instalarF8();
      const V = window.View3D, E = V && V._engine; if (E) instalarRenderer(E);
      if (!st.calib && C0().calib373) st.calib = C0().calib373;
    } catch (e) { /* ignora */ }
    setTimeout(() => gancho(n + 1), n < 40 ? 500 : 2000);
  })(0);
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
})();
