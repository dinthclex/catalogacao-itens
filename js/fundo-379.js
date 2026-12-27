/**
 * js/fundo-379.js — [379ª] O CÉU E O CHÃO POR ÚLTIMO
 *
 * Pedido (26/12/2026): "Dedique-se as otimizações e correções do projeto."
 *
 * O QUE FOI MEDIDO (500 × 300, desenho por software): o céu era o primeiro a ser desenhado e pintava a tela inteira, com a conta do degradê, do brilho do Sol e da neblina em cada
 * ponto: 2,8 ms por quadro, a mesma coisa no meio da rua e numa sala fechada, onde nada dele aparece. O chão de 900 m vinha logo depois e pintava a metade de baixo: mais 2 a 2,5 ms,
 * também dentro dos prédios, embaixo do piso. Um quarto do quadro ia para o que ia ser coberto em seguida.
 *
 * COMO FUNCIONA: a cena é desenhada primeiro e o fundo só preenche o que sobrou vazio.
 *   • Chão "só de referência" (não grava profundidade: o que está embaixo dele aparece por cima): é desenhado com a profundidade do fundo, então só entra onde nenhum objeto passou — o
 *     mesmo resultado de vir antes de todos. Chão sólido: é um objeto como os outros, na profundidade dele.
 *   • Céu: depois do chão, só onde nada foi desenhado.
 *   • Peças opacas que não gravam profundidade (Lua, linhas de referência) vêm depois do fundo, senão ele as cobriria. Vidros, letreiros e etiquetas já vinham depois de tudo.
 *   • Subsolo aberto, metrô e rampa de garagem têm um recorte invisível no chão: uma chapa com furos que só grava profundidade, para esconder o que está enterrado. Onde ela é o que
 *     está na frente, o fundo não entraria. Ali o chão é pintado por uma cópia dessa chapa com o material do chão, na mesma profundidade.
 * Continua como era (fundo primeiro) na foto de fundo da câmera, em aramado, com material imposto à cena e se aparecer algum outro tipo de recorte invisível.
 *
 * Configuração: Configurações 3D › Célula única › "Desenhar o céu e o chão por último" (MapConfig fundoPrimeiro379 = true volta a desenhar o fundo antes). Depende de: js/engine3d.js (_floorMesh), js/core/EnvironmentTimeSystem.js (_envFX.ceu), js/cena-indice-372.js.
 */
