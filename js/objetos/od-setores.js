/* =====================================================================================================================
 * js/objetos/od-setores.js — [231ª rodada, 12/10/2026] SpatialOcclusionVolumeEngine — SETORES VOLUMÉTRICOS DE RENDERIZAÇÃO e OCLUSÃO DE FACHADA.
 *
 * Pedido: "Sobre o algoritmo de busca vetorial e oclusão, ele deve ser implementado neste projeto. Mesmo que haja 20000 itens no cenário, eles
 * não devem ser carregados, nem renderizados todos de uma vez. Só o necessário é que vai para o pipeline de renderização, o restante nem é
 * considerado (nem deve se saber de sua existência, só se tomará conhecimento oportunamente). Deve ter um modo especial no mapa para definir
 * setores de renderização, ou seja, manualmente ou automaticamente por busca usando um algoritmo para isso. Uma vez definido o setor, só quando
 * estiver no setor é que será renderizado. Para definir os setores deve ser possível colocar caixa volumétricas (uma ou várias delas) de forma
 * a definir aquele/aqueles volume(s) como um único setor e nomeá-lo. Num prédio de 1000 andares, só deve ser renderizado as 4 superfícies de
 * fora e mais alguns detalhes que estejam fora, tudo que está dentro não deve ser considerado. Os vidros ficam com uma textura padrão (sem
 * poder olhar por eles)." + prompt-IA (OcclusionVolumeZone, Camera-in-Volume, InstancedMesh + fade Tween, persistência por chunks de setor).
 *
 * COMO FUNCIONA
 *   • OcclusionVolumeZone = um SETOR: o conjunto das CAIXAS VOLUMÉTRICAS (objetos 'setor-render') com o mesmo nome. Cada caixa é um objeto
 *     normal do mapa (largura × profundidade × altura, elevação, rotação) — dá para desenhar/redimensionar com as alças do 2D e do Modo
 *     Edição do 3D (as mesmas de qualquer objeto) e nomear no painel.
 *   • PERTINÊNCIA: o objeto pertence ao setor se o seu CENTRO 3D (x, altura média, z) está dentro de alguma caixa do setor — teste de inclusão
 *     em caixa orientada: p' = R(−θ)·(p − c); |p'x| ≤ W/2 ∧ |p'z| ≤ D/2 ∧ y0 ≤ p'y ≤ y0 + H. Resultado em cache por objeto (posição + versão
 *     das caixas).
 *   • EXCLUSÃO ABSOLUTA (Camera-in-Volume): a cada quadro só se testa a POSIÇÃO DA CÂMERA contra as caixas (containsPoint). Objeto de setor
 *     onde a câmera NÃO está nem chega a ser montado: o motor (Engine3D._buildOneObjectMesh) recebe um "não" antes de criar qualquer malha
 *     → o objeto não entra na cena, não é testado no frustum, não vira item clicável — o motor não sabe que ele existe. Ao SAIR do setor, as
 *     malhas dos objetos dele saem da cena e são liberadas (geometry/material/texture .dispose()).
 *   • ENTRADA no setor: os objetos dele são montados em LOTES (orçamento de ~6 ms por quadro, do mais perto ao mais longe), os iguais viram
 *     THREE.InstancedMesh (≥ 4 do mesmo tipo/andar: 1 chamada de desenho) e aparecem com FADE (opacidade 0 → 1 por Tween.js).
 *   • DETECÇÃO AUTOMÁTICA (busca): por CÔMODOS (contornos fechados de paredes — o mesmo detector do sistema elétrico), por PROXIMIDADE
 *     (agrupamento de objetos vizinhos em 3D por raio, união-busca em grade), por GRADE (células à moda da World Partition) e por ANDAR dos
 *     prédios de peças. Cada setor encontrado vira uma caixa nomeada.
 *   • MODO SETORES (2D, ferramenta "🧊 Setores"): mostra as caixas coloridas por setor com o nome e a contagem de objetos, arrastar na grade
 *     desenha uma nova caixa (pergunta o nome ou usa o setor escolhido), lista de setores (renomear, juntar caixas num setor, apagar), botões
 *     da detecção automática e liga/desliga da exclusão.
 *   • OCLUSÃO DE FACHADA (prédios de peças): com a câmera FORA do prédio, as paredes, portas e janelas dele saem da cena e no lugar entra uma
 *     CASCA (4 fachadas + cobertura) com VIDRO OPACO de textura padrão (não dá para ver nem clicar dentro); dentro do prédio, a casca some e
 *     só as paredes do andar da câmera (e ±1) voltam à cena. O interior (objetos) segue os setores por andar ('andares' na detecção).
 *     O arranha-céu de 1.000 andares (objeto 'megatorre', od-megatorre.js) usa a mesma regra no próprio objeto.
 *   • PERSISTÊNCIA: as caixas são objetos do mapa (gravadas com ele, nos blocos/chunks do IndexedDB quando o mapa é particionado, cada caixa no
 *     bloco do seu centro); map.setores3D guarda a configuração (ligado, setor escolhido).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const altPiso = (m) => (m && +m.alturaPiso) || 2.8;
  const CORES = ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#a855f7', '#06b6d4', '#ef4444', '#84cc16', '#f97316', '#14b8a6'];
  const corDe = (nome) => { let h = 0; String(nome).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return CORES[h % CORES.length]; };
  const NUNCA = /^(setor-render|via-urbana|estrada|ferrovia|terreno|terreno-.*|usina-.*|torre-transmissao|subestacao|megatorre|edificio-modular)$/;   /* nunca saem por setor */

  /* ─────────────────────────── geometria: caixas e inclusão ─────────────────────────── */
  const cfg3D = (m) => Object.assign({ ativo: true }, (m && m.setores3D) || {});
  function caixaDe(o, m) {
    const H = altPiso(m), y0 = (o.piso || 0) * H + (+o.elevacao || 0);
    return { o, x: +o.x || 0, z: +o.y || 0, a: o.angulo || 0, W: Math.max(0.1, +o.largura || 4), D: Math.max(0.1, +o.profundidade || 4), y0, y1: y0 + Math.max(0.1, +o.altura || 3) };
  }
  /** containsPoint de caixa orientada (θ em torno de y) */
  function contem(b, x, y, z, folga) {
    const f = folga || 0, dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), lx = dx * c + dz * s, lz = -dx * s + dz * c;
    return Math.abs(lx) <= b.W / 2 + f && Math.abs(lz) <= b.D / 2 + f && y >= b.y0 - f && y <= b.y1 + f;
  }
  function centro3D(o, m) {
    const H = altPiso(m), base = (o.piso || 0) * H + (+o.elevacao || 0); let h = +o.altura || 0.8;
    return { x: +o.x || 0, y: base + Math.min(h, 3) / 2, z: +o.y || 0 };
  }
  class OcclusionVolumeZone {
    constructor(nome) { this.nome = nome; this.caixas = []; this.cor = corDe(nome); this.membros = new Set(); this.ativo = false; this.carregados = new Set(); }
    containsPoint(x, y, z, folga) { return this.caixas.some((b) => contem(b, x, y, z, folga)); }
  }

  /* ─────────────────────────── estado ─────────────────────────── */
  const SOVE = {
    zonas: new Map(), versao: 0, _sig: '', _cache: new WeakMap(), _fila: [], _filaSaida: [], _eng: null, modo: false, _fachadas: new Map(), _pools: new Map(),
    OcclusionVolumeZone, contem, caixaDe,
    /** há setores e a exclusão está ligada? (cache de 1 s por mapa/contagem — é consultado para CADA objeto no setScene) */
    ligado(m) {
      m = m || mapa(); if (!m) return false; const n = (m.objects || []).length, t = performance.now(), c = SOVE._lc;
      if (c && c.m === m && c.n === n && t - c.t < 1000) return c.v;
      const cf = cfg3D(m), v = cf.ativo !== false && (!!cf.auto || (m.objects || []).some((o) => o.tipo === 'setor-render')); SOVE._lc = { m, n, t, v }; return v;   /* [241ª] setorização automática também liga */
    },
  };
  /** Reconstrói as zonas quando as caixas mudam (assinatura barata das caixas). */
  function zonas(m) {
    m = m || mapa(); if (!m) return SOVE.zonas;
    const n0 = (m.objects || []).length, t0 = performance.now(); if ((SOVE._zm === m || (SOVE._zmId && SOVE._zmId === m.id)) && t0 - SOVE._zt < 500) return SOVE.zonas; SOVE._zm = m; SOVE._zmId = m.id; SOVE._zn = n0; SOVE._zt = t0;   /* [353ª] as duas cópias do mesmo mapa (View3D._map e o mapData do motor) contam como o mesmo: antes alternavam e refaziam as zonas a cada consulta */   /* cache: consultado por objeto no setScene */
    const caixas = (window.Desempenho && Desempenho.porTipo) ? Desempenho.porTipo(m, 'setor-render').slice() : (m.objects || []).filter((o) => o.tipo === 'setor-render');   /* [242ª] índice por tipo */
    const au = autoCfg(m);
    const sig = m.id + '|' + caixas.map((o) => o.id + ':' + nomeDe(o) + ':' + [o.x, o.y, o.angulo, o.largura, o.profundidade, o.altura, o.elevacao, o.piso].map((v) => Math.round((+v || 0) * 100)).join(',')).join(';') + (au ? '|auto:' + [au.W, au.D, au.H, au.raio].join(',') : '');   /* [353ª] sem o nº de objetos: as caixas automáticas de objetos novos já nascem sob demanda em setoresDoObjeto (e o nº diferia entre as cópias do mapa) */
    if (sig === SOVE._sig) return SOVE.zonas;
    SOVE._sig = sig; SOVE.versao++; const antigas = SOVE.zonas, novas = new Map();
    caixas.forEach((o) => { const n = nomeDe(o); if (!novas.has(n)) { const z = new OcclusionVolumeZone(n); const a = antigas.get(n); if (a) { z.ativo = a.ativo; } novas.set(n, z); } novas.get(n).caixas.push(caixaDe(o, m)); });
    /* [241ª] SETORIZAÇÃO AUTOMÁTICA: sem precisar desenhar caixa nenhuma, o mapa inteiro vira uma grade de caixas volumétricas (largura ×
       profundidade × altura configuráveis). Cada objeto que não está num setor desenhado à mão cai na caixa da grade que contém o seu
       centro 3D; a caixa fica ATIVA (objetos montados, lógica rodando) enquanto a câmera estiver a até "raio de carga" metros dela. */
    if (au) {
      const manuais = [...novas.values()];
      (m.objects || []).forEach((o) => {
        if (!o || o.tipo === 'setor-render' || NUNCA.test(o.tipo || '') || o.assado || o.semSetor || !Number.isFinite(+o.x) || !Number.isFinite(+o.y)) return;
        const p = centro3D(o, m); if (manuais.some((z) => z.containsPoint(p.x, p.y, p.z))) return;
        criarZonaAuto(novas, antigas, au, p, m);
      });
    }
    SOVE.zonas = novas; SOVE._membrosSujos = true; return novas;
  }
  const nomeDe = (o) => String((o.setor && o.setor.nome) || o.nome || 'Setor').trim() || 'Setor';
  /** [241ª] configuração da setorização automática do mapa (null = desligada). */
  function autoCfg(m) {
    const c = cfg3D(m); if (!c.auto) return null; const H = altPiso(m);
    return { W: Math.max(4, +c.autoW || 24), D: Math.max(4, +c.autoD || 24), H: Math.max(1, +c.autoH || Math.max(4, Math.round(H * 1.5 * 10) / 10)), raio: Math.max(0, c.autoRaio != null && c.autoRaio !== '' ? +c.autoRaio : 16) };
  }
  SOVE.autoCfg = (m) => autoCfg(m || mapa());
  const chaveAuto = (au, p) => Math.floor(p.x / au.W) + ',' + Math.floor(p.z / au.D) + ',' + Math.floor(p.y / au.H);
  function criarZonaAuto(novas, antigas, au, p, m) {
    const k = chaveAuto(au, p), nome = '⬚ Auto ' + k; let z = novas.get(nome); if (z) return z;
    const [i, j, l] = k.split(',').map(Number); z = new OcclusionVolumeZone(nome); z.auto = true; z.cor = '#64748b';
    const a = antigas && antigas.get(nome); if (a) z.ativo = a.ativo;
    z.caixas.push({ o: null, x: (i + 0.5) * au.W, z: (j + 0.5) * au.D, a: 0, W: au.W, D: au.D, y0: l * au.H, y1: (l + 1) * au.H });
    novas.set(nome, z); void m; return z;
  }
  /** Distância (3D) do ponto até a caixa alinhada da zona automática. */
  function distCaixa(b, x, y, z) { const dx = Math.max(0, Math.abs(x - b.x) - b.W / 2), dz = Math.max(0, Math.abs(z - b.z) - b.D / 2), dy = Math.max(0, b.y0 - y, y - b.y1); return Math.hypot(dx, dy, dz); }
  /** Nome da zona automática que contém o ponto (para a lógica de portas/paredes/peças assadas — js/desempenho-setores.js). */
  SOVE.zonaAutoDoPonto = (p, m) => { m = m || mapa(); const au = m && autoCfg(m); if (!au) return null; const n = '⬚ Auto ' + chaveAuto(au, p); return SOVE.zonas.has(n) ? n : null; };
  /** Setores que contêm o objeto (cache por posição + versão das caixas). */
  /* [252ª] "em 'Perseguição' [...] o 'veículo suspeito' também não aparece, só o ponto vermelho no minimapa". CAUSA: com setores (a grade
     automática do campus, por exemplo), o motor deixava de montar o objeto que estava num setor sem a câmera — e o carro do suspeito nascia
     a 26 m, noutro setor: nunca era montado. O que anda (veículos, robôs, pessoas) e os carros da missão não pertencem a setor nenhum. */
  const ANDA = /^(carro|onibus|robo|pedestre|humanoide|trem|locomotiva|vagao|caminhao|moto|bicicleta|aviao|helicoptero|barco|drone|cachorro|gato|npc|mascote)/;
  function setoresDoObjeto(o, m) {
    if (!o || NUNCA.test(o.tipo || '') || ANDA.test(o.tipo || '') || o.temporarioPerseguicao || o.assado || o.semSetor) return null; const Z = zonas(m); if (!Z.size) return null;   /* [240ª] peça assada (Assador) faz parte da estrutura: fica sempre montada */
    const k = SOVE.versao + ':' + o.x + ':' + o.y + ':' + (o.elevacao || 0) + ':' + (o.piso || 0) + ':' + (o.altura || 0), c = SOVE._cache.get(o);
    if (c && c.k === k) return c.v;
    /* [353ª] gargalo medido (cenário do IF): para cada um dos 20 mil objetos percorria TODAS as zonas (centenas de caixas automáticas) só para
       testar as desenhadas à mão — agora só as manuais (lista guardada junto das zonas); a automática sai direto da grade */
    if (!SOVE._manuais || SOVE._manuaisDe !== Z) { SOVE._manuais = []; Z.forEach((z) => { if (!z.auto) SOVE._manuais.push(z); }); SOVE._manuaisDe = Z; }
    const p = centro3D(o, m); let v = null; for (let i = 0; i < SOVE._manuais.length; i++) { const z = SOVE._manuais[i]; if (z.containsPoint(p.x, p.y, p.z)) (v = v || []).push(z.nome); }
    if (!v && o.tipo !== 'setor-render') { const au = autoCfg(m); if (au) { const z = criarZonaAuto(Z, null, au, p, m); if (!z._contado) { z._contado = true; SOVE._membrosSujos = true; } v = [z.nome]; } }   /* [241ª] grade automática */
    SOVE._cache.set(o, { k, v }); return v;
  }
  SOVE.setoresDoObjeto = (o) => setoresDoObjeto(o, mapa());
  SOVE.zonasDe = (m) => zonas(m || mapa());
  /** O motor deve deixar de montar este objeto agora? (setor sem a câmera) */
  function bloqueado(eng, o) {
    if (SOVE._forcar || !o || !eng || eng.mode === 'wireframe') return false; const m = eng.mapData; if (!m || !SOVE.ligado(m)) return false;
    const s = setoresDoObjeto(o, m); if (!s) return false;
    return !s.some((n) => { const z = SOVE.zonas.get(n); return z && z.ativo; });
  }
  SOVE.bloqueado = bloqueado;

  /* ─────────────────────────── câmera no volume → carga/descarga ─────────────────────────── */
  function membros(m) {
    if (!SOVE._membrosSujos && SOVE._nObjs === (m.objects || []).length) return; SOVE._membrosSujos = false; SOVE._nObjs = (m.objects || []).length;
    SOVE.zonas.forEach((z) => z.membros.clear());
    (m.objects || []).forEach((o) => { const s = setoresDoObjeto(o, m); if (s) s.forEach((n) => { const z = SOVE.zonas.get(n); if (z) z.membros.add(o); }); });
  }
  function quadro(dt, view, eng) {
    const m = eng && eng.mapData; if (!m || !view) return;
    if (SOVE._eng !== eng) { SOVE._eng = eng; SOVE._fila = []; SOVE._filaSaida = []; SOVE.zonas.forEach((z) => { z.ativo = false; }); SOVE._sig = ''; SOVE._fachadas.clear(); }
    fachadas(eng, view, m, dt);
    if (!SOVE.ligado(m)) return;
    zonas(m); SOVE._tM = (SOVE._tM || 0) - (dt || 0.016); if (SOVE._tM <= 0 || SOVE._membrosSujos) { SOVE._tM = 1; membros(m); }
    const c = view._camera; if (!c) return; const cx = c.x, cy = c.y, cz = c.z, au = autoCfg(m);
    /* [245ª] "renderizar o setor/andar atual e os dois adjacentes" (como o arranha-céu de objeto único): com "Setores vizinhos" ligado
       (map.setores3D.vizinhos, padrão ligado), os setores MANUAIS cujas caixas ENCOSTAM (≤ 0,6 m) numa caixa do setor da câmera também
       ficam ativos — com um setor por andar, isso é o andar de cima e o de baixo (e as salas vizinhas encostadas, no mesmo andar). */
    const viz = cfg3D(m).vizinhos !== false ? vizinhosAtivos(cx, cy, cz) : null;
    /* [304ª] pedido verbatim: "mesmo ativando a opção 'A distância de renderização manda', os objetos não estam sendo renderizados até a
       distância escolhida em 'Distância de renderização'. [...] No mapa de teste, os pisos até são renderizados distantes, porém os pilares
       não." CAUSA: os setores (manuais e a grade automática do campus) só montavam os objetos do setor onde a câmera está (a grade, até o
       raio dela) — pisos e vias são sempre montados, os pilares não. Com a distância mandando, todo setor que tem caixa a até a distância de
       renderização (min(distância, Fim), em planta, como o resto do corte) fica ativo: tudo dentro dela é montado e desenhado. */
    const dm304 = eng._distObrigatoria299 ? (eng._distObrigatoria299() || 0) : 0;
    const pertoDm304 = (z) => dm304 > 0 && z.caixas.some((b) => { const q = aabb(b); return Math.hypot(Math.max(0, Math.abs(cx - q.x) - q.hx), Math.max(0, Math.abs(cz - q.z) - q.hz)) <= dm304 + (z.ativo ? 2 : 0); });
    SOVE.zonas.forEach((z) => {
      const dentro = (z.auto ? distCaixa(z.caixas[0], cx, cy, cz) <= (au ? au.raio : 0) + (z.ativo ? 1 : 0) : (z.containsPoint(cx, cy, cz, z.ativo ? 0.5 : 0) || !!(viz && viz.has(z.nome)))) || pertoDm304(z);   /* histerese de 0,5 m na saída · [241ª] zona automática: ativa até o raio de carga · [304ª] ou a até a distância que manda */
      if (dentro && !z.ativo) { z.ativo = true; entrar(z, eng, cx, cz); }
      else if (!dentro && z.ativo) { z.ativo = false; sair(z, eng); }
    });
    processarFilas(eng);
  }
  SOVE.quadro = quadro;
  /** [245ª] caixa (orientada) → caixa alinhada aos eixos que a envolve */
  function aabb(b) { const c = Math.abs(Math.cos(b.a || 0)), s = Math.abs(Math.sin(b.a || 0)); return { x: b.x, z: b.z, hx: c * b.W / 2 + s * b.D / 2, hz: s * b.W / 2 + c * b.D / 2, y0: b.y0, y1: b.y1 }; }
  function folga(A, B) { const a = aabb(A), b = aabb(B); return Math.max(0, Math.abs(a.x - b.x) - a.hx - b.hx, Math.abs(a.z - b.z) - a.hz - b.hz, a.y0 - b.y1, b.y0 - a.y1); }
  /** setores manuais vizinhos (encostados) do(s) setor(es) onde a câmera está — cache por versão das caixas */
  function vizinhosAtivos(cx, cy, cz) {
    const sig = SOVE.versao + ':' + SOVE.zonas.size;
    if (SOVE._vizSig !== sig) {
      SOVE._vizSig = sig; const L = [...SOVE.zonas.values()].filter((z) => !z.auto), V = new Map();
      L.forEach((a) => V.set(a.nome, new Set()));
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j]; if (A.caixas.some((p) => B.caixas.some((q) => folga(p, q) <= 0.6))) { V.get(A.nome).add(B.nome); V.get(B.nome).add(A.nome); } }
      SOVE._viz = V;
    }
    const out = new Set(); SOVE.zonas.forEach((z) => { if (!z.auto && z.containsPoint(cx, cy, cz, z.ativo ? 0.5 : 0)) (SOVE._viz.get(z.nome) || []).forEach((n) => out.add(n)); });
    return out;
  }
  SOVE.vizinhosDe = (nome) => { vizinhosAtivos(1e9, 1e9, 1e9); return [...((SOVE._viz && SOVE._viz.get(nome)) || [])]; };
  function entrar(z, eng, cx, cz) {
    const lista = [...z.membros].filter((o) => !z.carregados.has(o.id)).map((o) => ({ o, d: Math.hypot(o.x - cx, o.y - cz), z })).sort((a, b) => b.d - a.d);
    SOVE._filaSaida = SOVE._filaSaida.filter((e) => !z.membros.has(e.o));
    SOVE._fila = SOVE._fila.concat(lista); z._t0 = performance.now(); z._novos = []; SOVE.emit('entrou', z);
  }
  function sair(z, eng) {
    SOVE._fila = SOVE._fila.filter((e) => e.z !== z); z._tpl = null;
    removerPool(z, eng);
    z.membros.forEach((o) => { if (!bloqueado(eng, o)) return; SOVE._filaSaida.push({ o, z }); });
    SOVE.emit('saiu', z);
  }
  /** Monta/descarrega em lote (orçamento por quadro): montar = _buildOneObjectMesh direto (como o SceneStreamer); descarregar = tira da cena e
   *  libera (dispose) as malhas do objeto, e no fim do lote refaz as listas de clique/corte UMA vez. */
  function processarFilas(eng) {
    const t0 = performance.now(), dtQ = SOVE._tPF ? t0 - SOVE._tPF : 16, orc = eng._andando378 && eng._andando378() ? 8 : Math.min(40, Math.max(6, dtQ * 0.3)); SOVE._tPF = t0;   /* [241ª] orçamento adaptativo (como o SceneStreamer): máquina lenta (quadro longo) monta mais por quadro, senão entrar num prédio levava minutos */
    if (SOVE._filaSaida.length) {
      const lote = new Set(); while (SOVE._filaSaida.length && (lote.size < 4000) && performance.now() - t0 < orc) { const { o, z } = SOVE._filaSaida.pop(); if (bloqueado(eng, o)) lote.add(o); z.carregados.delete(o.id); }
      if (lote.size) descarregar(eng, lote);
    }
    let n = 0, ja = null; const wf = eng.mode === 'wireframe';
    while (SOVE._fila.length && performance.now() - t0 < orc) {
      const { o, z } = SOVE._fila.pop(); if (!z.ativo || z.carregados.has(o.id)) continue; const antes = eng._group.children.length;
      if (window.SceneStreamer) try { SceneStreamer.marcarFeito(eng, o.id); } catch (e) { /* ignora */ }
      if (!ja) { ja = new Set(); eng.pickables.forEach((q) => { if (q && q.ref) ja.add(q.ref); }); }
      if (ja.has(o)) descarregar(eng, new Set([o]), true);   /* não duplica se já houver malha (varre a cena só nesse caso) */
      /* [231ª] cópia idêntica de um objeto já montado neste setor → clona os nós (geometria/material compartilhados) em vez de remontar */
      const sg = assinaturaObj(o), tp = z._tpl && z._tpl.get(sg);
      if (tp && !wf && tp.nos.every((x) => x.parent === eng._group) && clonarDe(tp, o, eng, z)) { z.carregados.add(o.id); n++; continue; }
      const nP = eng.pickables.length;
      try { eng._buildOneObjectMesh(o, wf, 0x78c8ff); eng._applyObjMaterialOverride(o, antes); } catch (e) { console.warn('[Setores] montar ' + o.tipo, e); }
      const nos = eng._group.children.slice(antes); nos.forEach((x) => z._novos.push(x));
      if (!wf && nos.length && eng.pickables.length === nP + 1 && clonavel(nos)) (z._tpl = z._tpl || new Map()).set(sg, { o, nos, pick: eng.pickables[nP] });
      z.carregados.add(o.id); n++;
    }
    if (n) SOVE._cullSujo378 = true;
    if (SOVE._cullSujo378 && !(eng._andando378 && eng._andando378() && t0 - (SOVE._tCull378 || 0) < 4000)) { SOVE._cullSujo378 = false; SOVE._tCull378 = t0; try { eng._setupCullMeshes(); } catch (e) { /* ignora */ } }   /* [378ª] andando, as listas de corte são refeitas no máximo a cada 4 s */
    SOVE.zonas.forEach((z) => { if (z.ativo && z._novos && z._novos.length && !SOVE._fila.some((e) => e.z === z)) { const novos = z._novos; z._novos = []; instanciar(z, novos, eng); fade(novos.concat(z._pools || []), eng); SOVE.emit('carregado', z); } });
  }
  /** Assinatura de "cópia idêntica": todos os campos do objeto menos identidade e posição. */
  const FORA_SIG = { id: 1, x: 1, y: 1, nome: 1, elevacao: 1, piso: 1, layerId: 1, itemIds: 1 };
  function assinaturaObj(o) { try { return JSON.stringify(o, function (k, v) { return this === o && FORA_SIG[k] ? undefined : v; }); } catch (e) { return 'x' + Math.random(); } }
  /** Só nós "mudos" viram molde: malhas/linhas/sprites, sem luzes, sem peças giratórias, sem runtime próprio. */
  function clonavel(nos) { let ok = true; nos.forEach((n) => n.traverse((x) => { if (x.isLight || x.isPoints || (x.userData && (x.userData.odGira || x.userData._inst || x.userData.ownerObjId))) ok = false; })); return ok; }
  /** Clona o molde para o objeto `o`: desloca pela diferença de posição/elevação, cria o pickable dele (mesma OBB). */
  function clonarDe(tp, o, eng, z) {
    const H = altPiso(eng.mapData), t = tp.o, dx = (+o.x || 0) - (+t.x || 0), dz = (+o.y || 0) - (+t.y || 0), dy = ((o.piso || 0) - (t.piso || 0)) * H + (+o.elevacao || 0) - (+t.elevacao || 0);
    const pick = Object.assign({}, tp.pick, { id: o.id, ref: o }); pick.pos = { x: tp.pick.pos.x + dx, y: tp.pick.pos.y + dy, z: tp.pick.pos.z + dz }; pick.center = pick.pos;
    try {
      tp.nos.forEach((n) => {
        const uds = []; n.traverse((x) => { uds.push(x.userData); x.userData = {}; }); const c = n.clone(true); let i = 0; n.traverse((x) => { x.userData = uds[i++]; });
        i = 0; c.traverse((x) => { const u = uds[i++]; if (u && u.pick === tp.pick) { x.userData.pick = pick; eng._pickMeshes.push(x); } });
        c.position.x += dx; c.position.y += dy; c.position.z += dz; eng._group.add(c); z._novos.push(c);
      });
    } catch (e) { return false; }
    eng.pickables.push(pick); return true;
  }
  function descarregar(eng, lote, semSetup) {
    if (!eng || !eng._group) return; const eh = (n) => { const r = n && n.userData && n.userData.pick && n.userData.pick.ref; return !!(r && lote.has(r)); };
    const sair = eng._group.children.filter((node) => { if (eh(node)) return true; let a = false; if (node.traverse) node.traverse((x) => { if (!a && eh(x)) a = true; }); return a; });
    if (!sair.length) return;
    sair.forEach((node) => {
      eng._group.remove(node);
      node.traverse && node.traverse((x) => {
        if (x.userData && x.userData._setorInst) { const { im, i } = x.userData._setorInst; if (!eng._matrizZero) eng._matrizZero = new eng.THREE.Matrix4().makeScale(0, 0, 0); im.setMatrixAt(i, eng._matrizZero); im.instanceMatrix.needsUpdate = true; }
        if (x.userData && x.userData._inst && eng._instancedPools) { const pool = eng._instancedPools[x.userData._inst.poolKey]; if (pool) { if (!eng._matrizZero) eng._matrizZero = new eng.THREE.Matrix4().makeScale(0, 0, 0); pool.mesh.setMatrixAt(x.userData._inst.index, eng._matrizZero); pool.mesh.instanceMatrix.needsUpdate = true; } }
        if (!x.isMesh && !x.isLine && !x.isPoints) return;
        if (eng._glassMeshesAtivos) { const gi = eng._glassMeshesAtivos.indexOf(x); if (gi >= 0) eng._glassMeshesAtivos.splice(gi, 1); }
        if (x.material && x.material.map && x.material.map.isCanvasTexture && !(x.material.map.userData && (x.material.map.userData.compartilhado || x.material.map.userData.odCompartilhado))) x.material.map.dispose();
        if (x.geometry) x.geometry.dispose();
        (Array.isArray(x.material) ? x.material : [x.material]).forEach((mt) => { if (mt && !(mt.userData && (mt.userData.compartilhado || mt.userData.odCompartilhado))) mt.dispose(); });
      });
    });
    eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !eh(x)); eng.pickables = (eng.pickables || []).filter((p) => !(p && lote.has(p.ref)));
    if (eng._dynamicLights) eng._dynamicLights = eng._dynamicLights.filter((L) => { const id = L.userData && L.userData.ownerObjId; const fora = id && [...lote].some((o) => o.id === id); if (fora && L.parent) L.parent.remove(L); return !fora; });
    if (!semSetup) { try { eng._setupCullMeshes(); } catch (e) { /* ignora */ } }
  }
  SOVE.descarregar = descarregar;
  /** Instancia os objetos iguais recém-montados do setor: assinatura = tipo + modelo + medidas + nº de vértices de cada malha. Grupos de 4+
   *  → uma THREE.InstancedMesh por malha do modelo (geometria/material da 1ª cópia, matriz de mundo de cada cópia); as malhas individuais
   *  ficam invisíveis (os itens clicáveis — pickables/OBB — continuam valendo). */
  function instanciar(z, novos, eng) {
    try { if (window.CelulaUnica378 && CelulaUnica378.ativa(eng)) return; } catch (e) { /* ignora */ }   /* [378ª] as cópias entram na célula única, com níveis de detalhe */
    const T = eng.THREE, grupos = new Map();
    novos.forEach((n) => {
      const ref = n.userData && n.userData.pick && n.userData.pick.ref; let r = ref; const folhas = [];
      n.traverse((x) => { if (x.isMesh && !x.isInstancedMesh && x.visible !== false && x.geometry && x.geometry.attributes && x.geometry.attributes.position) { folhas.push(x); if (!r && x.userData && x.userData.pick) r = x.userData.pick.ref; } });
      if (!r || !folhas.length || folhas.some((f) => f.userData && f.userData.odGira)) return;
      const sig = [r.tipo, r.modelo || '', Math.round((+r.largura || 0) * 100), Math.round((+r.profundidade || 0) * 100), Math.round((+r.altura || 0) * 100), r.cor || ''].join(':') + '|' + folhas.map((f) => f.geometry.attributes.position.count + '/' + (f.material && f.material.uuid)).join(',');
      if (!grupos.has(sig)) grupos.set(sig, []); grupos.get(sig).push(folhas);
    });
    grupos.forEach((lista, sig) => {
      if (lista.length < 4) return; const nF = lista[0].length;
      for (let k = 0; k < nF; k++) {
        const f0 = lista[0][k], im = new T.InstancedMesh(f0.geometry, f0.material, lista.length); im.name = 'setor:' + z.nome + ':' + sig.split('|')[0] + ':' + k;
        lista.forEach((folhas, i) => { const f = folhas[k]; f.updateMatrixWorld(true); im.setMatrixAt(i, f.matrixWorld); f.visible = false; f.userData._setorInst = { im, i }; });
        im.instanceMatrix.needsUpdate = true; im.castShadow = f0.castShadow; im.receiveShadow = f0.receiveShadow; im.raycast = () => {}; eng.scene.add(im); (z._pools = z._pools || []).push(im);
      }
    });
  }
  function removerPool(z, eng) { (z._pools || []).forEach((im) => { if (im.parent) im.parent.remove(im); try { if (im.dispose) im.dispose(); } catch (e) { /* ignora */ } }); z._pools = []; void eng; }   /* geometria/material são das malhas originais: o dispose delas vem na descarga */
  /** Fade-in (Tween.js): materiais clonados com opacidade 0 → 1; ao terminar, volta o material original. Só para lotes pequenos. */
  function fade(novos, eng) {
    const TW = window.TWEEN, ms = []; novos.forEach((n) => n.traverse && n.traverse((m) => { if (m.isMesh && m.visible && m.material && !Array.isArray(m.material) && !m.material.transparent) ms.push(m); }));
    if (!TW || !TW.Tween || !ms.length || ms.length > 400) return;
    const st = { k: 0 }; ms.forEach((m) => { m.userData._matFade = m.material; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0; });
    new TW.Tween(st).to({ k: 1 }, 600).onUpdate(() => ms.forEach((m) => { if (m.material) m.material.opacity = st.k; })).onComplete(() => ms.forEach((m) => { if (m.userData._matFade) { try { m.material.dispose(); } catch (e) { /* ignora */ } m.material = m.userData._matFade; delete m.userData._matFade; } })).start();
    void eng;
  }

  /* ─────────────────────────── oclusão de fachada (prédios de peças) ─────────────────────────── */
  let _texVidro = null;
  function texVidro(T) {
    if (_texVidro) return _texVidro; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#22384f'; g.fillRect(0, 0, 256, 256); const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, 'rgba(160,200,230,.35)'); gr.addColorStop(0.5, 'rgba(40,70,100,.1)'); gr.addColorStop(1, 'rgba(160,200,230,.25)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#9aa3ad'; for (let i = 0; i <= 4; i++) g.fillRect(i * 64 - 2, 0, 4, 256); g.fillStyle = '#5b6470'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 128, 256, 10);   /* montantes e testeiras de 2 andares */
    _texVidro = new T.CanvasTexture(cv); _texVidro.wrapS = _texVidro.wrapT = T.RepeatWrapping; _texVidro.userData = { compartilhado: true, odCompartilhado: true }; return _texVidro;
  }
  SOVE.texVidro = texVidro;
  /** Casca opaca: 4 faces + cobertura de uma caixa W × D × H (local, base em y = 0); textura repetida por andar (pe) e por módulo (bay). */
  let _texInt = null;
  /** [232ª] "Interior escuro" visto pelas janelas de um prédio de alvenaria (cortinas/persianas em penumbra) — opaco, sem dar para ver dentro. */
  function texInterior(T) {
    if (_texInt) return _texInt; const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#1b2430'); gr.addColorStop(1, '#2a3442'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 6) { g.fillStyle = 'rgba(160,170,185,' + (0.05 + (x % 18 ? 0 : 0.06)) + ')'; g.fillRect(x, 0, 2, 128); }   /* pregas de cortina */
    g.fillStyle = 'rgba(255,236,190,0.10)'; g.fillRect(40, 20, 50, 30);
    _texInt = new T.CanvasTexture(cv); _texInt.wrapS = _texInt.wrapT = T.RepeatWrapping; _texInt.userData = { compartilhado: true, odCompartilhado: true }; return _texInt;
  }
  /* [378ª] a casca é UMA malha para as quatro fachadas (antes, quatro malhas com quatro cópias da textura), dividida por andar: assim o andar em que se está
     entrando abre a fachada de verdade e os outros continuam cobertos. As portas do térreo são furos nela, com um vão escuro atrás (de fora não se vê o
     interior, que nem está na cena). Causa: a casca era um retângulo inteiro por fachada; cobria a porta de entrada e, para deixar entrar, saía inteira. */
  function casca(T, W, D, H, pe, bay, interna, portas) {
    const g = new T.Group(), tex = interna ? texInterior(T) : texVidro(T), pos = [], nor = [], uv = [], faixas = [], N = Math.max(1, Math.round(H / pe)), VAO = 0.55;
    const quad = (o, ex, n, a0, a1, y0, y1) => { if (a1 - a0 < 1e-4 || y1 - y0 < 1e-4) return; const P = (a, y) => [o[0] + ex[0] * a, y, o[1] + ex[1] * a], A = P(a0, y0), B = P(a1, y0), C = P(a1, y1), E = P(a0, y1); [A, B, C, A, C, E].forEach((q) => { pos.push(q[0], q[1], q[2]); nor.push(n[0], 0, n[1]); }); [[a0, y0], [a1, y0], [a1, y1], [a0, y0], [a1, y1], [a0, y1]].forEach((q) => uv.push(q[0] / (bay * 4), q[1] / (pe * 2))); };
    /* fachadas: origem no canto esquerdo de quem olha de fora, direção ao longo dela e normal */
    const F4 = [{ o: [-W / 2, D / 2], ex: [1, 0], n: [0, 1], L: W, a: (p) => p.u + W / 2, d: (p) => Math.abs(p.v - D / 2) }, { o: [W / 2, -D / 2], ex: [-1, 0], n: [0, -1], L: W, a: (p) => W / 2 - p.u, d: (p) => Math.abs(p.v + D / 2) }, { o: [W / 2, D / 2], ex: [0, -1], n: [1, 0], L: D, a: (p) => D / 2 - p.v, d: (p) => Math.abs(p.u - W / 2) }, { o: [-W / 2, -D / 2], ex: [0, 1], n: [-1, 0], L: D, a: (p) => p.v + D / 2, d: (p) => Math.abs(p.u + W / 2) }];
    const vp = [], vc = [];
    F4.forEach((f) => { f.furos = (portas || []).filter((p) => f.d(p) < 0.6 && F4.every((q) => q === f || q.d(p) >= f.d(p))).map((p) => ({ a0: Math.max(0, f.a(p) - p.l / 2), a1: Math.min(f.L, f.a(p) + p.l / 2), h: Math.min(pe - 0.05, p.h) })).sort((a, b) => a.a0 - b.a0); });
    for (let k = 0; k < N; k++) {
      const ini = pos.length / 3, y0 = k * pe, y1 = k === N - 1 ? H : (k + 1) * pe;
      F4.forEach((f) => {
        if (k || !f.furos.length) { quad(f.o, f.ex, f.n, 0, f.L, y0, y1); return; }
        let a = 0; f.furos.forEach((q) => { quad(f.o, f.ex, f.n, a, q.a0, 0, y1); quad(f.o, f.ex, f.n, q.a0, q.a1, q.h, y1); a = Math.max(a, q.a1); }); quad(f.o, f.ex, f.n, a, f.L, 0, y1);
      });
      faixas.push([ini, pos.length / 3 - ini]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const pele = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, roughness: interna ? 0.9 : 0.25, metalness: interna ? 0 : 0.55 })); g.add(pele);
    /* vão atrás de cada porta: fundo, lados, teto e piso, do mais claro (na porta) ao mais escuro (no fundo) */
    F4.forEach((f) => f.furos.forEach((q) => {
      const P = (a, y, d) => [f.o[0] + f.ex[0] * a - f.n[0] * d, y, f.o[1] + f.ex[1] * a - f.n[1] * d], c = (d) => (d ? [0.045, 0.06, 0.08] : [0.16, 0.19, 0.23]);
      const face = (...v) => [0, 1, 2, 0, 2, 3].forEach((i) => { vp.push(...P(...v[i])); vc.push(...c(v[i][2])); }), { a0, a1, h } = q, E = VAO;
      face([a0, 0, E], [a1, 0, E], [a1, h, E], [a0, h, E]); face([a0, 0, 0], [a0, 0, E], [a0, h, E], [a0, h, 0]); face([a1, 0, E], [a1, 0, 0], [a1, h, 0], [a1, h, E]); face([a0, h, E], [a1, h, E], [a1, h, 0], [a0, h, 0]); face([a0, 0.01, 0], [a1, 0.01, 0], [a1, 0.01, E], [a0, 0.01, E]);
    }));
    let vao = null; if (vp.length) { const gv = new T.BufferGeometry(); gv.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); gv.setAttribute('color', new T.Float32BufferAttribute(vc, 3)); vao = new T.Mesh(gv, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); g.add(vao); }
    const teto = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 })); teto.rotation.x = -Math.PI / 2; teto.position.y = H + 0.05; g.add(teto);
    g.traverse((x) => { if (x.isMesh) x.raycast = () => {}; }); g.userData.cascaPredio = true;
    /** abre só a faixa do andar k (null = tudo coberto) */
    g.userData.abrir = (k) => {
      if (g.userData.aberto === k) return; g.userData.aberto = k; if (vao) vao.visible = k !== 0; const f = k == null ? null : faixas[k], tot = pos.length / 3; if (!f) { geo.setIndex(null); return; }
      const ix = []; for (let i = 0; i < tot; i++) if (i < f[0] || i >= f[0] + f[1]) ix.push(i); geo.setIndex(ix);
    };
    g.userData.aberto = null; return g;
  }
  SOVE.casca = casca;
  /** Prédios de peças (totem 'edificio-modular' gerado): com a câmera FORA, nenhuma peça do prédio é desenhada (nem a pele de vidro — o corte
   *  por andar do CullingPredial recebe "fora" para todas as classes, inclusive a casca, e os pedaços fundidos do BuildingBakingManager
   *  somem junto) e entra a CASCA opaca (fachadas + cobertura, 3 chamadas de desenho). DENTRO, a casca sai e o corte por andar volta ao
   *  normal (andar da câmera ±1). [378ª] NA PORTA (a menos de 4 m dela), a casca abre só a faixa do térreo, e só depois que a estrutura dele está pronta. */
  function fachadas(eng, view, m, dt) {
    SOVE._tFach = Math.min(1.5, (SOVE._tFach || 0) - (dt > 0 ? dt : 0.016));   /* [238ª] nunca mais de 1,5 s de espera (delta negativo) */
    if (SOVE._tFach <= 0) { SOVE._tFach = 1.5; SOVE._totens = cfg3D(m).fachada === false ? [] : (m.objects || []).filter((o) => o.tipo === 'edificio-modular' && o.modular && o.modular.gerado !== false && o.modular.cx != null); SOVE._entradas = SOVE._totens.length && window.CullingPredial && eng._cp ? new Map(CullingPredial._predios(eng).map((P) => [P.id, P.ent || []])) : null; }   /* [232ª] todos os prédios de peças: vidro → casca opaca na fachada; alvenaria → casca interna escura (atrás das janelas) */
    const totens = SOVE._totens || []; const c = view._camera; if (!c) return;
    if (!totens.length) { if (SOVE._fachadas.size) restaurarFachadas(eng); return; }
    const H = altPiso(m), vivos = new Set();
    totens.forEach((o) => {
      vivos.add(o.id); const md = o.modular; let F = SOVE._fachadas.get(o.id); if (!F) { F = { o, estado: null, casca: null }; SOVE._fachadas.set(o.id, F); } const vid = cascaPara(o, m);
      const ent = (vid && SOVE._entradas && SOVE._entradas.get(o.id)) || [], sig = [md.cx, md.cy, md.ang, md.largura, md.profundidade, md.andares, vid, H].join(',') + '|' + ent.map((p) => [p.u, p.v, p.l, p.h].map((x) => x.toFixed(2)).join(' ')).join(';'); F.vidro = vid; if (F.sig !== sig) { if (F.casca && F.casca.parent) F.casca.parent.remove(F.casca); F.casca = null; F.sig = sig; F.estado = null; }
      const CP = window.CullingPredial, P = CP && CP.ativo && eng._cp ? CP._predios(eng).find((p) => p.id === o.id) : null, R = P ? CP._rel(P, c, (window.View3D && View3D.EYE_HEIGHT) || 1.65) : null;
      let dentro; if (R) dentro = R.dentro ? 'dentro' : R.entrando && CP.estruturaPronta(eng, o.id, 0) && CP.estruturaPronta(eng, o.id, 1) ? 'porta' : 'fora';
      else { const dx = c.x - md.cx, dz = c.z - md.cy, a = md.ang || 0, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a); dentro = Math.abs(lx) <= md.largura / 2 + 0.3 && Math.abs(lz) <= md.profundidade / 2 + 0.3 && c.y >= -((md.subsolos || 0) * H) - 1 && c.y <= (md.andares || 1) * H + 3 ? 'dentro' : 'fora'; }
      F.dentro = dentro === 'dentro'; if (F.estado === dentro) return; F.estado = dentro;
      if (!F.casca) { const ins = vid ? 0 : 0.45, cs = casca(eng.THREE, md.largura - ins * 2, md.profundidade - ins * 2, (md.andares || 1) * H - (vid ? 0 : 0.2), H, 1.5, !vid, ent); cs.position.set(md.cx, vid ? 0 : 0.1, md.cy); cs.rotation.y = -(md.ang || 0); F.casca = cs; }
      if (dentro === 'dentro') { if (F.casca.parent) F.casca.parent.remove(F.casca); return; }
      F.casca.userData.abrir(dentro === 'porta' ? 0 : null); if (!F.casca.parent) eng.scene.add(F.casca);
    });
    SOVE._fachadas.forEach((F, id) => { if (!vivos.has(id)) { if (F.casca && F.casca.parent) F.casca.parent.remove(F.casca); SOVE._fachadas.delete(id); } });
  }
  /** [232ª] Este prédio de peças usa a casca opaca por fora? 'auto' (padrão) = prédios de pele de vidro; true = todos; false = nenhum.
   *  (Prédio de alvenaria sem casca: por fora ficam só a fachada, as janelas e a porta de entrada — o interior não entra na cena.) */
  function cascaPara(mk, m) {
    const f = cfg3D(m || mapa()).fachada; if (f === false) return false; if (f === true) return true;
    const MB = window.ModularBuildingEngine; let fa = mk && mk.modular && mk.modular.fachada; try { if (MB && MB.norm) fa = MB.norm(mk.modular).fachada || fa; } catch (e) { /* ignora */ }
    return fa === 'vidro';
  }
  SOVE.cascaPara = cascaPara;
  /** O prédio (id do totem) está com a oclusão de fachada ativa (câmera fora)? */
  SOVE.fachadaFechada = (id) => { const F = SOVE._fachadas.get(id); return !!(F && F.estado === 'fora' && F.vidro); };   /* [232ª] só a pele de vidro some por fora (a alvenaria fica com fachada + janelas) */
  function restaurarFachadas(eng) { SOVE._fachadas.forEach((F) => { if (F.casca && F.casca.parent) F.casca.parent.remove(F.casca); }); SOVE._fachadas.clear(); void eng; }
  SOVE.restaurarFachadas = () => restaurarFachadas(SOVE._eng);

  /* ─────────────────────────── detecção automática (busca) ─────────────────────────── */
  const ESTRUT = /^(piso|piso-custom|teto|teto-gesso|telha|setor-render|via-urbana|estrada|ferrovia|terreno.*|usina-.*|torre-transmissao|subestacao|megatorre|edificio-modular|calcada)$/;
  function detectar(m, metodo, opc) {
    m = m || mapa(); if (!m) return []; opc = opc || {}; const H = altPiso(m), out = [];
    const objs = (m.objects || []).filter((o) => !ESTRUT.test(o.tipo || '') && Number.isFinite(+o.x) && Number.isFinite(+o.y));
    const caixaDeLista = (lista, nome, folga, piso) => { if (!lista.length) return null; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity; lista.forEach((o) => { const w = (+o.largura || 0.5) / 2, d = (+o.profundidade || 0.5) / 2, r = Math.hypot(w, d), b = (o.piso || 0) * H + (+o.elevacao || 0); x0 = Math.min(x0, o.x - r); x1 = Math.max(x1, o.x + r); z0 = Math.min(z0, o.y - r); z1 = Math.max(z1, o.y + r); y0 = Math.min(y0, b); y1 = Math.max(y1, b + (+o.altura || 1)); }); const f = folga == null ? 1 : folga; return { nome, x: (x0 + x1) / 2, z: (z0 + z1) / 2, W: x1 - x0 + 2 * f, D: z1 - z0 + 2 * f, y0: Math.max(-50, y0 - 0.2), H: Math.max(2.6, y1 - y0 + 0.6), piso: piso || 0 }; };
    if (metodo === 'comodos') {
      const N = window.EletricaNucleo; if (!N || !N.detectarComodos) return [];
      const pisos = [...new Set((m.walls || []).map((w) => w.piso || 0))];
      pisos.forEach((pz) => { (N.detectarComodos(m.walls || [], { piso: pz, minArea: opc.minArea || 4 }) || []).forEach((poly, i) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); out.push({ nome: (opc.prefixo || 'Cômodo') + ' ' + (pz ? pz + '.' : '') + (i + 1), x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, W: Math.max(...xs) - Math.min(...xs) - 0.1, D: Math.max(...zs) - Math.min(...zs) - 0.1, y0: pz * H, H: H, piso: 0 }); }); });
    } else if (metodo === 'proximidade') {
      const R = opc.raio || 8, minimo = opc.minimo || 4, C = R, cel = new Map(), pai = objs.map((_, i) => i), raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
      const yDe = (o) => (o.piso || 0) * H + (+o.elevacao || 0);
      objs.forEach((o, i) => { const k = Math.floor(o.x / C) + ',' + Math.floor(o.y / C) + ',' + Math.floor(yDe(o) / H); if (!cel.has(k)) cel.set(k, []); cel.get(k).push(i); });
      objs.forEach((o, i) => { const cx = Math.floor(o.x / C), cz = Math.floor(o.y / C), cyv = Math.floor(yDe(o) / H); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) (cel.get((cx + dx) + ',' + (cz + dz) + ',' + cyv) || []).forEach((j) => { if (j > i) { const q = objs[j]; if (Math.hypot(q.x - o.x, q.y - o.y, (yDe(q) - yDe(o))) <= R) { const a = raiz(i), b = raiz(j); if (a !== b) pai[a] = b; } } }); });
      const grupos = new Map(); objs.forEach((o, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(o); });
      let k = 0; grupos.forEach((l) => { if (l.length < minimo) return; k++; const b = caixaDeLista(l, (opc.prefixo || 'Grupo') + ' ' + k, 1); if (b) out.push(b); });
    } else if (metodo === 'grade') {
      const S = opc.tamanho || 50, cel = new Map(); objs.forEach((o) => { const k = Math.floor(o.x / S) + ',' + Math.floor(o.y / S); if (!cel.has(k)) cel.set(k, []); cel.get(k).push(o); });
      cel.forEach((l, k) => { if (l.length < (opc.minimo || 3)) return; const [i, j] = k.split(',').map(Number), b = caixaDeLista(l, 'x', 0); out.push({ nome: (opc.prefixo || 'Célula') + ' ' + i + ',' + j, x: (i + 0.5) * S, z: (j + 0.5) * S, W: S, D: S, y0: Math.min(0, b.y0), H: Math.max(H, b.y0 + b.H - Math.min(0, b.y0)), piso: 0 }); });
    } else if (metodo === 'andares') {
      (m.objects || []).filter((o) => o.tipo === 'edificio-modular' && o.modular && o.modular.cx != null).forEach((t) => {
        const md = t.modular, nA = md.andares || 1, sub = md.subsolos || 0; for (let k = -sub; k < nA; k++) out.push({ nome: (t.nome || 'Prédio').replace(/^Totem — /, '') + ' · andar ' + k, x: md.cx, z: md.cy, a: md.ang || 0, W: md.largura + 1, D: md.profundidade + 1, y0: k * H + 0.05, H: H - 0.1, piso: 0 });
      });
    }
    return out;
  }
  SOVE.detectar = detectar;
  /** Cria as caixas detectadas no mapa (todas as cópias). Devolve quantas. */
  function criarCaixas(m, caixas) {
    const M = window.Mapping; if (!m || !M || !caixas.length) return 0; const novos = [];
    caixas.forEach((b) => { const o = M.addObject(m, b.x, b.z, 'setor-render', { _naoEmpilhar: true }); Object.assign(o, { largura: +b.W.toFixed(2), profundidade: +b.D.toFixed(2), altura: +b.H.toFixed(2), elevacao: +b.y0.toFixed(2), piso: 0, angulo: b.a || 0, setor: { nome: b.nome }, nome: b.nome }); novos.push(o); });
    const IT = window.InfraTipos; (IT && IT.mapas ? IT.mapas() : []).forEach((mm) => { if (mm === m) return; novos.forEach((o) => { if (!(mm.objects || []).some((x) => x.id === o.id)) (mm.objects = mm.objects || []).push(JSON.parse(JSON.stringify(o))); }); });
    try { if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ }
    SOVE._sig = ''; SOVE._zt = 0; SOVE._lc = null; recarregar3D(); if (window.MapView) MapView._redrawDirty = true; return novos.length;
  }
  SOVE.criarCaixas = criarCaixas;
  function recarregar3D() { const V = window.View3D; if (V && V._engine && V._rebuildScene) try { V._rebuildScene(); } catch (e) { /* ignora */ } }
  SOVE.recarregar3D = recarregar3D;

  /* ─────────────────────────── objeto 'setor-render' (caixa volumétrica) ─────────────────────────── */
  function construirCaixa(P, c) {
    const { T, W, H, D, obj } = c; if (!SOVE.modo && !(window.View3D && View3D._modoEdicao3D)) return;   /* fora do modo setores: invisível */
    const cor = new T.Color(corDe(nomeDe(obj)));
    P.add(new T.BoxGeometry(W, H, D), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.12, depthWrite: false }), 0, H / 2, 0, { solta: true });
    const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, D)), new T.LineBasicMaterial({ color: cor })); e.position.y = H / 2; c.g.add(e);
  }
  function draw2D(renderer, ctx, obj) {
    const z = renderer.view.zoom, W = (+obj.largura || 4) * z, D = (+obj.profundidade || 4) * z, cor = corDe(nomeDe(obj)), m = renderer.mapData, Z = m ? zonas(m) : null, zz = Z && Z.get(nomeDe(obj));
    ctx.save(); ctx.globalAlpha = SOVE.modo ? 1 : 0.55; ctx.fillStyle = cor + (SOVE.modo ? '2e' : '14'); ctx.fillRect(-W / 2, -D / 2, W, D);
    ctx.setLineDash(SOVE.modo ? [] : [6, 4]); ctx.strokeStyle = cor; ctx.lineWidth = SOVE.modo ? 2 : 1.2; ctx.strokeRect(-W / 2, -D / 2, W, D); ctx.setLineDash([]);
    if (SOVE.modo || z > 2) { ctx.fillStyle = cor; ctx.font = 'bold 11px system-ui'; const t = '🧊 ' + nomeDe(obj) + (zz ? ' · ' + (SOVE._nObjs != null || true ? contarMembros(m, zz) : '') + ' obj.' : ''); ctx.fillText(t, -W / 2 + 4, -D / 2 + 13); }
    ctx.restore();
  }
  function contarMembros(m, z) { if (z._cnt && z._cntV === SOVE.versao && z._cntN === (m.objects || []).length) return z._cnt; let n = 0; (m.objects || []).forEach((o) => { const s = setoresDoObjeto(o, m); if (s && s.includes(z.nome)) n++; }); z._cnt = n; z._cntV = SOVE.versao; z._cntN = (m.objects || []).length; return n; }
  function painel(obj) {
    const m = mapa(), Z = m ? zonas(m) : new Map(), z = Z.get(nomeDe(obj)), nomes = [...Z.keys()];
    return '<div class="map-panel-section setorPainel"><div class="map-panel-section-title">🧊 Setor de renderização</div>'
      + '<label class="map-panel-field"><span>Nome do setor (caixas com o mesmo nome = um setor)</span><input id="setorPainel-nome" type="text" list="setorPainel-lista" value="' + esc(nomeDe(obj)) + '"><datalist id="setorPainel-lista">' + nomes.map((n) => '<option value="' + esc(n) + '">').join('') + '</datalist></label>'
      + '<div style="font-size:11px;opacity:.8">' + (z ? z.caixas.length + ' caixa(s) · ' + contarMembros(m, z) + ' objeto(s) dentro · ' + (z.ativo ? '🟢 câmera dentro (carregado)' : '⚪ câmera fora (fora da cena)') : '') + '</div>'
      + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="setorPainel-ok">Aplicar</button><button type="button" class="btn btn-sm" id="setorPainel-modo">🧊 Modo setores</button></div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s);
    q('#setorPainel-ok') && q('#setorPainel-ok').addEventListener('click', () => { const n = (q('#setorPainel-nome').value || 'Setor').trim(); salvar({ setor: Object.assign({}, obj.setor || {}, { nome: n }), nome: n }); SOVE._sig = ''; SOVE._zt = 0; });
    q('#setorPainel-modo') && q('#setorPainel-modo').addEventListener('click', () => abrirModo());
  }

  /* ─────────────────────────── MODO SETORES (2D) ─────────────────────────── */
  let _jan = null, _ov = null;
  function abrirModo() {
    SOVE.modo = true; if (window.MapView) MapView._redrawDirty = true; recarregar3D();
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'setoresJanela';
    j.style.cssText = 'position:fixed;left:16px;top:90px;width:340px;max-height:calc(100vh - 120px);overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;z-index:9000;box-shadow:0 10px 30px rgba(0,0,0,.5);font:12px system-ui,sans-serif';
    j.innerHTML = '<div class="setorPainel-cab" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #334155;cursor:move;position:sticky;top:0;background:#0f172a"><b style="flex:1">🧊 Setores de renderização</b><button type="button" class="btn btn-sm" data-a="x">✕</button></div><div class="setorPainel-corpo" style="padding:8px 10px"></div>';
    document.body.appendChild(j);
    const cab = j.querySelector('.setorPainel-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = (e.clientX - arr.dx) + 'px'; j.style.top = (e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, m = mapa(); if (!m) return;
      if (a === 'x') { fecharModo(); return; }
      if (a === 'desenhar') iniciarDesenho();
      if (a === 'auto') { const metodo = j.querySelector('#setorPainel-met').value, p = +j.querySelector('#setorPainel-par').value || 0, cx = detectar(m, metodo, metodo === 'proximidade' ? { raio: p || 8 } : metodo === 'grade' ? { tamanho: p || 50 } : {}); if (!cx.length) toast('Nenhum setor encontrado por "' + metodo + '".', 'aviso'); else toast('🧊 ' + criarCaixas(m, cx) + ' setor(es) criados por ' + metodo); }
      if (a === 'apagar') { const n = b.dataset.n; apagarSetor(m, n); }
      if (a === 'ren') { const n = b.dataset.n, novo = (j.querySelector('[data-renome="' + CSS.escape(n) + '"]') || {}).value; if (novo && novo !== n) renomear(m, n, novo.trim()); }
      if (a === 'ir') { const z = zonas(m).get(b.dataset.n), V = window.View3D; if (z && z.caixas[0]) { const c0 = z.caixas[0]; if (V && V._camera && V._engine) { V._camera.x = c0.x; V._camera.z = c0.z; V._camera.y = c0.y0 + 1.65; } else if (window.MapView) { const R = MapView._renderer; R.view.cx = c0.x; R.view.cy = c0.z; MapView._redrawDirty = true; } } }
      render();
    });
    j.addEventListener('change', (e) => { const el = e.target, m = mapa(); if (!m || !el.dataset.k) return; let v = el.type === 'checkbox' ? el.checked : el.dataset.k === 'fachada' ? (el.value === 'true' ? true : el.value === 'false' ? false : 'auto') : el.value;
      if (/^auto[WDHR]/.test(el.dataset.k)) { v = Number(v); if (!Number.isFinite(v) || v < 0) return; }   /* [241ª] medidas da caixa automática */
      if (/^auto/.test(el.dataset.k)) { [window.MapView && MapView._map, window.View3D && View3D._map].forEach((x) => { if (x && x !== m && x.id === m.id) x.setores3D = Object.assign({}, x.setores3D || {}, { [el.dataset.k]: v }); }); SOVE._sig = ''; SOVE._zt = 0; setTimeout(recarregar3D, 0); } m.setores3D = Object.assign({}, m.setores3D || {}, { [el.dataset.k]: v }); SOVE._tFach = 0; SOVE._lc = null; try { InfraTipos.salvar(m, { simulacao: true }); } catch (er) { /* ignora */ } if (el.dataset.k === 'ativo' || el.dataset.k === 'fachada') recarregar3D(); render(); });
    const render = () => { try { j.querySelector('.setorPainel-corpo').innerHTML = htmlModo(); } catch (er) { console.warn('[Setores]', er); } };
    const iv = setInterval(() => { if (!j.isConnected) { clearInterval(iv); return; } if (!j.contains(document.activeElement)) render(); }, 1500);
    render(); return j;
  }
  function fecharModo() { SOVE.modo = false; cancelarDesenho(); if (_jan) { _jan.remove(); _jan = null; } if (window.MapView) MapView._redrawDirty = true; recarregar3D(); }
  SOVE.abrirModo = abrirModo; SOVE.fecharModo = fecharModo;
  function htmlModo() {
    const m = mapa(); if (!m) return 'Abra um mapa.'; const c = cfg3D(m), Z = zonas(m), n = (m.objects || []).length;
    let h = '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="ativo"' + (c.ativo !== false ? ' checked' : '') + '> Exclusão por setor ligada (objeto de setor sem a câmera não entra na cena)</label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:3px">Oclusão de fachada (casca opaca por fora): <select data-k="fachada"><option value="auto"' + (c.fachada == null || c.fachada === 'auto' ? ' selected' : '') + '>prédios de pele de vidro</option><option value="true"' + (c.fachada === true ? ' selected' : '') + '>todos os prédios de peças</option><option value="false"' + (c.fachada === false ? ' selected' : '') + '>desligada</option></select></label>'
      + '<div style="margin:6px 0;display:flex;gap:4px"><button type="button" class="btn btn-primary btn-sm" data-a="desenhar">▭ Desenhar caixa no 2D</button></div>'
      + '<div style="background:#1e293b;border-radius:8px;padding:6px;margin-bottom:6px"><b>Detecção automática</b><div style="display:flex;gap:4px;margin-top:4px;align-items:center"><select id="setorPainel-met"><option value="comodos">Por cômodos (paredes)</option><option value="proximidade">Por proximidade (raio m)</option><option value="grade">Por grade (célula m)</option><option value="andares">Por andar dos prédios</option></select><input id="setorPainel-par" type="number" placeholder="8 / 50" style="width:64px"><button type="button" class="btn btn-sm" data-a="auto">Buscar</button></div></div>';
    /* [241ª] setorização automática (a grade não é listada caixa a caixa: só o resumo) */
    const au = autoCfg(m), nAuto = [...Z.values()].filter((z) => z.auto), nAutoAt = nAuto.filter((z) => z.ativo).length;
    h += '<div style="background:#1e293b;border-radius:8px;padding:6px;margin-bottom:6px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="auto"' + (c.auto ? ' checked' : '') + '> <b>⬚ Setorizar o mapa todo automaticamente</b></label>'
      + '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:4px;opacity:' + (c.auto ? 1 : 0.55) + '">Caixa: <input data-k="autoW" type="number" min="4" step="1" style="width:52px" value="' + (au ? au.W : (+c.autoW || 24)) + '">×<input data-k="autoD" type="number" min="4" step="1" style="width:52px" value="' + (au ? au.D : (+c.autoD || 24)) + '">×<input data-k="autoH" type="number" min="1" step="0.5" style="width:48px" value="' + (au ? au.H : (+c.autoH || 4.2)) + '"> m · raio de carga <input data-k="autoRaio" type="number" min="0" step="1" style="width:48px" value="' + (au ? au.raio : 16) + '"> m</div>'
      + (au ? '<div style="font-size:11px;opacity:.8;margin-top:3px">' + nAuto.length + ' caixa(s) automática(s) · ' + nAutoAt + ' carregada(s) agora</div>' : '<div style="font-size:11px;opacity:.7;margin-top:3px">Sem desenhar caixa nenhuma: cada objeto (fora dos setores desenhados) cai na caixa da grade que contém o seu centro; só as caixas perto da câmera ficam carregadas, com os scripts e a lógica delas.</div>') + '</div>';
    let carregados = 0; Z.forEach((z) => { if (z.ativo) carregados += z.carregados.size; });
    h += '<div style="font-size:11px;opacity:.8;margin-bottom:4px">' + Z.size + ' setor(es) · ' + n + ' objeto(s) no mapa' + (window.View3D && View3D._engine ? ' · na cena 3D agora: ' + (View3D._engine._pickMeshes || []).length + ' malha(s) clicável(is)' : '') + '</div>';
    h += [...Z.values()].filter((z) => !z.auto).map((z) => '<div style="border-top:1px solid #1e293b;padding:4px 0;display:flex;gap:4px;align-items:center"><span style="width:10px;height:10px;border-radius:3px;background:' + z.cor + ';display:inline-block"></span><input data-renome="' + esc(z.nome) + '" value="' + esc(z.nome) + '" style="flex:1;min-width:0"><span style="opacity:.7;font-size:11px">' + z.caixas.length + '▭ · ' + contarMembros(m, z) + ' obj ' + (z.ativo ? '🟢' : '⚪') + '</span><button type="button" class="btn btn-sm" data-a="ren" data-n="' + esc(z.nome) + '" title="Renomear (juntar: use o nome de outro setor)">✎</button><button type="button" class="btn btn-sm" data-a="ir" data-n="' + esc(z.nome) + '" title="Ir até o setor">🎯</button><button type="button" class="btn btn-sm" data-a="apagar" data-n="' + esc(z.nome) + '" title="Apagar as caixas do setor">🗑️</button></div>').join('');
    h += '<div style="font-size:11px;opacity:.7;margin-top:6px">Arraste na grade para criar a caixa; ela entra no setor escrito abaixo. Várias caixas com o mesmo nome formam UM setor. Altura e elevação da caixa no painel do objeto (ou pelas alças do Modo Edição no 3D).</div>'
      + '<label class="map-panel-field" style="margin-top:4px"><span>Setor das novas caixas</span><input data-k="atual" type="text" value="' + esc(c.atual || 'Setor 1') + '"></label>';
    return h;
  }
  function apagarSetor(m, nome) {
    const ids = new Set((m.objects || []).filter((o) => o.tipo === 'setor-render' && nomeDe(o) === nome).map((o) => o.id)); if (!ids.size) return;
    const IT = window.InfraTipos; (IT && IT.mapas ? IT.mapas() : [m]).forEach((mm) => { mm.objects = (mm.objects || []).filter((o) => !ids.has(o.id)); }); if (!(IT && IT.mapas)) m.objects = m.objects.filter((o) => !ids.has(o.id));
    try { DB.saveMap(m); } catch (e) { /* ignora */ } SOVE._sig = ''; SOVE._zt = 0; SOVE._lc = null; recarregar3D(); if (window.MapView) MapView._redrawDirty = true; toast('🗑️ Setor "' + nome + '" apagado (os objetos voltam a ser sempre montados).');
  }
  function renomear(m, de, para) {
    const IT = window.InfraTipos; (m.objects || []).filter((o) => o.tipo === 'setor-render' && nomeDe(o) === de).forEach((o) => { const f = (q) => { q.setor = Object.assign({}, q.setor || {}, { nome: para }); q.nome = para; }; if (IT && IT.paraTodos) IT.paraTodos(o.id, f); else f(o); });
    try { DB.saveMap(m); } catch (e) { /* ignora */ } SOVE._sig = ''; SOVE._zt = 0; if (window.MapView) MapView._redrawDirty = true;
  }
  /* desenho da caixa no 2D (sobreposição que captura o arraste) */
  function iniciarDesenho() {
    cancelarDesenho(); const MV = window.MapView, R = MV && MV._renderer, cv = R && R.canvas; if (!cv || !cv.isConnected) { toast('Abra o mapa 2D para desenhar a caixa.', 'aviso'); return; }
    const ov = _ov = document.createElement('canvas'); ov.width = cv.width; ov.height = cv.height; ov.style.cssText = 'position:absolute;left:' + cv.offsetLeft + 'px;top:' + cv.offsetTop + 'px;width:' + cv.clientWidth + 'px;height:' + cv.clientHeight + 'px;z-index:30;cursor:crosshair'; cv.parentElement.appendChild(ov);
    const mundo = (e) => { const r = ov.getBoundingClientRect(), w = R.screenToWorld((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); return { x: w.x, z: w.y }; };
    let a = null, b = null; const g = ov.getContext('2d');
    const desenhar = () => { g.clearRect(0, 0, ov.width, ov.height); if (!a || !b) return; const p = R.worldToScreen(a.x, a.z), q = R.worldToScreen(b.x, b.z); g.fillStyle = 'rgba(34,197,94,.18)'; g.strokeStyle = '#22c55e'; g.lineWidth = 2; g.fillRect(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(q.x - p.x), Math.abs(q.y - p.y)); g.strokeRect(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(q.x - p.x), Math.abs(q.y - p.y)); g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.fillText(Math.abs(b.x - a.x).toFixed(1) + ' × ' + Math.abs(b.z - a.z).toFixed(1) + ' m', Math.max(p.x, q.x) + 6, Math.max(p.y, q.y) + 14); };
    ov.addEventListener('pointerdown', (e) => { if (e.button !== 0) { cancelarDesenho(); return; } a = mundo(e); b = a; ov.setPointerCapture(e.pointerId); desenhar(); });
    ov.addEventListener('pointermove', (e) => { if (!a) return; b = mundo(e); desenhar(); });
    ov.addEventListener('pointerup', () => { if (!a || !b) return; const W = Math.abs(b.x - a.x), D = Math.abs(b.z - a.z), m = mapa(); if (W > 0.5 && D > 0.5 && m) { const nome = cfg3D(m).atual || 'Setor 1'; criarCaixas(m, [{ nome, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, W, D, y0: 0, H: altPiso(m) }]); toast('▭ Caixa criada no setor "' + nome + '"'); } a = b = null; desenhar(); });
    ov.addEventListener('contextmenu', (e) => { e.preventDefault(); cancelarDesenho(); });
    ov.addEventListener('wheel', (e) => { e.preventDefault(); cv.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
    SOVE._esc = (e) => { if (e.key === 'Escape') cancelarDesenho(); }; document.addEventListener('keydown', SOVE._esc);
    toast('▭ Arraste na grade para desenhar a caixa do setor (Esc ou botão direito termina).');
  }
  function cancelarDesenho() { if (_ov) { _ov.remove(); _ov = null; } if (SOVE._esc) { document.removeEventListener('keydown', SOVE._esc); SOVE._esc = null; } }
  SOVE.iniciarDesenho = iniciarDesenho;

  /* ─────────────────────────── eventos ─────────────────────────── */
  SOVE._ev = {}; SOVE.on = (ev, fn) => { (SOVE._ev[ev] = SOVE._ev[ev] || []).push(fn); }; SOVE.emit = (ev, d) => (SOVE._ev[ev] || []).forEach((f) => { try { f(d); } catch (e) { /* ignora */ } });

  /* ─────────────────────────── registro e ganchos ─────────────────────────── */
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('setor-render', { rotulo: 'Setor de renderização (caixa volumétrica)', categoria: 'outros', especial: true, perfil: { w: 10, d: 10, h: 3, y0: 0, color: 0x22c55e }, icone: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>', build: () => true });
  OD.registrar('setor-render', { rotulo: 'Setor de renderização', padrao: 'caixa', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    caixa: { rotulo: 'Caixa volumétrica do setor (invisível fora do modo setores)', w: 10, d: 10, h: 3, build: construirCaixa, colisores: () => [] },
  } });
  if (window.ObjectTypes && ObjectTypes.register) ObjectTypes.register('setor-render', Object.assign({}, ObjectTypes.get('setor-render') || {}, { semCaixa2D: true, matchesDraw2D: (o) => o.tipo === 'setor-render', draw2D }));
  /** [241ª] 2D (com o modo Setores aberto): contorno tracejado das caixas da setorização automática (uma por célula da grade; verde = carregada). */
  function desenharAuto2D(R) {
    if (!SOVE.modo || !R || !R.ctx) return; const m = R.mapData || R._map; if (!m || !autoCfg(m)) return; const Z = zonas(m), ctx = R.ctx, vistos = new Map(); try { membros(m); } catch (e) { /* ignora */ }
    Z.forEach((z) => { if (!z.auto) return; const b = z.caixas[0], k = Math.round(b.x * 10) + ',' + Math.round(b.z * 10); const v = vistos.get(k); if (!v) vistos.set(k, { b, ativo: z.ativo, n: z.membros.size }); else { v.ativo = v.ativo || z.ativo; v.n += z.membros.size; } });
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; ctx.font = '10px system-ui';
    vistos.forEach(({ b, ativo, n }) => {
      const p = R.worldToScreen(b.x - b.W / 2, b.z - b.D / 2), q = R.worldToScreen(b.x + b.W / 2, b.z + b.D / 2), x = Math.min(p.x, q.x), y = Math.min(p.y, q.y), w = Math.abs(q.x - p.x), h = Math.abs(q.y - p.y);
      ctx.strokeStyle = ativo ? '#22c55e' : '#64748b'; ctx.globalAlpha = 0.85; ctx.strokeRect(x, y, w, h); if (ativo) { ctx.globalAlpha = 0.08; ctx.fillStyle = '#22c55e'; ctx.fillRect(x, y, w, h); }
      if (w > 60) { ctx.globalAlpha = 0.9; ctx.fillStyle = ativo ? '#22c55e' : '#94a3b8'; ctx.fillText('⬚ ' + n + ' obj.', x + 4, y + 12); }
    });
    ctx.restore();
  }
  function instalar() {
    const R2 = window.Map2DRenderer; if (R2 && R2.prototype && R2.prototype._renderFrame && !R2.prototype._sovePatchRender) { R2.prototype._sovePatchRender = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenharAuto2D(this); } catch (e) { /* ignora */ } return r; }; }
    const E = window.Engine3D; if (E && E.prototype && E.prototype._buildOneObjectMesh && !E.prototype._sovePatch) {
      E.prototype._sovePatch = true; const b0 = E.prototype._buildOneObjectMesh;
      E.prototype._buildOneObjectMesh = function (obj) { if (bloqueado(this, obj)) return; return b0.apply(this, arguments); };   /* [231ª] exclusão absoluta por setor */
      const s0 = E.prototype.setScene; if (typeof s0 === 'function') E.prototype.setScene = function () { SOVE.zonas.forEach((z) => { z.carregados.clear(); z._pools = []; }); SOVE._fila = []; SOVE._filaSaida = []; SOVE._fachadas.forEach((F) => { if (F.casca && F.casca.parent) F.casca.parent.remove(F.casca); }); SOVE._fachadas.clear(); const r = s0.apply(this, arguments); SOVE.zonas.forEach((z) => { if (z.ativo) z.membros.forEach((o) => z.carregados.add(o.id)); }); if (SOVE.ligado(this.mapData)) setTimeout(() => SOVE._recabear && SOVE._recabear(), 600); return r; };   /* [240ª] cabos refeitos já sabendo dos setores */
    }
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !SOVE._pq) { SOVE._pq = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    const CP = window.CullingPredial; if (CP && typeof CP._mostrar === 'function' && !CP._sovePatch) { CP._sovePatch = true; const m0 = CP._mostrar; CP._mostrar = function (eng, e, deve) { if (deve && e && !e.externo378 && SOVE.fachadaFechada(e.id) && !(CP.EXT_SEMPRE && CP.EXT_SEMPRE.has(e.papel))) deve = false; return m0.call(this, eng, e, deve); }; }   /* [231ª] câmera fora do prédio: só a casca opaca; [378ª] externo378: calçada, jardim e o que está na cobertura vista de cima não ficam atrás da casca */
    const MV = window.MapView; if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'setores')) {
      MV.PTOOLS.push({ id: 'setores', icon: '🧊', label: 'Setores', title: 'Setores de renderização: caixas volumétricas (manual ou por busca automática) — objeto de setor só é montado no 3D quando a câmera está dentro dele.' });
      if (typeof MV._setPTool === 'function' && !MV._sovePatch) { MV._sovePatch = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'setores') { abrirModo(); return; } return s0.apply(this, arguments); }; }
    }
  }
  /* [240ª] cabos de rede (estruturado) cujas pontas entraram/saíram da cena com o setor: refeitos quando o setor termina de carregar/descarregar */
  const recabear = () => { clearTimeout(SOVE._tCab); SOVE._tCab = setTimeout(() => { const V = window.View3D, e = V && V._engine; try { if (e && e.rebuildCabos) e.rebuildCabos(); } catch (er) { /* ignora */ } try { if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos(); } catch (er) { /* ignora */ } }, 120); };
  SOVE.on('carregado', recabear); SOVE.on('saiu', () => setTimeout(recabear, 400)); SOVE._recabear = recabear;
  instalar(); document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500);
  window.SpatialOcclusionVolumeEngine = SOVE;
  window.OcclusionVolumeZone = OcclusionVolumeZone;
})();
