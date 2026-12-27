/* js/core/CustomMirrorSystem.js — [177ª rodada, 06/10/2026] ESPELHOS PLANOS REALISTAS (window.CustomMirrorSystem), tipo 'espelho_banheiro'.
 *
 * Pedido ("prompt-IA espelhos.txt"): reflexo por PLANO (como o THREE.Reflector oficial), nunca CubeCamera (6 renders por quadro).
 *   • O app não usa módulos ES (abre em file:///, sem bundler), então o Reflector de three/examples/jsm/objects/Reflector.js foi reescrito aqui em
 *     JavaScript global, com o mesmo algoritmo:
 *       - câmera virtual = reflexo da câmera do usuário pelo plano do espelho (posição, alvo e "up" refletidos);
 *       - matriz de textura (bias 0,5 · projeção · view · model) projeta o render target na superfície;
 *       - plano de corte OBLÍQUO na projeção (Lengyel): o que está ATRÁS do espelho não aparece no reflexo.
 *   • WebGLRenderTarget de 512 (celular/qualidade baixa) ou 1024 px no lado maior, na proporção do espelho.
 *   • recursion: 0 — durante o render de um espelho TODOS os espelhos ficam invisíveis (nada de espelho dentro de espelho em cascata).
 *   • updateMirror(camera), a cada quadro:
 *       - mais longe que "Reflexo até" → mesh.visible = false (fica o "vidro" cinza de reserva);
 *       - câmera atrás do plano ou olhando para o lado oposto (produto escalar) → congela a textura (não renderiza);
 *       - fora do frustum → o próprio Three não chama o onBeforeRender.
 *     Além disso, no máximo 1 render por espelho por quadro.
 *   • Modo Edição/Debug (View3D._modelarObjetosHabilitado / InfraDebug): contorno ciano em volta do espelho.
 *   • [379ª] A PASSADA DO REFLEXO (pedido: "Dedique-se as otimizações e correções do projeto."). O reflexo era desenhado NO MEIO do desenho da vista, de dentro do onBeforeRender do
 *     espelho, e tinha três problemas medidos:
 *       1. com a célula única, as células que a câmera não vê já estavam fora do desenho: o espelho do banheiro refletia o cômodo sem a parede de trás e sem os armários;
 *       2. a imagem do reflexo tem a mesma abertura da câmera e era desenhada INTEIRA, embora o espelho ocupe um pedaço dela: a fachada de vidro de um prédio a 70 m custava 60 a 80 ms
 *          por quadro (metade do quadro, na cidade com metrô) e ainda ficava borrada, porque os 512 pontos eram da tela toda;
 *       3. duas passadas encaixadas fazem o three.js religar as luzes em cada material, duas vezes por quadro, e as células liam as lâmpadas da outra passada.
 *     Agora ela vem ANTES do desenho da vista (Engine3D._presentFrame → antesDoQuadro), com a sua própria escolha de células; a projeção é recortada no retângulo que o espelho ocupa na
 *     tela, então só se desenha o que aparece nele, no tamanho em que aparece; e o ritmo é medido: em placa de vídeo, a cada quadro; quando pesa, até 30 % do tempo com a câmera
 *     andando (50 % num espelho grande na tela) e 12 % com ela parada. Configurações 3D › 🪞 Espelhos, metais e vidros › "Atualização do reflexo" (MapConfig ritmoEspelho379 = 'sempre' → a cada quadro).
 *   • ASCII: "esp" na legenda de banheiro → encosta na parede mais próxima, virado para fora.
 *   • Persistência: largura/altura/elevação/moldura no próprio objeto (IndexedDB via DB.saveMap).
 *   • dispose(): geometria, material e render target (GPU) quando o espelho sai da cena, é refeito, ou o mapa/chunk muda.
 * Dados: obj.largura, obj.altura (do vidro + moldura), obj.espelho = { moldura:'madeira'|'aluminio'|'bisote', qualidade:'auto'|512|1024, cor }.
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos;
  const MAX_DIST = 25;   /* [182ª] padrão 25 m (era 10): "o espelho deve continuar refletindo por uma distância maior"; ajustável em Configurações 3D › Espelhos e metais */
  const distMax = () => { const v = +(((window.MapConfig && MapConfig._cache) || {}).distanciaEspelho3D); const f = window.AdaptEspelhoFator346 == null ? 1 : +window.AdaptEspelhoFator346; return (v > 0 ? v : MAX_DIST) * f; };   /* [346ª] campo adaptativo "Espelhos": 100 % → 50 % → 25 % → 0 (sem reflexo) — js/adaptativo-prioridades.js */
  const _rt = new Map();   /* id → runtime { mesh, reserva, contorno, alvo, camVirtual, visto, congelado, dispose } */
  const dados = (o) => Object.assign({ moldura: 'madeira', qualidade: 'auto', cor: '#7f7f7f' }, o.espelho || {});
  const dims = (o) => ({ W: Math.max(0.2, +o.largura || 1.6), H: Math.max(0.2, +o.altura || 0.6), D: 0.035 });
  const ehMovel = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || Math.min(screen.width || 9999, screen.height || 9999) < 700;

  const VS = ['uniform mat4 textureMatrix;', 'varying vec4 vUv;', '#include <common>', '#include <logdepthbuf_pars_vertex>',
    'void main() {', '  vUv = textureMatrix * vec4( position, 1.0 );', '  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );', '  #include <logdepthbuf_vertex>', '}'].join('\n');
  const FS = ['uniform vec3 color;', 'uniform sampler2D tDiffuse;', 'uniform vec4 limite;', 'uniform float opacidadeReflexo;', 'varying vec4 vUv;', '#include <logdepthbuf_pars_fragment>',
    'float blendOverlay( float base, float blend ) { return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) ); }',
    'vec3 blendOverlay( vec3 base, vec3 blend ) { return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) ); }',
    'void main() {', '  #include <logdepthbuf_fragment>', '  vec4 base = texture2D( tDiffuse, clamp( vUv.xy / vUv.w, limite.xy, limite.zw ) );', '  gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');

  /* ───────── [379ª] a passada do reflexo ───────── */
  const TODOS = new Set(), RM = { q: 0, t: 0, fez: 0, com: 0, sem: 0, nc: 0, ns: 0, tSem: 0, tf: 0, custo: 0, intervalo: 0, passadas: 0 }; let emPasse = false, AUX = null;
  /* os espelhos da cena que fechou saem da conta: sem alvo e "à vista" pela posição antiga, pediam passadas de reflexo na visita seguinte */
  window.addEventListener('od:motor-fechado', () => [...TODOS].forEach((r) => { let p = r.mesh; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { try { r.dispose(); } catch (e) { TODOS.delete(r); } } }));
  const cfg0 = () => (window.MapConfig && MapConfig._cache) || {};
  const porSoftware = (E) => !!(window.CelulaUnica378 && CelulaUnica378.porSoftware && CelulaUnica378.porSoftware(E));

  /** Cria a superfície refletora (malha + câmera virtual + imagem sob demanda). opc.tam = maior lado da imagem do reflexo. */
  function criarRefletor(T, W, H, opc) {
    const geo = new T.PlaneGeometry(W, H), mat = new T.ShaderMaterial({ uniforms: { color: { value: new T.Color(opc.cor || 0x7f7f7f) }, tDiffuse: { value: null }, textureMatrix: { value: new T.Matrix4() }, limite: { value: new T.Vector4(0, 0, 1, 1) }, opacidadeReflexo: { value: 1 } }, vertexShader: VS, fragmentShader: FS });
    const mesh = new T.Mesh(geo, mat); mesh.userData.parte = 'reflexo'; mesh.userData.espelho = true;
    const rt = { mesh, W, H, lado: opc.tam || 1024, alvo: null, camVirtual: new T.PerspectiveCamera(), visto: -9, tf: 0, perto: false, fr: new T.Frustum(), congelado: false, longe: false, renders: 0,
      plano: new T.Plane(), normal: new T.Vector3(), posRef: new T.Vector3(), posCam: new T.Vector3(), rot: new T.Matrix4(), olhar: new T.Vector3(), vista: new T.Vector3(), alvoV: new T.Vector3(), q: new T.Vector4(), clip: new T.Vector4() };
    rt.camVirtual.userData.espelhoVirtual = true;
    /* só anota que a câmera do usuário desenhou este espelho (passou pelo campo de visão e não está atrás de parede): a passada dele é feita antes do próximo quadro */
    mesh.onBeforeRender = function (renderer, scene, camera) { if (emPasse) return; const eng = window.View3D && View3D._engine; if (eng && eng.camera3 && camera !== eng.camera3) return; rt.visto = RM.q; };
    rt.dispose = () => { TODOS.delete(rt); geo.dispose(); mat.dispose(); if (rt.alvo) { rt.alvo.dispose(); rt.alvo = null; } };
    TODOS.add(rt); return rt;
  }

  /** retângulo do espelho na imagem da câmera virtual, de -1 a 1; null se ele não aparece */
  function retangulo(rt, vc) {
    const A = AUX, M = A.m.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse).multiply(rt.mesh.matrixWorld), e = M.elements, w = rt.W / 2, h = rt.H / 2; let q = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [e[0] * x + e[4] * y + e[12], e[1] * x + e[5] * y + e[13], e[2] * x + e[6] * y + e[14], e[3] * x + e[7] * y + e[15]]);
    for (const f of [(v) => v[3] + v[2], (v) => v[3] + v[0], (v) => v[3] - v[0], (v) => v[3] + v[1], (v) => v[3] - v[1]]) {   /* corta na frente da câmera e nos quatro lados da tela */
      const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = f(a), db = f(b); if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push(a.map((v, k) => v + (b[k] - v) * t)); } } q = o; if (q.length < 3) return null;
    }
    let x0 = 1, y0 = 1, x1 = -1, y1 = -1; for (const v of q) { if (!(v[3] > 1e-6)) return [-1, -1, 1, 1]; const x = v[0] / v[3], y = v[1] / v[3]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1];
  }

  /** desenha o que um espelho reflete para a câmera de agora; devolve false se ele não aparece */
  function refletir(E, rt) {
    const T = E.THREE, R = E.renderer, camera = E.camera3, mesh = rt.mesh, mat = mesh.material; if (!AUX) AUX = { m: new T.Matrix4(), tam: new T.Vector2() };
    mesh.updateWorldMatrix(true, false); rt.posRef.setFromMatrixPosition(mesh.matrixWorld); rt.posCam.setFromMatrixPosition(camera.matrixWorld);
    rt.rot.extractRotation(mesh.matrixWorld); rt.normal.set(0, 0, 1).applyMatrix4(rt.rot);
    rt.vista.subVectors(rt.posRef, rt.posCam); if (rt.vista.dot(rt.normal) > 0) return false;   /* câmera atrás do espelho */
    rt.vista.reflect(rt.normal).negate(); rt.vista.add(rt.posRef);
    rt.rot.extractRotation(camera.matrixWorld); rt.olhar.set(0, 0, -1).applyMatrix4(rt.rot); rt.olhar.add(rt.posCam);
    rt.alvoV.subVectors(rt.posRef, rt.olhar); rt.alvoV.reflect(rt.normal).negate(); rt.alvoV.add(rt.posRef);
    const vc = rt.camVirtual; vc.position.copy(rt.vista); vc.up.set(0, 1, 0); vc.up.applyMatrix4(rt.rot); vc.up.reflect(rt.normal); vc.lookAt(rt.alvoV);
    vc.near = camera.near; vc.far = camera.far; vc.fov = camera.fov; vc.zoom = camera.zoom; vc.aspect = camera.aspect; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
    /* só o pedaço da imagem em que o espelho aparece, com folga para a câmera continuar girando até a próxima passada */
    const q = retangulo(rt, vc); if (!q) return false; let pw = E._rtPixelW, ph = E._rtPixelH; if (!(pw > 1 && ph > 1)) { R.getDrawingBufferSize(AUX.tam); pw = AUX.tam.x; ph = AUX.tam.y; }
    const fx = Math.max(4 / pw, (RM.intervalo > 20 ? 0.12 : 0.03) * (q[2] - q[0])), fy = Math.max(4 / ph, (RM.intervalo > 20 ? 0.12 : 0.03) * (q[3] - q[1])), x0 = Math.max(-1, q[0] - fx), y0 = Math.max(-1, q[1] - fy), x1 = Math.min(1, q[2] + fx), y1 = Math.min(1, q[3] + fy);
    let sw = (x1 - x0) / 2 * pw, sh = (y1 - y0) / 2 * ph; { const k = Math.min(1, rt.lado / Math.max(sw, sh)); sw = Math.max(2, Math.ceil(sw * k)); sh = Math.max(2, Math.ceil(sh * k)); }
    let A = rt.alvo; if (!A || A.width < sw || A.height < sh || (A.width * A.height > 6 * sw * sh && ++rt.sobra > 90)) {
      const soft = porSoftware(E), ar = (v) => Math.min(rt.lado, Math.ceil(v * 1.15 / 32) * 32); if (A) A.dispose(); rt.sobra = 0;
      A = rt.alvo = new T.WebGLRenderTarget(Math.max(sw, ar(sw)), Math.max(sh, ar(sh)), { samples: soft ? 0 : 4, type: T.HalfFloatType, generateMipmaps: false }); mat.uniforms.tDiffuse.value = A.texture;
    }
    { const e = vc.projectionMatrix.elements, sx = 2 / (x1 - x0), sy = 2 / (y1 - y0), tx = -(x1 + x0) / (x1 - x0), ty = -(y1 + y0) / (y1 - y0); for (let c = 0; c < 16; c += 4) { e[c] = sx * e[c] + tx * e[c + 3]; e[c + 1] = sy * e[c + 1] + ty * e[c + 3]; } }
    const bx = sw / A.width / 2, by = sh / A.height / 2, tm = mat.uniforms.textureMatrix.value; tm.set(bx, 0, 0, bx, 0, by, 0, by, 0, 0, 0.5, 0.5, 0, 0, 0, 1); tm.multiply(vc.projectionMatrix); tm.multiply(vc.matrixWorldInverse); tm.multiply(mesh.matrixWorld);
    mat.uniforms.limite.value.set(0.5 / A.width, 0.5 / A.height, (sw - 0.5) / A.width, (sh - 0.5) / A.height);
    // plano de corte oblíquo (Eric Lengyel, "Oblique View Frustum Depth Projection and Clipping")
    rt.plano.setFromNormalAndCoplanarPoint(rt.normal, rt.posRef); rt.plano.applyMatrix4(vc.matrixWorldInverse);
    rt.clip.set(rt.plano.normal.x, rt.plano.normal.y, rt.plano.normal.z, rt.plano.constant);
    const e = vc.projectionMatrix.elements;
    rt.q.x = (Math.sign(rt.clip.x) + e[8]) / e[0]; rt.q.y = (Math.sign(rt.clip.y) + e[9]) / e[5]; rt.q.z = -1.0; rt.q.w = (1.0 + e[10]) / e[14];
    rt.clip.multiplyScalar(2.0 / rt.clip.dot(rt.q)); e[2] = rt.clip.x; e[6] = rt.clip.y; e[10] = rt.clip.z + 1.0 - 0.003; e[14] = rt.clip.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    rt.fr.setFromProjectionMatrix(AUX.m.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse)); rt.perto = rt.posRef.distanceTo(rt.posCam) - Math.hypot(rt.W, rt.H) / 2 < 25; rt.area = (q[2] - q[0]) * (q[3] - q[1]) / 4;
    // sem espelho dentro de espelho: todos somem durante a passada (fica o vidro de reserva). As matrizes são as do último quadro: a vista, logo depois, refaz todas
    const cena = E.scene, ceu = E._envFX && E._envFX.ceu, pc = ceu && ceu.position.clone(), some = []; TODOS.forEach((r) => { if (r.mesh.visible) { r.mesh.visible = false; some.push(r.mesh); } });
    const atual = R.getRenderTarget(), xr = R.xr && R.xr.enabled, sombra = R.shadowMap.autoUpdate, mw = cena.matrixWorldAutoUpdate; emPasse = true;
    if (R.xr) R.xr.enabled = false; R.shadowMap.autoUpdate = false; cena.matrixWorldAutoUpdate = false; A.viewport.set(0, 0, sw, sh); A.scissor.set(0, 0, sw, sh); A.scissorTest = true;
    if (ceu) { ceu.position.copy(vc.position); ceu.updateMatrixWorld(true); }   /* a abóbada do céu tem 10 m e acompanha quem olha: sem isto, o reflexo saía com uma cor só no lugar do céu */
    try { R.setRenderTarget(A); R.state.buffers.depth.setMask(true); if (R.autoClear === false) R.clear(); R.render(cena, vc); rt.renders++; }
    finally { emPasse = false; if (ceu) { ceu.position.copy(pc); ceu.updateMatrixWorld(true); } if (R.xr) R.xr.enabled = xr; R.shadowMap.autoUpdate = sombra; cena.matrixWorldAutoUpdate = mw; R.setRenderTarget(atual); some.forEach((m) => { m.visible = true; }); }
    return true;
  }

  /** aparece na vista? (dentro da cena desta vista, com tudo o que o contém à mostra) */
  function naVista(E, rt) { if (rt.congelado || rt.longe) return false; for (let p = rt.mesh; p; p = p.parent) { if (p.visible === false) return false; if (p === E.scene) return true; } return false; }

  /** chamado pelo motor antes de desenhar a vista (js/engine3d.js, _presentFrame) */
  function antesDoQuadro(E) {
    if (!TODOS.size || emPasse) return; const V = window.View3D; if (!E.camera3 || !E.scene || !V || V._engine !== E || E.mode === 'wireframe') return;
    const ag = performance.now(), dt = ag - RM.t; RM.q++; RM.t = ag;
    if (dt > 0 && dt < 700) { if (RM.fez) { RM.com = RM.nc++ ? RM.com * 0.8 + dt * 0.2 : dt; } else { RM.sem = RM.ns++ ? RM.sem * 0.8 + dt * 0.2 : dt; RM.tSem = ag; } } RM.fez = 0;
    let L = null; TODOS.forEach((r) => { if ((r.visto >= RM.q - 1 || !r.alvo) && naVista(E, r)) (L || (L = [])).push(r); }); if (!L) return;
    const novo = L.some((r) => !r.alvo), sempre = cfg0().ritmoEspelho379 === 'sempre'; RM.custo = RM.nc > 1 && RM.ns > 1 ? Math.max(0, RM.com - RM.sem) : 0; let ar = 0; L.forEach((r) => { ar = Math.max(ar, r.area || 0); });
    const q = E._mv378, anda = !!(q && ag - q.t < 400); RM.intervalo = sempre || RM.custo < 1.5 ? 0 : Math.min(1000, RM.custo / (anda ? (ar > 0.08 ? 0.5 : 0.3) : 0.12));
    if (!novo && !sempre) { if (ag - RM.tf < RM.intervalo) return; if (RM.com > 24 && ag - RM.tSem > 1500) return; }   /* de tempos em tempos, um quadro sem o reflexo, para saber quanto ele custa */
    if (RM.custo >= 1.5 && !sempre && L.length > 1) { L.sort((a, b) => (a.alvo ? a.tf : 0) - (b.alvo ? b.tf : 0)); L.length = 1; }   /* pesou: um espelho por vez, o que está há mais tempo sem atualizar */
    for (const r of L) { let fez = false; try { fez = refletir(E, r); } catch (er) { r.congelado = true; if (!RM.erro) { RM.erro = String(er && er.stack || er).slice(0, 300); console.warn('[379ª] reflexo', er); } } if (fez) { r.tf = RM.tf = ag; RM.fez = 1; RM.passadas++; } }
  }
  /** o que os espelhos à mostra estão vendo: o corte por setor do motor não pode esconder o que só aparece no reflexo */
  function vistas(E) { if (!TODOS.size) return null; let L = null; TODOS.forEach((r) => { if (r.perto && r.alvo && r.visto >= RM.q - 2 && !r.congelado && !r.longe) (L || (L = [])).push(r.fr); }); return L; }

  function construir(engine, obj, baseY, wf, cw) {
    const I = IT(), T = engine.THREE, g = I.grupo(engine, obj, baseY), d = dados(obj), { W, H, D } = dims(obj);
    const antigo = _rt.get(obj.id); if (antigo) { antigo.dispose(); _rt.delete(obj.id); }
    const mold = d.moldura === 'bisote' ? 0 : d.moldura === 'aluminio' ? 0.025 : 0.06, zb = -D / 2;
    const matMold = wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : d.moldura === 'aluminio' ? new T.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.35, metalness: 0.8 }) : new T.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.6, metalness: 0 });
    if (mold > 0) [[0, H / 2 - mold / 2, W, mold], [0, -H / 2 + mold / 2, W, mold], [-W / 2 + mold / 2, 0, mold, H - 2 * mold], [W / 2 - mold / 2, 0, mold, H - 2 * mold]].forEach(([x, y, w, h]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, D), matMold); m.position.set(x, H / 2 + y, 0); m.userData.parte = 'moldura'; m.castShadow = true; g.add(m); });
    const vw = W - 2 * mold - 0.004, vh = H - 2 * mold - 0.004;
    // vidro de reserva (aparece quando o reflexo está desligado: longe, wireframe, ou sem WebGL2)
    const reserva = new T.Mesh(new T.PlaneGeometry(vw, vh), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial({ color: 0x9ea7ae, roughness: 0.18, metalness: 0.1 })   /* [182ª] vidro cinza claro (antes metálico, ficava escuro sem reflexo) */);
    reserva.position.set(0, H / 2, zb + 0.012); if (reserva.material.polygonOffset !== undefined) { reserva.material.polygonOffset = true; reserva.material.polygonOffsetFactor = -1; reserva.material.polygonOffsetUnits = -2; } reserva.userData.parte = 'vidro';   /* [180ª] à frente do fundo (que vai até zb + 0,006) — antes ficava escondido atrás dele */ g.add(reserva);
    const fundo = new T.Mesh(new T.BoxGeometry(W, H, 0.004), matMold); fundo.position.set(0, H / 2, zb + 0.002); g.add(fundo);   /* [183ª] fundo mais fino: com o vidro a 0,4–1 mm da face dele havia z-fighting e, a poucos metros, o espelho ficava MARROM (cor do fundo/moldura) */
    if (!wf) {
      const tam = d.qualidade === 'auto' ? (ehMovel() ? 512 : 1024) : (+d.qualidade || 1024);
      const r = criarRefletor(T, vw, vh, { tam, cor: d.cor }); r.mesh.position.set(0, H / 2, zb + 0.02);   /* [183ª] 2 cm à frente do fundo (antes 1 mm → z-fighting de longe) */ r.mesh.material.polygonOffset = true; r.mesh.material.polygonOffsetFactor = -2; r.mesh.material.polygonOffsetUnits = -4; g.add(r.mesh);
      const cont = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W + 0.02, H + 0.02, D + 0.02)), new T.LineBasicMaterial({ color: 0x22d3ee })); cont.position.set(0, H / 2, 0); cont.visible = false; cont.userData.semPick = true; cont.raycast = () => {}; g.add(cont);
      r.reserva = reserva; r.contorno = cont; r.g = g; r.obj = obj; _rt.set(obj.id, r);
    }
    I.pick(engine, obj, g, W, H, D, baseY + H / 2);
    return g;
  }

  /** Culling por espelho (chamado a cada quadro com a câmera do usuário). */
  function updateMirror(r, camera, edicao) {
    const T = window.THREE, p = new T.Vector3(), n = new T.Vector3(), cp = new T.Vector3(), dir = new T.Vector3();
    r.mesh.getWorldPosition(p); n.set(0, 0, 1).transformDirection(r.mesh.matrixWorld); camera.getWorldPosition(cp); camera.getWorldDirection(dir);
    const dist = p.distanceTo(cp); r.longe = dist > distMax(); r.mesh.visible = !r.longe;   /* longe: some o reflexo, fica o vidro de reserva */
    const naFrente = cp.clone().sub(p).dot(n) > 0;                                       /* câmera do lado da face espelhada */
    const olhandoPara = dir.dot(n) < 0.2;                                                /* produto escalar: de costas para o espelho → congela */
    r.congelado = !(naFrente && olhandoPara);
    if (r.contorno) r.contorno.visible = !!edicao;
  }
  /* [180ª] Configurações 3D › 🪞 Espelhos e metais › "Espelhos": 'reflexo' (padrão, Reflector) | 'painel' (sem reflexo: painel com uma
   * textura barata pintada uma vez — degradê azul-acinzentado com faixas de brilho diagonais —, MeshBasicMaterial, zero render extra;
   * o render target é liberado da GPU). */
  let _matPainel = null;
  function matPainel(T) {
    if (_matPainel) return _matPainel;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, '#c9d3da'); gr.addColorStop(0.55, '#9fadb8'); gr.addColorStop(1, '#7d8b96'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
    g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; [[18, 10], [46, 5], [92, 14]].forEach(([x, w]) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 30, 64); g.lineTo(x - 30, 64); g.closePath(); g.fill(); });
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    _matPainel = new T.MeshBasicMaterial({ map: t }); return _matPainel;
  }
  const modoEspelho = () => ((window.MapConfig && MapConfig._cache) || {}).espelho3D || 'reflexo';
  function passo(dt, view, eng) {
    if (!_rt.size || !eng) return; const cam = eng.camera3; const edicao = !!((window.View3D && View3D._modelarObjetosHabilitado) || (window.InfraDebug && InfraDebug.ativo));
    const painel = modoEspelho() === 'painel';
    _rt.forEach((r, id) => {
      let p = r.g, naCena = false; while (p) { if (p === eng.scene) { naCena = true; break; } p = p.parent; }
      if (!naCena) { r.dispose(); _rt.delete(id); return; }   /* saiu da cena (refeito, apagado, troca de mapa/chunk): libera a GPU */
      if (painel) {
        r.mesh.visible = false; r.longe = true; if (r.alvo) { r.alvo.dispose(); r.alvo = null; r.mesh.material.uniforms.tDiffuse.value = null; }
        if (r.reserva && r.reserva.material !== matPainel(eng.THREE)) { r.matReserva = r.reserva.material; r.reserva.material = matPainel(eng.THREE); }
        if (r.contorno) r.contorno.visible = edicao; return;
      }
      if (r.reserva && r.matReserva && r.reserva.material !== r.matReserva) r.reserva.material = r.matReserva;
      if (cam) updateMirror(r, cam, edicao);
    });
  }

  // ═════════════════════════════ PAINEL / REGISTRO ═════════════════════════════
  function panelHtml(obj) {
    const d = dados(obj), { W, H } = dims(obj);
    return '<div class="map-panel-section"><div class="map-panel-section-title">🪞 Espelho</div>' +
      '<label class="map-panel-field"><span>Largura (m)</span><input type="number" step="0.05" min="0.2" data-esp="largura" value="' + W + '"></label>' +
      '<label class="map-panel-field"><span>Altura (m)</span><input type="number" step="0.05" min="0.2" data-esp="altura" value="' + H + '"></label>' +
      '<label class="map-panel-field"><span>Moldura</span><select data-esp="moldura">' + [['madeira', 'Madeira'], ['aluminio', 'Alumínio'], ['bisote', 'Sem moldura (bisotê)']].map(([k, t]) => '<option value="' + k + '"' + (d.moldura === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label class="map-panel-field"><span>Qualidade do reflexo</span><select data-esp="qualidade">' + [['auto', 'Automática (512 no celular, 1024 no PC)'], ['512', '512 px (leve)'], ['1024', '1024 px']].map(([k, t]) => '<option value="' + k + '"' + (String(d.qualidade) === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<div style="font-size:11px;opacity:.75">Reflexo plano (1 render por quadro, sem espelho dentro de espelho); desliga a mais de 10 m e congela quando você está de costas. NBR 9050: borda de baixo até 0,90 m em banheiro acessível.</div></div>';
  }
  function wirePanel(panel, obj) {
    panel.querySelectorAll('[data-esp]').forEach((el) => el.addEventListener('change', () => {
      const k = el.getAttribute('data-esp'), v = el.value;
      if (k === 'largura' || k === 'altura') { IT().paraTodos(obj.id, (o) => { o[k] = Math.max(0.2, +v || 0.6); }); IT().refazer(obj.id); IT().salvar(); }
      else IT().gravar(obj.id, 'espelho', { [k]: k === 'qualidade' && v !== 'auto' ? +v : v });
    }));
  }
  function registrar() {
    const I = IT(); if (!I || !I.registrar || registrar._ok) return; registrar._ok = true;
    I.registrar('espelho_banheiro', { rotulo: 'Espelho de parede com moldura (reflexo plano em tempo real)', categoria: 'copa', especial: false, perfil: { w: 1.6, d: 0.035, h: 0.6, y0: 1.05, color: 0x4a2a1a },
      icone: '<rect x="4" y="5" width="16" height="12" rx="1"/><path d="M8 13l4-4M11 14l5-5"/>', build: construir, aplicarMaterial: () => {}, panelHtml, wirePanel });
    if (window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso('espelho_banheiro', 'basico');
    const TM = window.TextMapas;
    if (TM) { TM.DE_PAREDE.espelho_banheiro = 1.05; Object.assign(TM.APELIDOS, { espelho: 'espelho_banheiro', espelho_banheiro: 'espelho_banheiro', espelho_parede: 'espelho_banheiro' }); }
    const B = window.BathroomSanitarySystem; if (B && B.LEGENDA_BANHEIRO) B.LEGENDA_BANHEIRO.esp = 'espelho_banheiro';
    // ASCII: "largura"/"altura"/"moldura" da legenda valem para o espelho
    const P = window.ASCIIMapParser;
    if (P && !P.prototype._espGancho) { P.prototype._espGancho = true; const o0 = P.prototype._objeto;
      P.prototype._objeto = function (ctx, spec, chave, x, z, piso, ln, nCel) {
        const o = o0.call(this, ctx, spec, chave, x, z, piso, ln, nCel);
        if (o && o.tipo === 'espelho_banheiro') { if (spec.largura > 0) o.largura = spec.largura; else o.largura = 1.6; o.altura = spec.altura > 0 ? spec.altura : 0.6; o.profundidade = 0.035; const t = TM.norm(spec.texto || ''); o.espelho = { moldura: /alumin/.test(t) ? 'aluminio' : /bisot|sem_moldura/.test(t) ? 'bisote' : 'madeira' }; if (spec.elevacao == null) o.elevacao = 1.05; TM.fixarNaParede(ctx.map, o, 1.5); }
        return o;
      }; }
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { try { passo(dt, view, eng); } catch (e) { /* ignora */ } });
  }

  window.CustomMirrorSystem = {
    updateMirror, criarRefletor, dados, MAX_DIST, antesDoQuadro, vistas, ritmo: RM,
    get espelhos() { return _rt; },
    /** Libera todos os render targets (troca de mapa / chunk). */
    dispose() { _rt.forEach((r) => r.dispose()); _rt.clear(); },
    stats() { const out = []; _rt.forEach((r, id) => out.push({ id, renders: r.renders, congelado: r.congelado, longe: r.longe, rt: r.alvo ? r.alvo.width + 'x' + r.alvo.height : null })); return out; },
  };
  registrar(); document.addEventListener('DOMContentLoaded', registrar);
})();
