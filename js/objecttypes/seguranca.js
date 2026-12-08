/* js/objecttypes/seguranca.js — [162ª rodada, 05/10/2026] Objetos de Segurança Eletrônica (categoria "🛡️ Segurança Eletrônica").
 *
 * Pedidos (prompts 9 e 10): câmeras IP (CFTV), sensores de presença/abertura, sirene, central de alarme, catraca biométrica, leitor biométrico,
 * fechadura eletromagnética, servidor de autenticação, central de monitoramento (monitor da guarita) e a própria guarita. A lógica fica em
 * js/core/CameraEngine.js (câmeras, render targets, PTZ), js/core/SecurityManager.js (alarme, sensores, acesso) e js/core/GateManager.js (cancela).
 * Aqui: malhas 3D (com as partes que se mexem em grupos próprios: pan/tilt da câmera, tripé da catraca), LEDs e as portas RJ45/energia
 * (js/core/InfraRede.js) com dados de catálogos reais (ver assets/pesquisas/pesquisa-rodadas-161-171.md):
 *   câmera bullet 2 MP (2,8 mm, FOV 99°, PoE 802.3af 4 W) · speed dome PTZ 25× (4,8–120 mm, 18 W) · câmera LPR (FOV 101°→36°, < 12 W) ·
 *   sensor IVP pet (12 m, 90°) · central de alarme (24 zonas, bateria 7 Ah) · catraca pedestal (1076 × 232 × 719 mm, 8,7 W) · fechadura eletroímã (150 kgf, 12 V, 4,8 W, fail-safe).
 *
 * Runtime por objeto (engine._segRT: id → rt): { obj, tipo, grupo, pan, tilt, lente, led, leds:{}, tripe, tela:[planos], ... }
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos;
  const C = (cor) => cor;
  /** Fabrica de material: Lambert com cor; `brilho` = emissivo (LED). */
  function mats(T, wf, cw) { const mk = IT().mat(T, wf, cw); return { mk, led: (cor) => (wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x222222, emissive: cor, emissiveIntensity: 0 })) }; }
  const box = (T, m, w, h, d) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
  const cil = (T, m, r1, r2, h, s) => new T.Mesh(new T.CylinderGeometry(r1, r2, h, s || 16), m);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function rtDe(engine, obj, extra) { if (!engine._segRT) engine._segRT = new Map(); const rt = Object.assign({ obj, tipo: obj.tipo, leds: {} }, extra); engine._segRT.set(obj.id, rt); return rt; }

  // ───────────────────────── câmeras ─────────────────────────
  const CAMERAS = {
    cftv_bullet: { rotulo: 'Câmera IP bullet (VIPC 1230 B G2)', fov: 99, fovTele: 99, zoomMax: 1, watts: 4, y0: 2.6, tilt: 25, ptz: false, resolucao: '1920×1080', ir: 30 },
    cftv_dome: { rotulo: 'Câmera IP dome (VIPC 1230 D G2)', fov: 99, fovTele: 99, zoomMax: 1, watts: 4, y0: 2.72, tilt: 40, ptz: false, resolucao: '1920×1080', ir: 30 },
    cftv_ptz: { rotulo: 'Câmera IP speed dome PTZ 25× (DS-2DE4425IW-DE)', fov: 57.6, fovTele: 2.5, zoomMax: 25, watts: 18, y0: 2.7, tilt: 20, ptz: true, resolucao: '2560×1440', ir: 100 },
    cftv_lpr: { rotulo: 'Câmera LPR — leitura de placas (VIP 7208 LPR G2)', fov: 101, fovTele: 36, zoomMax: 3, watts: 12, y0: 2.2, tilt: 12, ptz: false, lpr: true, resolucao: '1920×1080', ir: 20 },
  };
  function construirCamera(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), spec = CAMERAS[obj.tipo], g = IT().grupo(engine, obj, baseY);
    const branco = mk(0xeef0f2), cinza = mk(0x3a3d42), vidro = wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x0b0d12, transparent: true, opacity: 0.85 });
    const pan = new T.Group(), tilt = new T.Group(), lente = new T.Object3D(); g.add(pan); pan.add(tilt);
    let h = 0.12;
    if (obj.tipo === 'cftv_bullet' || obj.tipo === 'cftv_lpr') {
      const L = obj.tipo === 'cftv_lpr' ? 0.26 : 0.19, R = obj.tipo === 'cftv_lpr' ? 0.045 : 0.036;
      g.add(at(box(T, branco, 0.08, 0.08, 0.012), 0, 0, -0.1));                      // base na parede
      { const haste = at(cil(T, branco, 0.012, 0.012, 0.09), 0, -0.02, -0.06); haste.rotation.x = Math.PI / 2; g.add(haste); }
      pan.position.set(0, 0, -0.03); tilt.position.set(0, 0, 0);
      const corpo = cil(T, branco, R, R, L, 18); corpo.rotation.x = Math.PI / 2; corpo.position.z = L / 2 - 0.03; tilt.add(corpo);
      tilt.add(at(box(T, branco, R * 2.3, 0.008, L + 0.03), 0, R + 0.006, L / 2 - 0.02));   // para-sol
      const vid = cil(T, vidro, R * 0.92, R * 0.92, 0.004, 18); vid.rotation.x = Math.PI / 2; vid.position.z = L - 0.028; tilt.add(vid);
      if (obj.tipo === 'cftv_lpr') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, ir = cil(T, mk(0x5a1515), 0.006, 0.006, 0.003, 8); ir.rotation.x = Math.PI / 2; ir.position.set(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, L - 0.026); tilt.add(ir); }
      lente.position.set(0, 0, L - 0.02); h = 0.1;
    } else if (obj.tipo === 'cftv_dome') {
      g.add(at(cil(T, branco, 0.055, 0.055, 0.02, 24), 0, 0.03, 0));              // base no teto
      const cup = new T.Mesh(new T.SphereGeometry(0.048, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vidro); cup.position.y = 0.022; g.add(cup);
      pan.position.y = 0.0; const olho = new T.Mesh(new T.SphereGeometry(0.022, 16, 10), cinza); tilt.add(olho); lente.position.set(0, 0, 0.024);
      h = 0.08;
    } else {   // PTZ: braço de parede + corpo giratório + esfera com a lente
      g.add(at(box(T, branco, 0.1, 0.16, 0.02), 0, 0.05, -0.2));
      const braco = box(T, branco, 0.06, 0.05, 0.2); braco.position.set(0, 0.11, -0.1); g.add(braco);
      pan.position.set(0, 0.06, 0);
      pan.add(at(cil(T, branco, 0.085, 0.085, 0.07, 28), 0, 0.03, 0));
      const esfera = new T.Mesh(new T.SphereGeometry(0.085, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vidro); esfera.position.y = -0.005; pan.add(esfera);
      tilt.position.y = -0.04; { const ob = cil(T, cinza, 0.028, 0.028, 0.06, 16); ob.rotation.x = Math.PI / 2; tilt.add(ob); } lente.position.set(0, 0, 0.04);
      h = 0.26;
    }
    tilt.add(lente);
    const ledM = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), led(0xff2020)); ledM.position.set(0.028, 0.02, obj.tipo === 'cftv_dome' ? 0.03 : 0.0); (obj.tipo === 'cftv_dome' ? g : tilt).add(ledM);
    const rt = rtDe(engine, obj, { classe: 'camera', grupo: g, pan, tilt, lente, led: ledM, spec });
    if (window.CameraEngine) CameraEngine.aplicarPose(rt, true);
    IT().pick(engine, obj, g, 0.2, h, 0.3, baseY + 0.02);
    return rt;
  }

  // ───────────────────────── sensores, sirene, central ─────────────────────────
  function construirSensorIVP(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0xf4f5f6), 0.065, 0.11, 0.045), 0, 0, -0.02));
    const jan = new T.Mesh(new T.SphereGeometry(0.03, 16, 8, 0, Math.PI, 0, Math.PI), mk(0xe8e2d6)); jan.rotation.x = -Math.PI / 2; jan.rotation.z = Math.PI; jan.scale.set(1, 0.6, 1); jan.position.set(0, -0.01, 0.004); g.add(jan);
    const l = new T.Mesh(new T.SphereGeometry(0.004, 8, 6), led(0xff2020)); l.position.set(0, 0.04, 0.004); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'sensor', grupo: g, led: l });
    IT().pick(engine, obj, g, 0.07, 0.12, 0.06, baseY); return rt;
  }
  function construirSensorMag(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY), b = mk(0xf4f5f6);
    g.add(at(box(T, b, 0.05, 0.012, 0.012), -0.03, 0, 0)); g.add(at(box(T, b, 0.03, 0.012, 0.012), 0.025, 0, 0));
    const l = new T.Mesh(new T.SphereGeometry(0.003, 6, 4), led(0xff2020)); l.position.set(-0.03, 0.007, 0); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'sensor', grupo: g, led: l });
    IT().pick(engine, obj, g, 0.09, 0.03, 0.03, baseY); return rt;
  }
  function construirSirene(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0x1f2226), 0.12, 0.12, 0.04), 0, 0, -0.02));
    const corneta = cil(T, mk(0xd21f1f), 0.05, 0.025, 0.07, 20); corneta.rotation.x = Math.PI / 2; corneta.position.z = 0.035; g.add(corneta);
    const l = new T.Mesh(new T.SphereGeometry(0.02, 12, 8), led(0xff1010)); l.position.set(0, 0.07, 0); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'sirene', grupo: g, led: l });
    IT().pick(engine, obj, g, 0.13, 0.16, 0.1, baseY); return rt;
  }
  function construirCentral(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0xeceef0), 0.3, 0.25, 0.08), 0, 0, 0));
    const tec = box(T, mk(0x2b2f36), 0.14, 0.09, 0.012); tec.position.set(0, 0.03, 0.045); g.add(tec);
    const leds = {}; [['armado', 0xff2a2a], ['pronto', 0x22c55e], ['rede', 0xf59e0b]].forEach(([k, c], i) => { const l = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), led(c)); l.position.set(-0.05 + i * 0.05, -0.05, 0.042); g.add(l); leds[k] = l; });
    const rt = rtDe(engine, obj, { classe: 'central', grupo: g, leds, led: leds.armado });
    IT().pick(engine, obj, g, 0.3, 0.25, 0.1, baseY); return rt;
  }

  // ───────────────────────── controle de acesso ─────────────────────────
  /** Catraca pedestal (1076 × 232 × 719 mm): corpo ao longo de z, tripé saindo para +x sobre a passagem. */
  function construirCatraca(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    const preto = mk(0x16181c), inox = mk(0xc9ced4), H = 1.076, W = 0.232, D = 0.719;
    g.add(at(box(T, preto, W, H * 0.86, D), 0, H * 0.43, 0));
    const tampo = box(T, preto, W + 0.02, 0.05, D + 0.02); tampo.position.set(0, H - 0.07, 0); tampo.rotation.z = -0.12; g.add(tampo);
    const visor = box(T, wf ? mk(0) : new T.MeshBasicMaterial({ color: 0x0f3b5a }), 0.12, 0.004, 0.12); visor.position.set(0.02, H - 0.04, 0.2); visor.rotation.z = -0.12; g.add(visor);
    const leitor = box(T, mk(0x2a3a4a), 0.08, 0.01, 0.1); leitor.position.set(0.02, H - 0.04, -0.15); leitor.rotation.z = -0.12; g.add(leitor);
    // cubo do tripé: eixo (x local do cubo) inclinado 45° para cima/fora, três braços de 0,5 m a 120° no plano perpendicular ao eixo
    const cubo = new T.Group(); cubo.position.set(W / 2 + 0.02, H * 0.8, 0); cubo.rotation.z = Math.PI / 4; g.add(cubo);
    const eixo = cil(T, inox, 0.055, 0.055, 0.09, 20); eixo.rotation.z = Math.PI / 2; eixo.position.x = 0.03; cubo.add(eixo);
    const tripe = new T.Group(); tripe.position.x = 0.07; cubo.add(tripe);
    for (let i = 0; i < 3; i++) { const s2 = new T.Group(); s2.rotation.x = i * Math.PI * 2 / 3; const braco = cil(T, inox, 0.016, 0.016, 0.5, 12); braco.position.y = 0.27; s2.add(braco); tripe.add(s2); }
    const leds = {}; [['ok', 0x22c55e], ['nok', 0xff2a2a]].forEach(([k, c], i) => { const l = new T.Mesh(new T.SphereGeometry(0.012, 10, 8), led(c)); l.position.set(W / 2 + 0.001, H * 0.7, 0.25 - i * 0.05); g.add(l); leds[k] = l; });
    const rt = rtDe(engine, obj, { classe: 'catraca', grupo: g, tripe, leds, led: leds.nok });
    IT().pick(engine, obj, g, W + 0.55, H, D, baseY + H / 2); return rt;
  }
  function construirLeitor(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0x1b1e23), 0.08, 0.14, 0.035), 0, 0, 0));
    g.add(at(box(T, wf ? mk(0) : new T.MeshBasicMaterial({ color: 0x113355 }), 0.06, 0.045, 0.002), 0, 0.035, 0.0185));
    g.add(at(box(T, mk(0x5b6470), 0.03, 0.035, 0.004), 0, -0.035, 0.018));
    const leds = {}; [['ok', 0x22c55e], ['nok', 0xff2a2a]].forEach(([k, c], i) => { const l = new T.Mesh(new T.SphereGeometry(0.004, 8, 6), led(c)); l.position.set(-0.012 + i * 0.024, 0.0, 0.019); g.add(l); leds[k] = l; });
    const rt = rtDe(engine, obj, { classe: 'leitor', grupo: g, leds, led: leds.nok });
    IT().pick(engine, obj, g, 0.08, 0.14, 0.04, baseY); return rt;
  }
  function construirFechadura(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0xb9bec5), 0.145, 0.028, 0.047), 0, 0, 0));
    g.add(at(box(T, mk(0x8f959c), 0.13, 0.012, 0.035), 0, -0.022, 0.0));
    const l = new T.Mesh(new T.SphereGeometry(0.003, 6, 4), led(0x22c55e)); l.position.set(0.06, 0.0, 0.024); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'fechadura', grupo: g, led: l });
    IT().pick(engine, obj, g, 0.15, 0.05, 0.05, baseY); return rt;
  }
  function construirServidor(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    g.add(at(box(T, mk(0x202328), 0.2, 0.45, 0.5), 0, 0.225, 0));
    for (let i = 0; i < 6; i++) g.add(at(box(T, mk(0x2e3238), 0.16, 0.012, 0.004), 0, 0.12 + i * 0.03, 0.251));
    const l = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), led(0x3b82f6)); l.position.set(0.06, 0.41, 0.252); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'servidor', grupo: g, led: l });
    IT().pick(engine, obj, g, 0.2, 0.45, 0.5, baseY + 0.225); return rt;
  }
  /** Central de monitoramento: monitor 43″ (0,952 × 0,535 m de tela) com NVR — a tela é um mosaico de planos, um por câmera (texturas vivas). */
  function construirMonitorCFTV(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk, led } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY), Wt = 0.952, Ht = 0.535;
    g.add(at(box(T, mk(0x111214), Wt + 0.03, Ht + 0.03, 0.06), 0, 0, -0.01));
    const tela = new T.Group(); tela.position.z = 0.021; g.add(tela);
    const fundo = new T.Mesh(new T.PlaneGeometry(Wt, Ht), wf ? mk(0) : new T.MeshBasicMaterial({ color: 0x050607 })); fundo.userData.segParte = 'tela'; tela.add(fundo);
    const l = new T.Mesh(new T.SphereGeometry(0.004, 8, 6), led(0x3b82f6)); l.position.set(Wt / 2 - 0.02, -Ht / 2 - 0.008, 0.021); g.add(l);
    const rt = rtDe(engine, obj, { classe: 'monitor', grupo: g, tela, telaW: Wt, telaH: Ht, quadros: [], led: l });
    IT().pick(engine, obj, g, Wt + 0.03, Ht + 0.03, 0.08, baseY);
    if (window.CameraEngine) CameraEngine.montarMosaico(rt);
    return rt;
  }
  /** Guarita pré-fabricada 2,0 × 2,0 m (vidro em três lados, porta na traseira, laje). */
  function construirGuarita(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, { mk } = mats(T, wf, cw), g = IT().grupo(engine, obj, baseY), L = 2.0, H = 2.6, e = 0.08;
    const par = mk(0xd9dde2), vid = wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x9fc8e8, transparent: true, opacity: 0.32, depthWrite: false });
    // mureta (1,0 m) + vidro (1,0–2,2 m) + verga nas laterais e frente; traseira com porta de 0,8 m
    [[0, L / 2, L, 0], [L / 2, 0, L, Math.PI / 2], [-L / 2, 0, L, Math.PI / 2]].forEach(([x, z, c, r]) => {
      const m = box(T, par, c, 1.0, e); m.position.set(x, 0.5, z); m.rotation.y = r; g.add(m);
      const v = box(T, vid, c - 0.1, 1.2, 0.012); v.position.set(x, 1.6, z); v.rotation.y = r; g.add(v);
      const vg = box(T, par, c, 0.4, e); vg.position.set(x, 2.4, z); vg.rotation.y = r; g.add(vg);
    });
    const a = box(T, par, L / 2 - 0.4, H, e); a.position.set(-L / 4 - 0.2, H / 2, -L / 2); g.add(a);
    const b = box(T, par, L / 2 - 0.4, H, e); b.position.set(L / 4 + 0.2, H / 2, -L / 2); g.add(b);
    g.add(at(box(T, par, 0.8, 0.5, e), 0, H - 0.25, -L / 2));
    g.add(at(box(T, mk(0x8c939c), L + 0.3, 0.12, L + 0.3), 0, H + 0.06, 0));
    g.add(at(box(T, mk(0x9a8f80), L - 0.1, 0.03, L - 0.1), 0, 0.015, 0));
    const rt = rtDe(engine, obj, { classe: 'guarita', grupo: g });
    IT().pick(engine, obj, g, L, H, L, baseY + H / 2); return rt;
  }

  // ───────────────────────── registro ─────────────────────────
  const ICONES = {
    camera: '<rect x="2" y="8" width="14" height="7" rx="2"/><path d="M16 10l5-2v8l-5-2M6 15v4h4"/>',
    dome: '<path d="M4 9h16M6 9a6 6 0 0 0 12 0"/><circle cx="12" cy="12" r="1.5"/>',
    ptz: '<path d="M8 4h8v3H8zM12 7v2"/><circle cx="12" cy="15" r="6"/><circle cx="12" cy="16" r="2"/>',
    lpr: '<rect x="2" y="7" width="14" height="7" rx="2"/><rect x="12" y="16" width="10" height="5" rx="1"/><path d="M16 9l5-2v6"/>',
    ivp: '<rect x="8" y="3" width="8" height="12" rx="2"/><path d="M5 18l7-4 7 4M3 21l9-5 9 5"/>',
    mag: '<rect x="3" y="10" width="8" height="4"/><rect x="13" y="10" width="8" height="4"/>',
    sirene: '<path d="M7 18V12a5 5 0 0 1 10 0v6M5 18h14M12 3v2M4 7l2 1M20 7l-2 1"/>',
    central: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h2M12 13h2M16 13h0M8 16h2M12 16h2"/>',
    catraca: '<path d="M8 21V5h4v16M12 9l7-3M12 9l7 4M12 9l-1 7"/>',
    leitor: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10 13a2 2 0 0 1 4 0v3M12 13v4"/>',
    fechadura: '<rect x="3" y="9" width="18" height="6" rx="1"/><path d="M6 15v2h12v-2"/>',
    servidor: '<rect x="6" y="2" width="12" height="20" rx="1"/><path d="M9 6h6M9 9h6M9 12h6M15 18h0"/>',
    monitor: '<rect x="2" y="4" width="20" height="13" rx="1"/><path d="M12 4v13M2 10h20M9 21h6"/>',
    guarita: '<path d="M3 21V9l9-5 9 5v12M7 12h4v4H7zM14 12h3v9"/>',
  };
  const R = (tipo, def) => IT().registrar(tipo, Object.assign({ categoria: 'seguranca' }, def));
  Object.keys(CAMERAS).forEach((k) => {
    const s = CAMERAS[k];
    R(k, { rotulo: s.rotulo.split(' (')[0], perfil: { w: 0.2, d: 0.3, h: 0.15, y0: s.y0, color: 0xeef0f2 }, icone: ICONES[k === 'cftv_dome' ? 'dome' : k === 'cftv_ptz' ? 'ptz' : k === 'cftv_lpr' ? 'lpr' : 'camera'], build: construirCamera });
    InfraRede.registrar(k, { rotulo: s.rotulo, alimentacao: 'poe', watts: s.watts, ipBase: 201, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 PoE (cabo da câmera)', local: k === 'cftv_dome' ? [0.04, 0.03, 0] : [0, -0.04, -0.1], normal: [0, -1, 0] }] });
  });
  R('sensor_ivp', { rotulo: 'Sensor de presença IVP (12 m, 90°)', perfil: { w: 0.07, d: 0.06, h: 0.12, y0: 2.2, color: 0xf4f5f6 }, icone: ICONES.ivp, build: construirSensorIVP });
  R('sensor_magnetico', { rotulo: 'Sensor magnético de abertura (porta/janela)', perfil: { w: 0.09, d: 0.03, h: 0.03, y0: 2.0, color: 0xf4f5f6 }, icone: ICONES.mag, build: construirSensorMag });
  R('sirene', { rotulo: 'Sirene 12 V (120 dB)', perfil: { w: 0.13, d: 0.1, h: 0.16, y0: 2.4, color: 0xd21f1f }, icone: ICONES.sirene, build: construirSirene });
  R('alarme_central', { rotulo: 'Central de alarme (AMT 2018 E)', perfil: { w: 0.3, d: 0.1, h: 0.25, y0: 1.5, color: 0xeceef0 }, icone: ICONES.central, build: construirCentral });
  InfraRede.registrar('alarme_central', { rotulo: 'Central de alarme AMT 2018 E', alimentacao: 'ac', bateria: true, watts: 10, ipBase: 240, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Ethernet da central', local: [0.1, -0.12, 0.0], normal: [0, -1, 0] }] });
  R('catraca', { rotulo: 'Catraca biométrica (pedestal, tripé)', perfil: { w: 0.8, d: 0.72, h: 1.08, y0: 0, color: 0x16181c }, icone: ICONES.catraca, build: construirCatraca });
  InfraRede.registrar('catraca', { rotulo: 'Catraca pedestal (tipo balcão)', alimentacao: 'ac', watts: 8.7, ipBase: 230, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'TCP/IP 10/100 da catraca', local: [-0.116, 0.1, -0.3], normal: [-1, 0, 0] }] });
  R('leitor_biometrico', { rotulo: 'Leitor biométrico / cartão (parede)', perfil: { w: 0.08, d: 0.04, h: 0.14, y0: 1.3, color: 0x1b1e23 }, icone: ICONES.leitor, build: construirLeitor });
  InfraRede.registrar('leitor_biometrico', { rotulo: 'Controlador de acesso biométrico', alimentacao: 'poe', watts: 3, ipBase: 235, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 PoE do leitor', local: [0, -0.07, -0.015], normal: [0, -1, 0] }] });
  R('fechadura_eletroima', { rotulo: 'Fechadura eletroímã 150 kgf (fail-safe)', perfil: { w: 0.15, d: 0.05, h: 0.05, y0: 2.05, color: 0xb9bec5 }, icone: ICONES.fechadura, build: construirFechadura });
  R('servidor_autenticacao', { rotulo: 'Servidor de autenticação (controle de acesso)', perfil: { w: 0.2, d: 0.5, h: 0.45, y0: 0, color: 0x202328 }, icone: ICONES.servidor, build: construirServidor });
  InfraRede.registrar('servidor_autenticacao', { rotulo: 'Servidor de autenticação', alimentacao: 'ac', watts: 120, ipBase: 10, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 (1 GbE)', local: [0.05, 0.35, -0.25], normal: [0, 0, -1] }, { id: 'ac', tipo: 'ac', rotulo: 'Fonte (IEC C14)', local: [-0.05, 0.08, -0.25], normal: [0, 0, -1] }] });
  R('monitor_cftv', { rotulo: 'Central de monitoramento (NVR + monitor 43″)', perfil: { w: 0.98, d: 0.08, h: 0.57, y0: 1.5, color: 0x111214 }, icone: ICONES.monitor, build: construirMonitorCFTV });
  InfraRede.registrar('monitor_cftv', { rotulo: 'NVR + monitor 43″', alimentacao: 'ac', watts: 95, ipBase: 5, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 do NVR', local: [0.3, -0.25, -0.04], normal: [0, -1, 0] }, { id: 'ac', tipo: 'ac', rotulo: 'Fonte do NVR/monitor', local: [-0.3, -0.25, -0.04], normal: [0, -1, 0] }] });
  R('guarita', { rotulo: 'Guarita pré-fabricada 2 × 2 m', categoria: 'seguranca', perfil: { w: 2, d: 2, h: 2.7, y0: 0, color: 0xd9dde2 }, icone: ICONES.guarita, build: construirGuarita });

  // ─────────────── painéis e cliques ───────────────
  const reabrir = (obj, ctx) => { const at = (ctx && ctx._map && (ctx._map.objects || []).find((x) => x.id === obj.id)) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(at); };
  const monitorDoMapa = () => { const m = IT().mapaAtivo(); const o = m && (m.objects || []).find((x) => x.tipo === 'monitor_cftv'); return o ? o.id : null; };
  function painel(tipo, extraHtml, extraWire) {
    const def = window.ObjectTypes && ObjectTypes.get(tipo); if (!def) return;
    def.panelHtml = (obj, ctx) => (extraHtml ? extraHtml(obj, ctx) : '') + (InfraRede.def(obj) ? InfraRede.painelHtml(obj) : '');
    def.wirePanel = (panel, obj, ctx) => { if (extraWire) extraWire(panel, obj, ctx); if (InfraRede.def(obj)) InfraRede.ligarPainel(panel, obj, ctx); };
  }
  Object.keys(CAMERAS).forEach((k) => painel(k, (obj) => { const s = CAMERAS[k], d = window.CameraEngine ? CameraEngine.dados(obj) : {}; return `<div class="map-panel-section"><div class="map-panel-section-title">📹 Câmera</div><div class="map-panel-field" style="font-size:12px"><span>Modelo</span><span>${InfraUI.esc(s.rotulo)}</span></div><div class="map-panel-field" style="font-size:12px"><span>Ótica</span><span>FOV ${s.fovTele !== s.fov ? s.fov + '°→' + s.fovTele + '°' : s.fov + '°'} · ${s.resolucao} · IR ${s.ir} m</span></div><label class="map-panel-field"><span>Pan (°)</span><input type="number" id="cam-pan" step="5" value="${Math.round(d.pan || 0)}"></label><label class="map-panel-field"><span>Tilt (°)</span><input type="number" id="cam-tilt" step="5" value="${Math.round(d.tilt || 0)}"></label>${s.ptz ? `<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="cam-ronda" style="width:auto"${d.ronda && d.ronda.ativa ? ' checked' : ''}><span>Ronda (vai e volta)</span></label><label class="map-panel-field"><span>Amplitude ± (°)</span><input type="number" id="cam-ronda-a" min="5" max="170" step="5" value="${Math.round((d.ronda && d.ronda.amplitude) || 60)}"></label><label class="map-panel-field"><span>Período (s)</span><input type="number" id="cam-ronda-p" min="4" max="600" step="1" value="${Math.round((d.ronda && d.ronda.periodo) || 20)}"></label>` : ''}<button type="button" class="btn sm secondary" id="cam-cftv">📹 Abrir Central CFTV</button></div>`; },
    (panel, obj) => { const q = (x) => panel.querySelector(x); q('#cam-pan')?.addEventListener('change', (e) => CameraEngine.ptz(obj.id, { preset: { pan: +e.target.value || 0 } })); q('#cam-tilt')?.addEventListener('change', (e) => CameraEngine.ptz(obj.id, { preset: { tilt: +e.target.value || 0 } })); q('#cam-cftv')?.addEventListener('click', () => window.CFTVApp && CFTVApp.abrirPainel(monitorDoMapa(), 'mosaico'));
      /* [213ª] ronda da speed dome */
      const ronda = () => CameraEngine.gravarConfig(obj.id, { ronda: { ativa: !!(q('#cam-ronda') && q('#cam-ronda').checked), amplitude: +(q('#cam-ronda-a') || {}).value || 60, periodo: +(q('#cam-ronda-p') || {}).value || 20 } });
      ['#cam-ronda', '#cam-ronda-a', '#cam-ronda-p'].forEach((k) => q(k)?.addEventListener('change', ronda)); }));
  const blocoAlarme = (obj) => { const SM = window.SecurityManager; const est = SM ? SM.ROT[SM.estado()] : '—'; return `<div class="map-panel-section"><div class="map-panel-section-title">🚨 Alarme</div><div class="map-panel-field"><span>Estado da central</span><b>${InfraUI.esc(est)}</b></div><button type="button" class="btn sm secondary" id="seg-alarme">🚨 Abrir painel de alarme</button></div>`; };
  const wireAlarme = (panel) => panel.querySelector('#seg-alarme')?.addEventListener('click', () => window.CFTVApp && CFTVApp.abrirPainel(monitorDoMapa(), 'alarme'));
  ['sensor_ivp', 'sensor_magnetico', 'sirene', 'alarme_central'].forEach((k) => painel(k, blocoAlarme, wireAlarme));
  const blocoAcesso = (obj) => `<div class="map-panel-section"><div class="map-panel-section-title">🪪 Controle de acesso</div>${obj.tipo === 'catraca' ? `<label class="map-panel-field" title="Na falta de energia: 'trava' = falha fechada (pedido); 'libera' = braço livre (rota de fuga)"><span>Sem energia</span><select id="cat-falha"><option value="fechada"${((obj.acesso || {}).falha || 'fechada') === 'fechada' ? ' selected' : ''}>trava (falha fechada)</option><option value="liberada"${(obj.acesso || {}).falha === 'liberada' ? ' selected' : ''}>libera o giro</option></select></label>` : ''}<button type="button" class="btn sm" id="seg-acesso">🪪 Simular crachá / biometria</button></div>`;
  const wireAcesso = (panel, obj, ctx) => { panel.querySelector('#seg-acesso')?.addEventListener('click', () => window.CFTVApp && CFTVApp.abrirPainel(monitorDoMapa(), 'acesso')); panel.querySelector('#cat-falha')?.addEventListener('change', (e) => { IT().gravar(obj.id, 'acesso', { falha: e.target.value }, { refazer: false }); reabrir(obj, ctx); }); };
  ['catraca', 'leitor_biometrico', 'fechadura_eletroima', 'servidor_autenticacao'].forEach((k) => painel(k, blocoAcesso, wireAcesso));
  painel('monitor_cftv', () => `<div class="map-panel-section"><div class="map-panel-section-title">📹 Central de monitoramento</div><label class="map-panel-field"><span>Mosaico</span><select id="mon-lay">${[['auto', 'Automático'], [1, '1 câmera'], [4, '2 × 2'], [9, '3 × 3']].map(([v, r]) => `<option value="${v}">${r}</option>`).join('')}</select></label><button type="button" class="btn sm" id="mon-abrir">📹 Abrir o software (Central CFTV)</button></div>`,
    (panel, obj) => { const sel = panel.querySelector('#mon-lay'); if (sel) { sel.value = String((obj.cftvMon || {}).layout || 'auto'); sel.onchange = () => IT().gravar(obj.id, 'cftvMon', { layout: sel.value === 'auto' ? 'auto' : +sel.value, pagina: 0 }, { refazer: false }); } panel.querySelector('#mon-abrir')?.addEventListener('click', () => window.CFTVApp && CFTVApp.abrirPainel(obj.id)); });
  // clique no 3D: central de alarme → painel de alarme; catraca/leitor → simular passagem (abre a aba de acesso)
  ['alarme_central', 'catraca', 'leitor_biometrico'].forEach((k) => { const d = window.ObjectTypes && ObjectTypes.get(k); if (d) d.clique3D = () => { if (window.CFTVApp) CFTVApp.abrirPainel(monitorDoMapa(), k === 'alarme_central' ? 'alarme' : 'acesso'); return true; }; });

  window.SegurancaMalhas = { CAMERAS, rtDe };
})();
