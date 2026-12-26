/* js/eletrica/placa-abrir-377.js — [377ª, lote 3] ABRIR E FECHAR TOMADAS E INTERRUPTORES pelo E (window.PlacaAbrir377).
 *
 * Pedido (verbatim): "Sobre os objetos 'Conjunto clássico tomada + 2 interruptores (4×2)', 'Conjunto clássico tomada 10 A + interruptor (4×2)',
 *   'Conjunto interruptor + tomada 10 A (4×2)', deve ser possível abrir e fechar (desparafusando e parafusando os parafusos para os que os tiverem)."
 *
 * O interior (módulos, bornes, fios, caixa) já existia, mas só abria por um botão das propriedades, sem animação, e os parafusos continuavam presos na
 *   placa deitada no chão. Agora, no Ver em 3D, mirando a PLACA (fora da tecla e do vão da tomada), o E abre e fecha:
 *   • linha clássica: os dois parafusos giram e saem, a placa desce para o chão e o suporte com os módulos sai da caixa, preso pelos fios;
 *   • linha moderna: a placa é de encaixe (sai primeiro); os dois parafusos são os do suporte, atrás dela.
 * Fechar faz o caminho contrário. Vale para todas as tomadas e interruptores do app (os mesmos dados de sempre: obj.placa.semTampa).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cl = (v) => Math.max(0, Math.min(1, v)), sv = (u) => u * u * (3 - 2 * u); let A = null;   /* animação em curso */
  const rtDe = (id) => { const E = window.View3D && View3D._engine; return E && E._elDisp && E._elDisp.get(id); };
  const DUR = 3.1;
  /** pose de cada parte no instante t (0 = fechada; DUR = aberta) */
  function pose(a, t) {
    const T = a.T, q = a.q, cla = q.cla, f = cla ? { p: [0, 0.75], placa: 1.65, puxa: 2.4 } : { placa: 0, p: [0.8, 1.45], puxa: 2.5 };
    const u = sv(cl((t - f.placa) / 0.7)), P0 = new T.Vector3(0, 0, q.z0), P1 = a.pl.p, meio = new T.Vector3(0, 0, q.z0 + 0.06);
    const k1 = cl(u / 0.35), k2 = cl((u - 0.35) / 0.65); q.placa.position.copy(k2 > 0 ? new T.Vector3().lerpVectors(meio, P1, k2) : new T.Vector3().lerpVectors(P0, meio, k1)); q.placa.rotation.set(-Math.PI / 2 * k2, 0, 0);
    q.paraf.forEach((n, i) => {
      const r = a.pf[i], s = i ? 1 : -1, z = q.z0 + (cla ? q.zp : 0.0035), l0 = new T.Vector3(0, s * q.sy, z), l1 = l0.clone().add(new T.Vector3(0, 0, 0.026)), d = t - f.p[i], g = cl(d / 0.8), v = sv(cl((d - 0.8) / 0.45)); if (!cla && t < 0.3) { n.visible = false; } else n.visible = true;
      if (v <= 0) { n.position.lerpVectors(l0, l1, g); n.rotation.set(0, 0, g * Math.PI * 2 * 7); } else { n.position.lerpVectors(l1, r.p, v); n.rotation.set(r.r.x * v, r.r.y * v, r.r.z * v); }
    });
    q.frente.position.z = q.z0 + a.pux * sv(cl((t - f.puxa) / 0.6));
  }
  function iniciar(id, abrir) {
    if (A) return false; const ED = window.EletricaDisp, V = window.View3D; if (!ED || !V || !V._engine) return false;
    if (abrir) { if (!ED.tampa(id, false)) return false; }
    const rt = rtDe(id), q = rt && rt.abre377; if (!q) return false; const a = { id, abrir, t: 0, q, T: V._engine.THREE, pl: { p: q.placa.position.clone() }, pf: q.paraf.map((n) => ({ p: n.position.clone(), r: n.rotation.clone() })), pux: q.frente.position.z - q.z0 }; A = a; pose(a, abrir ? 0 : DUR); return true;
  }
  function quadro(dt) {
    if (!A) return; A.t += Math.min(dt, 0.1); const rt = rtDe(A.id); if (!rt || rt.abre377 !== A.q) { A = null; return; } const f = cl(A.t / DUR) * DUR; pose(A, A.abrir ? f : DUR - f);
    if (A.t >= DUR) { const a = A; A = null; if (!a.abrir) window.EletricaDisp.tampa(a.id, true); }
  }
  /** a mira está na placa, longe das teclas e dos vãos dos módulos? (com ela aberta, vale qualquer parte) */
  function naPlaca(m, o) {
    const rt = rtDe(o.id); if (!rt || rt.tipo !== 'disp') return false; if (o.placa && o.placa.semTampa) return true; for (let p = m.malha; p; p = p.parent) { const e = p.userData && p.userData.elParte; if (e === 'tecla') return false; if (e && String(e).indexOf('parafuso377') === 0) return true; }
    const l = rt.grupo.worldToLocal(m.ponto.clone()); return !window.EletricaDisp.posModulos(o).some((q) => { const a = 0.0235, b = 0.0125, dx = Math.abs(l.x - q.x), dy = Math.abs(l.y - q.y); return q.inteiro || (q.rot ? dx < b && dy < a : dx < a && dy < b); });
  }
  (function reg(n) {
    const I = window.Interacao, E = window.EnvironmentTimeSystem, ED = window.EletricaDisp; if (!I || !I.registrar || !E || !E.porQuadro || !ED || !ED.posModulos) { if (n < 200) setTimeout(() => reg(n + 1), 300); return; } if (I._placa377) return; I._placa377 = true; E.porQuadro.push((dt) => quadro(dt || 0.016));
    I.registrar({ id: 'placa-abre377', prioridade: 6, alvo(m) {
      const o = m && m.obj; if (!o || A || m.dist > 2.5 || !m.ponto || !ED.temDisp(o) || (o.placa && o.placa.aberto) || !naPlaca(m, o)) return null; const fora = !!(o.placa && o.placa.semTampa), cla = ED.linhaDe ? ED.linhaDe(o) === 'classica' : false;
      return { rotulo: fora ? 'pôr a placa e parafusar' : cla ? 'desparafusar e tirar a placa' : 'desencaixar a placa e soltar o suporte', executar: () => iniciar(o.id, !fora) };
    } });
  })(0);
  window.PlacaAbrir377 = { iniciar, get animando() { return !!A; } };
})();
