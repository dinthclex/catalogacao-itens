/* js/objecttypes/projetor.js — [172ª rodada, 06/10/2026] PROJETOR MULTIMÍDIA (tipo 'projetor'), de mesa ou preso no teto.
 *
 * Pedido (3 prompt-IA mapas em texto.txt): "Objetos de Teto pr — o parser define automaticamente a posição Y = altura_da_parede [...] fazendo
 * o objeto ser renderizado colado ao teto de forma correta, invertendo sua orientação se necessário." O catálogo não tinha projetor; este é
 * um projetor genérico (sem marca) com as medidas típicas dos modelos 3LCD/DLP de sala de reunião: corpo ≈ 30 × 24 × 9 cm, lente fora do
 * centro na frente (+z local), ventilação na lateral, LED de estado em cima.
 *   obj.projetor = { teto: bool (suporte de teto, corpo INVERTIDO — como se instala de verdade: os pés para cima, a lente perto do teto),
 *                    haste: m (tubo do suporte entre o teto e o projetor), ligado: bool (feixe de luz translúcido) }
 *   obj.elevacao = altura da BASE do corpo. Preso no teto: elevação = pé-direito − haste − 0,09 (TextMapas/ASCIIMapParser calcula).
 * Malha low-poly (≈ 14 malhas, caixas e cilindros de 10–16 lados) montada por código, nunca de arquivo.
 */
