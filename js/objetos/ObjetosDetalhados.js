/* =====================================================================================================================
 * [186ª] ObjetosDetalhados (window.ObjDet) — base comum dos objetos do catálogo refeitos com detalhe e VARIEDADE.
 *
 * Pedido verbatim: "Os objetos ficam em 'Mapa'->'Planta baixa'->janela 'Ferramentas'->'Objetos'. Os objetos que já existiam antes
 * das últimas rodadas tem uma versão muito simples: uma caixa, um cilindro. Implemente detalhes neste objetos e maior variedade
 * deles, eliminando os que são apenas caixas, cilindros. Pesquise em sites especializados para cada assunto, busca por medidas,
 * referências, formatos. Depois, implemente no nosso projeto."
 * Pesquisa (medidas, fontes): assets/pesquisas/pesquisa-objetos-detalhados.md (e no Projeto: claude/pesquisa-objetos-detalhados.md).
 *
 * COMO FUNCIONA
 *   ObjDet.registrar('teclado', { rotulo, padrao: 'abnt2', modelos: { abnt2: { rotulo, w, d, h, y0?, build(P, ctx) }, ... } })
 *   • substitui (ObjectTypes.register) a malha antiga de caixa/cilindro do MESMO tipo — mapas antigos continuam válidos;
 *   • cada objeto ganha `obj.modelo` (a variação escolhida) — campo "Modelo" no painel de propriedades (2D e 3D); trocar o modelo
 *     ajusta largura/profundidade/altura para as medidas reais do modelo (o 2D desenha a mesma pegada);
 *   • a malha é PARAMÉTRICA: o builder recebe W, H, D (largura × altura × profundidade do objeto, em m) — redimensionar no painel
 *     redesenha as peças nas novas medidas em vez de esticar uma caixa;
 *   • as peças (caixas arredondadas, cilindros, tornos, tubos…) são JUNTADAS por material no fim → 1 malha por material (poucas
 *     chamadas de desenho mesmo com dezenas de cadeiras); materiais compartilhados por cor (cache por motor);
 *   • a cor do painel (obj.cor) pinta só as peças marcadas como "corpo" (tinta:true) — puxadores, telas, borrachas mantêm a cor real.
 * Frente local = +z (padrão do projeto); base do objeto em y = 0 local; eixo x = largura.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const REG = {};
  const TAU = Math.PI * 2;

  // ─────────────────────────── materiais (cache por motor) ───────────────────────────
  function kit(engine, wf, cw) {
    const T = engine.THREE;
    if (!engine._odMats) engine._odMats = new Map();
    const C = engine._odMats;
    const mat = (chave, criar) => { if (wf) { const k = 'wf'; if (!C.has(k)) C.set(k, new T.MeshBasicMaterial({ color: cw, wireframe: true })); return C.get(k); } if (!C.has(chave)) { const m = criar(); m.userData.odCompartilhado = true; if (/^(ma|tc|tx)/.test(chave)) { try { if (window.Detalhe317) Detalhe317.material(m, engine, chave); } catch (e) { /* ignora */ } } C.set(chave, m); }   /* [317ª] relevo/mipmaps do catálogo */ return C.get(chave); };
    const hex = (c, def) => { if (typeof c === 'number') return c; if (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)) return parseInt(c.length === 4 ? c.replace(/^#(.)(.)(.)$/, '$1$1$2$2$3$3') : c.slice(1, 7), 16); return def; };
    const std = (cor, r, m, ex) => new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: r, metalness: m }, ex || {}));
    return {
      T, wf, hex,
      plastico: (cor, r) => { const c = hex(cor, 0x2a2d31); return mat('pl' + c + '_' + (r || 0.55), () => std(c, r == null ? 0.55 : r, 0.02)); },
      brilho: (cor) => { const c = hex(cor, 0x111111); return mat('br' + c, () => std(c, 0.18, 0.05)); },
      metal: (cor, r) => { const c = hex(cor, 0xa9adb3); return mat('me' + c + '_' + (r || 0.38), () => std(c, r == null ? 0.38 : r, 0.85)); },
      pintado: (cor) => { const c = hex(cor, 0x9aa0a6); return mat('pi' + c, () => std(c, 0.48, 0.25)); },   /* chapa de aço com pintura eletrostática */
      cromo: () => mat('cromo', () => std(0xdfe3e8, 0.12, 0.95)),
      borracha: (cor) => { const c = hex(cor, 0x18191b); return mat('bo' + c, () => std(c, 0.92, 0)); },
      /* [221ª] "Vidros (todo o cenário)" (Configurações 3D › Espelhos, metais e vidros): 'atual' (Leve, padrão) = Lambert translúcido (sem PBR,
       *  quase sem custo); 'fisico' = PBR translúcido (com refração real se "Refração nos vidros do cenário" estiver ligada). */
      vidro: (cor, op) => {
        const c = hex(cor, 0xbfd8e6), cfgE = engine._config || {}, modo = cfgE.vidroJanela3D === 'fisico' ? (cfgE.refracaoVidros3D ? 'fr' : 'f') : 'l';
        return mat('vi' + c + '_' + (op || 0.3) + modo, () => modo === 'l' ? new T.MeshLambertMaterial({ color: c, transparent: true, opacity: op || 0.3, depthWrite: false })
          : modo === 'fr' ? new T.MeshPhysicalMaterial({ color: c, roughness: 0.04, metalness: 0, transmission: 1, ior: 1.5, thickness: 0.01, transparent: true, opacity: Math.max(0.4, op || 0.3), depthWrite: false })
            : std(c, 0.05, 0.1, { transparent: true, opacity: op || 0.3, depthWrite: false }));
      },
      tela: (cor) => { const c = hex(cor, 0x0b0f14); return mat('te' + c, () => std(c, 0.22, 0.1, { emissive: 0x05080c })); },
      emissor: (cor, int) => { const c = hex(cor, 0xffffff); return mat('em' + c + '_' + (int || 1), () => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: int || 1, roughness: 0.4 })); },
      led: (cor) => { const c = hex(cor, 0x22c55e); return mat('led' + c, () => new T.MeshBasicMaterial({ color: c })); },
      madeira: (cor, tipo) => { const c = hex(cor, 0x8a5a33); return mat('ma' + c + (tipo || ''), () => new T.MeshStandardMaterial({ color: 0xffffff, map: texMadeira(T, c, tipo), roughness: 0.62, metalness: 0 })); },
      tecido: (cor) => { const c = hex(cor, 0x3b4048); return mat('tc' + c, () => new T.MeshStandardMaterial({ color: 0xffffff, map: texTecido(T, c), roughness: 0.95, metalness: 0 })); },
      papel: (cor) => { const c = hex(cor, 0xf7f7f2); return mat('pa' + c, () => std(c, 0.9, 0)); },
      textura: (chave, desenhar, w, h, ex) => mat('tx' + chave, () => new T.MeshStandardMaterial(Object.assign({ map: canvasTex(T, chave, w || 256, h || 256, desenhar), roughness: 0.5, metalness: 0 }, ex || {}))),
      planta: (cor) => { const c = hex(cor, 0x2f7d32); return mat('pl_v' + c, () => std(c, 0.7, 0, { side: T.DoubleSide })); },
      terra: () => mat('terra', () => std(0x3b2a1e, 0.98, 0)),
    };
  }
  // texturas de canvas (cache global — o motor não tinge malhas com textura de canvas)
  const _tex = {};
  function canvasTex(T, chave, w, h, desenhar) {
    if (_tex[chave]) return _tex[chave];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); desenhar(g, w, h);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true };
    _tex[chave] = t; return t;
  }
  /* [305ª] pedido verbatim: "Sobre o objeto Viga, dependendo das dimensões, fica embaçada a textura. Verifique a lógica aplicada, corrija e veja se isto está
   * acontecendo com outros objetos implementando a solução para todos." — CAUSA: as texturas repetidas (concreto, tijolo, tábuas, telha, chapa perfurada…)
   * usavam as UVs 0–1 de CADA face da caixa com UMA repetição só (calculada pelo comprimento × altura). Nas faces com outra medida (topo/fundo com a
   * profundidade, as pontas da viga, os lados estreitos do pilar) o desenho ficava espremido várias vezes (o mipmap faz a média → borrão) ou esticado
   * (pixels grandes); e o arredondamento da repetição (mínimo 1) esticava as faces pequenas. SOLUÇÃO PARA TODOS: material "em metros" (texMetro) —
   * a repetição é por METRO (1 / tamanho do desenho) e, ao entrar no coletor de peças (Pecas.add), as UVs da peça são refeitas em metros, projetadas
   * pela orientação de cada face (como a escada/piso fazem): a mesma densidade em todas as faces, em qualquer medida, e o desenho continua de uma peça
   * para a outra. Filtro anisotrópico no máximo da placa de vídeo (nítido de lado/rasante). */
  let _anisoMax = 0;
  function anisoMax(engine) { if (!_anisoMax) { try { _anisoMax = Math.min(16, engine.renderer.capabilities.getMaxAnisotropy()) || 8; } catch (e) { _anisoMax = 8; } } return _anisoMax; }
  /** material com textura em METROS: tu × tv = tamanho (m) de um desenho; `desenhar` = função de canvas (px × px) ou uma textura pronta */
  function texMetro(c, chave, desenhar, tu, tv, ex, px) {
    const { K, engine, T } = c; if (K.wf) return K.plastico();
    tu = Math.max(0.005, +tu || 0.5); tv = Math.max(0.005, +tv || tu);
    const C = engine._odMats, k = 'tm305' + chave + '_' + tu + '_' + tv + (ex ? JSON.stringify(ex) : '');
    if (!C.has(k)) {
      /* o desenho é o mesmo de antes (tamanho lógico `px`, padrão 128), mas rasterizado com mais pixels (supersample) — mais nítido de perto */
      const L = px || 128, ss = L <= 128 ? 4 : L <= 256 ? 2 : 1;
      const base = typeof desenhar === 'function' ? canvasTex(T, 'm305_' + chave + '_' + L, L * ss, L * ss, (g) => { g.scale(ss, ss); desenhar(g, L, L); }) : desenhar;
      const t = base.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / tu, 1 / tv); t.anisotropy = anisoMax(engine); t.userData = { odCompartilhado: true };
      const m = new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.6, metalness: 0 }, ex || {})); m.userData.odCompartilhado = true; m.userData.uvMetros = true;
      try { if (window.Detalhe317) Detalhe317.material(m, engine, 'metro:' + chave); } catch (e) { /* ignora */ }   /* [317ª] superfícies em metros (concreto, tijolo, telha, piso…) ganham relevo (normal map) */
      C.set(k, m);
    }
    return C.get(k);
  }
  /** UVs em metros (no espaço do objeto, depois da matriz M da peça), pela orientação de cada vértice: face de cima/baixo (x, z), lados (x, y) ou (z, y) */
  function uvMetros(T, geo, M) {
    if (geo.userData && geo.userData.uvMetros305) geo = geo.clone();   /* geometria reaproveitada: não mexe na de outra peça */
    const p = geo.attributes.position; if (!p) return geo;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const n = geo.attributes.normal, N = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3(), w = new T.Vector3(), uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M); w.fromBufferAttribute(n, i).applyMatrix3(N);
      const ax = Math.abs(w.x), ay = Math.abs(w.y), az = Math.abs(w.z);
      if (ay >= ax && ay >= az) { uv[i * 2] = v.x; uv[i * 2 + 1] = v.z; } else if (ax >= az) { uv[i * 2] = v.z; uv[i * 2 + 1] = v.y; } else { uv[i * 2] = v.x; uv[i * 2 + 1] = v.y; }
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.userData = Object.assign({}, geo.userData, { uvMetros305: true }); return geo;
  }
  const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  function texMadeira(T, c, tipo) {
    return canvasTex(T, 'mad' + c + (tipo || ''), 256, 256, (g, w, h) => {
      const [r, gg, b] = rgb(c); g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h);
      if (tipo === 'mdf') { for (let i = 0; i < 1800; i++) { const k = Math.random() * 18 - 9; g.fillStyle = 'rgba(' + (r + k | 0) + ',' + (gg + k | 0) + ',' + (b + k | 0) + ',0.5)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); } return; }
      for (let y = 0; y < h; y += 2) { const k = Math.sin(y * 0.09 + Math.sin(y * 0.013) * 4) * 14 + (Math.random() * 8 - 4); g.fillStyle = 'rgba(' + Math.max(0, r + k - 10 | 0) + ',' + Math.max(0, gg + k - 12 | 0) + ',' + Math.max(0, b + k - 12 | 0) + ',0.55)'; g.fillRect(0, y, w, 2); }
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(40,20,5,0.18)'; g.lineWidth = 1; g.beginPath(); const y0 = Math.random() * h; g.moveTo(0, y0); for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.05 + i) * 6); g.stroke(); }
    });
  }
  function texTecido(T, c) {
    return canvasTex(T, 'tec' + c, 128, 128, (g, w, h) => {
      const [r, gg, b] = rgb(c); g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = ((x + y) % 4 === 0 ? 10 : -6) + Math.random() * 8 - 4; g.fillStyle = 'rgba(' + (r + k | 0) + ',' + (gg + k | 0) + ',' + (b + k | 0) + ',0.6)'; g.fillRect(x, y, 2, 2); }
    });
  }

  // ─────────────────────────── geometrias auxiliares ───────────────────────────
  /** Retângulo de cantos arredondados (Shape) centrado. */
  function retArred(T, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4)); const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  /** Caixa com quinas arredondadas (r = raio das quinas verticais; chanfro nas arestas de cima/baixo). Centro na origem. */
  function caixaArred(T, w, h, d, r, chanfro) {
    if (!(r > 0.0005)) return new T.BoxGeometry(w, h, d);
    const bev = Math.min(chanfro == null ? r * 0.6 : chanfro, h * 0.45, w * 0.2, d * 0.2);
    const g = new T.ExtrudeGeometry(retArred(T, w - bev * 2, d - bev * 2, Math.max(0.0005, r - bev)), { depth: Math.max(0.0005, h - bev * 2), bevelEnabled: bev > 0.0003, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, -(h - bev * 2) / 2, 0); return g;
  }

  /** [243ª] Prisma de seção retangular com raio PRÓPRIO em cada quina VERTICAL (as arestas de cima e de baixo ficam vivas) — para peças que
   *  encostam em outras na mesma face (pilar em partes: abertura da viga, células das reentrâncias, projeções): sem isto cada caixa arredondava
   *  também as arestas do encontro e aparecia um sulco no meio de uma face reta ("faces coplanares"). raios = [(+x,+z), (−x,+z), (−x,−z), (+x,−z)]
   *  em metros (0 = quina viva); chanfro = corte reto em vez de arco. UVs como as da caixa: 0..1 na largura/profundidade e na altura da peça. */
  function prismaArred(T, w, h, d, raios, chanfro) {
    const rr = (raios || [0, 0, 0, 0]).map((r) => Math.max(0, Math.min(+r || 0, w / 2 - 1e-4, d / 2 - 1e-4)));
    if (!rr.some((r) => r > 0.0005)) return new T.BoxGeometry(w, h, d);
    /* quinas no plano do Shape (x, −z) — rotateX(−90°) leva o y do Shape para −z e a extrusão (z do Shape) para y */
    const C = [[w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]], sh = new T.Shape();
    for (let i = 0; i < 4; i++) {
      const c = C[i], pv = C[(i + 3) % 4], nx = C[(i + 1) % 4], r = rr[i];
      const ux = Math.sign(pv[0] - c[0]), uy = Math.sign(pv[1] - c[1]), vx = Math.sign(nx[0] - c[0]), vy = Math.sign(nx[1] - c[1]);
      const a = [c[0] + ux * r, c[1] + uy * r], b = [c[0] + vx * r, c[1] + vy * r];
      if (i === 0) sh.moveTo(a[0], a[1]); else sh.lineTo(a[0], a[1]);
      if (r > 0.0005) { if (chanfro) sh.lineTo(b[0], b[1]); else sh.quadraticCurveTo(c[0], c[1], b[0], b[1]); }
    }
    sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0);
    const uv = g.attributes.uv, su = 1 / Math.max(1e-4, Math.max(w, d)), sv = 1 / Math.max(1e-4, h);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + 0.5, uv.getY(i) * sv);
    uv.needsUpdate = true; return g;
  }

  /** [282ª] geometria do tuboDobrado (ver Pecas.tuboDobrado). */
  function tuboDobradoGeo(T, pts, r, seg, rb) {
    const V = []; (pts || []).forEach((p) => { const v = new T.Vector3(p[0], p[1], p[2]); if (!V.length || V[V.length - 1].distanceTo(v) > 1e-5) V.push(v); });
    if (V.length < 2) return null;
    const S = [V[0].clone()], TG = [];
    for (let i = 1; i < V.length - 1; i++) {
      const a = V[i].clone().sub(V[i - 1]), la = a.length(), b = V[i + 1].clone().sub(V[i]), lb = b.length(); a.normalize(); b.normalize();
      const th = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
      if (th < 1e-3 || rb <= 1e-5) { S.push(V[i].clone()); continue; }
      const tg = Math.tan(th / 2), d = Math.min(rb * tg, la / 2, lb / 2), re = d / tg;
      const n = b.clone().sub(a.clone().multiplyScalar(a.dot(b))).normalize(), p1 = V[i].clone().sub(a.clone().multiplyScalar(d)), c = p1.clone().add(n.clone().multiplyScalar(re));
      const k = Math.max(2, Math.ceil(th / (Math.PI / 14)));
      for (let j = 0; j <= k; j++) { const f = th * j / k; S.push(c.clone().add(n.clone().multiplyScalar(-Math.cos(f) * re)).add(a.clone().multiplyScalar(Math.sin(f) * re))); }
    }
    S.push(V[V.length - 1].clone());
    const P = []; S.forEach((v) => { if (!P.length || P[P.length - 1].distanceTo(v) > 1e-6) P.push(v); }); if (P.length < 2) return null;
    for (let i = 0; i < P.length; i++) TG.push((i === 0 ? P[1].clone().sub(P[0]) : i === P.length - 1 ? P[i].clone().sub(P[i - 1]) : P[i + 1].clone().sub(P[i - 1])).normalize());
    /* referencial por transporte paralelo */
    let N = Math.abs(TG[0].y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0); N = N.sub(TG[0].clone().multiplyScalar(N.dot(TG[0]))).normalize();
    const NS = [N.clone()], q = new T.Quaternion();
    for (let i = 1; i < P.length; i++) { q.setFromUnitVectors(TG[i - 1], TG[i]); N = N.clone().applyQuaternion(q); N.sub(TG[i].clone().multiplyScalar(N.dot(TG[i]))).normalize(); NS.push(N.clone()); }
    const pos = [], nor = [], uv = [], idx = [];
    let L = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) L += P[i].distanceTo(P[i - 1]);
      const Bv = TG[i].clone().cross(NS[i]).normalize();
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, dx = NS[i].clone().multiplyScalar(Math.cos(a)).add(Bv.clone().multiplyScalar(Math.sin(a))); pos.push(P[i].x + dx.x * r, P[i].y + dx.y * r, P[i].z + dx.z * r); nor.push(dx.x, dx.y, dx.z); uv.push(j / seg, L); }
    }
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }   /* [287ª] ordem dos vértices invertida: antes a face da frente apontava para DENTRO do tubo (corrimão "transparente", via-se o lado de dentro e a sombra saía do lado errado) */
    /* tampas */
    [[0, -1], [P.length - 1, 1]].forEach(([i, sgn]) => {
      const c0 = pos.length / 3, t = TG[i].clone().multiplyScalar(sgn), Bv = TG[i].clone().cross(NS[i]).normalize();
      pos.push(P[i].x, P[i].y, P[i].z); nor.push(t.x, t.y, t.z); uv.push(0.5, 0.5);
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, dx = NS[i].clone().multiplyScalar(Math.cos(a)).add(Bv.clone().multiplyScalar(Math.sin(a))); pos.push(P[i].x + dx.x * r, P[i].y + dx.y * r, P[i].z + dx.z * r); nor.push(t.x, t.y, t.z); uv.push(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2); }
      for (let j = 0; j < seg; j++) { if (sgn > 0) idx.push(c0, c0 + 1 + j, c0 + 2 + j); else idx.push(c0, c0 + 2 + j, c0 + 1 + j); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  // ─────────────────────────── coletor de peças (junta por material) ───────────────────────────
  class Pecas {
    constructor(T, K) { this.T = T; this.K = K; this.porMat = new Map(); this.soltas = []; this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._v = new T.Vector3(); this._s = new T.Vector3(1, 1, 1); }
    /** Acrescenta uma geometria com posição/rotação/escala; opc: { rx, ry, rz, sx, sy, sz, tinta, solta, parte } */
    add(geo, mat, x, y, z, opc) {
      opc = opc || {};
      if (mat && mat.userData && mat.userData.uvMetros && geo && geo.isBufferGeometry) {   /* [305ª] textura em metros: UVs refeitas na medida real da peça */
        this._e.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); const M = new this.T.Matrix4().compose(new this.T.Vector3(x || 0, y || 0, z || 0), new this.T.Quaternion().setFromEuler(this._e), new this.T.Vector3(opc.sx || 1, opc.sy || 1, opc.sz || 1));
        geo = uvMetros(this.T, geo, M);
      }
      if (opc.solta) { const m = new this.T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); if (opc.sx || opc.sy || opc.sz) m.scale.set(opc.sx || 1, opc.sy || 1, opc.sz || 1); if (opc.parte) m.userData.parte = opc.parte; if (opc.tinta) m.userData.tinta = true; this.soltas.push(m); return m; }
      this._e.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); this._q.setFromEuler(this._e); this._v.set(x || 0, y || 0, z || 0); this._s.set(opc.sx || 1, opc.sy || 1, opc.sz || 1);
      const m = new this.T.Matrix4().compose(this._v.clone(), this._q.clone(), this._s.clone());
      const k = mat.uuid + (opc.tinta ? '|t' : '');
      if (!this.porMat.has(k)) this.porMat.set(k, { mat, tinta: !!opc.tinta, itens: [] });
      this.porMat.get(k).itens.push({ geo, m }); return null;
    }
    caixa(w, h, d, x, y, z, mat, opc) {
      opc = opc || {};
      /* [235ª] "cantos arredondados (como na viga) opcionais": com obj.cantosArred, toda caixa do modelo ganha o raio (limitado à peça) */
      if (opc.raios) return this.add(prismaArred(this.T, w, h, d, opc.raios, opc.chanfro || this.chanfroCantos), mat, x, y, z, opc);   /* [243ª] só as quinas verticais, uma a uma */
      const r = opc.r || (this.arred > 0 && !opc.semArred ? Math.min(this.arred, w / 2.2, h / 2.2, d / 2.2) : 0);
      /* [252ª] "Chanfrado junto com 'Cantos arredondados'": com a forma das quinas = chanfrada, as quinas verticais levam um corte reto do mesmo tamanho */
      if (r > 0.0005 && this.chanfroCantos && !opc.todasArestas) return this.add(prismaArred(this.T, w, h, d, [r, r, r, r], true), mat, x, y, z, opc);
      if (r > 0.0005 && this.coplanar === false && !opc.todasArestas) return this.add(prismaArred(this.T, w, h, d, [r, r, r, r], !!opc.chanfro), mat, x, y, z, opc);   /* [243ª] "Cantos" sem faces coplanares: arestas de cima/baixo vivas */
      return this.add(r > 0.0005 ? caixaArred(this.T, w, h, d, r, opc.chanfro) : new this.T.BoxGeometry(w, h, d), mat, x, y, z, opc);
    }
    cil(rt, rb, h, x, y, z, mat, opc) { opc = opc || {}; return this.add(new this.T.CylinderGeometry(rt, rb, h, opc.seg || 18, 1, !!opc.aberto), mat, x, y, z, opc); }
    /** Cilindro deitado no eixo X (eixo = 'x') ou Z (eixo = 'z'). */
    cilDeitado(r, comp, eixo, x, y, z, mat, opc) { opc = Object.assign({}, opc || {}); if (eixo === 'x') opc.rz = Math.PI / 2; else opc.rx = Math.PI / 2; return this.cil(r, r, comp, x, y, z, mat, opc); }
    esfera(r, x, y, z, mat, opc) { opc = opc || {}; return this.add(new this.T.SphereGeometry(r, opc.seg || 16, opc.segV || 10, 0, TAU, opc.theta0 || 0, opc.thetaL || Math.PI), mat, x, y, z, opc); }
    toro(r, tubo, x, y, z, mat, opc) { opc = opc || {}; return this.add(new this.T.TorusGeometry(r, tubo, opc.segT || 8, opc.seg || 24, opc.arco || TAU), mat, x, y, z, opc); }
    /** Torno: perfil [[raio, y], …] girado no eixo Y. */
    torno(perfil, x, y, z, mat, opc) { opc = opc || {}; return this.add(new this.T.LatheGeometry(perfil.map(([r, yy]) => new this.T.Vector2(Math.max(0, r), yy)), opc.seg || 24), mat, x, y, z, opc); }
    /** Tubo passando pelos pontos [[x,y,z]…] (cantos vivos) ou curvo (opc.curvo). */
    tubo(pts, r, mat, opc) {
      opc = opc || {}; const T = this.T, V = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
      let curva; if (opc.curvo) curva = new T.CatmullRomCurve3(V); else { curva = new T.CurvePath(); for (let i = 0; i < V.length - 1; i++) curva.add(new T.LineCurve3(V[i], V[i + 1])); }
      return this.add(new T.TubeGeometry(curva, Math.max(4, (pts.length - 1) * (opc.curvo ? 8 : 2)), r, opc.seg || 8, false), mat, 0, 0, 0, opc);
    }
    /** [282ª] Tubo DOBRADO pelos pontos [[x,y,z]…]: seção circular CONSTANTE de uma ponta à outra ("as extremidades do corrimão vão se afinando,
     *  devem permanecer com sua seção transversal de extremidade a extremidade"). O TubeGeometry amostrava a poligonal por comprimento e, nos
     *  cantos vivos e nos trechos curtos das pontas (a descida de 10 cm), os anéis ficavam tortos e o tubo "afinava". Aqui cada canto vira uma
     *  curva de raio opc.raio (padrão 2,5 × r, como um tubo calandrado) e os anéis ficam sempre perpendiculares ao eixo (transporte paralelo);
     *  as pontas levam tampa. */
    tuboDobrado(pts, r, mat, opc) { opc = opc || {}; const g = tuboDobradoGeo(this.T, pts, r, opc.seg || 12, opc.raio != null ? opc.raio : r * 2.5); return g ? this.add(g, mat, 0, 0, 0, opc) : null; }
    /** Extrusão de um Shape (no plano XY) com profundidade em Z, centrada em z. */
    extrudar(shape, prof, x, y, z, mat, opc) { opc = opc || {}; const g = new this.T.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: !!opc.bisel, bevelThickness: opc.bisel || 0, bevelSize: opc.bisel || 0, bevelSegments: 2, curveSegments: opc.curva || 10 }); g.translate(0, 0, -prof / 2); return this.add(g, mat, x, y, z, opc); }
    plano(w, h, x, y, z, mat, opc) { return this.add(new this.T.PlaneGeometry(w, h), mat, x, y, z, opc); }
    /** [188ª] Sub-conjunto com malha própria (Group) — para peças que se mexem (pás de ventilador, portas…).
     *  opc.gira = { eixo: 'x'|'y'|'z', vel: rad/s } faz o grupo girar sozinho no 3D (ver ganchoAnimacao). */
    sub(x, y, z, opc, fn) {
      opc = opc || {}; const Q = new Pecas(this.T, this.K); fn(Q); const g = new this.T.Group(); Q.finalizar(g);
      g.position.set(x || 0, y || 0, z || 0); g.rotation.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); if (opc.gira) g.userData.odGira = opc.gira; if (opc.parte) g.userData.parte = opc.parte;
      /* [282ª] parte giratória com nome (opc.giro): guarda a pose de partida para congelar/retomar a rotação (obj.giros282[nome]) */
      if (opc.giro) { g.userData.giro282 = opc.giro; g.userData.giroEixo282 = (opc.gira && opc.gira.eixo) || opc.giroEixo || 'y'; g.userData.giroBase282 = g.rotation[g.userData.giroEixo282]; }
      /* [222ª] parte MÓVEL (gaveta que desliza, porta que gira): { chave: 'gaveta:0', tipo: 'gaveta'|'porta', curso: [dx,dy,dz] | eixo: 'y', angulo: rad,
       *  interior: [x0,x1,y0,y1,z0,z1] (gaveta: volume onde objetos podem ser guardados, na posição fechada), legado: bool (estado antigo) }.
       *  A pose (0 = fechada … 1 = aberta) é animada pela Interacao (js/interacao.js); obj.abertos[chave] guarda o estado. */
      if (opc.movel) { g.userData.odMovel = Object.assign({}, opc.movel, { base: { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z } }); g.userData.parte = g.userData.parte || opc.movel.chave; }
      this.soltas.push(g); return g;
    }
    /** Junta tudo: 1 malha por material (+ as peças "soltas", que precisam de malha própria — animação, emissão…). */
    finalizar(grupo) {
      const T = this.T, saida = [];
      this.porMat.forEach(({ mat, tinta, itens }) => {
        const geo = juntar(T, itens); if (!geo) return;
        const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (tinta) m.userData.tinta = true; if (mat.userData && mat.userData.odLampada) { m.userData.odLampada = true; m.castShadow = false; }   /* [189ª] parte que acende (bulbo, tubo, difusor) */
        grupo.add(m); saida.push(m);
      });
      this.soltas.forEach((m) => { m.castShadow = true; m.receiveShadow = true; grupo.add(m); saida.push(m); });
      return saida;
    }
  }
  /** [272ª] espelha em x (local do objeto) tudo o que está dentro de g: transformações dos filhos (S·M·S, S = diag(−1, 1, 1): x da posição,
   *  giros em y e z trocam de sinal) e as geometrias (x → −x, com a ordem dos vértices de cada triângulo trocada para as faces continuarem
   *  viradas para fora). Partes móveis: o curso em x e o ângulo de giro em y/z também trocam. */
  function espelharGeo(geo) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.scale(-1, 1, 1);
    Object.keys(g.attributes).forEach((k) => {
      const a = g.attributes[k], n = a.itemSize, arr = a.array;
      for (let i = 0; i + 2 < a.count; i += 3) for (let j = 0; j < n; j++) { const t = arr[(i + 1) * n + j]; arr[(i + 1) * n + j] = arr[(i + 2) * n + j]; arr[(i + 2) * n + j] = t; }
      a.needsUpdate = true;
    });
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  function espelharX(T, raiz) {
    const vai = (o) => {
      o.children.forEach((c) => {
        c.position.x = -c.position.x; c.rotation.y = -c.rotation.y; c.rotation.z = -c.rotation.z;
        const mv = c.userData && c.userData.odMovel;
        if (mv) {
          if (mv.base) { mv.base.x = -mv.base.x; mv.base.ry = -mv.base.ry; mv.base.rz = -mv.base.rz; }
          if (Array.isArray(mv.curso)) mv.curso = [-mv.curso[0], mv.curso[1], mv.curso[2]];
          if (mv.tipo === 'porta' && (mv.eixo || 'y') !== 'x') mv.angulo = -(mv.angulo || 0);
        }
        if (c.isMesh && c.geometry) c.geometry = espelharGeo(c.geometry);
        vai(c);
      });
    };
    vai(raiz);
  }
  /** [222ª] Estado gravado de uma parte móvel: obj.abertos[chave] (vale o legado — portasAbertas/gavetasAbertas — enquanto não houver). */
  /** [297ª] "Sobre as portas metálicas de loja que sobem e descem, certifique-se que a animação vai até o fim sem pular, pois algumas vezes,
   *  a porta mais lenta do exemplo pulava no final da animação. Não sei se é por que continuei me movendo no cenário, ainda próximo da porta."
   *  Causa: andando perto, o 3D reconstrói o objeto (atualização incremental / campo de visão) e a reconstrução punha a parte direto na pose
   *  GRAVADA (aberta/fechada) — o fim da animação. Agora a fração viva de cada parte em movimento fica aqui (obj.id|chave → k) e a reconstrução
   *  continua de onde a animação estava. */
  const K_VIVO = new Map();
  const chaveViva = (obj, mv) => (obj && obj.id) + '|' + mv.chave;
  function poseAberta(obj, mv) { const a = obj && obj.abertos; return a && Object.prototype.hasOwnProperty.call(a, mv.chave) ? !!a[mv.chave] : !!mv.legado; }
  /** Pose de uma parte móvel na fração k (0 fechada … 1 aberta). */
  function aplicarPose(g, k) {
    const mv = g.userData.odMovel, b = mv.base; mv.k = k;
    if (mv.tipo === 'porta') { g.position.set(b.x, b.y, b.z); g.rotation.set(b.rx, b.ry, b.rz); g.rotation[mv.eixo || 'y'] += (mv.angulo || 0) * k; }
    /* [293ª] 'enrolar' (porta de aço de enrolar): o trecho sobe rígido mv.subida × k e para no topo (mv.topo, no eixo y do pai); entrando todo
       na caixa do rolo, some (o trecho de cima entra primeiro — como as lâminas enrolando no tubo) */
    else if (mv.tipo === 'enrolar') { const y = Math.min(mv.topo, b.y + (mv.subida || 0) * k); g.position.set(b.x, y, b.z); g.visible = y < mv.topo - 1e-4; }
    else { const c = mv.curso || [0, 0, 0], kk = mv.suave ? k * k * (3 - 2 * k) : k;   /* [297ª] mv.suave: partida e chegada suaves (escada de descida) */
      g.position.set(b.x + c[0] * kk, b.y + c[1] * kk, b.z + c[2] * kk); }
  }
  /** Junta geometrias (com matriz) num BufferGeometry só (posição, normal, uv). */
  function juntar(T, itens) {
    let n = 0; const prep = itens.map(({ geo, m }) => {
      let g = geo.index ? geo.toNonIndexed() : geo; if (g === geo) g = geo.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(m); n += g.attributes.position.count; return g;
    });
    if (!n) return null;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    prep.forEach((g) => { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; g.dispose(); });
    itens.forEach(({ geo }) => { try { geo.dispose(); } catch (e) { /* ignora */ } });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }

  // ─────────────────────────── registro / construção ───────────────────────────
  const modeloDe = (obj) => { const d = REG[obj.tipo]; if (!d) return null; return d.modelos[obj.modelo] ? obj.modelo : d.padrao; };
  /** Medidas efetivas: as do objeto (painel/2D) quando existem; senão as do modelo. */
  function medidas(obj, perfil, m) {
    const num = (v) => (typeof v === 'number' && v > 0.001 ? v : null);
    const R = num(obj.raio);   /* [190ª] objeto redondo (robôs): o raio do painel vale como largura/profundidade */
    const W = num(obj.largura) || (R ? R * 2 : m.w), D = num(obj.profundidade) || (R ? R * 2 : m.d), H = num(obj.altura) || m.h;
    return { W, D, H };
  }
  /* [353ª] cache de protótipos (ver construir) — chave = tipo + modelo + medidas + cor + opções do objeto (sem posição/nome/ids) + nível de
     detalhe + opções do 3D que mudam materiais; o cache é por motor e é limpo quando a cena inteira é refeita (setScene). */
  const Proto353 = {
    ativo: true, mapa: new WeakMap(), estat: { montados: 0, reaproveitados: 0, chaves: 0 },
    IGNORA: { id: 1, x: 1, y: 1, angulo: 1, nome: 1, layerId: 1, criadoEm: 1, atualizadoEm: 1, itemIds: 1, classes: 1, assado: 1, _elevAuto: 1, semY0: 1, elevacao: 1, piso: 1, components: 1, fusaoId: 1, naoAssar341: 1, carga352: 1, origem352: 1 },
    porMotor(engine) { let c = this.mapa.get(engine); if (!c) { c = new Map(); this.mapa.set(engine, c); } return c; },
    limpar(engine) { if (engine) this.mapa.delete(engine); },
    chave(engine, obj, def, mid, m, W, H, D, cor, P, wf) {
      if (!this.ativo || wf || !engine || (engine._config && engine._config.prototipos353 === false) || m.depois || def.semProto353 || m.semProto353) return null;
      if (this.excluirLattice && engine.mapData && this.excluirLattice(engine, obj)) return null;   /* a lattice deforma a geometria da própria peça */
      if (obj.ladoL === 'espelhado' || (Array.isArray(obj.components) && obj.components.some((c) => c && c.type === 'Script' && c.enabled !== false))) return null;
      const c = this.porMotor(engine); if (c.semCache && c.semCache.has(obj.tipo + '|' + mid)) return null;
      let resto = ''; try { const o = {}; Object.keys(obj).sort().forEach((k) => { if (!this.IGNORA[k]) o[k] = obj[k]; }); resto = JSON.stringify(o); } catch (e) { return null; }
      const cf = engine._config || {};
      return [obj.tipo, mid, W.toFixed(4), H.toFixed(4), D.toFixed(4), cor == null ? '' : cor, P.arred || 0, P.chanfroCantos ? 1 : 0, P.coplanar ? 1 : 0, ObjDet._lod351 || 0, window.PCPecasSimples352 ? 1 : 0,
        cf.vidroJanela3D || '', cf.refracaoVidros3D ? 1 : 0, cf.semTexturas3D ? 1 : 0, resto].join('|');
    },
    /* cópia de um nó (malha/grupo) apontando para a MESMA geometria e o MESMO material; userData copiado em profundidade (partes móveis
       e giratórias ficam independentes por objeto). null = não dá para copiar com segurança (luz, sprite, malha instanciada, userData com
       referências) */
    clonar(T, n) {
      let c;
      if (n.isInstancedMesh || n.isLight || n.isSprite || n.isPoints || n.isLine || n.isSkinnedMesh) return null;
      if (n.isMesh) c = new T.Mesh(n.geometry, n.material); else if (n.type === 'Group' || n.isGroup) c = new T.Group(); else if (n.type === 'Object3D') c = new T.Object3D(); else return null;
      c.position.copy(n.position); c.quaternion.copy(n.quaternion); c.scale.copy(n.scale); c.visible = n.visible; c.castShadow = n.castShadow; c.receiveShadow = n.receiveShadow; c.name = n.name; c.renderOrder = n.renderOrder; c.frustumCulled = n.frustumCulled;
      if (n.userData && Object.keys(n.userData).length) { try { const u = JSON.parse(JSON.stringify(n.userData)); if (Object.keys(u).length !== Object.keys(n.userData).length) return null; c.userData = u; } catch (e) { return null; } }
      for (let i = 0; i < n.children.length; i++) { const k = this.clonar(T, n.children[i]); if (!k) return null; c.add(k); }
      return c;
    },
    usar(chave, T, g) {
      const pr = this._ultimo && this._ultimo.get(chave); if (!pr) return null;
      const out = [];
      for (const t of pr) { const k = this.clonar(T, t); if (!k) { out.forEach((x) => g.remove(x)); return null; } g.add(k); if (k.isMesh) out.push(k); }
      /* o construir só usa "malhas" para as peças diretas (P.finalizar devolve as malhas de topo + subgrupos) */
      this.estat.reaproveitados++; return g.children.slice(g.children.length - pr.length);
    },
    guardar(chave, g, malhas) {
      const mapa = this._ultimo; if (!mapa) return;
      const T = window.THREE || (malhas[0] && malhas[0].constructor && null);
      const marcar = () => { const t = chave.split('|'); (mapa.semCache || (mapa.semCache = new Set())).add(t[0] + '|' + t[1]); };
      const TT = this._T; if (!TT) { marcar(); return; }
      const modelo = [];
      for (const x of g.children) { const k = this.clonar(TT, x); if (!k) { marcar(); return; } modelo.push(k); }
      void T;
      g.traverse((x) => { if (x.isMesh && x.geometry && !x.geometry.userData.compartilhada) { x.geometry.userData.compartilhada = true; x.geometry.dispose = function () { /* [353ª] geometria de protótipo: compartilhada, não é liberada por uma cópia */ }; } });
      mapa.set(chave, modelo);
      this.estat.montados++; this.estat.chaves = mapa.size;
    },
    gancho() {   /* cena inteira refeita (setScene) → cache novo (materiais/config podem ter mudado) */
      const E = window.Engine3D; if (!E || !E.prototype || E.prototype._proto353) return !!E;
      E.prototype._proto353 = true; const s0 = E.prototype.setScene;
      if (typeof s0 === 'function') E.prototype.setScene = function () { Proto353.limpar(this); return s0.apply(this, arguments); };
      return true;
    },
  };
  if (!Proto353.gancho()) document.addEventListener('DOMContentLoaded', () => Proto353.gancho());
  function construir(engine, obj, perfil, baseY, wf, cw) {
    const def = REG[obj.tipo]; if (!def) return false;
    const T = engine.THREE, K = kit(engine, wf, cw), mid = modeloDe(obj), m = def.modelos[mid], { W, H, D } = medidas(obj, perfil, m);
    Proto353._ultimo = Proto353.porMotor(engine); Proto353._T = T;   /* [353ª] cache de protótipos deste motor */
    // [188ª] modelo que reaproveita a malha detalhada de OUTRO tipo (ex.: o "Vaso Sanitário" antigo mostra o vaso do BathroomSanitarySystem)
    if (m.delegar && window.ObjectTypes && ObjectTypes.get(m.delegar)) {
      const t0 = obj.tipo; obj.tipo = m.delegar;
      try { ObjectTypes.get(m.delegar).buildMesh3D(engine, obj, perfil, baseY + (typeof obj.elevacao === 'number' ? 0 : (m.y0 || 0)), wf, cw); } catch (e) { console.warn('[ObjDet] delegar', e); } finally { obj.tipo = t0; }
      return true;
    }
    // [188ª] objeto antigo sem elevação gravada + modelo de parede/teto: usa a altura de instalação do modelo
    let yExtra = (typeof obj.elevacao === 'number') ? 0 : (m.y0 || 0);
    /* [189ª] modelo preso no TETO (luminárias): a elevação é a do teto e a peça fica pendurada abaixo dela (pendura = true → altura inteira; número → só essa parte fica abaixo do forro, o resto é embutido) */
    if (m.pendura) yExtra -= (typeof m.pendura === 'number' ? m.pendura : H);
    const g = new T.Group(); g.position.set(obj.x, baseY + (perfil && perfil.y0 || 0) + yExtra, obj.y);
    g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo) : -(obj.angulo || 0);
    g.userData.odTipo = obj.tipo; g.userData.odModelo = mid; g.userData.infraTipo = obj.tipo;
    engine._group.add(g);
    const P = new Pecas(T, K), cor = corPropria(obj) ? K.hex(obj.cor) : null;
    P.arred = arredDe(obj);   /* [235ª] */
    P.chanfroCantos = P.arred > 0 && !!obj.cantosChanfro;   /* [252ª] forma das quinas: chanfrada (corte reto) em vez de arco */
    P.coplanar = !(obj.tipo === 'pilar' && !obj.cantosCoplanares);   /* [243ª] pilar: por padrão o arredondamento não entra nas faces coplanares (ver prismaArred) */
    const ctx = { T, K, W, H, D, obj, m, cor, wf, engine, g, TAU, caixaArred: (w, h, d, r) => caixaArred(T, w, h, d, r), retArred: (w, h, r) => retArred(T, w, h, r) };
    /* [353ª] PROTÓTIPOS (o "prefab" dos motores de jogo): pedido — "o de objetos muito detalhados e o de milhares de objetos no cenário [...]
       geram tremendos gargalos". O perfil de CPU do cenário do IF mostrou a montagem de cada uma das 7,8 mil cadeiras do zero (extrusões,
       tubos, junção de malhas: segundos de CPU). Objetos com o MESMO modelo, medidas, cor e opções montam a geometria UMA vez; os outros só
       criam malhas que apontam para a mesma geometria e os mesmos materiais (como o Prefab/GPU instancing da Unity e o Instanced Static
       Mesh da Unreal). Ficam fora: objetos com partes móveis/giratórias, modelos com "depois" ou lado espelhado e o modo arame. */
    const chave353 = Proto353.chave(engine, obj, def, mid, m, W, H, D, cor, P, wf);
    const pronto353 = chave353 ? Proto353.usar(chave353, T, g) : null;
    if (!pronto353) { try { m.build(P, ctx); } catch (e) { console.warn('[ObjDet] ' + obj.tipo + '/' + mid, e); P.caixa(W, H, D, 0, H / 2, 0, K.plastico(cor || 0x8a92a3), { tinta: true }); } }
    const malhas = pronto353 || P.finalizar(g);
    if (chave353 && !pronto353) Proto353.guardar(chave353, g, malhas);
    /* [272ª] mesa em L com pontas diferentes: "deve ser possível selecionar o lado" — obj.ladoL = 'espelhado' troca o lado (espelho em x feito
       na geometria, sem escala negativa, para não inverter as faces em quem junta malhas depois) */
    if (m.ladoL && obj.ladoL === 'espelhado') try { espelharX(T, g); } catch (e) { console.warn('[ObjDet] espelhar', e); }
    /* [282ª] "ao parar, deve ficar congelado na rotação atual": partes giratórias nomeadas partem da rotação gravada ao desligar */
    g.userData.odObjId = obj.id;
    if (obj.giros282) g.traverse((x) => { const k = x.userData && x.userData.giro282; if (k && Number.isFinite(+obj.giros282[k])) x.rotation[x.userData.giroEixo282 || 'y'] = (x.userData.giroBase282 || 0) + (+obj.giros282[k]); });
    g.traverse((x) => { if (x.userData && x.userData.odGira) { x.userData.odObj = obj; registrarGiro(engine, x); } });
    /* [222ª] partes móveis: já nascem na pose gravada (aberta/fechada) e entram na lista animada pela Interacao */
    g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (!mv) return; mv.obj = obj; const kv = K_VIVO.get(chaveViva(obj, mv)); mv.k = kv != null ? kv : (poseAberta(obj, mv) ? 1 : 0); aplicarPose(x, mv.k); (engine._odMoveis = engine._odMoveis || new Set()).add(x); });   /* [297ª] retoma a animação em curso */
    if (m.depois) try { m.depois(g, ctx, malhas); } catch (e) { console.warn('[ObjDet] depois ' + obj.tipo, e); }
    // clique / seleção (mesmo formato de pick dos objetos de infraestrutura)
    const yC = baseY + (perfil && perfil.y0 || 0) + yExtra + H / 2;   /* [189ª] yExtra já inclui o deslocamento das peças penduradas no teto */
    if (window.InfraTipos && InfraTipos.pick) InfraTipos.pick(engine, obj, g, W, H, D, yC);
    const temScript = Array.isArray(obj.components) && obj.components.some((c) => c.type === 'Script' && c.enabled !== false);
    /* [190ª] objeto animado por Script (cancela, elevador, robôs…): o motor reposiciona cada MALHA em coordenadas de mundo a cada quadro
       (_syncScriptedObjectTransforms: posição = obj + deslocamento, rotation.y = ângulo do objeto). Malha filha de um grupo girado
       giraria duas vezes — então as malhas diretas saem do grupo para o _group do motor, já com a posição/rotação de mundo. */
    if (temScript && engine._tagScriptBase) {
      g.updateMatrix(); [...g.children].forEach((x) => { if (!x.isMesh) return; x.applyMatrix4(g.matrix); engine._group.add(x); try { engine._tagScriptBase(x, obj, baseY); } catch (e) { /* ignora */ } });
    }
    return true;
  }
  /** [187ª] O Mapping.addObject grava em obj.cor a cor do catálogo (perfil) — essa cor "de fábrica" não deve pintar os modelos
   *  (cada modelo tem as suas cores reais: madeira, aço, tecido…). Só uma cor ESCOLHIDA pela pessoa (diferente da do catálogo) vale. */
  const _corCatalogo = {};
  const hex6 = (c) => '#' + ((c >>> 0) & 0xffffff).toString(16).padStart(6, '0');
  function corPropria(obj) {
    if (!(typeof obj.cor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.cor))) return false;
    const pad = _corCatalogo[obj.tipo]; return !(pad && obj.cor.toLowerCase().slice(0, 7) === pad);
  }
  /** Cor do painel → só nas peças "corpo" (tinta). Materiais compartilhados: clona por objeto. */
  function aplicarMaterial(engine, obj, nodes) {
    /* [235ª] "Rugosidade/Metálico do Material 3D sem efeito visível no pilar": este gancho só tratava a cor e o motor não aplicava mais nada
       depois dele. Agora rugosidade, metálico e opacidade valem em todas as peças (material compartilhado é clonado por objeto). */
    if (obj.rugosidade != null || obj.metalico != null || obj.opacidade != null) {
      const cl = (v) => Math.max(0, Math.min(1, +v));
      (nodes || []).forEach((n) => n && n.traverse && n.traverse((x) => {
        if (!x.isMesh || !x.material || x.material.isMeshBasicMaterial || !(x.material.isMeshStandardMaterial || x.material.isMeshPhysicalMaterial)) return;
        const op0 = x.material.userData && x.material.userData._op0235 != null ? x.material.userData._op0235 : (x.material.transparent ? x.material.opacity : 1);   /* vidro continua vidro */
        if (x.material.userData && x.material.userData.odCompartilhado) { x.material = x.material.clone(); x.material.userData = {}; }
        x.material.userData._op0235 = op0;
        if (obj.rugosidade != null) x.material.roughness = cl(obj.rugosidade);
        if (obj.metalico != null) x.material.metalness = cl(obj.metalico);
        if (obj.opacidade != null) { const op = cl(obj.opacidade) * op0; x.material.transparent = op < 1; x.material.opacity = op; if (op < 1) x.material.depthWrite = op0 >= 1 ? x.material.depthWrite : false; }
      }));
    }
    if (!corPropria(obj)) return;
    const T = engine.THREE, c = new T.Color(obj.cor);
    (nodes || []).forEach((n) => n && n.traverse && n.traverse((x) => {
      if (!x.isMesh || !x.userData.tinta || !x.material || x.material.isMeshBasicMaterial) return;
      if (x.material.color && x.material.color.equals(c)) return;
      if (x.material.userData && x.material.userData.odCompartilhado) { x.material = x.material.clone(); x.material.userData = {}; }
      if (x.material.map && x.material.color) { x.material.color.copy(c); } else if (x.material.color) x.material.color.copy(c);
    }));
  }
  /* [235ª] Cantos arredondados opcionais (padrão: desligado) — pilar, viga, viga-calha, viga-parapeito (e qualquer tipo com def.cantos). */
  const ARRED_TIPOS = { pilar: 1, viga: 1, 'viga-calha': 1, 'viga-parapeito': 1 };
  /* [243ª] controle mestre (Configurações 3D › 🧱 Otimização de objetos › "Sem cantos arredondados"): ligado, NENHUMA peça arredonda as quinas,
     mas o valor de cada objeto (cantosArred / cantosRaio) fica guardado — ao desligar o mestre, cada objeto volta ao que era. */
  function semCantosGlobal() { try { const c = window.MapConfig && MapConfig._cache; return !!(c && c.semCantosArredondados); } catch (e) { return false; } }
  function arredDe(obj) { return obj && obj.cantosArred && !semCantosGlobal() ? Math.max(0.002, Math.min(0.2, +obj.cantosRaio || 0.012)) : 0; }
  function temCantos(obj) { const d = obj && REG[obj.tipo]; return !!(obj && (ARRED_TIPOS[obj.tipo] || (d && d.cantos))); }
  function painelCantos(obj) {
    if (!temCantos(obj)) return '';
    const mestre = semCantosGlobal(), TIT_MESTRE = 'Desativado em Configurações 3D › 🧱 Otimização de objetos › Sem cantos arredondados (paredes, vigas e pilares). Desmarque lá para voltar a usar — o valor deste objeto continua guardado.';
    return '<div class="map-panel-section"><div class="map-panel-section-title">◢ Cantos</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (mestre ? ';opacity:.55' : '') + '" title="' + (mestre ? TIT_MESTRE : 'Arredonda as quinas das peças (como na viga de concreto). Padrão: desligado (quinas vivas).') + '"><input type="checkbox" id="obj-od-arred" style="width:auto" data-val-real="' + (obj.cantosArred ? 1 : 0) + '"' + (obj.cantosArred && !mestre ? ' checked' : '') + (mestre ? ' disabled data-mestre-off="1"' : '') + '><span>Cantos arredondados</span></label>'
      + '<label class="map-panel-field"' + (mestre ? ' style="opacity:.55"' : '') + ' title="' + (mestre ? TIT_MESTRE : 'Arredondadas: as quinas viram um arco. Chanfradas: um corte reto a 45° do mesmo tamanho (como a quina chanfrada do concreto de fôrma).') + '"><span>Forma das quinas</span><select id="obj-od-arred-forma"' + (obj.cantosArred && !mestre ? '' : ' disabled') + '><option value="arco"' + (obj.cantosChanfro ? '' : ' selected') + '>Arredondadas</option><option value="chanfro"' + (obj.cantosChanfro ? ' selected' : '') + '>Chanfradas (corte reto)</option></select></label>'
      + '<label class="map-panel-field"' + (mestre ? ' style="opacity:.55"' : '') + ' title="' + (mestre ? TIT_MESTRE : 'Raio do arredondamento (ou tamanho do chanfro) das quinas') + '"><span>Raio / chanfro (cm)</span><input type="number" id="obj-od-arred-r" min="0.2" max="20" step="0.1" value="' + (Math.round((+obj.cantosRaio || 0.012) * 1000) / 10) + '"' + (obj.cantosArred && !mestre ? '' : ' disabled') + '></label>'
      + (obj.tipo === 'pilar' ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (mestre ? ';opacity:.55' : '') + '" title="' + (mestre ? TIT_MESTRE : 'Desligado (padrão): quando duas peças do pilar ficam lado a lado na mesma face (projeção encostada no corpo, faixa da abertura da viga), o encontro delas fica reto — sem um sulco arredondado no meio da face. Ligado: cada peça arredonda todas as suas quinas, inclusive nas faces coplanares.') + '"><input type="checkbox" id="obj-od-arred-copl" style="width:auto"' + (obj.cantosCoplanares ? ' checked' : '') + (obj.cantosArred && !mestre ? '' : ' disabled') + '><span>Arredondar também nas faces coplanares</span></label>' : '')
      + '</div>';
  }
  /* [243ª] painéis abertos acompanham o controle mestre na hora: ligado → caixa desmarcada e inativa (com o aviso no title); desligado → volta
     a mostrar o valor real do objeto (data-val-real) e fica editável de novo */
  function sincronizarMestre() {
    const mestre = semCantosGlobal();
    document.querySelectorAll('#obj-od-arred').forEach((ca) => {
      const val = ca.dataset.valReal === '1', sec = ca.closest('.map-panel-section'), lab = ca.closest('label');
      const cr = sec && sec.querySelector('#obj-od-arred-r'), cc = sec && sec.querySelector('#obj-od-arred-copl'), cf = sec && sec.querySelector('#obj-od-arred-forma');
      ca.disabled = mestre; ca.checked = mestre ? false : val; if (mestre) ca.dataset.mestreOff = '1'; else delete ca.dataset.mestreOff;
      if (cr) cr.disabled = mestre || !val; if (cc) cc.disabled = mestre || !val; if (cf) cf.disabled = mestre || !val;   /* [252ª] cf: forma das quinas */
      [lab, cr && cr.closest('label'), cc && cc.closest('label')].forEach((l) => { if (!l) return; l.style.opacity = mestre ? '.55' : '';
        if (mestre) { if (!l.dataset.titMestre) l.dataset.titMestre = l.title || ''; l.title = 'Desativado em Configurações 3D › 🧱 Otimização de objetos › Sem cantos arredondados (paredes, vigas e pilares). Desmarque lá para voltar a usar — o valor deste objeto continua guardado.'; }
        else if (l.dataset.titMestre != null) { l.title = l.dataset.titMestre; delete l.dataset.titMestre; } else if (/^Desativado em Configurações 3D/.test(l.title)) l.title = 'Arredonda as quinas das peças. Padrão: desligado (quinas vivas).'; });
    });
  }
  (function ganchoMestre() { const MC = window.MapConfig; if (MC && MC.onChange) { let ant = semCantosGlobal(); MC.onChange((c) => { const v = !!(c && c.semCantosArredondados); if (v !== ant) { ant = v; sincronizarMestre(); } }); } else window.addEventListener('load', ganchoMestre, { once: true }); })();
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  /* [217ª] OPÇÃO "PERSONALIZADO" — pedido verbatim: "Em objetos que tem campos pré-definidos, deve haver a opção personalizado para quando
   *  se coloca valores arbitrários, como é o caso do objeto pilar." O Modelo impõe medidas comerciais (ex.: pilar 30 × 30 cm); quando as
   *  medidas do objeto (Largura/Profundidade/Altura) não batem com as do modelo, a lista mostra "✏️ Personalizado" selecionado — o
   *  ACABAMENTO continua o do modelo base (concreto, perfil H…), só as medidas são livres. Tipos com `alturaDoAndar` (pilar: a altura
   *  acompanha o pé-direito) comparam só largura × profundidade. */
  const PERSONALIZADO = '__personalizado';
  /** [219ª] medidas do modelo PARA este objeto: um modelo pode depender de um campo do objeto (ex.: cadeira fixa com N lugares juntos →
   *  largura = N × passo); m.medidasPara(obj) devolve { w?, d?, h? } que valem no lugar das fixas (Personalizado compara com elas). */
  function medidaModelo(m, obj) { if (!m || typeof m.medidasPara !== 'function') return m; return Object.assign({}, m, m.medidasPara(obj || {}) || {}); }
  function medidasDifere(d, m, L, P, A) {
    /* [218ª] tolerância de meio centímetro: os campos da Forma mostram 2 casas (0,801 aparece como 0,80) — sem isto um modelo de medida
     *  quebrada (armário de 80,1 cm) virava "Personalizado" só por abrir o painel */
    const dif = (a, b) => typeof a === 'number' && a > 0.001 && Math.abs(a - b) > 0.0051;
    return dif(L, m.w) || dif(P, m.d) || (!d.alturaDoAndar && dif(A, m.h));
  }
  const cm = (v) => Math.round(v * 1000) / 10;
  function painelHtml(obj) {
    const d = REG[obj.tipo]; if (!d) return ''; const mid = modeloDe(obj);
    const m = medidaModelo(d.modelos[mid], obj), pers = medidasDifere(d, m, obj.largura, obj.profundidade, obj.altura);   /* [219ª] medidaModelo */
    /* [332ª] "Organize o campo Tipo do objeto porta e do objeto mesa, para que os números de identificação apareçam em sequência crescente de cima para baixo." — modelos com "Nome N —" no rótulo saem em ordem do número (os sem número ficam antes, na ordem de sempre) */
    const numDe = (k) => { const m = /^\S+(?:\s\S+)?\s(\d+)\s—/.exec((d.modelos[k] && d.modelos[k].rotulo) || ''); return m ? +m[1] : -1; };
    const ops = Object.keys(d.modelos).map((k, i) => [k, numDe(k), i]).sort((a, b) => (a[1] - b[1]) || (a[2] - b[2])).map(([k]) => k).map((k) => '<option value="' + k + '"' + (k === mid && !pers ? ' selected' : '') + '>' + esc(d.modelos[k].rotulo) + '</option>').join('')
      + '<option value="' + PERSONALIZADO + '"' + (pers ? ' selected' : '') + '>✏️ Personalizado (medidas livres, acabamento: ' + esc(m.rotulo) + ')</option>';
    const W = obj.largura || m.w, D = obj.profundidade || m.d, H = obj.altura || m.h;
    return '<div class="map-panel-section od-sec"><label class="map-panel-field" title="Escolher um modelo aplica as medidas comerciais dele. Medidas digitadas em Forma (ou pelo gizmo) que não batem com o modelo viram ✏️ Personalizado — o acabamento continua o do modelo."><span>Modelo</span><select id="obj-od-modelo">' + ops + '</select></label>'
      + '<div class="od-medida-info" style="font-size:11px;opacity:.75;margin-top:2px">' + (pers
        ? '✏️ Medidas personalizadas: ' + cm(W) + ' × ' + cm(D) + ' × ' + cm(H) + ' cm (L × P × A) — o modelo "' + esc(m.rotulo) + '" mede ' + cm(m.w) + ' × ' + cm(m.d) + ' × ' + cm(m.h) + ' cm'
        : esc(m.info || '') + (m.info ? ' · ' : '') + 'Medida real: ' + Math.round(m.w * 100) + ' × ' + Math.round(m.d * 100) + ' × ' + Math.round(m.h * 100) + ' cm (L × P × A)') + '</div>'
      + (d.ligaDesliga ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-od-ligado"' + (obj.ligado === false ? '' : ' checked') + ' style="width:auto"> <span>' + esc(d.ligaDesliga) + '</span></label>' : '')
      + '</div>' + (d.painelExtra ? (d.painelExtra(obj) || '') : '') + painelCantos(obj);   /* [189ª] bloco próprio do tipo (ex.: Lâmpada das luminárias); [235ª] cantos */
  }
  function wirePainel(panel, obj, ctx, salvarCampo0) {
    /* [289ª] "Ao mudar o 'Vão interno (cm)', o 3D muda, mas os valores da seção 'Forma' não se atualizam — isso não deve acontecer": campos
       próprios do tipo que gravam largura/profundidade/altura agora atualizam também os campos da seção Forma (se não estiverem sendo digitados) */
    const salvarCampo = function (patch) {
      const r = salvarCampo0.apply(this, arguments);
      try { ['largura', 'profundidade', 'altura'].forEach((k) => { if (!patch || !(k in patch) || !Number.isFinite(+patch[k])) return; const el = panel.querySelector('#obj-' + k); if (el && document.activeElement !== el) el.value = window.Utils && Utils.fmtExato ? Utils.fmtExato(+patch[k]) : String(+patch[k]); }); } catch (e) { /* ignora */ }
      return r;
    };
    const lig = panel.querySelector('#obj-od-ligado'); if (lig) lig.addEventListener('change', () => salvarCampo({ ligado: lig.checked }));   /* [188ª] */
    const dx = REG[obj.tipo]; if (dx && dx.wireExtra) try { dx.wireExtra(panel, obj, ctx, salvarCampo); } catch (e) { console.warn('[ObjDet] wireExtra', e); }   /* [189ª] */
    { const ca = panel.querySelector('#obj-od-arred'), cr = panel.querySelector('#obj-od-arred-r');   /* [235ª] cantos arredondados */
      const cc = panel.querySelector('#obj-od-arred-copl');   /* [243ª] faces coplanares (pilar) */
      const cf = panel.querySelector('#obj-od-arred-forma');   /* [252ª] arredondadas / chanfradas */
      if (cf) cf.addEventListener('change', () => salvarCampo({ cantosChanfro: cf.value === 'chanfro' }));
      if (ca) ca.addEventListener('change', () => { if (ca.dataset.mestreOff) return; ca.dataset.valReal = ca.checked ? 1 : 0; if (cr) cr.disabled = !ca.checked; if (cc) cc.disabled = !ca.checked; if (cf) cf.disabled = !ca.checked; salvarCampo({ cantosArred: ca.checked }); });
      if (cc) cc.addEventListener('change', () => salvarCampo({ cantosCoplanares: cc.checked }));
      if (cr) cr.addEventListener('change', () => { const v = parseFloat(String(cr.value).replace(',', '.')); if (Number.isFinite(v) && v > 0) salvarCampo({ cantosRaio: Math.max(0.002, Math.min(0.2, v / 100)) }); }); }
    const sel = panel.querySelector('#obj-od-modelo'); if (!sel) return;
    /* [217ª] mantém "✏️ Personalizado" em dia enquanto a pessoa digita as medidas (campos da Forma) ou estica pelo gizmo
     *  (os campos são atualizados ao vivo pelo _sincronizarPaineisAbertos, sem evento — por isso a conferência a cada 400 ms) */
    const num = (id) => { const el = panel.querySelector(id); const v = el ? parseFloat(String(el.value).replace(',', '.')) : NaN; return Number.isFinite(v) ? v : undefined; };
    const conferir = () => {
      if (!sel.isConnected) { clearInterval(tConf); return; }   /* painel fechado ou reconstruído */
      if (document.activeElement === sel) return;
      const d = REG[obj.tipo]; if (!d) return; const m = medidaModelo(d.modelos[modeloDe(obj)], obj); if (!m) return;   /* [219ª] */
      const L = num('#obj-largura') != null ? num('#obj-largura') : obj.largura, P = num('#obj-profundidade') != null ? num('#obj-profundidade') : obj.profundidade, A = num('#obj-altura') != null ? num('#obj-altura') : obj.altura;
      const quer = medidasDifere(d, m, L, P, A) ? PERSONALIZADO : modeloDe(obj);
      if (sel.value !== quer) sel.value = quer;
      const info = panel.querySelector('.od-medida-info');
      if (info) info.textContent = quer === PERSONALIZADO
        ? '✏️ Medidas personalizadas: ' + cm(L || m.w) + ' × ' + cm(P || m.d) + ' × ' + cm(A || m.h) + ' cm (L × P × A) — o modelo "' + m.rotulo + '" mede ' + cm(m.w) + ' × ' + cm(m.d) + ' × ' + cm(m.h) + ' cm'
        : (m.info ? m.info + ' · ' : '') + 'Medida real: ' + Math.round(m.w * 100) + ' × ' + Math.round(m.d * 100) + ' × ' + Math.round(m.h * 100) + ' cm (L × P × A)';
    };
    const tConf = setInterval(conferir, 400);
    ['#obj-largura', '#obj-profundidade', '#obj-altura'].forEach((id) => { const el = panel.querySelector(id); if (el) el.addEventListener('input', () => setTimeout(conferir, 0)); });
    sel.addEventListener('change', () => {
      if (sel.value === PERSONALIZADO) {   /* [217ª] "Personalizado" não muda nada: libera as medidas (digite em Forma ou use o gizmo) */
        const f = panel.querySelector('#obj-largura'); if (f) { try { f.focus(); f.select(); } catch (e) { /* ignora */ } }
        return;
      }
      const d = REG[obj.tipo], m = d && medidaModelo(d.modelos[sel.value], obj); if (!m) return;   /* [219ª] */
      const patch = { modelo: sel.value, largura: m.w, profundidade: m.d, altura: m.h };
      const padraoTipo = d.elevTipo != null && obj.elevacao === d.elevTipo;   /* [189ª] luminária antiga a 3 m = altura de fábrica */
      /* [236ª] Pedido: "ao trocar o modelo, os outros campos devem ser preservados, como a posição". Antes a elevação era trocada pela de fábrica
         sempre que o objeto ainda tinha a marca _odElevPadrao — mesmo depois de a pessoa mexer no Y. Agora só troca se a elevação atual ainda é a
         de fábrica do modelo ANTERIOR (ou se nunca houve elevação); qualquer valor diferente é da pessoa e fica. */
      const mAnt = medidaModelo(d.modelos[modeloDe(obj)], obj), y0Ant = (mAnt && mAnt.y0) || 0, temElev = typeof obj.elevacao === 'number';
      const elevDeFabrica = !temElev || Math.abs(obj.elevacao - y0Ant) < 1e-6 || (obj.elevacao <= 0.01 && y0Ant <= 0.01);
      if (padraoTipo || elevDeFabrica) { patch.elevacao = m.y0 || 0; patch.semY0 = true; patch._odElevPadrao = true; }   /* elevação "de fábrica" acompanha o modelo (chão ↔ parede ↔ teto); elevação digitada pela pessoa é mantida */
      salvarCampo(patch);
      /* [235ª] Pedido: "Ao alterar o tipo do pilar, deve aparecer de imediato as opções do tipo selecionado". As seções extras (painelExtra) dependem
         do modelo — o painel é remontado no mesmo lugar (mesmo elemento, mesma rolagem), com o objeto já atualizado. Vale no 2D e no 3D. */
      setTimeout(() => {
        if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return;
        const fd = ctx._formaDraft, vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || (fd && fd.reedit && fd.reedit.id === obj.id && fd.reedit.ref) || obj;
        const st = panel.scrollTop;
        Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
      }, 0);
    });
  }
  /** [235ª] ícones da grade "Objetos" para os tipos que nasceram só no ObjDet */
  const ICONES_TIPO = { erb: '📡', 'emissora-tv': '📺', 'emissora-radio': '📻', 'central-telefonica': '☎️', 'tomada-telefone': '🔌', 'secretaria-eletronica': '📼', 'robo-secretaria': '🤖', smartphone: '📱', 'radio-receptor': '📻', 'tv-receptor': '📺', 'armario-telecom': '🗄️', piano: '🎹', 'opera-garnier': '🎭', 'teatro-colon': '🎭', 'teatro-municipal': '🎭', 'teatro-elisabetano': '🎭', 'teatro-arena': '🎭', 'teatro-black-box': '🎭', 'teatro-anfiteatro': '🏟️', 'computador-rele': '🧮', 'museu-tecnologia': '🏛️', biblioteca: '📚' };
  /** Registra (ou substitui) o tipo. def: { rotulo?, padrao, modelos } */
  /** [361ª] arquivo que registrou o tipo (pela pilha de chamadas) — entra na "impressão digital" das miniaturas da Galeria (js/galeria-modelos.js) */
  function arquivoDaPilha() {
    const L = String((new Error()).stack || '').match(/js\/[A-Za-z0-9_\-\/.]+\.js/g) || [], fora = L.filter((f) => !/ObjetosDetalhados\.js$|od-utilidades-casa\.js$/.test(f));
    return fora[0] || L.find((f) => !/ObjetosDetalhados\.js$/.test(f)) || '';
  }
  function registrar(tipo, def) {
    try { if (def && !def._arq361) def._arq361 = arquivoDaPilha(); } catch (e) { /* ignora */ }
    REG[tipo] = def; const m0 = def.modelos[def.padrao];
    if (window.OBJECT3D_PROFILES) { const p0 = OBJECT3D_PROFILES[tipo] || {}; if (p0.color != null) _corCatalogo[tipo] = hex6(p0.color); OBJECT3D_PROFILES[tipo] = Object.assign({}, p0, def.manterForma && p0.shape === 'cylinder' ? { r: m0.w / 2 } : { shape: 'box' }, { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: p0.color != null ? p0.color : 0x8a92a3 }); }   /* [190ª] manterForma: robôs continuam redondos no 2D */
    /* [280ª] tipo NOVO (sem perfil antes do ObjDet) ganhava a cor genérica 0x8a92a3 no perfil, o Mapping gravava essa cor em obj.cor e, como ela não
     *  constava como "cor do catálogo", pintava de cinza todas as peças "corpo" (sapato preto saía cinza-claro). A cor de fábrica agora é sempre registrada. */
    if (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tipo] && OBJECT3D_PROFILES[tipo].color != null && !_corCatalogo[tipo]) _corCatalogo[tipo] = hex6(OBJECT3D_PROFILES[tipo].color);
    if (window.InfraTipos && InfraTipos._alturas) delete InfraTipos._alturas[tipo];   /* [188ª] a altura vem do MODELO escolhido (ganchoAltura abaixo), não do tipo */
    if (def.rotulo && window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[tipo]) Icons.MAP_OBJECT_EXTRAS[tipo].label = def.rotulo;
    /* [235ª] "os novos objetos estão aparecendo apenas em 'Acessar modelos' [...] devem aparecer também em 'Objetos'": tipo do ObjDet sem
       entrada na grade "Objetos" (Icons.MAP_OBJECT_EXTRAS) ganha uma, com o rótulo e um ícone (def.icone ou o da categoria) */
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS && !Icons.MAP_OBJECT_EXTRAS[tipo] && !(Icons.LIBRARY && Icons.LIBRARY[tipo]) && !def.foraDoCatalogo) {
      const ic = def.icone || ICONES_TIPO[tipo] || (window.ObjCategorias ? ObjCategorias.deChave(tipo).icone : '📦');
      Icons.MAP_OBJECT_EXTRAS[tipo] = { label: def.rotulo || tipo, svg: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><text x="12" y="17.5" text-anchor="middle" font-size="16">' + ic + '</text></svg>', _objDetIcone: true };
    }
    if (!window.ObjectTypes) return;
    const atual = ObjectTypes.get(tipo) || {};
    /* [225ª] janela de propriedades com tudo DUPLICADO (Modelo + seção do tipo duas vezes) nos tipos registrados 2× (antes e depois do
       InfraTipos, ex.: viga-parapeito/viga-calha/abóbada/cúpula): o 2º registro encadeava o painel do 1º. Agora encadeia só o painel
       ORIGINAL do tipo (de antes de qualquer registro do ObjDet). */
    const antigo = atual._objDet ? (atual._baseObjDet || {}) : atual;
    ObjectTypes.register(tipo, Object.assign({}, atual, {
      _objDet: true, _baseObjDet: antigo,
      malhaPropria: () => true,
      matchesMesh3D: (o) => o.tipo === tipo,
      buildMesh3D: (engine, obj, perfil, baseY, wf, cw) => construir(engine, obj, perfil || {}, baseY, wf, cw),
      aplicarMaterial,
      panelHtml: (obj, ctx) => painelHtml(obj) + (antigo.panelHtml ? (antigo.panelHtml(obj, ctx) || '') : ''),
      wirePanel: (panel, obj, ctx, salvar) => { wirePainel(panel, obj, ctx, salvar); if (antigo.wirePanel) antigo.wirePanel(panel, obj, ctx, salvar); },
    }));
  }

  /** [187ª] Pegada com vão (ex.: mesa em L): o vão não é "superfície" — o empilhamento automático e o clique ignoram essa parte.
   *  O modelo informa vazio(lx, lz, W, D) em coordenadas locais (x = largura, z = profundidade). */
  function ganchoPegada() {
    const M = window.Mapping; if (!M || M._odPegada || !M.pointInObjectFootprint || !M._findTopObjectAt) return; M._odPegada = true;
    const modeloVazio = (o) => { const d = o && REG[o.tipo]; const m = d && d.modelos[modeloDe(o)]; return m && m.vazio ? m : null; };
    const pin = M.pointInObjectFootprint.bind(M);
    M.pointInObjectFootprint = function (o, x, y) {
      const r = pin(o, x, y); if (!r) return r; const m = modeloVazio(o); if (!m) return r;
      const a = o.angulo || 0, cs = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y;
      const lx = dx * cs - dy * sn;   /* [272ª] lado do L trocado: o vão também */
      return !m.vazio(m.ladoL && o.ladoL === 'espelhado' ? -lx : lx, dx * sn + dy * cs, +o.largura || m.w, +o.profundidade || m.d);
    };
    const ft = M._findTopObjectAt.bind(M);
    /* [189ª] peça presa no TETO (luminária pendente, plafon…) ou na PAREDE (arandela, split, quadro…) não é apoio: uma mesa posta embaixo
       do pendente fica no chão, em vez de "subir" para cima da luminária */
    const suspenso = (o) => { const d = o && REG[o.tipo]; const m = d && d.modelos[modeloDe(o)]; return !!(m && (m.pendura || (m.y0 || 0) > 0.5 || d.naoApoio)); };   /* [190ª] naoApoio: pintura de piso (vaga) */
    M._findTopObjectAt = function (map, x, y, ex, novo) {
      const objs = (map && map.objects) || []; if (objs.some(suspenso)) map = Object.assign({}, map, { objects: objs.filter((o) => !suspenso(o)) });
      const b = ft(map, x, y, ex, novo); if (!b || !modeloVazio(b) || M.pointInObjectFootprint(b, x, y)) return b;
      return ft(Object.assign({}, map, { objects: (map.objects || []).filter((o) => o !== b) }), x, y, ex, novo);   /* o centro caiu no vão: procura apoio sem este objeto */
    };
  }
  ganchoPegada(); document.addEventListener('DOMContentLoaded', ganchoPegada);
  /** [317ª] "certifique-se de que os nomes e grupo de objetos estejam de acordo com os modelos que geram": um objeto do catálogo com medidas
   *  próprias (de um modelo que não é o padrão, ex.: estádio com torres 266 × 230 m) e sem `forma` gravada perdia as medidas ao abrir o mapa —
   *  a forma padrão do tipo (as do modelo PADRÃO) era escrita por cima. Agora a forma vira 'retangulo' mas as medidas do objeto ficam. */
  function ganchoForma() {
    const M = window.Mapping; if (!M || M._odForma317 || !M.applyDefaultShapeToObject) return; M._odForma317 = true;
    const ad = M.applyDefaultShapeToObject.bind(M);
    M.applyDefaultShapeToObject = function (o) {
      if (o && REG[o.tipo] && !o.forma && +o.largura > 0 && +o.profundidade > 0) { const l = o.largura, p = o.profundidade, h = o.altura; ad(o); o.largura = l; o.profundidade = p; if (h != null) o.altura = h; return; }
      return ad(o);
    };
  }
  ganchoForma(); document.addEventListener('DOMContentLoaded', ganchoForma);

  /** [273ª] "Na vitrine, deve ser possível colocar objetos nas prateleiras": APOIOS INTERNOS. Um modelo pode informar apoios(obj) →
   *  [{ k, rotulo, y, x0, x1, z0, z1 }] (superfícies de dentro, em coordenadas locais: x = largura, z = profundidade, y = altura da face de
   *  cima). Um objeto posto sobre ele (empilhamento automático do 2D, ou mudado de lugar) pousa no apoio escolhido em obj.apoioNivel (padrão:
   *  o primeiro da lista — na vitrine, o fundo da exposição) em vez de no topo; 'topo' volta ao comportamento de sempre. No painel do objeto
   *  apoiado aparece "Apoiado em" com as opções que ficam sob o centro dele. */
  const modeloApoios = (o) => { const d = o && REG[o.tipo]; const m = d && d.modelos[modeloDe(o)]; return m && typeof m.apoios === 'function' ? m : null; };
  function apoiosSob(base, x, y) {
    const m = modeloApoios(base); if (!m) return [];
    const a = base.angulo || 0, cs = Math.cos(-a), sn = Math.sin(-a), dx = x - base.x, dy = y - base.y, lx = dx * cs - dy * sn, lz = dx * sn + dy * cs;
    let l = []; try { l = m.apoios(base) || []; } catch (e) { l = []; }
    return l.filter((q) => lx >= q.x0 - 1e-3 && lx <= q.x1 + 1e-3 && lz >= q.z0 - 1e-3 && lz <= q.z1 + 1e-3);
  }
  function alturaApoio(base, obj, x, y) {
    const l = apoiosSob(base, x, y); if (!l.length || !obj || obj.apoioNivel === 'topo') return null;
    const q = (obj.apoioNivel && l.find((z) => z.k === obj.apoioNivel)) || l[0];
    return (base.elevacao || 0) + (window.Mapping && Mapping.y0Efetivo ? Mapping.y0Efetivo(base) : 0) + q.y;
  }
  function ganchoApoios() {
    const M = window.Mapping; if (!M || M._odApoios || !M._findTopObjectAt || !M.objectTopHeight) return; M._odApoios = true;
    let ult = null; const ft = M._findTopObjectAt.bind(M), th = M.objectTopHeight.bind(M);
    M._findTopObjectAt = function (map, x, y, ex, novo) {
      const b = ft(map, x, y, ex, novo);
      ult = b && modeloApoios(b) ? { base: b, obj: novo || ((map && map.objects) || []).find((o) => o.id === ex) || null, x, y } : null;
      if (ult) Promise.resolve().then(() => { ult = null; });   /* vale só para o objectTopHeight(base) logo em seguida (mesma chamada) */
      return b;
    };
    M.objectTopHeight = function (o) { const u = ult; if (u && u.base === o) { ult = null; const h = alturaApoio(o, u.obj, u.x, u.y); if (h != null) return h; } return th(o); };
  }
  ganchoApoios(); document.addEventListener('DOMContentLoaded', ganchoApoios);
  /** painel do objeto apoiado: "Apoiado em" (só quando há um objeto com apoios internos sob o centro dele) */
  function baseComApoios(map, obj) {
    if (!map || !obj) return null; let best = null;
    (map.objects || []).forEach((o) => { if (o.id === obj.id || (o.piso || 0) !== (obj.piso || 0) || !modeloApoios(o)) return; if (apoiosSob(o, obj.x, obj.y).length) best = o; });
    return best;
  }
  function apoioPainelHtml(map, obj) {
    const b = baseComApoios(map, obj); if (!b) return '';
    const l = apoiosSob(b, obj.x, obj.y), at = obj.apoioNivel || (l[0] && l[0].k), esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    return '<label class="map-panel-field" title="[273ª] Superfície de dentro de ' + esc(b.nome || b.tipo) + ' onde este objeto fica (fundo ou prateleira); Topo = em cima dele"><span>Apoiado em</span><select id="obj-apoio-nivel">'
      + l.map((q) => '<option value="' + esc(q.k) + '"' + (q.k === at ? ' selected' : '') + '>' + esc(q.rotulo) + ' — ' + (q.y * 100).toFixed(1).replace('.', ',') + ' cm</option>').join('')
      + '<option value="topo"' + (obj.apoioNivel === 'topo' ? ' selected' : '') + '>Topo (em cima)</option></select></label>';
  }
  function apoioLigarPainel(panel, map, obj, salvarCampo) {
    const sel = panel && panel.querySelector('#obj-apoio-nivel'); if (!sel) return;
    sel.addEventListener('change', () => {
      const b = baseComApoios(map, obj); if (!b) return; const k = sel.value, o2 = Object.assign({}, obj, { apoioNivel: k });
      const h = k === 'topo' ? (window.Mapping ? Mapping.objectTopHeight(b) : null) : alturaApoio(b, o2, obj.x, obj.y);
      salvarCampo(h != null ? { apoioNivel: k, elevacao: h, semY0: true, _elevAuto: true } : { apoioNivel: k });
    });
  }

  /** [188ª] Altura de instalação pelo modelo: objeto novo sem elevação informada nasce na altura do seu modelo (quadro a 1,40 m,
   *  split a 2,20 m, ventilador de teto junto ao teto…); objeto de chão fica no chão. Trocar o modelo no painel ajusta de novo. */
  function ganchoAltura() {
    const M = window.Mapping; if (!M || !M.addObject || M._odAltura) return; M._odAltura = true;
    const ao = M.addObject.bind(M);
    M.addObject = function (map, x, y, tipo, extra) {
      const o = ao(map, x, y, tipo, extra);
      try {
        const d = o && REG[o.tipo]; if (!d) return o;
        const m = d.modelos[modeloDe(o)];
        if (m && extra && extra.modelo) { o.largura = +extra.largura || m.w; o.profundidade = +extra.profundidade || m.d; o.altura = +extra.altura || m.h; }   /* criado já com um modelo (código/importação): medidas do modelo, não as do padrão do tipo */
        if (extra && typeof extra.elevacao === 'number') return o;
        if (d.elevTipo != null && o.elevacao === d.elevTipo) o._odElevPadrao = true;   /* [189ª] elevação "de fábrica" que o Mapping dá ao tipo (luminária = 3 m): o modelo decide (arandela, abajur de chão…) */
        if (m && (m.y0 || o._odElevPadrao) && !(+o.elevacao > 0.01 && !o._odElevPadrao)) { o.elevacao = m.y0 || 0; o.semY0 = true; o._odElevPadrao = true; }
        if (d.semEmpilhar && o._elevAuto && m) { o.elevacao = m.y0 || 0; o.semY0 = true; o._odElevPadrao = true; delete o._elevAuto; }   /* [190ª] haste da cancela, botoeira, viga…: altura de instalação, não "em cima" do vizinho */
        if (d.elevTipo != null && o._odElevPadrao && m && !m.pendura && !(m.y0 > 0)) {   /* [189ª] luminária de chão/abajur: empilha sozinha (abajur posto no criado-mudo fica em cima dele) */
          const base = M._findTopObjectAt(map, o.x, o.y, o.id, o); if (base) { o.elevacao = M.objectTopHeight(base); o._elevAuto = true; }
        }
      } catch (e) { /* ignora */ }
      return o;
    };
  }
  ganchoAltura(); document.addEventListener('DOMContentLoaded', ganchoAltura);

  /** [188ª] Peças que giram (pás de ventilador…): lista por motor, girada a cada quadro pelo loop do 3D (EnvironmentTimeSystem.porQuadro).
   *  Para quando o objeto tem `ligado === false` (painel) ou sai da cena. */
  function registrarGiro(engine, grupo) { if (!engine._odGiro) engine._odGiro = new Set(); engine._odGiro.add(grupo); }
  function ganchoAnimacao() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._odGiro) return; E._odGiro = true;
    E.porQuadro.push((dt, view, eng) => {
      if (!eng || !eng._odGiro || !eng._odGiro.size) return;
      eng._odGiro.forEach((g) => {
        let p = g; while (p && p !== eng._group && p.parent) p = p.parent; if (p !== eng._group) { eng._odGiro.delete(g); return; }
        const o = g.userData.odObj, gi = g.userData.odGira; if (o && o.ligado === false) return;
        g.rotation[gi.eixo || 'y'] += (gi.vel || 6) * (o && o.velocidade != null ? Math.max(0, +o.velocidade) : 1) * Math.min(dt || 0.016, 0.05);   /* [250ª] velocidade (variador do ventilador) */
      });
    });
  }
  ganchoAnimacao(); document.addEventListener('DOMContentLoaded', ganchoAnimacao);

  /** [282ª] Rotação atual de cada parte giratória nomeada do objeto no 3D → { nome: ângulo desde a pose de partida } (null se não está no 3D). */
  function capturarGiros(obj) {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._group || !obj) return null; let out = null;
    eng._group.children.forEach((r) => { if (!r.userData || r.userData.odObjId !== obj.id) return; r.traverse((x) => { const k = x.userData && x.userData.giro282; if (!k) return; const a = x.rotation[x.userData.giroEixo282 || 'y'] - (x.userData.giroBase282 || 0); (out = out || {})[k] = Math.round((((a % TAU) + TAU) % TAU) * 1e5) / 1e5; }); });
    return out;
  }
  window.ObjDet = { Proto353, texMetro, uvMetros, anisoMax, K_VIVO, chaveViva, capturarGiros, tuboDobradoGeo, apoiosSob, alturaApoio, apoioPainelHtml, apoioLigarPainel, semCantosGlobal, prismaArred, poseAberta, aplicarPose, registrar, REG, medidaModelo, kit, Pecas, juntar, caixaArred, retArred, canvasTex, modeloDe, medidas, TAU, arredDe, ARRED_TIPOS,
    /** Textura de canvas compartilhada (rótulos, telas, teclas…). */
    tex: canvasTex,
    corPropria,   /* [296ª] "materiais, texturas e cores [...] organizado quanto a todos os objetos": a biblioteca de materiais usa a mesma regra de cor escolhida × cor do catálogo */
    tipos: () => Object.keys(REG),
  };
})();
