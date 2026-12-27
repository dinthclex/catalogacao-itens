/* [318ª] "Sobre a colisão lateral, vamos centralizar globalmente as duas colisões (servir de chão e lateral). Atualmente, há um controle no
   próprio objeto, remova das janelas de propriedades deles." + prompt-IA "controle de colisão" (GerenciadorColisaoGlobal).

   window.GerenciadorColisaoGlobal (classe) e window.ColisaoGlobal (instância do Ver em 3D). Sem dependências: o prompt pedia three-mesh-bvh,
   mas o projeto não usa bibliotecas novas — a BVH de triângulos (TriBVH) é implementada aqui (mesma ideia: caixas envolventes em árvore,
   teste só dos triângulos das folhas atingidas).

   · CHÃO (de cima para baixo): raio vertical a partir da altura alcançável (pés + degrau máximo) contra a MALHA de verdade dos objetos perto do
     personagem — rampas, degraus, arquibancadas, lajes de cada andar; vale o triângulo "deitado" (normal para cima) mais alto abaixo do limite.
     Soma-se ao chão de sempre (caixas dos objetos, superfícies registradas, paredes).
   · LATERAL (paredes e obstáculos): cápsula do personagem (raio 0,32 m, dos joelhos — acima do degrau máximo — até a cabeça) contra os triângulos
     próximos; a parte do movimento que entraria na parede é anulada e o resto vira deslizamento ao longo dela.
   · Escopo (Configurações 3D › 🧍 Colisão): chão dos objetos liga/desliga; lateral desligada, só objetos grandes (≥ 4 m, monumentos, estádios,
     prédios — padrão) ou todos. Parados, sem gravidade (voando), sentados, dirigindo, no gancho e no voo de câmera (TWEEN), a lateral fica
     suspensa — o voo passa livre e o controle volta sozinho no fim.
   · As BVHs são montadas só quando o personagem chega perto (e reaproveitadas): de quadro em quadro só se consulta a árvore. Objetos que se
     movem (veículos) ficam de fora. */
