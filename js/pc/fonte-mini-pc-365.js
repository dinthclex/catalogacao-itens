/* =====================================================================================================================
 * js/pc/fonte-mini-pc-365.js — [365ª rodada, lote 5] FONTE EXTERNA DO MINI PC COM OS DOIS PLUGUES DE VERDADE (window.FonteMiniPC365)
 *
 * Pedido (resumo): "numa extremidade tem que ter o conector para ligar a uma tomada elétrica e, no outro lado, o conector para ligar no
 * conector específico do mini PC do catálogo. Deve haver encaixe para ambos os conectores em ambas extremidades e ser funcional.
 * Certifique-se de que nas extremidades de cada parte há ligação da malha, para que não fique apenas próximo e sem uma conexão real."
 *
 * Antes: os dois cabos terminavam no ar (sem plugue) e não iam a lugar nenhum. Agora:
 *  • lado DC: cabo → alívio de tensão → corpo do plugue → ponta retangular amarela (o "slim tip" de 11 × 4,5 mm da entrada DC do mini PC);
 *  • lado AC: plugue C6 ("Mickey") na fonte → cabo → plugue de tomada NBR 14136 (2 pinos de 4 mm);
 *  • cada cabo COMEÇA dentro do alívio/corpo de um plugue e TERMINA dentro do outro (as malhas se sobrepõem: nada fica só "perto");
 *  • ENCAIXE: na janela de propriedades, "Mini PC" e "Tomada" (o mais próximo é escolhido sozinho, até 2 m). Encaixado, o plugue fica
 *    DENTRO do conector (a ponta entra na entrada DC da traseira do mini PC; os pinos entram na tomada) e o cabo faz o caminho até lá,
 *    deitado na mesa. Sem um deles, o plugue fica deitado na mesa. O estado vai para o objeto: dcLigadoA365 / tomadaLigada365.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.FonteMiniPC365) return;
  const rotY = (a) => (window.objAnguloToRotY ? objAnguloToRotY(a || 0) : -(a || 0));
  let _md = null; const mapa = () => (window.MapView && MapView._map) || _md || (window.View3D && View3D._engine && View3D._engine.mapData) || null;
  const rot = (x, z, t) => [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)];   /* R_y(t) aplicado em (x, z) */
  function paraLocal(o, w) { const t = rotY(o.angulo), d = rot(w[0] - o.x, w[2] - o.y, -t); return [d[0], w[1] - (+o.elevacao || 0), d[1]]; }
  function dirLocal(o, n) { const t = rotY(o.angulo), d = rot(n[0], n[2], -t); return [d[0], n[1], d[1]]; }
  /** ponto/normal (mundo) da entrada DC de um mini PC */
  function portaDC(pc) {
    const P = window.MiniPC357 && MiniPC357.portas ? MiniPC357.portas(pc).find((q) => q.id === 'ac') : null; if (!P) return null;
    const t = rotY(pc.angulo), a = rot(P.local[0], P.local[2], t), n = rot(P.normal[0], P.normal[2], t);
    return { p: [pc.x + a[0], (+pc.elevacao || 0) + P.local[1], pc.y + a[1]], n: [n[0], 0, n[1]] };
  }
  /** centro/normal (mundo) da face de uma tomada */
  function faceTomada(tm) {
    const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tm.tipo]) || { w: 0.08, d: 0.03, h: 0.12, y0: 0.3 }, t = rotY(tm.angulo), d = (+tm.profundidade || pf.d || 0.03) / 2, a = rot(0, d, t), n = rot(0, 1, t);
    return { p: [tm.x + a[0], (+tm.elevacao || 0) + (tm.semY0 ? 0 : (pf.y0 || 0)) + (+tm.altura || pf.h || 0.12) / 2, tm.y + a[1]], n: [n[0], 0, n[1]] };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function alvo(o, campo, filtro, auto) {
    const m = mapa(); if (!m) return null; const L = m.objects || [];
    if (o[campo] === false) return null;
    if (o[campo]) return L.find((x) => x.id === o[campo] && filtro(x)) || null;
    if (!auto) return null; let best = null, bd = 2; L.forEach((x) => { if (x !== o && filtro(x)) { const d = dist(o, x); if (d < bd) { bd = d; best = x; } } }); return best;
  }
  /* [378ª] mini PC que já tem o cabo de força ligado (o cabo já leva a fonte dele) não recebe outro plugue na mesma entrada */
  const comCabo = (x) => { const S = window.PCSim, m = mapa(); return !!(S && m && S.caboNaPorta && S.caboNaPorta(m, x.id, 'ac')); };
  const ehMini = (x) => x.tipo === 'pc_mini' && !comCabo(x);
  const ehTomada = (x) => /^tomada/.test(x.tipo || '');
  const ehFonte = (x) => x.tipo === 'fonte-mini-pc-357';
  /** [378ª] "fazer ligações": esta fonte ficava só desenhada entre a tomada e o mini PC, que continuava "sem energia". Devolve a fonte que está
   *  encaixada nele: { fonte, tomada } ou { fonte, motivo } quando falta alguma coisa; null se nenhuma está nele. */
  function alimenta(map, mini) {
    const L = (map && map.objects) || [], antes = _md; _md = map;
    try {
      for (const f of L) { if (!ehFonte(f) || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(f, mini) : (f.piso || 0) === (mini.piso || 0))) continue; const pc = alvo(f, 'dcLigadoA365', ehMini, true); if (!pc || pc.id !== mini.id) continue;
        if (f.cabo357 === false) return { fonte: f, motivo: 'O cabo de força está fora da fonte externa (propriedades da fonte › Fonte do mini PC).' };
        const t = alvo(f, 'tomadaLigada365', ehTomada, true); return t ? { fonte: f, tomada: t } : { fonte: f, motivo: 'A fonte externa não está em nenhuma tomada.' }; }
    } finally { _md = antes; }
    return null;
  }

  /* um plugue alinhado com a direção n (no plano): a ponta entra no conector em p; o corpo sai para fora; devolve onde o cabo começa */
  function plugueDC(P, K, p, n) {
    const ry = Math.atan2(n[0], n[2]), preto = K.plastico(0x111111, 0.55), amarelo = K.plastico(0xf2c200, 0.45), metal = K.metal(0xb8bcc2, 0.3);
    P.sub(p[0], p[1], p[2], { ry, parte: 'plugueDC365' }, (Q) => {
      Q.caixa(0.0105, 0.0042, 0.009, 0, 0, -0.0045, metal, { semArred: true });            /* ponta metálica (dentro do conector) */
      Q.caixa(0.0068, 0.0016, 0.0092, 0, 0, -0.0046, amarelo, { semArred: true });         /* miolo amarelo do "slim tip" */
      Q.caixa(0.013, 0.0085, 0.028, 0, 0, 0.014, preto, { r: 0.0015 });                   /* corpo */
      Q.cil(0.0026, 0.0036, 0.016, 0, 0, 0.034, preto, { rx: Math.PI / 2, seg: 10 });      /* alívio de tensão */
    });
    return [p[0] + n[0] * 0.04, p[1], p[2] + n[2] * 0.04];
  }
  function plugueTomada(P, K, p, n) {
    const ry = Math.atan2(n[0], n[2]), corpo = K.plastico(0x1a1a1a, 0.5), metal = K.metal(0xc9ccd1, 0.3);
    P.sub(p[0], p[1], p[2], { ry, parte: 'plugueAC365' }, (Q) => {
      [-0.0095, 0.0095].forEach((x) => Q.cil(0.002, 0.002, 0.019, x, 0, -0.0095, metal, { rx: Math.PI / 2, seg: 8 }));   /* pinos de 4 mm (dentro da tomada) */
      Q.cil(0.017, 0.016, 0.022, 0, 0, 0.011, corpo, { rx: Math.PI / 2, seg: 16 });                                   /* corpo redondo */
      Q.cil(0.0035, 0.005, 0.018, 0, 0, 0.031, corpo, { rx: Math.PI / 2, seg: 10 });                                  /* alívio */
    });
    return [p[0] + n[0] * 0.038, p[1], p[2] + n[2] * 0.038];
  }
  /* caminho do cabo: sai do ponto a (na direção da), desce até a mesa/chão (y do chão local, yC), corre até perto de b e sobe/entra em b */
  function caminho(a, da, b, db, yC) {
    const ch = (y) => Math.max(yC, Math.min(y, yC + 0.004));
    const a1 = [a[0] + da[0] * 0.03, a[1], a[2] + da[2] * 0.03], a2 = [a[0] + da[0] * 0.07, ch(yC), a[2] + da[2] * 0.07];
    const b1 = [b[0] + db[0] * 0.03, b[1], b[2] + db[2] * 0.03], b2 = [b[0] + db[0] * 0.07, b[1] > yC + 0.05 ? b[1] - 0.04 : ch(yC), b[2] + db[2] * 0.07];
    const mid = [(a2[0] + b2[0]) / 2 + (b2[2] - a2[2]) * 0.12, yC + 0.003, (a2[2] + b2[2]) / 2 - (b2[0] - a2[0]) * 0.12];
    return [a, a1, a2, mid, b2, b1, b];
  }

  function fonte(P, c) {
    if (c.engine && c.engine.mapData) _md = c.engine.mapData;
    const { K, W: Wf, H: Hf, D: Df, obj } = c, o = obj || {}, preto = K.plastico(0x141414, 0.6), cabo = K.plastico(0x0e0e0e, 0.6);
    P.caixa(Wf, Hf, Df, 0, Hf / 2, 0, preto, { r: 0.006 });
    P.plano(Wf * 0.7, Df * 0.6, 0, Hf + 0.0003, 0, K.textura('fmini357', (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ca3af'; g.font = '600 18px Arial'; g.fillText('Orvento  AC ADAPTER', 12, 30); g.font = '13px Arial'; ['INPUT 100–240V~ 1,5A 50–60Hz', 'OUTPUT 20V ⎓ 3,25A  65W', 'Marca fictícia'].forEach((t, i) => g.fillText(t, 12, 60 + i * 20)); g.fillStyle = '#f2c200'; g.fillRect(w - 70, h - 34, 56, 18); }, 256, 128), { rx: -Math.PI / 2 });
    /* saída DC: alívio de tensão preso na caixa (o cabo nasce DENTRO dele) */
    P.cil(0.0032, 0.0045, 0.016, Wf / 2 + 0.006, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5), { rz: Math.PI / 2, seg: 10 });
    const sDC = [Wf / 2 + 0.008, Hf / 2, 0], dS = [1, 0, 0];
    /* lado DC: mini PC encaixado ou plugue deitado na mesa */
    const pc = alvo(o, 'dcLigadoA365', ehMini, true); let fimDC, dirFimDC;
    const pdc = pc ? portaDC(pc) : null;
    if (pdc) { const p = paraLocal(o, pdc.p), n = dirLocal(o, pdc.n); const nn = Math.hypot(n[0], n[2]) || 1; const nh = [n[0] / nn, 0, n[2] / nn]; fimDC = plugueDC(P, K, p, nh); dirFimDC = nh; }
    else { const p = [Wf / 2 + 0.26, 0.0045, 0.05], n = [-1, 0, 0]; fimDC = plugueDC(P, K, p, n); dirFimDC = n; }
    P.tubo(caminho([sDC[0] - 0.006, sDC[1], sDC[2]], dS, fimDC, dirFimDC, 0.0024), 0.0022, cabo, { cabo: 1, curvo: true });
    /* lado AC: entrada C6 na fonte + plugue C6 do cabo de força */
    P.caixa(0.004, 0.012, 0.018, -Wf / 2 - 0.001, Hf / 2, 0, K.plastico(0x0a0a0a, 0.6), { semArred: true });   /* entrada C6 */
    if (o.cabo357 !== false) {
      P.caixa(0.02, 0.012, 0.018, -Wf / 2 - 0.012, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5), { r: 0.002 });          /* plugue C6 encaixado */
      P.cil(0.0035, 0.005, 0.014, -Wf / 2 - 0.028, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5), { rz: Math.PI / 2, seg: 10 });
      const sAC = [-Wf / 2 - 0.03, Hf / 2, 0];
      const tm = alvo(o, 'tomadaLigada365', ehTomada, true); let fimAC, dirAC;
      const ft = tm ? faceTomada(tm) : null;
      if (ft) { const p = paraLocal(o, ft.p), n = dirLocal(o, ft.n); const nn = Math.hypot(n[0], n[2]) || 1; const nh = [n[0] / nn, 0, n[2] / nn]; fimAC = plugueTomada(P, K, p, nh); dirAC = nh; }
      else { const p = [-Wf / 2 - 0.36, 0.017, -0.04], n = [1, 0, 0]; fimAC = plugueTomada(P, K, p, n); dirAC = n; }
      P.tubo(caminho(sAC, [-1, 0, 0], fimAC, dirAC, 0.003), 0.003, cabo, { cabo: 1, curvo: true });
    }
  }
  function instalar() {
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG['fonte-mini-pc-357']; if (!R || !R.modelos || !R.modelos.w65) return false; if (R._365) return true; R._365 = true;
    R.modelos.w65.build = function (P, c) { if (c && c.g && c.obj) c.g.userData.objRef = c.obj; return fonte(P, c); }; R.modelos.w65.semProto353 = true;   /* a malha depende da posição do mini PC e da tomada */
    const h0 = R.painelExtra, w0 = R.wireExtra;
    const opcoes = (o, campo, filtro, rot) => { const m = mapa(), L = m ? (m.objects || []).filter(filtro) : []; const atual = o[campo]; return '<option value=""' + (atual == null ? ' selected' : '') + '>automático (o mais próximo, até 2 m)</option><option value="0"' + (atual === false ? ' selected' : '') + '>desencaixado</option>' + L.map((x) => '<option value="' + x.id + '"' + (atual === x.id ? ' selected' : '') + '>' + (x.nome || rot) + ' — ' + dist(o, x).toFixed(2).replace('.', ',') + ' m</option>').join(''); };
    R.painelExtra = (o) => (h0 ? h0(o) : '') + '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Encaixes</div><label class="map-panel-field"><span>Plugue DC → Mini PC</span><select data-fm365="dcLigadoA365">' + opcoes(o, 'dcLigadoA365', ehMini, 'Mini PC') + '</select></label><label class="map-panel-field"><span>Plugue de tomada → Tomada</span><select data-fm365="tomadaLigada365">' + opcoes(o, 'tomadaLigada365', ehTomada, 'Tomada') + '</select></label><div style="font-size:11px;opacity:.75">Encaixado, a ponta amarela entra na entrada DC da traseira do mini PC e os pinos entram na tomada; o cabo faz o caminho deitado na mesa.</div></div>';
    R.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); panel.querySelectorAll('[data-fm365]').forEach((s) => s.addEventListener('change', () => { const k = s.dataset.fm365, v = s.value === '' ? undefined : s.value === '0' ? false : s.value; const p = {}; p[k] = v; salvar(p); })); };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 500); })(0);
  /* [378ª] ligar ou soltar o cabo de força do mini PC muda onde o plugue da fonte posta na mesa fica: ela é desenhada de novo */
  (function ganchoCabo(n) {
    const S = window.PCSim; if (!S || !S.conectar) { if (n < 80) setTimeout(() => ganchoCabo(n + 1), 500); return; } if (S._fmini378) return; S._fmini378 = true;
    const refazer = () => { const v = window.View3D, m = v && v._map; if (!m || !v._engine || !v._engine._ready) return; (m.objects || []).forEach((x) => { if (ehFonte(x)) S.reconstruir3D(x.id); }); };
    const doMini = (map, c) => !!(c && c.tipo === 'ac' && [c.a, c.b].some((q) => (S.obj(q.obj, map) || {}).tipo === 'pc_mini'));
    const c0 = S.conectar, d0 = S.desconectar; S.conectar = function () { const r = c0.apply(this, arguments); if (r && r.ok && doMini(this.mapaAtivo(), r.cabo)) refazer(); return r; };
    S.desconectar = function (id) { const map = this.mapaAtivo(), c = this.cabos(map).find((x) => x.id === id), dm = doMini(map, c), r = d0.apply(this, arguments); if (r && dm) refazer(); return r; };
  })(0);
  window.FonteMiniPC365 = { fonte, portaDC, faceTomada, alimenta };
})();
