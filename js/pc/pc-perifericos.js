/* js/pc/pc-perifericos.js — [155ª rodada, 05/10/2026] Periféricos do simulador de PC (window.PCPerifericos).
 *
 * Pedido: "Coloque teclado, mouse, caixa de som, cabo de rede no pc. Refaça-os para que se adequem a nova versão do projeto, podendo ligá-los
 * com as animações" + prompt 5_pc.txt ("Teclado, Mouse, Caixa de Som, Pendrive e Impressora com estados lógicos e físicos independentes [...]
 * Pendrive adiciona uma unidade de disco no sistema [...] o áudio e a digitação só respondem se as Caixas de Som e o Teclado estiverem com os cabos
 * fisicamente íntegros no 3D").
 *   - Teclado ABNT2 USB e mouse óptico USB: cabo preso ao periférico (só a ponta do PC tem o plugue);
 *   - Caixas de som 2.0: alimentação USB + áudio P2 (verde, saída de linha) — som só com os DOIS ligados;
 *   - Pendrive: espeta direto na porta USB (clique no pendrive ou no painel); vira a unidade "E:" / "/media/usb" no sistema (arquivos em obj.pc.arquivos).
 */
(function () {
  'use strict';
  /* [378ª] cabo que faz parte do aparelho: respeita o desenho simples dos cabos (js/cabos-simples-378.js) */
  const tuboCabo378 = (T, curva, seg, r, lados) => (window.Cabos378 ? Cabos378.tubo(T, curva, seg, r, lados) : new T.TubeGeometry(curva, seg, r, lados, false));
  const S = () => window.PCSim;
  const mkF = (T, wf, cw) => (cor, ex) => { if (wf) return new T.MeshBasicMaterial({ color: cw, wireframe: true }); const e = Object.assign({ color: cor }, ex || {}); return new T.MeshLambertMaterial(e); };
  const cx = (T, mk, w, h, d, cor, ex) => new T.Mesh(new T.BoxGeometry(w, h, d), mk(cor, ex));
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

  let _texTec = null;
  function texTeclado(T) {
    if (_texTec) return _texTec;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320; const c = cv.getContext('2d');
    c.fillStyle = '#16181c'; c.fillRect(0, 0, 1024, 320);
    const tecla = (x, y, w, h, t) => { c.fillStyle = '#2a2d33'; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.fillStyle = '#3a3e46'; c.fillRect(x + 4, y + 3, w - 8, h - 12); if (t) { c.fillStyle = '#d6d9de'; c.font = '15px sans-serif'; c.fillText(t, x + 8, y + 22); } };
    const u = 44; let y = 10;
    'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'.split(' ').forEach((t, i) => tecla(10 + i * (u + (i % 4 === 0 && i ? 6 : 0)) + Math.floor(i / 4) * 8, y, u, u - 6, t));
    y = 62; const linhas = [["'1234567890-=", 1], ['QWERTYUIOP´[', 1.4], ['ASDFGHJKLÇ~]', 1.7], ['\\ZXCVBNM,.;/', 1.2]];
    linhas.forEach(([ks, off], li) => { ks.split('').forEach((k, i) => tecla(10 + off * 22 + i * u, y + li * u, u, u, k)); });
    tecla(10 + 4 * u, y + 4 * u, 6 * u, u, ''); // espaço
    for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) tecla(800 + k * u, y + r * u - 52 + 52, u, u, r === 0 ? ['Num', '/', '*', '-'][k] : String((4 - r) * 3 + k - 2 > 0 ? (4 - r) * 3 + k - 2 : ''));
    _texTec = new T.CanvasTexture(cv); _texTec.userData = { compartilhado: true }; if (T.SRGBColorSpace) _texTec.colorSpace = T.SRGBColorSpace;
    return _texTec;
  }

  function base(engine, obj, perfil, baseY) { const T = engine.THREE, g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = objAnguloToRotY(obj.angulo); return g; }
  function fechar(engine, obj, g, dim) {
    engine._group.add(g);
    const centro = { x: g.position.x, y: g.position.y + dim.h / 2, z: g.position.z };
    const pick = { id: obj.id, type: 'object', pos: centro, center: centro, radius: Math.max(dim.w, dim.d, dim.h) * 0.6, ref: obj, obb: { half: { x: dim.w / 2, y: dim.h / 2, z: dim.d / 2 }, rotY: g.rotation.y, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); if (m.userData.pcLed) (g.userData.leds = g.userData.leds || []).push(m); } });
    if (!engine._pcPerif) engine._pcPerif = new Map(); engine._pcPerif.set(obj.id, { obj, grupo: g });
  }
  /* [350ª] pedido: "Teclado USB ABNT2: detalhar; legendas nas teclas" e "Mouses: tirar a placa na frente da roda; propriedades próprias".
     TECLADO: antes era uma caixa com as teclas PINTADAS numa textura. Agora cada tecla é uma capa de verdade (InstancedMesh: 1 chamada de
     desenho para as 107 teclas) no layout ABNT2 completo (Ç, ´ ~ [ ], \ ao lado do Shift esquerdo, /? ao lado do Shift direito, AltGr,
     Enter alto, teclado numérico com o ponto e a vírgula), com as legendas numa camada por cima (letras brancas, 2ª função em cima à
     esquerda, AltGr em azul à direita), carcaça com rebaixo, LEDs Num/Caps/Scroll, pés traseiros e o cabo. Unidade de tecla u = 19,05 mm.
     MOUSE: a "placa" era uma lâmina fina de 3 mm saindo do corpo à frente da roda (a divisória dos botões, solta no ar); virou um sulco que
     acompanha a curva do corpo, e a roda ficou encaixada no rasgo (com a borracha estriada). obj.mouse350 = { cor, dpi, botoes, sem fio }. */
  const U = 0.01905;
  function layoutABNT2() {
    const L = [], k = (x, y, w, t, t2, t3, h) => L.push({ x, y, w: w || 1, h: h || 1, t: t || '', t2: t2 || '', t3: t3 || '' });
    k(0, 0, 1, 'Esc'); ['F1', 'F2', 'F3', 'F4'].forEach((t, i) => k(2 + i, 0, 1, t)); ['F5', 'F6', 'F7', 'F8'].forEach((t, i) => k(6.5 + i, 0, 1, t)); ['F9', 'F10', 'F11', 'F12'].forEach((t, i) => k(11 + i, 0, 1, t));
    ['PrtSc', 'ScrLk', 'Pause'].forEach((t, i) => k(15.25 + i, 0, 1, t));
    const r1 = [["'", '"'], ['1', '!', '¹'], ['2', '@', '²'], ['3', '#', '³'], ['4', '$', '£'], ['5', '%', '¢'], ['6', '¨', '¬'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+', '§']];
    r1.forEach(([a, b, c], i) => k(i, 1.25, 1, a, b, c)); k(13, 1.25, 2, '⌫');
    k(0, 2.25, 1.5, 'Tab'); 'QWERTYUIOP'.split('').forEach((t, i) => k(1.5 + i, 2.25, 1, t, '', t === 'Q' ? '/' : t === 'W' ? '?' : t === 'E' ? '°' : '')); k(11.5, 2.25, 1, '´', '`'); k(12.5, 2.25, 1, '[', '{', 'ª');
    k(13.75, 2.25, 1.25, 'Enter', '', '', 2);
    k(0, 3.25, 1.75, 'Caps'); 'ASDFGHJKL'.split('').forEach((t, i) => k(1.75 + i, 3.25, 1, t)); k(10.75, 3.25, 1, 'Ç'); k(11.75, 3.25, 1, '~', '^'); k(12.75, 3.25, 1, ']', '}', 'º');
    k(0, 4.25, 1.25, 'Shift'); k(1.25, 4.25, 1, '\\', '|'); 'ZXCVBNM'.split('').forEach((t, i) => k(2.25 + i, 4.25, 1, t, '', t === 'C' ? '₢' : '')); k(9.25, 4.25, 1, ',', '<'); k(10.25, 4.25, 1, '.', '>'); k(11.25, 4.25, 1, ';', ':'); k(12.25, 4.25, 1, '/', '?', '°'); k(13.25, 4.25, 1.75, 'Shift');
    [['Ctrl', 1.25], ['⊞', 1.25], ['Alt', 1.25], ['', 6.25], ['AltGr', 1.25], ['⊞', 1.25], ['☰', 1.25], ['Ctrl', 1.25]].reduce((x, [t, w]) => { k(x, 5.25, w, t); return x + w; }, 0);
    ['Ins', 'Home', 'PgUp'].forEach((t, i) => k(15.25 + i, 1.25, 1, t)); ['Del', 'End', 'PgDn'].forEach((t, i) => k(15.25 + i, 2.25, 1, t)); k(16.25, 4.25, 1, '↑'); ['←', '↓', '→'].forEach((t, i) => k(15.25 + i, 5.25, 1, t));
    ['Num', '/', '*', '-'].forEach((t, i) => k(18.5 + i, 1.25, 1, t)); ['7', '8', '9'].forEach((t, i) => k(18.5 + i, 2.25, 1, t)); k(21.5, 2.25, 1, '+', '', '', 2); ['4', '5', '6'].forEach((t, i) => k(18.5 + i, 3.25, 1, t));
    ['1', '2', '3'].forEach((t, i) => k(18.5 + i, 4.25, 1, t)); k(21.5, 4.25, 1, 'Enter', '', '', 2); k(18.5, 5.25, 2, '0'); k(20.5, 5.25, 1, ',');
    return L;
  }
  let _legTec = null;
  function legendas(T, L, Wu, Hu) {
    if (_legTec) return _legTec;
    const px = 52, cv = document.createElement('canvas'); cv.width = Math.ceil(Wu * px); cv.height = Math.ceil(Hu * px); const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    L.forEach((q) => {
      const x = q.x * px, y = q.y * px, w = q.w * px, h = q.h * px, lt = q.t.length;
      c.fillStyle = '#f1f5f9'; c.textBaseline = 'top';
      if (lt === 1 && /[A-ZÇ]/.test(q.t)) { c.font = 'bold 19px Arial'; c.fillText(q.t, x + 9, y + 8); }
      else if (q.t2) { c.font = '15px Arial'; c.fillText(q.t2, x + 9, y + 6); c.fillText(q.t, x + 9, y + 27); }
      else { c.font = (lt > 3 ? 11 : lt > 1 ? 13 : 17) + 'px Arial'; c.fillText(q.t, x + 8, y + (q.h > 1 ? h / 2 - 8 : 10)); }
      if (q.t3) { c.fillStyle = '#7dd3fc'; c.font = '12px Arial'; c.textAlign = 'right'; c.fillText(q.t3, x + w - 8, y + h - 18); c.textAlign = 'left'; }
    });
    _legTec = new T.CanvasTexture(cv); _legTec.anisotropy = 8; if (T.SRGBColorSpace) _legTec.colorSpace = T.SRGBColorSpace; return _legTec;
  }
  function teclado(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw), g = base(engine, obj, perfil, baseY), L = layoutABNT2();
    const Wu = 22.5, Hu = 6.25, W = Wu * U + 0.02, D = Hu * U + 0.03, H0 = 0.018;
    /* carcaça: base + moldura com rebaixo onde as teclas assentam; leve inclinação para a frente */
    const cas = new T.Group(); cas.rotation.x = 0.045; g.add(cas);
    cas.add(at(cx(T, mk, W, H0, D, 0x14161a), 0, H0 / 2, 0));
    cas.add(at(cx(T, mk, W, 0.004, 0.012, 0x1b1e23), 0, H0 + 0.002, -D / 2 + 0.006));
    const ox = -Wu * U / 2, oz = -Hu * U / 2 + 0.006, yTec = H0 + 0.0035;
    const geo = new T.BoxGeometry(1, 0.0075, 1); geo.translate(0, 0, 0);
    const im = new T.InstancedMesh(geo, mk(0x23262c), L.length), m4 = new T.Matrix4();
    L.forEach((q, i) => { const w = q.w * U - 0.0022, d = q.h * U - 0.0022; m4.compose(new T.Vector3(ox + (q.x + q.w / 2) * U, yTec, oz + (q.y + q.h / 2) * U), new T.Quaternion(), new T.Vector3(w, 1, d)); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); cas.add(im);
    if (!wf) { const pl = new T.Mesh(new T.PlaneGeometry(Wu * U, Hu * U), new T.MeshBasicMaterial({ map: legendas(T, L, Wu, Hu), transparent: true, depthWrite: false, toneMapped: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(ox + Wu * U / 2, yTec + 0.0039, oz + Hu * U / 2); cas.add(pl); }
    ['num', 'caps', 'scroll'].forEach((kk, i) => { const l = cx(T, mk, 0.004, 0.002, 0.002, 0x1a1a1a, { emissive: 0x000000 }); l.position.set(ox + (19 + i * 1.1) * U, H0 + 0.001, oz - 0.002); l.userData.pcLed = kk; cas.add(l); });
    [-1, 1].forEach((sg) => cas.add(at(cx(T, mk, 0.03, 0.008, 0.012, 0x0d0e10), sg * (W / 2 - 0.04), -0.002, -D / 2 + 0.01)));   /* pés traseiros */
    const cabo = new T.Mesh(tuboCabo378(T, new T.QuadraticBezierCurve3(new T.Vector3(0, 0.01, -D / 2), new T.Vector3(0, 0.004, -D / 2 - 0.05), new T.Vector3(0.02, 0.003, -D / 2 - 0.12)), 10, 0.0018, 6), mk(0x0c0c0c)); g.add(cabo);
    fechar(engine, obj, g, { w: W, h: 0.032, d: D });
  }
  function mouse(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw), g = base(engine, obj, perfil, baseY), M = Object.assign({ cor: '#1a1c20' }, obj.mouse350 || {});
    let cor = 0x1a1c20; try { cor = new T.Color(M.cor).getHex(); } catch (e) { /* padrão */ }
    const RX = 0.031, RY = 0.019, RZ = 0.056, Y0 = 0.004, topo = (z) => Y0 + RY * Math.sqrt(Math.max(0, 1 - (z / RZ) * (z / RZ)));
    const corpo = new T.Mesh(new T.SphereGeometry(1, 28, 18), mk(cor)); corpo.scale.set(RX, RY, RZ); corpo.position.set(0, Y0, 0); g.add(corpo);
    /* sulco entre os botões, acompanhando a curva do corpo (antes: lâmina solta na frente da roda) */
    const pts = []; for (let z = 0.012; z <= 0.05; z += 0.004) pts.push(new T.Vector3(0, topo(z) + 0.0002, z));
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00055, 5, false), mk(0x050505)));
    /* roda encaixada no rasgo, com a borracha estriada */
    const zr = 0.026, yr = topo(zr) - 0.0026;
    const rasgo = cx(T, mk, 0.0068, 0.0012, 0.013, 0x070707); rasgo.position.set(0, topo(zr) - 0.0004, zr); g.add(rasgo);
    const roda = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.004, 18), mk(0x4b515b)); roda.rotation.z = Math.PI / 2; roda.position.set(0, yr, zr); g.add(roda);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, e = cx(T, mk, 0.0042, 0.0006, 0.0008, 0x2a2e35); e.position.set(0, yr + Math.sin(a) * 0.0046, zr + Math.cos(a) * 0.0046); e.rotation.x = -a; g.add(e); }
    const led = cx(T, mk, 0.02, 0.0006, 0.02, 0x1a1a1a, { emissive: 0x000000 }); led.position.set(0, 0.0005, 0); led.userData.pcLed = 'optico'; g.add(led);
    if (!M.semFio) g.add(new T.Mesh(tuboCabo378(T, new T.QuadraticBezierCurve3(new T.Vector3(0, 0.008, RZ - 0.002), new T.Vector3(0, 0.004, RZ + 0.04), new T.Vector3(-0.015, 0.003, RZ + 0.1)), 10, 0.0014, 6), mk(0x0c0c0c)));
    fechar(engine, obj, g, { w: 0.062, h: 0.025, d: 0.112 });
  }
  function caixaSom(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw), g = base(engine, obj, perfil, baseY);
    [-0.15, 0.15].forEach((x, i) => {
      g.add(at(cx(T, mk, 0.09, 0.15, 0.1, 0x1c1e22), x, 0.075, 0));
      [[0.095, 0.034], [0.04, 0.016]].forEach(([y, r]) => { const cone = new T.Mesh(new T.CylinderGeometry(r, r * 0.6, 0.008, 24), mk(0x0c0c0e)); cone.rotation.x = Math.PI / 2; cone.position.set(x, y, 0.049); g.add(cone); const dom = new T.Mesh(new T.SphereGeometry(r * 0.35, 12, 8), mk(0x2c2f35)); dom.position.set(x, y, 0.052); g.add(dom); });
      if (i === 1) { const led = new T.Mesh(new T.SphereGeometry(0.003, 10, 8), mk(0x222222, { emissive: 0x000000 })); led.position.set(x + 0.03, 0.135, 0.051); led.userData.pcLed = 'som'; g.add(led); const bot = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.008, 16), mk(0x9aa0a6)); bot.rotation.x = Math.PI / 2; bot.position.set(x - 0.025, 0.135, 0.052); g.add(bot); }
    });
    const fio = new T.Mesh(tuboCabo378(T, new T.CatmullRomCurve3([new T.Vector3(-0.105, 0.02, -0.04), new T.Vector3(0, 0.003, -0.07), new T.Vector3(0.105, 0.02, -0.04)]), 16, 0.0018, 6), mk(0x111111)); g.add(fio);   // fio entre as duas caixas
    fechar(engine, obj, g, { w: 0.39, h: 0.15, d: 0.1 });
  }
  function pendrive(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw); let g;
    const pl = obj.pc && obj.pc.plugadoEm, map = engine.mapData, pc = pl && S().obj(pl.obj, map), P = pc && S().posPorta(map, pc, pl.porta);
    if (P) { g = new T.Group(); g.position.set(P.x, P.y, P.z); g.rotation.y = Math.atan2(P.nx, P.nz); }   // espetado: conector entra na porta, corpo para fora
    else g = base(engine, obj, perfil, baseY + 0.004);
    const corpo = cx(T, mk, 0.018, 0.008, 0.045, 0xc0392b); corpo.position.set(0, 0, 0.0105 + 0.0225 - 0.012); g.add(corpo);
    const con = cx(T, mk, 0.012, 0.0045, 0.012, 0xc9ccd1); con.position.set(0, 0, -0.006 + 0.012 - 0.012); g.add(con);
    const led = cx(T, mk, 0.003, 0.0015, 0.003, 0x330000, { emissive: 0x000000 }); led.position.set(0, 0.0045, 0.035); led.userData.pcLed = 'pendrive'; g.add(led);
    fechar(engine, obj, g, { w: 0.02, h: 0.01, d: 0.06 });
  }

  /* [375ª J] "deve ser possível se ligar dispositivos (como PENDRIVEs e dispositivos de armazenamento como HD e SSD)": discos externos de bolso com cabo
     USB. Medidas usuais: HD 2,5" 78 × 115 × 13 mm; SSD portátil 57 × 100 × 9 mm. */
  function discoExterno(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = mkF(T, wf, cw), g = base(engine, obj, perfil, baseY), ssd = obj.tipo === 'pc_ssd_externo', w = ssd ? 0.057 : 0.078, h = ssd ? 0.009 : 0.013, d = ssd ? 0.1 : 0.115;
    const corpo = ssd ? 0x47525f : 0x202329; g.add(at(cx(T, mk, w, h - 0.003, d, corpo), 0, h / 2, 0), at(cx(T, mk, w - 0.004, h, d - 0.004, corpo), 0, h / 2, 0));
    if (ssd) g.add(at(cx(T, mk, 0.014, 0.0006, 0.014, 0xd97706), 0, h + 0.0003, 0.032)); else for (let i = 0; i < 5; i++) g.add(at(cx(T, mk, w - 0.022, 0.0006, 0.0016, 0x3a3f47), 0, h + 0.0003, -0.02 + i * 0.01));
    g.add(at(cx(T, mk, 0.013, 0.004, 0.0012, 0x0b0c0e), 0, h / 2, -d / 2 - 0.0005));   /* soquete do cabo */
    const led = cx(T, mk, 0.004, 0.0006, 0.002, 0x0a2a3a, { emissive: 0x000000 }); led.position.set(w / 2 - 0.012, h + 0.0003, -d / 2 + 0.01); led.userData.pcLed = 'pendrive'; g.add(led);
    fechar(engine, obj, g, { w, h, d });
  }

  const PCPerifericos = {
    TIPOS: {
      pc_hd_externo: { label: 'HD externo USB 1 TB', perfil: { shape: 'box', w: 0.078, d: 0.115, h: 0.013, y0: 0.75, color: 0x202329 }, fn: discoExterno, svg: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 17h5M12 3V1"/><circle cx="16" cy="17" r="1"/>' },
      pc_ssd_externo: { label: 'SSD externo USB 1 TB', perfil: { shape: 'box', w: 0.057, d: 0.1, h: 0.009, y0: 0.75, color: 0x47525f }, fn: discoExterno, svg: '<rect x="6" y="4" width="12" height="17" rx="3"/><path d="M12 4V1M9 9h6M9 12h6"/>' },
      pc_teclado: { label: 'Teclado USB ABNT2', perfil: { shape: 'box', w: 0.44, d: 0.14, h: 0.03, y0: 0.75, color: 0x111317 }, fn: teclado, svg: '<rect x="2" y="7" width="20" height="10" rx="1.5"/><path d="M5 10h1M8 10h1M11 10h1M14 10h1M17 10h1M6 13h12"/>' },
      pc_mouse: { label: 'Mouse óptico USB', perfil: { shape: 'box', w: 0.062, d: 0.112, h: 0.025, y0: 0.75, color: 0x1a1c20 }, fn: mouse, svg: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 3v6"/>' },
      pc_caixa_som: { label: 'Caixas de som 2.0 (USB + P2)', perfil: { shape: 'box', w: 0.39, d: 0.1, h: 0.15, y0: 0.75, color: 0x1c1e22 }, fn: caixaSom, svg: '<rect x="2.5" y="5" width="7" height="14" rx="1"/><rect x="14.5" y="5" width="7" height="14" rx="1"/><circle cx="6" cy="14" r="2.3"/><circle cx="18" cy="14" r="2.3"/>' },
      pc_pendrive: { label: 'Pendrive USB 64 GB', perfil: { shape: 'box', w: 0.02, d: 0.06, h: 0.01, y0: 0.75, color: 0xc0392b }, fn: pendrive, svg: '<rect x="9" y="8" width="6" height="13" rx="1"/><rect x="10" y="3" width="4" height="5"/>' },
    },
    /** [378ª] espetar e tirar o pendrive mudava a posição dele e a ligação sem passar pelo Ctrl+Z */
    _comHist378(view, pd, rotulo, fn) {
      const map = (view && view._map) || S().mapaAtivo(); if (this._semHist378 || !window.History || !History.push) return fn();
      const C = ['x', 'y', 'elevacao', 'semY0', 'piso'], foto = () => { const o = S().obj(pd.id, map) || pd; return JSON.stringify({ o: C.map((k) => (o[k] === undefined ? null : o[k])), pc: o.pc || null, cabos: S().cabos(map) }); };
      const antes = foto(); this._semHist378 = true; let r; try { r = fn(); } finally { this._semHist378 = false; } const depois = foto(); if (antes === depois) return r;
      const aplicar = async (s) => { const f = JSON.parse(s), l = S().cabos(map); l.splice(0, l.length, ...f.cabos); S().paraTodos(pd.id, (o) => { C.forEach((k, i) => { if (f.o[i] === null) delete o[k]; else o[k] = f.o[i]; }); if (f.pc) o.pc = JSON.parse(JSON.stringify(f.pc)); else delete o.pc; }); S().reconstruir3D(pd.id); if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos(); S().salvar(map); S().atualizar(map, { forcar: true }); };
      History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); return r;
    },
    /** Espeta o pendrive na porta USB livre mais próxima (preferindo as frontais) — ou tira, se já estiver espetado. */
    alternarPendrive(view, pd) { return this._comHist378(view, pd, pd.pc && pd.pc.plugadoEm ? 'Tirar o pendrive' : 'Conectar o pendrive', () => this._alternar378(view, pd)); },
    _alternar378(view, pd) {
      const map = (view && view._map) || S().mapaAtivo(), toast = (m, t) => window.Utils && Utils.toast(m, { type: t || 'ok', duration: 2200 });
      const pl = pd.pc && pd.pc.plugadoEm;
      if (pl) {
        const c = S().cabos(map).find((k) => k.direto && (k.a.obj === pd.id || k.b.obj === pd.id)); if (c) { const lista = S().cabos(map); lista.splice(lista.indexOf(c), 1); }
        const antes = (pd.pc && pd.pc.antes) || { x: pd.x, y: pd.y + 0.3, elevacao: 0.75 };
        S().paraTodos(pd.id, (o) => { o.pc = Object.assign({}, o.pc || {}, { plugadoEm: null }); o.x = antes.x; o.y = antes.y; o.elevacao = antes.elevacao; o.semY0 = true; });
        S().reconstruir3D(pd.id); S().salvar(map); S().atualizar(map, { forcar: true }); toast('💾 Pendrive removido (unidade desmontada).'); return false;
      }
      let melhor = null;
      (map.objects || []).forEach((o) => { if (!S().HOSTS[S().classeDe(o.tipo)]) return; S().portas(o).forEach((q) => { if (q.tipo !== 'usb' || q.ativa === false || S().caboNaPorta(map, o.id, q.id)) return; const w = S().posPorta(map, o, q.id); if (!w) return; const d = Math.hypot(w.x - pd.x, w.z - pd.y) - (/^f/.test(q.id) ? 0.3 : 0); if (d < 3 && (!melhor || d < melhor.d)) melhor = { o, q, w, d }; }); });
      if (!melhor) { toast('Nenhuma porta USB livre num computador a até 3 m.', 'error'); return false; }
      return this.plugarEm(view, pd, melhor.o, melhor.q, melhor.w);
    },
    /** [157ª] Espeta o pendrive `pd` na porta USB `q` do computador `o` (cabo "direto" + pose na porta). Usado pelo clique e pelo E com snap. */
    plugarEm(view, pd, o, q, w) { return this._comHist378(view, pd, 'Conectar o pendrive', () => this._plugar378(view, pd, o, q, w)); },
    _plugar378(view, pd, o, q, w) {
      const map = (view && view._map) || S().mapaAtivo(), toast = (m, t) => window.Utils && Utils.toast(m, { type: t || 'ok', duration: 2200 });
      const melhor = { o, q, w: w || S().posPorta(map, o, q.id) };
      S().cabos(map).push({ id: 'cabo_' + Math.random().toString(36).slice(2, 9), tipo: 'usb', direto: true, a: { obj: pd.id, porta: 'usb' }, b: { obj: melhor.o.id, porta: melhor.q.id } });
      const alt = map.alturaPiso || 2.8;
      S().paraTodos(pd.id, (o) => { o.pc = Object.assign({}, o.pc || {}, { plugadoEm: { obj: melhor.o.id, porta: melhor.q.id }, antes: { x: o.x, y: o.y, elevacao: o.elevacao } }); o.x = melhor.w.x; o.y = melhor.w.z; o.elevacao = Math.max(0, melhor.w.y - (o.piso || 0) * alt); o.semY0 = true; });
      S().reconstruir3D(pd.id); S().salvar(map); S().atualizar(map, { forcar: true });
      toast('💾 Pendrive conectado em "' + melhor.q.rotulo + '" de ' + (melhor.o.nome || 'computador') + '.');
      return true;
    },
    /** LEDs (num lock, sensor do mouse, caixas, pendrive) — chamado pelo tick 3D. */
    tick(view) {
      const eng = view && view._engine, map = view && view._map; if (!eng || !eng._pcPerif || !map) return;
      const t = performance.now();
      eng._pcPerif.forEach((rt, id) => {
        if (!rt.grupo.parent) { eng._pcPerif.delete(id); return; }
        const o = rt.obj, c = (S().cabosDe ? S().cabosDe(map, o.id) : S().cabos(map)).filter((k) => k.a.obj === o.id || k.b.obj === o.id), host = c.map((k) => S().obj(k.a.obj === o.id ? k.b.obj : k.a.obj, map)).find((x) => x && S().HOSTS[S().classeDe(x.tipo)]);
        const r = host && S().rt[host.id], on = !!(r && r.fase && r.fase !== 'desligado');
        (rt.grupo.userData.leds || []).forEach((m) => { const k = m.userData.pcLed, e = m.material && m.material.emissive; if (!e) return; e.setHex(!on ? 0 : k === 'num' ? 0x22c55e : k === 'optico' ? 0xff1a1a : k === 'som' ? (c.length >= 2 ? 0x3b82f6 : 0x000000) : k === 'pendrive' ? (((t / 220) | 0) % 2 && r.fase !== 'desktop' ? 0xff2020 : 0x550000) : 0); });
      });
    },
  };
  window.PCPerifericos = PCPerifericos;

  // registro: perfis, ícones, categoria e malha
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  Object.keys(PCPerifericos.TIPOS).forEach((k) => {
    const t = PCPerifericos.TIPOS[k];
    if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[k] = t.perfil;
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[k] = { label: t.label, svg: svg(t.svg) };
    if (window.ObjCategorias) ObjCategorias.definir(k, 'hardware');
    if (window.ObjectTypes) { const def = ObjectTypes.get(k) || {}; Object.assign(def, { malhaPropria: () => true, matchesMesh3D: (o) => o.tipo === k, buildMesh3D: (e, o, p, b, w, c) => t.fn(e, o, p, b, w, c) }); if (!ObjectTypes.get(k)) ObjectTypes.register(k, def); }
  });
})();