(function () {
  'use strict';
  const est = { tarde: false, motivo: '', vezes: 0 }; let tarde = false; const LONGE = 1 - 1 / 1048576;
  const C0 = () => (window.MapConfig && MapConfig._cache) || {};
  const visivel = (n) => { for (let p = n; p; p = p.parent) if (p.visible === false) return false; return true; };
  const recorte = (n) => { const m = n.material; return !!(n.isMesh && m && !Array.isArray(m) && m.colorWrite === false && m.depthWrite !== false && m.transparent !== true); };

  /** o fundo pode ir para o fim neste quadro? devolve o motivo de não poder, ou '' */
  function impede(E, cena) {
    if (C0().fundoPrimeiro379 === true) return 'desligado na configuração'; if (cena.overrideMaterial) return 'material imposto à cena'; if (E.mode === 'wireframe') return 'aramado';
    if (E._fotoCamMask) return 'foto de fundo'; const V = window.View3D, b = V && V._engine === E && V._fotoCamBackdropMesh; if (b && b.visible) return 'foto de fundo'; const f = E._floorMesh; if (f && (!f.material || Array.isArray(f.material) || f.material.wireframe)) return 'aramado';
    const IC = window.IndiceCena372; if (!IC || !IC.filtrar) return 'sem o índice da cena'; const L = IC.filtrar(E.scene, 'recorte379', recorte); RC.length = 0; for (let i = 0; i < L.length; i++) { const n = L[i]; if (!n.material || n.material.colorWrite !== false || n.userData.juntos379 || !visivel(n)) continue; if (!conhecido(n) || !f || !visivel(f)) return 'recorte no chão'; RC.push(n); } return '';
  }
  /* ───────── o chão em volta dos recortes ───────── */
  const RC = [], CH = new Map(), conhecido = (n) => !!(n.userData.subsoloOclusor || n.userData.metroOclusor || n.userData.parte === 'mascara_rampa');
  window.addEventListener('od:motor-fechado', (e) => { const E = e.detail.eng; let meu = false; CH.forEach((c, n) => { if (c.E === E) { CH.delete(n); meu = true; } }); if (meu) { RC.length = 0; OC.clear(); } });   /* os recortes e as chapas eram da cena que fechou (80 MB por visita na cidade com metrô) */
  /** a chapa do recorte com o material do chão: posições no mundo, normal para cima e a mesma medida de textura do chão (a conta de posição → textura sai de três cantos dele) */
  function chapa(E, n, f) {
    const T = E.THREE, P = n.geometry.attributes.position, ix = n.geometry.index, nv = P.count, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), A = f.geometry.attributes, inv = new T.Matrix4().copy(f.matrixWorld).invert(), v = new T.Vector3(); let a = 0, b = -1, c = -1; const x = (i) => A.position.getX(i), y = (i) => A.position.getY(i);
    for (let i = 1; i < A.position.count; i++) { if (b < 0) { if (Math.hypot(x(i) - x(a), y(i) - y(a)) > 1) b = i; continue; } if (Math.abs((x(b) - x(a)) * (y(i) - y(a)) - (y(b) - y(a)) * (x(i) - x(a))) > 1) { c = i; break; } } if (c < 0 || !A.uv) return null;
    const x1 = x(b) - x(a), y1 = y(b) - y(a), x2 = x(c) - x(a), y2 = y(c) - y(a), dt = x1 * y2 - x2 * y1, U = [0, 1].map((k) => { const g = (i) => (k ? A.uv.getY(i) : A.uv.getX(i)), d1 = g(b) - g(a), d2 = g(c) - g(a), p = (d1 * y2 - d2 * y1) / dt, q = (x1 * d2 - x2 * d1) / dt; return [p, q, g(a) - p * x(a) - q * y(a)]; });
    for (let i = 0; i < nv; i++) { v.fromBufferAttribute(P, i).applyMatrix4(n.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; nor[i * 3 + 1] = 1; v.applyMatrix4(inv); uv[i * 2] = U[0][0] * v.x + U[0][1] * v.y + U[0][2]; uv[i * 2 + 1] = U[1][0] * v.x + U[1][1] * v.y + U[1][2]; }
    const k = ix ? Array.from(ix.array) : Array.from({ length: nv }, (_, i) => i);
    for (let t = 0; t + 2 < k.length; t += 3) { const i = k[t] * 3, j = k[t + 1] * 3, l = k[t + 2] * 3; if ((pos[j + 2] - pos[i + 2]) * (pos[l] - pos[i]) - (pos[j] - pos[i]) * (pos[l + 2] - pos[i + 2]) < 0) { const w = k[t + 1]; k[t + 1] = k[t + 2]; k[t + 2] = w; } }   /* todas viradas para cima: a chapa é de dois lados, o chão não */
    /* só até a beirada do chão (o recorte do metrô tem 12 km e o chão tem 900 m): dali em diante o recorte continua escondendo o que está enterrado, e aparece o céu */
    if (!f.geometry.boundingBox) f.geometry.computeBoundingBox(); const bb = f.geometry.boundingBox, li = [[0, 1, bb.min.x], [0, -1, bb.max.x], [1, 1, bb.min.y], [1, -1, bb.max.y]], loc = new Float64Array(nv * 2); let fora = false;
    for (let i = 0; i < nv; i++) { v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(inv); loc[i * 2] = v.x; loc[i * 2 + 1] = v.y; if (v.x < bb.min.x - 0.01 || v.x > bb.max.x + 0.01 || v.y < bb.min.y - 0.01 || v.y > bb.max.y + 0.01) fora = true; }
    /* O recorte é desenhado com os MESMOS triângulos da chapa, mais o que sobrou do lado de fora. Com o recorte inteiro (dois triângulos de 12 km) e a chapa cortada, a mesma altura
       dava profundidades diferentes na conta da placa, e o chão saía em listras da cor do céu (medido na cidade com metrô: 36 mil dos 150 mil pontos da tela). */
    if (!fora) return { pos, nor, uv, ix: k, cheia: { pos, ix: k }, fora };
    const p2 = [], n2 = [], u2 = [], k2 = [], p3 = [], k3 = [], leque = (P2, K2, q) => { const b0 = P2.length / 3; q.forEach((c2) => P2.push(c2[2], c2[3], c2[4])); for (let i = 1; i + 1 < q.length; i++) K2.push(b0, b0 + i, b0 + i + 1); };
    for (let t = 0; t + 2 < k.length; t += 3) {
      let q = [k[t], k[t + 1], k[t + 2]].map((i) => [loc[i * 2], loc[i * 2 + 1], pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]]);
      for (const [ei, sg, lim] of li) {
        const o = [], r = []; for (let i = 0; i < q.length; i++) { const A2 = q[i], B2 = q[(i + 1) % q.length], da = sg * (A2[ei] - lim), db = sg * (B2[ei] - lim); (da >= 0 ? o : r).push(A2); if ((da >= 0) !== (db >= 0)) { const w = da / (da - db), m = A2.map((c2, j) => c2 + (B2[j] - c2) * w); o.push(m); r.push(m); } }
        if (r.length > 2) leque(p3, k3, r); q = o; if (q.length < 3) break;
      }
      if (q.length < 3) continue; leque(p2, k2, q); q.forEach((c2) => { n2.push(0, 1, 0); u2.push(c2[5], c2[6]); });
    }
    const nd = p2.length / 3; return { pos: new Float32Array(p2), nor: new Float32Array(n2), uv: new Float32Array(u2), ix: k2, cheia: { pos: new Float32Array(p2.concat(p3)), ix: k2.concat(k3.map((i) => i + nd)) }, fora };
  }
  /** a malha que desenha as chapas de um tipo de recorte (o recorte e a chapa ficam na mesma profundidade, com o mesmo afastamento) */
  function malhaDe(E, f, fator, un) {
    const T = E.THREE, m = new T.Mesh(new T.BufferGeometry(), f.material); m.name = 'chao379'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => {}; m.userData = { fundo379: 1, semPick: true, skip2D: true, semOrcamento: true, semLod372: true, semAssar: true, odCompartilhado: true }; let s = null;
    m.onBeforeRender = function (R, cena, cam, geo, mat) { s = [mat.polygonOffset, mat.polygonOffsetFactor, mat.polygonOffsetUnits, mat.depthWrite]; mat.polygonOffset = true; mat.polygonOffsetFactor = fator; mat.polygonOffsetUnits = un - 2; mat.depthWrite = true; };   /* grava profundidade: onde duas chapas se cobrem (metrô e rampas), o chão era pintado duas vezes */
    m.onAfterRender = function (R, cena, cam, geo, mat) { if (s) { mat.polygonOffset = s[0]; mat.polygonOffsetFactor = s[1]; mat.polygonOffsetUnits = s[2]; mat.depthWrite = s[3]; s = null; } }; return m;
  }
  function juntar(E, m, L) {
    const T = E.THREE; let nv = 0, ni = 0; L.forEach((c) => { nv += c.pos.length / 3; ni += c.ix.length; }); const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ix = new Uint32Array(ni); let v = 0, i = 0;
    L.forEach((c) => { pos.set(c.pos, v * 3); if (c.nor) { nor.set(c.nor, v * 3); uv.set(c.uv, v * 2); } for (let t = 0; t < c.ix.length; t++) ix[i + t] = c.ix[t] + v; v += c.pos.length / 3; i += c.ix.length; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); if (L[0] && L[0].nor) { g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); } g.setIndex(new T.BufferAttribute(ix, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); m.geometry.dispose(); m.geometry = g;
  }
  /** Os recortes à mostra viram UMA malha por tipo, refeita só quando muda quem está à mostra: a cidade com metrô tem 189 prédios com rampa de garagem, e uma malha para cada um
   *  eram 150 chamadas de desenho por quadro. */
  let seq = 0;
  function chapas(E, f) {
    const BL = E.__chapas379 || (E.__chapas379 = new Map()); BL.forEach((b) => { b.m.visible = false; if (b.r) b.r.visible = false; }); CH.forEach((c, n) => { if (!n.parent || c.E !== E) CH.delete(n); }); if (!tarde || !RC.length) { devolver(null); return true; } const G = new Map();
    const fe = f.matrixWorld.elements; passa = false;
    for (const n of RC) {
      let c = CH.get(n); const e = n.matrixWorld.elements, o = n.material;
      if (!c || c.E !== E || c.g !== n.geometry || c.f !== f || c.fg !== f.geometry || Math.abs(c.x - e[12]) > 0.005 || Math.abs(c.y - e[13]) > 0.0005 || Math.abs(c.z - e[14]) > 0.005 || Math.abs(c.a - e[0]) > 1e-4 || Math.abs(c.b - e[2]) > 1e-4 || c.fx !== fe[12] || c.fz !== fe[14]) { c = chapa(E, n, f); if (!c) return false; Object.assign(c, { E, g: n.geometry, f, fg: f.geometry, x: e[12], y: e[13], z: e[14], a: e[0], b: e[2], fx: fe[12], fz: fe[14], id: ++seq }); CH.set(n, c); }   /* o chão anda com a câmera, em passos (_segueChao): a medida da textura e a beirada mudam junto */
      if (c.fora) passa = true;
      const k = (o.polygonOffset ? o.polygonOffsetFactor + ',' + o.polygonOffsetUnits : '0,0') + ',' + n.renderOrder; let q = G.get(k); if (!q) { q = { l: [], n: [], s: 0 }; G.set(k, q); } q.l.push(c); q.n.push(n); q.s = (q.s * 31 + c.id) % 1000000007;
    }
    const some = new Set();
    G.forEach((q, k) => {
      const p = k.split(','); let b = BL.get(k); if (!b) { b = { m: malhaDe(E, f, +p[0], +p[1]), r: null, s: -1 }; BL.set(k, b); } if (b.m.parent !== E.scene) E.scene.add(b.m); if (b.s !== q.s) { juntar(E, b.m, q.l); b.s = q.s; } if (b.m.material !== f.material) b.m.material = f.material; b.m.receiveShadow = f.receiveShadow; b.m.visible = true;
      /* os próprios recortes também vão juntos (só profundidade, a mesma malha da chapa): eram outros 50 a 60 desenhos por quadro */
      if (q.n.length < 3 && !q.l.some((c) => c.fora)) { if (b.r) b.r.visible = false; return; }
      if (!b.r) { const T = E.THREE; b.r = new T.Mesh(new T.BufferGeometry(), q.n[0].material); b.r.name = 'recortes379'; b.r.frustumCulled = false; b.r.matrixAutoUpdate = false; b.r.renderOrder = +p[2]; b.r.raycast = () => {}; b.r.userData = { juntos379: true, semPick: true, skip2D: true, semOrcamento: true, semLod372: true, semAssar: true, odCompartilhado: true }; }
      if (b.r.parent !== E.scene) E.scene.add(b.r); if (b.rs !== q.s) { juntar(E, b.r, q.l.map((c) => c.cheia)); b.rs = q.s; } b.r.material = q.n[0].material; b.r.visible = true; q.n.forEach((n) => { some.add(n); if (!OC.has(n)) { OC.set(n, n.layers.mask); n.layers.mask = 0; } });
    });
    devolver(some); return true;
  }
  /* Onde um recorte passa da beirada do chão, o que se vê é o céu, e o recorte já gravou a profundidade: ali o céu precisa vir antes. É só a faixa entre o horizonte e a beirada do
     chão (1 ou 2 linhas da tela na rua, umas 20 a 25 m de altura), pintada no começo; o resto do céu continua para o fim. */
  let passa = false;
  function ceuAntes(E, quer) {
    const c = E._envFX && E._envFX.ceu; let t = E.__ceu379; if (!quer || !c || !visivel(c)) { if (t) t.visible = false; return; } const T = E.THREE;
    if (!t) {
      t = E.__ceu379 = new T.Mesh(c.geometry, c.material); t.name = 'ceu379'; t.frustumCulled = false; t.matrixAutoUpdate = false; t.raycast = () => {}; t.userData = { fundo379: -1, semPick: true, skip2D: true, semOrcamento: true, semLod372: true, semAssar: true, odCompartilhado: true }; let g = null;
      t.onBeforeRender = function (R, cena, cam) {
        const gl = R.getContext(), vp = gl.getParameter(gl.VIEWPORT), F = faixa(E, cam, vp[3]); g = [gl.isEnabled(gl.SCISSOR_TEST), gl.getParameter(gl.SCISSOR_BOX)]; gl.enable(gl.SCISSOR_TEST); gl.scissor(vp[0], vp[1] + F[0], vp[2], Math.max(0, F[1] - F[0]));
      };
      t.onAfterRender = function (R) { if (!g) return; const gl = R.getContext(), b = g[1]; gl.scissor(b[0], b[1], b[2], b[3]); if (!g[0]) gl.disable(gl.SCISSOR_TEST); g = null; };
    }
    if (t.geometry !== c.geometry) t.geometry = c.geometry; if (t.material !== c.material) t.material = c.material; if (t.parent !== E.scene) E.scene.add(t); t.matrix.copy(c.matrixWorld); t.matrixWorld.copy(c.matrixWorld); t.visible = true;
  }
  /** linhas da tela (de baixo para cima) entre o horizonte e a beirada do chão mais perto; a tela inteira se a câmera está inclinada de lado, fora do chão ou quase na vertical */
  function faixa(E, cam, H) {
    const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, f = E._floorMesh, bb = f.geometry.boundingBox, fe = f.matrixWorld.elements, x = e[12] - fe[12], z = e[14] - fe[14], R0 = Math.min(x - bb.min.x, bb.max.x - x, z - bb.min.y, bb.max.y - z), sp = -e[9], cp = Math.sqrt(Math.max(0, 1 - sp * sp));
    if (Math.abs(e[1]) > 0.02 || R0 < 40 || cp < 0.35 || p[11] !== -1) return [0, H]; const s1 = Math.max(0, e[13] - fe[13]) / R0, a1 = Math.atan(1 / p[0] / cp); let mn = Infinity, mx = -Infinity;
    for (const s of [0, s1]) for (const a of [0, a1]) { const w = Math.cos(a) * cp - s * sp, u = -Math.cos(a) * sp - s * cp; if (w < 0.05) return [0, H]; const y = p[5] * u / w - p[9]; if (y < mn) mn = y; if (y > mx) mx = y; }
    const l = (y) => (y * 0.5 + 0.5) * H, m = 3 + H * 0.012; return [Math.max(0, Math.min(H, Math.floor(l(mn) - m))), Math.max(0, Math.min(H, Math.ceil(l(mx) + m)))];
  }
  /* recortes desenhados pela malha junta: fora da camada da câmera, e de volta assim que deixam de estar nela */
  const OC = new Map(); function devolver(menos) { OC.forEach((c, n) => { if (menos && menos.has(n)) return; n.layers.mask = c; OC.delete(n); }); }
  /** 0 = objetos; 1 = chão; 2 = céu; 3 = opaco que não grava profundidade (o fundo passaria por cima) */
  const classe = (x) => { const u = x.object.userData; if (u.fundo379) return u.fundo379; const m = x.material; return m.depthWrite === false && m.colorWrite !== false ? 3 : 0; };
  function ordem(a, b) {
    if (tarde) { const d = classe(a) - classe(b); if (d) return d; }
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder; if (a.material.id !== b.material.id) return a.material.id - b.material.id; if (a.z !== b.z) return a.z - b.z; return a.id - b.id;
  }
  function cuidar(m, qual) {
    if (!m || m.userData.fundo379) return; m.userData.fundo379 = qual; const a0 = m.onBeforeRender, d0 = m.onAfterRender; let sem = false, mexi = false;
    m.onBeforeRender = function (R, cena, cam, geo, mat) { mexi = tarde; if (mexi) { const gl = R.getContext(); if (qual === 2) gl.depthRange(1, 1); else if (mat.depthWrite === false) { sem = true; mat.depthWrite = true; gl.depthRange(LONGE, LONGE); } } return a0 && a0.apply(this, arguments); };
    m.onAfterRender = function (R, cena, cam, geo, mat) { if (mexi) { R.getContext().depthRange(0, 1); if (sem) { mat.depthWrite = false; sem = false; } mexi = false; } return d0 && d0.apply(this, arguments); };
  }
  /** no começo de cada desenho da cena, antes de a lista do que desenhar ser montada e ordenada */
  function antes(E, R, cena) {
    const c = E._envFX && E._envFX.ceu, f = E._floorMesh; cuidar(c, 2); cuidar(f, 1); if (!R.__fundo379) { R.__fundo379 = true; R.setOpaqueSort(ordem); } est.motivo = impede(E, cena); tarde = !est.motivo; if (!chapas(E, f)) { tarde = false; est.motivo = 'chão sem medida de textura'; chapas(E, f); } ceuAntes(E, tarde && passa && RC.length > 0); est.tarde = tarde; est.chapas = CH.size; if (tarde) est.vezes++;
  }
  function instalar(E) {
    const cena = E && E.scene; if (!cena || cena.__fundo379) return; cena.__fundo379 = true; const ob = cena.onBeforeRender;
    cena.onBeforeRender = function (R, c) { try { antes(E, R, c); } catch (e) { tarde = false; if (!est.erro) { est.erro = String(e && e.stack || e).slice(0, 300); console.warn('[379ª] fundo por último', e); } } return ob && ob.apply(this, arguments); };
  }
  /* cada 3D aberto tem o seu motor (o Ver em 3D, o estúdio das fotos): a cena é preparada no primeiro quadro */
  function ligar() { const E3 = window.Engine3D, P = E3 && E3.prototype; if (!P || typeof P._presentFrame !== 'function') return false; if (P.__fundo379) return true; P.__fundo379 = true; const f0 = P._presentFrame; P._presentFrame = function () { if (this.scene && !this.scene.__fundo379) instalar(this); return f0.apply(this, arguments); }; return true; }
  if (!ligar()) { let n = 0; const iv = setInterval(() => { if (ligar() || ++n > 400) clearInterval(iv); }, 50); }
  window.Fundo379 = { est, instalar };
})();
