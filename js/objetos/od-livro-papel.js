/* =====================================================================================================================
 * js/objetos/od-livro-papel.js — [320ª rodada] LIVRO INTERATIVO, FÁBRICA DE PAPEL E CELULOSE, FÁBRICA DE LIVROS e o MODO ESTUDO do papel e do livro.
 *
 * Pedido verbatim: "Sobre novos objetos relacionados ao processo de concepção de folha e construção de livros, agora. Na documentação, semelhante
 * ao que tem no objeto carro e cinematógrafo, no modo estudo, deve ser feita uma explicação do processo de fabricação do papel e do livro, com
 * desenhos 2D e 3D tão detalhado e explicativo quanto a sistemática da geometria de Ackermann do objeto carro." (prompts "1 prompt-IA bíblia,
 * livro.txt": LivroInterativo, FabricaPapelCelulose, FabricaLivros).
 *
 * TIPOS
 *  • 'livro' (Cultura e Lazer) — capa dura, brochura (capa flexível), códice de pergaminho (tábuas, fechos) e rolo de papiro. Aberto sobre a mesa:
 *    as DUAS pilhas de folhas têm o volume de verdade (nº de folhas de cada lado × espessura da folha) e o papel faz a curva da lombada (sobe da
 *    calha, abaula e desce até a borda); as duas páginas visíveis são desenhadas com o texto (painel: "Texto do livro", paginado sozinho).
 *    FOLHEAR: a folha que vira é uma malha deformada a cada quadro (gira em torno da lombada com a ponta atrasada — a curva do papel — e o canto
 *    de baixo adiantado); ao terminar, a pilha da esquerda cresce e a da direita diminui (como os rolos do cinematógrafo: um esvazia, o outro
 *    enche). No 3D: E mirando a metade direita vira para a frente, a esquerda volta; livro fechado: E abre. Rolo de papiro: E desenrola uma coluna
 *    (o rolo da esquerda engrossa, o da direita afina).
 *  • 'fabrica-papel' (Objetos da cidade) — linha de papel e celulose: picador de toras, pilha e esteira de cavacos, DIGESTOR (cozimento kraft),
 *    torres de lavagem/branqueamento, caixa de entrada, MESA PLANA (tela formadora correndo, a água caindo), PRENSAS com feltros, SECARIA (cilindros
 *    a vapor sob a capota), CALANDRA (cilindros polidos) e ENROLADEIRA (a bobina engorda e recomeça). Modelo "artesanal": tina, molde e deckle
 *    mergulhando, batedor holandês, prensa de parafuso e varal.
 *  • 'fabrica-livros' (Objetos da cidade) — rotativa offset (bobina, 4 cores, dobradora de funil), dobradeira de bolsas, alceadeira com os
 *    cadernos correndo, COSTURA (agulhas sobem e descem), trilateral (guilhotina), lombada (cola + gaze + fita marcadora), CASAMENTO (miolo
 *    entrando na capa) e prensa/empilhamento. Modelo "Gutenberg": prensa de parafuso de madeira, caixa de tipos, bolas de tinta e varal.
 *  Todas as peças que se mexem usam o Animador320 (js/objetos/estudo-base.js) — no cenário e no estudo.
 * MODO ESTUDO (📖 Documentação › 🔬): "Do tronco à folha" (a linha com o corte de cada etapa, % de água, temperatura e a lupa das fibras,
 * arrastável), "Fibras e química" (lignina × celulose, cozimento com tempo e temperatura), "História" (papiro → máquina contínua), "Imposição e
 * caderno" (a folha de 16 páginas dobrando passo a passo, com os números das páginas — como a planta do Ackermann: arrastável e com régua),
 * "Encadernação" (corte da lombada camada por camada), "Fábricas em 3D" e "Livro em 3D" (folhear), com roteiro guiado com voz.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2, PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (p) => p * p * (3 - 2 * p);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const mapaAtual = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;

  /* ═════════════════════════════ TEXTO PADRÃO (escrito para o app) ═════════════════════════════ */
  const TEXTO_PADRAO = [
    '# Da folha ao livro',
    'Antes do papel, escrevia-se em tabuinhas de argila, em folhas de papiro coladas em longos rolos e em pele de animal preparada, o pergaminho. O rolo de papiro era lido desenrolando de um lado e enrolando do outro; o pergaminho, mais resistente, podia ser dobrado e costurado em cadernos — assim nasceu o códice, o avô do livro que conhecemos.',
    'Na China, por volta do ano 105, atribui-se a Cai Lun a receita do papel: fibras vegetais batidas em água, recolhidas numa peneira fina e secas ao sol. O segredo atravessou a Ásia, chegou a Samarcanda e, séculos depois, à Península Ibérica e à Itália, onde os moinhos de Fabriano criaram a marca d’água e a colagem com gelatina.',
    '# A máquina contínua',
    'Em 1799, Louis-Nicolas Robert patenteou na França uma máquina que formava o papel numa tela sem fim. Os irmãos Fourdrinier a aperfeiçoaram na Inglaterra e, desde então, a folha não é mais feita uma a uma: uma suspensão com menos de um por cento de fibra entra pela caixa de entrada, perde água na tela, é espremida nas prensas, secada em cilindros aquecidos e alisada na calandra.',
    'A madeira só virou matéria-prima comum no século XIX, com a pasta mecânica e, depois, com o processo kraft, que cozinha os cavacos numa solução alcalina e dissolve a lignina — a cola natural que prende as fibras na árvore.',
    '# O livro',
    'A folha grande sai impressa com várias páginas de cada lado, em posições que parecem misturadas. Dobrada três vezes, vira um caderno de dezesseis páginas na ordem certa: é a imposição. Os cadernos são reunidos, costurados pela dobra, refilados, colados na lombada com uma gaze e, por fim, casados com a capa.',
    'Quando você vira uma página, a pilha da direita diminui e a da esquerda cresce — o mesmo papel, mudando de lado.',
  ].join('\n');

  /* ═════════════════════════════ PAGINAÇÃO E PÁGINAS (canvas) ═════════════════════════════ */
  /** quebra um texto ('# título' por linha, parágrafos) em páginas de L linhas com a largura dada (medida real da fonte) */
  function paginar(texto, opc) {
    const o = Object.assign({ larg: 400, linhas: 28, fonte: '20px Georgia, serif', fonteT: 'bold 26px Georgia, serif' }, opc || {});
    const cv = paginar._cv || (paginar._cv = document.createElement('canvas')), g = cv.getContext('2d');
    const pags = []; let atual = [];
    const empurrar = (l) => { atual.push(l); if (atual.length >= o.linhas) { pags.push(atual); atual = []; } };
    String(texto || '').split('\n').forEach((par) => {
      const titulo = /^#\s*/.test(par), txt = par.replace(/^#\s*/, '').trim(); if (!txt) return;
      g.font = titulo ? o.fonteT : o.fonte;
      if (titulo) { if (atual.length > o.linhas - 4) { while (atual.length) empurrar({ t: '' }); } if (atual.length) empurrar({ t: '' }); }
      let linha = '', prim = true;
      txt.split(/\s+/).forEach((p) => { const tt = linha ? linha + ' ' + p : (prim && !titulo ? '      ' : '') + p; if (g.measureText(tt).width > o.larg && linha) { empurrar({ t: linha, ti: titulo }); linha = p; prim = false; } else linha = tt; });
      if (linha) empurrar({ t: linha, ti: titulo, fim: !titulo });
      if (titulo) empurrar({ t: '' });
    });
    if (atual.length) pags.push(atual);
    return pags;
  }
  /** desenha uma página (fundo de papel, cabeçalho, linhas, número) num canvas W×H; conteúdo = linhas de paginar() */
  function desenharPagina(g, W, H, linhas, num, opc) {
    const o = Object.assign({ papel: '#f3ead6', tinta: '#2b2118', cab: '', direita: true, fonte: 'Georgia, serif' }, opc || {});
    g.fillStyle = o.papel; g.fillRect(0, 0, W, H);
    /* fibra do papel e o escurecido da calha (lombada) */
    const gr = g.createLinearGradient(o.direita ? 0 : W, 0, o.direita ? W * 0.12 : W * 0.88, 0); gr.addColorStop(0, 'rgba(60,40,20,0.22)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.05; for (let i = 0; i < 220; i++) { g.fillStyle = i % 2 ? '#8a7350' : '#ffffff'; g.fillRect((i * 97.13) % W, (i * 53.71) % H, 1 + (i % 3), 1); } g.globalAlpha = 1;
    const mx = W * 0.11, mi = W * (o.direita ? 0.13 : 0.09), my = H * 0.08, k = W / 512;
    g.fillStyle = o.tinta; g.textBaseline = 'alphabetic';
    if (o.cab) { g.font = 'italic ' + Math.round(15 * k) + 'px ' + o.fonte; g.textAlign = 'center'; g.fillText(o.cab, W / 2, my * 0.75); g.fillRect(mi, my * 0.9, W - mi - mx, 1); }
    const lh = (H - my * 2.2) / Math.max(1, (o.linhasPorPag || 28));
    (linhas || []).forEach((l, i) => { if (!l.t) return; g.font = (l.ti ? 'bold ' + Math.round(26 * k) : Math.round(20 * k)) + 'px ' + o.fonte; g.textAlign = l.ti ? 'center' : 'left'; g.fillText(l.t, l.ti ? W / 2 : (o.direita ? mi : mx), my * 1.35 + (i + 1) * lh); });
    if (num != null) { g.font = Math.round(15 * k) + 'px ' + o.fonte; g.textAlign = o.direita ? 'right' : 'left'; g.fillText(String(num), o.direita ? W - mx : mx, H - my * 0.55); }
  }

  /* ═════════════════════════════ GEOMETRIA DO LIVRO ABERTO ═════════════════════════════ */
  /** perfil da pilha de folhas aberta: u de 0 (calha, junto da lombada) a 1 (borda); sobe da calha, abaula e desce de leve até a borda */
  function perfilY(u, h, bojo) { return h * (1 - Math.pow(1 - u, 5)) * (1 - 0.05 * u) + bojo * Math.sin(PI * Math.min(1, u * 1.15)) * (1 - 0.45 * u); }
  /** grade (nu × nv) com posição f(u, v) → [x, y, z], UV e normais; vira as faces para cima se preciso */
  function grade(T, nu, nv, f, uvf, geo) {
    const n = (nu + 1) * (nv + 1), pos = geo ? geo.attributes.position.array : new Float32Array(n * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = (j * (nu + 1) + i) * 3, p = f(i / nu, j / nv); pos[k] = p[0]; pos[k + 1] = p[1]; pos[k + 2] = p[2]; }
    if (geo) { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); return geo; }
    const uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = (j * (nu + 1) + i) * 2, q = uvf(i / nu, j / nv); uv[k] = q[0]; uv[k + 1] = q[1]; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    /* faces para cima (a normal média em y > 0) */
    const nr = g.attributes.normal.array; let sy = 0; for (let i = 1; i < nr.length; i += 3) sy += nr[i];
    if (sy < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  }
  /** borda das folhas (frente/cabeça/pé) de uma pilha: tira listrada (o papel empilhado) em volta do perfil */
  function bordaPilha(T, s, pw, ph, g0, yb, h, bojo, nu) {
    const pos = [], uv = [], idx = []; let n = 0;
    const P = (u) => [s * (g0 + u * pw), yb + perfilY(u, h, bojo)];
    const quad = (a, b, c, d, ua, ub) => { pos.push(...a, ...b, ...c, ...d); uv.push(ua, 0, ub, 0, ub, 1, ua, 1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    /* cabeça (z = −ph/2) e pé (z = +ph/2): faixas entre a base (yb) e o perfil */
    [-1, 1].forEach((zs) => { for (let i = 0; i < nu; i++) { const [x0, y0] = P(i / nu), [x1, y1] = P((i + 1) / nu), z = zs * ph / 2; quad([x0, yb, z], [x1, yb, z], [x1, y1, z], [x0, y0, z], i / nu, (i + 1) / nu); } });
    /* frente (x = borda) */
    const [xe, ye] = P(1); quad([xe, yb, -ph / 2], [xe, yb, ph / 2], [xe, ye, ph / 2], [xe, ye, -ph / 2], 0, 1);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }
  function texBorda(T, cor, dourada) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = dourada ? '#c8a24a' : cor; g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 2) { g.fillStyle = dourada ? (y % 4 ? 'rgba(255,240,180,.35)' : 'rgba(120,80,20,.25)') : (y % 4 ? 'rgba(255,255,255,.25)' : 'rgba(80,60,40,.18)'); g.fillRect(0, y, 64, 1); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  }

  /* [374ª F] maior filtragem anisotrópica disponível (renderer.capabilities.getMaxAnisotropy; até 16) */
  let ANISO = 0;
  function anisoMax() {
    if (ANISO) return ANISO;
    try { const R = (window.View3D && View3D._engine && View3D._engine.renderer) || (window.Engine3D && Engine3D._sharedRenderer); const v = R && R.capabilities && R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 0; if (v) ANISO = Math.min(16, v); } catch (e) { /* ignora */ }
    return ANISO || 8;
  }
  /* ═════════════════════════════ RUNTIME DO LIVRO (cenário e estudo) ═════════════════════════════ */
  const RTS = new Map();   /* obj.id → runtime vivo (no cenário) */
  /** cfg: { pw, ph, folhas, espFolha, capa: { cor, tipo: 'dura'|'flexivel'|'pergaminho', esp }, papel, dourada, fita, texW, texH, pagina(idx, g, W, H), totalPag } */
  class LivroRT {
    constructor(T, obj, raiz, cfg) {
      this.T = T; this.obj = obj; this.raiz = raiz; this.c = cfg; this.grp = new T.Group(); this.grp.name = 'livro320'; raiz.add(this.grp);
      this.nFolhas = Math.max(2, Math.round(cfg.folhas)); this.tex = new Map(); this.mats = [];
      this.k = cl(Math.round(+obj.livroPag || 0), 0, this.nFolhas);   /* abertura: folhas já viradas (esquerda) */
      this.vira = null; this.fila = [];
      this.montar();
    }
    get yb() { return this.c.capa.esp + 0.0005; }
    alturas(k) { const e = this.c.espFolha; return [Math.max(0.0004, k * e), Math.max(0.0004, (this.nFolhas - k) * e)]; }
    bojo(h) { return Math.min(0.016, 0.22 * h + 0.004) * (this.c.bojo == null ? 1 : this.c.bojo); }
    textura(idx) {
      if (idx < 0 || idx >= this.nFolhas * 2) idx = -1;
      if (this.tex.has(idx)) { const t = this.tex.get(idx); this.tex.delete(idx); this.tex.set(idx, t); return t; }
      const T = this.T, cv = document.createElement('canvas'); cv.width = this.c.texW || 512; cv.height = this.c.texH || 720;
      const g = cv.getContext('2d');
      if (idx < 0) { g.fillStyle = this.c.papel || '#f3ead6'; g.fillRect(0, 0, cv.width, cv.height); }
      else try { this.c.pagina(idx, g, cv.width, cv.height); } catch (e) { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, cv.width, cv.height); }
      /* [374ª E/F] "ao posicionar a câmera bem próximo da superfície de uma página e a superfície quase alinhada com a direção de vista da câmera,
         poder ver nitidamente o texto que está mais próximo da câmera, sem prejudicar a observação do restante da página" — filtragem
         ANISOTRÓPICA no máximo que a placa permite (era 4): em ângulo rasante o mipmap comum borra a página inteira; a anisotrópica amostra
         ao longo da direção esticada e mantém o texto nítido sem serrilhar o resto. */
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = anisoMax(); t.userData = { idx };
      this.tex.set(idx, t);
      const lim = this.c.cache || 10;   /* [378ª] a que está à vista não sai da lista (saía sem ser liberada e ficava na memória da placa) */
      if (this.tex.size > lim) for (const [k0, t0] of this.tex) { if (this.tex.size <= lim) break; if (t0 === t || this._emUso(t0)) continue; this.tex.delete(k0); t0.dispose(); }
      return t;
    }
    /* [378ª] as folhas que ainda estão no ar (cliques seguidos) também contam: a textura delas saía da memória no meio do voo e era enviada de novo à
       placa, sem ninguém para liberá-la depois */
    _emUso(t) { return [this.mE, this.mD, this.mF, this.mV].some((m) => m && m.map === t) || !!(this.fantasmas && this.fantasmas.some((f) => f.mF.map === t)); }
    invalidar() { this.tex.forEach((t) => t.dispose()); this.tex.clear(); this.atualizarTex(); }
    montar() {
      const T = this.T, c = this.c, G = this.grp; while (G.children.length) { const x = G.children.pop(); if (x.geometry) x.geometry.dispose(); }
      const pw = c.pw, ph = c.ph, g0 = 0.002;
      const papelM = (map) => { const m = new T.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.92, metalness: 0 }); m.userData.manterTextura = true; /* [375ª E] o texto impresso é conteúdo: fica mesmo com as texturas dos objetos desligadas */ this.mats.push(m); return m; };
      /* capa (tábuas) aberta: duas tábuas + lombada curva por baixo */
      const capaM = c.capa.mat || new T.MeshStandardMaterial({ color: c.capa.cor || 0x3b2416, roughness: c.capa.tipo === 'pergaminho' ? 0.75 : 0.55, metalness: 0 }); this.mats.push(capaM);
      const ov = c.capa.tipo === 'flexivel' ? 0.0005 : 0.004, larg = pw + g0 + ov, esp = c.capa.esp;
      [-1, 1].forEach((s) => { const b = new T.Mesh(new T.BoxGeometry(larg, esp, ph + 2 * ov), capaM); b.position.set(s * larg / 2, esp / 2, 0); b.castShadow = true; b.receiveShadow = true; b.userData.parte = 'capa'; b.userData.casca320 = true; G.add(b); });
      if (c.capa.tipo === 'pergaminho') [-1, 1].forEach((s) => { const f = new T.Mesh(new T.BoxGeometry(0.012, 0.004, 0.03), new T.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.8, roughness: 0.35 })); f.position.set(s * (larg - 0.004), esp + 0.002, 0); f.userData.parte = 'fecho'; G.add(f); });
      /* pilhas */
      const bordaT = texBorda(T, c.papel || '#efe6d2', !!c.dourada), bordaM = new T.MeshStandardMaterial({ color: 0xffffff, map: bordaT, roughness: c.dourada ? 0.42 : 0.85, metalness: c.dourada ? 0.25 : 0, side: T.DoubleSide });   /* a pilha da esquerda é espelhada (winding invertido) */ this.mats.push(bordaM); this.bordaT = bordaT;
      this.mE = papelM(null); this.mD = papelM(null);
      this.pE = new T.Mesh(new T.BufferGeometry(), this.mE); this.pD = new T.Mesh(new T.BufferGeometry(), this.mD);
      this.bE = new T.Mesh(new T.BufferGeometry(), bordaM); this.bD = new T.Mesh(new T.BufferGeometry(), bordaM);
      [this.pE, this.pD, this.bE, this.bD].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.userData.parte = 'folhas'; G.add(m); });
      this.pE.userData.lado320 = -1; this.pD.userData.lado320 = 1;
      /* [378ª] CALHA: entre as duas pilhas ficava um vão de 4 mm, por onde se via o fundo da capa (uma linha preta ou marrom no meio do livro sempre que
         a fita saía). Num livro costurado as duas páginas são a mesma folha dobrada: agora o papel passa pela calha; no miolo de cada caderno (de 16
         em 16 folhas) aparecem os pontos da costura. */
      const calM = new T.MeshStandardMaterial({ color: new T.Color(c.papel || '#f3ead6').multiplyScalar(0.62), roughness: 0.95, metalness: 0 }), fioM = new T.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.8 }); this.mats.push(calM, fioM);
      const cal = new T.Mesh(new T.PlaneGeometry(2 * g0 + 0.0003, ph), calM); cal.rotation.x = -PI / 2; cal.position.y = this.yb + 0.00015; cal.receiveShadow = true; cal.userData.parte = 'folhas'; G.add(cal);
      { const v = [], ix = []; for (let i = 0; i < 5; i++) { const z = ph * (-0.38 + 0.19 * i), l = ph * 0.065, n = v.length / 3; v.push(-0.0004, 0, z - l, 0.0004, 0, z - l, 0.0004, 0, z + l, -0.0004, 0, z + l); ix.push(n, n + 2, n + 1, n, n + 3, n + 2); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(ix); q.computeVertexNormals(); this.fio = new T.Mesh(q, fioM); this.fio.position.y = this.yb + 0.0004; this.fio.userData.parte = 'folhas'; G.add(this.fio); }
      /* folha que vira: frente e verso na mesma malha (dois materiais, lados opostos) */
      this.mF = papelM(null); this.mF.side = T.FrontSide; this.mV = papelM(null); this.mV.side = T.BackSide;
      const NU = 28, NV = 6; this.NU = NU; this.NV = NV;
      this.gF = grade(T, NU, NV, () => [0, 0, 0], (u, v) => [u, 1 - v]);
      /* [375ª E] "Ao se ficar bem perto da bíblia com a gravidade desligada, mesmo apertando o E para virar a página, a animação de virada de
         página não aconteceu." — a folha nascia com todos os pontos na origem e a esfera que o motor usa para saber se a malha está à vista
         ficava com raio ZERO no meio da lombada: de perto, com a lombada fora da tela, a folha era descartada. Agora a esfera cobre todo o
         percurso da folha (de um lado ao outro). */
      this.gF.boundingSphere = new T.Sphere(new T.Vector3(0, this.yb + pw * 0.35, 0), Math.hypot(pw + g0, ph / 2) * 1.12 + pw * 0.35);
      this.fF = new T.Mesh(this.gF, this.mF); this.fV = new T.Mesh(this.gF, this.mV); this.fG = new T.Group(); this.fG.visible = false; G.add(this.fG);
      /* [375ª E] a folha que vira fica num GRUPO próprio, escondido quando o livro está parado. Antes escondiam-se as duas malhas, e o corte por setor
         do motor (engine3d › _corteSetores) as mostrava de novo a cada quadro: uma folha em branco (ou da abertura anterior) ficava pousada por
         cima da página certa. O motor mexe na malha; o grupo é só deste módulo. Ela também não é alvo da mira (a página de baixo é). */
      [this.fF, this.fV].forEach((m) => { m.castShadow = true; m.userData.parte = 'folhas'; m.raycast = () => {}; this.fG.add(m); });
      /* fita marcadora */
      if (c.fita) { const fm = new T.MeshStandardMaterial({ color: c.fita, roughness: 0.6, side: T.DoubleSide }); this.mats.push(fm); this.fitaM = new T.Mesh(new T.PlaneGeometry(0.006, ph * 0.62), fm); this.fitaM.userData.parte = 'fita'; this.fitaM.castShadow = true; G.add(this.fitaM); this._fitaX = 1; }
      this.volume(); this.atualizarTex();
    }
    /** pilhas com o volume da abertura k (o papel virado vai para a esquerda) */
    volume(k) {
      const T = this.T, c = this.c, kk = k == null ? this.k : k, [hE, hD] = this.alturas(kk), yb = this.yb, g0 = 0.002, pw = c.pw, ph = c.ph;
      this.hE = hE; this.hD = hD; if (this.fio) this.fio.visible = kk % 16 === 8;
      const top = (s, h) => grade(T, 26, 2, (u, v) => [s * (g0 + u * pw), yb + perfilY(u, h, this.bojo(h)) + 0.0002, (v - 0.5) * ph], (u, v) => [s > 0 ? u : 1 - u, 1 - v]);
      [[this.pE, -1, hE], [this.pD, 1, hD]].forEach(([m, s, h]) => { m.geometry.dispose(); m.geometry = top(s, h); });
      [[this.bE, -1, hE], [this.bD, 1, hD]].forEach(([m, s, h]) => { m.geometry.dispose(); m.geometry = bordaPilha(T, s, pw, ph, g0, yb, h, this.bojo(h), 20); });
      /* [365ª] "A fita de marcação de página deve ser realista quanto a sua posição entre as folhas": presa no alto da lombada (cabeça), corre
         pela calha ENTRE as duas páginas abertas (é ela que marca esta abertura), sai pelo pé do livro, dobra sobre a borda da capa e o rabo
         deita na mesa — uma tira contínua, sem flutuar */
      if (this.fitaM) this._fita();
    }
    /* [374ª F] FITA MARCADORA. Pedido: "Verifique algum jeito de a fita de marcação ser reposicionada na mudança de página. Ela ser tirada e,
       depois de alguns instantes sem trocar de página, ela é reposicionada. Ela também não deve ficar voando, mas sim fixa ao livro. Pesquise
       sobre como essas fitas são colocadas na construção de um livro" — na encadernação a fita é COLADA na lombada, junto da cabeça do miolo
       (antes do revestimento da lombada e do cabeceado), fica entre o miolo e a capa e sai pelo pé; a ponta colada não se mexe. Aqui: a fita
       nasce sempre no mesmo ponto (cabeça da lombada). Parada, corre pela calha da abertura atual e o rabo sai pelo pé e deita na mesa; ao
       começar a folhear ela é TIRADA (sai da calha, passa por cima da cabeça das folhas e deita atrás do livro) e, depois de 1,4 s sem virar
       folha, volta para a calha da nova abertura — uma transição contínua (os dois caminhos têm os mesmos pontos, reamostrados pelo
       comprimento). */
    /* [378ª] "as animações do separador de páginas" — filmada quadro a quadro, a fita ENCOLHIA: cada ponto ia em linha reta do lugar dela até atrás do
       livro, e no meio do caminho tinha metade do comprimento, dobrada no ar. No púlpito, a ponta atravessava a régua de madeira que segura o livro.
       Agora ela tem sempre o mesmo comprimento: é puxada pela ponta e se dobra sobre si (uma volta de 9 mm de raio, que corre pela calha), como quem
       tira a fita do livro; fora, fica atrás da cabeça das folhas (na mesa, faz a curva e acompanha o livro; no púlpito, passa da borda e pende). Ao
       virar a folha da direita ela é tirada pelo lado esquerdo, e vice-versa: a folha não passa por dentro dela. Presa sempre na cabeça da lombada. */
    _caminhosFita() {
      const c = this.c, yb = this.yb, g0 = 0.002, pw = c.pw, ph = c.ph, w = 0.0065, b = c.beira, q = this._fitaX == null ? 1 : this._fitaX, xs = 0.0026 * q;
      const yc = (x) => { const h = x > 0 ? this.hD : this.hE; return yb + 0.0006 + perfilY(Math.max(0, (Math.abs(x) - g0) / pw), h || 0.001, this.bojo(h || 0.001)); };
      const yG = Math.max(yc(xs - w / 2 - 0.001 * Math.max(0, -q)), yc(xs + w / 2 + 0.001 * Math.max(0, q))), zB = ph / 2 + 0.0035, anc = [xs, yb + 0.0004, -ph / 2 + 0.003], sn = b ? Math.sin(b.incl) : 0, cs = b ? Math.cos(b.incl) : 1;
      const A = [anc, [xs, yG, -ph / 2 + 0.006], [xs, yG, ph / 2 - 0.002], [xs, yG - 0.0008, zB]];
      if (b) A.push([xs, b.h * 0.75, b.z0 - 0.004], [xs, b.h + 0.0008, b.z0 + 0.001], [xs, b.h + 0.0008, b.z1 - 0.001], [xs, b.h - 0.0015, b.z1 + 0.001], [xs, b.h - 0.0015 - 0.065 * cs, b.z1 + 0.001 + 0.065 * sn]);
      else { const cauda = Math.min(0.06, ph * 0.27); A.push([xs, Math.max(0.0012, yG * 0.45), zB + 0.0035], [xs, 0.0009, zB + 0.006], [xs, 0.0007, zB + 0.006 + cauda]); }
      const yT = yb + Math.max(perfilY(0.02, this.hD || 0.001, this.bojo(this.hD || 0.001)), perfilY(0.02, this.hE || 0.001, this.bojo(this.hE || 0.001))) + 0.0015, zH = -ph / 2 - 0.003;
      const B = [anc, [xs, yT, -ph / 2 + 0.001], [xs, yT + 0.0004, zH], [xs, Math.max(0.0012, yT * 0.45), zH - 0.0035], [xs, 0.0009, zH - 0.006]];
      if (b) B.push([xs, 0.0009, b.zt - 0.0004], [xs, -0.0006, b.zt - 0.0012], [xs, -b.esp, b.zt - 0.0012], [xs, -b.esp - 0.1 * cs, b.zt - 0.0012 + 0.1 * sn]);
      else { const R = 0.016, z = zH - 0.016; B.push([xs, 0.0008, z]); for (let i = 1; i <= 6; i++) { const t = i / 6 * PI / 2; B.push([xs + R * (1 - Math.cos(t)), 0.0008, z - R * Math.sin(t)]); } B.push([xs + R + 0.05, 0.0008, z - R]); }
      return [A, B];
    }
    _fita() {
      const T = this.T; if (!this.fitaM) return;
      const a = this.fitaA == null ? (this.fitaA = 1) : this.fitaA, N = 96, w = 0.0065, e = a * a * (3 - 2 * a);
      /* ponto a uma distância d do começo do caminho; depois do fim, segue reto */
      const reta = (P) => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return { C, L: C[C.length - 1], em(d) { let i = 1; while (i < C.length - 1 && C[i] < d) i++; const u = (d - C[i - 1]) / Math.max(1e-9, C[i] - C[i - 1]), p = P[i - 1], q = P[i]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]; } }; };
      const [PA, PB] = this._caminhosFita(), A = reta(PA), B = reta(PB), L = A.L, s = L * e, r = 0.009 * Math.min(1, 7 * e, 7 * (1 - e)), volta = PI * r, pts = [];
      const p0 = A.em(s), p1 = A.em(Math.max(0, s - 0.003)), dl = Math.hypot(p0[1] - p1[1], p0[2] - p1[2]) || 1, ty = s > 0.003 ? (p0[1] - p1[1]) / dl : 0, tz = s > 0.003 ? (p0[2] - p1[2]) / dl : 1;
      /* amostras: de espaço em espaço, mais todos os cantos dos caminhos (sem eles a fita cortava a quina da régua do púlpito por dentro da madeira) */
      const D = []; for (let k = 0; k <= 44; k++) D.push(L * k / 44); for (let k = 0; k <= 10 && r > 1e-6; k++) D.push(s + volta * k / 10); PA.forEach((q, i) => { D.push(A.C[i]); if (A.C[i] < s) D.push(2 * s + volta - A.C[i]); }); PB.forEach((q, i) => D.push(2 * s + volta + B.C[i])); D.sort((x, y) => x - y);
      const TS = []; D.forEach((d) => { if (d >= 0 && d <= L && (!TS.length || d - TS[TS.length - 1] > 2e-4)) TS.push(d); }); while (TS.length > N) TS.splice(2, 1); while (TS.length < N) TS.push(L);
      for (let k = 0; k < N; k++) {
        const t = TS[k]; if (t <= s) { pts.push(A.em(t)); continue; } const u = t - s;
        if (u < volta) { const f = u / r, x = r * Math.sin(f), y = r * (1 - Math.cos(f)); pts.push([p0[0], p0[1] + ty * x + tz * y, p0[2] + tz * x - ty * y]); continue; }
        const v = u - volta; if (v <= s) { const q = A.em(s - v); pts.push([q[0], q[1] + 2 * r, q[2]]); } else { const q = B.em(v - s); pts.push([q[0], q[1] + 2 * r * Math.exp(-(v - s) / 0.02), q[2]]); }
      }
      /* largura: na horizontal, de través ao caminho, sem torcer de um ponto para o outro */
      const pos = [], uv = [], idx = []; let wx = 1, wz = 0;
      pts.forEach((q, i) => {
        const m = pts[Math.min(N - 1, i + 1)]; let n0 = i - 1; while (n0 > 0 && TS[n0] >= TS[i]) n0--; const n = pts[Math.max(0, n0)], dx = m[0] - n[0], dz = m[2] - n[2], h = Math.hypot(dx, dz), tot = Math.hypot(h, m[1] - n[1]); if (h > tot * 0.35 && h > 1e-7) { let ax = dz / h, az = -dx / h; if (ax * wx + az * wz < 0) { ax = -ax; az = -az; } wx = ax; wz = az; }
        const fim = TS[i] >= L ? 0.0045 : 0, gx = tot ? dx / tot * fim : 0, gy = tot ? (m[1] - n[1]) / tot * fim : 0, gz = tot ? dz / tot * fim : 0;   /* ponta cortada em diagonal, para não desfiar */
        pos.push(q[0] - wx * w / 2 - gx, q[1] - gy, q[2] - wz * w / 2 - gz, q[0] + wx * w / 2, q[1], q[2] + wz * w / 2); uv.push(0, i, 1, i); if (i) { const b0 = (i - 1) * 2; idx.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3); }
      });
      let geo = this.fitaM.geometry; this._fitaPts = pts;
      if (geo && geo.attributes.position && geo.attributes.position.count === pos.length / 3) { geo.attributes.position.array.set(pos); geo.attributes.position.needsUpdate = true; }
      else { if (geo) geo.dispose(); geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); this.fitaM.geometry = geo; }
      geo.computeVertexNormals(); geo.computeBoundingSphere();
    }
    _tickFita(dt) {
      if (!this.fitaM) return; const agora = performance.now(), V = this.vira || this._corr;
      if (V || (this.fantasmas && this.fantasmas.length)) this._tVirou374 = agora;
      const alvo = this._tVirou374 && agora - this._tVirou374 < 1400 ? 0 : 1, a = this.fitaA == null ? 1 : this.fitaA, xa = V && V.dir > 0 && a > 0 ? -1.6 : 1, x = this._fitaX == null ? 1 : this._fitaX, xn = a > 0 || alvo ? x + cl(xa - x, -dt * 26, dt * 26) : 1;
      if (a === alvo && x === xn) return; this._fitaX = xn;
      this.fitaA = alvo > a ? Math.min(1, a + dt * 1.35) : Math.max(0, a - dt * 3.2);   /* tirar é rápido; recolocar, devagar */
      this._fita();
    }
    /* [374ª F] "Otimize o folhear e a impressão dos textos" — as páginas da próxima e da anterior abertura são desenhadas quando o navegador
       está ocioso (requestIdleCallback), não no meio do próximo folhear (desenhar uma página da Bíblia custa alguns milissegundos) */
    _preparar() {
      const ric = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60)); clearTimeout(this._prepT);
      this._prepT = setTimeout(() => ric((dl) => { if (this.morto) return; const k = this.k, lst = [2 * k + 1, 2 * k + 2, 2 * k - 3, 2 * k - 2].filter((i) => i >= 0 && i < this.nFolhas * 2 && !this.tex.has(i));
        for (const i of lst) { if (this.vira || this._corr || (dl && dl.timeRemaining && dl.timeRemaining() < 4)) break; this.textura(i); } }, { timeout: 1500 }), 250);
    }
    atualizarTex() { const L = 2 * this.k - 1, R = 2 * this.k; this.mE.map = this.textura(L); this.mD.map = this.textura(R); this.mE.needsUpdate = this.mD.needsUpdate = true; }   /* [378ª] a textura já nasce marcada para envio: marcar de novo mandava as duas páginas à placa a cada folha virada */
    /** vira uma folha: dir +1 (para a frente: a folha da direita vai para a esquerda) ou −1; rapido = duração menor (busca) */
    virar(dir, opc) {
      const o = opc || {};
      if (this._corr) { this._fimCorrida(); }
      /* [365ª] "Se os cliques forem mais rápidos que uma única folheada, o início de um novo folheamento deve dar-se no clique e não esperar
         terminar": com imediato (clique/E/botões), a folha que está no ar segue sozinha (fantasma) e a nova começa já */
      if (this.vira && o.imediato) { const alvo0 = this.vira.fim + dir; if (alvo0 < 0 || alvo0 > this.nFolhas) return false; this._fantasma(); }
      const alvo = this.k + dir; if (alvo < 0 || alvo > this.nFolhas) return false;
      if (this.vira) { this.fila.push([dir, o]); return true; }
      const T = this.T, dur = o.dur || 0.85;
      /* páginas: frente da folha = a página da direita (R = 2k); verso = 2k+1. Para trás: a folha vem da esquerda (frente 2k−2, verso 2k−1) */
      const kf = dir > 0 ? this.k : this.k - 1;
      this.mF.map = this.textura(2 * kf); const vt = this.textura(2 * kf + 1).clone(); vt.wrapS = T.RepeatWrapping; vt.repeat.x = -1; vt.offset.x = 1; vt.needsUpdate = true;
      if (this.mV.map && this.mV.map !== vt && this.mV.map.userData && this.mV.map.userData.clone320) this.mV.map.dispose(); vt.userData = { clone320: true }; this.mV.map = vt; this.mF.needsUpdate = this.mV.needsUpdate = true;
      /* debaixo da folha: o que aparece quando ela sai */
      if (dir > 0) { this.mD.map = this.textura(2 * this.k + 2); this.volume(this.k); this._hD0 = this.alturas(this.k + 1)[1]; }
      else { this.mE.map = this.textura(2 * this.k - 3); this._hE0 = this.alturas(this.k - 1)[0]; }
      this.vira = { dir, p: 0, dur, kf, fim: alvo };
      this.fG.visible = true; this.passoFolha(0);
      return true;
    }
    /** deformação da folha: gira em torno da lombada; a ponta livre atrasa (curva) e o canto do pé adianta (diagonal) */
    passoFolha(p0, V0, geo) {
      const c = this.c, V = V0 || this.vira, yb = this.yb, g0 = 0.002, pw = c.pw, ph = c.ph, e = suave(p0), dir = V.dir;
      const [hE1, hD1] = this.alturas(V.kf + 1), [hE0, hD0] = this.alturas(V.kf);
      const hR = hD0, hL = hE1;   /* a folha sai do topo da direita (com kf folhas à esquerda) e pousa no topo da esquerda (kf+1) */
      const pp = dir > 0 ? e : 1 - e, w = Math.sin(PI * pp), cur = 0.75 * w;
      grade(this.T, this.NU, this.NV, (u, v) => {
        const r = u ? g0 + u * pw : 0;   /* [378ª] a borda de dentro fica no meio da calha: ficava presa a 2 mm dela, e em pé via-se um vão embaixo da folha */
        const phi = PI * pp - cur * Math.pow(u, 1.4) * (1 + 0.6 * (v - 0.5)) * (dir > 0 ? 1 : -1) * 0.9;
        const yR = yb + perfilY(u, hR, this.bojo(hR)) + 0.0008, yL = yb + perfilY(u, hL, this.bojo(hL)) + 0.0008;
        /* [374ª F] "O folhear está com a folha voando, próximo da ligação com o livro. Deve ser como se a folha estivesse ligada ao livro como é
           no real." — o eixo do giro ficava a 1/4 da espessura do miolo ACIMA da calha (até ~7 mm no ar junto da lombada). Agora a folha
           nasce na calha (presa na costura) e, onde a curva passaria por dentro de uma das pilhas, fica por cima dela. */
        const yh = yb + 0.0008;
        const ax = Math.cos(phi) * r, ay = yh + Math.sin(phi) * r;
        const bx = (1 - pp) * r + pp * -r, by = (1 - pp) * yR + pp * yL;
        const x = bx + (ax - bx) * w; let y = by + (ay - by) * w;
        const uu = (Math.abs(x) - g0) / pw; if (uu > 0) { const hh = x > 0 ? hR : hL; const ys = yb + perfilY(Math.min(1, uu), hh, this.bojo(hh)) + 0.0006; if (y < ys) y = ys; }
        return [x, y, (v - 0.5) * ph];
      }, null, geo || this.gF);
    }
    /** [365ª] a folha no ar vira "fantasma" (malha e materiais próprios) e termina sozinha; o estado do livro já passa para a abertura seguinte */
    _fantasma() {
      const V = this.vira; if (!V) return; const T = this.T;
      const copia = (m) => { const u = m.userData; m.userData = {}; const c = m.clone(); m.userData = u; c.userData = { manterTextura: true }; return c; };   /* o userData é copiado como texto: com as texturas do foco dentro dele, travaria */
      const geo = this.gF.clone(), mF = copia(this.mF), mV = copia(this.mV); mF.map = this.mF.map; mV.map = this.mV.map; this.mV.map = null;
      const a = new T.Mesh(geo, mF), b = new T.Mesh(geo, mV); [a, b].forEach((m) => { m.castShadow = true; m.userData.parte = 'folhas'; this.grp.add(m); });
      (this.fantasmas = this.fantasmas || []).push({ V: Object.assign({}, V), geo, a, b, mF, mV });
      this.k = V.fim; this.vira = null; this.fG.visible = false; this.volume(); this.atualizarTex();
      if (this.aoVirar) try { this.aoVirar(this.k); } catch (e) { /* ignora */ }
    }
    _tickFantasmas(dt) {
      const F = this.fantasmas; if (!F || !F.length) return;
      for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.V.p = Math.min(1, f.V.p + dt / f.V.dur); this.passoFolha(f.V.p, f.V, f.geo);
        if (f.V.p >= 1) { this.grp.remove(f.a); this.grp.remove(f.b); f.geo.dispose(); f.mF.dispose(); if (f.mV.map && f.mV.map.userData && f.mV.map.userData.clone320) f.mV.map.dispose(); f.mV.dispose(); F.splice(i, 1); } }
    }
    /** [365ª] "ao pressionar 'Gênesis' ou 'Apocalipse' está surgindo a espessura do lado de repente. Deveria ir enchendo um lado e esvaziando o
        outro, numa animação, da primeira folha até a última, de capa a capa": corrida — as pilhas mudam folha a folha enquanto as folhas passam
        (em branco, rápidas: desenhar cada página custaria caro); no fim, as páginas de verdade */
    corrida(k, dur) {
      k = cl(Math.round(k), 0, this.nFolhas); if (k === this.k) return;
      if (this.vira) { this.vira.p = 1; this.tick(0); this.fila = []; }
      const d = Math.abs(k - this.k); this._corr = { de: this.k, para: k, t: 0, dur: dur || Math.min(3.2, 0.9 + d / 420), kv: -1, dir: Math.sign(k - this.k) };
      /* [375ª E] "algumas páginas aparecem com a textura errada": na corrida as folhas passavam EM BRANCO, e como ela era contada em quadros (não em
         segundos) num PC lento a página ficava branca por vários segundos. Agora as folhas que passam já trazem o texto da abertura de destino
         (são as duas páginas que seriam desenhadas de qualquer jeito no fim: não custa nada a mais) e o tempo é o do relógio (ver tick) */
      if (this.mV.map && this.mV.map.userData && this.mV.map.userData.clone320) this.mV.map.dispose();
      const tE = this.textura(2 * k - 1), tD = this.textura(2 * k), vt = tE.clone(); vt.wrapS = this.T.RepeatWrapping; vt.repeat.x = -1; vt.offset.x = 1; vt.needsUpdate = true; vt.userData = { clone320: true };
      this.mE.map = tE; this.mD.map = tD; this.mF.map = tD; this.mV.map = vt; this.mE.needsUpdate = this.mD.needsUpdate = this.mF.needsUpdate = this.mV.needsUpdate = true;
      this.fG.visible = true;
    }
    _tickCorrida(dt) {
      const C = this._corr; if (!C) return; C.t = Math.min(C.dur, C.t + dt); const e = suave(C.t / C.dur), kc = Math.round(C.de + (C.para - C.de) * e);
      if (kc !== C.kv) { C.kv = kc; this.volume(kc); }
      const pp = (C.t * 7) % 1, kf = C.dir > 0 ? Math.min(kc, this.nFolhas - 1) : Math.max(0, kc - 1);
      this.passoFolha(pp, { dir: C.dir, p: pp, kf, fim: kf + 1 });
      if (C.t >= C.dur) this._fimCorrida();
    }
    _fimCorrida() { const C = this._corr; if (!C) return; this._corr = null; this.k = C.para; this.fG.visible = false; this.volume(); this.atualizarTex(); if (this.aoVirar) try { this.aoVirar(this.k); } catch (e) { /* ignora */ } }
    tick(dt) {
      /* [375ª E] com 3 a 8 quadros por segundo o "dt" do 3D vem limitado e uma virada de 0,85 s levava vários segundos: vale o relógio */
      if (dt > 0) { const ag = performance.now(), real = this._tRel375 ? (ag - this._tRel375) / 1000 : dt; this._tRel375 = ag; if (dt >= 0.03 && real > dt && real < 8) dt = Math.min(0.34, real); }
      this._tickFantasmas(dt); this._tickFita(dt); if (this._corr) { this._tickCorrida(dt); return; }
      const V = this.vira; if (!V) return;
      V.p = Math.min(1, V.p + dt / V.dur); this.passoFolha(V.p);
      if (V.p >= 1) {
        this.k = V.fim; this.vira = null; this.fG.visible = false;
        this.volume(); this.atualizarTex();
        if (this.aoVirar) try { this.aoVirar(this.k); } catch (e) { /* ignora */ }
        const prox = this.fila.shift(); if (prox) this.virar(prox[0], prox[1]); else this._preparar();
      }
    }
    /** vai até a abertura k folheando rápido (até 12 folhas animadas; o resto pula) */
    irPara(k, opc) {
      k = cl(Math.round(k), 0, this.nFolhas); this.fila = []; if (this._corr) this._fimCorrida(); if (this.vira) { this.vira.p = 1; this.tick(0); this.fila = []; }
      const d = k - this.k; if (!d) return;
      if (Math.abs(d) > 14 && !(opc && opc.corrida === false)) { this.corrida(k, opc && opc.dur); return; }   /* [365ª] folheia de verdade (pilhas enchendo/esvaziando) */
      const anim = Math.min(Math.abs(d), (opc && opc.max) || 10), salto = d - Math.sign(d) * anim;
      if (salto) { this.k += salto; this.volume(); this.atualizarTex(); }
      for (let i = 0; i < anim; i++) this.virar(Math.sign(d), { dur: Math.max(0.12, 0.5 / Math.sqrt(anim)) });
    }
    /* [378ª] fechar o livro (ou o estudo) logo depois de folhear: a preparação das páginas vizinhas ainda rodava e desenhava texturas que ninguém
       liberava; e as folhas no ar deixavam os materiais delas na memória */
    dispose() { this.morto = true; clearTimeout(this._prepT); (this.fantasmas || []).forEach((f) => { f.mF.dispose(); if (f.mV.map && f.mV.map.userData && f.mV.map.userData.clone320) f.mV.map.dispose(); f.mV.dispose(); }); this.fantasmas = []; this.vira = this._corr = null; this.fila = [];
      this.tex.forEach((t) => t.dispose()); this.tex.clear(); if (this.mV && this.mV.map && this.mV.map.userData && this.mV.map.userData.clone320) this.mV.map.dispose(); if (this.bordaT) this.bordaT.dispose(); this.mats.forEach((m) => m.dispose()); this.grp.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (this.grp.parent) this.grp.parent.remove(this.grp); }
  }

  /* ═════════════════════════════ ROLO DE PAPIRO ═════════════════════════════ */
  class RoloRT {
    constructor(T, obj, raiz, cfg) {
      this.T = T; this.obj = obj; this.raiz = raiz; this.c = cfg; this.grp = new T.Group(); raiz.add(this.grp);
      this.L = cfg.comp || 4.0; this.esp = 0.00025; this.s = cl(+obj.roloPos || 0.2, 0, 1); this.alvo = this.s; this.mats = [];
      const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 512; this.cv = cv; this.desenhar();
      this.tex = new T.CanvasTexture(cv); this.tex.colorSpace = T.SRGBColorSpace; this.tex.wrapS = T.ClampToEdgeWrapping;
      const pap = new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex, roughness: 0.9, side: T.DoubleSide }); this.mats.push(pap);
      const rolo = new T.MeshStandardMaterial({ color: 0xd8c08a, roughness: 0.9 }), umb = new T.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.7 }); this.mats.push(rolo, umb);
      this.vis = cfg.vis || 0.5; this.h = cfg.h || 0.3;
      this.faixa = new T.Mesh(new T.PlaneGeometry(this.vis, this.h, 1, 1), pap); this.faixa.rotation.x = -PI / 2; this.faixa.position.y = 0.012; this.faixa.userData.parte = 'papiro'; this.grp.add(this.faixa);
      this.rE = new T.Mesh(new T.CylinderGeometry(1, 1, this.h, 28), rolo); this.rD = new T.Mesh(new T.CylinderGeometry(1, 1, this.h, 28), rolo);
      [this.rE, this.rD].forEach((m, i) => { m.rotation.x = PI / 2; m.userData.parte = 'rolo'; m.castShadow = true; this.grp.add(m); const u = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, this.h + 0.07, 10), umb); u.rotation.x = PI / 2; u.userData.parte = 'umbigo'; m.userData.umb = u; this.grp.add(u); });
      this.aplicar();
    }
    desenhar() {
      const g = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height; g.fillStyle = '#d9c38f'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? 'rgba(120,90,40,.12)' : 'rgba(255,240,200,.15)'; g.fillRect(0, (i * 37) % H, W, 1); }   /* fibras horizontais do papiro */
      for (let x = 0; x < W; x += 210) { g.fillStyle = 'rgba(90,60,20,.18)'; g.fillRect(x, 0, 3, H); }   /* emendas das folhas (kollemata) */
      g.fillStyle = '#2a1a0a'; g.font = '22px Georgia, serif'; g.textBaseline = 'top';
      const txt = (this.obj.livroTexto || TEXTO_PADRAO).replace(/^#\s*/gm, '').split(/\s+/); let w = 0, col = 0, lin = 0, x0 = 60;
      const colW = 330, gap = 70, lh = 30, maxL = Math.floor((H - 70) / lh);
      txt.forEach((p) => { const pw = g.measureText(p + ' ').width; if (w + pw > colW) { w = 0; lin++; } if (lin >= maxL) { lin = 0; col++; w = 0; } g.fillText(p, x0 + col * (colW + gap) + w, 36 + lin * lh); w += pw; });
      this.cols = col + 1;
    }
    raio(lenEnrolado) { return Math.sqrt(0.012 * 0.012 + lenEnrolado * this.esp / PI); }
    aplicar() {
      const vis = this.vis, Lr = Math.max(0, this.L - vis), eE = this.s * Lr, eD = (1 - this.s) * Lr, rE = this.raio(eE), rD = this.raio(eD);
      this.rE.scale.set(rE, 1, rE); this.rD.scale.set(rD, 1, rD);
      this.rE.position.set(-vis / 2 - rE * 0.7, rE, 0); this.rD.position.set(vis / 2 + rD * 0.7, rD, 0);
      this.rE.userData.umb.position.copy(this.rE.position); this.rD.userData.umb.position.copy(this.rD.position);
      this.rE.rotation.y = eE / rE; this.rD.rotation.y = -(eD / rD);   /* o rolo gira em torno do próprio eixo conforme o papiro passa */
      /* a faixa visível mostra o trecho [s·(L − vis), +vis] do papiro */
      this.tex.repeat.x = vis / this.L; this.tex.offset.x = (this.s * Lr) / this.L; this.tex.needsUpdate = true;
    }
    virar(dir) { const passo = 0.42 / Math.max(0.5, this.L - this.vis); this.alvo = cl(this.alvo + dir * passo, 0, 1); return true; }
    irPara(f) { this.alvo = cl(f, 0, 1); }
    tick(dt) { if (Math.abs(this.alvo - this.s) < 1e-4) return; this.s += cl(this.alvo - this.s, -dt * 0.35, dt * 0.35); this.aplicar(); if (Math.abs(this.alvo - this.s) < 1e-4 && this.aoVirar) this.aoVirar(this.s); }
    get k() { return this.s; }
    dispose() { this.tex.dispose(); this.mats.forEach((m) => m.dispose()); this.grp.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (this.grp.parent) this.grp.parent.remove(this.grp); }
  }

  /* ═════════════════════════════ OBJETO 'livro' ═════════════════════════════ */
  const MODELOS_LIVRO = {
    capa_dura: { rotulo: 'Livro de capa dura (aberto, 240 páginas, papel off-white 90 g/m²)', w: 0.33, d: 0.24, h: 0.03, capa: { tipo: 'dura', cor: 0x1f3a5f, esp: 0.0025 }, pw: 0.155, ph: 0.225, pag: 240, espFolha: 0.00011, papel: '#f4ecd8', fita: 0x8b1d2c },
    brochura: { rotulo: 'Brochura (capa flexível, 180 páginas, papel 75 g/m²)', w: 0.29, d: 0.21, h: 0.02, capa: { tipo: 'flexivel', cor: 0xd97706, esp: 0.0004 }, pw: 0.14, ph: 0.21, pag: 180, espFolha: 0.0001, papel: '#f7f3ea' },
    pergaminho: { rotulo: 'Códice de pergaminho (tábuas de madeira com couro, fechos de latão, 160 fólios)', w: 0.5, d: 0.36, h: 0.06, capa: { tipo: 'pergaminho', cor: 0x5a2e14, esp: 0.012 }, pw: 0.23, ph: 0.33, pag: 320, espFolha: 0.00022, papel: '#e9dcc0', bojo: 1.4 },
    papiro: { rotulo: 'Rolo de papiro (4 m, ~20 folhas coladas; lido desenrolando)', w: 0.9, d: 0.32, h: 0.08, rolo: true, comp: 4.0, h3: 0.3 },
  };
  function cfgLivro(obj, m) {
    /* sem texto próprio: o texto de exemplo em capítulos, repetido até encher o livro (as páginas não ficam em branco) */
    let txt = obj.livroTexto; if (!txt) { const base = paginar(TEXTO_PADRAO, { larg: 400, linhas: 26 }).length || 1, n = Math.max(1, Math.ceil((m.pag || 100) / base)); txt = Array.from({ length: n }, (_, i) => '# Capítulo ' + (i + 1) + '\n' + TEXTO_PADRAO.replace(/^# .*$/m, '')).join('\n'); }
    const pags = paginar(txt, { larg: 400, linhas: 26 });
    const tot = Math.max(m.pag || 0, 2 * Math.ceil((pags.length + 2) / 2));
    return { pw: m.pw, ph: m.ph, folhas: tot / 2, espFolha: m.espFolha, capa: m.capa, papel: m.papel, fita: m.fita, bojo: m.bojo, texW: 512, texH: Math.round(512 * m.ph / m.pw),
      pagina: (idx, g, W, H) => {
        const titulo = (obj.nome && !/^Livro(\.\d+)?$/.test(obj.nome) ? obj.nome : 'Da folha ao livro');
        if (idx === 0) { desenharPagina(g, W, H, [], null, { papel: m.papel, direita: true }); g.fillStyle = '#2b2118'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(W * 0.07) + 'px Georgia, serif'; g.fillText(titulo, W / 2, H * 0.38); g.font = 'italic ' + Math.round(W * 0.035) + 'px Georgia, serif'; g.fillText('— ' + (m.capa.tipo === 'pergaminho' ? 'códice' : 'livro') + ' —', W / 2, H * 0.45); return; }
        const n = idx - 1; desenharPagina(g, W, H, pags[n] || [], idx, { papel: m.papel, direita: idx % 2 === 0, cab: pags[n] ? titulo : '', linhasPorPag: 26 });
      } };
  }
  function livroFechado(P, c, m) {
    const { K } = c, t = m.pag * m.espFolha / 2, e = m.capa.esp;
    P.caixa(m.pw + 0.004, e, m.ph + 0.008, 0, e / 2, 0, K.plastico(m.capa.cor, 0.55), { semArred: true });
    P.caixa(m.pw, t, m.ph, -0.001, e + t / 2, 0, K.papel(0xf2ead8), { semArred: true });
    P.caixa(m.pw + 0.004, e, m.ph + 0.008, 0, e * 1.5 + t, 0, K.plastico(m.capa.cor, 0.55), { semArred: true });
    P.caixa(0.004, t + 2 * e, m.ph + 0.008, -(m.pw / 2 + 0.002), (t + 2 * e) / 2, 0, K.plastico(m.capa.cor, 0.5), { semArred: true });   /* lombada */
  }
  function depoisLivro(g, c, m) {
    const obj = c.obj, T = c.T; if (!obj) return;
    const ant = RTS.get(obj.id); if (ant) try { ant.dispose(); } catch (e) { /* ignora */ }
    if (obj.livroAberto === false && !m.rolo) return;
    const rt = m.rolo ? new RoloRT(T, obj, g, { comp: m.comp, vis: 0.46, h: m.h3 }) : new LivroRT(T, obj, g, cfgLivro(obj, m));
    rt.aoVirar = (k) => { const ch = m.rolo ? { roloPos: +k.toFixed(4) } : { livroPag: k }; Object.assign(obj, ch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, ch); } catch (e) { /* ignora */ } };
    RTS.set(obj.id, rt); g.userData.livro320 = rt;
    registrarMira375(g, obj);
  }
  /** [375ª E] "Ao colocar o objeto Bíblia no cenário, o 'E' […] não está imprimindo as páginas corretas" — uma das causas: o texto da Bíblia
      carrega DEPOIS de o motor montar o objeto, e as malhas do livro que nascem nessa hora não entravam na lista de alvos da mira
      (eng._pickMeshes): na primeira vez que a Bíblia era vista, o E não achava página nenhuma (só depois de sair e entrar no Ver em 3D).
      O motor registra os alvos logo depois do "depois()"; se o livro já nasceu junto, não há nada a fazer; se nasceu tarde, registra aqui. */
  function registrarMira375(g, obj) {
    let n = g; while (n && n.type !== 'Scene') n = n.parent; if (!n) return;   /* ainda fora da cena: o motor registra */
    const eng = window.View3D && View3D._engine; if (!eng || eng.scene !== n || !eng._pickMeshes) return;
    const pk = (eng.pickables || []).find((p) => p && p.type === 'object' && p.ref && (p.ref === obj || p.ref.id === obj.id)); if (!pk) return;
    const tem = new Set(eng._pickMeshes); g.traverse((x) => { if (!x.isMesh) return; x.userData.pick = pk; if (!tem.has(x)) eng._pickMeshes.push(x); });
    try { if (eng._setupCullMeshes) eng._setupCullMeshes(); } catch (e) { /* ignora */ }
  }
  CC.reg('livro', { rotulo: 'Livro (capa dura, brochura, códice de pergaminho, rolo de papiro) — folheável', icone: '📖', cat: 'cultura',
    modelos: Object.fromEntries(Object.entries(MODELOS_LIVRO).map(([k, m]) => [k, { rotulo: m.rotulo, w: m.w, d: m.d, h: m.h,
      build: (P, c) => { const o = c.obj || {}; if (!m.rolo && o.livroAberto === false) livroFechado(P, c, m); },
      depois: (g, c) => depoisLivro(g, c, m) }])),
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">📖 Livro</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="lv-ant">◀ Página</button><button type="button" class="btn secondary sm" id="lv-prox">Página ▶</button><button type="button" class="btn secondary sm" id="lv-abrir">' + (obj.livroAberto === false ? '📖 Abrir' : '📕 Fechar') + '</button></div>'
      + '<label class="map-panel-field" style="flex-direction:column;align-items:stretch"><span>Texto do livro (paginado sozinho; "# " no começo da linha = título)</span><textarea id="lv-texto" rows="5" style="width:100%;resize:vertical" placeholder="(vazio: o texto de exemplo sobre a história do papel e do livro)">' + esc(obj.livroTexto || '') + '</textarea></label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E mirando a página da direita vira para a frente; a da esquerda volta. Fechado: E abre.</div>'
      + '<button type="button" class="btn secondary sm" id="lv-estudo" style="margin-top:6px">🔬 Do papel ao livro (modo estudo)</button></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const rt = () => RTS.get(obj.id);
      const q = (s) => panel.querySelector(s);
      if (q('#lv-ant')) q('#lv-ant').onclick = () => { const r = rt(); if (r) r.virar(-1); };
      if (q('#lv-prox')) q('#lv-prox').onclick = () => { const r = rt(); if (r) r.virar(1); };
      if (q('#lv-abrir')) q('#lv-abrir').onclick = () => salvar({ livroAberto: obj.livroAberto === false });
      if (q('#lv-texto')) q('#lv-texto').onchange = (e) => salvar({ livroTexto: e.target.value });
      if (q('#lv-estudo')) q('#lv-estudo').onclick = () => estudo({ aba: 'livro3d' });
    },
  });

  /* E no livro (cenário): abrir; metade direita → próxima página; esquerda → volta */
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._livro320) return; I._livro320 = true;
    I.registrar({ id: 'livro320', prioridade: 27, alvo(m) {
      const o = m.obj; if (!o || !/^(livro|biblia)$/.test(o.tipo) || m.dist > 3) return null;
      const rt = RTS.get(o.id) || (window.Biblia320 && Biblia320.RTS && Biblia320.RTS.get(o.id));
      const abre = (ab) => () => { const ch = { livroAberto: ab }; Object.assign(o, ch); try { I.gravarObj(o.id, ch); } catch (e) { /* ignora */ } try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } };
      if (o.livroAberto === false || !rt) return { rotulo: 'abrir o livro', executar: abre(true) };
      /* [378ª] no sumário da Bíblia, mirando o nome de um livro, o E abria uma lista de escolha (ir para o livro / virar a página) em vez de ir */
      if (o.tipo === 'biblia' && m.ponto && window.Biblia320 && Biblia320.noSumario && Biblia320.noSumario(rt, m.ponto) >= 0) return null;
      let lado = 1; try { const raiz = m.raiz || null; if (raiz && m.ponto) { const p = raiz.worldToLocal(m.ponto.clone()); lado = p.x >= 0 ? 1 : -1; } } catch (e) { /* ignora */ }
      /* [378ª] na última página o E dizia "virar a página" e nada acontecia (e no rosto, "voltar"): não há mais folha; dali, o que se faz é fechar */
      if (rt.nFolhas != null && !rt.vira && !rt._corr && (lado > 0 ? rt.k >= rt.nFolhas : rt.k <= 0)) return { rotulo: 'fechar o livro', executar: abre(false) };
      return { rotulo: lado > 0 ? 'virar a página ▶' : '◀ voltar a página', executar: () => rt.virar(lado, { imediato: true }) };
    } });
  })();

  /* laço do cenário: folhas virando, rolos girando */
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._livro320) return; E._livro320 = true;
    E.porQuadro.push((dt) => { RTS.forEach((rt, id) => { try { if (rt.estudo320) return; if (!rt.grp.parent || !(function vivo(n) { while (n) { if (n.type === 'Scene') return true; n = n.parent; } return false; })(rt.grp)) { rt.dispose(); RTS.delete(id); return; } rt.tick(Math.min(0.1, dt || 0.016)); } catch (e) { /* ignora */ } }); });
  })();

  /* ═════════════════════════════ FÁBRICA DE PAPEL E CELULOSE ═════════════════════════════ */
  const A = (g, a) => { g.userData.anim320 = a; return g; };
  function texTela(K, chave, cor, linha, n) { return K.textura(chave, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = linha; g.lineWidth = 1; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } }, 256, 256); }
  function texPolpa(K) { return K.textura('polpa320', (g, w, h) => { g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = 'rgba(150,130,100,.35)'; g.beginPath(); const x = (i * 37.3) % w, y = (i * 91.7) % h, a = i * 1.7; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }, 256, 256); }
  function texPapel(K, chave, cor) { return K.textura(chave, (g, w, h) => { g.fillStyle = cor || '#f4f1e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,.04)'; g.fillRect(0, i * h / 40, w, 2); } }, 128, 128); }
  function placa(K, chave, txt, cor) { return K.textura('placa320_' + chave, (g, w, h) => { g.fillStyle = cor || '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f8fafc'; g.font = 'bold ' + Math.round(h * 0.42) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 512, 96); }
  function rolos(P, n, x0, passo, y, z, r, comp, mat, vel, parte) { for (let i = 0; i < n; i++) P.sub(x0 + i * passo, y, z, { parte, gira: { eixo: 'z', vel } }, (Q) => { Q.cilDeitado(r, comp, 'z', 0, 0, 0, mat, { seg: 20 }); Q.cilDeitado(r * 0.25, comp + 0.3, 'z', 0, 0, 0, mat, { seg: 10 }); }); }
  function fabricaPapel(P, c) {
    const { K, T } = c, aco = K.metal(0x9ca3af, 0.35), azul = K.pintado(0x1d4ed8), verde = K.pintado(0x15803d), conc = K.plastico(0xa8a29e, 0.95), amar = K.pintado(0xeab308), polido = K.cromo(), feltro = texTela(K, 'feltro320', '#2f3e46', 'rgba(255,255,255,.08)', 24), tela = texTela(K, 'tela320', '#35556b', 'rgba(200,230,255,.35)', 40), papel = texPapel(K, 'papelfolha320'), madeira = K.madeira(0x8a5a33);
    P.caixa(73.6, 0.2, 16, 4.8, 0.1, 0, conc, { semArred: true });   /* piso ([378ª] a calandra e a enroladeira passavam da laje e ficavam no ar) */
    /* 1) pátio de toras e picador */
    P.sub(-28, 0.2, -3, { parte: 'toras' }, (Q) => { for (let i = 0; i < 12; i++) Q.cilDeitado(0.22, 3, 'x', (i % 4) * 0.1, 0.22 + Math.floor(i / 4) * 0.4, (i % 4) * 0.45 - 0.7, madeira, { seg: 10 }); });
    P.sub(-25, 0.2, 2, { parte: 'picador' }, (Q) => { Q.caixa(2.2, 2.2, 2.4, 0, 1.1, 0, azul); Q.caixa(1.2, 0.6, 1.4, -1.4, 1.9, 0, aco); });
    A(P.sub(-25, 1.5, 2, { parte: 'picador', gira: { eixo: 'x', vel: 8 } }, (Q) => { Q.cilDeitado(0.9, 1.6, 'x', 0, 0, 0, aco, { seg: 16 }); for (let i = 0; i < 6; i++) Q.caixa(1.7, 0.05, 0.25, 0, Math.cos(i * TAU / 6) * 0.9, Math.sin(i * TAU / 6) * 0.9, polido, { rx: i * TAU / 6, semArred: true }); }), null);
    P.sub(-22, 0.2, 3.5, { parte: 'cavacos' }, (Q) => Q.add(new T.ConeGeometry(2.2, 2.4, 20), K.madeira(0xc9a46a), 0, 1.2, 0));
    /* esteira inclinada de cavacos até o topo do digestor */
    const esteira = P.sub(-21, 0.4, 0, { parte: 'esteira', rz: 0.42 }, (Q) => { Q.caixa(9, 0.12, 1, 4.5, 0, 0, K.borracha(0x1f2937), { semArred: true }); Q.caixa(9, 0.4, 0.06, 4.5, 0.2, 0.53, aco, { semArred: true }); Q.caixa(9, 0.4, 0.06, 4.5, 0.2, -0.53, aco, { semArred: true }); });
    A(P.sub(-21, 0.4, 0, { parte: 'esteira', rz: 0.42 }, (Q) => { for (let i = 0; i < 10; i++) Q.sub(0, 0.16, 0, {}, (R) => R.caixa(0.5, 0.18, 0.7, 0, 0, 0, K.madeira(0xc9a46a), { semArred: true })); }), { k: 'fila', d: [9, 0, 0], per: 6 });
    void esteira;
    /* 2) digestor contínuo (cozimento kraft) */
    P.sub(-12, 0.2, 0, { parte: 'digestor' }, (Q) => { Q.cil(1.6, 1.6, 13, 0, 6.7, 0, K.metal(0xcbd5e1, 0.4), { seg: 28 }); Q.esfera(1.6, 0, 13.2, 0, K.metal(0xcbd5e1, 0.4), { thetaL: PI / 2 }); Q.add(new T.ConeGeometry(1.6, 1.2, 28), K.metal(0xcbd5e1, 0.4), 0, -0.4 + 0.6, 0, { rx: PI }); for (let y = 2; y < 13; y += 2.2) Q.toro(1.64, 0.05, 0, y, 0, amar, { rx: PI / 2, seg: 32 }); Q.tubo([[1.6, 4, 0], [3, 4, 0], [3, 0.6, 0]], 0.18, K.metal(0x64748b, 0.4)); Q.caixa(0.7, 0.05, 0.7, 1.9, 13, 0, amar); });
    P.caixa(1.2, 0.5, 0.06, -12, 8, 1.62, placa(K, 'dig', 'DIGESTOR · 160 °C'), { semArred: true });
    /* 3) lavagem e branqueamento: 3 torres */
    ['LAVAGEM', 'O₂', 'ClO₂'].forEach((t, i) => P.sub(-7 + i * 2.6, 0.2, -3.5, { parte: 'branqueamento' }, (Q) => { Q.cil(1, 1, 6, 0, 3, 0, i ? K.pintado(0xf1f5f9) : K.metal(0xcbd5e1, 0.45), { seg: 24 }); Q.caixa(1.4, 0.4, 0.05, 0, 4.5, 1.02, placa(K, 'br' + i, t), { semArred: true }); }));
    P.tubo([[-10.4, 1, 0], [-7, 1, -2.5], [-1.8, 1, -2.5], [-1.8, 2.6, 0]], 0.2, K.metal(0x64748b, 0.4));
    /* 4) caixa de entrada + mesa plana (Fourdrinier) */
    P.sub(-2, 0.2, 0, { parte: 'caixa_entrada' }, (Q) => { Q.caixa(1.4, 2.0, 5, 0, 1.6, 0, azul); Q.caixa(0.4, 0.15, 4.6, 0.75, 1.2, 0, aco); });
    P.sub(0, 0.2, 0, { parte: 'mesa_plana' }, (Q) => { Q.caixa(12, 0.8, 0.2, 6, 0.4, 2.6, verde); Q.caixa(12, 0.8, 0.2, 6, 0.4, -2.6, verde); for (let x = 0.5; x < 12; x += 1.2) Q.caixa(0.15, 0.08, 5, x, 0.95, 0, aco, { semArred: true }); });
    A(P.sub(6, 1.1, 0, { parte: 'mesa_plana' }, (Q) => Q.caixa(12, 0.02, 4.8, 0, 0, 0, tela, { semArred: true })), { k: 'uv', vu: 0.25 });
    A(P.sub(6, 1.13, 0, { parte: 'mesa_plana' }, (Q) => Q.caixa(11.6, 0.012, 4.4, 0, 0, 0, texPolpa(K), { semArred: true })), { k: 'uv', vu: 0.25 });
    rolos(P, 2, -0.2, 12.4, 1.05, 0, 0.35, 5.2, aco, -1.4, 'mesa_plana');
    A(P.sub(3, 0.8, 0, { parte: 'agua' }, (Q) => { for (let i = 0; i < 14; i++) Q.sub(((i * 7) % 11) * 0.8 - 4, 0, ((i * 5) % 9) * 0.5 - 2, {}, (R) => R.esfera(0.035, 0, 0, 0, K.vidro(0x60a5fa, 0.6), { seg: 6, segV: 4 })); }), { k: 'fila', d: [0, -0.55, 0], per: 0.7 });
    /* 5) prensas (pares de rolos) com feltro */
    [13.5, 15.5, 17.5].forEach((x, i) => { P.sub(x, 0.2, 0, { parte: 'prensas' }, (Q) => { Q.caixa(1.6, 3.2, 0.3, 0, 1.6, 2.7, azul); Q.caixa(1.6, 3.2, 0.3, 0, 1.6, -2.7, azul); });
      rolos(P, 1, x, 0, 1.0, 0, 0.42, 5.2, K.borracha(0x111827), 1.2, 'prensas'); rolos(P, 1, x, 0, 1.92, 0, 0.42, 5.2, polido, -1.2, 'prensas');
      A(P.sub(x, 2.349 + i * 0.001, 0, { parte: 'feltros' }, (Q) => Q.caixa(1.2, 0.02, 4.9, 0, 0, 0, feltro, { semArred: true })), { k: 'uv', vu: 0.3 }); });
    /* 6) secaria: cilindros a vapor em duas fileiras sob a capota */
    P.sub(26, 0.2, 0, { parte: 'secaria' }, (Q) => { Q.caixa(13, 0.4, 5.6, 0, 0.2, 0, azul); Q.caixa(13.4, 4.4, 0.12, 0, 2.6, 2.9, K.pintado(0x94a3b8)); Q.caixa(13.4, 0.12, 5.9, 0, 4.85, 0, K.pintado(0x94a3b8)); Q.caixa(3, 0.6, 0.05, 0, 4, 2.97, placa(K, 'sec', 'SECARIA · VAPOR'), { semArred: true }); });
    rolos(P, 6, 21, 2, 1.4, 0, 0.75, 5, K.metal(0xd1d5db, 0.25), 0.9, 'secaria'); rolos(P, 5, 22, 2, 3.1, 0, 0.75, 5, K.metal(0xd1d5db, 0.25), -0.9, 'secaria');
    /* 7) calandra: cilindros polidos empilhados */
    P.sub(35, 0.2, 0, { parte: 'calandra' }, (Q) => { Q.caixa(1.4, 4.6, 0.4, 0, 2.3, 2.6, verde); Q.caixa(1.4, 4.6, 0.4, 0, 2.3, -2.6, verde); });
    [0.8, 1.7, 2.6, 3.5].forEach((y, i) => rolos(P, 1, 35, 0, y, 0, 0.42, 5, polido, i % 2 ? -1.6 : 1.6, 'calandra'));
    /* 8) enroladeira: a bobina engorda e recomeça */
    P.sub(40, 0.2, 0, { parte: 'enroladeira' }, (Q) => { Q.caixa(0.6, 2.6, 0.5, 0, 1.3, 2.7, azul); Q.caixa(0.6, 2.6, 0.5, 0, 1.3, -2.7, azul); });
    A(P.sub(40, 1.9, 0, { parte: 'bobina', gira: { eixo: 'z', vel: -1.2 } }, (Q) => { Q.cilDeitado(1, 4.8, 'z', 0, 0, 0, papel, { seg: 32 }); Q.cilDeitado(0.15, 5.6, 'z', 0, 0, 0, aco, { seg: 12 }); }), { k: 'cresce', eixos: 'xy', min: 0.3, max: 1.0, per: 40 });
    /* a folha contínua (de cima da mesa até a bobina) */
    A(P.sub(0, 0, 0, { parte: 'folha' }, (Q) => { Q.tubo([[12, 1.15, 0], [13.5, 1.45, 0], [17.5, 1.45, 0], [20.3, 1.45, 0], [21, 2.2, 0], [22, 3.9, 0], [31, 3.9, 0], [32.2, 2.2, 0], [35, 2.15, 0], [37.5, 1.9, 0], [39, 2.9, 0]], 0.008, papel, { seg: 3 }); }), null);
    P.caixa(28, 0.004, 4.6, 26, 1.46, 0, papel, { semArred: true });
    /* passarela e escada de inspeção */
    P.caixa(46, 0.08, 1.0, 9, 5.4, -3.6, K.metal(0x6b7280, 0.5), { semArred: true });
    for (let x = -13; x < 32; x += 2) P.cil(0.05, 0.05, 5.4, x, 2.7, -4.05, amar, { seg: 6 });
  }
  function papelArtesanal(P, c) {
    const { K, T } = c, madeira = K.madeira(0x7a4b26), agua = K.vidro(0xa5c8d8, 0.55), pedra = K.plastico(0x9ca3af, 0.95);
    P.caixa(8, 0.1, 5, 0, 0.05, 0, K.madeira(0x9a7048), { semArred: true });
    /* batedor holandês (1680): tanque oval com o cilindro de lâminas girando */
    P.sub(-2.6, 0.1, -1, { parte: 'batedor' }, (Q) => { tinaAberta(Q, 2.2, 0.6, 1.2, 0.05, madeira); Q.caixa(2.1, 0.02, 1.1, 0, 0.42, 0, texPolpa(K)); [-1, 1].forEach((k) => { Q.caixa(0.14, 0.34, 0.05, 0, 0.7, k * 0.575, madeira); Q.cilDeitado(0.03, 0.34, 'z', 0, 0.65, k * 0.45, K.metal(0x4b5563, 0.4), { seg: 10 }); }); });
    P.sub(-2.6, 0.75, -1, { parte: 'batedor', gira: { eixo: 'z', vel: 5 } }, (Q) => { Q.cilDeitado(0.28, 0.6, 'z', 0, 0, 0, K.metal(0x6b7280, 0.4), { seg: 12 }); for (let i = 0; i < 8; i++) Q.caixa(0.02, 0.06, 0.58, Math.cos(i * TAU / 8) * 0.3, Math.sin(i * TAU / 8) * 0.3, 0, K.metal(0x9ca3af, 0.3), { rz: i * TAU / 8, semArred: true }); });
    /* tina com a polpa e o MOLDE (peneira) mergulhando */
    P.sub(0, 0.1, 0.4, { parte: 'tina' }, (Q) => { tinaAberta(Q, 1.6, 0.8, 1.1, 0.05, madeira); Q.caixa(1.5, 0.02, 1.0, 0, 0.62, 0, texPolpa(K)); });
    A(P.sub(0, 0.916, 0.4, { parte: 'molde' }, (Q) => { [-1, 1].forEach((k) => Q.caixa(0.04, 0.03, 1.1, k * 0.36, 0, 0, madeira)); Q.caixa(0.8, 0.03, 0.55, 0, 0, 0, texTela(K, 'molde320', '#c9a56a', 'rgba(60,40,10,.6)', 16), { semArred: true }); Q.caixa(0.84, 0.05, 0.04, 0, 0.02, 0.29, madeira); Q.caixa(0.84, 0.05, 0.04, 0, 0.02, -0.29, madeira); }), { k: 'pulso', eixo: 'y', amp: -0.2, per: 4, desce: 0.3 });
    /* prensa de parafuso com a pilha de folhas e feltros (posta) */
    P.sub(2.4, 0.1, -0.6, { parte: 'prensa' }, (Q) => { Q.caixa(0.2, 2, 0.2, -0.55, 1, 0, madeira); Q.caixa(0.2, 2, 0.2, 0.55, 1, 0, madeira); Q.caixa(1.4, 0.25, 0.4, 0, 2, 0, madeira); Q.caixa(1.3, 0.1, 0.62, 0, 0.055, 0, madeira); for (let i = 0; i < 10; i++) Q.caixa(0.7, 0.0352, 0.5, 0, 0.122 + i * 0.035, 0, i % 2 ? K.tecido(0x7c6f64) : K.papel(0xf2ead8), { semArred: true }); });
    A(P.sub(2.4, 1.1, -0.6, { parte: 'prensa', gira: { eixo: 'y', vel: 0.6 } }, (Q) => { Q.cil(0.06, 0.06, 1.2, 0, 0.4, 0, K.madeira(0x5a3418), { seg: 10 }); Q.caixa(0.9, 0.08, 0.08, 0, 0.75, 0, madeira); Q.caixa(0.75, 0.1, 0.55, 0, -0.25, 0, madeira); }), { k: 'osc', eixo: 'y', amp: 0.08, per: 6 });
    /* varal com folhas secando */
    P.tubo([[-3.5, 2.1, 1.9], [3.5, 2.1, 1.9]], 0.01, K.plastico(0x5a3418)); [-3.5, 3.5].forEach((x) => { P.caixa(0.07, 2.1, 0.07, x, 1.15, 1.9, madeira); P.caixa(0.36, 0.05, 0.36, x, 0.125, 1.9, madeira); });
    for (let i = 0; i < 9; i++) A(P.sub(-3 + i * 0.75, 2.1, 1.9, { parte: 'varal' }, (Q) => Q.caixa(0.55, 0.36, 0.005, 0, -0.182, 0, K.papel(0xf5efe0), { semArred: true })), { k: 'oscR', eixo: 'x', amp: 0.08, per: 3 + (i % 3), fase: i * 0.13 });
    void T; void agua; void pedra;
  }
  const NOMES_PAPEL = { toras: 'Toras de eucalipto/pinus', picador: 'Picador (tambor com facas)', cavacos: 'Pilha de cavacos', esteira: 'Esteira de cavacos', digestor: 'Digestor (cozimento kraft)', branqueamento: 'Lavagem e branqueamento', caixa_entrada: 'Caixa de entrada', mesa_plana: 'Mesa plana (tela formadora)', agua: 'Água drenada', prensas: 'Prensas', feltros: 'Feltros', secaria: 'Secaria (cilindros a vapor)', calandra: 'Calandra', bobina: 'Bobina (enroladeira)', enroladeira: 'Enroladeira', folha: 'A folha contínua', batedor: 'Batedor holandês', tina: 'Tina com a polpa', molde: 'Molde e deckle', prensa: 'Prensa de parafuso', varal: 'Varal (secagem)' };
  const TEXTOS_PAPEL = {
    toras: 'Eucalipto (fibra curta, ~1 mm) e pinus (fibra longa, ~3 mm). Descascadas antes do picador: a casca vira combustível da caldeira.',
    picador: 'Um tambor com facas corta as toras em cavacos de 2 a 3 cm — pedaços pequenos deixam o licor de cozimento entrar por igual.',
    digestor: 'Processo kraft: cavacos cozidos a ~150–170 °C em licor branco (hidróxido e sulfeto de sódio) por 1 a 3 horas. A lignina, a "cola" da madeira, dissolve; sobram as fibras de celulose (a polpa). O licor negro é queimado na caldeira de recuperação, que devolve os químicos e gera energia.',
    branqueamento: 'A polpa é lavada e branqueada em estágios (oxigênio, dióxido de cloro, peróxido) que tiram a lignina que sobrou e a cor.',
    caixa_entrada: 'A suspensão chega com ~0,2 a 1 % de fibra e 99 % de água e sai por uma fenda (o lábio) em jato uniforme, na largura da máquina.',
    mesa_plana: 'Na tela sem fim (a "mesa plana" da Fourdrinier), a água escorre pela gravidade e pelas caixas de vácuo; as fibras se entrelaçam e formam a folha. Sai com ~20 % de sólidos.',
    prensas: 'Rolos apertam a folha entre feltros que absorvem a água: de ~20 % para ~40–50 % de sólidos. Tirar água prensando é muito mais barato que secar com calor.',
    secaria: 'Dezenas de cilindros aquecidos por vapor por dentro; a folha passa em zigue-zague, sai com ~90–95 % de sólidos. As pontes de hidrogênio entre as fibras é que dão a resistência ao papel.',
    calandra: 'Cilindros polidos de aço (e às vezes macios) apertam a folha: espessura uniforme e superfície lisa para a impressão.',
    bobina: 'A enroladeira forma bobinas de vários metros de largura e toneladas; depois são cortadas (rebobinadeira) em bobinas menores ou em folhas.',
    molde: 'No papel feito à mão, o papeleiro mergulha o molde (tela) com a moldura (deckle) na tina, levanta, sacode para cruzar as fibras e deixa escorrer.',
    batedor: 'O batedor holandês (século XVII) desfibra os trapos (algodão e linho) em água com um cilindro de lâminas girando sobre uma placa.',
    prensa: 'As folhas, intercaladas com feltros (a "posta"), vão para a prensa de parafuso, que tira a água; depois secam no varal.',
  };
  CC.reg('fabrica-papel', { rotulo: 'Fábrica de papel e celulose (linha contínua ou oficina artesanal)', icone: '🏭', cat: 'cidade', naoApoio: true, semEmpilhar: true,
    modelos: {
      linha: { rotulo: 'Linha de papel e celulose: picador, digestor kraft, branqueamento, mesa plana, prensas, secaria, calandra e enroladeira (64 × 16 m)', w: 64, d: 16, h: 14, build: (P, c) => fabricaPapel(P, c), depois: (g) => { if (window.Animador320) Animador320.registrar(g); } },
      artesanal: { rotulo: 'Oficina de papel artesanal (batedor holandês, tina, molde e deckle, prensa de parafuso, varal)', w: 8, d: 5, h: 2.6, build: (P, c) => papelArtesanal(P, c), depois: (g) => { if (window.Animador320) Animador320.registrar(g); } },
    },
    painelExtra: () => '<div class="map-panel-section"><div class="map-panel-section-title">🏭 Fábrica de papel</div><div style="font-size:11px;opacity:.8">As máquinas funcionam sozinhas no 3D (picador, esteira, tela formadora, prensas, secaria, calandra e a bobina enchendo).</div><button type="button" class="btn secondary sm" id="fp-estudo" style="margin-top:6px">🔬 Do tronco à folha (modo estudo)</button></div>',
    wireExtra: (panel) => { const b = panel.querySelector('#fp-estudo'); if (b) b.onclick = () => estudo({ aba: 'tronco' }); },
  });

  /* ═════════════════════════════ FÁBRICA DE LIVROS ═════════════════════════════ */
  function texCaderno(K) { return K.textura('caderno320', (g, w, h) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 14; i++) g.fillRect(14, 16 + i * 8, w - 28, 3); }, 128, 128); }
  function texImpresso(K) { return K.textura('impresso320', (g, w, h) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); for (let p = 0; p < 8; p++) { const x = (p % 4) * w / 4, y = Math.floor(p / 4) * h / 2; g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 10; i++) g.fillRect(x + 8, y + 14 + i * 9, w / 4 - 16, 3); g.fillStyle = ['#0ea5e9', '#db2777', '#eab308', '#111827'][p % 4]; g.fillRect(x + 8, y + h / 2 - 20, 22, 10); } }, 256, 128); }
  function fabricaLivros(P, c) {
    const { K } = c, aco = K.metal(0x9ca3af, 0.35), azul = K.pintado(0x1e40af), cinza = K.pintado(0x64748b), conc = K.plastico(0xa8a29e, 0.95), laranja = K.pintado(0xea580c), polido = K.cromo(), esteiraM = texTela(K, 'esteiraL320', '#1f2937', 'rgba(255,255,255,.07)', 8), papel = texPapel(K, 'papelbob320'), cad = texCaderno(K), imp = texImpresso(K);
    P.caixa(56, 0.2, 14, 0, 0.1, 0, conc, { semArred: true });
    /* esteira principal ao longo da linha */
    A(P.sub(4, 0.95, 0, { parte: 'esteira' }, (Q) => Q.caixa(40, 0.06, 1.2, 0, 0, 0, esteiraM, { semArred: true })), { k: 'uv', vu: 0.2 });
    P.caixa(40, 0.8, 1.3, 4, 0.5, 0, cinza, { semArred: true });
    /* 1) rotativa offset: bobina, 4 unidades de cor, funil */
    P.sub(-24, 0.2, 0, { parte: 'bobina_papel', gira: { eixo: 'z', vel: 0.8 } }, (Q) => { Q.cilDeitado(0.9, 2.2, 'z', 0, 1.1, 0, papel, { seg: 28 }); });
    ['C', 'M', 'Y', 'K'].forEach((t, i) => { const x = -21 + i * 2.2, cor = [0x0ea5e9, 0xdb2777, 0xeab308, 0x111827][i];
      P.sub(x, 0.2, 0, { parte: 'rotativa' }, (Q) => { Q.caixa(1.6, 3.4, 0.3, 0, 1.7, 1.3, azul); Q.caixa(1.6, 3.4, 0.3, 0, 1.7, -1.3, azul); Q.caixa(0.8, 0.5, 0.05, 0, 3.0, 1.46, K.textura('cor320' + t, (g, w, h) => { g.fillStyle = '#' + cor.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.fillText(t, w / 2, h * 0.75); }, 64, 64), { semArred: true }); });
      [1.3, 2.1].forEach((y, j) => rolos(P, 1, x, 0, y, 0, 0.32, 2.4, j ? polido : K.borracha(cor), j ? -2 : 2, 'rotativa')); });
    P.tubo([[-23.1, 1.3, 0], [-21, 1.7, 0], [-14.4, 1.7, 0], [-13, 2.6, 0]], 0.006, papel, { seg: 3 });
    P.sub(-12.5, 0.2, 0, { parte: 'funil' }, (Q) => { Q.add(new c.T.ConeGeometry(1.1, 1.6, 3), K.metal(0xd1d5db, 0.3), 0, 2.39, 0, { rx: PI, ry: PI / 6 }); Q.caixa(1.4, 1.6, 1.4, 0, 0.8, 0, azul); });
    A(P.sub(-12, 1.0, 0, { parte: 'folhas_impressas' }, (Q) => { for (let i = 0; i < 5; i++) Q.sub(0, -0.013, 0, {}, (R) => R.caixa(0.9, 0.01, 0.62, 0, 0, 0, imp, { semArred: true })); }), { k: 'fila', d: [4.5, 0, 0], per: 3 });
    /* 2) dobradeira: placas pneumáticas */
    P.sub(-7, 0.2, 0, { parte: 'dobradeira' }, (Q) => { Q.caixa(2.2, 1.8, 2.2, 0, 0.9, 0, laranja); Q.caixa(1.6, 0.05, 0.4, 0, 1.85, 0, aco); });
    A(P.sub(-7, 2.2, 0, { parte: 'dobradeira' }, (Q) => Q.caixa(1.4, 0.06, 0.06, 0, 0, 0, polido, { semArred: true })), { k: 'pulso', eixo: 'y', amp: -0.32, per: 1.2 });
    /* 3) alceadeira: torres de cadernos e os cadernos correndo */
    for (let i = 0; i < 5; i++) P.sub(-3.5 + i * 1.2, 0.2, -1.2, { parte: 'alceadeira' }, (Q) => { Q.caixa(0.9, 2.3, 0.7, 0, 1.15, 0, cinza); for (let j = 0; j < 8; j++) Q.caixa(0.6, 0.05, 0.45, 0, 1.6 + j * 0.06, 0.2, cad, { semArred: true }); });
    A(P.sub(-4, 1.0, 0, { parte: 'cadernos' }, (Q) => { for (let i = 0; i < 8; i++) Q.sub(0, -0.003, 0, {}, (R) => { for (let j = 0; j < 5; j++) R.caixa(0.32, 0.03, 0.45, 0, j * 0.032, 0, cad, { semArred: true }); }); }), { k: 'fila', d: [6.5, 0, 0], per: 5 });
    /* 4) costura (Smyth): agulhas sobem e descem */
    P.sub(4, 0.2, 0, { parte: 'costura' }, (Q) => { Q.caixa(2, 2.4, 1.6, 0, 1.2, -1.2, azul); Q.caixa(1.8, 0.3, 1.5, 0, 2.5, -0.4, azul); Q.cil(0.25, 0.25, 0.2, 0.6, 2.75, -0.4, K.pintado(0xf1f5f9), { seg: 16 }); });
    A(P.sub(4, 1.85, -0.1, { parte: 'agulhas' }, (Q) => { for (let i = 0; i < 6; i++) Q.cil(0.006, 0.006, 0.5, -0.4 + i * 0.16, 0, 0, polido, { seg: 6 }); Q.caixa(1.1, 0.06, 0.06, 0, 0.25, 0, polido, { semArred: true }); [-0.45, 0.45].forEach((x) => Q.cil(0.015, 0.015, 0.95, x, 0.72, 0, polido, { seg: 6 })); }), { k: 'pulso', eixo: 'y', amp: -0.45, per: 0.6, desce: 0.25 });
    /* 5) trilateral (guilhotina de três facas) */
    P.sub(9, 0.2, 0, { parte: 'trilateral' }, (Q) => { Q.caixa(2.4, 3, 0.4, 0, 1.5, -0.9, laranja); Q.caixa(2.4, 3, 0.4, 0, 1.5, 0.9, laranja); Q.caixa(2.4, 0.4, 2.2, 0, 3.0, 0, laranja); Q.caixa(1.0, 0.25, 0.05, 0, 2.2, 1.11, K.textura('perigo320', (g, w, h) => { for (let i = -2; i < 12; i++) { g.fillStyle = i % 2 ? '#111827' : '#facc15'; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16, h); g.lineTo(i * 16 - 16, h); g.fill(); } }, 128, 32), { semArred: true }); });
    A(P.sub(9, 2.5, 0, { parte: 'faca' }, (Q) => { Q.caixa(1.8, 0.35, 1.4, 0, 0, 0, aco); Q.caixa(1.8, 0.06, 0.05, 0, -0.2, 0.62, polido, { semArred: true }); }), { k: 'pulso', eixo: 'y', amp: -1.3, per: 2.4, desce: 0.12 });
    /* 6) lombada: cola, gaze e fita marcadora */
    P.sub(13.5, 0.2, 0, { parte: 'lombada' }, (Q) => { Q.caixa(2.2, 1.4, 2, 0, 0.7, -1.4, cinza); Q.caixa(0.5, 0.25, 1, -0.5, 1.5, -0.6, K.plastico(0xf5f5dc, 0.3)); });
    P.sub(13, 1.55, -0.6, { parte: 'cola', gira: { eixo: 'z', vel: 3 } }, (Q) => Q.cilDeitado(0.18, 0.9, 'z', 0, 0, 0, K.plastico(0xf5e9c8, 0.2), { seg: 16 }));
    P.caixa(0.05, 0.5, 0.05, 14.2, 1.7, -0.96, aco);   /* [378ª] suporte do rolo da fita */
    P.sub(14.2, 1.9, -0.9, { parte: 'fita_marcadora', gira: { eixo: 'z', vel: 1 } }, (Q) => { Q.cilDeitado(0.16, 0.08, 'z', 0, 0, 0, K.tecido(0x8b1d2c), { seg: 16 }); });
    /* 7) casamento: o miolo entra na capa */
    P.sub(18, 0.2, 0, { parte: 'casamento' }, (Q) => { Q.caixa(2.6, 2.6, 2.2, 0, 1.3, -1.5, azul); Q.caixa(1.0, 0.04, 0.8, -0.6, 1.05, -0.05, K.plastico(0x1f3a5f, 0.5), { semArred: true }); Q.caixa(1.0, 0.04, 0.8, 0.6, 1.05, -0.05, K.plastico(0x1f3a5f, 0.5), { semArred: true }); });
    A(P.sub(18, 1.6, 0, { parte: 'miolo' }, (Q) => Q.caixa(0.65, 0.18, 0.62, 0, 0, 0, cad, { semArred: true })), { k: 'pulso', eixo: 'y', amp: -0.48, per: 2.2, desce: 0.4 });
    /* 8) prensa final e livros prontos saindo */
    P.sub(22, 0.2, 0, { parte: 'prensa_final' }, (Q) => { Q.caixa(2.2, 2.6, 0.3, 0, 1.3, -0.9, cinza); Q.caixa(2.2, 2.6, 0.3, 0, 1.3, 0.9, cinza); Q.caixa(2.2, 0.3, 2.1, 0, 2.6, 0, cinza); });
    A(P.sub(22, 1.7, 0, { parte: 'prensa_final' }, (Q) => Q.caixa(1.6, 0.2, 1.4, 0, 0, 0, polido, { semArred: true })), { k: 'pulso', eixo: 'y', amp: -0.5, per: 3, desce: 0.3 });
    A(P.sub(19.6, 0.976, 0, { parte: 'livros_prontos' }, (Q) => { for (let i = 0; i < 6; i++) Q.sub(0, 0.05, 0, {}, (R) => { R.caixa(0.32, 0.09, 0.45, 0, 0, 0, K.plastico(0x1f3a5f, 0.5), { semArred: true }); R.caixa(0.3, 0.07, 0.43, 0.012, 0, 0, K.papel(0xf2ead8), { semArred: true }); }); }), { k: 'fila', d: [5.2, 0, 0], per: 6 });
    P.sub(26, 0.2, 2.2, { parte: 'palete_livros' }, (Q) => { Q.caixa(1.2, 0.14, 1.0, 0, 0.07, 0, K.madeira(0x9a7048)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) Q.caixa(0.32, 0.09, 0.45, -0.38 + j * 0.38, 0.2 + i * 0.1, -0.2 + (i % 2) * 0.1, K.plastico(0x1f3a5f, 0.5), { semArred: true }); });
  }
  /** [378ª] tina/caixa ABERTA (fundo + 4 lados): eram blocos maciços com a polpa escondida dentro */
  function tinaAberta(Q, w, h, d, e, mat) { Q.caixa(w, e, d, 0, e / 2, 0, mat); [-1, 1].forEach((k) => { Q.caixa(w, h - e, e, 0, e + (h - e) / 2, k * (d / 2 - e / 2), mat); Q.caixa(e, h - e, d - 2 * e, k * (w / 2 - e / 2), e + (h - e) / 2, 0, mat); }); }
  function gutenberg(P, c) {
    const { K } = c, madeira = K.madeira(0x6b4423), escura = K.madeira(0x4a2f17), ferro = K.metal(0x374151, 0.5);
    P.caixa(6, 0.08, 4, 0, 0.04, 0, K.madeira(0x9a7048), { semArred: true });
    P.sub(0, 0.08, 0, { parte: 'prensa_madeira' }, (Q) => { Q.caixa(0.25, 2.4, 0.25, -0.75, 1.2, 0, madeira); Q.caixa(0.25, 2.4, 0.25, 0.75, 1.2, 0, madeira); Q.caixa(1.75, 0.3, 0.4, 0, 2.3, 0, madeira); Q.caixa(1.75, 0.25, 0.4, 0, 1.55, 0, madeira); Q.caixa(1.5, 0.08, 1.6, 0, 0.82, 0.3, escura); Q.caixa(1.0, 0.04, 0.7, 0, 0.88, 0.3, ferro); });
    A(P.sub(0, 1.3, 0, { parte: 'parafuso', gira: { eixo: 'y', vel: 0.8 } }, (Q) => { Q.cil(0.07, 0.07, 0.6, 0, 0.2, 0, escura, { seg: 10 }); Q.caixa(1.2, 0.05, 0.05, 0, 0.05, 0, ferro, { rz: 0.1 }); }), { k: 'osc', eixo: 'y', amp: 0.04, per: 2.5 });
    A(P.sub(0, 1.05, 0.3, { parte: 'platina' }, (Q) => Q.caixa(0.9, 0.08, 0.6, 0, 0, 0, madeira)), { k: 'pulso', eixo: 'y', amp: -0.12, per: 2.5, desce: 0.35 });
    P.sub(1.9, 0.08, -0.8, { parte: 'caixa_tipos' }, (Q) => { Q.caixa(1.2, 1.0, 0.6, 0, 0.5, 0, madeira); Q.caixa(1.1, 0.02, 0.5, 0, 1.01, 0.02, K.textura('tipos320', (g, w, h) => { g.fillStyle = '#4a2f17'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { g.fillStyle = '#2d1b0c'; g.fillRect(i * w / 12 + 1, j * h / 6 + 1, w / 12 - 2, h / 6 - 2); g.fillStyle = '#9ca3af'; g.font = '10px serif'; g.fillText('abcdefghijklmnopqrstuvwxyz'[(i + j * 12) % 26], i * w / 12 + 4, j * h / 6 + 13); } }, 256, 128), { semArred: true }); });
    P.sub(-1.8, 0.08, 0.6, { parte: 'bolas_tinta' }, (Q) => { Q.caixa(0.8, 0.8, 0.5, 0, 0.4, 0, madeira); Q.esfera(0.09, -0.15, 0.9, 0, K.tecido(0x111111)); Q.esfera(0.09, 0.15, 0.9, 0, K.tecido(0x111111)); Q.cil(0.02, 0.02, 0.22, -0.15, 1.05, 0, madeira, { seg: 6 }); Q.cil(0.02, 0.02, 0.22, 0.15, 1.05, 0, madeira, { seg: 6 }); });
    P.tubo([[-2.8, 2.1, -1.6], [2.8, 2.1, -1.6]], 0.01, K.plastico(0x5a3418)); [-2.8, 2.8].forEach((x) => { P.caixa(0.07, 2.1, 0.07, x, 1.13, -1.6, madeira); P.caixa(0.36, 0.05, 0.36, x, 0.105, -1.6, madeira); });   /* [378ª] postes do varal */
    for (let i = 0; i < 7; i++) A(P.sub(-2.4 + i * 0.8, 2.1, -1.6, { parte: 'folhas_secando' }, (Q) => Q.caixa(0.6, 0.42, 0.004, 0, -0.212, 0, K.textura('gutenpag320', (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,10,0,.75)'; [0, 1].forEach((col) => { for (let l = 0; l < 30; l++) g.fillRect(10 + col * (w / 2 - 4), 12 + l * 3.8, w / 2 - 18, 2); }); g.fillStyle = '#b91c1c'; g.fillRect(10, 12, 9, 9); }, 128, 128), { semArred: true })), { k: 'oscR', eixo: 'x', amp: 0.06, per: 3.4, fase: i * 0.17 });
  }
  const NOMES_LIVRO = { bobina_papel: 'Bobina de papel', rotativa: 'Rotativa offset (C, M, Y, K)', funil: 'Dobradora de funil', folhas_impressas: 'Folhas impressas (16 páginas)', dobradeira: 'Dobradeira', alceadeira: 'Alceadeira', cadernos: 'Cadernos (alceados)', costura: 'Costura (Smyth)', agulhas: 'Agulhas', trilateral: 'Trilateral (refile)', faca: 'Faca da guilhotina', lombada: 'Lombada', cola: 'Rolo de cola', fita_marcadora: 'Fita marcadora', casamento: 'Casamento (miolo + capa)', miolo: 'Miolo', prensa_final: 'Prensa de vincos', livros_prontos: 'Livros prontos', palete_livros: 'Palete', esteira: 'Esteira', prensa_madeira: 'Prensa de Gutenberg', parafuso: 'Parafuso e barra', platina: 'Platina', caixa_tipos: 'Caixa de tipos móveis', bolas_tinta: 'Bolas de tinta', folhas_secando: 'Folhas secando' };
  const TEXTOS_LIVRO = {
    rotativa: 'Offset: a tinta passa da chapa para a blanqueta (borracha) e da blanqueta para o papel. Uma unidade por cor (ciano, magenta, amarelo e preto) — juntas formam todas as cores. A bobina entra contínua.',
    funil: 'O funil dobra a faixa impressa ao meio pela velocidade; depois é cortada em folhas, já com várias páginas de cada lado.',
    dobradeira: 'Dobradeira de bolsas: a folha entra numa bolsa, bate no batente, faz uma "barriga" e é puxada entre dois rolos — a dobra. Três dobras → caderno de 16 páginas.',
    alceadeira: 'Cada torre guarda um caderno (1º, 2º, 3º…); a alceadeira pega um de cada e empilha na ordem do livro. As marcas de colação (os degraus pretos na lombada) mostram se a ordem está certa.',
    costura: 'Costura Smyth: agulhas atravessam a dobra de cada caderno e a linha prende um caderno ao outro. É o acabamento dos livros que abrem bem e duram.',
    trilateral: 'A trilateral apara cabeça, pé e frente do miolo com três facas: as dobras somem e as páginas se separam.',
    lombada: 'Na lombada: cola flexível, a gaze (tecido de reforço), o papel kraft, o cabeceado e a fita marcadora.',
    casamento: 'Casamento: as guardas do miolo recebem cola e o miolo entra na capa (papelão revestido). A prensa de vincos marca a dobra da capa.',
    prensa_madeira: 'Por volta de 1455, Gutenberg adaptou a prensa de parafuso (a das uvas e do papel) para imprimir: a platina desce e aperta o papel sobre os tipos entintados.',
    caixa_tipos: 'Tipos móveis de liga de chumbo, estanho e antimônio, fundidos numa matriz — uma letra por peça, reaproveitada em todas as páginas.',
  };
  CC.reg('fabrica-livros', { rotulo: 'Fábrica de livros (linha de impressão e encadernação ou a oficina de Gutenberg)', icone: '📚', cat: 'cidade', naoApoio: true, semEmpilhar: true,
    modelos: {
      linha: { rotulo: 'Linha de livros: rotativa offset, dobradeira, alceadeira, costura, trilateral, lombada, casamento e prensa (56 × 14 m)', w: 56, d: 14, h: 4, build: (P, c) => fabricaLivros(P, c), depois: (g) => { if (window.Animador320) Animador320.registrar(g); } },
      gutenberg: { rotulo: 'Oficina de Gutenberg (c. 1455): prensa de parafuso, caixa de tipos, bolas de tinta e varal', w: 6, d: 4, h: 2.6, build: (P, c) => gutenberg(P, c), depois: (g) => { if (window.Animador320) Animador320.registrar(g); } },
    },
    painelExtra: () => '<div class="map-panel-section"><div class="map-panel-section-title">📚 Fábrica de livros</div><div style="font-size:11px;opacity:.8">A linha funciona sozinha no 3D: rotativa, dobradeira, cadernos correndo, agulhas, guilhotina, cola, casamento e prensa.</div><button type="button" class="btn secondary sm" id="fl-estudo" style="margin-top:6px">🔬 Da folha ao livro (modo estudo)</button></div>',
    wireExtra: (panel) => { const b = panel.querySelector('#fl-estudo'); if (b) b.onclick = () => estudo({ aba: 'imposicao' }); },
  });

  /* ═════════════════════════════ MODO ESTUDO ═════════════════════════════ */
  let estudo = (o) => { if (window.EstudoPapelLivro320) return EstudoPapelLivro320.abrir(o); toast('Estudo indisponível.', 'warn'); };

  window.Livro320 = { registrarMira375, LivroRT, RoloRT, RTS, paginar, desenharPagina, perfilY, grade, TEXTO_PADRAO, MODELOS_LIVRO, NOMES_PAPEL, TEXTOS_PAPEL, NOMES_LIVRO, TEXTOS_LIVRO, estudo: (o) => estudo(o) };
})();