(function () {
  'use strict';
  const cfg = () => { try { return (window.MapConfig && MapConfig._cache) || {}; } catch (e) { return {}; } };
  const PADRAO = { colisaoChao318: true, colisaoLateral318: 'grandes' };
  const opt = (k) => { const v = cfg()[k]; return v == null ? PADRAO[k] : v; };
  const DINAMICOS = /^(carro|onibus|motocicleta|trator|empilhadeira|paleteira|barco|canoa|navio|caminhao-lixo|maquina-obra|bola-futebol|pedestre|robo|robo-.*|drone-.*|trem-.*|elevador-cabine)$/;
  const SEM_COLISAO = /^(luz|vazio|armadura|lattice|alto-falante|setor-render|piso-chao)$/;

  /* ═════════════ BVH de triângulos ═════════════ */
  class TriBVH {
    constructor(tri) {
      this.tri = tri; const n = tri.length / 9; this.n = n;
      const cen = new Float32Array(n * 3), idx = new Uint32Array(n);
      for (let t = 0; t < n; t++) { const i = t * 9; idx[t] = t; cen[t * 3] = (tri[i] + tri[i + 3] + tri[i + 6]) / 3; cen[t * 3 + 1] = (tri[i + 1] + tri[i + 4] + tri[i + 7]) / 3; cen[t * 3 + 2] = (tri[i + 2] + tri[i + 5] + tri[i + 8]) / 3; }
      /* [375ª C] "Verifique o porquê de ficar dando pequenas travadas, em vez de ser uma produção constante de quadros." — a árvore inteira era
         montada (com ordenação completa em cada nó) na 1ª consulta perto de um objeto grande: 771 ms num quadro só, medidos no IF-mapa. Agora
         cada nó só é dividido quando uma consulta passa por ele, e a divisão é por seleção (metade menor / metade maior) em vez de ordenação:
         a 1ª consulta percorre ~2n triângulos e as seguintes já encontram o caminho pronto. O resultado das consultas é o mesmo. */
      this.cen = cen; this.idx = idx; this.L = [-1]; this.I = [0]; this.C = [n]; this.B = [0, 0, 0, 0, 0, 0]; this._caixa(0, 0, n);
      this.min = [this.B[0], this.B[1], this.B[2]]; this.max = [this.B[3], this.B[4], this.B[5]];
    }
    _caixa(no, a, b) {
      const T = this.tri, idx = this.idx; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let k = a; k < b; k++) { const i = idx[k] * 9; for (let v = i; v < i + 9; v += 3) { const x = T[v], y = T[v + 1], z = T[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
      const o = no * 6, B = this.B; B[o] = x0; B[o + 1] = y0; B[o + 2] = z0; B[o + 3] = x1; B[o + 4] = y1; B[o + 5] = z1;
    }
    /** divide o nó `no` (folha provisória) ao meio no eixo mais comprido */
    _dividir(no) {
      const a = this.I[no], n = this.C[no], b = a + n, o = no * 6, B = this.B, ex = B[o + 3] - B[o], ey = B[o + 4] - B[o + 1], ez = B[o + 5] - B[o + 2], ax = ex > ey ? (ex > ez ? 0 : 2) : (ey > ez ? 1 : 2);
      const idx = this.idx, cen = this.cen, m = (a + b) >> 1; let l = a, r = b - 1;
      while (l < r) { const pv = cen[idx[(l + r) >> 1] * 3 + ax]; let i = l, j = r; while (i <= j) { while (cen[idx[i] * 3 + ax] < pv) i++; while (cen[idx[j] * 3 + ax] > pv) j--; if (i <= j) { const q = idx[i]; idx[i] = idx[j]; idx[j] = q; i++; j--; } } if (m <= j) r = j; else if (m >= i) l = i; else break; }
      const e = this.C.length, d = e + 1; this.L.push(-1, -1); this.I.push(a, m); this.C.push(m - a, b - m); B.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); this._caixa(e, a, m); this._caixa(d, m, b);
      this.L[no] = e; this.I[no] = -(d + 1); this.C[no] = 0;   /* nó interno: cont = 0, L = filho esquerdo, ini = −(filho direito + 1) */
    }
    /** visita os triângulos das folhas cujas caixas passam no teste */
    _visitar(testeCaixa, porTri) {
      /* [365ª] pilha reaproveitada (era um array novo a cada consulta; a cápsula consulta dezenas de vezes por quadro) */
      const st = this._ocupado ? [0] : (this._pilha || (this._pilha = [])), B = this.B; const minha = !this._ocupado; if (minha) { st.length = 0; st.push(0); this._ocupado = true; }
      try {
      while (st.length) {
        const no = st.pop(), o = no * 6; if (!testeCaixa(B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4], B[o + 5])) continue;
        if (this.C[no] > 8) this._dividir(no);
        if (this.C[no] > 0) { const a = this.I[no], b = a + this.C[no]; for (let k = a; k < b; k++) if (porTri(this.idx[k]) === false) return; }
        else { st.push(-this.I[no] - 1, this.L[no]); }
      }
      } finally { if (minha) this._ocupado = false; }
    }
    /** chão: o triângulo "deitado" (normal y > 0,35) mais alto sob (x, z) e abaixo de yTopo */
    chaoEm(x, z, yTopo, yMin) {
      const T = this.tri; let best = null;
      this._visitar((x0, y0, z0, x1, y1, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y0 <= yTopo && y1 >= yMin, (t) => {
        const i = t * 9, ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8];
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) return;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) return;
        const y = u * ay + v * by + w * cy; if (y > yTopo + 1e-4 || y < yMin) return;
        const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
        if (Math.abs(ny / nl) < 0.35) return;   /* parede: não é chão */
        if (best == null || y > best) best = y;
      });
      return best;
    }
    /** raio (origem o, direção d normalizada) → { t, n:[x,y,z] } do triângulo mais perto */
    raio(o, d, far) {
      const T = this.tri; let best = null, bt = far || Infinity; const inv = [1 / d[0], 1 / d[1], 1 / d[2]];
      this._visitar((x0, y0, z0, x1, y1, z1) => { let t0 = 0, t1 = bt; const mn = [x0, y0, z0], mx = [x1, y1, z1]; for (let k = 0; k < 3; k++) { let a = (mn[k] - o[k]) * inv[k], b = (mx[k] - o[k]) * inv[k]; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; } return true; }, (t) => {
        const i = t * 9, e1 = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2]], e2 = [T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]];
        const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) return;
        const f = 1 / det, s = [o[0] - T[i], o[1] - T[i + 1], o[2] - T[i + 2]], u = f * (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]); if (u < 0 || u > 1) return;
        const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = f * (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]); if (v < 0 || u + v > 1) return;
        const tt = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]); if (tt > 1e-4 && tt < bt) { bt = tt; const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; best = { t: tt, n: [n[0] / l, n[1] / l, n[2] / l] }; }
      });
      return best;
    }
    /** triângulos que tocam a esfera (c, r): cb(ponto mais próximo [x,y,z], normal [x,y,z]) — [365ª] os dois arrays são reaproveitados (use-os na hora) */
    esfera(c, r, cb) {
      const T = this.tri;
      this._visitar((x0, y0, z0, x1, y1, z1) => c[0] + r >= x0 && c[0] - r <= x1 && c[1] + r >= y0 && c[1] - r <= y1 && c[2] + r >= z0 && c[2] - r <= z1, (t) => {
        const i = t * 9, q = maisProximo(c, T, i), dx = c[0] - q[0], dy = c[1] - q[1], dz = c[2] - q[2]; if (dx * dx + dy * dy + dz * dz > r * r) return;
        const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
        const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, l = Math.hypot(nx, ny, nz) || 1;
        NR[0] = nx / l; NR[1] = ny / l; NR[2] = nz / l; cb(q, NR);   /* [365ª] q e NR são reaproveitados: o cb usa na hora */
      });
    }
  }
  /** ponto do triângulo (T[i..i+8]) mais próximo de p (Ericson, Real-Time Collision Detection 5.1.5).
   *  [365ª, lote 10] SEM ALOCAR: antes cada chamada criava ~12 vetores (arrays) — com a cápsula testando dezenas de triângulos em várias
   *  alturas a cada quadro, eram ~0,8 MB/s de lixo só aqui (medido), o que puxava a coleta de lixo do navegador a cada poucos segundos (uma
   *  das travadas cíclicas do Ver em 3D). Agora escreve o resultado em `out` (reaproveitado) e só usa números soltos. */
  const QP = [0, 0, 0], NR = [0, 0, 0];
  function maisProximo(p, T, i, out) {
    const o = out || QP, px = p[0], py = p[1], pz = p[2], ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8];
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { o[0] = ax; o[1] = ay; o[2] = az; return o; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { o[0] = bx; o[1] = by; o[2] = bz; return o; }
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const k = d1 / (d1 - d3); o[0] = ax + abx * k; o[1] = ay + aby * k; o[2] = az + abz * k; return o; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { o[0] = cx; o[1] = cy; o[2] = cz; return o; }
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const k = d2 / (d2 - d6); o[0] = ax + acx * k; o[1] = ay + acy * k; o[2] = az + acz * k; return o; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) { const k = (d4 - d3) / ((d4 - d3) + (d5 - d6)); o[0] = bx + (cx - bx) * k; o[1] = by + (cy - by) * k; o[2] = bz + (cz - bz) * k; return o; }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; o[0] = ax + abx * v + acx * w; o[1] = ay + aby * v + acy * w; o[2] = az + abz * v + acz * w; return o;
  }

  /* ═════════════ o gerenciador ═════════════ */
  class GerenciadorColisaoGlobal {
    /* [380ª V7] o raio da cápsula chamava-se `raio`, o mesmo nome do MÉTODO raio() logo abaixo, e o escondia: desde a 318ª o gancho pedia a malha dos
       objetos grandes e recebia "C.raio is not a function", calado por um try/catch */
    constructor(opc) { const o = opc || {}; this.raioCapsula = o.raio || 0.32; this.olhos = o.olhos || 1.65; this.degrau = o.degrau || 0.6; this.cache = new Map(); this.pausado = false; this._idx = null; this._tIdx = 0; this.estat = { bvhs: 0, triangulos: 0, consultasChao: 0, empurroes: 0 }; }
    /** prompt: "definirObjetoAlvo(mesh)" — registra uma malha avulsa como alvo (além dos objetos do mapa) */
    definirObjetoAlvo(mesh) { if (!mesh || !mesh.isMesh) return; mesh.updateMatrixWorld(true); const tri = trisDe([mesh]); this.cache.set('alvo:' + mesh.uuid, { lista: [{ bvh: new TriBVH(tri), min: null }], fixo: true }); }
    pausar() { this.pausado = true; } retomar() { this.pausado = false; }
    /** índice id do objeto → grupo 3D (refeito a cada 2 s) */
    _indice(eng) {
      const agora = performance.now(); if (this._idx && agora - this._tIdx < 2000 && this._idxEng === eng) return this._idx;
      const m = new Map(); (eng && eng._group ? eng._group.children : []).forEach((g) => {
        let id = g.userData && g.userData.objRef && g.userData.objRef.id;
        if (!id) { const pk = g.userData && g.userData.pick; if (pk && pk.type === 'object') id = pk.id; }
        if (!id) { let k = 0; g.traverse((x) => { if (id || k++ > 40) return; const pk = x.userData && x.userData.pick; if (pk && pk.type === 'object' && pk.id) id = pk.id; }); }
        if (id && !m.has(id)) m.set(id, g);
      });
      this._idx = m; this._tIdx = agora; this._idxEng = eng; return m;
    }
    _qualifica(o, modo) {
      if (window.Carrinhos376 && o && (o.tipo === 'carrinho-auxiliar-357' || Carrinhos376.naCarona.has(o.id))) return false;   /* [376ª] o carrinho tem corpo próprio (carrinhos-376.js) e leva o que está nele */
      if (!o || SEM_COLISAO.test(o.tipo || '') || DINAMICOS.test(o.tipo || '') || o._velocidade) return false;
      if (window.Ocultos331 ? Ocultos331.semColisao(o, (window.View3D && View3D._map) || null) : o.visibility === false) return false;   /* [331ª] */
      if (modo === 'todos') return true;
      return (window.NaniteWeb && NaniteWeb.inst.has(o.id)) || Math.max(+o.largura || 0, +o.profundidade || 0, +o.altura || 0) >= 4;
    }
    /** BVHs do objeto (por pedaço da geometria virtual, ou uma do objeto inteiro), no espaço do mundo; montadas sob demanda */
    _bvhs(eng, o, perto) {
      const g = this._indice(eng).get(o.id); if (!g || !g.parent) return null;
      g.updateMatrixWorld(); const e = g.matrixWorld.elements, ass = e[12].toFixed(3) + ',' + e[13].toFixed(3) + ',' + e[14].toFixed(3) + ',' + e[0].toFixed(4) + ',' + e[2].toFixed(4);
      let C = this.cache.get(o.id);
      if (C && (C.g !== g || C.ass !== ass)) { C = null; this.cache.delete(o.id); }
      if (!C) { C = { g, ass, lista: [], nan: null, pronto: false }; this.cache.set(o.id, C); }
      const I = window.NaniteWeb && NaniteWeb.inst.get(o.id);
      if (I && I.g === g) {
        if (!C.nan) { C.nan = I; C.lista = I.pedacos.map((p) => ({ p, bvh: null })); }
        I.alvo.updateMatrixWorld();
        C.lista.forEach((it) => {
          if (it.bvh) return; if (perto && !perto(it.p, I)) return;
          const M = I.alvo.matrixWorld, arrs = NaniteWeb.trianglesNativos(it.p), n = arrs.reduce((s, a) => s + a.length, 0), tri = new Float32Array(n); let off = 0; const v = new I.T.Vector3();
          arrs.forEach((a) => { for (let k = 0; k < a.length; k += 3) { v.set(a[k], a[k + 1], a[k + 2]).applyMatrix4(M); tri[off++] = v.x; tri[off++] = v.y; tri[off++] = v.z; } });
          if (n) { it.bvh = new TriBVH(tri); this.estat.bvhs++; this.estat.triangulos += n / 9; }
        });
        return C.lista.filter((it) => it.bvh);
      }
      if (!C.pronto) { const ms = []; g.traverse((x) => { if (x.isMesh && !x.isInstancedMesh && x.geometry && x.geometry.attributes.position && (x.visible !== false || (x.userData && (x.userData.assadorUiFolha || x.userData.assadorUiFora))) && !(x.userData && (x.userData.naoPick || x.userData.semColisao))) ms.push(x);   /* [366ª] peça ASSADA (escondida, quem desenha é a malha fundida) continua contando para a colisão — antes os pisos e paredes de objetos grandes assados sumiam da colisão */ }); const tri = trisDe(ms); if (tri.length) { C.lista = [{ bvh: new TriBVH(tri) }]; this.estat.bvhs++; this.estat.triangulos += tri.length / 9; } C.pronto = true; }
      return C.lista;
    }
    /** objetos do mapa perto do ponto (grade espacial do Mapping) que entram na colisão de malha */
    _perto(view, x, z, folga) {
      const M = window.Mapping, map = view && view._map; if (!M || !map) return [];
      let L = []; try { L = M._candidatosPiso ? M._candidatosPiso(map, x, z, folga || 1) : (map.objects || []); } catch (e) { L = map.objects || []; }
      const modo = opt('colisaoLateral318');
      const f = folga || 0;
      return L.filter((o) => { if (!this._qualifica(o, modo === 'desligada' ? 'grandes' : modo)) return false; const a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = z - o.y, lx = dx * c - dy * sn, lz = dx * sn + dy * c, w = (+o.largura || (+o.raio || 0.3) * 2) / 2, d = (+o.profundidade || (+o.raio || 0.3) * 2) / 2; return Math.abs(lx) <= w + f && Math.abs(lz) <= d + f; });   /* caixa do objeto com folga (a parede da borda já conta antes de entrar nela) */
    }
    /** chão de malha sob (x, z) até yTopo (pés + degrau) */
    chao(view, x, z, yTopo) {
      if (opt('colisaoChao318') === false) return null; const eng = view._engine; if (!eng) return null;
      let best = null; this.estat.consultasChao++;
      this._perto(view, x, z, 0.5).forEach((o) => {
        const L = this._bvhs(eng, o, (p, I) => this._pedacoPerto(p, I, x, yTopo, z, 3)); if (!L) return;
        L.forEach((it) => { const y = it.bvh.chaoEm(x, z, yTopo, yTopo - 60); if (y != null && (best == null || y > best)) best = y; });
      });
      return best;
    }
    _pedacoPerto(p, I, x, y, z, folga) { const c = p.centro.clone().applyMatrix4(I.alvo.matrixWorld); return Math.hypot(c.x - x, c.y - y, c.z - z) <= p.raio * I.alvo.matrixWorld.getMaxScaleOnAxis() + folga; }
    /** cápsula: devolve {x, z} corrigido (anula a parte do movimento que entra na parede e desliza) */
    lateral(view, x, z, pes) {
      const modo = opt('colisaoLateral318'); if (modo === 'desligada' || this.pausado) return { x, z };
      const eng = view._engine; if (!eng) return { x, z };
      const R = view.PLAYER_RADIUS || this.raioCapsula, olhos = view.EYE_HEIGHT || this.olhos, degrau = view.STEP_MAX || this.degrau;
      const objs = this._perto(view, x, z, R + 1); if (!objs.length) return { x, z };
      const listas = []; objs.forEach((o) => { const L = this._bvhs(eng, o, (p, I) => this._pedacoPerto(p, I, x, pes + olhos / 2, z, R + 2)); if (L && L.length) listas.push(L); });
      if (!listas.length) return { x, z };
      const y0 = pes + degrau + R + 0.02, y1 = pes + olhos + 0.1 - R, alturas = []; for (let y = y0; y <= y1 + 1e-6; y += R * 1.2) alturas.push(y); if (!alturas.length || alturas[alturas.length - 1] < y1 - 0.05) alturas.push(Math.max(y0, y1));
      for (let it = 0; it < 3; it++) {
        let px = 0, pz = 0, n = 0;
        alturas.forEach((y) => listas.forEach((L) => L.forEach((e) => e.bvh.esfera([x, y, z], R, (q, nr) => {
          if (Math.abs(nr[1]) > 0.7) return;   /* chão/teto: é com o chão */
          let hx = x - q[0], hz = z - q[2], d = Math.hypot(hx, hz); if (d < 1e-5) { hx = nr[0]; hz = nr[2]; d = Math.hypot(hx, hz) || 1; }
          const dist3 = Math.hypot(x - q[0], y - q[1], z - q[2]), pen = R - dist3; if (pen <= 0) return;
          px += hx / d * pen; pz += hz / d * pen; n++;
        }))));
        if (!n) break;
        const k = Math.min(1, 1 / Math.max(1, n / 3)); x += px * k; z += pz * k; this.estat.empurroes++;
      }
      return { x, z };
    }
    /** raio de longo alcance contra a malha dos objetos montados (gancho): → { point:[x,y,z], n, distance, obj } */
    raio(view, origem, dir, far) {
      const eng = view._engine, map = view._map; if (!eng || !map) return null;
      const aP = map.alturaPiso || 2.8; let best = null;
      (map.objects || []).forEach((o) => {
        if (!this._qualifica(o, 'grandes')) return;
        const w = +o.largura || 0, d = +o.profundidade || 0, h = +o.altura || 0, y0 = (o.piso || 0) * aP + (+o.elevacao || 0), rr = Math.hypot(w, d, h) / 2;
        const cx = o.x - origem[0], cy = y0 + h / 2 - origem[1], cz = o.y - origem[2], tc = cx * dir[0] + cy * dir[1] + cz * dir[2]; if (tc < -rr) return;
        const dd = cx * cx + cy * cy + cz * cz - tc * tc; if (dd > rr * rr) return;   /* o raio passa longe da esfera do objeto */
        const L = this._bvhs(eng, o, null); if (!L) return;
        L.forEach((it) => { const r = it.bvh.raio(origem, dir, best ? best.distance : far); if (r && (!best || r.t < best.distance)) best = { distance: r.t, n: r.n, obj: o, point: [origem[0] + dir[0] * r.t, origem[1] + dir[1] * r.t, origem[2] + dir[2] * r.t] }; });
      });
      return best;
    }
    limpar() { this.cache.clear(); this._idx = null; this.estat.bvhs = 0; this.estat.triangulos = 0; }
  }
  function trisDe(meshes) {
    let n = 0; meshes.forEach((m) => { const g = m.geometry; n += g.index ? g.index.count : g.attributes.position.count; });
    const out = new Float32Array(n * 3); let off = 0; const v = { x: 0, y: 0, z: 0 };
    meshes.forEach((m) => {
      m.updateMatrixWorld(); const e = m.matrixWorld.elements, g = m.geometry, p = g.attributes.position, ix = g.index;
      const put = (k) => { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); v.x = e[0] * x + e[4] * y + e[8] * z + e[12]; v.y = e[1] * x + e[5] * y + e[9] * z + e[13]; v.z = e[2] * x + e[6] * y + e[10] * z + e[14]; out[off++] = v.x; out[off++] = v.y; out[off++] = v.z; };
      if (ix) for (let k = 0; k < ix.count; k++) put(ix.getX(k)); else for (let k = 0; k < p.count; k++) put(k);
    });
    return off === out.length ? out : out.subarray(0, off);
  }

  const ColisaoGlobal = new GerenciadorColisaoGlobal();
  window.TriBVH318 = TriBVH; window.GerenciadorColisaoGlobal = GerenciadorColisaoGlobal; window.ColisaoGlobal = ColisaoGlobal; ColisaoGlobal.PADRAO = PADRAO; ColisaoGlobal.opt = opt;

  const temInterior = (o) => { const D = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]; return !!(D && D.interiorProprio); };

  /* ═════════════ ganchos no Ver em 3D ═════════════ */
  (function ligar() {
    const V = window.View3D; if (!V || typeof V._surfaceHeightAt !== 'function' || typeof V._resolveCollision !== 'function') { setTimeout(ligar, 500); return; }
    if (V._col318) return; V._col318 = true;
    const s0 = V._surfaceHeightAt;
    V._surfaceHeightAt = function (x, z, feetY) {
      let h;
      if (opt('colisaoChao318') === false && window.Mapping) { const M = window.Mapping, a = M.alturaDoPiso; M.alturaDoPiso = () => 0; try { h = s0.apply(this, arguments); } finally { M.alturaDoPiso = a; } }   /* objetos não servem de chão (paredes seguem a opção delas) */
      else h = s0.apply(this, arguments);
      try { const y = ColisaoGlobal.chao(this, x, z, (feetY || 0) + (this.STEP_MAX || 0.6) + 1e-4); if (y != null && y > h) h = y; } catch (e) { /* ignora */ }
      return h;
    };
    const r0 = V._resolveCollision;
    V._resolveCollision = function (nx, nz, feetY) {
      const r = r0.apply(this, arguments); if (!r || !this._camera) return r;
      try {
        const H = window.GrapplingHookEngine, voo = this._sentado && this._sentado.voo316;
        if (this._gravityEnabled === false || this._sentado || voo || this._carroControlado || (H && H.viagem)) return r;
        const pes = feetY != null ? feetY : this._camera.y - (this.EYE_HEIGHT || 1.65), c = ColisaoGlobal.lateral(this, r.x, r.z, pes); r.x = c.x; r.z = c.z;
        /* [378ª] "Faça vários prédios de cinema, salas de cinema." — o interior desses prédios é montado só quando alguém chega perto e não entra na
           BVH acima (feita uma vez por objeto): sem isto dava para atravessar as paredes do saguão e das salas. As paredes deles vêm de
           Estruturas (interiorProprio no registro do tipo) e obedecem à mesma opção "Colisão lateral". */
        if (window.Estruturas && this._map && opt('colisaoLateral318') !== 'desligada' && (this._paredeConfig || {}).paredeColisaoLateral !== true) { const q = Estruturas.empurrar(this._map, r.x, r.z, pes, this.PLAYER_RADIUS || 0.32, 1.6, { so: temInterior, degrau: this.STEP_MAX || 0.6 }); r.x = q.x; r.z = q.z; }
      } catch (e) { /* ignora */ }
      return r;
    };
  })();
})();
