/* js/peitoril-359.js — [359ª, lote D] PEITORIL (PINGADEIRA): DESTAQUE DA PARTE EM EDIÇÃO, CORTE NUMA JANELINHA, RECORTE DAS PONTAS
 * (meia-esquadria) E QUINA ARREDONDADA (window.Peitoril359).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Peitoril (pingadeira), assim como no objeto Pilar, ao ir editando o peitoril, deve ficar destacada a parte que se está
 *    editando."
 *  • "Há um desenho em corte do peitoril na janela de propriedades, deve ter uma opção para poder destacar aquele desenho de modo que fique uma
 *    cópia deve em uma janelinha separada, com o mesmo tamanho. [...] A janelinha deve ter um botão de fechar e poder ser movida."
 *  • "Deve ser possível, fazer um recorte nas extremidades do peitoril para deixar dois deles encaixados quando estão em ângulo diferentes. Nas
 *    quinas, deve ser possível deixar reto ao arredondado. Deste modo, ao encostá-los (dois peitoris com ângulos diferentes), não ficará uma
 *    ponta." (foto, por baixo, da quina de duas pingadeiras juntas: 'quina de peitoril.jpg')
 *  (o friso da frente e o de trás separados estão em js/objetos/od-estrutura-concreto.js)
 *
 * O QUE FAZ
 *  • DESTAQUE: ao entrar num campo do peitoril (projeção da frente/de trás, parede, espessura, inclinação, chanfro, testeira, ressalto, friso,
 *    pontas…), a parte que ele mexe fica amarela no desenho do corte e, no Ver em 3D, um volume amarelo translúcido mostra essa parte na peça
 *    (ao longo do comprimento todo; nas pontas, só a ponta).
 *  • "🔲 Destacar o corte": abre uma janelinha flutuante (arrastável pelo título, ✕ fecha) com o mesmo desenho, no mesmo tamanho, que
 *    acompanha as mudanças (e o destaque) enquanto se editam os outros campos.
 *  • PONTAS (s.corte359 = { ini: { ang, longa }, fim: { ang, longa }, quina, raio }): cada ponta pode ser cortada em ângulo (45° = meia-
 *    esquadria para uma quina de 90°) com o lado mais longo na FRENTE (quina de fora, a do canto externo do prédio) ou ATRÁS (quina de dentro).
 *    Duas pingadeiras a 90° com 45° cada encostam sem sobrar ponta. Quina "Arredondada": o canto longo (o de fora) vira um arco de raio R —
 *    metade em cada peça, as duas juntas fecham a curva. A peça ganha anéis extras só quando tem recorte (perto das pontas, mais apertados).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const PF = () => window.PingadeiraForma359;
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const cfgCorte = (s) => { const c = (s && s.corte359) || {}; const e = (x) => ({ ang: Math.max(0, Math.min(75, num(x && x.ang, 0))), longa: x && x.longa === 'tras' ? 'tras' : 'frente' }); return { ini: e(c.ini), fim: e(c.fim), quina: c.quina === 'arredondada' ? 'arredondada' : 'reta', raio: Math.max(0.005, Math.min(0.3, num(c.raio, 0.03))) }; };
  const temCorte = (s) => { const c = cfgCorte(s); return c.ini.ang > 0.01 || c.fim.ang > 0.01; };

  /* ═════════════ recorte das pontas (geometria) ═════════════ */
  function recortar(T, geo, s, W, D) {
    const c = cfgCorte(s), P = geo.attributes.position; geo.computeBoundingBox(); const bb = geo.boundingBox, x0 = bb.min.x, x1 = bb.max.x, Lx = Math.max(1e-6, x1 - x0), zb = -D / 2, zf = D / 2;
    const corte = (e, z) => { if (!(e.ang > 0.01)) return 0; const t = Math.tan(e.ang * Math.PI / 180); return e.longa === 'frente' ? (zf - z) * t : (z - zb) * t; };
    const arred = c.quina === 'arredondada';
    for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), z = P.getZ(i);
      let f = (x - x0) / Lx; f = (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, f)))) / 2;   /* anéis mais juntos perto das pontas */
      const xs = x0 + corte(c.ini, z), xe = x1 - corte(c.fim, z);
      x = xs + f * (xe - xs);
      /* quina arredondada: o canto longo de cada ponta cortada vira um arco de raio R (centro na bissetriz = a linha do corte) */
      if (arred) [['ini', c.ini, 1], ['fim', c.fim, -1]].forEach(([k, e, sg]) => {
        if (!(e.ang > 0.01)) return; const t = Math.tan(e.ang * Math.PI / 180), si = Math.sin(e.ang * Math.PI / 180), co = Math.cos(e.ang * Math.PI / 180), r = Math.min(c.raio, D * 0.9);
        const zL = e.longa === 'frente' ? zf : zb, dz = e.longa === 'frente' ? -1 : 1, xC = k === 'ini' ? x0 : x1;
        const u = (x - xC) * sg, d = (z - zL) * dz; if (u < -1e-9 || u > r * t + 1e-9 || d > r) return;
        const uB = r * t - r * si, dB = r - r * co;
        let nu = u, nd = d;
        if (u < uB) { nu = uB; nd = Math.max(d, dB); } else { const da = r - Math.sqrt(Math.max(0, r * r - (u - r * t) * (u - r * t))); nd = Math.max(d, da); }
        x = xC + nu * sg; z = zL + nd * dz;
      });
      P.setX(i, x); P.setZ(i, z);
    }
    P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  }

  /* ═════════════ partes (destaque) ═════════════ */
  const PARTE = { 'pg-incg': 'topo', 'pg-parede': 'parede', 'pg-pf': 'frente', 'pg-pt': 'tras', 'pg-esp': 'espessura', 'pg-inc': 'topo', 'pg-onde': 'topo', 'pg-plano': 'topo', 'pg-ch': 'quina', 'pg-bol': 'quina',
    'pg-testa': 'testeira', 'pg-testae': 'testeira', 'pg-ra': 'ressalto', 'pg-rl': 'ressalto', 'pg-friso': 'friso', 'pg-friso-f': 'frisoF', 'pg-friso-tr': 'frisoT', 'pg-friso-t': 'frisoTest', 'pg-fl': 'friso', 'pg-fp': 'friso', 'pg-fd': 'friso',
    'pc359-ini-ang': 'pontaIni', 'pc359-ini-longa': 'pontaIni', 'pc359-fim-ang': 'pontaFim', 'pc359-fim-longa': 'pontaFim', 'pc359-quina': 'pontas', 'pc359-raio': 'pontas' };
  /** região (z0, z1, y0, y1) da parte no plano do corte */
  function regiao(parte, s, D, H) {
    const zb = -D / 2, zf = D / 2, pt = Math.max(0, +s.projTras || 0), pf = Math.max(0, +s.projFrente || 0), esp = Math.max(0, +s.espParede || 0), inc = Math.max(0, +s.inclinacao || 0);
    const ta = Math.max(0, +s.testeiraAlt || 0), te = ta > 0 ? Math.max(0.005, +s.testeiraEsp || 0.02) : 0, ra = Math.max(0, +s.ressaltoAlt || 0), rl = Math.max(0.005, +s.ressaltoLarg || 0.02), fp = Math.max(0.003, +s.frisoProf || 0.008), ch = Math.max(0.01, +s.chanfro || 0);
    switch (parte) {
      case 'parede': return [zb + pt, zb + pt + esp, -0.08, 0];
      case 'frente': return [zf - pf, zf, -Math.max(0.002, ta * 0), H];
      case 'tras': return [zb, zb + pt, 0, H];
      case 'espessura': return [zb, zf, 0, H];
      case 'topo': return [zb, zf, H - inc - 0.006, H + 0.006];
      case 'quina': return [zf - ch, zf, H - inc - ch, H - inc + 0.004];
      case 'testeira': return ta > 0 ? [zf - te, zf, -ta, 0] : [zf - 0.02, zf, -0.03, 0];
      case 'ressalto': return ra > 0 ? [zb, zb + rl, H, H + ra] : [zb, zb + rl, H, H + 0.02];
      case 'friso': return [zb, zf, 0, fp + 0.003];
      case 'frisoF': return [zf - pf, zf, 0, fp + 0.003];
      case 'frisoT': return [zb, zb + pt, 0, fp + 0.003];
      case 'frisoTest': return [zf - te, zf, -ta, -ta + fp + 0.003];
      default: return [zb, zf, 0, H];
    }
  }
  /** o desenho do corte (o mesmo da janela), com a parte em edição em amarelo */
  function svg(obj, s, parte) {
    const F = PF(); const D = Math.max(0.02, +obj.profundidade || ((s.espParede || 0) + (s.projFrente || 0) + (s.projTras || 0)) || 0.22), H = Math.max(0.005, +obj.altura || s.espessura || 0.06);
    let base = F.secaoSvg(obj, s); if (!parte || /^ponta/.test(parte)) {
      if (parte && /^ponta/.test(parte)) base = base.replace('</svg>', '<text x="125" y="112" text-anchor="middle" font-size="10" fill="#facc15">' + (parte === 'pontaIni' ? '◀ ponta do início (recorte)' : parte === 'pontaFim' ? 'ponta do fim (recorte) ▶' : 'quinas das pontas') + '</text></svg>');
      return base;
    }
    const P = F.perfilPingadeira(s, D, H), ys = P.map((p) => p[1]), y0 = Math.min(...ys, 0) - 0.04, y1 = Math.max(...ys) + 0.01, Wv = 250, Hv = 120;
    const k = Math.min((Wv - 20) / D, (Hv - 16) / (y1 - y0)), X = (z) => 10 + (z + D / 2) * k, Y = (y) => Hv - 8 - (y - y0) * k;
    const r = regiao(parte, s, D, H), rx = X(r[0]), rw = Math.max(2, X(r[1]) - X(r[0])), ry = Y(r[3]), rh = Math.max(2, Y(r[2]) - Y(r[3]));
    return base.replace('</svg>', '<rect x="' + rx.toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + rw.toFixed(1) + '" height="' + rh.toFixed(1) + '" fill="#facc15" fill-opacity=".35" stroke="#facc15" stroke-width="1.5"/></svg>');
  }

  /* ═════════════ destaque no 3D (como o Pilar) ═════════════ */
  const D3 = {
    alvo: null, t: 0,
    limpar(eng) { const G = eng && eng._group; if (!G) return; const fora = []; G.traverse((o) => { if (o.userData && o.userData.pg359Marca) fora.push(o); }); fora.forEach((o) => { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    passo() {
      const a = this.alvo, eng = a && a.ctx && a.ctx._engine; const aberto = a && a.panel.isConnected && a.panel.getClientRects().length > 0;
      if (!aberto || !eng || !eng._group) { if (eng) this.limpar(eng); if (!aberto) { clearInterval(this.t); this.t = 0; this.alvo = null; } return; }
      const obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!obj) return;
      const s = PF().pgCfg(obj), chave = JSON.stringify([a.parte, obj.largura, obj.profundidade, obj.altura, s]);
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      if (!g) return; const ja = g.children.find((x) => x.userData && x.userData.pg359Marca); if (ja && ja.userData.chave === chave) return; this.limpar(eng); if (!a.parte) return;
      const T = eng.THREE, inv = new T.Matrix4(); g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert(); const bx = new T.Box3(), M4 = new T.Matrix4();
      g.traverse((m) => { if (m.isMesh && m.geometry && !(m.userData && m.userData.pg359Marca)) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bx.union(m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(inv, m.matrixWorld))); } });
      if (bx.isEmpty()) return;
      const D = Math.max(0.02, +obj.profundidade || 0.22), H = Math.max(0.005, +obj.altura || 0.06), W = bx.max.x - bx.min.x;
      let xr = [bx.min.x, bx.max.x], r = regiao(a.parte, s, D, H);
      if (a.parte === 'pontaIni') { xr = [bx.min.x, bx.min.x + Math.min(0.12, W / 3)]; r = [-D / 2, D / 2, 0, H]; } else if (a.parte === 'pontaFim') { xr = [bx.max.x - Math.min(0.12, W / 3), bx.max.x]; r = [-D / 2, D / 2, 0, H]; }
      const grp = new T.Group(); grp.userData = { pg359Marca: true, chave, semPick: true };
      const add = (x0, x1) => { const sx = Math.max(0.004, x1 - x0) + 0.006, sy = Math.max(0.004, r[3] - r[2]) + 0.006, sz = Math.max(0.004, r[1] - r[0]) + 0.006, cx = (x0 + x1) / 2, cy = (r[2] + r[3]) / 2, cz = (r[0] + r[1]) / 2;
        const vol = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.3, depthWrite: false })); vol.position.set(cx, cy, cz); grp.add(vol);
        const ar = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sx, sy, sz)), new T.LineBasicMaterial({ color: 0xfacc15, depthTest: false, transparent: true })); ar.position.copy(vol.position); ar.renderOrder = 1000; grp.add(ar); };
      if (a.parte === 'pontas') { add(bx.min.x, bx.min.x + Math.min(0.12, W / 3)); add(bx.max.x - Math.min(0.12, W / 3), bx.max.x); } else add(xr[0], xr[1]);
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; }); g.add(grp);
    },
  };

  /* ═════════════ janelinha com o corte ═════════════ */
  let jan = null;
  function atualizarJanela(obj, s, parte) { if (!jan || !jan.isConnected) return; const c = jan.querySelector('[data-svg]'); if (c) c.innerHTML = svg(obj, s, parte); jan.dataset.obj = obj.id; }
  function abrirJanela(obj, s, parte, larg) {
    if (jan && jan.isConnected) jan.remove();
    jan = document.createElement('div'); jan.className = 'pg359-jan';
    jan.style.cssText = 'position:fixed;right:24px;top:110px;z-index:9050;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.45);font:12px system-ui,sans-serif;width:' + Math.max(200, Math.round(larg || 262)) + 'px';
    jan.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:5px 8px;border-bottom:1px solid var(--border,#334155);cursor:move"><b style="flex:1">▭ Corte do peitoril</b><button type="button" class="btn secondary sm" data-x title="Fechar">✕</button></div><div data-svg style="padding:6px"></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'keydown', 'wheel', 'click'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    jan.querySelector('[data-x]').onclick = () => { jan.remove(); jan = null; };
    if (window.JanelaArrastavel) { try { JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ } }
    else { const cab = jan.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = jan.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { jan.style.left = (ev.clientX - dx) + 'px'; jan.style.top = (ev.clientY - dy) + 'px'; jan.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }); }
    atualizarJanela(obj, s, parte);
  }

  /* ═════════════ painel ═════════════ */
  function htmlPontas(obj) {
    const c = cfgCorte(PF().pgCfg(obj)), ladoOp = (v) => '<option value="frente"' + (v === 'frente' ? ' selected' : '') + '>Frente mais longa (quina de fora)</option><option value="tras"' + (v === 'tras' ? ' selected' : '') + '>Trás mais longa (quina de dentro)</option>';
    const ponta = (k, rot) => '<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:4px;align-items:end;margin:2px 0"><label class="map-panel-field" style="margin:0" title="0 = ponta reta. 45° = meia-esquadria: duas pingadeiras a 90° encostam sem sobrar ponta. Para outro ângulo entre as peças: (180° − ângulo entre elas) ÷ 2."><span>' + rot + ' — corte (°)</span><input type="text" inputmode="decimal" id="pc359-' + k + '-ang" value="' + (+c[k].ang.toFixed(3)) + '"></label>'
      + '<label class="map-panel-field" style="margin:0"><span>Lado mais longo</span><select id="pc359-' + k + '-longa">' + ladoOp(c[k].longa) + '</select></label></div>';
    return '<div class="pc359" style="margin-top:6px"><div class="map-panel-section-title">✂️ Pontas — encontro de dois peitoris em ângulo</div>'
      + ponta('ini', 'Início') + ponta('fim', 'Fim')
      + '<div style="display:flex;gap:4px;margin:2px 0"><button type="button" class="btn secondary sm" data-p45="fim" style="flex:1" title="Fim com 45° e a frente mais longa: quina de fora de 90°">◩ Fim 45° (quina de fora)</button><button type="button" class="btn secondary sm" data-p45="ini" style="flex:1">◪ Início 45° (quina de fora)</button></div>'
      + '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:4px;align-items:end"><label class="map-panel-field" style="margin:0" title="Reta: o canto longo do corte fica vivo. Arredondada: o canto vira um arco (metade em cada peça — as duas juntas fecham a curva)."><span>Quina das pontas cortadas</span><select id="pc359-quina"><option value="reta"' + (c.quina !== 'arredondada' ? ' selected' : '') + '>Reta (canto vivo)</option><option value="arredondada"' + (c.quina === 'arredondada' ? ' selected' : '') + '>Arredondada</option></select></label>'
      + '<label class="map-panel-field" style="margin:0"><span>Raio (cm)</span><input type="text" inputmode="decimal" id="pc359-raio" value="' + (+(c.raio * 100).toFixed(2)) + '"' + (c.quina === 'arredondada' ? '' : ' disabled') + '></label></div></div>';
  }
  function instalar() {
    const REG = window.ObjDet && ObjDet.REG, d = REG && REG.pingadeira; if (!d || !PF()) return false; if (d._p359) return true; d._p359 = true;
    const p0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = function (obj) {
      let h = p0 ? (p0.apply(this, arguments) || '') : ''; const i = h.lastIndexOf('</div>'); if (i < 0) return h;
      const extra = htmlPontas(obj) + '<button type="button" class="btn sm secondary" id="pg359-destacar" style="width:100%;margin-top:6px" title="Abre uma janelinha com este desenho do corte (mesmo tamanho), que pode ser movida e acompanha as mudanças enquanto se editam os outros campos">🔲 Destacar o corte numa janelinha</button>';
      h = h.slice(0, i) + extra + h.slice(i);
      return h.replace('<div title="Seção do peitoril (corte)', '<div data-sec359 title="Seção do peitoril (corte)');
    };
    d.wireExtra = function (panel, obj, ctx, salvar) {
      if (w0) w0.apply(this, arguments);
      const map = ctx && ctx._map, vivo = () => ((map && map.objects) || []).find((o) => o.id === obj.id) || obj;
      const sec = panel.querySelector('[data-sec359]'); const estado = panel._pg359 || (panel._pg359 = { parte: null });
      const pintar = () => { const o = vivo(), s = PF().pgCfg(o); if (sec) sec.innerHTML = svg(o, s, estado.parte); atualizarJanela(o, s, estado.parte); if (ctx && ctx._engine) { D3.alvo = { panel, id: o.id, ctx, parte: estado.parte }; if (!D3.t) D3.t = setInterval(() => D3.passo(), 300); D3.passo(); } };
      const box = sec && sec.closest('.map-panel-section');
      if (box && !box._pg359) { box._pg359 = true;
        box.addEventListener('focusin', (e) => { const id = e.target && e.target.id; const p = PARTE[id] || null; if (p !== estado.parte) { estado.parte = p; pintar(); } });
        /* [360ª] "quando um campo perde o foco, o destaque que se estava tendo para o modelo 3D deve desaparecer também" — sem campo em foco, sem destaque */
        box.addEventListener('focusout', (e) => { const r = e.relatedTarget; if (r && box.contains(r) && PARTE[r.id]) return; setTimeout(() => { const a = document.activeElement; if (a && box.contains(a) && PARTE[a.id]) return; if (estado.parte != null) { estado.parte = null; pintar(); } }, 0); });
        box.addEventListener('pointerdown', (e) => { const id = e.target && (e.target.id || (e.target.closest('label') && e.target.closest('label').querySelector('[id]') && e.target.closest('label').querySelector('[id]').id)); const p = PARTE[id]; if (p && p !== estado.parte) { estado.parte = p; setTimeout(pintar, 0); } }); }
      pintar();
      const up = (patch) => { const s = PF().pgCfg(vivo()); const c = Object.assign({}, s.corte359 || {}); Object.keys(patch).forEach((k) => { c[k] = Object.assign({}, c[k] || {}, patch[k]); if (typeof patch[k] !== 'object') c[k] = patch[k]; }); salvar({ pingadeira: Object.assign({}, s, { corte359: c }) }); setTimeout(() => { try { const D = ObjDet.REG.pingadeira, sec2 = panel.querySelector('#pg-onde') && panel.querySelector('#pg-onde').closest('.map-panel-section'); if (!sec2) return; const tmp = document.createElement('div'); tmp.innerHTML = D.painelExtra(vivo()); const novo = tmp.firstElementChild; if (novo) { sec2.replaceWith(novo); D.wireExtra(panel, obj, ctx, salvar); } } catch (e) { /* ignora */ } }, 0); };
      const numv = (el) => parseFloat(String(el.value).replace(',', '.'));
      ['ini', 'fim'].forEach((k) => {
        const a = panel.querySelector('#pc359-' + k + '-ang'); if (a) a.addEventListener('change', () => { const v = numv(a); if (Number.isFinite(v)) up({ [k]: { ang: Math.max(0, Math.min(75, v)) } }); });
        const l = panel.querySelector('#pc359-' + k + '-longa'); if (l) l.addEventListener('change', () => up({ [k]: { longa: l.value } }));
      });
      panel.querySelectorAll('[data-p45]').forEach((b) => b.addEventListener('click', () => { estado.parte = b.dataset.p45 === 'ini' ? 'pontaIni' : 'pontaFim'; up({ [b.dataset.p45]: { ang: 45, longa: 'frente' } }); }));
      const q = panel.querySelector('#pc359-quina'); if (q) q.addEventListener('change', () => up({ quina: q.value }));
      const rr = panel.querySelector('#pc359-raio'); if (rr) rr.addEventListener('change', () => { const v = numv(rr); if (Number.isFinite(v)) up({ raio: Math.max(0.5, Math.min(30, v)) / 100 }); });
      const bd = panel.querySelector('#pg359-destacar'); if (bd) bd.addEventListener('click', () => { const o = vivo(); abrirJanela(o, PF().pgCfg(o), estado.parte, sec ? sec.getBoundingClientRect().width + 14 : 262); });
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 250); })(0);
  window.Peitoril359 = { temCorte, recortar, cfgCorte, regiao, svg, abrirJanela, D3, get janela() { return jan; } };
})();
