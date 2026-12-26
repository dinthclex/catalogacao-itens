/* js/janelas-folhas-moveis.js — [333ª] JANELAS: folhas que abrem e fecham (cada uma por si), Bandeira, Grade e Cor funcionando, molduras
 * de madeira que cobrem a parede, tipos novos e medidas padronizadas (window.JanelasFolhas333).
 *
 * Pedidos (verbatim, 332ª):
 *   • "Sobre o objeto janela [...] as janelas que podem ser abertas devem abrir e fechar. As janelas com mais de uma folha, cada folha deve
 *     poder se mover independente (ex.: janela de 2 folhas em 2 trilhos; janela de 3 folhas, duas em um trilho e uma em outro). As opções
 *     'Grade', 'Bandeira' e 'Aberta' devem funcionar. O campo 'Cor' deve ter efeito."
 *   • "Faça uma janela de madeira como a 'Madeira – dois vidros fixos com haste central', porém com um vidro só. Padronize as opções das
 *     janelas e coloque as medidas nas que estão faltando."
 *   • "A 'Madeira – 1 janela de vidro fixo' e a 'Madeira – 2 janelas lado a lado' devem ter 63 cm de altura. A de 2 janelas tem a haste
 *     central mais detalhada (foto). As molduras das duas devem cobrir a parede. Deve ter mais controle sobre as molduras (medidas, forma,
 *     cor/material)."
 *   • "Uma janela nova como a da foto 'janela com duas bandeiras.jpg'."
 *
 * O QUE FAZ
 *   1. Tipos e rótulos: "Alumínio branco — 2 bandeiras maxim-ar + vidro grande" (medidas ESTIMADAS pela foto, editáveis) e "Madeira — 1 vidro
 *      fixo, moldura de 3 relevos" (a Janela 1 sem a haste); os tipos de medidas livres dizem com que medida começam; "Madeira — 1 janela" passa
 *      a 107 × 63 cm (as já colocadas com 62,8 cm passam a 63 cm).
 *   2. Folhas móveis no 3D. Cada folha é um grupo próprio com o eixo no lugar certo e anda sozinha até o alvo (animação):
 *        correr  — 2 folhas em 2 trilhos (Padrão, Vidro de correr, Correr 2 folhas de catálogo); 3 folhas em 2 trilhos (Alumínio correr 3:
 *                  a da esquerda no trilho de fora; a do meio e a da direita no de dentro — a da direita só corre até onde a do meio deixou);
 *        basculante — gira no eixo do meio da altura (Madeira com abas); a folha esquerda da Alumínio basculante gira no eixo de cima;
 *        abrir para fora — 2 folhas com dobradiças nas laterais (Vidro que abre para fora);
 *        bandeira maxim-ar — eixo em cima, a borda de baixo vai para fora (Bandeira ligada, e as 2 da janela nova).
 *      Lado de fora = −z local (o mesmo das janelas maxim-ar). Estado: el.folhas333 = [0…1 por folha] (alvo); "Aberta" = todas abertas.
 *      Abrir/fechar: E ou duplo clique na folha (a folha mirada; no marco = todas) e, na janela de propriedades, um controle por folha.
 *   3. Bandeira (tipos de medidas livres): faixa de cima (28% da altura, entre 25 e 50 cm) com travessa e folha maxim-ar.
 *   4. Grade de proteção (todos os tipos): barras verticais a cada 12 cm (padrão), travessas a cada 30 cm, quadro de barra chata e 4
 *      chumbadores na parede; lado de fora (padrão) ou de dentro; se as folhas abrem para o lado da grade, ela é afastada (grade "caixote",
 *      com as laterais) para as folhas não baterem nela. Campos: lado, espaçamento, cor.
 *   5. Cor: a cor do marco/folhas (também na de correr de catálogo, que ignorava o campo).
 *   6. Madeira 1 e 2 janelas: batente forrando o vão, caixilho com o vidro e MOLDURA nas duas faces cobrindo a parede em volta do vão
 *      (el.moldura333: largura, espessura, quanto cobre a parede, perfil reto/arredondado/chanfrado, acabamento e cor próprios); na de 2
 *      janelas a haste do meio são DUAS peças (uma de cada janela, como na foto), com o sulco entre elas, e largura editável.
 * JavaScript global puro; sem dependências; funciona em file:///.
 */