(function () {
  'use strict';
  const W = 0.30, H = 0.09, D = 0.24;
  if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES.projetor = { shape: 'box', w: W, d: D, h: H, y0: 0.75, color: 0xeef0f2 };
  const SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="8" width="18" height="9" rx="1.5"/><circle cx="8" cy="12.5" r="2.4"/><path d="M14 11h4M14 14h4M12 8V4"/></svg>';
  if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS.projetor = { label: 'Projetor multimídia (mesa ou teto)', svg: SVG };
  if (window.ObjCategorias) { ObjCategorias.definir('projetor', 'escritorio'); if (ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso('projetor', 'basico'); }

  /* [350ª] pedido: "Projetor: haste no teto; pode ser invertido; funcionamento real (ligar, 'sem sinal', entradas HDMI/VGA, projeção com
     luz); sistema e controles; vários modelos; controle remoto detalhado". Modelos (marcas fictícias, medidas e razões de projeção típicas):
     a projeção, o menu na imagem e o controle remoto ficam em js/objecttypes/projetor-controle-350.js. */
  const MODELOS = {
    px310: { nome: 'Visor PX-310 (3LCD, 3.300 lm, XGA 4:3)', W: 0.30, H: 0.09, D: 0.24, razao: 1.5, aspecto: 4 / 3, lm: 3300, cor: 0xeef0f2, entradas: ['HDMI 1', 'VGA (computador)'] },
    dl420: { nome: 'Brilho DL-420 (DLP, 4.200 lm, WXGA 16:10)', W: 0.32, H: 0.1, D: 0.25, razao: 1.3, aspecto: 16 / 10, lm: 4200, cor: 0xf4f4f2, entradas: ['HDMI 1', 'HDMI 2', 'VGA (computador)'] },
    u55: { nome: 'Óptica U-55 (curta distância, 3.500 lm, WXGA)', W: 0.33, H: 0.1, D: 0.29, razao: 0.5, aspecto: 16 / 10, lm: 3500, cor: 0xe9ecef, entradas: ['HDMI 1', 'VGA (computador)'] },
  };
  const dados = (obj) => Object.assign({ teto: false, haste: 0.3, ligado: false, modelo: 'px310' }, obj.projetor || {});
  const modeloDe = (obj) => MODELOS[dados(obj).modelo] || MODELOS.px310;

  function construir(engine, obj, perfil, baseY, wireframe, colWire) {
    const MD = modeloDe(obj), W = MD.W, H = MD.H, D = MD.D;   /* [350ª] medidas do modelo */
    const T = engine.THREE, d = dados(obj), g = new T.Group(), inv = d.invertido != null ? !!d.invertido : !!d.teto;   /* [350ª] invertido: escolha própria (padrão: invertido no teto, como se instala) */
    baseY += (perfil && perfil.y0) || 0;   /* y0 do perfil (0,75 = em cima de uma mesa) — o motor já zera quando a elevação foi decidida (semY0) */
    const mat = (cor, extra) => wireframe ? new T.MeshBasicMaterial({ color: colWire, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.6, metalness: 0.05 }, extra || {}));
    const add = (m, x, y, z, parte) => { m.position.set(x, y, z); m.castShadow = true; if (parte) m.userData.parte = parte; g.add(m); return m; };
    let corpoCor = MD.cor || 0xeef0f2; try { if (typeof obj.cor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.cor)) corpoCor = new T.Color(obj.cor).getHex(); } catch (e) { /* cor padrão */ }
    // corpo (centro na origem do grupo) — "inv" espelha o que é de cima/baixo
    const s = inv ? -1 : 1;
    add(new T.Mesh(new T.BoxGeometry(W, H, D), mat(corpoCor)), 0, 0, 0, 'carcaca');
    add(new T.Mesh(new T.BoxGeometry(W - 0.01, H * 0.55, 0.004), mat(0x9aa1aa)), 0, -s * H * 0.12, D / 2 + 0.002);   // faixa frontal
    const lente = add(new T.Mesh(new T.CylinderGeometry(0.036, 0.04, 0.024, 16), mat(0x2b2f36)), -0.075, s * 0.004, D / 2 + 0.012); lente.rotation.x = Math.PI / 2;
    const vidro = add(new T.Mesh(new T.CircleGeometry(0.027, 16), wireframe ? mat(0) : new T.MeshStandardMaterial({ color: 0x1b2a44, roughness: 0.1, metalness: 0.3, emissive: d.ligado ? 0x8fb6ff : 0x000000, emissiveIntensity: d.ligado ? 0.9 : 0 })), -0.075, s * 0.004, D / 2 + 0.0245);
    vidro.userData.parte = 'lente';
    add(new T.Mesh(new T.BoxGeometry(0.004, H * 0.5, D * 0.5), mat(0x30343a)), W / 2 + 0.001, 0, -0.02);   // grade de ventilação
    add(new T.Mesh(new T.BoxGeometry(0.06, 0.004, 0.03), mat(0xb9c0c8)), 0.08, s * (H / 2 + 0.002), 0.05);   // painel de teclas
    const led = add(new T.Mesh(new T.BoxGeometry(0.008, 0.003, 0.008), wireframe ? mat(0) : new T.MeshBasicMaterial({ color: d.ligado ? 0x22c55e : 0xf59e0b })), 0.12, s * (H / 2 + 0.002), 0.07); led.userData.parte = 'led';
    [[-0.1, 0.08], [0.1, 0.08], [0, -0.09]].forEach(([x, z]) => add(new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.012, 10), mat(0x1f2329)), x, -s * (H / 2 + 0.006), z));   // pés
    /* [351ª] "O projetor deve poder receber imagem do PC por cabo": conectores atrás (HDMI pretos, VGA azul, força) nas posições das portas */
    if (!wireframe && window.ProjetorControle350 && ProjetorControle350.portas) ProjetorControle350.portas(obj).forEach((pt) => { const vga = pt.tipo === 'vga', ac = pt.tipo === 'ac'; const m = add(new T.Mesh(new T.BoxGeometry(ac ? 0.028 : vga ? 0.03 : 0.015, ac ? 0.022 : vga ? 0.012 : 0.006, 0.004), mat(ac ? 0x0a0a0a : vga ? 0x1d3f8a : 0x111111)), pt.local[0], pt.local[1] - H / 2, -D / 2 - 0.001); m.userData.parte = 'porta'; m.castShadow = false; });
    if (d.teto) {
      // suporte de teto: aranha presa ao fundo do projetor (que agora está para cima), tubo e chapa no teto
      const hst = Math.max(0.05, d.haste || 0.3);
      /* [350ª] haste do teto (como nas fotos): aranha de 4 braços presa ao projetor, tubo de 1\" com a junta articulada e a flange no forro.
         Com o corpo NÃO invertido no teto (escolha do usuário), a aranha fica em cima do corpo do mesmo jeito. */
      const yA = H / 2 + 0.018;
      add(new T.Mesh(new T.BoxGeometry(0.14, 0.012, 0.14), mat(0x2a2d33)), 0, yA, 0);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => add(new T.Mesh(new T.BoxGeometry(0.012, 0.008, 0.012), mat(0x2a2d33)), a * 0.06, H / 2 + 0.008, b * 0.06));
      add(new T.Mesh(new T.SphereGeometry(0.022, 12, 8), mat(0x2a2d33, { metalness: 0.4 })), 0, yA + 0.02, 0);
      add(new T.Mesh(new T.CylinderGeometry(0.0165, 0.0165, hst, 14), mat(0xd9dde2, { metalness: 0.6, roughness: 0.35 })), 0, yA + 0.03 + hst / 2, 0);
      add(new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.008, 18), mat(0xe5e7eb)), 0, yA + 0.03 + hst + 0.004, 0);
    }
    if (d.ligado && !wireframe && !window.ProjetorControle350) {   /* [350ª] com a projeção de verdade, o feixe vai da lente até a imagem (projetor-controle-350.js) */
      // feixe: pirâmide translúcida saindo da lente (razão de projeção ≈ 1,5: largura = distância ÷ 1,5; 16:10)
      const dist = 3.2, larg = dist / 1.5, alt = larg * 10 / 16;
      const geo = new T.ConeGeometry(Math.hypot(larg, alt) / 2, dist, 4, 1, true); geo.rotateY(Math.PI / 4); geo.scale(larg / Math.hypot(larg, alt) * Math.SQRT2, 1, alt / Math.hypot(larg, alt) * Math.SQRT2); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, dist / 2);
      const feixe = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.045, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
      feixe.position.set(-0.075, s * 0.004, D / 2 + 0.03); feixe.rotation.x = -s * 0.1;   /* de mesa joga a imagem um pouco para cima; invertido no teto, para baixo */ feixe.raycast = () => {}; feixe.userData.semPick = true; g.add(feixe);
    }
    g.position.set(obj.x, baseY + H / 2, obj.y);
    g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
    engine._group.add(g);
    const centro = { x: obj.x, y: baseY + H / 2, z: obj.y };
    g.userData.proj350 = { inv, H, D, W, MD };   /* [350ª] usado pela projeção (js/objecttypes/projetor-controle-350.js) */
    const pick = { id: obj.id, type: 'object', pos: centro, center: centro, radius: 0.22, ref: obj, obb: { half: { x: W / 2, y: H / 2, z: D / 2 }, rotY: g.rotation.y, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.userData.pick = pick;
    g.traverse((m) => { if (m.isMesh && !m.userData.semPick) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    return g;
  }

  if (window.ObjectTypes) ObjectTypes.register('projetor', {
    malhaPropria: () => true,
    matchesMesh3D: (obj) => obj.tipo === 'projetor',
    buildMesh3D(engine, obj, perfil, baseY, wf, cw) { construir(engine, obj, perfil, baseY, wf, cw); },
    aplicarMaterial: () => {},   /* [174ª] a cor do objeto pinta só o corpo (já no construtor) — sem isto a lente, a grade e o suporte ficavam da cor do corpo */
  });
  window.Projetor = { W, H, D, dados, MODELOS, modeloDe };
})();
