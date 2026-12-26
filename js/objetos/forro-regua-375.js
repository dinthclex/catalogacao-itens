/* js/objetos/forro-regua-375.js — [375ª K] FORRO EM RÉGUAS, DE PVC OU DE MADEIRA, PARA FECHAR O TELHADO POR BAIXO (window.ForroRegua375)
 *
 * Pedido (verbatim): "forro de plástico para tapar a parte de baixo do telhado. Deve ser possível colocar várias em seuqência por uma configuração
 * e ter sistemáticas de manipulação como o objeto Piso e teto. Deve ser possível colocar um forro de madeira com as mesmas sistemáticas e
 * configurações."
 *
 * O QUE FAZ:
 *  • Um objeto só cobre o ambiente: "Réguas lado a lado" × largura da régua e "Fileiras em sequência" × comprimento da régua dão o tamanho do forro.
 *    Entre uma fileira e outra entra o perfil de emenda (H), como na obra.
 *  • Manipula-se como o Piso e o Teto: alças, contorno livre, recortes, vértices, lados e faces inclinadas (entra em PisoCustom.TIPOS e Faces375).
 *    Com contorno livre, as quantidades passam a ser o resultado da forma (ficam apagadas até a forma voltar a ser retângulo).
 *  • Inclinação: acompanha o caimento do telhado (gira as duas faces juntas, na largura ou na profundidade).
 *  • Arremate (roda-forro) em toda a borda e nos recortes, e a estrutura de fixação por cima (metalon ou ripas a cada 60 cm).
 * MEDIDAS (nota de pesquisa 269): régua de PVC de 200 mm, 6/8/10 mm de espessura, 3 a 8 m; lambri de madeira de 100 mm × 10 mm.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TP = 'forro-regua375', cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), RAD = Math.PI / 180, PC = () => window.PisoCustom;
  const MODS = { pvc: { rot: 'Forro de PVC (réguas de 20 cm)', larg: 0.2, comp: 4, n: 20, esp: 0.008, cor: '#f3f4f1', est: 'metalon' }, madeira: { rot: 'Forro de madeira (lambri de 10 cm)', larg: 0.1, comp: 3, n: 40, esp: 0.01, cor: '#b98046', est: 'ripa' } };
  const CORES = { pvc: [['#f3f4f1', 'Branco'], ['#e9dfc4', 'Marfim'], ['#c08a55', 'Cerejeira'], ['#6f3a22', 'Mogno']], madeira: [['#d9b27c', 'Pinus'], ['#b98046', 'Cedrinho'], ['#8a5429', 'Angelim'], ['#5c3a22', 'Imbuia']] };
  const mid = (o) => (window.ObjDet && MODS[ObjDet.modeloDe(o)] ? ObjDet.modeloDe(o) : 'pvc');
  const cfg = (o) => { const m = MODS[mid(o)]; return Object.assign({ larg: m.larg, comp: m.comp, dir: 'z', arremate: true, estrutura: true, emenda: true, cor: m.cor, inclX: 0, inclZ: 0 }, (o && o.forro375) || {}); };
  const contorno = (o, W, D) => { const P = PC(); return P && P.tem(o) ? o.pisoPoligono : { contorno: [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], furos: [] }; };
  const caixa = (c) => { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; c.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]); }); return { x0: a, x1: b, z0: d, z1: e }; };
  /** quantidade de réguas lado a lado (n) e de fileiras (m) que a medida atual pede */
  function contagem(o, W, D) { const c = cfg(o), A = c.dir === 'z' ? W : D, B = c.dir === 'z' ? D : W; return { n: Math.max(1, Math.ceil(A / c.larg - 0.01)), m: Math.max(1, Math.ceil(B / c.comp - 0.01)) }; }
  const clara = (cor) => { const v = parseInt(String(cor).slice(1), 16) || 0; return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; };
  /** desenho de 4 réguas por 2 m: friso no meio (PVC) ou veios (madeira); a cor lisa do PVC claro não ganha veio */
  function pintura(tipo, cor) {
    return (g, w, h) => { let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, veio = tipo === 'madeira' || clara(cor) < 0.75, p = w / 4; g.fillStyle = cor; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { const x = i * p; g.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,0,0') + ',' + (veio ? r() * 0.09 : 0.012).toFixed(3) + ')'; g.fillRect(x, 0, p, h);
        if (veio) for (let l = 0; l < 22; l++) { g.strokeStyle = 'rgba(45,22,6,' + (0.05 + r() * 0.13).toFixed(3) + ')'; g.lineWidth = 0.6 + r() * 1.3; const xx = x + r() * p, a = 1 + r() * 3, f = Math.round(1 + r() * 2) * Math.PI * 2 / h; g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(cl(xx + Math.sin(y * f + l) * a, x + 1, x + p - 1), y); g.stroke(); }
        if (tipo === 'pvc') { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + p / 2 - 1, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + p / 2 + 1, 0, 1, h); }
        g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x, 0, 2.4, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 2.4, 0, 1.2, h); } };
  }
  /** trechos da reta (eixo = v) que ficam dentro do contorno e fora dos recortes */
  function trechos(aneis, e, v) { const i = e === 'x' ? 0 : 1, j = 1 - i, q = []; aneis.forEach((c) => c.forEach((a, k) => { const b = c[(k + 1) % c.length]; if ((a[i] > v) !== (b[i] > v)) q.push(a[j] + (b[j] - a[j]) * (v - a[i]) / (b[i] - a[i])); })); q.sort((x, y) => x - y); const r = []; for (let k = 0; k + 1 < q.length; k += 2) if (q[k + 1] - q[k] > 0.05) r.push([q[k], q[k + 1]]); return r; }
  function facesDe(o) { const f = JSON.parse(JSON.stringify(o.faces375 || {})), c = cfg(o); ['topo', 'base'].forEach((q) => { f[q] = f[q] || {}; f[q].x = num(f[q].x, 0) + num(c.inclX, 0); f[q].z = num(f[q].z, 0) + num(c.inclZ, 0); }); return f; }
  function construir(P, x) {
    const { T, K, obj: o } = x, W = x.W, D = x.D, H = Math.max(0.005, x.H), c = cfg(o), m = MODS[mid(o)], tipo = mid(o), dd = contorno(o, W, D), cont = dd.contorno, furos = dd.furos || [], bb = caixa(cont), F = window.Faces375, f = facesDe(o);
    const mat = K.textura('forro375' + tipo + c.cor, pintura(tipo, c.cor), tipo === 'pvc' ? 256 : 320, 512, { roughness: tipo === 'pvc' ? 0.35 : 0.6 }), pm = c.larg * 4;
    const fs = PC() && PC().faces ? PC().faces(cont, furos) : [{ outer: cont, holes: [] }], shs = []; fs.forEach((q) => { if (!q.outer || q.outer.length < 3) return; const arr = (r, h) => { const v = r.map((p) => new T.Vector2(p[0], p[1])); return T.ShapeUtils.isClockWise(v) === h ? v : v.reverse(); }, s = new T.Shape(arr(q.outer, false)); q.holes.forEach((h) => { if (h.length > 2) s.holes.push(new T.Path(arr(h, true))); }); shs.push(s); });
    const fn = F ? F.deformadorLaje(cont, H, f) : () => null, tx = Math.tan(num(f.base.x, 0) * RAD), tz = Math.tan(num(f.base.z, 0) * RAD), cx = (bb.x0 + bb.x1) / 2, cz = (bb.z0 + bb.z1) / 2, yB = (a, b) => (b - cz) * tx + (a - cx) * tz, ty = Math.tan(num(f.topo.x, 0) * RAD), tw = Math.tan(num(f.topo.z, 0) * RAD), yT = (a, b) => H + (b - cz) * ty + (a - cx) * tw;
    if (shs.length) { const g = new T.ExtrudeGeometry(shs, { depth: H, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, H, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); u.setXY(i, ((c.dir === 'z' ? a - bb.x0 : b - bb.z0)) / pm, (c.dir === 'z' ? b - bb.z0 : a - bb.x0) / 2); const q = fn(a, p.getY(i), b); if (q) p.setXYZ(i, q[0], q[1], q[2]); } g.computeVertexNormals(); if (mat.map && mat.map.wrapS !== T.RepeatWrapping) { mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping; mat.map.needsUpdate = true; } P.add(g, mat, 0, 0, 0); }
    /* barra de um ponto a outro (mundo do objeto), com seção l × a, centrada em y */
    const barra = (p, q, l, a, mt) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d); if (L < 0.01) return; const g = new T.BoxGeometry(L, a, l), X = new T.Vector3(...d).normalize(), Z = new T.Vector3().crossVectors(X, new T.Vector3(0, 1, 0)).normalize(), Y = new T.Vector3().crossVectors(Z, X); g.applyMatrix4(new T.Matrix4().makeBasis(X, Y, Z).setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)); P.add(g, mt, 0, 0, 0); };
    const cp = tipo === 'pvc' ? K.plastico(c.cor, 0.35) : K.pintado(c.cor), aneis = [cont].concat(furos);
    if (c.arremate) aneis.forEach((an) => an.forEach((a, i) => { const b = an[(i + 1) % an.length], alt = tipo === 'pvc' ? 0.012 : 0.03, l = tipo === 'pvc' ? 0.03 : 0.022, e = 0.0007 * (i % 2); barra([a[0], yB(...a) - alt / 2 - e, a[1]], [b[0], yB(...b) - alt / 2 - e, b[1]], l, alt, cp); }));
    const eixoB = c.dir === 'z' ? ['z', bb.z0, bb.z1] : ['x', bb.x0, bb.x1], ponto = (v, w) => (eixoB[0] === 'z' ? [w, v] : [v, w]);
    if (c.emenda) for (let v = eixoB[1] + c.comp; v < eixoB[2] - 0.03; v += c.comp) trechos(aneis, eixoB[0], v).forEach(([a, b]) => { const p = ponto(v, a), q = ponto(v, b); barra([p[0], yB(...p) - 0.0025, p[1]], [q[0], yB(...q) - 0.0025, q[1]], 0.03, 0.005, cp); });
    if (c.estrutura) { const me = m.est === 'metalon' ? K.metal(0x9aa1a8, 0.45) : K.madeira ? K.madeira(0x9c7446) : K.pintado(0x9c7446), l = m.est === 'metalon' ? 0.02 : 0.05, a = m.est === 'metalon' ? 0.02 : 0.025, comp = eixoB[2] - eixoB[1], n = Math.max(1, Math.ceil(comp / 0.6)); for (let i = 0; i <= n; i++) { const v = cl(eixoB[1] + comp * i / n, eixoB[1] + l, eixoB[2] - l); trechos(aneis, eixoB[0], v).forEach(([p0, q0]) => { const p = ponto(v, p0 + 0.01), q = ponto(v, q0 - 0.01); barra([p[0], yT(...p) + a / 2 + 0.0004, p[1]], [q[0], yT(...q) + a / 2 + 0.0004, q[1]], l, a, me); }); } }
  }
  /* ─────────── painel ─────────── */
  const vg = (v, c) => String(+(+v).toFixed(c == null ? 2 : c)).replace('.', ',');
  function painel(o) {
    const c = cfg(o), t = mid(o), P = PC(), livre = P && P.tem(o), W = +o.largura || 4, D = +o.profundidade || 4, q = contagem(o, W, D), dis = livre ? ' disabled' : '', ap = livre ? ' style="opacity:.5" title="O forro está com contorno livre: as quantidades saem da forma. Restaure o retângulo para defini-las aqui."' : '';
    const nr = (k, r, v, mn, mx, st, x) => '<label class="map-panel-field"' + (x ? ap : '') + '><span>' + r + '</span><input type="number" data-fr375="' + k + '" value="' + v + '" min="' + mn + '" max="' + mx + '" step="' + st + '"' + (x ? dis : '') + '></label>', ck = (k, r) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" style="width:auto" data-fr375="' + k + '"' + (c[k] ? ' checked' : '') + '><span>' + r + '</span></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🏠 Forro em sequência</div>' + nr('n', 'Réguas lado a lado', q.n, 1, 1000, 1, 1) + nr('m', 'Fileiras em sequência', q.m, 1, 100, 1, 1) + nr('larg', 'Largura da régua (cm)', +(c.larg * 100).toFixed(1), 5, 40, 0.5) + nr('comp', 'Comprimento da régua (m)', c.comp, 0.5, 12, 0.1)
      + '<label class="map-panel-field"><span>Réguas correm</span><select data-fr375="dir"><option value="z"' + (c.dir === 'z' ? ' selected' : '') + '>Na profundidade</option><option value="x"' + (c.dir === 'x' ? ' selected' : '') + '>Na largura</option></select></label>'
      + '<div style="font-size:12px;opacity:.85" data-fr-txt>' + vg(W) + ' × ' + vg(D) + ' m · ' + q.n * q.m + ' réguas de ' + vg(c.larg * 100, 1) + ' cm × ' + vg(c.comp) + ' m</div>'
      + nr('inclX', 'Caimento na profundidade (°)', c.inclX, -60, 60, 0.5) + nr('inclZ', 'Caimento na largura (°)', c.inclZ, -60, 60, 0.5)
      + '<label class="map-panel-field"><span>Cor</span><span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">' + CORES[t].map(([h, r]) => '<button type="button" title="' + r + '" data-frcor="' + h + '" style="width:22px;height:22px;border-radius:5px;background:' + h + ';border:2px solid ' + (h === c.cor ? '#3b82f6' : 'rgba(128,128,128,.5)') + '"></button>').join('') + '<input type="color" data-fr375="cor" value="' + c.cor + '" style="width:34px"></span></label>'
      + ck('arremate', 'Arremate na borda (roda-forro)') + ck('emenda', 'Perfil de emenda entre fileiras') + ck('estrutura', 'Estrutura de fixação por cima') + '</div>';
  }
  function ligar(p, o, ctx, salvar) {
    const grava = (k, v) => { const c = cfg(o), W = +o.largura || 4, D = +o.profundidade || 4, q = contagem(o, W, D), patch = {}; if (k === 'n' || k === 'm') q[k] = Math.max(1, Math.round(num(v, 1))); else if (k === 'larg') c.larg = cl(num(v, 20) / 100, 0.05, 0.4); else if (k === 'comp') c.comp = cl(num(v, 4), 0.5, 12); else c[k] = v; patch.forro375 = c;
      if (!(PC() && PC().tem(o)) && /^(n|m|larg|comp|dir)$/.test(k)) { const A = +(q.n * c.larg).toFixed(4), B = +(q.m * c.comp).toFixed(4); patch.largura = c.dir === 'z' ? A : B; patch.profundidade = c.dir === 'z' ? B : A; Object.assign(o, { largura: patch.largura, profundidade: patch.profundidade }); ['largura', 'profundidade'].forEach((z) => { const el = p.querySelector('#obj-' + z); if (el) el.value = patch[z]; }); }
      o.forro375 = c; salvar(patch); const r = contagem(o, +o.largura || 4, +o.profundidade || 4), tx = p.querySelector('[data-fr-txt]'); if (tx) tx.textContent = vg(o.largura) + ' × ' + vg(o.profundidade) + ' m · ' + r.n * r.m + ' réguas de ' + vg(c.larg * 100, 1) + ' cm × ' + vg(c.comp) + ' m'; };
    p.querySelectorAll('[data-fr375]').forEach((i) => i.addEventListener('change', () => { const k = i.dataset.fr375; grava(k, i.type === 'checkbox' ? i.checked : /^incl/.test(k) ? cl(num(i.value, 0), -60, 60) : i.value); })); p.querySelectorAll('[data-frcor]').forEach((b) => b.addEventListener('click', () => { grava('cor', b.dataset.frcor); const i = p.querySelector('[data-fr375="cor"]'); if (i) i.value = b.dataset.frcor; p.querySelectorAll('[data-frcor]').forEach((x) => { x.style.borderColor = x === b ? '#3b82f6' : 'rgba(128,128,128,.5)'; }); }));
  }
  /** 2D: as réguas (só as linhas que têm espaço na tela), as emendas e a borda */
  function draw2D(ctx, o, z) {
    const W = +o.largura || 4, D = +o.profundidade || 4, c = cfg(o), dd = contorno(o, W, D), bb = caixa(dd.contorno); ctx.save(); ctx.beginPath(); [dd.contorno].concat(dd.furos || []).forEach((a) => { a.forEach((p, i) => (i ? ctx.lineTo(p[0] * z, p[1] * z) : ctx.moveTo(p[0] * z, p[1] * z))); ctx.closePath(); }); ctx.globalAlpha *= 0.55; ctx.fillStyle = c.cor; ctx.fill('evenodd'); ctx.clip('evenodd'); ctx.globalAlpha /= 0.55; ctx.strokeStyle = 'rgba(60,45,30,.55)'; ctx.lineWidth = 1;
    const ez = c.dir === 'z', a0 = ez ? bb.x0 : bb.z0, a1 = ez ? bb.x1 : bb.z1, b0 = ez ? bb.z0 : bb.x0, b1 = ez ? bb.z1 : bb.x1, lin = (u, v, w, t) => { const q = (s, r) => (ez ? [s * z, r * z] : [r * z, s * z]); ctx.moveTo(...q(u, v)); ctx.lineTo(...q(w, t)); }; let ps = c.larg; while (ps * z < 5) ps *= 2; ctx.beginPath(); if ((a1 - a0) / ps < 600) for (let v = a0 + ps; v < a1 - 1e-3; v += ps) lin(v, b0, v, b1); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); for (let v = b0 + c.comp; v < b1 - 0.03; v += c.comp) lin(a0, v, a1, v); ctx.stroke(); ctx.restore();
  }
  (function liga(n) {
    const P = PC(), CC = window.CatalogoCasa, F = window.Faces375; if (!P || !CC || !window.ObjDet || !window.InfraTipos || !F) { if (n < 300) setTimeout(() => liga(n + 1), 200); return; } if (P._fr375) return; P._fr375 = true;
    P.TIPOS.push(TP); if (!F.LAJES.includes(TP)) F.LAJES.push(TP); const M = window.MapView; if (M && M._TIPOS_COM_GIZMO && !M._TIPOS_COM_GIZMO.includes(TP)) M._TIPOS_COM_GIZMO.push(TP); try { if (window.Engine3D && Array.isArray(Engine3D.TIPOS_ESTRUTURA) && !Engine3D.TIPOS_ESTRUTURA.includes(TP)) Engine3D.TIPOS_ESTRUTURA.push(TP); } catch (e) { /* ignora */ }
    const R = {}; Object.keys(MODS).forEach((k) => { const m = MODS[k]; R[k] = { rotulo: m.rot, info: 'Elevação = altura do forro; quantidades, caimento e cor na seção "Forro em sequência"', w: m.n * m.larg, d: m.comp, h: m.esp, y0: 2.6, build: construir, semProto353: true }; });
    InfraTipos.registrar(TP, { rotulo: 'Forro em réguas (PVC ou madeira)', categoria: 'estrutura', especial: false, perfil: { w: 4, d: 4, h: 0.008, y0: 2.6, color: 0xf3f4f1 }, icone: '<rect x="3" y="5" width="18" height="14"/><path d="M6.6 5v14M10.2 5v14M13.8 5v14M17.4 5v14"/>', build: () => true });
    CC.reg(TP, { rotulo: 'Forro em réguas (PVC ou madeira)', icone: '🏠', cat: 'estrutura', padrao: 'pvc', semEmpilhar: true, naoApoio: true, modelos: R, painelExtra: painel, wireExtra: ligar });
    (function no2D() { const OT = window.ObjectTypes; if (!OT || !OT.tryDraw2D) return setTimeout(no2D, 400); if (OT._fr375) return; OT._fr375 = true; const orig = OT.tryDraw2D; OT.tryDraw2D = function (renderer, ctx, obj) { if (!obj || obj.tipo !== TP) return orig.apply(this, arguments); try { draw2D(ctx, obj, (renderer && renderer.view && renderer.view.zoom) || 1); } catch (e) { console.warn('[375ª] forro 2D', e); } return true; }; })();
  })(0);
  window.ForroRegua375 = { cfg, contagem, draw2D, MODS, TIPO: TP };
})();
