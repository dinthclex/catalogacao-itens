/* ============================================================================================================================================
 * js/objecttypes/tela-projecao-350.js — [350ª rodada] TELA DE PROJEÇÃO RETRÁTIL DE PAREDE (tipo 'tela-projecao') — window.TelaProjecao350
 *
 * Pedido literal: "Novo objeto: tela de projeção retrátil (fotos na pasta 'tela de projeção retrátil')."
 * Nas fotos: estojo preto comprido preso no alto da parede por 2 suportes, tela branca (matte white) descendo dele, borda preta nas laterais,
 * barra de peso preta embaixo com um puxador no meio; aparece meio abaixada (~0,5 m) acima do quadro.
 *
 * O que faz:
 *   • Medidas pelo próprio objeto: largura = largura do estojo (padrão 1,85 m), altura = quanto a tela desce toda aberta (padrão 1,5 m);
 *     elevação = altura do estojo (padrão 2,35 m, preso perto do forro). obj.tela350 = { aberta: 0…1 (fração abaixada), borda: m }.
 *   • 3D: estojo (caixa arredondada), tampas das pontas, 2 suportes de parede, tecido branco com a borda preta, barra de peso e puxador.
 *   • E (mirando a tela) abaixa até o fim ou recolhe, com animação; o projetor (js/objecttypes/projetor-controle-350.js) projeta nela quando
 *     está abaixada na frente da parede.
 * [352ª] Pedido literal: "Sobre o objeto 'Tela de projeção', deve ter, opcionalmente, um controle simples com 3 botões: 'Para cima' (com seta,
 *   apenas o triângulo preenchido), 'Parar' (com ícone de parada, um quadrado preenchido), 'Para baixo' (com seta, apenas o triângulo
 *   preenchido)... Deve ter as animações de movimento da tela de projeção e os botões do controle com fio devem funcionar. Deve ter o som do
 *   motor de passo funcionando."
 *   Causa: a tela só alternava entre toda aberta / toda fechada (animação de 0,6–2 s), sem controle nem som.
 *   O que faz: motor com estado (subindo / parado / descendo) a velocidade constante (tela350.velocidade, padrão 5 cm/s — pedido: "deve ser possível regular a velocidade de
 *   movimento nas propriedades do objeto. Deve ser 5cm por segundo"; campo "Velocidade (cm/s)" no painel), para em qualquer ponto e no fim de curso; controle de parede opcional (tela350.controle) — caixinha branca
 *   com ▲ ■ ▼ (só os ícones preenchidos), cabo até a ponta do estojo e cabo de força até a tomada (0,3 m do piso); no 3D, E mirando um botão
 *   o aperta (afunda o botão) e aciona o motor; o painel do objeto tem os mesmos 3 botões (funciona no 2D também). Som de motor de passo
 *   sintetizado (Web Audio, barramento "máquinas"): onda quadrada na frequência dos passos com rampa de aceleração/desaceleração, filtro
 *   passa-faixa e um "tique" grave dos passos.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.TelaProjecao350) return;
  const TIPO = 'tela-projecao';
  if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[TIPO] = { shape: 'box', w: 1.85, d: 0.1, h: 1.5, y0: 2.35, color: 0x16181b };
  const SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="3" width="20" height="3" rx="1.5"/><rect x="4" y="6" width="16" height="11"/><path d="M4 17h16M12 17v2"/></svg>';
  if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[TIPO] = { label: 'Tela de projeção retrátil de parede (estojo, tela branca, barra de peso) — 350ª', svg: SVG };
  if (window.ObjCategorias) { ObjCategorias.definir(TIPO, 'escritorio'); if (ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(TIPO, 'basico'); }
  const dados = (o) => Object.assign({ aberta: 0.35, borda: 0.025, controle: false, ctlLado: 1, ctlAlt: 1.2, ctlDist: 0.25, velocidade: 0.05 }, o.tela350 || {});   /* [352ª] controle de parede + velocidade do motor */
  const mapas = () => { const L = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };

  function construir(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, g = new T.Group(), d = dados(obj);
    const L = Math.max(0.6, +obj.largura || 1.85), Hmax = Math.max(0.3, +obj.altura || 1.5), Dc = 0.085;
    const yTopo = baseY + ((perfil && perfil.y0) || 0);   /* y0 do perfil (2,35 m); o motor zera quando a elevação foi decidida (semY0), como no projetor */
    const mat = (cor, ex) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.6, metalness: 0.1 }, ex || {}));
    const add = (m, x, y, z, parte) => { m.position.set(x, y, z); if (parte) m.userData.parte = parte; g.add(m); return m; };
    /* estojo: perfil arredondado (cilindro achatado) + tampas das pontas e suportes */
    const est = add(new T.Mesh(new T.CylinderGeometry(Dc / 2, Dc / 2, L - 0.04, 20), mat(0x16181b, { metalness: 0.3, roughness: 0.45 })), 0, -Dc / 2, 0, 'estojo'); est.rotation.z = Math.PI / 2; est.scale.set(1, 1, 1);
    [-1, 1].forEach((s) => {
      const tp = add(new T.Mesh(new T.CylinderGeometry(Dc / 2 + 0.004, Dc / 2 + 0.004, 0.02, 20), mat(0x0d0e10)), s * (L / 2 - 0.01), -Dc / 2, 0, 'estojo'); tp.rotation.z = Math.PI / 2;
      add(new T.Mesh(new T.BoxGeometry(0.03, 0.06, 0.035), mat(0x2a2d31, { metalness: 0.5 })), s * (L / 2 - 0.12), -0.02, -Dc / 2 - 0.012, 'suporte');
    });
    /* tecido: desce do rasgo do estojo; borda preta nas laterais (como nas fotos) */
    const h = Math.max(0.02, Hmax * Math.max(0, Math.min(1, d.aberta))), wTela = L - 0.12;
    const tec = add(new T.Mesh(new T.PlaneGeometry(wTela, 1), wf ? mat(0) : new T.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.95, metalness: 0, side: T.DoubleSide })), 0, -Dc - h / 2, 0.006, 'tecido');
    tec.scale.y = h; tec.userData.tela350 = true;
    const bordas = [-1, 1].map((s) => { const b = add(new T.Mesh(new T.PlaneGeometry(d.borda, 1), mat(0x0f1012)), s * (wTela / 2 - d.borda / 2), -Dc - h / 2, 0.0068, 'tecido'); b.scale.y = h; return b; });
    const barra = add(new T.Mesh(new T.BoxGeometry(wTela + 0.01, 0.022, 0.016), mat(0x111214, { metalness: 0.3 })), 0, -Dc - h - 0.011, 0.006, 'barra');
    const puxa = add(new T.Mesh(new T.TorusGeometry(0.018, 0.004, 8, 16, Math.PI), mat(0x202226)), 0, -Dc - h - 0.026, 0.006, 'barra'); puxa.rotation.z = Math.PI;
    const botoes352 = d.controle ? controle352(T, g, d, L, Dc, -((yTopo - baseY) + (typeof obj.elevacao === 'number' ? obj.elevacao : 0)), mat, wf, cw) : null;   /* y do piso no grupo: −(altura do estojo acima do piso) */   /* [352ª] controle com fio opcional */
    g.userData.tela350 = { tec, bordas, barra, puxa, Dc, Hmax, botoes352 };
    g.position.set(obj.x, yTopo, obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
    engine._group.add(g);
    const centro = { x: obj.x, y: yTopo - (Dc + h) / 2, z: obj.y }, pick = { id: obj.id, type: 'object', pos: centro, center: centro, radius: L / 2, ref: obj, obb: { half: { x: L / 2, y: (Dc + h) / 2 + 0.02, z: Dc / 2 + 0.01 }, rotY: g.rotation.y, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.userData.pick = pick; g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    return g;
  }
  /* [352ª] ícones dos botões (só o triângulo / quadrado preenchido), em canvas — uma textura por ícone, reaproveitada */
  const ICONES = {};
  function icone(T, k) {
    if (ICONES[k]) return ICONES[k];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#e9eaec'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#16181b'; x.beginPath();
    if (k === 'sobe') { x.moveTo(32, 14); x.lineTo(52, 48); x.lineTo(12, 48); } else if (k === 'desce') { x.moveTo(12, 16); x.lineTo(52, 16); x.lineTo(32, 50); } else x.rect(17, 17, 30, 30);
    x.closePath(); x.fill();
    const t = new T.CanvasTexture(c); if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return (ICONES[k] = t);
  }
  /* [352ª] controle de parede: caixinha branca 7,5 × 13 × 3,5 cm com 3 botões, cabo até o estojo e cabo de força com plugue */
  function controle352(T, g, d, L, Dc, yPiso, mat, wf, cw) {
    const s = d.ctlLado < 0 ? -1 : 1, x = s * (L / 2 + Math.max(0.08, +d.ctlDist || 0.25)), W = 0.075, H = 0.13, P = 0.035;
    const zP = -Dc / 2 - 0.03, zc = zP + P / 2, yc = Math.min(-Dc - 0.12, yPiso + Math.max(0.5, +d.ctlAlt || 1.2));   /* sempre abaixo do estojo */
    const add = (m, px, py, pz, parte) => { m.position.set(px, py, pz); m.userData.parte = parte || 'controle352'; g.add(m); return m; };
    add(new T.Mesh(new T.BoxGeometry(W, H, P), mat(0xf2f2ee, { roughness: 0.5 })), x, yc, zc);
    const bts = {};
    [['sobe', 0.038], ['para', 0], ['desce', -0.038]].forEach(([k, dy]) => {
      const m = wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, map: icone(T, k) });
      const lat = wf ? m : new T.MeshStandardMaterial({ color: 0xd9dadc, roughness: 0.55 });
      const b = add(new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.008), [lat, lat, lat, lat, m, lat]), x, yc + dy, zP + P + 0.004, 'ctl352-' + k);
      b.userData.z0352 = b.position.z; bts[k] = b;
    });
    const fio = mat(0xeeeeea, { roughness: 0.7 }), r = 0.0028;
    const cabo = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, c = Math.hypot(dx, dy); if (c < 0.005) return; const m = add(new T.Mesh(new T.CylinderGeometry(r, r, c, 6), fio), (x0 + x1) / 2, (y0 + y1) / 2, zP + 0.006, 'cabo352'); m.rotation.z = Math.atan2(-dx, dy); };
    cabo(x, yc + H / 2, x, -Dc / 2); cabo(x, -Dc / 2, s * (L / 2 - 0.005), -Dc / 2);     /* sinal: sobe até a altura do estojo e entra pela tampa */
    const yT = yPiso + 0.3; cabo(x, yc - H / 2, x, yT + 0.03);                              /* força: desce até a tomada */
    add(new T.Mesh(new T.BoxGeometry(0.045, 0.07, 0.012), mat(0xf4f4f0)), x, yT, zP + 0.006, 'cabo352');   /* espelho da tomada */
    add(new T.Mesh(new T.BoxGeometry(0.02, 0.026, 0.02), mat(0x2a2b2e)), x, yT, zP + 0.018, 'cabo352');   /* plugue */
    return bts;
  }
  /* [352ª] motor: estado por objeto; a velocidade é constante (m/s), parando em qualquer ponto ou no fim de curso */
  const MOV = new Map();
  function grupoDe(id) { const eng = window.View3D && View3D._engine; let g = null; if (eng && eng._group) eng._group.children.forEach((c) => { if (c.userData && c.userData.tela350 && c.userData.pick && c.userData.pick.ref && c.userData.pick.ref.id === id) g = c; }); return g; }
  function aplicar(g, a) { if (!g) return; const u = g.userData.tela350, h = Math.max(0.02, u.Hmax * a); [u.tec].concat(u.bordas).forEach((m) => { m.scale.y = h; m.position.y = -u.Dc - h / 2; }); u.barra.position.y = -u.Dc - h - 0.011; u.puxa.position.y = -u.Dc - h - 0.026; }
  function gravar(obj, a, reconstruir) {
    const V = window.View3D, eng = V && V._engine;
    mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === obj.id); if (o) o.tela350 = Object.assign({}, o.tela350 || {}, { aberta: a }); });
    obj.tela350 = Object.assign({}, obj.tela350 || {}, { aberta: a });
    try { const o = V && V._map && (V._map.objects || []).find((x) => x.id === obj.id); if (reconstruir && o && eng) eng.rebuildObjectIncremental(o); if (V && V._map && V._saveMap) V._saveMap('tela de projeção'); else if (window.MapView && MapView._saveMap) MapView._saveMap('tela de projeção'); } catch (e) { /* ignora */ }
  }
  function mover(obj, dir) {
    let st = MOV.get(obj.id);
    if (!dir) { if (st) parar(st, false); return; }
    const d = dados(obj);
    if (!st) { st = { obj, a: Math.max(0.02, Math.min(1, d.aberta)), dir: 0, raf: 0 }; MOV.set(obj.id, st); }
    st.obj = obj; st.v = Math.max(0.005, +d.velocidade || 0.05); st.Hmax = Math.max(0.3, +obj.altura || 1.5);
    if ((dir > 0 && st.a >= 1) || (dir < 0 && st.a <= 0.02)) { som(false); return; }   /* já está no fim de curso: o motor nem gira */
    if (st.dir !== dir) som(true, dir); st.dir = dir; st.t = performance.now();
    if (!st.raf) st.raf = requestAnimationFrame(function passo() {
      const agora = performance.now(), dt = Math.min(1, (agora - st.t) / 1000); st.t = agora;   /* tempo real (com fps baixo a tela não fica mais lenta) */
      st.a = Math.max(0.02, Math.min(1, st.a + st.dir * st.v * dt / st.Hmax));
      if (st.obj.tela350) st.obj.tela350.aberta = st.a; else st.obj.tela350 = { aberta: st.a };   /* posição viva (gravada no mapa ao parar) */
      let g = st.g; if (!g || !g.parent) g = st.g = grupoDe(obj.id); aplicar(g, st.a);
      if ((st.dir > 0 && st.a >= 1) || (st.dir < 0 && st.a <= 0.02)) { st.raf = 0; parar(st, true); return; }
      st.raf = requestAnimationFrame(passo);
    });
  }
  function parar(st, fimDeCurso) { if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; const ia = st.dir; st.dir = 0; MOV.delete(st.obj.id); if (ia) som(false); gravar(st.obj, Math.round(st.a * 1000) / 1000, true); st.fimDeCurso = !!fimDeCurso; }
  const movendo = (id) => { const st = MOV.get(id); return st ? st.dir : 0; };
  /* [352ª] som do motor de passo: onda quadrada na frequência dos passos (acelera de 110 Hz até ~470 Hz), passa-faixa e tique grave */
  const S = { n: 0, nos: null };
  function som(ligar, dir) {
    const A = window.AudioFX; if (!A) return; try { if (A._ensureUnlockListeners) A._ensureUnlockListeners(); } catch (e) { /* ignora */ }
    const ctx = A._ctx; if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (ligar) {
      S.n = Array.from(MOV.values()).filter((x) => x.dir).length + 1;
      const fAlvo = dir < 0 ? 500 : 460;   /* subindo puxa o peso da tela: um pouco mais agudo */
      if (S.nos) { S.nos.o.frequency.cancelScheduledValues(t); S.nos.o.frequency.setValueAtTime(S.nos.o.frequency.value, t); S.nos.o.frequency.linearRampToValueAtTime(fAlvo, t + 0.3); S.nos.o2.frequency.linearRampToValueAtTime(fAlvo / 4, t + 0.3); S.nos.g.gain.cancelScheduledValues(t); S.nos.g.gain.setValueAtTime(S.nos.g.gain.value, t); S.nos.g.gain.linearRampToValueAtTime(0.05, t + 0.1); return; }
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.12);
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(fAlvo, t + 0.45);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 1.4;
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(27, t); o2.frequency.linearRampToValueAtTime(fAlvo / 4, t + 0.45);
      const g2 = ctx.createGain(); g2.gain.value = 0.35; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      o.connect(bp); bp.connect(g); o2.connect(lp); lp.connect(g2); g2.connect(g); g.connect(A.destino ? A.destino('maquinas') : ctx.destination);
      o.start(t); o2.start(t); S.nos = { o, o2, g };
    } else {
      if (Array.from(MOV.values()).some((x) => x.dir)) return;   /* outra tela ainda está mexendo */
      const n = S.nos; S.nos = null; if (!n) return;
      try { n.o.frequency.cancelScheduledValues(t); n.o.frequency.setValueAtTime(n.o.frequency.value, t); n.o.frequency.linearRampToValueAtTime(110, t + 0.22); n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + 0.25); n.o.stop(t + 0.3); n.o2.stop(t + 0.3); } catch (e) { /* ignora */ }
    }
  }
  /* [352ª] aperta o botão do controle: afunda 4 mm por 160 ms e manda o motor */
  function apertar(obj, k, malha) {
    if (malha && malha.userData.z0352 !== undefined) { malha.position.z = malha.userData.z0352 - 0.004; setTimeout(() => { malha.position.z = malha.userData.z0352; }, 160); }
    mover(obj, k === 'sobe' ? -1 : k === 'desce' ? 1 : 0);
  }
  /* abaixa / recolhe (E mirando a tela): [352ª] agora pelo motor, à velocidade dele; se já estiver mexendo, para */
  function alternar(obj) {
    if (movendo(obj.id)) { mover(obj, 0); return; }
    mover(obj, dados(obj).aberta > 0.5 ? -1 : 1);
  }
  if (window.ObjectTypes) ObjectTypes.register(TIPO, {
    malhaPropria: () => true, matchesMesh3D: (o) => o.tipo === TIPO, aplicarMaterial: () => {},
    buildMesh3D(engine, obj, perfil, baseY, wf, cw) { construir(engine, obj, perfil, baseY, wf, cw); },
    panelHtml(obj) { const d = dados(obj); return `<div class="map-panel-field" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px"><b>🎞️ Tela de projeção</b><label class="map-panel-field" title="Quanto da tela está abaixada (0 = recolhida, 100 = toda)"><span>Abaixada</span><input type="range" min="0" max="100" step="5" value="${Math.round(d.aberta * 100)}" id="tp350-ab"></label><div class="tp352-bts" style="display:flex;gap:6px;margin:4px 0">${[['sobe', 'Para cima', '<path d="M12 5l8 14H4z"/>'], ['para', 'Parar', '<rect x="6" y="6" width="12" height="12"/>'], ['desce', 'Para baixo', '<path d="M4 5h16l-8 14z"/>']].map(([k, t, p]) => `<button type="button" class="btn tp352-bt" data-k="${k}" title="${t}" aria-label="${t}" style="min-width:40px"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="none">${p}</svg></button>`).join('')}</div>
      <label class="map-panel-field" title="[352ª] Caixinha de parede com 3 botões (▲ ■ ▼), cabo até o estojo e cabo de força"><input type="checkbox" id="tp352-ctl"${d.controle ? ' checked' : ''}><span>Controle com fio na parede</span></label>
      <label class="map-panel-field"><span>Lado do controle</span><select id="tp352-lado"><option value="1"${d.ctlLado >= 0 ? ' selected' : ''}>direita</option><option value="-1"${d.ctlLado < 0 ? ' selected' : ''}>esquerda</option></select></label>
      <label class="map-panel-field" title="Altura do centro do controle até o piso (m)"><span>Altura do controle (m)</span><input type="number" id="tp352-alt" min="0.5" max="2.2" step="0.05" value="${d.ctlAlt}"></label>
      <label class="map-panel-field" title="Distância da ponta do estojo até o controle (m)"><span>Afastamento (m)</span><input type="number" id="tp352-dist" min="0.08" max="3" step="0.05" value="${d.ctlDist}"></label>
      <label class="map-panel-field" title="Velocidade de subida/descida da tela (padrão 5 cm/s)"><span>Velocidade (cm/s)</span><input type="number" id="tp352-vel" min="0.5" max="100" step="0.5" value="${Math.round(d.velocidade * 1000) / 10}"></label>
      <div style="font-size:12px;opacity:.8">Largura do estojo = Largura; tela toda aberta = Altura; Elevação = altura do estojo. No 3D: E na tela abaixa/recolhe (E de novo para); E num botão do controle aperta o botão.</div></div>`; },
    wirePanel(panel, obj) {
      panel.querySelectorAll('.tp352-bt').forEach((b) => b.addEventListener('click', () => apertar(obj, b.dataset.k, null)));   /* [352ª] */
      const muda = (k, v) => { mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === obj.id); if (o) o.tela350 = Object.assign({}, o.tela350 || {}, { [k]: v }); }); obj.tela350 = Object.assign({}, obj.tela350 || {}, { [k]: v }); try { const V = window.View3D; if (V && V._engine && V._map) { const o = (V._map.objects || []).find((x) => x.id === obj.id); if (o) V._engine.rebuildObjectIncremental(o); } if (window.MapView && MapView._saveMap) MapView._saveMap('tela de projeção'); } catch (e) { /* ignora */ } };
      const ctl = panel.querySelector('#tp352-ctl'); if (ctl) ctl.addEventListener('change', () => muda('controle', ctl.checked));
      [['#tp352-lado', 'ctlLado', 1], ['#tp352-alt', 'ctlAlt', 1], ['#tp352-dist', 'ctlDist', 1], ['#tp352-vel', 'velocidade', 0.01]].forEach(([q, k, f]) => { const e = panel.querySelector(q); if (e) e.addEventListener('change', () => { const v = parseFloat(String(e.value).replace(',', '.')) * f; if (isFinite(v) && v > 0) muda(k, v); }); });   /* velocidade: o campo é em cm/s, gravada em m/s */
      const r = panel.querySelector('#tp350-ab'); if (r) r.addEventListener('change', () => { mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === obj.id); if (o) o.tela350 = Object.assign({}, o.tela350 || {}, { aberta: (+r.value || 0) / 100 }); }); try { const V = window.View3D; if (V && V._engine && V._map) { const o = (V._map.objects || []).find((x) => x.id === obj.id); if (o) V._engine.rebuildObjectIncremental(o); } if (window.MapView && MapView._saveMap) MapView._saveMap('tela de projeção'); } catch (e) { /* ignora */ } }); },
  });
  function ganchoE() { if (!window.Interacao || !Interacao.registrar) return false; Interacao.registrar({ id: 'tela-projecao350', prioridade: 24, alvo(m) { if (!m || !m.obj || m.obj.tipo !== TIPO) return null; const pt = m.parte && /^ctl352-/.test(m.parte) ? m.parte.slice(7) : null;   /* [352ª] botão do controle mirado */
      if (pt) return { rotulo: pt === 'sobe' ? 'apertar ▲ (para cima)' : pt === 'desce' ? 'apertar ▼ (para baixo)' : 'apertar ■ (parar)', executar: () => apertar(m.obj, pt, m.malha) };
      if (movendo(m.obj.id)) return { rotulo: 'parar a tela de projeção', executar: () => mover(m.obj, 0) };
      const ab = dados(m.obj).aberta > 0.5; return { rotulo: ab ? 'recolher a tela de projeção' : 'abaixar a tela de projeção', executar: () => alternar(m.obj) }; } }); return true; }
  let n = 0; const iv = setInterval(() => { if (ganchoE() || ++n > 60) clearInterval(iv); }, 300);
  window.TelaProjecao350 = { dados, alternar, mover, apertar, movendo, _mov: MOV };   /* [352ª] mover(obj, -1 sobe | 0 para | 1 desce) */
})();
