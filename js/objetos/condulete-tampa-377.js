/* js/objetos/condulete-tampa-377.js — [377ª, lote 3] TAMPA DO CONDULETE que abre de verdade (window.CondulTampa377).
 *
 * Pedido (verbatim): "Sobre os objetos 'Condulete', deve ser possível tirar a tampa (desparafusando e parafusando os parafusos), deve ter um interior
 *   e aberturas verdadeiras."
 *
 * O corpo oco, as bocas e as partes soltas são feitos em js/cabletray/ct-tubos.js (pecaCondulete/tampaCondulete). Aqui: E no Ver em 3D tira e põe cada
 *   parafuso (ele gira enquanto sai) e a tampa. Fora do lugar, as peças descansam na mesa ou no chão logo abaixo; se não houver apoio perto, ficam
 *   com você e voltam na hora de recolocar. O que está aberto é gravado no objeto (obj.condulete377). Vale para o condulete avulso e para os que as
 *   rotas de eletroduto põem sozinhas.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const toast = (t, d) => { try { window.Utils && Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const repouso = new Map();   /* 'obj|i|parte' → { p, q } no mundo (só nesta sessão) */
  let anims = [], tV = 0;
  const nosDe = (eng, o) => (window.Desempenho ? Desempenho.nos(eng, o).slice() : (eng._group ? eng._group.children : []).filter((n) => n.userData && n.userData.pick && n.userData.pick.ref === o));
  const quadros = (eng, o) => { const L = []; nosDe(eng, o).forEach((n) => n.traverse((x) => { if (x.userData && x.userData.condulete377) L.push(x); })); return L; };
  const est = (o, i) => { const s = (o.condulete377 && o.condulete377[i]) || {}; return { p: (s.p || [0, 0]).slice(), t: s.t || 0 }; };
  const parteDe = (f, nome) => f.children.find((c) => c.userData.parte === nome);
  const NOME = (k) => (k < 0 ? 'tampa377' : 'parafuso377:' + k);
  function gravar(view, o, i, s) { const c = Object.assign({}, o.condulete377); if (!s.t && !s.p[0] && !s.p[1]) delete c[i]; else c[i] = s; if (Object.keys(c).length) o.condulete377 = c; else delete o.condulete377; try { DB.saveMap(view._map); } catch (e) { /* ignora */ } }
  /** põe cada parte no lugar que o estado manda (usado depois de qualquer reconstrução) */
  function aplicar(eng, o) {
    const T = eng.THREE; quadros(eng, o).forEach((f) => {
      const q = f.userData.condulete377, s = est(o, q.i); [-1, 0, 1].forEach((k) => {
        if (anims.some((a) => a.o === o && a.i === q.i && a.k === k)) return; const n = parteDe(f, NOME(k)); if (!n) return; const fora = k < 0 ? s.t : s.p[k];
        if (!fora) { n.visible = true; n.quaternion.identity(); n.position.set(k < 0 ? 0 : (k ? 1 : -1) * q.xf, 0, q.ht + (k < 0 ? 0 : 0.0026)); return; }
        const r = repouso.get(o.id + '|' + q.i + '|' + k); if (!r) { n.visible = false; return; }
        n.visible = true; f.updateMatrixWorld(true); const inv = new T.Matrix4().copy(f.matrixWorld).invert(), fq = new T.Quaternion(); f.getWorldQuaternion(fq); n.position.copy(r.p).applyMatrix4(inv); n.quaternion.copy(fq.invert().multiply(r.q));
      });
    });
  }
  /** lugar de descanso (mundo) de uma parte: logo abaixo, na frente do condulete, até 45 cm; null = fica com você */
  function acharApoio(view, o, f, k) {
    const eng = view._engine, T = eng.THREE, q = f.userData.condulete377; f.updateMatrixWorld(true); const fq = new T.Quaternion(); f.getWorldQuaternion(fq); const n = new T.Vector3(0, 0, 1).applyQuaternion(fq), lad = new T.Vector3(0, 1, 0).applyQuaternion(fq), cp = new T.Vector3(1, 0, 0).applyQuaternion(fq), c = f.getWorldPosition(new T.Vector3());
    const horiz = Math.abs(n.y) < 0.7 ? n.clone().setY(0).normalize() : (Math.abs(lad.y) < 0.7 ? lad : cp).clone().setY(0).normalize(), al = new T.Vector3(-horiz.z, 0, horiz.x), afast = (Math.abs(n.y) < 0.7 ? q.ht : q.hw) + 0.018 + q.hw;
    const o0 = c.clone().addScaledVector(horiz, k < 0 ? afast : afast + 0.004).addScaledVector(al, k < 0 ? 0 : (k ? 1 : -1) * (q.hl + 0.02)); o0.y += 0.05; const rc = new T.Raycaster(o0, new T.Vector3(0, -1, 0), 0, 0.5), meus = new Set(nosDe(eng, o)), h = rc.intersectObjects(eng._group.children.filter((x) => !meus.has(x)), true).find((x) => x.object.isMesh && x.object.visible && x.face && x.face.normal);
    if (!h) return null; const base = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(al, horiz.clone(), new T.Vector3(0, 1, 0)));
    if (k < 0) return { p: h.point.clone().add(new T.Vector3(0, 0.0014, 0)), q: base }; return { p: h.point.clone().add(new T.Vector3(0, 0.0037, 0)), q: base.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2)) };
  }
  /** anima a parte k (−1 = tampa; 0/1 = parafusos): saindo (true) ou voltando */
  function mover(view, o, f, k, sair, fim) {
    const eng = view._engine, T = eng.THREE, q = f.userData.condulete377, n = parteDe(f, NOME(k)); if (!n) { fim && fim(); return; } const ch = o.id + '|' + q.i + '|' + k; f.updateMatrixWorld(true);
    const lug = new T.Vector3(k < 0 ? 0 : (k ? 1 : -1) * q.xf, 0, q.ht + (k < 0 ? 0 : 0.0026)), solto = lug.clone().add(new T.Vector3(0, 0, k < 0 ? 0.03 : 0.0125)); let r = repouso.get(ch) || null; if (sair) { r = acharApoio(view, o, f, k); if (r) repouso.set(ch, r); else repouso.delete(ch); }
    const inv = new T.Matrix4().copy(f.matrixWorld).invert(), fq = new T.Quaternion(); f.getWorldQuaternion(fq); const mao = solto.clone().add(new T.Vector3(0, 0, 0.12)), fp = r ? r.p.clone().applyMatrix4(inv) : mao, fqr = r ? fq.clone().invert().multiply(r.q) : new T.Quaternion();
    n.visible = true; anims.push({ o, i: q.i, k, sair, t: 0, d1: k < 0 ? 0.35 : 0.9, d2: 0.45, lug, solto, fp, fqr, some: !r, fim, view });
  }
  function quadro(dt, view) {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._group) return; tV += dt;
    if (tV > 0.5) { tV = 0; const L = (V._map && V._map.objects) || []; for (const o of L) if (o.condulete377) aplicar(eng, o); }
    if (!anims.length) return; const T = eng.THREE, acab = [];
    anims.forEach((a) => {
      const f = quadros(eng, a.o).find((x) => x.userData.condulete377.i === a.i), n = f && parteDe(f, NOME(a.k)); a.t += Math.min(dt, 0.1); if (!n) { acab.push(a); return; } const tot = a.d1 + a.d2, t = a.sair ? a.t : tot - a.t;   /* a volta é o mesmo caminho ao contrário */
      if (t <= a.d1) { const u = Math.max(0, t / a.d1); n.position.lerpVectors(a.lug, a.solto, u); n.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), a.k < 0 ? 0 : u * Math.PI * 2 * 6); }
      else { const u = Math.min(1, (t - a.d1) / a.d2), s = u * u * (3 - 2 * u); n.position.lerpVectors(a.solto, a.fp, s); n.position.z += a.some ? 0 : Math.sin(Math.PI * s) * 0.02; n.quaternion.slerpQuaternions(new T.Quaternion(), a.fqr, s); }
      n.visible = true; if (a.t >= tot) acab.push(a);
    });
    if (acab.length) { anims = anims.filter((a) => !acab.includes(a)); acab.forEach((a) => { if (!a.sair) repouso.delete(a.o.id + '|' + a.i + '|' + a.k); aplicar(eng, a.o); if (a.fim) a.fim(); }); }
  }
  const ocupado = (o, i) => anims.some((a) => a.o === o && a.i === i);
  function parafuso(view, o, f, k, sair, fim) { const i = f.userData.condulete377.i, s = est(o, i); s.p[k] = sair ? 1 : 0; gravar(view, o, i, s); mover(view, o, f, k, sair, fim); }
  function tampa(view, o, f, sair, fim) { const i = f.userData.condulete377.i, s = est(o, i); s.t = sair ? 1 : 0; gravar(view, o, i, s); mover(view, o, f, -1, sair, () => { if (sair && !repouso.get(o.id + '|' + i + '|-1')) toast('A tampa e os parafusos ficaram com você'); fim && fim(); }); }
  function abrir(view, o, f) { const s = est(o, f.userData.condulete377.i); const L = [0, 1].filter((k) => !s.p[k]); const vai = () => { const k = L.shift(); if (k == null) { tampa(view, o, f, true); return; } parafuso(view, o, f, k, true, vai); }; vai(); }
  function fechar(view, o, f) { const i = f.userData.condulete377.i; const pf = () => { const s = est(o, i), k = [0, 1].find((q) => s.p[q]); if (k != null) parafuso(view, o, f, k, false, pf); }; if (est(o, i).t) tampa(view, o, f, false, pf); else pf(); }
  /** condulete sob a mira: o quadro da parte apontada ou o mais perto do ponto (as rotas têm vários) */
  function sobMira(m, view) {
    const o = m && m.obj; if (!o || !/^ct-ed-|^ct-eletroduto/.test(o.tipo) || m.dist > 3) return null; for (let p = m.malha; p; p = p.parent) if (p.userData && p.userData.condulete377) return { o, f: p, parte: m.parte };
    const L = quadros(view._engine, o); if (!L.length) return null; const T = view._engine.THREE, v = new T.Vector3(); let b = null, bd = 1e9; L.forEach((f) => { const d = f.getWorldPosition(v).distanceTo(m.ponto) - f.userData.condulete377.hl; if (d < bd) { bd = d; b = f; } }); return b && bd < 0.03 ? { o, f: b, parte: null } : null;
  }
  (function reg(n) {
    const I = window.Interacao, E = window.EnvironmentTimeSystem; if (!I || !I.registrar || !E || !E.porQuadro) { if (n < 200) setTimeout(() => reg(n + 1), 300); return; } if (I._cond377) return; I._cond377 = true; E.porQuadro.push((dt, v) => quadro(dt || 0.016, v));
    const A = (id, pr, fn) => I.registrar({ id, prioridade: pr, alvo(m, view) { const c = sobMira(m, view); if (!c || ocupado(c.o, c.f.userData.condulete377.i)) return null; const s = est(c.o, c.f.userData.condulete377.i); return fn(c, s, view); } });
    A('cond-paraf377', 26, (c, s, view) => { const k = /^parafuso377:(\d)/.exec(c.parte || ''); if (!k || s.t) return null; const q = +k[1]; return { rotulo: s.p[q] ? 'parafusar este parafuso da tampa' : 'desparafusar este parafuso da tampa', executar: () => parafuso(view, c.o, c.f, q, !s.p[q]) }; });
    A('cond-abre377', 25, (c, s, view) => (s.t ? null : { rotulo: s.p[0] && s.p[1] ? 'tirar a tampa do condulete' : 'tirar os parafusos e a tampa do condulete', executar: () => abrir(view, c.o, c.f) }));
    A('cond-fecha377', 24, (c, s, view) => (s.t || s.p[0] || s.p[1] ? { rotulo: s.t ? 'pôr a tampa do condulete e parafusar' : 'pôr os parafusos da tampa', executar: () => fechar(view, c.o, c.f) } : null));
  })(0);
  window.CondulTampa377 = { quadros, est, abrir, fechar, parafuso, tampa, aplicar, get mexendo() { return anims.length; } };
})();
