/* =====================================================================================================================
 * js/objetos/od-banheiro-pecas.js — [253ª] PEÇAS DO BANHEIRO REFEITAS: lixeira com pedal, barra de apoio inox, mictório coletivo de inox
 * (window.BanheiroPecas). Substitui os construtores desses tipos em BathroomSanitarySystem.B (o resto do sistema — catálogo, painel, NBR,
 * ASCII, esgoto — continua lá) e acrescenta os campos/acionamentos pelos pontos de extensão BathroomSanitarySystem.EXT.
 *
 * Pedidos:
 *  • LIXEIRA COM PEDAL: "deve ser possível abrir/fechar a tampa com animação do pedal. Colocar/tirar o saco de lixo."
 *    → pisar no pedal (E, duplo clique ou clique na lixeira no Ver em 3D) abre a tampa: o pedal desce, a haste de trás sobe e a tampa gira
 *      na dobradiça — as três partes animadas juntas (obj.abertos.tampa, mesmo mecanismo das gavetas/portas — js/interacao.js). O saco de lixo
 *      (forro preto dobrado por cima da borda) entra/sai pelo painel ("Saco de lixo colocado") ou pelo E com a tampa aberta.
 *      Vale também para as lixeiras com pedal do tipo "lixeira" (modelos de inox e de plástico).
 *  • BARRA DE APOIO INOX: "os cantos são como um arco de círculo, não uma linha reta até os pratos na parede. Pesquise sobre este objeto para
 *    mais formatos, tamanhos e modelos." → cada ponta vira um arco de 90° (raio = afastamento) que entra na canopla (prato) da parede;
 *    modelos: reta (40–90 cm), vertical, em L (direita/esquerda), em U fixa (lavatório) e articulada (rebatível, levanta com E/duplo clique).
 *  • MICTÓRIO COLETIVO DE INOX: "deve ser possível acioná-lo, assim como no vaso sanitário, de acordo com a sua sistemática. Ao ligá-lo nas
 *    tubulações, as curvas dos dutos devem ser como peças de verdade. Atualmente, a primeira curva que sai dele fica retorcida e a curva
 *    seguinte, nem é uma curva é uma esfera. Deve haver uma abertura de verdade para vazão da água."
 *    → válvula de mictório de fechamento automático (aperta → ~6 s de água) ou registro (abre/fecha); a água sai do tubo perfurado, lava a
 *      chapa de trás (cortina d'água animada), corre no fundo e gira no ralo. O fundo da calha tem FURO de verdade (válvula de escoamento
 *      com grelha e o tubo por baixo); o sifão/tubo de queda usa joelhos de 90° de verdade (setor de toro com as bolsas), sem torção e sem esfera.
 *
 * ESTIMADO pelas fotos/pesquisa (fontes no relatório da rodada):
 *  • Lixeira: Ø 30 × 47 cm (30 L), tampa abre ~66°, curso do pedal ~3,5 cm, haste externa atrás; saco de 30 L dobrado 5 cm por fora da borda.
 *  • Barra: tubo inox Ø 3,2 cm (opções 3,8 e 4,0 — NBR 9050: 3 a 4,5 cm), afastamento livre de 4 cm da parede, canopla Ø 7 cm, eixo a 75 cm
 *    do piso; L 70 × 70 cm; U fixa com 45 cm de avanço; articulada de 80 cm com placa de parede 12 × 20 cm.
 *  • Mictório: calha de inox 0,8 mm (chapa desenhada com 6 mm para não sumir), válvula de mictório tipo "pressmatic" (fecha em ~6 s) a ~1,10 m
 *    do piso, tubo de lavagem Ø 16 mm com furos a cada 4 cm, ralo Ø 5 cm, tubulação de esgoto DN 50 com joelhos de raio 4,5 cm.
 * Convenção do motor: frente local = +z, costas na parede (z = −D/2), y = 0 na base do grupo (a elevação do catálogo já somada).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const BSS = () => window.BathroomSanitarySystem;
  const VD = () => window.VasoDetalhado;

  /* ───────── utilidades ───────── */
  /** Grupo-filho com "add" próprio (as peças entram nele). */
  function subGrupo(T, pai, x, y, z) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); g.userData.T = T; pai.add(g); return g; }
  function adderEm(g) { return (geo, mat, x, y, z, parte) => { const m = new g.userData.T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; if (parte) m.userData.parte = parte; g.add(m); return m; }; }
  /** Marca o grupo como parte MÓVEL (mesmo formato do ObjDet: a Interacao anima a pose a partir de obj.abertos[chave]). */
  function movel(g, mv) { g.userData.odMovel = Object.assign({}, mv, { base: { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z } }); return g; }
  /** Depois de montar fora do BathroomSanitarySystem (ObjDet): registra as partes móveis no motor. */
  function registrarMoveis(engine, g, obj) {
    if (!window.ObjDet || !ObjDet.aplicarPose) return;
    g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (!mv) return; mv.obj = obj; ObjDet.aplicarPose(x, ObjDet.poseAberta(obj, mv) ? 1 : 0); (engine._odMoveis = engine._odMoveis || new Set()).add(x); });
  }
  const corHex = (o, padrao) => (o && typeof o.cor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.cor)) ? parseInt(o.cor.slice(1), 16) : padrao;
  /* [378ª] "faces invertidas, faces invisíveis": o torno do three.js só aponta as faces para fora com o perfil dado de baixo para cima; a tampa das lixeiras
     com pedal vinha de cima para baixo e estava do avesso (de cima via-se o fundo dela). Perfil fechado no eixo no sentido errado é virado aqui. */
  const lathe = (T, pts, seg) => { const n = pts.length; let a = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0 && pts[0][0] < 1e-6 && pts[n - 1][0] < 1e-6) pts = pts.slice().reverse(); return new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg || 32); };
  function gravarObj(id, patch) { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(id, patch); else if (window.InfraTipos) InfraTipos.paraTodos(id, (o) => Object.assign(o, patch)); }

  // ═════════════════════════════ LIXEIRA COM PEDAL ═════════════════════════════
  const ehLixeiraPedal = (o) => !!o && (o.tipo === 'lixeira_pedal' || (o.tipo === 'lixeira' && /^pedal_/.test(o.modelo || (window.ObjDet && ObjDet.REG.lixeira ? ObjDet.REG.lixeira.padrao : ''))));
  const temSaco = (o) => { if (!o) return true; if (o.tipo === 'lixeira_pedal') return !(o.sanit && o.sanit.saco === false); return o.saco !== false; };
  const tampaAberta = (o) => !!(o && o.abertos && o.abertos.tampa);
  const ROT_TAMPA = ['pisar no pedal (abrir a tampa)', 'fechar a tampa da lixeira'];
  /** Monta a lixeira em `g` (base em y = 0). opc: { R (raio da boca), H (altura total), inox, cor }. */
  function lixeira(K, g, o, opc) {
    const T = K.T, add = adderEm(g), R = opc.R, H = opc.H, Rb = R * 0.88, Hc = H - 0.042, esp = 0.004;
    const corpoM = opc.inox ? K.inox() : K.plast(opc.cor), base = K.plast(opc.inox ? 0x1e2023 : opc.cor), escuro = K.escuro();
    /* corpo: casca de revolução (parede de 4 mm, fundo interno acima do externo) — oca, dá para ver por dentro com a tampa aberta */
    add(lathe(T, [[0, 0.05], [Rb, 0.05], [R, Hc], [R - esp, Hc], [Rb - esp, 0.056], [0, 0.056]], 36), corpoM, 0, 0, 0, 'corpo');
    add(new T.CylinderGeometry(Rb + 0.004, Rb + 0.006, 0.052, 32), base, 0, 0.026, 0, 'base');   /* base (5 cm, antiderrapante): esconde a gangorra do pedal — a ponta de trás sobe até 4,7 cm, abaixo do fundo do corpo (5 cm) */
    add(new T.TorusGeometry(R - esp / 2, 0.0028, 6, 40), corpoM, 0, Hc, 0, 'corpo').rotation.x = Math.PI / 2;   /* borda enrolada */
    /* caixa do pedal na frente da base */
    add(new T.BoxGeometry(0.075, 0.04, 0.03), base, 0, 0.022, Rb + 0.008, 'base');
    /* SACO DE LIXO: forro fino dentro do corpo, dobrado por cima da borda e caindo 5 cm por fora */
    if (temSaco(o)) {
      const mS = K.wf ? K.escuro() : new T.MeshStandardMaterial({ color: 0x15171a, roughness: 0.42, metalness: 0.05, side: T.DoubleSide });
      const s = add(lathe(T, [[0, 0.061], [Rb - esp - 0.026, 0.062], [R - 0.03, Hc - 0.07], [R - 0.0075, Hc - 0.004],   /* [379ª] pende solto, uns 2 cm para dentro do corpo: colado nele, atravessava a parede da lixeira quando vista de longe */ [R - 0.004, Hc + 0.0045], [R + 0.0035, Hc + 0.002], [R + 0.0045, Hc - 0.004], [R + 0.0034, Hc - 0.05], [R + 0.0026, Hc - 0.052]], 36), mS, 0, 0, 0, 'saco');
      s.castShadow = false;
    }
    /* TAMPA: abaulada, dobradiça atrás (pivô) — a frente sobe ao pisar no pedal */
    const pivT = subGrupo(T, g, 0, Hc + 0.011, -R - 0.006), addT = adderEm(pivT);
    addT(lathe(T, [[0, 0.03], [R * 0.6, 0.026], [R * 0.92, 0.014], [R + 0.006, 0.002], [R + 0.006, -0.006], [R + 0.002, -0.006], [R - 0.004, -0.002], [0, -0.001]], 36), corpoM, 0, 0, R + 0.006, 'corpo');
    addT(new T.CylinderGeometry(0.006, 0.006, 0.07, 10), base, 0, -0.002, 0, 'dobradica').rotation.z = Math.PI / 2;
    addT(new T.BoxGeometry(0.03, 0.006, 0.02), base, 0, -0.01, 0.004, 'dobradica');   /* aba onde a haste empurra */
    movel(pivT, { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.15, rotulos: ROT_TAMPA });
    /* PEDAL: gangorra com pivô no centro, escondida no aro da base — a frente (pedal) desce ~3,5 cm e a ponta de trás sobe ~3 cm, empurrando a haste */
    const pivP = subGrupo(T, g, 0, 0.012, 0), addP = adderEm(pivP), Lp = Rb + 0.05;
    addP(VD().tuboCurvas(T, [[0, 0, -R - 0.011], [0, 0, Rb + 0.005], [0, 0.026, Lp - 0.02]], 0.0045, 0.02, { seg: 8 }), escuro, 0, 0, 0, 'pedal');
    addP(new T.BoxGeometry(0.11, 0.012, 0.06), opc.inox ? K.cromo() : base, 0, 0.03, Lp, 'pedal');
    movel(pivP, { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: 0.19, rotulos: ROT_TAMPA });
    /* HASTE de trás (por fora do corpo): sobe junto e empurra a aba da tampa */
    const hst = subGrupo(T, g, 0, 0, 0), addH = adderEm(hst), yH0 = 0.014, yH1 = Hc - 0.004;
    addH(new T.CylinderGeometry(0.0035, 0.0035, yH1 - yH0, 8), escuro, 0, (yH0 + yH1) / 2, -R - 0.011, 'haste');
    movel(hst, { chave: 'tampa', tipo: 'gaveta', curso: [0, 0.03, 0], rotulos: ROT_TAMPA });
    return g;
  }
  /** Pisar no pedal / soltar (alterna a tampa). */
  function alternarTampa(o) { const ab = Object.assign({}, o.abertos || {}); ab.tampa = !ab.tampa; gravarObj(o.id, { abertos: ab }); return ab.tampa; }
  /** Colocar / tirar o saco de lixo. */
  function alternarSaco(o) {
    const novo = !temSaco(o);
    if (o.tipo === 'lixeira_pedal' && window.InfraTipos) InfraTipos.gravar(o.id, 'sanit', { saco: novo });
    else { gravarObj(o.id, { saco: novo }); if (window.InfraTipos) InfraTipos.refazer(o.id); }
    return novo;
  }

  // ═════════════════════════════ BARRA DE APOIO ═════════════════════════════
  const MODELOS_BARRA = {
    reta: 'Reta horizontal (comprimento = largura: 40, 60, 70, 80 ou 90 cm)',
    vertical: 'Reta vertical (comprimento = largura, ex.: 70 cm)',
    l_dir: 'Em L 70 × 70 cm (sobe à direita)',
    l_esq: 'Em L 70 × 70 cm (sobe à esquerda)',
    u_fixa: 'Em U fixa (avança 45 cm da parede — lavatório)',
    articulada: 'Articulada / rebatível 80 cm (levanta e abaixa)',
  };
  /** Canopla (prato de fixação) na parede: disco + colarinho onde o tubo entra. */
  function canopla(K, add, x, y, zb, r) {
    const T = K.T, ix = K.inox();
    const d = add(new T.CylinderGeometry(0.035, 0.036, 0.007, 28), ix, x, y, zb + 0.001 + 0.0035, 'canopla'); d.rotation.x = Math.PI / 2;
    const c = add(new T.CylinderGeometry(r + 0.004, r + 0.009, 0.01, 24), ix, x, y, zb + 0.0075 + 0.005, 'canopla'); c.rotation.x = Math.PI / 2;
  }
  function barraApoio(K, add, o, d, D, g) {
    const T = K.T, sn = (o.sanit || {}), L = BSS().larguraDe(o), zb = -D / 2, ix = K.inox(), y = 0.04;
    const r = Math.max(0.015, Math.min(0.0225, (+sn.diametroBarra || 3.2) / 200)), zc = zb + 0.04 + r, z0 = zb + 0.006, Rp = (zc - z0) * 0.999;
    const mod = MODELOS_BARRA[sn.modeloBarra] ? sn.modeloBarra : 'reta', tubo = (pts, raios) => add(VD().tuboCurvas(T, pts, r, raios, { seg: 14 }), ix, 0, 0, 0, 'barra');
    const xe = L / 2 - 0.035;
    if (mod === 'reta') { tubo([[-xe, y, z0], [-xe, y, zc], [xe, y, zc], [xe, y, z0]], Rp); [-1, 1].forEach((s) => canopla(K, add, s * xe, y, zb, r)); }
    else if (mod === 'vertical') { const y0 = 0.14 + 0.035, y1 = 0.14 + L - 0.035;   /* NBR 9050: vertical de 70 cm começando 10 cm acima da horizontal (eixo a 0,85 m) */ tubo([[0, y0, z0], [0, y0, zc], [0, y1, zc], [0, y1, z0]], Rp); [y0, y1].forEach((yy) => canopla(K, add, 0, yy, zb, r)); }
    else if (mod === 'l_dir' || mod === 'l_esq') {
      const s = mod === 'l_dir' ? 1 : -1, xa = -s * xe, xb = s * xe, yt = y + 0.7 - 0.07;
      tubo([[xa, y, z0], [xa, y, zc], [xb, y, zc], [xb, yt, zc], [xb, yt, z0]], [Rp, 0.08, Rp]);
      canopla(K, add, xa, y, zb, r); canopla(K, add, xb, yt, zb, r);
    } else if (mod === 'u_fixa') {
      const zf = zb + 0.45;
      tubo([[-xe, y, z0], [-xe, y, zf], [xe, y, zf], [xe, y, z0]], [0.08, 0.08]); [-1, 1].forEach((s) => canopla(K, add, s * xe, y, zb, r));
    } else {   /* articulada: laço em U (2 tubos a 18 cm) preso numa placa com dobradiça; levanta até ficar de pé junto à parede */
      const placa = add(new T.BoxGeometry(0.12, 0.2, 0.012), ix, 0, y, zb + 0.001 + 0.006, 'canopla');
      add(new T.BoxGeometry(0.07, 0.07, 0.05), ix, 0, y, zb + 0.013 + 0.025, 'dobradica');
      const piv = subGrupo(T, g, 0, y, zb + 0.06), addB = adderEm(piv), w2 = 0.09, comp = Math.max(0.5, L);
      addB(VD().tuboCurvas(T, [[-w2, 0, -0.02], [-w2, 0, comp], [w2, 0, comp], [w2, 0, -0.02]], r, [w2 * 0.999, w2 * 0.999], { seg: 14 }), ix, 0, 0, 0, 'barra');
      addB(new T.CylinderGeometry(0.012, 0.012, 2 * w2 + 0.03, 12), ix, 0, 0, 0, 'dobradica').rotation.z = Math.PI / 2;
      movel(piv, { chave: 'barra', tipo: 'porta', eixo: 'x', angulo: -Math.PI / 2, rotulos: ['levantar a barra articulada', 'abaixar a barra articulada'] });
      placa.userData.parte = 'canopla';
    }
  }

  // ═════════════════════════════ MICTÓRIO COLETIVO DE INOX ═════════════════════════════
  const vivosMic = new Map();   /* obj.id → partes animadas da última construção */
  function texCortina(T) {
    if (texCortina._t) return texCortina._t;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d');
    c.clearRect(0, 0, 64, 128);
    c.fillStyle = 'rgba(190,225,250,0.28)'; c.fillRect(0, 0, 64, 128);   /* película contínua */
    for (let i = 0; i < 30; i++) { const x = Math.random() * 64, w = 1 + Math.random() * 2.5, a = 0.45 + Math.random() * 0.5; const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(225,240,255,0)'); gr.addColorStop(0.3, 'rgba(225,240,255,' + a + ')'); gr.addColorStop(0.7, 'rgba(200,228,250,' + a * 0.6 + ')'); gr.addColorStop(1, 'rgba(225,240,255,0)'); c.fillStyle = gr; c.fillRect(x, Math.random() * 40, w, 60 + Math.random() * 68); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; texCortina._t = t; return t;
  }
  function mictorioColetivo(K, add, o, d, D, g) {
    const T = K.T, L = BSS().larguraDe(o), ix = K.inox(), z0 = -D / 2, sn = o.sanit || {}, pvc = K.pvc(), cromo = K.cromo();
    const lado = sn.saida === 'esquerda' ? -1 : 1, xs = lado * (L / 2 - 0.12), uR = 0.15, rFuro = 0.026;
    /* calha: chapa de trás (42 cm), fundo com o FURO do ralo, frente inclinada para fora, cabeceiras e bordas dobradas */
    add(new T.BoxGeometry(L, 0.42 - 0.0065, 0.006), ix, 0, 0.0065 + (0.42 - 0.0065) / 2, z0 + 0.003, 'calha');
    const sf = new T.Shape(); sf.moveTo(-L / 2, -0.001); sf.lineTo(L / 2, -0.001); sf.lineTo(L / 2, -0.292); sf.lineTo(-L / 2, -0.292); sf.lineTo(-L / 2, -0.001);
    const fh = new T.Path(); fh.absarc(xs, -uR, rFuro, 0, TAU, true); sf.holes.push(fh);
    const fundo = new T.ExtrudeGeometry(sf, { depth: 0.006, bevelEnabled: false, curveSegments: 20 }); fundo.rotateX(-Math.PI / 2);   /* y do Shape → −z: o fundo vai de z0+0,001 a z0+0,292 */
    add(fundo, ix, 0, 0.006, z0, 'calha');
    const sfr = new T.Shape([[0.286, 0.0075], [0.2925, 0.0075], [0.344, 0.228], [0.3378, 0.228]].map(([u, v]) => new T.Vector2(u, v)));
    const fr = new T.ExtrudeGeometry(sfr, { depth: L, bevelEnabled: false }); fr.rotateY(-Math.PI / 2); fr.translate(L / 2, 0, 0);   /* u do Shape → z; extrusão → x */
    add(fr, ix, 0, 0, z0, 'calha');
    const cab = new T.Shape([[0, 0.0065], [0.2925, 0.0065], [0.344, 0.228], [0.35, 0.234], [0.006, 0.42], [0, 0.42]].map(([u, v]) => new T.Vector2(u, v)));
    [-1, 1].forEach((s) => { const cg = new T.ExtrudeGeometry(cab, { depth: 0.003, bevelEnabled: false }); cg.rotateY(-Math.PI / 2); add(cg, ix, s > 0 ? L / 2 + 0.0035 : -L / 2 - 0.0005, 0, z0, 'calha'); });
    add(new T.BoxGeometry(L + 0.02, 0.012, 0.03), ix, 0, 0.42, z0 + 0.015, 'calha'); add(new T.BoxGeometry(L + 0.02, 0.012, 0.03), ix, 0, 0.228, z0 + 0.34, 'calha');
    /* RALO: válvula de escoamento (flange sobre o fundo, grelha em cruz DENTRO do furo, corpo descendo por baixo — oco, escuro por dentro) */
    add(lathe(T, [[rFuro - 0.0005, 0.0125], [0.04, 0.0125], [0.04, 0.0142], [0.036, 0.0158], [rFuro - 0.0005, 0.0158], [rFuro - 0.0005, 0.0125]], 32), cromo, xs, 0, z0 + uR, 'ralo');
    [0, Math.PI / 2].forEach((a) => { const b = add(new T.BoxGeometry(2 * rFuro - 0.002, 0.003, 0.004), cromo, xs, 0.0095, z0 + uR, 'ralo'); b.rotation.y = a; });
    add(new T.CylinderGeometry(0.006, 0.006, 0.004, 10), cromo, xs, 0.0095, z0 + uR, 'ralo');
    const corpoR = add(new T.CylinderGeometry(0.021, 0.021, 0.08, 20, 1, true), K.escuro(), xs, 0.0115 - 0.04, z0 + uR, 'ralo');   /* mais fino que o tubo (sem faces coincidentes) */ corpoR.material.side = T.DoubleSide;
    add(new T.CylinderGeometry(rFuro + 0.004, rFuro + 0.004, 0.03, 20), pvc, xs, -0.012, z0 + uR, 'ralo');   /* porca/adaptador por baixo */
    /* TUBULAÇÃO DE ESGOTO DN 50 com JOELHOS de 90° de verdade (setor de toro + bolsas), descendo até o piso */
    const xq = xs + lado * 0.32, yPiso = -BSS().elevDe(o), zq = z0 + uR, yH = -0.13;
    const temQueda = yPiso + 0.04 <= yH - 0.12;   /* peça sem elevação (estúdio/galeria): o tubo de queda não "sobe" até o piso — termina 12 cm abaixo do joelho */
    add(VD().tuboCurvas(T, [[xs, -0.02, zq], [xs, yH, zq], [xq, yH, zq], [xq, temQueda ? yPiso + 0.04 : yH - 0.12, zq]], 0.025, 0.045, { bolsas: 0.035, seg: 16 }), pvc, 0, 0, 0, 'joelho');
    if (temQueda) add(new T.CylinderGeometry(0.031, 0.031, 0.05, 16), pvc, xq, yPiso + 0.025, zq, 'luva');
    [yH - 0.35, yH - 0.9].forEach((yb) => { if (yb > yPiso + 0.08) { add(new T.TorusGeometry(0.029, 0.005, 6, 16), cromo, xq, yb, zq).rotation.x = Math.PI / 2; add(new T.BoxGeometry(0.012, 0.012, uR - 0.03), cromo, xq, yb, z0 + 0.001 + (uR - 0.03) / 2); } });
    /* ÁGUA: válvula de mictório (ou registro) na parede → tubo de alimentação → tubo de LAVAGEM perfurado ao longo do alto da chapa */
    const xv = -0.18 * (L >= 0.6 ? 1 : 0.5), yv = 0.64, ehReg = sn.acionamentoMic === 'registro';
    const can = add(new T.CylinderGeometry(0.034, 0.034, 0.008, 22), cromo, xv, yv, z0 + 0.001 + 0.004, 'valvulaMictorio'); can.rotation.x = Math.PI / 2;
    const corpoV = add(new T.CylinderGeometry(0.022, 0.024, 0.055, 18), cromo, xv, yv, z0 + 0.009 + 0.0275, 'valvulaMictorio'); corpoV.rotation.x = Math.PI / 2;
    let botao = null, manopla = null;
    if (ehReg) { manopla = subGrupo(T, g, xv, yv, z0 + 0.074); const am = adderEm(manopla); am(new T.CylinderGeometry(0.008, 0.008, 0.02, 10), cromo, 0, 0, -0.008, 'registroMictorio').rotation.x = Math.PI / 2; [0, Math.PI / 2].forEach((a) => { const b = am(new T.BoxGeometry(0.06, 0.009, 0.009), cromo, 0, 0, 0, 'registroMictorio'); b.rotation.z = a; }); }
    else { botao = add(new T.CylinderGeometry(0.018, 0.019, 0.016, 18), K.plast(0xe9ecef), xv, yv, z0 + 0.064 + 0.008, 'botaoMictorio'); botao.rotation.x = Math.PI / 2; botao.userData.zBase = botao.position.z; }
    const zl = z0 + 0.026, yl = 0.392;
    add(VD().tuboCurvas(T, [[xv, yv - 0.01, z0 + 0.036], [xv, yv - 0.06, z0 + 0.036], [xv, yl + 0.03, zl], [xv, yl, zl]], 0.0075, 0.03, { seg: 10 }), cromo, 0, 0, 0, 'tuboLavagem');
    const tl = add(new T.CylinderGeometry(0.008, 0.008, L - 0.06, 12), cromo, 0, yl, zl, 'tuboLavagem'); tl.rotation.z = Math.PI / 2;
    [-1, 1].forEach((s) => add(new T.SphereGeometry(0.0085, 10, 6), cromo, s * (L / 2 - 0.03), yl, zl, 'tuboLavagem'));   /* tampões das pontas */
    add(new T.CylinderGeometry(0.0105, 0.0105, 0.026, 12), cromo, xv, yl, zl, 'tuboLavagem').rotation.z = Math.PI / 2;   /* tê da alimentação */
    const nF = Math.max(4, Math.floor((L - 0.1) / 0.04)), furos = [], jatos = [];
    for (let i = 0; i < nF; i++) {
      const x = -(L - 0.1) / 2 + (L - 0.1) * i / (nF - 1);
      const f = new T.SphereGeometry(0.0022, 5, 3); f.translate(x, yl - 0.004, zl - 0.0072); furos.push(f);
      jatos.push(VD().cilEntre(T, new T.Vector3(x, yl - 0.005, zl - 0.008), new T.Vector3(x, yl - 0.03, z0 + 0.0085), 0.0016, 5));
    }
    add(juntarGeos(T, furos), K.escuro(), 0, 0, 0, 'tuboLavagem');
    const mA = () => K.wf ? K.agua() : new T.MeshStandardMaterial({ color: 0xcfe8f7, emissive: 0x24445a, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0, depthWrite: false });
    const jt = add(juntarGeos(T, jatos), mA(), 0, 0, 0, 'agua'); if (jt.material.color) jt.material.color.set(0xe8f6ff); jt.visible = false; jt.renderOrder = 3;
    /* cortina d'água escorrendo na chapa (2,5 mm à frente dela), lâmina no fundo (1,5 mm acima) com furo no ralo, redemoinho no ralo */
    const mC = K.wf ? K.agua() : new T.MeshStandardMaterial({ map: texCortina(T).clone(), color: 0xe6f5ff, emissive: 0x31556e, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0, depthWrite: false });
    if (mC.map) { mC.map.needsUpdate = true; mC.map.repeat.set(Math.max(1, L / 0.12), 1.4); }
    const cort = add(new T.PlaneGeometry(L - 0.04, 0.37), mC, 0, 0.2, z0 + 0.006 + 0.0025, 'agua'); cort.visible = false; cort.renderOrder = 3;
    const sl = new T.Shape(); sl.moveTo(-L / 2 + 0.004, -0.008); sl.lineTo(L / 2 - 0.004, -0.008); sl.lineTo(L / 2 - 0.004, -0.284); sl.lineTo(-L / 2 + 0.004, -0.284); sl.lineTo(-L / 2 + 0.004, -0.008);
    const slh = new T.Path(); slh.absarc(xs, -uR, 0.042, 0, TAU, true); sl.holes.push(slh);
    const lgeo = new T.ShapeGeometry(sl, 20); lgeo.rotateX(-Math.PI / 2);
    const lam = add(lgeo, mA(), 0, 0.0135, z0, 'agua'); lam.visible = false; lam.renderOrder = 3;
    const red = add(new T.RingGeometry(0.008, rFuro - 0.002, 20, 1, 0, TAU * 0.75), mA(), xs, 0.0105, z0 + uR, 'agua'); red.rotation.x = -Math.PI / 2; red.visible = false; red.renderOrder = 4;
    if (o && o.id) vivosMic.set(o.id, { g, botao, manopla, jt, cort, lam, red, registro: ehReg });
  }
  function juntarGeos(T, geos) {
    const pos = [], nor = [];
    geos.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } if (g !== g0) g.dispose(); g0.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.computeBoundingSphere(); return out;
  }

  /* ───────── descarga do mictório (animação simples, como a do vaso) ───────── */
  const ativos = new Map(); let raf = 0;
  const suave = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function quadro() {
    raf = 0; const agora = performance.now();
    ativos.forEach((a, id) => {
      const P = vivosMic.get(id); if (!P || !P.g.parent) { ativos.delete(id); return; }
      const t = (agora - a.t0) / 1000;
      let k;   /* intensidade da água 0..1 */
      if (a.continuo) { k = a.fechando ? 1 - suave((agora - a.tF) / 1000 / 0.8) : suave(t / 0.6); }
      else { k = suave((t - 0.15) / 0.5) * (1 - suave((t - 5.4) / 0.8)); }
      if (P.botao) P.botao.position.z = P.botao.userData.zBase - (t < 0.35 ? 0.006 * Math.sin((t / 0.35) * Math.PI) : 0);
      if (P.manopla) { const alvo = a.continuo && !a.fechando ? -Math.PI / 2 : 0; P.manopla.rotation.z += (alvo - P.manopla.rotation.z) * 0.15; }
      const vis = k > 0.01;
      [P.jt, P.cort, P.lam, P.red].forEach((m) => { m.visible = vis; });
      if (P.jt.material.opacity != null) P.jt.material.opacity = 0.9 * k;
      if (P.cort.material.opacity != null) { P.cort.material.opacity = 0.95 * k; if (P.cort.material.map) P.cort.material.map.offset.y = t * 1.6; }
      if (P.lam.material.opacity != null) P.lam.material.opacity = 0.5 * suave((t - 0.5) / 0.8) * (a.continuo ? k : 1 - suave((t - 5.8) / 1.4));
      P.red.rotation.z = -t * 8; if (P.red.material.opacity != null) P.red.material.opacity = 0.6 * k;
      const fim = a.continuo ? (a.fechando && k <= 0.001) : t > 7.3;
      if (fim) { [P.jt, P.cort, P.lam, P.red].forEach((m) => { m.visible = false; }); if (P.botao) P.botao.position.z = P.botao.userData.zBase; ativos.delete(id); }
    });
    if (ativos.size) raf = requestAnimationFrame(quadro);
  }
  /** Válvula: ~6 s de água. Registro: abre (água contínua) / fecha. Devolve o texto do que aconteceu. */
  function descarga(o) {
    const id = o && (o.id || o), P = id && vivosMic.get(id); if (!P) return null;
    let txt; const agua = (nome, v) => { try { if (window.Agua378 && Agua378.evento) Agua378.evento(id, nome, v); } catch (e) { /* ignora */ } };   /* [378ª] litros de verdade na calha */
    if (P.registro) {
      const a = ativos.get(id);
      if (a && a.continuo && !a.fechando) { a.fechando = true; a.tF = performance.now(); agua('registro', 0); txt = 'Registro do mictório fechado'; }
      else { ativos.set(id, { t0: performance.now(), continuo: true }); agua('registro', 1); txt = 'Registro do mictório aberto (água lavando a calha)'; }
    } else { ativos.set(id, { t0: performance.now() }); agua('descarga', 2); txt = 'Descarga do mictório (válvula — fecha sozinha em ~6 s)'; }
    if (!raf) raf = requestAnimationFrame(quadro);
    return txt;
  }

  // ═════════════════════════════ INSTALAÇÃO ═════════════════════════════
  function instalarBSS() {
    const S = BSS(); if (!S || !S.B || !S.EXT || instalarBSS._ok) return !!(S && S.B && instalarBSS._ok); instalarBSS._ok = true;
    if (S.CAT.lixeira_pedal) S.CAT.lixeira_pedal.h = 0.47;
    if (S.CAT.barra_apoio) S.CAT.barra_apoio.rotulo = 'Barra de apoio inox (NBR 9050 — reta, vertical, em L, em U, articulada)';
    S.B.lixeira_pedal = function (K, add, o, d, D, g) { lixeira(K, g, o, { R: 0.148, H: 0.47, inox: !!(o.sanit && o.sanit.inox), cor: corHex(o, 0xf0f0ec) }); };
    S.B.barra_apoio = barraApoio;
    S.B.mictorio_coletivo = mictorioColetivo;
    S.EXT.acionar.lixeira_pedal = (o) => (alternarTampa(o) ? 'Pisou no pedal: tampa aberta' : 'Tampa da lixeira fechada');
    S.EXT.acionar.mictorio_coletivo = (o) => { S.tocar && S.tocar(o, 'valvula'); return descarga(o) || 'Descarga do mictório'; };
    S.EXT.campos.push((o) => {
      const sn = o.sanit || {};
      if (o.tipo === 'lixeira_pedal') return '<label class="map-panel-field" title="Forro preto dentro da lixeira, dobrado por cima da borda"><input type="checkbox" data-bss="saco"' + (temSaco(o) ? ' checked' : '') + '> Saco de lixo colocado</label>'
        + '<label class="map-panel-field"><input type="checkbox" data-bss="inox"' + (sn.inox ? ' checked' : '') + '> Corpo de inox (sem marcar: plástico na cor do objeto)</label>'
        + '<div style="font-size:11px;opacity:.75">Ver em 3D: E, clique ou duplo clique na lixeira = pisar no pedal (a tampa abre/fecha). Com a tampa aberta, E mirando dentro coloca/tira o saco.</div>';
      if (o.tipo === 'barra_apoio') return '<label class="map-panel-field"><span>Modelo</span><select data-bss="modeloBarra">' + Object.keys(MODELOS_BARRA).map((k) => '<option value="' + k + '"' + ((sn.modeloBarra || 'reta') === k ? ' selected' : '') + '>' + MODELOS_BARRA[k] + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field"><span>Diâmetro do tubo</span><select data-bss="diametroBarra">' + ['3.2', '3.8', '4.0'].map((v) => '<option value="' + v + '"' + (String(sn.diametroBarra || '3.2') === v ? ' selected' : '') + '>' + v.replace('.', ',') + ' cm</option>').join('') + '</select></label>'
        + '<div style="font-size:11px;opacity:.75">NBR 9050: tubo de 3 a 4,5 cm, 4 cm livres da parede, eixo a 75 cm do piso; atrás e ao lado do vaso, no mínimo 80 cm. Comprimento = Largura do objeto. A articulada levanta/abaixa com E ou duplo clique no Ver em 3D.</div>';
      if (o.tipo === 'mictorio_coletivo') return '<label class="map-panel-field"><span>Acionamento</span><select data-bss="acionamentoMic"><option value="valvula"' + (sn.acionamentoMic !== 'registro' ? ' selected' : '') + '>Válvula de mictório (aperta — fecha sozinha em ~6 s)</option><option value="registro"' + (sn.acionamentoMic === 'registro' ? ' selected' : '') + '>Registro (abre / fecha)</option></select></label>'
        + '<div style="font-size:11px;opacity:.75">A água sai do tubo perfurado, lava a chapa de inox, corre no fundo e sai pelo ralo → joelhos → tubo de queda. Ver em 3D: clique (ou duplo clique na válvula) aciona.</div>';
      return '';
    });
    return true;
  }
  /* lixeiras com pedal do tipo "lixeira" (ObjDet): mesma malha, com tampa/pedal/haste animados e o saco */
  function instalarObjDet() {
    const R = window.ObjDet && ObjDet.REG.lixeira; if (!R || instalarObjDet._ok || !BSS() || !BSS().kit) return; instalarObjDet._ok = true;
    [['pedal_inox', true], ['pedal_plastico', false]].forEach(([k, inox]) => {
      const m = R.modelos[k]; if (!m) return;
      m.build = () => {};
      m.depois = (g, c) => { const K = BSS().kit(c.engine, c.wf, 0x888888); g.userData.T = c.T; lixeira(K, g, c.obj, { R: Math.min(c.W, c.D) / 2 - 0.004, H: c.H, inox, cor: corHex(c.obj, 0xe8e8e3) }); registrarMoveis(c.engine, g, c.obj); };
    });
    const pe0 = R.painelExtra, we0 = R.wireExtra;
    R.painelExtra = (obj) => (pe0 ? pe0(obj) || '' : '') + (ehLixeiraPedal(obj) ? '<div class="map-panel-section"><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="od-lix-saco"' + (temSaco(obj) ? ' checked' : '') + ' style="width:auto"> <span>Saco de lixo colocado</span></label><div style="font-size:11px;opacity:.75">Ver em 3D: E ou duplo clique = pisar no pedal (abre/fecha a tampa).</div></div>' : '');
    R.wireExtra = (panel, obj, ctx, salvar) => { if (we0) we0(panel, obj, ctx, salvar); panel.querySelector('#od-lix-saco')?.addEventListener('change', (e) => salvar({ saco: e.target.checked })); };
  }
  /* E / duplo clique em qualquer parte da lixeira = pedal; com a tampa aberta, mirando o saco (ou o fundo) = tirar/colocar o saco.
     id 'movel': o duplo clique da Interacao só trata 'movel'/'bancada' — a lixeira entra no mesmo caminho das gavetas/portas. */
  function instalarInteracao() {
    const I = window.Interacao; if (!I || instalarInteracao._ok) return; instalarInteracao._ok = true;
    I.registrar({ id: 'movel', prioridade: 21, alvo(m) {
      const o = m.obj; if (!ehLixeiraPedal(o)) return null;
      if (tampaAberta(o) && m.parte !== 'pedal' && m.parte !== 'haste' && m.parte !== 'dobradica' && m.ponto) {
        const loc = m.malha && m.malha.parent ? m.malha.parent.worldToLocal(m.ponto.clone()) : null;
        if (m.parte === 'saco' || (loc && m.parte === 'corpo' && Math.hypot(loc.x, loc.z) < 0.135 && loc.y < 0.4 && m.malha.parent && !m.malha.parent.userData.odMovel)) return { rotulo: temSaco(o) ? 'tirar o saco de lixo' : 'colocar um saco de lixo', executar: () => alternarSaco(o) };
      }
      return { rotulo: tampaAberta(o) ? ROT_TAMPA[1] : ROT_TAMPA[0], executar: () => alternarTampa(o) };
    } });
  }
  function iniciar() { instalarBSS(); instalarObjDet(); instalarInteracao(); }
  iniciar(); document.addEventListener('DOMContentLoaded', iniciar); setTimeout(iniciar, 1500);

  window.BanheiroPecas = { lixeira, barraApoio, mictorioColetivo, alternarTampa, alternarSaco, ehLixeiraPedal, MODELOS_BARRA, _vivosMic: vivosMic };
  window.MictorioColetivo = { descarga, emUso: (id) => ativos.has(id) };
})();
