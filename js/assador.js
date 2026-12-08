/* =====================================================================================================================
 * js/assador.js — [240ª rodada, 13/10/2026] ASSADOR / DESASSADOR DE PEÇAS (bake / unbake) — window.Assador.
 *
 * Pedido: "Faça um assador/desassador (bake/unbake) se já não tem, deve ser possível selecionar as peças com o selecionar e assar ou desassar.
 * Deve ser possível desassar uma peça individual. Pode ter um painel assim como o Setores."
 * (O app já tinha o BuildingBakingManager, mas ele só assa os prédios de peças — andar a andar, automático. Este é o assador GERAL, à mão.)
 *
 * COMO FUNCIONA
 *   • DADOS: um GRUPO ASSADO = { id, nome } em map.assados; cada peça (objeto ou parede) do grupo leva `assado: id`. Fica gravado com o mapa.
 *     Assar = marcar; desassar = desmarcar (uma peça, a seleção, um grupo inteiro ou tudo). Nada é apagado nem recriado no mapa: as peças
 *     continuam editáveis, clicáveis, com painel, scripts e grafos.
 *   • 3D: as malhas de todas as peças de um grupo são FUNDIDAS por material (mesmo tipo, cor, textura, transparência…) e por CÉLULA de 40 m
 *     (para o corte por campo de visão continuar valendo) → uma chamada de desenho por material e célula, em vez de uma por peça.
 *     [241ª] As peças originais SAEM do desenho (nó de topo com visible = false e matriz congelada — o three.js nem passa por elas) e a
 *     estrutura vira poucas malhas, como um objeto único. Clicar, selecionar, editar e apagar seguem pela caixa orientada da peça (sem
 *     raycaster por malha). Quando uma peça do grupo muda (script, painel, alça, setor que
 *     montou/desmontou), o grupo é assado de novo (com orçamento de tempo por quadro).
 *   • Peça assada fica SEMPRE montada (não sai por setor de renderização: é estrutura). Peças que se mexem ou acendem (robôs, carros, pessoas,
 *     luminárias, PCs, telas, projetores, câmeras, equipamentos de rede, interruptores/tomadas, tubos com o óculos espião, prédios/teatros
 *     com interior próprio…) e peças com script não são assadas — o painel avisa quantas ficaram de fora.
 *   • PAINEL "🔥 Assar" (ferramenta do 2D e botão no cabeçalho do 3D): assar a seleção num grupo novo ou juntar a um grupo, desassar a
 *     seleção, assar o mapa todo (um grupo por camada; as medidas/trenas não são peças 3D e ficam fora), lista dos grupos (selecionar no 2D,
 *     renomear, desassar). No painel de propriedades de cada objeto: "Peça assada em «grupo» — ♨️ Desassar esta peça" (desassar individual).
 *     Com o painel aberto, o 2D contorna em laranja o que está assado.
 *   • [245ª] ASSAR COM INSTÂNCIAS (🧬, padrão ligado): peças IDÊNTICAS (mesmo modelo, medidas e material) repetidas 3+ vezes numa célula viram
 *     um THREE.InstancedMesh (uma geometria + uma matriz por cópia) em vez de entrarem na fusão — ver assarCelula/geoHash.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const AS = { estat: { grupos: 0, folhas: 0, malhas: 0, ms: 0, assados: 0 }, modo: false, CELULA: 40 };
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const CORES = ['#f97316', '#eab308', '#ef4444', '#ec4899', '#a855f7', '#22c55e', '#06b6d4', '#84cc16'];
  /* tipos que NÃO são assados (mexem, acendem, têm interior/runtime próprio, ou o óculos espião precisa da malha própria) */
  /* [270ª] 'predio-estilo' (prédios por país, sem interior) pode ser assado — os outros 'predio-*' têm interior próprio */
  /* [361ª, lotes F e G] objetos que giram/andam/voam (motor, redução, eixo, hélice, centrífuga, autoclave, prendedor, fauna e flora, colmeia, formigueiro) também ficam fora */
  const NAO = /^(motor361|redutor361|eixo361|helice361|centrifuga361|autoclave361|prendedor361|animal361|ave361|inseto361|aranha361|teia361|flor361|colmeia361|formigueiro361|robo|carro|onibus|pedestre|humanoide|elevador|cftv|camera|catraca|cancela|porta-automatica|ventilador|relogio|luminaria|tv-receptor|radio-receptor|projetor|pc_|monitor|gabinete|teclado|mouse|notebook|workstation|smartphone|telefone|setor-render|texto3d|caixa-som|maquina-tracao|limitador|piano|cortina|ar-condicionado|fancoil|semaforo|sirene|interruptor|tomada|espelho\d|switch|patchpanel|dio\d|rack|servidor|nobreak|storage|access_point|firewall|nas_|impressora|esgoto_tubo|tubo-agua|prumada|busway|duto-hvac|difusor|via-urbana|estrada|ferrovia|terreno|gerador-cidade|montador|arranha-ceu|megatorre|predio-(?!estilo)|edificio-modular|teatro-|opera-|igreja-|templo-|capela-|cemiterio-|escola-|torre-relogio|biblioteca|museu-|usina-|subestacao|torre-transmissao|erb|emissora|central-telefonica|posto-combustivel|bomba-combustivel|hospital|quartel|delegacia|galpao|empresa-|ete|estacao-ferroviaria|computador-rele|vidro-entrada|detector|casa-robo|chuveiro|vaga-estacionamento|quadro-distribuicao|disjuntor)/;
  const temScript = (e) => Array.isArray(e.components) && e.components.some((c) => c && c.enabled !== false && c.code && String(c.code).trim().length > 40 && !/^\s*\/\*\*[\s\S]*Start[\s\S]*\*\/\s*function Start\(\)\s*\{\s*\}\s*function Update\(\)\s*\{\s*\}\s*$/.test(c.code));
  /** A entidade (objeto ou parede) pode ser assada? */
  /* [243ª] peça de PRÉDIO DE PEÇAS (arranha-céu/prédio modular): esse prédio já é fundido por andar sozinho (BuildingBakingManager, com
     instâncias para as peças repetidas e o corte por andar). Medido no arranha-céu de exemplo, térreo: 211 chamadas de desenho com a fusão
     por andar; assando as peças dele por cima, 505 (e o triplo de triângulos, porque a peça assada não segue o corte por andar). Ficam de fora. */
  const fusaoPorAndar = () => { try { return !!window.BuildingBakingManager && localStorage.getItem('od.bake') !== '0'; } catch (e) { return !!window.BuildingBakingManager; } };
  function assavel(e, tipoEnt) {
    if (!e) return false;
    if (e.edificioId && fusaoPorAndar()) return false;
    if (tipoEnt === 'wall' || e.x1 != null) return true;
    if (tipoEnt === 'porta') return e.visibility !== false;   /* [porta] a FOLHA (que abre/fecha) nunca é fundida — só batente, guarnição, vidros fixos */
    if (tipoEnt === 'janela') return e.visibility !== false && !temScript(e);
    if (!e.tipo || NAO.test(e.tipo)) return false;
    if (temScript(e) || e.visibility === false) return false;
    return true;
  }

  // ─────────────────────────── dados (grupos) ───────────────────────────
  const grupos = (m) => { if (!m) return []; if (!Array.isArray(m.assados)) m.assados = []; return m.assados; };
  const uid = () => 'asg_' + Math.random().toString(36).slice(2, 9);
  function grupoDe(m, id) { return grupos(m).find((g) => g.id === id) || null; }
  function novoGrupo(m, nome) { const gs = grupos(m), g = { id: uid(), nome: String(nome || ('Assado ' + (gs.length + 1))).slice(0, 60), cor: CORES[gs.length % CORES.length], criadoEm: new Date().toISOString() }; gs.push(g); return g; }
  /** Todas as cópias abertas do mesmo mapa (2D e 3D podem ter objetos/paredes distintos ou os mesmos). */
  const copias = (m) => { const out = [m]; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((x) => { if (x && x !== m && x.id === m.id && out.indexOf(x) < 0) out.push(x); }); return out; };
  const LISTA = { wall: 'walls', porta: 'portas', janela: 'janelas', object: 'objects' };
  /* [353ª] "Verifique o que está gerando os gargalos" — no cenário do IF (20 mil objetos) o perfil de CPU mostrou 10,6 s AQUI: para cada peça
     assada, um find() no mapa inteiro (e em cada cópia aberta) → 20 mil × 20 mil comparações ao assar o mapa. Agora um índice id → entidade
     por lista, refeito só quando a lista muda (tamanho diferente ou id que não bate). */
  const IDX353 = new WeakMap();
  function achar353(lista, id, refeito) {
    if (!lista) return null; let c = IDX353.get(lista);
    if (!c || c.n !== lista.length) { const mp = new Map(); for (let i = 0; i < lista.length; i++) { const x = lista[i]; if (x && x.id != null) mp.set(x.id, i); } c = { n: lista.length, mp }; IDX353.set(lista, c); }
    const i = c.mp.get(id); if (i == null) return null; const e = lista[i];
    if (e && e.id === id) return e;
    if (refeito) return null; IDX353.delete(lista); return achar353(lista, id, true);   /* lista mudou sem mudar de tamanho: refaz uma vez */
  }
  function paraTodas(m, kind, id, fn) { copias(m).forEach((mm) => { const e = achar353(mm[LISTA[kind] || 'objects'], id); if (e) fn(e, mm); }); }
  function sincronizarGrupos(m) { copias(m).forEach((mm) => { if (mm !== m) mm.assados = (m.assados || []).map((g) => Object.assign({}, g)); }); }
  function salvar(m) { try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(m); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; AS.sujo = true; AS._grSig = ''; }
  /** ents = [{ kind: 'object'|'wall', e }] */
  function assar(m, ents, opc) {
    opc = opc || {}; if (!m) return { n: 0, ignorados: 0 }; let g = opc.grupo ? grupoDe(m, opc.grupo) : null; let n = 0, ign = 0;
    const ok = ents.filter((x) => { const a = assavel(x.e, x.kind); if (!a) ign++; return a; });
    if (!ok.length) return { n: 0, ignorados: ign, grupo: null };
    if (!g) { g = novoGrupo(m, opc.nome); if (opc.auto) { g.auto341 = true; if (opc.camada) g.camada341 = opc.camada; } }
    /* [341ª] assar à mão tira a marca "não assar automaticamente" (posta quando a pessoa desassa uma peça) */
    ok.forEach((x) => { paraTodas(m, x.kind, x.e.id, (e) => { e.assado = g.id; if (!opc.auto) delete e.naoAssar341; }); n++; });
    limparVazios(m); sincronizarGrupos(m); if (!opc.semSalvar) salvar(m); return { n, ignorados: ign, grupo: g };
  }
  function desassar(m, ents, opc) {
    if (!m) return 0; let n = 0;
    /* [341ª] "O 'assar' deve ser automático": desassar à mão marca a peça para o assar automático não a assar de novo (Assar à mão desfaz a marca) */
    ents.forEach((x) => { if (!x.e || !x.e.assado) return; paraTodas(m, x.kind, x.e.id, (e) => { delete e.assado; if (!(opc && opc.auto)) e.naoAssar341 = true; }); n++; });
    limparVazios(m); sincronizarGrupos(m); if (!(opc && opc.semSalvar)) salvar(m); return n;
  }
  function membros(m, gid) { const out = []; Object.keys(LISTA).forEach((kind) => (m[LISTA[kind]] || []).forEach((e) => { if (e.assado && (!gid || e.assado === gid)) out.push({ kind, e }); })); return out; }
  function desassarGrupo(m, gid) { const n = desassar(m, membros(m, gid), { semSalvar: true }); m.assados = grupos(m).filter((g) => g.id !== gid); sincronizarGrupos(m); salvar(m); return n; }
  function limparVazios(m) { const usados = new Set(); Object.values(LISTA).forEach((k) => (m[k] || []).forEach((e) => { if (e.assado) usados.add(e.assado); })); m.assados = grupos(m).filter((g) => usados.has(g.id)); }
  /** "Assar o mapa todo": um grupo por camada (as medidas/trenas do 2D não são peças 3D). */
  function assarTudo(m, opc) {
    opc = opc || {}; if (!m) return { n: 0, ignorados: 0, grupos: 0 }; const porCamada = new Map(); let ign = 0;
    const add = (kind, e) => { if (e.assado && !opc.refazer) return; if (opc.auto && e.naoAssar341) return; if (!assavel(e, kind)) { ign++; return; } const k = e.layerId || '_'; if (!porCamada.has(k)) porCamada.set(k, []); porCamada.get(k).push({ kind, e }); };
    (m.objects || []).forEach((o) => add('object', o)); (m.walls || []).forEach((w) => add('wall', w)); (m.portas || []).forEach((d) => add('porta', d)); (m.janelas || []).forEach((j) => add('janela', j));
    const nomeCamada = (id) => { const L = (m.layers || []).find((l) => l.id === id); return L ? L.nome : 'Sem camada'; };
    let n = 0, ng = 0;
    /* [341ª] assar automático: um grupo por camada, reaproveitado (as peças novas da camada entram no mesmo grupo) */
    porCamada.forEach((lista, k) => { const gAuto = opc.auto ? grupos(m).find((g) => g.auto341 && g.camada341 === k) : null; const r = assar(m, lista, { nome: (opc.prefixo || '') + nomeCamada(k), semSalvar: true, auto: !!opc.auto, camada: k, grupo: gAuto ? gAuto.id : null }); n += r.n; if (r.n) ng++; });
    if (n || !opc.auto) salvar(m); return { n, ignorados: ign, grupos: ng };
  }

  // ─────────────────────────── 3D: fusão ───────────────────────────
  /* [241ª] As peças originais SAEM do desenho: antes ficavam na cena com um material "fantasma" (o renderizador ainda as visitava — matriz e
     frustum a cada quadro — e o raio do clique as testava uma a uma). Agora, depois de fundidas, o nó de topo da peça fica com visible = false
     e matrixWorldAutoUpdate = false: o three.js nem desce nele (projectObject para no visible; updateMatrixWorld pula o filho congelado).
     A estrutura assada vira, para o motor, "um objeto" como o arranha-céu: poucas malhas fundidas por célula. Clique/seleção continuam pela
     caixa orientada (pickables, analítica, com grade espacial — ver js/desempenho-setores.js), sem raycaster por malha de peça. */
  const _top = (n, g) => { let p = n; while (p && p.parent && p.parent !== g) p = p.parent; return p; };
  /** Esconde a peça inteira (nó de topo) e congela a matriz. */
  function tirar(top) { const u = top.userData; if (u.assadorUiFora) return; u.assadorUiFora = true; u.assadorUiVis = top.visible; top.visible = false; top.matrixWorldAutoUpdate = false; }
  /** Devolve a peça ao desenho (a visibilidade fica com os cortes de distância/setor no próximo quadro). */
  function devolver(top) { const u = top.userData; if (!u.assadorUiFora) return; delete u.assadorUiFora; top.visible = u.assadorUiVis !== false; delete u.assadorUiVis; top.matrixWorldAutoUpdate = true; top.matrixWorldNeedsUpdate = true; }
  /** Esconde só uma folha (peça com partes que não podem ser fundidas: elas continuam desenhadas sozinhas). */
  function tirarFolha(n) { if (n.userData.assadorUiFolha) return; n.userData.assadorUiFolha = true; n.visible = false; }
  function devolverFolha(n) { if (!n.userData.assadorUiFolha) return; delete n.userData.assadorUiFolha; n.visible = true; }
  /** [240ª] marca a folha e os pais até o topo: o "Limite de objetos por quadro" do motor não conta peça assada (quem desenha é a malha fundida). */
  function marcarOrc(n, top, v) { let p = n; while (p && p.userData) { if (v) p.userData.asOrc = true; else delete p.userData.asOrc; if (p === top || (p.userData.assadorRaiz)) break; p = p.parent; } }
  const hex = (c) => (c && c.getHexString ? c.getHexString() : '');
  /** Materiais "lisos" (sem textura de cor) de tipo comum: a COR vai para um atributo de vértice e peças de cores diferentes caem no mesmo balde. */
  const corPorVertice = (m) => (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) && !m.map && !m.vertexColors;
  /* materiais com onBeforeCompile (fade, óculos espião, recorte…): o mesmo "remendo" de shader = mesmo balde (chave pelo texto da função) */
  const _hashFn = new WeakMap();
  const chaveFn = (f) => { if (!f || f.toString().length <= 30) return ''; let h = _hashFn.get(f); if (h == null) { const t = f.toString(); h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; _hashFn.set(f, h); } return 'f' + h; };
  /* [341ª] "implemente tudo que conheces a respeito de renderização de modo que fique fluido rodando a pelo menos 30 fps, mesmo olhando todos os objetos": cada parede tem a SUA textura (mesma imagem, objeto THREE.Texture próprio) e a chave usava o uuid — cada parede virava um balde (medido: 1.535 malhas fundidas da mesma imagem em 47 células). Agora a chave é a IMAGEM + os parâmetros que mudam o desenho (repetição, deslocamento, giro, modo de repetição): texturas iguais caem no mesmo balde. */
  const _imgId = new WeakMap(); let _imgN = 0;
  function chaveTex(t) {
    if (!t) return ''; const im = t.image || t.source && t.source.data; let id = '';
    if (im && typeof im === 'object') { id = _imgId.get(im); if (!id) { id = 'i' + (++_imgN); _imgId.set(im, id); } } else id = t.uuid;
    const r = t.repeat, o = t.offset; return id + '@' + (r ? r.x.toFixed(4) + ',' + r.y.toFixed(4) : '') + '|' + (o ? o.x.toFixed(4) + ',' + o.y.toFixed(4) : '') + '|' + (+t.rotation || 0).toFixed(3) + '|' + t.wrapS + t.wrapT + '|' + (t.flipY ? 1 : 0) + '|' + (t.colorSpace || '');   /* [346ª] sem ler .encoding (aviso "replaced by .colorSpace" na gravação de passos) */
  }
  function chaveMat(m) {
    return [m.type, corPorVertice(m) ? 'vc' : hex(m.color), hex(m.emissive), m.emissiveIntensity, chaveTex(m.map), chaveTex(m.normalMap), chaveTex(m.roughnessMap), chaveTex(m.alphaMap), m.transparent ? 1 : 0, m.transparent ? Math.round(m.opacity * 50) : 1, m.side, Math.round((m.roughness || 0) * 20), Math.round((m.metalness || 0) * 20), m.vertexColors ? 1 : 0, m.alphaTest, m.depthWrite ? 1 : 0, m.flatShading ? 1 : 0, m.wireframe ? 1 : 0, m.polygonOffset ? m.polygonOffsetFactor : 'n', chaveFn(m.onBeforeCompile), (m.userData && m.userData.chaveAssador) || ''].join('|');   /* [360ª] userData.chaveAssador: materiais com o mesmo remendo de shader mas valores diferentes (tinta, tom, ação do tempo) não caem no mesmo balde */
  }
  const _matVC = new Map();
  function materialDoBalde(m, chave) {
    if (!corPorVertice(m)) return m; let mv = _matVC.get(chave); if (mv) return mv;
    mv = m.clone(); mv.vertexColors = true; mv.color.setRGB(1, 1, 1); mv.userData = { assador: true }; if (m.userData && m.userData.t360) { mv.onBeforeCompile = m.onBeforeCompile; mv.customProgramCacheKey = m.customProgramCacheKey; } /* [360ª] a tinta/ação do tempo continuam no balde */ _matVC.set(chave, mv); return mv;
  }
  /* [252ª] "ao selecionar 'Desligadas (só cor simples)', pilares, vigas, pisos e abóbadas ficam pretos [...] parece um z-fighting entre o preto
     e a cor". CAUSA: com as texturas desligadas as peças viram material liso, e as cópias repetidas viram InstancedMesh com a cor por instância
     (setColorAt) — mas o material do balde tinha vertexColors = true. A geometria da instância é a da peça original (sem atributo de cor), e o
     three.js multiplica a cor por um atributo inexistente (= 0): preto. A instância usa um material sem cor por vértice (a cor vem da instância). */
  const _matInst = new Map();
  function materialDaInstancia(m, chave) {
    if (!corPorVertice(m)) return m; let mi = _matInst.get(chave); if (mi) return mi;
    mi = m.clone(); mi.vertexColors = false; mi.color.setRGB(1, 1, 1); mi.userData = { assador: true }; if (m.userData && m.userData.t360) { mi.onBeforeCompile = m.onBeforeCompile; mi.customProgramCacheKey = m.customProgramCacheKey; } _matInst.set(chave, mi); return mi;
  }
  /** material que DESENHA algo (os invisíveis — caixas de clique, colisores — não contam nem impedem a fusão) */
  const desenha = (m) => m && m.visible !== false && !(m.transparent && m.opacity === 0) && !(m.userData && (m.userData.asFantasma || m.userData.bkFantasma));
  const matOk = (m) => desenha(m) && !m.isShaderMaterial && !m.isLineBasicMaterial && !m.isPointsMaterial;
  function folhaOk(n) {
    if (!n.isMesh || n.isInstancedMesh || n.isSkinnedMesh || !n.geometry || !n.geometry.attributes || !n.geometry.attributes.position) return false;
    const ud = n.userData || {}; if (ud._inst || ud._bk || ud._setorInst || ud.assadorMesh || ud.semAssar) return false;
    if (n.geometry.morphAttributes && Object.keys(n.geometry.morphAttributes).length) return false;
    return true;
  }
  /** Faixas de uma folha (uma por material; multi-material = por grupo de índices). `todas` = TODAS as faixas que desenham algo são fundíveis. */
  function partesDe(n, rel) {
    const g = n.geometry, mats = Array.isArray(n.material) ? n.material : [n.material], out = [];
    if (!g.attributes.normal) { try { g.computeVertexNormals(); } catch (e) { return { out, todas: false }; } }
    const idx = g.index, nPos = g.attributes.position.count, dr = g.drawRange || { start: 0, count: Infinity };
    const faixas = Array.isArray(n.material) && g.groups && g.groups.length ? g.groups.map((q) => ({ s: q.start, c: q.count, mi: q.materialIndex || 0 })) : [{ s: dr.start || 0, c: Number.isFinite(dr.count) ? dr.count : (idx ? idx.count : nPos), mi: 0 }];
    let todas = true;
    faixas.forEach((f) => { const mat = mats[f.mi]; if (!desenha(mat)) return; if (!matOk(mat)) { todas = false; return; } const lim = idx ? idx.count : nPos, s = Math.max(0, f.s), c = Math.min(f.c, lim - s); if (c <= 0) return; out.push({ g, s, c, mat, rel, cast: n.castShadow, rec: n.receiveShadow, cor: mat.color ? [mat.color.r, mat.color.g, mat.color.b] : [1, 1, 1] }); });
    return { out, todas };
  }
  function mesclar(T, partes, vc) {
    let nv = 0, ni = 0; const usaUV = partes.some((p) => p.g.attributes.uv), usaCor = vc || partes[0].mat.vertexColors;
    const prep = partes.map((p) => {
      const g = p.g, idx = g.index; let v0, v1;
      if (idx) { v0 = Infinity; v1 = -1; const a = idx.array; for (let i = p.s; i < p.s + p.c; i++) { const v = a[i]; if (v < v0) v0 = v; if (v > v1) v1 = v; } }
      else { v0 = p.s; v1 = p.s + p.c - 1; }
      const q = { p, v0, nvv: v1 - v0 + 1 }; nv += q.nvv; ni += p.c; return q;
    });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = usaUV ? new Float32Array(nv * 2) : null, col = usaCor ? new Float32Array(nv * 3).fill(1) : null, ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const nm = new T.Matrix3(); let ov = 0, oi = 0; const fx354 = new Map();
    prep.forEach((q) => {
      if (q.p.no354) { let a = fx354.get(q.p.no354); if (!a) { a = []; fx354.set(q.p.no354, a); } a.push(oi, q.p.c); }
      const p = q.p, g = p.g, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, e = p.rel.elements; nm.getNormalMatrix(p.rel); const n3 = nm.elements;
      for (let i = 0; i < q.nvv; i++) {
        const v = q.v0 + i, x = P.getX(v), y = P.getY(v), z = P.getZ(v), o = (ov + i) * 3;
        pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (N) { const a = N.getX(v), b = N.getY(v), c = N.getZ(v); const nx = n3[0] * a + n3[3] * b + n3[6] * c, ny = n3[1] * a + n3[4] * b + n3[7] * c, nz = n3[2] * a + n3[5] * b + n3[8] * c; const l = Math.hypot(nx, ny, nz) || 1; nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l; }
        if (uv && U) { uv[(ov + i) * 2] = U.getX(v); uv[(ov + i) * 2 + 1] = U.getY(v); }
        if (col) { if (vc) { col[o] = p.cor[0]; col[o + 1] = p.cor[1]; col[o + 2] = p.cor[2]; } else if (C) { col[o] = C.getX(v); col[o + 1] = C.getY(v); col[o + 2] = C.getZ(v); } }
      }
      const idx = g.index;
      if (idx) { const a = idx.array; for (let i = 0; i < p.c; i++) ind[oi + i] = a[p.s + i] - q.v0 + ov; }
      else for (let i = 0; i < p.c; i++) ind[oi + i] = ov + i;
      ov += q.nvv; oi += p.c;
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setIndex(new T.BufferAttribute(ind, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
    geo.userData.faixas354 = fx354;
    return { geo, nv, ni };
  }

  /** Estado por motor: eng._as = { raiz, celulas: Map(chave → { tops: Map(top → { inteiro, folhas }), malhas:[], sig }) }.
   *  As peças de TODOS os grupos são fundidas juntas por célula e material (menos chamadas de desenho); mudou algo numa célula → só ela é refeita. */
  function estado(eng) {
    if (eng._as && eng._as.grupoRef === eng._group && eng._as.raiz && eng._as.raiz.parent === eng._group) return eng._as;
    const T = eng.THREE; const raiz = new T.Group(); raiz.name = 'assadorJanela'; raiz.userData.assadorRaiz = true; raiz.userData.semPick = true; raiz.userData.semOrcamento = true;
    if (eng._group) eng._group.add(raiz);
    eng._as = { raiz, grupoRef: eng._group, celulas: new Map() }; return eng._as;
  }
  function indice(m) { const ix = new Map(); const V = window.View3D, ms = [m]; if (V && V._map && V._map !== m && V._map.id === m.id) ms.push(V._map); ms.forEach((mm) => Object.values(LISTA).forEach((k) => (mm[k] || []).forEach((e) => { if (e.assado) ix.set(e.id, e.assado); }))); return ix; }   /* o motor pode montar paredes a partir de cópias: vale o id */
  /** [241ª] célula pela POSIÇÃO DO DADO da peça (objeto/porta/janela: x,y; parede: meio) — todas as folhas de uma peça caem na mesma célula,
   *  e a peça é escondida inteira (antes: por folha, e uma peça grande ficava dividida entre células). */
  /* [350ª] pedido: "Opção de assar por setor (padrão ligado)". Com ela (Configurações 3D › ⚡ Mapas com milhares de objetos › "Assar por
     setor"), a célula do assado é a do setor de renderização onde a peça está (+ a grade de 40 m dentro dele): cada setor vira malhas
     próprias — o corte por frustum fica do tamanho do setor, mexer numa peça só refaz o assado do setor dela e as peças de dois setores
     vizinhos não ficam na mesma malha. Sem setores no mapa (ou com a opção desligada), fica a grade de 40 m de antes. */
  function celulaDe(ref) {
    let x = +ref.x, y = +ref.y; if (ref.x1 != null) { x = (+ref.x1 + +ref.x2) / 2; y = (+ref.y1 + +ref.y2) / 2; }
    if (!Number.isFinite(x) || !Number.isFinite(y)) { x = 0; y = 0; }
    const g = Math.floor(x / AS.CELULA) + ':' + Math.floor(y / AS.CELULA);
    if (((window.MapConfig && MapConfig._cache) || {}).assarPorSetor350 !== false && window.Desempenho && Desempenho.setoresDaEntidade) { try { const s = Desempenho.setoresDaEntidade(ref); if (s && s.length) return 'S' + s[0] + '|' + g; } catch (e) { /* fica a grade */ } }
    return g;
  }
  /** Nós de topo assados da cena agora, por célula: Map(chave → [{ top, ref, gid }]). Sem updateMatrixWorld do grupo inteiro (cada célula
   *  atualiza só as peças dela na hora de assar). */
  function coletar(eng, ix) {
    const porC = new Map(); if (!eng._group) return porC;
    const fs = eng._group.children, sigs = new Map(); AS.duplosCena = new Map();
    for (let i = 0; i < fs.length; i++) {
      const top = fs[i]; const ud = top.userData; if (!ud || ud.assadorRaiz) continue;
      let ref = ud.pick && ud.pick.ref;
      if (!ref) top.traverse((n) => { if (!ref && n.userData && n.userData.pick && n.userData.pick.ref) ref = n.userData.pick.ref; });
      if (!ref || !ref.id) continue; const gid = ix.get(ref.id); if (!gid) continue;
      /* [259ª] o MESMO nó repetido na cena (a peça montada duas vezes: mesmo id, mesma pose, mesmas malhas) seria fundido duas vezes —
         a cópia sai do desenho e da fusão, e fica anotada para a verificação "assadas mais de uma vez" */
      const sg = ref.id + '|' + sigNo(top); if (sigs.has(sg)) { AS.duplosCena.set(ref.id, (AS.duplosCena.get(ref.id) || 1) + 1); ud.assadorDuplo = true; tirar(top); continue; } sigs.set(sg, true);
      const k = celulaDe(ref); let L = porC.get(k); if (!L) { L = []; porC.set(k, L); } L.push({ top, ref, gid });
    }
    return porC;
  }
  /** [259ª] Assinatura de um nó de topo: pose arredondada (1 mm) + nº de malhas + geometria da 1ª malha. */
  function sigNo(top) {
    let n = 0, g0 = ''; top.traverse((x) => { if (x.isMesh && x.geometry && x.geometry.attributes && x.geometry.attributes.position) { if (!n) g0 = geoHash(x.geometry); n++; } });
    const p = top.position, r = top.rotation, f = (v) => Math.round((+v || 0) * 1000);
    return [f(p.x), f(p.y), f(p.z), f(r.x), f(r.y), f(r.z), n, g0].join(',');
  }
  function descartarCelula(eng, k) {
    const st = eng._as; if (!st) return; const C = st.celulas.get(k); if (!C) return;
    C.tops.forEach((info, top) => { if (info.inteiro) devolver(top); info.folhas.forEach((n) => { devolverFolha(n); marcarOrc(n, top, false); }); marcarOrc(top, top, false); });
    C.malhas.forEach((ms) => { if (ms.parent) ms.parent.remove(ms); if (ms.userData && ms.userData.assadorInst) ms.dispose(); else ms.geometry.dispose(); }); st.celulas.delete(k);   /* [245ª] instância: libera só as matrizes (a geometria é da peça original) */
  }
  function descartarTudo(eng) { const st = eng._as; if (!st) return; [...st.celulas.keys()].forEach((k) => descartarCelula(eng, k)); }
  /** (Re)assa uma célula agora. */
  /* [245ª] ASSAR COM INSTÂNCIAS — pedido: "Adicione ao motor de 'Assar' a ideia de assar com instâncias, isto deve ficar claro."
   * Na hora de assar uma célula, as partes IDÊNTICAS (mesma geometria — mesmo modelo e mesmas medidas, vértice por vértice — e mesmo
   * material) que aparecem pelo menos MIN_INST vezes viram UM THREE.InstancedMesh (uma matriz por cópia), em vez de entrarem na fusão:
   *   • fusão (o de sempre): N peças → 1 malha nova com N × os vértices (memória cresce com N; 1 chamada por material e célula);
   *   • instâncias: N cópias iguais → a MESMA geometria + N matrizes (memória de UMA cópia; também 1 chamada por material e célula).
   * Quem não se repete (ou tem medidas diferentes — cada medida é outra geometria) continua na fusão. Peças de cores diferentes com material
   * liso entram na mesma instância (a cor vai por instância, setColorAt). Liga/desliga: Configurações 3D › "Assar com instâncias"
   * (assarInstancias, padrão ligado) ou Assador.instancias = false. Contagem no painel 🔥 Assar: "N cópias em M instâncias". */
  const MIN_INST = 3;
  const _geoHash = new WeakMap();
  /** assinatura do CONTEÚDO da geometria (o ObjDet cria uma geometria nova por objeto: duas mesas iguais têm geometrias distintas com os
   *  mesmos números) — contagens + até 1.500 amostras das posições/índices, arredondadas a 0,1 mm. Guardada por geometria. */
  function geoHash(g) {
    let h = _geoHash.get(g); if (h) return h;
    const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = P.length, passo = Math.max(1, Math.floor(n / 1500));
    let a = n | 0, b = I ? I.length : 0;
    for (let i = 0; i < n; i += passo) a = (a * 31 + Math.round(P[i] * 10000)) | 0;
    if (I) { const pi = Math.max(1, Math.floor(I.length / 500)); for (let i = 0; i < I.length; i += pi) b = (b * 31 + I[i]) | 0; }
    h = n + ':' + (I ? I.length : 0) + ':' + a + ':' + b + ':' + (g.attributes.uv ? 'u' : '') + (g.attributes.color ? 'c' : '');
    _geoHash.set(g, h); return h;
  }
  const instanciasLigadas = () => { if (AS.instancias === false) return false; try { const c = window.MapConfig && MapConfig._cache; if (c && c.assarInstancias === false) return false; } catch (e) { /* ignora */ } return true; };
  function assarCelula(eng, k, lista) {
    const T = eng.THREE, st = estado(eng); descartarCelula(eng, k); const t0 = performance.now();
    const inv = new T.Matrix4().copy(eng._group.matrixWorld).invert();
    const baldes = new Map(), tops = new Map(), ocultas = [], cand = new Map(), inst = instanciasLigadas();
    lista.forEach(({ top, ref }) => {
      top.updateMatrixWorld(true);   /* força mesmo com a matriz congelada (a peça pode ter sido movida pelo painel/alça) */
      const rt = eng._doorRuntime && eng._doorRuntime.get(ref.id), folhaPorta = rt && rt.leafMesh;
      let inteiro = !folhaPorta; const folhas = [];   /* porta com folha que abre: nunca esconde o topo (a folha sai da fusão quando se mexe) */
      top.traverse((n) => {
        if (n.isLight || n.isPoints || n.isLine || n.isSprite) { inteiro = false; return; }
        if (!n.isMesh) return;
        const r2 = n.userData && n.userData.pick && n.userData.pick.ref; if (r2 && r2 !== ref) { inteiro = false; return; }
        if (n !== top && n.visible === false) { if ((Array.isArray(n.material) ? n.material : [n.material]).some(desenha)) { inteiro = false; ocultas.push(n); } return; }   /* folha escondida por OUTRO sistema agora (instanciada, interior/andar fora da vista, LOD…): não funde e o topo não sai do desenho — senão, quando aquele sistema a mostrasse de novo, ela continuaria sumida (achado ao entrar no prédio vindo de fora: o telhado sumia) */
        if (folhaPorta && folhaPorta.userData.semAssar) { let p = n; while (p && p !== top.parent) { if (p === folhaPorta) { inteiro = false; return; } p = p.parent; } }
        if (!folhaOk(n)) { if ((Array.isArray(n.material) ? n.material : [n.material]).some(desenha)) inteiro = false; return; }
        const rel = new T.Matrix4().multiplyMatrices(inv, n.matrixWorld), r = partesDe(n, rel);
        if (!r.todas) { inteiro = false; return; }   /* folha com parte que não funde (shader próprio, linhas): fica inteira, desenhada sozinha */
        if (!r.out.length) return;
        r.out.forEach((p) => {
          p.no354 = n;   /* [354ª] de qual nó veio cada parte (para tirar a folha da malha fundida na hora em que ela começa a abrir) */
          const ch = chaveMat(p.mat);
          /* [245ª] candidata a instância: a parte é a geometria INTEIRA (sem faixa de multi-material nem drawRange parcial) */
          const lim = p.g.index ? p.g.index.count : p.g.attributes.position.count;
          if (inst && p.s === 0 && p.c === lim) { const sg = geoHash(p.g) + '|' + ch; let L = cand.get(sg); if (!L) { L = []; cand.set(sg, L); } L.push(p); return; }
          let b = baldes.get(ch); if (!b) { b = []; baldes.set(ch, b); } b.push(p);
        });
        folhas.push(n);
      });
      if (!folhas.length && !inteiro) return;
      tops.set(top, { inteiro, folhas });
    });
    const malhas = []; let nInst = 0, nCop = 0;
    /* [245ª] instâncias: grupos de partes idênticas com MIN_INST ou mais cópias → InstancedMesh (geometria compartilhada com a peça original,
       que fica escondida — por isso a geometria da instância NÃO é descartada em descartarCelula); o resto volta para a fusão */
    cand.forEach((ps, sg) => {
      const ch = sg.slice(sg.indexOf('|') + 1);
      /* [341ª] instância só compensa com MUITAS cópias ou geometria pesada: modelo leve com 3–30 cópias na célula virava uma chamada de desenho cada (medido: 2.256 InstancedMesh em 47 células); agora entra na fusão (a cor vai por vértice) */
      const nv341 = (ps[0].g.attributes.position && ps[0].g.attributes.position.count) || 0;
      if (ps.length < MIN_INST || (ps.length < 32 && nv341 * ps.length < 60000)) { let b = baldes.get(ch); if (!b) { b = []; baldes.set(ch, b); } ps.forEach((p) => b.push(p)); return; }
      const vc = corPorVertice(ps[0].mat), mat = vc ? materialDaInstancia(ps[0].mat, ch) : ps[0].mat;
      const im = new T.InstancedMesh(ps[0].g, mat, ps.length), cor = new T.Color();
      const inst354 = new Map(); ps.forEach((p, i) => { im.setMatrixAt(i, p.rel); if (vc) im.setColorAt(i, cor.setRGB(p.cor[0], p.cor[1], p.cor[2])); if (p.no354) inst354.set(p.no354, i); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); im.computeBoundingBox && im.computeBoundingBox();
      im.castShadow = ps.some((p) => p.cast); im.receiveShadow = ps.some((p) => p.rec);
      im.userData = { assadorMesh: true, assadorInst: true, semPick: true, semOrcamento: true, celula: k, partes: ps.length, inst354 };
      im.matrixAutoUpdate = false; im.updateMatrix(); st.raiz.add(im); malhas.push(im); nInst++; nCop += ps.length;
    });
    baldes.forEach((ps, ch) => {
      const vc = corPorVertice(ps[0].mat), r = mesclar(T, ps, vc), ms = new T.Mesh(r.geo, materialDoBalde(ps[0].mat, ch)); ms.castShadow = ps.some((p) => p.cast); ms.receiveShadow = ps.some((p) => p.rec);
      ms.userData = { assadorMesh: true, semPick: true, semOrcamento: true, celula: k, partes: ps.length }; ms.matrixAutoUpdate = false; ms.updateMatrix(); st.raiz.add(ms); malhas.push(ms);
    });
    let nT = 0;
    tops.forEach((info, top) => { marcarOrc(top, top, true); if (info.inteiro) { tirar(top); nT++; } else info.folhas.forEach((n) => { tirarFolha(n); marcarOrc(n, top, true); }); });
    st.celulas.set(k, { tops, malhas, ocultas, sig: assinatura(lista), nInst, nCop });
    AS.estat.ms = Math.round(performance.now() - t0); AS.estat.assados++;
    return { pecas: tops.size, foraDaCena: nT, malhas: malhas.length };
  }
  const assinatura = (lista) => { let h = lista.length; for (let i = 0; i < lista.length; i++) { const id = lista[i].top.id; h = (h * 31 + id) % 1000000007; } return h; };
  /** Confere o mapa × a cena e assa as células que mudaram (orçamento de ~12 ms por quadro; `tudo` = sem orçamento). */
  function sincronizar(eng, tudo) {
    if (!eng || !eng._group || !eng.mapData || !eng.THREE || eng.mode === 'wireframe') return; const m = eng.mapData;
    const ix = indice(m); const st = estado(eng);
    eng._group.updateMatrixWorld(false);
    const porC = coletar(eng, ix);
    [...st.celulas.keys()].forEach((k) => { if (!porC.has(k)) descartarCelula(eng, k); });
    const t0 = performance.now(), sujas = AS._sujoC; AS._sujoC = new Set();
    for (const [k, lista] of porC) {
      const C = st.celulas.get(k);
      if (C && C.sig === assinatura(lista) && !sujas.has(k) && !lista.some((x) => sujasG(x.gid))) continue;
      assarCelula(eng, k, lista);
      if (!tudo && performance.now() - t0 > 12) { AS.sujo = true; porC.forEach((_, k2) => { if (!st.celulas.has(k2)) AS._sujoC.add(k2); }); sujas.forEach((k2) => { if (k2 !== k) AS._sujoC.add(k2); }); break; }
    }
    if (!AS.sujo) AS._sujoG.clear();
    let nf = 0, nm = 0, nt = 0, ni = 0, nc = 0; st.celulas.forEach((C) => { C.tops.forEach((info) => { nf++; if (info.inteiro) nt++; }); nm += C.malhas.length; ni += C.nInst || 0; nc += C.nCop || 0; });
    AS.estat.grupos = grupos(m).length; AS.estat.celulas = st.celulas.size; AS.estat.folhas = nf; AS.estat.foraDaCena = nt; AS.estat.malhas = nm; AS.estat.instancias = ni; AS.estat.copiasInst = nc;
  }
  const sujasG = (gid) => AS._sujoG.has(gid);
  /** [354ª] Pedido: "quando uma porta está fechada e abre-se ela, o estado dela fechada e o estado dela aberta ficam sendo renderizados juntos.
   *  Acaba por produzir um fenômeno de porta dupla [...] Só depois de algum tempo é que esse desenho de estado anterior some." CAUSA: a folha
   *  FECHADA estava dentro da malha fundida da célula; ao começar a abrir, a folha de verdade voltava a ser desenhada, mas a fundida só era
   *  refeita mais tarde (a refusão espera a montagem do cenário terminar — até alguns segundos). Agora os triângulos da folha somem da malha
   *  fundida NA HORA (os índices da faixa dela viram triângulos degenerados; numa instância, a matriz vira escala zero) e a célula é refeita
   *  depois, sem pressa. */
  function colapsar354(eng, raiz) {
    const st = eng._as; if (!st) return 0; const dentro = new Set(); raiz.traverse((n) => dentro.add(n)); let n0 = 0;
    st.celulas.forEach((C) => (C.malhas || []).forEach((m) => {
      const fx = m.geometry && m.geometry.userData && m.geometry.userData.faixas354;
      if (fx && m.geometry.index) { const ix = m.geometry.index, a = ix.array; let mexeu = false; fx.forEach((lst, no) => { if (!dentro.has(no)) return; for (let i = 0; i < lst.length; i += 2) { const s0 = lst[i], c = lst[i + 1], v = a[s0]; for (let j = s0; j < s0 + c; j++) a[j] = v; mexeu = true; n0 += c / 3; } }); if (mexeu) ix.needsUpdate = true; }
      const im = m.isInstancedMesh && m.userData && m.userData.inst354;
      if (im) { const z = new eng.THREE.Matrix4().makeScale(0, 0, 0); let mexeu = false; im.forEach((i, no) => { if (dentro.has(no)) { m.setMatrixAt(i, z); mexeu = true; n0++; } }); if (mexeu) m.instanceMatrix.needsUpdate = true; }
    }));
    return n0;
  }
  AS.colapsar354 = colapsar354;
  /** [354ª] parte móvel de um objeto assado (porta de armário, gaveta, tampa) que vai começar a se mexer: sai da malha fundida na hora */
  /* [355ª] "os armários ainda não abrem ou fecham as portas ao pressionar 'E' ou dar dois cliques": a porta do armário saía da malha fundida e
     voltava a ser desenhada sozinha — mas o armário inteiro estava fora do desenho (nó de topo escondido: assadorUiFora), então a porta
     sumia e só reaparecia quando a célula era assada de novo (com o mapa ainda montando em lotes, a cada 2 s ou mais). Agora, quando uma
     parte de uma peça assada INTEIRA começa a se mexer, a peça passa na hora a "parcial": o nó de topo volta ao desenho e só as outras
     folhas (que continuam na malha fundida) ficam escondidas uma a uma. */
  function soltarTopo355(eng, no) {
    const st = eng && eng._as, G = eng && eng._group; if (!st || !G || !no) return;
    let top = no; while (top && top.parent && top.parent !== G) top = top.parent; if (!top || top.parent !== G || !top.userData.assadorUiFora) return;
    const dentro = new Set(); no.traverse((c) => dentro.add(c));
    st.celulas.forEach((C) => { const info = C.tops && C.tops.get(top); if (!info || !info.inteiro) return; info.inteiro = false; devolver(top); info.folhas.forEach((n) => { if (!dentro.has(n)) { tirarFolha(n); marcarOrc(n, top, true); } }); });
  }
  AS.soltarNo354 = function (eng, no, ref) {
    if (!eng || !eng._as || !no) return false; let fundida = false; no.traverse((c) => { if (c.userData && c.userData.assadorUiFolha) fundida = true; });
    if (!fundida) { let t = no; while (t && t.parent && t.parent !== eng._group) t = t.parent; fundida = !!(t && t.userData && t.userData.assadorUiFora); }   /* [355ª] peça assada INTEIRA: as folhas não têm marca, o topo tem */
    if (!fundida) return false;
    try { soltarTopo355(eng, no); } catch (e) { /* ignora */ }
    try { colapsar354(eng, no); } catch (e) { /* ignora */ }
    no.traverse((c) => { c.userData.semAssar = true; devolverFolha(c); });
    if (ref) { AS._sujoC.add(celulaDe(ref)); AS.sujo = true; }
    return true;
  };
  /** Folha de porta assada que começou a abrir/fechar: sai da fusão (volta a ser desenhada sozinha) e a célula é refeita. */
  function vigiarPortas(eng) {
    const st = eng._as; if (!st || !(eng._doorRuntime || eng._jf333) || !st.celulas.size) return;
    const ag = performance.now(); if (ag - (AS._tvp || 0) < 100) return; AS._tvp = ag;   /* [242ª] 5×/s basta (eram as ~500 portas do campus a cada quadro); [354ª] 10×/s: a folha sai da malha fundida na hora */
    (eng._doorRuntime || new Map()).forEach((rt, id) => {
      /* [355ª] a 2ª folha (folha2_265.mesh) e o pino da dobradiça (pino325.mesh) também se mexem: "a caixa de hit se move, mas o desenho da
         porta não" — só a 1ª folha era vigiada; a 2ª andava escondida enquanto a cópia fechada continuava na malha fundida */
      [rt && rt.folha2_265 && rt.folha2_265.mesh, rt && rt.pino325 && rt.pino325.mesh].forEach((M) => {
        if (!M || M.userData.semAssar) return; let f = false; M.traverse((c) => { if (c.userData && c.userData.assadorUiFolha) f = true; }); if (!f) return;
        const k2 = M.rotation.y.toFixed(4) + ',' + M.position.x.toFixed(3) + ',' + M.position.z.toFixed(3);
        if (M.userData._asPose == null) { M.userData._asPose = k2; return; } if (M.userData._asPose === k2) return;
        AS.soltarNo354(eng, M, null); const ref2 = (eng.mapData.portas || []).find((p) => p.id === id); if (ref2) { AS._sujoC.add(celulaDe(ref2)); AS.sujo = true; }
      });
      const L = rt && rt.leafMesh; if (!L || L.userData.semAssar) return;
      let fundida = !!L.userData.assadorUiFolha; if (!fundida) L.traverse((c) => { if (c.userData && c.userData.assadorUiFolha) fundida = true; }); if (!fundida) return;
      const k = L.rotation.y.toFixed(4) + ',' + L.position.x.toFixed(3) + ',' + L.position.z.toFixed(3);
      if (L.userData._asPose == null) { L.userData._asPose = k; return; }
      if (L.userData._asPose === k) return;
      try { soltarTopo355(eng, L); } catch (e) { /* ignora */ }
      try { colapsar354(eng, L); } catch (e) { /* ignora: a célula é refeita logo abaixo */ }
      L.traverse((n) => { n.userData.semAssar = true; devolverFolha(n); });
      const ref = (eng.mapData.portas || []).find((p) => p.id === id) || (eng.mapData.janelas || []).find((p) => p.id === id);
      if (ref) AS._sujoC.add(celulaDe(ref)); AS.sujo = true;
    });
    /* [361ª] CORRIGIDO — pedido: "Ainda não está aplicando a animação na janela com o botão 'E' [...] Tem que sair do 'Ver em 3D' e, depois, entra
       novamente [...] Está havendo algum problema no desassar, fazer a animação e assar novamente." CAUSA: só as folhas de PORTA eram vigiadas.
       As folhas de JANELA (js/janelas-folhas-moveis.js, eng._jf333) assadas andavam escondidas: o E tirava a janela da fusão (os triângulos subiam
       de 4608 para 42432 no arquivo de passos), a célula era refeita logo depois COM as folhas dentro (de novo na pose antiga, 4560) e a animação
       acontecia por baixo, invisível — só aparecia ao reabrir o 3D. Agora a folha de janela que começa a se mexer sai da fusão e fica fora dela
       (semAssar), como a das portas. */
    const JF = eng._jf333;
    if (JF && JF.size) JF.forEach((r, id) => (r.folhas || []).forEach((fo) => {
      const G = fo && fo.grupo; if (!G || G.userData.semAssar) return;
      const k = G.rotation.x.toFixed(4) + ',' + G.rotation.y.toFixed(4) + ',' + G.position.x.toFixed(3) + ',' + G.position.z.toFixed(3);
      if (G.userData._asPose == null) { G.userData._asPose = k; return; } if (G.userData._asPose === k) return;
      let fundida = false; G.traverse((c) => { if (c.userData && c.userData.assadorUiFolha) fundida = true; });
      try { soltarTopo355(eng, G); } catch (e) { /* ignora */ }
      if (fundida) { try { colapsar354(eng, G); } catch (e) { /* ignora */ } }
      G.traverse((n) => { n.userData.semAssar = true; if (fundida) devolverFolha(n); });
      const ref = (eng.mapData.janelas || []).find((p) => p.id === id); if (ref) AS._sujoC.add(celulaDe(ref)); AS.sujo = true;
      try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('janela-desassada', { janela: String(id).slice(0, 40), folha: fo.nome || '', estavaFundida: fundida }); } catch (e) { /* ignora */ }
    }));
  }
  AS._sujoC = new Set();
  AS._sujoG = new Set();
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return;
    /* [241ª] sem varredura periódica da cena: só quando algo mudou (peça assada/desassada, peça refeita, setor que montou/desmontou
       objetos = nº de filhos do grupo mudou) — antes: coleta + updateMatrixWorld(true) do grupo inteiro a cada 1,5 s */
    const sig = eng._group.children.length, agora = performance.now();
    /* enquanto o cenário ainda está sendo montado em lotes (SceneStreamer/setores), a cena muda todo quadro: refaz no máximo a cada 2 s
       (antes de terminar, cada lote novo de pilares/vigas faria a célula ser fundida de novo) */
    const montando = (eng._ss && eng._ss.usar && eng._ss.fila && eng._ss.fila.length) || (window.SpatialOcclusionVolumeEngine && SpatialOcclusionVolumeEngine._fila && SpatialOcclusionVolumeEngine._fila.length);
    if (montando && !AS._forcar && agora - (AS._tMont || 0) < 2000) return;
    /* folha que estava escondida por outro sistema (instâncias, andar/interior fora da vista) e voltou a aparecer: a célula é refeita (1×/s) */
    if (eng._as && agora - (AS._tOc || 0) > 1000) { AS._tOc = agora; eng._as.celulas.forEach((C, k) => { if (C.ocultas && C.ocultas.some((n) => n.visible && n.parent)) { AS._sujoC.add(k); AS.sujo = true; } }); }
    if (AS.sujo || sig !== AS._sigFilhos) { AS._sigFilhos = sig; AS.sujo = false; AS._tMont = agora; try { sincronizar(eng); } catch (e) { console.warn('[Assador]', e); } }
  }

  // ─────────────────────────── [259ª] peças assadas MAIS DE UMA VEZ ───────────────────────────
  /* Pedido: "Sobre o assador, deve ser possível fazer uma verificação se os objetos são assados mais de um vez. Por objeto e uma verificação
   * geral ('identificação' e um 'desassar' como nas ferramentas de seleção pode-se identificar/remover objetos duplicados)."
   * Quatro jeitos de uma peça acabar fundida duas vezes no 3D (duas camadas da mesma geometria → z-fighting e o dobro de triângulos):
   *   cena   — o nó da peça montado duas vezes na cena (mesmo id, mesma pose e malhas): a cópia já sai da fusão; "desassar" refaz a cena assada.
   *   lista  — a mesma peça (mesmo id) duas vezes na lista do mapa (colagem/importação antiga): a cópia vira uma peça própria, com id novo, desassada.
   *   copia  — duas peças assadas idênticas (mesmo tipo, modelo, posição, giro e medidas — o critério "exato" dos duplicados do 2D): a mais
   *            nova é desassada (ou pode ser removida pela ferramenta ⧉ Duplicados do cabeçalho do 2D).
   *   predio — peça de prédio de peças (já fundida andar a andar pelo próprio prédio) marcada também como assada: desassada.
   * Na lista de cada grupo de repetidas, a PRIMEIRA (a mais antiga no mapa) é a que fica. */
  const MOTIVOS = { cena: 'montada duas vezes na cena 3D', lista: 'repetida na lista do mapa (mesmo id)', copia: 'cópia exata assada junto (mesma posição e forma)', predio: 'também fundida pelo prédio de peças' };
  function verificar(m) {
    const out = [], porId = new Map(); if (!m) return { itens: out, porId, conta: {} };
    const push = (kind, e, motivo, orig) => { const it = { kind, e, motivo, orig: orig || null }; out.push(it); if (!porId.has(e.id)) porId.set(e.id, []); porId.get(e.id).push(it); };
    const sigF = window.Mapa2DDuplicados && Mapa2DDuplicados.assinatura;
    Object.keys(LISTA).forEach((kind) => {
      const arr = m[LISTA[kind]] || [], vistosId = new Map(), vistosSig = new Map();
      arr.forEach((e) => {
        if (!e || !e.assado) return;
        if (vistosId.has(e.id)) { push(kind, e, 'lista', vistosId.get(e.id)); return; } vistosId.set(e.id, e);
        if (e.edificioId && fusaoPorAndar()) push(kind, e, 'predio');
        if (sigF) { let sg = null; try { sg = sigF(m, kind, e); } catch (er) { sg = null; } if (sg != null) { if (vistosSig.has(sg)) push(kind, e, 'copia', vistosSig.get(sg)); else vistosSig.set(sg, e); } }
      });
    });
    const eng = window.View3D && View3D._engine;
    if (eng && eng.mapData && (eng.mapData === m || eng.mapData.id === m.id) && AS.duplosCena) AS.duplosCena.forEach((n, id) => {
      Object.keys(LISTA).forEach((kind) => { const e = (m[LISTA[kind]] || []).find((x) => x.id === id); if (e) push(kind, e, 'cena'); });
    });
    const conta = {}; out.forEach((it) => { conta[it.motivo] = (conta[it.motivo] || 0) + 1; });
    return { itens: out, porId, conta };
  }
  const resumo = (r) => Object.keys(r.conta).map((k) => r.conta[k] + ' ' + MOTIVOS[k]).join(' · ');
  /** Seleciona no 2D as peças repetidas (as que seriam desassadas). */
  function identificarDuplos(m) {
    const r = verificar(m); if (!r.itens.length) { toast('✅ Nenhuma peça assada mais de uma vez.'); return r; }
    const MV = window.MapView; if (MV && MV._toolSelection && MV._map && MV._map.id === m.id) { MV._toolSelection.clear(); r.itens.forEach((it) => MV._toolSelection.add(it.kind + ':' + it.e.id)); MV._redrawDirty = true; try { MV._updateToolCtx && MV._updateToolCtx(); } catch (e) { /* ignora */ } }
    toast('🔁 ' + r.itens.length + ' peça(s) assada(s) mais de uma vez — ' + resumo(r) + (MV && MV._map && MV._map.id === m.id ? ' (selecionadas no 2D)' : ''), 'aviso');
    return r;
  }
  /** Desfaz o assado repetido: desassa as cópias (fica a primeira), separa as repetidas da lista e refaz a cena assada. */
  function desassarDuplos(m, soId) {
    const r = verificar(m); let n = 0, cena = false;
    r.itens.forEach((it) => {
      if (soId && it.e.id !== soId && !(it.orig && it.orig.id === soId)) return;
      if (it.motivo === 'cena') { cena = true; n++; return; }
      if (it.motivo === 'lista') { copias(m).forEach((mm) => { const arr = mm[LISTA[it.kind]] || []; const ix = arr.lastIndexOf(it.e); if (ix > arr.indexOf(it.e)) arr.splice(ix, 1); else if (it.e !== it.orig) { delete it.e.assado; it.e.id = (it.kind === 'object' ? 'obj_' : it.kind + '_') + Math.random().toString(36).slice(2, 10); } }); n++; return; }
      paraTodas(m, it.kind, it.e.id, (e) => { if (it.motivo === 'copia' && it.orig && e === it.orig) return; delete e.assado; });
      n++;
    });
    limparVazios(m); sincronizarGrupos(m); salvar(m);
    const eng = window.View3D && View3D._engine; if (eng && (cena || n)) { try { descartarTudo(eng); sincronizar(eng, true); } catch (e) { /* ignora */ } }
    toast(n ? '♨️ ' + n + ' assado(s) repetido(s) desfeito(s)' + (cena ? ' (cena assada refeita)' : '') : '✅ Nada assado mais de uma vez.', n ? 'ok' : 'ok');
    return n;
  }

  // ─────────────────────────── seleção ───────────────────────────
  function selecao() {
    const m = mapa(); if (!m) return []; const out = [], vistos = new Set();
    const add = (kind, e) => { if (!e || vistos.has(kind + e.id)) return; vistos.add(kind + e.id); out.push({ kind, e }); };
    const MV = window.MapView; if (MV && MV._toolSelection && MV._map) MV._toolSelection.forEach((k) => { const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1); if (kind === 'object') add('object', (MV._map.objects || []).find((o) => o.id === id)); else if (kind === 'wall') add('wall', (MV._map.walls || []).find((w) => w.id === id)); else if (kind === 'porta') add('porta', (MV._map.portas || []).find((d) => d.id === id)); else if (kind === 'janela') add('janela', (MV._map.janelas || []).find((j) => j.id === id)); });
    if (MV && MV.selectedObjectId && MV._map && !out.length) add('object', (MV._map.objects || []).find((o) => o.id === MV.selectedObjectId));
    const V = window.View3D; if (V && V._container && V._container.isConnected && V._asUltimo) { const r = V._asUltimo; add(r.x1 != null ? 'wall' : r.parentWallId !== undefined ? ((V._map.portas || []).includes(r) ? 'porta' : 'janela') : 'object', r); }
    return out;
  }
  function selecionarNo2D(m, gid) {
    const MV = window.MapView; if (!MV || !MV._toolSelection) return 0; MV._toolSelection.clear(); const ms = membros(m, gid); ms.forEach((x) => MV._toolSelection.add(x.kind + ':' + x.e.id)); MV._redrawDirty = true; try { MV._render && MV._render(); } catch (e) { /* ignora */ } return ms.length;
  }

  // ─────────────────────────── documentação ───────────────────────────
  /* [241ª] pedido verbatim: "Para o assar/desassar do app, no painel deve, coloque um botão que dá acesso a uma documentação explicando o
     funcionamento disso. Quando assa, quando não assa, como usar." Botão "📖 Como funciona" no painel 🔥 Assar e no bloco do painel de
     propriedades da peça. Janela própria (arrastável, rolável), sem dependências. */
  function htmlDoc() {
    const nao = [['Coisas que se mexem', 'robôs, carros, ônibus, pessoas e humanoides, elevadores, catracas, cancelas, portas automáticas, ventiladores, cortinas, pianos'],
      ['Coisas que acendem ou mostram imagem', 'luminárias, telas e monitores, PCs (gabinete, teclado, mouse, notebook), projetores, câmeras e CFTV, TVs e rádios, semáforos, sirenes, relógios'],
      ['Equipamentos com estado', 'interruptores e tomadas, quadros de distribuição e disjuntores, switches, patch panels, DIOs, racks, servidores, nobreaks, storages, access points, firewalls, NAS, impressoras, ar-condicionado e fan coils'],
      ['Redes e tubulações', 'tubos de esgoto e de água, prumadas, busways, dutos e difusores de HVAC (o óculos espião precisa da malha de cada tubo)'],
      ['Objetos com interior ou cenário próprio', 'prédios configuráveis e de peças, arranha-céus, megatorre, teatros, óperas, igrejas, templos, escolas, museus, bibliotecas, usinas, subestações, torres, ERBs, emissoras, hospitais, galpões, estações; vias, estradas, ferrovias e terreno; geradores de cidade'],
      ['Peças com script', 'qualquer peça com um script próprio (o script precisa mexer na malha dela)'],
      ['Peças ocultas', 'peças com "Visível" desligado'],
      ['Peças de prédio de peças', 'paredes, lajes, móveis e instalações de um arranha-céu ou prédio modular de peças: o prédio já é fundido por andar automaticamente (com instâncias e corte por andar) — assar por cima piora (ver o exemplo em "Quando assar")'],
      ['Folha da porta', 'a folha FECHADA é fundida; quando ela começa a abrir/fechar, sai da fusão sozinha e passa a ser desenhada à parte (batente, guarnição e vidros fixos continuam fundidos)']];
    const sec = (t, c) => '<section class="assadorUi-doc-sec"><h3>' + t + '</h3>' + c + '</section>';
    return '<div class="assadorUi-doc-intro">Assar ("bake") junta as malhas de muitas peças paradas em poucas malhas grandes no 3D. Para o motor, uma estrutura assada passa a ser como o arranha-céu: um objeto só, de poucas chamadas de desenho, em vez de milhares de peças. As peças continuam existindo no mapa — com nome, painel, camadas, grafos elétrico/água/rede — e podem ser desassadas a qualquer momento.</div>'
      + sec('🧠 O que acontece quando você assa', '<ul>'
        + '<li><b>Nos dados:</b> as peças escolhidas ganham a marca do grupo assado (<code>assado: id do grupo</code>) e o grupo entra na lista do mapa. Nada é apagado nem recriado; fica gravado com o mapa.</li>'
        + '<li><b>No 3D:</b> as malhas das peças assadas são fundidas por <b>material</b> e por <b>célula de 40 m</b> (o corte pela visão continua valendo por célula). Materiais lisos de cores diferentes caem na mesma malha (a cor vai por vértice). Uma célula com 2.000 peças de 6 materiais vira ~6 malhas.</li>'
        + '<li><b>As peças originais saem do desenho:</b> o nó de cada peça fica invisível e com a matriz congelada — o three.js nem passa por ele (sem teste de frustum, sem atualizar matriz). Só a malha fundida é desenhada.</li>'
        + '<li><b>Clique e seleção</b> continuam: o clique numa peça assada usa a caixa orientada dela (teste analítico, só entre os itens das células por onde o raio passa) — não há raycaster malha a malha. Selecionar, abrir o painel, mover, apagar e desassar funcionam.</li>'
        + '<li><b>Partes já desenhadas por outro sistema</b> (instâncias de peças repetidas, interior fora da vista): não são fundidas de novo e a peça fica com elas — se voltarem a aparecer, a célula é refeita.</li><li><b>Quando uma peça assada muda</b> (painel, alça, script de outra peça, desassar), só a célula dela é refeita, com orçamento de tempo por quadro (~12 ms).</li>'
        + '<li><b>Limite de objetos por quadro:</b> peça assada não gasta vaga (quem desenha é a malha fundida).</li>'
        + '<li><b>Setores de renderização:</b> peça assada fica sempre montada (é estrutura) — mas os scripts e a lógica dela param quando a câmera está fora do setor onde ela fica.</li></ul>')
      + sec('✅ Quando assar', '<ul><li>Estrutura que não vai mudar: paredes, pilares, vigas, lajes e pisos, abóbadas, vigas-calha, guarda-corpos, escadas, telhados.</li><li>Mobília fixa em grande quantidade: mesas, cadeiras, estantes, bancadas, armários, divisórias, louças sanitárias sem script.</li><li>Mapas grandes que travam por excesso de chamadas de desenho (o contador "Draw calls" do rodapé do 3D alto), com estrutura parada espalhada, fora de prédios de peças.</li><li><b>Exemplo medido</b> — arranha-céu de peças (mapa de exemplo, 7.724 objetos), configuração 800×500, sem sombras: <table class="assadorUi-doc-tab"><tr><th></th><th>antes</th><th>"Assar o mapa todo"</th></tr><tr><th>Térreo, com a fusão por andar automática</th><td>211 chamadas · 37 mil triângulos</td><td>505 chamadas · 112 mil triângulos (pior: a peça assada não segue o corte por andar) — por isso as peças de prédio de peças agora ficam de fora</td></tr><tr><th>Térreo, fusão por andar desligada</th><td>471 chamadas · 42 mil triângulos</td><td>448 chamadas · 110 mil triângulos</td></tr><tr><th>5º andar, fusão por andar desligada</th><td>664 chamadas</td><td>664 chamadas</td></tr><tr><th>Vendo o prédio de fora</th><td>126 chamadas</td><td>114 chamadas</td></tr></table>De 9.600 peças, 4.152 não eram assáveis (luminárias, interruptores, PCs, equipamentos de rede) — são elas que pesam dentro do prédio. Conclusão: num prédio de peças, a fusão por andar (já automática) rende mais que assar; assar compensa na estrutura solta e repetida que fica fora deles.</li></ul>')
      + sec('⛔ Quando NÃO assa (fica de fora sozinho)', '<table class="assadorUi-doc-tab">' + nao.map(([a, b]) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>').join('') + '</table><p>Essas peças são puladas sem erro: o painel avisa quantas ficaram de fora ("não assáveis").</p>')
      + sec('🤔 Quando é melhor NÃO assar', '<ul><li>Peças que você ainda está posicionando: cada mudança refaz a célula inteira. Asse quando terminar.</li><li>Poucas peças (dezenas): o ganho é pequeno.</li><li>Peças que precisam ficar fora da cena por setor (interiores carregados só quando a câmera entra): assadas, elas ficam sempre montadas.</li></ul>')
      + sec('🧬 Assar com instâncias (InstancedMesh)', '<p>Caixinha <b>🧬 Assar com instâncias</b> no painel 🔥 Assar (padrão: ligada). Na hora de assar cada célula de 40 m, o Assador separa as peças em dois caminhos:</p><ul>'
        + '<li><b>Instância:</b> partes <b>idênticas</b> — <b>mesmo modelo, mesmas medidas e mesmo material</b> — que aparecem <b>3 ou mais vezes</b> na célula viram UM <code>THREE.InstancedMesh</code>: a mesma geometria uma vez só + uma matriz (posição, giro, escala) por cópia. Ex.: 120 cadeiras iguais = 1 geometria de cadeira + 120 matrizes.</li>'
        + '<li><b>Fusão:</b> o resto (peças únicas, ou com medidas diferentes) é fundido por material numa malha só, como antes.</li></ul>'
        + '<p>As duas dão 1 chamada de desenho por material e célula. A diferença é a memória: a fusão copia os vértices de todas as peças; a instância guarda os de uma só. Também assa mais rápido (não copia vértices).</p>'
        + '<p><b>Idênticas mesmo:</b> o Assador compara o conteúdo da geometria (vértice por vértice, arredondado a 0,1 mm). Uma viga de 6 m e outra de 5,9 m são diferentes e vão para a fusão. Para aproveitar, padronize as medidas das peças repetidas. <b>Girado, fora de alinhamento ou não paralelo não importa</b> (a posição e o ângulo de cada cópia vão na matriz dela), e nome, classe, camada e id também não contam — só modelo, medidas e material. Materiais lisos de cores diferentes dividem a mesma instância (cor por cópia).</p>'
        + '<p>O painel mostra quantas cópias viraram instâncias. Desligue a caixinha para fundir tudo (o 3D é assado de novo na hora).</p>')
      + sec('🏙️ Passo a passo: deixar um mapa grande rápido como o arranha-céu de objeto único', '<p><b>Como o arranha-céu de exemplo foi feito</b> (<code>mapa-exemplo-238-arranha-ceu-objeto-unico.json</code>, tipo <code>arranha-ceu-compacto</code>): ele não é um mapa convertido — é um objeto escrito em código (<code>js/objetos/od-arranha-ceu-compacto.js</code>) que monta o prédio inteiro sozinho:</p><ul>'
        + '<li><b>Fora:</b> fachadas, térreo, coroamento e máquinas fundidos por material — ~15 chamadas de desenho para o prédio inteiro.</li>'
        + '<li><b>Dentro:</b> por andar (setor). Longe, nada do interior existe. No térreo, só o lobby; dentro do prédio, só o andar da câmera e os vizinhos (±1); um andar por quadro é montado e os distantes são descartados.</li>'
        + '<li><b>Móveis repetidos:</b> mesas, cadeiras e monitores das estações de trabalho em <b>InstancedMesh</b> — 3 chamadas de desenho por andar, com centenas de móveis.</li>'
        + '<li><b>Cada andar</b> ainda passa pela distância de renderização (InteriorCulling) e pelo corte em blocos de 8 m (ChunkCulling).</li></ul>'
        + '<p>Um mapa seu, feito de peças, chega perto disso com as ferramentas do app. Faça nesta ordem:</p><ol>'
        + '<li><b>Padronize as peças repetidas.</b> Mesas, cadeiras, monitores, pilares e vigas que se repetem: mesmo modelo, mesmas medidas, mesmo material. Copiar e colar (Ctrl+C / Ctrl+V) garante isso. É o que permite virar instância.</li>'
        + '<li><b>Organize por andar/área.</b> Use um <b>piso</b> (andar) do mapa para cada pavimento e <b>camadas</b> (Camadas → pastas) por assunto: estrutura, mobília, instalações. "Assar o mapa todo" cria um grupo por camada.</li>'
        + '<li><b>Crie um setor de renderização por andar</b> (ferramenta 🧊 Setores no 2D: arraste uma caixa do tamanho do andar, com a altura do pé-direito, e dê o nome "Andar 1", "Andar 2"…; as caixas de andares seguidos ficam encostadas uma em cima da outra). Objeto de setor sem a câmera <b>nem é montado</b>: não entra na árvore de renderização do three.js, não é testado no frustum nem clicável — e ao sair do setor as malhas dele saem da cena e são liberadas. A lógica (scripts, física, PCs, elétrica) também para fora do setor.</li>'
        + '<li><b>Deixe "Setores vizinhos" ligado</b> (Configurações 3D › 🧊 Setorização, padrão ligado): fica montado o andar da câmera <b>e os dois adjacentes</b> (as caixas que encostam nele) — igual ao arranha-céu de objeto único. Olhando de fora (câmera fora de todas as caixas), nenhum objeto de dentro é montado.</li>'
        + '<li><b>Confira e ajuste as caixas no 3D:</b> Configurações 3D › Debug › "Mostrar os setores" desenha todas as caixas (desenhadas, com nome; automáticas, cinza; ativas, verde). Com "Editar os setores puxando as faces", aponte uma face, clique e arraste para puxar/empurrar (como no Modelador).</li>'
        + '<li><b>Ligue o corte por chunks</b> (Configurações 3D › Desempenho 3D): modo de renderização por chunk, chunks ativos (raio ~32 m), blocos 3D com a altura de um andar (Altura do bloco = pé-direito), estruturas do chunk (paredes, pilares, lajes primeiro) e o limite de objetos/chamadas de desenho.</li>'
        + '<li><b>Asse a estrutura e a mobília parada:</b> 🔥 Assar → selecione (ou "Assar o mapa todo") com <b>🧬 Assar com instâncias</b> ligado. Paredes, lajes, pilares e vigas viram poucas malhas por célula; os móveis repetidos viram instâncias.</li>'
        + '<li><b>Deixe de fora o que se mexe:</b> portas automáticas, robôs, PCs, luzes e peças com script não são assados (o Assador avisa). Eles continuam sujeitos ao limite de objetos e aos setores.</li>'
        + '<li><b>Ajuste o Fim (far) da câmera</b> e a distância de renderização: com "Carregar por distância" ligado, só fica montado o que está até essa distância.</li>'
        + '<li><b>Confira com o F8</b> (objetos e chamadas de desenho do chunk atual) e o 🌳 Outliner (o que está ativo em cada setor e chunk). A meta: poucas centenas de chamadas de desenho por quadro.</li>'
        + '<li><b>Partes:</b> dá para fazer só um prédio ou um andar — selecione as peças dele e asse num grupo próprio; o resto do mapa fica como está. Para editar depois, desasse o grupo (♨️), mexa e asse de novo.</li></ol>'
        + '<p><b>O que ainda é diferente:</b> (1) os <b>objetos</b> seguem os setores, mas as <b>paredes, portas e janelas</b> desenhadas à mão continuam todas na cena — para elas, asse (ficam poucas malhas fundidas por célula); só os prédios <i>de peças</i> do app trocam as paredes por uma casca de fachada quando a câmera está fora. (2) Peça <b>assada</b> fica sempre montada (é estrutura), mesmo fora do setor: asse a estrutura (paredes, lajes, pilares) e deixe a mobília de cada andar <b>sem assar</b>, para ela seguir o setor do andar. (3) Um prédio de peças do próprio app (arranha-céu/prédio modular de peças) já faz tudo isso sozinho e pode ser compactado em objeto único pelo botão <b>🏢 Compactar em objeto único</b> no totem dele.</p>')
      + sec('🖱️ Como usar', '<ol>'
        + '<li>Abra o painel: ferramenta <b>🔥 Assar</b> no 2D ou botão <b>🔥 Assar</b> no cabeçalho do "Ver em 3D". Com o painel aberto, o 2D contorna em laranja (cor do grupo) o que está assado.</li>'
        + '<li>Selecione as peças no 2D (Selecionar, Laço, Elipse) ou clique numa peça no 3D.</li>'
        + '<li><b>🔥 Assar seleção</b> cria um grupo novo (dê um nome, se quiser) · <b>➕ Juntar</b> põe a seleção num grupo existente.</li>'
        + '<li><b>🔥 Assar o mapa todo</b> assa tudo o que pode, um grupo por camada.</li>'
        + '<li>Desassar: <b>♨️ Desassar seleção</b>, <b>♨️</b> na linha do grupo (o grupo inteiro), <b>♨️ Desassar tudo</b>, ou só uma peça pelo painel de propriedades dela (<b>♨️ Desassar esta peça</b>).</li>'
        + '<li>Na lista de grupos: <b>🎯</b> seleciona as peças do grupo no 2D · <b>✎</b> renomeia.</li></ol>')
      + sec('🔁 Peças assadas mais de uma vez (verificação)', '<p>Uma peça fundida duas vezes desenha duas camadas da mesma geometria (z-fighting, o dobro de triângulos). No painel 🔥 Assar, a linha <b>🔁 Assadas mais de uma vez</b> faz a verificação geral; no painel de propriedades de cada peça assada aparece "assada uma vez só ✅" ou "⚠️ Assada N×".</p><ul><li><b>Montada duas vezes na cena:</b> o mesmo nó (mesmo id, mesma pose e malhas) repetido no 3D — a cópia já fica fora da fusão.</li><li><b>Repetida na lista do mapa:</b> a mesma peça (mesmo id) duas vezes no mapa (colagem ou importação antiga).</li><li><b>Cópia exata assada junto:</b> duas peças idênticas na mesma posição e forma (o critério "mesmo objeto, posição e forma" da ferramenta ⧉ Duplicados do 2D).</li><li><b>Também fundida pelo prédio de peças:</b> peça de arranha-céu/prédio modular, que o próprio prédio já funde por andar.</li></ul><p><b>🔍 Identificar</b> seleciona no 2D as repetidas (as que seriam desassadas); <b>♨️ Desassar repetidas</b> desassa as cópias — em cada grupo fica a primeira (a mais antiga no mapa) — e refaz a cena assada. Para apagar de vez as cópias exatas, use ⧉ Remover duplicados no cabeçalho do 2D.</p>')
      + sec('🔧 Editar uma peça assada', '<ul><li>Clique nela (2D ou 3D) e mude no painel normalmente: a célula é refeita com a peça na posição nova.</li><li>Para trabalhar muito numa área, desasse o grupo (ou a peça), edite e asse de novo.</li><li>Apagar uma peça assada: apague normalmente — a célula é refeita sem ela.</li></ul>')
      + sec('📊 Onde ver o efeito', '<ul><li>Rodapé do 3D: "Draw calls" (chamadas de desenho), "Peças desenhadas agora", luzes e sombras.</li><li>Painel 🔥 Assar: "no 3D: N peças fundidas em M malhas (K fora do desenho)".</li></ul>');
  }
  let _jDoc = null;
  function abrirDoc() {
    if (_jDoc && _jDoc.isConnected) { _jDoc.remove(); _jDoc = null; return; }
    const j = _jDoc = document.createElement('div'); j.className = 'assadorUi-doc'; j.setAttribute('role', 'dialog'); j.setAttribute('aria-label', 'Documentação do assador');
    j.innerHTML = '<div class="assadorUi-cab assadorUi-doc-cab"><b>📖 Assar / desassar — como funciona</b><button type="button" class="btn btn-sm" data-fechar title="Fechar">✕</button></div><div class="assadorUi-doc-corpo">' + htmlDoc() + '</div>';
    document.body.appendChild(j);
    const cab = j.querySelector('.assadorUi-doc-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; j.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    j.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-fechar]')) { j.remove(); _jDoc = null; } });
    j.addEventListener('keydown', (e) => { if (e.key === 'Escape') { j.remove(); _jDoc = null; } });
    return j;
  }

  // ─────────────────────────── painel ───────────────────────────
  let _jan = null;
  function abrirPainel() {
    AS.modo = true; if (window.MapView) MapView._redrawDirty = true;
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'assadorJanela'; j.setAttribute('role', 'dialog');
    j.innerHTML = '<div class="assadorUi-cab"><b>🔥 Assar / desassar peças</b><button type="button" class="btn btn-sm" data-a="doc" title="Documentação: quando assa, quando não assa, como usar">📖 Como funciona</button><button type="button" class="btn btn-sm" data-a="x" data-fechar title="Fechar">✕</button></div><div class="assadorUi-corpo"></div>';
    document.body.appendChild(j);
    const cab = j.querySelector('.assadorUi-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = (e.clientX - arr.dx) + 'px'; j.style.top = (e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    j.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const a = b.dataset.a, m = mapa(); if (a === 'x') { fecharPainel(); return; } if (a === 'doc') { abrirDoc(); return; } if (!m) return;
      if (a === 'assar') { const r = assar(m, selecao(), { nome: (j.querySelector('#assadorUi-nome').value || '').trim() || null }); toast(r.n ? '🔥 ' + r.n + ' peça(s) assada(s) em «' + r.grupo.nome + '»' + (r.ignorados ? ' · ' + r.ignorados + ' não assável(is)' : '') : 'Nada assável na seleção' + (r.ignorados ? ' (' + r.ignorados + ' peça(s) que se mexem/acendem ou têm script)' : '') + '.', r.n ? 'ok' : 'aviso'); }
      if (a === 'juntar') { const gid = j.querySelector('#assadorUi-grupo').value; if (!gid) { toast('Escolha o grupo.', 'aviso'); } else { const r = assar(m, selecao(), { grupo: gid }); toast('➕ ' + r.n + ' peça(s) juntadas ao grupo' + (r.ignorados ? ' · ' + r.ignorados + ' não assável(is)' : '')); } }
      if (a === 'desassar') { const n = desassar(m, selecao()); toast(n ? '♨️ ' + n + ' peça(s) desassada(s)' : 'Nenhuma peça assada na seleção.', n ? 'ok' : 'aviso'); }
      if (a === 'tudo') { const r = assarTudo(m); toast('🔥 Mapa assado: ' + r.n + ' peça(s) em ' + r.grupos + ' grupo(s)' + (r.ignorados ? ' · ' + r.ignorados + ' ficaram de fora (mexem/acendem/script)' : '')); }
      if (a === 'nada') { const gs = grupos(m).map((g) => g.id); let n = 0; gs.forEach((g) => { n += desassarGrupo(m, g); }); toast('♨️ ' + n + ' peça(s) desassada(s)'); }
      if (a === 'sel') { const n = selecionarNo2D(m, b.dataset.g); toast(n + ' peça(s) selecionada(s) no 2D'); }
      if (a === 'ren') { const g = grupoDe(m, b.dataset.g), v = (j.querySelector('[data-ren="' + b.dataset.g + '"]') || {}).value; if (g && v) { g.nome = v.trim().slice(0, 60); sincronizarGrupos(m); salvar(m); } }
      if (a === 'des') { const n = desassarGrupo(m, b.dataset.g); toast('♨️ Grupo desassado (' + n + ' peças)'); }
      if (a === 'dupId') identificarDuplos(m);   /* [259ª] */
      if (a === 'dupDes') desassarDuplos(m);
      render();
    });
    const render = () => { try { j.querySelector('.assadorUi-corpo').innerHTML = html(); } catch (er) { console.warn('[Assador]', er); } };
    const iv = setInterval(() => { if (!j.isConnected) { clearInterval(iv); return; } if (!j.contains(document.activeElement)) render(); }, 1500);
    render(); return j;
  }
  function fecharPainel() { AS.modo = false; if (_jan) { _jan.remove(); _jan = null; } if (window.MapView) MapView._redrawDirty = true; }
  function html() {
    const m = mapa(); if (!m) return 'Abra um mapa.'; const sel = selecao(), nAss = sel.filter((x) => assavel(x.e, x.kind)).length, nJa = sel.filter((x) => x.e.assado).length, gs = grupos(m);
    const cont = new Map(); membros(m).forEach((x) => cont.set(x.e.assado, (cont.get(x.e.assado) || 0) + 1));
    const E = window.View3D && View3D._engine, st = E && E._as;
    let h = '<div class="assadorUi-sel">Seleção: <b>' + sel.length + '</b> peça(s) · ' + nAss + ' assável(is) · ' + nJa + ' já assada(s)</div>'
      + '<div class="assadorUi-lin"><input id="assadorUi-nome" type="text" placeholder="Nome do grupo novo (opcional)"><button type="button" class="btn btn-primary btn-sm" data-a="assar">🔥 Assar seleção</button></div>'
      + '<div class="assadorUi-lin"><select id="assadorUi-grupo"><option value="">— juntar ao grupo… —</option>' + gs.map((g) => '<option value="' + esc(g.id) + '">' + esc(g.nome) + '</option>').join('') + '</select><button type="button" class="btn btn-sm" data-a="juntar">➕ Juntar</button><button type="button" class="btn btn-sm" data-a="desassar">♨️ Desassar seleção</button></div>'
      + '<div class="assadorUi-lin"><button type="button" class="btn btn-sm" data-a="tudo" title="Um grupo por camada; as medidas/trenas do 2D não são peças 3D">🔥 Assar o mapa todo</button><button type="button" class="btn btn-sm" data-a="nada">♨️ Desassar tudo</button></div>';
    h += '<div class="assadorUi-info">' + gs.length + ' grupo(s) · ' + membros(m).length + ' peça(s) assada(s)' + (st ? ' · no 3D: ' + AS.estat.folhas + ' peças fundidas em ' + AS.estat.malhas + ' malhas (' + (AS.estat.foraDaCena || 0) + ' fora do desenho)' + (AS.estat.instancias ? ' · ' + AS.estat.copiasInst + ' cópias iguais em ' + AS.estat.instancias + ' instâncias (InstancedMesh)' : '') : '') + '</div>'
      + '<label class="assadorUi-info" style="display:flex;gap:6px;align-items:center" title="Assar com instâncias: peças IDÊNTICAS (mesmo modelo, mesmas medidas e mesmo material) que se repetem 3 ou mais vezes na célula viram um InstancedMesh (uma geometria + uma matriz por cópia) em vez de serem fundidas vértice a vértice. Mesma quantidade de chamadas de desenho, muito menos memória. Peças com medidas diferentes continuam na fusão."><input type="checkbox" id="assadorUi-inst"' + (instanciasLigadas() ? ' checked' : '') + '> 🧬 Assar com instâncias (peças idênticas → InstancedMesh)</label>';
    h += gs.map((g) => '<div class="assadorUi-g"><span class="assadorUi-cor" style="background:' + esc(g.cor || '#f97316') + '"></span><input data-ren="' + esc(g.id) + '" value="' + esc(g.nome) + '"><span class="assadorUi-n">' + (cont.get(g.id) || 0) + '</span><button type="button" class="btn btn-sm" data-a="sel" data-g="' + esc(g.id) + '" title="Selecionar as peças no 2D">🎯</button><button type="button" class="btn btn-sm" data-a="ren" data-g="' + esc(g.id) + '" title="Renomear">✎</button><button type="button" class="btn btn-sm" data-a="des" data-g="' + esc(g.id) + '" title="Desassar o grupo">♨️</button></div>').join('');
    { const v = verificar(m); h += '<div class="assadorUi-lin assadorUi-dup" title="Verificação geral: peça montada duas vezes na cena, repetida na lista do mapa (mesmo id), cópia exata assada junto ou também fundida pelo prédio de peças. Em cada grupo de repetidas, fica a primeira."><span style="flex:1">🔁 Assadas mais de uma vez: <b>' + v.itens.length + '</b>' + (v.itens.length ? ' <small>(' + esc(resumo(v)) + ')</small>' : ' ✅') + '</span><button type="button" class="btn btn-sm" data-a="dupId" title="Seleciona no 2D as peças repetidas (as que seriam desassadas)">🔍 Identificar</button><button type="button" class="btn btn-sm" data-a="dupDes" title="Desassa as cópias (fica a primeira de cada grupo), separa as repetidas da lista e refaz a cena assada">♨️ Desassar repetidas</button></div>'; }   /* [259ª] */
    h += '<div class="assadorUi-nota">Selecione no 2D (Selecionar, Laço, Elipse) ou clique numa peça no 3D. Peças que se mexem ou acendem (robôs, carros, pessoas, luminárias, PCs e telas, projetores, câmeras, equipamentos de rede, interruptores/tomadas, tubos), portas/janelas e peças com script não são assadas. Para desassar UMA peça: selecione-a e "Desassar seleção", ou use o botão no painel de propriedades dela.</div>';
    return h;
  }
  /** Bloco no painel de propriedades do objeto (desassar/assar individual). */
  function htmlPainel(obj) {
    const m = mapa(); if (!m || !obj) return ''; const g = obj.assado ? grupoDe(m, obj.assado) : null;
    if (g) {   /* [259ª] verificação por objeto: quantas vezes esta peça entra na fusão */
      const v = verificar(m), meus = (v.porId.get(obj.id) || []).concat(v.itens.filter((it) => it.orig === obj)), vezes = 1 + meus.length;
      const ver = vezes > 1 ? '<div style="font-size:12px;color:#f59e0b;margin-top:3px">⚠️ Assada <b>' + vezes + '×</b>: ' + esc([...new Set(meus.map((it) => MOTIVOS[it.motivo]))].join('; ')) + '</div><button type="button" class="btn btn-sm" data-assador-ui="dupDes" style="margin-top:3px" title="Desassa as cópias desta peça (fica uma)">♨️ Desassar as cópias</button>' : '<div style="font-size:11px;opacity:.75;margin-top:3px">🔁 Verificação: assada uma vez só ✅</div>';
      return '<div class="map-panel-section assadorUi-pp"><div class="map-panel-section-title">🔥 Assado</div><div style="font-size:12px">Peça assada em <b>«' + esc(g.nome) + '»</b> (fundida com o grupo no 3D).</div>' + ver + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-sm" data-assador-ui="desassar">♨️ Desassar esta peça</button><button type="button" class="btn btn-sm" data-assador-ui="doc" title="Documentação do assador">📖 Como funciona</button></div></div>';
    }
    if (!assavel(obj, 'object')) return '';
    const gs = grupos(m);
    return '<div class="map-panel-section assadorUi-pp"><div class="map-panel-section-title">🔥 Assar</div><div style="display:flex;gap:4px"><select data-assador-ui-g style="flex:1;min-width:0"><option value="">Grupo novo</option>' + gs.map((x) => '<option value="' + esc(x.id) + '">' + esc(x.nome) + '</option>').join('') + '</select><button type="button" class="btn btn-sm" data-assador-ui="assar">🔥 Assar esta peça</button><button type="button" class="btn btn-sm" data-assador-ui="doc" title="Documentação do assador">📖</button></div></div>';
  }
  function wirePainel(panel, obj) {
    const box = panel && panel.querySelector('.assadorUi-pp'); if (!box) return;
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-assador-ui]'); if (!b) return; if (b.dataset.assadorUi === 'doc') { abrirDoc(); return; } const m = mapa(); if (!m) return;
      if (b.dataset.assadorUi === 'desassar') { desassar(m, [{ kind: 'object', e: obj }]); toast('♨️ Peça desassada'); }
      else if (b.dataset.assadorUi === 'dupDes') desassarDuplos(m, obj.id);   /* [259ª] */
      else { const gid = (box.querySelector('[data-assador-ui-g]') || {}).value; const r = assar(m, [{ kind: 'object', e: obj }], gid ? { grupo: gid } : { nome: obj.nome || obj.tipo }); toast(r.n ? '🔥 Peça assada em «' + r.grupo.nome + '»' : 'Esta peça não pode ser assada.'); }
      const novo = document.createElement('div'); novo.innerHTML = htmlPainel(obj); const n = novo.firstElementChild; if (n) { box.replaceWith(n); wirePainel(panel, obj); } else box.remove();
    });
  }

  // ─────────────────────────── 2D: contorno do que está assado (com o painel aberto) ───────────────────────────
  function desenhar2D(R) {
    if (!AS.modo || !R || !R.ctx || !R._map && !R.mapData) return; const m = R.mapData || R._map; if (!m) return; const ctx = R.ctx, gs = new Map(grupos(m).map((g) => [g.id, g.cor || '#f97316']));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 2;
    (m.objects || []).forEach((o) => {
      if (!o.assado) return; const W = +o.largura || 1, D = +o.profundidade || 1, a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a);
      const pts = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(([u, v]) => R.worldToScreen(o.x + u * c - v * s, o.y + u * s + v * c));
      ctx.strokeStyle = gs.get(o.assado) || '#f97316'; ctx.globalAlpha = 0.9; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 0.12; ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    });
    ctx.globalAlpha = 0.9; (m.walls || []).forEach((w) => { if (!w.assado) return; const a = R.worldToScreen(w.x1, w.y1), b = R.worldToScreen(w.x2, w.y2); ctx.strokeStyle = gs.get(w.assado) || '#f97316'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); });
    /* [350ª] pedido: "destaque especial para o objeto selecionado quando os objetos estão assados no 2D" — com todo mundo contornado de laranja,
       o selecionado se perdia no meio. Agora ele ganha contorno duplo (branco tracejado andando por fora + cor do grupo por dentro), um véu
       mais forte e a etiqueta "🔥 assado em «grupo»" (ou "não assado"). */
    try {
      const MV = window.MapView, sel = new Set(); if (MV && MV._toolSelection) MV._toolSelection.forEach((k) => { if (String(k).indexOf('object:') === 0) sel.add(String(k).slice(7)); else if (String(k).indexOf('wall:') === 0) sel.add(String(k).slice(5)); });
      if (R.selectedObjectId) sel.add(R.selectedObjectId); if (R.selectedWallId) sel.add(R.selectedWallId);
      if (sel.size) {
        const nomeG = new Map(grupos(m).map((g) => [g.id, g.nome || g.id])), t = (performance.now() / 60) % 16;
        const marca = (pts, cor, rot) => {
          ctx.globalAlpha = 0.28; ctx.fillStyle = cor; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); if (pts.length > 2) ctx.fill();
          ctx.globalAlpha = 1; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.setLineDash([]); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = cor; ctx.stroke();
          ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -t; ctx.stroke(); ctx.setLineDash([]);
          const x = Math.max(...pts.map((p) => p.x)), y = Math.min(...pts.map((p) => p.y)); ctx.font = 'bold 12px system-ui,sans-serif'; const w = ctx.measureText(rot).width + 12;
          ctx.fillStyle = 'rgba(15,23,42,.92)'; ctx.fillRect(x + 6, y - 22, w, 18); ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.strokeRect(x + 6, y - 22, w, 18); ctx.fillStyle = '#fff'; ctx.fillText(rot, x + 12, y - 9);
        };
        (m.objects || []).forEach((o) => {
          if (!sel.has(o.id)) return; const W = +o.largura || 1, D = +o.profundidade || 1, a = o.angulo || 0, c = Math.cos(a), sn = Math.sin(a);
          const pts = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(([u, v]) => R.worldToScreen(o.x + u * c - v * sn, o.y + u * sn + v * c));
          marca(pts, o.assado ? (gs.get(o.assado) || '#f97316') : '#94a3b8', o.assado ? '🔥 assado em «' + (nomeG.get(o.assado) || o.assado) + '»' : 'não assado');
        });
        (m.walls || []).forEach((w) => { if (!sel.has(w.id)) return; marca([R.worldToScreen(w.x1, w.y1), R.worldToScreen(w.x2, w.y2)], w.assado ? (gs.get(w.assado) || '#f97316') : '#94a3b8', w.assado ? '🔥 assado em «' + (nomeG.get(w.assado) || w.assado) + '»' : 'não assado'); });
        if (MV) MV._redrawDirty = true;   /* o tracejado anda */
      }
    } catch (e) { /* ignora */ }
    ctx.restore();
  }

  // ─────────────────────────── instalação ───────────────────────────
  function instalar() {
    const E = window.Engine3D;
    if (E && E.prototype && !E.prototype._assadorPatch) {
      E.prototype._assadorPatch = true;
      const s0 = E.prototype.setScene; if (typeof s0 === 'function') E.prototype.setScene = function () { try { descartarTudo(this); } catch (e) { /* ignora */ } this._as = null; const r = s0.apply(this, arguments); AS.sujo = true; return r; };
      const ud = E.prototype._updateDoorAnimations; if (typeof ud === 'function') E.prototype._updateDoorAnimations = function () { const r = ud.apply(this, arguments); try { vigiarPortas(this); } catch (e) { /* ignora */ } return r; };
      /* [354ª] "Sobre a textura 'Granilite do corredor', verifique se há z-fighting entre as duas placas ao modificar pela janela de propriedades
         do 'Ver em 3D'." — havia: o piso ASSADO refeito pela janela de propriedades voltava a ser desenhado sozinho na hora, mas a cópia antiga
         continuava dentro da malha fundida até a célula ser refeita — duas superfícies no mesmo plano (z-fighting, a textura velha e a nova
         piscando). Agora as faixas da peça antiga saem da malha fundida ANTES de ela ser refeita. */
      const nosDoObj354 = (eng, obj) => { const out = []; const G = eng && eng._group; if (!G || !obj) return out; for (let i = 0; i < G.children.length; i++) { const n = G.children[i], u = n.userData || {}; if (u.odObjId === obj.id || (u.pick && u.pick.ref && u.pick.ref.id === obj.id)) out.push(n); } return out; };
      ['rebuildObjectIncremental', 'syncObjectLive', 'addObjectIncremental'].forEach((nome) => { const f = E.prototype[nome]; if (typeof f !== 'function') return; E.prototype[nome] = function (obj) { if (obj && obj.assado && nome === 'rebuildObjectIncremental' && this._as) { try { nosDoObj354(this, obj).forEach((n) => colapsar354(this, n)); } catch (e) { /* ignora */ } } const r = f.apply(this, arguments); if (obj && obj.assado && r && r !== 'same') { AS._sujoG.add(obj.assado); AS.sujo = true; } return r; }; });
    }
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !AS._pq) { AS._pq = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    const R2 = window.Map2DRenderer; if (R2 && R2.prototype && R2.prototype._renderFrame && !R2.prototype._assadorPatch) { R2.prototype._assadorPatch = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenhar2D(this); } catch (e) { /* ignora */ } return r; }; }
    const MV = window.MapView; if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'assar')) {
      MV.PTOOLS.push({ id: 'assar', icon: '🔥', label: 'Assar', title: 'Assar / desassar peças (bake): as malhas das peças selecionadas viram uma só no 3D — menos chamadas de desenho; as peças continuam editáveis.' });
      if (typeof MV._setPTool === 'function' && !MV._assadorPatch) { MV._assadorPatch = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'assar') { abrirPainel(); return; } return s0.apply(this, arguments); }; }
    }
    const V = window.View3D;
    if (V && !V._assadorPatch) {
      V._assadorPatch = true;
      if (typeof V._tryPick === 'function') { const tp = V._tryPick; V._tryPick = function (hit) { const h = hit === undefined ? null : hit; try { if (h && h.ref && (h.type === 'object' || h.type === 'wall' || h.type === 'porta' || h.type === 'janela')) this._asUltimo = h.ref; } catch (e) { /* ignora */ } return tp.apply(this, arguments); }; }
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-assar')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-assar');
      const mount = V.mount; V.mount = async function () {
        const r = await mount.apply(this, arguments);
        try { const c = this._container, bar = this._v3dTopbar || c, ref = (bar && (bar.querySelector('#v3d-hud') || bar.querySelector('#v3d-subsolo'))) || document.getElementById('v3d-subsolo'); if (ref && !document.getElementById('v3d-assar')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-assar'; b.title = 'Assar / desassar peças (bake/unbake). [350ª] Diferença para o 🧩 Fundir (2D, com vários objetos selecionados): Fundir junta só os objetos escolhidos num objeto único; Assar junta por material e por célula/setor muitas peças de uma vez, e cada peça continua clicável e editável sozinha'; b.textContent = '🔥 Assar'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
        return r;
      };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-assar'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    }
    return !!(E && V);
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalar);
  AS._coletar = coletar; AS._indice = indice;
  AS._fusao = { folhaOk, partesDe, chaveMat, mesclar, materialDoBalde, corPorVertice, desenha };   /* [242ª] mesma fusão usada pelo HLOD das portas/janelas distantes (js/residencia-chunks.js) */
  /* [245ª] caixinha "🧬 Assar com instâncias" do painel 🔥 Assar: grava a escolha e assa tudo de novo */
  document.addEventListener('change', (e) => {
    const c = e.target; if (!c || c.id !== 'assadorUi-inst') return;
    AS.instancias = !!c.checked; try { if (window.MapConfig && MapConfig.set) MapConfig.set({ assarInstancias: !!c.checked }); } catch (er) { /* ignora */ }
    try { const E = window.View3D && View3D._engine; if (E) { descartarTudo(E); sincronizar(E, true); } } catch (er) { /* ignora */ }
    AS.sujo = true; toast(c.checked ? '🧬 Assar com instâncias: ligado (peças idênticas → InstancedMesh)' : '🧬 Assar com instâncias: desligado (tudo fundido)');
  }, true);
  Object.assign(AS, { verificar, identificarDuplos, desassarDuplos, MOTIVOS, geoHash, instanciasLigadas, MIN_INST, assavel, grupos, grupoDe, novoGrupo, assar, desassar, desassarGrupo, assarTudo, membros, selecao, selecionarNo2D, sincronizar, assarCelula, descartarTudo, abrirPainel, fecharPainel, htmlPainel, wirePainel, NAO, instalar, abrirDoc, htmlDoc });
  AS.assavel = assavel;   /* [270ª] usado pelo Mundo procedural para assar o que gera */
  /* [350ª] pedido: "as paredes continuam translúcidas depois de sair do modo debug". CAUSA: o óculos espião (Modo Debug) troca o material das
     paredes por um clone translúcido (opacity 0,2) e, ao sair, devolve o original nas MALHAS — mas as células já assadas tinham sido fundidas
     com os clones e continuavam translúcidas. Agora quem troca materiais em massa avisa e todas as células são assadas de novo. */
  AS.refazerTudo = function () { try { const eng = window.View3D && View3D._engine; if (eng && eng._as && eng._as.celulas) eng._as.celulas.forEach((C, k) => { AS._sujoC = AS._sujoC || new Set(); AS._sujoC.add(k); }); AS.sujo = true; } catch (e) { /* ignora */ } };
  window.Assador = AS;
})();
