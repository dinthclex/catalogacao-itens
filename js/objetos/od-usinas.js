/* =====================================================================================================================
 * js/objetos/od-usinas.js — [231ª rodada, 12/10/2026] USINAS COMO OBJETOS INDEPENDENTES (window.Usinas + classes PowerPlant).
 *
 * Pedido: "Deve haver usinas (todos os tipos e suas peculiaridades) [...] Nas usinas, deve haver as turbinas funcionando, robôs operários
 * trabalhando e tamanhos e quantidades configuráveis, por exemplo 1GW com 50 aerogeradores ou 2GW com 50 comportas na hidrelétrica. Cada usina
 * deve ser um objeto à parte com sistemas próprios." + prompt-IA (GlobalPowerGridEngine, item 1: usinas paramétricas herdando ScriptableEntity).
 *
 * TIPOS (cada um é um tipo de objeto próprio, com construção, parâmetros e simulação próprios — medidas e fontes na pesquisa, seção 44):
 *   usina-hidreletrica  HydroelectricPlant  barragem de gravidade + vertedouro com N comportas de segmento (Tween) + tomada d'água + condutos
 *                                           forçados + casa de força com as unidades Francis girando; reservatório e canal de fuga com a água
 *                                           animada pela vazão. P = ρ·g·Q·H·η; vazão do rio (com sazonalidade) → turbinada + vertida.
 *   usina-eolica        WindFarm            N aerogeradores (MW por unidade = capacidade / N; rotor D ≈ 61·√MW m), grade com espaçamento em
 *                                           diâmetros; hélices giram com o vento do clima (λ = 7, cut-in 3, nominal 12, cut-out 25 m/s).
 *   usina-solar         SolarArray          mesas com seguidor de um eixo (giram com o Sol), inversores, P = MWp × intensidade solar × 0,82.
 *   usina-heliotermica  SolarThermalPlant   torre central com receptor, campo de helióstatos (InstancedMesh, apontam a bissetriz Sol/receptor),
 *                                           tanques de sal fundido (armazenamento em horas) e bloco de potência.
 *   usina-gas           CombinedCyclePlant  turbinas a gás + caldeiras de recuperação (HRSG) com chaminés + turbina a vapor + torres de
 *                                           resfriamento mecânicas (ventiladores girando) — vapor por THREE.Points.
 *   usina-carvao        CoalPlant           pátio de carvão, correias, caldeira, chaminé alta, torres hiperbólicas com pluma de vapor.
 *   usina-nuclear       NuclearPlant        prédios de contenção (cúpula), sala de turbinas, torres hiperbólicas; carga de base.
 *   usina-biomassa      BiomassPlant        pilha de bagaço, esteiras, caldeiras, chaminé, turbina; geração na safra.
 *   usina-geotermica    GeothermalPlant     poços com árvores de válvulas, tubulações com liras de dilatação, separadores, casa de força,
 *                                           torres pequenas (flash) ou aerocondensadores (binária).
 *   usina-maremotriz    TidalPlant          barragem de estuário com turbinas bulbo; nível do mar sobe/desce com a maré (12,42 h).
 * Em todas: pátio da subestação elevadora com o pórtico de SAÍDA DE LINHA (onde as torres de alta tensão se ligam — od-transmissao.js) e
 * ROBÔS OPERÁRIOS humanoides que batem ponto na portaria e fazem a ronda de inspeção (fila de tarefas) pela sala de máquinas.
 * OTIMIZAÇÃO: longe da câmera (> 700 m da borda da usina) os robôs e as partículas congelam (escondidos); só as hélices/comportas/turbinas
 * continuam (giro simples por quadro). A GERAÇÃO não depende do 3D: Usinas.potenciaMW(obj) calcula no 2D também (clima e hora do TimeManager).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), RHO = 1000, G = 9.81;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const Base = window.ScriptableEntity || class { constructor(ref) { this._ref = ref; } };

  /* ─────────────────────────── ambiente (clima, Sol, hora) — vale no 2D e no 3D ─────────────────────────── */
  function ambiente() {
    const TM = window.TimeManager, W = window.WeatherEnvironmentSystem;
    const hora = TM && TM.hora ? TM.hora() : 12, dia = TM && TM.diaDoAno ? TM.diaDoAno() : 180;
    const sol = TM && TM.sol ? TM.sol() : { elevacao: 45, azimute: 0, dir: { x: 0, y: 0.7, z: -0.7 } };
    const inten = TM && TM.intensidadeSolar ? TM.intensidadeSolar(sol) : Math.max(0, Math.sin(Math.max(0, sol.elevacao) * Math.PI / 180));
    const vento = W && W.atual ? +W.atual.vento || 0.4 : 0.4;
    return { hora, dia, tHoras: dia * 24 + hora, sol, inten, ventoMs: 2 + vento * 6, noite: !!(TM && TM.estado && TM.estado.noite) };
  }
  /** Sazonalidade das chuvas (Sudeste/Centro-Oeste): cheia de dez a abr, seca de jun a set — fator 0,55…1,45. */
  const fatorChuva = (dia) => 1 + 0.45 * Math.cos(((dia - 45) / 365) * TAU);

  /* ─────────────────────────── utilidades de geometria ─────────────────────────── */
  /** Perfil trapezoidal extrudado no eixo x (barragem, aterro): base b, crista c, altura h, comprimento L, centro (x, z), a crista deslocada dz. */
  function trapezio(P, T, L, b, c, h, x, z, mat, dzCrista) {
    const s = new T.Shape(); s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo((dzCrista || 0) + c / 2, h); s.lineTo((dzCrista || 0) - c / 2, h); s.lineTo(-b / 2, 0);
    const g = new T.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2); g.rotateY(-Math.PI / 2);   /* perfil no plano zy (sem espelhar), comprimento em x */
    P.add(g, mat, x, 0, z);
  }
  /** Torre de resfriamento hiperbólica (casca de revolução). */
  function torreHiperbolica(P, h, rBase, x, z, mat) {
    const perf = []; for (let i = 0; i <= 12; i++) { const t = i / 12, r = rBase * (0.62 + 0.38 * Math.pow(Math.abs(t - 0.78) / 0.78, 1.6) * (t < 0.78 ? 1 : 0.55)); perf.push([r, t * h]); }
    P.torno(perf, x, 0, z, mat, { seg: 28 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.cil(0.6, 0.6, h * 0.06, x + Math.cos(a) * rBase * 0.98, h * 0.03, z + Math.sin(a) * rBase * 0.98, mat, { seg: 6 }); }   /* pilares em X da base */
  }
  /** Pátio da subestação elevadora + pórtico de saída de linha (w × d) centrado em (x, z). Devolve o ponto de saída [x, z, altura]. */
  function patioSE(P, K, x, z, nTr, w, d) {
    w = w || 60; d = d || 40; const brita = K.pintado(0x8b8f86), aco = K.metal(0x9aa0a6, 0.4), por = K.pintado(0xc8ccd0), tanque = K.pintado(0x5f6b73);
    P.caixa(w, 0.1, d, x, 0.05, z, brita);
    for (let i = 0; i < nTr; i++) { const tx = x - w / 2 + (i + 0.5) * (w / nTr); P.caixa(6, 4.5, 4, tx, 2.6, z - d * 0.15, tanque); for (let r = 0; r < 5; r++) P.caixa(0.5, 3.6, 0.16, tx - 3.24, 2.3, z - d * 0.15 - 1.4 + r * 0.7, tanque); [-1.6, 0, 1.6].forEach((dx) => P.cil(0.18, 0.28, 3.2, tx + dx, 6.4, z - d * 0.15, por, { seg: 8 })); P.caixa(7, 0.4, 5, tx, 0.3, z - d * 0.15, K.pintado(0x6b6f72)); }
    /* pórtico de linha (2 colunas treliçadas + viga) */
    const hP = 18; [-w / 2 + 6, w / 2 - 6].forEach((dx) => { P.caixa(1.2, hP, 1.2, x + dx, hP / 2, z + d * 0.35, aco); });
    P.caixa(w - 10, 1.0, 1.0, x, hP, z + d * 0.35, aco);
    [-8, 0, 8].forEach((dx) => { P.cil(0.15, 0.15, 2.4, x + dx, hP - 1.6, z + d * 0.35, por, { seg: 6 }); });   /* cadeias de isoladores */
    /* cerca */
    [[0, -d / 2, w, 0.05], [0, d / 2, w, 0.05], [-w / 2, 0, 0.05, d], [w / 2, 0, 0.05, d]].forEach(([dx, dz, ww, dd]) => P.caixa(ww || 0.05, 2.4, dd || 0.05, x + dx, 1.2, z + dz, K.metal(0x6b7280, 0.6)));
    return [x, z + d * 0.35, hP];
  }
  /** Ponto de saída de linha de um pátio [x, z, nTr, w, d] (sem montar nada — vale no 2D). */
  const saidaDe = (se) => [se[0], se[1] + (se[4] || 40) * 0.35, 18];
  /** [232ª] Parede reta (eixo 'x' ou 'z') de a até b, com vãos [{ c (centro ao longo do eixo), w, h, y0 }] — trechos cheios + vergas. */
  function paredeVaos(P, mat, eixo, a, b, fixo, y0, h, esp, vaos) {
    const lo = Math.min(a, b), hi = Math.max(a, b), vs = (vaos || []).map((v) => ({ c0: v.c - v.w / 2, c1: v.c + v.w / 2, h: v.h, y: v.y0 || 0 })).sort((p, q) => p.c0 - q.c0);
    const seg = (c0, c1, yy, hh) => { if (c1 - c0 < 0.01 || hh < 0.01) return; const L = c1 - c0, cm = (c0 + c1) / 2; if (eixo === 'x') P.caixa(L, hh, esp, cm, y0 + yy + hh / 2, fixo, mat); else P.caixa(esp, hh, L, fixo, y0 + yy + hh / 2, cm, mat); };
    let cur = lo; vs.forEach((v) => { seg(cur, v.c0, 0, h); seg(v.c0, v.c1, v.y + v.h, h - v.y - v.h); if (v.y > 0) seg(v.c0, v.c1, 0, v.y); cur = v.c1; }); seg(cur, hi, 0, h);
  }
  /** [232ª] Placa com texto (textura de canvas em cache). */
  function placa(P, K, txt, w, h, x, y, z, ry, cor, fundo) {
    const m = K.textura('placaTex_' + txt + (cor || '') + (fundo || ''), (g, W, H) => { g.fillStyle = fundo || '#0f3d6e'; g.fillRect(0, 0, W, H); g.fillStyle = cor || '#ffffff'; g.font = 'bold ' + Math.round(H * 0.5) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2, W * 0.94); }, 512, 96);
    P.add(new (OD_T().PlaneGeometry)(w, h), m, x, y, z, { ry: ry || 0 });
  }
  const OD_T = () => window.THREE;
  /** [378ª] Hélice da torre de resfriamento: anel (difusor), eixo fixo saindo da caixa, cubo e pás. As pás giravam sozinhas no ar, sem cubo nem eixo. */
  function helice(P, K, x, y0, z, L, larg, n, i, anel) {
    const esc = K.pintado(0x374151); P.cil(0.3, 0.4, 0.7, x, y0 + 0.35, z, K.metal(0x6b7280, 0.5), { seg: 10 }); if (anel) P.cil(L / 2 + 0.35, L / 2 + 0.35, 1.3, x, y0 + 0.64, z, K.pintado(0x9ca3af), { seg: 20, aberto: true });
    P.sub(x, y0 + 0.75, z, { parte: 'ventilador:' + i }, (Q) => { Q.cil(0.7, 0.8, 0.5, 0, 0, 0, esc, { seg: 12 }); for (let b = 0; b < n; b++) Q.caixa(L, 0.12, larg, 0, 0, 0, esc, { ry: b * Math.PI / n, semArred: true }); });
  }
  /** Casa de força / sala de máquinas: estrutura metálica com faixa de vidro, pilares externos, PORTÃO DE ENROLAR aberto (frente),
   *  PORTA DE PEDESTRE aberta (empena oeste), lanternins na cobertura, ponte rolante e placa. opc.furos: [[x, z, s]] → poços no piso
   *  (hidrelétrica: dá para ver a turbina girando lá embaixo). */
  function salao(P, K, w, h, d, x, z, cor, opc) {
    opc = opc || {}; const conc = K.pintado(cor || 0xd6d3cc), vid = K.vidro(0x9ec5d8, 0.35), aco = K.pintado(0x7b8087), am = K.pintado(0xfacc15);
    const hb = h * 0.38, hv = h * 0.42, ht = h * 0.2, zf = z + d / 2, zt = z - d / 2, xo = x - w / 2, xl = x + w / 2;
    /* fundo e frente: faixa de concreto + vidro + concreto; na frente o portão de enrolar (aberto) no meio */
    const portao = { c: x, w: Math.min(8, w * 0.3), h: Math.min(7, hb - 0.4) };
    paredeVaos(P, conc, 'x', xo, xl, zt, 0, hb, 0.4, []); paredeVaos(P, conc, 'x', xo, xl, zf, 0, hb, 0.4, [portao]);
    P.caixa(w, hv, 0.1, x, hb + hv / 2, zf, vid); P.caixa(w, hv, 0.1, x, hb + hv / 2, zt, vid);
    P.caixa(w, ht, 0.4, x, h - ht / 2, zf, conc); P.caixa(w, ht, 0.4, x, h - ht / 2, zt, conc);
    for (let k = 1; k < Math.round(w / 6); k++) { const xx = xo + k * w / Math.round(w / 6); P.caixa(0.08, hv, 0.14, xx, hb + hv / 2, zf, aco); P.caixa(0.08, hv, 0.14, xx, hb + hv / 2, zt, aco); }   /* montantes do vidro */
    /* empenas: oeste com porta de pedestre (aberta) */
    const porta = { c: z + d * 0.25, w: 1.3, h: 2.5 };
    paredeVaos(P, conc, 'z', zt, zf, xo, 0, h, 0.4, [porta]); paredeVaos(P, conc, 'z', zt, zf, xl, 0, h, 0.4, []);
    P.caixa(1.2, 2.45, 0.06, xo - 0.62, 1.25, porta.c - porta.w / 2 + 0.03, K.pintado(0x475569));   /* folha da porta aberta para fora */
    P.caixa(0.9, 0.15, 1.6, xo - 0.6, 2.7, porta.c, aco);   /* marquise da porta */
    P.caixa(0.04, 0.9, 1.3, xo - 0.21, 1.5, porta.c - 1.6, K.textura('saidaTex', (g, W, H) => { g.fillStyle = '#047857'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('ENTRADA', W / 2, H * 0.62); }, 256, 96));
    /* portão: guias, caixa do rolo e soleira amarela/preta */
    [-1, 1].forEach((sg) => P.caixa(0.25, portao.h, 0.5, portao.c + sg * (portao.w / 2 + 0.12), portao.h / 2, zf + 0.15, aco));
    P.cil(0.55, 0.55, portao.w + 0.4, portao.c, portao.h + 0.55, zf + 0.3, aco, { rz: Math.PI / 2, seg: 12 });
    P.caixa(portao.w, 0.03, 0.6, portao.c, 0.21, zf, am);
    /* pilares externos (estrutura metálica) */
    const nP = Math.max(2, Math.round(w / 8)); for (let k = 0; k <= nP; k++) { const xx = xo + k * w / nP; [zf + 0.45, zt - 0.45].forEach((zz) => P.caixa(0.5, h, 0.5, xx, h / 2, zz, aco)); }
    /* cobertura, platibanda e lanternins (ventilação) */
    P.caixa(w + 0.8, 0.6, d + 0.8, x, h + 0.3, z, K.pintado(0x7b8087));
    [zf + 0.35, zt - 0.35].forEach((zz) => P.caixa(w + 0.8, 0.9, 0.15, x, h + 1.05, zz, conc));
    for (let k = 0; k < Math.max(1, Math.round(w / 14)); k++) { const xx = xo + (k + 0.5) * w / Math.max(1, Math.round(w / 14)); P.cil(0.8, 1.0, 1.4, xx, h + 1.3, z, K.metal(0xb8bec4, 0.35), { seg: 12 }); P.cil(1.1, 1.1, 0.2, xx, h + 2.1, z, K.metal(0xb8bec4, 0.35), { seg: 12 }); }
    /* piso (com poços, se houver) */
    const pis = K.pintado(0x9ca3af), furos = opc.furos || [];
    if (!furos.length) P.caixa(w, 0.2, d, x, 0.1, z, pis);
    else {
      const s = furos[0][2], zc = furos[0][1]; P.caixa(w, 0.2, (zc - s) - zt, x, 0.1, (zt + zc - s) / 2, pis); P.caixa(w, 0.2, zf - (zc + s), x, 0.1, (zf + zc + s) / 2, pis);
      let cur = xo; furos.slice().sort((a, b) => a[0] - b[0]).forEach(([fx]) => { if (fx - s - cur > 0.01) P.caixa(fx - s - cur, 0.2, 2 * s, (cur + fx - s) / 2, 0.1, zc, pis); cur = fx + s; }); if (xl - cur > 0.01) P.caixa(xl - cur, 0.2, 2 * s, (cur + xl) / 2, 0.1, zc, pis);
    }
    /* ponte rolante */
    /* [378ª] vigas de rolamento de parede a parede, sobre pilares (terminavam no ar) */ [xo + 2, xl - 2].forEach((xx) => { P.caixa(0.6, 0.8, d - 0.38, xx, h - 2.2, z, am); const nv = Math.max(1, Math.round(d / 12)); for (let q = 0; q <= nv; q++) P.caixa(0.4, h - 2.75, 0.4, xx, 0.15 + (h - 2.75) / 2, zt + 0.42 + q * (d - 0.84) / nv, aco); }); P.caixa(w - 4, 1.2, 1.2, x, h - 2.2, z, K.pintado(0xf59e0b));
    if (opc.nome) placa(P, K, opc.nome, Math.min(w * 0.5, 22), 1.6, x + w * 0.2, h - ht / 2, zf + 0.22, 0);
  }
  /** [232ª] Prédio de controle e administração (1 pavimento, 4,4 m): faixa de janelas, entrada com marquise na empena oeste, platibanda,
   *  condensadoras e mastro de rádio (SCADA) na cobertura, placa. O INTERIOR (sala de controle, corredor, banheiros…) é montado só com a
   *  câmera dentro (od-usinas-interior.js). */
  /** [233ª] Quantos pavimentos o prédio de controle precisa para caber o programa de necessidades inteiro (soma das larguras mínimas das salas
   *  de cada lado do corredor ÷ comprimento útil por pavimento; o fim leste fica para a escada). Mesmo cálculo do od-usinas-interior.js. */
  const PE_CTRL = 4.0, ESC_CTRL = 4.4;
  function andaresControle(w) { const Lr = Math.max(6, (w - 0.26) - Math.min(6, w * 0.22) - ESC_CTRL); return cl(Math.max(Math.ceil(29.9 / Lr), Math.ceil(21.6 / Lr)), 1, 4); }
  /** Prédio de controle e administração: N pavimentos de 4 m (andaresControle), faixa de janelas por pavimento, entrada com marquise na empena
   *  oeste, porta dos fundos (escada) na leste, platibanda, condensadoras e mastro de rádio (SCADA) na cobertura, placa. O INTERIOR (salas,
   *  escada, banheiros…) é montado só com a câmera dentro (od-usinas-interior.js). */
  function predioControle(P, K, x, z, w, d, nome) {
    const nF = andaresControle(w), h = nF * PE_CTRL + 0.4, alv = K.pintado(0xe7e2d6), vid = K.vidro(0x7fb3cf, 0.4), xo = x - w / 2, xl = x + w / 2, zf = z + d / 2, zt = z - d / 2, cinza = K.pintado(0x6b7280);
    const porta = { c: z, w: 2.0, h: 2.6 };
    [zf, zt].forEach((zz) => { for (let f = 0; f < nF; f++) { const y = f * PE_CTRL; P.caixa(w, 1.0, 0.25, x, y + 0.5, zz, alv); P.caixa(w, 1.6, 0.08, x, y + 1.8, zz, vid); P.caixa(w, PE_CTRL - 2.6, 0.25, x, y + 2.6 + (PE_CTRL - 2.6) / 2, zz, alv); for (let k = 1; k < Math.round(w / 1.8); k++) P.caixa(0.06, 1.6, 0.12, xo + k * w / Math.round(w / 1.8), y + 1.8, zz, cinza); } P.caixa(w, 0.4, 0.25, x, h - 0.2, zz, alv); });
    paredeVaos(P, alv, 'z', zt, zf, xo, 0, h, 0.25, [porta]); paredeVaos(P, alv, 'z', zt, zf, xl, 0, h, 0.25, [{ c: z, w: 1.0, h: 2.2 }]);
    for (let f = 1; f < nF; f++) P.caixa(w, 0.08, 0.3, x, f * PE_CTRL, zf + 0.02, cinza), P.caixa(w, 0.08, 0.3, x, f * PE_CTRL, zt - 0.02, cinza);   /* testeiras das lajes */
    P.caixa(w + 0.6, 0.35, d + 0.6, x, h + 0.17, z, K.pintado(0x9ca3af)); [zf + 0.25, zt - 0.25].forEach((zz) => P.caixa(w + 0.6, 0.7, 0.12, x, h + 0.7, zz, alv)); [xo - 0.25, xl + 0.25].forEach((xx) => P.caixa(0.12, 0.7, d + 0.6, xx, h + 0.7, z, alv));
    P.caixa(w, 0.05, d, x, 0.025, z, K.pintado(0xcfd4da));
    /* entrada: marquise, degrau, porta de vidro (aberta), placa */
    P.caixa(2.6, 0.18, 3.6, xo - 1.3, 3.0, z, K.pintado(0x334155)); P.caixa(1.6, 0.15, 3.2, xo - 0.8, 0.075, z, K.pintado(0xa8a29e));
    P.caixa(0.95, 2.5, 0.05, xo - 0.5, 1.25, z - porta.w / 2 + 0.03, vid);
    placa(P, K, nome || 'SALA DE CONTROLE', Math.min(w * 0.6, 12), 0.9, x, 3.45, zf + 0.15, 0);
    /* cobertura: condensadoras (2), casa da escada, mastro de rádio */
    for (let k = 0; k < 2; k++) { const xx = x - w * 0.2 + k * 2.4; P.caixa(1.8, 1.1, 0.9, xx, h + 0.9, z - d * 0.2, K.pintado(0xd1d5db)); P.cil(0.38, 0.38, 0.05, xx, h + 1.46, z - d * 0.2, K.pintado(0x111827), { seg: 14 }); }
    P.cil(0.06, 0.08, 8, xl - 1.2, h + 4, zt + 1.2, K.metal(0x9aa0a6, 0.3), { seg: 6 }); P.caixa(0.5, 0.5, 0.05, xl - 1.2, h + 6.5, zt + 1.2, K.pintado(0xe5e7eb));
  }
  /** [232ª] Estacionamento (asfalto + vagas pintadas) e postes de iluminação. */
  function estacionamento(P, K, x, z, w, d) {
    const m = K.textura('estacTex', (g, W, H) => { g.fillStyle = '#3a3d42'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f5f5f4'; g.lineWidth = 3; for (let i = 0; i <= 10; i++) { const xx = i * W / 10; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H * 0.38); g.moveTo(xx, H); g.lineTo(xx, H * 0.62); g.stroke(); } }, 512, 256);
    P.add(new (OD_T().PlaneGeometry)(w, d).rotateX(-Math.PI / 2), m, x, 0.03, z);
    [[-w / 2 + 1, -d / 2 + 1], [w / 2 - 1, d / 2 - 1]].forEach(([dx, dz]) => { P.cil(0.08, 0.1, 7, x + dx, 3.5, z + dz, K.pintado(0x4b5563), { seg: 8 }); P.caixa(0.9, 0.15, 0.35, x + dx, 7, z + dz, K.emissor(0xfff7d6, 0.8)); });
  }
  /** Textura de água que corre (u ao longo do fluxo). */
  function texAgua(K, chave, cor) {
    return K.textura('aguaMalha_' + chave, (g, w, h) => {
      g.fillStyle = cor || '#1e5a7a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const y = Math.random() * h, x = Math.random() * w, l = 10 + Math.random() * 40; g.strokeStyle = 'rgba(220,240,255,' + (0.08 + Math.random() * 0.22).toFixed(2) + ')'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + Math.sin(x) * 2); g.stroke(); }
    }, 256, 256, { roughness: 0.15, metalness: 0.1 });
  }
  /** Material de água próprio (offset animado por objeto). */
  function aguaPropria(T, K, chave, cor, op) {
    const base = texAgua(K, chave, cor), tx = base.map.clone(); tx.userData = {}; tx.needsUpdate = true; tx.wrapS = tx.wrapT = T.RepeatWrapping;
    const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.12, metalness: 0.15, transparent: op != null, opacity: op == null ? 1 : op, color: 0xffffff });
    m.userData.aguaMalha = true; return m;
  }

  /* ─────────────────────────── registro dos tipos ─────────────────────────── */
  const DEF = {};
  const cfgDe = (o) => { const d = DEF[o.tipo]; if (!d) return {}; const c = Object.assign({}, d.padrao, o.usina || {}); (d.campos || []).forEach((f) => { if (f.min != null) c[f.k] = cl(+c[f.k] || 0, f.min, f.max); if (f.int) c[f.k] = Math.round(c[f.k]); }); return c; };

  /** Geração atual (MW) — usada pela rede elétrica (2D e 3D). estado: armazenamento etc. guardado em o.usina.estado / runtime. */
  function potenciaMW(o, amb) {
    const d = DEF[o.tipo]; if (!d) return 0; const c = cfgDe(o); if (c.ligada === false) return 0;
    const R = _rt.get(o.id); try { return Math.max(0, +d.gerar(c, amb || ambiente(), R ? R.estado : (o._usinaEstado || (o._usinaEstado = {})), o) || 0); } catch (e) { return 0; }
  }

  /* ─────────────────────────── robôs operários (fila de tarefas) ─────────────────────────── */
  class PlantCrew {
    constructor(R, n, rota) {
      this.R = R; this.rota = rota && rota.length ? rota : [[0, 0]]; this.robos = [];
      const T = R.T; if (!window.Humanoide) return;
      for (let i = 0; i < n; i++) {
        const H = Humanoide.criar(T, { papel: 'operario' }); R.g.add(H.g);
        const k = Math.floor(i * this.rota.length / Math.max(1, n)), p = this.rota[k];
        this.robos.push({ H, k, x: p[0] + (i % 2 ? 0.8 : -0.8), z: p[1], ang: 0, fase: 'andando', t: 0, ponto: false });
      }
    }
    /** Tarefa do robô no ponto k: 0 = portaria (bater ponto), os outros = inspeção (trabalhar/olhar). */
    passo(dt) {
      this.robos.forEach((r, i) => {
        const alvo = this.rota[r.k], dx = alvo[0] - r.x, dz = alvo[1] - r.z, d = Math.hypot(dx, dz);
        if (r.fase === 'andando') {
          if (d > 0.3) { const v = Math.min(d, 1.3 * dt); r.x += dx / d * v; r.z += dz / d * v; const a = Math.atan2(dz, dx); r.ang += (((a - r.ang + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 5); r.H.tocar('andar'); }
          else { r.fase = 'tarefa'; r.t = r.k === 0 ? 3 : 4 + (i % 3); if (r.k === 0) r.ponto = true; }
        } else { r.t -= dt; r.H.tocar(r.k === 0 ? 'parado' : (i + r.k) % 2 ? 'trabalhar' : 'olhar'); if (r.t <= 0) { r.fase = 'andando'; r.k = (r.k + 1) % this.rota.length; } }
        r.H.g.position.set(r.x, alvo[2] || 0, r.z); r.H.g.rotation.y = -r.ang; r.H.mixer.update(dt);
      });
    }
    visivel(v) { this.robos.forEach((r) => { r.H.g.visible = v; }); }
    descartar() { this.robos.forEach((r) => r.H.dispose()); this.robos = []; }
  }

  /* ─────────────────────────── vapor (THREE.Points) ─────────────────────────── */
  let _texVapor = null;
  function texVapor(T) {
    if (_texVapor) return _texVapor; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(240,242,245,0.45)'); gr.addColorStop(1, 'rgba(240,242,245,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    _texVapor = new T.CanvasTexture(cv); _texVapor.userData = { odCompartilhado: true }; return _texVapor;
  }
  class Vapor {
    /** emissores: [[x, y, z, raio, alturaPluma]] (local). */
    constructor(R, emissores) {
      const T = R.T, N = 46; this.em = emissores; this.N = N; const n = emissores.length * N, pos = new Float32Array(n * 3); this.vida = new Float32Array(n);
      for (let i = 0; i < n; i++) this.vida[i] = Math.random();
      this.geo = new T.BufferGeometry(); this.geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const r0 = emissores.reduce((a, e) => Math.max(a, e[3]), 2);
      this.mat = new T.PointsMaterial({ map: texVapor(T), size: r0 * 2.2, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false, color: 0xcfd4da });
      this.pts = new T.Points(this.geo, this.mat); this.pts.frustumCulled = false; this.pts.raycast = () => {}; R.g.add(this.pts); this.intens = 1; this.passo(0);
    }
    passo(dt) {
      const p = this.geo.attributes.position.array, N = this.N;
      this.em.forEach((e, k) => {
        for (let j = 0; j < N; j++) {
          const i = k * N + j; this.vida[i] += dt / (6 + (j % 5)); if (this.vida[i] > 1) this.vida[i] -= 1;
          const v = this.vida[i], a = j * 2.399, rr = e[3] * (0.4 + v * 1.6), alt = e[4] * v * (this.intens > 0.05 ? 1 : 0);
          p[i * 3] = e[0] + Math.cos(a + v * 2) * rr * 0.6 + v * e[4] * 0.25; p[i * 3 + 1] = e[1] + alt; p[i * 3 + 2] = e[2] + Math.sin(a + v * 2) * rr * 0.6;
        }
      });
      this.geo.attributes.position.needsUpdate = true; this.mat.opacity = 0.75 * this.intens; this.pts.visible = this.intens > 0.05;
    }
    descartar() { this.geo.dispose(); this.mat.dispose(); if (this.pts.parent) this.pts.parent.remove(this.pts); }
  }

  /* ─────────────────────────── classe base das usinas (SDK) ─────────────────────────── */
  class PowerPlant extends Base {
    constructor(obj, g, c) {
      super(obj, { map: mapa() });
      Object.defineProperty(this, 'obj', { value: obj, writable: true });
      this.g = g; this.T = c.T; this.K = c.K; this.eng = c.engine; this.cfg = cfgDe(obj); this.estado = obj._usinaEstado || (obj._usinaEstado = {});
      this.partes = {}; g.traverse((x) => { const p = x.userData && x.userData.parte; if (p) (this.partes[p.split(':')[0]] = this.partes[p.split(':')[0]] || []).push(x); });
      this.mw = 0; this.crew = null; this.vapor = null; this.longe = false; this.tCrew = 0;
    }
    get capacidadeMW() { return +this.cfg.mw || 0; }
    get geracaoMW() { return this.mw; }
    /** "SDK": liga/desliga a usina (para a geração e as animações). */
    ligar(on) { const o = this.obj; o.usina = Object.assign({}, o.usina || {}, { ligada: !!on }); if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(mapa(), { simulacao: true }); }
    iniciar(L) { const n = Math.round(cl(+this.cfg.operarios || 0, 0, 12)); if (n && L.rota) this.crew = new PlantCrew(this, n, L.rota); if (L.vapor && L.vapor.length) this.vapor = new Vapor(this, L.vapor); }
    /** quadro: dt real (s), amb (ambiente), longe (hibernando) */
    quadro(dt, amb, longe) {
      this.mw = potenciaMW(this.obj, amb); const f = this.capacidadeMW > 0 ? this.mw / this.capacidadeMW : 0;
      this.animar(dt, amb, f, longe);
      if (this.vapor) { if (longe) this.vapor.pts.visible = false; else { this.vapor.intens = this.vaporIntens(f); this.vapor.passo(dt); } }
      if (this.crew) { if (longe) this.crew.visivel(false); else { this.crew.visivel(true); this.crew.passo(dt); } }
    }
    vaporIntens(f) { return f; }
    animar() { /* cada tipo */ }
    descartar() { if (this.crew) this.crew.descartar(); if (this.vapor) this.vapor.descartar(); (this._tws || []).forEach((t) => { try { t.stop(); } catch (e) { /* ignora */ } }); }
    /** gira as partes de nome `nome` no eixo `eixo` a `w` rad/s */
    girar(nome, eixo, w, dt) { (this.partes[nome] || []).forEach((p) => { p.rotation[eixo] += w * dt; }); }
    tween(alvoObj, para, ms) { const TW = window.TWEEN; if (!TW || !TW.Tween) { Object.assign(alvoObj, para); return null; } const t = new TW.Tween(alvoObj).to(para, ms).easing(TW.Easing && TW.Easing.Quadratic ? TW.Easing.Quadratic.InOut : (k) => k).start(); (this._tws = this._tws || []).push(t); if (this._tws.length > 40) this._tws.shift(); return t; }
  }

  /* ═══════════════════════════════ 1. HIDRELÉTRICA ═══════════════════════════════ */
  const hidro = {
    rotulo: 'Usina hidrelétrica (barragem, vertedouro com comportas, casa de força)', cor: 0x2563eb,
    icone: '<path d="M3 20h18M5 20V9l4-3v14M9 11h10v9"/><path d="M12 14h2M16 14h2M12 17h2M16 17h2"/>',
    padrao: { mw: 2000, unidades: 4, comportas: 50, queda: 90, vazaoRio: 0, sazonal: true, operarios: 4, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 10, max: 20000 }, { k: 'unidades', rot: 'Unidades geradoras (turbinas Francis)', min: 1, max: 40, int: true },
      { k: 'comportas', rot: 'Comportas do vertedouro', min: 1, max: 80, int: true }, { k: 'queda', rot: 'Queda de projeto H (m)', min: 10, max: 300 },
      { k: 'vazaoRio', rot: 'Vazão do rio (m³/s; 0 = automática)', min: 0, max: 100000 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    qmax: (c) => c.mw * 1e6 / (RHO * G * c.queda * 0.9),
    layout(c) {
      const gw = 15, pier = 4, nG = c.comportas, nU = c.unidades, bay = cl(12 + Math.sqrt(c.mw / nU) * 1.1, 18, 60), Hd = c.queda + 12, base = Hd * 0.8;
      const Lsp = nG * (gw + pier) + pier, Lph = nU * bay, Lab = 70, W = Lab * 2 + Lsp + Lph + 30;
      const zDam = -20, D = 200 + base + 260, xSp0 = -W / 2 + Lab, xPh0 = xSp0 + Lsp + 30;
      const zPH = zDam + base / 2 + 22, rota = [[xPh0 - 8, zPH + 18, 0]]; for (let i = 0; i < Math.min(nU, 6); i++) rota.push([xPh0 + (i + 0.5) * bay, zPH + 4, 0.2]);
      const se = [xPh0 + Lph / 2, zPH + 15 + 40, Math.min(4, nU), cl(Lph, 60, 160), 40];
      const rg = (i) => cl(bay * 0.3, 4, 12), unid = []; for (let i = 0; i < nU; i++) unid.push({ x: xPh0 + (i + 0.5) * bay, z: zPH, rg: rg(i), s: Math.max(rg(i) + 1.6, Math.min(bay / 2 - 0.8, 12, rg(i) * 1.25 + 3)) });   /* vão largo em volta do gerador: dá para ver a caixa espiral, o distribuidor e a roda lá embaixo */
      const predios = [{ id: 'casa-forca', tipo: 'salao', maq: 'francis', x: xPh0 + Lph / 2, z: zPH, w: Lph, d: 30, h: 26, unid, queda: c.queda }, { id: 'controle', tipo: 'controle', x: xPh0 - 15, z: zPH - 4, w: 24, d: 18 }];
      return { W, D, H: Hd + 6, Hd, base, gw, pier, nG, nU, bay, Lsp, Lph, Lab, zDam, xSp0, xPh0, zPH, rota, se, saida: saidaDe(se), predios, unid };
    },
    build(P, c, cfg, L) {
      const { T, K } = c, conc = K.pintado(0xbdb8ad), conc2 = K.pintado(0x9d988d), terra = K.pintado(0x7c6a4f), aco = K.metal(0x5b6470, 0.4), D = L.D;
      const zUp = L.zDam - L.base / 2, zDn = L.zDam + L.base / 2;
      /* reservatório e rio (água animada) */
      const aguaR = aguaPropria(T, K, 'res', '#1d4f6e'), aguaF = aguaPropria(T, K, 'fuga', '#2a6b8a');
      P.add(new T.PlaneGeometry(L.W, zUp - (-D / 2)).rotateX(-Math.PI / 2), aguaR, 0, L.Hd - 8, (-D / 2 + zUp) / 2, { solta: true, parte: 'aguaRes' });
      P.add(new T.PlaneGeometry(L.Lsp + L.Lph + 60, D / 2 - zDn - 40).rotateX(-Math.PI / 2), aguaF, L.xSp0 - 10 + (L.Lsp + L.Lph + 60) / 2, 0.4, (zDn + 40 + D / 2) / 2, { solta: true, parte: 'aguaFuga' });
      /* barragem de gravidade (vertedouro + tomada) e aterros de terra/enrocamento nas ombreiras */
      trapezio(P, T, L.Lsp + L.Lph + 30, L.base, 10, L.Hd, L.xSp0 + (L.Lsp + L.Lph + 30) / 2, L.zDam, conc, -L.base / 2 + 5);
      [[-L.W / 2 + L.Lab / 2], [L.W / 2 - L.Lab / 2]].forEach(([x]) => trapezio(P, T, L.Lab, L.Hd * 3.2, 14, L.Hd, x, L.zDam, terra, 0));
      P.caixa(L.W, 1.2, 12, 0, L.Hd + 0.6, zUp + 5, conc2);   /* crista com estrada */
      /* vertedouro: pilares, rampa (ogiva) e comportas de segmento (radiais) — cada comporta é uma peça móvel */
      const xg = (i) => L.xSp0 + L.pier + i * (L.gw + L.pier) + L.gw / 2, yC = L.Hd - 9;
      for (let i = 0; i <= L.nG; i++) P.caixa(L.pier, L.Hd + 2, L.base * 0.55, L.xSp0 + L.pier / 2 + i * (L.gw + L.pier), (L.Hd + 2) / 2, L.zDam - L.base * 0.2, conc2);
      const rampa = Math.hypot(L.base * 0.75, L.Hd - 4), angR = Math.atan2(L.Hd - 4, L.base * 0.75), aguaV = aguaPropria(T, K, 'vert', '#d7eef7', 0.85);
      P.add(new T.BoxGeometry(L.Lsp, 0.6, rampa), conc2, L.xSp0 + L.Lsp / 2, (L.Hd - 4) / 2, L.zDam + L.base * 0.05, { rx: angR });
      for (let i = 0; i < L.nG; i++) {
        P.sub(xg(i), yC, L.zDam - L.base * 0.35, { parte: 'comporta:' + i }, (Q) => { Q.add(new T.CylinderGeometry(11, 11, L.gw - 0.4, 14, 1, true, -0.55, 1.1).rotateZ(Math.PI / 2), aco, 0, 0, 0); [-1, 1].forEach((s) => Q.caixa(0.5, 1.0, 11, s * (L.gw / 2 - 0.4), 0, -5.5, aco, { rx: 0.0 })); });
        P.sub(xg(i), (L.Hd - 4) / 2 + 0.5, L.zDam + L.base * 0.05, { parte: 'jato:' + i }, (Q) => Q.add(new T.BoxGeometry(L.gw - 0.6, 0.3, rampa), aguaV, 0, 0, 0, { rx: angR }));
      }
      /* tomada d'água + condutos forçados + casa de força com as unidades (rotores giram) */
      const zPH = L.zPH, hPH = 26, dPH = 30;
      for (let i = 0; i < L.nU; i++) {
        const x = L.xPh0 + (i + 0.5) * L.bay; P.caixa(L.bay * 0.7, 12, 10, x, L.Hd - 14, zUp + 6, conc2);   /* tomada */
        P.tubo([[x, L.Hd - 18, zUp + 8], [x, L.Hd * 0.45, L.zDam + L.base * 0.15], [x, 6, zPH - dPH / 2 - 2]], cl(L.bay * 0.12, 2.5, 6), aco, { seg: 12 });
      }
      salao(P, K, L.Lph, hPH, dPH, L.xPh0 + L.Lph / 2, zPH, 0xd9d4c7, { furos: L.unid.map((u) => [u.x, u.z, u.s]), nome: 'CASA DE FORÇA' });
      L.unid.forEach((u) => { [-1, 1].forEach((sg) => { P.caixa(0.8, 0.8, u.s * 2 + 1, u.x + sg * (u.rg + 0.4), 0.0, u.z, K.pintado(0x52525b)); }); });   /* vigas que apoiam o gerador sobre o poço */
      for (let i = 0; i < L.nU; i++) {
        const x = L.xPh0 + (i + 0.5) * L.bay, rg = cl(L.bay * 0.3, 4, 12);
        P.cil(rg, rg, 3.2, x, 1.8, zPH, K.pintado(0x1f4e79), { seg: 24 });   /* carcaça do gerador */
        P.sub(x, 3.5, zPH, { parte: 'rotor:' + i }, (Q) => { Q.cil(rg * 0.75, rg * 0.75, 0.6, 0, 0, 0, K.pintado(0xf59e0b), { seg: 24 }); for (let k = 0; k < 6; k++) Q.caixa(rg * 1.4, 0.2, 0.4, 0, 0.4, 0, K.pintado(0x111827), { ry: k * Math.PI / 6 }); Q.cil(0.8, 0.8, 2, 0, 1.2, 0, K.metal(0xd1d5db, 0.3), { seg: 12 }); });
      }
      /* subestação elevadora (saída de linha) a jusante da casa de força */
      patioSE(P, K, ...L.se);
      P.caixa(14, 4, 10, L.xPh0 - 14, 2, zPH + 18, K.pintado(0xe5e7eb));   /* portaria / ponto */
      predioControle(P, K, L.xPh0 - 15, zPH - 4, 24, 18, 'CENTRO DE OPERAÇÃO');
      /* [232ª] grades de proteção (tomada d'água), pórtico rolante na crista, postes, guarda-corpos, casas de comando das comportas e saídas dos tubos de sucção */
      const grade = K.textura('gradeTex', (g, Wd, Hd) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, Wd, Hd); g.strokeStyle = '#4b5563'; g.lineWidth = 6; for (let x = 0; x < Wd; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hd); g.stroke(); } g.lineWidth = 10; for (let y = 0; y < Hd; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y); g.stroke(); } }, 256, 256, { transparent: true, side: T.DoubleSide });
      for (let i = 0; i < L.nU; i++) { const x = L.xPh0 + (i + 0.5) * L.bay; P.add(new T.PlaneGeometry(L.bay * 0.66, 11), grade, x, L.Hd - 14, zUp + 0.9); }
      const xg0 = L.xPh0, xg1 = L.xPh0 + L.Lph; [xg0 - 2, xg1 + 2].forEach((xx) => P.caixa(1.2, 14, 1.2, xx, L.Hd + 7, zUp + 5, K.pintado(0xf59e0b))); P.caixa(L.Lph + 6, 1.6, 2.2, (xg0 + xg1) / 2, L.Hd + 14, zUp + 5, K.pintado(0xf59e0b));   /* pórtico da tomada */
      for (let xx = -L.W / 2 + 10; xx < L.W / 2; xx += 30) { P.cil(0.1, 0.12, 9, xx, L.Hd + 1.2 + 4.5, zUp + 10.6, K.pintado(0x6b7280), { seg: 8 }); P.caixa(1.0, 0.16, 0.4, xx, L.Hd + 1.2 + 9, zUp + 10.2, K.emissor(0xfff1c1, 0.7)); }
      [zUp - 0.6 + 0.1, zUp + 10.8].forEach((zz) => P.caixa(L.W, 1.1, 0.08, 0, L.Hd + 1.2 + 0.55, zz, K.metal(0x9aa0a6, 0.4)));
      for (let i = 0; i <= L.nG; i++) P.caixa(L.pier * 0.9, 3, 4, L.xSp0 + L.pier / 2 + i * (L.gw + L.pier), L.Hd + 3.5, L.zDam - L.base * 0.2, K.pintado(0xe5e7eb));   /* casas de comando dos servomotores */
      L.unid.forEach((u) => P.caixa(L.bay * 0.55, 7, 0.4, u.x, 3.5, zPH + dPH / 2 + 1.2, K.pintado(0x1f2937)));   /* bocas dos tubos de sucção no canal de fuga */
      estacionamento(P, K, L.xPh0 - 15, zPH + 32, 26, 12);
    },
    gerar(c, amb) {
      const qmax = hidro.qmax(c), qrio = (c.vazaoRio > 0 ? c.vazaoRio : qmax * 1.25) * (c.sazonal !== false ? fatorChuva(amb.dia) : 1), q = Math.min(qrio, qmax);
      return Math.min(c.mw, RHO * G * q * c.queda * 0.9 / 1e6);
    },
    Classe: class HydroelectricPlant extends PowerPlant {
      animar(dt, amb, f) {
        const c = this.cfg, qmax = hidro.qmax(c), qrio = (c.vazaoRio > 0 ? c.vazaoRio : qmax * 1.25) * (c.sazonal !== false ? fatorChuva(amb.dia) : 1), spill = Math.max(0, qrio - qmax);
        const nG = (this.partes.comporta || []).length, qG = qmax * 2.5 / Math.max(1, nG), nAbre = cl(spill / qG, 0, nG);   /* comportas abertas (fração) */
        if (this._nAbre == null || Math.abs(nAbre - this._nAbre) > 0.25) {   /* abre/fecha com Tween */
          this._nAbre = nAbre;
          (this.partes.comporta || []).forEach((g, i) => { const k = cl(nAbre - i, 0, 1); g.userData.alvoGiro = -0.95 * k; this.tween(g.rotation, { x: -0.95 * k }, 2500); });
          (this.partes.jato || []).forEach((g, i) => { const k = cl(nAbre - i, 0, 1); g.visible = k > 0.05; g.scale.set(1, 1, Math.max(0.05, k)); });
        }
        if (!this._rpm) this._rpm = { v: 0 }; const alvo = (this.cfg.ligada === false ? 0 : f) * 2.6;
        if (Math.abs(alvo - (this._rpmAlvo || 0)) > 0.05) { this._rpmAlvo = alvo; this.tween(this._rpm, { v: alvo }, 4000); }
        this.girar('rotor', 'y', this._rpm.v, dt);
        const mr = this.partes.aguaRes && this.partes.aguaRes[0], mf = this.partes.aguaFuga && this.partes.aguaFuga[0];
        if (mr && mr.material.map) mr.material.map.offset.y -= dt * 0.004;
        if (mf && mf.material.map) mf.material.map.offset.y -= dt * (0.02 + 0.08 * (f + spill / Math.max(1, qmax)));
        (this.partes.jato || []).forEach((g) => { const m = g.children[0] && g.children[0].material; if (m && m.map) m.map.offset.y -= dt * 0.6; });
      }
    },
  };

  /* ═══════════════════════════════ 2. EÓLICA ═══════════════════════════════ */
  const eolica = {
    rotulo: 'Parque eólico (aerogeradores)', cor: 0x0ea5e9,
    icone: '<path d="M12 21V11"/><path d="M12 11l-6-3M12 11l6-3M12 11v-7"/><circle cx="12" cy="11" r="1"/>',
    padrao: { mw: 200, aerogeradores: 40, espacamento: 4, fatorVento: 1, operarios: 3, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 1, max: 20000 }, { k: 'aerogeradores', rot: 'Aerogeradores', min: 1, max: 200, int: true },
      { k: 'espacamento', rot: 'Espaçamento (diâmetros do rotor)', min: 2, max: 10 }, { k: 'fatorVento', rot: 'Fator de vento do local (× clima)', min: 0.3, max: 2.5 },
      { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    unidade(c) { const mwU = c.mw / c.aerogeradores, Dr = cl(61 * Math.sqrt(mwU), 30, 290); return { mwU, Dr, hub: cl(0.6 * Dr + 25, 40, 200) }; },
    layout(c) {
      const u = eolica.unidade(c), n = c.aerogeradores, cols = Math.ceil(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols), dx = c.espacamento * u.Dr, dz = c.espacamento * u.Dr * 1.5;
      const W = Math.max(cols * dx, 120), D = Math.max(rows * dz, 80) + 90, pos = [];
      for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), k = i % cols; pos.push([-W / 2 + dx / 2 + k * dx + (r % 2 ? dx * 0.25 : 0), -D / 2 + dz / 2 + r * dz]); }
      const rota = [[W / 2 - 40, D / 2 - 30, 0]]; pos.slice(0, 5).forEach((p) => rota.push([p[0] + 6, p[1] + 6, 0]));
      const se = [W / 2 - 40, D / 2 - 30, 2, 60, 36], rb = u.Dr * 0.022 + 2.4;
      const predios = [{ id: 'controle', tipo: 'controle', x: W / 2 - 40, z: D / 2 - 62, w: 30, d: 16 }].concat(pos.map((p, i) => ({ id: 'torre:' + i, tipo: 'torre', x: p[0], z: p[1], r: rb, h: u.hub, u })));
      return { W, D, H: u.hub + u.Dr / 2, u, pos, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { T, K } = c, branco = K.pintado(0xeef0f2), cinza = K.pintado(0xc9ccd0), u = L.u, R = u.Dr / 2, rb = u.Dr * 0.022 + 2.4, rt = u.Dr * 0.012 + 1.6;
      /* [232ª] pá com corda afunilada e torção (aerofólio simplificado): caixa deformada vértice a vértice — raiz cilíndrica, ponta fina */
      const pa = (() => { const g = new T.BoxGeometry(R * 0.075, R * 0.96, 0.5, 1, 12, 1); g.translate(0, R * 0.48, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), t = y / (R * 0.96), x = p.getX(k), z = p.getZ(k), corda = t < 0.06 ? 0.45 : 1 - 0.78 * (t - 0.06) / 0.94, esp = t < 0.06 ? 1.6 : 1 - 0.6 * t, tw = 0.32 * (1 - t), xx = x * corda, zz = z * esp; p.setXYZ(k, xx * Math.cos(tw) - zz * Math.sin(tw), y, xx * Math.sin(tw) + zz * Math.cos(tw)); } g.computeVertexNormals(); return g; })();
      L.pos.forEach(([x, z], i) => {
        P.cil(rb + 3.5, rb + 4.5, 1.2, x, 0.6, z, K.pintado(0x9ca3af), { seg: 18 });   /* fundação */
        /* torre tubular em 3 seções (flanges), porta na base com escada e plataforma */
        P.cil(rt, rb, u.hub, x, u.hub / 2, z, branco, { seg: 20 });
        [0.33, 0.66].forEach((f) => P.cil(rb - (rb - rt) * f + 0.12, rb - (rb - rt) * f + 0.12, 0.35, x, u.hub * f, z, cinza, { seg: 20 }));
        P.caixa(1.1, 2.3, 0.3, x, 1.2 + 1.15, z + rb - 0.05, K.pintado(0x64748b));   /* porta */
        P.caixa(2.4, 0.12, 1.6, x, 1.2, z + rb + 0.7, K.metal(0x9aa0a6, 0.5)); for (let k = 0; k < 4; k++) P.caixa(1.2, 0.08, 0.3, x, 1.2 - 0.3 * (k + 1), z + rb + 1.6 + k * 0.3, K.metal(0x9aa0a6, 0.5));
        [-1.2, 1.2].forEach((dx) => P.caixa(0.05, 1.0, 1.6, x + dx, 1.7, z + rb + 0.7, K.pintado(0xfacc15)));
        P.caixa(3.5, 2.8, 2.6, x + rb + 3, 1.4, z, cinza);   /* transformador elevador 0,69/34,5 kV */
        P.sub(x, u.hub, z, { parte: 'yaw:' + i }, (Q) => {
          const ln = u.Dr * 0.09 + 6, hn = u.Dr * 0.03 + 2.4;
          Q.caixa(ln, hn, hn, -ln * 0.35, 0, 0, branco, { r: hn * 0.25 });   /* nacele */
          for (let k = 0; k < 5; k++) Q.caixa(0.15, hn * 0.7, hn * 0.9, -ln * 0.85 + k * 0.3, 0, 0, cinza);   /* aletas do trocador de calor (traseira) */
          Q.cil(0.05, 0.05, 2.2, -ln * 0.72, hn / 2 + 1.1, 0.4, cinza, { seg: 6 }); Q.caixa(0.6, 0.06, 0.06, -ln * 0.72, hn / 2 + 2.2, 0.4, cinza); Q.cil(0.04, 0.05, 2.0, -ln * 0.72 - 0.27, hn / 2 + 1.0, -0.4, cinza, { seg: 6 }); Q.caixa(0.3, 0.35, 0.03, -ln * 0.72 - 0.4, hn / 2 + 2.0, -0.4, cinza);   /* anemômetro e biruta (cada um no seu mastro) */
          Q.sub(-ln * 0.72, hn / 2 + 0.25, -0.4, { parte: 'luzAv:' + i }, (Z) => Z.esfera(0.22, 0, 0, 0, K.emissor(0xff2020, 2.2), { seg: 8, segV: 6 }));   /* balizamento noturno */
          Q.sub(ln * 0.18, 0, 0, { parte: 'rotor:' + i }, (Z) => {
            Z.torno([[0, hn * 1.15], [hn * 0.3, hn * 0.95], [hn * 0.45, hn * 0.55], [hn * 0.5, 0]], 0, 0, 0, branco, { seg: 16, rz: -Math.PI / 2 });   /* spinner (cone do cubo) */
            for (let b = 0; b < 3; b++) { const a = b * TAU / 3; Z.add(pa.clone(), branco, 0.6, 0, 0, { rx: a }); }
          });
        });
      });
      pa.dispose();
      /* subestação coletora + centro de operação e manutenção (O&M) + estacionamento */
      patioSE(P, K, ...L.se);
      predioControle(P, K, L.W / 2 - 40, L.D / 2 - 62, 30, 16, 'O&M — PARQUE EÓLICO');
      estacionamento(P, K, L.W / 2 - 80, L.D / 2 - 62, 30, 14);
    },
    curva(v, c) { if (v < 3 || v >= 25) return 0; if (v >= 12) return 1; return (v ** 3 - 27) / (1728 - 27); },
    gerar(c, amb) { const v = amb.ventoMs * c.fatorVento; return c.mw * eolica.curva(v, c) * 0.97; },
    Classe: class WindFarm extends PowerPlant {
      animar(dt, amb) {
        const c = this.cfg, u = eolica.unidade(c), R = u.Dr / 2; if (!this._yaw) this._yaw = { a: 0 };
        const rotores = this.partes.rotor || [], yaws = this.partes.yaw || [], ligada = c.ligada !== false;
        const alvoYaw = Math.sin(amb.tHoras * 0.15) * 0.8; this._yaw.a += (alvoYaw - this._yaw.a) * Math.min(1, dt * 0.05);
        rotores.forEach((g, i) => {
          const v = amb.ventoMs * c.fatorVento * (0.9 + 0.2 * Math.sin(i * 1.7 + amb.tHoras * 3)), wNom = 7 * 12 / R;
          const w = !ligada || v < 3 || v >= 25 ? 0 : Math.min(7 * v / R, wNom); g.userData.giroVel = (g.userData.giroVel || 0) + (w - (g.userData.giroVel || 0)) * Math.min(1, dt * 0.6);
          g.rotation.x += g.userData.giroVel * dt;
        });
        yaws.forEach((g) => { g.rotation.y = this._yaw.a; });
        const pisca = amb.noite && Math.floor(performance.now() / 1000) % 2 === 0; (this.partes.luzAv || []).forEach((g) => { g.visible = pisca; });   /* [232ª] balizamento noturno piscando */
      }
    },
  };

  /* ═══════════════════════════════ 3. SOLAR FOTOVOLTAICA ═══════════════════════════════ */
  const solar = {
    rotulo: 'Usina solar fotovoltaica (seguidores de um eixo)', cor: 0x1e3a8a,
    icone: '<path d="M3 17l3-8h12l3 8z"/><path d="M9 9l-1 8M15 9l1 8M4.5 13h15"/><path d="M12 3v2M5 5l1 1M19 5l-1 1"/>',
    padrao: { mw: 100, mesas: 300, seguidor: true, operarios: 2, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MWp)', min: 0.1, max: 5000 }, { k: 'mesas', rot: 'Mesas / fileiras de seguidores', min: 4, max: 4000, int: true },
      { k: 'operarios', rot: 'Robôs operários (limpeza/inspeção)', min: 0, max: 12, int: true }],
    layout(c) {
      const modulos = c.mw * 1e6 / 550, porMesa = modulos / c.mesas, Lm = cl(porMesa * 1.15, 12, 220), pitch = 6.6;
      const blocosZ = Math.max(1, Math.round(Math.sqrt(c.mesas * pitch / (Lm + 8)))), porBloco = Math.ceil(c.mesas / blocosZ);
      const W = porBloco * pitch + 40, D = blocosZ * (Lm + 8) + 60, pos = [];
      for (let i = 0; i < c.mesas; i++) { const b = Math.floor(i / porBloco), k = i % porBloco; pos.push([-W / 2 + 20 + pitch / 2 + k * pitch, -D / 2 + 30 + b * (Lm + 8) + Lm / 2]); }
      const rota = [[W / 2 - 25, D / 2 - 18, 0]]; for (let i = 0; i < 5; i++) { const p = pos[Math.floor(i * pos.length / 5)]; rota.push([p[0] + 3.3, p[1], 0]); }
      const se = [W / 2 - 25, D / 2 - 18, 1, 40, 26], predios = [{ id: 'controle', tipo: 'controle', x: W / 2 - 67, z: D / 2 - 18, w: 26, d: 14 }];
      return { W, D, H: 4, Lm, pos, pitch, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c;
      P.caixa(L.W, 0.05, L.D, 0, 0.025, 0, K.pintado(0x8a8f6a));
      const nInv = Math.max(1, Math.round(L.pos.length / 24)); for (let i = 0; i < nInv; i++) { const p = L.pos[Math.min(L.pos.length - 1, Math.floor((i + 0.5) * L.pos.length / nInv))], zz = p[1] + L.Lm / 2 + 3; P.caixa(6, 2.6, 2.4, p[0], 1.3, zz, K.pintado(0xe5e7eb)); for (let k = 0; k < 4; k++) P.caixa(0.6, 0.9, 0.05, p[0] - 2.1 + k * 1.4, 1.5, zz + 1.22, K.pintado(0x94a3b8)); P.caixa(2.2, 1.9, 1.6, p[0] + 4.4, 0.95, zz, K.pintado(0x64748b)); }   /* eletrocentros: inversores + transformador */
      patioSE(P, K, ...L.se);
      predioControle(P, K, L.W / 2 - 67, L.D / 2 - 18, 26, 14, 'CONTROLE — USINA SOLAR');
    },
    /** depois: mesas e postes como InstancedMesh (milhares de módulos em 2 chamadas de desenho) */
    depois(R, L) {
      const T = R.T, n = L.pos.length, cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#0f1f3d'; g.fillRect(0, 0, 64, 256); g.strokeStyle = '#7d93b8'; g.lineWidth = 1; for (let y = 0; y < 256; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 256); g.stroke();
      const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1, Math.max(1, L.Lm / 8));
      const mat = new T.MeshStandardMaterial({ map: tx, roughness: 0.25, metalness: 0.35, color: 0xffffff }), geo = new T.BoxGeometry(2.3, 0.05, L.Lm);
      const im = new T.InstancedMesh(geo, mat, n); im.userData.parte = 'mesas'; R.g.add(im);
      const nP = Math.max(2, Math.round(L.Lm / 8)), ip = new T.InstancedMesh(new T.BoxGeometry(0.15, 2.0, 0.15), R.K.metal(0x9aa0a6, 0.4), n * nP), m4 = new T.Matrix4();
      L.pos.forEach((p, i) => { for (let k = 0; k < nP; k++) { m4.makeTranslation(p[0], 1.0, p[1] - L.Lm / 2 + (k + 0.5) * L.Lm / nP); ip.setMatrixAt(i * nP + k, m4); } });
      im.frustumCulled = false; ip.frustumCulled = false; const q0 = new T.Matrix4(); L.pos.forEach((p, i) => { q0.makeTranslation(p[0], 2.1, p[1]); im.setMatrixAt(i, q0); });
      R.g.add(ip); R.mesas = im; R._pos = L.pos; R._ang = null;
    },
    gerar(c, amb) { return c.mw * amb.inten * 0.82; },
    Classe: class SolarArray extends PowerPlant {
      animar(dt, amb) {
        if (!this.mesas) return; this._t = (this._t || 0) - dt; if (this._t > 0) return; this._t = 1.0;
        const s = amb.sol, a = this.obj.angulo || 0;   /* Sol no referencial do objeto: inclinação leste-oeste (giro em torno de z local) */
        const dx = s.dir.x * Math.cos(a) + s.dir.z * Math.sin(a), dy = s.dir.y;
        const ang = s.elevacao > 2 && this.cfg.seguidor !== false ? cl(-Math.atan2(dx, Math.max(0.05, dy)), -0.96, 0.96) : 0;
        if (this._ang != null && Math.abs(ang - this._ang) < 0.005) return; this._ang = ang;
        const T = this.T, m4 = new T.Matrix4(), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), ang), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
        this._pos.forEach((p, i) => { v.set(p[0], 2.1, p[1]); m4.compose(v, q, sc); this.mesas.setMatrixAt(i, m4); });
        this.mesas.instanceMatrix.needsUpdate = true;
      }
    },
  };

  /* ═══════════════════════════════ 4. HELIOTÉRMICA (TORRE) ═══════════════════════════════ */
  const helio = {
    rotulo: 'Usina heliotérmica de torre (helióstatos, sal fundido)', cor: 0xf59e0b,
    icone: '<path d="M12 21V6"/><rect x="10.5" y="3" width="3" height="3"/><path d="M4 20l3-3M20 20l-3-3M6 14l2-1M18 14l-2-1"/>',
    padrao: { mw: 150, heliostatos: 1800, horas: 7, operarios: 3, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 5, max: 1000 }, { k: 'heliostatos', rot: 'Helióstatos', min: 50, max: 12000, int: true },
      { k: 'horas', rot: 'Armazenamento (horas a plena carga)', min: 0, max: 18 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) {
      const h = cl(90 + c.mw * 0.95, 60, 300), area = c.heliostatos * 100 / 0.22, Rc = Math.sqrt(area / Math.PI), Ri = h * 0.45, pos = [];
      let r = Ri, k = 0; while (pos.length < c.heliostatos) { const n = Math.floor(TAU * r / 13); for (let i = 0; i < n && pos.length < c.heliostatos; i++) { const a = i / n * TAU + (k % 2) * Math.PI / n; pos.push([Math.cos(a) * r, Math.sin(a) * r]); } r += 13 * (1 + r / (Rc * 3)); k++; }
      const Rm = r + 30, W = Rm * 2, D = Rm * 2 + 80, rota = [[0, Rm + 30, 0], [24, Rm + 22, 0], [-14, 18, 0], [16, -16, 0]];
      const se = [-60, Rm + 34, 1, 46, 30], zB = Rm + 34, predios = [{ id: 'bloco', tipo: 'salao', maq: 'st', x: 26, z: zB, w: 40, d: 20, h: 18, trens: [{ x: 26, z: zB, comp: 26 }] }, { id: 'controle', tipo: 'controle', x: -110, z: zB, w: 28, d: 16 }];
      return { W, D, H: h + 12, h, pos, Rm, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c, conc = K.pintado(0xd4d0c8);
      P.cil(7, 12, L.h, 0, L.h / 2, 0, conc, { seg: 24 });
      P.sub(0, L.h + 4, 0, { parte: 'receptor' }, (Q) => { Q.cil(6, 6, 14, 0, 0, 0, K.emissor(0xff7a1a, 1.2), { seg: 24 }); Q.cil(7.5, 7.5, 1.2, 0, 7.5, 0, conc, { seg: 24 }); });
      const zB = L.Rm + 34; [-26, -8].forEach((x, i) => P.cil(9, 9, 13, x, 6.5, zB, K.metal(i ? 0xc4c8cc : 0xa3a8ad, 0.35), { seg: 22 }));   /* tanques frio e quente */
      salao(P, K, 40, 18, 20, 26, zB, 0xe2ddd2, { nome: 'BLOCO DE POTÊNCIA' }); predioControle(P, K, -110, zB, 28, 16, 'CONTROLE — HELIOTÉRMICA');
      P.caixa(22, 2.2, 2.6, 26, 1.1, zB, K.pintado(0x8b8f94));   /* [378ª] base da turbina (o conjunto girante pairava) */
      P.sub(26, 3.0, zB, { parte: 'eixo:0' }, (Q) => Q.cilDeitado(1.0, 26, 'x', 0, 0, 0, K.pintado(0x1f4e79), { seg: 14 }));
      for (let i = 0; i < 6; i++) { P.caixa(9, 10, 9, 58 + (i % 3) * 10, 5, zB - 10 + Math.floor(i / 3) * 10, K.pintado(0xb8bdc2)); helice(P, K, 58 + (i % 3) * 10, 10, zB - 10 + Math.floor(i / 3) * 10, 8, 0.8, 4, i, true); }
      patioSE(P, K, ...L.se);
    },
    depois(R, L) {
      const T = R.T, n = L.pos.length, esp = new T.MeshStandardMaterial({ color: 0xcfe3f1, roughness: 0.08, metalness: 0.9, emissive: 0x16222d });
      const im = new T.InstancedMesh(new T.BoxGeometry(10, 0.15, 10), esp, n), ip = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 3.2, 6), R.K.metal(0x9aa0a6, 0.4), n), m4 = new T.Matrix4();
      L.pos.forEach((p, i) => { m4.makeTranslation(p[0], 1.6, p[1]); ip.setMatrixAt(i, m4); });
      im.frustumCulled = false; ip.frustumCulled = false; L.pos.forEach((p, i) => { m4.makeTranslation(p[0], 3.4, p[1]); im.setMatrixAt(i, m4); });
      R.g.add(im); R.g.add(ip); R.helio = im; R._pos = L.pos; R._h = L.h;
    },
    gerar(c, amb, est) {
      /* armazenamento: campo solar com múltiplo 2,2 carrega o sal; a turbina gera a plena carga enquanto há calor */
      const t = amb.tHoras, dt = est.t == null ? 0 : cl(t - est.t, 0, 2); est.t = t; const cap = c.horas * c.mw;
      const campo = c.mw * 2.2 * amb.inten; est.e = cl((est.e || 0) + (campo - c.mw) * dt, 0, cap);
      return campo >= c.mw || est.e > 0.01 ? c.mw : campo;
    },
    Classe: class SolarThermalPlant extends PowerPlant {
      animar(dt, amb, f) {
        const rec = this.partes.receptor && this.partes.receptor[0]; if (rec) rec.traverse((m) => { if (m.isMesh && m.material && m.material.emissive && m.material.emissiveIntensity != null && m.material.color.r > 0.9) m.material.emissiveIntensity = 0.3 + 2.4 * amb.inten; });
        this.girar('eixo', 'x', 3 * f, dt); this.girar('ventilador', 'y', 4 * f, dt);
        if (!this.helio) return; this._t = (this._t || 0) - dt; if (this._t > 0) return; this._t = 2.0;
        const T = this.T, a = this.obj.angulo || 0, s = amb.sol, sd = new T.Vector3(s.dir.x * Math.cos(a) + s.dir.z * Math.sin(a), s.dir.y, -s.dir.x * Math.sin(a) + s.dir.z * Math.cos(a)).normalize();
        const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), alvo = new T.Vector3(), nrm = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
        this._pos.forEach((p, i) => {
          v.set(p[0], 3.4, p[1]); alvo.set(-p[0], this._h + 4 - 3.4, -p[1]).normalize();
          if (s.elevacao > 1) nrm.copy(sd).add(alvo).normalize(); else nrm.set(0, 1, 0);   /* noite: espelhos deitados (posição de abrigo) */
          q.setFromUnitVectors(up, nrm); m4.compose(v, q, sc); this.helio.setMatrixAt(i, m4);
        });
        this.helio.instanceMatrix.needsUpdate = true;
      }
    },
  };

  /* ═══════════════════════════════ 5. TERMELÉTRICA A GÁS (CICLO COMBINADO) ═══════════════════════════════ */
  const gas = {
    rotulo: 'Termelétrica a gás natural (ciclo combinado)', cor: 0x64748b,
    icone: '<path d="M4 20V10h6v10M10 20V6h3v14M15 20v-8h5v8"/><path d="M11.5 4c0-1 1-1 1-2"/>',
    padrao: { mw: 800, turbinas: 2, despacho: 100, operarios: 4, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 20, max: 6000 }, { k: 'turbinas', rot: 'Turbinas a gás (1 TV a cada 2)', min: 1, max: 12, int: true },
      { k: 'despacho', rot: 'Despacho (% da capacidade)', min: 0, max: 100 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) {
      const n = c.turbinas, nTV = Math.ceil(n / 2), W = Math.max(180, n * 42 + 80), D = 240, xs = []; for (let i = 0; i < n; i++) xs.push(-W / 2 + 50 + i * 42);
      const vapor = xs.map((x) => [x, 62, 40, 3, 30]); for (let k = 0; k < Math.min(8, nTV * 4); k++) vapor.push([-W / 2 + 40 + k * 16, 16, -78, 6, 28]);
      const rota = [[W / 2 - 30, D / 2 - 20, 0]]; xs.slice(0, 4).forEach((x) => rota.push([x, -6, 0.2])); const se = [W / 2 - 50, 80, Math.min(4, n + nTV), 70, 40];
      const stx = []; for (let k = 0; k < nTV; k++) { const a = xs[2 * k], b = xs[2 * k + 1]; stx.push(b != null ? (a + b) / 2 : a + 21); }
      const predios = [{ id: 'turbinas', tipo: 'salao', maq: 'gt', x: 0, z: 0, w: W - 40, d: 34, h: 22, unid: xs.map((x) => ({ x, z: 0 })), st: stx.map((x) => ({ x, z: 0 })) }, { id: 'controle', tipo: 'controle', x: -W / 2 + 50, z: 95, w: 36, d: 18 }];
      return { W, D, H: 64, xs, nTV, vapor, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c, cin = K.pintado(0xb8bec4), escuro = K.pintado(0x4b5563);
      salao(P, K, L.W - 40, 22, 34, 0, 0, 0xe3e5e8, { nome: 'SALA DAS TURBINAS' });   /* sala das turbinas (TG + TV) */
      predioControle(P, K, -L.W / 2 + 50, 95, 36, 18, 'CENTRO DE CONTROLE'); estacionamento(P, K, -L.W / 2 + 50, 112, 34, 12);
      L.xs.forEach((x, i) => {
        P.caixa(4.4, 2.1, 13, x, 1.05, 0, K.pintado(0x8b8f94));
        P.sub(x, 4, 0, { parte: 'eixo:' + i }, (Q) => { Q.cilDeitado(2.2, 16, 'z', 0, 0, 0, K.pintado(0x1f4e79), { seg: 16 }); Q.caixa(0.4, 4.6, 0.4, 0, 0, 7, K.pintado(0xf59e0b)); });
        P.caixa(14, 30, 18, x, 15, 40, cin); P.caixa(14.5, 1, 18.5, x, 30.5, 40, escuro);   /* HRSG */
        P.cil(3.2, 3.6, 62, x, 31, 40 + 12, escuro, { seg: 18 });   /* chaminé */
      });
      for (let k = 0; k < Math.min(8, L.nTV * 4); k++) { const x = -L.W / 2 + 40 + k * 16; P.caixa(15, 12, 15, x, 6, -78, K.pintado(0xa8b0b8)); P.cil(6, 6.5, 4, x, 14, -78, K.pintado(0x9ca3af), { seg: 18, aberto: true }); helice(P, K, x, 12, -78, 11, 1.2, 5, k); }
      for (let i = 0; i < 3; i++) P.cil(1.2, 1.2, 60, -L.W / 2 + 20, 1.5 + i * 3, 70, K.pintado(0xfacc15), { rx: Math.PI / 2, seg: 10 }); for (let i = 0; i < 4; i++) { const zg = 43 + i * 18, xg = -L.W / 2 + 20, ac = K.metal(0x6b7280, 0.5); [-1.5, 1.5].forEach((dx) => P.caixa(0.35, 9.2, 0.35, xg + dx, 4.6, zg, ac)); [0.15, 3.15, 6.15].forEach((y) => P.caixa(3.3, 0.3, 0.35, xg, y, zg, ac)); }   /* gasoduto — [378ª] sobre 4 cavaletes */
      patioSE(P, K, ...L.se);
      P.caixa(12, 4, 8, L.W / 2 - 30, 2, L.D / 2 - 20, K.pintado(0xe5e7eb));
    },
    gerar(c) { return c.mw * c.despacho / 100; },
    Classe: class CombinedCyclePlant extends PowerPlant { animar(dt, amb, f) { this.girar('eixo', 'z', 6 * f, dt); this.girar('ventilador', 'y', 3 * Math.min(1, f + 0.2), dt); } },
  };

  /* ═══════════════════════════════ 6. TERMELÉTRICA A CARVÃO ═══════════════════════════════ */
  const carvao = {
    rotulo: 'Termelétrica a carvão (caldeira, chaminé, torres hiperbólicas)', cor: 0x374151,
    icone: '<path d="M3 20h18M5 20c1-6 1-9 0-13h5c-1 4-1 7 0 13M15 20V4h2v16"/>',
    padrao: { mw: 1000, unidades: 2, despacho: 100, operarios: 4, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 50, max: 6000 }, { k: 'unidades', rot: 'Unidades (caldeira + torre)', min: 1, max: 8, int: true },
      { k: 'despacho', rot: 'Despacho (%)', min: 0, max: 100 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) {
      const n = c.unidades, hT = cl(90 + c.mw / n * 0.1, 90, 180), rT = hT * 0.38, W = Math.max(320, n * (rT * 2.4 + 20) + 160), D = 420, xT = []; for (let i = 0; i < n; i++) xT.push(-W / 2 + 80 + rT + i * (rT * 2.4 + 20));
      const vapor = xT.map((x) => [x, hT, -110, rT * 0.55, hT * 0.9]); vapor.push([W / 2 - 90, 220, 40, 4, 40]);
      const rota = [[W / 2 - 30, D / 2 - 25, 0], [-40, 40, 0.2], [0, 40, 0.2], [40, 40, 0.2]];
      const se = [W / 2 - 60, 150, Math.min(6, n * 2), 90, 50], trens = []; for (let i = 0; i < n; i++) trens.push({ x: -60 + i * 46, z: 40, comp: 40 });
      const predios = [{ id: 'turbinas', tipo: 'salao', maq: 'st', x: -60 + (n - 1) * 23, z: 40, w: Math.max(90, n * 46), d: 34, h: 28, trens }, { id: 'controle', tipo: 'controle', x: -W / 2 + 60, z: 80, w: 34, d: 18 }];
      return { W, D, H: 220, n, hT, rT, xT, vapor, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c, conc = K.pintado(0xcbc7bf), aco = K.pintado(0x6b7280);
      L.xT.forEach((x) => torreHiperbolica(P, L.hT, L.rT, x, -110, conc));
      for (let i = 0; i < L.n; i++) P.caixa(40, 90, 40, -60 + i * 46, 45, 40 - 60, K.pintado(0xd1d5db));   /* caldeiras */
      salao(P, K, Math.max(90, L.n * 46), 28, 34, -60 + (L.n - 1) * 23, 40, 0xe4e1da, { nome: 'SALA DAS TURBINAS' }); predioControle(P, K, -L.W / 2 + 60, 80, 34, 18, 'CENTRO DE CONTROLE');
      for (let i = 0; i < L.n * 2; i++) P.caixa(15, 2.2, 4.4, -80 + i * 24, 1.1, 40, K.pintado(0x8b8f94));
      for (let i = 0; i < L.n * 2; i++) P.sub(-80 + i * 24, 4, 40, { parte: 'eixo:' + i }, (Q) => Q.cilDeitado(2.0, 18, 'x', 0, 0, 0, K.pintado(0x1f4e79), { seg: 14 }));
      P.cil(8, 11, 220, L.W / 2 - 90, 110, 40, conc, { seg: 22 }); for (let k = 0; k < 4; k++) P.cil(11.2 - k * 0.6, 11.2 - k * 0.6, 3, L.W / 2 - 90, 40 + k * 50, 40, K.pintado(0xdc2626), { seg: 22 });
      for (let k = 0; k < 4; k++) P.add(new c.T.ConeGeometry(28, 18, 16), K.pintado(0x1c1c1c), -L.W / 2 + 50 + k * 50, 9, 150);   /* pilhas de carvão */
      P.sub(0, 0, 0, { parte: 'esteira' }, (Q) => Q.tubo([[-L.W / 2 + 60, 2, 150], [-80, 28, 60], [-60, 60, 20]], 1.6, aco, { seg: 6 }));
      patioSE(P, K, ...L.se);
    },
    gerar(c) { return c.mw * c.despacho / 100; },
    Classe: class CoalPlant extends PowerPlant { animar(dt, amb, f) { this.girar('eixo', 'x', 5 * f, dt); } },
  };

  /* ═══════════════════════════════ 7. NUCLEAR ═══════════════════════════════ */
  const nuclear = {
    rotulo: 'Usina nuclear (PWR — contenção, turbinas, torres)', cor: 0xa855f7,
    icone: '<circle cx="12" cy="12" r="2"/><path d="M12 10a6 6 0 0 0-5-6M14 13a6 6 0 0 0 5 3M10 13a6 6 0 0 0 0 6"/>',
    padrao: { mw: 2700, reatores: 2, despacho: 100, operarios: 5, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 300, max: 12000 }, { k: 'reatores', rot: 'Reatores (unidades)', min: 1, max: 8, int: true },
      { k: 'despacho', rot: 'Potência do reator (%)', min: 0, max: 100 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) {
      const n = c.reatores, hT = 150, rT = 58, sp = 150, W = Math.max(340, n * sp + 120), D = 460, xs = []; for (let i = 0; i < n; i++) xs.push(-W / 2 + 90 + i * sp);
      const vapor = xs.map((x) => [x, hT, -130, rT * 0.55, 130]); const rota = [[W / 2 - 40, D / 2 - 30, 0]]; xs.forEach((x) => rota.push([x + 34, 60, 0.2]));
      const se = [W / 2 - 70, 160, Math.min(6, n * 2), 100, 56];
      const predios = [{ id: 'turbinas', tipo: 'salao', maq: 'st', x: xs[0] + 34 + (n - 1) * sp / 2, z: 60, w: n * sp - 30, d: 36, h: 30, trens: xs.map((x) => ({ x: x + 34, z: 60, comp: 40 })) }, { id: 'controle', tipo: 'controle', x: xs[0], z: 125, w: 40, d: 20 }].concat(xs.map((x, i) => ({ id: 'contencao:' + i, tipo: 'contencao', x, z: 0, r: 23, h: 45 })));
      return { W, D, H: 160, n, hT, rT, xs, sp, vapor, rota, se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c, conc = K.pintado(0xd8d4cc), dom = K.pintado(0xcfcac0); let contDS = null; void dom;
      L.xs.forEach((x) => {
        const ds = contDS || (contDS = [new c.T.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.85, side: c.T.DoubleSide }), new c.T.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.85, side: c.T.DoubleSide })]);
        P.cil(23, 23, 45, x, 22.5, 0, ds[0], { seg: 30, aberto: true }); P.esfera(23, x, 45, 0, ds[1], { seg: 30, segV: 12, thetaL: Math.PI / 2 });   /* contenção (parede dupla: aço + concreto) + cúpula — oca, com o reator dentro */
        P.caixa(4.2, 4.6, 3.2, x, 2.3, 23.4, K.pintado(0x64748b)); P.caixa(2.2, 2.6, 0.2, x, 1.3, 25.05, K.pintado(0x1f2937)); placa(P, K, 'ECLUSA DE PESSOAL', 4, 0.5, x, 4.0, 25.06, 0, '#111', '#facc15');   /* eclusa de acesso de pessoal */
        P.caixa(30, 24, 26, x + 40, 12, 0, K.pintado(0xe5e7eb));   /* prédio auxiliar */
        torreHiperbolica(P, L.hT, L.rT, x, -130, conc);
        P.caixa(34, 1.9, 5, x + 34, 0.95, 60, K.pintado(0x8b8f94));
        P.sub(x + 34, 4, 60, { parte: 'eixo:' + L.xs.indexOf(x) }, (Q) => Q.cilDeitado(2.4, 40, 'x', 0, 0, 0, K.pintado(0x1f4e79), { seg: 16 }));
      });
      salao(P, K, L.n * L.sp - 30, 30, 36, L.xs[0] + 34 + (L.n - 1) * L.sp / 2, 60, 0xe4e1da, { nome: 'PRÉDIO DAS TURBINAS' }); predioControle(P, K, L.xs[0], 125, 40, 20, 'SALA DE CONTROLE PRINCIPAL');
      patioSE(P, K, ...L.se);
      [[0, -L.D / 2 + 4, L.W - 8, 0.1], [0, L.D / 2 - 4, L.W - 8, 0.1], [-L.W / 2 + 4, 0, 0.1, L.D - 8], [L.W / 2 - 4, 0, 0.1, L.D - 8]].forEach(([x, z, w, d]) => P.caixa(w, 3, d, x, 1.5, z, K.metal(0x6b7280, 0.6)));
    },
    gerar(c) { return c.mw * c.despacho / 100; },
    Classe: class NuclearPlant extends PowerPlant { animar(dt, amb, f) { this.girar('eixo', 'x', 6 * f, dt); } },
  };

  /* ═══════════════════════════════ 8. BIOMASSA ═══════════════════════════════ */
  const biomassa = {
    rotulo: 'Termelétrica a biomassa (cogeração com bagaço de cana)', cor: 0x65a30d,
    icone: '<path d="M4 20c2-6 6-9 12-10M8 20c1-4 4-6 8-7"/><path d="M17 4v16"/>',
    padrao: { mw: 60, caldeiras: 2, safra: true, operarios: 3, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 5, max: 800 }, { k: 'caldeiras', rot: 'Caldeiras', min: 1, max: 8, int: true }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) { const n = c.caldeiras, W = Math.max(200, n * 36 + 140), D = 200, xs = []; for (let i = 0; i < n; i++) xs.push(-30 + i * 36); const se = [W / 2 - 40, 60, 1, 50, 32], predios = [{ id: 'turbinas', tipo: 'salao', maq: 'st', x: 20, z: 40, w: 50, d: 24, h: 16, trens: [{ x: 20, z: 40, comp: 24 }] }, { id: 'controle', tipo: 'controle', x: -W / 2 + 40, z: 72, w: 30, d: 16 }]; return { W, D, H: 62, xs, vapor: xs.map((x) => [x, 60, -10, 2.4, 26]), rota: [[W / 2 - 25, D / 2 - 18, 0], [-10, 40, 0.2], [20, 40, 0.2]], se, saida: saidaDe(se), predios }; },
    build(P, c, cfg, L) {
      const { K } = c; P.add(new c.T.SphereGeometry(40, 18, 10, 0, TAU, 0, Math.PI / 2).scale(1.6, 0.35, 0.8), K.pintado(0xc9a96b), -L.W / 2 + 70, 0, -40);   /* pilha de bagaço */
      L.xs.forEach((x) => { P.caixa(24, 40, 22, x, 20, -10, K.pintado(0xd6d3cc)); P.cil(2.4, 3.0, 60, x, 30, -24, K.pintado(0x57534e), { seg: 16 }); });
      P.sub(0, 0, 0, { parte: 'esteira' }, (Q) => Q.tubo([[-L.W / 2 + 90, 3, -40], [L.xs[0] - 20, 26, -12]], 1.2, K.pintado(0x6b7280), { seg: 6 }));
      salao(P, K, 50, 16, 24, 20, 40, 0xe6e2d8, { nome: 'CASA DE FORÇA' }); predioControle(P, K, -L.W / 2 + 40, 72, 30, 16, 'CONTROLE — COGERAÇÃO'); P.caixa(20, 1.9, 3, 20, 0.95, 40, K.pintado(0x8b8f94)); P.sub(20, 3, 40, { parte: 'eixo:0' }, (Q) => Q.cilDeitado(1.4, 24, 'x', 0, 0, 0, K.pintado(0x1f4e79), { seg: 12 }));
      patioSE(P, K, ...L.se);
    },
    gerar(c, amb) { const safra = amb.dia >= 91 && amb.dia <= 334; return c.mw * (c.safra === false || safra ? 0.92 : 0.12); },
    Classe: class BiomassPlant extends PowerPlant { animar(dt, amb, f) { this.girar('eixo', 'x', 5 * f, dt); } },
  };

  /* ═══════════════════════════════ 9. GEOTÉRMICA ═══════════════════════════════ */
  const geo = {
    rotulo: 'Usina geotérmica (poços, separadores, flash/binária)', cor: 0xb45309,
    icone: '<path d="M3 20h18M8 20v-6M16 20v-6M8 14h8"/><path d="M10 8c0-2 2-2 2-4M14 9c0-2 2-2 2-4"/>',
    padrao: { mw: 100, pocos: 12, ciclo: 'flash', operarios: 3, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 2, max: 1500 }, { k: 'pocos', rot: 'Poços de produção', min: 2, max: 60, int: true }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) {
      const n = c.pocos, Rr = 120 + n * 6, W = Rr * 2 + 60, D = Rr * 2 + 60, pos = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; pos.push([Math.cos(a) * Rr, Math.sin(a) * Rr]); }
      const vapor = c.ciclo === 'binario' ? [] : [[-30, 14, 40, 5, 26], [-14, 14, 40, 5, 26], [2, 14, 40, 5, 26]]; pos.slice(0, 3).forEach((p) => vapor.push([p[0], 3, p[1], 1.2, 10]));
      const se = [60, 40, 1, 44, 30], predios = [{ id: 'turbinas', tipo: 'salao', maq: 'st', x: 0, z: 0, w: 40, d: 22, h: 14, trens: [{ x: 0, z: 0, comp: 22 }] }, { id: 'controle', tipo: 'controle', x: -48, z: -42, w: 28, d: 14 }];
      return { W, D, H: 22, pos, Rr, vapor, rota: [[0, -40, 0], [20, 0, 0.2], [-20, 0, 0.2], [pos[0][0] * 0.6, pos[0][1] * 0.6, 0]], se, saida: saidaDe(se), predios };
    },
    build(P, c, cfg, L) {
      const { K } = c, tubo = K.metal(0xd1d5db, 0.35);
      L.pos.forEach(([x, z]) => {
        P.caixa(6, 0.4, 6, x, 0.2, z, K.pintado(0x9ca3af)); P.cil(0.4, 0.4, 3, x, 1.7, z, K.pintado(0xdc2626), { seg: 10 }); P.caixa(1.6, 0.5, 0.5, x, 2.6, z, K.pintado(0xdc2626));
        const mx = x * 0.5, mz = z * 0.5, nx = -z / Math.hypot(x, z) * 6, nz = x / Math.hypot(x, z) * 6;   /* tubulação com lira de dilatação no meio */
        P.tubo([[x, 2, z], [mx + (x - mx) * 0.1, 2, mz + (z - mz) * 0.1], [mx, 2, mz], [mx + nx, 2, mz + nz], [mx + nx * 0.4 - x * 0.04, 2, mz + nz * 0.4 - z * 0.04], [mx - x * 0.08, 2, mz - z * 0.08], [x * 0.12, 2, z * 0.12]], 0.4, tubo, { seg: 6 });
      });
      [-14, 6].forEach((x) => P.cil(2.2, 2.2, 10, x, 5, -14, K.metal(0xa3a8ad, 0.4), { seg: 14 }));   /* separadores */
      salao(P, K, 40, 14, 22, 0, 0, 0xe5e1d6, { nome: 'CASA DE FORÇA' }); predioControle(P, K, -48, -42, 28, 14, 'CONTROLE — GEOTÉRMICA'); P.caixa(18, 1.9, 3, 0, 0.95, 0, K.pintado(0x8b8f94)); P.sub(0, 3, 0, { parte: 'eixo:0' }, (Q) => Q.cilDeitado(1.4, 22, 'x', 0, 0, 0, K.pintado(0x1f4e79), { seg: 12 }));
      for (let k = 0; k < 3; k++) { P.caixa(14, 11, 14, -30 + k * 16, 5.5, 40, K.pintado(0xb8bdc2)); helice(P, K, -30 + k * 16, 11, 40, 11, 1.0, 4, k, true); }
      patioSE(P, K, ...L.se);
    },
    gerar(c) { return c.mw * 0.94; },
    Classe: class GeothermalPlant extends PowerPlant { animar(dt, amb, f) { this.girar('eixo', 'x', 5 * f, dt); this.girar('ventilador', 'y', 3 * f, dt); } },
  };

  /* ═══════════════════════════════ 10. MAREMOTRIZ ═══════════════════════════════ */
  const mare = {
    rotulo: 'Usina maremotriz (barragem de estuário, turbinas bulbo)', cor: 0x0891b2,
    icone: '<path d="M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 12h18v-3H3z"/>',
    padrao: { mw: 240, turbinas: 24, amplitude: 8, operarios: 3, ligada: true },
    campos: [{ k: 'mw', rot: 'Capacidade (MW)', min: 1, max: 3000 }, { k: 'turbinas', rot: 'Turbinas bulbo', min: 1, max: 80, int: true },
      { k: 'amplitude', rot: 'Amplitude da maré (m)', min: 1, max: 16 }, { k: 'operarios', rot: 'Robôs operários', min: 0, max: 12, int: true }],
    layout(c) { const n = c.turbinas, W = Math.max(260, n * 14 + 160), D = 360, se = [W / 2 - 35, 50, 2, 50, 30], xs = []; for (let i = 0; i < n; i++) xs.push(-n * 7 + 7 + i * 14); const predios = [{ id: 'galeria', tipo: 'galeria', x: 0, z: 0, w: W - 6, d: 20, h: 12.6, unid: xs.map((x) => ({ x, z: 0 })) }, { id: 'controle', tipo: 'controle', x: W / 2 - 35, z: 92, w: 30, d: 16 }]; return { W, D, H: 22, n, xs, rota: [[W / 2 - 40, 30, 0], [-40, 0, 14], [0, 0, 14], [40, 0, 14]], se, saida: saidaDe(se), predios }; },
    build(P, c, cfg, L) {
      const { T, K } = c, conc = K.pintado(0xb9b5ac);
      /* [232ª] barragem OCA: paredes de montante/jusante (3 m), laje de coroamento, piso da galeria das turbinas e porta na ombreira leste */
      [-11.5, 11.5].forEach((zz) => P.caixa(L.W, 14, 3, 0, 7, zz, conc)); P.caixa(L.W, 1.4, 26, 0, 13.3, 0, conc); P.caixa(L.W, 0.4, 20, 0, 0.2, 0, K.pintado(0x9ca3af));
      P.caixa(3, 14, 20, -L.W / 2 + 1.5, 7, 0, conc); paredeVaos(P, conc, 'z', -10, 10, L.W / 2 - 1.5, 0, 14, 3, [{ c: 0, w: 2.2, h: 2.8 }]); placa(P, K, 'GALERIA DAS TURBINAS', 6, 0.7, L.W / 2 + 0.02, 3.6, 0, Math.PI / 2);
      P.caixa(L.W, 0.6, 12, 0, 14.3, 0, K.pintado(0x4b5563));   /* estrada no coroamento */
      for (let i = 0; i < L.n; i++) { const x = -L.n * 7 + 7 + i * 14; P.caixa(5, 1.8, 8, x, 0.9, 0, K.pintado(0x8b8f94)); P.sub(x, 4, 0, { parte: 'rotor:' + i }, (Q) => { Q.cilDeitado(2.6, 10, 'z', 0, 0, 0, K.pintado(0x1f4e79), { seg: 14 }); for (let b = 0; b < 4; b++) Q.caixa(0.3, 5.6, 0.8, 0, 0, 5.4, K.pintado(0xf59e0b), { rz: b * Math.PI / 4 }); }); }
      const am = aguaPropria(T, K, 'mar', '#1b5f7a'), ae = aguaPropria(T, K, 'est', '#24708f');
      const wA = L.n * 14 + 30;   /* espelho d'água só no trecho das turbinas (as ombreiras são terra firme) */
      P.add(new T.PlaneGeometry(wA, L.D / 2 - 13).rotateX(-Math.PI / 2), am, 0, 6, -(L.D / 4 + 6.5), { solta: true, parte: 'agMar' });
      P.add(new T.PlaneGeometry(wA, L.D / 2 - 13).rotateX(-Math.PI / 2), ae, 0, 6, L.D / 4 + 6.5, { solta: true, parte: 'agEst' });
      patioSE(P, K, ...L.se);
      predioControle(P, K, L.W / 2 - 35, 92, 30, 16, 'CONTROLE — MAREMOTRIZ');
    },
    nivel(c, t) { return Math.sin(t / 12.42 * TAU) * c.amplitude / 2; },
    gerar(c, amb) { const dh = Math.abs(mare.nivel(c, amb.tHoras) - mare.nivel(c, amb.tHoras - 2.5)); return c.mw * cl((dh - 0.6) / (c.amplitude * 0.55), 0, 1); },
    Classe: class TidalPlant extends PowerPlant {
      animar(dt, amb, f) {
        const c = this.cfg, h = mare.nivel(c, amb.tHoras), h2 = mare.nivel(c, amb.tHoras - 2.5), s = Math.sign(h - h2) || 1;
        const am = this.partes.agMar && this.partes.agMar[0], ae = this.partes.agEst && this.partes.agEst[0];
        if (am) am.position.y = 6 + h; if (ae) ae.position.y = 6 + h2;
        this.girar('rotor', 'z', 4 * f * s, dt);
        if (am && am.material.map) am.material.map.offset.y += dt * 0.02 * s;
      }
    },
  };

  const TIPOS = { 'usina-hidreletrica': hidro, 'usina-eolica': eolica, 'usina-solar': solar, 'usina-heliotermica': helio, 'usina-gas': gas, 'usina-carvao': carvao, 'usina-nuclear': nuclear, 'usina-biomassa': biomassa, 'usina-geotermica': geo, 'usina-maremotriz': mare };

  /* ─────────────────────────── runtime (3D) ─────────────────────────── */
  const _rt = new Map();
  const _layouts = new WeakMap();
  function layoutDe(o) { const d = DEF[o.tipo]; const c = cfgDe(o), sig = JSON.stringify(c); let L = _layouts.get(o); if (!L || L.sig !== sig) { L = d.layout(c); L.sig = sig; _layouts.set(o, L); } return L; }
  function construir(P, c) {
    const d = DEF[c.obj.tipo], cfg = cfgDe(c.obj), L = d.layout(cfg); L.sig = JSON.stringify(cfg); _layouts.set(c.obj, L);
    d.build(P, c, cfg, L);
  }
  function depois(g, c) {
    const o = c.obj, d = DEF[o.tipo]; const ant = _rt.get(o.id); if (ant) { try { ant.descartar(); } catch (e) { /* ignora */ } _rt.delete(o.id); }
    if (c.wf) return; const L = _layouts.get(o) || layoutDe(o), R = new d.Classe(o, g, c);
    if (d.depois) d.depois(R, L);
    R.iniciar(L); R.raio = Math.hypot(L.W, L.D) / 2; _rt.set(o.id, R);
    if (o.tipo === 'usina-hidreletrica') setTimeout(() => { try { escavarPocos(o, L, c.engine); } catch (e) { console.warn('[Usinas] escavação', e); } }, 0);
  }
  /** [233ª] ESCAVAÇÃO dos poços das turbinas (window.Subsolo — o mesmo recurso das ferramentas ⛏️ Escavar/🟫 Aterrar): cada poço vira colunas
   *  de terra escavadas até 14 m (o vão quadrado do piso da casa de força inteiro). Assim o chão do mundo não tampa a turbina (inclusive com o
   *  chão "sólido"), dá para cair/descer no poço e as paredes de terra têm colisão. Mudou a usina (posição, nº/tamanho das unidades)? As
   *  células escavadas por ela antes são aterradas e as novas, escavadas (o que o usuário escavou à mão não é tocado). */
  function escavarPocos(o, L, eng) {
    const S = window.Subsolo, V = window.View3D, map = V && V._map; if (!S || !map || !eng) return;
    const mo = (map.objects || []).find((q) => q.id === o.id); if (!mo) return;
    const a = o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a), prof = 14;
    const sig = [o.x, o.y, a].map((v) => (+v || 0).toFixed(2)).join(',') + '|' + (L.unid || []).map((u) => [u.x, u.z, u.s].map((v) => v.toFixed(2)).join(',')).join(';') + '|' + prof;
    const reg = mo.escavacao; if (reg && reg.sig === sig) return;
    if (reg && reg.cel) reg.cel.forEach((k) => { const q = k.split(',').map(Number); S.aterrarCel(map, q[0], q[1], q[2]); });
    const t = S.tam(map), cel = [];
    (L.unid || []).forEach((u) => {
      const wx = o.x + u.x * ca - u.z * sa, wz = o.y + u.x * sa + u.z * ca, r = u.s * 1.45;
      for (let i = Math.floor((wx - r) / t); i <= Math.floor((wx + r) / t); i++) for (let k = Math.floor((wz - r) / t); k <= Math.floor((wz + r) / t); k++) {
        const cx = (i + 0.5) * t - o.x, cz = (k + 0.5) * t - o.y, lx = cx * ca + cz * sa, lz = -cx * sa + cz * ca; if (Math.abs(lx - u.x) > u.s || Math.abs(lz - u.z) > u.s) continue;
        for (let j = -1; j >= -prof; j--) if (S.escavarCel(map, i, j, k)) cel.push(i + ',' + j + ',' + k);
      }
    });
    mo.escavacao = { sig, cel }; if (o !== mo) o.escavacao = mo.escavacao;
    if (eng.mapData && eng.mapData !== map) eng.mapData.subsolo = map.subsolo;
    if (eng.rebuildSubsolo) eng.rebuildSubsolo(eng.mapData || map);
    clearTimeout(escavarPocos._t); escavarPocos._t = setTimeout(() => { try { DB.saveMap(map); } catch (e) { /* ignora */ } }, 800);
    if (window.MapView) MapView._redrawDirty = true;
  }
  function quadroUsinas(dt, view, eng) {
    if (!_rt.size || !eng) return; dt = Math.min(dt || 0.016, 0.1);
    const amb = ambiente(), cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null;
    _rt.forEach((R, id) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { try { R.descartar(); } catch (e) { /* ignora */ } _rt.delete(id); return; }
      const longe = !cp || Math.hypot(R.obj.x - cp.x, R.obj.y - cp.z) - R.raio > 700;
      try { R.quadro(dt, amb, longe); } catch (e) { if (!R._avisou) { R._avisou = true; console.warn('[Usinas] ' + R.obj.tipo, e); } }
    });
  }

  /* ─────────────────────────── painel ─────────────────────────── */
  function painel(obj) {
    const d = DEF[obj.tipo]; if (!d) return ''; const c = cfgDe(obj), mw = potenciaMW(obj), R = _rt.get(obj.id), L = layoutDe(obj);
    const campos = d.campos.map((f) => '<label class="map-panel-field"><span>' + esc(f.rot) + '</span><input type="number" data-usina-painel="' + f.k + '" value="' + (+c[f.k]).toFixed(f.int ? 0 : (c[f.k] % 1 ? 2 : 0)) + '" min="' + f.min + '" max="' + f.max + '" step="' + (f.int ? 1 : 'any') + '"></label>').join('');
    let extra = '';
    if (obj.tipo === 'usina-eolica') { const u = eolica.unidade(c); extra = 'Aerogerador de ' + u.mwU.toFixed(1) + ' MW · rotor de ' + u.Dr.toFixed(0) + ' m · cubo a ' + u.hub.toFixed(0) + ' m · vento agora ' + (ambiente().ventoMs * c.fatorVento).toFixed(1) + ' m/s'; }
    if (obj.tipo === 'usina-hidreletrica') { const q = hidro.qmax(c); extra = 'Vazão turbinável ' + q.toFixed(0) + ' m³/s (' + (q / c.unidades).toFixed(0) + ' m³/s por unidade de ' + (c.mw / c.unidades).toFixed(0) + ' MW) · P = ρ·g·Q·H·η'; }
    if (obj.tipo === 'usina-heliotermica') { const e = (R ? R.estado : obj._usinaEstado || {}).e || 0; extra = 'Torre de ' + L.h.toFixed(0) + ' m · armazenamento ' + e.toFixed(0) + ' / ' + (c.horas * c.mw).toFixed(0) + ' MWh'; }
    if (obj.tipo === 'usina-solar') extra = 'Mesas de ' + L.Lm.toFixed(0) + ' m (' + Math.round(c.mw * 1e6 / 550) + ' módulos de 550 W)';
    if (obj.tipo === 'usina-geotermica') extra = '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="usinaPainel-bin"' + (c.ciclo === 'binario' ? ' checked' : '') + ' style="width:auto"> <span>Ciclo binário (aerocondensador, sem pluma)</span></label>';
    if (obj.tipo === 'usina-hidreletrica') extra += '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="usinaPainel-saz"' + (c.sazonal !== false ? ' checked' : '') + ' style="width:auto"> <span>Sazonalidade (cheia dez–abr, seca jun–set)</span></label>';
    return '<div class="map-panel-section usinaPainel"><div class="map-panel-section-title">⚡ ' + esc(d.rotulo) + '</div>'
      + '<div style="font-size:12px;margin-bottom:4px">Gerando agora: <b>' + mw.toFixed(1) + ' MW</b> de ' + c.mw + ' MW (' + (c.mw ? Math.round(mw / c.mw * 100) : 0) + ' %)' + (R && R.crew ? ' · ' + R.crew.robos.length + ' robô(s) operário(s)' : '') + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + campos + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="usinaPainel-lig"' + (c.ligada !== false ? ' checked' : '') + ' style="width:auto"> <span>Usina em operação</span></label>'
      + (extra ? '<div style="font-size:11px;opacity:.85;margin:4px 0">' + extra + '</div>' : '')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" id="usinaPainel-ok">Aplicar</button>'
      + '<button type="button" class="btn btn-sm" id="usinaPainel-rede" title="Painel da rede elétrica (geração × consumo, apagão, caminho da energia)">⚡ Rede elétrica</button>'
      + '<button type="button" class="btn btn-sm" id="usinaPainel-linha" title="Cria as torres de alta tensão até a subestação mais próxima">🗼 Ligar à subestação</button></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:4px">Área ' + L.W.toFixed(0) + ' × ' + L.D.toFixed(0) + ' m (a caixa do objeto se ajusta ao aplicar).</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), d = DEF[obj.tipo];
    q('#usinaPainel-ok') && q('#usinaPainel-ok').addEventListener('click', () => {
      const c = Object.assign({}, obj.usina || {});
      panel.querySelectorAll('[data-usina-painel]').forEach((el) => { const v = parseFloat(el.value); if (Number.isFinite(v)) c[el.dataset.usinaPainel] = v; });
      const lg = q('#usinaPainel-lig'); if (lg) c.ligada = lg.checked; const bi = q('#usinaPainel-bin'); if (bi) c.ciclo = bi.checked ? 'binario' : 'flash'; const sz = q('#usinaPainel-saz'); if (sz) c.sazonal = sz.checked;
      const tmp = Object.assign({}, obj, { usina: c }), L = d.layout(cfgDe(tmp));
      salvar({ usina: c, largura: +L.W.toFixed(1), profundidade: +L.D.toFixed(1), altura: +L.H.toFixed(1) });
    });
    q('#usinaPainel-lig') && q('#usinaPainel-lig').addEventListener('change', () => { const c = Object.assign({}, obj.usina || {}, { ligada: q('#usinaPainel-lig').checked }); salvar({ usina: c }); });
    q('#usinaPainel-rede') && q('#usinaPainel-rede').addEventListener('click', () => { if (window.GlobalPowerGridEngine) GlobalPowerGridEngine.abrirPainel(); });
    q('#usinaPainel-linha') && q('#usinaPainel-linha').addEventListener('click', () => { if (window.Transmissao) Transmissao.ligarAutomatico(obj); });
  }

  /* ─────────────────────────── registro ─────────────────────────── */
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'energia')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'energia', label: 'Energia (usinas e rede elétrica)', cor: '#eab308', icone: '⚡' }); }
  garantirCategoria();
  /* [233ª] pós-layout: o prédio de controle ganha o nº de pavimentos e a altura (zona do interior / colisão) */
  function posLayout(L) { (L.predios || []).forEach((z) => { if (z.tipo === 'controle') { z.andares = andaresControle(z.w); z.h = z.andares * PE_CTRL + 0.4; } }); return L; }
  /** [233ª] Partes sólidas da usina (coordenadas locais) para window.Estruturas: paredes dos prédios (com os vãos de porta), coberturas,
   *  pavimentos, escadas, mezanino, mesas das turbinas, barragens, caldeiras, chaminés, torres, contenção… */
  function estruturasUsina(o) {
    const L = layoutDe(o), c = cfgDe(o), D = { paredes: [], blocos: [], lajes: [], rampas: [], cupulas: [], aneis: [], cilindros: [], raio: Math.hypot(L.W, L.D) / 2 + 20 };
    const B = (x, z, w, d, y1, y0) => D.blocos.push({ x, z, w, d, y0: y0 || 0, y1 }), CI = (x, z, r, y1, y0) => D.cilindros.push({ x, z, r, y0: y0 || 0, y1 });
    (L.predios || []).forEach((p) => {
      const xo = p.x - p.w / 2, xl = p.x + p.w / 2, zt = p.z - p.d / 2, zf = p.z + p.d / 2;
      if (p.tipo === 'salao') {
        const h = p.h, pw = Math.min(8, p.w * 0.3), pc = p.z + p.d * 0.25, yM = Math.min(7, h * 0.35);
        D.paredes.push([xo, zf, p.x - pw / 2, zf, 0, h, 0.4], [p.x + pw / 2, zf, xl, zf, 0, h, 0.4], [xo, zt, xl, zt, 0, h, 0.4], [xo, zt, xo, pc - 0.65, 0, h, 0.4], [xo, pc + 0.65, xo, zf, 0, h, 0.4], [xl, zt, xl, zf, 0, h, 0.4]);
        D.lajes.push({ x: p.x, z: p.z, w: p.w + 0.8, d: p.d + 0.8, y: h + 0.6 }, { x: p.x, z: zt + 1.0, w: p.w - 4, d: 1.6, y: yM + 0.06 });
        D.rampas.push({ x: xl - 3 - 2.3, z: zt + 2.4, w: 4.9, d: 1.0, y0: 0, y1: yM + 0.06, eixo: 'x', sobe: -1 });
        D.paredes.push([xo + 2, zt + 1.8, xl - 8.2, zt + 1.8, yM, yM + 1.1, 0.06], [xl - 6.6, zt + 1.8, xl - 2, zt + 1.8, yM, yM + 1.1, 0.06]);   /* guarda-corpo do mezanino (com a chegada da escada) */
        (p.unid || []).forEach((u) => { if (p.maq !== 'francis') return; const s2 = u.s + 0.1; D.paredes.push([u.x - s2, u.z - s2, u.x + s2, u.z - s2, 0, 1.3, 0.06], [u.x - s2, u.z + s2, u.x + s2, u.z + s2, 0, 1.3, 0.06], [u.x - s2, u.z - s2, u.x - s2, u.z + s2, 0, 1.3, 0.06], [u.x + s2, u.z - s2, u.x + s2, u.z + s2, 0, 1.3, 0.06]); });   /* guarda-corpos dos poços */
        if (p.maq === 'gt') { (p.unid || []).forEach((u) => B(u.x, u.z, 5.5, 34, 1.4)); (p.st || []).forEach((u) => B(u.x, u.z, 18, 6, 1.9)); }
        (p.trens || []).forEach((t) => B(t.x, t.z, (t.comp || 30) + 2, 6, 1.9));
      } else if (p.tipo === 'controle') {
        const nF = p.andares || 1, H = nF * PE_CTRL + 0.4;
        D.paredes.push([xo, zt, xl, zt, 0, H, 0.25], [xo, zf, xl, zf, 0, H, 0.25], [xo, zt, xo, p.z - 1.0, 0, H, 0.25], [xo, p.z + 1.0, xo, zf, 0, H, 0.25], [xl, zt, xl, p.z - 0.5, 0, H, 0.25], [xl, p.z + 0.5, xl, zf, 0, H, 0.25]);
        D.lajes.push({ x: p.x, z: p.z, w: p.w + 0.6, d: p.d + 0.6, y: H + 0.35 });
        const xe = xl - ESC_CTRL;
        for (let f = 1; f < nF; f++) { const y = f * PE_CTRL + 0.06; D.lajes.push({ x: (xo + xe) / 2, z: p.z, w: xe - xo, d: p.d, y }, { x: xe + ESC_CTRL / 2, z: zf - 0.75, w: ESC_CTRL, d: 1.5, y }, { x: xe + ESC_CTRL / 2, z: zt + 0.75, w: ESC_CTRL, d: 1.5, y }); }
        for (let f = 0; f < nF - 1; f++) D.rampas.push({ x: f % 2 === 0 ? xl - 3.2 : xl - 1.2, z: p.z, w: 1.4, d: p.d - 3.0, y0: f * PE_CTRL + 0.06, y1: (f + 1) * PE_CTRL + 0.06, eixo: 'z', sobe: f % 2 === 0 ? 1 : -1 });
      } else if (p.tipo === 'galeria') {
        B(0, -11.5, L.W, 3, 14); B(0, 11.5, L.W, 3, 14); B(-L.W / 2 + 1.5, 0, 3, 20, 14);
        D.paredes.push([L.W / 2 - 1.5, -10, L.W / 2 - 1.5, -1.1, 0, 14, 3], [L.W / 2 - 1.5, 1.1, L.W / 2 - 1.5, 10, 0, 14, 3]); D.lajes.push({ x: 0, z: 0, w: L.W, d: 26, y: 14.6 });
      } else if (p.tipo === 'contencao') { D.aneis.push({ x: p.x, z: p.z, r: p.r, t: 0.8, y0: 0, y1: p.h, vao: { a: Math.PI / 2, l: 2.4 } }); D.cupulas.push({ x: p.x, z: p.z, r: p.r, y0: p.h }); }
      else if (p.tipo === 'torre') {
        const u = p.u, ln = u.Dr * 0.09 + 6, hn = u.Dr * 0.03 + 2.4;
        D.aneis.push({ x: p.x, z: p.z, r: p.r, t: 0.3, y0: 1.2, y1: p.h, vao: { a: Math.PI / 2, l: 1.2 } }); CI(p.x, p.z, p.r + 4.5, 1.2);   /* fuste + fundação (piso interno a 1,2 m) */
        D.rampas.push({ x: p.x, z: p.z + p.r + 2.1, w: 1.2, d: 1.3, y0: 0, y1: 1.2, eixo: 'z', sobe: -1 });   /* degraus até a porta */
        CI(p.x, p.z, ln * 0.45, p.h + hn / 2, p.h - hn / 2);   /* nacele (dá para pousar em cima com o gancho) */
      }
    });
    const t = o.tipo;
    if (t === 'usina-hidreletrica') {
      const len = L.Lsp + L.Lph + 30, cx = L.xSp0 + len / 2, zUp = L.zDam - L.base / 2, zDn = L.zDam + L.base / 2;
      B(cx, zUp + 5, len, 10, L.Hd); D.rampas.push({ x: cx, z: (zUp + 10 + zDn) / 2, w: len, d: zDn - zUp - 10, y0: 0, y1: L.Hd, eixo: 'z', sobe: -1 });
      [-L.W / 2 + L.Lab / 2, L.W / 2 - L.Lab / 2].forEach((x) => { const b2 = L.Hd * 3.2 / 2; D.rampas.push({ x, z: L.zDam + 7 + (b2 - 7) / 2, w: L.Lab, d: b2 - 7, y0: 0, y1: L.Hd, eixo: 'z', sobe: -1 }, { x, z: L.zDam - 7 - (b2 - 7) / 2, w: L.Lab, d: b2 - 7, y0: 0, y1: L.Hd, eixo: 'z', sobe: 1 }); D.lajes.push({ x, z: L.zDam, w: L.Lab, d: 14, y: L.Hd }); });
      D.lajes.push({ x: 0, z: zUp + 5, w: L.W, d: 12, y: L.Hd + 1.2 }); B(L.xPh0 - 14, L.zPH + 18, 14, 10, 4);
    } else if (t === 'usina-gas') { L.xs.forEach((x) => { B(x, 40, 14, 18, 31); CI(x, 52, 3.6, 62); }); for (let k = 0; k < Math.min(8, L.nTV * 4); k++) B(-L.W / 2 + 40 + k * 16, -78, 15, 15, 12); B(L.W / 2 - 30, L.D / 2 - 20, 12, 8, 4); }
    else if (t === 'usina-carvao') { L.xT.forEach((x) => D.aneis.push({ x, z: -110, r: L.rT, t: 1.2, y0: 0, y1: 18 })); for (let i = 0; i < L.n; i++) B(-60 + i * 46, -20, 40, 40, 90); CI(L.W / 2 - 90, 40, 11, 220); }
    else if (t === 'usina-nuclear') { L.xs.forEach((x) => { B(x + 40, 0, 30, 26, 24); D.aneis.push({ x, z: -130, r: L.rT, t: 1.2, y0: 0, y1: 20 }); }); }
    else if (t === 'usina-biomassa') { L.xs.forEach((x) => { B(x, -10, 24, 22, 40); CI(x, -24, 3, 60); }); }
    else if (t === 'usina-geotermica') { [-14, 6].forEach((x) => CI(x, -14, 2.2, 10)); for (let k = 0; k < 3; k++) B(-30 + k * 16, 40, 14, 14, 11); }
    else if (t === 'usina-heliotermica') { const zB = L.Rm + 34; CI(0, 0, 12, L.h); D.lajes.push({ x: 0, z: 0, w: 15, d: 15, y: L.h + 11.6 }); [-26, -8].forEach((x) => CI(x, zB, 9, 13)); for (let i = 0; i < 6; i++) B(58 + (i % 3) * 10, zB - 10 + Math.floor(i / 3) * 10, 9, 9, 10); }
    return D;
  }
  if (window.Estruturas) Estruturas.registrar(/^usina-/, (o) => estruturasUsina(o));
  else document.addEventListener('DOMContentLoaded', () => { if (window.Estruturas) Estruturas.registrar(/^usina-/, (o) => estruturasUsina(o)); });

  Object.keys(TIPOS).forEach((tipo) => {
    const d = TIPOS[tipo]; DEF[tipo] = d; const lay0 = d.layout; d.layout = (c) => posLayout(lay0(c)); const L0 = d.layout(Object.assign({}, d.padrao));
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo: d.rotulo, categoria: 'energia', especial: true, perfil: { w: L0.W, d: L0.D, h: L0.H, y0: 0, color: d.cor }, icone: d.icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'energia');
    OD.registrar(tipo, { rotulo: d.rotulo, padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
      padrao: { rotulo: d.rotulo + ' — parâmetros no painel (capacidade, quantidades)', w: L0.W, d: L0.D, h: L0.H, build: construir, depois, colisores: () => [] },
    } });
  });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroUsinas);
  /* [232ª] usinas, torres, subestações e megatorre são vistas de longe: com qualquer uma delas no mapa a neblina e o plano de corte vão até a
     "distância das usinas" (PerformanceConfigManager.distanciaEnergia, 5 km) — antes o parque eólico ficava invisível (corte a ~96 m). */
  let _tDist = 0;
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => {
    _tDist -= dt || 0.016; if (_tDist > 0 || !eng || eng._rdCidade || !window.ODPredio) return; _tDist = 2;
    const m = eng.mapData || (window.View3D && View3D._map); if (m && (m.objects || []).some((o) => /^(usina-.*|torre-transmissao|subestacao|megatorre)$/.test(o.tipo || ''))) ODPredio.instalarDistanciaCidade(eng);
  });

  window.Usinas = { TIPOS, DEF, cfgDe, layoutDe, escavarPocos, estruturasUsina, andaresControle, potenciaMW, ambiente, runtimes: _rt, quadroUsinas, PowerPlant, PlantCrew, Vapor, ehUsina: (o) => !!(o && DEF[o.tipo]),
    /** ponto de saída de linha (mundo): { x, z, y } */
    saida(o) { const L = layoutDe(o), s = L.saida || [0, 0, 18], a = o.angulo || 0; return { x: o.x + s[0] * Math.cos(a) - s[1] * Math.sin(a), z: o.y + s[0] * Math.sin(a) + s[1] * Math.cos(a), y: (+o.elevacao || 0) + (s[2] || 18) }; },
    classes: Object.fromEntries(Object.keys(TIPOS).map((k) => [k, TIPOS[k].Classe])) };
  /* aliases do prompt-IA */
  window.HydroelectricPlant = hidro.Classe; window.WindFarm = eolica.Classe; window.SolarArray = solar.Classe; window.NuclearPlant = nuclear.Classe;
})();
