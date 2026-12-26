/* js/portas-macaneta-grade.js — [334ª] PORTAS: tipo de maçaneta (ou nenhuma, com o furo do trinco), acabamento de madeira com cor, e a
 * PORTA DE GRADE na frente de outra porta, no mesmo marco (window.PortasMacanetaGrade334).
 *
 * Pedidos (verbatim, 332ª e 334ª):
 *   • "opções das portas: maçaneta (com ou sem, e tipos), furo do trinco, madeira com cara de madeira [...]" — "Sobre o objeto Porta, deve
 *     ser possível selecionar o tipo de maçaneta usada."
 *   • "porta de grade (já vi a foto: grade escura dentro do marco de madeira, na frente da outra porta)" — "as medidas do marco em que a porta
 *     de grade está dentro, de fora a fora (da uma ponta externa até a outra ponta externa), são 150,5cm de largura e 218,5cm de altura desde
 *     o chão." — "duas portas em um vão (uma de cada lado da parede); detalhe das dobradiças; como é instalada e fixada".
 *
 * MAÇANETA (todas as 19 portas; 3D): el.macaneta334 = 'modelo' (a de cada modelo, padrão) | 'nenhuma' | 'alavanca' (alavanca com roseta) |
 *   'espelho' (alavanca com espelho e furo da chave) | 'bola' | 'puxador' (barra de 30 cm). Trocando, as maçanetas do modelo somem (as
 *   registradas pelo construtor e, nos modelos detalhados, as peças pequenas que saem das faces da folha) e a escolhida entra nas DUAS faces,
 *   a 5,5 cm da borda do trinco (máquina de 55 mm) e a 1 m do chão, presa na folha (abre junto). "Sem maçaneta" + "Furo do trinco": o furo de 54 mm nas duas faces
 *   e o de 22 mm na borda da folha (as medidas comuns de fechadura tubular). Cor própria (el.corMacaneta334; padrão cromado).
 * ACABAMENTO DA FOLHA: el.acabamentoFolha334 = 'modelo' | 'madeira' (veios de madeira tingidos pela cor — "madeira com cara de madeira"
 *   mesmo colorida) | 'lisa' (pintura lisa); cor el.corFolha334 (sem cor: a do modelo). Vale para as peças grandes e opacas da folha.
 * PORTA 19 — DE GRADE (tipo 'grade_dupla'): marco de madeira de 150,5 × 218,5 cm de fora a fora (com a guarnição); na face da frente, a grade
 *   (quadro de tubo 3 × 3 cm, 4 barras verticais e travessas a cada ~22 cm, Ø 1,2 cm, pintura escura), com 3 dobradiças de pino (gonzos)
 *   aparafusadas no marco, fechadura com bola do lado esquerdo; na face de trás, a porta interna (folha lisa clara) com 3 dobradiças.
 *   Cada uma abre sozinha (E / duplo clique na folha; na janela de propriedades, um controle por folha). O vão cortado na parede = o marco.
 * [352ª] "Sobre a porta de grade, mais fotos estão na pasta. O marco pode ser mais largo (dependendo da espessura da parede), cabendo a porta
 *   normal e a porta de grade." — batente com a profundidade da parede (nunca rasa demais para as duas folhas; el.marcoProf352 força uma
 *   medida), grade por fora da parede com os gonzos por fora (el.gradeFora352), grade "barras sobre painel" (el.gradeModelo352 = 'painel'),
 *   cor da porta de dentro (el.corDentro352) e visor oval com vidro e barras (el.visorDentro352); botão "Como nas fotos".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const GRADE = { label: 'Porta 19 — de grade na frente de outra porta, no mesmo marco de madeira (marco 150,5 × 218,5 cm)', color: '#2b2f33', material: 'metal' };
  function registrarTipo() { const D = window.DOOR_TYPES; if (!D) return false; if (!D.grade_dupla) D.grade_dupla = GRADE; return true; }
  const presetGrade = { largura: 1.505, altura: 2.185, alturaPeitoril: 0 };
  const hexNum = (h, d) => { if (typeof h === 'number') return h; const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? parseInt(m[1], 16) : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* [354ª] "No campo 'Cor da folha', ao escolher uma porta (dos 19 tipos), acaba ficando com o campo marrom, mesmo a porta sendo de outra cor. A
     cor que aparece ali deve sempre ser a cor que a folha da porta realmente tem." — sem cor escolhida o campo mostrava '#8a5a34' fixo. Agora:
     a Cor da folha escolhida › a "Cor" (colorRGB) › a cor do modelo (DOOR_TYPES). */
  function corFolhaReal354(d) {
    if (d.corFolha334) return d.corFolha334;
    if (Array.isArray(d.colorRGB) && d.colorRGB.length >= 3) return '#' + d.colorRGB.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(+v || 0))).toString(16).padStart(2, '0')).join('');
    const t = window.DOOR_TYPES && DOOR_TYPES[d.tipo]; return (t && /^#[0-9a-f]{6}$/i.test(t.color || '')) ? t.color : '#8a5a34';
  }
  function texMadeira(T) {
    if (texMadeira._t) return texMadeira._t;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = '#d9c3a8'; g.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 90; i++) { const x = Math.random() * 128, w = 0.6 + Math.random() * 2.6, a = 0.07 + Math.random() * 0.22; g.strokeStyle = 'rgba(70,40,18,' + a + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 16) g.lineTo(x + Math.sin(y / 41 + i) * 2.4, y); g.stroke(); }
    for (let i = 0; i < 4; i++) { const cx = Math.random() * 128, cy = Math.random() * 512; g.strokeStyle = 'rgba(60,32,14,.22)'; for (let r = 2; r < 11; r += 2) { g.beginPath(); g.ellipse(cx, cy, r * 0.6, r * 2, 0, 0, Math.PI * 2); g.stroke(); } }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; texMadeira._t = t; return t;
  }
  function posBase(engine, el, mapData) {
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8);
    return { pos, baseY: (+el.alturaPeitoril || 0) + pisoY + (+el.elevacaoBase || 0), esp: Math.max(0.05, (parede && +parede.espessura) || 0.15), rotY: window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0) };
  }

  /* ─────────── caixas no referencial da folha ─────────── */
  function caixasNaFolha(T, folha) {
    folha.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(folha.matrixWorld).invert(), M = new T.Matrix4(), out = [];
    folha.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.mac334) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); out.push({ m, bb: m.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)) }); });
    return out;
  }

  /* ─────────── maçanetas ─────────── */
  function montarMacaneta(engine, el, folha, rt, baseYPorta, idxFolha) {
    /* [361ª] por folha e por lado: el.macanetas361[i] = { frente, tras, roseta } (vazio = a escolha geral, el.macaneta334). Tipos novos em
       js/macanetas-361.js (Macanetas361.montar). */
    const cf361 = (Array.isArray(el.macanetas361) && el.macanetas361[idxFolha || 0]) || {}, M361 = window.Macanetas361;
    const geral = (el.semMacaneta341 ? (/^(concha|alca|puxador)$/.test(el.macaneta334 || '') ? el.macaneta334 : 'nenhuma') : el.macaneta334) || 'modelo';
    const tipoLado = { 1: cf361.frente || geral, '-1': cf361.tras || geral };
    const T = engine.THREE; let tipo = geral;
    /* [375ª F] fechadura de cada folha (js/fechadura-folha-375.js); a maçaneta do modelo é uma peça própria e some quando outra é escolhida */
    const m375 = window.FechaduraFolha375 ? FechaduraFolha375.modo(el, idxFolha || 0) : '', doModelo = () => { let n = 0; folha.traverse((x) => { if (x.userData && x.userData.macModelo375) n++; }); return n; };
    const tira375 = () => { const l = []; folha.traverse((x) => { if (x.userData && x.userData.macModelo375) l.push(x); }); if (!idxFolha) (engine._group.children || []).forEach((x) => { if (x.userData && x.userData.macModelo375 && x.userData.pick && x.userData.pick.id === el.id) l.push(x); }); l.forEach((x) => { x.parent.remove(x); }); };
    if (m375 === 'lisa' || m375 === 'vazia' || m375 === 'sotrinco') { tipoLado[1] = tipoLado['-1'] = tipo = 'nenhuma'; }
    else if (m375 === 'espelho') { tipoLado[1] = tipoLado['-1'] = tipo = 'so-espelho375'; }
    else if (m375 === 'completa') { [1, -1].forEach((k) => { if (tipoLado[k] === 'nenhuma' || (tipoLado[k] === 'modelo' && idxFolha && !doModelo())) tipoLado[k] = 'alavanca'; }); if (tipoLado[1] !== 'modelo') tipo = tipoLado[1]; }
    if (tipoLado[1] !== 'modelo' || tipoLado['-1'] !== 'modelo') { if (tipo === 'modelo') tipo = 'alavanca'; } else if (!cf361.roseta) tipo = 'modelo';   /* [359ª] sem maçaneta, um puxador (concha, alça ou barra) pode ficar no lugar */ if (tipo === 'modelo' || !folha) return;   /* [341ª] "Sobre as portas ficarem sem a maçaneta e sem o trinco (deve haver as duas opções separadamente)" */
    const cx = caixasNaFolha(T, folha); if (!cx.length) return;
    const tot = new T.Box3(); cx.forEach((c) => tot.union(c.bb));
    const painel = cx.reduce((a, c) => { const s = c.bb.getSize(new T.Vector3()); const ar = s.x * s.y; return ar > a.ar ? { ar, c } : a; }, { ar: 0, c: null }).c; if (!painel) return;
    const pz0 = painel.bb.min.z, pz1 = painel.bb.max.z;
    /* tira as maçanetas do modelo: as registradas e as peças pequenas que saem das faces da folha */
    tira375(); (rt && rt.manetaMesh ? [].concat(rt.manetaMesh) : []).forEach((m) => { if (m) m.visible = false; });
    cx.forEach(({ m, bb }) => { const s = bb.getSize(new T.Vector3()); if (s.x < 0.35 && s.y < 0.45 && (bb.min.z >= pz1 - 0.003 || bb.max.z <= pz0 + 0.003)) m.visible = false; });
    /* lado do trinco: a ponta da folha mais longe da dobradiça */
    /* [359ª] "na porta 16, ao colocar uma maçaneta 'Alavanca com roseta', o maçaneta ficou para fora da folha da porta. Verifique se isso está se
       passando com as demais portas." — a borda vinha da caixa de TODAS as peças da folha; nas portas com peças que passam da folha (trancas
       que entram no batente — Porta 16 —, perfis do batente que giram junto — Portas 11, 12, 15) a borda ficava além da folha. Agora vale o
       painel principal (a maior peça) — conferido nas 25 portas. */
    const fb = painel.bb, W = fb.max.x - fb.min.x, centrada = Math.abs(Math.abs(fb.min.x) - Math.abs(fb.max.x)) < 0.05 * W;
    const hinge = centrada ? (el.abertura === 'esquerda' ? -1 : 1) * (idxFolha ? -1 : 1) : (Math.abs(fb.min.x) < Math.abs(fb.max.x) ? -1 : 1);   /* [375ª F] a 2ª folha tem a dobradiça do outro lado */
    const xBorda = hinge > 0 ? fb.min.x : fb.max.x, sTr = -hinge, xH = xBorda - sTr * 0.055;   /* sTr = sentido do trinco; "máquina" de 55 mm (distância da borda ao eixo, a mais comum nas fechaduras daqui) */
    const pW = folha.localToWorld(new T.Vector3(0, 0, 0)); const yH = folha.worldToLocal(new T.Vector3(pW.x, baseYPorta + 1.0, pW.z)).y;
    const wf = engine.mode === 'wireframe', cor = hexNum(el.corMacaneta334, 0xc9cdd2);
    const mat = wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: cor, roughness: 0.28, metalness: 0.85 });
    const escuro = wf ? mat : new T.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9, metalness: 0 });
    let tipoAtual363 = '';   /* [363ª D] as peças que giram (alavancas/bolas) ganham o pivô para a animação de abrir/fechar (objetos-363d.js) */
    const add = (geo, m, x, y, z, rx, ry, rz) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); if (rx) k.rotation.x = rx; if (ry) k.rotation.y = ry; if (rz) k.rotation.z = rz; k.userData.mac334 = true; if (/alavanca|bola|porcelana|cristal|cilindrica|banheiro|digital|espelho/.test(tipoAtual363)) k.userData.piv363 = { x: xH, y: yH, za: pz0, zb: pz1, giro: /bola|porcelana|cristal|cilindrica/.test(tipoAtual363) ? 'bola' : 'alavanca' }; if (folha.userData && folha.userData.pick) k.userData.pick = folha.userData.pick; folha.add(k); return k; };
    [1, -1].forEach((sz) => {
      const z0 = sz > 0 ? pz1 : pz0, Z = (d) => z0 + sz * d;
      let tipo = tipoLado[sz] === 'modelo' ? 'alavanca' : tipoLado[sz];   /* [361ª] cada lado com o seu tipo */
      tipoAtual363 = tipo;
      if (tipo === 'so-espelho375') { tipoAtual363 = ''; add(new T.BoxGeometry(0.05, 0.21, 0.006), mat, xH, yH - 0.06, Z(0.003)); add(new T.CylinderGeometry(0.0095, 0.0095, 0.002, 16), escuro, xH, yH, Z(0.0065), Math.PI / 2); add(new T.BoxGeometry(0.008, 0.02, 0.002), escuro, xH, yH - 0.13, Z(0.0065)); add(new T.CylinderGeometry(0.006, 0.006, 0.003, 10), escuro, xH, yH - 0.117, Z(0.0065), Math.PI / 2); return; }
      if (M361 && M361.montar(T, add, tipo, { xH, yH, Z, sz, hinge, sTr, mat, escuro, roseta: cf361.roseta || el.roseta361 || 'redonda', el })) return;
      if (M361 && tipo !== 'nenhuma' && tipo !== 'puxador' && tipo !== 'concha' && tipo !== 'alca' && tipo !== 'cilindrica' && tipo !== 'espelho' && (cf361.roseta || el.roseta361) && (cf361.roseta || el.roseta361) !== 'redonda') { M361.roseta(T, add, cf361.roseta || el.roseta361, { xH, yH, Z, mat, escuro }); if (tipo === 'bola') { add(new T.CylinderGeometry(0.009, 0.011, 0.04, 12), mat, xH, yH, Z(0.028), Math.PI / 2); add(new T.SphereGeometry(0.029, 18, 12), mat, xH, yH, Z(0.068)); return; } add(new T.CylinderGeometry(0.009, 0.009, 0.05, 12), mat, xH, yH, Z(0.03), Math.PI / 2); add(new T.BoxGeometry(0.125, 0.018, 0.014), mat, xH + hinge * 0.06, yH, Z(0.058)); return; }
      if (tipo === 'nenhuma') { if (el.furoTrinco334 && !window.PortasFuros341) add(new T.CylinderGeometry(0.027, 0.027, 0.003, 20), escuro, xH, yH, Z(0.0005), Math.PI / 2); return; }
      if (tipo === 'puxador') { add(new T.CylinderGeometry(0.0125, 0.0125, 0.30, 14), mat, xH, yH, Z(0.05)); [0.12, -0.12].forEach((dy) => add(new T.CylinderGeometry(0.008, 0.008, 0.05, 10), mat, xH, yH + dy, Z(0.025), Math.PI / 2)); return; }
      if (tipo === 'espelho') { add(new T.BoxGeometry(0.05, 0.21, 0.006), mat, xH, yH - 0.06, Z(0.003)); add(new T.BoxGeometry(0.008, 0.02, 0.002), escuro, xH, yH - 0.13, Z(0.0065)); add(new T.CylinderGeometry(0.006, 0.006, 0.003, 10), escuro, xH, yH - 0.117, Z(0.0065), Math.PI / 2); }
      else if (tipo !== 'cilindrica') add(new T.CylinderGeometry(0.026, 0.026, 0.008, 20), mat, xH, yH, Z(0.004), Math.PI / 2);   /* roseta */
      /* [354ª] "deve ter uma maçaneta cilíndrica. Pesquise o formato e as medidas." — fechadura cilíndrica (tubular de botão): roseta Ø 64 × 8 mm
         (no lugar da roseta comum de Ø 52), pescoço Ø 24 mm, botão cilíndrico Ø 54 × 34 mm com a face de frente chanfrada; na face de fora (a da frente), o
         cilindro da chave (Ø 13 mm, com a fenda) no centro do botão; na de dentro, o botão de tranca (pino de 14 × 4 mm). Projeção total ≈ 62 mm. */
      if (tipo === 'cilindrica') {
        add(new T.CylinderGeometry(0.032, 0.032, 0.008, 28), mat, xH, yH, Z(0.004), Math.PI / 2);
        add(new T.CylinderGeometry(0.012, 0.014, 0.022, 16), mat, xH, yH, Z(0.019), Math.PI / 2);
        add(new T.CylinderGeometry(0.027, 0.027, 0.03, 28), mat, xH, yH, Z(0.045), Math.PI / 2);
        add(new T.CylinderGeometry(0.0245, 0.027, 0.004, 28), mat, xH, yH, Z(0.062), Math.PI / 2);
        if (sz > 0) { add(new T.CylinderGeometry(0.0065, 0.0065, 0.002, 14), escuro, xH, yH, Z(0.0645), Math.PI / 2); add(new T.BoxGeometry(0.0018, 0.008, 0.001), mat, xH, yH, Z(0.0657)); }
        else add(new T.BoxGeometry(0.014, 0.004, 0.004), mat, xH, yH, Z(0.066));
        return;
      }
      /* [359ª] "Sobre a porta 9, ao deixar 'Sem maçaneta' [...] Deve ter um outro pulador para colocar como maçaneta. Pesquise e implemente." —
         PUXADOR CONCHA DE EMBUTIR (o de portas de correr e de portas sem fechadura: concha oval de 12 × 4,5 cm, 1 cm de fundo, aba de 4 mm, rente à
         face) e PUXADOR ALÇA (puxa e empurra: alça em "C" de tubo Ø 12 mm, 20 cm entre furos, 4 cm de afastamento) */
      if (tipo === 'concha') {
        const ab = new T.Mesh(new T.CylinderGeometry(0.0225, 0.0225, 0.004, 24), mat); ab.scale.set(1, 1, 2.67); ab.rotation.x = Math.PI / 2; ab.position.set(xH + hinge * 0.01, yH, Z(0.001)); ab.userData.mac334 = true; if (folha.userData && folha.userData.pick) ab.userData.pick = folha.userData.pick; folha.add(ab);
        const fu = new T.Mesh(new T.CylinderGeometry(0.0185, 0.0185, 0.0025, 24), escuro); fu.scale.set(1, 1, 2.6); fu.rotation.x = Math.PI / 2; fu.position.set(xH + hinge * 0.01, yH, Z(0.0032)); fu.userData.mac334 = true; if (folha.userData && folha.userData.pick) fu.userData.pick = folha.userData.pick; folha.add(fu);
        return;
      }
      if (tipo === 'alca') {
        const af = 0.04, L = 0.20, r = 0.006;
        add(new T.CylinderGeometry(r, r, L, 14), mat, xH, yH, Z(af));
        [L / 2, -L / 2].forEach((dy) => { add(new T.CylinderGeometry(r, r, af, 12), mat, xH, yH + dy, Z(af / 2), Math.PI / 2); add(new T.CylinderGeometry(0.011, 0.011, 0.004, 14), mat, xH, yH + dy, Z(0.002), Math.PI / 2); add(new T.SphereGeometry(r, 10, 8), mat, xH, yH + dy, Z(af)); });
        return;
      }
      if (tipo === 'bola') { add(new T.CylinderGeometry(0.009, 0.011, 0.04, 12), mat, xH, yH, Z(0.028), Math.PI / 2); add(new T.SphereGeometry(0.029, 18, 12), mat, xH, yH, Z(0.068)); return; }
      /* alavanca: pescoço + braço apontando para a dobradiça */
      add(new T.CylinderGeometry(0.009, 0.009, 0.05, 12), mat, xH, yH, Z(0.03), Math.PI / 2);
      add(new T.BoxGeometry(0.125, 0.018, 0.014), mat, xH + hinge * 0.06, yH, Z(0.058));
    });
    if (tipo === 'nenhuma' && el.furoTrinco334 && !window.PortasFuros341) add(new T.CylinderGeometry(0.011, 0.011, 0.003, 14), escuro, xBorda + sTr * 0.001, yH, (pz0 + pz1) / 2, 0, 0, Math.PI / 2);   /* furo na borda da folha */
  }

  /* ─────────── acabamento da folha ─────────── */
  function aplicarAcabamento(engine, el, folha) {
    const ac = el.acabamentoFolha334 || 'modelo'; if (ac === 'modelo' && !el.corFolha334) return; if (!folha || engine.mode === 'wireframe') return;
    const T = engine.THREE, cor = el.corFolha334 ? hexNum(el.corFolha334, null) : null, feitos = new Map();
    caixasNaFolha(T, folha).forEach(({ m, bb }) => {
      const s = bb.getSize(new T.Vector3()); if (s.x < 0.25 || s.y < 0.25) return;
      const mt = m.material; if (!mt || Array.isArray(mt) || mt.transparent || (mt.opacity != null && mt.opacity < 1) || !mt.color) return;
      let nm = feitos.get(mt); if (!nm) { nm = mt.clone(); if (cor != null) nm.color.setHex(cor); if (ac === 'madeira') { nm.map = texMadeira(T); if (nm.metalness != null) { nm.metalness = 0; nm.roughness = 0.6; } } else if (ac === 'lisa') { nm.map = null; } nm.needsUpdate = true; feitos.set(mt, nm); }
      m.material = nm;
    });
  }

  /* ─────────── porta de grade (19) ─────────── */
  /* folha 0 = grade (el.folhas334[0]); folha 1 = porta de dentro — segue anguloAbertura / Aberta (o script de sempre do duplo clique e a
     caixa "Aberta" mexem nela) */
  function alvoFolha(el, i) {
    if (i === 1) { const a = (el.anguloAbertura != null && el.anguloAbertura !== '') ? +el.anguloAbertura : (el.aberta ? 90 : (Array.isArray(el.folhas334) && el.folhas334[1] != null ? +el.folhas334[1] * 90 : 0)); return cl(a / 90, 0, 1); }
    const v = Array.isArray(el.folhas334) ? el.folhas334[0] : null; return v != null ? cl(+v || 0, 0, 1) : (el.aberta && (el.anguloAbertura == null || el.anguloAbertura === '') ? 1 : 0);
  }
  /* [341ª] "'Porta 19': duas portas em um marco, as duas escolhíveis" — as duas folhas do marco podem ser trocadas por folhas de outros modelos
     do catálogo. A folha escolhida é montada pelo próprio motor (uma porta-fantasma solta no mesmo lugar), tirada de lá e encaixada no marco da
     Porta 19, ajustada ao vão (largura × altura do painel principal). */
  const FOLHAS341 = [['grade', 'Grade de ferro'], ['lisa', 'Lisa clara (de sempre)'], ['padrao', 'Padrão'], ['madeira', 'Madeira'], ['metal', 'Metal'], ['azul_visor_ret', 'Azul com visor retangular (Porta 8)'], ['azul_visor_oval', 'Azul com visor oval (Porta 9)'], ['azul_lisa', 'Azul lisa (Porta 18)'], ['preta_lambri', 'Aço preto com lambri (Porta 11)'], ['div_giro', 'Divisória de giro (Porta 12)'], ['nenhuma', 'Nenhuma (vão livre)']];
  function folhaDeModelo(engine, el, mapData, tipo, lW, lH, lado, gp, alvoZ) {
    const T = engine.THREE, DT = window.DOOR_TYPES; if (!DT || !DT[tipo] || !engine._group) return null;
    const { pos, baseY } = posBase(engine, el, mapData), antes = engine._group.children.length;
    const proxy = { id: el.id + '__f341_' + tipo + '_' + lado, tipo, largura: lW + 0.08, altura: lH + 0.04, x: pos.x, y: pos.y, angulo: pos.angulo || 0, parentWallId: null, piso: 0, alturaPeitoril: baseY, elevacaoBase: 0, abertura: lado, aberta: false, anguloAbertura: 0, components: [], macaneta334: el['macaneta' + (lado === 'esquerda' ? 'Dentro' : 'Frente') + '341'] || null };
    let rt = null; try { engine._buildDoorOrWindowMesh(proxy, 'porta', mapData); rt = engine._doorRuntime && engine._doorRuntime.get(proxy.id); } catch (e) { console.warn('[Porta 19 folha]', e); }
    const novos = engine._group.children.slice(antes), folha = rt && rt.leafMesh;
    const limpar = () => { const set = new Set(); novos.forEach((n) => { if (n.parent === engine._group) engine._group.remove(n); n.traverse((x) => set.add(x)); });
      engine._pickMeshes = (engine._pickMeshes || []).filter((m) => !(m.userData && m.userData.pick && m.userData.pick.id === proxy.id) && !set.has(m));
      engine.pickables = (engine.pickables || []).filter((p) => !(p && p.id === proxy.id)); try { engine._doorRuntime.delete(proxy.id); } catch (e) { /* ignora */ } };
    if (!folha) { limpar(); return null; }
    engine._group.updateWorldMatrix(true, true); gp.updateWorldMatrix(true, false);
    const caixa = new T.Group(); gp.add(caixa); caixa.updateWorldMatrix(true, false); caixa.attach(folha); limpar();
    folha.traverse((m) => { if (m.userData) { delete m.userData.pick; delete m.userData.furos341; } });
    /* painel principal (maior área) → ajusta ao vão: x de 0 a ±lW (dobradiça no 0), y de 0 a lH, z no lugar da folha */
    caixa.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(caixa.matrixWorld).invert(), M = new T.Matrix4(), uni = new T.Box3(); let best = null;
    folha.traverse((m) => { if (!m.isMesh || !m.geometry || !m.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)), sz = bb.getSize(new T.Vector3()); if (sz.x < 0.35 && sz.y < 0.45) return; uni.union(bb); if (!best || sz.x * sz.y > best.a) best = { a: sz.x * sz.y, bb }; });
    if (!best) { gp.remove(caixa); return null; }
    const b = new T.Box3(new T.Vector3(uni.min.x, uni.min.y, best.bb.min.z), new T.Vector3(uni.max.x, uni.max.y, best.bb.max.z)),   /* contorno da folha sem maçanetas/dobradiças; espessura do painel principal */ sx = lW / Math.max(0.05, b.max.x - b.min.x), sy = lH / Math.max(0.05, b.max.y - b.min.y), dir = lado === 'esquerda' ? 1 : -1;
    caixa.scale.set(sx, sy, 1);
    caixa.position.set(dir > 0 ? -b.min.x * sx : -b.max.x * sx, -b.min.y * sy, alvoZ - (b.min.z + b.max.z) / 2);
    return caixa;
  }
  function construirGrade(engine, el, mapData) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', { pos, baseY, esp: espParede, rotY } = posBase(engine, el, mapData);
    /* [352ª] "o marco pode ser mais largo (dependendo da espessura da parede), cabendo a porta normal e a porta de grade" — o batente
     *  acompanha a parede (como antes), mas nunca fica mais raso do que o necessário para as duas folhas girarem sem se tocar (3 cm da grade
     *  + 3,5 cm da porta + folgas = 13 cm; com a grade POR FORA, só a porta: 6 cm) e pode ser pedido maior (el.marcoProf352, m) — em parede
     *  fina o marco sobra para os dois lados, como o de alvenaria grossa das fotos. */
    const espMin352 = el.gradeFora352 ? 0.06 : 0.13, esp = Math.max(espParede, espMin352, Math.min(0.6, +el.marcoProf352 || 0));
    const W = Math.max(0.6, +el.largura || 1.505), H = Math.max(1.2, +el.altura || 2.185);
    const M = (cor, o) => wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.6, metalness: 0.1 }, o || {}));
    const mad = wf ? M(0) : new T.MeshPhongMaterial({ color: hexNum(el.corMarco334, 0x5a3420), map: texMadeira(T), shininess: 25, specular: 0x221810 });
    const ferro = M(hexNum(el.corGrade334, 0x2b2f33), { roughness: 0.55, metalness: 0.45 }), clara = M(0xc9ccd0, { roughness: 0.5, metalness: 0.25 }), cromo = M(0xc9cdd2, { roughness: 0.28, metalness: 0.85 });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const cx = (pai, w, h, d, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d)), m); k.position.set(x, y, z); pai.add(k); return k; };
    const ci = (pai, r, h, x, y, z, m, rx) => { const k = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), m); k.position.set(x, y, z); if (rx) k.rotation.x = rx; pai.add(k); return k; };
    /* marco: guarnição de 5 cm nas duas faces + batente (2 cm de espessura, forrando o vão) com o rebaixo */
    const g = 0.05, ej = 0.025, vW = W - 2 * g, vH = H - g;   /* vão livre */
    [-1, 1].forEach((sz) => { const z = sz * (esp / 2 + 0.006); cx(raiz, W, g, 0.012, 0, H - g / 2, z, mad); cx(raiz, g, H - g, 0.012, -W / 2 + g / 2, (H - g) / 2, z, mad); cx(raiz, g, H - g, 0.012, W / 2 - g / 2, (H - g) / 2, z, mad); });
    cx(raiz, vW, ej, esp, 0, H - g + ej / 2 - ej, 0, mad); cx(raiz, ej, vH, esp, -vW / 2 + ej / 2, vH / 2, 0, mad); cx(raiz, ej, vH, esp, vW / 2 - ej / 2, vH / 2, 0, mad);
    const lW = vW - 2 * ej - 0.006, lH = vH - ej - 0.01, folhas = [];
    engine._group.add(raiz);   /* [341ª] já no grupo: as folhas de outros modelos são encaixadas pela posição no mundo */
    const fFr = el.folhaFrente341 || 'grade', fDe = el.folhaDentro341 || 'lisa';
    /* GRADE (face da frente, +z): dobradiças à direita, abre para fora */
    if (fFr !== 'grade') { if (fFr !== 'nenhuma') { const gp = new T.Group(); gp.position.set(vW / 2 - ej, 0.008, esp / 2 - 0.02); raiz.add(gp); if (folhaDeModelo(engine, el, mapData, fFr, lW, lH, 'direita', gp, -0.0175)) folhas.push({ grupo: gp, sinal: -1, max: 100 * Math.PI / 180, nome: 'Folha da frente', idx: 0 }); else raiz.remove(gp); } }
    else { const fora = !!el.gradeFora352, gp = new T.Group(); raiz.add(gp);
      /* [352ª] grade POR FORA (fotos: chumbada na face de fora da parede, dobradiças por fora): cobre o marco inteiro, gira nos gonzos além da guarnição */
      if (fora) gp.position.set(W / 2 + 0.004, 0.004, esp / 2 + 0.012 + 0.017); else gp.position.set(vW / 2 - ej, 0.008, esp / 2 - 0.02);
      const lWg = fora ? W - 0.004 : lW, lHg = fora ? H - 0.006 : lH;
      const t = 0.03, x0 = -lWg;
      { const lW = lWg, lH = lHg;   /* [352ª] medidas da grade (iguais às de antes quando por dentro) */ cx(gp, lW, t, t, x0 + lW / 2, lH - t / 2, 0, ferro); cx(gp, lW, t, t, x0 + lW / 2, t / 2, 0, ferro); cx(gp, t, lH, t, x0 + t / 2, lH / 2, 0, ferro); cx(gp, t, lH, t, -t / 2, lH / 2, 0, ferro);
      for (let i = 1; i <= 4; i++) cx(gp, 0.012, lH - 2 * t, 0.012, x0 + i * lW / 5, lH / 2, 0, ferro);
      const nH = Math.max(3, Math.round((lH - 2 * t) / 0.22)); for (let i = 1; i < nH; i++) cx(gp, lW - 2 * t, 0.012, 0.012, x0 + lW / 2, t + i * (lH - 2 * t) / nH, 0, ferro);
      /* fechadura de sobrepor com bola, do lado esquerdo */
      cx(gp, 0.09, 0.14, 0.03, x0 + 0.06, 1.0, -0.025, ferro); ci(gp, 0.026, 0.05, x0 + 0.05, 1.0, 0.035, cromo, Math.PI / 2);
      /* [352ª] modelo "barras sobre painel" (variante das fotos): chapa lisa de 2 mm na metade de baixo, atrás das barras */
      if (el.gradeModelo352 === 'painel') cx(gp, lW - 2 * t, lH * 0.45 - t, 0.002, x0 + lW / 2, t + (lH * 0.45 - t) / 2, -0.007, ferro);
      if (fora) [0.25, lH / 2, lH - 0.25].forEach((y) => { ci(raiz, 0.009, 0.06, W / 2 + 0.01, y + 0.04, esp / 2 + 0.029, ferro); ci(gp, 0.009, 0.06, 0.006, y - 0.04, 0, ferro); cx(raiz, 0.05, 0.016, 0.03, W / 2 + 0.03, y + 0.04, esp / 2 + 0.015, ferro); });   /* gonzos chumbados na parede, por fora */
      else [0.25, lH / 2, lH - 0.25].forEach((y) => { ci(raiz, 0.009, 0.06, vW / 2 - ej + 0.006, y + 0.04, esp / 2 - 0.02, ferro); ci(gp, 0.009, 0.06, 0.006, y - 0.04, 0, ferro); cx(raiz, 0.004, 0.08, 0.05, vW / 2 - ej + 0.002, y, esp / 2 - 0.045, ferro); });   /* gonzos: pino no marco, olhal na grade, chapa parafusada */
      }
      folhas.push({ grupo: gp, sinal: -1, max: 100 * Math.PI / 180, nome: 'Grade (da frente)', idx: 0 }); }
    /* PORTA INTERNA (face de trás, −z): dobradiças à esquerda, abre para dentro (−z) */
    if (fDe !== 'lisa') { if (fDe !== 'nenhuma') { const gp = new T.Group(); gp.position.set(-vW / 2 + ej, 0.008, -esp / 2 + 0.02); raiz.add(gp); if (folhaDeModelo(engine, el, mapData, fDe === 'grade' ? 'padrao' : fDe, lW, lH, 'esquerda', gp, -0.0175)) folhas.push({ grupo: gp, sinal: 1, max: 90 * Math.PI / 180, nome: 'Porta de dentro', idx: 1 }); else raiz.remove(gp); } }
    else { const gp = new T.Group(); gp.position.set(-vW / 2 + ej, 0.008, -esp / 2 + 0.02); raiz.add(gp);
      /* [352ª] cor própria da porta de dentro (fotos: verde-água) e visor oval com vidro aramado (variante das fotos) */
      const cD = el.corDentro352 ? M(hexNum(el.corDentro352, 0xc9ccd0), { roughness: 0.45, metalness: 0.3 }) : clara;
      if (el.visorDentro352 && !wf) {
        const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(lW, 0); sh.lineTo(lW, lH); sh.lineTo(0, lH); sh.closePath();
        const ov = new T.Path(), rx = Math.min(0.14, lW * 0.2), ry = 0.23, yv = Math.min(lH - 0.3, 1.5); ov.absellipse(lW / 2, yv, rx, ry, 0, Math.PI * 2, false, 0); sh.holes.push(ov);
        const geo = new T.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false, curveSegments: 28 }); const k = new T.Mesh(geo, cD); k.position.set(0, 0, -0.035); gp.add(k);
        const vid = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshStandardMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.35, roughness: 0.08, depthWrite: false, side: T.DoubleSide })); vid.scale.set(rx, ry, 1); vid.position.set(lW / 2, yv, -0.0175); gp.add(vid);
        const aro = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 36), M(0x2b2f33, { metalness: 0.5, roughness: 0.4 })); aro.scale.set(rx + 0.006, ry + 0.006, 1); [0.002, -0.037].forEach((z) => { const a = aro.clone(); a.position.set(lW / 2, yv, z); gp.add(a); });
        [-1, 0, 1].forEach((i) => cx(gp, 0.01, ry * 2, 0.01, lW / 2 + i * rx * 0.5, yv, 0.008, M(0x2b2f33, { metalness: 0.5, roughness: 0.4 })));   /* barras na frente do visor */
        cx(gp, lW - 0.12, lH * 0.42, 0.004, lW / 2, lH * 0.27, 0.002, cD);
      } else { cx(gp, lW, lH, 0.035, lW / 2, lH / 2, -0.0175, cD); cx(gp, lW - 0.12, lH * 0.42, 0.004, lW / 2, lH * 0.72, 0.002, cD); cx(gp, lW - 0.12, lH * 0.42, 0.004, lW / 2, lH * 0.27, 0.002, cD); }
      [1, -1].forEach((sz) => { const zz = sz > 0 ? 0.008 : -0.043; ci(gp, 0.026, 0.008, lW - 0.06, 1.0, zz, cromo, Math.PI / 2); cx(gp, 0.12, 0.018, 0.014, lW - 0.12, 1.0, zz + sz * 0.05, cromo); });
      [0.25, lH / 2, lH - 0.25].forEach((y) => ci(gp, 0.008, 0.1, -0.002, y, -0.035, cromo));
      folhas.push({ grupo: gp, sinal: 1, max: 90 * Math.PI / 180, nome: 'Porta de dentro', idx: 1 }); }
    raiz.userData.abertura331 = { kind: 'porta', id: el.id };
    const half = { x: W / 2, y: H / 2, z: esp / 2 + 0.02 }, pp = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pick = { id: el.id, type: 'porta', ref: el, pos: pp, center: pp, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pick); raiz.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    folhas.forEach((f) => { const i = f.idx; f.grupo.traverse((m) => { if (m.isMesh) m.userData.folhaPorta334 = { id: el.id, i, nome: f.nome }; }); });
    if (!engine._gr334) engine._gr334 = new Map(); const ant = engine._estudio3d ? null : engine._gr334.get(el.id);   /* no estúdio (galeria/prévias) a folha nasce no estado pedido */
    const r = { el, raiz, folhas }; folhas.forEach((f) => { const i = f.idx, fa = ant && ant.folhas.find((x) => x.idx === i); f.f = fa ? fa.f : alvoFolha(el, i); f.grupo.rotation.y = f.sinal * f.max * f.f; });
    engine._gr334.set(el.id, r);
  }
  function animar(engine, dt) {
    const R = engine._gr334; if (!R || !R.size) return; const passo = 0.8 * Math.max(0, Math.min(0.1, dt || 0.016));
    R.forEach((r, id) => { if (!r.raiz.parent) { R.delete(id); return; } r.folhas.forEach((f) => { const i = f.idx; const a = alvoFolha(r.el, i), d = a - f.f; if (Math.abs(d) < 1e-4) return; f.f += Math.sign(d) * Math.min(Math.abs(d), passo); f.grupo.rotation.y = f.sinal * f.max * f.f; }); });
  }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); }); return [...out]; }
  function definir(id, i, v) { copias(id).forEach((d) => { const a = [alvoFolha(d, 0), alvoFolha(d, 1)]; if (i == null) a.fill(v); else a[i] = v; d.folhas334 = a; d.aberta = false; d.anguloAbertura = Math.round(a[1] * 90); }); }

  /* ─────────── gancho no motor ─────────── */
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh) return false; if (E.prototype._mg334) return true; E.prototype._mg334 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'porta' || !el || !mapData) return b0.apply(this, arguments);
      if (el.tipo === 'grade_dupla') { const antes = this._group ? this._group.children.length : 0; try { construirGrade(this, el, mapData); try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ } return; } catch (e) { console.warn('[Porta de grade]', e); } }
      const r = b0.apply(this, arguments);
      try {
        const rt = this._doorRuntime && this._doorRuntime.get(el.id), folha = rt && rt.leafMesh; if (!folha) return r;
        const { baseY } = posBase(this, el, mapData);
        aplicarAcabamento(this, el, folha); if (rt.folha2) aplicarAcabamento(this, el, rt.folha2);
        montarMacaneta(this, el, folha, rt, baseY, 0);
        const FF = window.FechaduraFolha375, f2 = FF ? FF.folha2(rt) : (rt.folha2 && (rt.folha2.mesh || rt.folha2));   /* [375ª F] vale para a 2ª folha de todas as portas */
        if (f2 && ((Array.isArray(el.macanetas361) && el.macanetas361[1]) || (FF && FF.modo(el, 1)))) { try { if (f2 && f2.isObject3D) montarMacaneta(this, el, f2, null, baseY, 1); } catch (e) { console.warn('[Maçaneta 361] folha 2', e); } }   /* [361ª] cada folha com a sua */
        if (window.PortasFuros341) { try { PortasFuros341.aplicar(this, el, folha, rt, baseY, FF && FF.furos(el, 0)); if (f2 && FF && FF.modo(el, 1)) PortasFuros341.aplicar(this, el, f2, null, baseY, FF.furos(el, 1), true); } catch (e) { console.warn('[Furos 341]', e); } }   /* [341ª] "a abertura feita na madeira por dentro e os dois furos [...] devem ser modelados e existir de verdade" */
      } catch (e) { console.warn('[Maçaneta 334]', e); }
      return r;
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0 ? a0.call(this, dt) : undefined; try { animar(this, dt); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  function instalarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._mg334) return true; I._mg334 = true;
    I.registrar({ id: 'porta-grade-334', prioridade: 25, alvo(m, view) {
      const f = m.malha && m.malha.userData.folhaPorta334; if (!f) return null; const pk = m.malha.userData.pick, el = pk && pk.ref; if (!el) return null;
      const ab = alvoFolha(el, f.i) > 0.5; return { rotulo: (ab ? 'fechar' : 'abrir') + ' — ' + f.nome, executar: () => { definir(el.id, f.i, ab ? 0 : 1); try { if (window.DB && view && view._map) DB.saveMap(view._map); } catch (e) { /* ignora */ } } };
    } });
    return true;
  }

  /* ─────────── janela de propriedades da Porta ─────────── */
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s)) : String(s));
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      if (!pn._mg334Obs) { pn._mg334Obs = new MutationObserver(() => queueMicrotask(rodar)); pn._mg334Obs.observe(pn, { childList: true }); }
      const assin = [d.id, d.tipo, d.macaneta334 || 'modelo', d.acabamentoFolha334 || 'modelo', d.corFolha334 ? 1 : 0, d.semMacaneta341 ? 1 : 0, d.semTrinco341 ? 1 : 0, d.folhaFrente341 || '', d.folhaDentro341 || ''].join('|'), atual = pn.querySelector('.mg334');
      if (atual && atual.dataset.assin === assin) return; if (atual) atual.remove();
      const op = (v, t, a) => '<option value="' + v + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>', mac = d.macaneta334 || 'modelo', ac = d.acabamentoFolha334 || 'modelo';
      let h = '<div class="map-panel-section-title">🔩 Maçaneta e acabamento da folha</div>';
      if (d.tipo === 'grade_dupla') {
        h += ['Grade (da frente)', 'Porta de dentro'].map((nm, i) => '<label class="map-panel-field" title="0% = fechada · 100% = aberta (anima no Ver em 3D; também E / duplo clique na folha)"><span>' + nm + ' (%)</span><input type="range" class="mg334-f" data-i="' + i + '" min="0" max="100" step="5" value="' + Math.round(alvoFolha(d, i) * 100) + '" style="flex:1"></label>').join('')
          + (() => { const sel = (k, v0, nm, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + nm + '</span><select class="mg341-folha" data-k="' + k + '">' + FOLHAS341.filter(([v]) => k === 'folhaFrente341' || v !== 'grade').map(([v, t]) => op(v, t, d[k] || v0)).join('') + '</select></label>';   /* [341ª] as duas folhas escolhíveis */
              return sel('folhaFrente341', 'grade', 'Folha da frente', 'A folha da face da frente (dobradiças à direita, abre para fora) — de sempre: a grade de ferro') + sel('folhaDentro341', 'lisa', 'Folha de dentro', 'A folha da face de trás (dobradiças à esquerda, abre para dentro) — escolha o modelo'); })()
          + '<label class="map-panel-field"><span>Cor da grade</span><input type="color" class="mg334-c" data-k="corGrade334" value="' + esc(d.corGrade334 || '#2b2f33') + '"></label>'
          + '<label class="map-panel-field"><span>Cor do marco</span><input type="color" class="mg334-c" data-k="corMarco334" value="' + esc(d.corMarco334 || '#5a3420') + '"></label>'
          /* [352ª] marco largo, grade por fora, variantes das fotos */
          + '<label class="map-panel-field" title="Profundidade do batente (m). Vazio = a espessura da parede, mas nunca menos do que cabe as duas folhas (13 cm; 6 cm com a grade por fora)"><span>Profundidade do marco (m)</span><input type="number" class="mg352-n" data-k="marcoProf352" min="0" max="0.6" step="0.01" value="' + (d.marcoProf352 || '') + '" placeholder="parede"></label>'
          + '<label class="map-panel-field" title="Grade chumbada na face de fora da parede, cobrindo o marco, com as dobradiças (gonzos) por fora"><span>Grade por fora (dobradiças por fora)</span><input type="checkbox" class="mg352-b" data-k="gradeFora352"' + (d.gradeFora352 ? ' checked' : '') + '></label>'
          + '<label class="map-panel-field"><span>Modelo da grade</span><select class="mg352-s" data-k="gradeModelo352">' + op('', 'Só barras', d.gradeModelo352 || '') + op('painel', 'Barras sobre painel (chapa embaixo)', d.gradeModelo352 || '') + '</select></label>'
          + '<label class="map-panel-field"><span>Cor da porta de dentro (lisa)</span><input type="color" class="mg334-c" data-k="corDentro352" value="' + esc(d.corDentro352 || '#c9ccd0') + '"></label>'
          + '<label class="map-panel-field" title="Visor oval com vidro e barras na porta de dentro (lisa)"><span>Visor oval na porta de dentro</span><input type="checkbox" class="mg352-b" data-k="visorDentro352"' + (d.visorDentro352 ? ' checked' : '') + '></label>'
          + '<button type="button" class="btn secondary sm mg352-foto" style="margin:2px 0" title="Grade azul por fora, porta de dentro verde-água, marco da espessura da parede">📷 Como nas fotos (grade azul + porta verde-água)</button>';
      } else {
        h += '<label class="map-panel-field" title="Do modelo = a maçaneta de cada porta. As outras trocam a do modelo nas duas faces (3D)."><span>Maçaneta</span><select class="mg334-mac">' + op('modelo', 'Do modelo', mac) + op('nenhuma', 'Sem maçaneta', mac) + op('alavanca', 'Alavanca com roseta', mac) + op('espelho', 'Alavanca com espelho (com chave)', mac) + op('bola', 'Bola', mac) + op('cilindrica', 'Cilíndrica (botão cilíndrico com roseta)', mac) + op('puxador', 'Puxador de barra (30 cm)', mac) + op('concha', 'Puxador concha de embutir (sem fechadura)', mac) + op('alca', 'Puxador alça (puxa e empurra, 20 cm)', mac) + '</select></label>'
          + (window.PortasFuros341 ? (() => { const o = PortasFuros341.opcoes(d); /* [341ª] duas opções separadas, com furos de verdade */
              return '<label class="map-panel-field" title="Tira a maçaneta das duas faces: o furo do eixo (Ø 22 mm, a 55 mm da borda) fica aberto — com o trinco tirado também, dá para olhar através"><span>Sem maçaneta</span><input type="checkbox" class="mg341-semmac"' + (o.semMac ? ' checked' : '') + '></label>'
                + '<label class="map-panel-field" title="Tira a fechadura: a caixa escavada na madeira (75 × 170 × 16 mm) e o rebaixo da testa na borda ficam vazios — a abertura do trinco aparece no contorno da porta"><span>Sem trinco</span><input type="checkbox" class="mg341-semtri"' + (o.semTri ? ' checked' : '') + '></label>'; })()
            : (mac === 'nenhuma' ? '<label class="map-panel-field" title="Furo de 54 mm nas duas faces e de 22 mm na borda — o que fica quando se tira a fechadura"><span>Furo do trinco</span><input type="checkbox" class="mg334-furo"' + (d.furoTrinco334 ? ' checked' : '') + '></label>' : ''))
          + (mac !== 'modelo' && mac !== 'nenhuma' ? '<label class="map-panel-field"><span>Cor da maçaneta</span><input type="color" class="mg334-c" data-k="corMacaneta334" value="' + esc(d.corMacaneta334 || '#c9cdd2') + '"></label>' : '')
          + '<label class="map-panel-field" title="Madeira: veios de madeira tingidos pela cor da folha (madeira com cara de madeira, mesmo colorida). Lisa: pintura sem veios."><span>Acabamento da folha</span><select class="mg334-ac">' + op('modelo', 'Do modelo', ac) + op('madeira', 'Madeira (veios + cor)', ac) + op('lisa', 'Pintura lisa', ac) + '</select></label>'
          + '<label class="map-panel-field" title="A cor que a folha tem agora (a do modelo enquanto não for trocada)"><span>Cor da folha</span><input type="color" class="mg334-c" data-k="corFolha334" value="' + esc(corFolhaReal354(d)) + '"></label>'
          + (d.corFolha334 ? '<button type="button" class="btn secondary sm mg334-c0" style="margin:2px 0">Folha com a cor do modelo</button>' : '');
      }
      const box = document.createElement('div'); box.className = 'map-panel-section mg334'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0'; box.innerHTML = h;
      const ref = pn.querySelector('.pa334') || (pn.querySelector('#porta-aberta') && pn.querySelector('#porta-aberta').closest('label'));
      if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch, label) => { copias(d.id).concat([d]).forEach((x) => Object.assign(x, patch)); try { ctx._saveMap && ctx._saveMap(label || 'Porta'); } catch (e) { /* ignora */ } queueMicrotask(rodar); };
      const q = (s) => box.querySelector(s);
      q('.mg334-mac') && q('.mg334-mac').addEventListener('change', (e) => salvar({ macaneta334: e.target.value === 'modelo' ? null : e.target.value }, '🔩 Maçaneta'));
      q('.mg334-furo') && q('.mg334-furo').addEventListener('change', (e) => salvar({ furoTrinco334: e.target.checked || null }, '🔩 Furo do trinco'));
      q('.mg341-semmac') && q('.mg341-semmac').addEventListener('change', (e) => salvar(e.target.checked ? { semMacaneta341: true } : { semMacaneta341: null, macaneta334: d.macaneta334 === 'nenhuma' ? null : d.macaneta334 }, '🔩 Sem maçaneta'));
      q('.mg341-semtri') && q('.mg341-semtri').addEventListener('change', (e) => salvar(e.target.checked ? { semTrinco341: true } : { semTrinco341: false, furoTrinco334: null }, '🔩 Sem trinco'));
      box.querySelectorAll('.mg341-folha').forEach((sl) => sl.addEventListener('change', () => salvar({ [sl.dataset.k]: sl.value }, '🚪 Folha da Porta 19')));
      q('.mg334-ac') && q('.mg334-ac').addEventListener('change', (e) => salvar({ acabamentoFolha334: e.target.value === 'modelo' ? null : e.target.value }, '🚪 Acabamento da folha'));
      box.querySelectorAll('.mg334-c').forEach((c) => c.addEventListener('change', () => salvar({ [c.dataset.k]: c.value }, '🎨 Cor')));
      q('.mg334-c0') && q('.mg334-c0').addEventListener('click', () => salvar({ corFolha334: null }, '🎨 Cor da folha'));
      /* [352ª] */
      box.querySelectorAll('.mg352-n').forEach((c) => c.addEventListener('change', () => { const v = parseFloat(String(c.value).replace(',', '.')); salvar({ [c.dataset.k]: Number.isFinite(v) && v > 0 ? v : null }, '🚪 Marco'); }));
      box.querySelectorAll('.mg352-b').forEach((c) => c.addEventListener('change', () => salvar({ [c.dataset.k]: c.checked || null }, '🚪 Porta 19')));
      box.querySelectorAll('.mg352-s').forEach((c) => c.addEventListener('change', () => salvar({ [c.dataset.k]: c.value || null }, '🚪 Porta 19')));
      q('.mg352-foto') && q('.mg352-foto').addEventListener('click', () => salvar({ gradeFora352: true, corGrade334: '#2f5fa8', corDentro352: '#3f9c94', folhaFrente341: 'grade', folhaDentro341: 'lisa', corMarco334: '#3f9c94' }, '🚪 Porta 19 com grade azul'));
      box.querySelectorAll('.mg334-f').forEach((r) => r.addEventListener('input', () => { definir(d.id, +r.dataset.i, (+r.value || 0) / 100); try { ctx._saveMap && ctx._saveMap('🚪 Abrir/fechar'); } catch (e) { /* ignora */ } }));
    });
  }
  /* preset da porta de grade ao escolher o tipo (o painel usa MetalDoors.presetDe) */
  function instalarPreset() {
    const MD = window.MetalDoors; if (!MD || !MD.presetDe) return false; if (MD._mg334) return true; MD._mg334 = true;
    const p0 = MD.presetDe; MD.presetDe = function (t) { if (t === 'grade_dupla') return Object.assign({}, presetGrade); return p0.apply(this, arguments); };
    return true;
  }
  if (!registrarTipo()) document.addEventListener('DOMContentLoaded', registrarTipo);
  (function tentar(n) { const ok = instalarMotor() & instalarInteracao() & instalarPreset(); if (!ok && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 500);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.PortasMacanetaGrade334 = { montarMacaneta, aplicarAcabamento, construirGrade, alvoFolha, definir };
})();
