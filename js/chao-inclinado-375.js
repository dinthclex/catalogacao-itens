/* js/chao-inclinado-375.js — [375ª, lote 7] CHÃO DOS OBJETOS INCLINADOS (window.Chao375)
 *
 * Pedido (verbatim): "Certifique-se de que ser considerado como chão para o personagem está na altura certa. Por exemplo, em um Piso inclinado, o
 *   personagem deve se deslocar de acordo com a inclinação. No teste que fiz em um Piso inclinado, o personagem acabou ficando no mesmo nível, mesmo o
 *   Piso estando inclinado. Faça uma otimização para essa sistemática."
 *
 * CAUSA: o app tem três giros que inclinam um objeto e o chão só conhecia um deles:
 *   • Transformação › X/Z (customMeshXform.rotX/rotZ) — tratado na 293ª rodada, em js/piso-volumes.js;
 *   • "Giro de inclinação" da janela de propriedades (inclinacao367) e o giro lateral (rolagem368) — o chão continuava na altura do piso reto;
 *   • "↗ Inclinação do piso" (inclinacao362, em torno da borda baixa) — idem.
 *
 * O QUE FAZ
 *   • Guarda, por objeto, a lista de giros aplicados à malha (pivô + quatérnio), nos mesmos números que o 3D usa.
 *   • Altura do chão: a vertical do ponto (x, z) é levada para o referencial do objeto reto, lá vale a regra de altura do próprio tipo (laje, degrau
 *     de escada, rampa, telha, volumes de recorte…) e o resultado volta para o mundo. Assim serve para qualquer objeto, não só para o Piso.
 *   • Pegada: o contorno usado é o inclinado (visto de cima, um piso a 30° ocupa menos chão).
 *   • Otimização: quem não tem giro sai na primeira linha (4 comparações); a lista de giros e a última altura de cada objeto ficam guardadas e só são
 *     refeitas quando o objeto muda — parado ou andando devagar não há conta repetida.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Chao375) return;
  const RAD = Math.PI / 180;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = (q) => [-q[0], -q[1], -q[2], q[3]];
  const eixo = (x, y, z, g) => { const s = Math.sin(g / 2); return [x * s, y * s, z * s, Math.cos(g / 2)]; };
  const gira = (q, x, y, z) => { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; };
  const inclinado = (o) => !!(o && (+o.inclinacao367 || +o.rolagem368 || +o.inclinacao362 || (o.customMeshXform && !o.customMesh && (+o.customMeshXform.rotX || +o.customMeshXform.rotZ))));

  /** pivô do giro de inclinação, anotado pelo motor quando gira a malha (id → { y relativo ao objeto }) */
  const PIVO = new Map();
  function anotarPivo(o, x, y, z, baseY) { if (o && o.id != null) PIVO.set(String(o.id), { dx: x - o.x, dy: y - baseY, dz: z - o.y, a: +o.angulo || 0, h: +o.altura || 0 }); CACHE.delete(o); }

  const CACHE = new WeakMap();
  const chaveDe = (o) => { const x = o.customMeshXform || {}, p = PIVO.get(String(o.id)); return [o.x, o.y, o.angulo, o.altura, o.elevacao, o.largura, o.profundidade, o.inclinacao367, o.rolagem368, o.inclinacao362, o.inclinacaoDir362, x.rotX, x.rotZ, p ? p.dy : ''].join('|'); };
  /** giros aplicados ao objeto, na ordem: [{ q, qi, p: [x, y, z] }] — y relativo ao nível do andar do objeto (como objectTopHeightAt) */
  function giros(o, semX) {
    const k = chaveDe(o) + (semX ? 's' : ''); let c = CACHE.get(o); if (c && c.k === k) return c.L;
    const L = [], ang = +o.angulo || 0, el = +o.elevacao || 0, h = +o.altura || 0, xf = o.customMeshXform || {};
    const por = (q, p) => L.push({ q, qi: conj(q), p });
    if (!semX && !o.customMesh && (+xf.rotX || +xf.rotZ)) { const rx = eixo(1, 0, 0, +xf.rotX || 0), rz = eixo(0, 0, 1, +xf.rotZ || 0); por(mul(rx, rz), [o.x, el, o.y]); }
    if (+o.inclinacao367 || +o.rolagem368) {
      const y = eixo(0, 1, 0, -ang), q = mul(mul(y, mul(eixo(1, 0, 0, -(+o.inclinacao367 || 0) * RAD), eixo(0, 0, 1, (+o.rolagem368 || 0) * RAD))), conj(y));
      const pv = PIVO.get(String(o.id)); por(q, pv && Math.abs(pv.h - h) < 1e-6 && Math.abs(pv.a - ang) < 1e-6 ? [o.x + pv.dx, el + pv.dy, o.y + pv.dz] : [o.x, el + h / 2, o.y]);
    }
    if (+o.inclinacao362) {
      const g = (+o.inclinacaoDir362 || 0) * RAD, lx = Math.cos(g), ly = Math.sin(g), ca = Math.cos(ang), sa = Math.sin(ang), dx = lx * ca - ly * sa, dz = lx * sa + ly * ca, meio = (Math.abs(lx) > 0.5 ? (+o.largura || 1) : (+o.profundidade || 1)) / 2;
      por(eixo(-dz, 0, dx, +o.inclinacao362 * RAD), [o.x - dx * meio, el, o.y - dz * meio]);
    }
    c = { k, L }; CACHE.set(o, c); return L;
  }
  const paraLocal = (L, x, y, z) => { for (let i = L.length - 1; i >= 0; i--) { const g = L[i], v = gira(g.qi, x - g.p[0], y - g.p[1], z - g.p[2]); x = v[0] + g.p[0]; y = v[1] + g.p[1]; z = v[2] + g.p[2]; } return [x, y, z]; };
  const paraMundo = (L, x, y, z) => { for (let i = 0; i < L.length; i++) { const g = L[i], v = gira(g.q, x - g.p[0], y - g.p[1], z - g.p[2]); x = v[0] + g.p[0]; y = v[1] + g.p[1]; z = v[2] + g.p[2]; } return [x, y, z]; };
  /** componente vertical, no referencial do objeto reto, de "para cima" do mundo (cos da inclinação total) */
  const cima = (L) => { let v = [0, 1, 0]; for (let i = L.length - 1; i >= 0; i--) v = gira(L[i].qi, v[0], v[1], v[2]); return v; };

  let dentro = false;   /* as regras originais são consultadas no referencial reto: sem reentrar aqui */
  function instalar() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || !M.pointInObjectFootprint) return false;
    if (M.objectTopHeightAt._c375 && M.pointInObjectFootprint._c375) return true;
    const tt = M.objectTopHeightAt, p0 = M.pointInObjectFootprint;
    /* a face de cima também pode estar girada sozinha (faces375.topo): soma a diferença no ponto */
    const topoGirado = (o) => !!(o && o.faces375 && o.faces375.topo && (+o.faces375.topo.x || +o.faces375.topo.z) && window.Faces375 && Faces375.ehLaje(o));
    const t0 = function (o, x, z) {
      const h = tt.apply(M, arguments); if (!topoGirado(o) || !Number.isFinite(h)) return h;
      const a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = z - o.y, cc = Faces375.centro(o), f = o.faces375.topo;
      return h + (-dx * s + dz * c - cc[1]) * Math.tan((+f.x || 0) * RAD) + (dx * c + dz * s - cc[0]) * Math.tan((+f.z || 0) * RAD);
    };
    const semX = (o) => !!(window.PisoVolumes291 && window.PisoCustom && PisoCustom.tem(o) && o.customMeshXform);   /* já tratado em piso-volumes.js */
    /** ponto do topo do objeto na vertical do mundo por (x, z): { y, l: [x, z] no referencial reto } ou null */
    function achar(o, x, z, extra) {
      const L = giros(o, semX(o)); if (!L.length) return null;
      const u = cima(L); if (Math.abs(u[1]) < 0.17) return null;   /* mais de ~80°: é parede, não chão */
      let y = L[L.length - 1].p[1], p = null;
      for (let i = 0; i < 7; i++) {
        p = paraLocal(L, x, y, z); const h = t0.call(M, o, p[0], p[2], extra && extra[0], extra && extra[1]); if (!Number.isFinite(h)) return null;
        const d = (h - p[1]) / u[1]; y += d; if (Math.abs(d) < 1e-4) break;
      }
      p = paraLocal(L, x, y, z); return { y, l: [p[0], p[2]] };
    }
    const guarda = new WeakMap();
    const topo = function (o, x, y, alturaPiso, map) {
      if (dentro || !inclinado(o)) return topoGirado(o) ? t0(o, x, y, alturaPiso, map) : tt.apply(this, arguments);
      giros(o, semX(o)); const c = CACHE.get(o), m = guarda.get(o); if (m && c && m.c === c && Math.abs(m.x - x) < 1e-4 && Math.abs(m.z - y) < 1e-4) return m.r;
      dentro = true; try { const a = achar(o, x, y, [alturaPiso, map]); const r = a ? a.y : t0(o, x, y, alturaPiso, map); guarda.set(o, { c: CACHE.get(o), x, z: y, r }); return r; } finally { dentro = false; }
    };
    const pe = function (o, x, y) {
      if (dentro || !inclinado(o)) return p0.apply(this, arguments);
      dentro = true; try { const L = giros(o, semX(o)); if (!L.length) return p0.apply(this, arguments); const a = achar(o, x, y); return a ? p0.call(M, o, a.l[0], a.l[1]) : false; } finally { dentro = false; }
    };
    topo._c375 = pe._c375 = true; M.objectTopHeightAt = topo; M.pointInObjectFootprint = pe; return true;
  }
  /* por último na fila dos que mexem na altura do chão (escadas, rampas, veículos…): instala depois de tudo carregado e confere mais uma vez */
  const tarde = () => { instalar(); setTimeout(instalar, 1500); };
  if (document.readyState === 'complete') tarde(); else window.addEventListener('load', tarde);

  window.Chao375 = { inclinado, giros, paraLocal, paraMundo, cima, gira, mul, conj, eixo, anotarPivo, instalar };
})();
