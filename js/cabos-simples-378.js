/* js/cabos-simples-378.js — [378ª rodada, lote 5] CABOS DO 3D EM MODO SIMPLES: uma única superfície (fita) ou um traço por cabo
 * (window.Cabos378).
 *
 * Pedido (verbatim): "Para não lotar de cabos e encher de superfícies o 3D, deve ter um modo de muito mais simples para todos os cabos, um
 * traço ou uma única superfície. Por padrão ativado."
 *
 * CAUSA do peso: cada cabo de ligação era montado com malhas próprias — um tubo de até 220 × 6 faces, os dois plugues (3 a 6 malhas cada, com
 * material próprio) e, atrás do patch panel, mais 8 fios com listra. Cada malha é uma chamada de desenho: 30 postos com 5 cabos passavam de mil
 * chamadas só de fio, além de mais de cem mil triângulos.
 *
 * O que faz (Configurações 3D › 🔌 Cabos no 3D):
 *  • Fita (padrão): cada cabo é UMA superfície com a largura certa, que gira na placa de vídeo para ficar sempre de frente para a câmera
 *    (2 triângulos por trecho; trechos retos não são divididos) e recebe a luz como se fosse redonda. Todos os cabos de uma região saem numa
 *    malha só = 1 chamada de desenho. Nunca fica mais fina que 1 pixel (não pisca ao longe) e some quando não daria para ver.
 *  • Traço: uma linha de 1 pixel por cabo, também numa malha só por região.
 *  • Detalhado: tubo e plugues completos, cada cabo com as suas malhas.
 *  • Cabos que fazem parte de um objeto (dentro do PC, fio do mouse, chicote da fonte, carregador…): fio de 3 faces, sem tampas e só com os
 *    trechos que mudam de direção, na mesma malha do objeto (não cria chamada de desenho).
 *
 * Quem usa: js/engine3d-rede-mesh.js (cabos de rede e chicotes do rack), js/pc/pc-3d.js (cabos dos computadores), js/objetos/dg-ligacoes-377.js
 * (telefonia), js/objetos/od-rede-eletrica.js (linhas de transmissão), P.tubo(..., { cabo: 1 }) em js/objetos/ObjetosDetalhados.js e quem
 * monta TubeGeometry direto (Cabos378.tubo). Os orbs para ligar e moldar: js/cabos-orbes-378.js.
 * A geometria guarda a fita deitada na horizontal; o shader a vira para a câmera. Assim, qualquer rotina que troque o material ou exporte a
 * cena continua com um cabo visível. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Cabos378) return;
  const PADRAO = { aspecto: 'fita', plugues: true, embutidos: true, selecionado: true }, CEL = 16;
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  let _cfg = null, _de = 0;
  function cfg() { const o = C0().cabos378 || null; if (_cfg && _de === o) return _cfg; _de = o; _cfg = Object.assign({}, PADRAO, o || {}); if (['fita', 'traco', 'tubo'].indexOf(_cfg.aspecto) < 0) _cfg.aspecto = 'fita'; return _cfg; }
  const simples = () => cfg().aspecto !== 'tubo', embutidos = () => simples() && cfg().embutidos !== false;
  const chave = () => { const c = cfg(); return c.aspecto + (c.plugues ? 'p' : ''); };

  /* ═════════ geometria ═════════ */
  /** pontos [[x,y,z]…], [{x,y,z}…] ou lista corrida → Float64Array corrida, sem pontos repetidos */
  function corrida(P) {
    const n0 = P.length; if (!n0) return new Float64Array(0); const chata = typeof P[0] === 'number', n = chata ? n0 / 3 : n0, s = new Float64Array(n * 3); let k = 0;
    for (let i = 0; i < n; i++) {
      const q = chata ? null : P[i], x = chata ? P[i * 3] : q.x != null ? q.x : q[0], y = chata ? P[i * 3 + 1] : q.y != null ? q.y : q[1], z = chata ? P[i * 3 + 2] : q.z != null ? q.z : q[2];
      if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z))) continue;
      if (k && Math.abs(s[k - 3] - x) + Math.abs(s[k - 2] - y) + Math.abs(s[k - 1] - z) < 1e-6) continue;
      s[k++] = x; s[k++] = y; s[k++] = z;
    }
    return s.subarray(0, k);
  }
  /** Douglas–Peucker: tira os pontos que ficam a menos de `tol` da reta entre os vizinhos que sobram */
  function simplificar(P, tol) {
    const n = P.length / 3; if (n <= 2) return P; const fica = new Uint8Array(n), pilha = [0, n - 1], t2 = tol * tol; fica[0] = fica[n - 1] = 1; let m = 2;
    while (pilha.length) {
      const b = pilha.pop(), a = pilha.pop(); if (b - a < 2) continue;
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], dx = P[b * 3] - ax, dy = P[b * 3 + 1] - ay, dz = P[b * 3 + 2] - az, L2 = dx * dx + dy * dy + dz * dz; let pior = -1, dp = t2;
      for (let i = a + 1; i < b; i++) {
        const vx = P[i * 3] - ax, vy = P[i * 3 + 1] - ay, vz = P[i * 3 + 2] - az; let t = L2 > 1e-18 ? (vx * dx + vy * dy + vz * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = vx - dx * t, ey = vy - dy * t, ez = vz - dz * t, d2 = ex * ex + ey * ey + ez * ez; if (d2 > dp) { dp = d2; pior = i; }
      }
      if (pior >= 0) { fica[pior] = 1; m++; pilha.push(a, pior, pior, b); }
    }
    const s = new Float64Array(m * 3); let k = 0; for (let i = 0; i < n; i++) if (fica[i]) { s[k++] = P[i * 3]; s[k++] = P[i * 3 + 1]; s[k++] = P[i * 3 + 2]; } return s;
  }
  const tolDe = (r) => Math.max(0.0003, Math.min(0.03, r * 0.3));
  /** curva do three.js (ou lista de pontos) → pontos já simplificados para um cabo de raio r */
  function pontosDe(curva, r, n) { return simplificar(corrida(curva && curva.getPoints ? curva.getPoints(n || 96) : curva), tolDe(r)); }
  const corLin = (T, cor) => { if (Array.isArray(cor)) return cor; const c = cor && cor.isColor ? cor : new T.Color(cor == null ? 0x222222 : cor); return [c.r, c.g, c.b]; };
  /** direção no ponto i (média dos dois trechos) e quanto alargar no canto para a fita não afinar */
  function direcao(P, i, n, o) {
    let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; const k = i * 3;
    if (i > 0) { ax = P[k] - P[k - 3]; ay = P[k + 1] - P[k - 2]; az = P[k + 2] - P[k - 1]; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; }
    if (i < n - 1) { bx = P[k + 3] - P[k]; by = P[k + 4] - P[k + 1]; bz = P[k + 5] - P[k + 2]; const l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; }
    if (i === 0) { ax = bx; ay = by; az = bz; } else if (i === n - 1) { bx = ax; by = ay; bz = az; }
    let x = ax + bx, y = ay + by, z = az + bz; const l = Math.hypot(x, y, z); if (l < 0.02) { o[0] = ax; o[1] = ay; o[2] = az; o[3] = 1; return; } o[0] = x / l; o[1] = y / l; o[2] = z / l; o[3] = Math.min(1.5, 2 / l);
  }
  /* w = 1 é também o valor que o WebGL dá a um atributo que não existe: significa "não é fita" (plugue, ou geometria refeita por outra rotina) */
  const SEM_FITA = 1, fr = Math.fround, LIM = fr(0.95);
  /** monta a geometria de vários cabos e plugues: itens [{ p, r, cor }], caixas [{ c, x, y, z, h:[hx,hy,hz], cor }] (z = eixo que sai da porta) */
  function geoFita(T, itens, caixas) {
    let nv = 0, ni = 0; itens.forEach((q) => { const n = q.p.length / 3; if (n > 1) { nv += n * 2; ni += (n - 1) * 6; } }); nv += caixas.length * 20; ni += caixas.length * 30;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), fit = new Float32Array(nv * 4), col = new Float32Array(nv * 3), ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0; const d = [0, 0, 0, 1];
    itens.forEach((q) => {
      const P = q.p, n = P.length / 3, C = corLin(T, q.cor), v0 = v; if (n < 2) return;
      for (let i = 0; i < n; i++) {
        direcao(P, i, n, d); const tx = fr(d[0]), ty = fr(d[1]), tz = fr(d[2]), w = fr(Math.min(0.9, q.r * d[3])); let lx, ly, lz;
        if (Math.abs(ty) < LIM) { const l = Math.hypot(tz, tx); lx = -tz / l; ly = 0; lz = tx / l; } else { const l = Math.hypot(tz, ty); lx = 0; ly = tz / l; lz = -ty / l; }
        for (let s = -1; s < 2; s += 2) {
          const a = v * 3, b = v * 4; pos[a] = P[i * 3] + lx * w * s; pos[a + 1] = P[i * 3 + 1] + ly * w * s; pos[a + 2] = P[i * 3 + 2] + lz * w * s; nor[a] = lz * ty - ly * tz; nor[a + 1] = lx * tz - lz * tx; nor[a + 2] = ly * tx - lx * ty;
          fit[b] = tx; fit[b + 1] = ty; fit[b + 2] = tz; fit[b + 3] = w * s; col[a] = C[0]; col[a + 1] = C[1]; col[a + 2] = C[2]; v++;
        }
        if (i) { const A = v0 + (i - 1) * 2, B = A + 2; ind[k++] = A; ind[k++] = A + 1; ind[k++] = B; ind[k++] = A + 1; ind[k++] = B + 1; ind[k++] = B; }
      }
    });
    caixas.forEach((q) => {
      const C = corLin(T, q.cor), E = [q.x, q.y, q.z], h = q.h, F = [[0, 1, 2, 1], [0, 2, 1, -1], [1, 2, 0, 1], [1, 0, 2, -1], [2, 0, 1, 1]];   /* 4 lados e a frente: o fundo fica dentro da porta */
      F.forEach(([e, a, b, s]) => {
        const v0 = v; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([ka, kb]) => {
          const i = v * 3; for (let j = 0; j < 3; j++) { pos[i + j] = q.c[j] + E[e][j] * h[e] * s + E[a][j] * h[a] * ka + E[b][j] * h[b] * kb; nor[i + j] = E[e][j] * s; col[i + j] = C[j]; } fit[v * 4 + 3] = SEM_FITA; v++;
        }); ind[k++] = v0; ind[k++] = v0 + 1; ind[k++] = v0 + 2; ind[k++] = v0; ind[k++] = v0 + 2; ind[k++] = v0 + 3;
      });
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('fita378', new T.BufferAttribute(fit, 4)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(ind, 1)); return g;
  }
  function geoTraco(T, itens) {
    let n = 0; itens.forEach((q) => { n += Math.max(0, q.p.length / 3 - 1); }); const pos = new Float32Array(n * 6), col = new Float32Array(n * 6); let k = 0;
    itens.forEach((q) => { const P = q.p, C = corLin(T, q.cor); for (let i = 3; i < P.length; i += 3) { for (let j = 0; j < 3; j++) { pos[k + j] = P[i - 3 + j]; pos[k + 3 + j] = P[i + j]; col[k + j] = col[k + 3 + j] = C[j]; } k += 6; } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); return g;
  }

  /* ═════════ material da fita ═════════ */
  let _T = null, _mat = null, _linha = null; const v4 = { v: null };
  /** opc: min = meia largura mínima em pixels (0,5 = 1 pixel de largura) · some = abaixo desta fração de pixel o cabo não é desenhado */
  function novoMaterial(T, opc) {
    opc = opc || {}; const U = { value: new T.Vector3(2 / 1080, opc.min == null ? 0.5 : opc.min, opc.some == null ? 0.1 : opc.some) }, m = new T.MeshLambertMaterial({ color: opc.cor == null ? 0xffffff : opc.cor, vertexColors: true });
    m.name = 'cabos378'; m.userData = { compartilhado: !!opc.comum, odCompartilhado: !!opc.comum, semShader293: true, fita378: U, manterTextura: true }; if (opc.opacidade != null) { m.transparent = true; m.opacity = opc.opacidade; m.depthWrite = false; } if (opc.porCima) m.depthTest = false;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFita378 = U; sh.vertexShader = 'attribute vec4 fita378;\nuniform vec3 uFita378;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n'
        + 'if (fita378.w != 1.0) {\n'
        + '  vec3 t0 = fita378.xyz, l0 = abs(t0.y) < 0.95 ? normalize(vec3(-t0.z, 0.0, t0.x)) : normalize(vec3(0.0, t0.z, -t0.y));\n'
        + '  vec4 cv = modelViewMatrix * vec4(position - l0 * fita378.w, 1.0); mat3 mv3 = mat3(modelViewMatrix);\n'
        + '  vec3 olho = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-cv.xyz), ld = cross(mv3 * t0, olho); float ll = length(ld);\n'
        + '  ld = ll > 1e-4 ? ld / ll : normalize(mv3 * l0);\n'
        + '  float px = (isOrthographic ? 1.0 : max(0.0, -cv.z)) * uFita378.x / projectionMatrix[1][1], r = abs(fita378.w), w = max(r, px * uFita378.y), s = sign(fita378.w);\n'
        + '  if (r < px * uFita378.z) w = 0.0;\n'
        + '  mvPosition = vec4(cv.xyz + ld * (s * w), 1.0); gl_Position = projectionMatrix * mvPosition;\n#ifndef FLAT_SHADED\n  vNormal = normalize(ld * (s * 0.87) + olho * 0.5);\n#endif\n'   /* [379ª] com "Low poly" ligado o three.js não declara vNormal (a face é chapada): o shader não compilava e todos os cabos sumiam */
        + '}\n');
      /* piso de brilho de 20 % da própria cor: o lado da sombra não vai a preto (o mesmo do cabo em tubo, 221ª rodada) */
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.2;');
    };
    m.customProgramCacheKey = () => 'cabos378'; return m;
  }
  /** traço: linha de 1 pixel que recebe a luz da cena como uma superfície de frente para quem olha (com cor pura ela brilhava no escuro) */
  function novoTraco(T, cor, comum) {
    const m = new T.MeshLambertMaterial({ color: cor == null ? 0xffffff : cor, vertexColors: true }); m.name = 'cabos378t'; m.userData = { compartilhado: !!comum, odCompartilhado: !!comum, traco378: true, semShader293: true, manterTextura: true };
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifndef FLAT_SHADED\nvNormal = normalize((isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-mvPosition.xyz)) + vec3(0.0, 0.35, 0.0));\n#endif'); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.2;'); };
    m.customProgramCacheKey = () => 'cabos378t'; return m;
  }
  function comuns(T) { if (_T !== T) { _T = T; _mat = novoMaterial(T, { comum: true }); _linha = novoTraco(T, null, true); } }
  /* altura do que está sendo desenhado, em pixels: vem da janela de desenho em uso (o motor trabalha com o canvas em 1 × 1 e muda só a janela; vale também para espelhos e câmeras) */
  function antes(R) { const m = this.material, U = m && m.userData && m.userData.fita378; if (!U) return; if (!v4.v) v4.v = new _T.Vector4(); U.value.x = 2 / Math.max(1, R.getCurrentViewport(v4.v).w); }
  const nada = () => {};
  /** Malha (fita ou traço) de vários cabos. opc: caixas, material, aspecto ('fita' | 'traco'). Pontos em coordenadas do grupo que vai recebê-la. */
  function malha(T, itens, opc) {
    comuns(T); opc = opc || {}; const tr = (opc.aspecto || cfg().aspecto) === 'traco'; let o;
    if (tr) o = new T.LineSegments(geoTraco(T, itens), opc.material && opc.material.userData.traco378 ? opc.material : _linha);
    else { o = new T.Mesh(geoFita(T, itens, opc.caixas || []), opc.material || _mat); o.onBeforeRender = antes; }
    o.raycast = nada; o.castShadow = false; o.receiveShadow = false; o.matrixAutoUpdate = false; o.name = 'cabos378';
    o.userData = { semPick: true, semAssar: true, semOrcamento: true, semLod372: true, lod375Fora: true, orcamento373Fora: true, semColisao: true, cabos378: true, pcCabo: true };
    if (o.geometry.attributes.position.count) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += 0.02; } else o.visible = false; return o;
  }

  /* ═════════ cabo que faz parte de um objeto: fio de 3 faces ═════════ */
  /** o triângulo tem a mesma largura média do cabo redondo (raio × 1,2); anéis perpendiculares ao eixo, sem torção */
  function fio(T, curva, r, n) {
    const P = pontosDe(curva, r, n || 64), N = P.length / 3; if (N < 2) return null; const pos = new Float32Array(N * 12), nor = new Float32Array(N * 12), uv = new Float32Array(N * 8), ind = new Uint16Array((N - 1) * 18), d = [0, 0, 0, 1], R = r * 1.2; let ux = 0, uy = 0, uz = 0, k = 0;
    for (let i = 0; i < N; i++) {
      direcao(P, i, N, d); const [tx, ty, tz] = d;
      if (!i) { const e = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0]; ux = ty * e[2] - tz * e[1]; uy = tz * e[0] - tx * e[2]; uz = tx * e[1] - ty * e[0]; }
      const q = ux * tx + uy * ty + uz * tz; ux -= tx * q; uy -= ty * q; uz -= tz * q; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      for (let s = 0; s < 4; s++) { const g = (s % 3) / 3 * Math.PI * 2, c = Math.cos(g), z = Math.sin(g), a = (i * 4 + s) * 3, nx = ux * c + vx * z, ny = uy * c + vy * z, nz = uz * c + vz * z; nor[a] = nx; nor[a + 1] = ny; nor[a + 2] = nz; pos[a] = P[i * 3] + nx * R; pos[a + 1] = P[i * 3 + 1] + ny * R; pos[a + 2] = P[i * 3 + 2] + nz * R; uv[(i * 4 + s) * 2] = s / 3; uv[(i * 4 + s) * 2 + 1] = i / (N - 1); }
      if (i) for (let s = 0; s < 3; s++) { const a = (i - 1) * 4 + s, b = i * 4 + s; ind[k++] = a; ind[k++] = a + 1; ind[k++] = b; ind[k++] = a + 1; ind[k++] = b + 1; ind[k++] = b; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ind, 1)); g.userData.fio378 = true; return g;
  }
  /** no lugar de `new T.TubeGeometry(...)` para um cabo de objeto: respeita o modo dos cabos */
  function tubo(T, curva, seg, r, lados, fechada) { return (embutidos() && !fechada && fio(T, curva, r, Math.min(200, Math.max(32, seg || 32)))) || new T.TubeGeometry(curva, seg, r, lados, !!fechada); }

  /* ═════════ ligações: uma malha por região ═════════ */
  /* fonte 'rede' | 'pc' | … ; reg = { itens: [{ p, r, cor }], caixas, predio: { id, ka, kb } | null, sig, info } */
  function estado(eng) {
    let S = eng._cab378; if (S && S.pai === eng._group && S.grupo.parent === eng._group) return S; const T = eng.THREE, g = new T.Group(); g.name = 'cabos-378'; g.userData = { semPick: true, semAssar: true, semOrcamento: true, cabos378: true }; g.matrixAutoUpdate = false;
    eng._group.add(g); S = eng._cab378 = { pai: eng._group, grupo: g, lotes: new Map(), fontes: new Map(), selo: chave() }; return S;
  }
  const temEstado = (eng) => { const S = eng && eng._cab378; return S && S.pai === eng._group && S.grupo.parent === eng._group ? S : null; };
  const fonteDe = (S, f) => { let m = S.fontes.get(f); if (!m) S.fontes.set(f, m = new Map()); return m; };
  const loteDe = (f, id, q) => { if (q.solto) return f + '|só|' + id; const P = q.itens[0] && q.itens[0].p, m = P && P.length ? Math.floor(P.length / 6) * 3 : 0, b = q.predio; return f + '|' + (b ? b.id + ':' + b.ka + ':' + b.kb : '') + '|' + (P && P.length ? Math.floor(P[m] / CEL) + ',' + Math.floor(P[m + 2] / CEL) : ''); };
  function por(eng, f, id, q) {
    const S = estado(eng), F = fonteDe(S, f), v = F.get(id); q.itens = q.itens.filter((x) => x && x.p && x.p.length >= 6); const k = loteDe(f, id, q);
    if (v && v.lote !== k) { const L = S.lotes.get(v.lote); if (L) { L.ids.delete(id); L.sujo = true; } } let L = S.lotes.get(k); if (!L) S.lotes.set(k, L = { k, f, ids: new Set(), malha: null, predio: q.predio || null }); L.ids.add(id); L.sujo = true; q.lote = k; F.set(id, q); return q;
  }
  function tirar(eng, f, id) { const S = temEstado(eng), F = S && S.fontes.get(f), v = F && F.get(id); if (!v) return false; F.delete(id); const L = S.lotes.get(v.lote); if (L) { L.ids.delete(id); L.sujo = true; } return true; }
  function limpar(eng, f) { const S = temEstado(eng), F = S && S.fontes.get(f); if (!F || !F.size) return; [...F.keys()].forEach((id) => tirar(eng, f, id)); }
  const regs = (eng, f) => { const S = temEstado(eng); return (S && S.fontes.get(f)) || new Map(); };
  /** refaz só as malhas das regiões que mudaram */
  function fechar(eng) {
    const S = temEstado(eng); if (!S) return 0; const T = eng.THREE; let n = 0, muda = S.selo !== chave(); if (muda) S.selo = chave();
    S.lotes.forEach((L, k) => {
      if (!L.sujo && !muda) return; L.sujo = false; const vis = L.malha ? L.malha.visible : true; if (L.malha) { S.grupo.remove(L.malha); L.malha.geometry.dispose(); L.malha = null; } if (!L.ids.size) { S.lotes.delete(k); return; }
      const F = S.fontes.get(L.f), itens = [], caixas = []; L.ids.forEach((id) => { const q = F.get(id); if (!q) return; q.itens.forEach((x) => itens.push(x)); if (cfg().plugues) (q.caixas || []).forEach((x) => caixas.push(x)); }); if (!itens.length) return;
      const m = L.malha = malha(T, itens, { caixas }); m.userData.lote378 = k; m.visible = vis; S.grupo.add(m); m.updateMatrix(); m.updateMatrixWorld(true); n++;
    });
    if (eng.requestRender) eng.requestRender(); return n;
  }
  /** andares dos prédios (js/objetos/od-predio-runtime.js, por quadro): a região só aparece com o andar de uma das pontas */
  function andares(eng, porId, CP) { const S = temEstado(eng); if (!S) return; S.lotes.forEach((L) => { const b = L.predio; if (!b || !L.malha) return; const P = porId.get(b.id); if (!P) return; const v = (b.ka != null && CP._visAndar(P, P._R, b.ka)) || (b.kb != null && CP._visAndar(P, P._R, b.kb)); if (L.malha.visible !== v) L.malha.visible = v; }); }
  /** prédio e andares das duas pontas de um cabo */
  function predioDe(a, b) { const ea = a && a.edificioId && a.edificio ? a : null, eb = b && b.edificioId && b.edificio ? b : null; if (!ea && !eb) return null; return { id: (ea || eb).edificioId, ka: ea ? ea.edificio.andar : null, kb: eb ? eb.edificio.andar : null }; }
  const eixos = (T, q) => { const x = new T.Vector3(1, 0, 0).applyQuaternion(q), y = new T.Vector3(0, 1, 0).applyQuaternion(q), z = new T.Vector3(0, 0, 1).applyQuaternion(q); return { x: [x.x, x.y, x.z], y: [y.x, y.y, y.z], z: [z.x, z.y, z.z] }; };
  /** plugue simples: caixa encostada na porta P, saindo pela normal n (largura, altura, comprimento) */
  function caixaPlugue(T, P, n, w, h, comp, cor) { const N = new T.Vector3(n.x, n.y, n.z).normalize(), e = eixos(T, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), N)); return Object.assign(e, { c: [P.x + N.x * comp / 2, P.y + N.y * comp / 2, P.z + N.z * comp / 2], h: [w / 2, h / 2, comp / 2], cor }); }

  /* cabo escolhido no Modo Edição (js/cabos-orbes-378.js): sai da malha da região e aparece inteiro, com tubo e plugues */
  let escolhido = null; const inteiro = (f, id) => !!escolhido && cfg().selecionado !== false && escolhido.f === f && escolhido.id === id;
  function escolher(f, id) { const a = escolhido; escolhido = f ? { f, id } : null; return (a && a.f) || f; }

  /* ═════════ configurações ═════════ */
  function refazer(tudo) {
    const V = window.View3D, E = V && V._engine; if (!E || !E._ready || !E._group) return;
    if (window.GlobalPowerGridEngine) GlobalPowerGridEngine._sigCabos = ''; if (window.GlobalTelecomAndRFGridEngine && GlobalTelecomAndRFGridEngine.refazer3D) GlobalTelecomAndRFGridEngine.refazer3D();   /* linhas de transmissão e telefonia ficam fora do grupo que a remontagem refaz */
    if (tudo && typeof V._rebuildScene === 'function') { V._rebuildScene(); return; }
    try { E.rebuildCabos(); } catch (e) { console.warn('[Cabos378] rede:', e); } try { if (window.PCSim3D) PCSim3D.marcarCabos(); } catch (e) { /* ignora */ }
  }
  async function gravar(p) { const a = cfg(), emb = embutidos(); await MapConfig.set({ cabos378: Object.assign({}, a, p) }); refazer(emb !== embutidos()); }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function html() {
    const c = cfg(), pc = C0().cabosPC354 || 'tubos', op = (v, t) => '<option value="' + v + '"' + (c.aspecto === v ? ' selected' : '') + '>' + t + '</option>', cx = (id, k, t, tit) => '<label class="radio-opt" style="margin-top:6px" title="' + esc(tit) + '"><input type="checkbox" id="' + id + '"' + (c[k] !== false ? ' checked' : '') + '><span><span class="t">' + t + '</span></span></label>';
    return '<div class="mapconfig-section" id="mc-sec-cabos378"><h4 title="Vale para todos os cabos de ligação: rede, computadores, telefonia, linhas de transmissão e os fios que fazem parte dos objetos.">🔌 Cabos no 3D</h4>'
      + '<label class="field" title="Fita: uma superfície por cabo, com a largura real, sempre de frente para a câmera; os cabos de cada região saem numa malha só (1 chamada de desenho). Traço: uma linha de 1 pixel por cabo. Detalhado: tubo e plugues completos, cada cabo com as suas malhas (bem mais pesado)."><span class="lbl">Desenho dos cabos</span><select id="mc-cabos378-aspecto">' + op('fita', 'Simples: fita, uma superfície por cabo (padrão)') + op('traco', 'Simples: traço, uma linha por cabo') + op('tubo', 'Detalhado: tubo e plugues completos') + '</select></label>'
      + cx('mc-cabos378-plugues', 'plugues', 'Plugues nas pontas', 'Uma caixa simples em cada ponta, com a cor e o tamanho do conector. Desmarcado: a fita vai até a porta.')
      + cx('mc-cabos378-embutidos', 'embutidos', 'Também nos cabos que fazem parte de um objeto', 'Chicotes dentro do PC, fio do mouse e do teclado, carregadores, fios de bancada: fio de 3 faces, só com os trechos que mudam de direção. Trocar esta opção remonta o cenário.')
      + cx('mc-cabos378-selecionado', 'selecionado', 'Mostrar inteiro o cabo selecionado no Modo Edição', 'Com a edição ligada, o cabo em que você clicou aparece com tubo e plugues completos, junto dos orbs que ligam e moldam.')
      + '<label class="field" style="margin-top:8px" title="Só os cabos dos computadores. Com ligações diretas, o cabo vai de porta a porta numa curva, sem deitar nas mesas nem contornar os aparelhos."><span class="lbl">Cabos dos computadores</span><select id="mc-cabos354"><option value="tubos"' + (pc === 'tubos' ? ' selected' : '') + '>Pelo caminho das mesas e do chão (padrão)</option><option value="linhas"' + (pc === 'linhas' ? ' selected' : '') + '>Direto de porta a porta, em linhas</option><option value="ocultos"' + (pc === 'ocultos' ? ' selected' : '') + '>Ocultos (as ligações continuam valendo)</option></select></label>' + (window.CabosOrbes378 ? CabosOrbes378.html() : '') + '</div>';
  }
  function registrar() {
    if (!window.MapConfigExtras) { setTimeout(registrar, 300); return; }
    MapConfigExtras.registrar({ id: 'cabos378', ordem: 12, html, wire(m) {
      const s = m.querySelector('#mc-cabos378-aspecto'); if (!s) return; s.addEventListener('change', () => gravar({ aspecto: s.value })); ['plugues', 'embutidos', 'selecionado'].forEach((k) => { const i = m.querySelector('#mc-cabos378-' + k); i.addEventListener('change', () => gravar({ [k]: i.checked })); });
      if (window.CabosOrbes378) CabosOrbes378.wire(m); const p = m.querySelector('#mc-cabos354'); p.addEventListener('change', async () => { await MapConfig.set({ cabosPC354: p.value }); if (window.PCSim3D) { PCSim3D._cabosSujo = true; PCSim3D.marcarCabos(); } });   /* o que fica esmaecido: js/config3d-dependencias.js */
    } });
  }
  registrar();

  /** números para os testes e para o ℹ️ (F8): cabos, malhas e triângulos no modo simples */
  function conta(eng) { const S = temEstado(eng), r = { cabos: 0, malhas: 0, triangulos: 0 }; if (!S) return r; S.fontes.forEach((F) => { r.cabos += F.size; }); S.lotes.forEach((L) => { if (!L.malha) return; r.malhas++; const g = L.malha.geometry; if (g.index) r.triangulos += g.index.count / 3; }); return r; }

  window.Cabos378 = { PADRAO, cfg, gravar, simples, embutidos, chave, malha, novoMaterial, novoTraco, fio, tubo, corrida, simplificar, pontosDe, tolDe, por, tirar, limpar, regs, fechar, andares, predioDe, caixaPlugue, escolher, inteiro, refazer, conta, get escolhido() { return escolhido; } };
})();
