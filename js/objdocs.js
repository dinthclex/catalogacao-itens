/* =====================================================================================================================
 * [208ª] DOCUMENTAÇÃO DOS OBJETOS — "Mapa → Planta baixa → Ferramentas → Objetos → Acessar modelos → 📘 Documentação".
 *
 * Cada tipo de objeto do catálogo ganha uma ficha com:
 *   - o que é, como usar no 2D/3D e medidas/referências de mercado (textos de js/objdocs-dados.js, da documentação de rede
 *     js/rede-docs.js para os equipamentos de rack, ou das famílias ct-* de eletrocalhas/eletrodutos/tubulações);
 *   - dados técnicos tirados dos próprios registros do app (perfil 3D, modelos ObjDet, categoria, tipo de uso, física);
 *   - a Representação 2D (o mesmo SVG da planta baixa);
 *   - RENDERIZAÇÕES FEITAS NA HORA num "estúdio" 3D isolado (chão quadriculado de 30 cm, luz do dia fixa): perspectiva 3/4,
 *     frente, lado, topo, escala humana (com um pedestre de 1,75 m ao lado) e uma miniatura de cada modelo do tipo.
 *     Nada é guardado em arquivo: as imagens são geradas pelo mesmo Engine3D do "Ver em 3D" (modo "olho", contexto WebGL
 *     compartilhado) e descartadas ao fechar a janela.
 *
 * API: ObjDocs.abrir(tipo) → abre a janela; ObjDocs.dados(tipo) → objeto com textos e fichas (usado pelos testes);
 *      ObjDocs.renderizar(tipo, { modelo, vista, w, h }) → Promise<dataURL> (uma imagem avulsa).
 * JavaScript global puro; sem dependências novas; funciona offline e em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';

  const esc = (s) => (window.Utils && Utils.escapeHtml) ? Utils.escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DD = () => window.ObjDocsDados || { D: {}, FAMILIAS: [], PECAS: {} };
  const fmt = (v, casas) => (typeof v === 'number' && isFinite(v)) ? v.toLocaleString('pt-BR', { maximumFractionDigits: casas == null ? 2 : casas }) : '—';
  const cm = (m) => (typeof m === 'number' && isFinite(m)) ? (m < 1 ? fmt(m * 100, 1) + ' cm' : fmt(m, 2) + ' m') : '—';

  function rotulo(tipo) {
    const I = window.Icons || {};
    return (I.LIBRARY && I.LIBRARY[tipo] && I.LIBRARY[tipo].label) || (I.MAP_OBJECT_EXTRAS && I.MAP_OBJECT_EXTRAS[tipo] && I.MAP_OBJECT_EXTRAS[tipo].label)
      || (window.ObjDet && ObjDet.REG[tipo] && ObjDet.REG[tipo].rotulo) || tipo;
  }
  function svg2D(tipo) {
    const I = window.Icons || {};
    return (I.svgForAnyKey && I.svgForAnyKey(tipo)) || (I.LIBRARY && I.LIBRARY[tipo] && I.LIBRARY[tipo].svg) || (I.MAP_OBJECT_EXTRAS && I.MAP_OBJECT_EXTRAS[tipo] && I.MAP_OBJECT_EXTRAS[tipo].svg) || '';
  }

  /* ─────────────────────────── textos ─────────────────────────── */
  /** [378ª] + o que o objeto faz com E (js/objetos/funcoes-378.js): o texto vem do próprio registro da função, então não fica desatualizado */
  function textos(tipo) { const t = textos0(tipo); try { const f = window.Func378 && Func378.texto ? Func378.texto(tipo) : ''; if (t && f && (t.u || '').indexOf(f) < 0) t.u = (t.u ? t.u + ' ' : '') + f; } catch (e) { /* sem funções */ } return t; }
  function textos0(tipo) {
    const d = DD();
    if (d.D[tipo]) return { r: d.D[tipo].r, u: d.D[tipo].u, m: d.D[tipo].m, f: d.D[tipo].f, faz: d.D[tipo].faz, pode: d.D[tipo].pode, teclas: d.D[tipo].teclas, ex: d.D[tipo].ex, nome: d.D[tipo].nome, sem3D: d.D[tipo].sem3D, fontes: d.D[tipo].fontes, imgs: d.D[tipo].imgs, fonte: 'curado' };   /* [289ª] + imgs */   /* [284ª] + ex (exemplos), nome, sem3D, fontes */   /* [249ª] faz/pode/teclas também nos curados */   /* [245ª] f = "Como foi feito" */
    const it = window.RedeDocs && RedeDocs.ITENS && RedeDocs.ITENS.find((i) => i.tipo === tipo);
    if (it) return { r: it.resumo, faz: it.faz, pode: it.pode, teclas: it.teclas, fonte: 'rede' };
    const fam = d.FAMILIAS.find((f) => tipo.indexOf(f[0]) === 0);
    if (fam) {
      const pecas = tipo.slice(fam[0].length).split('-').map((t) => d.PECAS[t] || t).join(' ');
      return { r: fam[2], u: fam[3], m: fam[4], peca: fam[1] + ' — ' + pecas, fonte: 'familia' };
    }
    const inf = window.InfraTipos && InfraTipos.tipos && InfraTipos.tipos[tipo];
    return { r: (inf && inf.rotulo) || rotulo(tipo), u: 'Arraste do catálogo de Objetos para a planta baixa; ajuste medidas, cor e modelo no painel de propriedades. No "Ver em 3D" o objeto aparece com o mesmo modelo.', m: '', fonte: 'automatico' };
  }

  /* ─────────────────────────── fichas técnicas (automáticas) ─────────────────────────── */
  function modelos(tipo) {
    const def = window.ObjDet && ObjDet.REG[tipo];
    if (!def) return [];
    return Object.keys(def.modelos).map((id) => { const m = def.modelos[id]; return { id, rotulo: m.rotulo || id, w: m.w, d: m.d, h: m.h, y0: m.y0 || 0, padrao: id === def.padrao, info: m.info || m.desc || '' }; });
  }
  function fichas(tipo) {
    const out = [];
    const C = window.ObjCategorias;
    if (C) {
      const cat = C.deChave(tipo); out.push(['Categoria', (cat.icone ? cat.icone + ' ' : '') + cat.label]);
      const uso = C.TIPOS_USO && C.TIPOS_USO[C.tipoUsoDe(tipo)]; if (uso) out.push(['Tipo de uso', uso.icone + ' ' + uso.label + ' — ' + uso.dica]);
    }
    const p = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tipo];
    if (p) {
      const forma = { box: 'caixa', cylinder: 'cilindro', cone: 'cone' }[p.shape] || p.shape || 'caixa';
      const alt = (p.y0 || 0) + (p.h || 0);
      out.push(['Medidas padrão (L × P × A)', (p.shape === 'cylinder' || p.shape === 'cone') ? ('Ø ' + cm((p.r || 0) * 2) + ' × ' + cm(alt)) : (cm(p.w) + ' × ' + cm(p.d) + ' × ' + cm(alt))]);
      out.push(['Forma base no 3D', forma + (p.y0 ? ' (começa a ' + cm(p.y0) + ' do chão)' : '')]);
    }
    const ms = modelos(tipo);
    if (ms.length) out.push(['Modelos', ms.length + ' (padrão: ' + (ms.find((m) => m.padrao) || ms[0]).rotulo + ')']);
    const F = window.ODFisica && ODFisica.SOLTOS && ODFisica.SOLTOS[tipo];
    if (F && F[0] > 0) out.push(['Física', 'Objeto solto: ' + fmt(F[0], 0) + ' kg, raio ' + cm(F[1]) + ', atrito μ = ' + fmt(F[2]) + (F[3] ? '; tomba quando atingido com força' : '; desliza sem tombar') + '. Empurrado por pessoas e veículos.']);
    else out.push(['Física', 'Objeto fixo: bloqueia a passagem de pessoas e veículos (colisão); não é empurrado.']);
    if (window.ObjDet && ObjDet.REG[tipo]) out.push(['Construção 3D', 'Modelo detalhado por peças (ObjDet), com medidas reais de mercado']);
    out.push(['Chave interna', tipo]);
    return out;
  }
  function dados(tipo) { const tx = textos(tipo); return { tipo, nome: (tx && tx.nome) || rotulo(tipo), textos: tx, fichas: fichas(tipo), modelos: modelos(tipo), svg: !!svg2D(tipo) }; }   /* [284ª] nome curado (ex.: Medida) */

  /* ─────────────────────────── estúdio 3D (renderizações na hora) ─────────────────────────── */
  const VISTAS = [
    { id: 'tres_quartos', nome: 'Perspectiva 3/4', dir: [0.85, 0.6, 1] },
    { id: 'frente', nome: 'Frente', dir: [0, 0.12, 1] },
    { id: 'lado', nome: 'Lado', dir: [1, 0.12, 0] },
    { id: 'topo', nome: 'Topo (planta)', dir: [0.0001, 1, 0.02] },
    { id: 'escala', nome: 'Escala humana (pedestre de 1,75 m)', dir: [0.7, 0.35, 1], pessoa: true },
  ];

  async function criarEstudio(w, h, opc) {
    if (typeof Engine3D === 'undefined' || !window.Mapping) throw new Error('3D indisponível');
    const wrap = document.createElement('div');
    wrap.className = 'objdocs-estudio';
    wrap.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + w + 'px;height:' + h + 'px;pointer-events:none;overflow:hidden';
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:' + w + 'px;height:' + h + 'px';
    wrap.appendChild(canvas); document.body.appendChild(wrap);
    let base = {};
    try { base = (typeof MapConfig !== 'undefined') ? await MapConfig.get() : {}; } catch (e) { base = {}; }
    /* [374ª B] "Essas renderizações [prévia do objeto na janela Objetos, Galeria e lista de Modelos] não devem ser afetadas pelas configurações
       aplicadas nas 'configurações 3D'" — o estúdio copiava TODA a configuração do 3D: com resolução personalizada baixa, pixel ratio 0,1,
       resolução adaptativa, sem texturas ou low poly, as fotos saíam borradas/simplificadas. Agora o estúdio parte dos padrões de fábrica e
       desliga tudo o que é ajuste de desempenho do Ver em 3D (só a configuração própria do estúdio vale). Custo extra: nenhum — o estúdio já
       era um motor à parte. */
    try {
      if (typeof MapConfig !== 'undefined' && MapConfig.DEFAULTS) {
        const fab = Object.assign({}, MapConfig.DEFAULTS);
        ['tipoChao3D', 'chaoMundo3D'].forEach((k) => { if (base[k] !== undefined) fab[k] = base[k]; });
        base = Object.assign(fab, { resolucaoCustom3D: null, resolucao3D: 'alta', pixelRatio350: 0, fpsLimite: 0, resolucaoAdaptativa3D: false, adaptDistancia3D: false, adaptSombras3D: false, adaptLodPequenos3D: false, adaptLuzes3D: false, adaptMalha346: false, adaptVidro346: false, adaptEspelho346: false, adaptAluminio346: false, adaptTudoDesligado363: true, objetoLimitePorFrameAtivo: false, limiteChamadasAtivo: false, orcamento373: { ativo: false, triAtivo: false } });
      }
    } catch (e) { /* ignora */ }
    /* luz do dia fixa, sem neblina, chão quadriculado de 30 cm (escala visível nas fotos) */
    const cfg = Object.assign({}, base, (opc && opc.chaoDoMapa) ? { neblina3DAtiva: false, horaDoDiaManual: 10.5, renderDistance: 800, cameraZFar: 2000 } : { tipoChao3D: 'quadriculado30', chaoMundo3D: 'referencia', quadriculadoChao3D: false, neblina3DAtiva: false, horaDoDiaManual: 10.5, renderDistance: 800, cameraZFar: 2000 });   /* [220ª] chaoDoMapa: galeria com o mesmo chão do Ver em 3D */
    if (opc && opc.galeria && window.GaleriaModelos && GaleriaModelos.fundoCfg) { const fc = GaleriaModelos.fundoCfg(); if (fc) Object.assign(cfg, fc); }   /* [367ª] fundo das renderizações da galeria (xadrez por padrão) */
    const engine = new Engine3D(canvas, cfg, { eye: true });
    engine._estudio3d = true;   /* [224ª] estúdio (galeria/apresentação/documentação): construtores não mostram avisos (ex.: NBR do vaso) */
    /* [221ª] o estúdio é sempre de dia: o "céu do ambiente" (relógio do cenário) troca a hora de TODOS os Engine3D pelo protótipo — de madrugada as fotos saíam escuras */
    engine._horaAtualConfigurada = () => 10.5;
    await engine._loadPromise;
    return {
      w, h, wrap, canvas, engine,
      dispose() { try { engine.dispose(); } catch (e) { /* ignora */ } wrap.remove(); },
    };
  }

  /** Monta um mapa só com o objeto (e, se pedido, um pedestre ao lado) e devolve { mapa, obj }. */
  function cenaDe(tipo, modelo, comPessoa, campos) {
    const mapa = { id: 'objdocs-estudio', nome: 'Estúdio', bounds: { minX: -4, minY: -4, maxX: 4, maxY: 4 }, objects: [], walls: [], portas: [], janelas: [], alturaPiso: 2.8, layers: [] };
    const extra = { elevacao: 0 };
    const def = window.ObjDet && ObjDet.REG[tipo];
    const m = def && def.modelos[modelo || def.padrao];
    if (m) Object.assign(extra, { modelo: modelo || def.padrao, largura: m.w, profundidade: m.d, altura: m.h, elevacao: m.y0 || 0, semY0: true, _odElevPadrao: true });
    const obj = Mapping.addObject(mapa, 0, 0, tipo, extra);
    if (m) { obj.largura = m.w; obj.profundidade = m.d; obj.altura = m.h; if (obj.raio) obj.raio = Math.max(m.w, m.d) / 2; }
    if (campos) Object.assign(obj, campos);   /* [252ª] campos do objeto (configuração própria do tipo) para fotografar uma variação */
    if (comPessoa && window.ObjDet && ObjDet.REG.pedestre) {
      const L = Math.max(obj.largura || (obj.raio || 0.3) * 2 || 0.6, 0.6);
      Mapping.addObject(mapa, -(L / 2 + 0.8), 0.4, 'pedestre', { elevacao: 0, _naoEmpilhar: true });
    }
    return { mapa, obj };
  }

  /** Caixa (mundo) das malhas que pertencem ao objeto. */
  /** [325ª] Porta / janela da ferramenta do 2D (DOOR_TYPES / WINDOW_TYPES), solta no estúdio, fechada — para a galeria "Acessar modelos". */
  function cenaPeca(kind, tipo, campos, comPessoa) {
    const mapa = { id: 'objdocs-estudio', nome: 'Estúdio', bounds: { minX: -4, minY: -4, maxX: 4, maxY: 4 }, objects: [], walls: [], portas: [], janelas: [], alturaPiso: 2.8, layers: [] };
    const TT = kind === 'porta' ? (window.DOOR_TYPES || {}) : (window.WINDOW_TYPES || {}), def = TT[tipo] || {};
    let pr = def.preset || {}; try { if (kind === 'porta' && window.MetalDoors && MetalDoors.presetDe) pr = Object.assign({}, pr, MetalDoors.presetDe(tipo)); } catch (e) { /* ignora */ }
    const el = Object.assign({ id: 'estudio-' + kind, tipo, x: 0, y: 0, angulo: 0, largura: kind === 'porta' ? 0.9 : 1.2, altura: kind === 'porta' ? 2.1 : 1.1, abertura: 'direita', aberta: false, anguloAbertura: 0 }, def.largura ? { largura: def.largura } : {}, def.altura ? { altura: def.altura } : {}, pr, { colorRGB: pr.colorRGB || null });
    if (kind === 'porta' && el.comManeneta == null) el.comManeneta = true;   /* [331ª] "As portas 1, 2 e 3 estão sem as maçanetas em [...] 'Acessar modelos'": a porta nova do mapa já nasce com maçaneta (Mapping.addDoor); a do estúdio não tinha o campo */
    if (campos) Object.assign(el, campos);
    if (kind === 'janela') { el.alturaPeitoril = 0; mapa.janelas.push(el); } else mapa.portas.push(el);
    if (comPessoa && window.ObjDet && ObjDet.REG.pedestre) Mapping.addObject(mapa, -((el.largura || 0.9) / 2 + 0.8), 0.4, 'pedestre', { elevacao: 0, _naoEmpilhar: true });   /* [375ª D] escala humana também para portas e janelas */
    return { mapa, obj: el };
  }
  function caixaPeca(engine, el, kind) {
    const T = engine.THREE, box = new T.Box3(); engine.scene.updateMatrixWorld(true);
    engine.scene.traverse((n) => { const pk = n.userData && n.userData.pick; if (pk && pk.type === kind && pk.id === el.id && (n.isMesh || n.isInstancedMesh)) box.expandByObject(n); });
    if (box.isEmpty()) box.setFromCenterAndSize(new T.Vector3(0, (el.altura || 2) / 2, 0), new T.Vector3(el.largura || 1, el.altura || 2, 0.15));
    return box;
  }
  function caixaDoObjeto(engine, obj) {
    const T = engine.THREE, box = new T.Box3(), tmp = new T.Box3();
    let achou = false;
    engine.scene.updateMatrixWorld(true);
    engine.scene.traverse((n) => {
      const pk = n.userData && n.userData.pick;
      if (!pk || pk.type !== 'object' || !pk.ref || !(pk.ref === obj || pk.id === obj.id)) return;
      /* [367ª] "a miniatura do Lava-jato ficou mais distante e fora do centro": as partículas de água/espuma (Points) e outros efeitos entravam
         na caixa do enquadramento. Agora só contam as malhas visíveis (sem Points, Lines e Sprites). */
      tmp.makeEmpty(); const bm = new T.Box3();
      n.traverseVisible((m) => { if (!m.isMesh || m.isPoints || m.isLine || m.isSprite || !m.geometry) return; if (m.isInstancedMesh) { bm.setFromObject(m); if (!bm.isEmpty()) tmp.union(bm); return; } if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (!m.geometry.boundingBox || m.geometry.boundingBox.isEmpty()) return; bm.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); tmp.union(bm); });
      if (tmp.isEmpty()) tmp.setFromObject(n); if (tmp.isEmpty()) return;
      if (achou) box.union(tmp); else { box.copy(tmp); achou = true; }
    });
    if (!achou) {
      const W = obj.largura || (obj.raio || 0.25) * 2, D = obj.profundidade || W, H = (obj.altura || 0.5) + (obj.elevacao || 0);
      box.min.set(-W / 2, 0, -D / 2); box.max.set(W / 2, H, D / 2);
    }
    return box;
  }

  /* [224ª] "uma enxurrada de notificações sobre os objetos que cobrem a tela" — enquanto o estúdio monta/fotografa um objeto, os avisos
     (Utils.toast / InfraUI.toast) ficam mudos: são avisos de montagem de um objeto de vitrine, não do mapa do usuário. */
  function silenciarAvisos(on) { window.__avisosMudos = Math.max(0, (window.__avisosMudos || 0) + (on ? 1 : -1)); }
  (function instalarMudo() {
    const emb = (obj, nome) => { if (!obj || typeof obj[nome] !== 'function' || obj[nome]._silenciado) return; const f0 = obj[nome]; obj[nome] = function () { if (window.__avisosMudos > 0) return undefined; return f0.apply(this, arguments); }; obj[nome]._silenciado = true; };
    emb(window.Utils, 'toast');
    const tenta = () => emb(window.InfraUI, 'toast'); tenta(); if (document.readyState !== 'complete') window.addEventListener('load', tenta, { once: true });
  })();
  async function foto(est, tipo, opts) {
    silenciarAvisos(true);
    try { return await foto0(est, tipo, opts); } finally { silenciarAvisos(false); }
  }
  async function foto0(est, tipo, opts) {
    { const p = window.Preparo376 && Preparo376[tipo]; if (p) { try { await Promise.race([p(opts && opts.modelo), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { /* fotografa assim mesmo */ } } }   /* [376ª] imagem ou texto que chega de um arquivo */
    const o = opts || {}, vista = VISTAS.find((v) => v.id === (o.vista || 'tres_quartos')) || VISTAS[0];
    const E = est.engine, T = E.THREE;
    const { mapa, obj } = o.peca ? cenaPeca(o.peca.kind, o.peca.tipo, o.peca.campos, !!vista.pessoa) : cenaDe(tipo, o.modelo, !!vista.pessoa, o.campos); if (obj) obj._vitrine377 = true;   /* [377ª] foto: grupo de insetos aparece juntinho, sem espalhar */
    E.setScene(mapa);
    const box = o.peca ? caixaPeca(E, obj, o.peca.kind) : caixaDoObjeto(E, obj);
    if (vista.pessoa) { box.expandByPoint(new T.Vector3(-(Math.max(obj.largura || 0.6, 0.6) / 2 + 1.1), 1.8, 0.8)); }
    const centro = box.getCenter(new T.Vector3()), tam = box.getSize(new T.Vector3());
    /* topo: enquadra só a pegada (L × P), não a altura — senão uma torre vira um pontinho */
    const raio = vista.id === 'topo' ? Math.max(0.05, Math.hypot(tam.x, tam.z) / 2) : Math.max(0.05, tam.length() / 2);
    if (vista.id === 'topo') centro.y = box.max.y;
    const cam = E.camera3, fov = 32;
    cam.fov = fov; cam.aspect = est.w / est.h; cam.near = Math.max(0.01, raio * 0.02); cam.far = Math.max(200, raio * 60);
    cam.updateProjectionMatrix();
    const vd = o.dir || vista.dir, dir = new T.Vector3(vd[0], vd[1], vd[2]).normalize();   /* [252ª] o.dir: direção própria da câmera */
    const dist = raio / Math.sin((fov * Math.PI / 180) / 2) * 1.08;
    cam.position.copy(centro).addScaledVector(dir, dist);
    if (cam.position.y < 0.05) cam.position.y = 0.05;
    cam.lookAt(centro);
    /* sem neblina no estúdio: objetos grandes (prédios, ferrovias) ficariam esbranquiçados com a câmera longe */
    if (E.scene.fog) { E.scene.fog.near = 1e6; E.scene.fog.far = 1e7; }
    /* [224ª] congelamento: a montagem (setScene) e o desenho ficam em tarefas separadas, e os shaders são compilados de forma assíncrona
       (KHR_parallel_shader_compile, quando a placa oferece) antes do desenho — antes tudo era um bloco só de vários segundos nos prédios. */
    await new Promise((r) => setTimeout(r, 0));
    try { if (E.renderer && E.renderer.compileAsync) await Promise.race([E.renderer.compileAsync(E.scene, cam), new Promise((r) => setTimeout(r, o.limiteCompilarMs || 4000))]);   /* [314ª] ícones: limite menor */ } catch (e) { /* desenha assim mesmo */ }
    if (!E.renderer) return null;   /* estúdio descartado enquanto compilava */
    const apagar376 = o.acender ? o.acender(E, { x: centro.x, y0: box.min.y, z: centro.z }, raio, dir) : null;   /* [376ª] luz de vela das miniaturas da Galeria */
    try { E._presentFrame(); } finally { if (apagar376) apagar376(); }
    let url = null;
    try { url = est.canvas.toDataURL('image/jpeg', 0.88); } catch (e) { url = null; }
    return url;
  }

  /** Uma imagem avulsa (cria e descarta um estúdio só para ela). */
  async function renderizar(tipo, opts) {
    const o = opts || {};
    const est = await criarEstudio(o.w || 480, o.h || 320);
    try { return await foto(est, tipo, o); } finally { est.dispose(); }
  }

  /* ─────────────────────────── janela ─────────────────────────── */
  /* [314ª] aceita texto solto (alguns tipos, como a TV de tubo, têm "faz" como texto — a janela quebrava) */
  const lista = (arr) => '<ul style="margin:4px 0 8px;padding-left:18px">' + (Array.isArray(arr) ? arr : arr ? [arr] : []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const caixaImg = (id, legenda, w, h) => `<figure style="margin:0;display:flex;flex-direction:column;gap:4px">
      <div class="objdocs-img" data-img="${esc(id)}" style="width:${w}px;max-width:100%;aspect-ratio:3/2;border-radius:8px;background:rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--text-dim);overflow:hidden">renderizando…</div>
      <figcaption style="font-size:11.5px;color:var(--text-dim);text-align:center">${esc(legenda)}</figcaption></figure>`;

  /** [285ª] "Na Documentação da Medida, os renders da seção '🎨 Representação 2D (planta baixa)' devem ser conforme aparecem na planta baixa":
   *  para a Medida e o Traço guia (que não têm 3D nem ícone de catálogo), as imagens são desenhadas pelo MESMO código da planta baixa
   *  (MapView._drawMedidasTracos2D) num canvas à parte, com um mapa de exemplo (as três bandeiras da Trena; traços cruzados em 90° com o
   *  símbolo de ângulo reto) e o fundo escuro com a grade de pontos da planta. */
  function render2DPlanta(tipo) {
    const MV = window.MapView; if (!MV || typeof MV._drawMedidasTracos2D !== 'function') return null;
    const W = 560, H = 230, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#0b0e13'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.16)'; for (let x = 10; x < W; x += 20) for (let y = 10; y < H; y += 20) g.fillRect(x, y, 1.5, 1.5);
    const z = 110, view = { cx: 0, cy: 0, zoom: z, rot: 0 };
    const R = { ctx: g, canvas: cv, view, dpr: 1, worldToScreen: (x, y) => ({ x: W / 2 + (x - view.cx) * z, y: H / 2 + (y - view.cy) * z }), screenToWorld: (sx, sy) => ({ x: (sx - W / 2) / z + view.cx, y: (sy - H / 2) / z + view.cy }), passoZoomMax: () => 0.01, isAtMaxZoom: () => false };
    const mapa = tipo === 'medida2d'
      ? { id: 'doc', layers: [], walls: [], tracos2d: [], medidas2d: [{ id: 'd1', x1: -2.1, y1: -0.62, x2: 2.1, y2: -0.62, passo: 0.01 }, { id: 'd2', x1: -2.1, y1: 0.05, x2: 2.1, y2: 0.05, passo: 0.01, bandeira: 'estimada', estimada: true }, { id: 'd3', x1: -2.1, y1: 0.72, x2: 2.1, y2: 0.72, passo: 0.01, bandeira: 'referencia' }] }
      : { id: 'doc', layers: [], walls: [], medidas2d: [], tracos2d: [{ id: 't1', x1: -2.2, y1: 0.35, x2: 2.2, y2: 0.35 }, { id: 't2', x1: 0.6, y1: -0.85, x2: 0.6, y2: 0.95, perp285: { x: 0.6, y: 0.35, aRef: 0, aNova: Math.PI / 2, refMid: { x: 0, y: 0.35 } } }] };
    const fake = Object.create(MV); Object.assign(fake, { _map: mapa, _renderer: R, _toolSelection: new Set(), _hoverEl: null, _medida2dDraft: null, _traco2dDraft: null, _mouseScreen: null, _ptool: null, _mode: null, _perpSnapInfo: null, _medidaVertexCarry: null, _medidaVertexHover: null, _selectedWallId: null, _pp284: null, _pp284h: null });
    try { MV._drawMedidasTracos2D.call(fake); } catch (e) { console.warn('[ObjDocs] render 2D', e); return null; }
    if (tipo === 'medida2d') { g.font = '600 11px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'left'; [['🟡 em loco', -0.62], ['🔴 estimada', 0.05], ['🟣 referência', 0.72]].forEach(([t2, y]) => g.fillText(t2, 8, R.worldToScreen(0, y).y - 12)); }
    try { return cv.toDataURL('image/png'); } catch (e) { return null; }
  }
  function html(tipo) {
    const d = dados(tipo), t = d.textos, svg = svg2D(tipo);
    const cat = window.ObjCategorias ? ObjCategorias.deChave(tipo) : null;
    const secTexto = [
      t.peca ? `<p style="margin:4px 0"><b>Peça:</b> ${esc(t.peca)}</p>` : '',
      `<h4 style="margin:12px 0 4px">📖 O que é</h4><p style="margin:0">${esc(t.r || '')}</p>`,
      t.u ? `<h4 style="margin:12px 0 4px">🛠️ Como usar</h4><p style="margin:0">${esc(t.u)}</p>` : '',
      t.f ? `<h4 style="margin:12px 0 4px">🏗️ Como foi feito</h4><p style="margin:0">${esc(t.f)}</p>` : '',   /* [245ª] seção própria (ex.: arranha-céu de objeto único) */
      t.faz ? `<h4 style="margin:12px 0 4px">⚙️ O que faz</h4>${lista(t.faz)}` : '',
      t.pode ? `<h4 style="margin:12px 0 4px">🧩 O que pode fazer</h4>${lista(t.pode)}` : '',
      t.teclas ? `<h4 style="margin:12px 0 4px">⌨️ Teclas e cliques</h4>${lista(t.teclas)}` : '',
      t.m ? `<h4 style="margin:12px 0 4px">📏 Medidas e referências de mercado</h4><p style="margin:0">${esc(t.m)}</p>` : '',
      t.ex ? `<h4 style="margin:12px 0 4px">⚠️ Por que medir certo — exemplos reais</h4>${lista(t.ex)}` : '',   /* [284ª] */
      t.imgs ? `<h4 style="margin:12px 0 4px">🖼️ Como aparece</h4>` + t.imgs.map((im) => `<figure style="margin:0 0 10px"><img src="${esc(im.src)}" alt="${esc(im.leg || '')}" loading="lazy" style="max-width:100%;border-radius:8px;border:1px solid var(--border,#3a4250)"><figcaption style="font-size:11.5px;color:var(--text-dim)">${esc(im.leg || '')}</figcaption></figure>`).join('') : '',   /* [289ª] imagens (renders) da documentação */
      t.fontes ? `<h4 style="margin:12px 0 4px">🔗 Fontes</h4>${lista(t.fontes)}` : '',
    ].join('');
    const vistas = VISTAS.map((v) => caixaImg('v:' + v.id, v.nome, 230, 153)).join('');
    const mods = d.modelos.length ? `<h4 style="margin:16px 0 6px">🗂️ Modelos (${d.modelos.length})</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">
        ${d.modelos.map((m) => `<div style="border:1px solid var(--border);border-radius:8px;padding:6px">
          ${caixaImg('m:' + m.id, '', 160, 107).replace('<figcaption style="font-size:11.5px;color:var(--text-dim);text-align:center"></figcaption>', '')}
          <div style="font-size:12px;font-weight:600;margin-top:4px">${esc(m.rotulo)}${m.padrao ? ' <span style="font-weight:400;color:var(--text-dim)">(padrão)</span>' : ''}</div>
          <div style="font-size:11.5px;color:var(--text-dim)">${cm(m.w)} × ${cm(m.d)} × ${cm(m.h)}${m.y0 ? ' · a ' + cm(m.y0) + ' do chão' : ''}</div>
        </div>`).join('')}
      </div>` : '';
    const fich = '<table style="width:100%;border-collapse:collapse;font-size:12.5px">' + d.fichas.map((f) => `<tr><td style="padding:4px 8px 4px 0;vertical-align:top;white-space:nowrap;color:var(--text-dim)">${esc(f[0])}</td><td style="padding:4px 0">${esc(f[1])}</td></tr>`).join('') + '</table>';
    return `<div class="modal-sheet objdocs-sheet" style="max-width:900px;max-height:90vh;overflow:auto">
      <div class="handle"></div>
      <div style="position:sticky;top:-16px;z-index:2;background:var(--bg-elev);margin:-16px -16px 0;padding:16px 16px 8px;display:flex;align-items:center;gap:10px">
        <span style="width:34px;height:34px;flex:none;display:inline-flex">${svg}</span>
        <h3 style="margin:0;flex:1">📘 ${esc(d.nome)} <span style="font-weight:400;font-size:12px;color:var(--text-dim)">— documentação</span></h3>
        ${cat ? `<span style="font-size:11.5px;padding:2px 8px;border-radius:10px;background:${esc(cat.cor)}33;border:1px solid ${esc(cat.cor)}">${esc(cat.icone + ' ' + cat.label)}</span>` : ''}
        <button type="button" class="icon-btn sm" id="objdocs-fechar-topo" title="Fechar" style="flex:none">✕</button>
      </div>
      <div style="line-height:1.5;font-size:13px">
        ${secTexto}
        ${t.sem3D ? '' : `<h4 style="margin:16px 0 6px">🎥 Renderizações (geradas agora, no estúdio 3D — chão quadriculado de 30 cm)</h4>
        <div style="display:flex;flex-wrap:wrap;gap:10px">${vistas}</div>`}
        ${mods}
        <h4 style="margin:16px 0 6px">🎨 Representação 2D (planta baixa)</h4>
        ${(() => { const u = (tipo === 'medida2d' || tipo === 'traco2d') ? render2DPlanta(tipo) : null; return u ? '<figure style="margin:0 0 8px"><img src="' + u + '" alt="Como aparece na planta baixa" style="max-width:100%;border-radius:8px;border:1px solid var(--border,#3a4250)"><figcaption style="font-size:11.5px;color:var(--text-dim)">Desenhado pelo mesmo código da planta baixa (cores, setas, rótulo e marcações).</figcaption></figure>' : ''; })()}
        <div style="display:${(tipo === 'medida2d' || tipo === 'traco2d') ? 'none' : 'flex'};gap:14px;align-items:center;flex-wrap:wrap">
          <div style="width:96px;height:96px;border-radius:8px;background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box">${svg || '—'}</div>
          <div style="width:40px;height:40px;border-radius:6px;background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;padding:4px;box-sizing:border-box">${svg}</div>
          <div style="flex:1;min-width:200px;font-size:12px;color:var(--text-dim)">É o ícone desenhado na planta baixa e no catálogo. Para trocá-lo, use "🎨 Representação 2D" na lista de modelos.</div>
        </div>
        <h4 style="margin:16px 0 6px">🧾 Dados técnicos</h4>
        ${fich}
      </div>
      <div style="display:flex;gap:10px;margin-top:14px"><button type="button" class="btn" id="objdocs-fechar" style="flex:1">Fechar</button></div>
    </div>`;
  }

  /* ───────────── [375ª D] a documentação DESTE elemento ─────────────
     Pedido: "Na janela de propriedades do objeto, ao se acessar a documentação, também deve ser sobre aquele tipo de objeto, tanto as
     renderizações, quanto os ícones no 2D e demias informações dequele tipo de objeto. Há informações que são gerais para o objeto, essas
     permanecem." — causa: o botão só passava a chave geral ('porta'), e a janela fotografava o objeto simples do catálogo. Agora recebe o
     elemento (inst = { kind: 'porta'|'janela'|'object', ref }) e fotografa uma cópia dele, com tipo, modelo, medidas, cores e texturas. */
  const FORA_COPIA = /^(id|x|y|angulo|aberta|anguloAbertura|paredeId|wallId|layerId|layer|grupo|grupoId|criadoEm|atualizadoEm|historico|foto|fotos|assado|fusaoId|visibility|elevacao|piso|scripts?|_.*)$/;
  function copiaDe(ref) { const o = {}; Object.keys(ref).forEach((k) => { if (FORA_COPIA.test(k) || typeof ref[k] === 'function') return; try { o[k] = ref[k] && typeof ref[k] === 'object' ? JSON.parse(JSON.stringify(ref[k])) : ref[k]; } catch (e) { /* referência circular: fica de fora */ } }); return o; }
  function doElemento(inst, tipo) {
    if (!inst || !inst.ref) return null; const r = inst.ref, k = inst.kind, D = window.ObjDet && ObjDet.REG[tipo], TT = k === 'porta' ? window.DOOR_TYPES : k === 'janela' ? window.WINDOW_TYPES : null, def = TT && TT[r.tipo];
    const rot = def ? def.label : D && D.modelos[r.modelo || D.padrao] ? D.modelos[r.modelo || D.padrao].rotulo || r.modelo : '', campos = copiaDe(r);
    const op = TT ? { peca: { kind: k, tipo: r.tipo || 'padrao', campos } } : { modelo: r.modelo || undefined, campos }; if (!TT && /^piso$|^teto/.test(tipo)) { campos.largura = Math.min(+r.largura || 3, 3); campos.profundidade = Math.min(+r.profundidade || 3, 3); }
    const F = [], cor = r.colorRGB || r.cor; if (rot) F.push([k === 'object' ? 'Modelo' : 'Tipo', rot]);
    const w = +r.largura || (+r.raio || 0) * 2, d = +r.profundidade || +r.espessura || (def && def.preset && +def.preset.espessura) || 0; F.push([(k === 'object' ? 'Medidas deste objeto' : 'Medidas desta ' + k) + (d ? ' (L × P × A)' : ' (L × A)'), [w, d, +r.altura || 0].filter((x) => x > 0).map(cm).join(' × ') || '—']);
    if (k === 'janela' && +r.alturaPeitoril >= 0) F.push(['Peitoril', cm(+r.alturaPeitoril)]); if (k === 'object' && +r.elevacao) F.push(['Elevação', cm(+r.elevacao)]);
    if (def && def.material) F.push(['Material / forma de abrir', String(def.material)]); if (cor) F.push(['Cor escolhida', typeof cor === 'string' ? cor : Array.isArray(cor) ? 'rgb(' + cor.join(', ') + ')' : JSON.stringify(cor)]);
    if (r.padrao && window.PisoCustom && PisoCustom.PADROES && PisoCustom.PADROES[r.padrao]) F.push(['Desenho de referência', PisoCustom.PADROES[r.padrao]]);
    return { inst, op, rot, nome: r.nome || '', F, peca: !!TT };
  }
  /** o elemento como está na planta baixa agora (o desenho de verdade, com o que há em volta) */
  function planta375(E) {
    const I = window.Imprimir367, mv = window.MapView, r = E.inst.ref; if (!I || !I.desenhar || !mv || !mv._map || !mv._renderer || !mv._renderer.mapData || !(r.x != null)) return null;
    const L = ['objects', 'portas', 'janelas'].some((k) => (mv._map[k] || []).some((x) => x.id === r.id)); if (!L) return null;
    const m = Math.max(+r.largura || 0, +r.profundidade || 0, (+r.raio || 0) * 2, 0.4) * 0.8 + 0.25;
    try { const s = I.desenhar({ caixa: { minX: r.x - m * 1.5, maxX: r.x + m * 1.5, minY: r.y - m, maxY: r.y + m }, fundo: true, largMax: 660 }); return s.cv.toDataURL('image/png'); } catch (e) { return null; }
  }
  function aplicarElemento(modal, tipo, E) {
    const esc2 = esc, sheet = modal.querySelector('.objdocs-sheet'), h3 = sheet.querySelector('h3');
    if (h3) h3.innerHTML = '📘 ' + esc2(E.nome || rotulo(tipo)) + ' <span style="font-weight:400;font-size:12px;color:var(--text-dim)">— documentação dest' + (E.peca ? 'a' : 'e') + ' ' + (E.peca ? E.inst.kind : 'objeto') + (E.rot ? ': ' + esc2(E.rot) : '') + '</span>';
    const b = document.createElement('div'); b.className = 'objdocs-este375'; b.style.cssText = 'margin:8px 0 10px;padding:8px 12px;border-radius:10px;border:1px solid rgba(250,204,21,.45);background:rgba(250,204,21,.07)';
    b.innerHTML = '<b>🎯 ' + (E.peca ? 'Desta ' + E.inst.kind : 'Deste objeto') + '</b> <span style="font-size:12px;opacity:.75">— renders, desenho 2D, malha e estas linhas são do elemento que você abriu; os textos abaixo valem para todos do mesmo tipo.</span><table style="font-size:12.5px;border-collapse:collapse;margin-top:4px">' + E.F.map((f) => '<tr><td style="padding:2px 10px 2px 0;opacity:.75;white-space:nowrap;vertical-align:top">' + esc2(f[0]) + '</td><td style="padding:2px 0">' + esc2(f[1]) + '</td></tr>').join('') + '</table>';
    h3.parentElement.insertAdjacentElement('afterend', b);
    const h2d = [...sheet.querySelectorAll('h4')].find((x) => /Representação 2D/.test(x.textContent)), u = planta375(E);
    if (h2d && u) h2d.insertAdjacentHTML('afterend', '<figure data-planta375 style="margin:0 0 10px"><img src="' + u + '" alt="Na planta baixa" style="max-width:min(100%,440px);border-radius:8px;border:1px solid var(--border,#3a4250)"><figcaption style="font-size:11.5px;color:var(--text-dim)">Est' + (E.peca ? 'a ' + E.inst.kind : 'e objeto') + ' na planta baixa agora. Abaixo, o ícone geral do catálogo.</figcaption></figure>');
    if (E.peca) { const TT = E.inst.kind === 'porta' ? DOOR_TYPES : WINDOW_TYPES, n = Object.keys(TT).length, tb = [...sheet.querySelectorAll('td')].find((x) => x.textContent === 'Chave interna'); if (tb) tb.closest('tr').insertAdjacentHTML('beforebegin', '<tr><td style="padding:4px 8px 4px 0;color:var(--text-dim)">Tipos existentes</td><td style="padding:4px 0">' + n + ' (campo "Tipo" das propriedades)</td></tr>'); [...sheet.querySelectorAll('td')].forEach((x) => { if (/^(Medidas padrão|Forma base)/.test(x.textContent)) x.textContent += ' — do ícone simples do catálogo'; }); }
  }

  let _aberta = null;
  function abrir(tipo, inst) {
    fechar();
    const modal = document.createElement('div');
    modal.id = 'objdocs-modal'; modal.className = 'modal-backdrop'; modal.style.zIndex = '10003';
    modal.dataset.tipo = tipo;
    modal.innerHTML = html(tipo);
    document.body.appendChild(modal);
    /* [314ª] modo estudo/documentação interativa registrado pelo tipo (TV e monitor de tubo, rádio, cinematógrafo…): window.ObjDocsEstudos[tipo] =
       [{ rotulo, titulo, abrir() }] — botões no alto da documentação */
    try {
      const es = window.ObjDocsEstudos && window.ObjDocsEstudos[tipo];
      if (es && es.length) {
        const bar = document.createElement('div'); bar.className = 'objdocs-estudos';
        bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0 10px;padding:8px 10px;border-radius:10px;border:1px solid rgba(56,189,248,.45);background:rgba(56,189,248,.10)';
        bar.innerHTML = '<b style="font-size:13px">🔬 Modo estudo</b><span style="font-size:12px;opacity:.8;flex:1 1 200px">explicação interativa do funcionamento, em câmera lenta</span>';
        es.forEach((x) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = x.rotulo; b.title = x.titulo || x.rotulo; b.onclick = () => { try { x.abrir(); } catch (er) { console.warn('[ObjDocs] estudo', er); } }; bar.appendChild(b); });
        const sheet = modal.querySelector('.objdocs-sheet'), h = sheet && sheet.querySelector('h3, h2');
        if (h && h.parentElement) h.parentElement.insertAdjacentElement('afterend', bar); else if (sheet) sheet.insertBefore(bar, sheet.firstChild);
      }
    } catch (e) { /* ignora */ }
    const sess = { modal, vivo: true, est: null, feitas: 0, elem: doElemento(inst, tipo) };
    if (sess.elem) { try { aplicarElemento(modal, tipo, sess.elem); } catch (e) { console.warn('[375ª] documentação do elemento', e); } }
    _aberta = sess;
    modal.querySelector('#objdocs-fechar-topo').onclick = fechar;
    modal.querySelector('#objdocs-fechar').onclick = fechar;
    modal.addEventListener('pointerdown', (e) => { if (e.target === modal) fechar(); });
    sess.pronto = renderizarTodas(sess, tipo);
    return modal;
  }
  function fechar() {
    const s = _aberta; if (!s) return;
    s.vivo = false; _aberta = null;
    s.modal.remove();
    if (s.est && !s.ocupado) { s.est.dispose(); s.est = null; }
  }

  /* [365ª] "ao acessar a documentação do objeto, deve ter uma seção informando a quantidade de número de faces, arestas e vértices daquele tipo
     de objeto [...] assim como aparece na janela de apresentação" — contada na cena da 1ª foto (modelo padrão, sem a pessoa de escala), com a
     mesma conta da Apresentação (MalhaContagem350: faces como no Blender, arestas sem diagonais, vértices sem repetição) */
  function malha365(sess, tipo) {
    const E = sess.est && sess.est.engine, MC = window.MalhaContagem350; if (!E || !E._group || !MC) return;
    const ehPessoa = (n) => { let p = false; n.traverse((x) => { const pk = x.userData && x.userData.pick; if (pk && pk.ref && pk.ref.tipo === 'pedestre') p = true; }); return p; };
    const temPick = (n) => { let ok = false; n.traverse((x) => { if (!ok && x.userData && x.userData.pick && /^(object|porta|janela|wall)$/.test(x.userData.pick.type)) ok = true; }); return ok; };
    const nos = []; E._group.children.forEach((n) => { const pk = n.userData && n.userData.pick; if (((n.userData && n.userData.odObjId) || (pk && /^(object|porta|janela)$/.test(pk.type)) || temPick(n)) && !ehPessoa(n)) nos.push(n); });
    if (!nos.length) return;
    const soma = nos.reduce((acc, n) => { const c = MC.contar(n); Object.keys(c).forEach((kk) => { acc[kk] = (acc[kk] || 0) + (+c[kk] || 0); }); return acc; }, { malhas: 0, vertices: 0, arestas: 0, faces: 0, triangulos: 0 });
    if (!soma.triangulos) return; sess.malha365 = true;
    const def = window.ObjDet && ObjDet.REG[tipo], mid = def && def.padrao, rot = sess.elem ? '' : def && def.modelos[mid] && def.modelos[mid].rotulo;
    const box = document.createElement('div'); box.className = 'objdocs-malha365';
    box.style.cssText = 'margin:6px 0 10px;padding:6px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(148,163,184,.08);font-size:12.5px';
    box.title = 'Contagem como no Blender: faces = polígonos (triângulos coplanares vizinhos juntos), arestas sem as diagonais internas, vértices sem repetição; triângulos = o que a placa de vídeo desenha';
    box.innerHTML = '<b>📐 Malha</b> <span>' + MC.linha(soma) + '</span>' + (sess.elem ? '<div style="opacity:.7;font-size:11.5px">Contada na montagem deste elemento' + (sess.elem.rot ? ' (' + String(sess.elem.rot).replace(/[<>&]/g, '') + ')' : '') + '</div>' : rot ? '<div style="opacity:.7;font-size:11.5px">Modelo padrão: ' + String(rot).replace(/[<>&]/g, '') + (def && Object.keys(def.modelos).length > 1 ? ' (os outros modelos têm contas próprias — veja na Apresentação)' : '') + '</div>' : '');
    const sheet = sess.modal.querySelector('.objdocs-sheet'), est = sess.modal.querySelector('.objdocs-estudos'), h = sheet && sheet.querySelector('h3, h2');
    if (est) est.insertAdjacentElement('afterend', box); else if (h && h.parentElement) h.parentElement.insertAdjacentElement('afterend', box); else if (sheet) sheet.insertBefore(box, sheet.firstChild);
  }
  async function renderizarTodas(sess, tipo) {
    const alvos = Array.from(sess.modal.querySelectorAll('.objdocs-img'));
    const falha = (msg) => alvos.forEach((a) => { if (!a.querySelector('img')) a.textContent = msg; });
    try { sess.est = await criarEstudio(480, 320); } catch (e) { falha('3D indisponível'); return 0; }
    for (const el of alvos) {
      if (!sess.vivo) break;
      const [k, v] = el.dataset.img.split(':');
      sess.ocupado = true;
      let url = null;
      try { url = await foto(sess.est, tipo, k === 'v' ? Object.assign({ vista: v }, sess.elem ? sess.elem.op : null) : { modelo: v, vista: 'tres_quartos' }); } catch (e) { console.warn('[ObjDocs] render', tipo, v, e); url = null; }
      sess.ocupado = false;
      if (!sess.vivo) break;
      /* [369ª lote 8] "Na Documentação faltam os renders Frente, Lado, Topo, Escala humana e o do modelo": o "senão" (sem imagem) estava
         preso ao teste da contagem de malha (365ª) — depois da 1ª foto, TODAS as outras imagens prontas eram trocadas por "sem imagem 3D" */
      if (url) { el.innerHTML = `<img alt="Renderização 3D" src="${url}" style="width:100%;height:100%;object-fit:cover">`; sess.feitas++; if (!sess.malha365 && k === 'v') { try { malha365(sess, tipo); } catch (e) { /* ignora */ } } }
      else el.textContent = 'sem imagem 3D';
      await new Promise((r) => setTimeout(r, 0));
    }
    if (sess.est) { sess.est.dispose(); sess.est = null; }
    return sess.feitas;
  }

  window.ObjDocs = { fichaElemento: (inst, tipo) => { const E = doElemento(inst, tipo); return E ? E.F : []; }, render2DPlanta, abrir, fechar, dados, textos, fichas, modelos, renderizar, VISTAS, _sessao: () => _aberta, _criarEstudio: criarEstudio, _foto: foto, _cenaDe: cenaDe, _cenaPeca: cenaPeca };   /* [220ª] estúdio reaproveitado pela galeria de modelos */
})();
