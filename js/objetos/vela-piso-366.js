/* =====================================================================================================================
 * js/objetos/vela-piso-366.js — [366ª rodada, lote 6] VELA COM FOGO DE VERDADE + PISO TÁTIL (window.VelaPiso366)
 *
 * Pedidos:
 *  • "Vela: fogo real, com opção de consumir a cera (padrão desligado)."
 *  • "Piso tátil direcional e de alerta como objeto (os materiais de calçada já têm o podotátil)."
 *
 * VELA (tipo "vela366") — palito (castiçal de latão), pilar, réchaud (tealight) e votiva no copo de vidro.
 *  Como fica o fogo (nota de pesquisa 242): a chama de vela é uma chama de DIFUSÃO laminar em forma de gota: a cera derrete na poça, sobe
 *  pelo pavio por capilaridade, vaporiza e queima onde encontra o oxigênio do ar. Zonas: base AZUL (pouca fuligem, a combustão mais
 *  completa, junto do pavio), núcleo escuro (vapor ainda sem queimar), zona LUMINOSA amarela (fuligem incandescente a ~1.200 °C, é ela que
 *  ilumina) e ponta laranja/vermelha mais fria. Altura típica 2,5–4 cm, largura ~1 cm; tremula a ~10 Hz quando o ar mexe; temperatura de
 *  cor ~1.850 K. Aqui: um plano que sempre olha para a câmera (gira só em torno do eixo vertical) com shader próprio — contorno de gota
 *  deformado por ruído no tempo, as quatro zonas de cor, borda suave e mistura aditiva (soma luz, como fogo de verdade) — + um halo e
 *  uma luz pontual quente (1.850 K) que tremula junto. O pavio entorta e tem a ponta carbonizada; a cera tem uma poça mais escura em cima.
 *  Consumo da cera (opcional, desligado por padrão): ~1 cm/h numa vela de palito de 2,2 cm (7–8 g/h de parafina); velocidade "real", 10× ou
 *  60×; a cera baixa, a chama acompanha e a vela apaga sozinha a 1 cm do fim. E acende/apaga.
 *
 * PISO TÁTIL (tipo "piso-tatil366") — placas de 25 × 25 cm (ou 40 × 40), concreto ou borracha, nas cores da NBR 16537 (amarelo, vermelho,
 *  azul, cinza): ALERTA (relevos troncocônicos: base 25 mm, topo 60 % da base, altura 4 mm, passo 50 mm) e DIRECIONAL (barras: base 35 mm,
 *  topo 25 mm, altura 4 mm, passo 80 mm, terminando 30 mm antes da borda). O objeto pode ser uma faixa ou área: a largura × profundidade
 *  é preenchida com placas inteiras (a direção das barras segue o comprimento da faixa).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.VelaPiso366) return;
  const TAU = Math.PI * 2;

  /* ═════════════ shader da chama ═════════════ */
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const FS = [
    'uniform float t; uniform float seed; uniform float forca; varying vec2 vUv;',
    'float h(float n){ return fract(sin(n)*43758.5453); }',
    'float rn(float x){ float i=floor(x), f=fract(x); return mix(h(i), h(i+1.0), f*f*(3.0-2.0*f)); }',
    'void main(){',
    '  float y = vUv.y, x = vUv.x - 0.5;',
    '  float tr = (rn(t*9.0+seed)-0.5)*0.10 + (rn(t*3.1+seed*2.0)-0.5)*0.06;',   /* tremulação (~10 Hz + ondulação lenta) */
    '  x -= tr * y * y * 1.6;',
    '  float alt = 0.82 + 0.12*rn(t*6.0+seed*3.0);',
    '  float yy = y / alt; if (yy > 1.0) discard;',
    '  float larg = 0.30 * pow(max(0.0, sin(3.14159 * pow(clamp(yy,0.0,1.0), 0.62))), 0.9) * (0.92 + 0.08*rn(t*11.0+seed));',
    '  float d = abs(x) / max(0.001, larg); if (d > 1.0) discard;',
    '  float borda = smoothstep(1.0, 0.55, d);',
    '  vec3 azul = vec3(0.25, 0.42, 1.0), amarelo = vec3(1.0, 0.86, 0.45), branco = vec3(1.0, 0.97, 0.86), laranja = vec3(1.0, 0.45, 0.08);',
    '  vec3 c = mix(amarelo, laranja, smoothstep(0.45, 1.0, yy));',
    '  c = mix(c, branco, smoothstep(0.55, 0.0, d) * smoothstep(0.08, 0.32, yy) * (1.0 - smoothstep(0.55, 0.85, yy)));',
    '  float base = 1.0 - smoothstep(0.0, 0.2, yy); c = mix(c, azul, base * 0.85);',
    '  float nucleo = smoothstep(0.42, 0.0, d) * smoothstep(0.05, 0.12, yy) * (1.0 - smoothstep(0.12, 0.36, yy));',
    '  float a = borda * (1.0 - base*0.55) * (1.0 - nucleo*0.55) * (1.0 - smoothstep(0.85, 1.0, yy)*0.7) * forca;',
    '  gl_FragColor = vec4(c * a, a);',
    '}'].join('\n');
  const FS_HALO = 'uniform float forca; varying vec2 vUv; void main(){ float r = length(vUv-0.5)*2.0; float a = pow(max(0.0,1.0-r),2.2)*0.32*forca; gl_FragColor = vec4(vec3(1.0,0.62,0.25)*a, a); }';

  const VELAS = new Set();   /* chamas vivas (para o E e o tempo) */
  const VEL = { real: 1, x10: 10, x60: 60 };
  const TAXA_M_POR_S = 0.01 / 3600;   /* ~1 cm/h (vela de palito); as mais largas queimam mais devagar em altura */
  function gravar(o, patch) { try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); } }

  function chama(T, escala, seed) {
    const g = new T.Group();
    const mat = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, seed: { value: seed }, forca: { value: 1 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const pl = new T.Mesh(new T.PlaneGeometry(0.012 * escala, 0.034 * escala).translate(0, 0.017 * escala, 0), mat); pl.renderOrder = 5; pl.castShadow = false; pl.receiveShadow = false;
    const hm = new T.ShaderMaterial({ uniforms: { forca: { value: 1 } }, vertexShader: VS, fragmentShader: FS_HALO, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const halo = new T.Mesh(new T.PlaneGeometry(0.09 * escala, 0.09 * escala).translate(0, 0.016 * escala, 0), hm); halo.renderOrder = 4; halo.castShadow = false; halo.receiveShadow = false;
    const luz = new T.PointLight(0xff9a3c, 0.5, 3.2, 2); luz.position.set(0, 0.02 * escala, 0); luz.castShadow = false;
    g.add(halo, pl, luz); g.userData.vela366 = { pl, halo, luz, mat, hm };
    return g;
  }

  /* ═════════════ VELA ═════════════ */
  function vela(P, c, k) {
    const { T, K, obj } = c, o = obj || {};
    const cera = K.plastico(k === 'pilar' ? 0xf3ead6 : k === 'votiva' ? 0xc0392b : 0xf7f5ef, 0.55), latao = K.metal(0xc9a24a, 0.35), alu = K.metal(0xd8dbe0, 0.3);
    let D = 0.022, H = 0.22, y0 = 0, esc = 1;
    if (k === 'castical') {   /* castiçal de latão: prato, haste torneada e copinho */
      P.torno([[0, 0], [0.055, 0], [0.058, 0.006], [0.05, 0.012], [0.012, 0.02], [0.01, 0.06], [0.016, 0.075], [0.009, 0.09], [0.008, 0.11], [0.018, 0.118], [0.018, 0.13], [0.0125, 0.132], [0, 0.132]], 0, 0, 0, latao, { seg: 28 });
      y0 = 0.118; H = 0.22;
    } else if (k === 'pilar') { D = 0.07; H = 0.1; esc = 1.25; }
    else if (k === 'rechaud') {   /* tealight: copinho de alumínio Ø 38 × 16 mm */
      P.torno([[0, 0], [0.019, 0], [0.0195, 0.016], [0.0185, 0.016], [0.018, 0.001], [0, 0.001]], 0, 0, 0, alu, { seg: 28 });
      D = 0.036; H = 0.014; y0 = 0.001; esc = 0.8;
    } else if (k === 'votiva') {   /* votiva vermelha num copo de vidro */
      P.torno([[0, 0], [0.032, 0], [0.034, 0.09], [0.031, 0.09], [0.029, 0.004], [0, 0.004]], 0, 0, 0, K.vidro(0xdfe9ee, 0.25), { seg: 28 });
      D = 0.05; H = 0.065; y0 = 0.004; esc = 0.9;
    }
    const gasto = Math.max(0, Math.min(H - 0.008, +o.velaGasto366 || 0));
    /* cera: malha própria (encolhe com o consumo); a poça derretida no topo é um disco um pouco mais escuro e côncavo */
    const geo = new T.CylinderGeometry(D / 2 * (k === 'palito' || k === 'castical' ? 0.92 : 1), D / 2, H, 28, 1).translate(0, H / 2, 0);
    const cm = P.add(geo, cera, 0, y0, 0, { solta: true }); cm.scale.y = (H - gasto) / H;
    const poca = P.add(new T.CircleGeometry(D / 2 * 0.82, 24).rotateX(-Math.PI / 2), K.plastico(0xe9e0c8, 0.2), 0, y0 + H - gasto + 0.0006, 0, { solta: true });
    /* pavio: entorta na ponta e fica preto (carbonizado) */
    const pav = new T.Group(); pav.position.set(0, y0 + H - gasto, 0); P.soltas.push(pav);
    const pv = new T.Mesh(new T.CylinderGeometry(0.0007, 0.0008, 0.009, 6).translate(0, 0.0045, 0), K.plastico(0xeeeeee, 0.8)); pv.rotation.z = 0.12; pav.add(pv);
    const pt = new T.Mesh(new T.SphereGeometry(0.0011, 6, 4), K.plastico(0x111111, 0.9)); pt.position.set(-0.0011, 0.0092, 0); pav.add(pt);
    const ch = chama(T, esc, (o.id ? o.id.length * 7.3 : 3.1) % 10); ch.position.set(0, 0.006, 0); pav.add(ch);
    /* fora do "assar automático" (que funde as malhas paradas e esconde as originais): a cera encolhe e o callback por quadro mora nela */
    [cm, poca, pav, pv, pt].forEach((n) => n.traverse((x) => { x.userData.semAssar = true; })); ch.traverse((x) => { x.userData.semAssar = true; });
    const est = { o, cm, poca, pav, ch, H, y0, ultimoT: performance.now(), salvo: performance.now(), k };
    VELAS.add(est);
    /* tudo por quadro, só quando a vela está na tela: billboard, tremulação, luz, consumo */
    cm.onBeforeRender = (renderer, scene, camera) => {
      const agora = performance.now(), dt = Math.min(5, (agora - est.ultimoT) / 1000); est.ultimoT = agora;
      const acesa = o.velaAcesa366 !== false && (+o.velaGasto366 || 0) < H - 0.0085; ch.visible = acesa;
      if (acesa) {
        const u = ch.userData.vela366, tt = agora / 1000; u.mat.uniforms.t.value = tt;
        const fl = 0.85 + 0.15 * Math.sin(tt * 23 + est.H * 100) * Math.sin(tt * 7.7); u.luz.intensity = 0.5 * fl * (esc * esc); u.hm.uniforms.forca.value = fl;
        /* plano sempre de frente para a câmera, girando só no eixo vertical (a chama fica em pé) */
        const wp = new T.Vector3(); ch.getWorldPosition(wp); const ang = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z);
        const pq = new T.Quaternion(); ch.parent.getWorldQuaternion(pq); const inv = pq.invert(); const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ang); ch.quaternion.copy(inv.multiply(q));
        if (o.velaConsumir366) {
          const g0 = +o.velaGasto366 || 0, taxa = TAXA_M_POR_S * (VEL[o.velaVel366] || 1) * Math.pow(0.022 / Math.max(0.022, D), 1.2), g1 = Math.min(H - 0.008, g0 + taxa * dt);
          o.velaGasto366 = g1; cm.scale.y = (H - g1) / H; poca.position.y = y0 + H - g1 + 0.0006; pav.position.y = y0 + H - g1;
          if (agora - est.salvo > 15000 || g1 >= H - 0.0085) { est.salvo = agora; gravar(o, { velaGasto366: g1 }); if (g1 >= H - 0.0085 && window.Utils) Utils.toast('🕯️ A vela acabou e apagou sozinha.', { duration: 2400 }); }
        }
      }
    };
  }

  /* ═════════════ PISO TÁTIL ═════════════ */
  const CORES = { amarelo: 0xf2c200, vermelho: 0xb3261e, azul: 0x1f5fbf, cinza: 0x8c8f93, preto: 0x2b2b2b };
  function piso(P, c, k) {
    const { T, K, obj, W, D } = c, o = obj || {}, lado = o.placa366 === 40 ? 0.4 : 0.25, borr = o.material366 === 'borracha';
    const cor = CORES[o.corTatil366] || CORES.amarelo, mat = borr ? K.plastico(cor, 0.85) : K.plastico(cor, 0.75), esp = borr ? 0.005 : 0.025;
    const nx = Math.max(1, Math.round(W / lado)), nz = Math.max(1, Math.round(D / lado)), lx = W / nx, lz = D / nz;
    P.caixa(W, esp, D, 0, esp / 2, 0, mat, { semArred: true });
    /* juntas entre placas (sulcos escuros finos) */
    const junta = K.plastico(0x3a3a3a, 0.9);
    for (let i = 1; i < nx; i++) P.caixa(0.002, 0.0006, D, -W / 2 + i * lx, esp + 0.0002, 0, junta, { semArred: true });
    for (let j = 1; j < nz; j++) P.caixa(W, 0.0006, 0.002, 0, esp + 0.0002, -D / 2 + j * lz, junta, { semArred: true });
    const hR = 0.004, total = nx * nz, limite = 64;   /* acima de ~4 m² as placas longe são só a chapa (desempenho) */
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (i * nz + j >= limite && total > limite) continue;
      const cx = -W / 2 + (i + 0.5) * lx, cz = -D / 2 + (j + 0.5) * lz;
      if (k === 'alerta') {   /* relevos troncocônicos: base 25 mm, topo 15 mm, altura 4 mm, passo 50 mm */
        const n = Math.max(2, Math.floor((Math.min(lx, lz) - 0.02) / 0.05)), passo = 0.05, ini = -(n - 1) * passo / 2;
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) P.cil(0.0075, 0.0125, hR, cx + ini + a * passo, esp + hR / 2 - 0.0002, cz + ini + b * passo, mat, { seg: 10 });
      } else {   /* direcional: barras de base 35 mm, topo 25 mm, altura 4 mm, passo 80 mm, 30 mm antes da borda; ao longo do maior lado */
        const aoLongoX = W >= D, comp = (aoLongoX ? lx : lz) - 0.06, n = Math.max(2, Math.floor((aoLongoX ? lz : lx) / 0.08)), ini = -(n - 1) * 0.08 / 2;
        for (let b = 0; b < n; b++) {
          const sh = new T.Shape(); sh.moveTo(-0.0175, 0); sh.lineTo(0.0175, 0); sh.lineTo(0.0125, hR); sh.lineTo(-0.0125, hR); sh.closePath();
          const g = new T.ExtrudeGeometry(sh, { depth: comp, bevelEnabled: false }); g.translate(0, 0, -comp / 2);
          if (aoLongoX) { g.rotateY(Math.PI / 2); g.translate(cx, esp - 0.0002, cz + ini + b * 0.08); } else g.translate(cx + ini + b * 0.08, esp - 0.0002, cz);
          P.add(g, mat, 0, 0, 0, {});
        }
      }
    }
  }

  /* velas que saíram da cena (objeto refeito/apagado) deixam a lista */
  setInterval(() => { VELAS.forEach((e) => { let n = e.cm, ok = false; while (n) { if (n.isScene) { ok = true; break; } n = n.parent; } if (!ok && performance.now() - e.ultimoT > 4000) VELAS.delete(e); }); }, 5000);

  /* ═════════════ E: acender / apagar; painel: opções ═════════════ */
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrarE, 700); return; } if (I._vela366) return; I._vela366 = true;
    I.registrar({ id: 'vela366', prioridade: 27, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'vela366' || m.dist > 3) return null; const acesa = o.velaAcesa366 !== false;
      return { rotulo: acesa ? '🕯️ apagar a vela' : '🔥 acender a vela', executar: () => { gravar(o, { velaAcesa366: !acesa }); } };
    } });
  }
  registrarE();
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return;
      const dono = (window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView, map = dono && dono._map, o = map && (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId);
      const lin0 = pn.querySelector(':scope .vp366-linha'); if (!o || (o.tipo !== 'vela366' && o.tipo !== 'piso-tatil366')) { if (lin0) lin0.remove(); return; } if (lin0) return;
      const lin = document.createElement('div'); lin.className = 'vp366-linha'; lin.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 8px 0;font-size:12px;';
      const salvar = (patch) => { Object.assign(o, patch); try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._map === map && V._engine && V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } };
      if (o.tipo === 'vela366') {
        lin.innerHTML = '<label title="Acesa: a chama queima (E no 3D também acende/apaga)"><input type="checkbox" data-v="acesa"> 🔥 Acesa</label>'
          + '<label title="A cera vai sendo consumida enquanto a vela está acesa (~1 cm por hora numa vela de palito). Desligado: a vela fica sempre do mesmo tamanho."><input type="checkbox" data-v="consumir"> Consumir a cera</label>'
          + '<select data-v="vel" title="Velocidade do consumo"><option value="real">tempo real (~1 cm/h)</option><option value="x10">10× mais rápido</option><option value="x60">60× (~1 cm/min)</option></select>'
          + '<button type="button" class="btn sm secondary" data-v="nova" title="Volta a vela ao tamanho original">↺ Vela nova</button>';
        const q = (s) => lin.querySelector('[data-v="' + s + '"]');
        q('acesa').checked = o.velaAcesa366 !== false; q('consumir').checked = !!o.velaConsumir366; q('vel').value = o.velaVel366 || 'real';
        q('acesa').onchange = (e) => salvar({ velaAcesa366: !!e.target.checked }); q('consumir').onchange = (e) => salvar({ velaConsumir366: !!e.target.checked });
        q('vel').onchange = (e) => salvar({ velaVel366: e.target.value }); q('nova').onclick = () => salvar({ velaGasto366: 0, velaAcesa366: true });
      } else {
        lin.innerHTML = '<span>Cor</span><select data-v="cor"><option value="amarelo">amarelo</option><option value="vermelho">vermelho</option><option value="azul">azul</option><option value="cinza">cinza</option><option value="preto">preto</option></select>'
          + '<span>Placa</span><select data-v="placa"><option value="25">25 × 25 cm</option><option value="40">40 × 40 cm</option></select>'
          + '<span>Material</span><select data-v="mat"><option value="concreto">concreto (2,5 cm)</option><option value="borracha">borracha (5 mm, colada)</option></select>';
        const q = (s) => lin.querySelector('[data-v="' + s + '"]');
        q('cor').value = o.corTatil366 || 'amarelo'; q('placa').value = String(o.placa366 || 25); q('mat').value = o.material366 || 'concreto';
        q('cor').onchange = (e) => salvar({ corTatil366: e.target.value }); q('placa').onchange = (e) => salvar({ placa366: +e.target.value }); q('mat').onchange = (e) => salvar({ material366: e.target.value });
      }
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      const ref = pn.querySelector(':scope > .gs365-linha') || pn.querySelector(':scope > .cc365-linha') || pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(painel, 500); if (window.AoPainel332) { try { AoPainel332(painel); } catch (e) { /* ignora */ } }

  /* ═════════════ registro ═════════════ */
  const MV = {
    palito: ['Vela de palito (Ø 2,2 × 22 cm, parafina)', 0.03, 0.03, 0.26], castical: ['Vela de palito no castiçal de latão', 0.12, 0.12, 0.38],
    pilar: ['Vela pilar (Ø 7 × 10 cm)', 0.07, 0.07, 0.14], rechaud: ['Vela réchaud / tealight (Ø 3,8 cm, copinho de alumínio)', 0.04, 0.04, 0.05], votiva: ['Vela votiva no copo de vidro', 0.07, 0.07, 0.1],
  };
  const MP = { alerta: ['Piso tátil de ALERTA (relevos troncocônicos) — NBR 16537', 1.0, 0.25, 0.03], direcional: ['Piso tátil DIRECIONAL (barras) — NBR 16537', 1.0, 0.25, 0.03] };
  function modelos(tab, fn) { const o = {}; Object.keys(tab).forEach((k) => { const [rot, w, d, h] = tab[k]; o[k] = { rotulo: rot, w, d, h, semProto353: true, build: (P, c) => fn(P, c, k) }; }); return o; }
  const DOCS = {
    vela366: { r: 'Vela com fogo de verdade: palito (no castiçal ou solta), pilar, réchaud e votiva. A chama tem as zonas reais (base azul, núcleo escuro, zona luminosa amarela, ponta laranja), tremula, ilumina o entorno (luz quente de ~1.850 K) e pode consumir a cera.', u: 'E (no 3D): acender/apagar. Propriedades: 🔥 Acesa, Consumir a cera (desligado por padrão; tempo real ~1 cm/h, 10× ou 60×) e ↺ Vela nova.', m: 'Vela de palito: Ø 2,2 cm, 22 cm, ~7–8 g/h de parafina; chama de 2,5–4 cm de altura; pavio de algodão trançado que se curva e se consome junto.', fontes: ['Michael Faraday — The Chemical History of a Candle (1861)', 'NBR 15768 / normas de velas (segurança)', 'Combustion of candles — chama de difusão laminar (Hamins et al., NIST)'] },
    'piso-tatil366': { r: 'Piso tátil (podotátil) de ALERTA e DIRECIONAL em placas de 25 × 25 ou 40 × 40 cm, de concreto ou borracha, nas cores da norma.', u: 'Desenhe como uma faixa: largura × profundidade são preenchidas com placas inteiras (as barras do direcional seguem o comprimento). Propriedades: cor, tamanho da placa e material.', m: 'NBR 16537: alerta — relevos troncocônicos de base 22–30 mm, topo 50–65 % da base, altura 3–5 mm, passo 42–53 mm; direcional — barras de base 30–40 mm, topo 20–30 mm, altura 3–5 mm, passo 70–85 mm.', fontes: ['ABNT NBR 16537:2016 — Acessibilidade: sinalização tátil no piso', 'ABNT NBR 9050 — Acessibilidade'] },
  };
  (function registrar(n) {
    const CC = window.CatalogoCasa; if (!CC || !CC.reg || !window.ObjDet) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG.vela366) return;
    CC.reg('vela366', { rotulo: 'Vela (palito, castiçal, pilar, réchaud, votiva) — fogo de verdade, consome a cera (opcional)', icone: '🕯️', cat: 'casa', mao: true, nomeMao: 'a vela', modelos: modelos(MV, vela) });
    CC.reg('piso-tatil366', { rotulo: 'Piso tátil (podotátil) — alerta e direcional, NBR 16537', icone: '🟨', cat: 'cidade', modelos: modelos(MP, piso) });
    (function docs(m) { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { if (m < 100) setTimeout(() => docs(m + 1), 500); return; } Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; }); })(0);
  })(0);
  window.VelaPiso366 = { vela, piso, chama, VELAS, MV, MP };
})();
