/* js/maquete/maquete-bancada-366.js — [366ª, lote 7] MODO BANCADA DE MAQUETE (window.MaqueteBancada366)
 *
 * Pedido: "Faça um modo à parte para trabalhar com esses materiais. Entrando nesse modo é possível fazer todas essas manipulações como em
 * uma mesa, montando a estrutura. Saindo desse modo, fica um objeto modelado. [...] animações do tubo de cola sendo passado, a tesoura
 * fazendo o recorte, o traço sendo feito com o auxílio da régua." (prompts "1 - maquete" a "4 - maquete", adaptados: sem módulos ES,
 * sem Tween.js nem BufferGeometryUtils — interpolação e junção de malhas próprias.)
 *
 * AMBIENTE ISOLADO: tela cheia por cima do app, com renderizador, cena, luzes e câmera próprios; o Ver em 3D (se aberto) fica PAUSADO
 * enquanto a bancada está aberta (o laço dele só se reagenda). Mesa de corte verde quadriculada (1 cm / 5 cm, números em cm, 45°).
 *
 * FERRAMENTAS (máquina de estados: parado → mirando → arrastando/animando; uma por vez):
 *  🖐 Mover   — escolhe e arrasta a peça na mesa (as peças coladas nela vão junto); Q/E giram 15°; no painel: virar, pôr em pé, deitar,
 *               duplicar, soltar da peça onde está colada, apagar.
 *  📏 Régua   — arraste sobre a peça: a régua de aço se alinha ao traço e o lápis acompanha o cursor; ângulo em passos de 15° (Shift
 *               livre) e ímã nos cantos e meios das bordas (3 mm). Tab troca o tipo: ✂ corte (vermelho), 📐 vinco (azul), 🌀 curva (roxo).
 *  ✂️ Cortar  — sobre um risco de corte, o fantasma vermelho mostra o pedaço que vai se soltar; o clique anima a tesoura (papel), o
 *               estilete (papelão, paraná, pluma, balsa) ou o fio quente (isopor) percorrendo o traço; a peça vira duas e o pedaço menor
 *               se afasta 4 mm. "Recorte livre": clique os pontos (entrando e saindo pela borda) e Enter.
 *  📐 Dobrar  — sobre um vinco, aparece o transferidor; arraste para cima/baixo para dobrar (passos de 5°, Shift livre); duplo clique
 *               = 90°. O isopor, o papel pluma e a balsa não dobram (o app avisa).
 *  🌀 Curvar  — numa faixa de curva (risco roxo + largura): arraste para enrolar a faixa num cilindro; o resto da aba fica plano.
 *  🧴 Colar   — arraste sobre a face: o tubo de cola inclina 45° e deixa o filete brilhante por onde passa.
 *  🧩 Encaixar/colar — clique o ponto da peça que vai encostar (face ou borda) e depois o ponto de destino noutra peça: o fantasma verde
 *               mostra a posição (Q/E giram em torno do encosto); o clique desliza a peça até lá e ela passa a fazer parte da outra.
 *  🖌 Pintar, ⭕ Vazar, 🍢 Espetar e o passo a passo dos exemplos — [376ª] js/maquete/maquete-ferramentas-376.js
 *  🗑 Apagar  — um risco (o mais perto) ou a peça.
 *  ↶/↷ desfazer/refazer (Ctrl+Z / Ctrl+Y). Botão direito/do meio arrastando = girar a vista; Shift + botão direito = deslocar; roda = zoom.
 *
 * SAIR: "✅ Concluir maquete" compila (MaqueteGeo366.compilar: uma malha por material, base em y = 0) e grava no objeto "maquete366"
 * do mapa (novo ou o que estava sendo editado). As peças ficam guardadas no objeto (obj.maquete366.pecas) para editar de novo depois.
 */
