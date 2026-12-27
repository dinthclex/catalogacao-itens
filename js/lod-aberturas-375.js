/* =====================================================================================================================
 * js/lod-aberturas-375.js — [375ª C] NÍVEL DE DETALHE EM PORTAS, JANELAS E NO QUE NÃO PASSA PELO CATÁLOGO (window.LodAberturas375)
 *
 * Pedido (verbatim): "Todos os objetos devem ser modificados ao mudar de nível na lista da seção '📉 Nível de detalhe dos objetos (LOD)'. Fiz um
 * teste, coloquei para o nível mais baixo de detalhamento, tanto a porta quanto a janela. porém, não mudaram de nível de detalhe em nenhum
 * momento. Verifique o que está acontecendo, aplique a correção e informe-me o que houve."
 *
 * CAUSA: a lista do LOD (351ª) só trocava a montagem dos objetos do catálogo (map.objects, por ObjectTypes.tryBuildMesh3D). Portas e janelas
 * ficam em map.portas / map.janelas e são montadas por outro caminho (Engine3D._buildDoorOrWindowMesh, com uma dezena de módulos em volta);
 * ninguém consultava o nível ali, e mudar a barra só refazia map.objects. O mesmo valia para objetos montados direto pelo motor (sem classe).
 *
 * O QUE FAZ: depois de a porta/janela (ou o objeto) ficar pronta, as malhas dela são trocadas por UMA malha simplificada por PARTE QUE SE MOVE
 * (folha 1, folha 2, marco…), filha do mesmo nó — a porta continua abrindo, o clique continua funcionando. Os vidros ficam como são.
 *   Peças simples / Leve / Médio / Silhueta: simplificador (meshoptimizer) com a fração do nível; Blocos: as peças maiores como caixas;
 *   Caixa: a folha vira uma caixa (o marco vira as 2–3 caixas dele, para não tapar o vão). As originais ficam guardadas e voltam em "Original".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.LodAberturas375) return;
  const est = { feitos: 0, triAntes: 0, triDepois: 0, malhasAntes: 0, malhasDepois: 0 };
  const L351 = () => window.LOD351;
  const nivel = (tipo) => (L351() ? L351().nivelDe({ tipo }) : 0);
  /** nível da porta/janela: vale o do modelo (se estiver na lista) ou o de "porta"/"janela" */
  function nivelAbertura(el, kind) { const v = el && el.tipo && el.tipo !== kind ? nivel(String(el.tipo)) : 0; return v > 0.001 ? v : nivel(kind); }
  const principal = (eng) => !!(eng && window.View3D && View3D._engine === eng && !eng._lod351Falso);
  const vidro = (m) => { const k = Array.isArray(m.material) ? m.material[0] : m.material; return !k || k.visible === false || k.isShaderMaterial || (k.transparent && ((k.opacity == null ? 1 : k.opacity) < 0.35 || (k.isMeshBasicMaterial && k.map) /* [377ª] a vidraça é uma textura quase toda transparente com opacidade 1: entrava na malha simplificada e virava uma placa cinza */)) || (k.isMeshPhysicalMaterial && k.transmission > 0.05); };

  function moveis(rt, topos) {
    const S = new Set(), vis = (v, d) => { if (!v || d > 3) return; if (v.isObject3D) { S.add(v); return; } if (Array.isArray(v)) { v.forEach((x) => vis(x, d + 1)); return; } if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) Object.keys(v).forEach((k) => vis(v[k], d + 1)); };
    vis(rt, 0); return S;
  }
  /** o marco é um "U" (uma peça só em volta do vão): a caixa dele taparia a porta aberta. Cada barra — esquerda, direita, cima, baixo — vira a sua caixa; o que fica no meio (painel fixo) segue à parte */
  function marco(T, L, tri, n) {
    const P = tri.pos, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < a[k]) a[k] = P[i]; if (P[i] > b[k]) b[k] = P[i]; }
    const w = b[0] - a[0] >= b[2] - a[2] ? 0 : 2, W = b[w] - a[w], H = b[1] - a[1]; if (W < 0.35 || H < 0.35) return L.blocos(T, tri, n).geo;
    const e = Math.min(0.2, W * 0.2), G = [[], [], [], [], []];
    for (let t = 0; t < P.length; t += 9) { const x = [P[t + w], P[t + 3 + w], P[t + 6 + w]], y = [P[t + 1], P[t + 4], P[t + 7]]; G[x.every((q) => q <= a[w] + e) ? 0 : x.every((q) => q >= b[w] - e) ? 1 : y.every((q) => q >= b[1] - 0.2) ? 2 : y.every((q) => q <= a[1] + 0.2) ? 3 : 4].push(t); }
    const partes = []; G.forEach((g, k) => { if (!g.length) return; const p = new Float32Array(g.length * 9), c = new Float32Array(g.length * 9); g.forEach((t, i) => { p.set(P.subarray(t, t + 9), i * 9); c.set(tri.cor.subarray(t, t + 9), i * 9); }); const q = L.blocos(T, { pos: p, cor: c }, k === 4 ? n : 1).geo; if (q) partes.push(q); });
    if (!partes.length) return null; const R = new T.BufferGeometry(); Object.keys(partes[0].attributes).forEach((nome) => { const A = partes.map((q) => q.attributes[nome]), F = new Float32Array(A.reduce((s, x) => s + x.array.length, 0)); let o = 0; A.forEach((x) => { F.set(x.array, o); o += x.array.length; }); R.setAttribute(nome, new T.BufferAttribute(F, A[0].itemSize, A[0].normalized)); });
    partes.forEach((q) => q.dispose()); R.computeBoundingSphere(); return R;
  }
  /* [377ª] "Coloque o objeto janela na lista, tentei abrir a vidraça da janela 19, porém, não foi possível."
     CAUSA: a malha simplificada juntava tudo o que estava na folha (e as traves do marco) numa malha nova, sem as marcas que dizem qual peça é qual
     (folha333, trave376, parte…). A mira achava a janela, mas não a vidraça: E abria sempre as venezianas. Agora cada peça com função vira a SUA malha
     simplificada, no mesmo nó, com as mesmas marcas; e o que gira ou corre dentro da folha (traves, maçaneta, trinco) continua se mexendo. */
  const FN = ['folha333', 'trave376', 'trava377', 'folhaPorta334', 'folhaMetal', 'basculante', 'parte', 'peca317', 'pcParte', 'parte366', 'peca366', 'iPonto', 'rackParte', 'impParte', 'livrosEstante', 'expoRele', 'kitRede', 'ferrolho', 'ferrolho375', 'odMovel', 'odGira', 'odOsc', 'odSobe', 'odCarro', 'axis'];
  const ids377 = new WeakMap(); let nId377 = 0; const txt377 = (v) => { if (v && typeof v === 'object') { let i = ids377.get(v); if (!i) ids377.set(v, (i = ++nId377)); return '#' + i; } return String(v); };
  const marcas = (n) => { const u = n.userData; let s = ''; if (u) for (const k of FN) if (u[k] != null && u[k] !== false) s += k + '=' + txt377(u[k]) + ';'; return s; };
  /** dono da malha dentro de R: o nó mais próximo com função (ou que se mexe); null = o próprio R */
  function dono(m, R) { const mR = marcas(R); for (let p = m; p && p !== R; p = p.parent) { const s = marcas(p); if (s && s !== mR) return { no: p === m ? m.parent : p, s, m }; } return { no: R, s: '', m }; }
  /** simplifica no lugar um conjunto de nós de topo; `mov` = nós que se mexem sozinhos */
  function noLugar(eng, topos, mov, v, pick, objeto) {
    const T = eng.THREE, L = L351(); if (!T || !L) return 0;
    const raizes = new Set(topos); mov.forEach((m) => { let p = m; while (p) { if (raizes.has(p) || topos.indexOf(p) >= 0) { raizes.add(m); break; } p = p.parent; } });
    let feitas = 0;
    raizes.forEach((R) => {
      const ms = [], outros = [];
      (function anda(n) { if (n !== R && raizes.has(n)) { outros.push([n, n.visible]); return; } if (n.isLight || n.isSprite) return; if (n.isMesh && n.visible !== false && !n.isInstancedMesh && !n.isSkinnedMesh && n.geometry && n.geometry.attributes && n.geometry.attributes.position && !n.userData.lod375 && !vidro(n)) ms.push(n); n.children.forEach(anda); })(R);
      if (!ms.length) return;
      /* [377ª] uma malha por peça com função */
      const G377 = new Map(); ms.forEach((m) => { const d = dono(m, R), k = d.no.uuid + '|' + d.s; let g = G377.get(k); if (!g) G377.set(k, (g = { no: d.no, s: d.s, ms: [] })); g.ms.push(m); });
      const comVidro = (() => { let v2 = false; R.traverse((n) => { if (!v2 && n.isMesh && n.visible !== false && vidro(n)) v2 = true; }); return v2; })();
      G377.forEach((g) => { feitas += juntar(eng, T, L, g.no, g.ms, topos, mov, v, pick, !g.s && comVidro, objeto); });
    });
    if (feitas) est.feitos++;
    return feitas;
  }
  /** as malhas `ms` viram uma só, filha de `R`, com as marcas da peça; devolve 1 se trocou */
  function juntar(eng, T, L, R, ms, topos, mov, v, pick, comVidro, objeto) {
    let triA = 0; ms.forEach((m) => { triA += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    if (triA <= 12 && ms.length === 1) return 0;   /* já é uma caixa */
    R.updateWorldMatrix(true, false); R.updateMatrixWorld(true);
    /* triângulos das malhas escolhidas no espaço de R (as outras ficam fora: um contêiner falso só com elas) */
    const falso = { matrixWorld: R.matrixWorld, traverse: (f) => ms.forEach(f) };
    let tri; try { tri = L.triangulos(T, falso); } catch (e) { return 0; } if (!tri.pos.length) return 0;
    const movel = mov.has(R) || !!marcas(ms[0]), quadro = !objeto && (!movel || comVidro);   /* [378ª] as barras em volta são para o marco de porta e janela: num gabinete de computador viravam uma moldura oca, sem as laterais */   /* folha com vidro: barras em volta (uma caixa só taparia a vidraça) */
    const mesh = new T.Mesh(new T.BufferGeometry(), L.matVC(T)); mesh.castShadow = ms.some((m) => m.castShadow); mesh.receiveShadow = ms.some((m) => m.receiveShadow);
    const u0 = ms[0].userData || {}; FN.forEach((k) => { if (u0[k] != null && u0[k] !== false && !/^od[A-Z]/.test(k)) mesh.userData[k] = u0[k]; });
    mesh.name = 'lod375'; mesh.userData.lod375 = true; if (pick) mesh.userData.pick = u0.pick || pick;
    const pronto = (g) => { if (!g) return false; mesh.geometry = g; est.triDepois += g.attributes.position.count / 3; return true; };
    if (v >= 0.7) { const n = v >= 0.9 ? (movel ? 1 : 4) : L.blocosDe(v); const g = quadro ? marco(T, L, tri, n) : L.blocos(T, tri, n).geo; if (!pronto(g)) return 0; }
    else {
      const B = { geo: quadro ? marco(T, L, tri, 6) : L.blocos(T, tri, 6).geo }; if (!pronto(B.geo)) return 0; est.triDepois -= B.geo.attributes.position.count / 3;
      const f = v < 0.12 ? 0.6 : L.razaoDe(v);
      L.malhaReduzida(T, tri, f, v).then((g) => { if (g && mesh.parent) { const a = mesh.geometry; pronto(g); a.dispose(); } }).catch(() => { /* fica com os blocos */ });
    }
    ms.forEach((m) => { m.userData.lod375Fora = true; m.visible = false; });
    R.add(mesh); mesh.updateMatrixWorld(true); if (eng._pickMeshes && mesh.userData.pick) eng._pickMeshes.push(mesh);
    est.triAntes += triA; est.malhasAntes += ms.length; est.malhasDepois++; return 1;
  }

  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !L351()) return false; if (E.prototype._lod375) return true; E.prototype._lod375 = true;
    /* por fora de todos os módulos de portas e janelas (este arquivo é carregado depois deles) */
    const embrulhar = () => {
      const b0 = E.prototype._buildDoorOrWindowMesh; if (b0._lod375) return;
      const f = function (el, kind, mapData) {
        const antes = this._group ? this._group.children.length : 0, r = b0.apply(this, arguments);
        try {
          if (el && principal(this) && this.mode !== 'wireframe' && L351().ativo()) {
            const v = nivelAbertura(el, kind); if (v > 0.001) { const topos = this._group.children.slice(antes).filter((n) => !(n.userData && n.userData.assadorRaiz)); const jf = this._jf333 && this._jf333.get(el.id), rt = [this._doorRuntime && this._doorRuntime.get(el.id), jf ? jf.folhas.map((f) => f.grupo) : null]; if (topos.length) noLugar(this, topos, moveis(rt, topos), v, { id: el.id, type: kind, ref: el }); }
          }
        } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[375ª] LOD da porta/janela', e); } }
        return r;
      };
      f._lod375 = true; E.prototype._buildDoorOrWindowMesh = f;
    };
    embrulhar(); let n = 0; const iv = setInterval(() => { embrulhar(); if (++n > 20) clearInterval(iv); }, 500);   /* módulos que embrulham com atraso: este fica sempre por fora */
    return true;
  }
  /* o que está na lista mas não tem classe no catálogo (montado direto pelo motor): simplificado depois de montado */
  function varrer() {
    const V = window.View3D, eng = V && V._engine, L = L351(); if (!eng || !eng._ready || !eng._group || !L || !L.ativo() || eng.mode === 'wireframe') return;
    const fs = eng._group.children, fim = performance.now() + 4;
    for (let i = varrer.i || 0; i < fs.length; i++) {
      const g = fs[i], u = g.userData; if (performance.now() > fim) { varrer.i = i; if (!varrer.t) varrer.t = setTimeout(() => { varrer.t = 0; try { varrer(); } catch (e) { /* ignora */ } }, 90); return; }   /* [378ª] ainda há o que simplificar: continua logo (era 4 ms a cada 0,7 s — num prédio com 80 computadores a troca durava 1 minuto, e cada troca refazia a célula assada) */
      if (!u || u.lod375 || u.lod351 || u.assadorRaiz || u.lod375v !== undefined) continue;
      if (u.fusaoGrupo) { u.lod375v = 0; continue; }   /* [379ª] objetos fundidos (js/fusao-objetos.js): o grupo responde pelo 1º membro, e simplificar "o objeto" deixava só as maiores caixas do conjunto — dos 16 computadores de uma sala sobravam 1 ou 4 depois de a cena ser refeita */
      const pk = u.pick || (g.children[0] && g.children[0].userData && g.children[0].userData.pick), o = pk && pk.type === 'object' ? pk.ref : null; if (!o) continue;
      if (L.gabineteEmUso375 && L.gabineteEmUso375(o)) continue;   /* [375ª J] gabinete aberto ou em uso: precisa das peças de verdade */
      const v = L.nivelDe(o); u.lod375v = v; if (u.gs365 && !(L.explicito378 && L.explicito378(o))) continue;   /* [378ª] o gabinete já é leve (poucas centenas de triângulos, com a foto de cada face): só vira caixa se a pessoa pedir na lista */
      if (v < minimo(eng) || L.LEVES.has(o.id) || L.DET.has(o.id)) continue;
      if (eng._foraDoDesenho && eng._foraDoDesenho(g)) { u.lod375v = undefined; continue; }
      try { noLugar(eng, [g], new Set(), v, pk, true); } catch (e) { /* ignora */ }
    }
    varrer.i = 0;
  }
  /** [378ª] a partir de que nível simplificar no lugar. Com a célula única cada peça já tem os níveis de detalhe pela distância (e fica inteira de perto): trocar as
   *  malhas de 80 computadores por versões leves custava 1 minuto de trabalho em segundo plano e refazia a célula a cada troca — só silhueta, blocos e caixa valem a pena. */
  const minimo = (eng) => (window.CelulaUnica378 && CelulaUnica378.ativa(eng) ? 0.6 : 0.12);
  /** [378ª] este objeto ainda vai ser simplificado no lugar? (a célula única espera para fundi-lo já simplificado) */
  function falta(g) {
    const L = L351(), u = g.userData; if (!L || !L.ativo() || !u || u.lod375 || u.lod351 || u.fusaoGrupo || u.lod375v !== undefined) return false; const pk = u.pick || (g.children[0] && g.children[0].userData && g.children[0].userData.pick), o = pk && pk.type === 'object' ? pk.ref : null; if (!o || (L.gabineteEmUso375 && L.gabineteEmUso375(o)) || (u.gs365 && !(L.explicito378 && L.explicito378(o)))) return false;
    return L.nivelDe(o) >= minimo(window.View3D && View3D._engine) && !L.LEVES.has(o.id) && !L.DET.has(o.id);
  }
  function refazer() {
    const V = window.View3D, eng = V && V._engine, M = eng && eng.mapData; if (!eng || !eng._ready || !M) return;
    const L = [].concat(M.portas || [], M.janelas || []), sig = L.map((d) => 0).length; void sig; let i = 0;
    const lote = () => { const t = performance.now(); while (i < L.length && performance.now() - t < 12) { try { if (eng._doorRuntime && eng._doorRuntime.has(L[i].id) || eng.pickables.some((p) => p.ref === L[i])) eng.rebuildObjectIncremental(L[i]); } catch (e) { /* ignora */ } i++; } if (i < L.length) setTimeout(lote, 16); };
    lote();
  }
  /** só refaz as portas e janelas quando o nível DELAS mudou */
  let sigUlt = null;
  function vigiar() { const L = L351(); if (!L) return; const c = window.GraphicsOptimizationConfig ? GraphicsOptimizationConfig.get() : {}; const V = window.View3D, M = V && V._engine && V._engine.mapData; const tipos = new Set(['porta', 'janela']); if (M) [].concat(M.portas || [], M.janelas || []).forEach((d) => d && d.tipo && tipos.add(d.tipo)); void c; const s = [...tipos].map((t) => [t, nivelAbertura({ tipo: t }, 'porta')]).filter((x) => x[1] > 0.001).sort().join('|'); if (sigUlt !== null && sigUlt !== s) { sigUlt = s; refazerJa(); } sigUlt = s; }
  const refazerJa = refazer;
  let nT = 0; const iv = setInterval(() => { if (instalar() || ++nT > 200) clearInterval(iv); }, 200); instalar();
  setInterval(() => { try { vigiar(); varrer(); } catch (e) { /* ignora */ } }, 700);
  window.LodAberturas375 = { est, falta, nivelAbertura, noLugar, refazer: vigiar, refazerTudo: refazer };
})();
