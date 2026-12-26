/* =====================================================================================================================
 * js/objetos/od-estruturas.js — [233ª rodada, 12/10/2026] ESTRUTURAS SÓLIDAS DE OBJETOS GRANDES (window.Estruturas).
 *
 * Pedido: "As paredes das usinas devem bloquear o personagem: sem poder atravessá-las, caso a opção 'Colisão lateral com a parede', nas
 * 'configurações 3D', esteja habilitada. [...] Ao pousar com o gancho no telhado de uma usina ou da megatorre, o personagem deve ter colisão
 * com as estruturas."
 *
 * Objetos grandes de peça única (usinas, megatorre, ópera/teatro…) declaram, em coordenadas LOCAIS do objeto, as partes sólidas:
 *   paredes   [[x1, z1, x2, z2, y0, y1, esp]]      segmentos de parede (com os vãos de porta já descontados) — barram andando de lado;
 *   blocos    [{ x, z, w, d, y0, y1 }]             volumes maciços (caldeira, barragem, mesa da turbina) — barram e o topo é chão;
 *   lajes     [{ x, z, w, d, y }]                  superfícies horizontais (cobertura, pavimentos, mezanino, patamares) — só chão;
 *   rampas    [{ x, z, w, d, y0, y1, eixo, sobe }] escadas/rampas (altura linear ao longo de x ou z; sobe = +1 | −1) — chão;
 *   cupulas   [{ x, z, r, y0 }]                    cúpulas esféricas (contenção) — chão curvo;
 *   aneis     [{ x, z, r, t, y0, y1, vao }]        paredes circulares (torre eólica, contenção) com vão de porta { a: ângulo, l: largura };
 *   cilindros [{ x, z, r, y0, y1 }]                pilares/chaminés/tanques maciços;
 *   setores   [{ x, z, r0, r1, y0, y1, a0, a1 }]   setor de coroa circular cuja altura cresce com o raio (arquibancada de anfiteatro/arena —
 *                                                  [233ª]); ângulo medido de +z local para +x (atan2(dx, dz)), a0 < a1;
 *   poligonos [{ pts: [[x, z]…], y }]              [234ª] piso de forma qualquer (camarotes em ferradura, galerias curvas) — só chão.
 * O View3D usa isto em dois pontos:
 *   • Mapping.alturaDoPiso (física do jogador, pouso do gancho): a superfície mais alta alcançável sob os pés;
 *   • View3D._resolveCollision (só com "Colisão lateral com a parede" ligada): empurra o jogador para fora de paredes, blocos, anéis e
 *     cilindros na altura do corpo (como as paredes do mapa).
 * Partes dinâmicas (paredes internas do interior que está montado) entram por Estruturas.extra(obj, chave, dados).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const REG = [];
  const _cache = new WeakMap(), _extras = new WeakMap();
  let _lista = { m: null, n: -1, t: 0, objs: [] };
  const vazio = () => ({ paredes: [], blocos: [], lajes: [], rampas: [], cupulas: [], aneis: [], cilindros: [], setores: [], poligonos: [] });

  /** [234ª] ponto dentro de polígono (paridade de cruzamentos) */
  function dentroPoligono(pts, x, z) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  const E = {
    /** teste: string (tipo exato), RegExp (tipo) ou função (o) → bool; fn(o, map) → dados locais (ver cabeçalho). */
    registrar(teste, fn) { REG.push({ t: teste, fn }); _lista.n = -1; },
    fnDe(o) { if (!o || !o.tipo) return null; for (const r of REG) { const t = r.t; if (typeof t === 'string' ? t === o.tipo : t instanceof RegExp ? t.test(o.tipo) : t(o)) return r.fn; } return null; },
    /** Dados extras (ex.: paredes internas do interior montado). dados = null remove. */
    extra(o, chave, dados) { let m = _extras.get(o); if (!m) _extras.set(o, m = new Map()); if (dados) m.set(chave, dados); else m.delete(chave); m.v = (m.v || 0) + 1; },
    /** Dados (cache por assinatura do objeto). */
    dados(o, map) {
      const fn = E.fnDe(o); if (!fn) return null; const ex = _extras.get(o);
      const sig = [o.x, o.y, o.angulo || 0, o.largura, o.profundidade, o.altura, o.elevacao || 0, JSON.stringify(o.usina || o.megatorre || o.teatro || o.estrutura || {}), ex ? ex.v : 0].join('|');
      let c = _cache.get(o); if (c && c.sig === sig) return c.d;
      let d = vazio(); try { d = Object.assign(vazio(), fn(o, map) || {}); } catch (e) { console.warn('[Estruturas] ' + o.tipo, e); }
      if (ex) ex.forEach((v) => { Object.keys(v).forEach((k) => { if (Array.isArray(v[k]) && d[k]) d[k] = d[k].concat(v[k]); }); });
      d.poligonos.forEach((q) => { if (!q.bb) { let a = [Infinity, Infinity, -Infinity, -Infinity]; q.pts.forEach(([x, z]) => { a = [Math.min(a[0], x), Math.min(a[1], z), Math.max(a[2], x), Math.max(a[3], z)]; }); q.bb = a; } });
      if (!d.raio) d.raio = Math.hypot(+o.largura || 10, +o.profundidade || 10) / 2 + 5;
      _cache.set(o, { sig, d }); return d;
    },
    /** Objetos do mapa com estrutura (lista refeita a cada 1 s ou quando muda o nº de objetos). */
    objetos(map) {
      if (!map || !REG.length) return []; const n = (map.objects || []).length, t = performance.now();
      if (_lista.m === map && _lista.n === n && t - _lista.t < 5000) return _lista.objs;   /* [242ª] 5 s (era 1 s: filter nos 23 mil objetos do campus a cada segundo) */
      _lista = { m: map, n, t, objs: (map.objects || []).filter((o) => E.fnDe(o)) }; return _lista.objs;
    },
    local(o, x, z) { const a = o.angulo || 0, dx = x - o.x, dz = z - o.y, c = Math.cos(a), s = Math.sin(a); return { x: dx * c + dz * s, z: -dx * s + dz * c }; },
    mundo(o, lx, lz) { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: o.x + lx * c - lz * s, z: o.y + lx * s + lz * c }; },
    /** Superfície mais alta sob (x, z) (≤ lim, se dado) entre todas as estruturas; null se nenhuma. */
    piso(map, x, z, lim) {
      let best = null; const ok = (h) => { if (lim != null && h > lim + 1e-3) return; if (best == null || h > best) best = h; };
      /* [241ª] grade de 8 m pelo raio de cada estrutura (refeita quando a lista muda, 1×/s): só as estruturas em volta do ponto */
      const lst = E.objetos(map); if (!E._gradeObjs || E._gradeObjs.lst !== lst) { const cel = new Map(), sempre = []; lst.forEach((o) => { const d = E.dados(o, map); if (!d) return; const r = +d.raio || 0; if (!(r < 200) || !Number.isFinite(+o.x)) { sempre.push(o); return; } for (let a = Math.floor((o.x - r) / 8); a <= Math.floor((o.x + r) / 8); a++) for (let b = Math.floor((o.y - r) / 8); b <= Math.floor((o.y + r) / 8); b++) { const k = a * 100003 + b; let L = cel.get(k); if (!L) { L = []; cel.set(k, L); } L.push(o); } }); E._gradeObjs = { lst, cel, sempre }; }
      const cand = E._gradeObjs.sempre.concat(E._gradeObjs.cel.get(Math.floor(x / 8) * 100003 + Math.floor(z / 8)) || []);
      cand.forEach((o) => {
        const d = E.dados(o, map); if (!d) return; if (Math.hypot(x - o.x, z - o.y) > d.raio) return;
        const p = E.local(o, x, z), y0 = +o.elevacao || 0, dentro = (q) => Math.abs(p.x - q.x) <= q.w / 2 && Math.abs(p.z - q.z) <= q.d / 2;
        d.lajes.forEach((q) => { if (dentro(q)) ok(y0 + q.y); });
        d.blocos.forEach((q) => { if (dentro(q)) ok(y0 + q.y1); });
        d.rampas.forEach((q) => { if (!dentro(q)) return; const L = q.eixo === 'x' ? q.w : q.d, u = q.eixo === 'x' ? (p.x - q.x) / L + 0.5 : (p.z - q.z) / L + 0.5, f = q.sobe < 0 ? 1 - u : u; ok(y0 + q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, f))); });
        d.cupulas.forEach((q) => { const r2 = (p.x - q.x) ** 2 + (p.z - q.z) ** 2; if (r2 < q.r * q.r) ok(y0 + q.y0 + Math.sqrt(q.r * q.r - r2)); });
        d.cilindros.forEach((q) => { if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < q.r * q.r) ok(y0 + q.y1); });
        d.aneis.forEach((q) => { const dd = Math.hypot(p.x - q.x, p.z - q.z); if (Math.abs(dd - q.r) < (q.t || 0.4) / 2) ok(y0 + q.y1); });
        d.poligonos.forEach((q) => { if (q.bb && (p.x < q.bb[0] || p.x > q.bb[2] || p.z < q.bb[1] || p.z > q.bb[3])) return; if (dentroPoligono(q.pts, p.x, p.z)) ok(y0 + q.y); });
        d.setores.forEach((q) => { const dx = p.x - q.x, dz = p.z - q.z, r = Math.hypot(dx, dz); if (r < q.r0 || r > q.r1) return; const a = Math.atan2(dx, dz); if (a < q.a0 || a > q.a1) return; const deg = q.degraus ? Math.floor((r - q.r0) / (q.r1 - q.r0) * q.degraus + 1e-6) / q.degraus : (r - q.r0) / (q.r1 - q.r0); ok(y0 + q.y0 + (q.y1 - q.y0) * Math.min(1, deg)); });
      });
      return best;
    },
    /** Empurra (x, z) para fora das partes sólidas na altura do corpo [feetY, feetY + alt]. */
    empurrar(map, x, z, feetY, R, alt, op) {
      R = R || 0.3; alt = alt || 1.6; const so = op && op.so, deg = (op && op.degrau) || 0.05;   /* [378ª] so(o): só estes objetos; degrau: o que for mais baixo que isso não barra */
      E.objetos(map).forEach((o) => {
        if (so && !so(o)) return; const d = E.dados(o, map); if (!d) return; if (Math.hypot(x - o.x, z - o.y) > d.raio + R) return;
        const y0 = +o.elevacao || 0, f = feetY - y0; let p = E.local(o, x, z), mx = 0, mz = 0;
        const corpo = (a, b) => !(f >= b - deg || f + alt <= a + 0.02);
        const aplicar = (dx, dz) => { p = { x: p.x + dx, z: p.z + dz }; mx += dx; mz += dz; };
        d.paredes.forEach((w) => {
          if (!corpo(w[4], w[5])) return; const ax = w[0], az = w[1], bx = w[2], bz = w[3], vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
          const t = Math.max(0, Math.min(1, ((p.x - ax) * vx + (p.z - az) * vz) / l2)), cx = ax + vx * t, cz = az + vz * t, ex = p.x - cx, ez = p.z - cz, dist = Math.hypot(ex, ez), lim = R + (w[6] || 0.3) / 2;
          if (dist < lim) { if (dist > 1e-5) aplicar(ex / dist * (lim - dist), ez / dist * (lim - dist)); else { const nx = -vz / Math.sqrt(l2), nz = vx / Math.sqrt(l2); aplicar(nx * lim, nz * lim); } }
        });
        d.blocos.forEach((q) => {
          if (!corpo(q.y0, q.y1)) return; const hx = q.w / 2, hz = q.d / 2, lx = p.x - q.x, lz = p.z - q.z;
          if (Math.abs(lx) < hx && Math.abs(lz) < hz) { const fx = hx - Math.abs(lx), fz = hz - Math.abs(lz); if (fx < fz) aplicar(Math.sign(lx || 1) * (fx + R), 0); else aplicar(0, Math.sign(lz || 1) * (fz + R)); return; }
          const cx = Math.max(-hx, Math.min(hx, lx)), cz = Math.max(-hz, Math.min(hz, lz)), ex = lx - cx, ez = lz - cz, dist = Math.hypot(ex, ez);
          if (dist < R && dist > 1e-5) aplicar(ex / dist * (R - dist), ez / dist * (R - dist));
        });
        d.cilindros.forEach((q) => { if (!corpo(q.y0, q.y1)) return; const ex = p.x - q.x, ez = p.z - q.z, dist = Math.hypot(ex, ez), lim = q.r + R; if (dist < lim && dist > 1e-5) aplicar(ex / dist * (lim - dist), ez / dist * (lim - dist)); });
        d.aneis.forEach((q) => {
          if (!corpo(q.y0, q.y1)) return; const ex = p.x - q.x, ez = p.z - q.z, dist = Math.hypot(ex, ez), t = (q.t || 0.4) / 2 + R; if (Math.abs(dist - q.r) >= t || dist < 1e-5) return;
          { const vs = q.vaos || (q.vao ? [q.vao] : []), ang = Math.atan2(ez, ex); if (vs.some((v) => Math.abs(((ang - v.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * q.r < v.l / 2 - R * 0.5)) return; }   /* [235ª] vários vãos */
          const alvo = dist < q.r ? q.r - t : q.r + t; aplicar(ex / dist * (alvo - dist), ez / dist * (alvo - dist));
        });
        if (mx || mz) { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); x += mx * c - mz * s; z += mx * s + mz * c; }
      });
      return { x, z };
    },
  };
  window.Estruturas = E;

  /* ── ganchos no Mapping (piso) e no View3D (colisão lateral) ── */
  function instalar() {
    const M = window.Mapping;
    if (M && M.alturaDoPiso && !M._alturaPisoEsc) {
      M._alturaPisoEsc = true; const orig = M.alturaDoPiso;
      M.alturaDoPiso = function (map, x, z, opc) {
        const r = orig.apply(this, arguments); if (!REG.length || !map) return r;
        const lim = opc && opc.limite != null ? opc.limite : null, b = E.piso(map, x, z, lim); if (b == null) return r;
        return lim != null && r > lim + 1e-3 ? b : Math.max(r, b);
      };
    }
    const V = window.View3D;
    if (V && typeof V._resolveCollision === 'function' && !V._alturaPisoEsc) {
      V._alturaPisoEsc = true; const o0 = V._resolveCollision;
      V._resolveCollision = function (nx, nz, feetY) {
        const r = o0.apply(this, arguments); if ((this._paredeConfig || {}).paredeColisaoLateral !== true || !this._map || !REG.length) return r;
        const f = feetY != null ? feetY : (this._camera ? this._camera.y - (this.EYE_HEIGHT || 1.65) : 0);
        return E.empurrar(this._map, r.x, r.z, f, this.PLAYER_RADIUS || 0.3, Math.min(1.6, this.EYE_HEIGHT || 1.65));
      };
    }
  }
  instalar(); document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1200); setTimeout(instalar, 4000);
})();
