/* js/core/BathroomSanitarySystem.js — [175ª rodada, 06/10/2026] AMBIENTES DE BANHEIRO (window.BathroomSanitarySystem).
 *
 * Pedido ("prompt-IA banheiro.txt" + 10 fotos de um banheiro masculino real): catálogo paramétrico de peças sanitárias domésticas e
 * comerciais, validação de afastamentos (NBR), piso lajotado PBR, ralos com física de escoamento, consumíveis (papel/sabonete) com chamado
 * automático, sons procedurais (descarga de caixa acoplada, válvula de parede, água da pia), leitura no ASCIIMapParser (v, m, rl, p) com
 * divisórias automáticas, persistência (no próprio mapa → IndexedDB via DB.saveMap) e dispose.
 *
 * Por que JavaScript global e não "ES6 modules": o app abre em file:/// e não usa bundler (regra do projeto) — o código continua em classes
 * (DrainNode, HydraulicGraph) dentro de uma IIFE. Pesquisa de mercado/normas: assets/pesquisas/pesquisa-banheiro-esgoto-espelhos.md.
 *
 * Dados por objeto: obj.sanit = { acionamento:'manual'|'sensor', divisoria:bool, barraU:bool, cubas:n, entupido:bool, supplyLevel:0..100,
 *   conservacao:'nova'|'boa'|'gasta', banheiro:'nome', ligacoes:{ esgoto:{dn}, agua:{dn} } }.
 * Dados por mapa:   map.banheiro = { vazamentos:[{id,x,z,piso,vazao(L/min),volume(L),ativo}], simularUso:true, usosPorHora:6 }.
 * Convenções do motor: frente local = +z, costas na parede (z = −D/2), y = 0 na base do objeto (elevação já somada no baseY).
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos;
  const TAU = Math.PI * 2;

  // ═════════════════════════════ CATÁLOGO (medidas de mercado — ver a pesquisa) ═════════════════════════════
  /* classe: vaso | mictorio | pia | ralo | consumivel | acessorio | divisoria | piso.  parede: vai encostado/fixado na parede (TextMapas.DE_PAREDE).
   * esgoto/agua = DN em mm (NBR 8160: bacia DN 100; lavatório/mictório DN 40–50; ralo sifonado saída DN 50). */
  const CAT = {
    vaso_caixa_acoplada: { classe: 'vaso', rotulo: 'Vaso sanitário doméstico com caixa acoplada (esgoto 100 mm)', w: 0.38, d: 0.66, h: 0.78, y0: 0, cor: 0xf4f5f6, parede: 0, esgoto: 100, agua: 20, icone: '<path d="M7 4h10v6H7zM6 10h12l-1.5 5a5 5 0 0 1-9 0z"/><path d="M10 20h4"/>' },
    vaso_valvula: { classe: 'vaso', rotulo: 'Vaso sanitário comercial com válvula de descarga (esgoto 100 mm, água 50 mm)', w: 0.38, d: 0.56, h: 0.42, y0: 0, cor: 0xf4f5f6, parede: 0, esgoto: 100, agua: 50, icone: '<path d="M6 10h12l-1.5 5a5 5 0 0 1-9 0z"/><path d="M10 20h4M18 4h3v3h-3z"/>' },
    /* [223ª] vaso com caixa de descarga ELEVADA (acionada por cordinha) — caixa plástica 37 × 34 × 13,7 cm a 1,80 m, 6–9 L */
    vaso_caixa_elevada: { classe: 'vaso', rotulo: 'Vaso sanitário com caixa de descarga elevada (cordinha, esgoto 100 mm)', w: 0.38, d: 0.56, h: 2.16, y0: 0, cor: 0xf4f5f6, parede: 0, esgoto: 100, agua: 20, icone: '<path d="M7 2h10v5H7zM12 7v4M6 11h12l-1.5 5a5 5 0 0 1-9 0z"/><path d="M18 5v8"/><circle cx="18" cy="14" r="1"/>' },
    /* [253ª] vaso convencional SEM bloco traseiro (sifão aparente na lateral do pé), caixa de descarga externa de sobrepor (36 × 29 × 16 cm) no
       alto da parede e tubo de descida DN 40 com um trecho inclinado (desvio) para ficar rente à parede, curva de 90° e anel de borracha na entrada */
    vaso_caixa_externa: { classe: 'vaso', rotulo: 'Vaso sanitário convencional com caixa de descarga externa (tubo com desvio rente à parede, cordinha)', w: 0.38, d: 0.78, h: 2.2, y0: 0, cor: 0xf4f5f6, parede: 0, esgoto: 100, agua: 20, icone: '<path d="M5 2h9v4H5zM9 6v3l3 3v1M6 13h12l-1.5 4a5 5 0 0 1-9 0z"/><path d="M4 6v8"/><circle cx="4" cy="15" r="1"/>' },
    mictorio_louca: { classe: 'mictorio', rotulo: 'Mictório individual de louça (com divisória de privacidade)', w: 0.33, d: 0.32, h: 0.62, y0: 0.45, cor: 0xf4f5f6, parede: 0.45, esgoto: 50, agua: 20, icone: '<path d="M8 4h8v10a4 4 0 0 1-8 0z"/><path d="M4 6v10M20 6v10"/>' },
    mictorio_coletivo: { classe: 'mictorio', rotulo: 'Mictório coletivo de inox (calha — comprimento ajustável)', w: 1.5, d: 0.36, h: 0.42, y0: 0.47, cor: 0xc8ccd1, parede: 0.47, esgoto: 50, agua: 20, icone: '<path d="M3 8h18l-2 7H5z"/><path d="M12 4v4"/>' },
    ralo_sifonado: { classe: 'ralo', rotulo: 'Ralo sifonado (grelha 15 × 15 cm, saída 50 mm)', w: 0.15, d: 0.15, h: 0.01, y0: 0, cor: 0xf2f2ee, esgoto: 50, icone: '<rect x="5" y="5" width="14" height="14" rx="1"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8"/>' },
    lavatorio_suspenso: { classe: 'pia', rotulo: 'Lavatório suspenso de louça (PCD, com barra de apoio)', w: 0.46, d: 0.42, h: 0.18, y0: 0.62, cor: 0xf4f5f6, parede: 0.62, esgoto: 40, agua: 20, icone: '<path d="M4 9h16a8 6 0 0 1-16 0z"/><path d="M12 4v5"/>' },
    bancada_cubas: { classe: 'pia', rotulo: 'Bancada de granito com cubas de embutir', w: 1.4, d: 0.55, h: 0.12, y0: 0.76, cor: 0x3a3d40, parede: 0.76, esgoto: 40, agua: 20, icone: '<path d="M2 9h20v3H2z"/><ellipse cx="8" cy="10.5" rx="2.5" ry="1"/><ellipse cx="16" cy="10.5" rx="2.5" ry="1"/>' },
    barra_apoio: { classe: 'acessorio', rotulo: 'Barra de apoio inox (NBR 9050, 80 cm)', w: 0.8, d: 0.08, h: 0.08, y0: 0.71, cor: 0xc9ced6, parede: 0.71, icone: '<path d="M4 12h16"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/>' },
    dispenser_papel_higienico: { classe: 'consumivel', rotulo: 'Dispenser de papel higiênico rolão (300–600 m)', w: 0.30, d: 0.13, h: 0.30, y0: 1.2, cor: 0xe9e3d3, parede: 1.2, insumo: 'papel', uso: 4, icone: '<circle cx="12" cy="12" r="8"/><path d="M8 14h8"/>' },
    suporte_papel_higienico: { classe: 'consumivel', rotulo: 'Suporte de papel higiênico (rolo comum)', w: 0.16, d: 0.13, h: 0.12, y0: 0.6, cor: 0xc9ced6, parede: 0.6, insumo: 'papel', uso: 8, icone: '<circle cx="12" cy="13" r="5"/><path d="M5 7h14"/>' },
    dispenser_sabonete: { classe: 'consumivel', rotulo: 'Saboneteira de sabonete líquido (800 ml)', w: 0.12, d: 0.11, h: 0.26, y0: 1.1, cor: 0xdcd8cc, parede: 1.1, insumo: 'sabonete', uso: 3, icone: '<rect x="8" y="3" width="8" height="15" rx="2"/><path d="M11 18v3"/>' },
    dispenser_papel_toalha: { classe: 'consumivel', rotulo: 'Dispenser de papel toalha interfolha', w: 0.27, d: 0.13, h: 0.33, y0: 1.2, cor: 0xf3f3f1, parede: 1.2, insumo: 'papel toalha', uso: 2, icone: '<rect x="5" y="3" width="14" height="15" rx="1"/><path d="M8 18h8v3H8z"/>' },
    secador_maos: { classe: 'acessorio', rotulo: 'Secador de mãos elétrico (ar quente)', w: 0.25, d: 0.2, h: 0.33, y0: 1.15, cor: 0xf4f5f6, parede: 1.15, icone: '<rect x="6" y="3" width="12" height="14" rx="4"/><path d="M9 20l1-3M15 20l-1-3"/>' },
    lixeira_pedal: { classe: 'acessorio', rotulo: 'Lixeira com pedal (30 L)', w: 0.3, d: 0.3, h: 0.36, y0: 0, cor: 0xf0f0ec, icone: '<path d="M6 7h12l-1 13H7z"/><path d="M5 7h14M10 4h4"/>' },
    divisoria_sanitaria: { classe: 'divisoria', rotulo: 'Divisória sanitária (laminado estrutural TS, pés inox)', w: 1.5, d: 0.03, h: 1.95, y0: 0, cor: 0x2d5fa8, icone: '<path d="M4 4h4v16H4zM16 4h4v16h-4z"/>' },
    piso_lajotado: { classe: 'piso', rotulo: 'Piso lajotado de banheiro (porcelanato 40 × 40, PBR)', w: 3, d: 3, h: 0.006, y0: 0, cor: 0xc4c8cc, icone: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>' },
  };
  const TIPOS = Object.keys(CAT);
  /** [253ª] Pontos de extensão para outros arquivos: campos extras do painel (f(o, d) → html com data-bss) e acionamento por tipo (f(o, d, quem) → texto | null). */
  const EXT = { campos: [], acionar: {} };
  const ehSanit = (tipo) => !!CAT[tipo];
  const PADRAO = { acionamento: 'manual', divisoria: false, barraU: false, cubas: 2, entupido: false, supplyLevel: 100, conservacao: 'boa' };
  function dados(obj) {
    const c = CAT[obj.tipo] || {}, d = Object.assign({}, PADRAO, obj.sanit || {});
    if (obj.sanit == null || obj.sanit.divisoria == null) d.divisoria = obj.tipo === 'mictorio_louca';
    d.ligacoes = { esgoto: c.esgoto ? { dn: c.esgoto } : null, agua: c.agua ? { dn: c.agua } : null };
    return d;
  }
  const larguraDe = (o) => (o.tipo === 'mictorio_coletivo' || o.tipo === 'bancada_cubas' || o.tipo === 'barra_apoio' || o.tipo === 'divisoria_sanitaria' || o.tipo === 'piso_lajotado') ? (+o.largura || CAT[o.tipo].w) : CAT[o.tipo].w;
  /** [185ª] Altura (m acima do piso do andar) da base do grupo 3D da peça: elevação gravada + y0 do catálogo quando o objeto não tem semY0. */
  const elevDe = (o) => (+o.elevacao || 0) + (o.semY0 || !CAT[o.tipo] ? 0 : (CAT[o.tipo].y0 || 0));
  const profDe = (o) => o.tipo === 'piso_lajotado' ? (+o.profundidade || CAT[o.tipo].d) : CAT[o.tipo].d;

  // ═════════════════════════════ TEXTURAS (canvas, geradas uma vez) ═════════════════════════════
  const _tex = {};
  function canvasTex(T, chave, w, h, pintar, opc) {
    if (_tex[chave]) return _tex[chave];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pintar(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); if (opc && opc.cor && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; _tex[chave] = t; return t;
  }
  let _semente = 11; const rnd = () => { _semente = (_semente * 16807) % 2147483647; return _semente / 2147483647; };
  /** Granito cinza (bancada das fotos): pontilhado preto/branco/cinza. */
  const texGranito = (T) => canvasTex(T, 'granito', 256, 256, (g, w, h) => { g.fillStyle = '#45484b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = rnd(); g.fillStyle = v < 0.45 ? '#1d1f21' : v < 0.8 ? '#6b6f73' : '#b9bcbf'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }, { cor: true });
  /** Grelha do ralo: furos radiais (como a da foto, branca). Alpha → furos escuros. */
  const texGrelha = (T) => canvasTex(T, 'grelha', 128, 128, (g, w) => {
    g.fillStyle = '#f1f1ec'; g.fillRect(0, 0, w, w); g.fillStyle = '#2a2a2a'; const c = w / 2;
    for (let anel = 0; anel < 4; anel++) { const r = 14 + anel * 11, n = 8 + anel * 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + anel * 0.2; g.save(); g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); g.rotate(a); g.fillRect(-4, -1.5, 8, 3); g.restore(); } }
    g.beginPath(); g.arc(c, c, 7, 0, TAU); g.fill(); g.strokeStyle = '#d9d9d2'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, w - 4);
  }, { cor: true });
  /** Lajota (1 peça por repetição): cor + rejunte nas bordas; normalMap (sulco do rejunte + leve relevo granilhado) e roughnessMap
   *  (rejunte áspero, esmalte mais liso) — o relevo é só de iluminação, sem polígonos extras (pedido do prompt). */
  function texLajota(T, corPeca, corRejunte) {
    const k = corPeca + corRejunte, N = 256, rej = 5;
    const mapa = canvasTex(T, 'laj-c' + k, N, N, (g) => { g.fillStyle = corRejunte; g.fillRect(0, 0, N, N); g.fillStyle = corPeca; g.fillRect(rej / 2, rej / 2, N - rej, N - rej); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(60,60,70,.16)'; g.fillRect(rej + rnd() * (N - 2 * rej), rej + rnd() * (N - 2 * rej), 1.5, 1.5); } }, { cor: true });
    const normal = canvasTex(T, 'laj-n', N, N, (g) => {
      const im = g.createImageData(N, N), d = im.data;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let nx = 0, ny = 0; const bx = Math.min(x, N - 1 - x), by = Math.min(y, N - 1 - y);
        if (bx < rej + 2) nx = (x < N / 2 ? -1 : 1) * (bx < rej / 2 ? 0 : 0.55); if (by < rej + 2) ny = (y < N / 2 ? -1 : 1) * (by < rej / 2 ? 0 : 0.55);   /* chanfro da peça descendo para o rejunte */
        nx += (rnd() - 0.5) * 0.06; ny += (rnd() - 0.5) * 0.06; const i = (y * N + x) * 4;
        d[i] = 128 + nx * 127; d[i + 1] = 128 - ny * 127; d[i + 2] = 255 * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    const rough = canvasTex(T, 'laj-r', N, N, (g) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, N, N); g.fillStyle = '#6a6a6a'; g.fillRect(rej / 2, rej / 2, N - rej, N - rej); });
    return { mapa, normal, rough };
  }
  /** Mapa de ambiente simples (cubo de canvas com degradê teto claro → piso escuro): as poças (metalness 1) precisam refletir ALGO. */
  let _env = null;
  function envCubo(T) {
    if (_env) return _env;
    const face = (topo, base) => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, topo); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return cv; };
    const lado = face('#eef2f6', '#7b838c');
    _env = new T.CubeTexture([lado, lado, face('#ffffff', '#ffffff'), face('#5d646b', '#5d646b'), lado, lado]); _env.needsUpdate = true; return _env;
  }

  // ═════════════════════════════ MATERIAIS E PEÇAS BÁSICAS ═════════════════════════════
  function kit(engine, wf, cw) {
    const T = engine.THREE;
    const std = (cor, r, m, ex) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: r, metalness: m }, ex || {}));
    return {
      T, wf,
      louca: (cor) => std(cor || 0xf4f5f6, 0.22, 0.02),
      inox: () => std(0xb9bfc6, 0.38, 0.6, { envMap: wf ? null : envCubo(T), envMapIntensity: 0.35 }),
      cromo: () => std(0xdfe3e8, 0.12, 0.95, { envMap: wf ? null : envCubo(T), envMapIntensity: 0.9 }),
      pvc: () => std(0xf2f2ee, 0.5, 0),
      plast: (cor) => std(cor, 0.55, 0.02),
      escuro: () => std(0x1e2124, 0.6, 0.1),
      granito: () => wf ? std(0) : new T.MeshStandardMaterial({ map: texGranito(T), roughness: 0.28, metalness: 0.05 }),
      agua: () => wf ? std(0) : new T.MeshStandardMaterial({ color: 0x9cc6dd, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55 }),
      led: (ok) => wf ? std(0) : new T.MeshBasicMaterial({ color: ok ? 0x22c55e : 0xef4444 }),
    };
  }
  function adder(g) { return (geo, mat, x, y, z, parte) => { const m = new g.userData.T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; if (parte) m.userData.parte = parte; g.add(m); return m; }; }
  /** Tubo por pontos (cantos vivos) — barras de apoio, sifões, engates. */
  function tubo(T, pts, r, seg) {
    const path = new T.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new T.LineCurve3(new T.Vector3(...pts[i]), new T.Vector3(...pts[i + 1])));
    return new T.TubeGeometry(path, Math.max(4, (pts.length - 1) * (seg || 2)), r, 8, false);
  }
  /** Tubo curvo (engate flexível, sifão sanfonado). */
  const tuboCurvo = (T, pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 24, r, 8, false);
  /** Torneira: manual (bica + cruzeta, como as das fotos) ou com sensor infravermelho (bica alta + janela preta do sensor). */
  function torneira(K, add, x, y, z, sensor) {
    const T = K.T, cr = K.cromo();
    if (sensor) {
      add(new T.CylinderGeometry(0.022, 0.026, 0.13, 14), cr, x, y + 0.065, z);
      const arco = add(new T.TorusGeometry(0.06, 0.016, 8, 16, Math.PI), cr, x, y + 0.13, z + 0.06); arco.rotation.y = Math.PI / 2;
      add(new T.CylinderGeometry(0.016, 0.014, 0.03, 10), cr, x, y + 0.115, z + 0.12);
      add(new T.BoxGeometry(0.026, 0.016, 0.006), K.escuro(), x, y + 0.09, z + 0.023, 'sensor');
    } else {
      add(new T.CylinderGeometry(0.018, 0.022, 0.07, 12), cr, x, y + 0.035, z);
      const bica = add(new T.CylinderGeometry(0.009, 0.009, 0.11, 10), cr, x, y + 0.06, z + 0.05); bica.rotation.x = Math.PI / 2.4;
      add(new T.BoxGeometry(0.07, 0.008, 0.012), cr, x, y + 0.085, z); add(new T.BoxGeometry(0.012, 0.008, 0.07), cr, x, y + 0.085, z);
    }
  }
  /** [185ª] Entrada do esgoto na parede: o tubo horizontal entra 5 cm (até o ramal vertical embutido, ver UndergroundSewageSystem.religar)
   *  e a canopla cromada cobre o furo na face do azulejo. Pedido: "devem ser feitas e não ficar 'no ar' ou 'no chão' sem se ligar". */
  const ENTRA_PAREDE = 0.05;
  function canopla(K, add, x, y, zParede) { const c = add(new K.T.CylinderGeometry(0.034, 0.034, 0.008, 18), K.cromo(), x, y, zParede + 0.004, 'canopla'); c.rotation.x = Math.PI / 2; return c; }
  /** Sifão branco (copo) + tubo até DENTRO da parede (com canopla). */
  function sifao(K, add, x, yTopo, zParede, zPeca) {
    const T = K.T, p = K.pvc();
    add(new T.CylinderGeometry(0.016, 0.016, 0.14, 10), p, x, yTopo - 0.07, zPeca);
    add(new T.CylinderGeometry(0.03, 0.03, 0.09, 12), p, x, yTopo - 0.18, zPeca, 'sifao');
    add(tubo(T, [[x, yTopo - 0.16, zPeca], [x, yTopo - 0.16, zParede - ENTRA_PAREDE]], 0.02), p, 0, 0, 0, 'saidaEsgoto');
    canopla(K, add, x, yTopo - 0.16, zParede);
  }

  // ═════════════════════════════ CONSTRUTORES (um por tipo) ═════════════════════════════
  function bacia(K, add, zc, cor) {
    const T = K.T, lc = K.louca(cor);
    const pe = add(new T.CylinderGeometry(0.105, 0.13, 0.3, 22), lc, 0, 0.15, zc - 0.03); pe.scale.z = 1.25;
    const prof = [[0.115, 0.27], [0.165, 0.32], [0.19, 0.375], [0.188, 0.4], [0.165, 0.402], [0.15, 0.385], [0.115, 0.34], [0.07, 0.3], [0.035, 0.28], [0, 0.275]].map(([r, y]) => new T.Vector2(r, y));
    const bowl = add(new T.LatheGeometry(prof, 26), lc, 0, 0, zc); bowl.scale.z = 1.28; bowl.material.side = T.DoubleSide;
    const agua = add(new T.CircleGeometry(0.06, 18), K.agua(), 0, 0.3, zc - 0.02); agua.rotation.x = -Math.PI / 2; agua.scale.y = 1.3;
    const ass = add(new T.TorusGeometry(0.152, 0.02, 8, 28), K.plast(0xf7f7f5), 0, 0.418, zc, 'assento'); ass.rotation.x = Math.PI / 2; ass.scale.y = 1.28;
  }
  const B = {
    /* [223ª] vasos detalhados (js/objetos/od-vaso-detalhado.js): assento/tampa reais, partes internas, caixa com mecanismo, descarga animada */
    vaso_caixa_elevada(K, add, o, d, D, g) { if (window.VasoDetalhado) return VasoDetalhado.construir('vaso_caixa_elevada', K, add, o, d, D, g); return B.vaso_valvula(K, add, o, d, D); },
    vaso_caixa_externa(K, add, o, d, D, g) { if (window.VasoDetalhado) return VasoDetalhado.construir('vaso_caixa_externa', K, add, o, d, D, g); return B.vaso_valvula(K, add, o, d, D); },   /* [253ª] */
    vaso_valvula(K, add, o, d, D, g) {
      if (window.VasoDetalhado && g) return VasoDetalhado.construir('vaso_valvula', K, add, o, d, D, g);
      const T = K.T; bacia(K, add, 0.03, null);
      add(new T.BoxGeometry(0.2, 0.3, 0.16), K.louca(), 0, 0.24, -D / 2 + 0.08);
      // válvula de descarga embutida: só o acabamento na parede, a ~1,0 m (foto: placa branca com tecla preta e cruz cromada)
      add(new T.BoxGeometry(0.13, 0.13, 0.012), K.plast(0xf2f2ee), 0, 1.0, -D / 2 + 0.006, 'valvula');
      add(new T.BoxGeometry(0.06, 0.06, 0.008), K.escuro(), 0, 1.0, -D / 2 + 0.014, 'tecla');
      [Math.PI / 4, -Math.PI / 4].forEach((a) => { const c = add(new T.BoxGeometry(0.07, 0.01, 0.006), K.cromo(), 0, 1.0, -D / 2 + 0.019); c.rotation.z = a; });
    },
    vaso_caixa_acoplada(K, add, o, d, D, g) {
      if (window.VasoDetalhado && g) return VasoDetalhado.construir('vaso_caixa_acoplada', K, add, o, d, D, g);
      const T = K.T; bacia(K, add, 0.08, null);
      add(new T.BoxGeometry(0.2, 0.3, 0.16), K.louca(), 0, 0.24, -D / 2 + 0.1);
      add(new T.BoxGeometry(0.37, 0.36, 0.17), K.louca(), 0, 0.42 + 0.18, -D / 2 + 0.095, 'caixa');
      add(new T.BoxGeometry(0.385, 0.025, 0.185), K.louca(), 0, 0.79, -D / 2 + 0.095);
      add(new T.CylinderGeometry(0.025, 0.025, 0.012, 16), K.cromo(), 0, 0.807, -D / 2 + 0.095, 'tecla');
      add(tuboCurvo(T, [[0.17, 0.25, -D / 2], [0.17, 0.3, -D / 2 + 0.04], [0.15, 0.44, -D / 2 + 0.05]], 0.006), K.inox());
    },
    mictorio_louca(K, add, o, d, D) {
      const T = K.T, lc = K.louca();
      const corpo = add(new T.CylinderGeometry(0.165, 0.14, 0.58, 22, 1, false, -Math.PI / 2, Math.PI), lc, 0, 0.29, -D / 2 + 0.01); corpo.scale.z = 1.8;
      add(new T.BoxGeometry(0.33, 0.58, 0.02), lc, 0, 0.29, -D / 2 + 0.01);
      const boca = add(new T.CircleGeometry(0.12, 20), K.louca(0xdfe3e6), 0, 0.26, -D / 2 + 0.24); boca.scale.y = 1.6; boca.rotation.x = -0.25;
      add(new T.CylinderGeometry(0.016, 0.016, 0.16, 10), K.cromo(), 0, 0.66, -D / 2 + 0.03);
      add(new T.BoxGeometry(0.06, 0.07, 0.05), K.cromo(), 0, 0.76, -D / 2 + 0.03, 'valvula');
      /* [185ª] saída de esgoto (DN 50) do fundo da louça para dentro da parede — o ramal vertical embutido desce dali até o piso */
      add(tubo(T, [[0, 0.06, -D / 2 + 0.15], [0, 0.06, -D / 2 - ENTRA_PAREDE]], 0.025), K.pvc(), 0, 0, 0, 'saidaEsgoto'); canopla(K, add, 0, 0.06, -D / 2);
      if (d.divisoria) [-1, 1].forEach((s) => add(new T.BoxGeometry(0.025, 0.8, 0.45), K.plast(0x9aa3ad), s * 0.375, 0.32, -D / 2 + 0.225, 'divisoria'));   /* placas de privacidade a 75 cm de eixo a eixo */
    },
    mictorio_coletivo(K, add, o, d, D) {
      const T = K.T, L = larguraDe(o), ix = K.inox(), z0 = -D / 2;
      // calha de inox (foto): costas de 42 cm, fundo, frente inclinada para fora com 22 cm, cabeceiras trapezoidais, bordas dobradas
      add(new T.BoxGeometry(L, 0.42, 0.006), ix, 0, 0.21, z0 + 0.003);
      const fundo = add(new T.BoxGeometry(L, 0.006, 0.27), ix, 0, 0.012, z0 + 0.15); fundo.rotation.x = 0.06;
      const frente = add(new T.BoxGeometry(L, 0.23, 0.006), ix, 0, 0.115, z0 + 0.31); frente.rotation.x = -0.2;
      const cab = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.29, 0), new T.Vector2(0.335, 0.225), new T.Vector2(0.35, 0.225), new T.Vector2(0, 0.42)]);
      /* [182ª] cabeceiras como chapa de 3 mm (ExtrudeGeometry): as duas faces existem de verdade — antes era um plano com DoubleSide, e o
       * material compartilhado do alumínio (MaterialLibrary, só face da frente) fazia a lateral sumir vista de um dos lados */
      [-1, 1].forEach((s) => { const m = add(new T.ExtrudeGeometry(cab, { depth: 0.003, bevelEnabled: false }), ix, s * L / 2 - 0.0015, 0, z0); m.rotation.y = -Math.PI / 2; });
      add(new T.BoxGeometry(L + 0.02, 0.012, 0.03), ix, 0, 0.42, z0 + 0.015); add(new T.BoxGeometry(L + 0.02, 0.012, 0.03), ix, 0, 0.228, z0 + 0.34);
      add(new T.CylinderGeometry(0.008, 0.008, L - 0.06, 8), K.cromo(), 0, 0.39, z0 + 0.03).rotation.z = Math.PI / 2;   /* tubo de lavagem perfurado */
      add(new T.BoxGeometry(L - 0.02, 0.002, 0.2), K.agua(), 0, 0.03, z0 + 0.15);   /* lâmina d'água no fundo */
      // registro + engate flexível de inox em "S" (foto) chegando na borda de trás
      add(new T.CylinderGeometry(0.022, 0.022, 0.05, 12), K.cromo(), -0.18, 0.66, z0 + 0.025).rotation.x = Math.PI / 2;
      add(tuboCurvo(T, [[-0.18, 0.66, z0 + 0.05], [-0.12, 0.6, z0 + 0.06], [-0.02, 0.52, z0 + 0.03], [0.02, 0.44, z0 + 0.02]], 0.007), ix);
      // ralos da calha + sifão de PVC saindo de lado até o tubo de queda (foto: para a direita)
      const lado = o.sanit && o.sanit.saida === 'esquerda' ? -1 : 1, xs = lado * (L / 2 - 0.12);
      [-L / 2 + 0.12, 0, xs].forEach((x) => add(new T.CylinderGeometry(0.022, 0.022, 0.04, 12), K.escuro(), x, -0.01, z0 + 0.15));
      const xq = xs + lado * 0.32, yPiso = -elevDe(o);
      add(tubo(T, [[xs, -0.03, z0 + 0.15], [xs, -0.12, z0 + 0.15], [xq, -0.12, z0 + 0.15]], 0.025), K.pvc(), 0, 0, 0, 'sifao');
      /* [185ª] o sifão não termina mais "no ar": joelho 90° e tubo de queda DN 50 aparente descendo até o piso, onde entra no ramal enterrado (luva no piso) */
      add(new T.SphereGeometry(0.03, 12, 8), K.pvc(), xq, -0.12, z0 + 0.15, 'joelho');
      add(tubo(T, [[xq, -0.12, z0 + 0.15], [xq, yPiso, z0 + 0.15]], 0.025), K.pvc(), 0, 0, 0, 'saidaEsgoto');
      add(new T.CylinderGeometry(0.031, 0.031, 0.05, 14), K.pvc(), xq, yPiso + 0.025, z0 + 0.15, 'luva');
      [-0.12 - 0.35, -0.12 - 0.9].forEach((yb) => { if (yb > yPiso + 0.05) { add(new T.TorusGeometry(0.029, 0.005, 6, 16), K.cromo(), xq, yb, z0 + 0.15).rotation.x = Math.PI / 2; add(new T.BoxGeometry(0.012, 0.012, 0.15), K.cromo(), xq, yb, z0 + 0.075); } });   /* abraçadeiras presas na parede */
    },
    ralo_sifonado(K, add, o, d) {
      const T = K.T, gr = add(new T.PlaneGeometry(0.15, 0.15), K.wf ? K.pvc() : new T.MeshStandardMaterial({ map: texGrelha(T), roughness: 0.5 }), 0, 0.004, 0, 'grelha'); gr.rotation.x = -Math.PI / 2;
      if (d.entupido) { const a = add(new T.CircleGeometry(0.06, 16), K.agua(), 0, 0.006, 0); a.rotation.x = -Math.PI / 2; }
      // caixa sifonada enterrada (aparece no "Visualizar Subsolo" da 176ª) — DN 50 de saída
      const cx = add(new T.CylinderGeometry(0.075, 0.07, 0.2, 16), K.pvc(), 0, -0.11, 0, 'caixaSifonada'); cx.castShadow = false;
    },
    lavatorio_suspenso(K, add, o, d, D) {
      const T = K.T, lc = K.louca(), zb = -D / 2;
      const sh = new T.Shape(); sh.moveTo(-0.23, -zb); sh.lineTo(0.23, -zb); sh.lineTo(0.23, 0); sh.absellipse(0, 0, 0.23, 0.2, 0, -Math.PI, true); sh.lineTo(-0.23, -zb);
      const furo = new T.Path(); furo.absellipse(0, -0.03, 0.17, 0.13, 0, TAU, false); sh.holes.push(furo);
      const ext = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 }); ext.rotateX(-Math.PI / 2);
      add(ext, lc, 0, 0.0, 0);
      const cuba = add(new T.SphereGeometry(1, 22, 10, 0, TAU, Math.PI / 2, Math.PI / 2), lc, 0, 0.16, 0.03); cuba.scale.set(0.17, 0.13, 0.13); cuba.material.side = T.DoubleSide;
      add(new T.CircleGeometry(0.018, 12), K.cromo(), 0, 0.032, 0.03).rotation.x = -Math.PI / 2;
      torneira(K, add, 0, 0.16, zb + 0.06, d.acionamento === 'sensor');
      sifao(K, add, 0, 0.03, zb, 0.02);
      if (d.barraU !== false) {   /* barra de apoio em "U" em volta (foto, lavatório PCD) */
        const r = 0.017, y = 0.02;
        add(tubo(T, [[-0.33, 0.3, zb + 0.04], [-0.33, y, zb + 0.04], [-0.33, y, 0.3], [0.33, y, 0.3], [0.33, y, zb + 0.04], [0.33, 0.3, zb + 0.04]], r), K.inox(), 0, 0, 0, 'barra');
        [[-0.33, 0.3], [0.33, 0.3], [-0.33, y], [0.33, y]].forEach(([x, yy]) => add(new T.CylinderGeometry(0.035, 0.035, 0.012, 16), K.inox(), x, yy, zb + 0.006).rotation.x = Math.PI / 2);
        add(tubo(T, [[-0.33, y, zb + 0.006], [-0.33, y, zb + 0.04]], r), K.inox()); add(tubo(T, [[0.33, y, zb + 0.006], [0.33, y, zb + 0.04]], r), K.inox());
      }
    },
    bancada_cubas(K, add, o, d, D) {
      const T = K.T, L = larguraDe(o), n = Math.max(1, Math.min(6, d.cubas | 0 || 2)), zb = -D / 2, esp = 0.02, yT = 0.1;
      const sh = new T.Shape(); sh.moveTo(-L / 2, -zb); sh.lineTo(L / 2, -zb); sh.lineTo(L / 2, zb); sh.lineTo(-L / 2, zb); sh.lineTo(-L / 2, -zb);
      const xs = []; for (let i = 0; i < n; i++) xs.push(-L / 2 + L * (i + 0.5) / n);
      xs.forEach((x) => { const h = new T.Path(); h.absellipse(x, 0.0, 0.2, 0.145, 0, TAU, false); sh.holes.push(h); });
      const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 22 }); g.rotateX(-Math.PI / 2);
      const gm = K.granito(); if (gm.map) { gm.map.repeat.set(L, D); }
      add(g, gm, 0, yT, 0, 'tampo');
      add(new T.BoxGeometry(L, 0.1, 0.02), gm, 0, yT + esp + 0.05, zb + 0.01, 'frontao');
      add(new T.BoxGeometry(L, 0.05, 0.02), gm, 0, yT - 0.015, -zb - 0.01, 'saia');
      xs.forEach((x) => {
        const c = add(new T.SphereGeometry(1, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), K.louca(), x, yT + 0.002, 0); c.scale.set(0.2, 0.15, 0.145); c.material.side = T.DoubleSide;
        torneira(K, add, x, yT + esp, zb + 0.07, d.acionamento === 'sensor');
        add(tuboCurvo(T, [[x, yT - 0.15, 0], [x, yT - 0.3, -0.02], [x + 0.03, yT - 0.38, zb + 0.12], [x, yT - 0.42, zb + 0.05]], 0.02), K.pvc(), 0, 0, 0, 'sifao');   /* sifão sanfonado (foto) até o tê do coletor */
        add(new T.CylinderGeometry(0.026, 0.026, 0.07, 12), K.pvc(), x, yT - 0.42, zb + 0.05, 'te').rotation.z = Math.PI / 2;
      });
      /* [185ª] coletor DN 40 encostado na parede ligando os sifões e UMA saída para dentro da parede no meio (o ramal embutido desce dali) */
      const yC = yT - 0.42, zC = zb + 0.05, xa = Math.min(...xs, 0), xb2 = Math.max(...xs, 0);
      if (xb2 - xa > 0.01) add(tubo(T, [[xa, yC, zC], [xb2, yC, zC]], 0.02), K.pvc(), 0, 0, 0, 'coletor');
      add(tubo(T, [[0, yC, zC], [0, yC, zb - ENTRA_PAREDE]], 0.02), K.pvc(), 0, 0, 0, 'saidaEsgoto'); canopla(K, add, 0, yC, zb);
      [-L / 2 + 0.15, L / 2 - 0.15].forEach((x) => { const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.4, 0), new T.Vector2(0, -0.3)]); const m = add(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), K.inox(), x - 0.01, yT, zb); m.rotation.y = -Math.PI / 2; });   /* mãos-francesas */
    },
    barra_apoio(K, add, o, d, D) {
      const T = K.T, L = larguraDe(o), zb = -D / 2, y = 0.04, ix = K.inox();
      add(tubo(T, [[-L / 2 + 0.02, y, zb], [-L / 2 + 0.02, y, zb + 0.05], [L / 2 - 0.02, y, zb + 0.05], [L / 2 - 0.02, y, zb]], 0.016), ix, 0, 0, 0, 'barra');
      [-1, 1].forEach((s) => add(new T.CylinderGeometry(0.035, 0.035, 0.012, 18), ix, s * (L / 2 - 0.02), y, zb + 0.006).rotation.x = Math.PI / 2);
    },
    dispenser_papel_higienico(K, add, o, d, D) {
      const T = K.T, c = add(new T.CylinderGeometry(0.15, 0.15, D - 0.01, 28), K.plast(o.cor && /^#/.test(o.cor) ? o.cor : CAT[o.tipo].cor), 0, 0.15, 0.005, 'corpo'); c.rotation.x = Math.PI / 2;
      add(new T.BoxGeometry(0.06, 0.006, 0.01), K.escuro(), 0.0, 0.25, D / 2 + 0.001);   /* fechadura (fenda) */
      add(new T.BoxGeometry(0.12, 0.012, 0.012), K.escuro(), 0, 0.03, D / 2 - 0.02, 'saida');
      const rolo = add(new T.CylinderGeometry(0.13, 0.13, D - 0.03, 22), K.plast(0xfbfbf8), 0, 0.15, 0.005, 'nivel'); rolo.rotation.x = Math.PI / 2; rolo.visible = false;
      add(new T.SphereGeometry(0.008, 8, 6), K.led(d.supplyLevel > 0), 0.1, 0.23, D / 2, 'led');
    },
    suporte_papel_higienico(K, add, o, d, D) {
      const T = K.T, zb = -D / 2, ix = K.inox();
      add(new T.BoxGeometry(0.03, 0.08, 0.012), ix, -0.07, 0.07, zb + 0.006); add(new T.BoxGeometry(0.03, 0.08, 0.012), ix, 0.07, 0.07, zb + 0.006);
      add(new T.CylinderGeometry(0.008, 0.008, 0.15, 8), ix, 0, 0.07, zb + 0.07).rotation.z = Math.PI / 2;
      [-0.07, 0.07].forEach((x) => add(new T.BoxGeometry(0.01, 0.01, 0.07), ix, x, 0.07, zb + 0.04));
      const r = 0.02 + 0.035 * Math.max(0, d.supplyLevel) / 100;   /* o rolo diminui com o nível */
      const rolo = add(new T.CylinderGeometry(r, r, 0.1, 18), K.plast(0xfbfbf8), 0, 0.07, zb + 0.07, 'nivel'); rolo.rotation.z = Math.PI / 2; rolo.visible = d.supplyLevel > 0;
      add(new T.CylinderGeometry(0.02, 0.02, 0.102, 12), K.plast(0xb08a5a), 0, 0.07, zb + 0.07).rotation.z = Math.PI / 2;   /* tubete */
      add(new T.SphereGeometry(0.006, 8, 6), K.led(d.supplyLevel > 0), 0.065, 0.12, zb + 0.014, 'led');
    },
    dispenser_sabonete(K, add, o, d, D) {
      const T = K.T; add(new T.BoxGeometry(0.12, 0.26, D - 0.01), K.plast(0xdcd8cc), 0, 0.13, 0.0, 'corpo');
      add(new T.BoxGeometry(0.1, 0.16, 0.01), K.plast(0x6e7378), 0, 0.15, D / 2 - 0.005);   /* frente cinza (foto) */
      const h = 0.13 * Math.max(0.02, d.supplyLevel / 100); add(new T.BoxGeometry(0.03, h, 0.004), K.plast(0xe9d36a), -0.03, 0.08 + h / 2, D / 2 + 0.001, 'nivel');   /* visor do nível */
      add(new T.BoxGeometry(0.07, 0.03, 0.03), K.plast(0x9aa0a6), 0, 0.03, D / 2, 'botao');
      add(new T.SphereGeometry(0.006, 8, 6), K.led(d.supplyLevel > 0), 0.035, 0.235, D / 2 + 0.001, 'led');
    },
    dispenser_papel_toalha(K, add, o, d, D) {
      const T = K.T; add(new T.BoxGeometry(0.27, 0.33, D - 0.01), K.plast(0xf3f3f1), 0, 0.165, 0, 'corpo');
      add(new T.BoxGeometry(0.15, 0.06, 0.006), K.plast(0xd8dde2), 0, 0.27, D / 2 - 0.002); add(new T.BoxGeometry(0.17, 0.012, 0.03), K.escuro(), 0, 0.012, 0.0, 'saida');
      const papel = add(new T.BoxGeometry(0.2, 0.04, 0.004), K.plast(0xfbfbf8), 0, -0.01, 0.02, 'nivel'); papel.visible = d.supplyLevel > 0;
      add(new T.SphereGeometry(0.006, 8, 6), K.led(d.supplyLevel > 0), 0.11, 0.3, D / 2 + 0.001, 'led');
    },
    secador_maos(K, add, o, d, D) {
      const T = K.T; const c = add(new T.CylinderGeometry(0.12, 0.11, 0.33, 22, 1, false, -Math.PI / 2, Math.PI), K.louca(0xf4f5f6), 0, 0.165, -D / 2 + 0.005, 'corpo'); c.scale.z = 1.6;
      add(new T.BoxGeometry(0.24, 0.33, 0.01), K.louca(), 0, 0.165, -D / 2 + 0.005);
      add(new T.CylinderGeometry(0.03, 0.035, 0.05, 12), K.escuro(), 0, -0.02, -D / 2 + 0.1, 'bocal');
      add(new T.SphereGeometry(0.03, 10, 8), K.plast(0x2b5aa8), 0, 0.22, -D / 2 + 0.19);
      add(tubo(T, [[0.08, -0.0, -D / 2 + 0.01], [0.08, -0.22, -D / 2 + 0.01], [0.5, -0.32, -D / 2 + 0.01]], 0.004), K.escuro(), 0, 0, 0, 'cabo');   /* cabo aparente (foto) */
    },
    lixeira_pedal(K, add, o) {
      const T = K.T; add(new T.CylinderGeometry(0.15, 0.13, 0.33, 22), K.plast(o.cor && /^#/.test(o.cor) ? o.cor : 0xf0f0ec), 0, 0.165, 0, 'corpo');
      add(new T.TorusGeometry(0.15, 0.012, 6, 22), K.escuro(), 0, 0.33, 0).rotation.x = Math.PI / 2;   /* saco preto dobrado na borda */
      add(new T.CylinderGeometry(0.152, 0.152, 0.02, 22), K.plast(0xf0f0ec), 0, 0.345, 0);
      add(new T.BoxGeometry(0.1, 0.012, 0.06), K.escuro(), 0, 0.01, 0.16, 'pedal');
    },
    divisoria_sanitaria(K, add, o, d, D) {
      const T = K.T, L = larguraDe(o), alt = d.altura || 1.8, folga = 0.15;
      add(new T.BoxGeometry(L, alt, 0.025), K.plast(o.cor && /^#/.test(o.cor) ? o.cor : CAT.divisoria_sanitaria.cor), 0, folga + alt / 2, 0, 'painel');
      [-L / 2 + 0.08, L / 2 - 0.08].forEach((x) => add(new T.CylinderGeometry(0.015, 0.02, folga, 10), K.inox(), x, folga / 2, 0));
    },
    piso_lajotado(K, add, o, d) {
      const T = K.T, L = larguraDe(o), P = profDe(o), tam = d.lajota || 0.4;
      let mat;
      if (K.wf) mat = K.louca();
      else {
        const tx = texLajota(T, d.corPeca || '#c4c8cc', d.corRejunte || '#55585c');
        const clone = (t) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(L / tam, P / tam); return c; };   /* clone compartilha a imagem (GPU sobe 1 vez) */
        mat = new T.MeshStandardMaterial({ map: clone(tx.mapa), normalMap: clone(tx.normal), roughnessMap: clone(tx.rough), roughness: 1, metalness: 0, normalScale: new T.Vector2(0.8, 0.8) });
      }
      const m = add(new T.PlaneGeometry(L, P), mat, 0, 0.003, 0, 'piso'); m.rotation.x = -Math.PI / 2; m.castShadow = false;
    },
  };

  // ═════════════════════════════ VALIDAÇÃO NBR (afastamentos) ═════════════════════════════
  /** Raio (origem p, direção u) × segmento AB "engordado" pela meia espessura: distância até a face, ou Infinity. */
  function raioSeg(px, pz, ux, uz, ax, az, bx, bz, meia) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1e-6) return Infinity;
    const den = ux * dz - uz * dx; if (Math.abs(den) < 1e-9) return Infinity;
    const t = ((ax - px) * dz - (az - pz) * dx) / den, s = ((ax - px) * uz - (az - pz) * ux) / den;
    if (t < -1e-6 || s < -0.02 || s > 1.02) return Infinity;
    const cos = Math.abs((ux * -dz + uz * dx) / L);   /* ângulo de incidência: tira a meia espessura na direção do raio */
    return Math.max(0, t - meia / Math.max(0.2, cos));
  }
  /** Obstáculos (paredes + divisórias + peças no chão) do mesmo andar como segmentos. */
  function obstaculos(map, piso, ignorarId, base) {
    const segs = []; base = +base || 0;   /* [240ª] base = cota do piso da peça: prédios com andares por ELEVAÇÃO (mesmo 'piso') não misturam o térreo com o 2º andar */
    (map.walls || []).forEach((w) => { if ((w.piso || 0) !== piso) return; const eb = +w.elevacaoBase || 0, et = eb + (+(w.height != null ? w.height : w.altura) || 2.8); if (et <= base + 0.05 || eb >= base + 0.9) return; segs.push({ a: [w.x1, w.y1], b: [w.x2, w.y2], meia: (w.espessura || 0.12) / 2, tipo: 'parede' }); });
    (map.objects || []).forEach((o) => {
      if (o.id === ignorarId || (o.piso || 0) !== piso) return;
      const c = CAT[o.tipo]; if (c && (c.classe === 'piso' || c.classe === 'ralo' || c.classe === 'consumivel' || o.tipo === 'barra_apoio' || o.tipo === 'secador_maos')) return;
      const rel = (+o.elevacao || 0) - base; if (o.tipo === 'piso' || rel > 0.9 || rel < -0.05) return;   /* abaixo do piso da peça (ex.: tubos no forro do andar de baixo) não conta */
      if (o.tipo === 'esgoto_tubo' || (window.UndergroundSewageSystem && UndergroundSewageSystem.EQ[o.tipo]) || /^ct-/.test(o.tipo || '')) return;   /* [176ª] enterrados e tubulações não ocupam o piso */
      const L = c ? larguraDe(o) : (+o.largura || 0.5), P = c ? profDe(o) : (+o.profundidade || 0.5), a = o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a);
      const r = [ca, sa], f = [-sa, ca], pt = (u, v) => [o.x + r[0] * u + f[0] * v, o.y + r[1] * u + f[1] * v];
      const q = [pt(-L / 2, -P / 2), pt(L / 2, -P / 2), pt(L / 2, P / 2), pt(-L / 2, P / 2)];
      for (let i = 0; i < 4; i++) segs.push({ a: q[i], b: q[(i + 1) % 4], meia: o.tipo === 'divisoria_sanitaria' ? 0.0125 : 0, tipo: c ? o.tipo : 'objeto' });
    });
    return segs;
  }
  /** validateSanitaryPlacement(map, obj) → { ok, lateral (m, menor distância do EIXO a uma parede/divisória lateral), frente (m livres),
   *  problemas:[texto] }. Regra pedida: eixo ≥ 40 cm da parede lateral; ≥ 60 cm livres na frente (NBR 9050 / códigos de obra). */
  function validateSanitaryPlacement(map, obj) {
    const c = CAT[obj.tipo]; if (!c || (c.classe !== 'vaso' && obj.tipo !== 'mictorio_louca')) return { ok: true, lateral: null, frente: null, problemas: [] };
    const a = obj.angulo || 0, f = [-Math.sin(a), Math.cos(a)], r = [Math.cos(a), Math.sin(a)], D = profDe(obj), base = Math.max(0, (+obj.elevacao || 0) - (obj.semY0 && c.y0 ? c.y0 : 0)), segs = obstaculos(map, obj.piso || 0, obj.id, base);
    let lateral = Infinity;
    [-D / 2 + 0.05, 0, D / 2].forEach((t) => {   /* amostras ao longo da profundidade da peça (eixo) */
      const px = obj.x + f[0] * t, pz = obj.y + f[1] * t;
      [1, -1].forEach((s) => segs.forEach((g) => { lateral = Math.min(lateral, raioSeg(px, pz, r[0] * s, r[1] * s, g.a[0], g.a[1], g.b[0], g.b[1], g.meia)); }));
    });
    let frente = Infinity; const fx = obj.x + f[0] * D / 2, fz = obj.y + f[1] * D / 2;
    [-0.15, 0, 0.15].forEach((u) => segs.forEach((g) => { frente = Math.min(frente, raioSeg(fx + r[0] * u, fz + r[1] * u, f[0], f[1], g.a[0], g.a[1], g.b[0], g.b[1], g.meia)); }));
    const problemas = [];
    if (lateral < 0.40 - 0.005) problemas.push('Eixo a ' + Math.round(lateral * 100) + ' cm da parede/divisória lateral (mínimo 40 cm).');
    if (frente < 0.60 - 0.005) problemas.push('Área livre na frente de ' + Math.round(frente * 100) + ' cm (mínimo 60 cm).');
    return { ok: !problemas.length, lateral: isFinite(lateral) ? lateral : null, frente: isFinite(frente) ? frente : null, problemas };
  }

  // ═════════════════════════════ GRAFO HIDRÁULICO + RALOS (DrainNode) ═════════════════════════════
  /** Ralo sifonado = nó terminal de descarte do banheiro (a água do piso e a saída das peças próximas chegam nele). */
  class DrainNode {
    constructor(obj) { this.id = obj.id; this.x = obj.x; this.z = obj.y; this.piso = obj.piso || 0; this.entupido = !!(obj.sanit && obj.sanit.entupido); this.dn = CAT.ralo_sifonado.esgoto; }
    /** Vetor normalizado (plano XZ) de um ponto até este ralo + distância. */
    vetorDe(x, z) { const dx = this.x - x, dz = this.z - z, L = Math.hypot(dx, dz) || 1e-6; return { x: dx / L, z: dz / L, dist: L }; }
  }
  /** Grafo local do banheiro: peças (geradoras de efluente) → ralo mais próximo (ou ponto de esgoto da peça). A 176ª (esgoto subterrâneo)
   *  lê `pontosDeEsgoto(map)` para ligar estes nós à rede enterrada. */
  /** [185ª] Saída de esgoto de uma peça em coordenadas do mundo (mesmas medidas da malha 3D). */
  function saidaEsgoto(o) {
    const D = profDe(o), W = larguraDe(o), a = o.angulo || 0, f = [-Math.sin(a), Math.cos(a)], r = [Math.cos(a), Math.sin(a)], el = elevDe(o);
    let u = 0, v = 0, y = 0, parede = false;   /* u = lateral (+x local), v = frente (+z local) */
    if (o.tipo === 'ralo_sifonado') { v = 0; }
    else if (o.tipo.indexOf('vaso') === 0) { v = -D / 2 + 0.25; }   /* eixo do esgoto ≈ 25–30 cm da parede acabada */
    else if (o.tipo === 'mictorio_coletivo') { const lado = o.sanit && o.sanit.saida === 'esquerda' ? -1 : 1; u = lado * (W / 2 - 0.12 + 0.32); v = -D / 2 + 0.15; }
    else if (o.tipo === 'lavatorio_suspenso') { v = -D / 2 - ENTRA_PAREDE; y = el + 0.03 - 0.16; parede = true; }
    else if (o.tipo === 'bancada_cubas') { v = -D / 2 - ENTRA_PAREDE; y = el + 0.1 - 0.42; parede = true; }
    else if (o.tipo === 'mictorio_louca') { v = -D / 2 - ENTRA_PAREDE; y = el + 0.06; parede = true; }
    else { v = -D / 2 + 0.08; }
    /* a rotação do grupo 3D é rotY = −ângulo: +x local → (cos a, sin a) no plano; +z local → (−sin a, cos a) */
    /* [340ª] "resolva para que haja ligação em todos os andares": `base` = cota do piso em que a peça está (prédios gerados pelo editor ficam todos no nível 0, com cada andar na sua elevação). Peça de piso (vaso, ralo, mictório coletivo) descarrega em `base`; peça de parede, na altura do sifão, que já inclui a elevação. Com isso o sistema de esgoto liga as peças em qualquer andar. */
    const base = nivelPiso340(o);
    if (!parede) y = base;
    return { x: +(o.x + r[0] * u + f[0] * v).toFixed(4), z: +(o.y + r[1] * u + f[1] * v).toFixed(4), y: +Math.max(0, y).toFixed(3), parede, base: +base.toFixed(3) };
  }
  /** [340ª] cota do piso sob a peça: `o.sanit.nivel` quando informado (editor de prédios); senão a elevação (sem a altura de montagem das peças de parede). */
  function nivelPiso340(o) {
    if (o.sanit && Number.isFinite(+o.sanit.nivel) && o.sanit.nivel !== null && o.sanit.nivel !== '') return Math.max(0, +o.sanit.nivel);
    const el = +o.elevacao || 0, y0 = (CAT[o.tipo] && CAT[o.tipo].y0) || 0;
    if (!o.semY0 || !y0) return Math.max(0, el);
    const b = el - y0; return Math.abs(b) < 0.5 ? 0 : Math.max(0, b);   /* peça de parede com a altura mexida à mão: perto do chão conta como térreo */
  }
  class HydraulicGraph {
    constructor(map) { this.map = map; this.ralos = (map.objects || []).filter((o) => o.tipo === 'ralo_sifonado').map((o) => new DrainNode(o)); }
    raloMaisProximo(x, z, piso) { let b = null; this.ralos.forEach((r) => { if (r.piso !== (piso || 0)) return; const d = Math.hypot(r.x - x, r.z - z); if (!b || d < b.d) b = { r, d }; }); return b ? b.r : null; }
    /** Pontos de esgoto (onde cada peça descarrega, com DN): usado pela rede subterrânea.
     *  [185ª] cada ponto agora é a SAÍDA REAL da malha: { x, z, y (altura acima do piso; 0 = no piso), parede (true = embutida na parede) }.
     *  Peças de parede (lavatório, bancada, mictório de louça) descarregam DENTRO da parede, à altura do sifão — o ramal vertical
     *  embutido desce dali até o piso (UndergroundSewageSystem.religar). Vaso e ralo descarregam no piso; o mictório coletivo
     *  desce pelo tubo de queda aparente até o piso. */
    pontosDeEsgoto() {
      return (this.map.objects || []).filter((o) => CAT[o.tipo] && CAT[o.tipo].esgoto).map((o) => Object.assign({ id: o.id, tipo: o.tipo, dn: CAT[o.tipo].esgoto, piso: o.piso || 0 }, saidaEsgoto(o)));
    }
  }

  // ═════════════════════════════ SOM (gerado, sem arquivos — funciona em file:///) ═════════════════════════════
  function ruidoBuf(ctx, seg) { const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let ult = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; ult = 0.97 * ult + 0.03 * w; d[i] = w * 0.6 + ult * 3; } return b; }
  function camada(ctx, dest, { dur, tipoF, f0, f1, q, ataque, sustenta, vol, lfo }) {
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = ruidoBuf(ctx, dur + 0.2);
    const f = ctx.createBiquadFilter(); f.type = tipoF; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.setValueAtTime(vol, t + ataque + sustenta); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (lfo) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = lfo; og.gain.value = f0 * 0.25; o.connect(og); og.connect(f.frequency); o.start(t); o.stop(t + dur); }
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.1);
  }
  const SONS = {
    /** Caixa acoplada: abre a comporta (gorgolejo grave), esvazia devagar (~4 s) e o enchimento chia baixinho no fim. */
    caixa(ctx, dest) { camada(ctx, dest, { dur: 4.2, tipoF: 'lowpass', f0: 900, f1: 220, q: 1.2, ataque: 0.35, sustenta: 1.6, vol: 0.55, lfo: 7 }); camada(ctx, dest, { dur: 5.5, tipoF: 'bandpass', f0: 2600, f1: 2200, q: 2, ataque: 2.5, sustenta: 2, vol: 0.06 }); return 5.6; },
    /** Válvula de descarga: pancada de alta pressão súbita, chiado forte por ~2,5 s e corte seco. */
    valvula(ctx, dest) { camada(ctx, dest, { dur: 2.9, tipoF: 'highpass', f0: 1400, f1: 900, q: 0.7, ataque: 0.02, sustenta: 2.5, vol: 0.7 }); camada(ctx, dest, { dur: 2.9, tipoF: 'lowpass', f0: 500, f1: 260, q: 1, ataque: 0.05, sustenta: 2.4, vol: 0.5, lfo: 11 }); return 3; },
    /** Água da torneira na cuba (sensor fecha sozinho). */
    pia(ctx, dest, seg) { const d = seg || 3.5; camada(ctx, dest, { dur: d, tipoF: 'bandpass', f0: 2400, f1: 2100, q: 0.9, ataque: 0.08, sustenta: d - 0.4, vol: 0.35, lfo: 5 }); return d; },
    secador(ctx, dest) { camada(ctx, dest, { dur: 5, tipoF: 'lowpass', f0: 1100, f1: 900, q: 0.6, ataque: 0.3, sustenta: 4.2, vol: 0.45 }); const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 118; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 5); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 5.1); return 5.2; },
  };
  function tocar(obj, nome, extra) {
    const A = window.UnifiedAudioManager; if (!A || !A.tocarEm) return;
    const map = (window.View3D && View3D._map) || null, y = (obj.piso || 0) * ((map && map.alturaPiso) || 2.8) + (+obj.elevacao || 0) + 0.4;
    try { A.tocarEm({ x: obj.x, y, z: obj.y }, (ctx, dest) => SONS[nome](ctx, dest, extra), { cat: 'efeitos', rotulo: { caixa: 'descarga (caixa acoplada)', valvula: 'descarga (válvula de parede)', pia: 'água da pia', secador: 'secador de mãos' }[nome], vol: 1, refDistance: 1.2 }); } catch (e) { /* sem som */ }
  }

  // ═════════════════════════════ CONSTRUÇÃO NO MOTOR 3D ═════════════════════════════
  const _avisados = {};
  function construir(engine, obj, baseY, wf, cw) {
    const I = IT(), K = kit(engine, wf, cw), g = I.grupo(engine, obj, baseY), c = CAT[obj.tipo], d = dados(obj), D = profDe(obj), W = larguraDe(obj);
    g.userData.T = K.T; g.userData.bss = obj.tipo; g.userData.odObjId = obj.id;   /* [378ª] o piso lajotado não tem malha clicável: sem este id ele continuava na cena depois de excluído ou editado */
    try { B[obj.tipo](K, adder(g), obj, d, D, g); } catch (e) { console.warn('[Banheiro] malha', obj.tipo, e); }
    /* [253ª] partes móveis (tampa/pedal da lixeira, barra articulada): mesmo mecanismo das gavetas/portas do ObjDet (userData.odMovel) —
       a Interacao (E / duplo clique) alterna obj.abertos[chave] e anima a pose a cada quadro */
    if (window.ObjDet && ObjDet.aplicarPose) g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (!mv) return; mv.obj = obj; ObjDet.aplicarPose(x, ObjDet.poseAberta(obj, mv) ? 1 : 0); (engine._odMoveis = engine._odMoveis || new Set()).add(x); });
    // alerta técnico visual (NBR): faixa vermelha translúcida no chão mostrando a área exigida + aviso (uma vez por peça)
    /* [224ª] "O tapete que vem junto com o vaso deve ser opcional" — a faixa vermelha do alerta NBR no chão só aparece com sanit.alertaNBR
       ligado (padrão: ligado, como antes); desligado, a regra continua avaliada (o aviso de texto vale), só a faixa some. */
    if (!wf && engine.mapData && (c.classe === 'vaso' || obj.tipo === 'mictorio_louca')) {
      const v = validateSanitaryPlacement(engine.mapData, obj); obj._nbr = v;
      /* [225ª] "A faixa vermelha deve ser opcional, por padrão desabilitada" — só com sanit.alertaNBR === true; o aviso em texto continua */
      if (!v.ok) { const k = obj.id + v.problemas.join(); if (!_avisados[k] && !engine._estudio3d) { _avisados[k] = true; if (window.InfraUI) InfraUI.toast('⚠️ ' + (obj.nome || c.rotulo.split(' (')[0]) + ': ' + v.problemas.join(' '), 'error', 4200); } }
      if (!v.ok && obj.sanit && obj.sanit.alertaNBR === true) {
        const T = K.T, el = -(+obj.elevacao || 0) + 0.012, m = new T.Mesh(new T.PlaneGeometry(Math.max(0.8, W), 0.6), new T.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.28, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(0, el, D / 2 + 0.3); m.userData.semPick = true; m.raycast = () => {}; m.userData.parte = 'alertaNBR'; g.add(m);
      }
    }
    if (c.classe !== 'piso') I.pick(engine, obj, g, W, c.h, D, baseY + c.h / 2);
    else g.traverse((m) => { if (m.isMesh) { m.userData.semPick = true; m.raycast = () => {}; } });   /* o piso não "rouba" cliques (seleção pelo 2D) */
    if (!engine._bss) engine._bss = new Map(); engine._bss.set(obj.id, { g, obj });
    return g;
  }

  // ═════════════════════════════ ESTADO DO MAPA (vazamentos, uso simulado) ═════════════════════════════
  function estado(map) {
    map = map || (IT() && IT().mapaAtivo()); if (!map) return null;
    const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.banheiro); if (outro && !map.banheiro) map.banheiro = outro.banheiro;
    const e = map.banheiro = map.banheiro || {}; e.vazamentos = e.vazamentos || []; if (e.simularUso == null) e.simularUso = true; e.usosPorHora = e.usosPorHora || 6;
    IT().mapas().forEach((m) => { if (m.id === map.id) m.banheiro = e; }); return e;
  }
  const nomeBanheiro = (map, o) => (o.sanit && o.sanit.banheiro) || (map && map.nome) || 'do mapa';

  // ═════════════════════════════ CONSUMÍVEIS + CHAMADOS ═════════════════════════════
  function abrirChamado(map, o) {
    const TE = window.TroubleshootingEngine, txt = 'Falta de Insumos no Banheiro ' + nomeBanheiro(map, o) + ': "' + (o.nome || CAT[o.tipo].rotulo.split(' (')[0]) + '" sem ' + CAT[o.tipo].insumo + '.';
    if (TE && TE._abrir && TE.TIPOS.insumos) return TE._abrir(map, 'insumos', { alvoId: o.id, texto: txt }, false);
    if (window.TimeManager) TimeManager.emit('onTicket', { chamado: { id: 'INS-' + o.id, titulo: 'Falta de Insumos no Banheiro', texto: txt, alvoId: o.id } });
    if (window.InfraUI) InfraUI.toast('🧻 ' + txt, 'error', 4000);
    return null;
  }
  function usar(id, qtd, quem) {
    const I = IT(), o = I.obj(id); if (!o || !CAT[o.tipo] || CAT[o.tipo].classe !== 'consumivel') return null;
    const antes = dados(o).supplyLevel, novo = Math.max(0, Math.round((antes - (qtd == null ? CAT[o.tipo].uso : qtd)) * 10) / 10);
    if (novo === antes) return novo;   /* [184ª] já estava vazio: nada a gravar */
    I.gravar(id, 'sanit', { supplyLevel: novo }, { simulacao: quem !== 'usuario' });   /* [184ª] consumo pela simulação/mascote: gravação silenciosa ≤ 1×/30 s */
    if (novo <= 0 && antes > 0) abrirChamado(I.mapaAtivo(), o);
    return novo;
  }
  function reabastecer(id) {
    const I = IT(); I.gravar(id, 'sanit', { supplyLevel: 100 });
    if (window.InfraUI) InfraUI.toast('✅ Reabastecido (100 %).');
    try { if (window.TroubleshootingEngine) TroubleshootingEngine.verificar(); } catch (e) { /* ignora */ }
  }
  /** Consumível mais perto (mesmo andar, ≤ 4 m) de um insumo — o vaso gasta papel, a pia gasta sabonete/papel toalha. */
  function consumivelPerto(map, o, insumo) {
    let b = null; (map.objects || []).forEach((x) => { const c = CAT[x.tipo]; if (!c || c.insumo !== insumo || (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(x) : (x.piso || 0)) !== (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0))) return;   /* [213ª] andar efetivo */ const d = Math.hypot(x.x - o.x, x.y - o.y); if (d < 4 && (!b || d < b.d)) b = { x, d }; }); return b && b.x;
  }
  /** Acionar uma peça (clique no 3D, NPC ou script): descarga / torneira / secador / dispenser. Devolve o texto do que aconteceu. */
  /** [224ª] "No Ver em 3D, Modo Navegação, por script assim como a porta: ao dar dois cliques na tampa ela levanta ou abaixa; dois cliques
   *  no assento ele levanta ou abaixa; dois cliques na caixa dá a descarga." — raio da mira contra as peças do vaso (userData.parte):
   *  tampa → sanit.tampaAberta; assento → sanit.assentoLevantado (a tampa sobe junto, como no real); caixa (acoplada ou elevada, a
   *  cordinha) / válvula de parede → descarga. Devolve true se tratou o duplo clique. */
  const PARTES_DESCARGA = /^(tampaCaixa|botaoDescarga|aguaCaixa|caixaElevada|cordinha|puxador|alavanca|valvula|tecla|valvulaEntrada|valvulaSaida|boia|tuboLadrao|hasteBotao|obturador|sino|bracoBoia|torneiraBoia|elevada)$/;
  /** [225ª] Peça do vaso sob o raio: 'tampa' | 'assento' | 'caixa' (caixa acoplada/elevada, cordinha, válvula de parede) | null. */
  function parteVasoSob(engine, obj, origem, dir) {
    const c = obj && CAT[obj.tipo]; if (!c || (c.classe !== 'vaso' && obj.tipo !== 'mictorio_coletivo') || !engine || !engine._bss) return null;   /* [253ª] + mictório coletivo (válvula) */
    const reg = engine._bss.get(obj.id); if (!reg || !reg.g) return null;
    const T = engine.THREE, rc = new T.Raycaster(new T.Vector3(origem.x, origem.y, origem.z), new T.Vector3(dir.x, dir.y, dir.z).normalize(), 0, 30);
    const visivel = (n) => { for (let q = n; q; q = q.parent) { if (q.visible === false && !(q.userData && (q.userData.assadorUiFolha || q.userData.assadorUiFora))) return false; if (q === reg.g) break; } return true; };   /* [363ª E] peça ASSADA (fundida na célula): as folhas ficam com visible=false mas continuam lá — antes o duplo clique não achava a tampa/o assento */
    const hits = rc.intersectObject(reg.g, true).filter((h) => h.object.isMesh && visivel(h.object) && !/^(agua|aguaGiro|alertaNBR)$/.test(h.object.userData.parte || ''));
    if (!hits.length) return null;
    const h = hits[0], parte = h.object.userData.parte || '', loc = reg.g.worldToLocal(h.point.clone());
    if (c.classe !== 'vaso') return /^(valvulaMictorio|botaoMictorio|tuboLavagem|registroMictorio)$/.test(parte) ? 'caixa' : null;   /* [253ª] mictório: a válvula / o tubo de lavagem dão a descarga */
    if (parte === 'tampa' || parte === 'assento') return parte;
    const tanque = PARTES_DESCARGA.test(parte) || (parte === 'louca' && ((obj.tipo === 'vaso_caixa_acoplada' && loc.y > 0.42) || (obj.tipo === 'vaso_caixa_elevada' && loc.y > 1.2)));
    return tanque ? 'caixa' : null;
  }
  /** [225ª] Ação de uma peça (usada pelo script padrão do vaso e pelo duplo clique sem script): tampa/assento levantam ou abaixam
   *  ANIMADOS a `opc.grausPorSeg` (a velocidade do duplo clique); caixa dá a descarga. Devolve a duração (s) da animação, ou null. */
  function acaoParteVaso(obj, parte, opc) {
    const c = obj && CAT[obj.tipo]; if (!c || (c.classe !== 'vaso' && !(c.classe === 'mictorio' && parte === 'caixa')) || !parte) return null;   /* [253ª] mictório: só a descarga */
    const sn = Object.assign({ tampa: true }, obj.sanit || {}), I = IT();
    if (parte === 'caixa') { const r = acionar(obj.id, 'usuario'); if (r && window.InfraUI) InfraUI.toast(r); return 1; }
    let patch = null;
    if (parte === 'tampa' && sn.tampa !== false) { const ab = !(sn.tampaAberta || sn.assentoLevantado); patch = { tampaAberta: ab, assentoLevantado: ab ? !!sn.assentoLevantado : false }; }
    else if (parte === 'assento') { const lv = !sn.assentoLevantado; patch = lv ? { assentoLevantado: true, tampaAberta: true } : { assentoLevantado: false }; }
    if (!patch) return null;
    I.gravar(obj.id, 'sanit', patch, { refazer: false });
    const est = Object.assign({}, sn, patch), dur = window.VasoDetalhado ? VasoDetalhado.girar(obj, est, (opc && opc.grausPorSeg) || 200) : 0;
    if (!dur) I.refazer(obj.id);
    return dur || 0.01;
  }
  /** Duplo clique direto (vasos sem o script padrão, ex.: criados antes da 225ª): mesma ação, na velocidade do duplo clique. */
  function duploCliqueVaso(engine, obj, origem, dir) {
    const parte = parteVasoSob(engine, obj, origem, dir); if (!parte) return false;
    const V = window.View3D, ms = V && typeof V._ultimoIntervaloDuploCliqueMs === 'number' ? V._ultimoIntervaloDuploCliqueMs : 300;
    return acaoParteVaso(obj, parte, { grausPorSeg: velocidadeDuploClique(ms) }) != null;
  }
  /** Mesma conta do script da porta: duplo clique rápido (100 ms) = 0,25 s para 90°; lento (600 ms) = 0,8 s. */
  function velocidadeDuploClique(ms) { const t = (Math.max(100, Math.min(600, +ms || 300)) - 100) / 500; return 360 + (112.5 - 360) * t; }
  function acionar(id, quem) {
    const I = IT(), map = I.mapaAtivo(), o = I.obj(id); if (!o || !CAT[o.tipo]) return null; const c = CAT[o.tipo], d = dados(o);
    /* [212ª] peça de prédio modular sem água (prumada/reservatório/ramal interrompidos — ModularBuildingEngine.reavaliar): não há descarga nem torneira */
    if (o.semAgua && c.agua) return '🚱 Sem água: a prumada ou o ramal do prédio está interrompido';
    if (o.semEsgoto && /^(vaso|mictorio|pia)$/.test(c.classe)) return '🚫 Sem esgoto: a queda (tubo de esgoto) do prédio está interrompida — não use a peça';   /* [213ª] */
    if (c.classe === 'vaso') { tocar(o, o.tipo === 'vaso_valvula' ? 'valvula' : 'caixa'); try { if (window.VasoDetalhado) VasoDetalhado.descarga(o); } catch (e) { /* ignora */ } const p = map && consumivelPerto(map, o, 'papel'); if (p) usar(p.id, null, quem); return 'Descarga'; }
    if (EXT.acionar[o.tipo]) { const r = EXT.acionar[o.tipo](o, d, quem); if (r != null) return r; }   /* [253ª] acionamento próprio (mictório coletivo, lixeira) — js/objetos/od-banheiro-pecas.js */
    const agua = (nome, v) => { try { return !!(window.Agua378 && Agua378.evento && Agua378.evento(o, nome, v)); } catch (e) { return false; } };   /* [378ª] a água de verdade (volume contado em js/agua-378.js) */
    if (c.classe === 'mictorio') { tocar(o, 'valvula'); agua('descarga', 1); return 'Descarga do mictório'; }
    if (c.classe === 'pia') { tocar(o, 'pia', d.acionamento === 'sensor' ? 3 : 4.5); agua('torneira', d.acionamento === 'sensor' ? 3 : 4.5); const s = map && consumivelPerto(map, o, 'sabonete'); if (s) usar(s.id, null, quem); return d.acionamento === 'sensor' ? 'Torneira com sensor (fecha sozinha)' : 'Torneira aberta'; }
    if (o.tipo === 'secador_maos') { tocar(o, 'secador'); return 'Secador ligado'; }
    if (c.classe === 'consumivel') { const n = usar(id, null, quem); return n == null ? null : (n > 0 ? c.insumo + ': ' + n + ' %' : 'Acabou o ' + c.insumo + '!'); }
    return null;
  }
  /** Uso simulado (a cada hora do relógio do cenário): "usosPorHora" pessoas passam pelo banheiro; o papel/sabonete/papel toalha cai
   *  proporcionalmente. É também o que o Mascote (Ovelha/Urso) gasta quando visita o banheiro (`acionar(id, 'npc')`). */
  function simularHora() {
    const I = IT(), map = I && I.mapaAtivo(); if (!map) return; const e = estado(map); if (!e.simularUso) return;
    const cons = (map.objects || []).filter((o) => CAT[o.tipo] && CAT[o.tipo].classe === 'consumivel'); if (!cons.length) return;
    const porInsumo = {}; cons.forEach((o) => { const k = CAT[o.tipo].insumo; porInsumo[k] = (porInsumo[k] || 0) + 1; });
    cons.forEach((o) => { const c = CAT[o.tipo], share = e.usosPorHora / porInsumo[c.insumo] * (c.insumo === 'papel' ? 0.6 : 1); usar(o.id, c.uso * share * (0.6 + Math.random() * 0.8), 'simulacao'); });
  }

  // ═════════════════════════════ VAZAMENTOS → ESCOAMENTO PARA O RALO / POÇAS ═════════════════════════════
  /* Física simplificada: a água do vazamento escoa no plano XZ pelo vetor (ralo − vazamento) normalizado (o piso de banheiro tem caimento
   * de 0,5–1 % para o ralo). Ralo livre: a água some nele (só um filete animado). Ralo ENTUPIDO ou sem ralo: o volume acumula numa poça
   * de ~3 mm de lâmina → raio = √(V / (π·0,003)), até 2,5 m, com material espelhado (roughness 0, metalness 1). */
  function vazamento(x, z, piso, vazao) {
    const I = IT(), map = I.mapaAtivo(); if (!map) return null; const e = estado(map);
    const v = { id: 'vaz-' + Date.now().toString(36), x, z, piso: piso || 0, vazao: vazao || 3, volume: 0, ativo: true }; e.vazamentos.push(v); I.salvar(map); return v;
  }
  function pararVazamentos(limpar) { const I = IT(), map = I.mapaAtivo(); if (!map) return; const e = estado(map); e.vazamentos.forEach((v) => { v.ativo = false; }); if (limpar) e.vazamentos.length = 0; I.salvar(map); }
  const _vis = { grupo: null, itens: new Map(), tSalvar: 0 };
  function texFilete(T) { return canvasTex(T, 'filete', 64, 16, (g) => { g.fillStyle = 'rgba(160,200,230,0)'; g.fillRect(0, 0, 64, 16); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(170,210,240,' + (0.3 + Math.random() * 0.4) + ')'; g.fillRect(i * 11 + Math.random() * 4, 3 + Math.random() * 8, 6, 2); } }); }
  function limparVis() { _vis.itens.forEach((it) => { [it.filete, it.poca].forEach((m) => { if (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); if (m.material.map && m.material.map !== _tex.filete) m.material.map.dispose(); m.material.dispose(); } }); }); _vis.itens.clear(); if (_vis.grupo && _vis.grupo.parent) _vis.grupo.parent.remove(_vis.grupo); _vis.grupo = null; }
  function passoVazamentos(dt, eng) {
    const map = eng && eng.mapData; if (!map || !map.banheiro || !map.banheiro.vazamentos || !map.banheiro.vazamentos.length) { if (_vis.grupo) limparVis(); return; }
    const T = eng.THREE; if (!_vis.grupo || _vis.grupo.parent !== eng._group) { limparVis(); _vis.grupo = new T.Group(); _vis.grupo.name = 'bss:agua'; eng._group.add(_vis.grupo); }
    const grafo = new HydraulicGraph(map), H = map.alturaPiso || 2.8;
    map.banheiro.vazamentos.forEach((v) => {
      let it = _vis.itens.get(v.id); const ralo = grafo.raloMaisProximo(v.x, v.z, v.piso), y0 = v.piso * H + 0.008;
      if (!it) { it = {}; _vis.itens.set(v.id, it); }
      if (v.ativo) v.volume += v.vazao * dt / 60;
      const escoa = ralo && !ralo.entupido && Math.hypot(ralo.x - v.x, ralo.z - v.z) < 8;
      if (escoa) v.volume = Math.min(v.volume, 0.4);   /* o ralo dá conta: fica só a lâmina perto do vazamento */
      // filete do vazamento até o ralo
      if (ralo && v.ativo) {
        const vet = ralo.vetorDe(v.x, v.z);
        if (!it.filete) { const tx = texFilete(T).clone(); tx.needsUpdate = true; tx.wrapS = T.RepeatWrapping; it.filete = new T.Mesh(new T.PlaneGeometry(1, 0.1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); it.filete.rotation.x = -Math.PI / 2; it.filete.raycast = () => {}; _vis.grupo.add(it.filete); }
        it.filete.scale.x = vet.dist; it.filete.position.set((v.x + ralo.x) / 2, y0, (v.z + ralo.z) / 2); it.filete.rotation.z = -Math.atan2(vet.z, vet.x);
        it.filete.material.map.repeat.x = vet.dist * 3; it.filete.material.map.offset.x -= dt * 1.2;   /* a textura corre no sentido do ralo */
        it.filete.visible = true;
      } else if (it.filete) it.filete.visible = false;
      // poça (no ralo entupido ou no próprio vazamento)
      const cx = ralo && !escoa && ralo.entupido ? ralo.x : v.x, cz = ralo && !escoa && ralo.entupido ? ralo.z : v.z;
      const raio = Math.min(2.5, Math.sqrt(Math.max(0, v.volume) / 1000 / (Math.PI * 0.003)));
      if (raio > 0.03) {
        if (!it.poca) { it.poca = new T.Mesh(new T.CircleGeometry(1, 36), new T.MeshStandardMaterial({ color: 0xaab8c4, roughness: 0.0, metalness: 1.0, envMap: envCubo(T), transparent: true, opacity: 0.8, depthWrite: false })); it.poca.rotation.x = -Math.PI / 2; it.poca.raycast = () => {}; it.poca.userData.parte = 'poca'; _vis.grupo.add(it.poca); }
        it.poca.position.set(cx, y0 + 0.001, cz); it.poca.scale.set(raio, raio * 0.82, 1); it.poca.visible = true;
      } else if (it.poca) it.poca.visible = false;
    });
    _vis.tSalvar += dt; if (_vis.tSalvar > 3) { _vis.tSalvar = 0; try { IT().salvar(null, { simulacao: true }); } catch (e) { /* ignora */ } }   /* [184ª] água escorrendo = simulação: silenciosa */
  }

  // ═════════════════════════════ PAINEL (duplo clique no 3D / botão no painel 2D) ═════════════════════════════
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function camposHtml(o) {
    const c = CAT[o.tipo], d = dados(o); let h = '';
    if (c.classe === 'pia') h += '<label class="map-panel-field"><span>Acionamento</span><select data-bss="acionamento"><option value="manual"' + (d.acionamento !== 'sensor' ? ' selected' : '') + '>Manual (torneira de mesa)</option><option value="sensor"' + (d.acionamento === 'sensor' ? ' selected' : '') + '>Sensor infravermelho</option></select></label>';
    if (o.tipo === 'lavatorio_suspenso') h += '<label class="map-panel-field"><input type="checkbox" data-bss="barraU"' + (d.barraU !== false ? ' checked' : '') + '> Barra de apoio em "U" (PCD)</label>';
    if (o.tipo === 'bancada_cubas') h += '<label class="map-panel-field"><span>Cubas</span><input type="number" min="1" max="6" data-bss="cubas" value="' + d.cubas + '"></label>';
    if (c.classe === 'vaso' && window.VasoDetalhado) h += VasoDetalhado.camposHtml(o);   /* [223ª] tampa / assento / caixa / raio-X */
    if (c.classe === 'vaso' || o.tipo === 'mictorio_louca') h += '<label class="map-panel-field"><input type="checkbox" data-bss="divisoria"' + (d.divisoria ? ' checked' : '') + '> ' + (c.classe === 'vaso' ? 'Box com divisória (criada pelo importador ASCII)' : 'Divisórias de privacidade') + '</label>';
    if (o.tipo === 'mictorio_coletivo') h += '<label class="map-panel-field"><span>Saída do sifão</span><select data-bss="saida"><option value="direita"' + (o.sanit && o.sanit.saida === 'esquerda' ? '' : ' selected') + '>Direita</option><option value="esquerda"' + (o.sanit && o.sanit.saida === 'esquerda' ? ' selected' : '') + '>Esquerda</option></select></label><div style="font-size:11px;opacity:.75">Comprimento = Largura do objeto. NR‑24: cada 0,60 m de calha = 1 mictório (' + Math.max(1, Math.floor(larguraDe(o) / 0.6)) + ' lugares).</div>';
    if (c.classe === 'ralo') h += '<label class="map-panel-field"><input type="checkbox" data-bss="entupido"' + (d.entupido ? ' checked' : '') + '> Entupido (a água empoça)</label>';
    if (c.classe === 'consumivel') h += '<label class="map-panel-field"><span>Nível de ' + esc(c.insumo) + ' (%)</span><input type="range" min="0" max="100" step="5" data-bss="supplyLevel" value="' + d.supplyLevel + '"></label>';
    if (o.tipo === 'piso_lajotado') h += '<label class="map-panel-field"><span>Lajota (m)</span><select data-bss="lajota">' + [0.3, 0.4, 0.45, 0.6].map((t) => '<option value="' + t + '"' + ((d.lajota || 0.4) === t ? ' selected' : '') + '>' + t * 100 + ' × ' + t * 100 + ' cm</option>').join('') + '</select></label><label class="map-panel-field"><span>Cor da peça</span><input type="color" data-bss="corPeca" value="' + (d.corPeca || '#c4c8cc') + '"></label><label class="map-panel-field"><span>Rejunte</span><input type="color" data-bss="corRejunte" value="' + (d.corRejunte || '#55585c') + '"></label>';
    EXT.campos.forEach((f) => { try { h += f(o, d) || ''; } catch (e) { /* ignora */ } });   /* [253ª] campos de outros arquivos (lixeira: saco; barra: modelo) */
    h += '<label class="map-panel-field"><span>Conservação</span><select data-bss="conservacao">' + ['nova', 'boa', 'gasta', 'danificada'].map((k) => '<option' + (d.conservacao === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label>';
    const v = (c.classe === 'vaso' || o.tipo === 'mictorio_louca') ? (o._nbr || null) : null;
    if (v) h += '<div style="font-size:12px;margin:4px 0;color:' + (v.ok ? '#22c55e' : '#ef4444') + '">' + (v.ok ? '✔ Afastamentos OK' : '⚠️ ' + esc(v.problemas.join(' '))) + (v.lateral != null ? ' · eixo–lateral ' + Math.round(v.lateral * 100) + ' cm' : '') + (v.frente != null ? ' · frente ' + Math.round(v.frente * 100) + ' cm' : '') + '</div>';
    if (d.ligacoes.esgoto || d.ligacoes.agua) h += '<div style="font-size:11px;opacity:.75">Ligações: ' + [d.ligacoes.esgoto ? 'esgoto DN ' + d.ligacoes.esgoto.dn : '', d.ligacoes.agua ? 'água ' + d.ligacoes.agua.dn + ' mm' : ''].filter(Boolean).join(' · ') + '</div>';
    return h;
  }
  function ligarCampos(raiz, o) {
    raiz.querySelectorAll('[data-bss]').forEach((el) => el.addEventListener('change', () => {
      const k = el.getAttribute('data-bss'); let v = el.type === 'checkbox' ? el.checked : el.value;
      if (k === 'cubas' || k === 'supplyLevel' || k === 'lajota') v = +v;
      const antes = dados(IT().obj(o.id) || o)[k]; IT().gravar(o.id, 'sanit', { [k]: v });
      if (k === 'supplyLevel' && v <= 0 && antes > 0) abrirChamado(IT().mapaAtivo(), o);
      if (k === 'supplyLevel' && v > 0) try { if (window.TroubleshootingEngine) TroubleshootingEngine.verificar(); } catch (e) { /* ignora */ }
    }));
  }
  function abrirPainel(id) {
    const I = IT(), o = I.obj(id); if (!o || !CAT[o.tipo] || !window.InfraUI) return; const c = CAT[o.tipo];
    const P = InfraUI.painel('bss-painel', '🚻 ' + (o.nome || c.rotulo.split(' (')[0]), { largura: 340 });
    const acoes = { vaso: '🚽 Dar descarga', mictorio: '💧 Descarga', pia: '🚰 Abrir torneira', consumivel: '🖐️ Usar' }[c.classe] || (o.tipo === 'secador_maos' ? '🌬️ Ligar' : '');
    P.corpo.innerHTML = '<div style="font-size:12px;opacity:.8;margin-bottom:6px">' + esc(c.rotulo) + '</div>' + camposHtml(o) +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + (acoes ? '<button type="button" class="btn sm" data-a="acionar">' + acoes + '</button>' : '') +
      (c.classe === 'consumivel' ? '<button type="button" class="btn sm secondary" data-a="repor">🔄 Reabastecer</button>' : '') +
      (c.classe === 'ralo' ? '<button type="button" class="btn sm secondary" data-a="vazar">💦 Simular vazamento aqui perto</button><button type="button" class="btn sm secondary" data-a="parar">🔧 Consertar vazamentos</button>' : '') + '</div>';
    ligarCampos(P.corpo, o);
    P.corpo.querySelector('[data-bss-cor-assento-limpa]')?.addEventListener('click', () => { I.gravar(id, 'sanit', { corAssento: '' }); abrirPainel(id); });   /* [227ª] */
    P.corpo.querySelector('[data-a="acionar"]')?.addEventListener('click', () => { const r = acionar(id, 'usuario'); if (r) InfraUI.toast(r); abrirPainel(id); });
    P.corpo.querySelector('[data-a="repor"]')?.addEventListener('click', () => { reabastecer(id); abrirPainel(id); });
    P.corpo.querySelector('[data-a="vazar"]')?.addEventListener('click', () => { const a = Math.random() * TAU; vazamento(o.x + Math.cos(a) * 1.6, o.y + Math.sin(a) * 1.6, o.piso || 0, 4); InfraUI.toast('💦 Vazamento simulado a 1,6 m do ralo.'); });
    P.corpo.querySelector('[data-a="parar"]')?.addEventListener('click', () => { pararVazamentos(true); InfraUI.toast('🔧 Vazamentos consertados e piso seco.'); });
  }

  // ═════════════════════════════ ASCII (v, m, rl, p…) + DIVISÓRIAS AUTOMÁTICAS ═════════════════════════════
  /* Legenda padrão DENTRO de blocos de banheiro (nome com banheiro/wc/sanitário/toalete/lavabo): o arquivo ainda pode redefinir qualquer chave.
   * Fora desses blocos "m" continua sendo mesa (legenda padrão do 171ª). */
  const LEGENDA_BANHEIRO = { v: 'vaso_valvula com divisoria', vc: 'vaso_caixa_acoplada', m: 'mictorio_coletivo', mi: 'mictorio_louca', p: 'lavatorio_suspenso sensor', b: 'bancada_cubas', rl: 'ralo_sifonado', r: 'ralo_sifonado', ba: 'barra_apoio', dp: 'dispenser_papel_higienico', ds: 'dispenser_sabonete', dt: 'dispenser_papel_toalha', sh: 'suporte_papel_higienico', sm: 'secador_maos', lx: 'lixeira_pedal' };
  const ehBlocoBanheiro = (nome) => /banh|wc|sanit|toalet|lavabo/i.test(String(nome || ''));
  const specPadrao = (txt) => ({ modelo: txt.split(/\s+/)[0], dir: null, rot: null, altura: null, largura: null, peitoril: null, elevacao: null, haste: null, parede: false, teto: false, desce: false, texto: txt, padrao: true });
  function flagsDaLegenda(o, spec, nCel, ctx) {
    const t = TextMapas.norm(spec && spec.texto || ''), s = {};
    if (/sensor|infravermelho|automatic/.test(t)) s.acionamento = 'sensor';
    if (/sem_divis/.test(t)) s.divisoria = false; else if (/divis/.test(t)) s.divisoria = true;
    if (/entupid/.test(t)) s.entupido = true;
    if (/pcd|acessiv/.test(t)) s.barraU = true;
    const mc = /(\d+)_?cubas?/.exec(t); if (mc) s.cubas = +mc[1];
    if (/saida_esquerda/.test(t)) s.saida = 'esquerda';
    if (ctx && ctx.bloco && ctx.bloco.nome) s.banheiro = ctx.bloco.nome;
    o.sanit = Object.assign({}, o.sanit || {}, s);
    const B2 = ctx && ctx.bloco;
    if ((o.tipo === 'mictorio_coletivo' || o.tipo === 'bancada_cubas') && B2) o.largura = Math.max(0.25, Math.min(B2.cw, B2.ch));   /* cada célula de "m"/"b" = um pedaço de calha/bancada; os vizinhos são unidos depois (posImportacao) */
  }
  /** Depois da importação: (1) junta células vizinhas de mictório coletivo/bancada numa peça só; (2) cria as divisórias dos vasos "com divisória"
   *  onde não há parede a menos de 1 m do eixo (as quinas/paredes do arquivo já fecham o box); (3) valida os afastamentos (avisos). */
  function posImportacao(map, avisos) {
    const objs = map.objects || [];
    // (1) calhas
    const usados = new Set(), novos = [];
    ['mictorio_coletivo', 'bancada_cubas'].forEach((tipoJ) => { const mic = objs.filter((o) => o.tipo === tipoJ); mic.forEach((o) => {
      if (usados.has(o)) return; const a = o.angulo || 0, r = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)];
      const grupo = mic.filter((x) => !usados.has(x) && (x.piso || 0) === (o.piso || 0) && Math.abs(Math.atan2(Math.sin((x.angulo || 0) - a), Math.cos((x.angulo || 0) - a))) < 0.02 && Math.abs((x.x - o.x) * f[0] + (x.y - o.y) * f[1]) < 0.1);
      grupo.sort((p, q) => ((p.x - o.x) * r[0] + (p.y - o.y) * r[1]) - ((q.x - o.x) * r[0] + (q.y - o.y) * r[1]));
      let cad = [];
      const fecha = () => {
        if (cad.length > 1) {
          const ox = o.x, oz = o.y, u = cad.map((x) => (x.x - ox) * r[0] + (x.y - oz) * r[1]), v0 = (cad[0].x - ox) * f[0] + (cad[0].y - oz) * f[1];
          const ini = u[0] - (+cad[0].largura || 0.5) / 2, fim = u[u.length - 1] + (+cad[cad.length - 1].largura || 0.5) / 2, m = (ini + fim) / 2, k = cad[0];
          k.x = ox + r[0] * m + f[0] * v0; k.y = oz + r[1] * m + f[1] * v0; k.largura = Math.round((fim - ini) * 100) / 100; cad.slice(1).forEach((x) => novos.push(x));
        }
        cad = [];
      };
      grupo.forEach((x) => { usados.add(x); if (cad.length) { const ult = cad[cad.length - 1], gap = ((x.x - ult.x) * r[0] + (x.y - ult.y) * r[1]) - ((+ult.largura || 0.5) + (+x.largura || 0.5)) / 2; if (gap > 0.15) fecha(); } cad.push(x); });
      fecha();
    }); });
    if (novos.length) map.objects = objs.filter((o) => novos.indexOf(o) < 0);
    // (2) divisórias
    const paredes = (piso) => (map.walls || []).filter((w) => (w.piso || 0) === piso).map((w) => ({ a: [w.x1, w.y1], b: [w.x2, w.y2], meia: (w.espessura || 0.12) / 2 }));
    (map.objects || []).filter((o) => CAT[o.tipo] && CAT[o.tipo].classe === 'vaso' && dados(o).divisoria).forEach((o) => {
      const a = o.angulo || 0, r = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)], D = profDe(o), segs = paredes(o.piso || 0);
      const xb = o.x - f[0] * D / 2, zb = o.y - f[1] * D / 2;   /* ponto da parede atrás do vaso */
      [1, -1].forEach((s) => {
        let dist = Infinity; segs.forEach((g) => { dist = Math.min(dist, raioSeg(o.x, o.y, r[0] * s, r[1] * s, g.a[0], g.a[1], g.b[0], g.b[1], g.meia)); });
        if (dist <= 1.6) return;   /* já existe parede/quina do arquivo fechando o box deste lado (box comum 0,80–1,25 m; box PCD até 1,70 m) — [178ª] era 1,0 e punha divisória dentro do box PCD */
        const cx = xb + f[0] * 0.75 + r[0] * s * 0.45, cz = zb + f[1] * 0.75 + r[1] * s * 0.45;
        if ((map.objects || []).some((x) => x.tipo === 'divisoria_sanitaria' && Math.hypot(x.x - cx, x.y - cz) < 0.2)) return;
        const dv = Mapping.addObject(map, cx, cz, 'divisoria_sanitaria', { piso: o.piso || 0, angulo: Math.atan2(f[1], f[0]), elevacao: 0 });
        dv.largura = 1.5; dv.profundidade = 0.03; dv.sanit = { banheiro: o.sanit && o.sanit.banheiro, auto: true };
      });
    });
    // (3) afastamentos
    (map.objects || []).forEach((o) => { if (!CAT[o.tipo]) return; const v = validateSanitaryPlacement(map, o); if (!v.ok && avisos) avisos.push({ linha: 0, tag: o.tipo, codigo: 'AFASTAMENTO_NBR', msg: (o.nome || o.tipo) + ': ' + v.problemas.join(' '), nivel: 'info' }); });
  }
  function ganchosASCII() {
    const P = window.ASCIIMapParser, TM = window.TextMapas; if (!P || !TM || P.prototype._bssGancho) return; P.prototype._bssGancho = true;
    const b0 = P.prototype._bloco;
    P.prototype._bloco = function (b, ctx) {
      if (!ehBlocoBanheiro(b.nome)) return b0.call(this, b, ctx);
      const legOrig = ctx.leg, leg = Object.assign({}, legOrig);
      Object.keys(LEGENDA_BANHEIRO).forEach((k) => { if (!leg[k] || leg[k].padrao) leg[k] = specPadrao(LEGENDA_BANHEIRO[k]); });
      const nW = (ctx.map.walls || []).length; ctx.leg = leg;
      try { b0.call(this, b, ctx); } finally { ctx.leg = legOrig; }
      // piso lajotado cobrindo o banheiro (se o arquivo não tiver um)
      const ws = (ctx.map.walls || []).slice(nW); if (ws.length && !(ctx.map.objects || []).some((o) => o.tipo === 'piso_lajotado' && o.sanit && o.sanit.banheiro === b.nome)) {
        const xs = [], zs = []; ws.forEach((w) => { xs.push(w.x1, w.x2); zs.push(w.y1, w.y2); }); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), piso = ws[0].piso || 0;
        const pl = Mapping.addObject(ctx.map, (x0 + x1) / 2, (z0 + z1) / 2, 'piso_lajotado', { piso, elevacao: 0, angulo: 0 }); pl.largura = +(x1 - x0).toFixed(3); pl.profundidade = +(z1 - z0).toFixed(3); pl.sanit = { banheiro: b.nome, lajota: 0.4, corPeca: '#c4c8cc', corRejunte: '#55585c' };
      }
    };
    const o0 = P.prototype._objeto;
    P.prototype._objeto = function (ctx, spec, chave, x, z, piso, ln, nCel) { const o = o0.call(this, ctx, spec, chave, x, z, piso, ln, nCel); if (o && o.tipo && CAT[o.tipo]) flagsDaLegenda(o, spec, nCel, ctx); return o; };
    const p0 = P.prototype.parse;
    P.prototype.parse = async function (texto) { const r = await p0.call(this, texto); try { if (r && r.map) posImportacao(r.map, r.avisos); } catch (e) { console.warn('[Banheiro] pós-importação', e); } return r; };
    // fixar na parede com a profundidade REAL da peça (vaso 56 cm, mictório coletivo 36 cm…)
    const f0 = TM.fixarNaParede;
    TM.fixarNaParede = function (map, obj, maxDist) {
      if (!obj || !CAT[obj.tipo]) return f0.call(this, map, obj, maxDist);
      const pw = TM.paredeMaisProxima(map, obj.x, obj.y, maxDist == null ? 1.5 : maxDist, obj.piso || 0); if (!pw) return null;
      const off = pw.esp / 2 + profDe(obj) / 2 + 0.003; obj.x = pw.px + pw.nx * off; obj.y = pw.pz + pw.nz * off; obj.angulo = TM.anguloParaFrente(pw.nx, pw.nz); obj.paredeId = pw.wall.id; return pw;
    };
    TIPOS.forEach((t) => { if (CAT[t].parede != null) TM.DE_PAREDE[t] = CAT[t].parede; });
    Object.assign(TM.APELIDOS, {
      vaso: 'vaso_valvula', vaso_sanitario: 'vaso_valvula', vaso_comercial: 'vaso_valvula', privada: 'vaso_valvula', bacia: 'vaso_valvula', vaso_domestico: 'vaso_caixa_acoplada', caixa_acoplada: 'vaso_caixa_acoplada',
      mictorio: 'mictorio_louca', mictorio_individual: 'mictorio_louca', mictorio_coletivo: 'mictorio_coletivo', mictorio_inox: 'mictorio_coletivo', mictorio_de_metal: 'mictorio_coletivo', calha: 'mictorio_coletivo',
      pia: 'lavatorio_suspenso', lavatorio: 'lavatorio_suspenso', bancada: 'bancada_cubas', bancada_granito: 'bancada_cubas', cuba: 'bancada_cubas', ralo: 'ralo_sifonado', ralo_sifonado: 'ralo_sifonado',
      barra: 'barra_apoio', barra_de_apoio: 'barra_apoio', papel_higienico: 'dispenser_papel_higienico', rolao: 'dispenser_papel_higienico', sabonete: 'dispenser_sabonete', saboneteira: 'dispenser_sabonete', papel_toalha: 'dispenser_papel_toalha',
      secador: 'secador_maos', lixeira: 'lixeira_pedal', divisoria: 'divisoria_sanitaria', piso_banheiro: 'piso_lajotado', lajota: 'piso_lajotado', porcelanato: 'piso_lajotado',
    });
  }

  // ═════════════════════════════ CHAMADO "insumos" (gamificação — TroubleshootingEngine) ═════════════════════════════
  function chamadoInsumos() {
    const TE = window.TroubleshootingEngine; if (!TE || !TE.TIPOS || TE.TIPOS.insumos) return;
    const cons = (map) => (map.objects || []).filter((o) => CAT[o.tipo] && CAT[o.tipo].classe === 'consumivel');
    TE.TIPOS.insumos = { rotulo: '🧻 Falta de Insumos no Banheiro', prazoH: 4, pontos: 10, bonus: 80, custoTerc: 120,
      dica: 'Vá até o dispenser com o LED vermelho (papel higiênico, sabonete ou papel toalha) e clique duas vezes → "Reabastecer".',
      candidatos: (map) => cons(map).filter((o) => dados(o).supplyLevel > 0),
      injetar: (map, o) => { IT().gravar(o.id, 'sanit', { supplyLevel: 0 }); return { alvoId: o.id, texto: 'Falta de Insumos no Banheiro ' + nomeBanheiro(map, o) + ': "' + (o.nome || CAT[o.tipo].rotulo.split(' (')[0]) + '" vazio.' }; },
      detectar: (map) => cons(map).filter((o) => dados(o).supplyLevel <= 0).map((o) => ({ alvoId: o.id, texto: 'Falta de Insumos no Banheiro ' + nomeBanheiro(map, o) + ': "' + (o.nome || CAT[o.tipo].rotulo.split(' (')[0]) + '" vazio.' })),
      resolvido: (map, c) => { const o = (map.objects || []).find((x) => x.id === c.alvoId); return !o || dados(o).supplyLevel > 0; },
      corrigir: (map, c) => { IT().gravar(c.alvoId, 'sanit', { supplyLevel: 100 }); } };
  }

  // ═════════════════════════════ REGISTRO ═════════════════════════════
  function painel2D(obj) { return '<div class="map-panel-section"><div class="map-panel-section-title">🚻 ' + esc(CAT[obj.tipo].rotulo) + '</div>' + camposHtml(obj) + '<button type="button" class="btn sm secondary" data-bss-abrir style="margin-top:4px">🚻 Painel da peça (acionar / reabastecer)</button></div>'; }
  function registrar() {
    const I = IT(); if (!I || !I.registrar || registrar._ok) return; registrar._ok = true;
    TIPOS.forEach((t) => {
      const c = CAT[t];
      I.registrar(t, {
        rotulo: c.rotulo, categoria: 'copa', especial: false, perfil: { w: c.w, d: c.d, h: c.h, y0: c.y0, color: c.cor }, icone: c.icone,
        build: (engine, obj, baseY, wf, cw) => construir(engine, obj, baseY, wf, cw),
        aplicarMaterial: (engine, obj, nodes) => {   /* a cor do objeto pinta só corpo/painel (dispensers, lixeira, divisória) — louça e inox ficam */
          if (typeof obj.cor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(obj.cor)) return;
          /* [223ª] vaso: a cor das propriedades pinta a louça, o assento e a tampa */
          if (c.classe === 'vaso') { const temCorA = obj.sanit && /^#[0-9a-fA-F]{6}$/.test(obj.sanit.corAssento || ''); (nodes || []).forEach((n) => n && n.traverse && n.traverse((m) => { const pt = m.userData.parte || ''; if (!m.isMesh || !m.material || !m.material.color) return; if (/^(assento|tampa)$/.test(pt)) { m.material.color.set(temCorA ? obj.sanit.corAssento : obj.cor); return; } if (/^(louca|tampaCaixa|capaParafuso|aroLavagem)$/.test(pt)) m.material.color.set(obj.cor); })); return; }   /* [227ª] assento/tampa com cor própria */
          (nodes || []).forEach((n) => n && n.traverse && n.traverse((m) => { if (m.isMesh && (m.userData.parte === 'corpo' || m.userData.parte === 'painel') && m.material && m.material.color) m.material.color.set(obj.cor); }));
        },
        panelHtml: painel2D,
        wirePanel: (panel, obj) => { ligarCampos(panel, obj); panel.querySelector('[data-bss-abrir]')?.addEventListener('click', () => abrirPainel(obj.id)); panel.querySelector('[data-bss-cor-assento-limpa]')?.addEventListener('click', () => IT().gravar(obj.id, 'sanit', { corAssento: '' })); },
        clique3D: (entity) => {
          if (window.View3D && View3D._modelarObjetosHabilitado) return false; const o = entity && (entity.ref || entity); const id = o && o.id; if (!id || !CAT[o.tipo]) return false;
          const r = acionar(id, 'usuario'); if (r) { if (window.InfraUI) InfraUI.toast(r); return true; }
          abrirPainel(id); return true;
        },
        duploClique3D: (entity) => { const o = entity && (entity.ref || entity); if (o && o.id) { abrirPainel(o.id); return true; } return false; },
      });
      if (window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(t, 'basico');
    });
    ganchosASCII(); chamadoInsumos();
    if (window.TimeManager && TimeManager.on) TimeManager.on('onHourChanged', () => { try { simularHora(); } catch (e) { console.warn('[Banheiro] uso simulado', e); } });
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { try { passoVazamentos(dt, eng); } catch (e) { /* ignora */ } });
  }

  const BathroomSanitarySystem = {
    B, EXT, kit, adder, tocar,   /* [253ª] construtores e pontos de extensão (js/objetos/od-banheiro-pecas.js substitui alguns construtores) */
    CAT, TIPOS, ehSanit, dados, larguraDe, profDe, elevDe, saidaEsgoto, nivelPiso340, ENTRA_PAREDE, validateSanitaryPlacement, DrainNode, HydraulicGraph, SONS, LEGENDA_BANHEIRO,
    estado, usar, reabastecer, acionar, duploCliqueVaso, parteVasoSob, acaoParteVaso, velocidadeDuploClique, simularHora, vazamento, pararVazamentos, abrirPainel, posImportacao,
    grafo: (map) => new HydraulicGraph(map || IT().mapaAtivo()),
    /** Libera a água/poças da cena e as texturas geradas (troca de mapa/chunk). */
    dispose() { limparVis(); Object.keys(_tex).forEach((k) => { try { _tex[k].dispose(); } catch (e) { /* ignora */ } delete _tex[k]; }); if (_env) { _env.dispose(); _env = null; } },
  };
  window.BathroomSanitarySystem = BathroomSanitarySystem;
  registrar(); document.addEventListener('DOMContentLoaded', registrar);
})();
