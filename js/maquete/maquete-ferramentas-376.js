/* js/maquete/maquete-ferramentas-376.js — [376ª] FERRAMENTAS NOVAS DA BANCADA E MONTAGEM PASSO A PASSO (window.MaqueteFerr376)
 *
 * Pedido: "Para cada exemplo, deve ser montado peça por peça e ação por ação (marcar com a caneta, dobrar, cortar, passar cola, unir as partes etc).
 * Caso não tenha os recursos para fazer, implemente. Use as ferramentas para fazer. Será um teste de usabilidade do modo de edição do objeto Maquete.
 * Deve ter bolas de isopor para representar planetas e pintar com tinta a base de água, por exemplo. Palitos de churrasco, palitos de picole etc."
 *
 * O que faltava na bancada (js/maquete/maquete-bancada-366.js) e está aqui:
 *  🖌 Pintar  — guache (tinta à base de água): pincelada na chapa ou na bola, peça inteira de uma cor, texto escrito à caneta.
 *  ⭕ Vazar   — recorte que não encosta na borda (janela, furo): círculo com compasso, retângulo ou contorno livre fechado; o miolo vira peça.
 *  🍢 Espetar — palito numa chapa ou numa bola, e bola na ponta de um palito, com a profundidade escolhida.
 *  ✂️ Cortar  — palito de churrasco no ponto clicado.
 * TOCADOR DOS EXEMPLOS: executa os roteiros de maquete-roteiros-376.js com as mesmas ferramentas à vista. Voltar e pular refazem o estado a partir das
 * ações (são dados puros), por isso nunca sobra peça pela metade. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const G = () => window.MaqueteGeo366, RO = () => window.MaqueteRoteiros376; let B = null;   /* ferramentas internas da bancada (ligar) */
  const O = { cor: '#2563eb', r: 0.003, modo: 'pincel', txt: 'Texto', h: 0.008, forma: 'circulo', diam: 0.03, larg: 0.03, alt: 0.024, prof: 0.01 };
  const CORES = ['#ffffff', '#111827', '#dc2626', '#f59e0b', '#facc15', '#16a34a', '#2563eb', '#7c3aed', '#ec4899', '#7a4b26', '#9ca3af', '#7fd3dc'];
  const FERR = [['pintar', '🖌', 'Pintar com guache (tinta à base de água) ou escrever'], ['vazar', '⭕', 'Recortar por dentro: furo redondo (compasso), janela ou contorno livre'], ['espetar', '🍢', 'Espetar: palito numa peça, ou bola na ponta do palito']];
  const DICA = {
    pintar: 'Arraste sobre a peça para pintar. No painel: cor, grossura, pintar a peça toda ou escrever.',
    vazar: 'Escolha a forma no painel e clique onde fica o centro. No contorno livre, clique os pontos e feche no primeiro (ou Enter).',
    espetar: '1º clique: o palito (ou a bola). 2º clique: onde espetar. Para pôr a bola no palito, clique perto da ponta dele. Esc cancela.',
  };
  const mm = (v) => Math.round(v * 1000);
  let S, T, arr = null;
  /* ═════════ modelos 3D: pincel, compasso ═════════ */
  function modelos(T0, out) {
    const std = (c, r, m) => new T0.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 }), pin = new T0.Group();
    const cer = new T0.Mesh(new T0.LatheGeometry([[0, 0], [0.0012, 0.002], [0.0034, 0.009], [0.003, 0.017], [0, 0.017]].map((p) => new T0.Vector2(p[0], p[1])), 12), std(0x2563eb, 0.35)); pin.add(cer); pin.userData.cerdas = cer.material;
    const vir = new T0.Mesh(new T0.CylinderGeometry(0.0026, 0.0031, 0.016, 14), std(0xd3d7dc, 0.3, 0.3)); vir.position.y = 0.024; pin.add(vir); const cabo = new T0.Mesh(new T0.CylinderGeometry(0.0014, 0.0028, 0.13, 12), std(0xb4451f, 0.4)); cabo.position.y = 0.096; pin.add(cabo); pin.rotation.z = 0.4; const g = new T0.Group(); g.add(pin); g.userData.cerdas = cer.material; out.pincel = g;
    const comp = new T0.Group(), aco = std(0xcfd4da, 0.3, 0.3); const perna = (nome) => { const p = new T0.Group(), h = new T0.Mesh(new T0.CylinderGeometry(0.0022, 0.0011, 1, 8), aco); h.position.y = 0.5; p.add(h); comp.add(p); comp.userData[nome] = p; }; perna('fixa'); perna('lapis'); const cab = new T0.Mesh(new T0.CylinderGeometry(0.0045, 0.0045, 0.016, 12), std(0x1f2937, 0.4)); comp.add(cab); comp.userData.cabeca = cab; out.compasso = comp;
  }
  function porCompasso(c, n, d, r, H) { const o = S.ferrs.compasso; H = H || 0.1; const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), alto = new T.Vector3(0, H, 0), pes = [new T.Vector3(0, 0, 0), d.clone().applyQuaternion(q.clone().invert()).setLength(r)]; o.position.copy(c); o.quaternion.copy(q); alto.x = pes[1].x / 2; alto.z = pes[1].z / 2;
    [['fixa', pes[0]], ['lapis', pes[1]]].forEach(([k, p]) => { const g = o.userData[k], v = alto.clone().sub(p); g.position.copy(p); g.scale.set(1, v.length(), 1); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); }); o.userData.cabeca.position.copy(alto).add(new T.Vector3(0, 0.006, 0)); o.visible = true; S.sujo = true; }
  function porPincel(p, n) { const o = S.ferrs.pincel; o.visible = true; o.position.copy(p); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); o.userData.cerdas.color.set(O.modoCor || O.cor); S.sujo = true; }

  /* ═════════ pintura ═════════ */
  /** ponto da peça sob o cursor, na coordenada da tinta: chapa = u,v; bola = longitude, latitude */
  function naTinta(h) { if (h.pc.forma === 'bola') { const g = S.malhas.get(h.pc.id), l = g.worldToLocal(h.ponto.clone()); return G().lonLat(l.x, l.y, l.z); } return h.plano; }
  /** troca a textura da peça por uma cópia que pode ser riscada ao vivo (a original fica no cache, intacta, para o desfazer) */
  function telaViva(pc) {
    const g = B.refazerMalha(pc); let f = null; g.traverse((x) => { if (x.isMesh && x.userData.parte366 === 'face') f = x; }); if (!f || !f.material.map) return null; const o = f.material.map.image, cv = document.createElement('canvas'); cv.width = o.width; cv.height = o.height; cv.getContext('2d').drawImage(o, 0, 0);
    const m = f.material.clone(), tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; if (pc.forma === 'bola') tx.wrapS = T.RepeatWrapping; m.map = tx; m.roughness = 0.22; f.material = m; return { cv, tx, m, fim() { tx.dispose(); m.dispose(); } };
  }
  function secar(pc, v) { if (!v) { B.refazerMalha(pc); return; } const id = pc.id; B.animar(500, (t) => { v.m.roughness = 0.22 + 0.56 * t; }, () => { const p = B.peca(id); if (p) B.refazerMalha(p); v.fim(); }); }
  const temTinta = (pc) => { pc.tinta = pc.tinta || { b: null, t: [] }; pc.tinta.t = pc.tinta.t || []; return pc.tinta; };

  /* ═════════ recorte por dentro ═════════ */
  function laco(c) { if (O.forma === 'circulo') return G().circulo(c[0], c[1], O.diam / 2, 40); const a = O.larg / 2, b = O.alt / 2; return [[c[0] - a, c[1] - b], [c[0] + a, c[1] - b], [c[0] + a, c[1] + b], [c[0] - a, c[1] + b]]; }
  function mostrarLaco(pc, P, fechado, cor) {
    if (S.laco376) { S.fx.remove(S.laco376); S.laco376.geometry.dispose(); S.laco376 = null; } S.sujo = true; if (!pc || !P || !P.length) return; const regs = G().regioes(pc), Q = fechado ? P.concat([P[0]]) : P;
    const V = (Q.length > 1 ? G().sobreFace(pc, regs, Q, 0.0005, 0.004) : G().sobreFace(pc, regs, [Q[0], [Q[0][0] + 0.0008, Q[0][1]]], 0.0005)).map((p) => new T.Vector3(p[0], p[1], p[2]).applyMatrix4(B.M(pc))); S.laco376 = new T.Line(new T.BufferGeometry().setFromPoints(V), new T.LineBasicMaterial({ color: cor || 0xdc2626, depthTest: false })); S.laco376.renderOrder = 6; S.fx.add(S.laco376);
  }
  const caminho = (pc, P) => G().sobreFace(pc, G().regioes(pc), P, 0.0006, 0.004).map((p) => new T.Vector3(p[0], p[1], p[2]).applyMatrix4(B.M(pc)));
  async function vazar(pc, P) {
    if (!G().recortarDentro(pc.poly, P)) { B.toast('⭕ O recorte precisa caber inteiro dentro da peça e não pode ter outro furo dentro. Para sair pela borda, use ✂️ recorte livre.', 3400); return; }
    B.marcar(); if (O.forma === 'circulo' && P.length > 20) await rodarCompasso(pc, P, 700); mostrarLaco(pc, P, true); await B.animarCorte(pc, caminho(pc, P.concat([P[0]]))); mostrarLaco();
    const novo = 'pc' + Date.now().toString(36) + 'v', mi = (v) => [v[0] * 1000, v[1] * 1000]; RO().aplicar(S.pecas, { op: 'contorno', id: pc.id, p: P.map(mi), novo }); const n = B.peca(novo); if (n) { n.tinta = pc.tinta ? JSON.parse(JSON.stringify(pc.tinta)) : undefined; }
    B.refazerMalha(pc); if (n) { B.refazerMalha(n); const m0 = B.M(n), up = new T.Vector3(0, 1, 0).transformDirection(m0); await B.animar(300, (t) => { const m = m0.clone(); m.elements[12] += up.x * 0.012 * t; m.elements[13] += up.y * 0.012 * t; m.elements[14] += up.z * 0.012 * t; n.m = m.toArray(); B.atualizarMalhaPose(n); }); B.selecionar(n.id); B.toast('⭕ Recortado. O miolo ficou solto em cima: arraste com 🖐 ou apague com Delete.', 2800); } B.painel();
  }
  async function rodarCompasso(pc, P, ms) { const c = G().centroide(P), C = B.mundoDe(pc, c, 0.0004), n = new T.Vector3(0, 1, 0).applyQuaternion(S.malhas.get(pc.id).quaternion), r = Math.hypot(P[0][0] - c[0], P[0][1] - c[1]); await B.animar(ms, (t) => { const k = Math.min(P.length - 1, Math.floor(t * P.length)); porCompasso(C, n, B.mundoDe(pc, P[k], 0.0004).sub(C), r); mostrarLaco(pc, P.slice(0, k + 1), false, 0x374151); }, () => { S.ferrs.compasso.visible = false; }); }

  /* ═════════ espetar ═════════ */
  function poseEspetar(pc, alvo) {
    const m = new T.Matrix4(), P = O.prof;
    if (pc.forma === 'haste' && alvo.pc.forma !== 'haste') { const n = alvo.parte === 'borda' || alvo.pc.forma === 'bola' ? alvo.n.clone() : alvo.n.clone(); m.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n.normalize())); m.setPosition(alvo.ponto.clone().addScaledVector(n, -Math.min(P, pc.comp * 0.8))); return m; }
    if (pc.forma === 'bola' && alvo.pc.forma === 'haste') { const mh = B.M(alvo.pc), a = new T.Vector3(0, 0, 0).applyMatrix4(mh), b = new T.Vector3(0, alvo.pc.comp, 0).applyMatrix4(mh), topo = b.distanceTo(alvo.ponto) <= a.distanceTo(alvo.ponto), E = topo ? b : a, u = (topo ? b.clone().sub(a) : a.clone().sub(b)).normalize(); m.copy(B.M(pc)); m.setPosition(E.addScaledVector(u, pc.r - Math.min(P, pc.r * 1.6))); return m; }
    return null;
  }
  function fantasma(pc, m) { if (S.fant376) { S.fx.remove(S.fant376); S.fant376 = null; } S.sujo = true; if (!pc) return; const q = JSON.parse(JSON.stringify(pc)); q.m = m.toArray(); const g = G().malha(T, q, { riscos: false }), mt = new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45, depthWrite: false, depthTest: false }); g.traverse((x) => { if (x.isMesh) { x.material = mt; x.renderOrder = 4; } }); S.fant376 = g; S.fx.add(g); }
  const outra = (id) => id !== S.esp376.id && B.descendentes(S.esp376).every((d) => d.id !== id);
  async function levar(pc, fim, ms, arco) { const p0 = new T.Vector3(), q0 = new T.Quaternion(), s = new T.Vector3(), p1 = new T.Vector3(), q1 = new T.Quaternion(); B.M(pc).decompose(p0, q0, s); fim.decompose(p1, q1, s); const L = [pc].concat(B.descendentes(pc)), h = arco || 0; await B.animar(ms, (t) => { const k = B.suave(t), p = p0.clone().lerp(p1, k); p.y += Math.sin(Math.PI * k) * h; B.setM(pc, new T.Matrix4().compose(p, q0.clone().slerp(q1, k), new T.Vector3(1, 1, 1))); L.forEach(B.atualizarMalhaPose); }); }
  async function espetar(alvo) { const pc = S.esp376, m = poseEspetar(pc, alvo); if (!m) return; fantasma(); B.marcar(); S.esp376 = null; pc.pai = null; pc.rel = null; const eixo = new T.Vector3(0, 1, 0).transformDirection(m), fora = m.clone(); fora.setPosition(new T.Vector3().setFromMatrixPosition(m).addScaledVector(eixo, pc.forma === 'haste' ? O.prof + 0.03 : pc.r + 0.02)); await levar(pc, fora, 420, 0.03); await levar(pc, m, 240); pc.pai = alvo.pc.id; B.setM(pc, m); B.selecionar(pc.id); B.dica(DICA.espetar); B.toast('🍢 Espetado: as duas peças agora se movem juntas.', 1800); }

  /* ═════════ ponteiro: devolve true quando o gesto é destas ferramentas ═════════ */
  function baixar(f, h, e) {
    S = B.S; T = S.T; const pega = () => { try { S.cv.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } };
    if (f === 'cortar' && h && h.pc.forma && !S.livreOn) {
      if (h.pc.forma === 'bola') { B.toast('✂️ A bola de isopor não se corta aqui. Escolha outro diâmetro em Material.', 2600); return true; }
      const y = S.malhas.get(h.pc.id).worldToLocal(h.ponto.clone()).y; if (y < 0.003 || y > h.pc.comp - 0.003) return true; const pc = h.pc, novo = 'pc' + Date.now().toString(36) + 'h'; B.marcar(); serrar(pc, y, 600).then(() => { RO().aplicar(S.pecas, { op: 'cortar', id: pc.id, em: y * 1000, novo }); B.refazerMalha(pc); const n = B.peca(novo); B.refazerMalha(n); B.selecionar(novo); B.toast('✂️ Palito cortado: ' + mm(pc.comp) + ' mm + ' + mm(n.comp) + ' mm', 2000); }); return true;
    }
    if (h && h.pc.forma && ['regua', 'dobrar', 'curvar'].includes(f)) { B.toast('Essa ferramenta é para chapas. ' + (h.pc.forma === 'bola' ? 'Na bola use 🖌 pintar, 🍢 espetar ou 🧩 colar.' : 'No palito use ✂️ cortar, 🍢 espetar ou 🧩 colar.'), 2800); return true; }
    if (h && h.pc.forma && f === 'colar') { B.marcar(); h.pc.cola = [[[0, 0]]]; B.selecionar(h.pc.id); S.ferrs.cola.visible = true; B.posTubo(h.ponto, h.n); setTimeout(() => { if (S.ativo) { S.ferrs.cola.visible = false; S.sujo = true; } }, 500); B.toast('🧴 Cola na peça. Agora use 🧩 para levá-la até a outra.', 2200); return true; }
    if (f === 'pintar') {
      if (!h) return false; const pc = h.pc; B.selecionar(pc.id); B.marcar(); const ti = temTinta(pc);
      if (O.modo === 'tudo' || pc.forma === 'haste') { banho(pc, O.cor, 700, true); return true; } const uv = naTinta(h); if (!uv) { S.undo.pop(); B.toast('🖌 Clique na face da peça (não na borda).', 1800); return true; }
      if (O.modo === 'texto') { if (pc.forma === 'bola') { S.undo.pop(); B.toast('✏️ Escreva em chapas (faça uma etiqueta de papel cartaz).', 2400); return true; } const c = S.orb.th, m = B.M(pc), v = new T.Vector3(Math.cos(c), 0, -Math.sin(c)).transformDirection(m.clone().invert()); ti.t.push({ c: O.cor, x: O.txt || 'Texto', h: O.h, f: h.lado, p: [uv], g: h.lado ? 0 : Math.round(Math.atan2(v.z, v.x) / (Math.PI / 12)) * (Math.PI / 12) }); secar(pc, telaViva(pc)); B.painel(); return true; }
      const t = { c: O.cor, r: O.r, f: pc.forma === 'bola' ? 0 : h.lado, p: [uv] }; ti.t.push(t); arr = { tipo: 'pintar', pc, t, v: telaViva(pc) }; O.modoCor = null; porPincel(h.ponto, h.n); pega(); return true;
    }
    if (f === 'vazar') {
      const pc = S.livre376 && S.livre376.length ? B.peca(S.vz376) : h && h.pc; if (!pc) return false; if (pc.forma) { B.toast('⭕ Só chapas podem ser vazadas.', 1800); return true; } const uv = h && h.pc === pc && h.plano ? h.plano : B.noPlanoDa(pc, e); if (!uv) return true; B.selecionar(pc.id);
      if (O.forma === 'livre') { const L = S.livre376 = S.livre376 || []; S.vz376 = pc.id; if (L.length > 2 && Math.hypot(L[0][0] - uv[0], L[0][1] - uv[1]) < 0.005) { S.livre376 = null; vazar(pc, L); return true; } L.push(uv); mostrarLaco(pc, L, false); return true; }
      vazar(pc, laco(uv)); return true;
    }
    if (f === 'espetar') {
      if (!S.esp376) { if (!h) return false; if (!h.pc.forma) { B.toast('🍢 Clique primeiro num palito de churrasco ou numa bola (pegue em Material).', 2600); return true; } S.esp376 = h.pc; B.selecionar(h.pc.id); B.dica(h.pc.forma === 'haste' ? '🍢 Agora clique onde a ponta do palito vai entrar.' : '🍢 Agora clique perto da ponta do palito que vai segurar a bola.'); return true; }
      const alvo = B.mirar(e, outra); if (!alvo) return true; if (!poseEspetar(S.esp376, alvo)) { B.toast(S.esp376.forma === 'bola' ? '🍢 A bola vai na ponta de um palito. Para colar noutra peça use 🧴 e 🧩.' : '🍢 Palito com palito não espeta: cole com 🧴 e 🧩.', 2600); return true; } espetar(alvo); return true;
    }
    return false;
  }
  function mover(e) {
    S = B.S; T = S.T; const f = S.ferr;
    if (arr) { const h = B.mirar(e, (id) => id === arr.pc.id); if (!h) return true; const uv = naTinta(h); if (!uv || (!arr.pc.forma && h.lado !== arr.t.f)) return true; porPincel(h.ponto, h.n); const P = arr.t.p, u = P[P.length - 1], k = arr.pc.forma ? arr.pc.r : 1; if (Math.hypot(uv[0] - u[0], uv[1] - u[1]) * k < Math.max(0.0008, arr.t.r * 0.3)) return true; P.push(uv.map((x) => +x.toFixed(5))); if (arr.v) { G().pincelada(arr.v.cv, arr.pc, arr.t, P.length - 1); arr.v.tx.needsUpdate = true; } return true; }
    if (S.travado || !['pintar', 'vazar', 'espetar', 'cortar'].includes(f)) return false;
    if (f === 'cortar') { if (S.livreOn) return false; const h = B.mirar(e); if (h && h.pc.forma === 'haste') { const y = S.malhas.get(h.pc.id).worldToLocal(h.ponto.clone()).y; B.rotulo(e, mm(y) + ' | ' + mm(h.pc.comp - y) + ' mm'); return true; } B.rotulo(null); return false; }
    if (f === 'pintar') { const h = B.mirar(e); if (h) { O.modoCor = null; porPincel(h.ponto, h.n); } else { S.ferrs.pincel.visible = false; S.sujo = true; } return true; }
    if (f === 'vazar') { if (O.forma === 'livre') return true; const h = B.mirar(e); if (h && h.plano && !h.pc.forma) mostrarLaco(h.pc, laco(h.plano), true, G().recortarDentro(h.pc.poly, laco(h.plano)) ? 0x16a34a : 0xdc2626); else mostrarLaco(); return true; }
    if (f === 'espetar') { if (S.esp376) { const a = B.mirar(e, outra), m = a && poseEspetar(S.esp376, a); fantasma(m ? S.esp376 : null, m); } return true; }
    return false;
  }
  function soltar() { if (!arr) return false; const a = arr; arr = null; secar(a.pc, a.v); S.ferrs.pincel.visible = false; B.painel(); return true; }
  function limpar() { if (!B) return; S = B.S; B.rotulo(null); S.esp376 = null; S.livre376 = null; if (!S.ferrs) return; T = S.T; ['pincel', 'compasso'].forEach((k) => { if (S.ferrs[k]) S.ferrs[k].visible = false; }); fantasma(); mostrarLaco(); }
  function tecla(k) { if (k === 'enter' && S && S.livre376 && S.livre376.length > 2) { const L = S.livre376, pc = B.peca(S.vz376); S.livre376 = null; vazar(pc, L); return true; } if (k === 'escape' && (S && (S.esp376 || S.livre376))) { limpar(); B.dica(DICA[S.ferr] || ''); return true; } return false; }

  /** estilete rolando o palito no ponto y */
  async function serrar(pc, y, ms) { const o = S.ferrs.estilete, m = B.M(pc), P = new T.Vector3(0, y, 0).applyMatrix4(m); o.visible = true; await B.animar(ms, (t) => { const eixo = new T.Vector3(0, 1, 0).transformDirection(m), lado = new T.Vector3().crossVectors(eixo, new T.Vector3(0, 1, 0)); if (lado.length() < 0.1) lado.set(1, 0, 0); lado.normalize(); o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), lado); o.rotateZ(-0.5); o.position.copy(P).addScaledVector(lado, Math.sin(t * Math.PI * 6) * 0.006); o.position.y += 0.005 - 0.002 * t; }, () => { o.visible = false; }); }
  /** peça inteira de uma cor, com o pincel em ziguezague e a cor avançando com ele */
  async function banho(pc, cor, ms, livre) {
    const ti = temTinta(pc), bola = pc.forma === 'bola'; O.modoCor = cor;
    if (pc.forma === 'haste') { await B.animar(ms, (t) => { const m = B.M(pc), n = new T.Vector3(0, 1, 0); porPincel(new T.Vector3(0, pc.comp * t, 0).applyMatrix4(m).addScaledVector(n, pc.r), n); }); ti.b = cor; pc.cor = cor; B.refazerMalha(pc); }
    else {
      const t0 = ti.t.slice(); ti.t = t0.concat([{ c: cor, r: 1e-6, f: 0, p: [[0, 0]] }]); const v = telaViva(pc); ti.t = t0; const L = bola ? null : G().lados(pc), regs = bola ? null : G().regioes(pc), g = S.malhas.get(pc.id);
      if (v) await B.animar(ms, (t) => { const c = v.cv.getContext('2d'), W = v.cv.width, H = v.cv.height; c.fillStyle = cor; const z = Math.abs(((t * 9) % 2) - 1); let p, n;
        if (bola) { c.fillRect(0, 0, W, H * t); const la = Math.PI / 2 - t * Math.PI, lo = S.orb.th + Math.PI / 2 + (z - 0.5) * 1.6; n = new T.Vector3(-Math.cos(lo) * Math.cos(la) * -1, Math.sin(la), Math.sin(lo) * Math.cos(la)); n.set(Math.sin(S.orb.th + (z - 0.5) * 1.6) * Math.cos(la), Math.sin(la), Math.cos(S.orb.th + (z - 0.5) * 1.6) * Math.cos(la)); p = new T.Vector3().setFromMatrixPosition(B.M(pc)).addScaledVector(n, pc.r); }
        else { c.fillRect(0, 0, W * t, H); const q = [L.x + L.w * t, L.y + L.h * z], P = G().sobreFace(pc, regs, [q, q], 0.0003, 1)[0]; p = new T.Vector3(P[0], P[1], P[2]).applyMatrix4(B.M(pc)); n = new T.Vector3(0, 1, 0).applyQuaternion(g.quaternion); if (n.y < -0.2) n.negate(); } porPincel(p, n); v.tx.needsUpdate = true; });
      ti.b = cor; if (livre) ti.t = []; if (v) { v.fim(); } B.refazerMalha(pc);
    }
    S.ferrs.pincel.visible = false; O.modoCor = null; if (livre) B.painel();
  }

  /* ═════════ opções no painel lateral ═════════ */
  function opcoes(f) {
    const nu = (k, v, a, b, r) => '<label class="mq-mut">' + r + ' <input type="number" data-o376="' + k + '" min="' + a + '" max="' + b + '" value="' + v + '" style="width:58px"> mm</label> ';
    if (f === 'pintar') return '<div class="mq-t">🖌 Guache (tinta à base de água)</div><div class="mq-bts">' + CORES.map((c) => '<button data-cor376="' + c + '" title="' + c + '" class="mq-cor376' + (c === O.cor ? ' on' : '') + '" style="background:' + c + '"></button>').join('') + '<input type="color" data-o376="cor" value="' + O.cor + '" title="Outra cor"></div>'
      + '<div class="mq-bts">' + [['pincel', '🖌 Pincel'], ['tudo', '🪣 Peça toda'], ['texto', '✏️ Escrever']].map(([k, r]) => '<button data-modo376="' + k + '"' + (O.modo === k ? ' class="on"' : '') + '>' + r + '</button>').join('') + '</div>'
      + (O.modo === 'pincel' ? '<label class="mq-mut">Pincel <input type="range" data-o376="r" min="0.5" max="15" step="0.5" value="' + O.r * 1000 + '" style="width:110px;vertical-align:middle"> <span data-r376>' + (O.r * 2000).toFixed(0) + ' mm</span></label>' : O.modo === 'texto' ? '<label class="mq-mut">Texto <input type="text" data-o376="txt" maxlength="40" value="' + B.esc(O.txt) + '" style="width:120px"></label> ' + nu('h', mm(O.h), 3, 60, 'Altura') : '')
      + '<div class="mq-mut">No isopor, use só tinta à base de água: o solvente do spray comum derrete o material.</div>';
    if (f === 'vazar') return '<div class="mq-t">⭕ Recortar por dentro</div><div class="mq-bts">' + [['circulo', '⭕ Círculo'], ['ret', '▢ Janela'], ['livre', '✎ Livre']].map(([k, r]) => '<button data-forma376="' + k + '"' + (O.forma === k ? ' class="on"' : '') + '>' + r + '</button>').join('') + '</div>' + (O.forma === 'circulo' ? nu('diam', mm(O.diam), 3, 400, 'Diâmetro') : O.forma === 'ret' ? nu('larg', mm(O.larg), 3, 400, 'Largura') + nu('alt', mm(O.alt), 3, 400, 'Altura') : '');
    if (f === 'espetar') return '<div class="mq-t">🍢 Espetar</div>' + nu('prof', mm(O.prof), 1, 80, 'Profundidade');
    return '';
  }
  function clique(b) { const d = b.dataset; if (d.cor376) O.cor = d.cor376; else if (d.modo376) O.modo = d.modo376; else if (d.forma376) { O.forma = d.forma376; S = B.S; T = S.T; S.livre376 = null; mostrarLaco(); } else return false; B.painel(); return true; }
  function mudar(t) { const k = t.dataset.o376; if (!k) return false; if (k === 'cor') { O.cor = t.value; B.painel(); } else if (k === 'txt') O.txt = t.value; else { O[k] = Math.max(0.0005, (+t.value || 1) / 1000); const r = B.S.ui.querySelector('[data-r376]'); if (k === 'r' && r) r.textContent = (O.r * 2000).toFixed(0) + ' mm'; } return true; }

  /* ═════════════ TOCADOR DOS EXEMPLOS ═════════════ */
  const X = { k: null, i: 0, vel: 1, auto: false, rodando: false, pulo: false, cam: true, seg: null };
  const FERR_DE = { chapa: 'mover', bola: 'mover', haste: 'mover', riscar: 'regua', cortar: 'cortar', contorno: 'vazar', vazar: 'cortar', dobrar: 'dobrar', cola: 'colar', unir: 'encaixar', pintar: 'pintar', escrever: 'pintar', copia: 'mover', tirar: 'mover', secar: 'mover' };
  const NOME = { mover: '🖐 pegar', regua: '📏 riscar', cortar: '✂️ cortar', vazar: '⭕ recortar', dobrar: '📐 dobrar', colar: '🧴 colar', encaixar: '🧩 unir', espetar: '🍢 espetar', pintar: '🖌 pintar' };
  const estado = (n) => { const L = []; RO().passos(X.k).slice(0, n).forEach((q) => q.ops.forEach((o) => RO().aplicar(L, o))); return L; };
  const marca = (L) => JSON.stringify(L);
  function por(n) { X.i = n; S.pecas = estado(n); X.dado = marca(S.pecas); S.sel = null; S.enc = null; B.refazerTudo(); }
  /** duração própria: o "pular" encurta a animação em curso e as seguintes */
  const anima = (ms, f, fim) => B.animar(X.pulo ? 1 : Math.max(16, ms / X.vel), f, fim);
  const pontosDe = (p) => { const o = [], m = p.m; const por1 = (x, y, z) => o.push([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]); if (p.forma === 'bola') { o.push([m[12] - p.r, m[13] - p.r, m[14] - p.r], [m[12] + p.r, m[13] + p.r, m[14] + p.r]); } else if (p.forma === 'haste') { por1(0, 0, 0); por1(0, p.comp, 0); } else p.poly.forEach((q) => por1(q[0], 0, q[1])); return o; };
  async function camera(ids, depois) {
    if (!X.cam) return; const b = new T.Box3(); [S.pecas, depois].forEach((L) => L.forEach((p) => { if (ids.has(p.id)) pontosDe(p).forEach((q) => b.expandByPoint(new T.Vector3(...q))); })); if (b.isEmpty()) return;
    const c = b.getCenter(new T.Vector3()), r = Math.max(0.2, Math.min(1.25, b.getSize(new T.Vector3()).length() * 1.7 + 0.07)) * Math.max(1, 1.15 / Math.max(0.5, S.cam.aspect)), a0 = S.orb.alvo.clone(), r0 = S.orb.r;
    c.x += Math.sin(S.orb.th) * r * 0.14; c.z += Math.cos(S.orb.th) * r * 0.14;   /* a peça fica acima da barra do passo a passo */
    const  ph0 = S.orb.ph, ph1 = Math.min(1.15, Math.max(0.6, ph0)); if (a0.distanceTo(c) < 0.03 && Math.abs(r0 - r) < 0.08) { X.tk = (X.tk || 0) + 1; return; } const vez = X.tk = (X.tk || 0) + 1; await anima(420, (t) => { if (X.tk !== vez) return; const k = B.suave(t); S.orb.alvo.copy(a0).lerp(c, k); S.orb.r = r0 + (r - r0) * k; S.orb.ph = ph0 + (ph1 - ph0) * k; B.posCam(); });
  }
  /** aplica a ação e atualiza só o que mudou */
  function aplicar(o) {
    const antes = new Map(S.pecas.map((p) => [p.id, [JSON.stringify(p, (k, v) => (k === 'm' || k === 'rel' || k === 'pai' ? undefined : v)), p.m]])); RO().aplicar(S.pecas, o); const vivos = new Set();
    S.pecas.forEach((p) => { vivos.add(p.id); const a = antes.get(p.id); if (!a || a[0] !== JSON.stringify(p, (k, v) => (k === 'm' || k === 'rel' || k === 'pai' ? undefined : v))) B.refazerMalha(p); else B.atualizarMalhaPose(p); }); [...S.malhas.keys()].forEach((id) => { if (!vivos.has(id)) { const g = S.malhas.get(id); S.grupo.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); S.malhas.delete(id); } }); S.sujo = true;
  }
  const V3 = (p, x) => new T.Vector3(p[0], p[1], p[2]).applyMatrix4(x), mt = (P) => P.map((p) => [p[0] / 1000, p[1] / 1000]);
  /** o resto que não serve mais escorrega para o lado e some */
  async function descartar(id, ms) { const p = B.peca(id); if (!p) return; const g = S.malhas.get(id), x0 = g.position.clone(); g.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.transparent = true; } }); await anima(ms, (t) => { g.position.set(x0.x + 0.05 * t, x0.y + 0.012 * Math.sin(Math.PI * t), x0.z + 0.05 * t); g.traverse((q) => { if (q.isMesh) q.material.opacity = 1 - t; }); }); aplicar({ op: 'tirar', id }); }
  async function executar(o, k) {
    const pe = o.op === 'unir' && o.pai && B.peca(o.id), f = pe && !(pe.cola || []).length && (pe.forma === 'haste' || (pe.forma && B.peca(o.pai).forma === 'haste')) ? 'espetar' : FERR_DE[o.op]; if (S.ferr !== f) { S.ferr = f; S.ui.querySelectorAll('.mq-ferr button').forEach((b) => b.classList.toggle('on', b.dataset.f === f)); const c = S.ui.querySelector('.mq376-acao'); if (c) c.textContent = NOME[f] || ''; } const pc = o.id && B.peca(o.id), D = (ms) => ms * k;
    if (X.pulo) { aplicar(o); return; }
    if (['chapa', 'bola', 'haste'].includes(o.op)) { aplicar(o); const p = B.peca(o.id), g = S.malhas.get(p.id), y = g.position.y; await anima(D(420), (t) => { g.position.y = y + 0.14 * (1 - B.suave(t)); }); B.atualizarMalhaPose(p); return; }
    if (o.op === 'copia') { aplicar(o); const n = B.peca(o.novo), g = S.malhas.get(n.id), a = new T.Vector3().setFromMatrixPosition(B.M(pc)), b = g.position.clone(); await anima(D(420), (t) => { g.position.copy(a).lerp(b, B.suave(t)); g.position.y += Math.sin(Math.PI * t) * 0.03; }); B.atualizarMalhaPose(n); return; }
    if (o.op === 'riscar') { const tr = G().trechosDentro(pc.poly, { a: mt([o.a])[0], b: mt([o.b])[0] }), s = tr[0] || mt([o.a, o.b]), f2 = tr.length ? tr[tr.length - 1][1] : s[1], tp = S.tipoRisco; S.tipoRisco = o.tipo || 'corte'; S.ferrs.regua.visible = true; await anima(D(520), (t) => B.mostrarRegua(pc, s[0], [s[0][0] + (f2[0] - s[0][0]) * Math.max(0.02, t), s[0][1] + (f2[1] - s[0][1]) * Math.max(0.02, t)])); S.ferrs.regua.visible = S.ferrs.lapis.visible = false; if (S.linhaPrev) S.linhaPrev.visible = false; S.tipoRisco = tp; aplicar(o); return; }
    if (o.op === 'cortar' && pc.forma === 'haste') { await serrarT(pc, o.em / 1000, D(480)); const nv = o.novo || '__sobra'; aplicar(Object.assign({}, o, { novo: nv })); if (!o.novo) await descartar(nv, D(260)); return; }
    if (['cortar', 'contorno', 'vazar'].includes(o.op)) {
      let P; if (o.op === 'cortar') { const l = pc.linhas.find((x) => x.id === o.l); P = G().trechosDentro(pc.poly, l)[0] || [l.a, l.b]; } else P = mt(o.p); const fecha = o.op === 'contorno'; if (fecha) P = P.concat([P[0]]);
      if (o.op !== 'cortar') { const c = G().centroide(P), r = P.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])), redondo = fecha && P.length > 12 && Math.max(...r) - Math.min(...r) < 1e-4; const n = new T.Vector3(0, 1, 0).applyQuaternion(S.malhas.get(pc.id).quaternion), C = redondo && B.mundoDe(pc, c, 0.0004), Q = caminhoPlano(P); await anima(D(500), (t) => { const j = Math.max(1, Math.floor(t * (Q.length - 1))), w = B.mundoDe(pc, Q[j], 0.0004); mostrarLaco(pc, Q.slice(0, j + 1), false, 0x1f2937); if (redondo) porCompasso(C, n, w.clone().sub(C), r[0]); else { S.ferrs.lapis.visible = true; S.ferrs.lapis.position.copy(w); } }); S.ferrs.lapis.visible = S.ferrs.compasso.visible = false; }
      const V = caminho(pc, P); await B.animarCorte(pc, V, ritmo(D(o.op === 'cortar' ? 620 : 800))); mostrarLaco();
      if (o.miolo) { const c = JSON.parse(JSON.stringify(pc)); c.id = '__sobra'; const R = G().recortarDentro(pc.poly, mt(o.p)); c.poly = R.resto; c.linhas = []; c.cola = []; aplicar(o); S.pecas.push(c); B.refazerMalha(c); await descartar('__sobra', D(260)); return; } const nv = o.novo || '__sobra'; aplicar(Object.assign({}, o, { novo: nv })); if (!o.novo) await descartar(nv, D(200)); return;
    }
    if (o.op === 'dobrar') { const Ls = [].concat(o.l).map((id) => pc.linhas.find((x) => x.id === id)), a0 = Ls.map((l) => l.ang || 0), a1 = o.ang * Math.PI / 180, m0 = pc.m.slice(); await anima(D(750), (t) => { Ls.forEach((l, i) => { l.ang = a0[i] + (a1 - a0[i]) * B.suave(t); }); B.refazerMalha(pc); B.mostrarTransf(pc, Ls[0], Ls[0].ang); }); S.ferrs.transferidor.visible = false; Ls.forEach((l, i) => { l.ang = a0[i]; }); pc.m = m0; aplicar(o); return; }
    if (o.op === 'cola') { if (pc.forma) { const p = pontosDe(pc)[0]; S.ferrs.cola.visible = true; await anima(D(300), () => B.posTubo(new T.Vector3(...p), new T.Vector3(0, 1, 0))); S.ferrs.cola.visible = false; aplicar(o); return; } const Q = caminhoPlano(mt(o.p)), n = new T.Vector3(0, 1, 0).applyQuaternion(S.malhas.get(pc.id).quaternion); if (n.y < -0.1) n.negate(); S.ferrs.cola.visible = true; let ult = 0; const c = []; pc.cola.push(c); await anima(D(480), (t) => { const j = Math.floor(t * (Q.length - 1)); B.posTubo(B.mundoDe(pc, Q[j], 0.0004), n); if (j >= ult + 2 || t === 1) { ult = j; c.splice(0, c.length, ...Q.slice(0, j + 1)); B.refazerMalha(pc); } }); pc.cola.pop(); S.ferrs.cola.visible = false; aplicar(o); return; }
    if (o.op === 'unir') { const fim = JSON.parse(marca(S.pecas)); RO().aplicar(fim, o); const m1 = new T.Matrix4().fromArray(fim.find((x) => x.id === o.id).m); pc.pai = null; pc.rel = null; const d = new T.Vector3().setFromMatrixPosition(m1).distanceTo(new T.Vector3().setFromMatrixPosition(B.M(pc))); await levarT(pc, m1, D(620), Math.min(0.09, 0.02 + d * 0.3)); aplicar(o); return; }
    if (o.op === 'escrever') { S.ferrs.lapis.visible = true; const w = B.mundoDe(pc, mt([o.p || [0, 0]])[0], 0.0004); let n0 = -1; const ti = temTinta(pc), base = ti.t.slice(); await anima(D(620), (t) => { const n = Math.ceil(t * o.x.length); S.ferrs.lapis.position.copy(w).add(new T.Vector3((t - 0.5) * o.x.length * 0.0034, 0, Math.sin(t * 60) * 0.001)); if (n !== n0 && n) { n0 = n; ti.t = base.concat([{ c: o.c || '#111827', x: o.x.slice(0, n), h: (o.h || 6) / 1000, f: 0, p: mt([o.p || [0, 0]]) }]); B.refazerMalha(pc); } }); ti.t = base; S.ferrs.lapis.visible = false; aplicar(o); return; }
    if (o.op === 'pintar') {
      if (o.tudo) { const g0 = JSON.parse(JSON.stringify(pc.tinta || null)), c0 = pc.cor; await banhoT(pc, o.tudo, D(900)); pc.tinta = g0 || undefined; pc.cor = c0; aplicar(o); return; }
      const bola = pc.forma === 'bola', t = { c: o.c, r: (o.r || 2) / 1000, f: o.f || 0, volta: bola && o.volta ? 1 : undefined, p: [] }, P = bola ? o.p.map((q) => [q[0] * Math.PI / 180, q[1] * Math.PI / 180]) : mt(o.p), Q = caminhoPlano(P, bola ? 0.12 : 0.004); t.p = [Q[0]]; const ti = temTinta(pc), v0 = ti.t.slice(); ti.t = v0.concat([t]); const v = telaViva(pc), regs = bola ? null : G().regioes(pc), mw = B.M(pc), n0 = bola ? null : new T.Vector3(0, 1, 0).applyQuaternion(S.malhas.get(pc.id).quaternion); O.modoCor = o.c;
      await anima(D(Math.max(220, Math.min(900, Q.length * 26))), (s) => { const j = Math.floor(s * (Q.length - 1)), a = t.p.length; for (let i = a; i <= j; i++) t.p.push(Q[i]); if (t.p.length > a && v) { G().pincelada(v.cv, pc, t, a); v.tx.needsUpdate = true; } const q = Q[j]; if (bola) { const n = new T.Vector3(-Math.cos(q[0]) * Math.cos(q[1]), Math.sin(q[1]), Math.sin(q[0]) * Math.cos(q[1])).transformDirection(mw); porPincel(new T.Vector3().setFromMatrixPosition(mw).addScaledVector(n, pc.r), n); } else { const w = G().sobreFace(pc, regs, [q, q], 0.0003, 1)[0]; porPincel(V3(w, mw), n0); } });
      ti.t = v0; S.ferrs.pincel.visible = false; O.modoCor = null; aplicar(o); if (v) v.fim(); return;
    }
    aplicar(o);
  }
  /* as rotinas partilhadas com as ferramentas usam B.animar; aqui passam pela velocidade do tocador */
  const ritmo = (ms) => (X.pulo ? 1 : Math.max(16, ms / X.vel));
  const serrarT = (p, y, ms) => serrar(p, y, ritmo(ms)), levarT = (p, m, ms, a) => levar(p, m, ritmo(ms), a), banhoT = (p, c, ms) => banho(p, c, ritmo(ms), false);
  /** acrescenta pontos numa polilinha (para a ferramenta andar por igual) */
  function caminhoPlano(P, d) { d = d || 0.004; const o = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } if (o.length < 2) o.push(o[0]); return o; }
  const CUSTO = { pintar: 500, riscar: 520, cortar: 800, contorno: 1400, vazar: 1400, unir: 620, cola: 480, dobrar: 750, escrever: 620, chapa: 420, bola: 420, haste: 420, copia: 420 };
  async function proximo() {
    if (X.rodando || !X.k) return false; const L = RO().passos(X.k); if (X.i >= L.length) return false; if (marca(S.pecas) !== X.dado) por(X.i);   /* a pessoa mexeu nas peças entre um passo e outro */
    X.rodando = true; X.pulo = false; const q = L[X.i]; X.txt = q.t; barra(); S.sel = null; const fim = JSON.parse(marca(S.pecas)), ids = new Set(); q.ops.forEach((o) => { if (o.op !== 'unir' || !o.pai || q.ops.length < 3) { ids.add(o.id); if (o.op === 'unir' && B.peca(o.id)) B.descendentes(B.peca(o.id)).forEach((d) => ids.add(d.id)); } if (o.op === 'copia') ids.add(o.novo); RO().aplicar(fim, o); });
    const tot = q.ops.reduce((s, o) => s + (CUSTO[o.op] || 60), 0), k = Math.min(1, 6500 / tot); const meu = S.pecas; try { await camera(ids, fim); for (const o of q.ops) { if (!S.ativo || S.pecas !== meu) break; await executar(o, k); } } catch (e) { console.warn('[Maquete] passo', e); }
    X.rodando = false; X.pulo = false; if (!S.ativo || !X.k) return false; if (X.destino != null) { const d = X.destino; X.destino = null; por(d); X.txt = d ? L[d - 1].t : ''; } else { X.i++; X.dado = marca(estado(X.i)); if (marca(S.pecas) !== X.dado) por(X.i); } S.ferr = 'mover'; B.painel(); barra();
    if (X.i >= L.length) { X.auto = false; X.txt = 'Pronto! Use ✅ Concluir maquete para pôr no mapa, ou ✋ para continuar mexendo nas peças.'; const b = new Set(S.pecas.map((p) => p.id)); barra(); await camera(b, S.pecas); return false; } if (X.auto) X.seg = setTimeout(proximo, 700 / X.vel); return true;
  }
  /** vai direto para um passo (termina logo a animação em curso, se houver) */
  function irPara(n) { clearTimeout(X.seg); n = Math.max(0, Math.min(RO().passos(X.k).length, n)); if (X.rodando) { X.destino = n; X.pulo = true; S.anim.forEach((a) => { a.ms = 1; }); return; } por(n); X.txt = n ? RO().passos(X.k)[n - 1].t : ''; barra(); X.cam && camera(new Set(S.pecas.map((p) => p.id)), S.pecas); }
  function comecar(k) { S = B.S; T = S.T; if (!RO().EX[k]) return; clearTimeout(X.seg); if (S.pecas.length && !X.k) B.marcar(); X.k = k; X.i = 0; X.auto = false; X.rodando = false; X.destino = null; X.pulo = false; X.txt = 'Toque em ▶ para fazer o primeiro passo, ou em ⏩ para ver tudo em sequência.'; por(0); limpar(); barra(); }
  function sair() { clearTimeout(X.seg); if (X.rodando) { X.pulo = true; X.auto = false; S.anim.forEach((a) => { a.ms = 1; }); } X.k = null; barra(); B.dica(DICA[S.ferr] || 'Peças livres: use qualquer ferramenta.'); }
  function barra() {
    const cx = S.ui && S.ui.querySelector('.mq-cv'); if (!cx) return; let b = cx.querySelector('.mq376'); const di = S.ui.querySelector('.mq-dica'); if (di) di.style.display = X.k ? 'none' : ''; if (!X.k) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'mq376'; cx.appendChild(b); b.innerHTML = '<div class="mq376-l"><b class="mq376-n"></b><span class="mq376-acao"></span><button data-r="x" title="Fechar o passo a passo e continuar com as peças como estão">✋ Continuar à mão</button></div><div class="mq376-t" aria-live="polite"></div><input type="range" min="0" step="1" data-r="i" aria-label="Passo"><div class="mq376-b"><button data-r="ini" title="Recomeçar">⏮</button><button data-r="ant" title="Voltar um passo">◀</button><button data-r="prox" class="pri" title="Fazer o próximo passo">▶ Próximo</button><button data-r="auto" title="Fazer todos em sequência">⏩ Automático</button><button data-r="fim" title="Ver pronto">⏭</button><select data-r="vel" title="Velocidade"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select><label><input type="checkbox" data-r="cam" checked> câmera acompanha</label></div>';
      b.addEventListener('click', (e) => { const a = e.target.closest('button'); if (!a) return; e.stopPropagation(); const r = a.dataset.r; if (r === 'prox') { if (X.rodando) { X.pulo = true; S.anim.forEach((q) => { q.ms = 1; }); } else proximo(); } if (r === 'auto') { X.auto = !X.auto; clearTimeout(X.seg); if (X.auto && !X.rodando) { if (X.i >= RO().passos(X.k).length) por(0); proximo(); } barra(); } if (r === 'ant') { X.auto = false; irPara(X.rodando ? X.i : X.i - 1); } if (r === 'ini') { X.auto = false; irPara(0); } if (r === 'fim') { X.auto = false; irPara(1e9); } if (r === 'x') sair(); });
      b.addEventListener('change', (e) => { e.stopPropagation(); const t = e.target; if (t.dataset.r === 'vel') X.vel = +t.value; if (t.dataset.r === 'cam') X.cam = t.checked; if (t.dataset.r === 'i') { X.auto = false; irPara(+t.value); } }); }
    const n = RO().passos(X.k).length, q = (s) => b.querySelector(s); q('.mq376-n').textContent = '📖 ' + RO().EX[X.k].nome + ' · ' + (X.rodando ? 'passo ' + (X.i + 1) + ' de ' + n : X.i + ' de ' + n + ' passos feitos'); q('.mq376-t').textContent = X.txt; const s = q('[data-r=i]'); s.max = n; s.value = X.i; q('[data-r=auto]').classList.toggle('on', X.auto); q('[data-r=auto]').textContent = X.auto ? '⏸ Pausar' : '⏩ Automático'; q('[data-r=prox]').textContent = X.rodando ? '⏵ Pular animação' : '▶ Próximo'; q('[data-r=prox]').disabled = !X.rodando && X.i >= n; q('[data-r=ant]').disabled = !X.i && !X.rodando; if (!X.rodando) q('.mq376-acao').textContent = '';
  }
  function menu(bt) { const v = B.S.ui.querySelector('.mq376-menu'); if (v) { v.remove(); return; } const m = document.createElement('div'); m.className = 'mq376-menu'; m.innerHTML = '<b>Exemplos montados passo a passo</b>' + Object.keys(RO().EX).map((k) => { const x = RO().EX[k]; return '<button data-ex376="' + k + '"><b>' + B.esc(x.nome) + '</b><span>' + B.esc(x.sub) + '. ' + RO().passos(k).length + ' passos.</span></button>'; }).join('') + (B.S.pecas.length ? '<span class="mq-mut">As peças que estão na mesa saem; ↶ traz de volta.</span>' : ''); m.addEventListener('click', (e) => { const b = e.target.closest('[data-ex376]'); e.stopPropagation(); if (b) { m.remove(); comecar(b.dataset.ex376); } }); B.S.ui.querySelector('.mq-cv').appendChild(m); void bt; }
  const CSS = 'body:has(#maq366) .ab363,body:has(#maq366) .sh361-btn{display:none!important}#maq366 button.on{background:#1d4ed8;border-color:#60a5fa}#maq366 .mq-cor376{width:26px;height:26px;padding:0}#maq366 .mq-cor376.on{outline:3px solid #60a5fa;outline-offset:1px}'
    + '#maq366 .mq376{position:absolute;left:10px;right:10px;bottom:8px;max-width:760px;margin:0 auto;background:rgba(15,23,42,.93);border:1px solid #334155;border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;gap:6px}#maq366 .mq376-l{display:flex;gap:10px;align-items:center}#maq366 .mq376-l button{margin-left:auto}#maq366 .mq376-acao{color:#93c5fd}#maq366 .mq376-t{font-size:15px;line-height:1.35;min-height:40px}#maq366 .mq376-b{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#maq366 .mq376 input[type=range]{width:100%;max-width:none;padding:0;margin:0}#maq366 .mq376 button:disabled{opacity:.4;cursor:default}'
    + '#maq366 .mq376-menu{position:absolute;left:10px;top:10px;width:min(420px,calc(100% - 20px));background:#0f172a;border:1px solid #475569;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;z-index:3;max-height:calc(100% - 20px);overflow:auto}#maq366 .mq376-menu button{text-align:left;display:flex;flex-direction:column;gap:2px}#maq366 .mq376-menu button span{opacity:.8;font-size:12px}'
    + '#maq366 canvas{touch-action:none}@media (max-width:760px){#maq366 .mq-meio{flex-direction:column}#maq366 .mq-ferr{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid #2d333b;padding:4px 6px}#maq366 .mq-ferr button{flex:0 0 44px;height:40px}#maq366 .mq-cv{min-height:0}#maq366 .mq-lado{width:auto;max-height:26vh;border-left:0;border-top:1px solid #2d333b}#maq366 .mq-top{max-height:22vh;overflow:auto;padding:4px 6px}#maq366 .mq-top b{font-size:13px}#maq366 .mq376-t{font-size:13px;min-height:34px}#maq366 .mq-meio:has(.mq376) .mq-lado{display:none}#maq366 .mq-cv:has(.mq376) canvas{height:calc(100% - 212px)}#maq366 .mq376{left:0;right:0;bottom:0;height:212px;border-radius:0;box-sizing:border-box;gap:4px;padding:6px 10px}}';
  /** dois dedos: aproximar e deslocar (celular) */
  function pinca(cv) {
    const P = new Map(); let g = null; const med = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { B.soltarTudo(e); const m = med(); g = { m, r: B.S.orb.r, th: B.S.orb.th, ph: B.S.orb.ph }; e.stopImmediatePropagation(); } }, true);
    cv.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (g && P.size === 2) { const m = med(), o = B.S.orb; o.r = Math.max(0.08, Math.min(3, g.r * g.m.d / Math.max(10, m.d))); o.th = g.th - (m.x - g.m.x) * 0.006; o.ph = Math.max(0.05, Math.min(1.52, g.ph - (m.y - g.m.y) * 0.006)); B.posCam(); e.stopImmediatePropagation(); } }, true);
    ['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, (e) => { P.delete(e.pointerId); if (g) { e.stopImmediatePropagation(); if (!P.size) g = null; } }, true));
  }
  function aoAbrir(opc) { S = B.S; T = S.T; X.k = null; X.auto = false; X.rodando = false; X.vel = 1; X.cam = true; if (!document.getElementById('maq376Css')) { const st = document.createElement('style'); st.id = 'maq376Css'; st.textContent = CSS; document.head.appendChild(st); } pinca(S.cv); if (opc.roteiro) comecar(opc.roteiro); }
  function aoFechar() { clearTimeout(X.seg); X.k = null; X.auto = false; arr = null; }
  window.MaqueteFerr376 = { FERR, DICA, O, X, ligar(b) { B = b; }, modelos, baixar, mover, soltar, tecla, limpar, opcoes, clique, mudar, menu, comecar, proximo, irPara, aoAbrir, aoFechar };
})();
