/* =====================================================================================================================
 * js/residencia-chunks.js — [242ª rodada, 14/10/2026] HLOD DOS CHUNKS DISTANTES (paredes, portas, janelas, objetos grandes), POOL DE LUZES
 *   E RAÍZES ESTÁTICAS — window.Residencia.
 *
 * Pedido: "Pesquise algum jeito para que, mesmo tendo milhares de objetos na cena, só os dos chunks ativos e com mais a restrição de
 * quantidade de objetos limite por quadro possa ocorrer." (o mapa assado do IF — 401 peças de estrutura — roda a 60 fps; o campus inteiro,
 * 23.424 objetos, não).
 *
 * MEDIDO (campus, câmera fora, distância de renderização 150 m): das 1.754 chamadas de desenho, 1.348 eram portas (440 "padrão", ~8 nós
 * cada) e janelas (456 "vidro de correr", ~5 nós cada) — os prédios inteiros com cada folha, batente e vidro desenhados um a um.
 *
 * O QUE FAZ (a parte do motor está em Engine3D._corteSetores/_modoBloco):
 *   • chunks ATIVOS = células a até "Raio dos chunks ativos" da câmera: tudo delas é desenhado (até o "Limite de objetos por quadro");
 *   • fora desse raio (mas dentro da distância de renderização e do frustum) só ficam os objetos GRANDES, as paredes e a estrutura assada —
 *     e as portas/janelas da célula viram UMA malha por material (HLOD, "hierarchical level of detail", como as camadas de HLOD do World
 *     Partition da Unreal), montada aqui em segundo plano (≤ 4 ms por quadro) com a mesma fusão do Assador (js/assador.js, _fusao).
 *     Enquanto a malha fundida de uma célula não fica pronta, os originais continuam aparecendo (nunca há buraco).
 *   • chegou perto: a malha fundida some e os originais voltam (clique, abrir porta, scripts — tudo como sempre).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const R = { estat: { celulas: 0, prontas: 0, fila: 0, malhas: 0, pecas: 0, ficam: 0, ms: 0, msTotal: 0 }, ORC_MS: 4 };

  function raiz(eng) {
    let r = eng._hlod;
    if (r && r.parent === eng._group) return r;
    if (eng._hlodCache) eng._hlodCache.forEach((pr) => descartarProxy(pr));
    const T = eng.THREE; r = new T.Group(); r.name = 'hlodRaiz'; r.userData = { semPick: true, semOrcamento: true, assadorRaiz: true, hlodRaiz: true };
    eng._group.add(r); eng._hlod = r; eng._hlodCache = new Map(); eng._hlodFila = []; return r;
  }
  function descartarProxy(pr) { if (!pr) return; (pr.malhas || []).forEach((m) => { if (m.parent) m.parent.remove(m); try { m.geometry.dispose(); } catch (e) { /* ignora */ } }); pr.malhas = []; pr.pronto = false; }

  /** portas/janelas (nós de topo) da célula e a assinatura delas (muda quando entra/sai uma peça) */
  function detsDe(ce) {
    if (ce._dets) return ce._dets; const L = []; let h = 7;
    const vistos = new Set();
    ce.blocos.forEach((b) => {
      b.nosDet.forEach((n) => { if (vistos.has(n)) return; vistos.add(n); L.push(n); h = (h * 31 + n.id) % 1000000007; });
      b.grandes.forEach((c) => { const t = c.topoGrupo; if (!t || vistos.has(t)) return; vistos.add(t); t.userData.hlItem = true; L.push(t); h = (h * 31 + t.id) % 1000000007; });   /* objetos grandes (pisos, lajes, tubos…) também */
    });
    ce._dets = L; ce._sig = L.length + ':' + h; return L;
  }
  const montando = (eng) => (eng._ss && eng._ss.usar && eng._ss.fila && eng._ss.fila.length) || (window.SpatialOcclusionVolumeEngine && SpatialOcclusionVolumeEngine._fila && SpatialOcclusionVolumeEngine._fila.length);

  /** Chamado por _corteSetores a cada quadro: liga/desliga as malhas fundidas e avança a fila de montagem. */
  R.quadro = function (eng, G, rd, camera) {
    const RC = G.RC; if (!eng._group) return null;
    if (!RC.hlod || !RC.ativo || !window.Assador || !Assador._fusao) { if (eng._hlodCache) eng._hlodCache.forEach((pr) => pr.malhas.forEach((m) => { m.visible = false; })); return null; }
    raiz(eng); const cache = eng._hlodCache, fila = eng._hlodFila;
    let prontas = 0, nm = 0, longe = 0;
    for (let i = 0; i < G.cels.length; i++) {
      const ce = G.cels[i], dets = detsDe(ce); if (!dets.length) { ce.proxy = null; continue; }
      let pr = cache.get(ce.k);
      /* entrou/saiu peça na célula (o cenário ainda chegando em lotes, objeto novo/apagado): a malha fundida atual continua valendo para as
         peças que ela já tem (as novas aparecem pelos originais) e a célula é refeita em segundo plano; a troca é feita de uma vez */
      const velho = !!(pr && pr.sig !== ce._sig);
      ce.proxy = pr || null;
      /* célula NOVA (a grade é refeita quando a cena muda) com malha fundida já pronta: os blocos que já entraram como distantes ainda não
         sabiam dela — reaplica para as portas/janelas originais saírem */
      if (pr && pr.pronto && ce._aplicado !== pr) { ce._aplicado = pr; ce.blocos.forEach((b) => { if (b.modo === 1) eng._modoBloco(b, 1); }); }
      const ehLonge = !ce.perto && ce.blocos.some((b) => b.modo === 1);
      if (ehLonge) longe++;
      if (pr && pr.pronto) { prontas++; nm += pr.malhas.length; const v = ehLonge; for (let j = 0; j < pr.malhas.length; j++) pr.malhas[j].visible = v; }
      if ((!pr || !pr.pronto || velho) && ehLonge && !fila.some((j) => j.k === ce.k && j.sig === ce._sig)) fila.push({ k: ce.k, sig: ce._sig, dets: dets.slice(), i: 0, baldes: new Map(), fica: new Set(), membros: new Set(), pecas: 0, ms: 0 });
    }
    /* montagem em segundo plano: a célula distante mais perto da câmera primeiro; não monta enquanto o cenário ainda chega em lotes */
    if (fila.length && !(montando(eng) && performance.now() - (R._tMont || 0) < 2000)) {
      R._tMont = performance.now();
      { const ob = +(eng._config || {}).hlodOrcamento3D; R.ORC_MS = Number.isFinite(ob) && ob > 0 ? Math.min(50, ob) : 4; }   /* [255ª] Configurações 3D › Montagem do cenário › orçamento do HLOD */
      const porK = new Map(G.cels.map((c) => [c.k, c]));
      const dist = (j) => { const c = porK.get(j.k); if (!c) return 1e9; const b = c.box; const nx = Math.max(b.min.x, Math.min(camera.x, b.max.x)), nz = Math.max(b.min.z, Math.min(camera.z, b.max.z)); return Math.hypot(camera.x - nx, camera.z - nz); };
      fila.sort((a, b) => dist(a) - dist(b));
      const t0 = performance.now();
      while (fila.length && performance.now() - t0 < R.ORC_MS) {
        const job = fila[0], ce = porK.get(job.k);
        if (!ce || ce._sig !== job.sig) { fila.shift(); continue; }   /* a célula mudou enquanto esperava */
        const fim = passo(eng, job, t0);
        if (!fim) break;
        fila.shift();
        const ant = cache.get(job.k), pr = concluir(eng, job); cache.set(job.k, pr); ce.proxy = pr; ce._aplicado = pr;
        ce.blocos.forEach((b) => { if (b.modo === 1) eng._modoBloco(b, 1); });   /* agora as peças originais deste bloco distante podem sair */
        if (ant && ant !== pr) descartarProxy(ant);
        const v = !ce.perto; pr.malhas.forEach((m) => { m.visible = v; });
      }
    }
    let pecas = 0, ficam = 0; cache.forEach((pr) => { pecas += pr.pecas; ficam += pr.fica.size; });
    Object.assign(R.estat, { celulas: G.cels.length, prontas, fila: fila.length, malhas: nm, pecas, ficam, longe });
    return { celulas: G.cels.length, longe, prontas, fila: fila.length, malhas: nm, pecas };
  };

  /** Funde as peças do job até estourar o orçamento do quadro; true = terminou. */
  const mot = (k) => { const M = R.estat.motivos || (R.estat.motivos = {}); M[k] = (M[k] || 0) + 1; };
  function passo(eng, job, t0) {
    const A = Assador._fusao, T = eng.THREE;
    const inv = job.inv || (job.inv = new T.Matrix4().copy(eng._group.matrixWorld).invert());
    while (job.i < job.dets.length) {
      if (performance.now() - t0 > R.ORC_MS && job.i > 0) return false;
      const top = job.dets[job.i++]; const ud = top.userData || {};
      if (!top.parent) continue;
      if (ud.assadorUiFora || ud.asOrc) { job.fica.add(top); continue; }   /* peça assada: quem desenha é o Assador */
      const vivo = ud.vivoCorte != null ? ud.vivoCorte : top.visible; if (!vivo) continue;   /* escondida por outro sistema (andar, fachada…): fica como está */
      const item = !!ud.hlItem;
      const ta = performance.now();
      top.updateMatrixWorld(true);
      let inteiro = true; const partes = [];
      const rec = (n) => {
        if (!inteiro) return;
        if (n.isLight || n.isPoints || n.isLine || n.isSprite) { inteiro = false; mot(n.isLight ? 'luz' : n.isLine ? 'linha' : 'pontos/sprite'); return; }
        if (n !== top && n.visible === false) { if (item && n.isMesh && (Array.isArray(n.material) ? n.material : [n.material]).some(A.desenha)) { inteiro = false; mot('item com folha escondida'); } return; }   /* folha escondida (vidro aberto, LOD, instância…): não entra; num objeto, o original fica */
        if (n.isMesh) {
          if (!A.folhaOk(n)) { const ms = Array.isArray(n.material) ? n.material : [n.material]; if (ms.some(A.desenha)) { inteiro = false; mot(n.isInstancedMesh ? 'instanciada' : 'malha especial'); } }
          else { const rel = new T.Matrix4().multiplyMatrices(inv, n.matrixWorld), r = A.partesDe(n, rel); if (!r.todas) { inteiro = false; mot('material especial'); } else r.out.forEach((p) => partes.push(p)); }
        }
        for (let i = 0; i < n.children.length; i++) rec(n.children[i]);
      };
      rec(top);
      if (!inteiro) { job.fica.add(top); continue; }   /* tem parte que não funde (shader próprio, luz, linha): o original continua sempre */
      partes.forEach((p) => { const ch = A.chaveMat(p.mat); let b = job.baldes.get(ch); if (!b) { b = []; job.baldes.set(ch, b); } b.push(p); });
      job.membros.add(top);
      job.pecas++; job.ms += performance.now() - ta;
    }
    return true;
  }
  function concluir(eng, job) {
    const A = Assador._fusao, T = eng.THREE, rz = raiz(eng), malhas = [], t0 = performance.now();
    job.baldes.forEach((ps, ch) => {
      const vc = A.corPorVertice(ps[0].mat), r = A.mesclar(T, ps, vc), ms = new T.Mesh(r.geo, A.materialDoBalde(ps[0].mat, ch));
      ms.castShadow = ps.some((p) => p.cast); ms.receiveShadow = ps.some((p) => p.rec); ms.name = 'hlodRaiz:' + job.k;
      ms.userData = { hlodRaiz: true, assadorMesh: true, semPick: true, semOrcamento: true, celula: job.k, partes: ps.length };
      ms.matrixAutoUpdate = false; ms.updateMatrix(); ms.visible = false; rz.add(ms); malhas.push(ms);
    });
    const ms = Math.round(job.ms + performance.now() - t0); R.estat.ms = ms; R.estat.msTotal += ms;
    return { k: job.k, sig: job.sig, malhas, fica: job.fica, membros: job.membros, pecas: job.pecas, pronto: true };
  }

  /** Joga fora todas as malhas fundidas (ex.: opção desligada) — os originais voltam no próximo quadro. */
  R.descartarTudo = function (eng) {
    if (!eng || !eng._hlodCache) return; eng._hlodCache.forEach((pr) => descartarProxy(pr)); eng._hlodCache.clear(); eng._hlodFila = [];
    const G = eng._corteBlocos; if (G) G.blocos.forEach((b) => { if (b.cel) b.cel.proxy = null; if (b.modo === 1) eng._modoBloco(b, 1); });
  };

  // ─────────────────────────── pool de luzes pontuais ───────────────────────────
  /* MEDIDO (campus, entrando no prédio 1): 149 shaders compilados — o three.js compila um programa por material para cada NÚMERO de luzes
     da cena; cada bloco de luminárias que entrava/saía do desenho mudava esse número e recompilava tudo o que estava na tela (trava de
     segundos). Agora a cena sempre tem exatamente N luzes pontuais (Configurações 3D › "Luzes pontuais ao mesmo tempo", padrão 6): a cada
     quadro elas copiam posição/cor/intensidade/alcance das N luzes pontuais acesas mais perto da câmera, e as originais ficam fora do
     desenho só durante o render. O número de luzes não muda mais → nenhum shader recompila por causa de luz. (Sombra de luz pontual
     não é copiada: a pontual faz 6 passadas de sombra.) */
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  function poolAplicar(eng, camera) {
    const N = Math.max(0, Math.min(16, Math.round(cfg().poolLuzes != null ? +cfg().poolLuzes : 6) || 0)), T = eng.THREE, sc = eng.scene;
    let P = eng._pool;
    if (P && (P.n !== N || P.sc !== sc)) { P.luzes.forEach((l) => { if (l.parent) l.parent.remove(l); }); P = eng._pool = null; }
    if (!N || !sc || !T) return null;
    if (!P) { P = eng._pool = { n: N, sc, luzes: [], lista: [], t: 0, wp: new T.Vector3() }; for (let i = 0; i < N; i++) { const l = new T.PointLight(0xffffff, 0, 10, 2); l.name = 'poolLuz'; l.userData.poolLuz = true; l.castShadow = false; sc.add(l); P.luzes.push(l); } }
    const ag = performance.now();
    if (ag - P.t > 2000) { P.t = ag; const L = []; sc.traverseVisible((x) => { if (x.isPointLight && !x.userData.poolLuz) L.push(x); }); P.lista = L; }
    const vis = (n) => { for (let a = n; a; a = a.parent) if (a.visible === false) return false; return true; };
    const cp = (eng.camera3 && eng.camera3.position) || camera; const cand = [];
    for (let i = 0; i < P.lista.length; i++) { const l = P.lista[i]; if (!(l.intensity > 0) || !vis(l)) continue; l.getWorldPosition(P.wp); cand.push({ l, x: P.wp.x, y: P.wp.y, z: P.wp.z, d: (P.wp.x - cp.x) ** 2 + (P.wp.y - cp.y) ** 2 + (P.wp.z - cp.z) ** 2 }); }
    if (!cand.length && !P.usadas) return null;   /* nenhuma luz pontual: as N do pool ficam com intensidade 0 (o número não muda) */
    cand.sort((a, b) => a.d - b.d);
    for (let i = 0; i < N; i++) { const p = P.luzes[i], c = cand[i]; if (c) { p.position.set(c.x, c.y, c.z); p.color.copy(c.l.color); p.intensity = c.l.intensity; p.distance = c.l.distance; p.decay = c.l.decay; } else p.intensity = 0; }
    P.usadas = cand.length;
    const escondidas = []; for (let i = 0; i < cand.length; i++) { const l = cand[i].l; l.visible = false; escondidas.push(l); }
    R.estat.luzesPool = Math.min(N, cand.length); R.estat.luzesCandidatas = cand.length;
    return escondidas;
  }
  /* RAÍZES ESTÁTICAS — achado medindo: o three.js (Object3D.updateMatrixWorld) recompõe a matriz de todo nó com matrixAutoUpdate = true e,
     quando ela muda, FORÇA a atualização de TODOS os descendentes, ignorando matrixWorldAutoUpdate = false. A cena e o grupo dos objetos
     tinham matrixAutoUpdate = true → a cada quadro os ~27 mil nós do campus eram recompostos (13 ms/quadro medidos), e congelar um bloco
     não adiantava nada. Agora a cena e o _group ficam com matrixAutoUpdate = false (ninguém os move; se alguém mover, a mudança é detectada
     aqui e a matriz refeita): só descem os nós que não estão congelados — os dos chunks ativos e o que se mexe. */
  const assinT = (o) => { const p = o.position, q = o.quaternion, c = o.scale; return p.x + ',' + p.y + ',' + p.z + ',' + q.x + ',' + q.y + ',' + q.z + ',' + q.w + ',' + c.x + ',' + c.y + ',' + c.z; };
  function raizesEstaticas(eng) {
    if (cfg().raizesEstaticasAtivo === false) return;
    const L = [eng.scene, eng._group];
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; if (!o) continue; const u = o.userData;
      if (o.matrixAutoUpdate) { o.updateMatrix(); o.matrixAutoUpdate = false; u.assinTransform = assinT(o); continue; }
      const sg = assinT(o); if (sg !== u.assinTransform) { u.assinTransform = sg; o.updateMatrix(); }
    }
  }
  R.raizesEstaticas = raizesEstaticas;
  function instalarPool() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype._presentFrame !== 'function') return false;
    if (E.prototype._poolInst) return true; E.prototype._poolInst = true;
    const f = E.prototype._presentFrame;
    E.prototype._presentFrame = function () {
      try { raizesEstaticas(this); } catch (e) { /* ignora */ }
      let esc = null; try { esc = poolAplicar(this, arguments[0]); } catch (e) { console.warn('[Pool de luzes]', e); }
      try { return f.apply(this, arguments); } finally { if (esc) for (let i = 0; i < esc.length; i++) esc[i].visible = true; }
    };
    return true;
  }
  if (!instalarPool()) { const t = setInterval(() => { if (instalarPool()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 30000); }
  document.addEventListener('DOMContentLoaded', instalarPool);
  window.Residencia = R;
})();