(function () {
  'use strict';
  const NOVOS = {
    /* [363ª D] "Sobre o objeto Janela, deve ter janelas como as com partes verticais que abrem empurrando para cima e fecham empurrando para baixo" —
     * GUILHOTINA: 2 folhas em 2 trilhos verticais; a de baixo (trilho de dentro) sobe por trás da de cima; a de cima (trilho de fora) desce. */
    /* [365ª] tipo LOWPOLY ('Janela (que abre, fecha e em vidro)'): marco + 2 folhas de abrir com vidro, só caixas e planos (~200 triângulos) */
    lowpoly365: { label: 'Lowpoly — 2 folhas de abrir com vidro (~200 triângulos; medidas livres, começa com 120 × 120 cm)', color: '#bfe3ff', frameColor: '#e8ecf2', material: 'externa', preset: { largura: 1.2, altura: 1.2 } },
    guilhotina363: { label: 'Guilhotina — 2 folhas que sobem e descem em trilhos verticais (medidas livres; começa com 100 × 140 cm)', color: '#bfe3ff', frameColor: '#f1efe9', material: 'aba', preset: { largura: 1.0, altura: 1.4 } },
    aluminio_2bandeiras: { label: 'Alumínio branco — 2 bandeiras maxim-ar em cima + vidro grande embaixo (190 × 180 cm, a 100 cm do chão — medidas estimadas)', color: '#bfe3ff', frameColor: '#eceff1', material: 'aba', detalhe: 'bandeiras2', preset: { largura: 1.9, altura: 1.8, alturaPeitoril: 1.0 } },
    madeira_1vidro_relevos: { label: 'Madeira — 1 vidro fixo (sem haste), moldura de 3 relevos (235,5 × 118 cm, a 101,5 cm do chão)', color: '#bfe3ff', frameColor: '#7a3f20', material: 'aba', detalhe: 'madeira3relevos1', preset: { largura: 2.355, altura: 1.18, alturaPeitoril: 1.015 } },
  };
  const ROTULOS = {
    padrao: 'Padrão — vidro de correr, 2 folhas em 2 trilhos (medidas livres; começa com 120 × 120 cm)',
    madeira_aba: 'Madeira — basculante, 2 folhas (medidas livres; começa com 120 × 120 cm)',
    vidro_correr: 'Vidro de correr — 2 folhas em 2 trilhos (medidas livres; começa com 120 × 120 cm)',
    vidro_externa: 'Vidro de abrir para fora — 2 folhas com dobradiças nas laterais (medidas livres; começa com 120 × 120 cm)',
    correr_2folhas: 'Vidro de correr — 2 folhas, catálogo (204,5 × 108 cm, a 92 cm do chão)',
    madeira_1vidro: 'Madeira — 1 janela de vidro fixo (107 × 63 cm, moldura 4,3 cm)',
  };
  /** tipos desenhados aqui (esquadria paramétrica): o que fica embaixo e se aceita a Bandeira */
  const GEN = {
    padrao: { baixo: 'correr', quadro: 'aluminio' }, vidro_correr: { baixo: 'correr', quadro: 'aluminio' },
    madeira_aba: { baixo: 'basculante', quadro: 'madeira' }, vidro_externa: { baixo: 'abrir', quadro: 'aluminio' },
    aluminio_2bandeiras: { baixo: null, quadro: 'aluminio', bandeiras: 2 },
    guilhotina363: { baixo: 'guilhotina', quadro: 'madeira' },
    lowpoly365: { baixo: 'abrir', quadro: 'aluminio', lowpoly: true },
  };
  const MOLDURADAS = { madeira_1vidro: 1, madeira_2vidros: 2 };
  /** tipos de outros construtores cujas folhas são separadas depois de montadas (montadas fechadas) */
  const SEPARAR = { correr_2folhas: 1, aluminio_basculante: 1, aluminio_correr3: 1 };
  const MAXIMAR = { maximar_1: 1, maximar_2: 1, aluminio_maximar: 1 };   /* abrem pelo próprio módulo (manivela / alavanca) */

  function registrarTipos() {
    const W = window.WINDOW_TYPES; if (!W) return false; if (W.__t333) return true;
    Object.keys(ROTULOS).forEach((k) => { if (W[k]) W[k].label = ROTULOS[k]; });
    if (W.madeira_1vidro) W.madeira_1vidro.preset = { largura: 1.07, altura: 0.63 };
    /* os novos entram logo depois dos parentes (a ordem da lista do Tipo) */
    const ent = Object.entries(W).filter(([k]) => !NOVOS[k]), out = [];
    ent.forEach(([k, v]) => { out.push([k, v]); if (k === 'madeira_3relevos') out.push(['madeira_1vidro_relevos', NOVOS.madeira_1vidro_relevos]); if (k === 'aluminio_correr3') out.push(['aluminio_2bandeiras', NOVOS.aluminio_2bandeiras]); });
    Object.keys(NOVOS).forEach((k) => { if (!out.some(([kk]) => kk === k)) out.push([k, NOVOS[k]]); });
    Object.keys(W).forEach((k) => delete W[k]); out.forEach(([k, v]) => { W[k] = v; });
    Object.defineProperty(W, '__t333', { value: true, enumerable: false });
    return true;
  }

  /* ─────────── utilitários ─────────── */
  const hexNum = (h, d) => { if (typeof h === 'number') return h; const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? parseInt(m[1], 16) : d; };
  const rgbNum = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
  const corEsquadria = (el) => el.colorRGB ? rgbNum(el.colorRGB) : hexNum(((window.WINDOW_TYPES || {})[el.tipo] || {}).frameColor, 0xe8ecf2);
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function texMadeira(T) {
    if (texMadeira._t) return texMadeira._t;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#d9c3a8'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 46; i++) { const x = Math.random() * 64, w = 0.6 + Math.random() * 2.2, a = 0.08 + Math.random() * 0.22; g.strokeStyle = 'rgba(70,40,18,' + a + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x + Math.sin(y / 37 + i) * 2.2, y); g.stroke(); }
    for (let i = 0; i < 3; i++) { const cx = Math.random() * 64, cy = Math.random() * 256; g.strokeStyle = 'rgba(60,32,14,.25)'; for (let r = 2; r < 9; r += 2) { g.beginPath(); g.ellipse(cx, cy, r * 0.6, r * 1.8, 0, 0, Math.PI * 2); g.stroke(); } }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; texMadeira._t = t; return t;
  }
  function materialDe(T, wf, cor, acab) {
    if (wf) return new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true });
    if (acab === 'aluminio') return new T.MeshStandardMaterial({ color: cor, roughness: 0.45, metalness: 0.45 });
    if (acab === 'pintura_fosca') return new T.MeshLambertMaterial({ color: cor });
    if (acab === 'pintura_brilhante') return new T.MeshPhongMaterial({ color: cor, shininess: 70, specular: 0x333333 });
    const m = acab === 'madeira_natural' ? new T.MeshLambertMaterial({ color: cor, map: texMadeira(T) }) : new T.MeshPhongMaterial({ color: cor, map: texMadeira(T), shininess: 28, specular: 0x2a2018 });   /* madeira envernizada (padrão) */
    return m;
  }
  function posBase(engine, el, mapData, pdPeitoril) {
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8);
    const baseY = (el.alturaPeitoril != null ? +el.alturaPeitoril : pdPeitoril) + pisoY + (+el.elevacaoBase || 0);
    const esp = Math.max(0.05, (parede && +parede.espessura) || 0.15);
    return { pos, baseY, esp, rotY: window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0) };
  }
  function registrarPick(engine, el, raiz, W, H, baseY, pos) {
    const rotY = raiz.rotation.y, half = { x: W / 2, y: H / 2, z: 0.08 }, posPick = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pick = { id: el.id, type: 'janela', ref: el, pos: posPick, center: posPick, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pick);
    raiz.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    return pick;
  }

  /* ─────────── estado das folhas ─────────── */
  const alvo = (el, i) => (el.aberta ? 1 : cl(num(el.folhas333 && el.folhas333[i], 0), 0, 1));
  /** os outros objetos de dados da mesma janela (mapa do 2D, do 3D e do motor) */
  function copias(id) {
    const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const j = m && (m.janelas || []).find((x) => x && x.id === id); if (j) out.add(j); });
    return [...out];
  }
  function definirFolha(id, n, i, f) {
    copias(id).forEach((j) => { const arr = Array.from({ length: n }, (_, k) => alvo(j, k)); if (i == null) arr.fill(f); else arr[i] = f; j.folhas333 = arr.map((v) => +v.toFixed(3)); j.aberta = false; j.anguloAbertura = null; });
  }

  /* ─────────── runtime (por motor) ─────────── */
  function rtDe(engine) { if (!engine._jf333) { engine._jf333 = new Map(); engine._jf333F = new Map(); } return engine._jf333; }
  function pose(fo, f) {
    fo.f = f;
    if (fo.modo === 'correr') fo.grupo.position.x = fo.x0 + fo.sinal * fo.max * f;
    else if (fo.modo === 'giroX') fo.grupo.rotation.x = fo.sinal * fo.max * f;
    else if (fo.modo === 'giroY') fo.grupo.rotation.y = fo.ry0 + fo.sinal * fo.max * f;
    else if (fo.modo === 'subir') fo.grupo.position.y = fo.y0 + fo.sinal * fo.max * f;   /* [363ª D] guilhotina */
    if (fo.mec) { try { fo.mec.atualizar(fo.sinal * fo.max * f); } catch (e) { /* ignora */ } }   /* [335ª] alavanca + haste + braço acompanham a folha */
  }
  /** folhas no mesmo trilho: a de trás só anda até onde a da frente deixou (deslocamento ≤ o da outra + folga inicial) */
  function aplicarTravas(r) { r.folhas.forEach((fo) => { if (fo.trava == null) return; const o = r.folhas[fo.trava]; if (!o) return; const lim = (o.f * o.max + fo.folga0) / fo.max; if (fo.f > lim) pose(fo, Math.max(0, lim)); }); }
  function registrarRuntime(engine, el, raiz, folhas) {
    if (!folhas.length) return;
    folhas.forEach((fo, i) => { fo.grupo.userData.folha333 = { id: el.id, i, nome: fo.nome }; fo.grupo.traverse((m) => { if (m.isMesh) m.userData.folha333 = fo.grupo.userData.folha333; }); });
    const ant = !engine._estudio3d && engine._jf333F && engine._jf333F.get(el.id), r = { el, raiz, folhas };   /* [334ª] no estúdio a folha nasce no estado pedido */
    folhas.forEach((fo, i) => pose(fo, ant && ant[i] != null ? ant[i] : fo.alvo377 ? fo.alvo377() : alvo(el, i)));
    aplicarTravas(r); rtDe(engine); engine._jf333F.set(el.id, folhas.map((fo) => fo.f));
    rtDe(engine).set(el.id, r);
  }
  function animar(engine, dt) {
    const RT = engine._jf333; if (!RT || !RT.size) return;
    const passo = 0.9 * Math.max(0, Math.min(0.1, dt || 0.016));
    RT.forEach((r, id) => {
      if (!r.raiz.parent) { RT.delete(id); return; }
      let mexeu = false;
      r.folhas.forEach((fo, i) => { const a = fo.alvo377 ? fo.alvo377() : alvo(r.el, i), d = a - fo.f; if (Math.abs(d) < 1e-4 || (fo.espera377 && fo.espera377(d))) return; pose(fo, fo.f + Math.sign(d) * Math.min(Math.abs(d), passo * (fo.vel377 || 1))); mexeu = true; });   /* [377ª] espera377: a folha espera a tranca (e a tranca, a folha); vel377: ritmo próprio */
      if (mexeu) { aplicarTravas(r); engine._jf333F.set(id, r.folhas.map((fo) => fo.f)); }
    });
  }

  /* ─────────── peças ─────────── */
  function fabrica(engine, T, mat) {
    const caixa = (pai, w, h, d, x, y, z, m) => { const c = new T.Mesh(new T.BoxGeometry(Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d)), m || mat); c.position.set(x, y, z); pai.add(c); return c; };
    const anel = (pai, w, h, d, b, x, y, z, m) => { caixa(pai, w, b, d, x, y + h / 2 - b / 2, z, m); caixa(pai, w, b, d, x, y - h / 2 + b / 2, z, m); caixa(pai, b, h - 2 * b, d, x - w / 2 + b / 2, y, z, m); caixa(pai, b, h - 2 * b, d, x + w / 2 - b / 2, y, z, m); };
    const vidro = (pai, w, h, x, y, z) => { const g = engine._buildGlassPane(Math.max(0.02, w), Math.max(0.02, h)); g.position.set(x, y, z); pai.add(g); return g; };
    return { caixa, anel, vidro };
  }
  /** folha (caixilho + vidro) dentro de um grupo; (ox, oy) = centro da folha em relação ao eixo do grupo */
  function folha(F, grupo, w, h, d, fb, ox, oy, oz, puxador, matP) {
    F.anel(grupo, w, h, d, fb, ox, oy, oz); F.vidro(grupo, w - 2 * fb, h - 2 * fb, ox, oy, oz);
    if (puxador) F.caixa(grupo, 0.012, Math.min(0.14, h * 0.3), 0.018, ox + puxador * (w / 2 - fb / 2), oy, oz + d / 2 + 0.009, matP);
  }

  /* ─────────── esquadria paramétrica (tipos de medidas livres + 2 bandeiras) ─────────── */
  function construirEsquadria(engine, el, mapData) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', cfg = GEN[el.tipo];
    const { pos, baseY, esp, rotY } = posBase(engine, el, mapData, 1);
    const W = Math.max(0.3, +el.largura || 1.2), H = Math.max(0.3, +el.altura || 1.2);
    const madeira = cfg.quadro === 'madeira', mat = materialDe(T, wf, corEsquadria(el), madeira ? 'madeira_envernizada' : 'aluminio');
    const matP = wf ? mat : new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.85 });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const F = fabrica(engine, T, mat), b = madeira ? 0.05 : 0.04, d = madeira ? Math.min(esp, 0.1) : Math.min(esp, 0.06), wi = W - 2 * b;
    F.anel(raiz, W, H, d, b, 0, H / 2, 0);
    const folhas = [];
    const nBand = cfg.bandeiras || (el.bandeira ? 1 : 0), tr = 0.035;
    const hB = cfg.bandeiras ? H * 0.29 : cl(H * 0.28, 0.25, 0.5);
    const yTopoBaixo = nBand ? H - b - hB - tr : H - b, y0 = b, hBaixo = yTopoBaixo - y0;
    if (nBand) {
      F.caixa(raiz, wi, tr, d, 0, yTopoBaixo + tr / 2, 0);   /* travessa */
      /* [337ª] "Deve ser possível definir se o eixo de rotação da bandeira/janela fica no meio ou em cima." — el.eixoBandeira337: 'topo' (padrão, maxim-ar:
       *  a borda de baixo vai para fora) | 'meio' (pivotante: gira no meio da altura, a de cima entra e a de baixo sai) */
      const meio337 = el.eixoBandeira337 === 'meio';
      const mont = 0.03, wb = nBand === 2 ? (wi - mont) / 2 : wi, hb = hB - 0.006, yEixo = meio337 ? H - b - hB / 2 : H - b - 0.003;
      if (nBand === 2) F.caixa(raiz, mont, hB, d, 0, H - b - hB / 2, 0);
      for (let k = 0; k < nBand; k++) {
        const cx = nBand === 2 ? (k === 0 ? -1 : 1) * (mont / 2 + wb / 2) : 0, g = new T.Group(); g.position.set(cx, yEixo, meio337 ? 0 : -d / 2 + 0.016); raiz.add(g);
        const oyF = meio337 ? 0 : -hb / 2, yBaixoF = meio337 ? -hb / 2 : -hb;   /* centro e borda de baixo da folha em relação ao eixo */
        folha(F, g, wb - 0.006, hb, 0.026, 0.035, 0, oyF, 0, 0, matP);
        F.caixa(g, 0.06, 0.014, 0.02, 0, yBaixoF + 0.03, 0.025, matP);   /* fecho de alavanca no lado de dentro */
        if (meio337) [-1, 1].forEach((sx) => F.caixa(g, 0.012, 0.03, 0.03, sx * ((wb - 0.006) / 2 - 0.004), 0, 0, matP));   /* [337ª] pinos do eixo no meio */
        const fo335 = { grupo: g, modo: 'giroX', sinal: 1, max: 35 * Math.PI / 180, nome: (nBand === 2 ? 'Bandeira ' + (k === 0 ? 'esquerda' : 'direita') : 'Bandeira') + (meio337 ? ' (eixo no meio)' : ''), saida: meio337 ? { fora: (hb / 2) * Math.sin(35 * Math.PI / 180), dentro: (hb / 2) * Math.sin(35 * Math.PI / 180) } : { fora: hb * Math.sin(35 * Math.PI / 180), dentro: 0 } };
        /* [335ª] "Para cada bandeira que pode ser aberto/fechado, deve ser possível definir o lado da bandeira que a alavanca vai ficar. No caso da
           janela 'Alumínio branco -- 2 bandeiras' [...] se colocar no lado de dentro, acabará ficando no meio do vidro." + "para cada bandeira,
           deve ter uma alavanca posicionada em cada lateral no meio do vidro grande embaixo. Cada alavanca movimenta a bandeira do seu lado." —
           na de 2 bandeiras cada alavanca fica na lateral de FORA (a da esquerda na esquerda, a da direita na direita); na de 1 bandeira, o lado
           é escolhido (el.ladoAlavanca335: 'esquerda' | 'direita'); a alavanca fica no meio da altura da parte de baixo e a haste sobe rente ao
           marco até o braço que empurra a bandeira (JanelasBascula335.mecanismo — sem deslizar: tudo calculado a partir do ângulo da folha) */
        if (window.JanelasBascula335) { try { const lado = nBand === 2 ? (k === 0 ? -1 : 1) : (el.ladoAlavanca335 === 'direita' ? 1 : -1), xs = nBand === 2 ? lado * (wi / 2 - 0.012) : lado * (wi / 2 - 0.012);
          fo335.mec = JanelasBascula335.mecanismo(engine, raiz, { xLado: xs, ladoX: lado, yEixo, zEixo: meio337 ? 0 : -d / 2 + 0.016, alturaFolha: meio337 ? hb / 2 : hb, xFolha: cx + lado * (wb / 2 - 0.03), zTrilho: d / 2 + 0.012, yAlavanca: y0 + Math.max(0.3, (yTopoBaixo - y0) / 2), max: 35 * Math.PI / 180, cor: corEsquadria(el), wf: engine.mode === 'wireframe' }); } catch (e) { console.warn('[Bascula 335]', e); } }
        folhas.push(fo335);
      }
    }
    const baixo = cfg.baixo || (el.baixo333 === 'correr' ? 'correr' : 'fixo'), yc = y0 + hBaixo / 2;
    if (baixo === 'correr') {
      const zr = 0.014, wl = wi / 2 + 0.02, fb = 0.035, dl = 0.024, curso = wi - wl;
      [-zr, zr].forEach((z) => { F.caixa(raiz, wi, 0.01, 0.006, 0, y0 + 0.005, z); F.caixa(raiz, wi, 0.01, 0.006, 0, yTopoBaixo - 0.005, z); });   /* trilhos */
      [[-1, -zr], [1, zr]].forEach(([s, z], k) => {
        const x0 = s * (wi / 2 - wl / 2), g = new T.Group(); g.position.set(x0, yc, z); raiz.add(g);
        folha(F, g, wl, hBaixo - 0.012, dl, fb, 0, 0, 0, -s, matP);
        folhas.push({ grupo: g, modo: 'correr', x0, sinal: -s, max: curso, nome: 'Folha ' + (k === 0 ? 'esquerda (trilho de fora)' : 'direita (trilho de dentro)'), saida: { fora: 0, dentro: 0 } });
      });
    } else if (baixo === 'basculante') {
      const mont = 0.03, wl = (wi - mont) / 2, max = 55 * Math.PI / 180;
      F.caixa(raiz, mont, hBaixo, d, 0, yc, 0);
      [-1, 1].forEach((s, k) => {
        const g = new T.Group(); g.position.set(s * (mont / 2 + wl / 2), yc, 0); raiz.add(g);
        folha(F, g, wl - 0.006, hBaixo - 0.006, 0.03, 0.04, 0, 0, 0, 0, matP);
        [-1, 1].forEach((sx) => F.caixa(g, 0.012, 0.03, 0.03, sx * (wl / 2 - 0.004), 0, 0, matP));   /* pinos do eixo */
        folhas.push({ grupo: g, modo: 'giroX', sinal: 1, max, nome: 'Folha ' + (k === 0 ? 'esquerda' : 'direita') + ' (basculante)', saida: { fora: (hBaixo / 2) * Math.sin(max), dentro: (hBaixo / 2) * Math.sin(max) } });
      });
    } else if (baixo === 'abrir') {
      const wl = wi / 2 - 0.002, max = 85 * Math.PI / 180;
      [-1, 1].forEach((s, k) => {
        const g = new T.Group(); g.position.set(s * wi / 2, yc, -d / 2 + 0.015); raiz.add(g);
        folha(F, g, wl, hBaixo - 0.008, 0.026, 0.04, -s * wl / 2, 0, 0, s, matP);
        if (!cfg.lowpoly) [hBaixo * 0.35, -hBaixo * 0.35].forEach((yy) => F.caixa(g, 0.012, 0.06, 0.03, 0, yy, 0, matP));   /* dobradiças (o lowpoly não tem) */
        folhas.push({ grupo: g, modo: 'giroY', ry0: 0, sinal: s < 0 ? 1 : -1, max, nome: 'Folha ' + (k === 0 ? 'esquerda' : 'direita') + ' (abre para fora)', saida: { fora: wl, dentro: 0 } });
      });
    } else if (baixo === 'guilhotina') {
      /* [363ª D] guilhotina: 2 trilhos verticais (baguetes nas laterais), folha de cima no trilho de FORA e de baixo no de DENTRO, cada uma com
       * metade da altura + 4 cm de traspasse no encontro (o "meeting rail", onde fica o fecho). Abrir = a de baixo sobe até atrás da de cima; a de
       * cima pode descer até atrás da de baixo. Contrapeso: no lugar dele, cada folha fica onde foi deixada. */
      const zr = Math.min(d / 2 - 0.006, 0.018), hl = hBaixo / 2 + 0.02, curso = hBaixo - hl, fb = 0.045, dl = 0.026;
      [-1, 1].forEach((sx) => [-zr * 2, 0, zr * 2].forEach((z) => F.caixa(raiz, 0.01, hBaixo, 0.006, sx * (wi / 2 - 0.005), yc, z)));   /* baguetes: 3 por lado = 2 canais */
      const gCima = new T.Group(); gCima.position.set(0, y0 + hBaixo - hl / 2, -zr); raiz.add(gCima);
      folha(F, gCima, wi - 0.024, hl - 0.004, dl, fb, 0, 0, 0, 0, matP);
      const gBaixo = new T.Group(); gBaixo.position.set(0, y0 + hl / 2, zr); raiz.add(gBaixo);
      folha(F, gBaixo, wi - 0.024, hl - 0.004, dl, fb, 0, 0, 0, 0, matP);
      F.caixa(gBaixo, 0.07, 0.016, 0.022, 0, hl / 2 - 0.03, dl / 2 + 0.011, matP);                        /* fecho no encontro */
      [-1, 1].forEach((sx) => F.caixa(gBaixo, 0.05, 0.012, 0.03, sx * (wi * 0.3), -hl / 2 + fb / 2, dl / 2 + 0.015, matP));   /* puxadores de dedo embaixo */
      folhas.push({ grupo: gBaixo, modo: 'subir', y0: gBaixo.position.y, sinal: 1, max: curso, nome: 'Folha de baixo (sobe)', saida: { fora: 0, dentro: 0 } });
      folhas.push({ grupo: gCima, modo: 'subir', y0: gCima.position.y, sinal: -1, max: curso, nome: 'Folha de cima (desce)', saida: { fora: 0, dentro: 0 } });
    } else {   /* vidro fixo com baguete */
      F.anel(raiz, wi, hBaixo, 0.02, 0.015, 0, yc, 0); F.vidro(raiz, wi - 0.03, hBaixo - 0.03, 0, yc, 0);
    }
    if (el.grade) grade(engine, el, raiz, W, H, esp, folhas);
    engine._group.add(raiz);
    raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    registrarPick(engine, el, raiz, W, H, baseY, pos);
    registrarRuntime(engine, el, raiz, folhas);
    return raiz;
  }

  /* ─────────── madeira: 1 e 2 janelas com moldura que cobre a parede ─────────── */
  const MOLD_PADRAO = { madeira_1vidro: { largura: 0.043, espessura: 0.012 }, madeira_2vidros: { largura: 0.045, espessura: 0.015 } };
  function cfgMoldura(el) {
    const p = MOLD_PADRAO[el.tipo] || MOLD_PADRAO.madeira_2vidros, m = el.moldura333 || {};
    const largura = cl(num(m.largura, p.largura), 0.01, 0.3);
    return { largura, espessura: cl(num(m.espessura, p.espessura), 0.004, 0.08), cobre: cl(num(m.cobre, largura - 0.01), 0, largura), perfil: m.perfil || 'arredondada', acabamento: m.acabamento || 'madeira_envernizada', cor: m.cor || null, haste: cl(num(m.haste, 0.05), 0.02, 0.2), sulco: m.sulco !== false };
  }
  /** tábua de perfil (reto, arredondado ou chanfrado) com comprimento L ao longo de `eixo` ('x' ou 'y'); a seção tem largura b (no sentido
   *  `dirB`, +1/−1 no outro eixo do plano da parede) e espessura e (saindo da parede no sentido sz); cantos moldados do lado indicado */
  function tabua(T, mat, L, b, e, perfil, cantos) {
    const sh = new T.Shape(), r = perfil === 'reta' ? 0 : Math.min(e * 0.9, b * 0.45), c0 = cantos !== 'externo', c1 = cantos !== 'interno';
    sh.moveTo(0, 0); sh.lineTo(b, 0);
    if (r && c1) { if (perfil === 'chanfrada') sh.lineTo(b, e - r), sh.lineTo(b - r, e); else { sh.lineTo(b, e - r); sh.quadraticCurveTo(b, e, b - r, e); } } else sh.lineTo(b, e);
    if (r && c0) { if (perfil === 'chanfrada') sh.lineTo(r, e), sh.lineTo(0, e - r); else { sh.lineTo(r, e); sh.quadraticCurveTo(0, e, 0, e - r); } } else sh.lineTo(0, e);
    sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -L / 2);
    return new T.Mesh(g, mat);
  }
  /** põe a tábua: u (largura) ao longo de ux, v (espessura) ao longo de vz (z), comprimento ao longo do eixo restante */
  function porTabua(T, pai, m, longo, ux, sz, x, y, z) {
    /* geometria: u = x local, v = y local, comprimento = z local → mundo da raiz */
    const U = new T.Vector3(longo === 'y' ? ux : 0, longo === 'x' ? ux : 0, 0), V = new T.Vector3(0, 0, sz), Wv = new T.Vector3(longo === 'x' ? 1 : 0, longo === 'y' ? 1 : 0, 0);
    const M = new T.Matrix4().makeBasis(U, V, Wv); m.geometry.applyMatrix4(M); m.geometry.computeVertexNormals(); if (m.material && M.determinant() < 0) { m.material = m.material.clone(); m.material.side = T.DoubleSide; }
    m.position.set(x, y, z); pai.add(m); return m;
  }
  function construirMoldurada(engine, el, mapData) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', n = MOLDURADAS[el.tipo];
    const { pos, baseY, esp, rotY } = posBase(engine, el, mapData, 1);
    const W = Math.max(0.2, +el.largura || (n === 2 ? 2.346 : 1.07)), H = Math.max(0.2, +el.altura || 0.63);
    const c = cfgMoldura(el), corE = corEsquadria(el), matE = materialDe(T, wf, corE, 'madeira_envernizada');
    const matM = materialDe(T, wf, c.cor ? hexNum(c.cor, corE) : corE, c.acabamento);
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const F = fabrica(engine, T, matE), ej = 0.02, hp = n === 2 ? c.haste : 0;
    /* batente forrando o vão (4 tábuas da espessura da parede) */
    F.caixa(raiz, W, ej, esp, 0, H - ej / 2, 0); F.caixa(raiz, W, ej, esp, 0, ej / 2, 0);
    F.caixa(raiz, ej, H - 2 * ej, esp, -W / 2 + ej / 2, H / 2, 0); F.caixa(raiz, ej, H - 2 * ej, esp, W / 2 - ej / 2, H / 2, 0);
    const vaoW = n === 2 ? (W - 2 * ej - hp) / 2 : W - 2 * ej, vaoH = H - 2 * ej;
    if (n === 2) {   /* haste do meio: duas peças (uma de cada janela), o sulco entre elas */
      const s = c.sulco ? 0.004 : 0, wh = (hp - s) / 2;
      [-1, 1].forEach((sx) => F.caixa(raiz, wh, vaoH, esp, sx * (s / 2 + wh / 2), H / 2, 0));
    }
    for (let i = 0; i < n; i++) {   /* caixilho com o vidro, um pouco à frente do meio da parede */
      const cx = n === 2 ? (i === 0 ? -1 : 1) * (hp / 2 + vaoW / 2) : 0, zc = Math.min(esp / 2 - 0.03, 0.02);
      F.anel(raiz, vaoW, vaoH, 0.035, 0.035, cx, H / 2, zc); F.vidro(raiz, vaoW - 0.07, vaoH - 0.07, cx, H / 2, zc);
      F.anel(raiz, vaoW - 0.07, vaoH - 0.07, 0.012, 0.012, cx, H / 2, zc + 0.012);   /* baguete do vidro */
    }
    /* moldura nas duas faces: a borda de dentro entra (largura − cobre) no vão, a de fora cobre `cobre` da parede */
    const b = c.largura, e = c.espessura, ent = b - c.cobre;
    [-1, 1].forEach((sz) => {
      const z = sz * esp / 2;
      const xL = -W / 2 + ent, xR = W / 2 - ent, yB = ent, yT = H - ent;   /* bordas de dentro da moldura */
      /* em cima e embaixo (do lado de fora da borda, comprimento total por cima das laterais) */
      porTabua(T, raiz, tabua(T, matM, (xR - xL) + 2 * b, b, e, c.perfil, 'externo'), 'x', 1, sz, 0, yT, z);
      porTabua(T, raiz, tabua(T, matM, (xR - xL) + 2 * b, b, e, c.perfil, 'externo'), 'x', -1, sz, 0, yB, z);
      /* laterais (entre a de cima e a de baixo) */
      porTabua(T, raiz, tabua(T, matM, yT - yB, b, e, c.perfil, 'externo'), 'y', -1, sz, xL, H / 2, z);
      porTabua(T, raiz, tabua(T, matM, yT - yB, b, e, c.perfil, 'externo'), 'y', 1, sz, xR, H / 2, z);
      if (n === 2) {   /* no meio: duas tiras arredondadas (uma de cada janela) com o sulco */
        const s = c.sulco ? 0.004 : 0, bt = hp / 2 - s / 2 + 0.008;
        porTabua(T, raiz, tabua(T, matM, yT - yB, bt, e, c.perfil, 'ambos'), 'y', -1, sz, -s / 2, H / 2, z);
        porTabua(T, raiz, tabua(T, matM, yT - yB, bt, e, c.perfil, 'ambos'), 'y', 1, sz, s / 2, H / 2, z);
      }
    });
    if (el.grade) grade(engine, el, raiz, W, H, esp, []);
    engine._group.add(raiz);
    raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    registrarPick(engine, el, raiz, W + 2 * c.cobre, H + 2 * c.cobre, baseY, pos);
    return raiz;
  }

  /* ─────────── separar as folhas dos construtores de catálogo (montados fechados) ─────────── */
  function specSeparar(el) {
    const W = +el.largura || 1.2, H = +el.altura || 1.2;
    if (el.tipo === 'correr_2folhas') {
      const ox = 1.985 / 2 - 1.12 / 2, curso = 1.985 - 0.03 - 1.12;
      return [{ nome: 'Folha esquerda (trilho de fora)', x0: -ox - 0.56, x1: -ox + 0.56, z: -0.02, modo: 'correr', sinal: 1, max: curso }, { nome: 'Folha direita (trilho de dentro)', x0: ox - 0.56, x1: ox + 0.56, z: 0.02, modo: 'correr', sinal: -1, max: curso }];
    }
    if (el.tipo === 'aluminio_basculante') {
      const b = 0.03, mont = 0.035, wi = W - 2 * b, wl = (wi - mont) * 0.52;
      return [{ nome: 'Folha esquerda (basculante, eixo em cima)', x0: -W / 2 + b, x1: -W / 2 + b + wl, z: 0, modo: 'giroX', pivo: 'topo', sinal: 1, max: 35 * Math.PI / 180 }];
    }
    if (el.tipo === 'aluminio_correr3') {
      const b = 0.0125, wi = W - 2 * b, k = wi / 3.385, zIn = 0.026 / 2 + 0.008, xR = W / 2 - b;
      const wd = 0.923 * k, wm = 1.231 * k, we = 1.231 * k;
      return [
        { nome: 'Folha da esquerda (trilho de fora)', x0: -W / 2 + b, x1: -W / 2 + b + we, z: -zIn, modo: 'correr', sinal: 1, max: wi - we },
        { nome: 'Folha do meio (trilho de dentro)', x0: xR - wd - wm, x1: xR - wd, z: zIn, modo: 'correr', sinal: -1, max: we },
        { nome: 'Folha da direita (trilho de dentro)', x0: xR - wd, x1: xR, z: zIn, modo: 'correr', sinal: -1, max: wm, trava: 1, folga0: 0 },
      ];
    }
    return [];
  }
  function separarFolhas(engine, el, mapData, novos) {
    const T = engine.THREE, specs = specSeparar(el); if (!specs.length) return;
    const { pos, esp } = posBase(engine, el, mapData, 1);
    const raiz = new T.Group(); raiz.position.set(pos.x, 0, pos.y); raiz.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id }; raiz.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(raiz.matrixWorld).invert(), M = new T.Matrix4();
    const caixaLocal = (m) => { if (!m.isMesh || !m.geometry) return null; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); return m.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); };
    const tol = 0.0025, folhas = [], usados = new Set();
    specs.forEach((sp) => {
      const membros = [], uni = new T.Box3();
      novos.forEach((m) => { if (usados.has(m)) return; const bb = caixaLocal(m); if (!bb) return; const cz = (bb.min.z + bb.max.z) / 2; if (Math.abs(cz - sp.z) > 0.004) return; if (bb.min.x < sp.x0 - tol || bb.max.x > sp.x1 + tol) return; membros.push(m); uni.union(bb); });
      if (!membros.length) return;
      const g = new T.Group(); let x0 = 0;
      if (sp.modo === 'correr') g.position.set(0, 0, 0);
      else g.position.set((uni.min.x + uni.max.x) / 2, sp.pivo === 'topo' ? uni.max.y : (uni.min.y + uni.max.y) / 2, (uni.min.z + uni.max.z) / 2);
      raiz.add(g); g.updateMatrixWorld(true);
      membros.forEach((m) => { usados.add(m); g.attach(m); });
      folhas.push({ grupo: g, modo: sp.modo, x0, sinal: sp.sinal, max: sp.max, nome: sp.nome, trava: sp.trava, folga0: sp.folga0 || 0, saida: { fora: sp.modo === 'giroX' ? (uni.max.y - uni.min.y) * Math.sin(sp.max) : 0, dentro: 0 } });
    });
    registrarRuntime(engine, el, raiz, folhas);
    return { raiz, folhas, esp };
  }

  /* ─────────── grade de proteção ─────────── */
  function cfgGrade(el, folhas) {
    const g = el.grade333 || {}, abreFora = folhas.some((f) => f.saida && f.saida.fora > 0.05);
    /* [363ª D] "a grade de proteção deve ter mais controles [...] espaçamento entre as barras verticais e as hastes horizontais, a distância da grade
     * até a parede [...] Não coloque limites muito justos" — vao 2 cm…1,5 m; vaoH (travessas) 5 cm…3 m (0 = sem travessas); dist 0…1 m da face
     * da parede (vazio = automático: encostada ou afastada o bastante para as folhas); barra Ø 6…50 mm; margem 0…50 cm além do vão. */
    return { lado: g.lado || (el.tipo === 'vidro_externa' ? 'dentro' : 'fora'), vao: cl(num(g.vao, 0.12), 0.02, 1.5), vaoH: g.vaoH === 0 ? 0 : cl(num(g.vaoH, 0.3), 0.05, 3), dist: g.dist == null || g.dist === '' ? null : cl(num(g.dist, 0.025), 0, 1), barra: cl(num(g.barra, 0.012), 0.006, 0.05), margem: cl(num(g.margem, 0.05), 0, 0.5), cor: g.cor || '#2b2f33', abreFora };
  }
  function grade(engine, el, raiz, W, H, esp, folhas, y0) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', c = cfgGrade(el, folhas), sz = c.lado === 'dentro' ? 1 : -1;
    const mat = wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: hexNum(c.cor, 0x2b2f33), roughness: 0.6, metalness: 0.5 });
    const saida = folhas.reduce((m, f) => Math.max(m, (f.saida && (sz < 0 ? f.saida.fora : f.saida.dentro)) || 0), 0);
    const afasta = c.dist != null ? Math.max(0.004, c.dist) : saida > 0.02 ? saida + 0.03 : 0.025, z = sz * (esp / 2 + afasta), mg = c.margem, Wg = W + 2 * mg, Hg = H + 2 * mg, yc = (y0 || 0) + H / 2;
    const G = new T.Group(); raiz.add(G);
    const cx = (w, h, d, x, y, zz) => { const m = new T.Mesh(new T.BoxGeometry(Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d)), mat); m.position.set(x, y, zz); G.add(m); return m; };
    const fb = 0.032, ft = 0.0064, br = c.barra;   /* quadro de barra chata 1¼" × ¼" e barras de ½" (Ø editável) */
    cx(Wg, fb, ft, 0, yc + Hg / 2 - fb / 2, z); cx(Wg, fb, ft, 0, yc - Hg / 2 + fb / 2, z); cx(fb, Hg, ft, -Wg / 2 + fb / 2, yc, z); cx(fb, Hg, ft, Wg / 2 - fb / 2, yc, z);
    const nV = Math.max(1, Math.round((Wg - 2 * fb) / c.vao)), passoV = (Wg - 2 * fb) / nV;
    for (let i = 1; i < nV; i++) cx(br, Hg - 2 * fb, br, -Wg / 2 + fb + i * passoV, yc, z);
    const nH = c.vaoH ? Math.max(1, Math.round((Hg - 2 * fb) / c.vaoH)) : 1, passoH = (Hg - 2 * fb) / nH;
    for (let i = 1; i < nH; i++) cx(Wg - 2 * fb, fb * 0.8, ft, 0, yc - Hg / 2 + fb + i * passoH, z);
    /* chumbadores: grapas de barra chata dobradas, chumbadas 8 cm na parede, nos 4 cantos */
    const dz = Math.abs(z) - esp / 2 + 0.08, zc = sz * (esp / 2 - 0.08 + dz / 2);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sy]) => cx(0.03, 0.006, dz, sx * (Wg / 2 - fb / 2), yc + sy * (Hg / 2 - 0.12), zc));
    if (afasta > 0.03) {   /* grade "caixote": as laterais fecham o espaço até a parede */
      const prof = afasta, zl = sz * (esp / 2 + prof / 2);
      [-1, 1].forEach((s) => { cx(fb, ft, prof, s * (Wg / 2 - fb / 2), yc + Hg / 2 - ft / 2, zl); cx(fb, ft, prof, s * (Wg / 2 - fb / 2), yc - Hg / 2 + ft / 2, zl); for (let k = 1; k < 4; k++) cx(br, br, prof, s * (Wg / 2 - fb / 2), yc - Hg / 2 + k * Hg / 4, zl); });
      [-1, 1].forEach((s) => { for (let k = 1; k < nV; k += 2) cx(br, br, prof, -Wg / 2 + fb + k * passoV, yc + s * (Hg / 2 - ft / 2), zl); });
    }
    return G;
  }
  /** grade nos tipos de outros construtores (catálogo, maxim-ar): raiz própria no lugar da janela */
  function gradeAvulsa(engine, el, mapData, folhas, sep) {
    const T = engine.THREE, tp = (window.WINDOW_TYPES || {})[el.tipo] || {}, pr = tp.preset || {};
    const W = +el.largura || pr.largura || (el.tipo === 'correr_2folhas' ? 2.045 : 1.2), H = +el.altura || pr.altura || (el.tipo === 'correr_2folhas' ? 1.08 : 1.2);
    const pd = el.tipo === 'correr_2folhas' ? 0.92 : (pr.alturaPeitoril != null ? pr.alturaPeitoril : 1);
    const { pos, baseY, esp, rotY } = posBase(engine, el, mapData, pd);
    let raiz = sep && sep.raiz; if (!raiz) { raiz = new T.Group(); raiz.position.set(pos.x, 0, pos.y); raiz.rotation.y = rotY; raiz.userData.abertura331 = { kind: 'janela', id: el.id }; engine._group.add(raiz); }
    const extra = [];
    if (MAXIMAR[el.tipo]) extra.push({ saida: { fora: (el.tipo === 'aluminio_maximar' ? 0.35 : H / 2) * Math.sin(38 * Math.PI / 180), dentro: 0 } });
    const G = grade(engine, el, raiz, W, H, esp, folhas.concat(extra), baseY);
    const pk = engine.pickables.find((p) => p && p.type === 'janela' && p.ref === el);
    if (pk) G.traverse((m) => { if (m.isMesh) { m.userData.pick = pk; engine._pickMeshes.push(m); } });
  }
  /** recolore o metal de quem ignorava o campo Cor (correr 2 folhas de catálogo) */
  function aplicarCor(el, novos) {
    if (!el.colorRGB || el.tipo !== 'correr_2folhas') return; const cor = rgbNum(el.colorRGB), base = hexNum(((window.WINDOW_TYPES || {})[el.tipo] || {}).frameColor, 0xc7ccd4);
    const vistos = new Set(); novos.forEach((n) => n.traverse && n.traverse((m) => { const mt = m.isMesh && m.material; if (!mt || vistos.has(mt) || !mt.color || mt.transparent) return; vistos.add(mt); if (mt.color.getHex() === base) mt.color.setHex(cor); }));
  }

  /* ─────────── [334ª] posição entre as faces da parede ───────────
     "Além do campo 'Posição na parede (m)' (que controla o deslizamento ao longo da parede), deve ter um campo para controlar a outra direção
     (entre as duas faces da parede). Atualmente, fica bem no meio, este deve continuar sendo o padrão. Para uma face deve ser um valor
     positivo e para a outra face deve ser um valor negativo." — el.desvioFaces334 (m): + = para o lado da face A, − = face B, 0 = no meio
     (padrão). Todas as peças da janela (de qualquer construtor) andam juntas; o vão na parede não muda. */
  function desviarEntreFaces(engine, el, mapData, novos) {
    const v = +el.desvioFaces334 || 0; if (!v || !novos || !novos.length) return;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { angulo: el.angulo || 0 }, a = pos.angulo || 0;
    const nx = Math.sin(a) * v, nz = -Math.cos(a) * v;   /* normal da face A no plano do mapa = (uy, −ux) */
    novos.forEach((n) => { n.position.x += nx; n.position.z += nz; });
    const vistos = new Set(); (engine.pickables || []).forEach((p) => { if (!p || p.type !== 'janela' || p.ref !== el) return; [p.pos, p.center].forEach((c) => { if (c && !vistos.has(c)) { vistos.add(c); c.x += nx; c.z += nz; } }); });
  }

  /* ─────────── gancho no motor ─────────── */
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh) return false; if (E.prototype._jf333hook) return true; E.prototype._jf333hook = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0;
      if (this._jf333) this._jf333.delete(el.id);
      if (GEN[el.tipo] || MOLDURADAS[el.tipo]) {
        try { if (GEN[el.tipo]) construirEsquadria(this, el, mapData); else construirMoldurada(this, el, mapData); }
        catch (e) { console.warn('[Janelas 333]', e); return b0.apply(this, arguments); }
        try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        try { desviarEntreFaces(this, el, mapData, g.children.slice(antes)); } catch (e) { /* ignora */ }
        return;
      }
      const sep = !!SEPARAR[el.tipo], ab = el.aberta; if (sep) el.aberta = false;
      let r; try { r = b0.apply(this, arguments); } finally { if (sep) el.aberta = ab; }
      if (!g) return r;
      const novos = g.children.slice(antes);
      try { aplicarCor(el, novos); } catch (e) { /* ignora */ }
      let res = null; if (sep) { try { res = separarFolhas(this, el, mapData, novos); } catch (e) { console.warn('[Janelas 333] folhas', e); } }
      if (el.grade) { try { gradeAvulsa(this, el, mapData, res ? res.folhas : [], res); } catch (e) { console.warn('[Janelas 333] grade', e); } }
      try { desviarEntreFaces(this, el, mapData, g.children.slice(antes)); } catch (e) { /* ignora */ }
      return r;
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0 ? a0.call(this, dt) : undefined; try { animar(this, dt); } catch (e) { /* ignora */ } return r; };
    return true;
  }

  /* ─────────── E / duplo clique na folha ─────────── */
  function instalarInteracao() {
    const I = window.Interacao; if (!I || I._jf333) return !!(I && I._jf333); I._jf333 = true;
    I.registrar({ id: 'janela333', prioridade: 24, alvo(m, view) {
      const pk = m.malha && m.malha.userData.pick, el = pk && pk.type === 'janela' ? pk.ref : null; if (!el || el.tipo === 'veneziana376') return null;   /* [376ª] a veneziana tem as próprias regras (gárgulas, ordem das folhas) */
      const eng = view && view._engine, r = eng && eng._jf333 && eng._jf333.get(el.id); if (!r || !r.folhas.length) return null;
      const fo = m.malha.userData.folha333, n = r.folhas.length;
      if (fo && fo.id === el.id) { const ab = alvo(el, fo.i) > 0.5, tv = r.folhas[fo.i] && r.folhas[fo.i].trava, preso = !ab && tv != null && alvo(el, tv) < 0.05; return { rotulo: (ab ? 'fechar' : 'abrir') + ' — ' + fo.nome + (preso ? ' (no mesmo trilho: só corre até onde a ' + String(r.folhas[tv].nome || '').toLowerCase().replace(/ \(.*$/, '') + ' deixar)' : ''), executar: () => { definirFolha(el.id, n, fo.i, ab ? 0 : 1); salvarMapa(view); } }; }
      const algumaAberta = r.folhas.some((_, i) => alvo(el, i) > 0.5);
      return { rotulo: (algumaAberta ? 'fechar' : 'abrir') + ' a janela (todas as folhas)', executar: () => { definirFolha(el.id, n, null, algumaAberta ? 0 : 1); salvarMapa(view); } };
    } });
    return true;
  }
  function salvarMapa(view) { try { const map = view && view._map; if (window.DB && map) DB.saveMap(map); } catch (e) { /* ignora */ } }

  /* ─────────── janela de propriedades ─────────── */
  function nomesFolhas(j) {
    if (window.Janelas359) { const n = Janelas359.nomes(j); if (n !== undefined) return n; }   /* [359ª] janelas novas (js/janelas-359.js) */
    if (MAXIMAR[j.tipo]) return null;
    if (GEN[j.tipo]) {
      const c = GEN[j.tipo], out = [], nB = c.bandeiras || (j.bandeira ? 1 : 0);
      if (nB === 2) out.push('Bandeira esquerda', 'Bandeira direita'); else if (nB === 1) out.push('Bandeira');
      const bx = c.baixo || (j.baixo333 === 'correr' ? 'correr' : 'fixo');
      if (bx === 'correr') out.push('Folha esquerda (trilho de fora)', 'Folha direita (trilho de dentro)');
      else if (bx === 'basculante') out.push('Folha esquerda (basculante)', 'Folha direita (basculante)');
      else if (bx === 'abrir') out.push('Folha esquerda (abre para fora)', 'Folha direita (abre para fora)');
      else if (bx === 'guilhotina') out.push('Folha de baixo (sobe)', 'Folha de cima (desce)');
      return out;
    }
    if (j.tipo === 'aluminio_basculante' && window.JanelasBascula335) return JanelasBascula335.nomes(j);   /* [335ª] lado escolhido */
    if (SEPARAR[j.tipo]) return specSeparar(j).map((s) => s.nome);
    return [];
  }
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s)) : String(s));
  function htmlSecao(j) {
    const nomes = nomesFolhas(j), cm = (v) => +(v * 100).toFixed(1);
    const espP = (() => { const M = window.MapView, mm = M && M._map, w = mm && j.parentWallId && (mm.walls || []).find((x) => x.id === j.parentWallId); return (w && +w.espessura) || 0.15; })();
    let h = '<label class="map-panel-field" title="Desloca a janela entre as duas faces da parede: 0 = no meio (padrão); valor positivo = para o lado da face A; negativo = para o lado da face B. O vão na parede não muda."><span>Posição entre as faces (cm) <small style="opacity:.7">(+ face A · − face B)</small></span><input type="number" id="jf334-faces" step="0.5" min="' + (-espP * 50).toFixed(1) + '" max="' + (espP * 50).toFixed(1) + '" value="' + (+(((+j.desvioFaces334 || 0) * 100).toFixed(2))) + '"></label>';
    h += '<div class="map-panel-section-title">🪟 Folhas — abrir / fechar no 3D</div>';
    if (nomes === null) h += '<div class="map2d-toolctx-info" style="display:block;margin:2px 0">Esta janela abre pela manivela/alavanca (campos de abertura logo acima) e por E / duplo clique no 3D.</div>';
    else if (!nomes.length) h += '<div class="map2d-toolctx-info" style="display:block;margin:2px 0">Vidro fixo: esta janela não abre.</div>';
    else {
      nomes.forEach((nm, i) => { h += '<label class="map-panel-field" title="0% = fechada · 100% = aberta (anima no Ver em 3D; também com E ou duplo clique na folha)"><span>' + esc(nm) + ' (%)</span><input type="range" class="jf333-f" data-i="' + i + '" min="0" max="100" step="5" value="' + Math.round(alvo(j, i) * 100) + '" style="flex:1"></label>'; });
      h += '<div style="display:flex;gap:4px;margin:2px 0 4px"><button type="button" class="btn secondary sm jf333-todas" data-v="1" style="flex:1">Abrir todas</button><button type="button" class="btn secondary sm jf333-todas" data-v="0" style="flex:1">Fechar todas</button></div>';
    }
    if (j.tipo === 'aluminio_basculante') { const v = j.ladoBasc335 || 'esquerda'; h += '<label class="map-panel-field" title="Qual parte abre (a outra fica fixa, com um só contorno de alumínio)"><span>Parte basculante</span><select id="jf335-lado-basc"><option value="esquerda"' + (v === 'esquerda' ? ' selected' : '') + '>Esquerda (alavanca à esquerda)</option><option value="direita"' + (v === 'direita' ? ' selected' : '') + '>Direita (alavanca à direita)</option><option value="ambas"' + (v === 'ambas' ? ' selected' : '') + '>As duas (uma alavanca de cada lado)</option></select></label>'; }
    if (GEN[j.tipo] && !GEN[j.tipo].bandeiras && j.bandeira) { const v = j.ladoAlavanca335 || 'esquerda'; h += '<label class="map-panel-field" title="Lado da alavanca que abre a bandeira (a haste sobe rente ao marco desse lado)"><span>Alavanca da bandeira</span><select id="jf335-lado-alav"><option value="esquerda"' + (v === 'esquerda' ? ' selected' : '') + '>À esquerda</option><option value="direita"' + (v === 'direita' ? ' selected' : '') + '>À direita</option></select></label>'; }
    if (j.tipo === 'aluminio_2bandeiras' || (GEN[j.tipo] && !GEN[j.tipo].bandeiras && j.bandeira)) { const v = j.eixoBandeira337 === 'meio' ? 'meio' : 'topo'; h += '<label class="map-panel-field" title="Onde fica o eixo em que a bandeira gira: em cima (maxim-ar — a borda de baixo vai para fora) ou no meio da altura (pivotante — a parte de cima entra e a de baixo sai). A alavanca e a haste acompanham."><span>Eixo da bandeira</span><select id="jf337-eixo"><option value="topo"' + (v === 'topo' ? ' selected' : '') + '>Em cima (maxim-ar)</option><option value="meio"' + (v === 'meio' ? ' selected' : '') + '>No meio (pivotante)</option></select></label>'; }
    if (j.tipo === 'aluminio_2bandeiras') h += '<div class="map2d-toolctx-info" style="display:block;margin:2px 0">Cada bandeira tem a sua alavanca na lateral de fora, no meio da altura do vidro grande (no montante do meio ficaria no meio do vidro).</div>';
    if (j.tipo === 'aluminio_2bandeiras') h += '<label class="map-panel-field"><span>Parte de baixo</span><select id="jf333-baixo"><option value="fixo"' + (j.baixo333 !== 'correr' ? ' selected' : '') + '>Vidro fixo</option><option value="correr"' + (j.baixo333 === 'correr' ? ' selected' : '') + '>2 folhas de correr</option></select></label>';
    if (j.grade) {
      const g = cfgGrade(j, []);
      h += '<div class="map-panel-section-title" style="margin-top:6px">🔩 Grade de proteção</div>'
        + '<label class="map-panel-field" title="Fora = do lado −z (o mesmo das folhas que abrem para fora); se as folhas abrem para o lado da grade, ela fica afastada da parede (caixote)"><span>Lado</span><select id="jf333-g-lado"><option value="fora"' + (g.lado === 'fora' ? ' selected' : '') + '>Lado de fora</option><option value="dentro"' + (g.lado === 'dentro' ? ' selected' : '') + '>Lado de dentro</option></select></label>'
        + '<label class="map-panel-field" title="Distância entre as barras verticais (2 a 150 cm)"><span>Espaço entre as barras verticais (cm)</span><input type="number" id="jf333-g-vao" min="2" max="150" step="0.5" value="' + cm(g.vao) + '"></label>'
        + '<label class="map-panel-field" title="Distância entre as hastes horizontais (5 a 300 cm; 0 = sem hastes no meio)"><span>Espaço entre as hastes horizontais (cm, 0 = sem)</span><input type="number" id="jf363-g-vaoh" min="0" max="300" step="0.5" value="' + (g.vaoH ? cm(g.vaoH) : 0) + '"></label>'
        + '<label class="map-panel-field" title="Distância da grade até a face da parede (0 a 100 cm). Vazio = automático (encostada, ou afastada o bastante para as folhas abrirem)"><span>Distância até a parede (cm, vazio = automático)</span><input type="number" id="jf363-g-dist" min="0" max="100" step="0.5" value="' + (g.dist == null ? '' : cm(g.dist)) + '" placeholder="automático"></label>'
        + '<label class="map-panel-field" title="Diâmetro das barras (6 a 50 mm)"><span>Barra (mm)</span><input type="number" id="jf363-g-barra" min="6" max="50" step="1" value="' + Math.round(g.barra * 1000) + '"></label>'
        + '<label class="map-panel-field" title="Quanto a grade passa do vão em cada lado (0 a 50 cm)"><span>Sobra além do vão (cm)</span><input type="number" id="jf363-g-margem" min="0" max="50" step="0.5" value="' + cm(g.margem) + '"></label>'
        + '<label class="map-panel-field"><span>Cor da grade</span><input type="color" id="jf333-g-cor" value="' + esc(g.cor) + '"></label>';
    }
    if (MOLDURADAS[j.tipo]) {
      const c = cfgMoldura(j), corE = '#' + corEsquadria(j).toString(16).padStart(6, '0');
      const op = (v, t, a) => '<option value="' + v + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>';
      h += '<div class="map-panel-section-title" style="margin-top:6px">🪵 Moldura (as duas faces)</div>'
        + '<label class="map-panel-field" title="Largura de cada tábua da moldura"><span>Largura (cm)</span><input type="number" id="jf333-m-larg" min="1" max="30" step="0.1" value="' + cm(c.largura) + '"></label>'
        + '<label class="map-panel-field" title="Quanto a tábua sai da parede"><span>Espessura (cm)</span><input type="number" id="jf333-m-esp" min="0.4" max="8" step="0.1" value="' + cm(c.espessura) + '"></label>'
        + '<label class="map-panel-field" title="Quanto da largura fica por cima da parede, em volta do vão (o resto cobre a junta do batente)"><span>Cobre a parede (cm)</span><input type="number" id="jf333-m-cobre" min="0" max="30" step="0.1" value="' + cm(c.cobre) + '"></label>'
        + '<label class="map-panel-field"><span>Perfil</span><select id="jf333-m-perfil">' + op('reta', 'Reto', c.perfil) + op('arredondada', 'Arredondado', c.perfil) + op('chanfrada', 'Chanfrado', c.perfil) + '</select></label>'
        + '<label class="map-panel-field"><span>Acabamento</span><select id="jf333-m-acab">' + op('madeira_envernizada', 'Madeira envernizada', c.acabamento) + op('madeira_natural', 'Madeira natural (fosca)', c.acabamento) + op('pintura_fosca', 'Pintura fosca', c.acabamento) + op('pintura_brilhante', 'Pintura brilhante', c.acabamento) + '</select></label>'
        + '<label class="map-panel-field" title="Sem cor própria, a moldura usa a Cor da janela"><span>Cor da moldura</span><input type="color" id="jf333-m-cor" value="' + esc(c.cor || corE) + '"></label>'
        + (c.cor ? '<button type="button" class="btn secondary sm" id="jf333-m-cor0" style="margin:2px 0">Moldura com a Cor da janela</button>' : '')
        + (MOLDURADAS[j.tipo] === 2 ? '<label class="map-panel-field" title="As duas peças do meio (uma de cada janela) juntas"><span>Haste do meio (cm)</span><input type="number" id="jf333-m-haste" min="2" max="20" step="0.1" value="' + cm(c.haste) + '"></label>'
          + '<label class="map-panel-field"><span>Sulco entre as duas peças do meio</span><input type="checkbox" id="jf333-m-sulco"' + (c.sulco ? ' checked' : '') + '></label>' : '');
    }
    return h;
  }
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function rodarPainel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      if (!pn._jfObs) { pn._jfObs = new MutationObserver(() => queueMicrotask(rodarPainel)); pn._jfObs.observe(pn, { childList: true }); }   /* janela refeita (troca de Tipo): a seção volta na hora */
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return;
      const assin = [j.tipo, !!j.grade, !!j.bandeira, j.baixo333 || '', (j.moldura333 && j.moldura333.cor) || '', j.ladoBasc335 || '', j.ladoAlavanca335 || '', j.eixoBandeira337 || ''].join('|'), atual = pn.querySelector('.jf333');
      /* Bandeira: só nos tipos de medidas livres */
      const cb = pn.querySelector('#janela-bandeira');
      if (cb && !cb.dataset.jf333) {
        cb.dataset.jf333 = '1'; const ok = !!GEN[j.tipo] && !GEN[j.tipo].bandeiras, lb = cb.closest('label');
        if (j.tipo === 'aluminio_2bandeiras') { cb.checked = true; cb.disabled = true; if (lb) lb.title = 'Este tipo já tem 2 bandeiras maxim-ar.'; }
        else if (!ok) { cb.disabled = true; if (lb) { lb.style.opacity = '.55'; lb.title = 'Este tipo tem medidas e desenho de catálogo: a bandeira só existe nos tipos de medidas livres (Padrão, Vidro de correr, Madeira com abas, Vidro que abre para fora).'; } }
        else if (lb) lb.title = 'Faixa de cima com travessa e uma folha maxim-ar (eixo em cima, abre a parte de baixo para fora).';
        const la = pn.querySelector('#janela-aberta'), lba = la && la.closest('label'); if (lba) lba.title = 'Abre todas as folhas que abrem (no Ver em 3D, com animação). Cada folha também tem o seu controle logo abaixo.';
      }
      if (atual && atual.dataset.assin === assin) return;
      if (atual) atual.remove();
      const box = document.createElement('div'); box.className = 'map-panel-section jf333'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      box.innerHTML = htmlSecao(j);
      const ref = pn.querySelector('#janela-cor'), lr = ref && ref.closest('label');
      if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box);
      ligar(box, pn, j);
    });
  }
  function ligar(box, pn, j) {
    const ctx = contexto(pn);
    const salvar = (patch, label) => { copias(j.id).concat([j]).forEach((x) => Object.assign(x, patch)); try { ctx._saveMap && ctx._saveMap(label || 'Janela'); } catch (e) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true; queueMicrotask(rodarPainel); };
    const nF = () => (nomesFolhas(j) || []).length;
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.querySelectorAll('.jf333-f').forEach((r) => r.addEventListener('input', () => { definirFolha(j.id, nF(), +r.dataset.i, (+r.value || 0) / 100); salvar({}, '🪟 Folha da janela'); const a = pn.querySelector('#janela-aberta'); if (a) a.checked = false; }));
    box.querySelectorAll('.jf333-todas').forEach((bt) => bt.addEventListener('click', () => { const v = +bt.dataset.v; definirFolha(j.id, nF(), null, v); box.querySelectorAll('.jf333-f').forEach((r) => { r.value = v * 100; }); salvar({}, v ? '🪟 Abrir todas as folhas' : '🪟 Fechar todas as folhas'); }));
    const sel = (id, f) => { const e = box.querySelector(id); if (e) e.addEventListener('change', () => f(e)); };
    sel('#jf333-baixo', (e) => salvar({ baixo333: e.value, folhas333: null }, 'Janela: parte de baixo'));
    sel('#jf335-lado-basc', (e) => salvar({ ladoBasc335: e.value, folhas333: null }, '🪟 Parte basculante'));
    sel('#jf335-lado-alav', (e) => salvar({ ladoAlavanca335: e.value }, '🪟 Lado da alavanca'));
    sel('#jf337-eixo', (e) => salvar({ eixoBandeira337: e.value === 'meio' ? 'meio' : null }, '🪟 Eixo da bandeira'));   /* [337ª] */
    sel('#jf334-faces', (e) => { const v = parseFloat(String(e.value).replace(',', '.')); if (!Number.isFinite(v)) return; const mx = Math.abs(+e.min || 30); const c = Math.max(-mx, Math.min(mx, v)); e.value = c; salvar({ desvioFaces334: c ? +(c / 100).toFixed(4) : null }, '🪟 Posição entre as faces'); });
    const g = (patch) => salvar({ grade333: Object.assign({}, j.grade333 || {}, patch) }, '🔩 Grade da janela');
    sel('#jf333-g-lado', (e) => g({ lado: e.value })); sel('#jf333-g-vao', (e) => { const v = parseFloat(String(e.value).replace(',', '.')); if (Number.isFinite(v)) g({ vao: cl(v, 2, 150) / 100 }); });
    const nG = (id, fn) => sel(id, (e) => { const t = String(e.value).trim(); if (t === '' && id === '#jf363-g-dist') { g({ dist: null }); return; } const v = parseFloat(t.replace(',', '.')); if (Number.isFinite(v)) g(fn(v)); });   /* [363ª D] */
    nG('#jf363-g-vaoh', (v) => ({ vaoH: v <= 0 ? 0 : cl(v, 5, 300) / 100 })); nG('#jf363-g-dist', (v) => ({ dist: cl(v, 0, 100) / 100 })); nG('#jf363-g-barra', (v) => ({ barra: cl(v, 6, 50) / 1000 })); nG('#jf363-g-margem', (v) => ({ margem: cl(v, 0, 50) / 100 })); sel('#jf333-g-cor', (e) => g({ cor: e.value }));
    const m = (patch) => salvar({ moldura333: Object.assign({}, j.moldura333 || {}, patch) }, '🪵 Moldura da janela');
    const cmF = (id, k, a, b) => sel(id, (e) => { const v = parseFloat(String(e.value).replace(',', '.')); if (Number.isFinite(v)) m({ [k]: cl(v, a, b) / 100 }); });
    cmF('#jf333-m-larg', 'largura', 1, 30); cmF('#jf333-m-esp', 'espessura', 0.4, 8); cmF('#jf333-m-cobre', 'cobre', 0, 30); cmF('#jf333-m-haste', 'haste', 2, 20);
    sel('#jf333-m-perfil', (e) => m({ perfil: e.value })); sel('#jf333-m-acab', (e) => m({ acabamento: e.value })); sel('#jf333-m-cor', (e) => m({ cor: e.value }));
    sel('#jf333-m-sulco', (e) => m({ sulco: e.checked }));
    const c0 = box.querySelector('#jf333-m-cor0'); if (c0) c0.addEventListener('click', () => { const v = Object.assign({}, j.moldura333 || {}); delete v.cor; salvar({ moldura333: v }, '🪵 Moldura da janela'); });
  }

  /* ─────────── "Madeira — 1 janela": 62,8 → 63 cm nas já colocadas ─────────── */
  const migrados = new Set();
  function migrar() {
    const MV = window.MapView, m = MV && MV._map; if (!m || migrados.has(m.id)) return; migrados.add(m.id);
    let n = 0; (m.janelas || []).forEach((j) => { if (j.tipo === 'madeira_1vidro' && Math.abs((+j.altura || 0) - 0.628) < 0.0006) { j.altura = 0.63; n++; } });
    if (n) { try { MV._saveMap && MV._saveMap('🪟 Madeira — 1 janela: 63 cm de altura'); MV._redrawDirty = true; } catch (e) { /* ignora */ } }
  }

  /* ─────────── instalação ─────────── */
  if (!registrarTipos()) document.addEventListener('DOMContentLoaded', registrarTipos);
  (function tentar(n) { const ok = instalarMotor() & instalarInteracao(); if (!ok && n < 60) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { rodarPainel(); migrar(); } catch (e) { /* ignora */ } }, 500);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodarPainel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);   /* ao-abrir-painel.js carrega depois deste arquivo */
  window.JanelasFolhas333 = { GEN, MOLDURADAS, SEPARAR, alvo, definirFolha, nomesFolhas, cfgMoldura, cfgGrade, animar, construirEsquadria, construirMoldurada, separarFolhas,
    registrarRuntime, fabrica, folha, materialDe, posBase, registrarPick, grade, corEsquadria, desviarEntreFaces };   /* [335ª] peças reaproveitadas pela basculante (js/janelas-bascula-mecanismo.js) */
})();