(function () {
  'use strict';
  const G = () => window.MaqueteGeo366;
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2600); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { ativo: false, pecas: [], sel: null, ferr: 'mover', tipoRisco: 'corte', largCurva: 0.03, undo: [], redo: [], objId: null, dono: null, mapa: null, origem: null, T: null, malhas: new Map(), anim: [], sujo: true, orb: { r: 0.85, th: 0.35, ph: 0.85, alvo: null }, giroEnc: 0, livre: [], enc: null };
  const FERR = [
    ['mover', '🖐', 'Mover (arrastar a peça; Q/E giram)'], ['regua', '📏', 'Régua: riscar (Tab troca corte / vinco / curva)'], ['cortar', '✂️', 'Cortar num risco de corte (ou recorte livre)'],
    ['dobrar', '📐', 'Dobrar num vinco (arraste)'], ['curvar', '🌀', 'Curvar numa faixa de curva (arraste)'], ['colar', '🧴', 'Passar cola (arraste sobre a face)'],
    ['encaixar', '🧩', 'Encaixar/colar uma peça na outra (2 cliques)'], ['apagar', '🗑', 'Apagar risco ou peça'],
  ];
  const F376 = window.MaqueteFerr376; if (F376) FERR.splice(FERR.length - 1, 0, ...F376.FERR);   /* [376ª] pintar, vazar e espetar */
  const DICA = {
    mover: 'Clique numa peça e arraste para mover na mesa. Q/E giram 15°. No painel ao lado: virar, pôr em pé, deitar, duplicar, soltar, apagar.',
    regua: 'Arraste sobre a peça para riscar com a régua (ângulo em passos de 15°; Shift = livre; ímã nos cantos/meios das bordas). Tab troca: ✂ corte · 📐 vinco · 🌀 curva.',
    cortar: 'Passe sobre um risco vermelho: o fantasma mostra o pedaço que vai soltar. Clique para cortar. Recorte livre: ligue no painel, clique os pontos e Enter.',
    dobrar: 'Passe sobre um risco azul (vinco) e arraste para cima/baixo para dobrar (passos de 5°; Shift = livre). Duplo clique = 90°.',
    curvar: 'Passe sobre um risco roxo (faixa de curva) e arraste para enrolar. A largura da faixa fica no painel ao lado.',
    colar: 'Arraste sobre a face para passar a cola (o filete fica onde o tubo passou).',
    encaixar: '1º clique: o ponto da peça que vai encostar (face ou borda). 2º clique: o destino na outra peça. Q/E giram em torno do encosto. Esc cancela.',
    apagar: 'Clique num risco para apagá-lo, ou na peça para tirá-la da mesa.',
  };
  if (F376) Object.assign(DICA, F376.DICA);

  /* ═════════════ estado: desfazer/refazer ═════════════ */
  const copiaPecas = () => JSON.parse(JSON.stringify(S.pecas));
  function marcar() { S.undo.push(copiaPecas()); if (S.undo.length > 60) S.undo.shift(); S.redo = []; }
  function desfazer() { if (!S.undo.length) return; S.redo.push(copiaPecas()); S.pecas = S.undo.pop(); refazerTudo(); }
  function refazerAcao() { if (!S.redo.length) return; S.undo.push(copiaPecas()); S.pecas = S.redo.pop(); refazerTudo(); }
  const peca = (id) => S.pecas.find((p) => p.id === id);

  /* ═════════════ matrizes / hierarquia ═════════════ */
  function M(pc) { const T = S.T; return new T.Matrix4().fromArray(pc.m || new T.Matrix4().toArray()); }
  function setM(pc, m4) { pc.m = m4.toArray(); const pai = pc.pai && peca(pc.pai); if (pai) pc.rel = M(pai).invert().multiply(m4).toArray(); atualizarFilhos(pc); }
  function atualizarFilhos(pc) { S.pecas.forEach((f) => { if (f.pai !== pc.id || !f.rel) return; const T = S.T; f.m = M(pc).multiply(new T.Matrix4().fromArray(f.rel)).toArray(); atualizarFilhos(f); }); }
  function raizDe(pc) { let p = pc, g = 0; while (p && p.pai && g++ < 50) { const q = peca(p.pai); if (!q) break; p = q; } return p; }
  function descendentes(pc) { const out = []; S.pecas.forEach((f) => { if (f.pai === pc.id) { out.push(f); out.push(...descendentes(f)); } }); return out; }
  /** apoia o conjunto na mesa (o ponto mais baixo em y = 0) */
  function apoiar(pc) {
    const T = S.T, r = raizDe(pc), box = new T.Box3(); [r].concat(descendentes(r)).forEach((p) => { const g = S.malhas.get(p.id); if (g) { g.updateMatrixWorld(true); box.expandByObject(g); } }); if (box.isEmpty()) return;
    const dy = -box.min.y; if (Math.abs(dy) < 1e-6) return; const m = M(r); m.premultiply(new T.Matrix4().makeTranslation(0, dy, 0)); setM(r, m); [r].concat(descendentes(r)).forEach(atualizarMalhaPose);
  }

  /* ═════════════ cena ═════════════ */
  function texMesa(T) {
    const cv = document.createElement('canvas'), W = 1800, H = 1200; cv.width = W; cv.height = H; const g = cv.getContext('2d'), px = W / 90;   /* 90 × 60 cm */
    g.fillStyle = '#2d6a4f'; g.fillRect(0, 0, W, H);
    for (let i = 0; i <= 90; i++) { g.strokeStyle = i % 5 ? 'rgba(220,240,225,0.28)' : 'rgba(235,250,240,0.6)'; g.lineWidth = i % 5 ? 1 : 2; g.beginPath(); g.moveTo(i * px, 0); g.lineTo(i * px, H); g.stroke(); }
    for (let j = 0; j <= 60; j++) { g.strokeStyle = j % 5 ? 'rgba(220,240,225,0.28)' : 'rgba(235,250,240,0.6)'; g.lineWidth = j % 5 ? 1 : 2; g.beginPath(); g.moveTo(0, j * px); g.lineTo(W, j * px); g.stroke(); }
    g.strokeStyle = 'rgba(250,220,120,0.45)'; g.lineWidth = 2; [[0, 0, H, H], [W, 0, W - H, H]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    g.fillStyle = 'rgba(240,255,245,0.85)'; g.font = 'bold 16px system-ui'; for (let i = 0; i <= 90; i += 5) g.fillText(String(i), i * px + 3, 18); for (let j = 5; j <= 60; j += 5) g.fillText(String(j), 4, j * px - 4);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function montarCena() {
    const T = S.T, cena = new T.Scene(); cena.background = new T.Color(0x23272e);
    cena.add(new T.HemisphereLight(0xffffff, 0x3a4250, 1.15));
    const sol = new T.DirectionalLight(0xffffff, 1.7); sol.position.set(0.35, 1.2, 0.55); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); const sc = sol.shadow.camera; sc.left = -0.7; sc.right = 0.7; sc.top = 0.7; sc.bottom = -0.7; sc.near = 0.1; sc.far = 3; sol.shadow.bias = -0.0004; cena.add(sol);
    const mesa = new T.Mesh(new T.PlaneGeometry(0.9, 0.6), new T.MeshStandardMaterial({ map: texMesa(T), roughness: 0.9 })); mesa.rotation.x = -Math.PI / 2; mesa.position.y = -0.0002; mesa.receiveShadow = true; mesa.userData.mesa366 = true; cena.add(mesa);
    const tampo = new T.Mesh(new T.BoxGeometry(1.8, 0.04, 1.2), new T.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.7 })); tampo.position.y = -0.0205; tampo.receiveShadow = true; cena.add(tampo);
    S.cena = cena; S.grupo = new T.Group(); cena.add(S.grupo); S.fx = new T.Group(); cena.add(S.fx);
    S.cam = new T.PerspectiveCamera(42, 1, 0.005, 20); S.orb.alvo = new T.Vector3(0, 0, 0); posCam();
    S.ray = new T.Raycaster(); S.ray.params.Line = { threshold: 0.004 };
    S.ferrs = ferramentas3D(T); Object.values(S.ferrs).forEach((o) => { o.visible = false; S.fx.add(o); });
  }
  function posCam() { const o = S.orb, s = Math.sin(o.ph); S.cam.position.set(o.alvo.x + o.r * s * Math.sin(o.th), o.alvo.y + o.r * Math.cos(o.ph), o.alvo.z + o.r * s * Math.cos(o.th)); S.cam.lookAt(o.alvo); S.sujo = true; }

  /* ═════════════ modelos 3D das ferramentas ═════════════ */
  function ferramentas3D(T) {
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? 0.5 : r, metalness: m || 0 }), aco = std(0xccd2d8, 0.3, 0.15), plast = std(0xd62f2f, 0.4), am = std(0xf2c230, 0.45), pr = std(0x222222, 0.6);
    const out = {};
    /* tesoura: duas lâminas (cada uma num pivô) e dois aros */
    const tes = new T.Group(); tes.userData.laminas = [];
    [-1, 1].forEach((s) => { const pv = new T.Group(); const sh = new T.Shape(); sh.moveTo(0, -0.004); sh.lineTo(0.085, -0.0005); sh.lineTo(0.085, 0.0005); sh.lineTo(0, 0.005); sh.closePath(); const lam = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: false }), aco); lam.rotation.x = -Math.PI / 2; lam.position.y = s * 0.0007; pv.add(lam); const aro = new T.Mesh(new T.TorusGeometry(0.012, 0.0028, 8, 20), plast); aro.rotation.x = Math.PI / 2; aro.position.set(-0.03, s * 0.0007, s * 0.01); pv.add(aro); const cabo = new T.Mesh(new T.BoxGeometry(0.03, 0.004, 0.006), plast); cabo.position.set(-0.012, s * 0.0007, s * 0.005); pv.add(cabo); tes.add(pv); tes.userData.laminas.push([pv, s]); });
    tes.add(Object.assign(new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.004, 10), pr), {}));
    out.tesoura = tes;
    /* estilete */
    const est = new T.Group(); const corpo = new T.Mesh(new T.BoxGeometry(0.13, 0.014, 0.02), am); corpo.position.x = -0.065; est.add(corpo); const trava = new T.Mesh(new T.BoxGeometry(0.02, 0.004, 0.01), pr); trava.position.set(-0.04, 0.009, 0); est.add(trava);
    const shL = new T.Shape(); shL.moveTo(0, 0.004); shL.lineTo(0.022, 0.004); shL.lineTo(0.03, -0.006); shL.lineTo(0, -0.006); shL.closePath(); const lamE = new T.Mesh(new T.ExtrudeGeometry(shL, { depth: 0.0006, bevelEnabled: false }), aco); lamE.position.set(0, 0, -0.0003); est.add(lamE); out.estilete = est;
    /* fio quente (arco com o fio) */
    const fio = new T.Group(); const arco = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 0.0, 0), new T.Vector3(0, 0.09, 0), new T.Vector3(0, 0.11, 0.06), new T.Vector3(0, 0.09, 0.12), new T.Vector3(0, -0.04, 0.12)]), 30, 0.004, 8), std(0x1f2937, 0.5)); fio.add(arco);
    const fioM = new T.Mesh(new T.CylinderGeometry(0.0004, 0.0004, 0.1, 6), new T.MeshBasicMaterial({ color: 0xff5a1f })); fioM.position.set(0, -0.0, 0.12 - 0.0); fioM.position.y = 0.01; fio.add(fioM); fio.userData.fio = fioM; out.fio = fio;
    /* régua de aço com marcas */
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = '#d6dadf'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#222'; for (let i = 0; i <= 300; i++) { const h = i % 10 ? (i % 5 ? 14 : 22) : 34; g.fillRect(i * 1024 / 300, 0, 1.4, h); if (i % 10 === 0) { g.font = '18px system-ui'; g.fillText(String(i / 10), i * 1024 / 300 + 3, 56); } }
    const tR = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tR.colorSpace = T.SRGBColorSpace; const reg = new T.Mesh(new T.BoxGeometry(0.3, 0.0009, 0.03), [aco, aco, new T.MeshStandardMaterial({ map: tR, roughness: 0.4, metalness: 0.1 }), aco, aco, aco]); reg.castShadow = true; out.regua = reg;
    /* lápis */
    const lap = new T.Group(); const c1 = new T.Mesh(new T.CylinderGeometry(0.0035, 0.0035, 0.12, 6), am); c1.position.y = 0.072; lap.add(c1); const c2 = new T.Mesh(new T.ConeGeometry(0.0035, 0.012, 6), std(0xe8c79a, 0.7)); c2.rotation.x = Math.PI; c2.position.y = 0.006; lap.add(c2); const c3 = new T.Mesh(new T.ConeGeometry(0.0012, 0.004, 6), pr); c3.rotation.x = Math.PI; c3.position.y = 0.002; lap.add(c3); lap.rotation.z = 0.35; out.lapis = lap;
    /* tubo de cola */
    const tubo = new T.Group(); const tb = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.09, 16), std(0xf5f5f5, 0.35)); tb.position.y = 0.065; tubo.add(tb); const rot = new T.Mesh(new T.CylinderGeometry(0.0121, 0.0121, 0.045, 16), std(0x2563eb, 0.4)); rot.position.y = 0.065; tubo.add(rot); const bico = new T.Mesh(new T.ConeGeometry(0.006, 0.02, 12), std(0xf97316, 0.4)); bico.rotation.x = Math.PI; bico.position.y = 0.01; tubo.add(bico); out.cola = tubo;
    /* transferidor */
    const tr = new T.Group(); const anel = new T.Mesh(new T.RingGeometry(0.035, 0.06, 48, 1, 0, Math.PI), new T.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.35, side: T.DoubleSide, depthTest: false })); tr.add(anel);
    for (let i = 0; i <= 18; i++) { const a = i * Math.PI / 18, m = new T.Mesh(new T.PlaneGeometry(0.0007, i % 9 ? 0.006 : 0.012), new T.MeshBasicMaterial({ color: 0x1e3a8a, side: T.DoubleSide, depthTest: false })); m.position.set(Math.cos(a) * 0.057, Math.sin(a) * 0.057, 0); m.rotation.z = a - Math.PI / 2; tr.add(m); }
    const pont = new T.Mesh(new T.PlaneGeometry(0.06, 0.0015), new T.MeshBasicMaterial({ color: 0xef4444, side: T.DoubleSide, depthTest: false })); pont.geometry.translate(0.03, 0, 0); tr.add(pont); tr.userData.ponteiro = pont; tr.renderOrder = 10; out.transferidor = tr;
    if (F376) F376.modelos(T, out);
    Object.values(out).forEach((o) => o.traverse((x) => { if (x.isMesh) x.castShadow = true; }));
    return out;
  }

  /* ═════════════ malhas das peças ═════════════ */
  function refazerMalha(pc) {
    const T = S.T, ant = S.malhas.get(pc.id); if (ant) { S.grupo.remove(ant); ant.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
    const g = G().malha(T, pc); g.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); if (S.sel === pc.id) realce(g, true);
    S.grupo.add(g); S.malhas.set(pc.id, g); S.sujo = true; return g;
  }
  function atualizarMalhaPose(pc) { const g = S.malhas.get(pc.id); if (!g || !pc.m) return; new S.T.Matrix4().fromArray(pc.m).decompose(g.position, g.quaternion, g.scale); S.sujo = true; }
  function refazerTudo() { S.malhas.forEach((g) => { S.grupo.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }); S.malhas.clear(); S.pecas.forEach(refazerMalha); if (S.sel && !peca(S.sel)) S.sel = null; painel(); }
  function realce(g, on) { g.traverse((x) => { if (x.isMesh && x.userData.parte366 === 'borda') { if (on) { if (!x.userData._m0) x.userData._m0 = x.material; const m = x.userData._m0.clone(); m.emissive = new S.T.Color(0x2563eb); m.emissiveIntensity = 0.35; x.material = m; } else if (x.userData._m0) x.material = x.userData._m0; } }); }
  function selecionar(id) { if (S.sel && S.malhas.get(S.sel)) realce(S.malhas.get(S.sel), false); S.sel = id; if (id && S.malhas.get(id)) realce(S.malhas.get(id), true); painel(); S.sujo = true; }

  /* ═════════════ mira (raycast) ═════════════ */
  function ndc(e) { const r = S.cv.getBoundingClientRect(); return new S.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
  function mirar(e, filtro) {
    S.ray.setFromCamera(ndc(e), S.cam); const alvos = []; S.malhas.forEach((g, id) => { if (filtro && !filtro(id)) return; g.traverse((x) => { if (x.isMesh && x.userData.parte366) alvos.push(x); }); });
    const h = S.ray.intersectObjects(alvos, false)[0]; if (!h) return null;
    const pc = peca(h.object.userData.peca366); if (!pc) return null; const T = S.T;
    /* normal da face voltada para quem olha (papel fino: lado clicado) */
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(S.ray.ray.direction) > 0) n.negate();
    let plano = null; const at = h.object.geometry.attributes.plano;
    if (at && h.face) { const pos = h.object.geometry.attributes.position, loc = h.object.worldToLocal(h.point.clone()), A = new T.Vector3().fromBufferAttribute(pos, h.face.a), B = new T.Vector3().fromBufferAttribute(pos, h.face.b), C = new T.Vector3().fromBufferAttribute(pos, h.face.c), bc = new T.Vector3(); T.Triangle.getBarycoord(loc, A, B, C, bc); plano = [at.getX(h.face.a) * bc.x + at.getX(h.face.b) * bc.y + at.getX(h.face.c) * bc.z, at.getY(h.face.a) * bc.x + at.getY(h.face.b) * bc.y + at.getY(h.face.c) * bc.z]; }
    return { pc, ponto: h.point.clone(), n, plano, parte: h.object.userData.parte366, obj: h.object, lado: h.faceIndex % 2 };   /* lado: 0 = face de cima da chapa, 1 = de baixo */
  }
  function naMesa(e, y) { S.ray.setFromCamera(ndc(e), S.cam); const p = new S.T.Vector3(); return S.ray.ray.intersectPlane(new S.T.Plane(new S.T.Vector3(0, 1, 0), -(y || 0)), p) ? p : null; }
  /** ponto plano → mundo (sobre a face de cima) */
  function mundoDe(pc, uv, dh) { const g = S.malhas.get(pc.id), regs = g && g.userData.regs366; const p = G().sobreFace(pc, regs || G().regioes(pc), [uv, uv], dh || 0.0003, 1)[0]; return new S.T.Vector3(p[0], p[1], p[2]).applyMatrix4(M(pc)); }
  /** linha mais perto de um ponto plano */
  function linhaPerto(pc, uv, tipos, lim) { let best = null, bd = lim || 0.008; (pc.linhas || []).forEach((L) => { if (tipos && tipos.indexOf(L.tipo) < 0) return; const R = G().reta(L), d = Math.abs((uv[0] - R.a[0]) * R.n[0] + (uv[1] - R.a[1]) * R.n[1]); if (d < bd && G().trechosDentro(pc.poly, L).length) { bd = d; best = L; } }); return best; }
  /** ímã: cantos e meios das bordas (3 mm) */
  function ima(pc, p) { let best = null, bd = 0.003; const P = pc.poly; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].forEach((q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q.slice(); } }); } return best || p; }

  /* ═════════════ animações (interpolação própria, sem Tween.js) ═════════════ */
  const suave = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function animar(ms, f, fim) { return new Promise((res) => { S.anim.push({ t0: performance.now(), ms, f, fim: () => { try { fim && fim(); } finally { res(); } } }); S.travado = true; }); }
  function passoAnim() { const agora = performance.now(); S.anim = S.anim.filter((a) => { const t = Math.min(1, (agora - a.t0) / a.ms); try { a.f(t); } catch (e) { console.warn('[Maquete] anim', e); } if (t >= 1) { a.fim(); return false; } return true; }); if (!S.anim.length) S.travado = false; S.sujo = true; }
  /** ferramenta percorre uma polilinha de mundo (tesoura abrindo/fechando, estilete, fio quente) */
  async function animarCorte(pc, pts, dur) {
    const T = S.T, tipo = (G().MAT[pc.mat] || {}).corta || 'tesoura', obj = tipo === 'tesoura' ? S.ferrs.tesoura : tipo === 'fio' ? S.ferrs.fio : S.ferrs.estilete;
    const comp = []; let L = 0; for (let i = 0; i < pts.length; i++) { if (i) L += pts[i].distanceTo(pts[i - 1]); comp.push(L); } if (L < 1e-4) return;
    obj.visible = true; const ms = dur || Math.max(700, Math.min(2600, L / 0.16 * 1000)), up = new T.Vector3(0, 1, 0);
    await animar(ms, (t0) => {
      const t = suave(t0), s = t * L; let i = 1; while (i < comp.length - 1 && comp[i] < s) i++; const a = pts[i - 1], b = pts[i], f = (s - comp[i - 1]) / Math.max(1e-9, comp[i] - comp[i - 1]), p = a.clone().lerp(b, Math.min(1, Math.max(0, f))), d = b.clone().sub(a).normalize();
      obj.position.copy(p); obj.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), new T.Vector3(d.x, 0, d.z).normalize());
      if (tipo === 'tesoura') { obj.position.y += 0.001; const ab = 0.32 * Math.abs(Math.sin(t0 * Math.PI * Math.max(3, L / 0.012)));  obj.userData.laminas.forEach(([pv, s2]) => { pv.rotation.y = s2 * ab; }); }
      else if (tipo === 'estilete') { obj.rotateZ(-0.6); obj.position.y += 0.004; }
      else { obj.position.y -= 0.03; obj.userData.fio.material.color.setHSL(0.05, 1, 0.5 + 0.1 * Math.sin(t0 * 40)); }
      void up;
    }, () => { obj.visible = false; });
  }

  /* ═════════════ operações nas peças ═════════════ */
  function adicionarChapa() {
    const q = (s) => S.ui.querySelector(s), mat = q('[data-m=mat]').value, w = Math.max(5, +q('[data-m=w]').value || 300) / 1000, d = Math.max(5, +q('[data-m=d]').value || 200) / 1000, FM = (G().MAT[mat] || {}), diam = +q('[data-m=diam]').value / 1000, comp = Math.max(10, Math.min(300, +q('[data-m=comp]').value || 250)) / 1000, cor = q('[data-m=cor]').value, espI = +q('[data-m=esp]').value;
    marcar(); const T = S.T, pc = G().novaPeca(mat, FM.forma === 'bola' ? diam : FM.forma === 'haste' ? comp : FM.molde ? 0.114 : w, d, { cor: mat === 'cartaz' ? cor : null, esp: mat === 'isopor' && espI ? espI / 1000 : null });
    const m = new T.Matrix4(); if (FM.forma === 'haste') m.multiply(new T.Matrix4().makeRotationZ(Math.PI / 2)); pc.m = m.toArray(); S.pecas.push(pc); refazerMalha(pc); vaga376(pc); apoiar(pc); selecionar(pc.id); toast('➕ ' + FM.nome + (FM.forma === 'bola' ? ' de ' + Math.round(diam * 1000) + ' mm' : FM.forma === 'haste' ? ' com ' + Math.round(comp * 1000) + ' mm' : FM.molde ? '' : ' de ' + Math.round(w * 1000) + ' × ' + Math.round(d * 1000) + ' mm') + ' na mesa', 1800);
  }
  /** [376ª] põe a peça nova no lugar livre da mesa mais perto do centro da vista (antes ela podia nascer dentro de outra peça) */
  function vaga376(pc) {
    const T = S.T, cx = (id) => { const g = S.malhas.get(id); g.updateMatrixWorld(true); return new T.Box3().setFromObject(g); }, B = cx(pc.id), c = B.getCenter(new T.Vector3()), hx = (B.max.x - B.min.x) / 2 + 0.008, hz = (B.max.z - B.min.z) / 2 + 0.008, O = S.pecas.filter((p) => p !== pc).map((p) => cx(p.id)); let best = null, bd = 1e9;
    for (let x = -0.44 + Math.min(0.44, hx); x <= 0.441 - Math.min(0.44, hx); x += 0.02) for (let z = -0.29 + Math.min(0.29, hz); z <= 0.291 - Math.min(0.29, hz); z += 0.02) { const d = Math.hypot(x - S.orb.alvo.x, z - S.orb.alvo.z); if (d < bd && !O.some((o) => o.max.x > x - hx && o.min.x < x + hx && o.max.z > z - hz && o.min.z < z + hz)) { bd = d; best = [x, z]; } }
    if (!best) best = [((S.pecas.length % 3) - 1) * 0.05, 0.05]; const m = M(pc); m.premultiply(new T.Matrix4().makeTranslation(best[0] - c.x, 0, best[1] - c.z)); setM(pc, m); atualizarMalhaPose(pc);
  }
  /** corta pc com a linha L (reta) ou com uma polilinha (livre) */
  async function cortar(pc, L, polilinha) {
    const T = S.T, Gm = G(); let partes;
    if (polilinha) partes = Gm.dividirPorPolilinha(pc.poly, polilinha); else { const R = Gm.reta(L); partes = Gm.dividirPorReta(pc.poly, R.a, R.n, 0); }
    if (!partes || !partes[0] || !partes[1]) { toast('✂️ O traço precisa atravessar a peça de borda a borda.', 2600); return; }
    /* caminho da ferramenta em mundo */
    let cam2D = polilinha ? polilinha : (Gm.trechosDentro(pc.poly, L)[0] || [L.a, L.b]); const g = S.malhas.get(pc.id), regs = g && g.userData.regs366;
    const pts = Gm.sobreFace(pc, regs || Gm.regioes(pc), cam2D, 0.0006, 0.004).map((p) => new T.Vector3(p[0], p[1], p[2]).applyMatrix4(M(pc)));
    marcar(); S.fantasma && (S.fantasma.visible = false); await animarCorte(pc, pts);
    const [A, B] = partes, aA = Math.abs(Gm.area(A)), aB = Math.abs(Gm.area(B)), maior = aA >= aB ? A : B, menor = aA >= aB ? B : A;
    const nova = JSON.parse(JSON.stringify(pc)); nova.id = 'pc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const linhas0 = (pc.linhas || []).slice(), cola0 = (pc.cola || []).slice(), raiz0 = pc.raiz;
    const distribuir = (p, poly) => { p.poly = poly; p.raiz = raiz0 && Gm.dentro(raiz0, poly) ? raiz0.slice() : Gm.centroide(poly); if (!Gm.dentro(p.raiz, poly)) p.raiz = poly[0].slice(); p.linhas = linhas0.filter((x) => (!L || x.id !== L.id) && Gm.trechosDentro(poly, x).length).map((x) => JSON.parse(JSON.stringify(x))); p.cola = cola0.map((c) => c.filter((q) => Gm.dentro(q, poly))).filter((c) => c.length > 1); };
    distribuir(pc, maior); distribuir(nova, menor); nova.pai = null; nova.rel = null;
    /* as peças coladas na original continuam na parte maior; a menor se afasta 4 mm (no plano da chapa, para longe do corte) */
    const cM = Gm.centroide(maior), cm = Gm.centroide(menor), dir = new T.Vector3(cm[0] - cM[0], 0, cm[1] - cM[1]).normalize().multiplyScalar(0.004);
    const m0 = M(pc); S.pecas.push(nova); nova.m = m0.toArray(); nova.pai = null; refazerMalha(pc); refazerMalha(nova);
    const ini = new T.Vector3().setFromMatrixPosition(m0), fim = ini.clone().add(dir.applyQuaternion(new T.Quaternion().setFromRotationMatrix(m0)));
    await animar(260, (t) => { const m = M(nova); m.setPosition(ini.clone().lerp(fim, suave(t))); nova.m = m.toArray(); atualizarMalhaPose(nova); });
    selecionar(nova.id); painel(); toast('✂️ Cortado: ' + Math.round(aA * 1e6 / 100) / 1 + ' + ' + Math.round(aB * 1e6 / 100) / 1 + ' cm²', 1600);
  }
  function podeDobrar(pc, tipo) { const M0 = G().MAT[pc.mat] || {}; if (tipo === 'curva' ? !M0.curva : !M0.dobra) { toast((tipo === 'curva' ? '🌀 ' : '📐 ') + M0.nome + ' não ' + (tipo === 'curva' ? 'curva' : 'dobra') + (pc.mat === 'isopor' ? ' (corte, encaixe e cole)' : '') + '.', 2600); return false; } return true; }

  /* ═════════════ eventos do mouse ═════════════ */
  let arr = null;   /* arrasto em curso */
  /* [369ª lote 8] ponto do clique no PLANO da peça (fora dela também) — para o recorte livre poder começar e terminar fora da placa */
  function noPlanoDa(pc, e) {
    const T = S.T, m = M(pc), n = new T.Vector3(0, 1, 0).transformDirection(m).normalize(), esp = pc.esp || ((G().MAT[pc.mat] || {}).esp) || 0.001;
    const p0 = new T.Vector3().setFromMatrixPosition(m).add(n.clone().multiplyScalar(esp)), pl = new T.Plane().setFromNormalAndCoplanarPoint(n, p0);
    S.ray.setFromCamera(ndc(e), S.cam); const q = new T.Vector3(); if (!S.ray.ray.intersectPlane(pl, q)) return null;
    const loc = q.applyMatrix4(m.clone().invert()); return [loc.x, loc.z];
  }
  function orbitaDe(e, tipo) { arr = { tipo, x: e.clientX, y: e.clientY, th: S.orb.th, ph: S.orb.ph, alvo: S.orb.alvo.clone() }; try { S.cv.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } }
  function aoBaixar(e) { try { aoBaixar0(e); } catch (er) { console.warn('[Maquete] clique', er); arr = null; S.travado = !!S.anim.length; } }
  function aoBaixar0(e) {
    if (!S.ativo) return; S.cv.focus(); e.preventDefault();
    if (e.button === 2 || e.button === 1) { arr = { tipo: e.shiftKey || e.button === 1 ? 'pan' : 'orbita', x: e.clientX, y: e.clientY, th: S.orb.th, ph: S.orb.ph, alvo: S.orb.alvo.clone() }; S.cv.setPointerCapture(e.pointerId); return; }
    if (S.travado) return; const f = S.ferr, h = mirar(e);
    if (F376 && F376.baixar(f, h, e)) return;
    if (!h && !(f === 'encaixar' && S.enc) && !(f === 'cortar' && S.livreOn)) { if (f === 'mover') selecionar(null); orbitaDe(e, e.shiftKey ? 'pan' : 'orbita'); return; }   /* [369ª lote 8] "permitir orbitar ao redor": arrastar no vazio com o botão esquerdo gira a vista (Shift desloca) */
    if (f === 'mover') { if (!h) { selecionar(null); return; } const r = raizDe(h.pc); selecionar(h.pc.id); marcar(); const p0 = naMesa(e, h.ponto.y); arr = { tipo: 'mover', pc: r, y: h.ponto.y, p0, m0: M(r) }; S.cv.setPointerCapture(e.pointerId); return; }
    if (f === 'regua') { if (!h || !h.plano) return; selecionar(h.pc.id); const a = ima(h.pc, h.plano); arr = { tipo: 'regua', pc: h.pc, a, b: a, n: h.n.clone(), p: h.ponto.clone() }; S.ferrs.regua.visible = true; S.ferrs.lapis.visible = true; S.cv.setPointerCapture(e.pointerId); return; }
    if (f === 'cortar') {
      if (S.livreOn) {
        /* [369ª lote 8] "no corte livre, os cliques fora da placa não registram, então a borda nunca é atingida": fora da peça, o clique vale
           no plano da peça (a da linha em curso, ou a selecionada) — o traço pode entrar e sair pela borda de verdade */
        const pcL = S.livre.length ? peca(S.livrePc) : (h && h.pc) || (S.sel && peca(S.sel));
        if (!pcL) { toast('Recorte livre: clique primeiro sobre a peça (ou selecione-a com 🖐).'); return; }
        const uv = h && h.plano && h.pc.id === pcL.id ? h.plano : noPlanoDa(pcL, e); if (!uv) return;
        S.livrePc = pcL.id; S.livre.push(uv); desenharLivre(); return;
      }
      if (!h || !h.plano) return; const L = linhaPerto(h.pc, h.plano, ['corte']); if (!L) { toast('✂️ Risque antes um traço de corte (📏 Régua, tipo ✂ corte).', 2400); return; } cortar(h.pc, L); return;
    }
    if (f === 'dobrar' || f === 'curvar') {
      if (!h || !h.plano) return; const L = linhaPerto(h.pc, h.plano, [f === 'dobrar' ? 'vinco' : 'curva']); if (!L) { toast(f === 'dobrar' ? '📐 Risque antes um vinco (📏 Régua, tipo 📐 vinco).' : '🌀 Risque antes uma faixa de curva (📏 Régua, tipo 🌀 curva).', 2400); return; }
      if (!podeDobrar(h.pc, L.tipo)) return; marcar(); selecionar(h.pc.id); arr = { tipo: 'dobra', pc: h.pc, L, y0: e.clientY, ang0: L.ang || 0 }; S.cv.setPointerCapture(e.pointerId); return;
    }
    if (f === 'colar') { if (!h || !h.plano) return; marcar(); selecionar(h.pc.id); const c = [h.plano]; h.pc.cola = h.pc.cola || []; h.pc.cola.push(c); arr = { tipo: 'cola', pc: h.pc, c }; S.ferrs.cola.visible = true; posTubo(h.ponto, h.n); S.cv.setPointerCapture(e.pointerId); return; }
    if (f === 'encaixar') {
      if (!S.enc) { if (!h) return; const g = S.malhas.get(h.pc.id); g.updateMatrixWorld(true); S.enc = { pc: h.pc, pLoc: g.worldToLocal(h.ponto.clone()), nLoc: h.n.clone().transformDirection(new S.T.Matrix4().copy(g.matrixWorld).invert()).normalize() }; selecionar(h.pc.id); S.giroEnc = 0; dica('🧩 Agora clique o destino noutra peça (Q/E giram, Esc cancela).'); return; }
      const alvo = mirar(e, (id) => id !== S.enc.pc.id && descendentes(S.enc.pc).every((d) => d.id !== id)); if (!alvo) return; encaixar(alvo); return;
    }
    if (f === 'apagar') { if (!h) return; marcar(); const L = h.plano && linhaPerto(h.pc, h.plano, null, 0.006); if (L) { h.pc.linhas = h.pc.linhas.filter((x) => x.id !== L.id); refazerMalha(h.pc); painel(); return; } const ids = new Set([h.pc.id].concat(descendentes(h.pc).map((d) => d.id))); S.pecas = S.pecas.filter((p) => !ids.has(p.id)); refazerTudo(); return; }
  }
  function aoMover(e) {
    if (!S.ativo) return;
    if (arr && arr.tipo === 'orbita') { S.orb.th = arr.th - (e.clientX - arr.x) * 0.006; S.orb.ph = Math.max(0.05, Math.min(1.52, arr.ph - (e.clientY - arr.y) * 0.006)); posCam(); return; }
    if (arr && arr.tipo === 'pan') { const k = S.orb.r * 0.0014, T = S.T, dx = -(e.clientX - arr.x) * k, dz = -(e.clientY - arr.y) * k, s = Math.sin(S.orb.th), c = Math.cos(S.orb.th); S.orb.alvo.copy(arr.alvo).add(new T.Vector3(dx * c + dz * s, 0, -dx * s + dz * c)); posCam(); return; }
    if (arr && arr.tipo === 'mover') { const p = naMesa(e, arr.y); if (!p || !arr.p0) return; const T = S.T, m = arr.m0.clone().premultiply(new T.Matrix4().makeTranslation(p.x - arr.p0.x, 0, p.z - arr.p0.z)); setM(arr.pc, m); [arr.pc].concat(descendentes(arr.pc)).forEach(atualizarMalhaPose); return; }
    if (arr && arr.tipo === 'regua') {
      const h = mirar(e, (id) => id === arr.pc.id); let b = h && h.plano;
      if (!b) { const T = S.T, pl = new T.Plane().setFromNormalAndCoplanarPoint(arr.n, arr.p); S.ray.setFromCamera(ndc(e), S.cam); const q = new T.Vector3(); if (!S.ray.ray.intersectPlane(pl, q)) return; const loc = q.applyMatrix4(M(arr.pc).invert()); b = [loc.x, loc.z]; }
      b = ima(arr.pc, b);
      if (!e.shiftKey) { const dx = b[0] - arr.a[0], dy = b[1] - arr.a[1], L = Math.hypot(dx, dy), ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12); b = [arr.a[0] + Math.cos(ang) * L, arr.a[1] + Math.sin(ang) * L]; }
      arr.b = b; mostrarRegua(arr.pc, arr.a, b); return;
    }
    if (arr && arr.tipo === 'dobra') { let ang = arr.ang0 + (arr.y0 - e.clientY) * 0.5 * Math.PI / 180; if (!e.shiftKey) ang = Math.round(ang / (5 * Math.PI / 180)) * (5 * Math.PI / 180); const lim = arr.L.tipo === 'curva' ? Math.PI * 1.9 : Math.PI; ang = Math.max(-lim, Math.min(lim, ang)); arr.L.ang = ang; cilindro369(arr.L); refazerMalha(arr.pc); mostrarTransf(arr.pc, arr.L, ang); rotulo(e, Math.round(ang * 180 / Math.PI) + '°'); return; }
    if (arr && arr.tipo === 'cola') { const h = mirar(e, (id) => id === arr.pc.id); if (!h || !h.plano) return; const u = arr.c[arr.c.length - 1]; posTubo(h.ponto, h.n); if (Math.hypot(h.plano[0] - u[0], h.plano[1] - u[1]) > 0.003) { arr.c.push(h.plano); if (arr.c.length % 3 === 0 || arr.c.length < 4) refazerMalha(arr.pc); } return; }
    /* passar o mouse */
    if (F376 && F376.mover(e)) return;
    if (S.travado) return; const f = S.ferr;
    if (f === 'cortar' && !S.livreOn) { const h = mirar(e); const L = h && h.plano && linhaPerto(h.pc, h.plano, ['corte']); fantasmaCorte(h && L ? h.pc : null, L); return; }
    if (f === 'dobrar' || f === 'curvar') { const h = mirar(e); const L = h && h.plano && linhaPerto(h.pc, h.plano, [f === 'dobrar' ? 'vinco' : 'curva']); if (L) mostrarTransf(h.pc, L, L.ang || 0); else S.ferrs.transferidor.visible = false; S.sujo = true; return; }
    if (f === 'encaixar' && S.enc) { const alvo = mirar(e, (id) => id !== S.enc.pc.id && descendentes(S.enc.pc).every((d) => d.id !== id)); fantasmaEnc(alvo); return; }
    if (f === 'colar') { const h = mirar(e); S.ferrs.cola.visible = !!h; if (h) posTubo(h.ponto, h.n); return; }
    if (f === 'regua') { const h = mirar(e); S.ferrs.lapis.visible = !!h; if (h) { S.ferrs.lapis.position.copy(h.ponto); S.sujo = true; } }
  }
  function aoSoltar(e) {
    if (F376 && F376.soltar(e)) { try { S.cv.releasePointerCapture(e.pointerId); } catch (er) { /* ignora */ } return; }
    if (!arr) return; const a = arr; arr = null; try { S.cv.releasePointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    if (a.tipo === 'mover') { apoiar(a.pc); painel(); }
    if (a.tipo === 'regua') { S.ferrs.regua.visible = false; S.ferrs.lapis.visible = false; S.sujo = true; if (Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]) < 0.005) return; marcar(); a.pc.linhas = a.pc.linhas || []; a.pc.linhas.push({ id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), tipo: S.tipoRisco, a: a.a, b: a.b, ang: 0, w: S.largCurva }); refazerMalha(a.pc); painel(); }
    if (a.tipo === 'dobra') { S.ferrs.transferidor.visible = false; rotulo(null); apoiar(a.pc); painel(); }
    if (a.tipo === 'cola') { S.ferrs.cola.visible = false; if (a.c.length < 2) a.pc.cola.pop(); refazerMalha(a.pc); painel(); }
  }
  /* [369ª lote 8] "escolher o cilindro da curva (permitir um L / 90° ou mais fechado)": com um cilindro escolhido (raio R), a faixa usada é o
     arco R·θ — a curva enrola no cilindro e o raio não muda com o ângulo; 90° num cilindro de Ø 10 mm é uma quina bem fechada. */
  function cilindro369(L) { if (!L || L.tipo !== 'curva' || !S.raioCil) return; L.w = Math.max(0.0015, S.raioCil * Math.abs(L.ang || 0)); }
  function curvarPara369(graus) {
    const pc = S.sel && peca(S.sel); if (!pc) { toast('🌀 Selecione a peça com a faixa de curva.'); return; }
    const Ls = (pc.linhas || []).filter((x) => x.tipo === 'curva'); const L = Ls.find((x) => x.id === S.curvaSel369) || Ls[Ls.length - 1];
    if (!L) { toast('🌀 Risque antes uma faixa de curva (📏 Régua, tipo 🌀 curva).', 2400); return; } if (!podeDobrar(pc, 'curva')) return;
    marcar(); const a0 = L.ang || 0, sg = a0 < 0 ? -1 : 1, a1 = sg * graus * Math.PI / 180;
    animar(420, (t) => { L.ang = a0 + (a1 - a0) * suave(t); cilindro369(L); refazerMalha(pc); }, () => { apoiar(pc); painel(); });
  }
  function aoDuplo(e) { if (S.ferr === 'curvar' && !S.travado) { const h = mirar(e); const L = h && h.plano && linhaPerto(h.pc, h.plano, ['curva']); if (L && podeDobrar(h.pc, 'curva')) { selecionar(h.pc.id); S.curvaSel369 = L.id; curvarPara369(Math.abs(L.ang || 0) > 0.01 ? 0 : 90); } return; }
    if (S.ferr !== 'dobrar' || S.travado) return; const h = mirar(e); const L = h && h.plano && linhaPerto(h.pc, h.plano, ['vinco']); if (!L || !podeDobrar(h.pc, 'vinco')) return; marcar(); const alvo = Math.abs(L.ang || 0) > 0.01 ? 0 : Math.PI / 2, a0 = L.ang || 0; animar(380, (t) => { L.ang = a0 + (alvo - a0) * suave(t); refazerMalha(h.pc); }, () => { apoiar(h.pc); painel(); }); }
  function aoRoda(e) { if (!S.ativo) return; e.preventDefault(); S.orb.r = Math.max(0.08, Math.min(3, S.orb.r * (e.deltaY > 0 ? 1.12 : 0.89))); posCam(); }
  function aoTecla(e) {
    if (!S.ativo) return; const t = e.target; if (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName) && e.key !== 'Escape') return;
    const k = e.key.toLowerCase(); e.stopPropagation();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); desfazer(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); refazerAcao(); return; }
    if (k === 'tab') { e.preventDefault(); const L = ['corte', 'vinco', 'curva']; S.tipoRisco = L[(L.indexOf(S.tipoRisco) + 1) % 3]; painel(); dica('📏 Tipo do risco: ' + rotTipo(S.tipoRisco)); return; }
    if (F376 && F376.tecla(k)) return;
    if (k === 'escape') { if (S.enc) { S.enc = null; fantasmaEnc(null); dica(DICA.encaixar); } S.livre = []; desenharLivre(); return; }
    if (k === 'enter' && S.livreOn && S.livre.length >= 2) { const pc = peca(S.livrePc), pl = S.livre.slice(); S.livre = []; desenharLivre(); if (pc) cortar(pc, null, pl); return; }
    if ((k === 'q' || k === 'e') && S.ferr === 'encaixar' && S.enc) { S.giroEnc += (k === 'q' ? 1 : -1) * Math.PI / 12; if (S._ultEnc) fantasmaEnc(S._ultEnc); return; }
    if ((k === 'q' || k === 'e') && S.sel) { girar(peca(S.sel), (k === 'q' ? 1 : -1) * Math.PI / 12, 'y'); return; }
    if ((k === 'delete' || k === 'backspace') && S.sel) { marcar(); const pc = peca(S.sel), ids = new Set([pc.id].concat(descendentes(pc).map((d) => d.id))); S.pecas = S.pecas.filter((p) => !ids.has(p.id)); refazerTudo(); }
  }
  const rotTipo = (t) => ({ corte: '✂ corte', vinco: '📐 vinco', curva: '🌀 curva' }[t]);

  /* ═════════════ visuais de apoio ═════════════ */
  function mostrarRegua(pc, a, b) {
    const T = S.T, A = mundoDe(pc, a, 0.0004), B = mundoDe(pc, b, 0.0004), d = B.clone().sub(A), L = d.length(); if (L < 1e-5) return;
    const g = S.malhas.get(pc.id), n = new T.Vector3(0, 1, 0).applyQuaternion(g.quaternion); const dir = d.clone().normalize(), lado = new T.Vector3().crossVectors(n, dir).normalize();
    const reg = S.ferrs.regua, mid = A.clone().add(B).multiplyScalar(0.5); reg.position.copy(mid).add(lado.clone().multiplyScalar(0.0155)).add(n.clone().multiplyScalar(0.0006));
    const mx = new T.Matrix4().makeBasis(dir, n, new T.Vector3().crossVectors(dir, n).normalize()); reg.quaternion.setFromRotationMatrix(mx); reg.scale.set(Math.max(1, (L + 0.04) / 0.3), 1, 1);
    S.ferrs.lapis.position.copy(B); S.ferrs.lapis.visible = true;
    if (!S.linhaPrev) { S.linhaPrev = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({ color: 0xdc2626, dashSize: 0.004, gapSize: 0.003, depthTest: false })); S.linhaPrev.renderOrder = 5; S.fx.add(S.linhaPrev); }
    S.linhaPrev.material.color.setHex(S.tipoRisco === 'corte' ? 0xdc2626 : S.tipoRisco === 'vinco' ? 0x2563eb : 0x9333ea); S.linhaPrev.geometry.setFromPoints([A, B]); S.linhaPrev.computeLineDistances(); S.linhaPrev.visible = true;
    clearTimeout(S._tPrev); S._tPrev = setTimeout(() => { if (S.linhaPrev && !arr) S.linhaPrev.visible = false; S.sujo = true; }, 400);
    rotuloMundo(B, Math.round(L * 1000) + ' mm'); S.sujo = true;
  }
  function mostrarTransf(pc, L, ang) {
    const T = S.T, tr = S.ferrs.transferidor, seg = G().trechosDentro(pc.poly, L)[0]; if (!seg) return; const mid = [(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2];
    const P = mundoDe(pc, mid, 0.001), R = G().reta(L), g = S.malhas.get(pc.id); const d = new T.Vector3(R.d[0], 0, R.d[1]).applyQuaternion(g.quaternion).normalize(), n = new T.Vector3(0, 1, 0).applyQuaternion(g.quaternion);
    tr.position.copy(P); const x = new T.Vector3().crossVectors(d, n).normalize(); tr.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, d)); tr.userData.ponteiro.rotation.z = Math.abs(ang) <= Math.PI ? (ang >= 0 ? ang : Math.PI + ang) : 0; tr.visible = true; S.sujo = true;
  }
  function posTubo(p, n) { const T = S.T, t = S.ferrs.cola; t.position.copy(p).add(n.clone().multiplyScalar(0.001)); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n); const incl = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 4); t.quaternion.copy(q).multiply(incl); S.sujo = true; }
  function fantasmaCorte(pc, L) {
    const T = S.T; if (S.fantasma) { S.fx.remove(S.fantasma); S.fantasma = null; } if (!pc || !L) { S.sujo = true; return; }
    const R = G().reta(L), [A, B] = G().dividirPorReta(pc.poly, R.a, R.n, 0); if (!A || !B) return; const menor = Math.abs(G().area(A)) < Math.abs(G().area(B)) ? A : B;
    const tmp = JSON.parse(JSON.stringify(pc)); tmp.poly = menor; tmp.linhas = []; tmp.cola = []; tmp.raiz = pc.raiz; tmp.linhas = (pc.linhas || []).filter((x) => x.tipo !== 'corte' && G().trechosDentro(menor, x).length); tmp.raiz = pc.raiz;
    const g = G().malha(T, tmp, { riscos: false }); const mat = new T.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide }); g.traverse((x) => { if (x.isMesh) { x.material = mat; x.renderOrder = 4; } }); g.position.y += 0.0004; S.fantasma = g; S.fx.add(g); S.sujo = true;
  }
  function matrizEnc(alvo) {
    const T = S.T, B = S.enc.pc, gB = S.malhas.get(B.id); gB.updateMatrixWorld(true);
    const pB = S.enc.pLoc.clone().applyMatrix4(gB.matrixWorld), nB = S.enc.nLoc.clone().transformDirection(gB.matrixWorld).normalize();
    const nA = alvo.n.clone().normalize(), qAl = new T.Quaternion().setFromUnitVectors(nB, nA.clone().negate()), qG = new T.Quaternion().setFromAxisAngle(nA, S.giroEnc || 0), q = qG.multiply(qAl);
    const destino = alvo.ponto.clone().add(nA.clone().multiplyScalar(0.0002));
    return new T.Matrix4().makeTranslation(destino.x, destino.y, destino.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pB.x, -pB.y, -pB.z)).multiply(M(B));
  }
  function fantasmaEnc(alvo) {
    const T = S.T; S._ultEnc = alvo; if (S.fantasmaE) { S.fx.remove(S.fantasmaE); S.fantasmaE = null; } if (!alvo || !S.enc) { S.sujo = true; return; }
    const B = S.enc.pc, m = matrizEnc(alvo), temCola = (B.cola || []).length || (alvo.pc.cola || []).length, mat = new T.MeshBasicMaterial({ color: temCola ? 0x22c55e : 0xeab308, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide });
    const g = new T.Group(); [B].concat(descendentes(B)).forEach((p) => { const mm = p === B ? m : m.clone().multiply(M(B).invert()).multiply(M(p)); const q = JSON.parse(JSON.stringify(p)); q.m = mm.toArray(); const gg = G().malha(T, q, { riscos: false }); gg.traverse((x) => { if (x.isMesh) { x.material = mat; x.renderOrder = 4; } }); g.add(gg); });
    S.fantasmaE = g; S.fx.add(g); S.sujo = true; dica(temCola ? '🧩 Clique para colar aqui (Q/E giram).' : '🧩 Clique para encaixar aqui — sem cola nas peças: fica só encaixado (passe cola 🧴 para firmar).');
  }
  async function encaixar(alvo) {
    const T = S.T, B = S.enc.pc, fim = matrizEnc(alvo), ini = M(B); marcar();
    const p0 = new T.Vector3(), q0 = new T.Quaternion(), s0 = new T.Vector3(), p1 = new T.Vector3(), q1 = new T.Quaternion(), s1 = new T.Vector3(); ini.decompose(p0, q0, s0); fim.decompose(p1, q1, s1);
    fantasmaEnc(null); const raizB = B.pai; B.pai = null; B.rel = null;
    await animar(520, (t) => { const k = suave(t), m = new T.Matrix4().compose(p0.clone().lerp(p1, k), q0.clone().slerp(q1, k), s0); setM(B, m); [B].concat(descendentes(B)).forEach(atualizarMalhaPose); });
    B.pai = alvo.pc.id; setM(B, fim); void raizB; const colou = (B.cola || []).length || (alvo.pc.cola || []).length; S.enc = null; dica(DICA.encaixar);
    toast(colou ? '🧩 Colado: as peças agora se movem juntas.' : '🧩 Encaixado (sem cola). Passe cola 🧴 para firmar.', 2200); painel();
  }
  function desenharLivre() {
    const T = S.T; if (S.livreLn) { S.fx.remove(S.livreLn); S.livreLn = null; } const pc = peca(S.livrePc); if (!pc || S.livre.length < 1) { S.sujo = true; return; }
    const P = S.livre.map((uv) => { let w = null; try { if (G().dentro(uv, pc.poly)) w = mundoDe(pc, uv, 0.0006); } catch (e) { w = null; } if (!w || !isFinite(w.x)) { const m = M(pc), esp = pc.esp || ((G().MAT[pc.mat] || {}).esp) || 0.001; w = new S.T.Vector3(uv[0], esp + 0.0006, uv[1]).applyMatrix4(m); } return w; }); if (P.length === 1) P.push(P[0].clone().add(new T.Vector3(0.0005, 0, 0)));
    S.livreLn = new T.Line(new T.BufferGeometry().setFromPoints(P), new T.LineBasicMaterial({ color: 0xdc2626, depthTest: false })); S.livreLn.renderOrder = 6; S.fx.add(S.livreLn); S.sujo = true;
  }
  function rotulo(e, txt) { const r = S.ui && S.ui.querySelector('.mq-rot'); if (!r) return; if (!e || !txt) { r.style.display = 'none'; return; } const b = S.cv.getBoundingClientRect(); r.textContent = txt; r.style.display = 'block'; r.style.left = (e.clientX - b.left + 14) + 'px'; r.style.top = (e.clientY - b.top - 10) + 'px'; }
  function rotuloMundo(P, txt) { const r = S.ui && S.ui.querySelector('.mq-rot'); if (!r) return; const v = P.clone().project(S.cam), b = S.cv.getBoundingClientRect(); r.textContent = txt; r.style.display = 'block'; r.style.left = ((v.x + 1) / 2 * b.width + 12) + 'px'; r.style.top = ((1 - v.y) / 2 * b.height - 12) + 'px'; clearTimeout(S._tRot); S._tRot = setTimeout(() => { r.style.display = 'none'; }, 900); }
  function dica(t) { const d = S.ui && S.ui.querySelector('.mq-dica'); if (d) d.textContent = t; }

  /* ═════════════ painel lateral (peça escolhida) ═════════════ */
  function girar(pc, ang, eixo) {
    if (!pc) return; const T = S.T, r = raizDe(pc); marcar(); const m = M(r), p = new T.Vector3().setFromMatrixPosition(m);
    const R = eixo === 'y' ? new T.Matrix4().makeRotationY(ang) : new T.Matrix4().makeRotationX(ang);
    const nm = new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(R).multiply(new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)).multiply(m); setM(r, nm); [r].concat(descendentes(r)).forEach(atualizarMalhaPose); apoiar(r); painel();
  }
  function painel() {
    const box = S.ui && S.ui.querySelector('.mq-lado'); if (!box) return; const pc = S.sel && peca(S.sel);
    S.ui.querySelectorAll('.mq-ferr button').forEach((b) => b.classList.toggle('on', b.dataset.f === S.ferr));
    const tr = S.ui.querySelector('[data-m=tipo]'); if (tr) tr.value = S.tipoRisco;
    let h = '<div class="mq-t">Peças na mesa: ' + S.pecas.length + '</div>';
    if (F376) h += F376.opcoes(S.ferr);
    if (!pc) h += '<div class="mq-mut">Escolha uma peça (🖐) ou pegue um material novo acima.</div>';
    else {
      const Mt = G().MAT[pc.mat] || {}, pol = pc.poly || [[0, 0]], xs = pol.map((p) => p[0]), ys = pol.map((p) => p[1]);
      h += '<div class="mq-t">' + esc(Mt.nome || pc.mat) + '</div><div class="mq-mut">' + (pc.forma === 'bola' ? 'diâmetro ' + Math.round(pc.r * 2000) + ' mm' : pc.forma ? Math.round(pc.comp * 1000) + ' mm de comprimento · Ø ' + Math.round(pc.r * 2000) + ' mm' + (pc.ponta === false ? '' : ' · com ponta') : Math.round((Math.max(...xs) - Math.min(...xs)) * 1000) + ' × ' + Math.round((Math.max(...ys) - Math.min(...ys)) * 1000) + ' mm · ' + (pc.esp * 1000).toFixed(1) + ' mm de espessura · ' + pol.length + ' cantos') + (pc.pai ? ' · 🧩 presa em outra peça' : '') + ((pc.cola || []).length ? ' · 🧴 com cola' : '') + '</div>'
        + '<div class="mq-bts"><button data-p="girar">⟳ 15°</button><button data-p="virar">⇅ Virar</button><button data-p="empe">⬆ Em pé</button><button data-p="deitar">⬇ Deitar</button><button data-p="dup">⧉ Duplicar</button>' + (pc.pai ? '<button data-p="soltar">✋ Soltar</button>' : '') + '<button data-p="apagar">🗑 Apagar</button></div>';
      const L = pc.linhas || []; if (!pc.forma) h += '<div class="mq-t" style="margin-top:8px">Riscos (' + L.length + ')</div>';
      L.forEach((x) => { h += '<div class="mq-lin"><span style="color:' + (x.tipo === 'corte' ? '#f87171' : x.tipo === 'vinco' ? '#60a5fa' : '#c084fc') + '">' + rotTipo(x.tipo) + '</span>' + (x.tipo !== 'corte' ? ' <input type="number" step="5" min="-180" max="180" data-ang="' + x.id + '" value="' + Math.round((x.ang || 0) * 180 / Math.PI) + '" title="ângulo (°)">°' : ' <button data-cut="' + x.id + '">✂️ cortar</button>') + (x.tipo === 'curva' ? ' <input type="number" step="1" min="2" max="300" data-w="' + x.id + '" value="' + Math.round((x.w || 0.03) * 1000) + '" title="largura da faixa (mm)">mm' : '') + ' <button data-del="' + x.id + '" title="apagar risco">✕</button></div>'; });
    }
    if (S.ferr === 'curvar' || (pc && (pc.linhas || []).some((x) => x.tipo === 'curva')) || (S.ferr === 'regua' && S.tipoRisco === 'curva')) h += '<div class="mq-t" style="margin-top:10px">Curva</div><label class="mq-mut">Largura da faixa de curva (mm) <input type="number" data-m="largc" min="2" max="300" value="' + Math.round(S.largCurva * 1000) + '" style="width:60px"></label>'
      + '<label class="mq-mut" style="display:block;margin-top:4px" title="A faixa enrola num cilindro deste diâmetro (o raio não muda com o ângulo)">Cilindro da curva <select data-m="cil369">' + [0, 6, 10, 16, 20, 30, 40, 50, 80, 120].map((d) => '<option value="' + d + '"' + (Math.round((S.raioCil || 0) * 2000) === d ? ' selected' : '') + '>' + (d ? 'Ø ' + d + ' mm' + (d <= 10 ? ' (lápis/caneta)' : d <= 30 ? ' (tubo)' : '') : 'livre (pela largura da faixa)') + '</option>').join('') + '</select></label>'
      + '<div class="mq-bts"><button data-c369="90" title="Enrola 90° no cilindro: canto em L">🌀 90° (L)</button><button data-c369="135">135°</button><button data-c369="180">180° (U)</button><button data-c369="270">270°</button><button data-c369="0">plana</button></div>';
    h += '<div class="mq-t" style="margin-top:10px">Vista e recorte</div><div class="mq-bts"><button data-o369="esq" title="Girar a vista">⟲</button><button data-o369="dir" title="Girar a vista">⟳</button><button data-o369="cima" title="Ver mais de cima">⤒</button><button data-o369="baixo" title="Ver mais de lado">⤓</button><button data-o369="centro" title="Centralizar na peça selecionada">🎯</button></div>'
      + '<div class="mq-mut" style="margin-top:2px">Orbitar: arraste no vazio (botão esquerdo) ou com o botão direito; Shift desloca; roda = zoom.</div>'
      + '<label class="mq-mut" style="display:block;margin-top:4px"><input type="checkbox" data-m="livre"' + (S.livreOn ? ' checked' : '') + '> ✂️ Recorte livre (clique os pontos e Enter)</label>';
    box.innerHTML = h;
  }
  function aoPainel(e) {
    const b = e.target.closest('button'); if (!b) return; const pc = S.sel && peca(S.sel); if (F376 && F376.clique(b)) return;
    if (b.dataset.f) { S.ferr = b.dataset.f; S.enc = null; if (F376) F376.limpar(); fantasmaEnc(null); fantasmaCorte(null); S.ferrs.transferidor.visible = false; dica(DICA[S.ferr]); painel(); return; }
    if (b.dataset.cut && pc) { const L = pc.linhas.find((x) => x.id === b.dataset.cut); if (L) cortar(pc, L); return; }
    if (b.dataset.c369 != null) { curvarPara369(+b.dataset.c369); return; }
    if (b.dataset.o369) { const o = S.orb, k = b.dataset.o369; if (k === 'esq') o.th += 0.35; else if (k === 'dir') o.th -= 0.35; else if (k === 'cima') o.ph = Math.max(0.05, o.ph - 0.2); else if (k === 'baixo') o.ph = Math.min(1.52, o.ph + 0.2); else if (k === 'centro' && pc) { const g = S.malhas.get(pc.id); if (g) { const bx = new S.T.Box3().setFromObject(g); if (!bx.isEmpty()) { bx.getCenter(o.alvo); o.r = Math.max(0.12, Math.min(3, bx.getSize(new S.T.Vector3()).length() * 1.6)); } } } posCam(); return; }
    if (b.dataset.del && pc) { marcar(); pc.linhas = pc.linhas.filter((x) => x.id !== b.dataset.del); refazerMalha(pc); painel(); return; }
    const a = b.dataset.p; if (!a || !pc) return;
    if (a === 'girar') girar(pc, Math.PI / 12, 'y'); if (a === 'virar') girar(pc, Math.PI, 'x'); if (a === 'empe') girar(pc, -Math.PI / 2, 'x');
    if (a === 'deitar') { const r = raizDe(pc); marcar(); const T = S.T, p = new T.Vector3().setFromMatrixPosition(M(r)); setM(r, new T.Matrix4().makeTranslation(p.x, 0, p.z)); [r].concat(descendentes(r)).forEach(atualizarMalhaPose); apoiar(r); painel(); }
    if (a === 'dup') { marcar(); const T = S.T, n = JSON.parse(JSON.stringify(pc)); n.id = 'pc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); n.pai = null; n.rel = null; n.m = M(pc).premultiply(new T.Matrix4().makeTranslation(0.03, 0, 0.03)).toArray(); S.pecas.push(n); refazerMalha(n); apoiar(n); selecionar(n.id); }
    if (a === 'soltar') { marcar(); pc.pai = null; pc.rel = null; toast('✋ Solta da peça.'); painel(); }
    if (a === 'apagar') { marcar(); const ids = new Set([pc.id].concat(descendentes(pc).map((d) => d.id))); S.pecas = S.pecas.filter((p) => !ids.has(p.id)); refazerTudo(); }
  }
  function aoMudar(e) {
    const t = e.target, pc = S.sel && peca(S.sel); if (F376 && F376.mudar(t)) return;
    if (t.dataset.ang && pc) { const L = pc.linhas.find((x) => x.id === t.dataset.ang); if (!L || !podeDobrar(pc, L.tipo)) return; marcar(); const a0 = L.ang || 0, a1 = Math.max(-180, Math.min(180, +t.value || 0)) * Math.PI / 180; animar(350, (k) => { L.ang = a0 + (a1 - a0) * suave(k); refazerMalha(pc); }, () => { apoiar(pc); }); return; }
    if (t.dataset.w && pc) { const L = pc.linhas.find((x) => x.id === t.dataset.w); if (!L) return; marcar(); L.w = Math.max(2, +t.value || 30) / 1000; refazerMalha(pc); apoiar(pc); return; }
    if (t.dataset.m === 'largc') { S.largCurva = Math.max(2, +t.value || 30) / 1000; return; }
    if (t.dataset.m === 'cil369') { S.raioCil = (+t.value || 0) / 2000; const pc2 = S.sel && peca(S.sel); if (pc2 && S.raioCil) { (pc2.linhas || []).forEach((L) => { if (L.tipo === 'curva' && L.ang) cilindro369(L); }); refazerMalha(pc2); apoiar(pc2); } return; }
    if (t.dataset.m === 'livre') { S.livreOn = t.checked; S.livre = []; desenharLivre(); if (S.livreOn) { S.ferr = 'cortar'; painel(); } dica(S.livreOn ? '✂️ Recorte livre: clique os pontos sobre a peça (entrando e saindo pela borda) e Enter.' : DICA[S.ferr]); return; }
    if (t.dataset.m === 'tipo') { S.tipoRisco = t.value; return; }
    if (t.dataset.m === 'mat') { atualizarTopo(); }
  }
  function atualizarTopo() { const q = (s) => S.ui.querySelector(s), m = q('[data-m=mat]').value; q('.mq-cor').style.display = m === 'cartaz' ? '' : 'none'; q('.mq-esp').style.display = m === 'isopor' ? '' : 'none'; const F = G().MAT[m] || {}; q('.mq-diam').style.display = F.forma === 'bola' ? '' : 'none'; q('.mq-comp').style.display = F.forma === 'haste' ? '' : 'none'; q('.mq-dim').style.display = F.forma || F.molde ? 'none' : ''; }

  /* ═════════════ abrir / laço / concluir ═════════════ */
  const CSS = '#maq366{position:fixed;inset:0;z-index:10060;background:#1b1f24;color:#e5e7eb;display:flex;flex-direction:column;font:13px system-ui,sans-serif}'
    + '#maq366 .mq-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;background:#111418;border-bottom:1px solid #2d333b}#maq366 .mq-top b{font-size:15px;margin-right:8px}'
    + '#maq366 button{font:inherit;padding:5px 9px;border-radius:6px;border:1px solid #3a4250;background:#252b33;color:inherit;cursor:pointer;transition:background .12s,transform .06s}#maq366 button:hover{background:#334155;border-color:#64748b}#maq366 button:active{transform:translateY(1px)}'
    + '#maq366 button.pri{background:#16a34a;border-color:#16a34a;color:#fff}#maq366 button.pri:hover{background:#22c55e}#maq366 input[type=color]{width:34px;height:26px;padding:1px}#maq366 input,#maq366 select{width:auto;max-width:260px;font:inherit;background:#0f172a;color:#f1f5f9;border:1px solid #475569;border-radius:5px;padding:3px 5px}'
    + '#maq366 .mq-meio{flex:1;display:flex;min-height:0}#maq366 .mq-ferr{display:flex;flex-direction:column;gap:4px;padding:8px 6px;background:#15191e;border-right:1px solid #2d333b}#maq366 .mq-ferr button{font-size:20px;width:46px;height:44px;padding:0}#maq366 .mq-ferr button.on{background:#1d4ed8;border-color:#60a5fa}'
    + '#maq366 .mq-cv{flex:1;position:relative;min-width:0}#maq366 canvas{display:block;width:100%;height:100%;outline:none}#maq366 .mq-dica{position:absolute;left:10px;right:10px;bottom:8px;background:rgba(15,23,42,.82);padding:6px 10px;border-radius:8px;pointer-events:none}'
    + '#maq366 .mq-rot{position:absolute;display:none;background:#0f172a;border:1px solid #60a5fa;border-radius:6px;padding:2px 6px;font-weight:600;pointer-events:none}'
    + '#maq366 .mq-lado{width:270px;overflow:auto;padding:8px 10px;background:#15191e;border-left:1px solid #2d333b}#maq366 .mq-t{font-weight:600;margin:4px 0}#maq366 .mq-mut{opacity:.8;font-size:12px}#maq366 .mq-bts{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}#maq366 .mq-lin{display:flex;align-items:center;gap:4px;margin:3px 0;font-size:12px}#maq366 .mq-lin input{width:54px}';
  async function abrir(opc) {
    opc = opc || {}; if (S.ativo) return; if (!G()) { toast('Bancada de maquete indisponível.'); return; }
    let T = (window.View3D && View3D._engine && View3D._engine.THREE) || window.THREE;
    if (!T && window.Engine3D && Engine3D._loadThree) { try { T = await Engine3D._loadThree(); } catch (e) { /* ignora */ } T = T || window.THREE; }
    if (!T) { toast('Não foi possível carregar o 3D.'); return; }
    S.T = T; S.ativo = true; S.objId = opc.objId || null; S.dono = opc.dono || ((window.View3D && View3D._engine && View3D._container && View3D._container.offsetParent) ? View3D : window.MapView); S.mapa = S.dono && S.dono._map; S.origem = opc.origem || null;
    S.pecas = opc.pecas ? JSON.parse(JSON.stringify(opc.pecas)) : []; S.undo = []; S.redo = []; S.sel = null; S.ferr = 'mover'; S.enc = null; S.livre = []; S.livreOn = false; S.malhas.clear();
    if (!document.getElementById('maq366Css')) { const st = document.createElement('style'); st.id = 'maq366Css'; st.textContent = CSS; document.head.appendChild(st); }
    const ui = S.ui = document.createElement('div'); ui.id = 'maq366';
    ui.innerHTML = '<div class="mq-top"><b>✂️ Bancada de maquete</b>'
      + '<select data-m="mat" title="Material">' + Object.keys(G().MAT).map((k) => '<option value="' + k + '">' + esc(G().MAT[k].nome) + '</option>').join('') + '</select>'
      + '<span class="mq-cor"><input type="color" data-m="cor" value="#2b6cb0" title="Cor do papel cartaz"></span><span class="mq-esp" style="display:none"><select data-m="esp" title="Espessura do isopor"><option value="10">10 mm</option><option value="20" selected>20 mm</option><option value="30">30 mm</option><option value="50">50 mm</option></select></span>'
      + '<span class="mq-diam" style="display:none"><select data-m="diam" title="Diâmetro da bola">' + [15, 20, 25, 35, 50, 60, 75, 100].map((d) => '<option' + (d === 50 ? ' selected' : '') + ' value="' + d + '">Ø ' + d + ' mm</option>').join('') + '</select></span><span class="mq-comp" style="display:none"><input type="number" data-m="comp" value="250" min="10" max="300" style="width:64px" title="comprimento (mm)"> mm</span>'
      + '<span class="mq-dim"><input type="number" data-m="w" value="300" min="5" max="900" style="width:64px" title="largura (mm)">×<input type="number" data-m="d" value="200" min="5" max="600" style="width:64px" title="comprimento (mm)"> mm</span> <button data-a="chapa">➕ Pegar</button>' + (F376 ? '<button data-a="exemplos" title="Maquetes montadas ação por ação, com as ferramentas">📖 Exemplos</button>' : '')
      + '<span style="margin-left:8px">Risco: <select data-m="tipo"><option value="corte">✂ corte</option><option value="vinco">📐 vinco</option><option value="curva">🌀 curva</option></select></span>'
      + '<span style="flex:1"></span><button data-a="desfazer" title="Ctrl+Z">↶</button><button data-a="refazer" title="Ctrl+Y">↷</button><button data-a="concluir" class="pri" title="Compila as peças num objeto do mapa">✅ Concluir maquete</button><button data-a="sair" title="Fecha sem gravar">✕ Sair sem salvar</button></div>'
      + '<div class="mq-meio"><div class="mq-ferr">' + FERR.map(([k, ic, t]) => '<button data-f="' + k + '" title="' + esc(t) + '">' + ic + '</button>').join('') + '</div><div class="mq-cv"><canvas tabindex="0"></canvas><div class="mq-rot"></div><div class="mq-dica"></div></div><div class="mq-lado"></div></div>';
    document.body.appendChild(ui); S.cv = ui.querySelector('canvas');
    ui.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { const a = b.dataset.a; if (a === 'chapa') adicionarChapa(); if (a === 'exemplos' && F376) F376.menu(b); if (a === 'desfazer') desfazer(); if (a === 'refazer') refazerAcao(); if (a === 'concluir') concluir(); if (a === 'sair') fechar(); return; } aoPainel(e); });
    ui.addEventListener('change', aoMudar); ui.addEventListener('input', (e) => { if (F376 && e.target.type === 'range') F376.mudar(e.target); }); ['keydown', 'keyup', 'keypress'].forEach((t) => ui.addEventListener(t, (e) => { if (t === 'keydown') aoTecla(e); e.stopPropagation(); }));
    S._tecla = (e) => { if (S.ativo && !(e.target instanceof Node && ui.contains(e.target))) { aoTecla(e); } }; window.addEventListener('keydown', S._tecla, true);
    S.cv.addEventListener('pointerdown', aoBaixar); S.cv.addEventListener('pointermove', aoMover); S.cv.addEventListener('pointerup', aoSoltar); S.cv.addEventListener('dblclick', aoDuplo); S.cv.addEventListener('wheel', aoRoda, { passive: false }); S.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    S.r = new T.WebGLRenderer({ canvas: S.cv, antialias: true, preserveDrawingBuffer: !!opc.preservar }); S.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); S.r.shadowMap.enabled = true; if (T.SRGBColorSpace) S.r.outputColorSpace = T.SRGBColorSpace;
    S.pecas.forEach((pc) => { if (!pc.m) pc.m = new T.Matrix4().toArray(); }); S.pecas.forEach((pc) => { const pai = pc.pai && peca(pc.pai); if (pai && !pc.rel) pc.rel = M(pai).invert().multiply(M(pc)).toArray(); if (pc.pai && !pai) { pc.pai = null; pc.rel = null; } });   /* peças vindas de fora (exemplo) sem matriz relativa */
    montarCena(); refazerTudo(); if (!S.pecas.length && opc.material) { const q = (s) => ui.querySelector(s); q('[data-m=mat]').value = opc.material; if (opc.cor) q('[data-m=cor]').value = opc.cor; atualizarTopo(); adicionarChapa(); S.undo = []; }
    atualizarTopo(); dica(DICA.mover); painel(); if (F376) F376.aoAbrir(opc); laco();
  }
  function laco() {
    if (!S.ativo) return; requestAnimationFrame(laco); if (S.anim.length) passoAnim();
    const w = S.cv.clientWidth, h = S.cv.clientHeight; if (w && h && (S._w !== w || S._h !== h)) { S._w = w; S._h = h; S.r.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); S.sujo = true; }
    if (S.sujo) { S.sujo = false; S.r.render(S.cena, S.cam); }
  }
  function fechar() {
    if (F376) F376.aoFechar(); S.ativo = false; window.removeEventListener('keydown', S._tecla, true);
    try { S.malhas.forEach((g) => g.traverse((x) => { if (x.geometry) x.geometry.dispose(); })); S.r.dispose(); S.r.forceContextLoss && S.r.forceContextLoss(); } catch (e) { /* ignora */ }
    if (S.ui) S.ui.remove(); S.ui = null; S.malhas.clear(); S.anim = []; S.travado = false;
  }
  /** compila e grava no objeto do mapa (novo "maquete366" ou o que estava sendo editado) */
  function concluir() {
    const T = S.T; if (!S.pecas.length) { fechar(); return; }
    const C = G().compilar(T, S.pecas); const o0 = S.objId && (((S.mapa || (window.MapView && MapView._map) || {}).objects) || []).find((x) => x.id === S.objId), dados = { v: 1, modelo: (o0 && o0.tipo === 'maquete366' && o0.modelo) || 'padrao', pecas: copiaPecas(), bbox: C.bbox.map((v) => +v.toFixed(5)), origem: C.origem.map((v) => +v.toFixed(5)) };
    C.partes.forEach((p) => p.geo.dispose());
    const map = S.mapa || (window.MapView && MapView._map), dono = S.dono || window.MapView; if (!map) { toast('Sem mapa aberto.'); return; }
    const patch = { maquete366: dados, largura: Math.max(0.005, dados.bbox[0]), altura: Math.max(0.001, dados.bbox[1]), profundidade: Math.max(0.005, dados.bbox[2]) };
    let o = S.objId && (map.objects || []).find((x) => x.id === S.objId);
    if (o && o.tipo === 'maquete366') { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); Object.assign(o, patch); }
    else { const p0 = S.origem || (o ? { x: o.x + (o.largura || 0.3) / 2 + patch.largura / 2 + 0.05, y: o.y, piso: o.piso } : centroMapa(dono)); o = Mapping.addObject(map, p0.x, p0.y, 'maquete366', Object.assign({ modelo: 'padrao', piso: p0.piso || 0, elevacao: o && typeof o.elevacao === 'number' ? o.elevacao : undefined }, patch)); }
    try { dono && dono._saveMap ? dono._saveMap('✂️ Maquete') : DB.saveMap(map); } catch (e) { /* ignora */ }
    try { const V = window.View3D; if (V && V._engine) { const ob = (V._engine.mapData && (V._engine.mapData.objects || []).find((x) => x.id === o.id)) || o; if (V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(ob); else if (V._engine.rebuildAll) V._engine.rebuildAll(); } } catch (e) { /* ignora */ }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
    fechar(); toast('✅ Maquete gravada: ' + Math.round(patch.largura * 1000) + ' × ' + Math.round(patch.profundidade * 1000) + ' × ' + Math.round(patch.altura * 1000) + ' mm (' + dados.pecas.length + ' peças).', 3200);
    return o;
  }
  function centroMapa(dono) { try { if (dono === window.View3D && View3D._camera) { const c = View3D._camera; return { x: c.x + Math.sin(c.yaw || 0) * 1.2, y: c.z + Math.cos(c.yaw || 0) * 1.2, piso: View3D._pisoAtual || 0 }; } const mv = window.MapView; if (mv && mv._camera) return { x: mv._camera.x || 0, y: mv._camera.y || 0, piso: mv._pisoAtivo || 0 }; } catch (e) { /* ignora */ } return { x: 0, y: 0, piso: 0 }; }

  if (F376) F376.ligar({ S, toast, esc, marcar, peca, M, setM, descendentes, raizDe, apoiar, refazerMalha, atualizarMalhaPose, refazerTudo, selecionar, mirar, mundoDe, animar, suave, animarCorte, noPlanoDa, mostrarRegua, mostrarTransf, posTubo, posCam, painel, dica, rotulo, soltarTudo(e) { if (F376.soltar(e)) return; if (arr) { if (arr.tipo === 'regua') { S.ferrs.regua.visible = S.ferrs.lapis.visible = false; arr = null; } else aoSoltar(e); } } });
  window.MaqueteBancada366 = { S, abrir, fechar, concluir, adicionarChapa, cortar, desfazer, painel, mirar, get ativo() { return S.ativo; } };
})();
