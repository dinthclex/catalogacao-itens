/* js/compilador-cena-354.js — [354ª] lote I: COMPILADOR DE CENA para o "Ver em 3D" (window.CompiladorCena354).
 *
 * Pedido (verbatim, trecho): "No 'Modo simples' [...] a renderização é bem fluida. No renderizador normal (do 'Ver em 3D'), dependendo das
 * configurações, pode ficar bem menos fluido. [...] Busque por métodos de geração de mapas otimizados para um cenário fixo específico. Mesmo que
 * demore para gerar os mapas auxiliares e as posições do personagem nos setores na melhor configurações possível para um cenário específico. Deve
 * haver uma janela de interface para isso, para gerar esse mapa com submapas (se for necessário) para otimizar aquele cenário. BSP, paredes,
 * portais. [...] Tudo que puder ser preparado, carregado, processado, verificado, definido deve ser feito antes e não em tempo de execução. [...]
 * 'objetoEstatico.matrixAutoUpdate = false;' (para não atualizar o mapa inteiro sem necessidade). [...] Avalie, também, o baking e InstancedMesh
 * e coisas do tipo para varios pontos de visão [...] em versões: com teclado [telhado] e sem telhado, com piso e sem piso e combinações. [...]
 * Sobre a ideia do que a Unity faz de disparar milhões de raios virtuais de dentro de cada célula para descobrir o que é visível, é uma boa ideia".
 * E os prompts 'prompt-IA otimização de cenário.txt' (janela com "Compilar / Otimizar Cena para Tempo Real" e "Voltar ao Modo Edição", checkboxes
 * de Static Batching, InstancedMesh, Shadow Freeze, Setorização/PVS e Congelamento de Matrizes e Shaders, progresso em lotes, comparativo
 * antes/depois, loop sem alocação) e 'prompt-IA-intermediário otimização de cenário.txt' (Umbra/Unity: células de visão + raios no bake;
 * Unreal: tabela de bits por célula; CryEngine: VisAreas e portais; static batching; HLOD).
 *
 * Causa (o que já havia e o que faltava): o 3D já funde peças (🔥 Assar, prédios de peças, Fundir), instancia repetidas, corta por distância,
 * setores, oclusão das paredes (grade 2D refeita em tempo real) e consultas de oclusão na GPU. Tudo isso decide EM TEMPO DE EXECUÇÃO: a cada
 * meio segundo/célula a oclusão refaz raios, a cada quadro a GPU recebe consultas, e o three.js percorre o mapa inteiro para atualizar as matrizes.
 * Não havia um "modo compilado" que preparasse tudo antes, para um cenário fixo.
 *
 * O QUE FAZ — botão "🏗️ Compilar" na barra de cima do Ver em 3D abre a janela do compilador:
 *  1. FUSÃO ESTÁTICA por região (tile de 8 m × faixa de 3 m de altura) e por material: as peças que não se mexem (paredes, pisos, vigas,
 *     pilares, móveis sem script…) viram poucas malhas — a mesma fusão do 🔥 Assar (Assador._fusao: cor por vértice, chave de material).
 *     As originais saem do desenho do jeito do Assador (userData.assadorUiFora: o clique, o painel e a mira seguem funcionando pela caixa).
 *  2. INSTÂNCIAS: partes idênticas (mesma geometria e material) repetidas 8+ vezes na região viram um THREE.InstancedMesh.
 *  3. PVS (conjunto potencialmente visível) — o "Umbra" do app, feito antes:
 *     • grade de VOXELS (0,5 m) com as superfícies que tapam a visão: paredes, lajes/pisos, coberturas e peças grandes opacas (vidro não tapa);
 *     • CÉLULAS DE VISÃO de 4 m no chão × faixas de 3 m de altura onde a câmera pode estar (perto do cenário e com chão embaixo) + a faixa
 *       "alto" (vista panorâmica, acima de tudo);
 *     • de cada célula saem MILHARES DE RAIOS (pontos de amostra × direções da esfera de Fibonacci), percorrendo os voxels (DDA 3D,
 *       Amanatides–Woo) até a 1ª superfície; cada região atravessada é marcada como vista. Resultado: a lista de regiões vistas por célula
 *       (+ as das 8 células vizinhas, para não "estourar" ao andar dentro da célula); roda em Web Workers (vários núcleos) quando possível;
 *     • VARIANTES: com/sem telhado e com/sem piso (as combinações que existirem no mapa) — uma tabela por variante, troca na hora;
 *     • em tempo real: posição da câmera → índice da célula (contas inteiras numa tabela) → só quando MUDA de célula, liga/desliga as malhas
 *       compiladas e as peças vivas (portas, PCs…) das regiões da lista. Nada de raio, consulta à GPU ou alocação por quadro; a oclusão em
 *       tempo real (paredes e GPU) fica desligada enquanto o modo compilado está ativo (o PVS já decidiu).
 *     • a tabela fica guardada no navegador (IndexedDB) por mapa e cenário: a 2ª vez não refaz os raios.
 *  4. SOMBRA CONGELADA: o mapa de sombra do sol só é redesenhado quando a caixa da sombra muda de lugar (passos de meia caixa) ou a cada ~2 s
 *     (portas e coisas que se mexem), em vez de a cada quadro.
 *  5. MATRIZES E SHADERS: as malhas compiladas e as peças fundidas ficam com matrixAutoUpdate = false e o grupo delas fora da atualização de
 *     matrizes do quadro (matrixWorldAutoUpdate = false); os shaders são compilados antes (renderer.compileAsync).
 *  6. OPCIONAL — vidros distantes sem transparência: malhas de vidro fora de 20 m da célula da câmera usam uma versão opaca (sem ordenar
 *     transparência nem misturar cores).
 *  Comparativo antes/depois (chamadas de desenho, triângulos, fps) e "↩️ Voltar ao modo edição" (tudo volta como era). Mudou a cena (painel,
 *  2D, script que monta/desmonta peças) → volta sozinho ao modo edição, avisando.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CC = { versao: 1, ultimo: null, estat: {} };
  const V3 = () => window.View3D, MC = () => window.MapConfig, cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o || { duration: 3200 }); } catch (e) { /* ignora */ } };
  const pausa = () => new Promise((r) => setTimeout(r, 0));
  const OPC = { montarTudo: true, fundir: true, instancias: true, pvs: true, sombras: true, matrizes: true, shaders: true, vidrosLonge: false, variantes: true, celula: 4, regiao: 8, faixa: 3, regiaoFusao: 32, faixaFusao: 6, raios: 1024, amostras: 6, voxel: 0.5, margem: 12 };
  const MOVEL = /^(robo|carro|onibus|pedestre|humanoide|elevador|cancela|catraca|porta-automatica|ventilador|relogio|helicoptero|aviao|bicicleta|moto)/;
  const TELHADO = /telhad|cobertura|telha|abobada|cupula|forro|cumeeira|marquise/;
  const PISO = /^(piso|laje|contrapiso|degrau)/;
  const NAO_OCLUI = /vidro|cobertura-translucida|grade|tela|cerca|arvore|planta|vegeta/;

  /* ───────────────────────────── utilidades da cena ───────────────────────────── */
  function refDe(top) {
    const u = top.userData || {}; let ref = u.pick && u.pick.ref, tipo = u.pick && u.pick.type;
    if (!ref) top.traverse((n) => { if (!ref && n.userData && n.userData.pick && n.userData.pick.ref) { ref = n.userData.pick.ref; tipo = n.userData.pick.type; } });
    return { ref: ref || null, tipo: tipo || '' };
  }
  function classe(ref, tipo) {
    const t = String((ref && ref.tipo) || '').toLowerCase();
    if (TELHADO.test(t)) return 4;
    if (PISO.test(t) || tipo === 'floor') return 2;
    return 1;
  }
  function compilavel(eng, top, ref, tipo) {
    const u = top.userData || {};
    if (u.assadorRaiz || u.comp354 || !ref || !ref.id) return false;
    if (ref.fusaoId || ref.visibility === false) return false;
    if (ref.assado) return true;   /* o 🔥 Assar já decidiu que a peça pode ser fundida */
    if (eng._doorRuntime && eng._doorRuntime.has(ref.id)) return true;   /* porta/janela que abre: o marco é compilado; a folha fica viva (E, animação) */
    const A = window.Assador; const kind = tipo === 'wall' || ref.x1 != null ? 'wall' : (tipo === 'porta' || tipo === 'door') ? 'porta' : tipo === 'janela' ? 'janela' : 'obj';
    if (A && A.assavel) return A.assavel(ref, kind);
    return kind === 'wall' || (ref.tipo && !MOVEL.test(ref.tipo));
  }
  const _h = new WeakMap();
  function geoHash(g) {
    let h = _h.get(g); if (h) return h;
    const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = P.length, passo = Math.max(1, Math.floor(n / 1500)); let a = n | 0, b = I ? I.length : 0;
    for (let i = 0; i < n; i += passo) a = (a * 31 + Math.round(P[i] * 10000)) | 0;
    if (I) { const pi = Math.max(1, Math.floor(I.length / 500)); for (let i = 0; i < I.length; i += pi) b = (b * 31 + I[i]) | 0; }
    h = n + ':' + (I ? I.length : 0) + ':' + a + ':' + b + (g.attributes.uv ? 'u' : ''); _h.set(g, h); return h;
  }
  const opaco = (m) => m && !m.transparent && (m.opacity == null || m.opacity >= 1) && !(m.alphaTest > 0) && m.visible !== false && !m.isShaderMaterial && !m.isLineBasicMaterial && !m.isPointsMaterial;

  /* medição: média de N quadros (chamadas, triângulos, fps) lida do renderer.info depois do desenho */
  function medir(eng, n) {
    return new Promise((res) => {
      const R = eng && eng.renderer; if (!R) { res(null); return; } let k = 0, c = 0, t = 0; const t0 = performance.now();
      const f = () => { const i = R.info && R.info.render; if (i) { c += i.calls || 0; t += i.triangles || 0; } if (++k < n) requestAnimationFrame(f); else res({ calls: Math.round(c / n), tri: Math.round(t / n), fps: Math.round(n / ((performance.now() - t0) / 1000)) }); };
      requestAnimationFrame(f);
    });
  }

  /* ───────────────────────────── IndexedDB (tabela PVS guardada) ───────────────────────────── */
  function idb() { return new Promise((res) => { try { const r = indexedDB.open('compilador354', 1); r.onupgradeneeded = () => r.result.createObjectStore('pvs'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
  async function idbGet(k) { const db = await idb(); if (!db) return null; return new Promise((res) => { try { const q = db.transaction('pvs').objectStore('pvs').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); }
  async function idbPut(k, v) { const db = await idb(); if (!db) return; return new Promise((res) => { try { const tx = db.transaction('pvs', 'readwrite'); tx.objectStore('pvs').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } }); }
  async function idbLimpar() { const db = await idb(); if (!db) return; return new Promise((res) => { try { const tx = db.transaction('pvs', 'readwrite'); tx.objectStore('pvs').clear(); tx.oncomplete = () => res(true); } catch (e) { res(false); } }); }

  /* ───────────────────────────── núcleo dos raios (roda no Worker ou na página) ─────────────────────────────
   * vox: Uint8Array (bits 1 = parede/peça grande, 2 = piso/laje, 4 = telhado) em (iy·nz + iz)·nx + ix; tX/tY/tZ: região de cada voxel por eixo. */
  function nucleo() {
    let G = null, DIR = null, stamp = null, S = 0, lista = null, pontos = null;
    /* [355ª] pontos de amostra da célula: o 1º no centro; os outros espalhados por igual pela célula (sequência de Halton, bases 2 e 3, entre
       8 % e 92 % do lado); as alturas se alternam entre as 2 da faixa (olho baixo e alto) */
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    function preparar(g) {
      G = g; const N = g.raios; DIR = new Float32Array(N * 3); const ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), th = ga * i; DIR[i * 3] = Math.cos(th) * r; DIR[i * 3 + 1] = y; DIR[i * 3 + 2] = Math.sin(th) * r; }
      stamp = new Int32Array(g.nTiles); lista = new Int32Array(g.nTiles);
      const nP = Math.max(1, Math.min(64, g.amostras | 0)); pontos = new Float32Array(nP * 2); pontos[0] = 0.5; pontos[1] = 0.5;
      for (let a = 1; a < nP; a++) { pontos[a * 2] = 0.08 + 0.84 * halton(a, 2); pontos[a * 2 + 1] = 0.08 + 0.84 * halton(a, 3); }
    }
    function celula(cx, cz, nivel, mask) {
      const g = G, V = g.V, nx = g.nx, ny = g.ny, nz = g.nz, vox = g.vox, tX = g.tX, tY = g.tY, tZ = g.tZ, ntx = g.ntx, ntz = g.ntz;
      S++; let n = 0; const alturas = g.alturas[nivel], C = g.celula, maxT = g.alcance / V;
      const PT = pontos;
      const N = DIR.length / 3;
      for (let a = 0; a < PT.length / 2; a++) {
        const px = g.X0 + (cx + PT[a * 2]) * C, pz = g.Z0 + (cz + PT[a * 2 + 1]) * C, py = alturas[a % alturas.length];
        const ox = (px - g.gx0) / V, oy = (py - g.gy0) / V, oz = (pz - g.gz0) / V;
        let ix0 = Math.floor(ox), iy0 = Math.floor(oy), iz0 = Math.floor(oz);
        if (ix0 < 0 || iy0 < 0 || iz0 < 0 || ix0 >= nx || iy0 >= ny || iz0 >= nz) continue;
        if (vox[(iy0 * nz + iz0) * nx + ix0] & mask) continue;   /* amostra dentro de uma parede: não vale */
        const rot = a * 0.61803398875 * 2 * Math.PI, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let d = 0; d < N; d++) {
          const d0 = DIR[d * 3], dy = DIR[d * 3 + 1], d2 = DIR[d * 3 + 2], dx = d0 * cr - d2 * sr, dz = d0 * sr + d2 * cr;
          let ix = ix0, iy = iy0, iz = iz0;
          const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
          const ddx = dx !== 0 ? Math.abs(1 / dx) : 1e30, ddy = dy !== 0 ? Math.abs(1 / dy) : 1e30, ddz = dz !== 0 ? Math.abs(1 / dz) : 1e30;
          let tx = dx > 0 ? (ix + 1 - ox) * ddx : (ox - ix) * ddx, ty = dy > 0 ? (iy + 1 - oy) * ddy : (oy - iy) * ddy, tz = dz > 0 ? (iz + 1 - oz) * ddz : (oz - iz) * ddz;
          let ult = -1, t = 0;
          for (;;) {
            const tile = (tY[iy] * ntz + tZ[iz]) * ntx + tX[ix];
            if (tile !== ult) { ult = tile; if (stamp[tile] !== S) { stamp[tile] = S; lista[n++] = tile; } }
            if (vox[(iy * nz + iz) * nx + ix] & mask) break;
            if (tx < ty) { if (tx < tz) { ix += sx; t = tx; tx += ddx; } else { iz += sz; t = tz; tz += ddz; } }
            else if (ty < tz) { iy += sy; t = ty; ty += ddy; } else { iz += sz; t = tz; tz += ddz; }
            if (t > maxT || ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) break;
          }
        }
      }
      return lista.slice(0, n);
    }
    return { preparar, celula };
  }
  const NUCLEO_SRC = '(' + nucleo.toString() + ')()';
  const WORKER_SRC = 'const K=' + NUCLEO_SRC + ';onmessage=(e)=>{const m=e.data;if(m.g){K.preparar(m.g);postMessage({pronto:1});return;}const out=[];for(let i=0;i<m.cel.length;i+=3){const r=[];for(let v=0;v<m.masks.length;v++)r.push(K.celula(m.cel[i],m.cel[i+1],m.cel[i+2],m.masks[v]));out.push(r);}postMessage({id:m.id,out},[].concat(...out.map(r=>r.map(a=>a.buffer))));};';

  async function rodarRaios(G, cels, masks, prog, cancelado) {
    /* cels: Int32Array [cx, cz, nivel]… → resultado[v][c] = Int32Array das regiões vistas */
    const nC = cels.length / 3, res = masks.map(() => new Array(nC)); let feitos = 0;
    const LOTE = 24;
    let workers = []; const nW = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
    try {
      const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      for (let i = 0; i < nW; i++) workers.push(new Worker(url));
      await Promise.all(workers.map((w) => new Promise((ok, falha) => { const to = setTimeout(() => falha(new Error('worker sem resposta')), 8000); w.onmessage = (e) => { if (e.data && e.data.pronto) { clearTimeout(to); ok(); } }; w.onerror = (e) => { clearTimeout(to); falha(e); }; w.postMessage({ g: G }); })));
    } catch (e) { workers.forEach((w) => { try { w.terminate(); } catch (er) { /* ignora */ } }); workers = []; CC.estat.semWorker = String((e && e.message) || e || 'erro'); }
    CC.estat.workers = workers.length;
    if (workers.length) {
      let prox = 0;
      await new Promise((fim) => {
        let ativos = 0;
        const manda = (w) => {
          if (cancelado()) { if (!ativos) fim(); return; }
          if (prox >= nC) { if (!ativos) fim(); return; }
          const a = prox, b = Math.min(nC, prox + LOTE); prox = b; ativos++;
          w.onmessage = (e) => { ativos--; const out = e.data.out; for (let i = 0; i < out.length; i++) for (let v = 0; v < masks.length; v++) res[v][a + i] = out[i][v]; feitos += out.length; prog(feitos / nC); manda(w); };
          w.postMessage({ id: a, cel: cels.slice(a * 3, b * 3), masks });
        };
        workers.forEach(manda);
      });
      workers.forEach((w) => w.terminate());
    } else {
      const K = nucleo(); K.preparar(G); let tq = performance.now();
      for (let c = 0; c < nC; c++) {
        for (let v = 0; v < masks.length; v++) res[v][c] = K.celula(cels[c * 3], cels[c * 3 + 1], cels[c * 3 + 2], masks[v]);
        if (performance.now() - tq > 200) { tq = performance.now(); prog((c + 1) / nC); await pausa(); if (cancelado()) break; }
      }
    }
    return res;
  }

  /* ───────────────────────────── compilar ───────────────────────────── */
  let st = null;   /* estado do modo compilado (um por vez) */
  let segurar = null, _t0log = 0;
  function log(txt) {
    const e = { t: Math.round(performance.now() - _t0log), txt: String(txt) }; (CC.registro = CC.registro || []).push(e); if (CC.registro.length > 300) CC.registro.shift();
    try { const el = jan && jan.querySelector('[data-log]'); if (el) { const d = document.createElement('div'); d.textContent = (e.t / 1000).toFixed(1).padStart(6) + ' s  ' + e.txt; el.appendChild(d); el.scrollTop = el.scrollHeight; } } catch (er) { /* ignora */ }
  }
  /* o carregamento por distância fica parado enquanto monta tudo e enquanto compilado (senão desmonta o que está longe) */
  (function ligarSS() {
    const SS = window.SceneStreamer; if (!SS || typeof SS.quadro !== 'function') { setTimeout(ligarSS, 1000); return; } if (SS._comp355) return; SS._comp355 = true;
    const q0 = SS.quadro, d0 = SS._descarregar;
    SS.quadro = function (eng) { if (segurar && segurar === eng) return; return q0.apply(this, arguments); };
    if (typeof d0 === 'function') SS._descarregar = function (eng) { if (segurar && segurar === eng) return 0; return d0.apply(this, arguments); };
  })();
  let trabalhando = false, cancelar = false;

  async function compilar(opc, aoProgresso) {
    const V = V3(), eng = V && V._engine; if (!eng || !eng._ready || !eng._group || !eng.THREE) throw new Error('Abra o "Ver em 3D" primeiro.');
    if (eng.mode === 'wireframe') throw new Error('No modo aramado não há o que compilar.');
    if (trabalhando) throw new Error('Já está compilando.');
    trabalhando = true; cancelar = false;
    const O = Object.assign({}, OPC, opc || {}), T = eng.THREE;
    const t0 = performance.now(); CC.estat = { fases: {} }; CC.registro = []; _t0log = t0;
    const prog = (f, txt) => { if (txt && !/^(Voxels|Raios|Fundindo|Malhas fundidas|Montando o cenário inteiro):/.test(txt)) log(txt); try { aoProgresso && aoProgresso(f, txt); } catch (e) { /* ignora */ } };
    try {
      if (st) sair('recompilar');
      prog(0.01, 'Medindo como está agora…');
      const antes = await medir(eng, 30);
      /* 0. cenário inteiro montado (o carregamento por distância monta só o que está perto; o compilado precisa de tudo) */
      let carga = null;
      if (O.montarTudo) {
        const SS = window.SceneStreamer, ss = eng._ss, c = eng._config || {};
        if (SS && ss && ss.fila && ss.fila.length && typeof SS._montar === 'function') {
          carga = { c, a: c.cargaPorDistancia, d: c.descarregarLonge }; c.cargaPorDistancia = false; c.descarregarLonge = false;
          /* [355ª] "ficou em 'Montando o cenário inteiro: 76 de 151' e não saiu disso": o carregamento por distância seguia rodando a cada quadro e
             DESMONTAVA o que estava longe (devolvendo à fila) enquanto o compilador montava — a fila nunca esvaziava. Agora ele fica segurado
             (SceneStreamer.quadro/_descarregar) durante a montagem e enquanto o modo compilado estiver ativo, e há um vigia: 5 s sem a fila
             diminuir → para e diz o porquê. */
          segurar = eng;
          const total = ss.fila.length; let tq0 = performance.now(), menor = ss.fila.length, tMenor = performance.now(), feitos0 = ss.feitos || 0;
          log('Montando o cenário inteiro: ' + total + ' peças na fila do carregamento por distância');
          while (ss.fila.length) {
            ss.tSetup = performance.now(); ss.raio = Infinity;
            try { SS._montar(eng, 60); } catch (e) { log('⚠️ Erro ao montar uma peça: ' + ((e && e.message) || e)); break; }
            if (ss.fila.length < menor) { menor = ss.fila.length; tMenor = performance.now(); }
            else if (performance.now() - tMenor > 5000) { log('⚠️ A fila parou em ' + ss.fila.length + ' peças por 5 s (algo devolve peças à fila); seguindo com o que já está montado'); break; }
            if (performance.now() - tq0 > 200) { tq0 = performance.now(); prog(0.02, 'Montando o cenário inteiro: ' + (total - ss.fila.length) + ' de ' + total + ' (' + ((ss.feitos || 0) - feitos0) + ' processadas)'); await pausa(); if (cancelar) break; }
          }
          try { SS._setup(eng); } catch (e) { /* ignora */ }
          CC.estat.montadas = total - ss.fila.length; log('Montadas ' + CC.estat.montadas + ' de ' + total + ' peças (' + ((performance.now() - t0) / 1000).toFixed(1) + ' s)');
        }
      }
      CC._carga = carga;
      /* 1. peças */
      prog(0.03, 'Separando o que não se mexe do que vive (portas, PCs, carros…)');
      eng._group.updateMatrixWorld(true);
      const comp = [], vivos = [], cx0 = new T.Box3();
      const fs = eng._group.children;
      for (let i = 0; i < fs.length; i++) {
        const top = fs[i], u = top.userData || {}; if (u.assadorRaiz) continue;
        const { ref, tipo } = refDe(top);
        const caixa = new T.Box3().setFromObject(top); if (caixa.isEmpty()) continue;
        const cl = classe(ref, tipo);
        if (!ref || (ref.tipo && MOVEL.test(ref.tipo))) continue;
        const rt = eng._doorRuntime && ref.id != null ? eng._doorRuntime.get(ref.id) : null;
        if (O.fundir && compilavel(eng, top, ref, tipo)) { comp.push({ top, ref, tipo, caixa, cl, rt }); if (rt) vivos.push({ top, ref, tipo, caixa, cl }); }
        else vivos.push({ top, ref, tipo, caixa, cl });
        if ((i & 2047) === 2047) await pausa();
      }
      CC.estat.compilaveis = comp.length; CC.estat.vivos = vivos.length; log(comp.length + ' peças paradas (serão fundidas) e ' + vivos.length + ' vivas (portas, PCs… ficam soltas; o PVS liga/desliga)');
      /* 2. superfícies que tapam (triângulos em coordenadas do mundo) e os limites da grade */
      prog(0.08, 'Procurando as superfícies que tapam a visão (paredes, lajes, coberturas)');
      const ocl = []; const lim = new T.Box3();
      const juntaOcl = (it) => {
        const nome = String((it.ref && (it.ref.tipo || it.ref.material)) || '').toLowerCase(); if (NAO_OCLUI.test(nome)) return;
        it.top.traverse((n) => {
          if (!n.isMesh || n.isInstancedMesh || !n.geometry || !n.geometry.attributes || !n.geometry.attributes.position) return;
          const mats = Array.isArray(n.material) ? n.material : [n.material]; if (!mats.every(opaco)) return;
          if (n.visible === false && !(n.userData && (n.userData.assadorUiFolha))) { let p = n; let ok = true; while (p && p !== it.top) { if (p.visible === false && !(p.userData && p.userData.assadorUiFolha)) { ok = false; break; } p = p.parent; } if (!ok) return; }
          if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
          const b = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld), s = b.getSize(new T.Vector3());
          const grandes = (s.x >= 1 ? 1 : 0) + (s.y >= 1 ? 1 : 0) + (s.z >= 1 ? 1 : 0); if (grandes < 2) return;
          ocl.push({ n, cl: it.cl }); lim.union(b);
        });
      };
      comp.forEach(juntaOcl); vivos.forEach((it) => { if (!(it.ref && it.ref.tipo && /^(pc_|monitor|teclado|mouse|gabinete|notebook)/.test(it.ref.tipo))) juntaOcl(it); });
      if (lim.isEmpty()) comp.concat(vivos).forEach((it) => lim.union(it.caixa));
      if (lim.isEmpty()) throw new Error('Nada no cenário para compilar.');
      lim.min.x -= O.margem; lim.min.z -= O.margem; lim.max.x += O.margem; lim.max.z += O.margem; lim.min.y = Math.min(lim.min.y, 0) - 0.5; lim.max.y += 1; const topoCont = lim.max.y; lim.max.y += 12;   /* [355ª] folga em cima: os pontos da faixa "alto" (vista de cima) ficam dentro da grade — fora dela os raios não saíam e a célula ficava vazia (tudo sumia) */
      let VX = O.voxel; const tam = lim.getSize(new T.Vector3());
      while ((tam.x / VX) * (tam.y / VX) * (tam.z / VX) > 48e6) VX *= 1.2;
      const nx = Math.ceil(tam.x / VX), ny = Math.ceil(tam.y / VX), nz = Math.ceil(tam.z / VX), gx0 = lim.min.x, gy0 = lim.min.y, gz0 = lim.min.z;
      CC.estat.voxel = +VX.toFixed(3); CC.estat.grade = nx + '×' + ny + '×' + nz;
      /* regiões (tiles) — iguais para a fusão e para o PVS */
      const RG = O.regiao, FX = O.faixa, ntx = Math.max(1, Math.ceil(tam.x / RG)), nty = Math.max(1, Math.ceil(tam.y / FX)), ntz = Math.max(1, Math.ceil(tam.z / RG)), nTiles = ntx * nty * ntz;
      const tileDe = (x, y, z) => { const a = Math.floor((x - gx0) / RG), b = Math.floor((y - gy0) / FX), c = Math.floor((z - gz0) / RG); if (a < 0 || b < 0 || c < 0 || a >= ntx || b >= nty || c >= ntz) return -1; return (b * ntz + c) * ntx + a; };
      const faixaTiles = (bx) => { const a0 = Math.max(0, Math.floor((bx.min.x - gx0) / RG)), a1 = Math.min(ntx - 1, Math.floor((bx.max.x - gx0) / RG)), b0 = Math.max(0, Math.floor((bx.min.y - gy0) / FX)), b1 = Math.min(nty - 1, Math.floor((bx.max.y - gy0) / FX)), c0 = Math.max(0, Math.floor((bx.min.z - gz0) / RG)), c1 = Math.min(ntz - 1, Math.floor((bx.max.z - gz0) / RG)); if (a1 < a0 || b1 < b0 || c1 < c0) return null; const out = []; for (let b = b0; b <= b1; b++) for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) out.push((b * ntz + c) * ntx + a); return out; };
      /* 3. voxels */
      prog(0.12, 'Montando a grade de voxels (' + nx + '×' + ny + '×' + nz + ', ' + VX.toFixed(2) + ' m)');
      const vox = new Uint8Array(nx * ny * nz); const v3 = [new T.Vector3(), new T.Vector3(), new T.Vector3()]; let nTri = 0, tq = performance.now();
      const marca = (x, y, z, b) => { const ix = Math.floor((x - gx0) / VX), iy = Math.floor((y - gy0) / VX), iz = Math.floor((z - gz0) / VX); if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return; vox[(iy * nz + iz) * nx + ix] |= b; };
      for (let k = 0; k < ocl.length; k++) {
        const { n, cl } = ocl[k], g = n.geometry, P = g.attributes.position, I = g.index, e = n.matrixWorld, cnt = I ? I.count : P.count;
        const dr = g.drawRange || { start: 0, count: Infinity }, s0 = Math.max(0, dr.start || 0), s1 = Math.min(cnt, Number.isFinite(dr.count) ? s0 + dr.count : cnt);
        for (let i = s0; i + 2 < s1; i += 3) {
          for (let j = 0; j < 3; j++) { const vi = I ? I.getX(i + j) : i + j; v3[j].set(P.getX(vi), P.getY(vi), P.getZ(vi)).applyMatrix4(e); }
          const a = v3[0], b = v3[1], c = v3[2], L = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), m = Math.max(1, Math.ceil(L / (VX * 0.45)));
          for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { const u = p / m, w = q / m; marca(a.x + (b.x - a.x) * u + (c.x - a.x) * w, a.y + (b.y - a.y) * u + (c.y - a.y) * w, a.z + (b.z - a.z) * u + (c.z - a.z) * w, cl); }
          nTri++;
        }
        if (performance.now() - tq > 200) { tq = performance.now(); prog(0.12 + 0.1 * (k / ocl.length), 'Voxels: ' + k + ' de ' + ocl.length + ' malhas, ' + nTri + ' triângulos'); await pausa(); if (cancelar) throw new Error('cancelado'); }
      }
      CC.estat.triOclusores = nTri; CC.estat.malhasOclusoras = ocl.length; log('Voxels: ' + ocl.length + ' malhas que tapam, ' + nTri.toLocaleString('pt-BR') + ' triângulos, grade ' + nx + '×' + ny + '×' + nz + ' de ' + VX.toFixed(2) + ' m');
      let temCl = 0; for (let i = 0; i < vox.length; i += 7) temCl |= vox[i];
      CC.estat.fases.voxels = Math.round(performance.now() - t0);
      /* 4. células de visão: faixas de altura (3 m) com chão embaixo; a de cima = "alto" (panorâmica) */
      prog(0.23, 'Escolhendo as células de visão (onde a câmera pode estar)');
      const C = O.celula, ncx = Math.ceil(tam.x / C), ncz = Math.ceil(tam.z / C), X0 = gx0, Z0 = gz0, Y0 = Math.max(gy0, Math.floor(gy0 / FX) * FX);
      const topo = topoCont, nNiv = Math.max(1, Math.ceil((topo - Y0) / FX)) + 1;   /* + "alto" */
      const alturas = []; for (let k = 0; k < nNiv - 1; k++) alturas.push([Y0 + k * FX + 1.0, Y0 + k * FX + 2.2]); alturas.push([topo + 2, topo + 8]);
      const coluna = new Uint8Array(ncx * ncz);   /* tem algo (qualquer voxel) perto, em planta */
      for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) { const o = (iy * nz + iz) * nx; for (let ix = 0; ix < nx; ix++) if (vox[o + ix]) { const cx = Math.floor((gx0 + (ix + 0.5) * VX - X0) / C), cz = Math.floor((gz0 + (iz + 0.5) * VX - Z0) / C); if (cx >= 0 && cz >= 0 && cx < ncx && cz < ncz) coluna[cz * ncx + cx] = 1; } }
      const temChao = (cx, cz, k) => {   /* superfície para pisar entre −1 m e +0,6 m da base da faixa k */
        const yb = Y0 + k * FX, iy0 = Math.max(0, Math.floor((yb - 1 - gy0) / VX)), iy1 = Math.min(ny - 1, Math.floor((yb + 0.6 - gy0) / VX));
        const ix0 = Math.max(0, Math.floor((X0 + cx * C - gx0) / VX)), ix1 = Math.min(nx - 1, Math.floor((X0 + (cx + 1) * C - gx0) / VX)), iz0 = Math.max(0, Math.floor((Z0 + cz * C - gz0) / VX)), iz1 = Math.min(nz - 1, Math.floor((Z0 + (cz + 1) * C - gz0) / VX));
        for (let iy = iy0; iy <= iy1; iy++) for (let iz = iz0; iz <= iz1; iz++) { const o = (iy * nz + iz) * nx; for (let ix = ix0; ix <= ix1; ix++) if (vox[o + ix] & 6) return true; }
        return false;
      };
      const perto = new Uint8Array(ncx * ncz), rM = Math.ceil(O.margem / C);
      for (let cz = 0; cz < ncz; cz++) for (let cx = 0; cx < ncx; cx++) if (coluna[cz * ncx + cx]) for (let dz = -rM; dz <= rM; dz++) for (let dx = -rM; dx <= rM; dx++) { const a = cx + dx, b = cz + dz; if (a >= 0 && b >= 0 && a < ncx && b < ncz) perto[b * ncx + a] = 1; }
      const lut = new Int32Array(nNiv * ncz * ncx).fill(-1), lc = [];
      const nivelChao = Math.max(0, Math.floor((0 - Y0) / FX));
      for (let k = 0; k < nNiv; k++) for (let cz = 0; cz < ncz; cz++) for (let cx = 0; cx < ncx; cx++) {
        if (!perto[cz * ncx + cx]) continue;
        if (k !== nNiv - 1 && k !== nivelChao && !temChao(cx, cz, k)) continue;
        lut[(k * ncz + cz) * ncx + cx] = lc.length / 3; lc.push(cx, cz, k);
      }
      const cels = Int32Array.from(lc), nCel = cels.length / 3; CC.estat.celulas = nCel; CC.estat.niveis = nNiv; log(nCel + ' células de visão de ' + C + ' m em ' + nNiv + ' faixas de altura (a de cima = vista panorâmica)');
      /* variantes: máscara do que TAPA em cada uma */
      const variantes = [{ id: 'tudo', nome: 'Com telhado e com piso', mask: 7, desenha: 7 }];
      if (O.variantes) {
        if (temCl & 4) variantes.push({ id: 'semTelhado', nome: 'Sem telhado', mask: 3, desenha: 3 });
        if (temCl & 2) variantes.push({ id: 'semPiso', nome: 'Sem piso', mask: 5, desenha: 5 });
        if ((temCl & 6) === 6) variantes.push({ id: 'semAmbos', nome: 'Sem telhado e sem piso', mask: 1, desenha: 1 });
      }
      /* 5. PVS (raios) — com tabela guardada */
      let tabela = null;
      if (O.pvs && nCel) {
        let hs = nx * 73856093 ^ ny * 19349663 ^ nz * 83492791;   /* assinatura do MAPA (peças e posições), não da cena montada (LOD, setores) */
        { const m0 = V._map || eng.mapData || {}, f = (v) => Math.round((+v || 0) * 100); ['walls', 'objects', 'portas', 'janelas'].forEach((k) => (m0[k] || []).forEach((e) => { const t = String(e.id || '') + (e.tipo || '') + (e.modelo || ''); for (let i = 0; i < t.length; i++) hs = (hs * 31 + t.charCodeAt(i)) | 0; hs = (hs * 31 + f(e.x != null ? e.x : e.x1) + f(e.y != null ? e.y : e.y1) * 7 + f(e.x2) * 13 + f(e.y2) * 17 + f(e.angulo || e.rotacao) * 19 + f(e.largura) * 23 + f(e.altura || e.height) * 29 + f(e.elevacao || e.y0 || e.elevacaoBase) * 31) | 0; })); }
        const mapa = V._map || eng.mapData || {}, chave = [mapa.id || 'sem-id', hs, VX.toFixed(3), C, RG, FX, O.raios, O.amostras, O.margem, nCel, variantes.map((v) => v.id).join('+'), CC.versao].join('|');
        CC.estat.chave = chave;
        const guardada = await idbGet(chave);
        if (guardada && guardada.offs && guardada.offs.length === variantes.length) { tabela = guardada; CC.estat.daMemoria = true; prog(0.85, 'Tabela de visibilidade já calculada antes (guardada no navegador) — sem refazer os raios'); }
        else {
          const alc = Math.min(250, Math.max(40, (eng._renderDistance ? eng._renderDistance() : 150)));
          const tX = new Int32Array(nx), tY = new Int32Array(ny), tZ = new Int32Array(nz);
          for (let i = 0; i < nx; i++) tX[i] = Math.min(ntx - 1, Math.floor(((i + 0.5) * VX) / RG)); for (let i = 0; i < ny; i++) tY[i] = Math.min(nty - 1, Math.floor(((i + 0.5) * VX) / FX)); for (let i = 0; i < nz; i++) tZ[i] = Math.min(ntz - 1, Math.floor(((i + 0.5) * VX) / RG));
          const G = { vox, nx, ny, nz, gx0, gy0, gz0, V: VX, tX, tY, tZ, ntx, ntz, nTiles, raios: O.raios, amostras: O.amostras, alturas, celula: C, X0, Z0, alcance: alc };
          const tR = performance.now(), totalRaios = nCel * O.amostras * O.raios * variantes.length;
          const res = await rodarRaios(G, cels, variantes.map((v) => v.mask), (f) => { const s = (performance.now() - tR) / 1000, falta = f > 0.02 ? s / f - s : 0; prog(0.25 + 0.6 * f, 'Raios: ' + Math.round(f * nCel) + ' de ' + nCel + ' células · ' + (totalRaios / 1e6).toFixed(1) + ' milhões de raios' + (CC.estat.workers ? ' em ' + CC.estat.workers + ' núcleos' : ' (sem Worker)') + (falta ? ' · falta ~' + Math.ceil(falta) + ' s' : '')); }, () => cancelar);
          if (cancelar) throw new Error('cancelado');
          CC.estat.msRaios = Math.round(performance.now() - tR); CC.estat.raios = totalRaios; log((totalRaios / 1e6).toFixed(1) + ' milhões de raios em ' + (CC.estat.msRaios / 1000).toFixed(1) + ' s (' + (CC.estat.workers ? CC.estat.workers + ' núcleos' : 'na página: ' + (CC.estat.semWorker || '')) + ')');
          /* + vizinhas (8) do mesmo nível — conservador ao andar dentro da célula */
          { let nv = 0; for (let c = 0; c < nCel; c++) { if (res.every((R) => !R[c] || !R[c].length)) { lut[(cels[c * 3 + 2] * ncz + cels[c * 3 + 1]) * ncx + cels[c * 3]] = -1; nv++; } } CC.estat.celulasVazias = nv; if (nv) log('⚠️ ' + nv + ' células sem nenhum ponto válido (dentro de paredes): ali tudo aparece'); }
          prog(0.86, 'Juntando as células vizinhas (conservador)');
          const U16 = nTiles < 65536; const offs = [], tiles = [];
          const marcaT = new Int32Array(nTiles); let sT = 0;
          for (let v = 0; v < variantes.length; v++) {
            const R = res[v], off = new Uint32Array(nCel + 1); let tot = 0; const partes = new Array(nCel);
            for (let c = 0; c < nCel; c++) {
              sT++; const cx = cels[c * 3], cz = cels[c * 3 + 1], k = cels[c * 3 + 2], acc = [];
              for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = cx + dx, b = cz + dz; if (a < 0 || b < 0 || a >= ncx || b >= ncz) continue; const j = lut[(k * ncz + b) * ncx + a]; if (j < 0 || !R[j]) continue; const L = R[j]; for (let q = 0; q < L.length; q++) { const t = L[q]; if (marcaT[t] !== sT) { marcaT[t] = sT; acc.push(t); } } }
              partes[c] = acc; tot += acc.length; off[c + 1] = tot;
            }
            const arr = U16 ? new Uint16Array(tot) : new Uint32Array(tot); for (let c = 0; c < nCel; c++) arr.set(partes[c], off[c]);
            offs.push(off); tiles.push(arr);
          }
          tabela = { offs, tiles, criada: new Date().toISOString(), msRaios: CC.estat.msRaios, raios: totalRaios };
          idbPut(chave, tabela).then((ok) => { CC.estat.guardada = !!ok; });
        }
      }
      CC.estat.fases.pvs = Math.round(performance.now() - t0);
      /* 6. fusão por região e material (+ instâncias) */
      prog(0.88, 'Fundindo as peças por região e material');
      const F = window.Assador && Assador._fusao; if (O.fundir && !F) throw new Error('A fusão do Assador não está carregada.');
      const raiz = new T.Group(); raiz.name = 'compilado354'; raiz.userData.comp354 = true; raiz.userData.semPick = true;
      const itens = [];   /* { tipo: 'malha'|'vivo', obj | malhas[], tiles[], cl, transp, cx, cy, cz } */
      const escondidos = [];
      if (O.fundir && comp.length) {
        const baldes = new Map(), cand = new Map(); let tq2 = performance.now();
        var porId = new Map(), portas = [];
        for (let i = 0; i < comp.length; i++) {
          const it = comp[i], ctr = it.caixa.getCenter(new T.Vector3()), tl = tileDe(ctr.x, ctr.y, ctr.z) < 0 ? 'F' : (Math.floor((ctr.x - gx0) / O.regiaoFusao) + ',' + Math.floor((ctr.y - gy0) / O.faixaFusao) + ',' + Math.floor((ctr.z - gz0) / O.regiaoFusao)), top = it.top;
          let inteiro = true; const folhas = [];
          /* porta/janela que abre: as partes que se mexem (folha, maçaneta, pivôs do runtime) ficam de fora */
          /* porta/janela que abre: a folha FECHADA também é fundida (como no 🔥 Assar); quando ela começa a se mexer, sai da malha na hora */
          const excl = new Set(); let moveis = null; if (it.rt) { inteiro = false; moveis = []; for (const k in it.rt) { const o = it.rt[k]; if (o && o.isObject3D && o !== top) moveis.push(o); else if (o && o.mesh && o.mesh.isObject3D) moveis.push(o.mesh); }   /* [355ª] + folha2_265.mesh, pino325.mesh */ }
          const visivel = (n) => { let p = n; while (p && p !== top) { const pu = p.userData || {}; if (p.visible === false && !pu.assadorUiFolha) return false; p = p.parent; } return true; };   /* o nó de topo não conta: quem liga/desliga ele são os cortes (distância, setores, orçamento) */
          const anda = (n) => {
            if (excl.has(n)) { inteiro = false; return; }
            if (n.isLight || n.isPoints || n.isLine || n.isSprite) inteiro = false;
            else if (n.isMesh) {
              const drawM = (Array.isArray(n.material) ? n.material : [n.material]).some(F.desenha);
              if (!visivel(n) || !F.folhaOk(n)) { if (drawM) inteiro = false; }
              else {
                const r = F.partesDe(n, n.matrixWorld);
                if (!r.todas) inteiro = false;
                else if (r.out.length) {
                  r.out.forEach((p2) => {
                    p2.no354 = n;
                    const ch = F.chaveMat(p2.mat), base = tl + '|' + it.cl + '|' + ch, limI = p2.g.index ? p2.g.index.count : p2.g.attributes.position.count;
                    if (O.instancias && p2.s === 0 && p2.c === limI) { const k2 = base + '|' + geoHash(p2.g); let L = cand.get(k2); if (!L) { L = []; cand.set(k2, L); } L.push(p2); return; }
                    let b = baldes.get(base); if (!b) { b = []; baldes.set(base, b); } b.push(p2);
                  });
                  folhas.push(n);
                }
              }
            }
            for (let c = 0; c < n.children.length; c++) anda(n.children[c]);
          };
          anda(top);
          if (folhas.length) { escondidos.push({ top, inteiro, folhas }); porId.set(it.ref.id, folhas); }
          if (moveis && moveis.length) { const dentro = new Set(); moveis.forEach((o) => o.traverse((c) => dentro.add(c))); const fm = folhas.filter((n) => dentro.has(n)); if (fm.length) portas.push({ id: it.ref.id, moveis, folhas: fm, chave: poseDe(moveis), solta: false }); }
          if (performance.now() - tq2 > 200) { tq2 = performance.now(); prog(0.88 + 0.05 * (i / comp.length), 'Fundindo: ' + i + ' de ' + comp.length + ' peças'); await pausa(); if (cancelar) throw new Error('cancelado'); }
        }
        const novoItem = (obj, base, transp) => { const [tl, cl] = base.split('|'); obj.geometry.computeBoundingBox && !obj.isInstancedMesh && obj.geometry.computeBoundingBox(); const bx = obj.isInstancedMesh ? (obj.computeBoundingBox && obj.computeBoundingBox(), obj.boundingBox || new T.Box3().setFromObject(obj)) : obj.geometry.boundingBox; const c3 = bx.getCenter(new T.Vector3()); itens.push({ tipo: 'malha', obj, tiles: tl === 'F' ? null : faixaTiles(bx), cl: +cl, transp, cx: c3.x, cz: c3.z }); };
        cand.forEach((ps, k2) => {
          const base = k2.slice(0, k2.lastIndexOf('|'));
          const nv0 = (ps[0].g.attributes.position && ps[0].g.attributes.position.count) || 0;   /* como no 🔥 Assar (341ª): instância só com MUITAS cópias ou geometria pesada; senão a fusão sai mais barata (1 chamada a menos) */
          if (ps.length < 8 || (ps.length < 32 && nv0 * ps.length < 60000)) { let b = baldes.get(base); if (!b) { b = []; baldes.set(base, b); } ps.forEach((p) => b.push(p)); return; }
          const vc = F.corPorVertice(ps[0].mat), mat = vc ? ps[0].mat.clone() : ps[0].mat; if (vc) { mat.vertexColors = false; mat.color.setRGB(1, 1, 1); mat.userData = Object.assign({}, mat.userData, { comp354: true }); }
          const im = new T.InstancedMesh(ps[0].g, mat, ps.length), cor = new T.Color();
          const inst354 = new Map(); ps.forEach((p, i) => { im.setMatrixAt(i, p.rel); if (vc) im.setColorAt(i, cor.setRGB(p.cor[0], p.cor[1], p.cor[2])); if (p.no354) inst354.set(p.no354, i); });
          im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); if (im.computeBoundingBox) im.computeBoundingBox();
          im.castShadow = ps.some((p) => p.cast); im.receiveShadow = ps.some((p) => p.rec); im.userData = { comp354: true, comp354Inst: true, semPick: true, semOrcamento: true, n: ps.length, inst354 };
          im.matrixAutoUpdate = false; raiz.add(im); novoItem(im, base, !!mat.transparent); CC.estat.instancias = (CC.estat.instancias || 0) + 1; CC.estat.copias = (CC.estat.copias || 0) + ps.length;
        });
        let nb = 0;
        for (const [base, ps] of baldes) {
          const vc = F.corPorVertice(ps[0].mat), r = F.mesclar(T, ps, vc), ms = new T.Mesh(r.geo, F.materialDoBalde(ps[0].mat, F.chaveMat(ps[0].mat)));
          ms.castShadow = ps.some((p) => p.cast); ms.receiveShadow = ps.some((p) => p.rec); ms.userData = { comp354: true, semPick: true, semOrcamento: true, partes: ps.length };
          ms.matrixAutoUpdate = false; raiz.add(ms); novoItem(ms, base, !!ms.material.transparent);
          ++nb; if (performance.now() - tq2 > 200) { tq2 = performance.now(); prog(0.93 + 0.03 * (nb / baldes.size), 'Malhas fundidas: ' + nb + ' de ' + baldes.size); await pausa(); }
        }
        CC.estat.malhas = raiz.children.length; log('Fusão: ' + comp.length + ' peças → ' + raiz.children.length + ' malhas' + (CC.estat.instancias ? ' (' + CC.estat.instancias + ' instanciadas)' : ''));
      }
      /* peças vivas (ficam como estão; o PVS liga/desliga as malhas delas) */
      vivos.forEach((it) => { const ms = []; it.top.traverse((n) => { if (n.isMesh || n.isLine || n.isPoints || n.isSprite) ms.push(n); }); if (!ms.length) return; const c3 = it.caixa.getCenter(new T.Vector3()); itens.push({ tipo: 'vivo', malhas: ms, tiles: faixaTiles(it.caixa), cl: it.cl, transp: false, cx: c3.x, cz: c3.z }); });
      CC.estat.fases.fusao = Math.round(performance.now() - t0);
      /* 7. trocar: originais fora do desenho, compilado dentro */
      prog(0.965, 'Trocando a cena de edição pela compilada');
      /* o 🔥 Assar fica em pausa e a malha dele fora do desenho: o compilado desenha tudo que ele desenhava (regiões menores, para o PVS) */
      const compTops = new Set(), compFolhas = new Set();
      escondidos.forEach((h) => {
        const u = h.top.userData;
        if (h.inteiro) {
          compTops.add(h.top);
          if (!u.assadorUiFora) { u.assadorUiFora = true; u.assadorUiVis = h.top.visible; u.comp354Fora = true; h.top.visible = false; h.top.matrixWorldAutoUpdate = false; }
        } else h.folhas.forEach((n) => { compFolhas.add(n); if (!n.userData.assadorUiFolha) { n.userData.assadorUiFolha = true; n.userData.comp354Folha = true; n.visible = false; } });
        if (!u.asOrc) { u.asOrc = true; u.comp354Orc = true; }
      });
      escondidos.forEach((h) => { if (h.inteiro) h.folhas.forEach((n) => compFolhas.add(n)); });
      /* o que o Assador tinha tirado do desenho e o compilado não fundiu (folha de porta, peça parcial): volta a ser desenhado sozinho */
      let reex = 0;
      for (let i = 0; i < fs.length; i++) {
        const top = fs[i], u = top.userData || {}; if (u.assadorRaiz) continue;
        if (u.assadorUiFora && !compTops.has(top)) { delete u.assadorUiFora; top.visible = u.assadorUiVis !== false; delete u.assadorUiVis; top.matrixWorldAutoUpdate = true; top.matrixWorldNeedsUpdate = true; u.comp354Reex = true; reex++; }
        top.traverse((n) => { if (n !== top && n.userData && n.userData.assadorUiFolha && !compFolhas.has(n)) { delete n.userData.assadorUiFolha; n.visible = true; n.userData.comp354Reex = true; reex++; } });
      }
      CC.estat.reexibidos = reex; if (reex) log(reex + ' partes que o 🔥 Assar escondia e não entraram na fusão voltam a ser desenhadas sozinhas');
      const AS = window.Assador; let pq = null;
      if (eng._as && eng._as.raiz) { eng._as.raiz.userData.comp354Vis = eng._as.raiz.visible; eng._as.raiz.visible = false; }
      try { const L = window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro; if (L) { const i = L.findIndex((f) => /_sigFilhos/.test(String((f && f._orig) || f)))   /* o painel ⏱ Quadro envolve os ganchos (_orig) */; if (i >= 0) { pq = { L, f: L[i] }; L[i] = function assadorEmPausa354() {}; pq.p = L[i]; } } } catch (e) { /* ignora */ }
      void AS;
      eng.scene.add(raiz); raiz.updateMatrixWorld(true);
      if (O.matrizes) { raiz.matrixAutoUpdate = false; raiz.matrixWorldAutoUpdate = false; raiz.children.forEach((m) => { m.matrixAutoUpdate = false; }); }
      /* índices das regiões → itens */
      const tileItens = new Array(nTiles); const sempre = [];
      itens.forEach((it, i) => { if (!it.tiles || !it.tiles.length) { sempre.push(i); return; } it.tiles.forEach((t) => { (tileItens[t] || (tileItens[t] = [])).push(i); }); });
      /* vidros: versão opaca para longe */
      if (O.vidrosLonge) itens.forEach((it) => { if (it.tipo === 'malha' && it.transp) { const m0 = it.obj.material, mo = m0.clone(); mo.transparent = false; mo.opacity = 1; mo.depthWrite = true; mo.userData = Object.assign({}, m0.userData, { comp354Opaco: true }); it.mt = m0; it.mo = mo; } });
      st = {
        eng, T, raiz, itens, escondidos, sempre, tileItens, opc: O, antes, tabela, variantes, var: 0, lut, nNiv, ncx, ncz, X0, Z0, Y0, C, FX, topo,
        vis: new Uint8Array(itens.length), carimbo: new Int32Array(itens.length), S: 0, cel: -2, ate: topo + 15,
        nCel, nTiles, sombra: null, quadros: 0, pq, carga, portas: (typeof portas !== 'undefined' && portas) || [], tPortas: 0, porId: (typeof porId !== 'undefined' && porId) || new Map(),
      };
      st.vis.fill(1);
      /* 8. ganchos de tempo de execução (por instância do motor: sem "se está ligado" a cada quadro) */
      const proto = Object.getPrototypeOf(eng);
      if (O.pvs && tabela) {
        const base = proto._updateSectorOcclusionCulling;
        eng._updateSectorOcclusionCulling = function (camera) {
          const c = cfg(), a = c.oclusaoParedes, g = c.oclusaoGPU; c.oclusaoParedes = false; c.oclusaoGPU = false;
          let r; try { r = base ? base.call(this, camera) : undefined; } finally { if (a === undefined) delete c.oclusaoParedes; else c.oclusaoParedes = a; if (g === undefined) delete c.oclusaoGPU; else c.oclusaoGPU = g; }
          quadroPVS(this.camera3.position); return r;
        };
        try { if (window.OclusaoCena) { OclusaoCena.mostrarTudo(eng); OclusaoCena.mostrarTudoGPU(eng); } } catch (e) { /* ignora */ }
      }
      if (O.sombras && eng.renderer && eng.renderer.shadowMap && eng.renderer.shadowMap.enabled) congelarSombra(eng);
      if (O.shaders) { prog(0.975, 'Compilando os shaders antes'); try { const R = eng.renderer; if (R.compileAsync) await R.compileAsync(eng.scene, eng.camera3); else R.compile(eng.scene, eng.camera3); } catch (e) { /* ignora */ } }
      vigiar(eng);
      if (st.portas.length) {
        const ud = proto._updateDoorAnimations;
        if (typeof ud === 'function') eng._updateDoorAnimations = function () { const r = ud.apply(this, arguments); vigiarPortas(); return r; };
      }
      CC.estat.fases.pronto = Math.round(performance.now() - t0);
      prog(0.985, 'Medindo depois…');
      const depois = await medir(eng, 30);
      st.depois = depois; st.ms = Math.round(performance.now() - t0);
      CC.ultimo = { antes, depois, ms: st.ms, estat: Object.assign({}, CC.estat) };
      prog(1, 'Pronto: modo compilado ativo.');
      try { window.dispatchEvent(new CustomEvent('compilador354', { detail: { ativo: true } })); } catch (e) { /* ignora */ }
      return CC.ultimo;
    } catch (e) {
      if (st && !st.depois) { try { sair('erro'); } catch (er) { /* ignora */ } }
      if (!st) { segurar = null; if (CC._carga) { CC._carga.c.cargaPorDistancia = CC._carga.a; CC._carga.c.descarregarLonge = CC._carga.d; } }
      log('⛔ ' + ((e && e.message) || e));
      throw e;
    } finally { trabalhando = false; }
  }

  /* ───────────────────────────── tempo de execução ───────────────────────────── */
  function quadroPVS(p) {
    const s = st; if (!s) return;
    let id = -1;
    const fx = (p.x - s.X0) / s.C, fz = (p.z - s.Z0) / s.C;
    if (fx >= 0 && fz >= 0 && fx < s.ncx && fz < s.ncz && p.y >= s.Y0 && p.y < s.ate) {
      let k = Math.floor((p.y - s.Y0) / s.FX); if (k > s.nNiv - 2) k = s.nNiv - 1;
      id = s.lut[(k * s.ncz + (fz | 0)) * s.ncx + (fx | 0)];
    }
    if (id !== s.cel) aplicar(id);
  }
  function mostrarItem(it, on) {
    if (it.tipo === 'malha') { it.obj.visible = on; return; }
    const L = it.malhas;
    if (on) { for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.userData._pvs354) { o.userData._pvs354 = 0; o.layers.mask |= 1; } } }
    else { for (let i = 0; i < L.length; i++) { const o = L[i]; if (!o.userData._pvs354 && (o.layers.mask & 1)) { o.userData._pvs354 = 1; o.layers.mask &= ~1; } } }
  }
  /* muda de célula: carimba os itens das regiões vistas (sem alocar), liga os carimbados e desliga quem estava ligado e não foi carimbado.
     Só roda quando a câmera troca de célula (não a cada quadro). */
  function aplicar(id) {
    const s = st; s.cel = id; s.S++; const S = s.S, it = s.itens, des = s.variantes[s.var].desenha;
    if (id < 0 || !s.tabela) { for (let i = 0; i < it.length; i++) s.carimbo[i] = S; }
    else {
      const off = s.tabela.offs[s.var], tl = s.tabela.tiles[s.var], a = off[id], b = off[id + 1];
      for (let q = a; q < b; q++) { const L = s.tileItens[tl[q]]; if (!L) continue; for (let j = 0; j < L.length; j++) s.carimbo[L[j]] = S; }
      for (let j = 0; j < s.sempre.length; j++) s.carimbo[s.sempre[j]] = S;
    }
    for (let i = 0; i < it.length; i++) {
      const on = s.carimbo[i] === S && (it[i].cl & des) !== 0;
      if (on !== (s.vis[i] === 1)) { s.vis[i] = on ? 1 : 0; mostrarItem(it[i], on); }
    }
    if (s.opc.vidrosLonge) {
      const p = s.eng.camera3.position;
      for (let i = 0; i < it.length; i++) { const x = it[i]; if (!x.mo || !s.vis[i]) continue; const m = Math.hypot(x.cx - p.x, x.cz - p.z) > 20 ? x.mo : x.mt; if (x.obj.material !== m) x.obj.material = m; }
    }
  }
  function trocarVariante(i) {
    if (!st || !st.variantes[i]) return; st.var = i; st.cel = -2; quadroPVS(st.eng.camera3.position);
    if (!st.opc.pvs || !st.tabela) aplicar(-1);
  }
  function congelarSombra(eng) {
    const S = st.sombra = { suja: true, k: 0, tx: NaN, tz: NaN, sx: NaN, sy: NaN, sz: NaN };
    eng._decidirSombra = function () {
      const R = this.renderer; if (!R || !R.shadowMap || !R.shadowMap.enabled) return false;
      S.k++; const precisa = S.suja || this._sombraForcar || S.k % 120 === 0;
      S.suja = false; this._sombraForcar = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = precisa; if (precisa) S.n = (S.n || 0) + 1; return true;
    };
    eng._updateSombraFollow = function () {
      const dl = this._dirLight; if (!dl || !dl.castShadow || !this.camera3 || !this._sunDir) return;
      const R = Math.max(14, Math.min(40, this._renderDistance() * 0.5)) * 1.25, cam = dl.shadow.camera;
      if (cam.right !== R) { cam.left = -R; cam.right = R; cam.top = R; cam.bottom = -R; cam.near = 1; cam.far = 160; cam.updateProjectionMatrix(); S.suja = true; }
      const c = this.camera3.position, passo = R * 0.5, tx = Math.round(c.x / passo) * passo, tz = Math.round(c.z / passo) * passo, sd = this._sunDir;
      if (tx !== S.tx || tz !== S.tz || sd.x !== S.sx || sd.y !== S.sy || sd.z !== S.sz) {
        S.tx = tx; S.tz = tz; S.sx = sd.x; S.sy = sd.y; S.sz = sd.z; S.suja = true;
        dl.target.position.set(tx, 0, tz); dl.target.updateMatrixWorld(); dl.position.set(tx + sd.x * 60, sd.y * 60, tz + sd.z * 60);
      }
    };
  }
  /* mudou a cena → volta ao modo edição (uma vez por motor) */
  function vigiar(eng) {
    const E = window.Engine3D; if (!E || E.prototype._comp354Vigia) return; E.prototype._comp354Vigia = true;
    const s0 = E.prototype.setScene;
    if (typeof s0 === 'function') E.prototype.setScene = function () { if (st && st.eng === this) { try { sair('mudou', 'a cena foi remontada'); } catch (e) { /* ignora */ } } return s0.apply(this, arguments); };
    /* peça compilada refeita (painel, LOD, script): as faixas dela saem da malha fundida e a peça nova é desenhada sozinha — sem sair do modo */
    ['rebuildObjectIncremental', 'syncObjectLive', 'removeObjectIncremental', 'rebuildWallIncremental'].forEach((nome) => {
      const f = E.prototype[nome]; if (typeof f !== 'function') return;
      E.prototype[nome] = function (obj) {
        let era = false;
        if (st && st.eng === this && obj && obj.id != null && st.porId.has(obj.id)) { era = true; try { colapsar(st.porId.get(obj.id)); st.porId.delete(obj.id); CC.estat.refeitas = (CC.estat.refeitas || 0) + 1; } catch (e) { /* ignora */ } }
        const r = f.apply(this, arguments);
        /* a peça nova herda as marcas de "assada" da antiga; com o Assar em pausa, ela é desenhada sozinha */
        if (era && nome !== 'removeObjectIncremental') { const eng = this, id = obj.id; const rx = () => { if (st && st.eng === eng) reexibirId(eng, id); }; rx(); setTimeout(rx, 0); setTimeout(rx, 400); }
        return r;
      };
    });
  }
  const poseDe = (L) => { let k = ''; for (let i = 0; i < L.length; i++) { const o = L[i]; k += o.rotation.x.toFixed(3) + ',' + o.rotation.y.toFixed(3) + ',' + o.rotation.z.toFixed(3) + ',' + o.position.x.toFixed(3) + ',' + o.position.y.toFixed(3) + ',' + o.position.z.toFixed(3) + ';'; } return k; };
  /* folha fundida que começou a se mexer: sai da malha compilada e volta a ser desenhada sozinha (10×/s basta) */
  function vigiarPortas() {
    const s = st; if (!s) return; const ag = performance.now(); if (ag - s.tPortas < 100) return; s.tPortas = ag;
    for (let i = 0; i < s.portas.length; i++) { const d = s.portas[i]; if (d.solta) continue; if (poseDe(d.moveis) !== d.chave) soltar(d.folhas, d); }
  }
  function soltar(folhas, d) {
    if (d) d.solta = true; colapsar(folhas);
    /* peça que estava fora do desenho INTEIRA: passa a ter só as outras folhas escondidas */
    const G = st.eng._group, sol = new Set(folhas), tops = new Set();
    folhas.forEach((n) => { let t = n; while (t && t.parent && t.parent !== G) t = t.parent; if (t && t.parent === G && t.userData.assadorUiFora) tops.add(t); });
    tops.forEach((t) => {
      const u = t.userData, r = (u.pick && u.pick.ref) || null; let id = u.odObjId != null ? u.odObjId : r && r.id;
      const outras = (id != null && st.porId.get(id)) || []; outras.forEach((n) => { if (sol.has(n) || n.userData.assadorUiFolha) return; n.userData.assadorUiFolha = true; n.userData.comp354Folha = true; n.visible = false; });
      if (u.comp354Fora) { delete u.comp354Fora; delete u.assadorUiFora; t.visible = u.assadorUiVis !== false; delete u.assadorUiVis; }
      else { delete u.assadorUiFora; t.visible = true; delete u.assadorUiVis; u.comp354Reex = true; }
      t.matrixWorldAutoUpdate = true; t.matrixWorldNeedsUpdate = true;
    });
    folhas.forEach((n) => { const u = n.userData; if (u.comp354Folha) { delete u.comp354Folha; delete u.assadorUiFolha; n.visible = true; } else if (u.assadorUiFolha) { delete u.assadorUiFolha; n.visible = true; u.comp354Reex = true; } });
    CC.estat.soltas = (CC.estat.soltas || 0) + 1;
  }
  /* gaveta, porta de armário, tampa (interacao.js chama o Assador antes de mexer): o mesmo, na malha compilada */
  (function ligarSoltar() {
    const A = window.Assador; if (!A || typeof A.soltarNo354 !== 'function') { setTimeout(ligarSoltar, 1000); return; } if (A._comp354) return; A._comp354 = true;
    const f0 = A.soltarNo354; A.soltarNo354 = function (eng, no) {
      if (st && st.eng === eng && no) { const fs = []; no.traverse((c) => { if (c.userData && (c.userData.comp354Folha || c.userData.assadorUiFolha)) fs.push(c); }); const d = st.portas.find((p) => !p.solta && p.folhas.some((n) => fs.indexOf(n) >= 0)); if (d) soltar(d.folhas, d); else if (fs.length) soltar(fs, null); }
      return f0.apply(this, arguments);
    };
  })();
  function reexibirId(eng, id) {
    const G = eng._group; if (!G) return;
    for (let i = 0; i < G.children.length; i++) {
      const n = G.children[i], u = n.userData || {}; if (!(u.odObjId === id || (u.pick && u.pick.ref && u.pick.ref.id === id))) continue;
      if (u.comp354Fora) continue;
      if (u.assadorUiFora) { delete u.assadorUiFora; n.visible = u.assadorUiVis !== false; delete u.assadorUiVis; n.matrixWorldAutoUpdate = true; n.matrixWorldNeedsUpdate = true; u.comp354Reex = true; }
      n.traverse((c) => { if (c !== n && c.userData && c.userData.assadorUiFolha && !c.userData.comp354Folha) { delete c.userData.assadorUiFolha; c.visible = true; c.userData.comp354Reex = true; } });
    }
  }
  function colapsar(folhas) {
    const dentro = new Set(folhas); const z = new st.T.Matrix4().makeScale(0, 0, 0);
    st.raiz.children.forEach((m) => {
      const fx = m.geometry && m.geometry.userData && m.geometry.userData.faixas354;
      if (fx && m.geometry.index && !m.isInstancedMesh) { const a = m.geometry.index.array; let mexeu = false; fx.forEach((lst, no) => { if (!dentro.has(no)) return; for (let i = 0; i < lst.length; i += 2) { const s0 = lst[i], c = lst[i + 1], v = a[s0]; for (let j = s0; j < s0 + c; j++) a[j] = v; mexeu = true; } }); if (mexeu) m.geometry.index.needsUpdate = true; }
      const im = m.isInstancedMesh && m.userData.inst354; if (im) { let mexeu = false; im.forEach((i, no) => { if (dentro.has(no)) { m.setMatrixAt(i, z); mexeu = true; } }); if (mexeu) m.instanceMatrix.needsUpdate = true; }
    });
  }
  /* ───────────────────────────── voltar ao modo edição ───────────────────────────── */
  function sair(motivo, detalhe) {
    const s = st; if (!s) return false; st = null; const eng = s.eng;
    delete eng._updateSectorOcclusionCulling; delete eng._decidirSombra; delete eng._updateSombraFollow; delete eng._updateDoorAnimations;
    s.itens.forEach((it) => { if (it.tipo === 'vivo') mostrarItem(it, true); else if (it.mt && it.obj.material !== it.mt) it.obj.material = it.mt; if (it.mo) it.mo.dispose(); });
    s.escondidos.forEach((h) => {
      const u = h.top.userData;
      if (u.comp354Fora) { delete u.comp354Fora; delete u.assadorUiFora; h.top.visible = u.assadorUiVis !== false; delete u.assadorUiVis; h.top.matrixWorldAutoUpdate = true; h.top.matrixWorldNeedsUpdate = true; }
      h.folhas.forEach((n) => { if (n.userData.comp354Folha) { delete n.userData.comp354Folha; delete n.userData.assadorUiFolha; n.visible = true; } });
      if (u.comp354Orc) { delete u.comp354Orc; delete u.asOrc; }
    });
    if (s.raiz.parent) s.raiz.parent.remove(s.raiz);
    if (s.pq) { const i = s.pq.L.indexOf(s.pq.p); if (i >= 0) s.pq.L[i] = s.pq.f; }
    if (s.carga) { s.carga.c.cargaPorDistancia = s.carga.a; s.carga.c.descarregarLonge = s.carga.d; }
    segurar = null;
    if (eng._as && eng._as.raiz && eng._as.raiz.userData.comp354Vis != null) { eng._as.raiz.visible = eng._as.raiz.userData.comp354Vis !== false; delete eng._as.raiz.userData.comp354Vis; }
    try { if (window.Assador) { Assador.refazerTudo(); } } catch (e) { /* ignora */ }
    s.raiz.children.forEach((m) => { if (m.isInstancedMesh) { m.dispose(); if (m.material && m.material.userData && m.material.userData.comp354) m.material.dispose(); } else if (m.geometry) m.geometry.dispose(); });
    try { if (eng.renderer && eng.renderer.shadowMap) { eng.renderer.shadowMap.autoUpdate = true; } eng._sombraForcar = true; } catch (e) { /* ignora */ }
    try { if (window.OclusaoCena) OclusaoCena.refazer(eng); } catch (e) { /* ignora */ }
    if (motivo === 'mudou') toast('🏗️ A cena mudou (' + (detalhe || 'edição') + '): voltou ao modo edição. Compile de novo quando terminar de editar.', { duration: 5000 });
    try { window.dispatchEvent(new CustomEvent('compilador354', { detail: { ativo: false, motivo } })); } catch (e) { /* ignora */ }
    atualizarJanela();
    return true;
  }

  /* ───────────────────────────── janela ───────────────────────────── */
  let jan = null, ivJan = 0;
  const CK = [['montarTudo', 'Montar o cenário inteiro antes', 'O carregamento por distância monta só o que está perto; o compilado precisa de tudo (fica montado enquanto compilado)'], ['fundir', 'Fusão estática (static batching)', 'Peças que não se mexem → poucas malhas por região de 8 m e material'], ['instancias', 'Instâncias automáticas (InstancedMesh)', 'Partes idênticas repetidas 8+ vezes na região → uma malha instanciada'], ['pvs', 'Setorização + PVS (raios)', 'Células de visão de 4 m × faixas de 3 m; milhares de raios por célula descobrem o que é visível de lá; em tempo real só se consulta a tabela'], ['variantes', 'Variantes com/sem telhado e piso', 'Uma tabela para cada combinação que existir no mapa (troca na hora)'], ['sombras', 'Sombra congelada', 'O mapa de sombra só é redesenhado quando a caixa da sombra muda de lugar (ou a cada ~2 s)'], ['matrizes', 'Congelar matrizes', 'matrixAutoUpdate = false nas malhas compiladas; o grupo sai da atualização de matrizes do quadro'], ['shaders', 'Pré-compilar shaders', 'renderer.compileAsync antes de começar'], ['vidrosLonge', 'Vidros distantes sem transparência', 'Malhas de vidro a mais de 20 m da câmera ficam opacas (mais fps, menos fiel)']];
  function lerOpc() { let o = {}; try { o = JSON.parse(localStorage.getItem('compilador354.opc') || '{}'); } catch (e) { /* ignora */ } return Object.assign({}, OPC, o); }
  function gravarOpc(o) { try { localStorage.setItem('compilador354.opc', JSON.stringify(o)); } catch (e) { /* ignora */ } }
  function linhaComp(r) {
    if (!r || !r.antes || !r.depois) return '';
    const p = (a, b) => (a ? Math.round((1 - b / a) * 100) : 0);
    return '<table style="width:100%;font-size:12px;border-collapse:collapse"><tr><th></th><th style="text-align:right">antes</th><th style="text-align:right">depois</th><th style="text-align:right">Δ</th></tr>'
      + '<tr><td>Chamadas de desenho</td><td style="text-align:right">' + r.antes.calls + '</td><td style="text-align:right">' + r.depois.calls + '</td><td style="text-align:right">−' + p(r.antes.calls, r.depois.calls) + '%</td></tr>'
      + '<tr><td>Triângulos</td><td style="text-align:right">' + r.antes.tri.toLocaleString('pt-BR') + '</td><td style="text-align:right">' + r.depois.tri.toLocaleString('pt-BR') + '</td><td style="text-align:right">−' + p(r.antes.tri, r.depois.tri) + '%</td></tr>'
      + '<tr><td>FPS (medido)</td><td style="text-align:right">' + r.antes.fps + '</td><td style="text-align:right">' + r.depois.fps + '</td><td></td></tr></table>';
  }
  function atualizarJanela() {
    if (!jan || !jan.isConnected) return;
    const at = !!st, e = jan.querySelector('[data-est]'), b1 = jan.querySelector('[data-comp]'), b2 = jan.querySelector('[data-sair]'), vs = jan.querySelector('[data-var]');
    if (b1) b1.disabled = trabalhando; if (b2) b2.disabled = !at || trabalhando;
    if (e) e.innerHTML = at ? '<b style="color:#22c55e">● Modo compilado ativo</b>' : '<b style="opacity:.8">○ Modo edição</b>';
    if (vs) { vs.innerHTML = at ? st.variantes.map((v, i) => '<option value="' + i + '"' + (i === st.var ? ' selected' : '') + '>' + esc(v.nome) + '</option>').join('') : '<option>—</option>'; vs.disabled = !at || st.variantes.length < 2; }
    const c = jan.querySelector('[data-res]'); if (c) c.innerHTML = linhaComp(CC.ultimo) + (CC.ultimo ? '<div style="font-size:11.5px;opacity:.85;margin-top:4px">' + esc(resumo(CC.ultimo)) + '</div>' : '');
  }
  function resumo(u) {
    const E = u.estat || {}; const t = [];
    t.push(E.compilaveis + ' peças compiladas em ' + (E.malhas || 0) + ' malhas' + (E.instancias ? ' (' + E.instancias + ' instanciadas, ' + E.copias + ' cópias)' : ''));
    t.push(E.vivos + ' peças vivas (portas, PCs…) ligadas/desligadas pelo PVS');
    if (E.celulas) t.push(E.celulas + ' células de visão em ' + E.niveis + ' faixas; grade ' + E.grade + ' voxels de ' + E.voxel + ' m (' + (E.triOclusores || 0).toLocaleString('pt-BR') + ' triângulos que tapam)');
    if (E.daMemoria) t.push('tabela de visibilidade lida do navegador (já calculada antes)'); else if (E.raios) t.push((E.raios / 1e6).toFixed(1) + ' milhões de raios em ' + (E.msRaios / 1000).toFixed(1) + ' s' + (E.workers ? ' (' + E.workers + ' núcleos)' : ' (na página' + (E.semWorker ? ': ' + E.semWorker : '') + ')'));
    t.push('total ' + (u.ms / 1000).toFixed(1) + ' s');
    return t.join(' · ');
  }
  function abrir() {
    if (jan && jan.isConnected) { jan.remove(); jan = null; return; }
    const o = lerOpc();
    jan = document.createElement('div'); jan.className = 'comp354';
    jan.style.cssText = 'position:fixed;right:16px;top:70px;z-index:10096;width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 90px);overflow:auto;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
    jan.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#334155);cursor:move;position:sticky;top:0;background:inherit;z-index:1"><b style="flex:1">🏗️ Compilar o cenário (tempo real)</b><button type="button" data-x style="background:#dc2626;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="padding:8px 10px;display:flex;flex-direction:column;gap:7px">'
      + '<div style="font-size:12px;opacity:.85">Prepara tudo ANTES (fusão, instâncias, visibilidade por raios, sombra, matrizes e shaders) para que, andando, o 3D só consulte tabelas prontas. Pode demorar na 1ª vez; a tabela fica guardada no navegador.</div>'
      + '<div data-est></div>'
      + '<div style="display:flex;flex-direction:column;gap:3px">' + CK.map(([k, t, d]) => '<label style="display:flex;gap:6px;align-items:flex-start" title="' + esc(d) + '"><input type="checkbox" data-o="' + k + '"' + (o[k] ? ' checked' : '') + '><span>' + esc(t) + '<br><span style="font-size:11px;opacity:.7">' + esc(d) + '</span></span></label>').join('') + '</div>'
      + '<details><summary style="cursor:pointer">⚙️ Ajustes dos raios</summary><div style="display:grid;grid-template-columns:1fr 90px;gap:4px 8px;margin-top:6px;font-size:12px">'
      + '<span>Célula de visão (m)</span><input type="number" data-n="celula" min="2" max="16" step="1" value="' + o.celula + '">'
      + '<span title="Direções espalhadas por igual numa esfera (Fibonacci), giradas em cada ponto. Mais raios = acha frestas e objetos pequenos mais longe.">Raios por ponto ⓘ</span><input type="number" data-n="raios" min="128" max="16384" step="128" value="' + o.raios + '">'
      + '<span title="De cada ponto saem os raios. O 1º fica no centro da célula; os outros se espalham por igual (Halton), alternando duas alturas de olho. Mais pontos = menos chance de esquecer algo visto de um canto da célula.">Pontos por célula ⓘ</span><input type="number" data-n="amostras" min="1" max="64" step="1" value="' + o.amostras + '">'
      + '<span>Voxel (m)</span><input type="number" data-n="voxel" min="0.25" max="2" step="0.25" value="' + o.voxel + '">'
      + '<span>Região da fusão (m)</span><input type="number" data-n="regiao" min="4" max="40" step="2" value="' + o.regiao + '">'
      + '<span>Margem fora do cenário (m)</span><input type="number" data-n="margem" min="0" max="60" step="2" value="' + o.margem + '">'
      + '</div><button type="button" class="btn sm secondary" data-limpar style="margin-top:6px">🗑️ Esquecer as tabelas guardadas</button></details>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-comp>⚙️ Compilar / Otimizar cena para tempo real</button><button type="button" class="btn sm secondary" data-sair>↩️ Voltar ao modo edição</button><button type="button" class="btn sm secondary" data-cancelar style="display:none">⏹ Parar</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12px">Variante: <select data-var style="flex:1"></select></label>'
      + '<div data-prog style="display:none"><div style="height:8px;background:var(--border,#334155);border-radius:4px;overflow:hidden"><div data-barra style="height:100%;width:0;background:var(--accent,#2563eb)"></div></div><div data-txt style="font-size:11.5px;opacity:.85;margin-top:3px"></div></div>'
      + '<details open><summary style="cursor:pointer;font-size:12px">📋 O que o compilador está fazendo</summary><div data-log style="font:11px ui-monospace,monospace;white-space:pre-wrap;max-height:150px;overflow:auto;background:rgba(0,0,0,.25);border-radius:6px;padding:4px 6px;margin-top:4px">' + (CC.registro || []).map((e) => esc((e.t / 1000).toFixed(1).padStart(6) + ' s  ' + e.txt)).join('<br>') + '</div></details>'
      + '<div data-res></div><div data-vivo style="font-size:11.5px;opacity:.8;border-top:1px solid var(--border,#334155);padding-top:5px"></div></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'keydown', 'wheel', 'click', 'dblclick'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
    jan.querySelector('[data-x]').onclick = () => { jan.remove(); jan = null; };
    const ler = () => { const n = lerOpc(); jan.querySelectorAll('[data-o]').forEach((c) => { n[c.dataset.o] = c.checked; }); jan.querySelectorAll('[data-n]').forEach((c) => { const v = parseFloat(c.value); if (Number.isFinite(v)) n[c.dataset.n] = v; }); gravarOpc(n); return n; };
    jan.addEventListener('change', (e) => { if (e.target.dataset.o || e.target.dataset.n) ler(); if (e.target.dataset.var != null) trocarVariante(+e.target.value); });
    jan.querySelector('[data-limpar]').onclick = async () => { await idbLimpar(); toast('🗑️ Tabelas de visibilidade guardadas foram apagadas (a próxima compilação refaz os raios).'); };
    jan.querySelector('[data-sair]').onclick = () => { if (sair('usuario')) toast('↩️ Modo edição: a cena voltou como era.'); };
    jan.querySelector('[data-cancelar]').onclick = () => { cancelar = true; };
    jan.querySelector('[data-comp]').onclick = async () => {
      const pr = jan.querySelector('[data-prog]'), br = jan.querySelector('[data-barra]'), tx = jan.querySelector('[data-txt]'), bc = jan.querySelector('[data-cancelar]');
      pr.style.display = ''; bc.style.display = ''; atualizarJanela();
      try { await compilar(ler(), (f, t) => { br.style.width = Math.round(f * 100) + '%'; if (t) tx.textContent = t; }); toast('🏗️ Cenário compilado: ' + CC.ultimo.antes.calls + ' → ' + CC.ultimo.depois.calls + ' chamadas de desenho.'); }
      catch (e) { tx.textContent = '⚠️ ' + ((e && e.message) || e); }
      finally { bc.style.display = 'none'; atualizarJanela(); }
    };
    atualizarJanela();
    clearInterval(ivJan);
    ivJan = setInterval(() => {
      if (!jan || !jan.isConnected) { clearInterval(ivJan); return; }
      const el = jan.querySelector('[data-vivo]'), V = V3(), E = V && V._engine, ri = E && E.renderer && E.renderer.info;
      let t = ri ? 'Agora: ' + ri.render.calls + ' chamadas · ' + (ri.render.triangles || 0).toLocaleString('pt-BR') + ' triângulos' : '';
      if (st) { const n = st.vis.reduce((a, b) => a + b, 0); t += ' · célula ' + (st.cel >= 0 ? st.cel + ' de ' + st.nCel : 'fora da grade (tudo visível)') + ' · ' + n + ' de ' + st.itens.length + ' itens à vista' + (st.sombra ? ' · sombra redesenhada ' + (st.sombra.n || 0) + '×' : ''); }
      el.textContent = t;
    }, 700);
  }
  function botao() {
    const V = V3(), c = V && V._container; if (!c || !c.isConnected) return; const bar = c.querySelector('.camera-topbar'); if (!bar || bar.querySelector('#v3d-comp354')) return;
    const b = document.createElement('button'); b.className = 'icon-btn'; b.id = 'v3d-comp354'; b.type = 'button'; b.textContent = '🏗️ Compilar'; b.title = 'Compilar o cenário para tempo real: fusão, instâncias, visibilidade pré-calculada por raios (PVS), sombra e matrizes congeladas';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); abrir(); });
    const ref = bar.querySelector('#v3d-desemp354') || bar.querySelector('#v3d-search'); if (ref && ref.nextSibling) bar.insertBefore(b, ref.nextSibling); else bar.appendChild(b);
  }
  setInterval(() => { try { botao(); } catch (e) { /* ignora */ } if (st && (!st.eng._ready || !st.eng.scene || st.raiz.parent !== st.eng.scene)) { try { sair('fechou'); } catch (e) { /* ignora */ } } }, 900);

  Object.assign(CC, { compilar, sair, abrir, trocarVariante, ativo: () => !!st, estado: () => st, _nucleo: nucleo, _idbLimpar: idbLimpar, OPC });
  window.CompiladorCena354 = CC;
})();
