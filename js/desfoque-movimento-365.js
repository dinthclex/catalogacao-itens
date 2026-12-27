/* js/desfoque-movimento-365.js — EFEITO DE VELOCIDADE NO QUE GIRA RÁPIDO (window.GiroRapido380; window.Desfoque365 é o mesmo).
 *
 * Pedidos (verbatim):
 *  • 365ª: "Serra circular de bancada […] pesquise sobre motion blur para a rotação rápida e aplique aos motores e minimotores."
 *  • 380ª: "Sobre as coisas que giram rápido, dependendo da velocidade pode parecer parado, tremendo ou em uma velocidade diferente da real. Isso se
 *    deve pela taxa de fps e a velocidade angular do que gira ou se move rápido. Um efeito deve ser aplicado para isso de modo que possa passar a
 *    ideia de aumento de velocidade. Deve ser uma opção nas 'configurações 3D', ativada, por padrão." e "Motores e outras estruturas com
 *    características semelhantes, ao girarem muito rápido, devem ter o efeito de giro para salientarem a sua velocidade."
 *
 * CAUSAS do que se via até a v1334 (medidas na bancada):
 *  1) o rastro só começava em 21 rad/s e o disco em 72 rad/s. As hélices do catálogo giram de 6 a 20 rad/s: o efeito quase nunca aparecia;
 *  2) a régua ignorava os quadros por segundo e o número de pás. O que faz uma hélice "parar" ou "andar para trás" na tela é quanto ela anda DE UM
 *     QUADRO PARA O OUTRO em relação ao espaço entre as pás: 3 pás a 13 rad/s, com 15 quadros por segundo, já andam 41% desse espaço;
 *  3) mesmo com o disco, as pás de verdade continuavam desenhadas por baixo, tremendo.
 * O QUE FAZ AGORA: mede a velocidade de cada peça que gira e o tempo entre os quadros. Quando a peça passa a andar mais de 14% do espaço entre as pás
 *  por quadro, ela dá lugar, aos poucos, ao corpo que o olho veria: uma superfície de revolução com a cor média da peça e com a transparência igual à
 *  fração do círculo que as pás ocupam em cada raio (cubo cheio, ponta quase vazada), com manchas suaves que correm devagar no sentido do giro. Acima
 *  de 36% a peça some e fica só o corpo borrado. Peças compridas (turbina de split, tambor, rotor de gerador) viram um cilindro borrado.
 *  O corpo tem de 60 a 200 triângulos, em geral menos que as pás. Escolha "Rastro" para as cópias transparentes da 365ª.
 * CUSTO: a lista de peças que giram é guardada por objeto (antes a cena inteira era percorrida a cada segundo); só conta o que está a menos de 90 m.
 * Não recebe clique nem colisão, não é fundido, e tudo é solto quando o 3D fecha. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, N = 3, VMIN = 3, LONGE = 90, est = { partes: 0, ativas: 0, corpos: 0, percorridos: 0 };
  let lista = [], tScan = 0, ultT = 0, dtM = 0.033, motor = null, porTopo = new WeakMap(), modoAnt = null;
  const PAD = { modo: 'disco' };
  const cfg = () => { const c = window.MapConfig && MapConfig._cache && MapConfig._cache.giroRapido380; if (c && c.modo) return c; let antigo = false; try { antigo = localStorage.getItem('desfoque365') === '0'; } catch (e) { /* ignora */ } return antigo ? { modo: 'desligado' } : PAD; };
  const ligado = () => cfg().modo !== 'desligado';
  const NOME = /disco|volante|roda|polia|helice|hélice|pas|rotor|induzido|ventoinha|ventilador|cooler|giro|motor|engren|turbina|eixo/i;
  const ehGiro = (u) => u && !u.semBorrao380 && (u.odGira || u.giro282 || u.giro363 || u.rot361 || u.borrao380 || (u.parte && NOME.test(String(u.parte))));
  /** peças que giram dentro de um objeto; refaz só quando o objeto é novo ou a cada 12 s */
  function girosDe(top, t) {
    let c = porTopo.get(top); if (c && c.n === top.children.length && t - c.t < 12000) return c.L; est.percorridos++;
    const L = []; top.traverse((n) => { if (n !== top && !n.isMesh && n.children && n.children.length && !n.userData.fantasma365 && ehGiro(n.userData)) L.push(n); });
    porTopo.set(top, { n: top.children.length, t: t + Math.random() * 3000, L }); return L;
  }
  function scan(eng, t) {
    const V = window.View3D, cam = V._camera, novo = new Set(), P = eng._group.children;
    for (let i = 0; i < P.length; i++) { const top = P[i]; if (!top.visible || !top.children.length) continue; if (cam && (top.position.x || top.position.z)) { const d = Math.hypot(top.position.x - cam.x, top.position.z - cam.z); if (d > LONGE + (top.userData.raio380 || 300)) continue; } const L = girosDe(top, t); for (let k = 0; k < L.length; k++) novo.add(L[k]); }
    lista = lista.filter((r) => { if (novo.has(r.no) && r.no.parent) { novo.delete(r.no); return true; } limpar(r); return false; });
    novo.forEach((n) => lista.push({ no: n, r0: n.rotation.clone(), v: 0, t: 0 })); est.partes = lista.length;
  }
  function mostrar(r) { if (r.escondeu) { r.escondeu = false; r.no.visible = true; r.no.userData.borrado380 = false; } }
  function limpar(r) { mostrar(r); (r.fant || []).forEach((f) => { if (f.parent) f.parent.remove(f); }); r.fant = null; if (r.corpo) { if (r.corpo.parent) r.corpo.parent.remove(r.corpo); r.corpo = null; est.corpos--; } }
  function soltarTudo() { lista.forEach(limpar); lista = []; porTopo = new WeakMap(); FEITOS.forEach((f) => { f.geo.dispose(); f.tex.dispose(); (f.mats || []).forEach((m) => m && m.dispose()); }); FEITOS.clear(); _mats.forEach((m) => m.dispose()); _mats.clear(); }

  /* ───────── corpo borrado: superfície de revolução com a densidade real da peça ───────── */
  const FEITOS = new Map(); let feitosNoQuadro = 0;
  const corMedia = (m) => { let c = m.color ? [m.color.r, m.color.g, m.color.b] : [0.6, 0.6, 0.6]; const im = m.map && m.map.image; if (im && im.width) try { const k = document.createElement('canvas'); k.width = k.height = 4; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 4, 4); const d = x.getImageData(0, 0, 4, 4).data; let q = [0, 0, 0], a = 0; for (let i = 0; i < 64; i += 4) { const w = d[i + 3] / 255; a += w; for (let j = 0; j < 3; j++) q[j] += Math.pow(d[i + j] / 255, 2.2) * w; } if (a) c = c.map((v, j) => v * q[j] / a); } catch (e) { /* ignora */ } return c; };
  function analisar(no, eixo, T) {
    const E = { x: 0, y: 1, z: 2 }[eixo], A = (E + 1) % 3, B = (E + 2) % 3, inv = new T.Matrix4(), m = new T.Matrix4(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    no.updateMatrixWorld(true); inv.copy(no.matrixWorld).invert(); const malhas = []; let chave = eixo, giraDentro = false;
    no.traverse((x) => { if (x !== no && x.userData && ehGiro(x.userData) && !x.isMesh) giraDentro = true; if (x.isMesh && !x.isSkinnedMesh && x.geometry && x.geometry.attributes.position && !(x.userData && x.userData.fantasma365)) { malhas.push(x); chave += '|' + x.geometry.uuid + (Array.isArray(x.material) ? 'm' : x.material.uuid); } });
    if (giraDentro || !malhas.length) return null; const pronto = FEITOS.get(chave); if (pronto) return pronto;
    /* amostras de todos os triângulos, em (raio, ângulo, posição no eixo) */
    const S = []; let R = 0, z0 = 1e9, z1 = -1e9, tot = 0; malhas.forEach((x) => { const g = x.geometry; tot += (g.index ? g.index.count : g.attributes.position.count) / 3 * (x.isInstancedMesh ? x.count : 1); });
    const passoTri = Math.max(1, Math.ceil(tot / 12000)); const im = new T.Matrix4(), areas = []; let areaT = 0;
    malhas.forEach((x) => { const g = x.geometry, p = g.attributes.position, ix = g.index, nt = (ix ? ix.count : p.count) / 3, c = corMedia(Array.isArray(x.material) ? x.material[0] : x.material), ni = x.isInstancedMesh ? x.count : 1;
      for (let q = 0; q < ni; q++) { m.multiplyMatrices(inv, x.matrixWorld); if (x.isInstancedMesh) { x.getMatrixAt(q, im); m.multiply(im); }
        for (let t = 0; t < nt; t += passoTri) { for (let k = 0; k < 3; k++) { const i = ix ? ix.getX(t * 3 + k) : t * 3 + k; v[k].fromBufferAttribute(p, i).applyMatrix4(m); }
          const tri = v.map((w) => [w.getComponent(A), w.getComponent(B), w.getComponent(E)]), ar = 0.5 * Math.hypot(...cruz(tri)); tri.forEach((w) => { R = Math.max(R, Math.hypot(w[0], w[1])); z0 = Math.min(z0, w[2]); z1 = Math.max(z1, w[2]); }); areas.push([tri, ar, c]); areaT += ar; } } });
    if (!(R > 0.002) || !areaT) return null; const NA = 96, NR = 24, L = z1 - z0, tambor = L > R * 0.8, NB = tambor ? 10 : NR;
    const cob = new Uint8Array(NB * NA), som = new Float64Array(NB * 5), rMax = new Float32Array(NB), sim = new Float32Array(NA);
    areas.forEach(([tri, ar, c]) => { const n = Math.max(3, Math.min(140, Math.round(ar / areaT * 26000))); for (let i = 0; i < n; i++) { let a = halton(i + 1, 2), b = halton(i + 1, 3); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [0, 1, 2].map((j) => tri[0][j] + a * (tri[1][j] - tri[0][j]) + b * (tri[2][j] - tri[0][j])), r = Math.hypot(w[0], w[1]), th = Math.floor(((Math.atan2(w[1], w[0]) / TAU + 1) % 1) * NA) % NA, kb = Math.min(NB - 1, Math.floor((tambor ? (w[2] - z0) / Math.max(1e-6, L) : r / R) * NB)); cob[kb * NA + th] = 1; const o = kb * 5, pe = ar / n; som[o] += c[0] * pe; som[o + 1] += c[1] * pe; som[o + 2] += c[2] * pe; som[o + 3] += pe; som[o + 4] += w[2] * pe; rMax[kb] = Math.max(rMax[kb], r); if (r > R * 0.55) sim[th] += pe; } });
    /* quantas pás: o número de repetições que mais se parece com a peça girada */
    let pas = 1, melhor = 0.55; const md = sim.reduce((a, b) => a + b, 0) / NA; let vr = 0; sim.forEach((x) => { vr += (x - md) * (x - md); }); if (vr / NA > md * md * 0.02) for (let n = 2; n <= 12; n++) { let s = 0; for (let i = 0; i < NA; i++) { const j = (i + NA / n) % NA, f = Math.floor(j), g = j - f; s += (sim[i] - md) * ((sim[f % NA] * (1 - g) + sim[(f + 1) % NA] * g) - md); } s /= vr; if (s > melhor + 0.04 * (n % pas === 0 ? 0 : 1)) { melhor = s; pas = n; } } else pas = 0;   /* 0: peça de revolução, nada para tremer */
    const dens = [], cor = [], zM = []; for (let b = 0; b < NB; b++) { let n = 0; for (let a = 0; a < NA; a++) n += cob[b * NA + a]; dens.push(n / NA); const o = b * 5, w = som[o + 3]; cor.push(w ? [som[o] / w, som[o + 1] / w, som[o + 2] / w] : null); zM.push(w ? som[o + 4] / w : null); }
    for (let b = 1; b < NB; b++) { if (!cor[b]) cor[b] = cor[b - 1]; if (zM[b] == null) zM[b] = zM[b - 1]; } for (let b = NB - 2; b >= 0; b--) { if (!cor[b]) cor[b] = cor[b + 1]; if (zM[b] == null) zM[b] = zM[b + 1]; }
    /* textura: u = volta, v = raio (ou comprimento); manchas suaves em volta */
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const g = cv.getContext('2d'), I = g.createImageData(64, 32), s8 = (x) => Math.round(255 * Math.pow(Math.max(0, Math.min(1, x)), 1 / 2.2));
    for (let y = 0; y < 32; y++) { const f = (31 - y) / 31 * (NB - 1), b0 = Math.floor(f), b1 = Math.min(NB - 1, b0 + 1), k = f - b0, d = dens[b0] * (1 - k) + dens[b1] * k; for (let x = 0; x < 64; x++) { const o = (y * 64 + x) * 4, on = 0.5 + 0.5 * Math.cos(x / 64 * TAU * 2 + y * 0.09), on2 = 0.5 + 0.5 * Math.cos(x / 64 * TAU * 5 + 1.3 - y * 0.05), cheio = d > 0.92, l = cheio ? 0.86 + 0.2 * on * on2 : 0.95 + 0.1 * on; for (let j = 0; j < 3; j++) I.data[o + j] = s8((cor[b0][j] * (1 - k) + cor[b1][j] * k) * l); I.data[o + 3] = Math.round(255 * (cheio ? 1 : Math.min(0.92, 0.1 + d * (0.72 + 0.42 * on * (0.5 + 0.5 * on2))))); } }
    g.putImageData(I, 0, 0); cv._fica379 = true; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
    /* superfície: disco (raio 0..R, na altura média de cada raio) ou cilindro (raio de cada trecho, com as tampas) */
    const NS = R > 1.5 ? 36 : 24, an = tambor ? [[0, z0, 0]].concat(Array.from({ length: NB + 1 }, (_, b) => [rMax[Math.min(NB - 1, b)] || R, z0 + L * b / NB, b / NB]), [[0, z1, 1]]) : [0, 0.12, 0.25, 0.5, 0.75, 1].map((f) => [f * R, zM[Math.min(NB - 1, Math.floor(f * NB))], f]);
    const pos = [], uv = [], idx = []; an.forEach(([r, z, w]) => { for (let i = 0; i <= NS; i++) { const a = i / NS * TAU, q = [0, 0, 0]; q[A] = Math.cos(a) * r; q[B] = Math.sin(a) * r; q[E] = z; pos.push(...q); uv.push(i / NS, w); } });
    for (let k = 0; k + 1 < an.length; k++) for (let i = 0; i < NS; i++) { const a = k * (NS + 1) + i, b = a + NS + 1; if (tambor) idx.push(a, a + 1, b + 1, a, b + 1, b); else idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const f = { geo, tex, pas, tambor, R, opaco: dens.every((d) => d > 0.92) }; FEITOS.set(chave, f); return f;
  }
  const cruz = (t) => { const a = [0, 1, 2].map((i) => t[1][i] - t[0][i]), b = [0, 1, 2].map((i) => t[2][i] - t[0][i]); return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  /** materiais por peça do catálogo, em 6 graus de transparência (e não um por hélice): 40 splits iguais usam a mesma textura e os mesmos 6 materiais */
  function nivel(f, T, i) { f.mats = f.mats || []; return f.mats[i] || (f.mats[i] = Object.assign(new T.MeshLambertMaterial({ map: f.tex, transparent: true, opacity: i / 6, depthWrite: i === 6 && f.opaco, side: f.tambor && f.opaco ? T.FrontSide : T.DoubleSide }), { userData: { fantasma365: true, odCompartilhado: true } })); }
  function criarCorpo(r, T) {
    const f = r.ana, d = new T.Mesh(f.geo, nivel(f, T, 1));
    d.userData = { fantasma365: true, semAssar: true, semColisao: true }; d.raycast = () => {}; d.castShadow = d.receiveShadow = false; d.name = 'borrao380'; d.renderOrder = 1; r.no.parent.add(d); r.corpo = d; r.a = 0; est.corpos++;
  }

  /* ───────── rastro (cópias da 365ª), agora com a mesma régua ───────── */
  const _mats = new Map();
  function matFantasma(m, op) { const k = m.uuid + '|' + op; let f = _mats.get(k); if (!f) { f = m.clone(); f.transparent = true; f.opacity = op; f.depthWrite = false; f.userData = { fantasma365: true, asFantasma: true }; _mats.set(k, f); } return f; }
  function criarFantasmas(r) {
    const no = r.no; r.fant = [];
    for (let i = 1; i <= N; i++) {
      const f = no.clone(true), op = [0.42, 0.28, 0.16][i - 1];
      f.traverse((x) => { x.userData = { fantasma365: true, semAssar: true, semColisao: true }; x.raycast = () => {}; if (x.isMesh) { x.material = Array.isArray(x.material) ? x.material.map((m) => matFantasma(m, op)) : matFantasma(x.material, op); x.castShadow = false; x.receiveShadow = false; } });
      f.visible = false; no.parent.add(f); r.fant.push(f);
    }
  }

  const ang = (a) => { a = a % TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; }, suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function apagar(r) { mostrar(r); if (r.corpo) r.corpo.visible = false; if (r.fant) r.fant.forEach((f) => { f.visible = false; }); r.on = false; }
  function passo(E, dtR, agora, cam) {
    if (motor !== E) { soltarTudo(); motor = E; tScan = 0; }
    dtM += (Math.max(0.004, Math.min(0.25, dtR)) - dtM) * 0.12; if (agora - tScan > 1000) { tScan = agora; scan(E, agora); }
    const modo = cfg().modo; if (modo !== modoAnt) { lista.forEach(limpar); modoAnt = modo; } if (modo === 'desligado') return;
    let at = 0; const T = E.THREE || window.THREE, dtE = Math.max(1 / 60, Math.min(0.12, dtM)); feitosNoQuadro = 0;
    for (const r of lista) {
      const no = r.no, rr = no.rotation, d = [ang(rr.x - r.r0.x), ang(rr.y - r.r0.y), ang(rr.z - r.r0.z)]; r.r0.copy(rr);
      const k = Math.abs(d[0]) >= Math.abs(d[1]) && Math.abs(d[0]) >= Math.abs(d[2]) ? 0 : Math.abs(d[1]) >= Math.abs(d[2]) ? 1 : 2, u = no.userData, dono = u.vel380 != null ? u.vel380 : u.v378;   /* quem gira diz a velocidade: medir pelo ângulo erra acima de meia volta por quadro */
      const da = d[k], w = dono != null ? Math.abs(dono) : Math.abs(da) / Math.max(0.004, dtR); r.v += (w - r.v) * 0.35; if (w < 0.01 && r.v < 0.05) r.v = 0;
      if (r.v < VMIN || r.nao || (!no.visible && !r.escondeu) || !no.parent) { if (r.on) apagar(r); r.t = 0; continue; }
      r.t += dtR; if (r.t < 0.3) continue;   /* porta, manivela e alavanca não ganham borrão: só o que segue girando */
      const eixo = u.odGira ? u.odGira.eixo || 'y' : dono != null && u.eixo380 ? u.eixo380 : ['x', 'y', 'z'][k]; if (r.eixo !== eixo) { if (r.corpo) limpar(r); r.eixo = eixo; r.ana = null; }
      if (!r.ana) { if (feitosNoQuadro) continue; feitosNoQuadro = 1; r.ana = analisar(no, eixo, T); if (!r.ana || !r.ana.pas) { r.nao = !r.ana; r.liso = true; if (r.nao) continue; } }
      const pas = Math.max(2, Math.min(8, r.ana.pas || 2)), kk = r.liso ? 0 : suave(0.14, 0.36, r.v * dtE / (TAU / pas)); if (kk < 0.02) { if (r.on) apagar(r); continue; } r.on = true; at++;
      if (modo === 'rastro') { if (!r.fant) criarFantasmas(r); const s = Math.sign(dono || da) || 1; r.fant.forEach((f, i) => { f.visible = true; f.position.copy(no.position); f.scale.copy(no.scale); f.quaternion.copy(no.quaternion); f.rotation[eixo] = rr[eixo] - (i + 1) / (N + 1) * s * Math.min(r.v * dtE, TAU / pas); }); continue; }
      if (!r.corpo) criarCorpo(r, T); const c = r.corpo; c.visible = true; c.position.copy(no.position); c.scale.copy(no.scale); r.a = (r.a + (Math.sign(dono || da) || 1) * 1.5 * dtR) % TAU; c.rotation.copy(rr); c.rotation[eixo] = r.a;
      const some = kk > 0.97 || (r.escondeu && kk > 0.85); const mt = nivel(r.ana, T, some ? 6 : Math.max(1, Math.min(5, Math.round(kk * 5)))); if (c.material !== mt) c.material = mt;
      if (some !== !!r.escondeu) { r.escondeu = some; no.visible = !some; no.userData.borrado380 = some; }
    }
    est.ativas = at;
  }
  function quadro() {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group || !V._container || !V._container.isConnected) { if (lista.length || motor) { soltarTudo(); motor = null; } return; }
    const agora = performance.now(), dtR = Math.max(0.004, Math.min(0.5, (agora - ultT) / 1000)); ultT = agora; passo(E, dtR, agora, V._camera);
  }
  window.addEventListener('od:motor-fechado', () => { soltarTudo(); motor = null; });
  function instalar() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; E.porQuadro.push(() => { try { quadro(); } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[Efeito de velocidade]', e); } } }); return true; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); }

  /* ───────── Configurações 3D ───────── */
  setInterval(() => {
    const ref = document.getElementById('mc-lodmalhas372') || document.getElementById('mc-render375'); if (!ref || !ref.parentNode || document.getElementById('mc-giro380')) return;
    const d = document.createElement('details'), c = cfg(); d.id = 'mc-giro380'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(45,212,191,.5);border-radius:8px';
    d.innerHTML = '<summary title="Hélices, ventiladores, turbinas, motores e discos que giram rápido demais para os quadros por segundo do computador parecem parados, tremendo ou girando ao contrário. O efeito mostra a mancha que o olho veria."><b>🌀 Efeito de velocidade no que gira rápido</b></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + [['disco', 'Mancha de giro (padrão)', 'As pás dão lugar a um disco ou cilindro translúcido com a cor e a densidade da peça. É o mais leve.'], ['rastro', 'Rastro', 'A peça continua visível e deixa três cópias transparentes para trás.'], ['desligado', 'Desligado', 'As peças são desenhadas na posição de cada quadro, sem efeito.']].map(([v, t, h]) => '<label class="radio-opt" title="' + h + '"><input type="radio" name="giro380" value="' + v + '"' + (c.modo === v ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div>';
    d.addEventListener('change', (e) => { if (e.target.name !== 'giro380') return; try { localStorage.removeItem('desfoque365'); } catch (er) { /* ignora */ } MapConfig.set({ giroRapido380: { modo: e.target.value } }); });
    ref.parentNode.insertBefore(d, ref.nextSibling);
  }, 1000);
  /** quem gira por conta própria: Desfoque365.marcar(grupo, 'y') e, a cada quadro, grupo.userData.vel380 = rad/s */
  const marcar = (g, eixo) => { g.userData.borrao380 = true; g.userData.eixo380 = eixo || 'y'; g.userData.vel380 = 0; return g; };
  window.GiroRapido380 = window.Desfoque365 = { est, ligado, cfg, marcar, get lista() { return lista; }, _passo: passo, _analisar: analisar, _soltar: soltarTudo };
})();
