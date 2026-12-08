/* =====================================================================================================================
 * js/divisorias.js — [220ª rodada, 09/10/2026] DIVISÓRIAS CORPORATIVAS MODULARES (window.Divisorias / ModularPartitionSystem).
 *
 * Pedido verbatim: "Implemente as divisórias corporativas no nosso projeto, com os tipos que tem no mercado: eucatex, vidro, compensado,
 * PVC. As que são usadas em ambientes modulares de escritórios ('1 prompt-IA divisórias de escritório.txt' […])".
 *
 * DECISÃO DE ARQUITETURA: a divisória é uma PAREDE com `w.divisoria = { tipo, composicao, modulo }` (painel da parede › 🏢 Divisória, ou
 * por Script: parede.divisoria = { tipo: 'vidro' }). Assim ela herda de graça o que já existe para paredes: desenhar a linha no 2D/3D
 * (ferramentas Parede, Reta, Lápis), portas e janelas encaixadas que cortam o vão, colisão, andares, camadas, Grafo de navegação, a fusão
 * dos prédios e o PersistenceStateManager (RAM + blocos sujos + gravação em lote só depois da inatividade).
 *   tipos (medidas de mercado — pesquisa seção 33): painéis de 35 mm em módulos de 1,20 m (painel 1,20 × 2,10 m), perfis guia "U",
 *   montante "H" e travessa "H" (1,185 m) de aço galvanizado pintado; meio-vidro = painel até 1,10 m + vidro 4 mm de 1,20 × 1,05 m;
 *   vidro piso-teto com perfil de alumínio e vidro duplo (≈ 90 mm, cabeamento pelo interior).
 *     eucatex    — painel MSO/"naval" com miolo colmeia, revestido (bege), perfil de aço grafite — atenuação ≈ 26 dB
 *     compensado — painel cego de madeira compensada/MDF melamínico, perfil marrom — ≈ 28 dB
 *     pvc        — painel alveolar de PVC frisado branco (áreas úmidas), perfil branco — ≈ 22 dB
 *     vidro      — vidro duplo acústico com perfil de alumínio anodizado — ≈ 40 dB  (acousticAttenuation, só informativo)
 *   composições: cega · meio_vidro (painel/vidro) · vidro (piso-teto); acima de 2,10 m entra uma travessa e a bandeira.
 * 3D: o motor continua montando a caixa da parede (pick, colisão, oclusão, vãos), mas ela fica invisível (material.visible = false) e cada
 *   trecho sólido vira a divisória de verdade, MESCLADA por material (perfis, painéis, vidros = 3 malhas por parede — "MergedMesh", 1
 *   chamada de desenho cada): rodapé técnico (calha), guia superior, montantes a cada módulo (alinhados ao início da parede, valendo
 *   também acima/abaixo de portas e janelas), travessas e painéis/vidros. Com a fusão dos prédios ligada, o BuildingBakingManager funde
 *   o andar inteiro como faz com qualquer peça estática.
 * CALHA TÉCNICA: o rodapé técnico (2 vias de ≈ 25 × 45 mm — estimado) entra na rede física da elétrica (Eletrica.redeFisica) como uma
 *   rota: circuitos passam por dentro dela até tomadas/interruptores e a taxa de ocupação (NBR 5410, 40 % com 3+ cabos) é calculada como
 *   nas eletrocalhas. Painel-porta e passagem: tipos de porta "Divisória — …" (js/objecttypes/portas-reais.js).
 * ASCII (js/core/ASCIIMapParser.js): na legenda, "v = divisoria vidro", "e = divisoria eucatex meio_vidro", "c = divisoria compensado",
 *   "x = divisoria pvc" — esses caracteres viram paredes que se ligam aos vizinhos sozinhas (a orientação sai da sequência na grade);
 *   painel-porta: "dp = porta div_giro" (ou div_correr / div_vao) dentro da linha da divisória. Teto modular do bloco: linha
 *   "teto modular_isopor_120x49" (opcional "altura 2.6") — ver js/objetos/od-forro-robos.js.
 * JavaScript global, sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = {
    eucatex: { rotulo: 'Painel de fibra / naval — painel MSO 35 mm, perfil de aço', esp: 0.04, painel: 0.035, corPainel: 0xd8ccb0, corPerfil: 0x3e4247, atenuacao: 26, composicao: 'cega', calha: true },
    compensado: { rotulo: 'Compensado / MDF de madeira — painel cego 35 mm', esp: 0.04, painel: 0.035, corPainel: 0xb27b46, madeira: true, corPerfil: 0x5a3b22, atenuacao: 28, composicao: 'cega', calha: true },
    pvc: { rotulo: 'PVC alveolar frisado — painel 35 mm (áreas úmidas)', esp: 0.04, painel: 0.035, corPainel: 0xf1f1ec, frisado: true, corPerfil: 0xe2e3df, atenuacao: 22, composicao: 'cega', calha: true },
    vidro: { rotulo: 'Vidro duplo acústico — piso-teto, perfil de alumínio', esp: 0.09, painel: 0.03, corPainel: 0xd0d4d8, corPerfil: 0xc5c9cd, atenuacao: 40, composicao: 'vidro', vidroDuplo: true, calha: true },
  };
  const COMPOSICOES = { cega: 'Cega (só painel)', meio_vidro: 'Painel / vidro (meio-vidro a 1,10 m)', vidro: 'Vidro (piso-teto)' };
  const PERFIL = 0.04, RODAPE = 0.10, TRAV = 0.035;

  /* [335ª] Pedido (verbatim, 334ª): "na foto 'painel.jpg' [...] é um MDF com algum revestimento claro [...] O que mais se assemelha à foto é o
     'Painel de fibra / naval'. Sobre esse tipo de parede, deve ser possível escolher o perfil usado (AÇO, ALUMÍNIO, PVC ou combinação deles) e o
     material/textura (MDF, vidro, fibra). Nesta foto é usado PVC junto com o alumínio. [...] Quando tiver vidros, deve ter esses
     baguetes/borrachas para a colocação deles. Deve ser possível colocar um balcão (ficando um T) na divisória [...] Encima é vidro, deixando um
     espaço para o balcão (parte de cima do 'T') e, embaixo, é painel cego. Deve ser possível regular o tamanho dessa abertura (com isso, o vidro
     diminui em altura). [...] à esquerda, há um espaço de porta e o perfil de alumínio na parte de cima é bem fino. Deve ser possível deixar só o
     perfil sem o 'painel de fibra / naval'. Torne mais robusta a sistemática desses painéis."
     w.divisoria.perfil: 'aco' | 'aluminio' | 'pvc' | 'aluminio_pvc' (alumínio com capa/baguete de PVC — a da foto) · material: 'fibra' | 'mdf_claro'
     (MDF revestido claro, a da foto) | 'mdf' | 'pvc' | 'vidro' | 'nenhum' (só os perfis) · perfilFino (guia de cima de 1,5 cm, como sobre a porta
     da foto) · balcao: { ativo, altura (tampo), abertura (vão acima do tampo), profundidade (de cada lado), inicio e comprimento (ao longo da
     parede; padrão: a parede inteira) }. Vidros ganham os baguetes de PVC (gaxetas) nas duas faces. */
  const PERFIS = { aco: ['Aço galvanizado pintado (grafite)', 0x3e4247, null], aluminio: ['Alumínio anodizado', 0xc5c9cd, null], pvc: ['PVC branco', 0xeceee9, null], aluminio_pvc: ['Alumínio com capas e baguetes de PVC (como na foto)', 0xc5c9cd, 0xf1f1ec] };
  const MATERIAIS = { fibra: ['Fibra / painel naval (bege)', 0xd8ccb0], mdf_claro: ['MDF revestido claro (como na foto)', 0xe9e4d8], mdf: ['MDF / compensado (madeira)', 0xb27b46], pvc: ['PVC alveolar frisado', 0xf1f1ec], vidro: ['Vidro', 0xd0d4d8], nenhum: ['Nenhum — só os perfis', 0] };
  const specDe = (w) => { const d = w && w.divisoria; if (!d) return null; const t = TIPOS[d.tipo] || TIPOS.eucatex; const sp = Object.assign({ tipoId: TIPOS[d.tipo] ? d.tipo : 'eucatex', modulo: +d.modulo >= 0.3 ? +d.modulo : 1.2, comp: COMPOSICOES[d.composicao] ? d.composicao : t.composicao }, t);
    if (PERFIS[d.perfil]) { sp.corPerfil = PERFIS[d.perfil][1]; sp.capaPvc = PERFIS[d.perfil][2]; sp.perfilId = d.perfil; }
    if (MATERIAIS[d.material]) { sp.materialId = d.material; sp.madeira = d.material === 'mdf'; sp.frisado = d.material === 'pvc'; if (d.material !== 'vidro' && d.material !== 'nenhum') sp.corPainel = MATERIAIS[d.material][1]; if (d.material === 'vidro') sp.comp = 'vidro'; }
    sp.semPainel = d.material === 'nenhum'; sp.perfilFino = !!d.perfilFino;
    const bl = d.balcao; sp.balcao = bl && bl.ativo ? { altura: Math.max(0.5, Math.min(1.6, +bl.altura || 1.05)), abertura: Math.max(0.05, Math.min(1.2, +bl.abertura || 0.35)), prof: Math.max(0.05, Math.min(0.6, +bl.profundidade || 0.25)), inicio: Math.max(0, +bl.inicio || 0), comp: +bl.comprimento > 0 ? +bl.comprimento : null } : null;
    return sp; };

  /** Mescla caixas [{w,h,d,x,y,z}] (MetalDoors.mesclar quando existe — mesmo formato). */
  function mesclar(T, cx) {
    if (window.MetalDoors && MetalDoors.mesclar) return MetalDoors.mesclar(T, cx);
    const g = new T.BoxGeometry(1, 1, 1); return g;
  }
  let _texPvc = null;
  function matPainel(T, s, wf, cw) {
    if (wf) return new T.MeshBasicMaterial({ color: cw, wireframe: true });
    if (s.madeira && window.ObjDet && ObjDet.kit) { try { return ObjDet.kit({ THREE: T, _odMats: (matPainel._odMats = matPainel._odMats || new Map()) }, false, 0).madeira(s.corPainel, 'mdf'); } catch (e) { /* cai na cor lisa */ } }
    if (s.frisado) {
      if (!_texPvc) { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#f2f2ed'; g.fillRect(0, 0, 128, 8); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let x = 0; x < 128; x += 128 / 12) g.fillRect(x, 0, 2, 8); _texPvc = new T.CanvasTexture(c); _texPvc.wrapS = T.RepeatWrapping; }
      return new T.MeshLambertMaterial({ color: 0xffffff, map: _texPvc });
    }
    return new T.MeshLambertMaterial({ color: s.corPainel });
  }

  /** Estilo da folha do painel-porta (portas-reais.js) conforme a divisória da parede-mãe. */
  function estiloPorta(parede) {
    const s = specDe(parede) || TIPOS.eucatex;
    return { corPerfil: s.corPerfil, corPainel: s.corPainel, vidro: s.tipoId === 'vidro' || s.comp === 'vidro', matPainel: (T, wf, cw) => matPainel(T, s, wf, cw) };
  }

  /** Cria a divisória em cima de UMA caixa de parede já montada pelo motor (um trecho sólido). */
  function montarTrecho(engine, w, mesh, s, wallBase) {
    const T = engine.THREE, pk = mesh.userData.pick, half = pk.half, L = half.z * 2, Hs = half.y * 2;
    const wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
    const tC = (pk.center.x - w.x1) * ux + (pk.center.z - w.y1) * uz, t0 = tC - L / 2;
    const yb = pk.center.y - Hs / 2 - wallBase, yt = yb + Hs, hw = w.height || 2.6, esp = Math.max(0.03, w.espessura || s.esp);
    const perf = [], pain = [], vid = [], frisos = [];
    const Y = (y) => y - (yb + Hs / 2);        /* y relativo à base da parede → local da caixa (centro) */
    const Z = (t) => t - tC;                   /* posição ao longo da parede → local */
    const caixaP = (wd, y0, y1, z0, z1, lista) => { if (y1 - y0 > 1e-4 && z1 - z0 > 1e-4) lista.push({ w: wd, h: y1 - y0, d: z1 - z0, x: 0, y: Y((y0 + y1) / 2), z: Z((z0 + z1) / 2) }); };
    const tA = t0, tB = t0 + L;
    /* faixas horizontais (relativas à base da parede): rodapé técnico, painel/vidro, travessas */
    const temRodape = s.calha;
    const limites = [temRodape ? RODAPE : 0.03];
    const altPainel341 = s.balcao && s.comp === 'meio_vidro' ? Math.max(0.3, s.balcao.altura - 0.03) : 1.10;   /* [341ª] "A altura do balcão deve definir a altura do painel de baixo" */
    if (s.comp === 'meio_vidro') limites.push(altPainel341);
    if (hw > 2.25) limites.push(2.10);
    limites.push(hw - TRAV);
    if (yb < 0.001) caixaP(esp + 0.012, 0, limites[0], tA, tB, perf);   /* rodapé técnico (calha removível) ou guia inferior */
    const TRV = s.perfilFino ? 0.015 : TRAV;   /* [335ª] perfil fino em cima */
    if (yt > hw - 0.001) caixaP(esp + 0.004, hw - TRV, hw, tA, tB, perf);   /* guia superior */
    /* travessas */
    /* [341ª] z-fighting: as travessas das faixas atravessavam também o trecho do balcão (uma travessa a 1,10 m cruzando o vão do balcão e outra
       coincidindo com a de baixo do tampo — mesmas faces, piscando). Agora só fora do balcão; dentro dele vale a estrutura do balcão. */
    const blT = s.balcao; let fA341 = tB, fB341 = tB;
    if (blT) { fA341 = Math.max(tA, blT.inicio); fB341 = Math.min(tB, blT.comp != null ? blT.inicio + blT.comp : Infinity); if (!(fB341 - fA341 > 0.05)) { fA341 = tB; fB341 = tB; } }
    const forasBalcao341 = [[tA, Math.min(fA341, tB)], [Math.max(fB341, tA), tB]].filter(([a, b]) => b - a > 0.004);
    limites.slice(1, -1).forEach((y) => { if (y > yb + 0.005 && y < yt - 0.005) forasBalcao341.forEach(([a, b]) => caixaP(esp + 0.004, y - TRAV / 2, y + TRAV / 2, a, b, perf)); });
    /* montantes: a cada módulo (alinhados ao início da parede) + nas pontas do trecho */
    const mod = s.modulo, ts = [tA + PERFIL / 2, tB - PERFIL / 2];
    for (let t = Math.ceil((tA + 0.05) / mod) * mod; t < tB - 0.05; t += mod) ts.push(t);
    if (fB341 > fA341) [fA341, fB341].forEach((t) => { if (t > tA + 0.05 && t < tB - 0.05 && !ts.some((x) => Math.abs(x - t) < PERFIL)) ts.push(t); });   /* [341ª] montante nas pontas do balcão (painel / vão / vidro de um lado, a faixa normal do outro) */
    ts.forEach((t) => caixaP(esp + 0.004, Math.max(yb, 0), Math.min(yt, hw), t - PERFIL / 2, t + PERFIL / 2, perf));
    /* painéis e vidros por faixa — [335ª] em sub-trechos: dentro do balcão (cego até o tampo, vão aberto, vidro em cima) e fora dele */
    const bag = [], tampos = [], bl = s.balcao;
    const faixas = (ta, tb, lim, regra) => {
      for (let i = 0; i < lim.length - 1; i++) {
        const y0 = Math.max(yb, lim[i]), y1 = Math.min(yt, lim[i + 1]); if (y1 - y0 < 0.005) continue;
        const tipo = regra(lim[i], lim[i + 1]);
        if (tipo === 'vazio') continue;
        if (tipo === 'vidro') {
          const zs = s.vidroDuplo ? [-esp * 0.28, esp * 0.28] : [0];
          zs.forEach((xo) => { vid.push({ w: tb - ta, h: y1 - y0, x: xo, y: Y((y0 + y1) / 2), z: Z((ta + tb) / 2) });
            /* baguetes de PVC (gaxetas) nas duas faces do vidro: em cima, embaixo e nas pontas */
            [-1, 1].forEach((sd) => { const xb = xo + sd * 0.006; bag.push({ w: 0.006, h: 0.012, d: tb - ta, x: xb, y: Y(y0 + 0.006), z: Z((ta + tb) / 2) }, { w: 0.006, h: 0.012, d: tb - ta, x: xb, y: Y(y1 - 0.006), z: Z((ta + tb) / 2) }, { w: 0.006, h: y1 - y0, d: 0.012, x: xb, y: Y((y0 + y1) / 2), z: Z(ta + 0.006) }, { w: 0.006, h: y1 - y0, d: 0.012, x: xb, y: Y((y0 + y1) / 2), z: Z(tb - 0.006) }); }); });
        } else if (!s.semPainel) caixaP(s.painel, y0, y1, ta + 0.002, tb - 0.002, pain);   /* [221ª] o painel termina 2 mm dentro do montante da ponta (sem Z-fighting) */
      }
    };
    const regraNormal = (l0) => (s.comp === 'vidro' ? 'vidro' : (s.comp === 'meio_vidro' ? ((l0 >= altPainel341 - 0.01 && l0 < 2.09) ? 'vidro' : 'painel') : 'painel'));
    let bA = tB, bB = tB;
    if (bl) { bA = Math.max(tA, bl.inicio); bB = Math.min(tB, bl.comp != null ? bl.inicio + bl.comp : Infinity); if (!(bB - bA > 0.05)) { bA = tB; bB = tB; } }
    if (bA > tA) faixas(tA, Math.min(bA, tB), limites, regraNormal);
    if (bB > bA) {
      const yT = bl.altura, yV = bl.altura + bl.abertura, limB = [limites[0], yT - 0.03, yT, yV, hw - TRV].filter((v, i, arr) => i === 0 || v > arr[i - 1] + 0.004);
      faixas(bA, bB, limB, (l0, l1) => (l1 <= yT - 0.03 + 1e-6 ? 'painel' : l0 >= yV - 1e-6 ? 'vidro' : 'vazio'));
      if (yT - 0.03 > yb && yT < yt) { caixaP(esp + 0.004, yT - 0.03 - TRAV / 2, yT - 0.03, bA, bB, perf); { const t0 = Math.max(tA, bA - 0.02), t1 = Math.min(tB, bB + 0.02); tampos.push({ w: esp + 2 * bl.prof, h: 0.03, d: t1 - t0, x: 0, y: Y(yT - 0.015), z: Z((t0 + t1) / 2) }); } }   /* [341ª] "com 'comprimento do balcão (cm)' = 0 o tampo passa do comprimento do painel": o tampo fica dentro do trecho */   /* travessa + tampo do balcão (o "T") */
      if (yV > yb && yV < yt) caixaP(esp + 0.004, yV, yV + TRAV, bA, bB, perf);   /* travessa sob o vidro */
    }
    if (bB < tB) faixas(Math.max(bB, tA), tB, limites, regraNormal);
    /* capas de PVC sobre os montantes (perfil alumínio + PVC) */
    const capas = []; if (s.capaPvc) ts.forEach((t) => [-1, 1].forEach((sd) => capas.push({ w: 0.004, h: Math.min(yt, hw) - Math.max(yb, 0), d: PERFIL * 0.8, x: sd * (esp / 2 + 0.004), y: Y((Math.max(yb, 0) + Math.min(yt, hw)) / 2), z: Z(t) })));
    const grupo = new T.Group(); grupo.position.copy(mesh.position); grupo.rotation.copy(mesh.rotation);
    const pickD = { type: 'wall', ref: w, center: pk.center, rotY: pk.rotY, half: pk.half, obb: pk.obb, divisoria: true };
    const addM = (geo, mat) => { const m = new T.Mesh(geo, mat); m.userData.pick = pickD; m.userData.divisoria = true; m.castShadow = false; m.receiveShadow = true; grupo.add(m); if (engine._pickMeshes) engine._pickMeshes.push(m); return m; };
    if (perf.length) addM(mesclar(T, perf), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: s.corPerfil }));
    if (pain.length) {
      const g = mesclar(T, pain);
      if (s.frisado && g.attributes.uv) { /* repete a textura dos frisos pela largura de cada painel: 1 repetição a cada 1,20 m */ const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (tB - tA) / 1.2); }
      addM(g, matPainel(T, s, wf, cw));
    }
    if (bag.length) addM(mesclar(T, bag), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: 0x2a2c2f }));   /* [335ª] baguetes/gaxetas */
    if (capas.length) addM(mesclar(T, capas), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: s.capaPvc }));
    if (tampos.length) addM(mesclar(T, tampos), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : (s.madeira || s.materialId === 'mdf_claro' || !s.materialId ? matPainel(T, Object.assign({}, s, { frisado: false }), wf, cw) : new T.MeshLambertMaterial({ color: 0xe9e4d8 })));
    if (vid.length && !wf) {
      vid.forEach((v) => {
        const gp = engine._buildGlassPane ? engine._buildGlassPane(v.w, v.h) : new T.Mesh(new T.PlaneGeometry(v.w, v.h), new T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 }));
        gp.rotation.y = Math.PI / 2; gp.position.set(v.x, v.y, v.z); gp.userData.pick = pickD; gp.userData.divisoria = true; grupo.add(gp); if (engine._pickMeshes) engine._pickMeshes.push(gp);
      });
    }
    void frisos;
    engine._group.add(grupo);
    return grupo;
  }

  /** Percorre as caixas de parede da cena: as de paredes-divisória ficam invisíveis e ganham a divisória modular. */
  function aplicar(engine) {
    if (!engine || !engine._group || !engine.THREE) return 0;
    const mapa = engine.mapData || {}, aP = mapa.alturaPiso || 2.8; let n = 0;
    const caixas = (engine._pickMeshes || []).filter((m) => m.isMesh && m.userData && !m.userData.divisoria && !m.userData._divOk && m.userData.pick && m.userData.pick.type === 'wall' && m.userData.pick.ref && m.userData.pick.ref.divisoria && m.userData.pick.half);
    caixas.forEach((m) => {
      const w = m.userData.pick.ref, s = specDe(w); if (!s) return;
      m.userData._divOk = true;
      if (m.material) { const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((x) => { x.visible = false; }); }
      m.castShadow = false;
      try { montarTrecho(engine, w, m, s, (w.piso || 0) * aP + (+w.elevacaoBase || 0)); n++; } catch (e) { console.warn('[Divisórias]', e); }
    });
    if (n && engine._setupWallOcclusionMeshes) try { engine._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ }
    return n;
  }

  // ─────────────────────────── painel da parede (2D) ───────────────────────────
  function painelHtml(w) {
    const d = w.divisoria || null, s = specDe(w);
    const opt = (obj, sel) => Object.keys(obj).map((k) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + (obj[k].rotulo || obj[k]) + '</option>').join('');
    /* [243ª] "Organize melhor os campos Material e Tipo" + "opção 'Personalizado' quando o valor não for um dos predefinidos": o Tipo vem antes
       do Material; numa divisória cuja espessura não é a padrão do tipo, a lista mostra "✏️ Personalizado" (o acabamento continua o do tipo). */
    const pers = !!(d && s && TIPOS[s.tipoId] && Math.abs((+w.espessura || TIPOS[s.tipoId].esp) - TIPOS[s.tipoId].esp) > 0.0005);
    return '<div class="map-panel-section" id="div-sec"><div class="map-panel-section-title">🧱 Tipo da parede</div>'
      + '<label class="map-panel-field" title="Parede comum (alvenaria, com Material e Cor abaixo) ou divisória modular de escritório (módulos de 1,20 m, perfis, rodapé técnico). Escolher um tipo aplica a espessura padrão dele; mudar a espessura à mão vira ✏️ Personalizado."><span>Tipo</span><select id="div-tipo"><option value=""' + (d ? '' : ' selected') + '>— parede comum —</option>' + opt(TIPOS, d && !pers ? s.tipoId : '') + (pers ? '<option value="__pers" selected>✏️ Personalizado (espessura ' + Math.round((+w.espessura) * 1000) / 10 + ' cm, acabamento: ' + (TIPOS[s.tipoId].rotulo.split(' — ')[0]) + ')</option>' : '') + '</select></label>'
      + (d ? (() => { const bl = (d.balcao) || {}, op = (o, v) => Object.keys(o).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + o[k][0] + '</option>').join(''), cm = (v, p) => (+((v != null ? v : p) * 100).toFixed(1));
          return '<label class="map-panel-field" title="[335ª] Perfil dos montantes, guias e travessas"><span>Perfil</span><select id="div-perfil"><option value="">Do tipo</option>' + op(PERFIS, d.perfil || '') + '</select></label>'
            + '<label class="map-panel-field" title="[335ª] Material dos painéis (vidro = piso-teto; nenhum = só a estrutura de perfis)"><span>Material do painel</span><select id="div-mat"><option value="">Do tipo</option>' + op(MATERIAIS, d.material || '') + '</select></label>'
            + '<label class="map-panel-field" title="[335ª] Guia de cima com 1,5 cm (como sobre a porta da foto), em vez de 3,5 cm"><span>Perfil de cima fino</span><input type="checkbox" id="div-fino"' + (d.perfilFino ? ' checked' : '') + '></label>'
            + '<label class="map-panel-field" title="[335ª] Balcão em T: painel cego até o tampo, vão aberto acima dele e vidro em cima"><span>Balcão (T)</span><input type="checkbox" id="div-balcao"' + (bl.ativo ? ' checked' : '') + '></label>'
            + (bl.ativo ? '<label class="map-panel-field"><span>Altura do tampo (cm)</span><input type="number" class="div-bl" data-k="altura" min="50" max="160" step="0.5" value="' + cm(bl.altura, 1.05) + '"></label>'
              + '<label class="map-panel-field" title="Aumentar o vão diminui o vidro"><span>Vão acima do tampo (cm)</span><input type="number" class="div-bl" data-k="abertura" min="5" max="120" step="0.5" value="' + cm(bl.abertura, 0.35) + '"></label>'
              + '<label class="map-panel-field"><span>Tampo: avanço de cada lado (cm)</span><input type="number" class="div-bl" data-k="profundidade" min="5" max="60" step="0.5" value="' + cm(bl.profundidade, 0.25) + '"></label>'
              + '<label class="map-panel-field" title="Medido da ponta 1 da parede"><span>Início do balcão (cm)</span><input type="number" class="div-bl" data-k="inicio" min="0" step="1" value="' + cm(bl.inicio, 0) + '"></label>'
              + '<label class="map-panel-field" title="0 = até o fim da parede"><span>Comprimento do balcão (cm)</span><input type="number" class="div-bl" data-k="comprimento" min="0" step="1" value="' + cm(bl.comprimento, 0) + '"></label>' : ''); })() : '')
      + (d ? '<label class="map-panel-field"><span>Composição</span><select id="div-comp">' + Object.keys(COMPOSICOES).map((k) => '<option value="' + k + '"' + (k === s.comp ? ' selected' : '') + '>' + COMPOSICOES[k] + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" title="Distância entre montantes — valor livre (de 0,30 a 6,00 m). Medidas de mercado: 1,20 m e 0,90 m (sugeridas na lista)"><span>Módulo (m)</span><input type="number" id="div-mod" min="0.3" max="6" step="0.01" list="div-mod-sug" value="' + (+s.modulo).toFixed(2) + '"><datalist id="div-mod-sug"><option value="1.20"><option value="0.90"><option value="0.60"></datalist></label>'
        + '<div class="map-panel-hint" style="font-size:11.5px;color:var(--text-dim)">Atenuação acústica ≈ ' + s.atenuacao + ' dB · rodapé técnico com calha (fiação elétrica e de dados — entra na rede da Elétrica e no comprimento dos cabos de rede) · portas: tipos "Divisória — …"</div>' : '')
      + '</div>';
  }
  /** [243ª] espessura editada à mão: refaz só a seção do tipo (para mostrar/esconder "✏️ Personalizado") */
  function atualizarPersonalizado(panel, w) { const sec = panel.querySelector('#div-sec'); if (!sec || !w.divisoria) return; const ativo = document.activeElement; sec.outerHTML = painelHtml(w); wirePainel(panel, w, panel._divSalvar || (() => {})); if (ativo && ativo.isConnected) ativo.focus(); }
  function wirePainel(panel, w, salvar) {
    panel._divSalvar = salvar;
    const sel = panel.querySelector('#div-tipo'); if (!sel) return;
    const refazer = () => { const sec = panel.querySelector('#div-sec'); if (sec) { sec.outerHTML = painelHtml(w); wirePainel(panel, w, salvar); } };
    sel.addEventListener('change', () => {
      const t = sel.value; if (t === '__pers') return;
      if (!t) { delete w.divisoria; if (w._espAntesDiv) { w.espessura = w._espAntesDiv; delete w._espAntesDiv; } }
      else { if (!w.divisoria) w._espAntesDiv = w.espessura || 0.12; w.divisoria = Object.assign({}, w.divisoria || {}, { tipo: t }); if (!w.divisoria.composicao || !COMPOSICOES[w.divisoria.composicao]) w.divisoria.composicao = TIPOS[t].composicao; w.espessura = TIPOS[t].esp; }
      const fe = panel.querySelector('#wall-esp'); if (fe) fe.value = (w.espessura || 0.12).toFixed(2);
      salvar(); refazer();
    });
    const c = panel.querySelector('#div-comp'); if (c) c.addEventListener('change', () => { w.divisoria = Object.assign({}, w.divisoria, { composicao: c.value }); salvar(); });
    /* [335ª] perfil, material, perfil fino e balcão */
    const pd = (patch, re) => { w.divisoria = Object.assign({}, w.divisoria, patch); salvar(); if (re) refazer(); };
    const pf = panel.querySelector('#div-perfil'); if (pf) pf.addEventListener('change', () => pd({ perfil: pf.value || undefined }));
    const pm = panel.querySelector('#div-mat'); if (pm) pm.addEventListener('change', () => pd({ material: pm.value || undefined }));
    const pfi = panel.querySelector('#div-fino'); if (pfi) pfi.addEventListener('change', () => pd({ perfilFino: pfi.checked || undefined }));
    const pb = panel.querySelector('#div-balcao'); if (pb) pb.addEventListener('change', () => pd({ balcao: Object.assign({ altura: 1.05, abertura: 0.35, profundidade: 0.25, inicio: 0, comprimento: 0 }, w.divisoria.balcao || {}, { ativo: pb.checked }) }, true));
    panel.querySelectorAll('.div-bl').forEach((i) => i.addEventListener('change', () => { const v = parseFloat(String(i.value).replace(',', '.')); if (!Number.isFinite(v)) return; pd({ balcao: Object.assign({}, w.divisoria.balcao || { ativo: true }, { [i.dataset.k]: Math.max(0, v) / 100 }) }); }));
    /* [235ª] "o Módulo da parede deve aceitar valores livres, não só 1,20/0,90" */
    const m = panel.querySelector('#div-mod'); if (m) m.addEventListener('change', () => { const v = parseFloat(String(m.value).replace(',', '.')); if (!(v >= 0.3 && v <= 6)) { m.value = (+specDe(w).modulo).toFixed(2); return; } w.divisoria = Object.assign({}, w.divisoria, { modulo: +v.toFixed(4) }); salvar(); });
  }

  // ─────────────────────────── calha técnica na elétrica ───────────────────────────
  function rotasDivisorias(map, alt) {
    const out = [];
    (map.walls || []).forEach((w) => {
      const s = specDe(w); if (!s || !s.calha || w.visibility === false) return;
      const y = (w.piso || 0) * alt + (+w.elevacaoBase || 0) + RODAPE / 2;
      out.push({ id: w.id, nome: (w.nome || 'Divisória') + ' — rodapé técnico', familia: 'canaleta', pontos: [[w.x1, y, w.y1], [w.x2, y, w.y2]], areaUtil: 2250, tubo: false, cfg: { familia: 'canaleta', Wmm: 45, Hmm: 50, t: 0.0015, divisoria: true } });
    });
    return out;
  }
  function ganchoEletrica() {
    const El = window.Eletrica; if (!El || El._divHook) return !!El;
    El._divHook = true;
    const r0 = El.redeFisica;
    El.redeFisica = function (map) {
      const rede = r0.call(this, map); const N = window.EletricaNucleo; if (!N || !map) return rede;
      const extras = rotasDivisorias(map, this.alturaAndar ? this.alturaAndar(map) : (map.alturaPiso || 2.8)); if (!extras.length) return rede;
      return new N.RedeInfra((rede.rotas || []).concat(extras), { tolLig: 0.35, tolAcesso: 2.5 });
    };
    const a0 = El.assinatura;
    if (a0) El.assinatura = function (map) { return a0.call(this, map) + '|div:' + JSON.stringify((map.walls || []).filter((w) => w.divisoria).map((w) => [w.id, w.divisoria.tipo, w.x1, w.y1, w.x2, w.y2])); };
    return true;
  }

  // ─────────────────────────── [221ª] calha técnica também na REDE DE DADOS ───────────────────────────
  /* Pendência da 220ª: "calha das divisórias também na rede de dados". Os cabos horizontais da rede estruturada (map.cabos — do patch panel à
   * tomada RJ45) sem comprimento digitado eram medidos em linha reta × 1,3. Agora, quando as duas pontas estão a ≤ 2,5 m de uma calha (rodapé
   * técnico das divisórias ou eletrocalhas/perfilados/canaletas do mapa), o comprimento é o caminho PELAS calhas (mesma RedeInfra da Elétrica)
   * + 5 % de folga + 0,5 m nas pontas — e esse comprimento entra no limite de 100 m do canal (NetworkManager). Cada aresta guarda `viaCalha`
   * (ids das rotas) para quem quiser mostrar o trajeto. Cabo com comprimento digitado (c.length) continua valendo o valor digitado. */
  function redeCalhas(map) {
    const El = window.Eletrica; if (!El || !El.redeFisica) return null;
    const memo = redeCalhas._m; const sig = map && (map.walls || []).length + ':' + JSON.stringify((map.walls || []).filter((w) => w.divisoria).map((w) => [w.id, w.x1, w.y1, w.x2, w.y2])) + ':' + (map.objects || []).length;
    if (memo && memo.map === map && memo.sig === sig) return memo.rede;
    let rede = null; try { rede = El.redeFisica(map); } catch (e) { rede = null; }
    redeCalhas._m = { map, sig, rede }; return rede;
  }
  function pontoObj(map, o, alt) { const andar = window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0); return [o.x, andar * alt + (+o.elevacao || 0) + Math.min(0.3, (+o.altura || 0) / 2), o.y]; }
  function ganchoRede() {
    const NMg = window.NetworkManager; if (!NMg || NMg._divHook) return !!NMg;
    NMg._divHook = true;
    const g0 = NMg._grafoReal;
    NMg._grafoReal = function (map) {
      const adj = g0.call(this, map);
      try {
        if (!map || !(map.walls || []).some((w) => w.divisoria) && !(map.objects || []).some((o) => /eletrocalha|perfilado|canaleta|leito/.test(o.tipo || ''))) return adj;
        const rede = redeCalhas(map); if (!rede || !rede.rotas || !rede.rotas.length) return adj;
        const porId = new Map((map.objects || []).map((o) => [o.id, o])), alt = map.alturaPiso || 2.8, feito = new Map();
        adj.forEach((lista) => lista.forEach((e) => {
          const c = e.cabo; if (!c || !c.de || !c.para || +c.length > 0) return;
          let r = feito.get(c);
          if (r === undefined) {
            const oa = porId.get(c.de.obj), ob = porId.get(c.para.obj); r = null;
            if (oa && ob) { const pa = pontoObj(map, oa, alt), pb = pontoObj(map, ob, alt), cam = rede.caminho(pa, pb); if (cam && !cam.direto) r = { L: cam.L * 1.05 + 0.5, rotas: cam.rotas }; }
            feito.set(c, r);
          }
          if (r) { e.comp = r.L; e.viaCalha = r.rotas; }
        }));
      } catch (err) { console.warn('[Divisórias] calha na rede de dados:', err); }
      return adj;
    };
    return true;
  }

  // ─────────────────────────── ASCII ───────────────────────────
  function ganchoASCII() {
    const P = window.ASCIIMapParser; if (!P || P._divHook) return !!P;
    P._divHook = true;
    const norm = (s) => (window.TextMapas && TextMapas.norm ? TextMapas.norm(s) : String(s || '').toLowerCase());
    const divDe = (spec) => { const txt = norm((spec && (spec.texto || spec.modelo)) || ''); if (!/^divis/.test(txt)) return null; const tipo = Object.keys(TIPOS).find((k) => txt.indexOf(k) >= 0) || (/madeira|mdf/.test(txt) ? 'compensado' : /naval|mso/.test(txt) ? 'eucatex' : 'eucatex'); const comp = /meio|painel_vidro|painel\/vidro/.test(txt) ? 'meio_vidro' : /piso|vidro$/.test(txt) && tipo === 'vidro' ? 'vidro' : null; return { tipo, composicao: comp || TIPOS[tipo].composicao }; };
    /* teto modular por bloco: "teto modular_isopor_120x49 [altura 2.6]" */
    const e0 = P.prototype._estrutura;
    P.prototype._estrutura = function (texto, av) {
      const linhas = String(texto || '').split(/\r?\n/), tetos = [];
      linhas.forEach((l, i) => { const m = /^\s*teto\s*[:=]?\s*(\S+)(.*)$/i.exec(l); if (m && !/^\s*#/.test(l)) { tetos.push({ ln: i + 1, valor: m[1], resto: m[2] || '' }); linhas[i] = '# ' + l; } });
      const doc = e0.call(this, linhas.join('\n'), av);
      tetos.forEach((t) => { let b = null; doc.blocos.forEach((x) => { if ((x.ln || 0) <= t.ln && (!b || x.ln >= b.ln)) b = x; }); b = b || doc.blocos[0]; if (b) { const mh = /altura\s*[:=]?\s*([\d.,]+)/i.exec(t.resto); b.teto = { valor: t.valor, altura: mh ? parseFloat(mh[1].replace(',', '.')) : null, ln: t.ln }; } });
      return doc;
    };
    const b0 = P.prototype._bloco;
    P.prototype._bloco = function (b, ctx) {
      /* 1) caracteres de divisória da legenda → '+' (liga para todos os lados: a orientação sai dos vizinhos) */
      const chaves = Object.keys(ctx.leg || {}).filter((k) => k.length === 1 && divDe(ctx.leg[k]));
      const marcas = [];   /* [linha, coluna, spec] */
      if (chaves.length && Array.isArray(b.grade)) b.grade.forEach((lin, r) => {
        const arr = Array.from(lin.txt || ''); let mudou = false;
        arr.forEach((ch, c) => { if (chaves.indexOf(ch) >= 0) { marcas.push([r, c, divDe(ctx.leg[ch])]); arr[c] = '+'; mudou = true; } });
        if (mudou) lin.txt = arr.join('');
      });
      const antes = (ctx.map.walls || []).length;
      const r = b0.call(this, b, ctx);
      /* 2) paredes novas deste bloco: tipo de divisória pela maioria das células da divisória ao longo dela */
      if (marcas.length) {
        const cw = ctx.bloco.cw, ch = ctx.bloco.ch, [ox, , oz] = b.origem;
        (ctx.map.walls || []).slice(antes).forEach((w) => {
          const conta = {}; let tot = 0;
          marcas.forEach(([rr, cc, sp]) => { const x = ox + cc * cw, z = oz + rr * ch, dx = w.x2 - w.x1, dz = w.y2 - w.y1, l2 = dx * dx + dz * dz || 1, t = ((x - w.x1) * dx + (z - w.y1) * dz) / l2; if (t < -0.01 || t > 1.01) return; const px = w.x1 + t * dx, pz = w.y1 + t * dz; if (Math.hypot(px - x, pz - z) > Math.max(cw, ch) * 0.45) return; const k = sp.tipo + '|' + sp.composicao; conta[k] = (conta[k] || 0) + 1; tot++; });
          if (!tot) return;
          const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), cel = Math.max(1, Math.round(L / Math.max(cw, ch)) + 1);
          if (tot < cel * 0.5) return;   /* só uma parte da linha é divisória: fica alvenaria (separe com um cruzamento ┼) */
          const k = Object.keys(conta).sort((a2, b2) => conta[b2] - conta[a2])[0].split('|');
          w.divisoria = { tipo: k[0], composicao: k[1] }; w.espessura = TIPOS[k[0]].esp;
        });
      }
      /* 3) teto modular do bloco */
      if (b.teto && window.ForroModular && ForroModular.doASCII) try { ForroModular.doASCII(ctx.map, b, ctx, (ctx.map.walls || []).slice(antes)); } catch (e) { ctx.av && ctx.av.add(b.teto.ln, 'teto', 'TETO_FALHOU', 'Teto modular: ' + e.message); }
      return r;
    };
    return true;
  }

  const Divisorias = { TIPOS, COMPOSICOES, specDe, estiloPorta, aplicar, montarTrecho, painelHtml, wirePainel, atualizarPersonalizado, rotasDivisorias };
  window.Divisorias = Divisorias;
  window.ModularPartitionSystem = Divisorias;   /* nome do prompt */

  // ─────────────────────────── ganchos no motor ───────────────────────────
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._divisoriasHook) {
    E.prototype._divisoriasHook = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); try { aplicar(this); } catch (e) { console.warn('[Divisórias]', e); } return r; };
    const a0 = E.prototype.rebuildAberturaIncremental;
    if (a0) E.prototype.rebuildAberturaIncremental = function () { const r = a0.apply(this, arguments); try { aplicar(this); } catch (e) { /* ignora */ } return r; };
  }
  if (!ganchoEletrica()) document.addEventListener('DOMContentLoaded', ganchoEletrica);
  if (!ganchoRede()) document.addEventListener('DOMContentLoaded', ganchoRede);   /* [221ª] */
  if (!ganchoASCII()) document.addEventListener('DOMContentLoaded', ganchoASCII);
})();
