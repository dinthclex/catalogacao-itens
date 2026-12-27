/* =====================================================================================================================
 * js/cena-indice-372.js — [372ª rodada] ÍNDICE DA CENA 3D (window.IndiceCena372)
 *
 * Pedido (literal): "No cenário 3D, faça testes com mapas com diversas quantidades de objetos [...] O objetivo é verificar gargalos,
 * pontos a melhorar com a intenção de que o fps seja mais fluido. [...] Estruture o renderizador para otimizar a cena, sem remendos, mas
 * sim com passos bem definidos e organizados".
 *
 * CAUSA MEDIDA (bancada da 372ª, IF-mapa com todas as camadas, perfil de CPU de 8 s a 2 fps): a cena tinha 72.897 nós (61.496 malhas) —
 * e uns dez módulos percorriam a cena INTEIRA (scene.traverse / _group.traverse) de 0,4 s em 0,4 s ou a cada quadro, cada um procurando
 * os poucos nós que lhe interessam (lâmpadas-piloto, robôs, partes que oscilam, líquidos, guias de cota, materiais transparentes...).
 * Soma medida: ~600 ms de CPU a cada 8 s só em traverse — e o robô ainda procurava cada nó no mapa com .find() (7.220 objetos).
 *
 * COMO AS ENGINES FAZEM: a lista de "quem tem o componente X" é mantida pela engine (Unity: FindObjectsOfType é caro e desaconselhado
 * por quadro; o certo é registrar-se; Unreal: TActorIterator sobre listas por classe). Aqui: um ÚNICO índice, refeito só quando a
 * ESTRUTURA da cena muda (add/remove/attach/clear de qualquer Object3D incrementam um contador de versão).
 *
 * API
 *   IndiceCena372.versao                      → contador de mudanças de estrutura (qualquer add/remove na cena).
 *   IndiceCena372.mudou(chave)                → true se a estrutura mudou desde a última vez que `chave` perguntou.
 *   IndiceCena372.mudouEm(raiz, chave)        → idem, só contando mudanças DENTRO de `raiz` (a versão sobe no nó e nos ancestrais).
 *   IndiceCena372.comMarca(raiz, marca)       → nós de `raiz` com userData[marca] verdadeiro (cacheado por versão).
 *   IndiceCena372.filtrar(raiz, chave, pred)  → nós de `raiz` em que pred(nó) é verdadeiro (cacheado por versão + chave).
 *   IndiceCena372.visivel3D()                 → o Ver em 3D está à vista? (sem forçar layout: ResizeObserver no contêiner).
 *   IndiceCena372.estat                       → quantas varreduras foram feitas × quantas foram evitadas (e quantas só leram o que mudou).
 *
 * [379ª] "Dedique-se as otimizações e correções do projeto." — CAUSA MEDIDA (cidade com metrô: 1.439 objetos, 53 mil nós, depois de tudo montado): carros,
 * andares e células entram e saem o tempo todo, cada mudança invalidava todas as listas e cada lista percorria os 53 mil nós de novo (4,7 varreduras inteiras
 * por segundo de cada quadro lento, 5 ms por quadro). Agora cada cena tem um DIÁRIO do que entrou e do que saiu, e a lista só olha o que está nele: os nós que
 * entraram são testados, os que saíram são tirados. A cena inteira só é percorrida na primeira pergunta (ou depois de 2.000 mudanças sem ninguém perguntar).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.IndiceCena372) return;
  const API = window.IndiceCena372 = { versao: 1, estat: { varreduras: 0, evitadas: 0, parciais: 0, nos: 0 } };
  const perguntas = new Map();          /* chave → versão vista */
  const cache = new Map();              /* raiz.uuid|chave → { v, lista } */

  /* ── [379ª] diário de cada cena: { base: nº da primeira anotação guardada, L: [[+1 entrou | −1 saiu, nó, hora]] } ── */
  const DIARIO = new WeakMap(), MAX = 2000;
  function anotar(cena, sinal, nos) {
    let D = DIARIO.get(cena); if (!D) { D = { base: 0, L: [] }; DIARIO.set(cena, D); } const ag = performance.now();
    for (let i = 0; i < nos.length; i++) if (nos[i] && nos[i].isObject3D) D.L.push([sinal, nos[i], ag]);
    if (D.L.length > MAX || (D.L.length > 64 && ag - D.L[0][2] > 30000)) { let k = Math.max(0, D.L.length - MAX / 2); while (k < D.L.length && ag - D.L[k][2] > 30000) k++; D.L.splice(0, k); D.base += k; }   /* não segura na memória o que já saiu da cena */
  }
  const cenaDe = (n) => { let p = n; while (p && p.parent) p = p.parent; return p && p.isScene ? p : null; };
  const dentro = (n, raiz) => { let p = n; while (p) { if (p === raiz) return true; p = p.parent; } return false; };

  /* ── contador de versão: embrulha os métodos que mudam a árvore (uma vez, quando o THREE existir) ── */
  function instalar() {
    const T = window.THREE; if (!T || !T.Object3D) return false; const P = T.Object3D.prototype; if (P.__ic372) return true; P.__ic372 = true;
    ['add', 'remove', 'attach', 'clear', 'removeFromParent'].forEach((nome) => {
      const f = P[nome]; if (typeof f !== 'function') return;
      /* a versão sobe no nó que mudou e em todos os ancestrais: quem cacheia por uma raiz (o grupo dos objetos, a cena) só refaz se algo
         mudou DENTRO dela — efeitos e rótulos que entram e saem direto na cena não invalidam as listas do grupo dos objetos */
      P[nome] = function () { const v = ++API.versao; let p = this, topo = this; while (p) { p.__v372 = v; topo = p; p = p.parent; } if (topo.isScene && (nome === 'add' || nome === 'remove')) anotar(topo, nome === 'add' ? 1 : -1, arguments); return f.apply(this, arguments); };   /* attach, clear e removeFromParent chamam add/remove por dentro */
    });
    return true;
  }
  if (!instalar()) { let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 400) clearInterval(iv); }, 50); }

  API.mudou = function (chave) { const v = perguntas.get(chave); if (v === API.versao) return false; perguntas.set(chave, API.versao); return true; };
  /** a estrutura DENTRO de `raiz` mudou desde a última pergunta de `chave`? */
  API.versaoDe = (raiz) => (raiz && raiz.__v372) || 0;
  API.mudouEm = function (raiz, chave) { const k = chave + '|' + (raiz ? raiz.uuid : ''), vr = API.versaoDe(raiz), v = perguntas.get(k); if (v === vr) return false; perguntas.set(k, vr); return true; };

  /* varredura única por (raiz, chave) e por versão */
  function varrer(raiz, chave, pred) {
    if (!raiz) return [];
    const k = (raiz.uuid || 'r') + '|' + chave; const c = cache.get(k);
    const vr = API.versaoDe(raiz);
    if (c && c.v === vr && c.raiz === raiz) { API.estat.evitadas++; return c.lista; }
    /* [379ª] só o que mudou desde a última pergunta */
    const cena = cenaDe(raiz), D = cena && DIARIO.get(cena), fim = D ? D.base + D.L.length : 0;
    if (c && c.raiz === raiz && c.cena === cena && D && c.d >= D.base) {
      const S = c.S, vistos = new Set(); let mudou = false, saiu = false;
      for (let i = c.d - D.base; i < D.L.length; i++) { const e = D.L[i]; if (e[0] < 0) { saiu = true; continue; } if (vistos.has(e[1])) continue; vistos.add(e[1]); if (!dentro(e[1], raiz)) continue; e[1].traverse((x) => { if (!S.has(x) && pred(x)) { S.add(x); mudou = true; } }); }
      if (saiu) S.forEach((x) => { if (!dentro(x, raiz)) { S.delete(x); mudou = true; } });
      if (mudou) c.lista = [...S]; c.v = vr; c.d = fim; API.estat.parciais++; return c.lista;
    }
    /* [378ª] sem diário (raiz fora de uma cena): uma lista de menos de 0,5 s atrás serve (quem procura são animações de peças; a peça nova entra meio segundo depois) */
    if (c && c.raiz === raiz && performance.now() - c.t < 500) { API.estat.evitadas++; return c.lista; }
    const lista = []; let n = 0;
    raiz.traverse((x) => { n++; if (pred(x)) lista.push(x); });
    API.estat.varreduras++; API.estat.nos = n;
    cache.set(k, { v: vr, lista, raiz, t: performance.now(), cena, d: fim, S: new Set(lista) });
    if (cache.size > 400) { for (const [kk, cc] of cache) if (!cc.raiz.parent && !cc.raiz.isScene) cache.delete(kk); }
    return lista;
  }
  /* [379ª] ao fechar o 3D: as listas eram da cena que acabou, e cada uma guardava as malhas dela (só saíam depois de 400 listas) */
  window.addEventListener('od:motor-fechado', () => { for (const [k, c] of cache) { let p = c.raiz; while (p && p.parent) p = p.parent; const E = window.View3D && View3D._engine; if (!E || p !== E.scene) cache.delete(k); } if (perguntas.size > 200) perguntas.clear(); });
  window.addEventListener('od:motor-fechado', (e) => { const c = e.detail.eng.scene; if (c) DIARIO.delete(c); });   /* [379ª] o diário guardava os últimos nós que entraram e saíram, com as malhas (150 MB num mapa médio) */
  API.comMarca = (raiz, marca) => varrer(raiz, 'm:' + marca, (x) => !!(x.userData && x.userData[marca]));
  API.filtrar = (raiz, chave, pred) => varrer(raiz, 'f:' + chave, pred);

  /* ── o 3D está à vista? sem getClientRects/getBoundingClientRect por tique (eles forçam o layout da página inteira) ── */
  let ro = null, alvo = null, tam = { w: 0, h: 0 };
  API.visivel3D = function () {
    const V = window.View3D, c = V && V._container; if (!c || !c.isConnected) return false;
    if (c !== alvo) {
      alvo = c; tam = { w: 0, h: 0 };
      try { if (ro) ro.disconnect(); ro = new ResizeObserver((es) => { const r = es[es.length - 1].contentRect; tam = { w: r.width, h: r.height }; }); ro.observe(c); } catch (e) { ro = null; }
      if (!ro) { const r = c.getBoundingClientRect(); tam = { w: r.width, h: r.height }; }
    }
    return tam.w > 40 && tam.h > 40;
  };
})();
