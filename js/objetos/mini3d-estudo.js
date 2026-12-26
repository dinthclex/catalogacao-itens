/* =====================================================================================================================
 * js/objetos/mini3d-estudo.js — [323ª rodada, 02/11/2026] PALCO 3D LEVE PARA OS MODOS ESTUDO (window.Mini3D)
 *
 * Usado pelos esquemáticos 3D pedidos nesta rodada — a tela do tubo com as tríades, a rede elétrica (gerador → transmissão → poste → casa),
 * o CD/DVD (trilha, pits, laser e a gravação), a fita cassete (rolos, cabeçote) e a fabricação da placa de circuito. Diferente do 3D do
 * cenário (Engine3D, pesado), aqui é um WebGLRenderer pequeno com a cena montada por quem chama:
 *   const P = Mini3D.criar(elementoPai, { fundo, alvo:[x,y,z], dist, yaw, pitch, aoQuadro(dt, t, P) })
 *   P.T (three.js), P.cena, P.cam, P.rotulo(obj3d, texto), P.focar([x,y,z], dist), P.destruir()
 * Órbita: botão esquerdo gira, direito/meio (ou Shift) arrasta, roda aproxima. O laço para quando o elemento sai da página.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  function criar(pai, opc) {
    const o = opc || {}, T = window.THREE; if (!T || !pai) return null;
    const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;overflow:hidden;touch-action:none';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    const rot = document.createElement('div'); rot.style.cssText = 'position:absolute;inset:0;pointer-events:none;font:11px system-ui,sans-serif';
    box.appendChild(cv); box.appendChild(rot);
    if (getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
    pai.appendChild(box);
    let ren; try { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, preserveDrawingBuffer: !!o.preservar }); } catch (e) { box.remove(); return null; }
    ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); if (T.SRGBColorSpace) ren.outputColorSpace = T.SRGBColorSpace;
    const cena = new T.Scene(); cena.background = new T.Color(o.fundo != null ? o.fundo : 0x0b1220);
    cena.add(new T.HemisphereLight(0xdbeafe, 0x1e293b, 0.9)); const sol = new T.DirectionalLight(0xffffff, 1.1); sol.position.set(3, 6, 4); cena.add(sol);
    const cam = new T.PerspectiveCamera(o.fov || 40, 1, 0.001, 5000);
    const P = { T, ren, cena, cam, box, cv, vivo: true, t: 0, lento: 1, pausa: false, orb: { alvo: new T.Vector3(...(o.alvo || [0, 0, 0])), yaw: o.yaw != null ? o.yaw : 0.7, pitch: o.pitch != null ? o.pitch : 0.35, d: o.dist || 3 }, alvoTo: null, dTo: null, rotulos: [] };
    P.rotulo = (obj, texto, cor) => { const d = document.createElement('div'); d.textContent = texto; d.style.cssText = 'position:absolute;transform:translate(-50%,-120%);background:' + (cor || 'rgba(250,204,21,.92)') + ';color:#0f172a;padding:1px 6px;border-radius:9px;white-space:nowrap'; rot.appendChild(d); const r = { d, obj }; P.rotulos.push(r); return r; };
    P.limparRotulos = () => { P.rotulos.forEach((r) => r.d.remove()); P.rotulos = []; };
    /* [326ª] "No modo estudo do rádio, no 3D, deve ter um botão que ativa/desativa a exibição daqueles textos que ficam junto no 3D. Às vezes
       são tantos que cobrem o desenho 3D." — botão 🏷 no canto do 3D (vale para todos os estudos com 3D): esconde/mostra as etiquetas e os
       textos 3D (M.texto); lembrado neste navegador */
    P.ocultos = (() => { try { return localStorage.getItem('mini3d.textos326') === 'off'; } catch (e) { return false; } })();
    const btT = document.createElement('button'); btT.type = 'button'; btT.dataset.textos326 = '1';
    btT.style.cssText = 'position:absolute;top:6px;right:6px;z-index:3;font:12px system-ui,sans-serif;padding:3px 8px;border-radius:7px;border:1px solid #475569;background:rgba(15,23,42,.82);color:#e2e8f0;cursor:pointer;display:none';
    const rotBt = () => { btT.textContent = P.ocultos ? '🏷 Mostrar textos' : '🏷 Ocultar textos'; btT.title = P.ocultos ? 'Mostrar as etiquetas e os textos do 3D' : 'Esconder as etiquetas e os textos do 3D (quando cobrem o desenho)'; };
    P.aplicarTextos = () => { cena.traverse((x) => { if (!x.userData || !x.userData.texto326) return; if (P.ocultos) { if (x.userData.vis326 == null) { x.userData.vis326 = x.visible; } x.visible = false; } else if (x.userData.vis326 != null) { x.visible = x.userData.vis326; x.userData.vis326 = null; } }); };
    P.alternarTextos = (v) => { P.ocultos = v != null ? !!v : !P.ocultos; try { localStorage.setItem('mini3d.textos326', P.ocultos ? 'off' : 'on'); } catch (e) { /* ignora */ } rotBt(); P.aplicarTextos(); };
    btT.addEventListener('pointerdown', (e) => e.stopPropagation()); btT.addEventListener('click', (e) => { e.stopPropagation(); P.alternarTextos(); });
    rotBt(); box.appendChild(btT);
    /* [375ª H] a câmera de cada palco fica como estava ao trocar de aba e voltar (o palco 3D é desmontado e remontado) */
    const kV = JSON.stringify([o.alvo, o.dist, o.yaw, o.pitch]), mV = pai._vistas375 || (pai._vistas375 = {});
    if (mV[kV]) { P.orb.alvo.set(...mV[kV].a); P.orb.yaw = mV[kV].y; P.orb.pitch = mV[kV].p; P.orb.d = mV[kV].d; }
    P.focar = (alvo, dist) => { P.alvoTo = new T.Vector3(...alvo); P.dTo = dist; };
    P.esvaziar = () => { P.limparRotulos(); [...cena.children].forEach((c) => { if (c.isLight) return; cena.remove(c); c.traverse((x) => { if (x.geometry) x.geometry.dispose(); const m = x.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { if (mm.map) mm.map.dispose(); mm.dispose(); }); }); }); };
    /* órbita */
    let arr = null;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => { if (e.button === 1) e.preventDefault(); arr = { x: e.clientX, y: e.clientY, yaw: P.orb.yaw, pitch: P.orb.pitch, pan: e.button !== 0 || e.shiftKey, alvo: P.orb.alvo.clone() }; P.alvoTo = null; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    cv.addEventListener('pointermove', (e) => { if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (arr.pan) { const dir = new T.Vector3(); cam.getWorldDirection(dir); const lat = new T.Vector3(-dir.z, 0, dir.x).normalize(), k = P.orb.d * 0.0018; P.orb.alvo.copy(arr.alvo).addScaledVector(lat, -dx * k).add(new T.Vector3(0, dy * k, 0)); } else { P.orb.yaw = arr.yaw - dx * 0.008; P.orb.pitch = Math.max(-1.45, Math.min(1.52, arr.pitch + dy * 0.006)); } });
    cv.addEventListener('pointerup', () => { arr = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); P.dTo = null; P.orb.d = Math.max(o.distMin || 0.002, Math.min(o.distMax || 3000, P.orb.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); }, { passive: false });
    let t0 = performance.now(), raf = 0;
    const v = new T.Vector3();
    const quadro = () => {
      if (!P.vivo) return; if (!box.isConnected) { P.destruir(); return; }
      if (!box.clientWidth) { t0 = performance.now(); raf = requestAnimationFrame(quadro); return; }   /* [375ª H] aba escondida: parada */
      const ag = performance.now(), dt0 = Math.min(0.1, (ag - t0) / 1000); t0 = ag; const dt = P.pausa ? 0 : dt0 / (P.lento || 1); P.t += dt;
      const w = box.clientWidth, h = box.clientHeight;
      if (w > 0 && h > 0) { const s = ren.getSize(new T.Vector2()); if (s.x !== w || s.y !== h) { ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
      const O = P.orb; if (P.alvoTo) O.alvo.lerp(P.alvoTo, 0.12); if (P.dTo) O.d += (P.dTo - O.d) * 0.12;
      cam.position.set(O.alvo.x + Math.sin(O.yaw) * Math.cos(O.pitch) * O.d, O.alvo.y + Math.sin(O.pitch) * O.d, O.alvo.z + Math.cos(O.yaw) * Math.cos(O.pitch) * O.d);
      cam.near = Math.max(0.0005, O.d * 0.005); cam.far = Math.max(50, O.d * 200); cam.lookAt(O.alvo); cam.updateProjectionMatrix();
      if (o.aoQuadro) { try { o.aoQuadro(dt, P.t, P, dt0); } catch (e) { if (!P._e) { P._e = true; console.warn('[Mini3D]', e); } } }
      try { ren.render(cena, cam); } catch (e) { /* contexto perdido */ }
      if (((P._n326 = (P._n326 || 0) + 1) % 30) === 1) { let tem = P.rotulos.length > 0; if (!tem) cena.traverse((x) => { if (!tem && x.userData && x.userData.texto326) tem = true; }); btT.style.display = tem ? 'block' : 'none'; if (P.ocultos) P.aplicarTextos(); }
      P.rotulos.forEach((r) => { if (P.ocultos) { r.d.style.display = 'none'; return; } if (!r.obj.visible) { r.d.style.display = 'none'; return; } r.obj.getWorldPosition(v); v.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { r.d.style.display = 'none'; return; } r.d.style.display = 'block'; r.d.style.left = ((v.x + 1) / 2 * w) + 'px'; r.d.style.top = ((1 - v.y) / 2 * h) + 'px'; });
      raf = requestAnimationFrame(quadro);
    };
    P.destruir = () => { if (!P.vivo) return; P.vivo = false; { const O = P.orb; mV[kV] = { a: O.alvo.toArray(), y: O.yaw, p: O.pitch, d: O.d }; } cancelAnimationFrame(raf); try { P.esvaziar(); ren.dispose(); ren.forceContextLoss && ren.forceContextLoss(); } catch (e) { /* ignora */ } box.remove(); };
    raf = requestAnimationFrame(quadro);
    return P;
  }
  /* utilidades de geometria comuns */
  const M = {
    mat(T, cor, ex) { return new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.55, metalness: 0.1 }, ex || {})); },
    basico(T, cor, ex) { return new T.MeshBasicMaterial(Object.assign({ color: cor }, ex || {})); },
    caixa(T, w, h, d, mat, x, y, z) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; },
    cil(T, r0, r1, h, mat, x, y, z, seg) { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 24), mat); m.position.set(x || 0, y || 0, z || 0); return m; },
    linha(T, pts, cor, ex) { const g = new T.BufferGeometry().setFromPoints(pts.map((p) => (p.isVector3 ? p : new T.Vector3(p[0], p[1], p[2])))); return new T.Line(g, new T.LineBasicMaterial(Object.assign({ color: cor }, ex || {}))); },
    tubo(T, pts, r, mat, seg) { const c = new T.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new T.Vector3(p[0], p[1], p[2])))); return new T.Mesh(new T.TubeGeometry(c, seg || Math.max(8, pts.length * 8), r, 8, false), mat); },
    texto(T, txt, opc) { const o = opc || {}, cv = document.createElement('canvas'), g = cv.getContext('2d'), tam = o.tam || 40; g.font = (o.peso || 'bold') + ' ' + tam + 'px system-ui'; const w = Math.ceil(g.measureText(txt).width) + 16; cv.width = w; cv.height = tam + 16; g.font = (o.peso || 'bold') + ' ' + tam + 'px system-ui'; if (o.fundo) { g.fillStyle = o.fundo; g.fillRect(0, 0, w, cv.height); } g.fillStyle = o.cor || '#e2e8f0'; g.textBaseline = 'middle'; g.fillText(txt, 8, cv.height / 2); const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: o.depthTest !== false, transparent: true })); const k = (o.altura || 0.1) / cv.height; s.scale.set(w * k, cv.height * k, 1); s.userData.texto326 = true; return s; },
  };
  /** o three.js só é carregado quando o 3D abre pela 1ª vez: espere por ele antes de criar o palco */
  function pronto() { if (window.THREE) return Promise.resolve(window.THREE); if (window.Engine3D && Engine3D._loadThree) return Engine3D._loadThree().then(() => window.THREE); return Promise.reject(new Error('three.js indisponível')); }
  window.Mini3D = { criar, M, pronto };
})();
