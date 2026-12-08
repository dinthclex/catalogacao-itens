/* =====================================================================================================================
 * js/animacao-filme.js — [311ª rodada, 31/10/2026] CÂMERAS DO CENÁRIO E ANIMAÇÃO DE OBJETOS NO FILME DO DIRETOR (window.AnimFilme)
 *
 * Pedido verbatim: "Deve ser possível colocar várias câmeras no cenário e filmar, fazer takes por meio deles e carrosséis/trilhos nelas também.
 * Os carrosséis nas câmeras, nada mais é do que animação de movimentação e rotação coordenada das câmeras. Pode ser feito em qualquer objeto.
 * Pode ser feito com keyframes ou trilhos que montam uma sequência entre um ponto e outro. [...] Nas trilhas/takes/tomadas de filmes deve ser
 * possível colocar animação nos objetos para participarem da filmagem. Aqui entra as animações também."
 *
 *  • CÂMERAS DO CENÁRIO: as câmeras do mapa (ferramenta Câmera do 2D, map.cameras / map.fotos) viram tomadas "📹 Câmera do cenário": a
 *    tomada filma pela câmera escolhida (posição, altura, direção, inclinação, giro), como o "Ver através desta câmera". No Diretor, "📹＋" põe
 *    uma câmera nova no mapa na pose atual da vista 3D e já cria a tomada.
 *  • ANIMAÇÃO ("🎞️ Animação", trilhas A1, A2…): uma faixa anima UM alvo (objeto ou câmera do cenário) durante o seu intervalo:
 *      – keyframes: deslocamentos (Δx, Δy, Δz em metros) e giro (°) em pontos da faixa (0–100 %), interpolados (suave ou constante);
 *      – trilho: pontos no mundo (x, altura, z) — o alvo percorre o caminho com velocidade constante (curva Catmull-Rom centrípeta) e,
 *        opcionalmente, vira para a direção do caminho;
 *      – carrossel (órbita): gira em volta de um centro (raio, voltas, altura) — numa câmera, olhando para o centro.
 *    Repetir: uma vez, em ciclo ou vai-e-vem (n vezes). Antes da 1ª faixa o alvo fica no lugar; depois da última, fica onde a faixa terminou
 *    (desligável: "volta ao lugar").
 *  • O mapa NÃO muda: o deslocamento é aplicado só no desenho do quadro (Engine3D._olTransf.anim, ver engine3d.js `_aplicarTransf`) e some ao
 *    fechar o Diretor. Funciona na prévia do cursor, no ▶ e na renderização quadro a quadro.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CT = () => window.CinemaTour, E = () => window.View3D && View3D._engine;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, angD = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const suave = (u) => u * u * (3 - 2 * u);
  const mapa = () => (CT() && CT().mapa && CT().mapa()) || (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;

  /* ═════════ alvos ═════════ */
  /** câmeras do cenário: map.fotos (achatado: câmeras novas + fotos legadas posicionadas) ou map.cameras */
  function cameras(m) { m = m || mapa(); if (!m) return []; const f = (m.fotos || []).filter((c) => c && Number.isFinite(+c.x) && Number.isFinite(+c.y)); return f.length ? f : (m.cameras || []); }
  const camera = (m, id) => cameras(m).find((c) => c.id === id) || null;
  function poseBaseCamera(m, c) { const H = +m.alturaPiso || 2.8; return { x: +c.x, y: (+c.piso || 0) * H + (c.altura != null ? +c.altura : 1.6), z: +c.y, yaw: Math.PI - (+c.dirAngulo || 0), pitch: +c.rotPerp || 0, roll: +c.roll || 0 }; }
  function baseObjeto(m, o) { const H = +m.alturaPiso || 2.8; return { x: +o.x || 0, y: (+o.piso || 0) * H + (+o.elevacao || 0), z: +o.y || 0, ang: +o.angulo || 0 }; }
  function alvoDe(m, alvo) { if (!alvo || !alvo.id) return null; if (alvo.lista === 'cameras') { const c = camera(m, alvo.id); return c ? { tipo: 'camera', c, base: poseBaseCamera(m, c) } : null; } const o = (m.objects || []).find((x) => x.id === alvo.id); return o ? { tipo: 'objeto', o, base: baseObjeto(m, o) } : null; }

  /* ═════════ trilho: curva por comprimento ═════════ */
  function curva(pts) {
    if (!pts || !pts.length) return null; if (pts.length === 1) return { s: [{ x: pts[0].x, y: pts[0].y || 0, z: pts[0].z, l: 0 }], L: 0 };
    const P = pts.map((p) => ({ x: +p.x, y: +p.y || 0, z: +p.z })), s = [];
    const crc = (a, b, c, d, t) => { const dd = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z))), t1 = dd(a, b), t2 = t1 + dd(b, c), t3 = t2 + dd(c, d), u = lerp(t1, t2, t); const L = (p, q, ta, tb) => { const w = (u - ta) / (tb - ta); return { x: lerp(p.x, q.x, w), y: lerp(p.y, q.y, w), z: lerp(p.z, q.z, w) }; }; const A1 = L(a, b, 0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
    const ext = (p, q) => ({ x: 2 * p.x - q.x, y: 2 * p.y - q.y, z: 2 * p.z - q.z });
    for (let i = 0; i < P.length - 1; i++) { const p0 = i ? P[i - 1] : ext(P[0], P[1]), p3 = i + 2 < P.length ? P[i + 2] : ext(P[i + 1], P[i]), n = Math.max(2, Math.ceil(Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z) / 0.4)); for (let j = 0; j < n; j++) s.push(crc(p0, P[i], P[i + 1], p3, j / n)); }
    s.push(Object.assign({}, P[P.length - 1])); let L = 0; s.forEach((p, i) => { if (i) L += Math.hypot(p.x - s[i - 1].x, p.y - s[i - 1].y, p.z - s[i - 1].z); p.l = L; });
    return { s, L };
  }
  const _curvas = new Map();
  /** [312ª] curva no modo escolhido no editor (CurvaTrilho: suave | cantos | aproximada | reta) */
  function curvaModo(pts, modo, raio) {
    if (!modo || modo === 'suave' || !window.CurvaTrilho || !pts || pts.length < 2) return curva(pts);
    const s = CurvaTrilho.densificar(pts, modo, { raio, passo: 0.4 }).map((c) => ({ x: c.x, y: c.y, z: c.z })); let L = 0; s.forEach((p, i) => { if (i) L += Math.hypot(p.x - s[i - 1].x, p.y - s[i - 1].y, p.z - s[i - 1].z); p.l = L; }); return { s, L };
  }
  function curvaDe(pts, modo, raio) { const k = JSON.stringify(pts) + '|' + (modo || '') + '|' + (raio || ''); let c = _curvas.get(k); if (!c) { c = curvaModo(pts, modo, raio); _curvas.set(k, c); if (_curvas.size > 60) _curvas.delete(_curvas.keys().next().value); } return c; }
  function noCaminho(C, u) {
    const s = C.s, l = cl(u, 0, 1) * C.L; let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (s[md].l <= l) lo = md; else hi = md; }
    const a = s[lo], b = s[hi], w = b.l > a.l ? (l - a.l) / (b.l - a.l) : 0; return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), z: lerp(a.z, b.z, w), dx: b.x - a.x, dz: b.z - a.z };
  }

  /* ═════════ avaliação de uma faixa ═════════ */
  /** u da faixa no tempo t do filme (repetição: uma | ciclo | vaivem; vezes ≥ 1) */
  function uDe(tk, t) {
    const d = Math.max(0.2, +tk.dur || 1), r = (t - (+tk.inicio || 0)) / d, n = Math.max(1, Math.round(+tk.vezes || 1));
    if (tk.repetir === 'ciclo' || tk.repetir === 'vaivem') { const x = cl(r, 0, 1) * n; let f = x >= n ? 1 : x - Math.floor(x); if (tk.repetir === 'vaivem') { const k = Math.floor(x); f = (k % 2 === 1) ? 1 - f : f; if (x >= n) f = n % 2 === 0 ? 0 : 1; } return f; }
    return cl(r, 0, 1);
  }
  /** deslocamento {dx,dy,dz,dr} (dr em radianos, no sentido do "ângulo" do objeto) — e, numa câmera, a pose inteira quando o modo a define */
  function avaliar(tk, u, alvo) {
    const b = alvo.base, e = tk.easing === 'linear' ? u : suave(u), out = { dx: 0, dy: 0, dz: 0, dr: 0, pose: null };
    if ((tk.modo || 'keyframes') === 'keyframes') {
      const K = (tk.kfs || []).slice().sort((a, b2) => a.u - b2.u); if (!K.length) return out;
      let a = K[0], z = K[K.length - 1], w = 0; if (u <= a.u) z = a; else if (u >= z.u) a = z; else { for (let i = 0; i < K.length - 1; i++) if (u >= K[i].u && u <= K[i + 1].u) { a = K[i]; z = K[i + 1]; break; } w = z.u > a.u ? (u - a.u) / (z.u - a.u) : 0; if (tk.easing !== 'linear') w = suave(w); }
      out.dx = lerp(+a.dx || 0, +z.dx || 0, w); out.dy = lerp(+a.dy || 0, +z.dy || 0, w); out.dz = lerp(+a.dz || 0, +z.dz || 0, w); out.dr = lerp(+a.giro || 0, +z.giro || 0, w) * Math.PI / 180;
      return out;
    }
    if (tk.modo === 'trilho') {
      const C = curvaDe((tk.trilho && tk.trilho.pts) || [], tk.trilho && tk.trilho.suave, tk.trilho && tk.trilho.raio); if (!C) return out; const p = noCaminho(C, e), p0 = noCaminho(C, 0.0005);
      if (alvo.tipo === 'camera') { const pose = { x: p.x, y: p.y, z: p.z, yaw: b.yaw, pitch: b.pitch, roll: b.roll }; if (!tk.trilho || tk.trilho.orientar !== false) { if (Math.hypot(p.dx, p.dz) > 1e-6) { pose.yaw = Math.atan2(-p.dx, p.dz); pose.pitch = +tk.trilho.pitch || 0; } } if (tk.olharPara) Object.assign(pose, olhar(pose, tk.olharPara)); out.pose = pose; return out; }
      out.dx = p.x - b.x; out.dz = p.z - b.z; out.dy = p.y; if (!tk.trilho || tk.trilho.orientar !== false) { const h = Math.atan2(p.dz, p.dx), h0 = Math.atan2(p0.dz, p0.dx); if (Math.hypot(p.dx, p.dz) > 1e-6 && Math.hypot(p0.dx, p0.dz) > 1e-6) out.dr = angD(h0, h); }
      return out;
    }
    if (tk.modo === 'orbita') {
      const o = tk.orbita || {}, cx = o.cx != null ? +o.cx : b.x, cz = o.cz != null ? +o.cz : b.z, R = Math.max(0.1, +o.raio || 5), a0 = o.a0g != null ? +o.a0g * Math.PI / 180 : Math.atan2(b.z - cz, b.x - cx), a = a0 + (+o.voltas || 1) * 2 * Math.PI * e;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R;
      if (alvo.tipo === 'camera') { const y = o.altura != null ? +o.altura : b.y, pose = { x, y, z, yaw: b.yaw, pitch: b.pitch, roll: 0 }; if (o.olharCentro !== false) Object.assign(pose, olhar(pose, { x: cx, y: o.alvoY != null ? +o.alvoY : Math.max(0, y - R * 0.35), z: cz })); out.pose = pose; return out; }
      out.dx = x - b.x; out.dz = z - b.z; out.dy = +o.altura || 0; if (o.orientar !== false) out.dr = a - a0;   /* andando no círculo, a direção muda o mesmo que o ângulo */
      return out;
    }
    return out;
  }
  const olhar = (p, a) => { const dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z; return { yaw: Math.atan2(-dx, dz), pitch: Math.atan2(-dy, Math.hypot(dx, dz) || 1e-6) }; };

  /* ═════════ estado de todos os alvos no instante t ═════════ */
  const faixas = (F) => ((F && F.tomadas) || []).filter((tk) => tk.tipo === 'anim' && tk.alvo && tk.alvo.id && !tk.mudo);
  /** faixa que manda num alvo em t: a que cobre t na trilha mais alta; senão a última que terminou antes (fica onde parou, se "manter") */
  function faixaEm(F, chave, t) {
    const ordem = (F.trilhas || []).map((x) => x.id), mudas = new Set((F.trilhas || []).filter((x) => x.mudo).map((x) => x.id));
    let cobre = null, antes = null;
    faixas(F).forEach((tk) => { if ((tk.alvo.lista || 'objects') + ':' + tk.alvo.id !== chave || mudas.has(tk.trilha)) return; const t0 = +tk.inicio || 0, t1 = t0 + Math.max(0.2, +tk.dur || 1);
      if (t >= t0 && t < t1) { if (!cobre || ordem.indexOf(tk.trilha) > ordem.indexOf(cobre.trilha)) cobre = tk; }
      else if (t >= t1 && tk.manter !== false) { if (!antes || t1 > (+antes.inicio || 0) + Math.max(0.2, +antes.dur || 1)) antes = tk; } });
    return cobre ? { tk: cobre, u: uDe(cobre, t) } : antes ? { tk: antes, u: uDe(antes, (+antes.inicio || 0) + Math.max(0.2, +antes.dur || 1)) } : null;
  }
  /** Map(id do objeto → {dx,dy,dz,dr}) dos objetos animados em t */
  function transformacoesEm(F, t, m) {
    m = m || mapa(); const out = new Map(); if (!F || !m) return out; const vistos = new Set();
    faixas(F).forEach((tk) => { const ch = (tk.alvo.lista || 'objects') + ':' + tk.alvo.id; if (vistos.has(ch) || tk.alvo.lista === 'cameras') return; vistos.add(ch); const f = faixaEm(F, ch, t); if (!f) return; const a = alvoDe(m, f.tk.alvo); if (!a) return; const r = avaliar(f.tk, f.u, a); if (r.dx || r.dy || r.dz || r.dr) out.set(tk.alvo.id, { dx: r.dx, dy: r.dy, dz: r.dz, dr: r.dr }); });
    return out;
  }
  /** pose da câmera do cenário `camId` no instante t (com a animação dela, se houver) */
  function poseCameraCena(m, camId, F, t) {
    m = m || mapa(); const c = m && camera(m, camId); if (!c) return null; const base = poseBaseCamera(m, c);
    const f = F && faixaEm(F, 'cameras:' + camId, t); if (!f) return Object.assign({}, base);
    const r = avaliar(f.tk, f.u, { tipo: 'camera', c, base }); if (r.pose) return r.pose;
    const yaw = base.yaw + r.dr; return { x: base.x + r.dx, y: base.y + r.dy, z: base.z + r.dz, yaw, pitch: base.pitch, roll: base.roll };
  }
  /** aplica no desenho (Engine3D._olTransf.anim) */
  function aplicar(F, t) { const eg = E(); if (!eg) return; if (!eg._olTransf) eg._olTransf = {}; const T = transformacoesEm(F, t); if (T.size) eg._olTransf.anim = T; else delete eg._olTransf.anim; }
  function limpar() { const eg = E(); if (eg && eg._olTransf) delete eg._olTransf.anim; }

  /* ═════════ ajudas para o Diretor ═════════ */
  /** pontos de um trilho em círculo em volta de (cx, cz) */
  function circulo(cx, cz, raio, n, altura) { n = Math.max(6, n || 16); const out = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; out.push({ x: +(cx + Math.cos(a) * raio).toFixed(2), y: +(altura || 0), z: +(cz + Math.sin(a) * raio).toFixed(2) }); } return out; }
  /** valores interpolados de keyframes em u (para "＋ keyframe no cursor" começar do que já está) */
  function kfEm(tk, u) { const r = avaliar(Object.assign({}, tk, { modo: 'keyframes' }), u, { tipo: 'objeto', base: { x: 0, y: 0, z: 0, ang: 0 } }); return { u: +u.toFixed(3), dx: +r.dx.toFixed(3), dy: +r.dy.toFixed(3), dz: +r.dz.toFixed(3), giro: +(r.dr * 180 / Math.PI).toFixed(1) }; }
  function rotuloAlvo(m, alvo) { const a = alvoDe(m, alvo); if (!a) return '(alvo apagado)'; return a.tipo === 'camera' ? '📹 ' + (a.c.nome || 'Câmera') : (a.o.nome || a.o.tipo); }

  window.AnimFilme = { cameras, camera, poseBaseCamera, baseObjeto, alvoDe, avaliar, uDe, faixaEm, transformacoesEm, poseCameraCena, aplicar, limpar, circulo, kfEm, rotuloAlvo, curva };
})();
