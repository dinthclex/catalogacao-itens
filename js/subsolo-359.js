/* js/subsolo-359.js — [359ª, lote F] ESCAVAR COM O MATERIAL SAINDO, A TAMPA DA AREIA QUE FICAVA, CHÃO/COLISÃO DOS OBJETOS ABAIXO DO NÍVEL DO
 * CHÃO E O QUE NÃO SE VÊ DEBAIXO DA TERRA FORA DO DESENHO (window.Subsolo359).
 *
 * Pedidos (verbatim):
 *  • "No botão lateral direito, no botão vertical 'Tijolos', ao usar o botão escavar, a cada bloco de terra tirado deve ter uma animação da terra
 *    saindo. Isso deve ocorrer para os outros tipos de materiais também. Ao escavar um bloco de terra do cenário, colocar um bloco de areia no
 *    lugar e, depois, escavar a areia, a face de cima do bloco de areia acaba permanecendo, em vez de desaparecer. Verifique o que está
 *    acontecendo, implemente a solução e informe-me o que se possou."
 *  • "Sobre a colisão com os objetos, deve continuar funcionando mesmo quando os objetos estiverem em baixo do nível do chão. Fiz um teste,
 *    coloquei um piso em uma área escavada (apenas um bloco de profundidade), deixei a superfície de cima do piso 16,5cm abaixo do nível do
 *    chão, porém não houve colisão, passava direto, para o fundo do bloco. Verifique o quanto o renderizador do app está otimizado para
 *    cenários com partes abaixo do nível do chão (escavações e construções). Implemente o que for preciso para fazer com que seja otimizado e
 *    sem travar."
 *
 * 1. ANIMAÇÃO: cada célula escavada (ou bloco retirado) solta ~16 torrões na cor do material (terra que escurece com a profundidade, areia,
 *    pedra, madeira, alumínio, tijolo, grama; minério com brilho) que saltam para fora, giram, caem e somem em ~1,1 s, mais uma nuvem de
 *    poeira (ParticleEmitter). Uma InstancedMesh só por motor (1 chamada de desenho), animada só enquanto há torrão no ar.
 * 2. A TAMPA DA AREIA — CAUSA: ao aterrar a 1ª célula abaixo do chão, o app põe uma "tampa" (um bloco fino, temporário, com a textura do
 *    material — "Tempo da textura do bloco no chão", 60 s) em cima. Escavando de novo, a célula voltava a ser buraco, mas a tampa não era
 *    retirada: o índice dos blocos ignora as tampas temporárias (bloco346.temp), então nada a encontrava — ficava a "face de cima" flutuando
 *    até expirar. Agora, escavar uma célula retira também a tampa dela (e o desfazer/refazer seguem iguais).
 * 3. CHÃO ABAIXO DE ZERO — CAUSA: a altura do chão (Mapping.alturaDoPiso) começa em 0 e só sobe — o topo de um objeto abaixo do chão
 *    (−16,5 cm) nunca ganhava do 0, e dentro do buraco o subsolo devolvia o fundo da célula (−1 m). Agora, dentro de uma escavação, os topos
 *    abaixo de zero contam: o mais alto que está até um degrau acima dos pés vira o chão (anda sobre o piso a −16,5 cm, sobe nele como num
 *    degrau). A colisão de lado já usava a altura do corpo e segue igual.
 * 4. RENDERIZAÇÃO DEBAIXO DA TERRA: com escavações, o chão vira uma tampa com furos e um oclusor esconde tudo o que está abaixo dele fora dos
 *    buracos — mas o que estava enterrado continuava sendo DESENHADO (e escondido pelo teste de profundidade): custo sem nada na tela. Agora,
 *    a cada 1 s, um objeto todo abaixo do chão que não encosta em nenhuma célula escavada (enterrado na terra maciça: não dá para vê-lo por
 *    nenhum buraco nem túnel) fica fora do desenho; volta assim que uma escavação chegar nele ou a câmera descer abaixo do chão. Só objetos
 *    com malha própria (os assados ficam no grupo do assador).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const S = () => window.Subsolo;
  const COR = { terra: '#7b5b3d', grama: '#5e9b38', pedra: '#8a8d91', areia: '#d8c48a', madeira: '#b98a52', aluminio: '#c9ced4', tijolo: '#b5603f', argila: '#8b5a37', rocha: '#6f7276' };
  const COR_MIN = { carvao: '#26282b', ferro: '#c9a27e', diamante: '#7fe6ff' };

  /* ═════════════ 1. torrões ═════════════ */
  const FX = new WeakMap();
  window.addEventListener('od:motor-fechado', (e) => FX.delete(e.detail.eng));   /* [379ª] */
  function fxDe(E) {
    let f = FX.get(E); if (f && f.mesh.parent) return f;
    const T = E.THREE, N = 96, geo = new T.BoxGeometry(1, 1, 1), mat = new T.MeshLambertMaterial({ color: 0xffffff });
    const mesh = new T.InstancedMesh(geo, mat, N); mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); mesh.count = 0; mesh.frustumCulled = false; mesh.name = 'torroes359'; mesh.raycast = () => {};
    E.scene.add(mesh); f = { mesh, itens: [], N, raf: 0, t0: 0, po: null, m4: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), v: new T.Vector3(), s: new T.Vector3(), c: new T.Color() };
    if (window.ParticleEmitter) { try { f.po = new ParticleEmitter(T, { max: 400, gravidade: -1.2, arrasto: 1.6, tam: 0.12, vida: 1.3, alfa: 0.5, corA: 0xb8a58a, corB: 0x8a775c, nome: 'poeira359' }); if (f.po.mesh || f.po.pontos) E.scene.add(f.po.mesh || f.po.pontos); } catch (e) { f.po = null; } }
    FX.set(E, f); return f;
  }
  function soltar(E, cx, cy, cz, tam, cor, brilho, cam) {
    const f = fxDe(E), n = 16, c = new E.THREE.Color(cor);
    const dx = cam ? cam.x - cx : 0, dz = cam ? cam.z - cz : 0, dl = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < n; i++) {
      if (f.itens.length >= f.N) f.itens.shift();
      const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.4, k = 0.75 + Math.random() * 0.5;
      f.itens.push({ x: cx + (Math.random() - 0.5) * tam * 0.6, y: cy + tam * 0.3, z: cz + (Math.random() - 0.5) * tam * 0.6,
        vx: Math.cos(a) * sp + dx / dl * 0.9, vy: 2.2 + Math.random() * 2.3, vz: Math.sin(a) * sp + dz / dl * 0.9, rx: Math.random() * 6, ry: Math.random() * 6, wr: (Math.random() - 0.5) * 14,
        x0: 0, y0: 0, z0: 0, nasc: performance.now(), s0: tam * (0.07 + Math.random() * 0.09), t: 0, vida: 0.9 + Math.random() * 0.45, r: c.r * k, g: c.g * k, b: c.b * k, brilho: brilho && i % 4 === 0 });
    }
    if (f.po) { try { f.po.emitir(26, { x: cx, y: cy + tam * 0.45, z: cz }, { x: 0, y: 0.9, z: 0 }, tam * 0.5); } catch (e) { /* ignora */ } }
    if (!f.raf) { f.t0 = performance.now(); f.raf = requestAnimationFrame(function passo(ag) { quadro(E, f, ag); }); }
  }
  function quadro(E, f, ag) {
    /* pelo RELÓGIO (idade = agora − nascimento, trajetória fechada): mesmo com quadros espaçados (aba em segundo plano, máquina lenta) os
       torrões somem na hora certa e caem no lugar certo */
    const agora = performance.now(), dt = Math.min(0.25, Math.max(0, (ag - f.t0) / 1000)); f.t0 = ag; let n = 0;
    f.itens.forEach((p) => { if (!p.x0 && !p.y0 && !p.z0) { p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; } p.t = (agora - p.nasc) / 1000; });
    f.itens = f.itens.filter((p) => p.t < p.vida);
    f.itens.forEach((p) => { const t = p.t; p.x = p.x0 + p.vx * t; p.y = p.y0 + p.vy * t - 4.905 * t * t; p.z = p.z0 + p.vz * t; const rx = p.rx + p.wr * t, ry = p.ry + p.wr * 0.7 * t;
      const s = p.s0 * (1 - Math.pow(t / p.vida, 3)); f.e.set(rx, ry, 0); f.q.setFromEuler(f.e); f.v.set(p.x, p.y, p.z); f.s.set(s, s, s); f.m4.compose(f.v, f.q, f.s); f.mesh.setMatrixAt(n, f.m4);
      const br = p.brilho ? 0.6 + 0.4 * Math.sin(p.t * 30) : 1; f.c.setRGB(p.r * br + (p.brilho ? 0.3 : 0), p.g * br + (p.brilho ? 0.3 : 0), p.b * br + (p.brilho ? 0.3 : 0)); f.mesh.setColorAt(n, f.c); n++; });
    f.mesh.count = n; f.mesh.instanceMatrix.needsUpdate = true; if (f.mesh.instanceColor) f.mesh.instanceColor.needsUpdate = true;
    if (f.po) { try { f.po.update(dt); } catch (e) { /* ignora */ } }
    const poeiraViva = f.po && f.po.vivos > 0;
    if (n || poeiraViva) { f.raf = requestAnimationFrame((a) => quadro(E, f, a)); clearTimeout(f.seg); f.seg = setTimeout(() => { if (f.raf) { cancelAnimationFrame(f.raf); quadro(E, f, performance.now()); } }, 300); }   /* sem quadros (aba escondida): o relógio fecha a conta */
    else { f.raf = 0; clearTimeout(f.seg); }
  }
  function corDaCelula(map, i, j, k) {
    const d = map && map.subsolo, m = d && d.mat && d.mat[i + ',' + j + ',' + k];
    if (m && COR[m]) return { cor: COR[m], brilho: false };
    let mn = null; try { mn = window.BlocosNatureza346 && BlocosNatureza346.minerio ? BlocosNatureza346.minerio(map, i, j, k) : null; } catch (e) { /* ignora */ }
    if (mn) return { cor: COR_MIN[mn] || COR.rocha, brilho: true };
    return { cor: j >= -3 ? COR.terra : j >= -8 ? COR.argila : COR.rocha, brilho: false };
  }

  /* ═════════════ 2 e 1: ganchos nas ferramentas ═════════════ */
  function tirarTampa(V, map, key) {
    const L = map && map.tijolos; if (!L || !L.length) return false; const antes = L.length;
    map.tijolos = L.filter((t) => !(t && t.bloco346 && t.bloco346.temp && t.bloco346.c === key)); if (map.tijolos.length === antes) return false;
    try { const E = V._engine; if (E && E.mapData && E.mapData !== map) E.mapData.tijolos = map.tijolos; E && E.rebuildTijolos && E.rebuildTijolos(map); } catch (e) { /* ignora */ }
    return true;
  }
  function instalarView() {
    const V = window.View3D; if (!V || !V._subsoloAplicar || !V._subsoloClique || !V._blocos346) return false; if (V._s359) return true; V._s359 = true;
    const a0 = V._subsoloAplicar, c0 = V._subsoloClique;
    V._subsoloAplicar = function (modo, c, avisar) {
      const map = this._map, cor = modo === 'escavar' && map && c ? corDaCelula(map, c.i, c.j, c.k) : null;
      const ok = a0.apply(this, arguments);
      if (ok && modo === 'escavar' && map && c) {
        const key = c.i + ',' + c.j + ',' + c.k; tirarTampa(this, map, key);
        if (avisar !== false && this._engine && this._engine._ready && cfgAnim()) { const t = S() ? S().tam(map) : 1; soltar(this._engine, (c.i + 0.5) * t, (c.j + 0.5) * t, (c.k + 0.5) * t, t, cor.cor, cor.brilho, this._camera); }
      }
      return ok;
    };
    V._subsoloClique = function (modo) {
      const map = this._map, antes = modo === 'escavar' && map ? new Map((map.tijolos || []).filter((t) => t && t.bloco346 && !t.bloco346.temp).map((t) => [t.id, t])) : null;
      const r = c0.apply(this, arguments);
      if (antes && antes.size && this._engine && this._engine._ready && cfgAnim()) { const agora = new Set((map.tijolos || []).map((t) => t && t.id)); antes.forEach((t, id) => { if (!agora.has(id)) { const m = t.bloco346 && t.bloco346.mat; soltar(this._engine, +t.x || 0, +t.y || 0, +t.z || 0, Math.max(0.2, +t.sx || 1), (m && COR[m]) || t.cor || COR.terra, false, this._camera); } }); }
      return r;
    };
    return true;
  }
  const cfgAnim = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.escavarAnim359 !== false; };

  /* ═════════════ 3. chão abaixo de zero dentro da escavação ═════════════ */
  function instalarChao() {
    const V = window.View3D; if (!V || !V._subsoloHook || typeof V._surfaceHeightAt !== 'function' || !window.Mapping || !Mapping.alturasDoPiso) return false; if (V._chao359) return true; V._chao359 = true;
    const h0 = V._surfaceHeightAt;
    V._surfaceHeightAt = function (x, z, feetY) {
      const h = h0.apply(this, arguments), m = this._map; if (!m || !m.subsolo || !(h < -1e-3) || !S()) return h;   /* [360ª] "Deve ser em todas as circunstâncias": vale também em túnel fechado (antes só nas colunas abertas a partir do chão) — basta o chão achado estar abaixo de zero */
      const lim = (feetY || 0) + (this.STEP_MAX || 0.35) + 1e-4;
      let tops; try { tops = Mapping.alturasDoPiso(m, x, z, { limite: lim }); } catch (e) { return h; }
      let best = h; (tops || []).forEach((t) => { if (t < -1e-3 && t <= lim && t > best) best = t; });
      return best;
    };
    return true;
  }

  /* ═════════════ 4. o que está enterrado fora do desenho ═════════════ */
  const OC = { n: 0, ultimo: 0 };
  function passoOclusao() {
    const V = window.View3D, E = V && V._engine; if (!E || !E._ready || !E._group || !S()) return;
    const md = E.mapData || V._map, s = md && md.subsolo ? S().conj(md) : null, cam = V._camera;
    const abaixo = !!(cam && cam.y < -0.05);
    const ocultar = new Set();
    if (s && s.size && !abaixo) {
      const t = S().tam(md), hp = +md.alturaPiso || 2.8;
      (md.objects || []).forEach((o) => {
        if (!o || o.visibility === false) return; const base = (+o.piso || 0) * hp + (+o.elevacao || 0), top = base + Math.max(0, +o.altura || 0); if (!(top < -0.01)) return;
        const r = Math.hypot(+o.largura || 0.5, +o.profundidade || 0.5) / 2, i0 = Math.floor(((+o.x || 0) - r) / t), i1 = Math.floor(((+o.x || 0) + r) / t), k0 = Math.floor(((+o.y || 0) - r) / t), k1 = Math.floor(((+o.y || 0) + r) / t), j0 = Math.floor(base / t), j1 = Math.floor((top - 1e-4) / t);
        if ((i1 - i0 + 1) * (k1 - k0 + 1) * (j1 - j0 + 1) > 4000) return;   /* objeto enorme: não arrisca */
        for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) if (s.has(i + ',' + j + ',' + k)) return;   /* encosta numa célula escavada: pode ser visto */
        ocultar.add(o.id);
      });
    }
    let n = 0; if (!ocultar.size && !OC.algum) { OC.n = 0; return; }
    /* só sai do desenho o bloco (filho do grupo da cena) cujas peças são TODAS de objetos enterrados — malhas compartilhadas/instanciadas
       com objetos visíveis continuam */
    E._group.children.forEach((ch) => {
      const ids = new Set(); let alheio = false; ch.traverse((o) => { const p = o.userData && o.userData.pick; if (p && p.ref && p.ref.id != null) ids.add(p.ref.id); else if (o.isInstancedMesh) alheio = true; });
      const enterrado = ids.size > 0 && !alheio && [...ids].every((id) => ocultar.has(id));
      const F = E._forcedHiddenMeshes;   /* o corte por distância do motor respeita este conjunto (não liga de volta o que está aqui) */
      if (enterrado) { if (!ch.userData.enterrado359) { ch.userData.enterrado359 = true; if (F) F.add(ch); } ch.visible = false; n++; }
      else if (ch.userData.enterrado359) { delete ch.userData.enterrado359; if (F) F.delete(ch); ch.visible = true; }
    });
    OC.algum = n > 0;
    OC.n = n; OC.ultimo = Date.now();
  }

  (function tentar(k) { const a = instalarView(), b = instalarChao(); if (!(a && b) && k < 200) setTimeout(() => tentar(k + 1), 300); })(0);
  setInterval(() => { try { passoOclusao(); } catch (e) { /* ignora */ } }, 1000);
  window.Subsolo359 = { soltar, corDaCelula, tirarTampa, passoOclusao, OC, FX };
})();
