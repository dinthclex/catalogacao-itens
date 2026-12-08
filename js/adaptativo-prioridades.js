/* js/adaptativo-prioridades.js — [346ª rodada] CAMPOS ADAPTATIVOS COM PRIORIDADE (arrastar e soltar), MODO "todos os níveis de um" ×
 * "um degrau por vez em rodízio", NOVOS CAMPOS (Malha Adaptativa, vidro, espelhos, alumínio/metais) E AJUSTE SEM TRANCOS
 * (window.AdaptativoPrioridades346).
 *
 * Pedidos (verbatim, resumidos na ordem da mensagem):
 *  • "Nas configurações 3D, em campos adaptativos, coloque a 'Malha Adaptativa' (title: 'Ajusta a quantidade de polígonos dos modelos 3D
 *    para equilibrar visual e desempenho'). Destaque todas as opções adaptativas como um grupo."
 *  • "Deve ser possível escolher a prioridade das otimizações adaptativas (arrastando e soltando), incluir e remover itens da lista
 *    (resolução, LOD, distância, renderização de vidro, alumínio, espelho…). Deve dar para escolher entre aplicar todos os níveis de uma
 *    otimização antes de passar para a próxima ou baixar um nível de cada uma por vez, em ciclos (rodízio)."
 *  • "As mudanças nas configurações devem ser fluidas, sem travadas, enquanto a adaptação estiver ligada (remodele o motor se precisar)."
 *
 * Causa: o controlador da 260ª (Engine3D._atualizarResolucaoAdaptativa) tinha a ordem fixa no código (res → lod → sombra → luzes → dist),
 * sempre esgotava um campo antes do próximo, só conhecia 5 campos e media o FPS contando quadros em 1 s — um único engasgo (trocar uma
 * configuração, remontar a cena, compilar um shader) derrubava a média e o controlador baixava a resolução à toa, que depois voltava:
 * a "travada" virava também um vai-e-volta de resolução (e cada troca de resolução realoca o canvas — outro tranco).
 *
 * O que faz:
 *  • ORDEM e INCLUSÃO pela lista (⠿ arrastar / ↑↓ / caixa de marcar) em Configurações 3D › 🎯 Campos adaptativos — grava adaptOrdem346 e as
 *    mesmas chaves de liga/desliga de antes (resolucaoAdaptativa3D, adaptLodPequenos3D, adaptSombras3D, adaptLuzes3D, adaptDistancia3D) +
 *    as novas adaptMalha346, adaptVidro346, adaptEspelho346, adaptAluminio346.
 *  • MODO (adaptModo346): "Esgotar um campo antes do próximo" (padrão, como era) ou "Um degrau de cada vez, em rodízio".
 *  • NOVOS CAMPOS:
 *      Malha Adaptativa — 3 níveis: os modelos com níveis de detalhe (THREE.LOD) trocam para a versão simples mais cedo (60 % → 35 % → 15 %
 *        da distância) e as peças miúdas dos objetos (raio < 6 cm: parafusos, puxadores, teclas, botões) deixam de ser desenhadas além de
 *        14 m → 7 m → 3,5 m;
 *      Vidro — 3 níveis: sem refração (transmissão), vidro de uma face só, e vidros a mais de 25 m não desenhados;
 *      Espelhos — 3 níveis: o reflexo em tempo real só até 50 % → 25 % da distância dos espelhos, e por fim desligado (fica o vidro cinza);
 *      Alumínio/metais — 2 níveis: sem o brilho escovado (anisotropia) e o verniz (clearcoat), e sem os mapas de relevo/rugosidade.
 *  • SEM TRANCOS: o FPS da janela de 1 s descarta o pior quadro quando ele é um engasgo isolado (> 300 ms); depois de mudar uma configuração
 *    ou remontar a cena, o controlador espera 2 s antes de medir; para baixar exige 2 janelas seguidas abaixo do alvo (ou uma muito abaixo,
 *    < 60 % do alvo) e para devolver, 3 janelas com folga; a resolução anda em degraus de 5 % (menos realocações do canvas).
 *  Nada é gravado: os níveis são ajustes temporários do motor, desfeitos ao desligar o campo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const CAMPOS = [
    { id: 'res', k: 'resolucaoAdaptativa3D', nome: 'Resolução', desc: '100 % → 30 % dos pixels da resolução escolhida' },
    { id: 'lod', k: 'adaptLodPequenos3D', nome: 'Objetos pequenos só de perto (LOD)', desc: '25 m → 15 m → 8 m (e depois os de até 50 cm)', niv: 4 },
    { id: 'sombra', k: 'adaptSombras3D', nome: 'Sombras', desc: 'atualiza a sombra a cada 2 → 4 → 8 → 30 quadros', niv: 4 },
    { id: 'luzes', k: 'adaptLuzes3D', nome: 'Luzes dinâmicas', desc: '66 % → 40 % → 20 % das luminárias com luz real', niv: 3 },
    { id: 'dist', k: 'adaptDistancia3D', nome: 'Distância de renderização', desc: '100 % → 35 % (passos de 15 %)' },
    { id: 'malha', k: 'adaptMalha346', nome: 'Malha Adaptativa', desc: 'Ajusta a quantidade de polígonos dos modelos 3D para equilibrar visual e desempenho', niv: 3 },
    { id: 'vidro', k: 'adaptVidro346', nome: 'Renderização do vidro', desc: 'sem refração → uma face só → sem vidros a mais de 25 m', niv: 3 },
    { id: 'espelho', k: 'adaptEspelho346', nome: 'Espelhos (reflexo em tempo real)', desc: 'reflexo até 50 % → 25 % da distância → desligado', niv: 3 },
    { id: 'alu', k: 'adaptAluminio346', nome: 'Alumínio e metais', desc: 'sem brilho escovado e verniz → sem mapas de relevo', niv: 2 },
  ];
  const POR = {}; CAMPOS.forEach((c) => { POR[c.id] = c; });
  const ORDEM_PAD = CAMPOS.map((c) => c.id);
  const ordem = () => { const o = Array.isArray(cfg().adaptOrdem346) ? cfg().adaptOrdem346.filter((id) => POR[id]) : []; ORDEM_PAD.forEach((id) => { if (o.indexOf(id) < 0) o.push(id); }); return o; };
  const modo = () => (cfg().adaptModo346 === 'rodizio' ? 'rodizio' : 'esgotar');
  const ESC_MIN = 0.3, DIST_MIN = 0.35;
  const janela = () => { const j = cfg().adaptJanela348 || {}; const un = j.un === 'quadros' ? 'quadros' : 'ms'; let v = +j.v; if (!isFinite(v) || v <= 0) v = un === 'quadros' ? 6 : 1000; return { un, v: un === 'quadros' ? Math.max(2, Math.min(600, Math.round(v))) : Math.max(50, Math.min(10000, v)) }; };
  let congelarAte = 0; const congelar = (ms) => { congelarAte = Math.max(congelarAte, performance.now() + (ms || 2000)); };
  window.AdaptEspelhoFator346 = 1;

  /* ── efeitos dos novos campos ── */
  const MALHA_FAT = [1, 0.6, 0.35, 0.15], MALHA_DET = [Infinity, 14, 7, 3.5];
  /* [347ª] "Malha Adaptativa: aplique o que melhor gera fps e garanta fluidez, sem travadas." — a varredura da cena (achar LODs, peças miúdas,
   * vidros e metais) era um scene.traverse inteiro num quadro só, repetido a cada 15 s: no mapa grande isso é um engasgo periódico. Agora é
   * uma varredura em FATIAS (pilha própria, até ~1 ms por quadro); as listas novas só substituem as antigas quando a volta termina, e os
   * objetos que o carregamento por distância acrescenta entram na volta seguinte. */
  function varrer(E) {
    const S = E._m346 || (E._m346 = { cena: null, t: 0, lods: [], det: [], vid: [], mats: new Map(), usos: new Map(), i: 0 });
    const t = performance.now();
    if (!S.job && (S.cena !== E.scene || t - S.t >= 15000)) { S.job = { pilha: [E.scene], lods: [], det: [], vid: [], usos: new Map() }; S.cena = E.scene; S.t = t; if (!S.usos) S.usos = new Map(); }
    if (S.job && S._q !== E._frame347) { S._q = E._frame347; passo(E, S, 1.0); }
    return S;
  }
  function passo(E, S, ms) {
    const J = S.job, t0 = performance.now(), T = E.THREE || window.THREE, ws = S._ws || (S._ws = new T.Vector3()); let n = 0;
    while (J.pilha.length) {
      if (!(++n & 63) && performance.now() - t0 > ms) return;
      const o = J.pilha.pop(); const ch = o.children; for (let i = 0; i < ch.length; i++) J.pilha.push(ch[i]);
      if (o.isLOD && o.levels && o.levels.length > 1) { if (!o.userData._d0346) o.userData._d0346 = o.levels.map((l) => l.distance); J.lods.push(o); continue; }
      if (!o.isMesh || !o.geometry || o.userData.assadorMesh || o.isInstancedMesh) continue;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      let vidro = false;
      mats.forEach((m0) => { if (!m0) return; const m = (m0.userData && m0.userData.base347) || m0;   /* a malha pode estar com uma variante: vale a base */
        const nome = ((m.name || '') + ' ' + (o.name || '') + ' ' + (o.userData.parte || '')).toLowerCase(); let tipo = null;
        if ((m.transmission > 0) || (m.transparent && m.opacity < 0.75 && /vidro|glass|janela|blindex|vitr/.test(nome))) { vidro = true; tipo = 'vidro'; }
        else if (m.metalness >= 0.6 && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) tipo = 'metal';
        if (!tipo) return; if (!S.mats.has(m)) S.mats.set(m, { tipo }); let u = J.usos.get(m); if (!u) J.usos.set(m, (u = new Set())); u.add(o);
      });
      if (vidro) { J.vid.push(o); continue; }
      const p = o.parent; if (!p || p === E.scene || p.children.length < 2) continue;
      const g = o.geometry; if (!g.boundingSphere) { if (!g.attributes || !g.attributes.position || g.attributes.position.count > 600) continue; g.computeBoundingSphere(); }
      o.getWorldScale(ws); const r = g.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z);
      if (r < 0.06) J.det.push(o);
    }
    /* volta completa: troca as listas (quem saiu da cena e estava escondido volta a ficar visível) */
    const novos = new Set(J.det.concat(J.vid)); (S.det || []).concat(S.vid || []).forEach((o) => { if (!novos.has(o) && o.userData._o346) { o.visible = true; delete o.userData._o346; } });
    S.lods = J.lods; S.det = J.det; S.vid = J.vid; S.usos = J.usos; S.i = 0; S.job = null; S.mats.forEach((st) => { if (st.n) st.reaplicar = true; });
  }
  function aplicarLods(S, n) { S.lods.forEach((o) => { const d0 = o.userData._d0346; if (!d0) return; o.levels.forEach((l, i) => { if (i > 0) l.distance = d0[i] * MALHA_FAT[n]; }); }); }
  function ocultarLonge(E, S, A) {
    /* um pedaço da lista por quadro: até 1500 peças miúdas + vidros */
    const cam = E.camera3 || E.camera; if (!cam) return; const cp = cam.position;
    const lim = MALHA_DET[A.malha || 0], limV = (A.vidro || 0) >= 3 ? 25 : Infinity;
    const lista = S.det, nD = lista.length, nV = S.vid.length, tot = nD + nV; if (!tot) return;
    const T = E.THREE || window.THREE, v = S._v || (S._v = new T.Vector3());
    for (let k = 0; k < 1500 && k < tot; k++) {
      S.i = (S.i + 1) % tot; const o = S.i < nD ? lista[S.i] : S.vid[S.i - nD], L = S.i < nD ? lim : limV;
      if (!o.parent) continue; v.setFromMatrixPosition(o.matrixWorld);
      const d = v.distanceTo(cp);   /* [347ª] histerese: some além do limite e só volta 8 % mais perto (não pisca na borda) */
      if (d > L && o.visible) { o.visible = false; o.userData._o346 = true; } else if (d < L * 0.92 && o.userData._o346) { o.visible = true; delete o.userData._o346; }
    }
  }
  function restaurarOcultos(S) { S.det.concat(S.vid).forEach((o) => { if (o.userData._o346) { o.visible = true; delete o.userData._o346; } }); }
  /* [347ª] "Vidro e metais: tente pesquisar algum jeito para que a troca não gere tranco." — mudar transmissão, lado, anisotropia, verniz ou mapas
   * de um material obriga o three.js a COMPILAR um shader novo na hora (needsUpdate) — é o tranco. Agora cada nível é uma VARIANTE (cópia do
   * material com a mudança), criada e compilada ANTES, em segundo plano, com renderer.compileAsync (usa KHR_parallel_shader_compile quando o
   * navegador tem: a compilação corre em outra thread do driver) assim que o campo adaptativo é ligado. Trocar de nível vira só apontar a malha
   * para a variante já compilada (sem compilar nada); enquanto a variante não está pronta, o nível novo espera. */
  function variantes(T, st, m) {
    if (st.vars) return st.vars;
    const v = [m], mk = (fn) => { const c = m.clone(); c.userData = Object.assign({}, m.userData, { base347: m }); fn(c); return c; };
    if (st.tipo === 'vidro') { v.push(mk((c) => { if (c.transmission !== undefined) c.transmission = 0; }), mk((c) => { if (c.transmission !== undefined) c.transmission = 0; c.side = T.FrontSide; })); v.push(v[2]); }
    else { v.push(mk((c) => { if (c.anisotropy !== undefined) c.anisotropy = 0; if (c.clearcoat !== undefined) c.clearcoat = 0; }), mk((c) => { if (c.anisotropy !== undefined) c.anisotropy = 0; if (c.clearcoat !== undefined) c.clearcoat = 0; c.normalMap = null; c.roughnessMap = null; })); }
    st.vars = v; return v;
  }
  /* [347ª] compileAsync do three r160 chama program.isReady() sem conferir se o material ganhou programa (alguns não ganham: invisíveis,
   * substituídos) e o erro estoura num setTimeout interno. Versão segura: compile() pede os programas (com KHR_parallel_shader_compile o
   * driver compila em paralelo) e aqui só se espera, com checagem, até ficarem prontos (ou o limite). */
  function compilarSeguro(R, obj, cam, cena, limite) {
    return new Promise((ok) => {
      let mats = null; try { mats = R.compile(obj, cam, cena || null); } catch (e) { ok(false); return; }
      const lista = []; if (mats && mats.forEach) mats.forEach((m) => lista.push(m));
      const t0 = performance.now(), fim = limite || 2500;
      const olha = () => {
        let pronto = true;
        for (let i = 0; i < lista.length && pronto; i++) { let pr = null; try { pr = R.properties.get(lista[i]).currentProgram; } catch (e) { pr = null; } if (pr && typeof pr.isReady === 'function') { try { if (!pr.isReady()) pronto = false; } catch (e) { /* ignora */ } } }
        if (pronto || performance.now() - t0 > fim) ok(pronto); else setTimeout(olha, 16);
      };
      olha();
    });
  }
  function preaquecer(E, S) {
    if (S.aquecendo) return; const T = E.THREE || window.THREE, R = E.renderer, cam = E.camera3 || E.camera; if (!R || !cam) return;
    const pend = []; S.mats.forEach((st, m) => { if (st.pronto || st.compilando) return; st.compilando = true; pend.push([st, variantes(T, st, m)]); });
    if (!pend.length) return; S.aquecendo = true;
    const g = new T.Group(), geo = S._geo || (S._geo = new T.PlaneGeometry(0.001, 0.001)); pend.forEach(([st, vs]) => vs.slice(1).forEach((mt) => { const ms = new T.Mesh(geo, mt); ms.frustumCulled = false; g.add(ms); }));
    const fim = () => { pend.forEach(([st]) => { st.pronto = true; st.compilando = false; }); S.aquecendo = false; };
    try { if (R.compile) compilarSeguro(R, g, cam, E.scene, 4000).then(fim, fim); else { const fila = g.children.slice(); const um = () => { const ms = fila.shift(); if (!ms) { fim(); return; } const gg = new T.Group(); gg.add(ms); try { R.compile(gg, cam, E.scene); } catch (e) { /* ignora */ } (window.requestIdleCallback || setTimeout)(um); }; um(); } } catch (e) { fim(); }
  }
  function aplicarMateriais(E, S, A) {
    const T = E.THREE || window.THREE;
    S.mats.forEach((st, m) => {
      const n = st.tipo === 'vidro' ? (A.vidro || 0) : (A.alu || 0);
      if (st.n === n && !st.reaplicar) return; if (n > 0 && !st.pronto) return;   /* ainda compilando em segundo plano: o nível espera */
      const alvo = n === 0 ? m : variantes(T, st, m)[Math.min(n, 3)];
      (S.usos.get(m) || []).forEach((o) => {
        if (Array.isArray(o.material)) { o.material = o.material.map((x) => (x === m || (x && x.userData && x.userData.base347 === m) ? alvo : x)); }
        else if (o.material === m || (o.material && o.material.userData && o.material.userData.base347 === m)) o.material = alvo;
      });
      st.n = n; st.reaplicar = false;
    });
  }

  /* ── o controlador ── */
  function camposLigados(c) { const C = {}; CAMPOS.forEach((f) => { C[f.id] = !!c[f.k]; }); return C; }
  function controlar() {
    this._frame347 = (this._frame347 || 0) + 1;   /* [347ª] a varredura em fatias anda uma fatia por quadro */
    const c = this._config || {}, C = camposLigados(c), algum = CAMPOS.some((f) => C[f.id]);
    const A = this._ad || (this._ad = {}); ['lod', 'sombra', 'luzes', 'malha', 'vidro', 'espelho', 'alu'].forEach((k) => { if (A[k] == null) A[k] = 0; });
    /* campo desligado volta ao normal na hora */
    if (!C.res && this._escalaAdaptativa && this._escalaAdaptativa !== 1) { this._escalaAdaptativa = 1; this._lastDpr = 0; this._lastW = -1; }
    if (!C.dist && this._distAdaptativa && this._distAdaptativa !== 1) { this._distAdaptativa = 1; this._aplicarNeblinaCorte(); }
    ['lod', 'sombra', 'luzes', 'malha', 'vidro', 'espelho', 'alu'].forEach((k) => { if (!C[k]) A[k] = 0; });
    window.AdaptEspelhoFator346 = [1, 0.5, 0.25, 0][A.espelho || 0];
    const precisaCena = A.malha > 0 || A.vidro > 0 || A.alu > 0 || (this._m346 && this._m346.sujo) || C.vidro || C.alu;
    if ((C.vidro || C.alu) && this.scene) { try { preaquecer(this, varrer(this)); } catch (e) { /* ignora */ } }   /* [347ª] variantes compiladas antes de precisar */
    if (precisaCena && this.scene) {
      try { const S = varrer(this); aplicarLods(S, A.malha); aplicarMateriais(this, S, A); if (A.malha > 0 || A.vidro >= 3) ocultarLonge(this, S, A); else restaurarOcultos(S); S.sujo = A.malha > 0 || A.vidro > 0 || A.alu > 0; } catch (e) { /* ignora */ }
    }
    if (!algum) { this._estadoAdaptativo = null; return; }
    const t = performance.now(), st = this._resAd346 || (this._resAd346 = { t0: t, n: 0, ult: t, pior: 0, ruins: 0, boas: 0, ptr: 0 });
    const dt = t - st.ult; st.ult = t; st.n++; if (dt > st.pior) st.pior = dt;
    if (t < congelarAte || document.hidden) { st.t0 = t; st.n = 0; st.pior = 0; return; }
    /* [348ª] "deve ser possível controlar o tempo em que as novas mudanças são feitas, por exemplo, deve ser possível definir algo tão rápido
     * quanto quadros (alguns quadros). Deste modo, várias mudanças são aplicadas quase que de imediato sem perder a fluidez." — a janela de
     * medição (e de decisão) deixou de ser fixa em 1 s: Configurações 3D › 🎯 Campos adaptativos › "Decidir a cada" N quadros ou N ms
     * (adaptJanela348 = { un: 'quadros'|'ms', v }). Padrão: 1000 ms (como era). Com poucos quadros, cada degrau é pequeno e a resolução
     * anda em passos de 5 % sem realocar a cada quadro (o canvas só é refeito quando o degrau muda). */
    const J = janela(), el = t - st.t0; if (J.un === 'quadros' ? st.n < J.v : el < J.v) return;
    let fps = st.n * 1000 / el;
    if (st.pior > 300 && st.n > 5) fps = (st.n - 1) * 1000 / Math.max(1, el - st.pior);   /* engasgo isolado não conta */
    st.t0 = t; st.n = 0; st.pior = 0; this._fpsAdaptativo = fps;
    const lim = +c.fpsLimite || 0, alvo = Math.min(Math.max(15, +c.resolucaoAdaptativaFps || 30), lim > 0 ? lim - 2 : 1e9);
    let e = this._escalaAdaptativa || 1, d = this._distAdaptativa || 1;
    const lista = ordem().filter((id) => C[id]), rod = modo() === 'rodizio';
    const baixar = (id) => {
      if (id === 'res') { if (e <= ESC_MIN + 1e-3) return false; let ne = rod ? e * 0.88 : e * Math.max(0.6, Math.min(0.93, Math.sqrt(Math.max(0.05, fps / alvo)))); ne = Math.round(ne * 20) / 20; if (ne >= e) ne = e - 0.05; e = Math.max(ESC_MIN, ne); return true; }
      if (id === 'dist') { if (d <= DIST_MIN + 1e-3) return false; d = Math.max(DIST_MIN, d - 0.15); return true; }
      if (A[id] < POR[id].niv) { A[id]++; return true; } return false;
    };
    const subir = (id) => {
      if (id === 'res') { if (e >= 1) return false; e = Math.min(1, Math.round((e + 0.05) * 20) / 20); return true; }
      if (id === 'dist') { if (d >= 1) return false; d = Math.min(1, d + 0.1); return true; }
      if (A[id] > 0) { A[id]--; return true; } return false;
    };
    let mudou = '';
    if (fps < alvo - 2) { st.boas = 0; st.ruins++;
      if (st.ruins >= 2 || fps < alvo * 0.6) {
        if (rod) { for (let k = 0; k < lista.length; k++) { const id = lista[(st.ptr + k) % lista.length]; if (baixar(id)) { mudou = id; st.ptr = (st.ptr + k + 1) % lista.length; break; } } }
        else { for (const id of lista) { if (baixar(id)) { mudou = id; break; } } }
        if (mudou) st.ruins = 0;
      }
    } else if (fps > alvo + 8) { st.ruins = 0; st.boas++;
      if (st.boas >= 3) {
        const inv = lista.slice().reverse();
        if (rod) { for (let k = 0; k < inv.length; k++) { const id = inv[((st.ptrS || 0) + k) % inv.length]; if (subir(id)) { mudou = id; st.ptrS = ((st.ptrS || 0) + k + 1) % inv.length; break; } } }
        else { for (const id of inv) { if (subir(id)) { mudou = id; break; } } }
        st.boas = 0;
      }
    } else { st.ruins = 0; st.boas = 0; }
    if (e !== (this._escalaAdaptativa || 1)) { this._escalaAdaptativa = e; this._lastDpr = 0; this._lastW = -1; }
    if (d !== (this._distAdaptativa || 1)) { this._distAdaptativa = d; this._aplicarNeblinaCorte(); }
    if (mudou === 'sombra') this._sombraForcar = true;
    if (mudou === 'malha' || mudou === 'vidro' || mudou === 'alu') { if (this._m346) this._m346.sujo = true; }
    const esgotado = fps < alvo - 2 && !mudou && !lista.some((id) => (id === 'res' ? e > ESC_MIN + 1e-3 : id === 'dist' ? d > DIST_MIN + 1e-3 : A[id] < POR[id].niv));
    this._estadoAdaptativo = { fps: Math.round(fps), alvo, campos: C, escala: e, dist: d, lod: A.lod, sombra: A.sombra, luzes: A.luzes, malha: A.malha, vidro: A.vidro, espelho: A.espelho, alu: A.alu, ultimo: mudou, modo: modo(), ordem: lista, gargalo: esgotado ? 'esgotado' : fps < alvo - 2 ? 'ajustando' : 'ok' };
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype._atualizarResolucaoAdaptativa) return false; if (E.prototype._adapt346) return true; E.prototype._adapt346 = true;
    E.prototype._atualizarResolucaoAdaptativa = controlar;
    return true;
  }
  function instalarView() {
    const V = window.View3D; if (!V || !V._txtAdaptativa) return false; if (V._adapt346) return true; V._adapt346 = true;
    const t0 = V._txtAdaptativa;
    V._txtAdaptativa = function () {
      let s = t0.apply(this, arguments); const e = this._engine && this._engine._estadoAdaptativo; if (!s || !e) return s; const C = e.campos || {}, p = [];
      if (C.malha) p.push('malha ' + ['normal', 'LOD 60 %', 'LOD 35 %', 'LOD 15 %'][e.malha || 0]);
      if (C.vidro) p.push('vidro ' + ['normal', 'sem refração', 'uma face', 'até 25 m'][e.vidro || 0]);
      if (C.espelho) p.push('espelhos ' + ['100 %', '50 %', '25 %', 'sem reflexo'][e.espelho || 0]);
      if (C.alu) p.push('metais ' + ['normal', 'sem brilho escovado', 'sem relevo'][e.alu || 0]);
      if (p.length) s = s.replace(/ · (\d+)\/(\d+) fps/, ' · ' + p.join(' · ') + ' · $1/$2 fps');
      return s + (e.modo === 'rodizio' ? ' · rodízio' : '');
    };
    const rb = V._rebuildScene; if (rb) V._rebuildScene = function () { congelar(2500); try { if (this._engine && this._engine._m346) { this._engine._m346.t = 0; this._engine._m346.mats.forEach((st) => { st.reaplicar = true; }); } } catch (e) { /* ignora */ } const r = rb.apply(this, arguments); try { if (r && r.then) r.then(() => congelar(2000)); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  function instalarConfig() {
    const MC = window.MapConfig; if (!MC || !MC.set) return false; if (MC._adapt346) return true; MC._adapt346 = true;
    const s0 = MC.set; MC.set = function () { congelar(2000); return s0.apply(this, arguments); };
    return true;
  }
  /* ── interface: Configurações 3D › 🎯 Campos adaptativos ── */
  function css() {
    if (document.getElementById('ad346-css')) return; const st = document.createElement('style'); st.id = 'ad346-css';
    st.textContent = '.mc-campos-adaptativos{border:1.5px solid rgba(77,163,255,.55);background:linear-gradient(180deg,rgba(77,163,255,.10),rgba(77,163,255,.03));border-radius:12px;padding:8px 10px 10px;margin:10px 0;box-shadow:inset 3px 0 0 #4da3ff}'
      + '.mc-campos-adaptativos .mc-subtitulo{color:#7cc0ff}.mc-campos-adaptativos .ad346-orig{display:none!important}.ad346-modo{display:flex;flex-direction:column;gap:3px;margin:6px 0 4px;font-size:12.5px}';
    (document.head || document.documentElement).appendChild(st);
  }
  function montarUI() {
    const box = document.getElementById('mc-campos-adaptativos'); if (!box || box.querySelector('.ad346')) return;
    const LO = window.ListaOrdenavel346; if (!LO) return; css();
    const c = cfg();
    /* esconde as 5 caixas antigas (continuam no DOM, sincronizadas — os handlers da 260ª seguem valendo) */
    const orig = {}; ['#mc-res-adaptativa', '#mc-adapt-lod', '#mc-adapt-sombras', '#mc-adapt-luzes', '#mc-adapt-dist'].forEach((sel, i) => { const inp = box.querySelector(sel); if (inp) { inp.closest('label').classList.add('ad346-orig'); orig[['res', 'lod', 'sombra', 'luzes', 'dist'][i]] = inp; } });
    const w = document.createElement('div'); w.className = 'ad346';
    w.innerHTML = '<div class="ad346-modo" title="Como o controlador escolhe o próximo ajuste quando o FPS fica abaixo do alvo">'
      + '<label><input type="radio" name="ad346-modo" value="esgotar"' + (modo() === 'esgotar' ? ' checked' : '') + '> Esgotar um campo (todos os níveis) antes de passar para o próximo da lista</label>'
      + '<label><input type="radio" name="ad346-modo" value="rodizio"' + (modo() === 'rodizio' ? ' checked' : '') + '> Um degrau de cada campo por vez, em rodízio (ciclos)</label></div>'
      + '<div class="ad348-janela" style="display:flex;gap:6px;align-items:center;margin:4px 0;font-size:12.5px" title="Com que frequência o controlador mede o FPS e aplica o próximo ajuste. Em quadros fica quase imediato (vários ajustes pequenos em sequência, sem perder a fluidez).">⏱️ Decidir a cada <input type="number" min="2" step="1" style="width:70px" data-j="v" value="' + janela().v + '"> <select data-j="un"><option value="quadros"' + (janela().un === 'quadros' ? ' selected' : '') + '>quadros</option><option value="ms"' + (janela().un === 'ms' ? ' selected' : '') + '>ms</option></select></div>'
      + '<div class="d" style="font-size:12px;opacity:.8">Prioridade (o 1º é o primeiro a ser ajustado; ao sobrar FPS, devolve na ordem inversa). Arraste ⠿ ou use ↑↓; a caixa inclui/remove o campo.</div><div class="ad346-lista"></div>';
    const fpsWrap = box.querySelector('#mc-res-adaptativa-fps-wrap'); (fpsWrap ? fpsWrap.parentNode.insertBefore(w, fpsWrap.nextSibling) : box.appendChild(w));
    const ativos = CAMPOS.filter((f) => !!c[f.k]).map((f) => f.id);
    const syncFps = () => { if (fpsWrap) fpsWrap.classList.toggle('mc-desabilitado', !CAMPOS.some((f) => cfg()[f.k])); };
    const lista = LO.montar(w.querySelector('.ad346-lista'), { itens: CAMPOS.map((f) => ({ id: f.id, nome: f.nome, desc: f.desc })), ordem: ordem(), ativos,
      aoMudar: (r) => { const set = { adaptOrdem346: r.ordem }; CAMPOS.forEach((f) => { set[f.k] = r.ativos.indexOf(f.id) >= 0; if (orig[f.id]) orig[f.id].checked = set[f.k]; }); try { MapConfig.set(set).then(syncFps); } catch (e) { /* ignora */ } } });
    lista.el.querySelectorAll('li').forEach((li) => { const f = POR[li.dataset.id]; if (f && f.id === 'malha') li.title = 'Ajusta a quantidade de polígonos dos modelos 3D para equilibrar visual e desempenho'; });
    w.querySelectorAll('[data-j]').forEach((i) => i.addEventListener('change', () => { const un = w.querySelector('[data-j="un"]').value, inp = w.querySelector('[data-j="v"]'); if (i.dataset.j === 'un') inp.value = un === 'quadros' ? 6 : 1000; try { MapConfig.set({ adaptJanela348: { un, v: +inp.value } }); } catch (e) { /* ignora */ } }));
    w.querySelectorAll('input[name="ad346-modo"]').forEach((r) => r.addEventListener('change', () => { try { MapConfig.set({ adaptModo346: r.value }); } catch (e) { /* ignora */ } }));
    /* a neblina (sub-opção da distância) fica logo depois da lista */
    const neb = box.querySelector('#mc-adapt-neblina'); if (neb) { const l = neb.closest('label'); l.style.marginLeft = '0'; w.appendChild(l); }
    const txt = box.querySelector(':scope > .d'); if (txt) txt.textContent = 'Ligue o que pode ser ajustado sozinho para segurar o FPS alvo. Medido no intervalo escolhido acima (padrão 1 s); nada é gravado — o rodapé do 3D (F8) mostra o estado de cada campo.';
  }
  setInterval(() => { try { montarUI(); } catch (e) { /* ignora */ } }, 250);   /* [348ª] aparece logo ao abrir as Configurações 3D */
  window.AdaptativoPrioridades346 = { CAMPOS, ordem, modo, congelar, controlar };
  let n = 0; const iv = setInterval(() => { const a = instalarMotor(), b = instalarView(), c2 = instalarConfig(); if ((a && b && c2) || ++n > 300) clearInterval(iv); }, 150);
})();
